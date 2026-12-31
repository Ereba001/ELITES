# ELITES

ELITES is a local-first party game for get-togethers. Create a session, spin the wheel for a category, reveal a question, answer it or invite another player. No account required; sessions persist in the browser.

## Quick start

```bash
npm install
npm run dev
```

## Features

- Turn-based wheel: any player spins on their turn, one round at a time
- Room codes and QR join for live sessions, with a manual code fallback
- Question import: CSV, TXT, MD, TSV and text-based PDF (scanned PDFs unsupported)
- Draft sessions with a one-tap "Generate default questions" starter deck
- Light and dark themes
- Local-first storage with same-browser tab sync (BroadcastChannel + storage events)
- Backend-ready: optional Supabase realtime sync, fully optional

## Import formats

CSV headers, PDF rules and TXT layout are documented in [docs/DESIGN.md](docs/DESIGN.md#import-formats) (section 11, Import formats).

## Backend

The app runs entirely without a backend. Adding Supabase flips on realtime sync across devices; see [docs/BACKEND.md](docs/BACKEND.md).

## Deploy to Vercel

The project builds with `npm run build` into `dist`. `vercel.json` rewrites
client-side routes to the SPA entry point so direct links and refreshes work.
Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project
environment for Preview and Production deployments. Never use the
service-role key in a frontend environment variable.

## Links

- Design system and import formats: [docs/DESIGN.md](docs/DESIGN.md)
- Backend go-live runbook: [docs/BACKEND.md](docs/BACKEND.md)
- Repository: https://github.com/Ereba001/ELITES
