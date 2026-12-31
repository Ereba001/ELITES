# Get-Together — Implementation Plan

Synthesized from `GET_TOGETHER_PRD.md` + research in `docs/research/` + `design-references/`.
Date: 2026-12-29 · Status: ready to execute

---

## 1. Stack (locked)

| Layer | Choice | Notes |
|-------|--------|-------|
| Build | Vite 8 + React 19 + TS | `create-vite` react-ts template, Node 20.19+ |
| Styling | Tailwind CSS 4 | `@tailwindcss/vite` plugin, CSS-first `@import "tailwindcss"`, no config file |
| Routing | react-router **v7** (Data mode) | NOT v8 |
| Motion | `motion` v15 | `import { motion } from "motion/react"` |
| Backend | Supabase free tier | Auth, Postgres+RLS, Realtime Broadcast, Storage |
| QR gen | `qrcode.react` | SVG, zero deps |
| QR scan | native `BarcodeDetector` → `zxing-wasm` fallback | feature-detect |
| Forms | react-hook-form + @hookform/resolvers + zod v4 | |
| State | zustand (client) + Supabase (server) | |
| Toasts | sonner | |
| Icons | lucide-react | |
| Wheel | **custom SVG/CSS + motion** | no wheel library |
| Hosting | Vercel Hobby | env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` only |

Full versions: `docs/research/libraries.md` (§1.1–1.15). XLSX installs from SheetJS CDN (npm stale).

---

## 2. Architecture decisions (from research)

1. **Realtime = private Broadcast per session** (`session:{id}`, `config: { private: true }`) + Presence for online status. Postgres Changes is NOT the sync path. Clients re-fetch authoritative state via RPC/select after every event. Policies on `realtime.messages` (see `supabase-realtime.md` §1).
2. **All gameplay mutations = SECURITY DEFINER RPCs**, each locking the session row `FOR UPDATE` first (order: session → round → participants). Direct client DML revoked on `game_rounds`, `used_questions`, `session_events`. Signatures: `supabase-realtime.md` §2.
3. **RLS**: members read session scope; host configures; writes function-mediated. Policy outline per table: `supabase-realtime.md` §3.
4. **Join tokens**: SHA-256 hash only in DB, 15–60 min expiry, rate-limited (token-bucket, key on IP), rotated/revoked on `end_session`. `supabase-realtime.md` §4–5.
5. **Auth**: single module-scope `createClient`, `onAuthStateChange` uses the `session` arg directly (never `getSession()` inside callback). `supabase-realtime.md` §6.
6. **Design direction**: "Neon Lounge" primary — palette/tokens in `ui-inspiration.md` §5; per-screen directions §2; components from React Bits / Magic UI / 21st.dev (§8), all MIT (verify per pick).

---

## 3. Database schema (10 tables)

`profiles`, `sessions`, `categories`, `questions`, `session_participants`, `game_rounds`, `used_questions`, `contribution_invitations`, `session_events`, `question_imports`
(+ `rate_limits` / `private.rate_buckets` for join limiting).

Migration order: profiles → sessions + participants → categories/questions (import) → game_rounds + used_questions → invitations → events → RPCs → RLS → realtime policies → revokes/grants.

---

## 4. Phases

### Phase 0 — Repo & docs ✅
PRD, research, design references, this plan.

### Phase 1 — Scaffold (next)
1. `npm create vite@latest . -- --template react-ts` (project root, keep docs/)
2. Install: tailwindcss @tailwindcss/vite · react-router · motion · @supabase/supabase-js · zod react-hook-form @hookform/resolvers · zustand · sonner · lucide-react · qrcode.react zxing-wasm
3. Configure: `vite.config.ts` (+ tailwind plugin), `src/index.css` (`@import "tailwindcss";` + theme tokens from `ui-inspiration.md` §5), `.env.example`, path alias `@/`
4. Shell: router (routes below), Supabase client + AuthProvider, zustand stores stubs, base layout (bottom nav + outlet), design tokens as Tailwind theme vars
5. Git init + first commit checkpoint

**Routes (v1):** `/` home · `/login` · `/new` create session · `/s/:id` lobby · `/s/:id/play` game (wheel→question→ask) · `/s/:id/summary` · `/join` (QR/manual) · `/history` · `/import` (host question import)

### Phase 2 — Database & RPCs
Supabase project → migrations for §3 → RPCs per `supabase-realtime.md` §2 → RLS §3 → realtime policies §1 → revokes → seed categories/questions (deterministic import parse, no AI) → smoke-test with SQL editor.

### Phase 3 — Core gameplay (vertical slice)
Auth (email/password) → create session → join (code + token + QR display) → lobby (participants, Presence) → spin (backend-random category, animated custom wheel) → reveal question → ask-someone invitation flow → complete round → repeat until exhaustion → summary → end session. Broadcast events wired; every mutation = RPC then refetch.

### Phase 4 — Contributions & content
Question import (PDF via pdfjs-dist, DOCX via mammoth, CSV/XLSX via papaparse/xlsx — deterministic parsers, review-before-commit) + invitation accept/decline + contribution toast.

### Phase 5 — Polish
Motion pass (wheel spring, card reveal, toasts, confetti on summary), dark Neon Lounge visuals, reduced-motion support, QR scanner UI, empty/error states, mobile QA (44px targets, safe-area).

### Phase 6 — Ship
Env vars on Vercel, preview deploy, acceptance test vs PRD §22, README.

---

## 5. Acceptance gates (per phase)
- **P1:** `npm run dev` boots; all routes render; tailwind tokens applied; supabase client reads env.
- **P2:** SQL tests pass: single-active-round invariant, token join, RLS denial for non-members, RPC-only writes.
- **P3:** two-browser test: host spins, guest sees category without refresh; no duplicate questions; invite flow works.
- **P6:** PRD §22 checklist green on mobile viewport.

---

## 6. Risk register
| Risk | Mitigation |
|------|------------|
| Realtime race on spin/reveal | session-row `FOR UPDATE` in every RPC (research §2) |
| Token leakage in QR | hash-only storage; short expiry; HTTPS only |
| Free-tier 200 realtime connections | fine for MVP; document Pro trigger at ~150 peak |
| xlsx npm stale | install from SheetJS CDN (libraries.md §1.5) |
| QR scan insecure context | HTTPS required; feature-detect; graceful manual-code fallback |
| Heavy libraries bundle size | lazy-route `/import` (parsers), zxing-wasm dynamic import |
