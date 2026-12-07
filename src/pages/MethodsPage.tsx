import { appData } from "../lib/data";
import { MIN_BLACK_POP_FOR_STORY, MIN_PEER_FEATURES, MIN_STORY_METRICS, PEER_COUNT, RELATIVE_MOE_CAUTION } from "../lib/stats";
import { usePageTitle } from "../lib/title";

export function MethodsPage() {
  usePageTitle("Where the numbers come from");
  const meta = appData.meta;
  return (
    <div className="wrap prose">
      <p className="kicker">Plain language</p>
      <h1 className="page-title">Where the numbers come from</h1>
      <p>
        Every figure in this app comes from a published table. If a number could not be read from those files, the screen
        says it is not available. Nothing here is a modeled guess.
      </p>

      <h2 id="race">What “Black” means here</h2>
      <p>{meta.raceNote}</p>
      <p>
        Household tables use the race of the householder. A Black householder’s household can include people of any race.
        That is the Census definition, and it is not the same thing as “a household where everyone is Black.”
      </p>

      <h2 id="geography">Cities, not metros</h2>
      <p>{meta.geographyNote}</p>
      <p>
        Newark is Newark city, not the New York–Newark metro and not Essex County. Suburbs outside the city limits are
        not included. That matters if you are weighing a move: city and suburb can look very different.
      </p>

      <h2 id="years">The years</h2>
      <p>
        The Census figures are the {meta.acsSpan} American Community Survey 5-year estimates (vintage {meta.acsVintage}).
        They average five years, including the pandemic years. They are not a picture of this month. Dollar amounts are in
        2024 inflation-adjusted dollars, the way the Census Bureau publishes them.
      </p>
      <p>
        Price indexes are BEA regional price parities for {meta.rppYear}. {meta.rppRelease} The rent check and the price
        index are both the latest published series, but they are not the same time window.
      </p>

      <h2 id="moe">Margins of error</h2>
      <p>
        ACS numbers are survey estimates. The margin of error is the Census Bureau’s 90% margin: the estimate plus or
        minus that amount is a rough range, not a guarantee. We flag an estimate when its margin of error is more than{" "}
        {Math.round(RELATIVE_MOE_CAUTION * 100)}% of the estimate itself. That lines up with a coefficient of variation
        above about 18%, because the published margin is about 1.645 times the standard error. Rankings and peer matches
        skip flagged estimates.
      </p>
      <p>
        Rates are ratios we calculate from published counts. Their margins use the Census approximation for a ratio. When
        one count is part of another, the formula subtracts inside the square root; if that would be negative, we use the
        form that adds instead. Some totals, including the United States population and New York City’s population, are
        controlled by the Census Bureau, which then does not publish a margin of error. Those say so, instead of showing a
        zero.
      </p>
      <p>The threshold stored with this data file is {meta.highRelativeMoe}.</p>

      <h2 id="measures">The measures</h2>
      <ul>
        <li>Population and Black alone population: B01003 and B02001.</li>
        <li>Median household income: B19013 for all households, B19013B for Black householders.</li>
        <li>Median gross rent, all renters: B25064. A Black median rent is not in the detailed tables.</li>
        <li>Median home value: B25077 and B25077B, owner-occupied units only.</li>
        <li>Homeownership: B25003 and B25003B, owner-occupied divided by occupied units.</li>
        <li>
          Rent burden: B25140 and B25140B. Renters whose housing cost is over 30% of income, divided by rented units where
          that share was calculated. “Over 50%” is the severe figure. The table’s own label says “over 30 percent,” not
          “30 percent or more.”
        </li>
        <li>
          Families with children, and families with children and no spouse in the home: B17010 and B17010B. The no-spouse
          share is among families that have related children under 18. An unmarried partner may still be in the home.
        </li>
        <li>Child poverty: B17020 and B17020B, people under 18 below poverty divided by people under 18 with a poverty status.</li>
        <li>Bachelor’s degree or higher, adults 25 and over: C15002B for Black adults, B15003 for all adults.</li>
      </ul>
      <p>{meta.apiNote}</p>

      <h2 id="peers">Similar places</h2>
      <p>
        Peer cities use six features: the log of population, the Black alone share, Black median income, Black
        homeownership, Black rent burden, and Black child poverty. Land area is not used. Each feature is standardized
        across the cities in this app. Distance is a weighted Euclidean distance on the features both cities have with a
        usable margin of error. A suggestion requires at least {MIN_PEER_FEATURES} shared features. We show {PEER_COUNT}.
        The data file records {meta.peerCount} and a minimum of {meta.minPeerFeatures}.
      </p>

      <h2 id="paycheck">Paycheck comparison</h2>
      <p>
        The all-items regional price parity measures how expensive a metro area is compared with the United States. The
        national buying power of a paycheck is paycheck × (U.S. all-items index ÷ metro all-items index). The paycheck in
        city B that matches city A’s buying power is paycheck × (metro B index ÷ metro A index).
      </p>
      <p>
        BEA does not publish these indexes for cities, and it does not publish a margin of error in the MARPP file. Newark
        and New York City share the New York–Newark–Jersey City index. Their median rents still differ, because rent comes
        from the city-level Census table.
      </p>
      <p>
        The rent check multiplies the city’s median gross rent by 12 and divides by the paycheck you typed. The margin of
        error on that yearly rent is the Census rent margin times 12. This is the rent a typical renter already pays, not
        a quote for you, and it is before taxes.
      </p>
      <p>
        Housing price indexes are shown beside the all-items index. We do not subtract rent and also deflate the paycheck
        by the housing index. That would count housing twice.
      </p>

      <h2 id="score">The story score</h2>
      <p>
        The featured story keeps cities with at least {MIN_BLACK_POP_FOR_STORY.toLocaleString("en-US")} Black alone
        residents and at least {MIN_STORY_METRICS} unflagged measures. The data file records{" "}
        {meta.minBlackPopulationForStory.toLocaleString("en-US")} and {meta.minStoryMetrics}. Each measure becomes a
        percentile inside that group. Income, homeownership, and bachelor’s attainment rank higher when the number is
        higher. Rent burden and child poverty rank higher when the number is lower. The score is the average percentile.
        It is a reading aid. It is not a grade for a community.
      </p>

      <h2>What this does not measure</h2>
      <ul>
        <li>Wealth, debt, or how hard it is to get a mortgage.</li>
        <li>Discrimination, policing, health, or school quality.</li>
        <li>Taxes, childcare, or transportation.</li>
        <li>Black residents who also identify as another race.</li>
        <li>Suburbs and towns outside the city limits. Irvington, New Jersey, is a township in Census geography, not a place, so it is not in this build.</li>
        <li>What any one family will pay for rent.</li>
      </ul>

      <h2 id="privacy">Privacy</h2>
      <p>
        This app does not use cookies, accounts, analytics, or ads. It does not send the cities you open, or the paycheck
        you type, to a server. The paycheck is used only to do the math on this screen and is not saved.
      </p>
      <p>
        The two story questions are optional. If you save an answer, it stays in this browser’s local storage on this
        device. You can clear it by clearing site data for this page. We do not sell or target anything, because we do
        not receive the answer.
      </p>

      <h2>Refresh the files</h2>
      <p>
        The numbers are saved in the app from a build on {meta.acsRetrieved}. Census summary files: {meta.acsProduct}. BEA
        file retrieved {meta.rppRetrieved}. To rebuild from the public files, run <code>npm run data</code> in this
        project. That rewrites <code>src/data/app-data.json</code>. The product name is the <code>APP_NAME</code> constant
        in <code>src/config.ts</code>.
      </p>
    </div>
  );
}
