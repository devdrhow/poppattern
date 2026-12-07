# poppattern

poppattern is a mobile-first civic data app from The Upper Mint, LLC. It shows housing, income, and family life for Black households in U.S. cities, using published U.S. Census Bureau American Community Survey figures and Bureau of Economic Analysis regional price parities.

Tagline: People. Data. A Bigger Picture.

The marketing page is the site root. The app is at `/app/`. On a phone-sized screen, the app opens with a dotted-P splash that plays once per visit in a browser session.

Nothing in this repository is published yet. GitHub Pages is not turned on.

## Run locally

Requires Node.js 22 or newer.

```bash
npm ci
npm test
npm run dev
```

`npm run dev` serves the site at <http://localhost:4173/poppattern/>. The app is at <http://localhost:4173/poppattern/app/>.

```bash
npm run build
npm run preview
```

`npm run preview` serves the production build on port 4173 with the same `/poppattern/` base. The landing page is at `/poppattern/` and the app is at `/poppattern/app/`.

## Refresh the data

```bash
npm run data
```

That downloads the public Census table-based summary files and the BEA MARPP price-parity file, then rewrites `src/data/app-data.json`. Downloads are cached under `.cache/` and are not committed. Commit the regenerated JSON if you want the app to ship the new figures.

The Census data API redirected to a missing-key page on the day the committed file was built, so the script uses the Census Bureau’s public summary files instead. Those are the same detailed tables, and they do not need a key. Price comparisons use BEA’s regional price parities (`MARPP.zip`).

Open Methods in the app for definitions, margins of error, and the privacy note. Feedback stays in the browser. The app does not use cookies or send answers to a server.

## Publish later

The site is meant for GitHub Pages at <https://devdrhow.github.io/poppattern/>. Do not expect that URL to work until you publish.

When you are ready:

1. On GitHub, open **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open **Actions**, choose **Deploy GitHub Pages**, and run that workflow with **Run workflow**.

The workflow file is `.github/workflows/pages.yml`. It runs only when someone starts it by hand (`workflow_dispatch`). It does not deploy on push. It installs dependencies, runs the tests, builds `dist`, and deploys that folder with the Pages actions.

After a successful run, the landing page is at the site root and the app is at `/app/`. A `404.html` copy of the app shell is included in the build so a direct link such as `/app/city/34-51000` still opens the app.

The email signup on the landing page is still a placeholder. It does not send mail.

## Repository layout

- `index.html` — marketing landing page
- `app/index.html` — app shell
- `src/` — Vite, React, and TypeScript app
- `src/data/app-data.json` — generated Census and BEA data, committed
- `scripts/fetch-data.ts` — `npm run data`
- `public/` — icons, landing screenshots, and the splash GIF
- `docs/brand/` — brand board and logo reference
- `docs/landing-desktop.png`, `docs/landing-mobile.png` — landing previews, not part of the site
- `docs/poppattern-splash.mp4` — splash source video
- `BUILD_SPEC.md` — product rules for the app
- `.github/workflows/pages.yml` — manual GitHub Pages deploy
