# ELITES — Backend Integration Runbook

Everything the client needs to talk to Supabase is already funneled through
`src/lib/api.ts`. Today every method is a **local adapter** (zustand store,
device-only). To go live you replace method bodies only — signatures and return
values never change, so **no page or store caller edits**. Ordered steps: §6.

## 1. Environment

Copy `.env.example` → `.env` and fill from Supabase **Project Settings → API**:

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

- Without both vars the app runs local-only: `src/lib/supabase.ts` exports a
  typed `supabase` proxy that throws a clear error on first use (never a junk
  client), and `AuthProvider` skips session loading (`isSupabaseConfigured`).
- Restart `vite` after editing `.env`. Never commit `.env`; never put the
  service-role key in a `VITE_` var.

## 2. Table design (columns from `src/features/game/types.ts`)

Store timestamps are epoch **milliseconds** (`number`); server columns use
`timestamptz` (convert on write) or `bigint` ms — pick one and be consistent.

**profiles** — `id uuid PK references auth.users`, `name text not null`,
`email text` (mirror of `auth.users.email`), `created_at timestamptz default now()`.
No password column, ever (see §7). Guest identities stay device-local in the
store until you decide to persist them.

**sessions** — `code text PK` (`EL-XXXX`), `host_id text not null`, `name text`,
`description text`, `date text`, `time text`, `venue text`,
`status text check (in ('draft','scheduled','live','paused','completed','cancelled'))`,
`categories text[]`, `stats jsonb` (`{revealed, answered, skipped, invitesSent, invitesAccepted}`),
`created_at/started_at/ended_at timestamptz` (`started_at`/`ended_at` nullable).

**session_players** — `session_code text FK → sessions`, `player_id text`,
`name text`, `joined_at timestamptz`; `PK (session_code, player_id)`.

**questions** — `id uuid PK`, `session_code text FK`, `text text`,
`category text`, `type text check (in ('general','personal','ask_someone'))`,
`used boolean default false`, `position int`.

**rounds** (one active round per session) — `session_code text PK FK`,
`spin_by text`, `spin_by_name text`, `category text`,
`phase text check (in ('category','revealed'))`, `question_id uuid null`,
`started_at timestamptz`.

**invitations** — `id uuid PK`, `session_code text FK`, `question_id uuid`,
`from_id text`, `from_name text`, `to_id text`, `to_name text`,
`status text check (in ('pending','accepted','declined'))`,
`created_at timestamptz`.

**history** — `id bigserial PK`, `session_code text FK`, `question_id uuid`,
`text text`, `category text`, `type text`, `spin_by_name text`,
`answered_at timestamptz`.

## 3. Mapping: `api.ts` → Supabase

| api.ts method | Supabase table / RPC | Auth |
| --- | --- | --- |
| `api.auth.signUp` | `auth.signUp` + insert `profiles` | public |
| `api.auth.signIn` | `auth.signInWithPassword` | public |
| `api.auth.signOut` | `auth.signOut` | JWT |
| `api.sessions.create` | insert `sessions` + `session_players` (host row) — or RPC `create_session` | JWT |
| `api.sessions.join` | upsert `session_players` (read `sessions` for status) | JWT (guest = anon until profiles exist) |
| `api.sessions.leave` | delete `session_players` row for self | JWT / member |
| `api.sessions.update` | update `sessions` by `code` | JWT, host only |
| `api.sessions.delete` | delete `sessions` (cascade) | JWT, host only |
| `api.sessions.list` | select `sessions` where I'm host or player | JWT |
| `api.questions.import` | insert `questions` (bulk) + merge `categories` | JWT, host only |
| `api.questions.clear` | delete `questions` where `session_code = ?` | JWT, host only |
| `api.game.spin` | RPC `spin_round(code)` → picks category, upserts `rounds` | JWT, member |
| `api.game.reveal` | RPC `reveal_question(code)` → picks question, sets `used`, phase `revealed` | JWT, member |
| `api.game.answer` | RPC `mark_answered(code)` → append `history`, clear `rounds`, bump stats | JWT, member |
| `api.game.skip` | RPC `skip_round(code)` → clear `rounds`, bump `stats.skipped` | JWT, member |
| `api.game.invite` | insert `invitations` | JWT, member |
| `api.game.respond` | update `invitations.status` (only `to_id = auth.uid()`/my player id) | JWT, invitee |

The spin/reveal/answer/skip RPCs exist because they do server-side randomness
and multi-step updates atomically — keep the exact same return shapes the store
returns today (`spin → string|null`, `join → {ok, error?}`, rest → `void`).

## 4. Realtime (replaces cross-tab `storage` sync)

Today `useCrossTabSync()` in `store.ts` rehydrates on `window` `storage` events
(zustand `partialize` persists `profile`, `sessions`, `activeCode`).

Tomorrow, per open session:

```ts
supabase
  .channel(`session:${code}`)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions', filter: `code=eq.${code}` }, apply)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'session_players', filter: `session_code=eq.${code}` }, apply)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'questions',   filter: `session_code=eq.${code}` }, apply)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'rounds',      filter: `session_code=eq.${code}` }, apply)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'invitations', filter: `session_code=eq.${code}` }, apply)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'history',     filter: `session_code=eq.${code}` }, apply)
  .subscribe()
```

- **Server state** (fetched + subscribed): `sessions`, `session_players`,
  `questions`, `rounds`, `invitations`, `history`.
- **Local-only state** (stays in the store): `profile`, `activeCode`, `myId`.

## 5. Auth flow

- `api.auth.signUp` → `supabase.auth.signUp({ email, password, options: { data: { name } } })`
  then upsert the `profiles` row. `api.auth.signIn` → `signInWithPassword`.
  Same validation errors as today, same `{ ok, error? }` shape.
- JWT attaches automatically: supabase-js sends `apikey: <anon>` +
  `Authorization: Bearer <access token>` on every REST, RPC and Realtime
  request; RLS reads `auth.uid()`. `AuthProvider` already mirrors the session
  via `onAuthStateChange` and `useAuth()` exposes `session`/`user`/`signOut`.
- **Signed-in semantics stay profile-based** (guest vs email in the zustand
  `profile`); `signOut` clears the email and keeps the guest flag.
- `hasPassword` on the profile was **skipped**: `setProfile` lives in
  `store.ts` (read-only here), so the flag can't be persisted without touching
  it. If wanted later: add `hasPassword` to `Profile` in
  `features/game/types.ts`, to `setProfile` in `store.ts`, set `true` in
  `api.auth.signUp/signIn`. Never store the password itself — existence of a
  Supabase session/user is the signal.

## 6. Migration checklist

1. **Fill env** — copy `.env.example` → `.env`, set `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`, restart dev server. Confirm no
   `[supabase] Missing …` console error.
2. **Swap `api.ts` bodies** — replace each local-adapter body with the §3
   Supabase call (auth first, then sessions/questions/game). Keep signatures
   and return values byte-identical; nothing else imports change.
3. **Move sessions out of localStorage** — remove `sessions` (and later
   `activeCode`) from `partialize` in `store.ts`; hydrate from
   `api.sessions.list()` on boot; drop `useCrossTabSync()` once §4 Realtime
   is live.
4. **RLS policies sketch** (enable RLS on every table):
   - `profiles`: select/update where `id = auth.uid()`; insert on signup.
   - `sessions`: select where host or member (join `session_players`);
     insert where `host_id = auth.uid()`; update/delete where host.
   - `session_players`: select for session members; insert/delete for self
     (join gate) — host can remove others.
   - `questions`, `history`: select for members; write where session host
     (`questions.import`/`clear` are host-only; `history` written via RPC).
   - `rounds`: select for members; write only through SECURITY DEFINER RPCs
     (`spin_round`, `reveal_question`, `mark_answered`, `skip_round`).
   - `invitations`: select where `from_id`/`to_id` is me; insert as sender;
     update only `to_id = auth.uid()` (status columns restricted).
5. **Remove local adapters** — delete the store-delegating bodies once every
   method is server-backed; keep `api.ts` as the only import surface (pages
   must never call `supabase` directly).

## 7. Security notes

- **Never persist passwords client-side** — today `api.auth.*` only validates
  format; keep it that way (no password in zustand/localStorage).
- **RLS on every table from day one**; the anon key is public, so column-level
  auth is the real boundary, not the API layer.
- **Rate limits**: add Supabase rate limiting / Edge Function guards on
  `spin_round` and `join` (spam-prone); validate input lengths server-side.
- Host-only mutations (update/delete session, import/clear questions) must be
  enforced in RLS/RPCs, not just in the UI.
