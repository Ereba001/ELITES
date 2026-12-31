# Get-Together — Library Research (RESEARCH ONLY)

> Research notes for the React 19 + TypeScript + Vite + Tailwind CSS party-game app "Get-Together".
> All package versions verified against npm/GitHub on **2026-12-29**.
> No application code was scaffolded as part of this research.

---

## 1. Document Parsing (PDF / DOCX / CSV / XLSX / TXT)

### 1.1 PDF — `pdfjs-dist`

| Field | Value |
|---|---|
| npm name | `pdfjs-dist` |
| Current version | **6.5.438** |
| License | Apache-2.0 |
| Install | `npm i pdfjs-dist` |
| Vulns | 0 (Snyk) |

**Usage snippet (extract text per page):**

```ts
import * as pdfjs from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc; // Vite-safe worker (see caveats)

export async function extractPdfText(data: ArrayBuffer): Promise<string> {
  const doc = await pdfjs.getDocument({ data }).promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    out.push(content.items.map((it) => ("str" in it ? it.str : "")).join(" "));
  }
  await doc.destroy();
  return out.join("\n");
}
```

**Vite / React 19 caveats:**
- **Worker**: importing `pdf.worker.min.mjs?url` bundles a same-origin worker — this avoids the classic CDN/version-drift bug (`pdfjs` core v6 + CDN worker mismatch). Do **not** rely on the default CDN `workerSrc`.
- `pdfjs-dist` v6 `engines`: `>=22.13.0 || >=24` (Node for tooling); browser usage is fine but SSR/older Node build agents may warn.
- The package ships ESM + `.mjs` worker; Vite 8 handles it natively, no `optimizeDeps` hack needed for v6.

**Rejected alternatives:**
- `pdf-parse` — Node-only (uses `fs`/`node-require`), breaks in browser/Vite builds.
- `react-pdf` — wrapper around `pdfjs-dist`; we only need text extraction, not page rendering, so it adds an unnecessary render layer and pins an older pdfjs.
- `@react-pdf/renderer` — PDF *generation*, wrong direction.
- CDN worker + `pdfjs-dist` global build — version mismatch risk, CSP issues on some hosts.

---

### 1.2 DOCX — `mammoth`

| Field | Value |
|---|---|
| npm name | `mammoth` |
| Current version | **1.13.1** |
| License | BSD-2-Clause |
| Install | `npm i mammoth` |
| Browser support | Officially supported (browser build included) |

**Usage snippet:**

```ts
import mammoth from "mammoth";

export async function extractDocxText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const { value } = await mammoth.extractRawText({ arrayBuffer });
  return value; // paragraphs joined with \n
}
```

**Vite / React 19 caveats:**
- Ships a browser bundle; `import mammoth from "mammoth"` resolves correctly under Vite — no polyfills required for `.docx` (it reads the ZIP via JS).
- Legacy `.doc` (binary Word) is **not** supported — only OOXML `.docx`. If legacy support is ever needed, that requires a server-side conversion path (out of scope).

**Rejected alternatives:**
- `docx-parser` — unmaintained, weaker paragraph handling.
- `word-extractor` — Node-only (uses `fs`), fails in browser.
- `jszip` + hand-rolled XML parsing — mammoth already does this with far better heuristics for runs/tables.
- `officeparser` — Node-oriented, pulls heavier deps.

---

### 1.3 CSV — `papaparse`

| Field | Value |
|---|---|
| npm name | `papaparse` |
| Current version | **5.7.2** |
| License | MIT |
| Install | `npm i papaparse` |
| Deps | **0 runtime dependencies** |

**Usage snippet:**

```ts
import Papa from "papaparse";

export function parseCsv(text: string): Record<string, string>[] {
  const { data, errors } = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
  });
  if (errors.length) console.warn("CSV warnings:", errors);
  return data;
}
```

**Vite / React 19 caveats:**
- Zero deps, pure ESM/CJS dual — no caveats. Works with `File` input via `Papa.parse(file, {...})` streaming too.
- RFC 4180 compliant; handles quoted fields, BOM, and embedded newlines.

**Rejected alternatives:**
- `csv-parse` / `csvtoys` — Node stream oriented, worse browser ergonomics.
- SheetJS `sheet_to_csv` — only if we already parse XLSX; CSV deserves its own lighter parser (also gives better error reporting).

> **Note:** CSV is *also* readable via SheetJS below. We recommend **papaparse for plain `.csv` files** (better streaming/BOM handling) and SheetJS for `.xlsx`.

---

### 1.4 XLSX — SheetJS (`xlsx` via CDN tarball)

| Field | Value |
|---|---|
| npm name | `xlsx` (installed from SheetJS CDN, **not** npm registry) |
| Current version | **0.20.3** |
| License | Apache-2.0 (SheetJS CE) |
| Install | `npm i --save https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` |

**Usage snippet:**

```ts
import * as XLSX from "xlsx";

export function parseXlsxFirstSheet(file: File): Promise<Record<string, unknown>[]> {
  return file.arrayBuffer().then((buf) => {
    const wb = XLSX.read(buf, { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0]!];
    return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  });
}
```

**Vite / React 19 caveats:**
- **Critical:** npm registry `xlsx` is stale at **0.18.5** (has known advisories, e.g. prototype-pollution class issues fixed later). The npm package is a legacy mirror — always install the CDN tarball URL above so you get 0.20.3.
- Zero runtime deps; browser `read({type:"array"})` path is fully supported. No worker needed for typical quiz-sized sheets.

**Rejected alternatives:**
- npm `xlsx@0.18.5` — stale/abandoned-on-npm, security advisories, missing 2+ years of fixes.
- `exceljs` — heavier (streams, writing features we don't need), slower cold start in browser.
- `read-excel-file` — read-only but slower on large sheets and less maintained than SheetJS.
- `@e965/xlsx` npm fork — third-party mirror with unclear provenance; CDN tarball is the official channel.

---

### 1.5 TXT — no dependency

Plain text needs no library: `file.text()` (native `File` API) or `new TextDecoder().decode(buf)`. Encourage UTF-8 with BOM strip if needed.

```ts
const text = await file.text(); // browser-native, zero deps
```

---

## 2. QR Code Generation

### Recommended: `react-qr-code`

| Field | Value |
|---|---|
| npm name | `react-qr-code` |
| Current version | **2.2.0** |
| License | MIT |
| Install | `npm i react-qr-code` |
| Peer deps | `react` (any, incl. 19) |
| Deps | 0 runtime deps |
| Bundle | ~3 KB, **no canvas/DOM libs** — pure SVG output |

**Usage snippet:**

```tsx
import QRCode from "react-qr-code";

export function JoinQr({ url }: { url: string }) {
  return (
    <QRCode
      value={url}
      size={200}
      level="M"            // error correction L|M|Q|H
      bgColor="#ffffff"
      fgColor="#000000"
      title="Scan to join the room"
    />
  );
}
```

**Vite / React 19 caveats:**
- Renders an accessible `<svg>` — trivially styleable with Tailwind, no canvas ref hacks, works in SSR if ever added.
- React 19 compatible (peer `*`); component props are plain, no forwardRef deprecation issues.
- If the QR must encode a **short room link**, keep `level="M"` (15% recovery) — good for printed/screenshot sharing.

**Alternate: `qrcode.react` 4.2.0** (ISC, deps 0, peer `^16.8||^17||^18||^19`). Nearly identical API (`QRCodeSVG`/`QRCodeCanvas`). **Caveat:** Snyk marks the repo **INACTIVE** maintenance — functional but we prefer the actively published `react-qr-code`.

**Rejected alternatives:**
- `qrcode` (Node lib) — pulls Node polyfills (`buffer`, etc.) into a browser bundle for no benefit.
- `qrcode-generator` — imperative API, not React-idiomatic; manual DOM diffing.
- `qr-code-styling` — decoration-heavy (gradients/logo dots) but ~100 KB+; overkill for a join-code QR.
- BarcodeDetector API (generation) — not a generation API at all (decode only).
- Hand-rolled SVG QR — pointless given mature libs.

---

## 3. QR Code Scanning

### Recommended: `zxing-wasm`

| Field | Value |
|---|---|
| npm name | `zxing-wasm` |
| Current version | **3.1.9** |
| License | MIT |
| Install | `npm i zxing-wasm` |
| Weekly downloads | ~1.04 M |
| Reader subpath | `zxing-wasm/reader` (~1.04 MiB wasm) |

**Usage snippet (camera scan loop):**

```ts
import { readBarcodes } from "zxing-wasm/reader";

export async function scanOnce(bitmap: ImageBitmap): Promise<string | null> {
  const results = await readBarcodes(bitmap, {
    formats: ["QR_CODE"],
    tryHarder: true,
  });
  return results[0]?.text ?? null;
}
// Drive with getUserMedia + <canvas> capture → createImageBitmap → scanOnce.
```

**Vite / React 19 caveats:**
- WASM is fetched at runtime; bundle it or place `zxing_reader.wasm` in `public/` so it resolves same-origin (avoids cross-origin instantiation failures).
- `readBarcodes` accepts `ImageBitmap | HTMLCanvasElement | ...` — no DOM dependency inside the lib itself, easy to unit-test with fixtures.
- Async API — wrap the camera loop in a `useEffect` with cleanup (stop tracks) per React 19 strict-mode double-invoke (dev only; ensure cleanup stops the stream).

**Alternate: `@zxing/browser` 0.2.1** (MIT, peer `@zxing/library@^0.23.0`) — higher-level `BrowserMultiFormatReader` with built-in camera controls. Slightly easier wiring, but pulls the older `@zxing/library` core; fine as a fallback if you want `decodeFromStream` convenience.

**Rejected alternatives (per 2026 scanner comparison):**
- `html5-qrcode` — seeking maintainers; heavy DOM coupling.
- `@zxing/library` alone (JS) — pure-JS decode is significantly slower on large frames than the wasm build.
- `react-qr-reader` — unmaintained (React 17 era).
- `jsQR` / `qr-scanner` — unmaintained; jsQR only does QR (acceptable) but no releases in years.
- `zbar-wasm` — low activity; weaker docs than zxing-wasm.
- **STRICH** — commercial SDK (paid); not acceptable for an open-source party app.
- **`BarcodeDetector` API alone** — Chrome/Edge partial support, **Safari & Firefox not supported** → cannot be the only scanner. (Optional: feature-detect `BarcodeDetector` for a fast native path, fall back to `zxing-wasm`.)

---

## 4. Animation (incl. Wheel Spin)

### 4.1 Core animation — `motion` (Framer Motion)

| Field | Value |
|---|---|
| npm name | `motion` |
| Current version | **15.0.3** |
| License | MIT |
| Install | `npm i motion` |
| Import | `import { motion, AnimatePresence, useMotionValue, animate } from "motion/react"` |
| Peer | `react ^18 \|\| ^19` |

> **Framer Motion is now "Motion"** — `framer-motion` is the legacy name (same codebase, `framer-motion@15.0.3` is a thin alias). New code should import from **`motion/react`**.

**Usage snippet (wheel spin with spring settle):**

```tsx
import { motion, useMotionValue, useTransform, animate } from "motion/react";
import { useState } from "react";

export function Wheel({ options }: { options: string[] }) {
  const rotation = useMotionValue(0);
  const [winner, setWinner] = useState<string | null>(null);

  const spin = () => {
    const idx = Math.floor(Math.random() * options.length);
    const segment = 360 / options.length;
    const target = 360 * 5 + (360 - idx * segment); // 5 full turns + landing
    animate(rotation, target, {
      type: "spring",
      stiffness: 24,
      damping: 18,
      onComplete: () => setWinner(options[idx] ?? null),
    });
  };

  return (
    <div>
      <motion.div style={{ rotate: rotation, transformOrigin: "center" }}>
        {/* wheel wedges */}
      </motion.div>
      <button onClick={spin}>Spin</button>
      {winner && <p>{winner}</p>}
    </div>
  );
}
```

**Vite / React 19 caveats:**
- `motion@15` explicitly supports React 19; no `findDOMNode` legacy paths.
- Import from `motion/react` (not `framer-motion`) per current docs; both work but only `motion` is actively released.
- For confetti-style effects on win, see component sources below (Magic UI Confetti is Motion-based).

**Rejected alternatives:**
- `react-spring` — powerful but larger mental model; Motion covers our needs with less config.
- `react-transition-group` — CSS-transition era; no springs/gestures.
- `auto-animate` — micro only, not wheel-capable.
- GSAP — free for non-commercial/indie OK, but Motion keeps one animation dependency; GSAP's licensing (Webflow) is a distraction for an open project.
- CSS `@keyframes` + `conic-gradient` wheel — works for pure decoration, but spring easing + imperative spin API + programmatic winner readout is far cleaner in Motion.

---

### 4.2 Wheel UI shortcut — React Bits `OptionWheel`

| Field | Value |
|---|---|
| Source | https://www.reactbits.dev/backgrounds/option-wheel (also `time-wheel`) |
| License | MIT with Commons Clause (non-commercial restriction — **review before shipping**) |
| Deps | Varies by component (gsap / motion / three / ogl) |

Curved picker wheel that spins with scroll/drag/arrow keys — a ready-made UX pattern for "spin the wheel"/picker screens if we don't build our own from `motion`. Use as **design reference** or vendored snippet only after license review (Commons Clause limits commercial reuse).

**Rejected alternatives:** `react-wheel-picker` (stale), native `<select>` (no animation, poor mobile feel), pure CSS scroll-snap wheels (hard to expose "winner" programmatically).

---

## 5. Project Setup (Vite / Tailwind v4 / React Router v7)

### 5.1 Scaffolding — Vite

| Field | Value |
|---|---|
| npm name | `create-vite` (current `vite` 8.4.6) |
| Current version | **create-vite 9.4.2** |
| Node engines | `20.19+` or `22.12+` |
| Templates | `react-ts`, **`react-compiler-ts`** (React Compiler enabled) |
| TS in template | ~7.1.x, React 19 |

**Scaffold command:**

```sh
npm create vite@latest get-together -- --template react-ts
# optional: --template react-compiler-ts  (React Compiler, better memoization by default)
cd get-together && npm install
```

**Caveats:**
- Vite 8 is current; templates already ship React 19 + TS. Keep `vite` on the version the template pins.
- React Compiler template is optional — recommended if we want fewer manual `useMemo`s in game state; verify `eslint-plugin-react-hooks` v6 compiles the compiler transform.

**Rejected alternatives:**
- CRA — deprecated/abandoned.
- Next.js — SSR framework; this is a client-side party game, Vite SPA is correct.
- Remix / TanStack Start — routing frameworks overkill vs. react-router in SPA mode.

---

### 5.2 Styling — Tailwind CSS v4

| Field | Value |
|---|---|
| npm name | `tailwindcss` |
| Current version | **4.3.5** (v4 stable) |
| Vite plugin | `@tailwindcss/vite` |
| Install | `npm i tailwindcss @tailwindcss/vite` |

**Setup snippet:**

```ts
// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [react(), tailwindcss()] });
```

```css
/* src/index.css — v4 style, no tailwind.config.js needed */
@import "tailwindcss";
@theme {
  --color-brand: oklch(0.7 0.16 305);
}
```

**Caveats:**
- **v4 is CSS-first**: config lives in `@theme` inside CSS; the legacy `tailwind.config.js` + `@tailwind base/components/utilities` is v3 syntax — do not mix.
- v4 requires modern browsers (uses cascade layers, `@property`); fine for a party app on current mobile browsers.
- shadcn/ui and most component libraries now ship v4-compatible instructions — check a component's install docs for `@import "tailwindcss"` vs v3 blocks.

**Rejected alternatives:**
- `tailwindcss@3.4.19` (v3-lts) — only if a chosen component lib is still v3-only; prefer v4 for new projects (faster builds, no config file, first-class variants).
- `tailwind-merge`/`clsx` — actually **recommended companions** (`clsx` + `tailwind-merge` for conditional classes) but not a styling system themselves.
- `tailwindcss-motion` 1.1.1 — optional plugin for `motion-*` utility classes; peer `tailwindcss >=3` but **verify v4 compatibility** before adopting; core `motion/react` already covers our animation needs.

---

### 5.3 Routing — React Router **v7** (per PRD)

| Field | Value |
|---|---|
| npm name | `react-router` (v7 consolidated package; `react-router-dom` re-exports it) |
| Current v7 line | **7.18.8** (branch `v7`) |
| Latest overall | 8.x exists (8.5.5, June 2026) — **out of scope: PRD requires v7** |
| Mode for Vite SPA | **Data Router mode** (`createBrowserRouter` + `RouterProvider`) |

**Usage snippet:**

```tsx
// src/router.tsx
import { createBrowserRouter, RouterProvider } from "react-router"; // v7: single package
import Home from "./pages/Home";
import Room from "./pages/Room";

export const router = createBrowserRouter([
  { path: "/", element: <Home /> },
  { path: "/room/:code", element: <Room /> },
  { path: "/join", element: <Join /> }, // QR deep-link target: /join?c=CODE
]);

// main.tsx
import { RouterProvider } from "react-router";
import { router } from "./router";
createRoot(document.getElementById("root")!).render(
  <RouterProvider router={router} />,
);
```

**Caveats:**
- **Do not** adopt React Router v8 (dropped `react-router-dom`, Node 22.22+ engines, breaking changes). Pin `react-router@^7.18.8` and let npm resolve within v7 (`^7` won't jump to 8).
- v7 "Data" mode gives loaders/actions — useful later for room-code validation; Framework mode (SSR/file routes) is **not** for Vite SPA.
- v7 package: import from `"react-router"`; `"react-router-dom"` still works as a re-export but the consolidated package is canonical.
- React 19: supported since RR 7.x (peer includes 19).

**Rejected alternatives:**
- React Router **v8** — PRD pins v7; breaking migration not justified now (revisit later).
- TanStack Router — excellent typed routing but heavier learning curve/config; PRD says React Router v7.
- wouter — tiny but fewer features (no data APIs); would deviate from PRD.

---

## 6. QR Scanning UX (join flow)

### Recommended pattern: **deep link + QR + manual code fallback** (PRD: in-app scanner + manual fallback)

**How competitors do it (research summary):**
- Party apps (Jackbox-style, party game SaaS) overwhelmingly use a **room code** (4–6 chars) + a **join URL** like `https://app.example/join?c=ABCD12`.
- The QR encodes that same URL — scanning opens the browser directly into the room; no in-app scanner strictly required.
- In-app scanners exist for "point at host screen" flows, but **always** keep a **manual code entry** as fallback (camera permission denied, bad lighting, desktop host/mobile guest split).

**Recommended MVP design for Get-Together:**
1. Host screen shows: room code (big, monospace) **+** QR of `https://<origin>/join?c=CODE`.
2. Guest: type code manually **or** scan with in-app scanner (`zxing-wasm`) **or** OS camera → deep link (no app needed).
3. `/join?c=CODE` route validates code via zod form → joins room.

**Caveats:**
- Camera requires **HTTPS** (or `localhost`); `getUserMedia` fails on insecure origins — document this for deployment.
- iOS Safari in-app camera permission prompts need `playsInline`/explicit user gesture to start the stream.
- Keep scanner modal non-blocking; always render the manual input alongside it (accessibility + fallback).

**Rejected alternatives:**
- QR-only join (no manual entry) — fails on permission-denied/dark-room cases.
- WebRTC/host-broadcast pairing (e.g. Nearby/Bluetooth) — far more complexity, poor cross-browser support.
- Short-code-only (no QR/deep link) — worse UX for the mobile-guest-desktop-host case the QR solves.

---

## 7. Design Component Sources

| Source | URL | What it gives us | License / access |
|---|---|---|---|
| **React Bits** | https://www.reactbits.dev | `OptionWheel`, `TimeWheel` (wheel pickers), backgrounds/text effects | MIT **with Commons Clause** — review before commercial use |
| **Magic UI** | https://magicui.design | Confetti (win celebration), Animated List, Number Ticker, Spinning Text, Marquee, Particles — Motion-based, 150+ free | Free components; `npx shadcn@latest add @magicui/confetti` |
| **Aceternity UI** | https://ui.aceternity.com | 116–119 free components, shadcn CLI, Motion-based | Free for personal + commercial (per FAQ) |
| **21st.dev** | https://21st.dev | Community registry; **Spell** library (MIT, shadcn registry at spell.sh) has QR Code, Spinner, Tilt Card, Marquee | Per-component licenses; 2 free copies/day on registry |
| **Motion Primitives** | https://motion-primitives.com | shadcn-registry components (`ui@motion-primitives/...`): accordion, animated-number, border-trail, carousel, cursor, dialog, disclosure… | Check per-component on site |
| **shadcn/ui** | https://ui.shadcn.com | Base components; Sonner toasts: `npx shadcn@latest add sonner` → `<Toaster />` + `toast()`; Spinner: `npx shadcn@latest add spinner` → `<Spinner />` (customizable with lucide `LoaderIcon`) | MIT (copy-in model) |

**Screenshots / layout study:** see `design-sources.md` (40 curated URLs). Capture hero layouts, hover states, and transition timings from these sources before building screens — research-only phase does not include screenshot capture in this file.

**Fit for Get-Together:**
- Win celebration → **Magic UI Confetti** (shadcn CLI, Motion-based — same animation lib we already chose).
- Room code display / loading → shadcn **Spinner** + `lucide-react` icons.
- Wheel → build with `motion/react` (§4.1) or reference React Bits `OptionWheel` (license check).

---

## 8. Supporting libraries (forms / state / toasts / icons)

| Purpose | Package | Version | Notes |
|---|---|---|---|
| Forms + validation | `react-hook-form` | **7.94.0** (8.0.0 in beta) | Peer of resolvers `^7.55 \|\| ^8.0.0-0` |
| Schema validation | `zod` | **4.6.7** | v4 stable; import `{ z } from "zod"` |
| RHF↔Zod bridge | `@hookform/resolvers` | **7.1.0** | peer `zod ^3.25 \|\| ^4.0`, RHF `^7.55 \|\| ^8` — zod v4 OK |
| State | `zustand` | **5.1.1** | MIT, peer react ≥18, 0 vulns |
| Toasts | `sonner` | **2.0.8** | MIT, peer react 18/19, 0 deps; shadcn `add sonner` |
| Icons | `lucide-react` | **1.96.0** | ISC, 0 deps, peer react `^16.5–^19` |

**Snippet:**

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

const JoinSchema = z.object({ code: z.string().length(6) });
type JoinForm = z.infer<typeof JoinSchema>;

const { register, handleSubmit } = useForm<JoinForm>({
  resolver: zodResolver(JoinSchema),
});
```

**Rejected alternatives:**
- Formik — in maintenance mode; RHF is the ecosystem default.
- Yup alone — RHF+Zod gives better TS inference; zod also validates QR/query params outside forms.
- Redux / Jotai — zustand is smaller and sufficient for room/game state.
- react-hot-toast / notistack — sonner is the shadcn-recommended, actively maintained option (Emil Kowalski).
- heroicons / react-icons — lucide is tree-shakeable, zero-dep, matches shadcn defaults.

---

## 9. RECOMMENDED PACKAGE.JSON

```jsonc
{
  "name": "get-together",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    // --- framework (from create-vite react-ts template) ---
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router": "^7.18.8",          // PRD: v7; pinned below v8

    // --- document parsing ---
    "pdfjs-dist": "^6.5.438",           // PDF text extraction (Apache-2.0)
    "mammoth": "^1.13.1",               // DOCX → text (BSD-2-Clause)
    "papaparse": "^5.7.2",              // CSV (MIT, 0 deps)
    "xlsx": "https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz", // XLSX (NOT npm 0.18.5)

    // --- QR ---
    "react-qr-code": "^2.2.0",          // QR generation (SVG)
    "zxing-wasm": "^3.1.9",             // QR scanning (camera → wasm)

    // --- animation ---
    "motion": "^15.0.3",                // Framer Motion successor; import from "motion/react"

    // --- forms / state / ui ---
    "react-hook-form": "^7.94.0",
    "@hookform/resolvers": "^7.1.0",
    "zod": "^4.6.7",
    "zustand": "^5.1.1",
    "sonner": "^2.0.8",
    "lucide-react": "^1.96.0",
    "clsx": "^2.1.1",
    "tailwind-merge": "^3.0.0"
  },
  "devDependencies": {
    // --- from create-vite react-ts template (approx) ---
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^5.0.0",
    "typescript": "~5.9.0",             // template may ship newer TS — keep template's pin
    "vite": "^8.0.0",                   // create-vite 9.4.2 → vite 8.4.6

    // --- Tailwind v4 ---
    "tailwindcss": "^4.3.5",
    "@tailwindcss/vite": "^4.3.5"
  }
}
```

**Install commands (copy-paste):**

```sh
# 1. Scaffold
npm create vite@latest get-together -- --template react-ts
cd get-together

# 2. Core deps
npm i react-router@^7 motion react-hook-form @hookform/resolvers zod zustand sonner lucide-react clsx tailwind-merge

# 3. Parsing (note the CDN tarball for xlsx — npm registry is stale!)
npm i pdfjs-dist mammoth papaparse
npm i --save https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz

# 4. QR
npm i react-qr-code zxing-wasm

# 5. Tailwind v4
npm i -D tailwindcss @tailwindcss/vite
```

**Key integration reminders:**
- PDF worker: `import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url"; pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;`
- Router: import from `"react-router"`, pin `^7` (never 8).
- Animation imports: `from "motion/react"`.
- Scanner wasm: ship `zxing_reader.wasm` same-origin (public/ or bundled asset URL).
- Camera flows need HTTPS; always render manual room-code entry next to the QR scanner.
