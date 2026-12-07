import { MIN_BLACK_POP_FOR_STORY, MIN_STORY_METRICS } from "./stats";
import type { CityRecord, Estimate } from "../types";

export const STORY_METRICS = [
  { key: "medianIncomeBlack", label: "Black median household income", higherIsBetter: true },
  { key: "homeownershipBlack", label: "Black homeownership", higherIsBetter: true },
  { key: "rentBurdenBlack", label: "Black renters paying over 30% of income", higherIsBetter: false },
  { key: "childPovertyBlack", label: "Black children under 18 in poverty", higherIsBetter: false },
  { key: "bachelorsBlack", label: "Black adults 25+ with a bachelor's or higher", higherIsBetter: true },
] as const;

export type StoryMetricKey = (typeof STORY_METRICS)[number]["key"];

export type ScoredCity = {
  city: CityRecord;
  score: number;
  parts: Partial<Record<StoryMetricKey, number>>;
};

function metricEstimate(city: CityRecord, key: StoryMetricKey): Estimate {
  return city[key];
}

function usable(estimate: Estimate): boolean {
  return estimate.value !== null && !estimate.caution;
}

export function eligibleCities(cities: CityRecord[]): { eligible: CityRecord[]; excluded: number } {
  const eligible = cities.filter((city) => {
    const population = city.blackPopulation;
    if (population.value === null || population.caution || population.value < MIN_BLACK_POP_FOR_STORY) return false;
    const ready = STORY_METRICS.filter((metric) => usable(metricEstimate(city, metric.key))).length;
    return ready >= MIN_STORY_METRICS;
  });
  return { eligible, excluded: cities.length - eligible.length };
}

function percentile(value: number, values: number[], higherIsBetter: boolean): number {
  const below = values.filter((other) => other < value).length;
  const equal = values.filter((other) => other === value).length;
  const rank = (below + equal * 0.5) / values.length;
  const score = higherIsBetter ? rank : 1 - rank;
  return score * 100;
}

export function scoreCities(cities: CityRecord[]): ScoredCity[] {
  const { eligible } = eligibleCities(cities);
  return eligible
    .map((city) => {
      const parts: Partial<Record<StoryMetricKey, number>> = {};
      const scores: number[] = [];
      for (const metric of STORY_METRICS) {
        const estimate = metricEstimate(city, metric.key);
        if (!usable(estimate) || estimate.value === null) continue;
        const pool = eligible
          .map((other) => metricEstimate(other, metric.key))
          .filter(usable)
          .map((other) => other.value as number);
        if (!pool.length) continue;
        const part = percentile(estimate.value, pool, metric.higherIsBetter);
        parts[metric.key] = part;
        scores.push(part);
      }
      const score = scores.reduce((total, part) => total + part, 0) / scores.length;
      return { city, score, parts };
    })
    .sort((a, b) => b.score - a.score || a.city.name.localeCompare(b.city.name));
}

export function storySelection(cities: CityRecord[], count = 5): {
  steadier: ScoredCity[];
  harder: ScoredCity[];
  ranked: ScoredCity[];
  excluded: number;
  eligibleCount: number;
} {
  const ranked = scoreCities(cities);
  const { excluded, eligible } = eligibleCities(cities);
  const harder = [...ranked].slice(-count).reverse();
  return {
    steadier: ranked.slice(0, count),
    harder: ranked.length <= count ? [] : harder,
    ranked,
    excluded,
    eligibleCount: eligible.length,
  };
}
