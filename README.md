# poppattern

Know the place before you make the move.

People. Data. A Bigger Picture.

This repository is the standalone marketing website for poppattern. It explains the product and sends people into the web app. The app itself lives at [https://devdrhow.github.io/poppattern-app/](https://devdrhow.github.io/poppattern-app/).

The published site is [https://devdrhow.github.io/poppattern/](https://devdrhow.github.io/poppattern/). Old `/app/` links redirect to the web app.

## What the site covers

- Free community information about 88 U.S. cities for Black communities and people relocating
- Information only, never a recommendation of where to live
- No realtor or lender partners
- Search, city stories, Here vs. Home purchasing power, the map, and saved or shared city cards
- ACS 2020–2024 5-year estimates, BEA Regional Price Parities 2024, and the margin-of-error reliability rule
- Street-level AR on phones, and AR smart glasses later, marked coming soon

The site follows the visitor’s system theme. Light mode is the default when there is no preference. A header toggle can remember a light or dark choice. App screenshots follow the same theme: light captures in light mode, dark captures in dark mode.

## Run locally

Requires Node.js 22 or newer.

```bash
npm test
npm run build
npm run preview
```

`npm run preview` serves the production build at [http://localhost:4173/poppattern/](http://localhost:4173/poppattern/). `npm run dev` serves the source files at the same path.

## Publish

GitHub Pages is the host. The workflow file is `.github/workflows/pages.yml`. It runs on pushes to `main`, and it can also be started by hand (`workflow_dispatch`). It runs the checks, builds `dist`, and deploys that folder.

To publish by hand:

1. Open **Actions**.
2. Choose **Deploy GitHub Pages**.
3. Run the workflow.

After a successful run, the marketing site is at the site root. `/app/` redirects to the web app.

## Links

- Web app: [https://devdrhow.github.io/poppattern-app/](https://devdrhow.github.io/poppattern-app/)
- Android test APK: [https://github.com/devdrhow/poppattern-app/releases/latest](https://github.com/devdrhow/poppattern-app/releases/latest)

A project from The Upper Mint, LLC. poppattern is the brand; The Upper Mint is the originating studio.
