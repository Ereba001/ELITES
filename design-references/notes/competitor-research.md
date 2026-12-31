# Competitor Research — Party Game UX (for ELITES / Get-Together)

Research-only. Sources: local refs + web (help docs, press, design guides). Date: 2026-12-31.
Companion to `ui-inspiration.md`. PRD source of truth: `docs/GET_TOGETHER_PRD.md`.

---

## 0. Local screenshot observations

| Ref | What I see |
|-----|-----------|
| `ref-kahoot.png` | Kahoot marketing site: purple brand header with 5 equal-weight icon tabs — **Discover / Study / Play / Make / Join** — then a plain hero ("Make learning awesome!") and tier cards. Lesson: "Make" (create) and "Join" (play) are peer-level nav verbs; cookie banner covers content (do better). |
| `ref-jackbox.png` | jackbox.tv mobile join screen: dark navy canvas, bright blue bar, **only two inputs** — `ROOM CODE` ("ENTER 4-LETTER CODE") and `NAME` ("ENTER ONE NAME") — one big `PLAY` button, then a title carousel. No password, no signup. Lesson: join flow ≤ 10 seconds, two fields, one CTA. |
| `New folder/QuizKwik…jpg` | Dark gamified dashboard: greeting + coin pill header, **gradient hero card** ("WEEKLY CHALLENGE" with live countdown pill), a `Live Quiz` card with green `LIVE` badge + 3-stat grid (winning amount / winners / entry) + `Start Now`, then `Today Quizzes` grid of small cards each with `Join Now`, ambient red glow behind cards, 4-icon bottom nav. |
| `New folder/Quiz Games Application…jpg` | Light playful dashboard: greeting + coin pill, purple **gradient hero card** ("king of the Quiz"), 3 colorful action tiles (Join Quiz / Leaderboard / Achievements), orange **Daily Quiz hero card** with white `Join a quiz` pill, `Browse Smart!` list section, bottom nav with **center raised purple FAB (+)**. |
| `New folder/Vocabulary Based Game App UI.jpg` | Warm onboarding: `SIGN IN WITH FACEPLAY / SIGN IN WITH EMAIL` stacked pills; dashboard with Rank/Points stat cards, `CREATE A NEW GAME` orange pill CTA, hexagonal level grid with % bar; leaderboard with **podium (crown on #1) + ranked rows**, `Weekly / All Time` toggle, pill-shaped blue bottom nav. |

---

## 1. Per-app breakdowns

### 1.1 Jackbox Party Packs — the room-code + second-screen model
- **Core loop:** host launches pack on TV/PC → lobby shows **4-letter room code** → everyone opens jackbox.tv on their phone → enters code + name → `PLAY` → host starts → phone = private input panel (type/draw/vote), TV shows question, timer, results ([how-to-play](https://www.jackboxgames.com/how-to-play), [join FAQ](https://support.jackboxgames.com/hc/en-us/articles/15794759479959-How-do-I-join-a-game)).
- **Host/player split:** **one screen runs the game; phones are controllers.** Host device is the *authority* — rules, timers, animation, scoring live there; if it drops, phones can't continue ([techyorker explainer](https://techyorker.com/how-jackbox-games-work-players-phones-and-audience-mode-explained)).
- **Spectator:** past the player cap (e.g. Quiplash 3–8 players) extras join as **Audience** — read-only on prompts but **affects votes** ([Quiplash page](https://www.jackboxgames.com/games/quiplash)). No account needed; one user per browser/device; **rejoin by re-entering code + name** if a phone dies.
- **Pacing/locks worth copying:** phones show **"waiting for other players"** states while the TV shows the question; the host screen acknowledges join/answer receipts; **extended-timer options** for remote/slow groups; passworded rooms to stop code-sniping streams ([remote play FAQ](https://support.jackboxgames.com/hc/en-us/articles/15794770038423-Can-I-play-Jackbox-Games-remotely)).

### 1.2 Kahoot — host-controlled live pacing
- **Core loop:** create (or import) → host clicks Start → lobby shows **game PIN** + nickname list → host picks Classic/other mode → question + options on shared screen, players tap answers on devices → leaderboard between questions → podium ([host guide](https://support.kahoot.com/hc/en-us/articles/360039422694)).
- **Host vs player screens:** host screen = question, controls, settings gear (bottom-right), leaderboard; player screen = 4 colored answer buttons + timer + score. Host sees "N of M answered" progress; players see only their own correctness ([live settings](https://support.kahoot.com/hc/en-us/articles/115016055107)).
- **Pacing controls worth copying:** per-question **timer 5s–4min** (incl. 15s) with **"Apply to all questions"**; **turn points off** for chill rounds; **Accuracy experience = unlimited time**; **Professional experience = host clicks next** (fully manual pace, no auto-advance) ([feature updates](https://support.kahoot.com/hc/en-us/articles/32601683697053), [event playbook](https://support.kahoot.com/hc/en-us/articles/42321615442707)); settings persist across games; **randomize question order / answer order** toggles.
- **Lock pattern:** during answer window players cannot change device screens; host cannot advance until timer or all-answered (host can force-advance via settings).

### 1.3 Psych! (Evergreen) & Heads Up — invite + answer + control
- **Psych!:** everyone installs app → host picks deck → **room code** on host's screen → others enter code → question appears on **every** phone → everyone types a **fake answer** under a short timer → answers shuffle **anonymously** → all vote → reveal who wrote what + scores ([walkthrough](https://www.iofreeonline.com/ios/game/psych-outwit-your-friends/pages/walkthrough.html), [rules](https://tableparty.io/psych/rules)). Equal phones; host only starts rounds. Rule gem: **you can't vote for your own answer**.
- **Heads Up:** **one device, one controller** — the guesser holds the phone to their forehead, screen out; the group shouts clues; **tilt down = correct, tilt up = pass**; 60-second rounds; phone passes to next team; app auto-scores ([App Store](https://apps.apple.com/us/app/id623592465), [rules FAQ](https://www.playnesta.com/guides/heads-up-rules-faq)). Takeaway: **single physical owner of the active device = obvious, uncontestable turn control.**

### 1.4 Quiplash — private input → public anonymous vote (read-only moments)
- **Two phases per round:** (1) **entry** — private on your phone, timer, "safety quip" fallback if you blank; (2) **voting** — answers appear **side-by-side, anonymous**, on the shared screen; non-authors vote; then **names + vote split reveal**; scoreboard between rounds ([rules](https://quiplash.org/rules), [Jackboxpedia](https://jackbox.wiki/wiki/Quiplash)).
- **Read-only discipline:** while entry runs, your phone shows input + "waiting for X players"; while others vote on *your* answer, your phone is locked to a "waiting" state. Final round: everyone answers the same prompt, **3 votes, never your own**.
- **Moments worth stealing:** JINX (identical answers → zero points) as a fun dead-end state; anonymous-until-voted to kill bandwagon bias; round scoreboard as a breathing beat before the next round.

### 1.5 Wheel / spin-the-wheel apps — who spins, what locks
- **AllSpinWheels:** big `SPIN THE WHEEL` button → label flips to **"Spinning"** → **entry list is locked during the spin, unlocks when the wheel stops** → red top pin points at winner ([allspinwheels.com](https://allspinwheels.com/)).
- **SpinAndWheel:** result is drawn from **crypto RNG *before* the animation starts** (animation can't alter fairness); **entries box locked while turning**; default 3.5s easeOutQuart; result modal → spin again / remove winner ([guide](http://spinandwheel.com/guide)).
- **spinwheel.party:** "whoever spins, everyone sees the same result" via shared link; spin duration presets **2 / 5 / 10s**; history log of every spin ([spinwheel.party](https://spinwheel.party/en)).
- **Party Arena (pomodorotimers):** **"Fair Pick locks the winner before the wheel moves, then lands on that result"**; **players take turns spinning** (hot-seat mode); confetti + winner card + "next turn" ([pomodorotimers](https://pomodorotimers.com/en/spin-the-wheel)).
- **FairWheel:** draw computed before wheel turns; **"Remove after spin"** = no-repeat; full-screen present mode for rooms ([fairwheel.app](https://fairwheel.app/)).

### 1.6 Question-set import — how hosts bulk-upload
- **Kahoot (gold standard):** official **.xlsx template** (columns: Question, Answer 1–4, Time limit, Correct answer(s)) → creator → **Add → Import → Import spreadsheet** → **auto error check: fix or drop flagged rows** → instant cards ([import doc](https://support.kahoot.com/hc/en-us/articles/115002812547), [template](https://kahoot.com/files/2018/08/KahootQuizTemplate-3.xlsx)). Constraints: .xlsx <1MB, ≥2 answers, char limits enforced *in the sheet* (red text) before upload.
- **Quizlet:** **no CSV file upload** — paste text; separators: comma/tab/dash between term–definition, semicolon/newline between rows; preview before commit ([Quizlet help](https://help.quizlet.com/hc/en-us/articles/360029977151)).
- **Seterra:** no file import — **"create custom quiz" = select a subset of an existing quiz's questions** in MyQuizzes, then save ([Seterra](https://seterra.com/)).
- **Trivia Crack:** no host import — crowdsourced **Question Factory** (submit → community rates → 85%+ approval enters pool) + AI quiz creator ([create question](https://triviacrack.help.etermax.com/hc/en-us/articles/360024570974)). Great for content supply, useless for private parties.
- **TriviaMaker (closest to ELITES):** three intake paths — **Upload Document / Paste Text / CSV spreadsheet** → generated questions → review → save ([docs](https://triviamaker.com/docs/trivia)).
- **Pattern to copy:** *parse → preview/review table → user confirms → only then persist* (matches PRD §7 exactly). Never silent-guess categories.

### 1.7 Dark futuristic mobile UI patterns
- **Dark-first, not inverted:** dark palettes are re-picked colors, not flipped light ones; **near-black (#0A0F14 family) beats pure black**; depth via **lighter surface tiers + 1px borders**, not shadows ([Apple HIG Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode), [dark UI measurement study](https://www.mobileappdesign.io/blog/dark-mode-ui)).
- **Contrast floor:** 4.5:1 text (7:1 target for small text), 3:1 for controls/icons ([Sleek dark rules](https://sleek.design/blog/dark-theme-mobile-ui-examples)).
- **Dashboard anatomy (from local refs):** greeting header + currency pill → **gradient hero card** (live event/challenge + countdown pill) → 3–6 colorful action tiles → secondary hero CTA card → list section → bottom nav. Accent glows behind hero cards (QuizKwik's red bloom).
- **Bottom nav:** 3–5 top-level destinations, consistent on every screen; **FAB right-aligned above the bar and must never permanently cover it** ([Material 3 nav](https://m3.material.io/components/navigation-bar/guidelines)); 2026 trend: fold the primary action *into* the bar instead of stacking FABs ([Muzli 2026](https://muz.li/blog/whats-changing-in-mobile-app-design-ui-patterns-that-matter-in-2026)).
- **Dark-first 2026 default:** accents desaturated-lighter on dark, borders over shadows, luminance hierarchy over weight hierarchy (Linear/Raycast/Arc pattern).

---

## 2. Live-round phase machine (synthesized from Quiplash + Kahoot + wheel apps)

Engineers: this is the shared state every screen must render. `phase` lives on `game_rounds`; realtime mirrors it.

| Phase | Who can act | Spinner sees | Everyone else sees | Exit trigger |
|---|---|---|---|---|
| `waiting` | spinner | `Spin for a Question` (live) | disabled shell: `Waiting for <name> to spin…` | spinner RPC `spin()` |
| `spinning` | nobody (locked) | button = `Spinning…` disabled | same lock, wheel animates | animation end (result already stored) |
| `category_chosen` | spinner | `Reveal Question` | card + `Waiting to reveal…` | spinner RPC `reveal()` |
| `revealing` | spinner | question card + `Answered` | question card, all controls read-only | any player / timer |
| `invited` (optional sub-state) | invitee | `Waiting for <name> to contribute…` | banner `X has been invited to contribute.` | accept/decline/expire (30s) |
| `answered` | — | result reveal + score ticker | same | host/next → next `waiting` |
| `exhausted` | — | `All questions used` + `View summary` | same | navigate to `/session/:id/summary` |

Pacing defaults (steal from Jackbox "extended timer" option, keep Kahoot's ladder as the setting range):
- **No auto-advance** anywhere (see AVOID #3). `Answered` is manual.
- Optional host setting per session: `Timer: Off (default) · 15s · 30s · 60s` — Off = PRD discussion-first, the rest = Kahoot's ladder without 5s/10s (too short for party talk).
- Reveal delay: **250–400ms** between wheel stop and category card (AllSpinWheels does this) so the room reads the slice aloud first.

## 3. Question import schema mapping (Kahoot template → ELITES tables)

Concrete contract for the `.xlsx` template ELITES ships (columns mirror Kahoot's, doc: <https://support.kahoot.com/hc/en-us/articles/115002812547>):

| Template column | Maps to | Rules |
|---|---|---|
| `Question` | `session_questions.question_text` | ≤120 chars, required |
| `Answer 1..4` | `session_questions.options[]` | ≤75 chars; ≥2 non-empty; 4th optional for True/False |
| `Correct answer(s)` | `is_correct` flag | 1-based index or comma list (Kahoot convention) |
| `Time limit (s)` | `time_limit_seconds` | only `5/10/20/30/60/120` or blank = session default |
| `Category` (ELITES extension) | `session_categories` | header row `CATEGORY: <name>` or per-row value; unmatched → review flag |

Review-before-persist flow (PRD §7 + TriviaMaker): `parse → Import Review table → Confirm → INSERT`. Row warnings: missing category (amber), duplicate question (blue), char-limit overflow (red, blocks confirm until fixed or dropped — Kahoot's "fix or drop flagged rows" behavior).

---

## 4. Patterns to steal for ELITES (mapped to the 12 requirements)

1. **Only current player can spin** ← Heads Up single-controller + Party Arena hot-seat: show a persistent **"SPINNER: @name"** chip on *everyone's* screen; everyone else's Spin button renders as `Waiting for <name> to spin…` (disabled, not hidden). Server-side: RPC rejects spin unless `auth.uid() = round.spinner_id` (PRD §13 row-lock already planned).
2. **Others see question read-only unless invited** ← Quiplash entry/vote split: only the spinner gets `Reveal Question` / `Answered` buttons; other devices render the same card with a lock footer: `Read-only · waiting for Precious`. After **Ask Someone Accept**, invitee unlocks a `Contributing…` badge (input = verbal; UI just marks state).
3. **Clear-all default questions button** ← Kahoot's "Apply to all questions" invert: in Category Manager, a **destructive secondary** `Clear default questions` with confirm modal: `Remove all 40 default questions? This won't touch your uploaded ones.` + `Undo toast (8s)`. Never auto-clear on upload.
4. **File upload of questions+categories** ← Kahoot template + TriviaMaker three-path intake: offer **`.xlsx template` download**, `.csv`, `.txt`, `.docx`, `.pdf` (per PRD §7); parse → **Import Review table** (row #, question, detected category dropdown, type dropdown, warnings) → `Confirm import (n)`. Category headers (`CATEGORY: FRIENDSHIP`) map to session categories; unmatched = amber flag + `Assign category` inline select; nothing persists before Confirm.
5. **Hide bottom nav during live game + leave/rejoin** ← Jackbox second-screen: on `/session/:id/live` route, **unmount bottom nav entirely** (no chrome during play); top bar keeps session name + a ghost `Leave` → confirm `Leave the game? You can rejoin with the session QR/code.` On rejoin, RPC restores active round (PRD §20 "Reconnection restores game state"). Nav returns on Completed/Summary screens.
6. **Premium wheel with readable radial text** ← SpinAndWheel + local Neon Lounge notes: **result decided before animation** (`crypto`/backend RNG first, then animate to that angle — fairness you can defend), labels **edge-aligned, radial, ≥14px, high-contrast slice fills**, fixed top pointer with glow, spin 3.5s easeOutQuart, button label flips `Spin for a Question → Spinning…` and **locks all inputs until stop**, then result card slides up (`FRIENDSHIP — Category selected`).
7. **Dark mode** ← Apple HIG + local palette: ship **dark-only** (PRD says dark interface) using the `ui-inspiration.md` tokens (`--bg #0A0A0F`, surfaces `#12121A`, text `#F5F5F7`, accents violet `#7C5CFF` / cyan `#22D3EE` / pink `#FF3D8A`); depth = surface tiers + `rgba(255,255,255,0.08)` borders; verify 4.5:1 on question text. If a light theme ever ships, it's a separate token set — never an inversion.
8. **Dashboard home** ← QuizKwik + Quiz Games refs: Home = greeting header (`Good evening, Asiq`) + coin/streak pill → **gradient hero card** = next live/scheduled session (`Starts in 2h · 6 questions ready` + `Open`) → 3-tile row (`Create session` / `Join` / `Leaderboard`) → `Your sessions` list with status chips (Draft/Scheduled/Live). Empty state below.
9. **Signup with password** ← jackbox.tv shows why *guest* join is fine **in-game**, but PRD §3 requires accounts: `Sign up` form = Email, Password (min 8, strength meter), Username (unique, live check `@name is available`), Display name → `Create account`. Join-in-game then only needs session QR (auth already done). Password rules shown inline, never after submit.
10. **Backend-ready structure** ← Jackbox authority + Kahoot settings persistence: **all gameplay mutations via Supabase RPC** (join/start/spin/reveal/invite/answer/end) with row locks; UI holds only ephemeral animation state; realtime channels mirror `game_rounds` + `session_events`. Feature flags per session (`extendedTimers`, `randomizeCategories`) stored server-side and persisted like Kahoot's gear-wheel settings.
11. **Futuristic colorful components** ← local refs + MagicUI/reactbits list in `ui-inspiration.md`: gradient hero card (`135deg #7C5CFF → #22D3EE`), status pills (`LIVE` green, `DRAFT` neutral), ambient glow behind wheel/hero, Shimmer Button for primary CTAs, Border Beam on active question card, Number Ticker on summary stats, Avatar Circles + `+N` in lobby. Icons = **Lucide only** (PRD §15).
12. **Mobile-first party pacing (locks, waiting states, toasts)** ← Quiplash/Kahoot/AllSpinWheels: every phase has an explicit device state — `Waiting for 2 players…`, `Spinning…`, `Locked until the round ends`, `Answered ✓`, `Reconnecting…` (bottom toast, auto-retry). One active toasts stack bottom-anchored glass (PRD §11 list); **vibration optional, never required**; haptics + confetti only on spin-land and session-complete.

---

## 5. Microcopy / UX snippets to implement (exact copy)

**Lobby / join**
- Host screen title: `Waiting for players…` · subtitle: `Scan the QR or enter code`
- Code chip: `CODE  K7Q2` (mono, tap-to-copy → toast `Code copied`)
- Player counter: `6 players joined` · roster rows: `● online` / `○ reconnecting`
- Host CTA (enabled only at ≥2 players): `Start game` · disabled: `Start game · needs 1 more player`
- Guest pre-join (jackbox-style fallback): `ROOM CODE` placeholder `ENTER 4-LETTER CODE` · `NAME` placeholder `ENTER YOUR NAME` · button `PLAY`

**Spin phase**
- Primary (spinner): `Spin for a Question` → `Spinning…` (disabled, wheel animates) → `Category selected`
- Non-spinner: `Waiting for Precious to spin…` (button shell visible, disabled — don't hide)
- Post-spin everyone: hero `FRIENDSHIP` / eyebrow `Category selected` / spinner-only CTA `Reveal Question` / others `Waiting to reveal…`
- Exhausted pool: `All questions used` + `View session summary`

**Question / round**
- Eyebrow: `FRIENDSHIP · PERSONAL` · sub: `Selected by Precious · Round 4`
- Spinner CTA: `Answered` (secondary next to it: `Skip question`)
- Others footer: `Read-only · discussing` + lock icon
- Ask Someone: `Ask Someone` → sheet `Who should contribute?` → rows with `Invite` → global toast `Precious has invited James to contribute.` · invitee banner: `James has been invited to contribute.` buttons `Accept` / `Decline`
- After accept: `James is contributing ✓` · on decline/expire: `Invitation declined` / `Invitation expired`

**Empty / error / offline**
- No sessions: `No sessions yet.` + `Create your first session` (gradient CTA)
- Draft with 0 questions: `This session has no questions.` + `Upload questions` + `Use defaults (40)`
- Import review empty pick: `No file selected` + `Download .xlsx template`
- Import warnings: `3 rows need a category` · `1 duplicate detected`
- Reconnecting: sticky toast `Reconnecting… restoring game state` → `Back online`
- Wrong code: `That code doesn't match an active session.` + `Try again`
- Leave confirm: `Leave the game? You can rejoin with the QR or code.` · `Leave` / `Stay`

**Completion**
- `Session complete` · stats row: `revealed 18 · answered 15 · skipped 3` · CTA `Share summary` + `Back home`

---

## 6. Risky patterns to AVOID (anti-slop)

1. **Hidden disabled controls** — non-spinners must *see* the locked Spin shell with a wait label; invisible buttons make players think the app froze.
2. **Client-side randomness** — never let the browser's spin angle be the source of truth (FairWheel/SpinAndWheel lock the result first; PRD §9 requires backend selection).
3. **Auto-advancing rounds** — no Kahoot-style auto-next; party talk needs manual `Answered` (and a host override).
4. **Guest-only accounts** — don't copy jackbox.tv's zero-account join for *session creators*; PRD §3 requires password signup before creating.
5. **Pure-black + full-saturation neon** — vibrates and fails contrast; use near-black surfaces, desaturated-lighter accents, 4.5:1 text.
6. **Stacked/covering FABs** — one primary action max; Material 3 forbids FABs permanently covering the nav bar (our live-game screen hides the nav entirely instead).
7. **Emoji-as-icons, glass-everything, decorative gradients** — PRD §15 explicit bans; Lucide only, one gradient per screen (hero CTA).
8. **Silently guessed categories during import** — flag unmatched, force a human pick (PRD §7).
9. **Timers on everything** — party questions are discussion-first; ship a host setting `No timer` as default for ELITES, Kahoot-style per-question limits only if added later.
10. **Cookie-consent-style modal walls over the game** (both local refs show it) — any onboarding sheet must not block the live table; lobby shows QR + code immediately.

---

## 7. Top priority changes (10 lines)

1. Implement spin authority server-side: spinner-only RPC + visible "Waiting for <name> to spin…" shell on all other devices.
2. Build the Quiplash-style phase machine: waiting → spinning → category → revealing → discussing → answered, each with explicit per-role button states.
3. Hide bottom nav on live-game routes; add confirm-gated `Leave` with QR/code rejoin restoring the active round.
4. Ship the Kahoot-style import pipeline: `.xlsx` template download → parse → Import Review table → Confirm (nothing persists early).
5. Add `Clear default questions` destructive action with confirm modal + undo toast, isolated from uploaded questions.
6. Custom SVG wheel: RNG decided before animation, radial edge labels ≥14px, 3.5s decelerate, glow pointer, `Spinning…` lock.
7. Dark-only token system from `ui-inspiration.md` (near-black surfaces, tiered lightness, 4.5:1 text) — no inversion logic.
8. Home dashboard: greeting + gradient hero (next session) + 3 action tiles + sessions list with status chips + empty states.
9. Password signup with live username availability check; in-game join stays QR/code-only.
10. All gameplay through Supabase RPC + realtime mirror of `game_rounds`/`session_events`; toasts for every PRD §11 event, `Reconnecting…` state always available.
