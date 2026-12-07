# poppattern — rebuild specification

This document is a complete specification of a working prototype. Another engineer or another AI can recreate the same app from this file alone, with no access to the original repository.

The product name, colors, and fonts are isolated in [section 5](#5-theme-tokens-swap-this-block-to-rebrand). To rebrand, replace that block and the two files it names. Do not hunt through screens for hex values or the product name.

Do not invent statistics. Every number on screen comes from the data pipeline in [section 14](#14-data-pipeline). If a figure cannot be read from the published files, show it as unavailable.

---

## 0. Ready-to-paste opening prompt

Paste the following to ChatGPT, then paste this entire document underneath it.

```text
You are rebuilding a mobile-first civic data web app from the specification that follows. Match it. Do not redesign it, do not add accounts, surveys, notifications, maps of land area, video, ads, cookies, or analytics, and do not invent or hardcode any statistic.

Rules:
- The product name, tagline, colors, and fonts live only in the theme block in section 5, in src/config.ts, in the :root block of src/styles.css, and in the font imports in src/main.tsx. Use CSS variables everywhere else.
- Fetch real U.S. Census ACS 2020–2024 5-year table-based summary files and BEA 2024 Regional Price Parities. The Census data API may redirect to a missing-key page. Use the summary-file URLs in section 14. Do not substitute made-up numbers.
- Every displayed number carries geography, year, table or file, source, and a margin of error, or an explicit note that the margin was not published. Flag estimates whose margin of error is more than 30 percent of the estimate. Do not use flagged estimates in peer matching or the story score.
- "Black" means Black or African American alone unless a table title says otherwise.
- Cities are Census places (summary level 160), including consolidated-city balances. They are not metropolitan areas and not land area.
- Build the 88 places in section 8, with Newark, NJ as the only pilot city.
- Implement the metric formulas, MOE formulas, paycheck formulas, peer weights, and story score exactly.
- After the app runs, show Newark’s Black median household income with its margin of error, and run the paycheck example in section 11. Those results must match the published inputs, not a memorized number.

The specification follows.
```

---

## 1. Purpose and target user

**Job.** A Black working parent or professional wants, in a few minutes, to see what housing, income, and family life look like for Black households in their city, or in a city they might move to.

**First pilot.** Testers are in Newark, New Jersey. The home screen leads with Newark. Newark is the only city with `pilot: true`.

**What the app is.** A graphic-first, mobile-first guide. It compares Black households in a city with all households in that city and with the United States. It compares how far one paycheck goes in two cities. It suggests similar places. It tells one short story computed from the same data.

**What the app is not.** It is not a general survey, a restaurant guide, a notification product, an account system, a land-area quiz, or a video site. It does not use cookies, ad targeting, or third-party analytics.

**Tone.** Warm, friendly, and everyday. Sentence-case titles. Do not rank communities as good or bad people. Say what the published estimates show, and say what they do not measure.

**Name.** `poppattern`, always lowercase in the interface. It is the `APP_NAME` constant. Tagline: `People. Data. A Bigger Picture.`

---

## 2. Product rules that must not drift

1. Change the name only in `src/config.ts` (`APP_NAME`). The document title is set from that constant at runtime.
2. Change colors and fonts only in the theme block (section 5).
3. Never hardcode a Census or BEA statistic in a component. Components format values from `src/data/app-data.json`.
4. If a value is null, the UI says “Not available” and shows `unavailable`. It does not show zero.
5. Rates are stored as fractions from 0 to 1, not as already-multiplied percents.
6. Dollar medians are stored in 2024 inflation-adjusted dollars, as published.
7. Peer matching does not use land area, latitude, or longitude.
8. The story score is labeled as a summary this app calculates. It is not a Census product and it has no margin of error of its own. The estimates under it do.
9. A salary typed on the compare screen is used only for the math on that screen. It is not written to storage and it is not sent anywhere.
10. Feedback is stored only in `localStorage` on the device.

---

## 3. Tech stack and versions

Node.js 22 or newer. The app is a Vite single-page app. Package manager: npm. `"type": "module"`.

Install these packages. These are the versions the prototype resolved on December 6, 2026. If you are recreating from scratch, use these:

| Package | Version |
| --- | --- |
| react | 19.3.1 |
| react-dom | 19.3.1 |
| react-router-dom | 7.18.7 |
| @fontsource/inter | 5.2.8 |
| vite | 8.4.1 |
| @vitejs/plugin-react | 6.3.1 |
| typescript | 7.0.2 |
| vitest | 5.1.2 |
| tsx | 4.23.15 |
| @types/react | 19.3.3 |
| @types/react-dom | 19.3.0 |
| @types/node | 26.6.11 |

Scripts in `package.json`:

```json
{
  "scripts": {
    "data": "tsx scripts/fetch-data.ts",
    "dev": "vite --host 0.0.0.0",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview --host 0.0.0.0 --port 4173",
    "test": "vitest run"
  }
}
```

`vite.config.ts` must set `server.allowedHosts: true` and `preview.allowedHosts: true`, host `true`, port 4173 for both server and preview, and Vitest `environment: "node"` including `src/**/*.test.ts`.

`tsconfig.json`: target ES2022, `module` ESNext, `moduleResolution` bundler, `allowImportingTsExtensions` true, `jsx` react-jsx, `strict` true, `noEmit` true, `resolveJsonModule` true, `noUnusedLocals` and `noUnusedParameters` true. Include `src`, `scripts`, and `vite.config.ts`.

TypeScript imports in `scripts/` use explicit `.ts` extensions so `tsx` can run them.

Fonts are self-hosted through `@fontsource`. Do not load Google Fonts. Do not add analytics scripts.

---

## 4. Project structure

```text
package.json
package-lock.json
tsconfig.json
vite.config.ts
index.html
README.md
BUILD_SPEC.md
scripts/cities.ts          city seeds, state FIPS, CBSA codes
scripts/fetch-data.ts      downloads Census and BEA files, writes JSON
src/config.ts              APP_NAME, APP_TAGLINE, FEEDBACK_STORAGE_KEY
src/main.tsx               font imports, router, document title
src/App.tsx                shell, routes, scroll reset
src/styles.css             theme tokens in :root, then layout
src/types.ts
src/vite-env.d.ts
src/data/app-data.json     generated; commit it
src/data/integrity.test.ts
src/lib/data.ts            loads JSON
src/lib/stats.ts           MOE math and thresholds
src/lib/format.ts
src/lib/match-place.ts
src/lib/paycheck.ts
src/lib/peers.ts
src/lib/story.ts
src/lib/title.ts
src/lib/logic.test.ts
src/components/BottomNav.tsx
src/components/Charts.tsx
src/components/Feedback.tsx
src/components/SourceLine.tsx
src/pages/ExplorePage.tsx
src/pages/CityPage.tsx
src/pages/ComparePage.tsx
src/pages/StoryPage.tsx
src/pages/MethodsPage.tsx
```

Routes, using `BrowserRouter`:

| Path | Screen |
| --- | --- |
| `/` | Explore |
| `/city/:id` | City profile. `id` is `stateFips-placeFips`, for example `34-51000` |
| `/compare` | Paycheck. Query `from` and `to` are city ids |
| `/story` | Story, then feedback |
| `/methods` | Methods and privacy |
| anything else | Explore |

On each pathname change, `window.scrollTo(0, 0)`.

`index.html`: `lang="en"`, viewport `width=device-width, initial-scale=1, viewport-fit=cover`, `theme-color` equal to the mast color, a short description that does not depend on the product name beyond what the script sets, and `<div id="root">`. The static `<title>` is `poppattern`. `main.tsx` sets `document.title` from `APP_NAME`. `theme-color` is the cream `#fff6e4`. The favicon is `/favicon.svg`, the same dotted P.

---

## 5. Theme tokens (official board)

The visual source of truth is `docs/brand/poppattern-brand-board.jpg` (the brand board) and `docs/brand/logo-reference.jpg` (concept 4, Structured & Minimal). The logo SVG is traced from the logo reference. Do not copy the board’s stock photos or the made-up figures (50K+, 1,200+, 300+, 99%). Every statistic in the app still comes from Census and BEA.

Names, colors, and fonts live in `src/config.ts`, the `:root` block of `src/styles.css`, and the font imports in `src/main.tsx`.

### 5.1 Name and voice

```ts
export const APP_NAME = "poppattern";
export const APP_TAGLINE = "People. Data. A Bigger Picture.";
export const FEEDBACK_STORAGE_KEY = "poppattern-feedback-v1";
```

The wordmark is lowercase Inter 800, navy, tight tracking (`letter-spacing: -0.05em`). On the home screen it sits under the dotted P, and the tagline sits under the wordmark in a lighter navy (`#334155`, weight 500). On inner screens the P and the wordmark sit side by side in the header. There is no rounded-square tile around the header mark.

Voice stays warm and everyday, sentence case. Examples: “Around Newark”, “See the city stats”, “See what a paycheck does”, “Cities that feel similar”, “Try another city”, “Show me this story”, “Same paycheck. Different city.”, “Where the numbers come from”, “Finished exploring?”. Source lines, years, tables, and margins of error stay exact.

### 5.2 Color tokens

Sampled from the board and confirmed against the printed labels:

| Token | Hex | Role on the board |
| --- | --- | --- |
| `--navy` / `--ink` | `#0F172A` | Navy primary. Text, quiet-button outline |
| `--cobalt` | `#3B82F6` | Cobalt. Data, trust, primary pills, chart series |
| `--cobalt-ink` | `#1D4ED8` | Darker cobalt used only for small link text |
| `--amber` | `#F59E0B` | Amber. Opportunity, lower logo dots, one chart series |
| `--coral` | `#F43F5E` | Coral. People, logo bowl, Black-household series |
| `--violet` | `#8B5CF6` | Violet. Creativity, upper logo bowl, U.S. Black series |
| `--gray` / `--paper-deep` / `--line` | `#E5E7EB` | Light gray background and rules |
| `--paper` | `#F8FAFC` | Page wash, slightly lighter than the gray |
| `--card` / `--mast` | `#FFFFFF` | White cards and the light header |
| `--muted` | `#475569` | Secondary text, 7.6:1 on white |
| `--caution` / `--caution-bg` | `#92400E` / `#FEF3C7` | Wide-margin chip. Amber itself is too light for small text |

```css
:root {
  --navy: #0f172a;
  --cobalt: #3b82f6;
  --cobalt-ink: #1d4ed8;
  --amber: #f59e0b;
  --coral: #f43f5e;
  --violet: #8b5cf6;
  --gray: #e5e7eb;
  --paper: #f8fafc;
  --paper-deep: #e5e7eb;
  --card: #ffffff;
  --ink: #0f172a;
  --ink-soft: #1e293b;
  --muted: #475569;
  --line: #e5e7eb;
  --caution: #92400e;
  --caution-bg: #fef3c7;
  --mast: #ffffff;
  --shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
  --nav-h: calc(4.6rem + env(safe-area-inset-bottom));
  --max: 40rem;
  --serif: "Inter", "Segoe UI", sans-serif;
  --sans: "Inter", "Segoe UI", sans-serif;
}
```

Contrast: navy on white is 17.8:1. White on cobalt `#3B82F6` is 3.7:1, which is what the board uses for pill labels (bold, large). Small links use `--cobalt-ink` (`#1D4ED8`, 6.7:1 on white) so body links clear WCAG AA. Navy on amber is 8.3:1, so amber is a fill and a chip background, not small text.

Chart series: Black households here `--coral`, everyone here `--cobalt`, Black households in the U.S. `--violet`, everyone in the U.S. `--amber`.

Primary buttons are cobalt pills with white type. Quiet buttons are white pills with a navy outline. Cards are white, radius 18px, soft navy shadow. The home Newark figures sit in a divided stats strip, not the board’s fake 50K+ numbers.

### 5.3 Type

`@fontsource/inter` 5.2.8, files `400.css`, `600.css`, `700.css`. Headlines are Inter 800, `letter-spacing: -0.045em`, line-height 1.05. The home wordmark is about 2.35rem. Body is 1.0625rem / 1.5.

### 5.4 Logo construction

`src/components/LogoMark.tsx`, `public/logo.svg`, `public/favicon.svg`, and `public/icons/app-icon-light.svg`, `app-icon-dark.svg`, `app-icon-colored.svg`.

The mark is 22 circles traced from `docs/brand/logo-reference.jpg`. The stem is two columns and six rows. The bowl uses the top four rows and closes back toward the stem. The right side of the bowl uses a few larger and smaller dots. ViewBox `0 0 202 248`. Coordinates below are in that viewBox. Colors are the sampled core of each dot in the reference (JPEG shifts them a few points off the six swatches; the flow is cobalt at the top left, violet, coral, then amber at the bottom of the stem).

| x | y | r | fill |
| --- | --- | --- | --- |
| 36 | 30 | 15 | #2A61F2 |
| 60 | 19 | 13 | #265FE2 |
| 95 | 26 | 15 | #7140CF |
| 130 | 26 | 12 | #A248AC |
| 23 | 67 | 13 | #306CE8 |
| 60 | 57 | 14 | #295CD9 |
| 99 | 54 | 9 | #773DB8 |
| 142 | 56 | 13 | #DB5049 |
| 170 | 56 | 14 | #ED654B |
| 23 | 96 | 16 | #3B7AE4 |
| 60 | 98 | 15 | #5D3EC8 |
| 102 | 107 | 9 | #DD5442 |
| 138 | 106 | 14 | #E36F4A |
| 183 | 92 | 13 | #EC7A55 |
| 23 | 140 | 13 | #5456D1 |
| 60 | 140 | 12 | #E4723C |
| 98 | 151 | 14 | #E75D39 |
| 130 | 144 | 13 | #DD7649 |
| 35 | 188 | 14 | #FA9835 |
| 66 | 174 | 13 | #ED8B32 |
| 32 | 226 | 15 | #EF9131 |
| 60 | 216 | 16 | #E88832 |

App icons place that same drawing, scaled, inside a 64×64 rounded square (`rx` 14):

- Light: white tile
- Dark: navy `#0F172A` tile
- Colored: cobalt `#3B82F6` tile

The favicon is the colored tile. The header and home splash use the bare mark, with no tile. Skip the concept-board caption “4 / STRUCTURED & MINIMAL”.

### 5.5 Motif

Home header: four overlapping circles (cobalt, amber, coral, violet) behind the lockup, `aria-hidden`. Comparison graphics are lollipops: a 5px rounded stem and a 14px dot. A five-dot divider separates sections. The empty paycheck state is three pulsing dots. The city page shows Black alone share as a 10×10 waffle. Scatter points are dots. `prefers-reduced-motion` turns the pulse off.

---

## 6. Shared components

### 6.1 Bottom navigation

Fixed. Items, in order: Explore (`/`), Compare (`/compare`), Story (`/story`), Methods (`/methods`).

Explore is current on `/` and on any `/city/...` path. The others are current when the pathname starts with their href.

Icons are inline 22px SVG strokes, `currentColor`, round caps: a magnifying glass, three vertical bars, an open book, an info circle. Labels are 0.78rem, weight 700. Current item: navy text on `--lavender-soft`.

Use client-side navigation, not a full page reload.

### 6.2 Source line

Every number a person can read has a source line. The value itself is already in the heading or the bar. The source line does not repeat the big value except when the value is null (“Not available.”).

Order:

1. Optional bold label.
2. “Not available.” if value is null.
3. Geography. Year. Table. Margin of error.
4. Universe.
5. If `baseValue` is present: `Base {count} ±{baseMoe}.`
6. `derived` sentence, when present.
7. Source name. Link text “Summary file” to `file`.
8. If `caution`: a chip, “Wide margin of error — read this lightly”.
9. `unavailable` text, when present.

Margin-of-error formatting:

- Dollars: `±$1,234` with the standard U.S. currency format, no cents.
- Percents: the stored margin is a fraction. Show `±N percentage points`. One decimal if the absolute point value is under 10, otherwise zero decimals.
- Counts: `±` plus grouped integer.
- If `moe` is null: show `moeNote`, or “Margin of error not published”.

Value formatting:

- Dollars: U.S. currency, 0 fraction digits.
- Percents: U.S. percent, exactly 1 decimal (`23.8%`).
- Counts: grouped integer.
- Null: “Not available”.
- Price indexes on the compare screen: one decimal (`112.6`). The math uses the full published index, not the rounded display.

### 6.3 Compare bars

Props: `caption` (kicker) and rows of `{ label, estimate, tone }`. Tones: `city-black`, `city-all`, `us-black`, `us-all`.

Each row: label on the left, value and margin on the right, then a lollipop (stem plus dot) in the series color. If the value is null, print “Not available.” plus `unavailable`, and no mark. If `caution`, show the chip “Wide margin of error”. Above the source lines, the kicker is “Where the numbers come from”.

Then the source lines.

---

## 7. Screens

Copy below is the prototype copy. Keep it, aside from substituting `APP_NAME` and `APP_TAGLINE`.

### 7.1 Explore (`/`)

**Mast.** Cream field. Dotted P beside `h1` = `APP_NAME`. Tagline: `APP_TAGLINE`.

**Search.** Sticky to the top of the scroll, background `--paper`, bottom border `--line`. Label: “Find a city”. Placeholder: “Newark, Atlanta, your state…”. `type="search"`, `inputMode="search"`, `autoComplete="off"`.

Hint, outside the sticky box so the sticky strip stays short: “88 cities with sizable Black communities. Figures are Census places, not whole metro areas.” Use the real city count, not a hardcoded 88, if the list length changes. The prototype has 88.

Filter is case-insensitive and matches city name, postal abbreviation, or state name. Empty query is not a filter.

**When the query is empty:**

1. **Around Newark card**, only if the pilot city exists. Kicker: “Around Newark”. Title: “Newark, NJ”. Lead: “About {Black population} of {total population} residents are Black alone — {share}.” Omit the share clause if share is null. If either population is null, do not invent the sentence; the city page has the fallback.
2. Three stats in one row from 720px up, stacked below that:
   - “Black median income” / big number / “U.S. Black households: {US Black median income}”
   - “Black homeownership” / big number / “U.S. Black households: {US Black homeownership}”
   - “Black renters over 30% of income” / big number / “U.S. Black renters: {US Black rent burden}”
3. Buttons: “See the city stats” (primary, yellow) to `/city/34-51000`, and “See what a paycheck does” (quiet) to `/compare?from=34-51000`.
4. **Peers.** A dot divider, then `h2`: “Cities that feel similar”. Fine print: “Matched on population, Black share, income, homeownership, rent burden, and child poverty. Not land area.” Four rows. Each row is the peer city and state, the reason sentence, and a chevron. The row links to that city.
5. **Story teaser**, if the story has a top city. Kicker: “A story from the numbers”. `h2`: “Where the numbers look steadier”. Body: “Among {eligibleCount} cities with reliable estimates, {top city name} is at the top of a simple score built from income, homeownership, rent burden, child poverty, and college attainment.” Link: “Show me this story” to `/story`.

**City directory.** `h2` is “Cities that match” when searching and “Try another city” otherwise. No matches: “No city matched. Try another name.”

With a query, show a flat list. Each row: “Name, ST”, and either “{share} Black alone” or “Black share unavailable”.

Without a query, group by state name. Each group is a `<details>`. Summary: “{State name} ({count})”. New Jersey is open. Others are closed. Rows inside use the city name only, plus the Black-alone share.

### 7.2 City profile (`/city/:id`)

Unknown id: `h1` “We don’t have that city yet” and a link “Try another city”.

**Header.** Kicker is the state name (“New Jersey”). `h1` is “Newark, NJ”. Lede:

“About {Black population} of {total population} residents are Black alone — {share}. These are {year} averages for {censusName}, inside the city limits.”

If either population is null: “Population figures are incomplete for this place. ” and still the “These are …” sentence.

**In-page nav.** “Income”, “Housing”, “Family”, “Education”, “Similar places”. These are hash links.

**How to read.** A 100-dot waffle shows the Black alone share. Then: “The colored dot sits on the estimate. The thin line is the margin of error. Coral is Black households here, sky blue is everyone here, lavender is Black households in the United States, and yellow is everyone in the United States.”

**Income.** `h2` “Income”. “Median means half of households are above this and half are below. It is not a paycheck, and it is not the average. Dollars are Census 2024 inflation-adjusted dollars.”

Chart caption “Median household income”. Rows:

- Black households, this city → `medianIncomeBlack`
- All households, this city → `medianIncomeAll`
- Black households, United States → national `medianIncomeBlack`
- All households, United States → national `medianIncomeAll`

**Housing.** `h2` “Housing”. “Home value is for owners. Rent is the city’s median for all renters — the detailed tables do not publish a Black median rent. Rent burden is the share of renters paying over 30% of household income.”

Charts:

- “Median home value, owners” with Black homeowners / All homeowners / Black homeowners, United States / All homeowners, United States. Fields: `medianHomeValueBlack`, `medianHomeValueAll`, and the national pair.
- “Median gross rent, all renters” with This city and United States (`medianRentAll` only). Then a missing line with `medianRentBlack.unavailable`.
- “Homeownership” with the four-way Black / all / U.S. Black / U.S. all pattern.
- “Renters paying over 30% of income”. Nouns: “Black renters” and “All renters”, this city and United States.

Then: “Among Black renters here, {severeRentBurdenBlack} pay more than half their income ({margin}). Among Black renters in the United States, it is {national severe} ({margin}).” Plus source lines for both severe estimates.

**Family.** `h2` “Family life”. “These counts are families — people related by birth, marriage, or adoption — not every household. “No spouse in the home” is the Census category closest to a single parent. An unmarried partner can still live there.”

Charts:

- “Families with related children under 18”. Noun “Black families” / “All families”.
- “Of those families, no spouse in the home”. Noun “Black families with children” / “All families with children”.
- “Children under 18 in poverty”. Noun “Black children” / “All children”.

**Education.** `h2` “Education”. “Adults age 25 and over with a bachelor’s degree or higher.” Chart caption “Bachelor's degree or higher”. Noun “Black adults 25+” / “All adults 25+”.

**Peers.** A dot divider, then `h2` “Cities that feel similar”. “Similar in size, Black share, income, homeownership, rent burden, and child poverty. Land area is not used. Wide margins of error are left out of the match.”

If none: “Not enough reliable estimates to suggest a peer.” Otherwise four rows as on Explore. Primary button: “See what a paycheck does” to `/compare?from={this id}&to={first peer id}` when a peer exists.

The four-row helper: given a noun that starts with “Black ”, the “all” label replaces that prefix with “All ”. Each row is “{noun}, this city”, “{all noun}, this city”, “{noun}, United States”, “{all noun}, United States”.

### 7.3 Compare / paycheck (`/compare`)

Kicker: “Money and place”. `h1`: “Same paycheck. Different city.”

Lede: “Type a yearly amount before taxes. The price comparison uses the metro-area price index. The rent check uses each city’s median rent. Your number stays on this screen and is not saved.”

**Salary.** Label “Yearly pay, before taxes”. Placeholder “Type an amount”. `inputMode="decimal"`, `autoComplete="off"`. Parse by stripping `$`, commas, and spaces. Accept only a positive integer or decimal. Empty is “not entered”, not zero. Invalid non-empty: “Use a number greater than zero. Commas and a dollar sign are fine.”

**City A and City B.** Native `<select>`, options “{name}, {postal}” sorted by state then name. Changing a select writes `from` or `to` on the query string with `replace: true`.

Defaults: City A is the `from` query, else the pilot, else the first city. City B is the `to` query, else the pilot’s first peer, else the second city.

**Results**, in a card with `aria-live="polite"`. Title: “{A} and {B}”.

If both cities share a non-null `rpp.geographyCode`, a gold callout:

“These cities are in the same metro area, {geographyName}. BEA gives them the same price index, {index or “which was not published”}. The rent check below is where the cities can differ, because median rent is measured inside the city limits.”

If salary is null: three pulsing dots and “Type a yearly paycheck to see the comparison.”

If salary is set:

1. Two cards, side by side from 720px. Each: “{city} buying power, U.S. prices”, the national-equivalent dollars, “Metro index {one decimal} · {metro name}”. If that city’s all-items index or the U.S. index is null: “Price index unavailable”.
2. If both all-items indexes exist, a callout: “A paycheck of {salary} in {A} buys about as much as **{equivalent}** would in {B}, using all-items metro price indexes.” Fine print: “Calculated as paycheck × ({B} index {b} ÷ {A} index {a}). This is not a Census estimate and has no margin of error of its own. BEA does not publish a margin of error for the index.” If an index is missing: “A price-index comparison is unavailable because one of these metros is missing from the BEA file.”
3. `h3` “If you paid the city’s median rent”. Two cards. If rent is null: “Not available” and the source line. Otherwise: “{percent} of this pay”, “{annual rent} a year (±{annual moe}). About {left} left before taxes (±{left moe}).”, “Margin of error on that share: ±{one decimal} percentage points.” Caution chip if the rent estimate is flagged. Source line for `medianRentAll`.
4. Fine print: “Median rent is what a typical renter already pays in that city, not a prediction of your rent. It is not limited to Black renters. Taxes, childcare, and debt are not subtracted.”

**Indexes**, always, even before a salary: `h3` “Where these price numbers come from”. For each city: “{name}: all items {index or not available}, housing {index or not available}. {metro name or Metro not matched}. {year or Year not published}. {rpp.note} {rpp.source}. Link “BEA file”. Margin of error: not published by BEA for this index.”

Then: “United States all-items index {index}, {year}. {source}.”

Links: “Open {A}” and “Open {B}”.

Formulas are in section 11. Do not also deflate the paycheck by the housing index. That would count housing twice. Show the housing index as context only.

### 7.4 Story (`/story`)

Kicker: “A story from the numbers”. `h1`: “Where the numbers look steadier”.

Lede: “Five cities where income, homeownership, rent, child poverty, and college attainment look stronger for Black households — and five where those same Census estimates look harder. This is a reading of the cities in this app, not a verdict on where a family should live.”

**How the score works.** “A city is included when at least 20,000 residents are Black alone and at least 4 of the five measures have a margin of error no larger than 30% of the estimate. {eligibleCount} cities qualify. {excluded} are left out.”

“Each measure is turned into a percentile inside that group. Higher income, homeownership, and college attainment raise the score. Higher rent burden and child poverty lower it. The score is the average of those percentiles, from 0 to 100. It is not a Census product, and it has no margin of error of its own. The estimates under it do.”

Use the constants, so the sentences stay tied to the code. The prototype numbers are 20,000, 4, and 30.

**Steadier.** `h2` “Steadier on these five measures”. A numbered list of the top 5: link “{n}. {name}, {ST}” and the score rounded to an integer. Then `RankBars` caption “Black median household income” for those five, with a U.S. Black median income reference tick when that value exists.

Under the chart, “Why {top city} leads on this score” and a list of the five measures: “{label}: {formatted value} · percentile {rounded part}”, or “ (left out of the score)” when that city has no part for that measure.

**Harder.** Omit this section when the ranked list has 5 or fewer cities. Otherwise `h2` “Where these measures look harder”. “A lower score means the published estimates look harder on income, housing costs, child poverty, or college attainment. It does not measure culture, safety, schools, or whether a family would thrive there.” List the bottom 5, worst first (lowest score at the top of this list). `RankBars` caption “Black children under 18 in poverty”, reference the U.S. Black child-poverty rate.

**Scatter.** `h2` “Income against rent burden”. The plot from section 5.6. Points are eligible cities with unflagged income and unflagged rent burden. Group is `pilot` if it is Newark, else `steadier` if it is in the top 5, else `harder` if it is in the bottom 5, else `other`. A table under the plot lists only non-other points: City (link), Black median income, Black rent burden. Columns: “City”, “Black median income”, “Black rent burden”.

**Newark.** If Newark is in the ranked list: `h2` “Newark in this set”. “{name} ranks {rank} of {n} on this score. Black median household income is {value}, compared with {U.S. Black income} for Black households nationwide. Black homeownership is {value}, and {rent burden} of Black renters pay over 30% of income.” Link “See Newark’s full profile”.

If Newark is missing from the ranking: “Newark does not have enough reliable estimates to join this ranking.”

**Measure list.** `h2` “What the five measures are”. The five labels from section 13, each with “ (higher raises the score)” or “ (higher lowers the score)”. Link “The full method” to `/methods#score`.

**Feedback** follows, in the same page, not a modal.

### 7.5 Feedback

Card. Kicker “Optional”. `h2` id `feedback-title`: “Finished exploring?”. “Two quick questions. This stays on this phone.”

Fieldset legend: “Did this help you think about a city?” Radios, name `helpful`:

- `yes` — “Yes”
- `some` — “A little”
- `no` — “Not really”

Label: “What should we explain more clearly? You can leave this blank.” Textarea id `feedback-note`, `maxLength` 500, 3 rows.

Button “Save on this phone”, disabled until a radio is chosen. On save, write localStorage and show: “Saved on this phone. Nothing was sent to a server.” Scroll that message into view with `behavior: "instant"` so it sits above the fixed nav. Do not jump to the message on a later visit just because an old answer exists; only scroll when the person just pressed save.

Load any existing answer on mount so the form shows what was saved.

Fine print: “We do not use cookies, accounts, ads, or tracking. Your answer stays in this browser’s local storage.” Link “Privacy note” to `/methods#privacy`.

Storage key: `poppattern-feedback-v1`. JSON:

```json
{ "helpful": "yes", "note": "Clearer rent notes", "savedAt": "2026-12-06T00:00:00.000Z" }
```

`helpful` must be one of the three values or the stored record is ignored. No network request. No cookie.

### 7.6 Methods and privacy (`/methods`)

Kicker: “Plain language”. `h1`: “Where the numbers come from”. The nav label stays Methods.

Opening: “Every figure in this app comes from a published table. If a number could not be read from those files, the screen says it is not available. Nothing here is a modeled guess.”

The page is prose. Pull the live sentences from `appData.meta` and from the constants in `src/lib/stats.ts` so the page cannot disagree with the code. The prototype’s meta text is:

- **What “Black” means here** (`#race`). `meta.raceNote`, then: “Household tables use the race of the householder. A Black householder’s household can include people of any race. That is the Census definition, and it is not the same thing as “a household where everyone is Black.””
- **Cities, not metros** (`#geography`). `meta.geographyNote`, then: “Newark is Newark city, not the New York–Newark metro and not Essex County. Suburbs outside the city limits are not included. That matters if you are weighing a move: city and suburb can look very different.”
- **The years** (`#years`). The Census figures are the `meta.acsSpan` American Community Survey 5-year estimates (vintage `meta.acsVintage`). They average five years, including the pandemic years. They are not a picture of this month. Dollar amounts are in 2024 inflation-adjusted dollars. Price indexes are BEA regional price parities for `meta.rppYear`. Then `meta.rppRelease`. “The rent check and the price index are both the latest published series, but they are not the same time window.”
- **Margins of error** (`#moe`). Explain the 90% Census margin, the 30% relative rule, and that 30% of the estimate is about a coefficient of variation of 18% because the published margin is about 1.645 times the standard error. Say rankings and peer matches skip flagged estimates. Describe the ratio approximation in section 10. Say some totals, including the United States population and New York City’s population, are controlled and have no published margin. “The threshold stored with this data file is {meta.highRelativeMoe}.”
- **The measures** (`#measures`). The table list in section 9, in sentences, then `meta.apiNote`.
- **Similar places** (`#peers`). The six features, weights described in words, land area excluded, at least 3 shared features, show 4. Also print `meta.peerCount` and `meta.minPeerFeatures`.
- **Paycheck comparison** (`#paycheck`). The formulas in section 11 in words. State that Newark and New York City share the New York–Newark–Jersey City index. State that rent is not also removed from a housing-index-adjusted paycheck.
- **The story score** (`#score`). Eligibility and the percentile average. Print both the code constants and `meta.minBlackPopulationForStory` and `meta.minStoryMetrics`. “It is a reading aid. It is not a grade for a community.”
- **What this does not measure.** Wealth and debt. Discrimination, policing, health, school quality. Taxes, childcare, transportation. Black residents who also identify as another race. Suburbs outside the city limits. Irvington, New Jersey, is a township in Census geography, not a place, so it is not in this build. What any one family will pay for rent.
- **Privacy** (`#privacy`). “This app does not use cookies, accounts, analytics, or ads. It does not send the cities you open, or the paycheck you type, to a server. The paycheck is used only to do the math on this screen and is not saved.” “The two story questions are optional. If you save an answer, it stays in this browser’s local storage on this device. You can clear it by clearing site data for this page. We do not sell or target anything, because we do not receive the answer.”
- **Refresh the files.** “The numbers are saved in the app from a build on {meta.acsRetrieved}. Census summary files: {meta.acsProduct}. BEA file retrieved {meta.rppRetrieved}. To rebuild from the public files, run `npm run data`. That rewrites `src/data/app-data.json`. The product name is the `APP_NAME` constant in `src/config.ts`.”

---

## 8. The 88 places

Summary level 160 only. `id` is `{stateFips}-{placeFips}`. GEOID is the Census `GEO_ID` from the 2024 5-year geography file (`0100000US` for the nation). CBSA is the BEA metro code joined to MARPP. Newark is the only pilot.

Match places by name before trusting this table, using section 14.4. The table is the match the prototype accepted.

| City | ST | State FIPS | Place FIPS | GEOID | Census name | CBSA |
| --- | --- | --- | --- | --- | --- | --- |
| Birmingham | AL | 01 | 07000 | 1600000US0107000 | Birmingham city, Alabama | 13820 |
| Huntsville | AL | 01 | 37000 | 1600000US0137000 | Huntsville city, Alabama | 26620 |
| Mobile | AL | 01 | 50000 | 1600000US0150000 | Mobile city, Alabama | 33660 |
| Montgomery | AL | 01 | 51000 | 1600000US0151000 | Montgomery city, Alabama | 33860 |
| Phoenix | AZ | 04 | 55000 | 1600000US0455000 | Phoenix city, Arizona | 38060 |
| Little Rock | AR | 05 | 41000 | 1600000US0541000 | Little Rock city, Arkansas | 30780 |
| Compton | CA | 06 | 15044 | 1600000US0615044 | Compton city, California | 31080 |
| Inglewood | CA | 06 | 36546 | 1600000US0636546 | Inglewood city, California | 31080 |
| Long Beach | CA | 06 | 43000 | 1600000US0643000 | Long Beach city, California | 31080 |
| Los Angeles | CA | 06 | 44000 | 1600000US0644000 | Los Angeles city, California | 31080 |
| Oakland | CA | 06 | 53000 | 1600000US0653000 | Oakland city, California | 41860 |
| Richmond | CA | 06 | 60620 | 1600000US0660620 | Richmond city, California | 41860 |
| Sacramento | CA | 06 | 64000 | 1600000US0664000 | Sacramento city, California | 40900 |
| San Diego | CA | 06 | 66000 | 1600000US0666000 | San Diego city, California | 41740 |
| San Francisco | CA | 06 | 67000 | 1600000US0667000 | San Francisco city, California | 41860 |
| Denver | CO | 08 | 20000 | 1600000US0820000 | Denver city, Colorado | 19740 |
| Bridgeport | CT | 09 | 08000 | 1600000US0908000 | Bridgeport city, Connecticut | 14860 |
| Hartford | CT | 09 | 37000 | 1600000US0937000 | Hartford city, Connecticut | 25540 |
| New Haven | CT | 09 | 52000 | 1600000US0952000 | New Haven city, Connecticut | 35300 |
| Wilmington | DE | 10 | 77580 | 1600000US1077580 | Wilmington city, Delaware | 37980 |
| Washington | DC | 11 | 50000 | 1600000US1150000 | Washington city, District of Columbia | 47900 |
| Jacksonville | FL | 12 | 35000 | 1600000US1235000 | Jacksonville city, Florida | 27260 |
| Miami | FL | 12 | 45000 | 1600000US1245000 | Miami city, Florida | 33100 |
| Orlando | FL | 12 | 53000 | 1600000US1253000 | Orlando city, Florida | 36740 |
| Tallahassee | FL | 12 | 70600 | 1600000US1270600 | Tallahassee city, Florida | 45220 |
| Tampa | FL | 12 | 71000 | 1600000US1271000 | Tampa city, Florida | 45300 |
| Atlanta | GA | 13 | 04000 | 1600000US1304000 | Atlanta city, Georgia | 12060 |
| Augusta | GA | 13 | 04204 | 1600000US1304204 | Augusta-Richmond County consolidated government (balance), Georgia | 12260 |
| Columbus | GA | 13 | 19000 | 1600000US1319000 | Columbus city, Georgia | 17980 |
| Savannah | GA | 13 | 69000 | 1600000US1369000 | Savannah city, Georgia | 42340 |
| Chicago | IL | 17 | 14000 | 1600000US1714000 | Chicago city, Illinois | 16980 |
| Gary | IN | 18 | 27000 | 1600000US1827000 | Gary city, Indiana | 16980 |
| Indianapolis | IN | 18 | 36003 | 1600000US1836003 | Indianapolis city (balance), Indiana | 26900 |
| Louisville | KY | 21 | 48006 | 1600000US2148006 | Louisville/Jefferson County metro government (balance), Kentucky | 31140 |
| Baton Rouge | LA | 22 | 05000 | 1600000US2205000 | Baton Rouge city, Louisiana | 12940 |
| New Orleans | LA | 22 | 55000 | 1600000US2255000 | New Orleans city, Louisiana | 35380 |
| Shreveport | LA | 22 | 70000 | 1600000US2270000 | Shreveport city, Louisiana | 43340 |
| Baltimore | MD | 24 | 04000 | 1600000US2404000 | Baltimore city, Maryland | 12580 |
| Boston | MA | 25 | 07000 | 1600000US2507000 | Boston city, Massachusetts | 14460 |
| Detroit | MI | 26 | 22000 | 1600000US2622000 | Detroit city, Michigan | 19820 |
| Flint | MI | 26 | 29000 | 1600000US2629000 | Flint city, Michigan | 22420 |
| Minneapolis | MN | 27 | 43000 | 1600000US2743000 | Minneapolis city, Minnesota | 33460 |
| Jackson | MS | 28 | 36000 | 1600000US2836000 | Jackson city, Mississippi | 27140 |
| Kansas City | MO | 29 | 38000 | 1600000US2938000 | Kansas City city, Missouri | 28140 |
| St. Louis | MO | 29 | 65000 | 1600000US2965000 | St. Louis city, Missouri | 41180 |
| Las Vegas | NV | 32 | 40000 | 1600000US3240000 | Las Vegas city, Nevada | 29820 |
| Camden | NJ | 34 | 10000 | 1600000US3410000 | Camden city, New Jersey | 37980 |
| East Orange | NJ | 34 | 19390 | 1600000US3419390 | East Orange city, New Jersey | 35620 |
| Elizabeth | NJ | 34 | 21000 | 1600000US3421000 | Elizabeth city, New Jersey | 35620 |
| Jersey City | NJ | 34 | 36000 | 1600000US3436000 | Jersey City city, New Jersey | 35620 |
| Newark | NJ | 34 | 51000 | 1600000US3451000 | Newark city, New Jersey | 35620 |
| Paterson | NJ | 34 | 57000 | 1600000US3457000 | Paterson city, New Jersey | 35620 |
| Trenton | NJ | 34 | 74000 | 1600000US3474000 | Trenton city, New Jersey | 45940 |
| Buffalo | NY | 36 | 11000 | 1600000US3611000 | Buffalo city, New York | 15380 |
| New York | NY | 36 | 51000 | 1600000US3651000 | New York city, New York | 35620 |
| Rochester | NY | 36 | 63000 | 1600000US3663000 | Rochester city, New York | 40380 |
| Charlotte | NC | 37 | 12000 | 1600000US3712000 | Charlotte city, North Carolina | 16740 |
| Durham | NC | 37 | 19000 | 1600000US3719000 | Durham city, North Carolina | 20500 |
| Fayetteville | NC | 37 | 22920 | 1600000US3722920 | Fayetteville city, North Carolina | 22180 |
| Greensboro | NC | 37 | 28000 | 1600000US3728000 | Greensboro city, North Carolina | 24660 |
| Raleigh | NC | 37 | 55000 | 1600000US3755000 | Raleigh city, North Carolina | 39580 |
| Winston-Salem | NC | 37 | 75000 | 1600000US3775000 | Winston-Salem city, North Carolina | 49180 |
| Akron | OH | 39 | 01000 | 1600000US3901000 | Akron city, Ohio | 10420 |
| Cincinnati | OH | 39 | 15000 | 1600000US3915000 | Cincinnati city, Ohio | 17140 |
| Cleveland | OH | 39 | 16000 | 1600000US3916000 | Cleveland city, Ohio | 17410 |
| Columbus | OH | 39 | 18000 | 1600000US3918000 | Columbus city, Ohio | 18140 |
| Dayton | OH | 39 | 21000 | 1600000US3921000 | Dayton city, Ohio | 19430 |
| Toledo | OH | 39 | 77000 | 1600000US3977000 | Toledo city, Ohio | 45780 |
| Oklahoma City | OK | 40 | 55000 | 1600000US4055000 | Oklahoma City city, Oklahoma | 36420 |
| Tulsa | OK | 40 | 75000 | 1600000US4075000 | Tulsa city, Oklahoma | 46140 |
| Portland | OR | 41 | 59000 | 1600000US4159000 | Portland city, Oregon | 38900 |
| Philadelphia | PA | 42 | 60000 | 1600000US4260000 | Philadelphia city, Pennsylvania | 37980 |
| Pittsburgh | PA | 42 | 61000 | 1600000US4261000 | Pittsburgh city, Pennsylvania | 38300 |
| Providence | RI | 44 | 59000 | 1600000US4459000 | Providence city, Rhode Island | 39300 |
| Charleston | SC | 45 | 13330 | 1600000US4513330 | Charleston city, South Carolina | 16700 |
| Columbia | SC | 45 | 16000 | 1600000US4516000 | Columbia city, South Carolina | 17900 |
| Memphis | TN | 47 | 48000 | 1600000US4748000 | Memphis city, Tennessee | 32820 |
| Nashville | TN | 47 | 52006 | 1600000US4752006 | Nashville-Davidson metropolitan government (balance), Tennessee | 34980 |
| Austin | TX | 48 | 05000 | 1600000US4805000 | Austin city, Texas | 12420 |
| Dallas | TX | 48 | 19000 | 1600000US4819000 | Dallas city, Texas | 19100 |
| Fort Worth | TX | 48 | 27000 | 1600000US4827000 | Fort Worth city, Texas | 19100 |
| Houston | TX | 48 | 35000 | 1600000US4835000 | Houston city, Texas | 26420 |
| San Antonio | TX | 48 | 65000 | 1600000US4865000 | San Antonio city, Texas | 41700 |
| Norfolk | VA | 51 | 57000 | 1600000US5157000 | Norfolk city, Virginia | 47260 |
| Richmond | VA | 51 | 67000 | 1600000US5167000 | Richmond city, Virginia | 40060 |
| Virginia Beach | VA | 51 | 82000 | 1600000US5182000 | Virginia Beach city, Virginia | 47260 |
| Seattle | WA | 53 | 63000 | 1600000US5363000 | Seattle city, Washington | 42660 |
| Milwaukee | WI | 55 | 53000 | 1600000US5553000 | Milwaukee city, Wisconsin | 33340 |

Nation: GEOID `0100000US`, name “United States”.

Each seed also carries a `cbsaHint` that must occur inside the BEA `GeoName` or the build throws. Examples: Newark hint `New York-Newark`, Cleveland hint `Cleveland, OH` (not Cleveland, TN), Columbus, GA hint `Columbus, GA`, Portland hint `Portland-Vancouver` (not Maine).

---

## 9. ACS tables, variables, and metrics

Vintage: ACS 2024 5-year. Span label: `2020–2024`. Product: table-based summary file. Column names in the `.dat` files are `{TABLE}_E{line}` and `{TABLE}_M{line}` with a three-digit line, for example `B19013B_E001` and `B19013B_M001`.

Source string for every Census estimate:

`U.S. Census Bureau, American Community Survey 5-year estimates, table-based summary file`

File URL pattern:

`https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-{table lower}.dat`

### 9.1 Lines to read

| Table | Lines | What they are |
| --- | --- | --- |
| B01003 | 001 | Total population |
| B02001 | 001, 003 | Total; Black or African American alone |
| B19013 | 001 | Median household income, all households |
| B19013B | 001 | Median household income, Black alone householder |
| B25064 | 001 | Median gross rent, all cash-rent units |
| B25077 | 001 | Median home value, all owner-occupied units |
| B25077B | 001 | Median home value, Black alone householder, owners |
| B25003 | 001, 002 | Occupied units; owner-occupied |
| B25003B | 001, 002 | Same, Black alone householder |
| B25140 | 010, 011, 012, 013 | Rented; over 30%; over 50%; not calculated |
| B25140B | 010, 011, 012, 013 | Same, Black alone householder |
| B17020 | 003, 004, 005, 011, 012, 013 | Under 18 below poverty (under 6, 6–11, 12–17) and the same ages at or above poverty |
| B17020B | same | Same, Black alone |
| B17010 | 001, 004, 011, 017, 024, 031, 037 | All families; married with children below poverty; male householder no spouse with children below poverty; female householder no spouse with children below poverty; and the same three “with children” lines at or above poverty |
| B17010B | same | Same, Black alone householder |
| B15003 | 001, 022, 023, 024, 025 | Adults 25+; bachelor’s; master’s; professional; doctorate |
| C15002B | 001, 006, 011 | Black adults 25+; male bachelor’s or higher; female bachelor’s or higher |

There is no `B25064B`. Black median rent is an estimate with value null, table B25064, and unavailable text: “The ACS detailed tables publish median gross rent for all renters (table B25064), not for Black householders.”

### 9.2 How each metric is computed

Direct cells are published medians or counts. Rates use the formulas below. `sum` adds values and combines margins by the sum rule in section 10. A ratio stores the fraction and the denominator as `baseValue` / `baseMoe`.

| Field | Formula |
| --- | --- |
| population | B01003_001 |
| blackPopulation | B02001_003 |
| blackShare | B02001_003 / B02001_001 |
| medianIncomeBlack | B19013B_001 |
| medianIncomeAll | B19013_001 |
| medianRentAll | B25064_001 |
| medianRentBlack | unavailable, as above |
| medianHomeValueBlack | B25077B_001 |
| medianHomeValueAll | B25077_001 |
| homeownershipBlack | B25003B_002 / B25003B_001 |
| homeownershipAll | B25003_002 / B25003_001 |
| rentBurdenBlack | B25140B_011 / (B25140B_010 − B25140B_013) |
| rentBurdenAll | B25140_011 / (B25140_010 − B25140_013) |
| severeRentBurdenBlack | B25140B_012 / (B25140B_010 − B25140B_013) |
| severeRentBurdenAll | B25140_012 / (B25140_010 − B25140_013) |
| familiesWithChildren, Black | (B17010B 004+011+017+024+031+037) / B17010B_001 |
| familiesWithChildren, all | same lines of B17010 |
| noSpouseWithChildren, Black | (B17010B 011+017+031+037) / the with-children sum above |
| noSpouseWithChildren, all | same lines of B17010 |
| childPoverty, Black | (B17020B 003+004+005) / (those three + B17020B 011+012+013) |
| childPoverty, all | same lines of B17020 |
| bachelorsBlack | (C15002B_006 + C15002B_011) / C15002B_001 |
| bachelorsAll | (B15003_022+023+024+025) / B15003_001 |

Use the B table for the “all” series and the B-suffix table for the Black series. Universes to store on the estimate:

- B01003: Total population
- B02001: Total population
- B19013: Households
- B19013B: Households with a householder who is Black or African American alone
- B25064: Renter-occupied units paying cash rent
- B25077: Owner-occupied housing units
- B25077B: Owner-occupied units with a householder who is Black or African American alone
- B25003: Occupied housing units
- B25003B: Occupied units with a householder who is Black or African American alone
- B25140: Occupied housing units
- B25140B: Occupied units with a Black alone householder
- B17010: Families
- B17010B: Families with a householder who is Black or African American alone
- B17020: Population for whom poverty status is determined
- B17020B: Black or African American alone population for whom poverty status is determined
- B15003: Population 25 years and over
- C15002B: Black or African American alone population 25 years and over

`derived` text for the rates, stored on the estimate:

- Share: “Black or African American alone divided by the total population in table B02001. Margin of error uses the Census approximation for a ratio.”
- Homeownership: “Owner-occupied units divided by occupied units. Margin of error uses the Census approximation for a ratio.”
- Rent burden: “Renters whose housing cost is over 30% of income, divided by rented units where the cost was calculated (rented minus not calculated).” Severe says “over 50%”.
- Families with children: “Families with related children under 18 (married-couple, male householder, and female householder, below and above poverty) divided by all families.”
- No spouse: “Families with related children under 18 and no spouse in the home, divided by all families with related children under 18. This is not a perfect count of single parents: an unmarried partner may still live there.”
- Child poverty: “People under 18 below the poverty line divided by people under 18 for whom poverty status is determined (under 6, 6 to 11, and 12 to 17, below and above poverty).”
- Black bachelor’s: “Men and women with a bachelor's degree or higher, divided by adults 25 and over.”
- All bachelor’s: “Bachelor's, master's, professional, and doctorate degrees, divided by adults 25 and over.”

The rent-burden table’s own label is “Over 30 percent”, not “30 percent or more”. Say “over 30%” in the interface.

---

## 10. Margins of error

Census margins are the published 90% margins. Do not convert them to standard errors unless you are explaining the coefficient of variation.

**Sentinels.** Any negative published cell is not a real number.

- `-555555555` on a margin means the estimate is controlled. Keep the estimate. Set margin to null. `moeNote`: “The Census Bureau controlled this estimate and did not publish a margin of error.” The United States total population and New York City’s total population use this.
- Any other negative, or blank, `.`, or `(NA)`, means not published. Value null. If the estimate exists but the margin does not, `moeNote`: “The Census Bureau did not publish a margin of error for this estimate.”

**Relative margin and the flag.**

```text
relativeMoe = abs(moe / value)    when value and moe are non-null and value is not 0
caution     = false                when value or moe is null
            = true                 when value is 0 and moe > 0
            = true                 when abs(moe / value) > 0.3
```

Threshold constant: `RELATIVE_MOE_CAUTION = 0.3`. Peer features and story metrics skip `caution` estimates. The number is still shown on the city page, with the chip.

**Sum of counts.** If any value is null, the sum is null. If every value exists and any margin is null, the sum’s value is kept and its margin is null. Otherwise:

```text
MOE(A + B + …) = sqrt(MOE_A^2 + MOE_B^2 + …)
```

**Difference when the second count is a subset of the first** (not-calculated renters inside all rented units):

```text
value = total - subset
inside = MOE_total^2 - MOE_subset^2
MOE    = sqrt(inside)                 when inside >= 0
       = sqrt(MOE_total^2 + MOE_subset^2)   otherwise
```

**Ratio when the numerator is a subset of the denominator.** If either value is null, the rate is unavailable: “A count behind this rate was not published, so the rate is left blank.” If the denominator is 0: “The denominator is zero, so this rate cannot be computed.”

```text
p = X / Y
inside = MOE_X^2 - p^2 * MOE_Y^2
root   = sqrt(inside)                         when inside >= 0
       = sqrt(MOE_X^2 + p^2 * MOE_Y^2)        otherwise
MOE(p) = root / abs(Y)
```

If the ratio’s margin is null because a source margin is null: “A margin of error could not be computed because a source count has no published margin of error.”

---

## 11. BEA price parities and the paycheck

**File.** `https://apps.bea.gov/regional/zip/MARPP.zip`, member `MARPP_MSA_2008_2024.csv`. Release note in the zip footnotes: last updated February 19, 2026; new statistics for 2024; revised statistics for 2008–2023. Metros follow OMB bulletin 23-01.

**Source string.** `U.S. Bureau of Economic Analysis, Regional Price Parities by metropolitan area (MARPP)`

**Rows.** Line code 1, description starting `RPPs: All items`, is `allItems`. The housing component is the description containing `Services: Housing`. Read the `2024` column. GeoFIPS `00000` is the United States. In this release the U.S. all-items index is 100 and the U.S. housing index is 100.629. Do not force the housing index to 100. Use whatever the file says.

City note, stored on `rpp.note`: “BEA publishes this index for the metropolitan area, not the city. U.S. = 100. BEA does not publish a margin of error for the index in this file. Housing differences inside a metro show up in the Census median rent, which is measured for the city.”

National note: “National index base. Metro indexes are expressed as a percentage of this level. BEA does not publish a margin of error for the index in this file.”

If `allItems` is null, `year` is null. Otherwise `year` is 2024.

### Formulas

```text
nationalBuyingPower = salary * (usAllItems / cityAllItems)
equivalentSalary    = salary * (cityBAllItems / cityAAllItems)
annualRent          = monthlyMedianRent * 12
annualRentMoe       = monthlyRentMoe * 12          or null
share               = annualRent / salary
shareMoe            = annualRentMoe / salary       or null
left                = salary - annualRent
leftMoe             = annualRentMoe
```

`equivalentSalary` is the paycheck in city B with the same all-items purchasing power as `salary` in city A. A higher index buys less.

### Worked example

Inputs from this build, salary **62000**, Newark all-items **112.563**, Philadelphia all-items **102.554**, U.S. all-items **100**, Newark median gross rent **1392** with margin **21**.

```text
Newark buying power     = 62000 * (100 / 112.563) = 55080.03  → displays $55,080
Philadelphia buying power = 62000 * (100 / 102.554) = 60455.66 → displays $60,456
Equivalent in Philadelphia = 62000 * (102.554 / 112.563) = 56487.02 → displays $56,487
Newark annual rent      = 1392 * 12 = 16704
Newark rent margin/year = 21 * 12 = 252
Share                   = 16704 / 62000 = 0.269419 → displays 26.9%
Share margin            = 252 / 62000 = 0.004065 → displays ±0.4 percentage points
Left before taxes       = 62000 - 16704 = 45296 → displays $45,296 ±$252
```

Indexes display as 112.6 and 102.6. The multiplication uses 112.563 and 102.554. Newark and New York City both use CBSA 35620, so their all-items indexes match and the callout about a shared metro must appear. Their rents still differ.

---

## 12. Similar places

Do not use land area.

Features, only when the estimate is non-null, not flagged, and (for population) greater than 0:

| Key | Value | Weight | Reason phrase |
| --- | --- | --- | --- |
| logPopulation | natural log of total population | 1.25 | similar size |
| blackShare | fraction | 1.15 | a similar share of Black residents |
| medianIncomeBlack | dollars | 1 | similar Black household income |
| homeownershipBlack | fraction | 1 | similar Black homeownership |
| rentBurdenBlack | fraction | 1 | similar rent burden |
| childPovertyBlack | fraction | 0.85 | similar child poverty |

Standardize each feature across cities that have it. Mean is the arithmetic mean. Standard deviation is the population standard deviation (divide by N, not N−1). If the standard deviation is 0 or there are fewer than 2 values, use 1 so the z-score is defined.

For a candidate that shares at least 3 features with the target:

```text
gap(feature) = abs(z_target - z_candidate)
distance      = sqrt( sum(weight * gap^2) / sharedCount )
```

Sort by distance, then by city name. Return 4. The reason uses the two smallest gaps: “{Phrase one} and {phrase two}.” Capitalize the first phrase. Example: “Similar Black homeownership and similar Black household income.”

Constants: `PEER_COUNT = 4`, `MIN_PEER_FEATURES = 3`.

In this build, Newark’s peers are New Haven, Tallahassee, Norfolk, and Hartford. A rebuild that follows the formulas on the same JSON should get that order. If the JSON is regenerated from a later Census release, the peers may change. Do not hardcode the four names.

---

## 13. Story score

Constants: `MIN_BLACK_POP_FOR_STORY = 20000`, `MIN_STORY_METRICS = 4`, top and bottom lists are 5.

A city is eligible when:

- `blackPopulation.value` is not null, not flagged, and at least 20,000, and
- at least 4 of the five metrics below are non-null and not flagged.

| Key | Label | Direction |
| --- | --- | --- |
| medianIncomeBlack | Black median household income | higher is better |
| homeownershipBlack | Black homeownership | higher is better |
| rentBurdenBlack | Black renters paying over 30% of income | higher is worse |
| childPovertyBlack | Black children under 18 in poverty | higher is worse |
| bachelorsBlack | Black adults 25+ with a bachelor's or higher | higher is better |

Percentile inside the eligible set, for one metric, using only eligible cities that have a usable value on that metric:

```text
below = count of pool values strictly less than this value
equal = count of pool values equal to this value
rank  = (below + 0.5 * equal) / poolSize          between 0 and 1
part  = rank * 100          if higher is better
      = (1 - rank) * 100    if higher is worse
score = average of the parts this city has
```

Sort by score descending, then by name. Steadier is the first 5. Harder is the last 5, reversed, and is omitted when the eligible list has 5 or fewer cities.

Richmond, California is in the app and is the one city left out of the current ranking, because its Black alone population is 18,922. Do not hardcode that exclusion. The threshold does it.

On the current file, the top of the score is Durham, Charlotte, Virginia Beach, Huntsville, and Washington, and Newark is 44 of 87. Treat that as a check of this file, not as a number to paste into the UI.

---

## 14. Data pipeline

`npm run data` runs `tsx scripts/fetch-data.ts`. It writes `src/data/app-data.json` and refuses to write if a sanity check fails.

### 14.1 Why not the Census API

On December 6, 2026, `https://api.census.gov/data/2024/acs/acs5` data queries redirected to `missing_key.html`. Metadata URLs still answered. The build uses the Census Bureau’s public table-based summary files, which are the same detailed tables and do not need a key. Record that fact in `meta.apiNote`. If a keyless API works again later, you may switch the transport. Do not change the tables, the lines, or the formulas.

### 14.2 URLs

Geography:

`https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/documentation/Geos20245YR.txt`

Each table:

`https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-{table}.dat`

BEA:

`https://apps.bea.gov/regional/zip/MARPP.zip`

User-Agent: `WorkingTitleCivicPrototype/0.1 (educational data build; public ACS summary files)`

Cache downloads under `.cache/acs/` and do not commit the cache. Skip a file when its size matches `Content-Length`. Stream the files. Keep only the GEOIDs you need. The full tables are hundreds of megabytes because they include tracts.

### 14.3 Geography file

Pipe-delimited. Header includes `SUMLEVEL`, `COMPONENT`, `STATE`, `PLACE`, `GEO_ID`, `NAME`.

Keep component `00` only. The nation is sumlevel `010`, GEOID `0100000US`. Places are sumlevel `160` in the state FIPS values you need. Do not use sumlevel 170; the balance places we want are already 160 (Indianapolis, Nashville, Louisville, Augusta).

The CBSA column on place rows in this file is blank. Do not read it. Join metros with the CBSA codes in section 8.

### 14.4 Name matching

Compare the text before the first comma, lowercased, to the city key:

- equal to the key, or
- starts with `{key} city`, `{key}-`, `{key}/`, `{key} consolidated`, `{key} metropolitan`, or `{key} metro`.

This accepts “Newark city”, “Nashville-Davidson…”, “Louisville/Jefferson…”, and “Indianapolis city (balance)”. It rejects “Columbus Grove” for the key Columbus, and “North Charleston” for the key Charleston.

Rank hits: `(balance)` is 0, a name containing ` city,` or ` city (` is 1, consolidated or metropolitan or metro government is 2, anything else is 9. Sort by rank, then GEOID. Refuse a best rank above 2. If nothing matches, throw and print nearby names. Do not guess.

### 14.5 BEA parse

The CSV has a leading space on data lines. Trim lines. Parse quotes. Columns include `GeoFIPS`, `GeoName`, `Description`, `LineCode`, and `2024`. Strip the FIPS. Fail the build if a city’s CBSA is missing or its `GeoName` does not contain `cbsaHint`.

### 14.6 Sanity checks before writing JSON

Fail the build rather than ship a bad file.

| Check | Min | Max |
| --- | --- | --- |
| U.S. population | 300,000,000 | 360,000,000 |
| U.S. Black population | 35,000,000 | 55,000,000 |
| U.S. median income | 60,000 | 120,000 |
| U.S. Black median income | 40,000 | 90,000 |
| U.S. median rent | 900 | 2,500 |
| U.S. homeownership | 0.50 | 0.75 |
| U.S. Black homeownership | 0.30 | 0.60 |
| U.S. bachelor’s | 0.25 | 0.50 |
| U.S. Black bachelor’s | 0.15 | 0.45 |
| U.S. Black child poverty | 0.10 | 0.50 |
| U.S. Black rent burden | 0.25 | 0.75 |
| U.S. all-items RPP | 99 | 101 |
| Newark population | 250,000 | 400,000 |
| Newark Black share | 0.40 | 0.65 |
| Newark Black median income | 30,000 | 90,000 |
| Newark all-items RPP | 100 | 130 |

Also require Newark’s RPP geography name to contain `New York-Newark`, and require `medianRentBlack.value` to stay null.

On the file built December 6, 2026, U.S. Black median household income is 55157 ± 255, and Newark’s is 49592 ± 3196. Those are checks, not constants to paste into React.

### 14.7 Meta object

```json
{
  "acsVintage": 2024,
  "acsSpan": "2020–2024",
  "acsProduct": "acs5 table-based summary file",
  "acsRetrieved": "ISO-8601 when the script ran",
  "geographyNote": "Cities are Census places (summary level 160), including consolidated-city balances such as Indianapolis and Nashville. They are not metropolitan areas. A city and its suburbs can look very different.",
  "raceNote": "Unless a label says otherwise, Black means Black or African American alone. People who are Black and another race are not included in these alone tables. Table B25140 uses the Census title Black alone householder.",
  "apiNote": "On December 6, 2026, Census data API queries redirected to a missing-key page. This file was built from the Census Bureau's public table-based ACS summary files for the same detailed tables. Those files do not require a key.",
  "highRelativeMoe": 0.3,
  "rppYear": 2024,
  "rppRelease": "BEA MARPP, last updated February 19, 2026: new statistics for 2024 and revised statistics for 2008–2023. Metropolitan areas follow OMB bulletin 23-01.",
  "rppFile": "https://apps.bea.gov/regional/zip/MARPP.zip",
  "rppRetrieved": "ISO-8601",
  "minBlackPopulationForStory": 20000,
  "minStoryMetrics": 4,
  "peerCount": 4,
  "minPeerFeatures": 3
}
```

---

## 15. JSON shapes

`src/data/app-data.json`:

```ts
type AppData = { meta: AppMeta; us: NationalRecord; cities: CityRecord[] }
```

`Estimate`:

```ts
{
  value: number | null
  moe: number | null
  relativeMoe: number | null
  caution: boolean
  unit: "dollars" | "percent" | "count"
  table: string
  universe: string
  geography: string
  year: string
  source: string
  file: string
  derived: string | null
  unavailable: string | null
  moeNote: string | null
  baseValue: number | null
  baseMoe: number | null
  baseLabel: string | null
}
```

`CityRecord` is every indicator in section 9.2, plus:

```ts
{
  id, name, state, stateName, censusName,
  stateFips, placeFips, sumlevel, geoId, pilot: boolean,
  rpp: {
    allItems, housing, year, geographyName, geographyCode,
    source, file, note
  }
}
```

`NationalRecord` is the same indicators plus `id: "us"`, `name: "United States"`, `censusName`, `geoId`, and `rpp`. It has no `pilot` and no place FIPS.

Sort cities by state name, then city name. The app imports the JSON as a module. It does not fetch it at runtime.

---

## 16. Tests

`npm test` runs Vitest in Node.

**Logic tests**

- `interpretPublished` keeps `310178`, marks `-555555555` controlled, and marks `-666666666` suppressed with a null value.
- `isCaution(100, 40)` is true. `isCaution(100, 10)` is false. `isCaution(0, 5)` is true.
- A subset ratio margin is a positive number. `sumCounts` of margins 3 and 4 is value 15, margin 5.
- A ratio with a null numerator margin has a null margin and a `moeNote` that mentions no published margin.
- Place names: Columbus city matches Columbus; Columbus Grove does not. North Charleston does not match Charleston. Charleston city does. Nashville-Davidson … (balance) matches Nashville.
- `PEER_FEATURES` is exactly the six keys in section 12 and does not contain `landArea`. A near twin outranks a city that differs in size, share, and income.
- Paycheck: `nationalPurchasingPower(70000, 112.563, 100)` equals `70000 * 100 / 112.563`. `equivalentSalary(70000, 112.563, 100.058)` is less than 70000. Rent check uses `monthly * 12` and `(moe * 12) / salary`.
- `parseSalary("$62,000")` is 62000. `parseSalary("0")` is null. A null margin with the controlled note formats as that note.
- Story: a city under 20,000 Black residents is excluded. A city whose five metrics are all flagged is excluded. A city with higher income, higher ownership, lower rent burden, lower child poverty, and higher bachelor’s attainment ranks above the opposite city.

**Integrity tests, against the committed JSON**

- At least 80 cities. Pilot census name is exactly `Newark city, New Jersey`, state `NJ`. Ids are unique. Nation name is `United States`.
- Every estimate key on the nation and on every city has geography, a year containing `2020`, a table, a source containing `Census Bureau`, and a `census.gov` file.
- A non-null value is ≥ 0 and has either a margin or a `moeNote`. When both value and margin exist and value is not 0, `caution` matches `isCaution`.
- A null value has a non-empty `unavailable`.
- Every `rpp.source` contains `Bureau of Economic Analysis`, `rpp.file` contains `MARPP.zip`, and `rpp.note` mentions a margin of error.
- U.S. population margin is null and its note matches `/controlled/i`.
- U.S. and Newark Black median rent values are null.
- Newark’s RPP geography contains `New York-Newark` and its all-items index is greater than 100.
- U.S. all-items index is exactly 100.
- `meta.acsVintage` and `meta.rppYear` are 2024.

---

## 17. Known gaps and caveats

Say these in Methods. Do not paper over them in the UI.

- No Black median rent exists in the detailed tables used here.
- “Black alone” leaves out people who are Black and another race.
- B25140’s title says “Black alone householder”, slightly shorter than the other tables’ “Black or African American alone”.
- Household race is the householder’s race. Other people in the household may be any race.
- “No spouse in the home” is not a perfect single-parent count. An unmarried partner may be present.
- Places are city limits. Newark’s suburbs are not in Newark’s numbers. Irvington, NJ is a county subdivision (township), sumlevel 060, GEOID `0600000US3401334450`, and is not included.
- BEA indexes are metropolitan. Newark and New York share one index. BEA publishes no margin of error for it in MARPP.
- Do not subtract rent and also adjust by the housing price index.
- ACS 2020–2024 dollars and the 2024 BEA index are different time windows.
- Controlled totals have no margin of error. Show the note. Do not print ±0 unless the file actually says 0.
- The story score and the peer distance are calculations on top of Census estimates. Label them that way.
- Richmond, CA falls under the 20,000 Black-alone line in this vintage and drops out of the story only.
- The prototype does not include wealth, debt, discrimination, policing, health, schools, taxes, childcare, or transportation.
- Quick public preview URLs, if you make one, are temporary. They are not part of the product.

---

## 18. Step-by-step build

1. Create a Vite React TypeScript project with the versions in section 3. Set `"type": "module"`.
2. Add `src/config.ts` exactly as section 5.1. Do not put the product name anywhere else except the static HTML title, which the script overwrites.
3. Add `src/styles.css` with the `:root` block from section 5.2 first, commented as the swap point, then the layout rules in sections 5.4–5.6.
4. Import the four font CSS files in `src/main.tsx` and render `BrowserRouter` around `App`.
5. Add types from section 15.
6. Add `stats.ts`, `format.ts`, `match-place.ts`, `paycheck.ts`, `peers.ts`, and `story.ts` so the formulas match sections 10–13. Export the constants from `stats.ts`.
7. Add `scripts/cities.ts` with the 88 seeds, state names, CBSA codes, hints, and `pilot: true` only on Newark.
8. Add `scripts/fetch-data.ts` as section 14. Run `npm run data`. Do not commit `.cache/`. Do commit `src/data/app-data.json`.
9. Add the components and pages in sections 6 and 7. Wire the routes in section 4.
10. Add the tests in section 16. `npm test` must pass.
11. `npm run build` must pass. `vite.config.ts` allows any host so a tunnel can open the dev server.
12. Check on a 390×844 viewport: Explore shows Newark’s three figures and four peers; the city page shows four income bars with margins and source lines; Compare at 62000 for Newark and Philadelphia matches section 11 within display rounding; Story ranks from the data and saves feedback only in localStorage; Methods has a privacy section; nothing overflows horizontally; the bottom nav does not cover the last line after scroll.
13. To rebrand later, edit section 5, `src/config.ts`, the `:root` block, the font imports, and the favicon. Leave the data math alone.

---

## 19. Opening prompt, again

Use the prompt in [section 0](#0-ready-to-paste-opening-prompt). Paste this whole specification after it.
