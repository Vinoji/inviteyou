---
name: run-namma
description: Build, run, and drive the InviteForYou (package "namma") Next.js app. Use when asked to start the dev server, build it, screenshot its pages (landing, editor, sample or published invite), run the smoke test, or check a UI change actually renders.
---

Next.js 16 (App Router) app on macOS. Pages are driven with a small
committed Playwright script, `.claude/skills/run-namma/driver.mjs`.
All paths are relative to the project root. Architecture: see `CLAUDE.md`.

## Prerequisites

Node 20+ and the project's deps. `playwright` is a devDependency so the
driver resolves it through normal `node_modules` lookup.

```bash
npm install
npx playwright install chromium   # one-time browser download
```

## Setup

```bash
cp .env.example .env   # then fill in the values (see README.md)
```

`/`, `/templates`, `/sample/<templateId>` and `/create/<templateId>` render
with no env vars (Firebase web config falls back to the production project).
Anything Firestore-backed (`/invite/<slug>`, `/rsvps/<slug>`, most `/api/*`)
needs `FIREBASE_ADMIN_KEY` or it 500s.

## Run (agent path)

Prefer the Browser pane's `preview_start` if a `.claude/launch.json` entry
exists. Otherwise start the dev server in the background and poll the port
(`npm run dev` regenerates the art manifest first, so the first load is slow):

```bash
(nohup npm run dev > /tmp/namma-dev.log 2>&1 &)
for i in $(seq 1 60); do
  [ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/)" = "200" ] && break
  sleep 1
done
```

Drive it:

```bash
node .claude/skills/run-namma/driver.mjs "/" "/ta" "/create/madurai-meenakshi" "/sample/traditional-gold"
```

Screenshots land in `.claude/skills/run-namma/screenshots/<slug>.png`
(`/` → `root.png`, `/create/x` → `create_x.png`). One line per path, `[ok]`
or the console error / navigation failure; non-zero exit on any failure.
**Open and look at the screenshot** — a clean exit only means no errors.

Template ids are in `lib/templates.ts` (`TEMPLATES[].id`). Use
`/sample/<id>` to see a design as guests would without a published slug;
`/invite/<slug>` needs a real published invitation.

Stop the server you started:

```bash
lsof -ti tcp:3000 -sTCP:LISTEN | xargs kill
```

## Test

```bash
npx tsc --noEmit        # type-check (CI runs this)
npm test                # unit tests: money, dates, saved fields, tokens (CI runs this)
npm run lint            # eslint (CI runs this)
npm run lint:css        # stylelint (CI runs this)
npm run smoke           # Playwright smoke over every design, en + ta, phone width
npm run smoke -- http://localhost:3000 --site   # every sitemap page instead
npm run smoke -- http://localhost:3000 madurai-meenakshi lilac-seal   # chosen designs
```

`smoke` needs a running server (best: `npm run build && npm start`). It
blocks the pages' API writes, so nothing reaches the live database. It
reports crashes, console errors, raw message keys / `undefined` / `NaN` on
screen, and sideways scroll.

## Gotchas

- **A 404 page always shows "1 console error"** in the driver report —
  Chromium logs the failed navigation even when the 404 is intended.
- **Stale dev server on port 3000 keeps old env vars.** If another
  `next dev` is running, a new one gives up or moves to 3001 while the old
  one keeps serving 3000 with the `.env` it started with. Kill the process
  holding 3000 and `rm -rf .next/dev` before relaunching.
- **`next dev` rewrites `AGENTS.md`.** It re-adds the "This is NOT the
  Next.js you know" block; committing it keeps the tree clean.
- **Missing art is not an error.** Art slots fall back to drawn art when
  `public/art/<templateId>/` lacks an image. After adding images run
  `npm run art` (regenerates `lib/artManifest.generated.json`).

## Troubleshooting

- **`Cannot find package 'playwright'`** — the script was run from outside
  the project (e.g. a scratch dir). Run `driver.mjs` in place from the root.
- **`/invite/<slug>` or `/api/*` 500s** — `FIREBASE_ADMIN_KEY` missing or not
  on one line in `.env`, or the Firestore database doesn't exist (Admin SDK
  throws `5 NOT_FOUND`, not a permissions error).
- **Raw keys like `editor.foo` on screen** — a message key is missing; see
  the `i18n-maintenance` skill.
