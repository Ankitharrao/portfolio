# Portfolio — Ankitha R Rao

React Router (framework mode, fully pre-rendered) · TypeScript · Tailwind CSS v4 · Motion · Lucide

## Run it

```bash
npm install          # first time only
npm run dev          # http://localhost:5173 — live reload
```

## Check before shipping

```bash
npm run check        # typecheck + production build + screenshots of every page
```

Screenshots land in `screenshots/` (desktop 1440px and phone 390px). The script fails
if any page logs a console error or scrolls sideways.

## Where things live

| Path | What |
|---|---|
| `app/content/profile.ts` | Name, links, positioning line, About text, recognition |
| `app/content/projects/*.ts` | One file per project: facts, decisions, built/planned status, limitations, evidence |
| `app/content/schema.ts` | The content types — every claim has a `source` and capabilities a `status` |
| `app/components/diagrams/` | The interactive diagrams (`FlowDiagram` engine + one config per project) |
| `app/routes/` | Home, case study (`work.tsx`), résumé, 404 |
| `app/app.css` | Design tokens (palette, fonts, easing) and base styles |

Copy marked `DRAFT` in `app/content/profile.ts` is a starting point to rewrite in your own words.

## Content rules

- A claim's `source` says how it was verified: `code`, `self`, `paper`, `chain` or `public`.
- Capabilities are `implemented`, `simulated`, `planned` or `disabled` — never upgrade one without the code to back it.
- The CISC-2026 paper is **accepted**, not published, until it appears in IEEE Xplore.

## Build output

`npm run build` writes static HTML for every route to `build/client/`. Any static host
works; on Vercel set the output directory to `build/client`.
