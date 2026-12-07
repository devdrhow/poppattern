export type Unit = "dollars" | "percent" | "count";

/** A published or derived figure. Null value means we could not compute it. */
export type Estimate = {
  value: number | null;
  moe: number | null;
  /** Margin of error divided by the estimate. Null when it cannot be computed. */
  relativeMoe: number | null;
  /** True when the relative margin of error is above the threshold in meta. */
  caution: boolean;
  unit: Unit;
  table: string;
  universe: string;
  geography: string;
  /** ACS span, for example 2020–2024, or the BEA year when relevant. */
  year: string;
  source: string;
  /** Direct URL of the Census summary file or BEA file behind this figure. */
  file: string;
  /** Plain-language formula when this number is not a single published cell. */
  derived: string | null;
  /** Why the value is missing, when it is. */
  unavailable: string | null;
  /** Shown when a margin of error was not published or could not be computed. */
  moeNote: string | null;
  /** Denominator for a rate, when we have one. */
  baseValue: number | null;
  baseMoe: number | null;
  baseLabel: string | null;
};

export type PriceParity = {
  allItems: number | null;
  housing: number | null;
  year: number | null;
  geographyName: string | null;
  geographyCode: string | null;
  source: string;
  file: string;
  note: string;
};

export type IndicatorBundle = {
  population: Estimate;
  blackPopulation: Estimate;
  blackShare: Estimate;
  medianIncomeBlack: Estimate;
  medianIncomeAll: Estimate;
  medianRentAll: Estimate;
  medianRentBlack: Estimate;
  medianHomeValueBlack: Estimate;
  medianHomeValueAll: Estimate;
  homeownershipBlack: Estimate;
  homeownershipAll: Estimate;
  rentBurdenBlack: Estimate;
  rentBurdenAll: Estimate;
  severeRentBurdenBlack: Estimate;
  severeRentBurdenAll: Estimate;
  familiesWithChildrenBlack: Estimate;
  familiesWithChildrenAll: Estimate;
  noSpouseWithChildrenBlack: Estimate;
  noSpouseWithChildrenAll: Estimate;
  childPovertyBlack: Estimate;
  childPovertyAll: Estimate;
  bachelorsBlack: Estimate;
  bachelorsAll: Estimate;
};

export type CityRecord = IndicatorBundle & {
  id: string;
  name: string;
  state: string;
  stateName: string;
  censusName: string;
  stateFips: string;
  placeFips: string;
  sumlevel: string;
  geoId: string;
  pilot: boolean;
  rpp: PriceParity;
};

export type NationalRecord = IndicatorBundle & {
  id: "us";
  name: "United States";
  censusName: string;
  geoId: string;
  rpp: PriceParity;
};

export type AppMeta = {
  acsVintage: number;
  acsSpan: string;
  acsProduct: string;
  acsRetrieved: string;
  geographyNote: string;
  raceNote: string;
  apiNote: string;
  highRelativeMoe: number;
  rppYear: number | null;
  rppRelease: string;
  rppFile: string;
  rppRetrieved: string;
  minBlackPopulationForStory: number;
  minStoryMetrics: number;
  peerCount: number;
  minPeerFeatures: number;
};

export type AppData = {
  meta: AppMeta;
  us: NationalRecord;
  cities: CityRecord[];
};

export type CountCell = { value: number | null; moe: number | null; moeNote?: string | null };
