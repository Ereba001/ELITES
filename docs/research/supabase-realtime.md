# Supabase Research — Get-Together Multiplayer Party Game

Research notes for React + TypeScript + Vite + Supabase. No scaffolding — patterns only.

---

## 1. Recommended Realtime Pattern

**Primary: Supabase Realtime Broadcast (private channels) for game events.**
**Secondary: Presence for online/offline player status.**
**Postgres Changes: optional, not recommended as the main sync path** (scales worse; Broadcast is Supabase's recommended path for scalability and security).

### Why Broadcast

- Low-latency, designed for game/UI events (round started, category spun, question revealed, invitation sent).
- Payload size free tier: **256 KB** (Pro: 3 MB).
- Authorization via RLS on `realtime.messages` — only session members can publish/subscribe.
- Presence is for slow-changing state (who is online); do **not** track rapid game state with Presence (sync/join/leave events only).

### Channel design

| Concern | Pattern |
| --- | --- |
| Topic | `session:{session_id}` — one channel per game session |
| Auth | `supabase.channel(topic, { config: { private: true } })` |
| RLS | Policies on `realtime.messages` using `realtime.topic()` + `auth.uid()` |
| Events | `round_started`, `category_spun`, `question_revealed`, `round_completed`, `invitation_*`, `participant_joined`, `session_status_changed` |
| Sender | Server-side: DB trigger + `realtime.broadcast_changes()` **or** host client via RPC-then-broadcast; Prefer DB-originated broadcast for authoritative state |
| Receiver | Clients subscribe; on event, re-fetch via RPC/select rather than trusting payload alone for critical state |

### Realtime Authorization (private channels)

Disable "Allow public access" in Realtime Settings. Policies on `realtime.messages`:

```sql
-- Receive broadcast (select) only if session member
create policy "members receive session broadcast"
on realtime.messages
for select
to authenticated
using (
  realtime.messages.extension = 'broadcast'
  and exists (
    select 1 from public.session_participants sp
    where sp.user_id = auth.uid()
      and sp.session_id::text = split_part(realtime.topic(), ':', 2)
  )
);

-- Send broadcast (insert) only if session member
create policy "members send session broadcast"
on realtime.messages
for insert
to authenticated
with check (
  realtime.messages.extension = 'broadcast'
  and exists (
    select 1 from public.session_participants sp
    where sp.user_id = auth.uid()
      and sp.session_id::text = split_part(realtime.topic(), ':', 2)
  )
);
```

Notes:
- Do **not** run `alter table realtime.messages enable row level security` (already enabled; fails with 42501).
- Policies cached for connection lifetime; revoked access persists until JWT expires — keep JWT TTL short (default 1h).
- Presence policies use `extension = 'presence'` the same way.

### supabase-js v2 snippets

```ts
// Client setup
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

// Subscribe to session channel (private)
const channel = supabase.channel(`session:${sessionId}`, {
  config: { private: true },
})

channel
  .on('broadcast', { event: 'question_revealed' }, ({ payload }) => {
    // re-fetch authoritative state via RPC/select
  })
  .on('broadcast', { event: 'round_started' }, ({ payload }) => {})
  .subscribe((status, err) => {
    if (status === 'SUBSCRIBED') { /* ready */ }
    if (status === 'CHANNEL_ERROR') { /* retry/backoff */ }
  })

// Cleanup on unmount
// channel.unsubscribe()

// RPC call (gameplay actions)
const { data, error } = await supabase.rpc('spin_category', {
  p_session_id: sessionId,
})

// Broadcast from DB (optional, authoritative)
-- create trigger ... after update on game_rounds
--   for each row execute function realtime.broadcast_changes();
```

### Free-tier realtime limits (as of research)

| Limit | Free |
| --- | --- |
| Concurrent peak connections | **200** |
| Messages / month | **2,000,000** |
| Messages per second | 100 |
| Channel joins per second | 100 |
| Channels per connection | 100 |
| Max message size | 256 KB |
| Presence keys per object | 10 |

A connection counts only after joining ≥1 channel. Edge/server workers each open their own connection — use Broadcast REST API for server sends if needed.

---

## 2. RPC Function List (gameplay + lifecycle)

All gameplay mutations go through `SECURITY DEFINER` RPCs so RLS on base tables stays strict (members read, host configures; game flow is function-mediated). Each function: validates caller, locks rows, mutates, writes `session_events`, returns result.

| Function | Signature (conceptual) | Responsibility |
| --- | --- | --- |
| `start_session` | `(p_session_id uuid) → sessions` | Host only; `draft`/`scheduled` → `live`; creates first round skeleton; locks session row. |
| `end_session` | `(p_session_id uuid) → sessions` | Host only; any → `completed` or `cancelled`; closes open round; expires pending invitations. |
| `spin_category` | `(p_session_id uuid) → game_rounds` | Host only; exactly one `active` round; backend-random category (no repeats via `used_questions`/category log); updates round. |
| `reveal_question` | `(p_session_id uuid) → game_rounds` | Host only; picks question for current category (no repeats); marks revealed; increments usage. |
| `complete_round` | `(p_session_id uuid) → game_rounds` | Host only; active → completed; closes invitations for that round; checks exhaustion → may flag summary. |
| `join_session` | `(p_session_id uuid, p_token text, p_username?) → session_participants` | Token join or authenticated join; validates token hash + expiry + rate limit; inserts participant if absent. |
| `invite_contributor` | `(p_session_id uuid, p_target_user_id uuid) → contribution_invitations` | Active member invites; creates invitation (pending); optional broadcast. |
| `respond_invitation` | `(p_invitation_id uuid, p_accept boolean) → contribution_invitations` | Invitee only; pending → accepted/declined; expired when round closed. |

### Race prevention: single active round + row locking

From Postgres explicit locking (`SELECT ... FOR UPDATE`):

- Lock the **session row** first in every state-changing RPC (`select * from sessions where id = p_session_id for update`).
- Then assert invariants: at most one `game_rounds` row with `status = 'active'` for that session; caller is host; status transition legal.
- `FOR UPDATE` blocks concurrent writers until commit; other RPCs queue on the same session row — serializes spin/reveal/complete/join.
- Order locks consistently (always session → round → participants) to avoid deadlocks; retry on deadlock (Postgres aborts one tx).
- Do not hold transactions open waiting on user input.

Sketch:

```sql
create or replace function public.spin_category(p_session_id uuid)
returns public.game_rounds
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.sessions;
  v_round public.game_rounds;
  v_category_id uuid;
begin
  select * into v_session
  from sessions
  where id = p_session_id
  for update;  -- serialize all gameplay RPCs for this session

  if v_session.host_id <> auth.uid() then
    raise exception 'not host';
  end if;
  if v_session.status <> 'live' then
    raise exception 'session not live';
  end if;

  -- enforce single active round
  if exists (
    select 1 from game_rounds
    where session_id = p_session_id and status = 'active'
  ) then
    raise exception 'round already active';
  end if;

  -- backend-random unused category...
  -- insert/update round, log session_events, return
end;
$$;
```

Same locking pattern in `reveal_question`, `complete_round`, `start_session`, `end_session`, `join_session`.

---

## 3. RLS Policy Outline (per table)

Enable RLS on all app tables. Principle: **members read session-scoped data; host edits configuration; gameplay mutations only via SECURITY DEFINER RPCs** (revoke direct INSERT/UPDATE/DELETE on game tables from `authenticated` where appropriate).

Helper predicates (typical):

- `is_host(session_id)` → `auth.uid() = host_id`
- `is_member(session_id)` → exists in `session_participants` or is host

| Table | SELECT | INSERT | UPDATE | DELETE |
| --- | --- | --- | --- | --- |
| **profiles** | Own row (+ optional: any authenticated for display names) | Own (trigger from auth) | Own | — (cascade from auth.users) |
| **sessions** | Members (`is_member` or host); optional public read of non-sensitive fields for join preview | Authenticated (as host, status=`draft`) | Host only (config, status transitions ideally via RPC) | Host only (or soft via status) |
| **categories** | Members of sessions that include them; or authenticated global pool | Host (session-scoped) or admin | Owner/host | Owner/host |
| **questions** | Members (via session/category) | Host/admin/import | Owner/host | Owner/host |
| **session_participants** | Members of same session | Via `join_session` RPC only (or self-join policy) | Host (role) / self (username) | Self leave / host kick |
| **game_rounds** | Members | Via RPC only | Via RPC only | — (or host) |
| **used_questions** | Members | Via RPC only | — | — (reset per session) |
| **contribution_invitations** | Invitee + host/session members | Via `invite_contributor` RPC | Via `respond_invitation` RPC | Host (expire) / system |
| **session_events** | Members (read-only audit) | Service/RPC only (SECURITY DEFINER) | — | — |
| **question_imports** | Owner/admin | Owner/admin | Owner | Owner |

Example policies:

```sql
-- profiles: read own
create policy "profiles_select_own"
on profiles for select to authenticated
using ((select auth.uid()) = id);

-- sessions: members read
create policy "sessions_select_member"
on sessions for select to authenticated
using (
  host_id = (select auth.uid())
  or exists (
    select 1 from session_participants sp
    where sp.session_id = id and sp.user_id = (select auth.uid())
  )
);

-- sessions: host update config
create policy "sessions_update_host"
on sessions for update to authenticated
using (host_id = (select auth.uid()))
with check (host_id = (select auth.uid()));

-- session_events: members read only
create policy "session_events_select_member"
on session_events for select to authenticated
using ( /* member check on session_id */ );

-- gameplay tables: no direct client write; grant execute on RPCs instead
-- revoke insert, update, delete on game_rounds, used_questions from authenticated;
```

Revoke direct DML where gameplay is RPC-mediated; grant `execute` on specific functions to `authenticated`.

---

## 4. Join Tokens (QR / invite codes)

Pattern: **opaque high-entropy token → store only SHA-256 hash → single-use or expiring → rate-limited validation.**

1. **Generate** (in `join_session` or host "create QR" RPC): `encode(gen_random_bytes(32), 'hex')` (or UUIDv4 as fallback). Send plaintext only to the joiner (QR/URL).
2. **Store hash**: `token_hash = encode(digest(token, 'sha256'), 'hex')` on `sessions.join_token_hash` (or a `join_tokens` table with `expires_at`, `used_at`, `session_id`).
3. **Validate** in `join_session(p_token text)`:
   - Rate-limit check (section 5) keyed by client IP / token prefix.
   - `select ... where token_hash = encode(digest(p_token,'sha256'),'hex') for update`
   - Reject if expired (`expires_at < now()`) or already used (if single-use).
   - Delete/invalidate on success if single-use.
4. **Expiry**: short-lived join tokens (e.g. 15–60 min) or rotate per session; revoke on `end_session`.
5. **Cleanup**: `pg_cron` job deletes expired token rows daily.

Never store plaintext tokens. Use `crypto`/DB `gen_random_bytes`, not `Math.random()`.

One-time nonce reference pattern: `create_nonce` / `read_nonce` with `for update` + delete-on-read + `expires_at`.

---

## 5. Join-Code / Action Rate Limiting

Postgres-only (no Redis needed at this scale). Two viable patterns:

### A. Fixed-window attempt counter (simple)

```sql
create table public.rate_limits (
  identifier text not null,          -- ip or token_hash prefix
  endpoint text not null,            -- 'join_session'
  window_start timestamptz not null default date_trunc('minute', now()),
  attempt_count int not null default 1,
  primary key (identifier, endpoint, window_start)
);

-- atomic upsert + threshold in SECURITY DEFINER function
insert into rate_limits (identifier, endpoint, window_start, attempt_count)
values ($1, $2, date_trunc('minute', now()), 1)
on conflict (identifier, endpoint, window_start)
do update set attempt_count = rate_limits.attempt_count + 1
returning attempt_count;
-- allow if attempt_count <= max (e.g. 10/min per IP for join)
```

### B. Token bucket (smooth burst + refill) — preferred for join codes

Single-statement atomic take via `ON CONFLICT DO UPDATE` + row lock (concurrent requests cannot both spend the last token):

```sql
-- private.rate_buckets / private.take_token(key, capacity, refill_per_sec, cost)
-- returns boolean allowed
```

Keying:
- **Join by token**: key = `ip` **and/or** token hash prefix — **key on IP, not email** (avoid lockout of victims).
- Fail **open** on limiter errors (Supabase Auth has its own limits).
- Optionally `pg_advisory_xact_lock(hashtext(key))` for check-then-act patterns.

Wire into `join_session` before token validation; raise `PGRST` / custom exception with 429-style message on limit.

Auth (email/password) rate limits: use Supabase built-in email OTP/login throttles (default ~1 request / 60s per email for magic links/OTP).

---

## 6. Auth with React (supabase-js v2)

### Pattern

- Single `createClient` in module scope; persist session (default localStorage).
- `autoRefreshToken: true` (default) — client refreshes JWT before expiry; no custom refresh loop needed in browser.
- Listen once with `onAuthStateChange`; **use the `session` argument directly** — do **not** call `getSession()` / `getUser()` inside the callback (causes refresh loops / lock contention).

```ts
// ✅ Correct
const { data: { subscription } } = supabase.auth.onAuthStateChange(
  (event, session) => {
    if (event === 'SIGNED_OUT') setSession(null)
    else setSession(session)
  },
)
// cleanup: subscription.unsubscribe()

// ✅ Initial load once, outside the listener
const { data: { session } } = await supabase.auth.getSession()
setSession(session)

// React Context pattern (official docs)
const SessionContext = React.createContext<Session | null>(null)
```

### Session facts

- Access JWT default expiry **1 hour** (recommended); values &lt; 5 min discouraged.
- Refresh tokens: single-use (with short reuse interval ~10s); reuse detection revokes session on theft signals.
- Events: `INITIAL_SESSION`, `SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `USER_UPDATED`, `PASSWORD_RECOVERY`.
- For server-validated user data, call `getUser()` **outside** the auth callback, driven by state.
- Profiles: after `SIGNED_IN`, upsert into `profiles` (trigger or client) using `auth.uid()`.

### Email/password

- `supabase.auth.signUp({ email, password })` / `signInWithPassword({ email, password })`.
- Unique usernames: `profiles.username` unique constraint; handle conflict error in UI.

---

## 7. Pricing & Limits Summary

### Supabase Free ($0)

| Area | Free limit |
| --- | --- |
| Database | 500 MB |
| MAU (active users) | 50,000 (total users unlimited) |
| Egress | 5 GB |
| File storage | 1 GB |
| Active projects | 2 |
| Project pause | After **1 week** inactivity |
| Realtime peak connections | **200** |
| Realtime messages / month | **2,000,000** |
| Realtime max message size | 256 KB |
| Auth sessions lifetime config | Pro+ only for time-box / single-session limits |

### Supabase Pro ($25/mo) — for scale-up note

- Concurrent peak connections: 500 included (+$10/1000)
- Messages: 5M included (+$2.50/M)
- Message size: 3 MB
- Project pause: no (paid)

### Vercel Hobby (app hosting)

- 100 GB Fast Data Transfer / mo
- 1M CDN requests / mo
- 1M function invocations / mo
- 4 CPU-hours / mo
- Limits reset on a 30-day cycle after exceeding

### Client library

- `@supabase/supabase-js` **2.121.0** (latest stable at research time); v3 on `next` tag — use **v2** for stability.

### Fit for Get-Together

- Hobby/demo: Free Supabase is enough for dozens of concurrent sessions (200 connections ≈ 200 players online at once if 1 conn each).
- Paid: Pro when consistently near 200 peak connections or needing no project-pause.

---

## 8. Key Documentation Links

| Topic | URL |
| --- | --- |
| Realtime overview | https://supabase.com/docs/guides/realtime |
| Broadcast | https://supabase.com/docs/guides/realtime/broadcast |
| Presence | https://supabase.com/docs/guides/realtime/presence |
| Postgres Changes | https://supabase.com/docs/guides/realtime/postgres-changes |
| Subscribing to DB changes | https://supabase.com/docs/guides/realtime/subscribing-to-database-changes |
| Realtime Authorization (RLS) | https://supabase.com/docs/guides/realtime/authorization |
| Realtime limits | https://supabase.com/docs/guides/realtime/limits |
| Realtime pricing | https://supabase.com/docs/guides/realtime/pricing |
| Peak connections usage | https://supabase.com/docs/guides/platform/manage-your-usage/realtime-peak-connections |
| Database functions | https://supabase.com/docs/guides/database/functions |
| Row Level Security | https://supabase.com/docs/guides/database/postgres/row-level-security |
| Auth overview | https://supabase.com/docs/guides/auth |
| Auth passwords | https://supabase.com/docs/guides/auth/passwords |
| User sessions | https://supabase.com/docs/guides/auth/sessions |
| React auth quickstart | https://supabase.com/docs/guides/auth/quickstarts/react |
| `onAuthStateChange` | https://supabase.com/docs/reference/javascript/auth-onauthstatechange |
| `getSession` | https://supabase.com/docs/reference/javascript/auth-getsession |
| Passwordless / magic links | https://supabase.com/docs/guides/auth/auth-email-passwordless |
| Supabase pricing page | https://supabase.com/pricing |
| Postgres explicit locking | https://www.postgresql.org/docs/current/explicit-locking.html |
| supabase-js releases | https://www.npmjs.com/package/@supabase/supabase-js |

---

*Research only — not implementation. Patterns verified against Supabase docs (Dec 2026) and Postgres 19 locking docs.*
