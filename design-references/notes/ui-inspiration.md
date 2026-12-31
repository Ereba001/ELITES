# Get-Together — UI Inspiration & Library Research

Research-only notes for the party question game web app (mobile-first).
Source list prioritized from `docs/research/design-sources.md`.
Date: 2026-12-29

---

## 1. Top 3 Design Directions

### Direction A — "Neon Lounge" (Recommended primary)
Dark near-black canvas with electric accent gradients (violet → cyan). Glassmorphic cards, glowing ring/pointer on the wheel, soft bloom on CTAs. Feels like a late-night party app; high contrast for dim rooms.
- Best for: wheel, question card, contribution toast, home dashboard
- Anchors: Godly dark gallery, XOX (awwwards SOTD, `#FF34FF` + `#204A78`), Pocket Racket dark launch site

### Direction B — "Playful Arcade"
Saturated flat blocks, chunky radii (20–28px), sticker-like badges, bouncy spring motion. Reads as fun party game rather than "product."
- Best for: lobby, QR join, session summary celebration
- Anchors: Holiday Party Game (TruthCollective), GNOME's Christmas Party, Monopoly Go! Baking Partners contribution wheel case study

### Direction C — "Editorial Dark Premium"
Matte charcoal, restrained type scale, hairline borders, one accent color. More "cocktail menu" than arcade — good if the brand should feel adult/sophisticated.
- Best for: home dashboard, session summary stats, lobby
- Anchors: dark.design / darkmodedesign.com curated sets, Mobbin premium flows

---

## 2. Per-Screen Direction

| Screen | Direction | Key patterns |
|--------|-----------|--------------|
| **Spin wheel** | A Neon Lounge | Large centered wheel, edge-aligned category labels, pointer glow, spring spin (`motion`), result card slides up |
| **Lobby** | B or C | Player list with avatars + status chips; host controls pinned bottom; live "ready" pulse |
| **QR join** | B | Big QR on elevated card, room code as backup (copyable), camera scan entry point |
| **Question card** | A | Full-bleed dark card, large type, progress dots, tap-to-reveal answer with flip/blur |
| **Contribution toast** | A | Bottom-anchored glass toast, avatar + one-line action, spring in/out, optional confetti burst |
| **Session summary** | A + celebration | Hero score/counter, ranked list, marquee of funny answers, share CTA |
| **Home dashboard + bottom nav** | C or A | 4–5 icon tab bar, recent sessions list, primary "Start" FAB/CTA |

---

## 3. Recommended Wheel Library

**Primary recommendation: custom SVG/CSS wheel + `motion` (framer-motion v15)**

Reasoning:
- `react-custom-roulette` (v1.4.1, MIT) — last publish 2023-04; limited styling control for edge labels + dark neon aesthetic; canvas-based (harder to theme precisely).
- `react-fortune-roulette` (MIT, framer-motion v11+, React 18+) — actively maintained fork, better motion; still opinionated layout.
- Custom wheel gives full control over: category color slices, edge-oriented labels, pointer glow, spring spin curves, and reduced-motion support — exactly what "Neon Lounge" needs.
- If schedule pressure: start with `react-fortune-roulette`, restyle tokens, swap to custom later.

**Install (motion):**
```bash
npm install motion
# import from "motion/react"
```

---

## 4. Recommended QR Libraries

### Generation (host displays QR)
| Lib | License | Notes |
|-----|---------|-------|
| **`qrcode.react`** (recommended) | MIT | SVG/Canvas, zero deps, SSR-safe, simple props |
| `qr-code-styling` | MIT | Dot/corner styles + logo; browser-only (no SSR) |
| `react-qr-code` | MIT | SVG only; 2 deps |
| 21st.dev `QR Code` (tom / codeweb-dev) | MIT | Styled components wrapping `qrcode` npm |

**Pick:** `qrcode.react` for reliability; upgrade to `qr-code-styling` if custom dots/gradient/logo needed and app is CSR-only.

### Scanning (guest joins via camera)
| Lib | License | Status | Notes |
|-----|---------|--------|-------|
| **`zxing-wasm`** (recommended) | MIT | **Active** | Fast (~6ms), accurate (171/200 damaged QR benchmark); works every browser |
| Native `BarcodeDetector` | — | Built-in | Best on Chrome/macOS (181/200) but missing on Safari/Firefox/Windows Chrome — feature-detect + fallback |
| `html5-qrcode` | Apache-2.0 | Seeking maintainers | Good UI layer; original unmaintained (fork `@taluks/html5-qrcode` uses zxing-wasm) |
| ZXing-JS / `@zxing/library` | Apache-2.0 | Seeking maintainers | Slower, lower accuracy |
| `jsQR` | Apache-2.0 | Unmaintained | 120/200 on damage benchmark |

**Strategy:** Feature-detect `BarcodeDetector`; fallback to `zxing-wasm` (`readBarcodes`). Do not build on unmaintained `html5-qrcode` core.

---

## 5. Dark Premium Palette

```
--bg:           #0A0A0F   /* near-black base */
--bg-elevated:  #12121A   /* cards, sheets */
--bg-glass:     rgba(18, 18, 26, 0.72)  /* toasts, modals + backdrop-blur */
--border:       rgba(255, 255, 255, 0.08)
--text:         #F5F5F7
--text-muted:   #9A9AA8
--accent:       #7C5CFF   /* primary violet */
--accent-2:     #22D3EE   /* cyan secondary / success glow */
--accent-3:     #FF3D8A   /* pink highlight / danger-ish fun */
--warning:      #FBBF24
--success:      #34D399
```

**Gradients:** `linear-gradient(135deg, #7C5CFF 0%, #22D3EE 100%)` for primary CTAs / wheel glow.

**Fonts:**
- Display / headings: **Clash Display** or **Space Grotesk** (geometric, game-y)
- Body / UI: **Inter** or **Geist**
- Mono (room codes, stats): **JetBrains Mono** or **Geist Mono**

**Spacing (4px grid):**
- Screen padding: 20–24px
- Card radius: 20–24px; pills: 9999px
- Stack gaps: 12 / 16 / 24
- Bottom nav height: 64px + safe-area
- Touch targets: ≥44×44px

---

## 6. Reference Links by Screen

### Spin wheel
- Dribbble spin-wheel tag: https://dribbble.com/tags/spin-wheel
- "Spin to Win" / "Lucky Spin Wheel Mobile App UI" (Dribbble)
- Monopoly Go! Baking Partners — contribution-as-wheel UX case: https://www.jiaqiwudesign.com/work/project-1
- react-fortune-roulette: https://github.com/mustafa14hasan/react-fortune-roulette
- react-custom-roulette: https://www.npmjs.com/package/react-custom-roulette

### Lobby / multiplayer room
- Mobbin Clubhouse games-room flow: https://www.mobbin.com
- PlayStation party flow (Mobbin)
- appllama multiplayer: https://appllama.io/flows/multiplayer
- King's Gambit lobby screens

### QR join
- SYNCO Android QR pairing article (room members, color-coded flows, bottom nav)
- 21st.dev QR Code components: https://docs.21st.dev/community/components/s/qr-code

### Question card
- QuizzMe! (React 19 + Tailwind 4 + Motion + Vite 8 trivia): project reference for card flip / progress patterns
- Mobbin quiz / trivia screen sets

### Contribution toast
- 21st.dev Toast: https://21st.dev/community/components/s/toast (79+ Sonner-style, framer-motion)
- Last-Stand friends invite toast UX (gold edge glow box, Invite/Not now actions): https://github.com/VictorZakharov/last-stand/pull/1106
- Habitica notifications pattern: https://github.com/HabitRPG/habitica

### Session summary / completion
- Dribbble "Mission Complete": https://dribbble.com/tags/mission-complete
- Completion animation collections (Dribbble)
- 60fps.design confetti completion shot: https://60fps.design
- MagicUI Confetti: https://magicui.design/docs/components/confetti

### Home dashboard + bottom nav
- Mobbin bottom navigation bar: https://www.mobbin.com/explore/mobile/ui-elements/bottom-navigation-bar
  (Chipotle, Meta Quest, Nike, ClickUp examples)
- Godly dark app screenshots: https://godly.design/screenshots/

### Dark game / party site energy
- Awwwards Holiday Party Game (TruthCollective): https://www.awwwards.com/inspiration/gameplay-holaday-party-game
- Awwwards GNOME's Christmas Party: https://www.awwwards.com/inspiration/mobile_thumbnail-submission-677625af7d870880565583
- XOX by makemepulse (SOTD): https://www.awwwards.com/sites/xox — palette `#FF34FF` / `#204A78`
- Pocket Racket party-game landing (TeleportHQ): https://teleporthq.io/template/pocket-racket
- Dark Design gallery: https://dark.design
- Dark Mode Design: https://darkmodedesign.com

---

## 7. Screenshots / Textual Design Descriptions

**Captured via headless Chrome (2026-12-29)** into `design-references/screenshots/`:

| File | Source | Status |
|------|--------|--------|
| `godly-gallery.png` | godly.design gallery (dark UI inspiration) | ✅ captured |
| `wheel-ref-01.png` | Dribbble spin-wheel tag | ✅ captured |
| `magicui-ref.png` | magicui.design | ✅ captured |
| `reactbits-ref.png` | reactbits.dev | ✅ captured |
| `dark-design-ref.png` | dark.design curated dark set | ✅ captured |

**Not captured (heavily bot-protected or login-walled) — textual descriptions remain the approved fallback:**

| Reserved filename | Source | Design description |
|-------------------|--------|--------------------|
| `lobby-ref-01.png` | Mobbin Clubhouse flow (login wall) | Vertical player list, circular avatars with green ready ring, host crown badge, bottom fixed "Start game" gradient pill; room code chip top-right |
| `qr-join-ref-01.png` | SYNCO article | Elevated white/dark card with large centered QR, room name above, "Scan or enter code" segmented control, secondary numeric keypad entry |
| `question-card-ref-01.png` | QuizzMe! / trivia UI | Full-width dark card, question in large semibold type, 4 answer pills (one accent-outlined), progress "3/10" mono top-right, swipe hint chevron |
| `toast-ref-01.png` | 21st.dev toast gallery | Bottom sheet-style glass toast: leading avatar, bold action line ("Maya added a question"), trailing "View" ghost button, slide-up + spring dismiss |
| `summary-ref-01.png` | Dribbble Mission Complete | Centered trophy/emoji hero, animated score counter, top-3 ranked rows with gold/silver/bronze dots, confetti overlay, "Play again" + "Share" dual CTA |
| `bottom-nav-ref-01.png` | Mobbin bottom-nav set (login wall) | 5-icon bar on elevated dark surface: Home, Wheel, History, Profile + center raised gradient FAB for "New session"; active tab accent-filled |

---

## 8. Adaptable Open Components (reactbits / magicui / 21st.dev)

All noted licenses verified as MIT unless stated. Check each component's `package.json` / repo before shipping.

### React Bits (all free for personal + commercial; 240 free components)
Install: `npx shadcn@latest add @react-bits/<Name>-TS-TW` (or jsrepo)

| Component | Use for | Link | License |
|-----------|---------|------|---------|
| **Counter** | Session summary score odometer | https://www.reactbits.dev/components/counter | MIT (repo DavidHDev/react-bits) |
| **Count Up** (text anim) | Animated stats on summary | https://www.reactbits.dev/text-animations/count-up | MIT |
| **Rotating Text** | Lobby status / rotating prompts | https://www.reactbits.dev/text-animations/rotating-text | MIT (needs `motion`) |
| **Split Text** | Question reveal / hero lines | https://www.reactbits.dev/text-animations/split-text | MIT |
| **Shiny Text** | Premium CTA sheen | https://www.reactbits.dev/text-animations/shiny-text | MIT |
| **Neon Text** | Wheel center / room code glow | https://www.reactbits.dev/text-animations/neon-text | MIT |
| **Gradient Text** | Brand accents, scores | https://www.reactbits.dev/text-animations/gradient-text | MIT |
| **Animated List** | Lobby player join animation | https://www.reactbits.dev/components/animated-list | MIT |
| **Confetti** (see MagicUI too) | Summary celebration | — | — |

### Magic UI (MIT, shadcn-compatible)
Install: `pnpm dlx shadcn@latest add @magicui/<component>`

| Component | Use for | Link | License |
|-----------|---------|------|---------|
| **Marquee** | Summary "funny answers" ticker; lobby live feed | https://magicui.design/docs/components/marquee | MIT |
| **Confetti** | Session summary burst | https://magicui.design/docs/components/confetti | MIT |
| **Number Ticker** | Score / contribution counts | https://magicui.design/docs/components/number-ticker | MIT |
| **Shimmer Button** | Primary CTAs (Start, Spin, Share) | https://magicui.design/docs/components/shimmer-button | MIT |
| **Blur Fade** | Screen transitions | https://magicui.design/docs/components/blur-fade | MIT |
| **Border Beam** | Highlighted question card / winner row | https://magicui.design/docs/components/border-beam | MIT |
| **Meteors / Particles** | Ambient dark background on home | https://magicui.design/docs/components/meteors | MIT |
| **Animated List** | Toast stack / join notifications | https://magicui.design/docs/components/animated-list | MIT |
| **Avatar Circles** | Lobby stacked avatars + "+N" | https://magicui.design/docs/components/avatar-circles | MIT |

### 21st.dev (per-component licenses; many MIT)
Requires API key for `npx shadcn@latest add "https://21st.dev/r/..."`. Free tier limited installs/day.

| Component | Author / Lib | Use for | Link | License |
|-----------|--------------|---------|------|---------|
| **Toast** (gallery) | community | Contribution toast patterns | https://21st.dev/community/components/s/toast | varies — verify per pick (many MIT) |
| **QR Code** | tom / Spell | Join-screen QR | https://docs.21st.dev/@tom_ui/components/qr-code | **MIT** (npm dep: `qrcode`) |
| **QR Code** | codeweb-dev / spark-ui | Gradient QR variant | https://21st.dev/@codeweb-dev/components/qr-code | **MIT** (npm dep: `qrcode`) |
| **Spinner** (gallery) | community | Loading / wheel spin state | https://r.21st.dev/community/components/s/spinner | verify per pick |
| **Shimmer Text** | tom | CTA polish | https://21st.dev/@tom_ui | MIT (Spell lib) |
| **Marquee** | tom | Answer ticker | https://21st.dev/@tom_ui | MIT |

---

## 9. Stack Notes (from source list)

- **Motion:** `framer-motion` → package is now **`motion`** (v15.0.3). Import: `import { motion } from "motion/react"`. Install: `npm install motion`.
- **Tailwind v4 + Vite:**
  ```bash
  npm install tailwindcss @tailwindcss/vite
  # vite.config: import tailwindcss from "@tailwindcss/vite"; plugins: [react(), tailwindcss()]
  # CSS: @import "tailwindcss";
  ```
- **QR scan:** feature-detect `BarcodeDetector` → fallback `zxing-wasm`.
- **Wheel:** prefer custom SVG + `motion`; fallback `react-fortune-roulette`.

---

## 10. Saved Files List

**Findings file:**
- `design-references/notes/ui-inspiration.md` (this file)

**Screenshot captures (5):**
- `design-references/screenshots/godly-gallery.png`
- `design-references/screenshots/wheel-ref-01.png`
- `design-references/screenshots/magicui-ref.png`
- `design-references/screenshots/reactbits-ref.png`
- `design-references/screenshots/dark-design-ref.png`
