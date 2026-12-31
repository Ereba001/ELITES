# ELITES — Backend Go-Live (Supabase)

ELITES ships local-first (zustand + `localStorage`). This runbook covers the
backend layer that makes it backend-connectable: schema, realtime multiplayer
sync, and the exact steps to go live. The client talks to Supabase only
through `src/lib/supabase.ts`, `src/lib/api.ts` and `src/features/sync/*`.

## Local mode vs backend mode

- **Local mode (default, no `.env`)**: the app fully works offline. Sessions,
  questions and profile persist in `localStorage` (zustand `persist`), tabs in
  the same browser converge via `BroadcastChannel` + `storage` events, and every
  Supabase path is a guarded no-op (§5). Nothing else changes.
- **Backend mode**: fill `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` and
  restart the dev server to flip on realtime sync (§1, §4): one `sessions` row
  per game, inbound `postgres_changes` + a 2 s outbound poll. Unconfigured
  builds never touch the network.

Import is unrelated to the backend: the CSV category column and the PDF upload
are client-side features (`src/lib/csv.ts`, `src/features/import/*`) that write
to the local store like any other edit.

## 1. Go-live steps (exact)

1. **Create the project** — <https://supabase.com> → *New project* → wait for
   it to finish booting.
2. **Run the migrations** — *SQL Editor* → run
   `supabase/migrations/0001_init.sql`, then
   `supabase/migrations/0002_sessions_api_grants.sql`. The second migration
   grants the API roles the SQL privileges required in addition to the RLS
   policies; it is safe to re-run. Sanity checks:
   ```sql
   select code, status from public.sessions;  -- empty result, no error
   select grantee, privilege_type
   from information_schema.role_table_grants
   where table_schema = 'public' and table_name = 'sessions'
     and grantee in ('anon', 'authenticated')
   order by grantee, privilege_type;  -- includes SELECT, INSERT and UPDATE
   select * from pg_publication_tables
    where schemaname = 'public' and tablename = 'sessions';  -- pubname = supabase_realtime
   ```
   If invite lookups return HTTP 401 with PostgreSQL error `42501` / “permission
   denied for table sessions”, apply `0002_sessions_api_grants.sql` to the
   connected Supabase project.
3. **Copy credentials into `.env`** — *Project Settings → API* → copy
   **Project URL** and **anon public** key over the placeholders:
   ```env
   # Get these from https://supabase.com → Project Settings → API
   VITE_SUPABASE_URL=https://<ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```
   `.env` is git-ignored (`.gitignore` lists `.env` / `.env.*` and keeps
   `!.env.example`). Never commit it; never put the service-role key in a
   `VITE_` var.
4. **Restart the dev server** (`npm run dev`, port 5173) — Vite reads `.env`
   at startup. Confirm the console no longer prints
   `[supabase] Missing VITE_SUPABASE_URL ...`.
5. **Verify sync** — open the app in two browser profiles. Create/edit/spin a
   session in one; within ~2 s the other converges. DevTools → Network shows
   `sessions` upserts only for sessions whose JSON actually changed.

## 2. Schema choice — one `sessions` row per game

`supabase/migrations/0001_init.sql` creates a **single `public.sessions`
table**: each game is one row — scalar columns for what the app filters/sorts
on, `jsonb` columns for the nested documents from `src/features/game/types.ts`.

| column | maps to `Session` |
| --- | --- |
| `code text PK` | `code` (`EL-XXXX`) |
| `host_id text` | `hostId` (per-tab UUID today) |
| `name / description / date / time / venue text` | same-named fields |
| `status text` + CHECK | `status` |
| `turn_index int` | `turnIndex` |
| `categories / players / questions / history / invitations jsonb` | same-named arrays |
| `round jsonb` (nullable) | `round` |
| `stats jsonb` | `stats` |
| `created_at / started_at / ended_at bigint` (epoch **ms**) | `createdAt / startedAt / endedAt` |
| `scheduled_at timestamptz` | reserved (not in `Session` yet; sync never overwrites it) |
| `updated_at timestamptz` | sync bookkeeping, set by the client on push (not in `Session`) |

Why one jsonb document row instead of normalized tables
(`session_players` / `questions` / `rounds` / …):

- The store already treats a `Session` as one document; a row mirrors it 1:1,
  so the outbound upsert and the inbound apply are lossless with no joins.
- One row = one realtime topic, one upsert per change — the simplest thing
  that works for a party game (dozens of sessions, tens of questions).
- `bigint` epoch-ms timestamps round-trip exactly against `Date.now()`
  (no `timestamptz` conversion drift); `updated_at` stays server-style
  `timestamptz` because only the server needs to read it.
- Normalized tables + per-table realtime remain the upgrade path once game
  logic must be server-authoritative (§6).

Indexes: `sessions_status_idx (status)`, `sessions_created_at_idx (created_at desc)`.

## 3. RLS — pragmatic party-game policy

RLS is enabled on `sessions` with three policies granting **`anon` and
`authenticated`** `select`, `insert` and `update` (`using (true)` /
`with check (true)`). **Justification:** ELITES sessions are joined *by code*
— the code is the capability. Whoever knows `EL-XXXX` is a participant; the
current app has no server-side user identity for players (ids are per-tab
UUIDs, guests never sign in). Per-user RLS would lock out exactly the flow the
app ships today. This is a deliberate v0 trade-off: open table, gated later by
auth (§6). Note there is intentionally **no `delete` policy** — the client
never issues remote deletes yet.

## 4. How sync works (`src/features/sync/*`)

Every path is guarded by `isSupabaseConfigured()`; unconfigured means zero
behavior change.

**Inbound (realtime)** — `RealtimeSync.tsx` subscribes once:

```ts
supabase.channel('elites:sync')
  .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'sessions' },
      payload => apply parseRow(payload.new) via useGame.getState().updateSession(code, parsed))
```

`rows.ts::parseRow` converts snake_case columns + jsonb back into the
`Session` shape (field order matches `createSession`, so hashes stay stable).
After applying, the resulting store row is hashed into `lastSent`.

**Outbound (2 s poll fallback)** — same component runs `setInterval(2000)`:
for every `useGame.getState().sessions` entry, if
`hashSession(session) !== lastSent.get(code)` → `getPushHandler()(code, session)`
→ `api.sessions.push` → `supabase.from('sessions').upsert(row, { onConflict: 'code' })`.
On success the hash is recorded; on failure it is not, so the next tick
retries. Unchanged sessions are never written.

At startup, locally cached sessions are looked up remotely before they can be
pushed. The remote row replaces a cached copy when present; this prevents an
old browser snapshot from overwriting the current player list or game turn.
Joining by code also refreshes the session from Supabase before adding the
player.

**Loop prevention** — the `lastSent: Map<code, hash>` in `push.ts` is updated
(a) after every successful outbound push, and (b) after every inbound apply,
always using the hash of the *store* object. An echo of our own write
therefore matches `lastSent` and is never re-upserted; a remote write is
applied once and only pushed back if it later changes locally. Both sides hash
store-state objects with the same `hashSession`, so key order can never cause
a spurious mismatch.

**Instant push (future store wiring)** — `push.ts` exports
`registerPushHandler` / `getPushHandler`, and the Supabase upsert
(`pushSession`, which dedups via `lastSent`) is registered as the default
handler at module load. When the store later wants zero-latency sync it calls
`getPushHandler()?.(code, session)` right after mutating — the 2 s poll stays
as the fallback and dedup prevents double-writes.

**Conflict model** — last write wins per row (whole document). Two devices
editing the same session inside the 2 s window: the later upsert overwrites.
Acceptable for a party game; server-authoritative RPCs are the hardening path.

**`api.ts`** — `api.sessions.push(code, session)` was added to the existing
sessions layer; every other export is unchanged (still local adapters).

## 5. Local-only fallback

- No `.env` (or empty vars) → `isSupabaseConfigured === false`; the exported
  `supabase` is a typed throwing proxy — never a junk client.
- `RealtimeSync`'s effect returns immediately: no channel, no interval.
- `pushSession` and `api.sessions.push` return before any network call.
- Store, pages and auth behave exactly like the device-only build.
- Caveat: placeholder values in `.env` count as *configured* — the client will
  attempt (and fail) sync until real credentials replace them.

## 6. Remaining hardening (not in this pass)

1. **Auth** — wire `api.auth.signUp/signIn` to `supabase.auth.*`, persist a
   `profiles` table, make `host_id` / player ids = `auth.uid()`.
2. **Per-user RLS** — replace the open policies: `sessions` select/insert
   where host or member (via a `session_players` table), update/delete
   host-only; add a `delete` policy; validate `status` transitions server-side.
3. **Session discovery** — inbound only *updates* rows the device already
   holds (`updateSession` no-ops otherwise) and only listens for `UPDATE`.
   Joining on a fresh device needs `api.sessions.list()` → select-by-code plus
   an `INSERT` listener.
4. **Server-authoritative game logic** — move spin/reveal/answer/skip into
   `SECURITY DEFINER` RPCs (server randomness + atomicity) so concurrent
   clients stop relying on whole-document last-writer-wins.
5. **Rate limits / input validation** server-side; never ship the service-role
   key to the client.

## 7. File map

| file | role |
| --- | --- |
| `.env` | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (git-ignored) |
| `supabase/migrations/0001_init.sql` | schema + RLS + realtime publication |
| `supabase/migrations/0002_sessions_api_grants.sql` | API-role table privileges for lookup and sync |
| `src/lib/supabase.ts` | client + `isSupabaseConfigured` (read-only here) |
| `src/lib/api.ts` | data-access layer; `sessions.push` added |
| `src/features/sync/rows.ts` | `Session` ⇄ row conversion + `hashSession` |
| `src/features/sync/push.ts` | push-handler registry + deduped Supabase upsert |
| `src/features/sync/RealtimeSync.tsx` | inbound channel + 2 s outbound poll |
| `src/features/auth/AuthProvider.tsx` | mounts `<RealtimeSync />` |
