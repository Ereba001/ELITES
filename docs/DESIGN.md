# ELITES — Design System

> Text wordmark only: **ELITES** in Inter Tight. No logo icon anywhere.
> Primary reference: `design-references/screenshots/New folder/` — futuristic, modern, colorful mobile UI.
> Typography/structure study: the Apple Vision Pro concept site (`C:\Users\EREBA\Desktop\test` — read-only), used for editorial type and list craft in light mode.
> Supporting case studies: `design-references/screenshots/`. This document is the contract for all screen work. PRD = `docs/GET_TOGETHER_PRD.md`.

---

## 1. Art direction thesis

**"Futuristic modern colorful — paper by day, obsidian by night."**

ELITES ships a vivid, high-contrast mobile UI: light mode keeps the editorial paper/ink craft (Inter Tight headlines, hairline lists, one action blue), while dark mode is a first-class theme (`.dark` on `<html>`, `@custom-variant dark`, system-aware via `ThemeContext`/`ThemeToggle`). Color is used generously but structurally: violet→blue gradient hero, four gradient quick-action tiles, a 10-color categorical wheel, and colored stat/section accents — never decorative noise. Hierarchy comes from type scale, surface elevation, and one dominant action per screen.

| Source pattern | What we take |
|---|---|
| `New folder` refs | gradient hero card, 2×2 gradient action tiles, rounded glass surfaces, colorful category chips, confident 15–17px semibold labels |
| AVP reference | Inter Tight display type, negative tracking, hairline grouped lists, pill CTAs, glass nav |
| Theme system | `ThemeContext` (light/dark/system, `elites-theme` key) + `ThemeToggle` (Sun → Moon → Monitor) in Profile → Appearance |

**Rejected (anti-slop):** generic 3-equal-card dashboards, gratuitous gradients/glass everywhere, emoji-as-icons, dead placeholder controls, fake metrics, unlabeled icons, medium-sized everything (commit to big or small).

**AI-slop tells researched (2026) — banned outright:**
- Template hero (pill badge + centered headline + two buttons) — hero is one dominant gradient card with a single primary CTA
- Glowing blobs / multiple radial glows — one `hero-glow` max per screen
- Tiny uppercase label above *every* heading — mono micro-labels only for functional status (`LIVE`, `HOST ONLY`, `ROOM CODE`); `SectionLabel` = sentence-case 15px semibold ink
- Generic sparkle/star icons (`Sparkles`, `Star`, `Zap` as decoration) — Lucide icons must denote meaning
- One uniform radius/shadow on everything — cards 18px, buttons full pill, chips pill; shadows only on lifted controls (segmented active, FAB)
- Uniform icon+title+one-line card grids — Home uses a 2×2 gradient tile grid + real stat tiles + a recent list; other lists stay grouped rows
- Light-only hover styles — every `hover:bg-black/*` needs a `dark:hover:bg-white/[…]` twin

---

## 2. Color tokens (`src/index.css` @theme)

Light mode (`:root`) — unchanged Apple-adjacent base:

| Token | Hex | Role |
|---|---|---|
| `bg` | `#FFFFFF` | page background (paper) |
| `elevated` | `#F5F5F7` | mist panels, secondary surfaces |
| `surface` | `#FFFFFF` | cards, sheets, inputs |
| `glass` | `rgba(255,255,255,0.82)` | blurred nav/sheet chrome |
| `glass-line` | `rgba(0,0,0,0.06)` | border on glass surfaces |
| `line` | `#E3E3E8` | hairline borders/dividers |
| `ink` | `#1D1D1F` | primary text |
| `muted` | `#6E6E73` | secondary text |
| `accent` | `#0071E3` | primary CTA, links, active nav |
| `accent-hover` | `#0077ED` | primary CTA hover |
| `accent-2` | `#2997FF` | bright blue — focus rings, dots |
| `accent-3` | `#FF3D8A` | pink (danger-adjacent highlights) |
| `warning` | `#B45309` | paused/warn (dark amber for light bg) |
| `success` | `#1E8E3E` | completed/online (dark green for light bg) |

Dark mode (`.dark`, activated by `@custom-variant dark (&:where(.dark, .dark *))`):

| Token | Value | Role |
|---|---|---|
| `bg` | `#0B0B10` | obsidian page background |
| `elevated` | `#14141C` | raised panels |
| `surface` | `#17171F` | cards, sheets, inputs |
| `glass` | `rgba(20,20,28,0.82)` | blurred nav/sheet chrome |
| `glass-line` | `rgba(255,255,255,0.10)` | border on glass surfaces |
| `line` | `rgba(255,255,255,0.10)` | hairline borders/dividers |
| `ink` | `#F5F5F7` | primary text |
| `muted` | `#9A9AA8` | secondary text |
| `accent` | `#0A84FF` | primary CTA (iOS blue for dark) |
| `accent-hover` | `#3295FF` | primary CTA hover |
| `accent-2` | `#2997FF` | focus rings, dots |
| `accent-3` | `#FF5C9A` | pink highlights |
| `warning` | `#FBBF24` | paused/warn |
| `success` | `#34D399` | completed/online |

Also set: `color-scheme: dark` in `.dark`. Theme persists in `localStorage` key `elites-theme` (`light` \| `dark` \| `system`, default `system`), applied as `.dark` class on `<html>`, with a `matchMedia` listener for live system changes.

Rules: **no gradient CTAs** (flat `bg-accent`); gradient *surfaces* allowed only on Home hero + quick-action tiles. Borders = `line` / `glass-line` — never raw `white/*` on light surfaces or `black/*` on dark. On white text always use darkened tint text (`#004999`, `#c2185b`, `#1e8e3e`, `#b45309`) — never pale accent hexes. Dark tint texts use bright hexes (`#ff6b9d`, etc.). Every light-only hover (`hover:bg-black/…`) must have a `dark:hover:bg-white/…` twin. One `hero-glow` per screen max.

## 3. Typography

- Display/headings: **Inter Tight** 600 (`font-display`), tight leading, negative tracking — h1 hero = `clamp(34px,9vw,42px)` / `leading-[1.05]` / `tracking-[-0.035em]`; section h2 = 15px semibold `tracking-[-0.01em]`.
- Body/UI: **Inter** 400–500, 14–16px, body `letter-spacing: -0.005em`; lede = 18px medium `tracking-[-0.015em]` muted.
- Micro-labels: **JetBrains Mono** 11–12px, `uppercase tracking-widest` — **functional status only** (e.g. `LIVE · ROUND 3`, `HOST ONLY`, `ROOM CODE`), never above routine headings. `SectionLabel` = sentence-case 15px semibold ink.
- Question text on Play = display 24–28px, the largest object on screen.

## 4. Layout & shell

- Mobile-first, `max-w-lg` centered column, 20–24px gutters, `min-h-svh`.
- Bottom nav (PRD §4): **Home · My Sessions · JOIN (center, raised blue FAB) · Profile**. Glass surface (`bg-glass` + blur), hairline top border, safe-area padding. Active = `text-accent`.
- **Live-game exception**: while `status` is `live|paused` and the current user is in `session.players`, the nav is replaced by a fixed Leave bar (`h-16`, session name + `ROUND n · n players` mono, "Leave game" pill → `leaveSession` + navigate `/`). Leaving mid-game is always possible; rejoin from session details.
- Top: ELITES wordmark (Inter Tight 600, small, left) — no icon.
- Offline: thin banner under header when `navigator.onLine === false`.
- Touch targets ≥ 44px.

## 5. Components (`src/components/ui.tsx`)

| Component | Notes |
|---|---|
| `Button` | **pill** (`rounded-full`), medium 500 weight; primary = flat `bg-accent` hover `bg-accent-hover`, active scale 0.98; secondary = surface + hairline; ghost; danger; success. Sizes sm(36)/md(44)/lg(48). Loading spinner. Focus-visible ring. |
| `Input` | sentence-case 13px label, white bg, `border-line`, radius 12, focus = accent border + `ring-accent/30`; error text `#c2185b`; hint muted. |
| `Card` | `bg-surface rounded-[18px] border-line p-4`, hover hairline darkens. |
| `Sheet` | bottom sheet, slideUp, hairline top, dark backdrop — used for Ask Someone, invites. |
| `Avatar` | initials, hashed color from palette, optional host crown / ring. |
| `Chip` | toggleable pill; selected = `bg-accent/10 border-accent text-accent`; `aria-pressed`. |
| `Badge` | status tones on light tints with darkened text: draft/muted, scheduled/`#0060cc`, live/`#1e8e3e`, paused/`#b45309`, completed/muted, cancelled/`#c2185b`. |
| `EmptyState` | mist icon tile + title + hint + CTA. Every list needs one. |
| `Stat` | mist tile, hairline, big 24px semibold value + 13px label. |
| `SectionLabel` | sentence-case 15px semibold ink. |
| `ThemeToggle` | `features/theme/ThemeToggle.tsx`; cycles Sun → Moon → Monitor, `h-10 w-10`, `aria-label="Toggle theme"`; state via `useTheme()` from `features/theme/ThemeContext.tsx`. |

## 6. Signature elements

1. **Editorial hero**: big Inter Tight headline with −0.035em tracking + muted lede + `blue pill` primary + `blue text link ›` (chevron nudges 3px on hover). No glow card behind it.
2. **Hairline grouped list**: `rounded-[18px] border-line` container, rows separated by `border-t border-line`, 14px/16px padding, trailing badge + chevron `#c7c7cc`.
3. **iOS segmented control**: `rounded-full bg-black/[0.05] p-1`, active segment = white pill + `shadow-[0_1px_3px_rgba(0,0,0,0.12)]`.
4. **`hero-glow` (light)**: white card + hairline + faint blue radial (`rgba(0,113,227,.07)`) — at most one per screen (Play question, Join CTA, Summary headline).
5. **Wheel** (`src/features/wheel/Wheel.tsx`): custom SVG, 10 vivid segments cycled from `['#7C5CFF','#2563EB','#0D9488','#16A34A','#F59E0B','#EA580C','#E11D48','#DB2777','#4F46E5','#0891B2']`, white weight-800 radial labels at 0.64R with +180° flip (never upside-down), `paintOrder:'stroke'` halo, dark bezel ring `#14141C` + white edge, `#0A84FF` glow hub (r=44), top pointer, 4.2s spin. Hero object of Play.
6. **Status micro-chip**: mono uppercase + colored dot; `LIVE` pulses.
7. **Player row**: avatar + name + status chip — lobby, invites, summary.

## 7. Per-screen specs (MVP routes)

| Route | Screen | Must-have |
|---|---|---|
| `/` | Home (dashboard) | Two-line greeting (time-based "Good morning/afternoon/evening" + "Welcome back, name"), avatar + hosted chip, **violet→blue gradient hero card** (active session → Enter/Resume, else Start a new night), **2×2 gradient quick-action tiles** (violet Create / blue Join / teal Import / amber History), 3 stat tiles, 3 recent sessions + EmptyState, staggered motion, `pb-28` |
| `/login` | Auth | Standalone: back pill, ELITES editorial wordmark, iOS segmented Sign in/Sign up, paper form (no card), blue pill CTA, hairline divider + guest secondary, 12px footnote |
| `/profile` | Profile & settings | Avatar, name/email edit, guest badge, stats, clear-data |
| `/history` | My Sessions | Status-filtered list, each row: name, code (hidden while draft/scheduled), date, badge, tap → details |
| `/new` | Create session | Form: name, description, date, time, venue + category chips; one full-width Create CTA |
| `/s/:id` | Session details (host hub) | Status badge, meta, actions: Edit / Manage questions / Import / **Start** (or Resume/End by status), share code; room code shown once status leaves draft/scheduled (dashed "No room code yet" note while draft/scheduled); empty deck shows a dashed card with a **Generate default questions** button |
| `/s/:id/edit` | Edit session | Prefilled form → `updateSession`; editable only while draft/scheduled, later statuses get an "Editing is closed" lock screen |
| `/s/:id/manage` | Category & question manager | Tabs: Categories (add/remove chips) · Questions (list, add, delete) |
| `/s/:id/import` | Upload questions | Dropzone/paste → CSV/TXT/MD/TSV/PDF via `parseQuestionDocument` (PDF extracted client-side with a dynamic `pdfjs-dist` import); DOCX/XLSX chips shown as coming soon; scanned/image-only PDFs rejected with a toast ("Scanned PDFs are not supported") |
| `/s/:id/import/review` | Import review | Parsed rows, per-row delete, category remap, Confirm → `importQuestions` |
| `/s/:id/lobby` | QR lobby | Big mono room code + QR (`qrcode.react`, encodes `joinUrl`) only while live/paused; draft/scheduled shows a dashed "No room code yet" note instead; player stack, invite sheet, host: Start game; participant: waiting state |
| `/join` | Join session | Code input (default mode) + Scan tab (camera `BarcodeDetector`→`zxing-wasm`, always-visible manual fallback); reads `?code=` |
| `/s/:id/play` | Play | Turn-based spin: any player spins when it is their turn (`spinnerId`); Spin is blocked while a round is active or status is not live; only the spinner can Reveal/Answer/Skip/AskSomeone; others see read-only question + invitation controls (pending → Accept/Decline); spinner-only UI `opacity` dim on wheel, no `0.35` blackout; phase machine: spin → category flash → Reveal Question → question card (largest) + Answered/Skip + Ask Someone → next spin; end → summary |
| `/s/:id/summary` | Summary | hero-glow headline, stats (questions/answered/time), ranked player rows, Share + New session CTAs |

Ask Someone = `Sheet` listing players (avatar rows, invite buttons) + pending invitations with accept/decline. Incoming invites arrive as `sonner` toasts + badge.

## 8. Motion

- Transitions: 150–250ms ease-out for state; sheet 250ms slideUp; wheel 4.2s `cubic-bezier(.16,1,.3,1)` (handled inside Wheel).
- Question reveal: scale 0.96→1 + fade, 200ms (`motion/react` allowed).
- Hover: text links nudge chevron 3px; buttons darken, no bounce.
- `prefers-reduced-motion`: kill wheel spin duration (snap), disable pulse/glow animation (CSS guard in index.css).
- No parallax, no infinite decorative animation.

## 9. States (every screen)

- **Loading**: button spinner; no full-page spinners needed (local store).
- **Empty**: `EmptyState` with real CTA (e.g. My Sessions → "Create your first session").
- **Error**: inline under field (`Input` error) or `sonner` toast for actions (join failure, import parse fail).
- **Offline**: AppShell banner; actions still work locally (localStorage), banner is informational. Tabs in the same browser converge via `BroadcastChannel` (`features/game/sync.ts`) plus `storage` event rehydrate (`useCrossTabSync`).
- **Permission denied (camera)**: scanner pane shows explanation + focuses manual code input.

## 10. Anti-slop checklist (run before shipping)

- [ ] Every button navigates, calls a store action, or shows explicit disabled/loading state
- [ ] One hero glow max per screen; **zero gradient CTAs** (flat blue only)
- [ ] No emoji icons — Lucide only; no decorative `Sparkles`/`Star`/`Zap`
- [ ] No lorem/fake stats — numbers come from store
- [ ] Mono uppercase micro-labels only for functional status; `SectionLabel` sentence-case
- [ ] All list screens have empty states
- [ ] Question text is the largest element on Play
- [ ] 44px touch targets, visible focus rings
- [ ] Status colors consistent (table in §2); no pale accent text on white
- [ ] Reduced-motion respected
- [ ] No pill-badge+centered-headline+two-buttons template hero
- [ ] No uniform icon+title+one-line card grids — grouped rows/lists with real data
- [ ] No `border-white/*` / `bg-white/*` dark leftovers on light surfaces
- [ ] Every light hover has a `dark:hover` twin (`dark:hover:bg-white/[0.05–0.07]`)
- [ ] Live game (`status live|paused` + I'm a player): bottom nav replaced by Leave bar (session name, ROUND n · n players, "Leave game")
- [ ] Bottom nav hidden during live game; Leave → home; rejoin from session details

---

## 11. Import formats

Host-only import at `/s/:id/import`. Parsed rows go to `/s/:id/import/review` (per-row delete, category remap) and are only added after Confirm. Parser: `src/lib/csv.ts` (`parseQuestionDocument`).

| Format | Behavior |
|---|---|
| CSV / TSV | Header row, case-insensitive, any column order: text from `question` / `text` / `prompt`, category from `category` / `categories` / `topic`, optional type from `type` / `tag`. Headerless fallback: two-column `category, question` rows (three-column `category, question, type` also accepted). Delimiters: comma, semicolon or tab (auto-detected from the first lines). Quoted cells may contain the delimiter; `""` escapes a quote. BOM and CRLF tolerated. |
| TXT / MD | One question per line. `Category: X` (or `Category - X`) lines switch the current category. Trailing tags `[personal]`, `[ask_someone]`, `[general]` set the question type. Numbered prefixes (`1. `, `2) `) are stripped. |
| PDF | Text-based PDFs only, extracted client-side with `pdfjs-dist` (dynamic import, Vite worker). Lines ending in `?` become questions; a short label line (≤40 chars, no `.` `!` `?`) directly before a `?` line becomes a `Category:` marker; existing `Category:` markers pass through. Scanned/image-only PDFs extract no text and are rejected with a toast. |
| DOCX / XLSX | Shown on the dropzone as coming soon; not accepted. |

Rows without a category fall back to the first known session category, else `General`. Categories that do not match a session category are flagged `unmatchedCategory` for remap on the review page. Both CSV category columns and PDF extraction are client-side features; they do not touch the backend (see `docs/BACKEND.md`).
