import { MIN_PEER_FEATURES, PEER_COUNT } from "./stats";
import type { CityRecord } from "../types";

/**
 * Peer cities are chosen from population, Black share, income, homeownership,
 * rent burden, and child poverty. Land area is not a feature.
 */
export const PEER_FEATURES = [
  "logPopulation",
  "blackShare",
  "medianIncomeBlack",
  "homeownershipBlack",
  "rentBurdenBlack",
  "childPovertyBlack",
] as const;

export type PeerFeature = (typeof PEER_FEATURES)[number];

const WEIGHTS: Record<PeerFeature, number> = {
  logPopulation: 1.25,
  blackShare: 1.15,
  medianIncomeBlack: 1,
  homeownershipBlack: 1,
  rentBurdenBlack: 1,
  childPovertyBlack: 0.85,
};

const FEATURE_PHRASE: Record<PeerFeature, string> = {
  logPopulation: "similar size",
  blackShare: "a similar share of Black residents",
  medianIncomeBlack: "similar Black household income",
  homeownershipBlack: "similar Black homeownership",
  rentBurdenBlack: "similar rent burden",
  childPovertyBlack: "similar child poverty",
};

export function peerFeatureValues(city: CityRecord): Partial<Record<PeerFeature, number>> {
  const features: Partial<Record<PeerFeature, number>> = {};
  if (city.population.value !== null && city.population.value > 0 && !city.population.caution) {
    features.logPopulation = Math.log(city.population.value);
  }
  if (city.blackShare.value !== null && !city.blackShare.caution) features.blackShare = city.blackShare.value;
  if (city.medianIncomeBlack.value !== null && !city.medianIncomeBlack.caution) {
    features.medianIncomeBlack = city.medianIncomeBlack.value;
  }
  if (city.homeownershipBlack.value !== null && !city.homeownershipBlack.caution) {
    features.homeownershipBlack = city.homeownershipBlack.value;
  }
  if (city.rentBurdenBlack.value !== null && !city.rentBurdenBlack.caution) {
    features.rentBurdenBlack = city.rentBurdenBlack.value;
  }
  if (city.childPovertyBlack.value !== null && !city.childPovertyBlack.caution) {
    features.childPovertyBlack = city.childPovertyBlack.value;
  }
  return features;
}

export type PeerMatch = {
  city: CityRecord;
  distance: number;
  shared: PeerFeature[];
  reason: string;
};

function mean(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function stdev(values: number[]): number {
  if (values.length < 2) return 0;
  const center = mean(values);
  const variance = values.reduce((total, value) => total + (value - center) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function rankPeers(target: CityRecord, cities: CityRecord[], limit = PEER_COUNT): PeerMatch[] {
  const featureMaps = new Map(cities.map((city) => [city.id, peerFeatureValues(city)]));
  const stats = {} as Record<PeerFeature, { mean: number; sd: number }>;
  for (const feature of PEER_FEATURES) {
    const values = cities
      .map((city) => featureMaps.get(city.id)?.[feature])
      .filter((value): value is number => value !== undefined);
    const sd = stdev(values);
    stats[feature] = { mean: values.length ? mean(values) : 0, sd: sd === 0 ? 1 : sd };
  }

  const targetFeatures = featureMaps.get(target.id) ?? {};
  const matches: PeerMatch[] = [];

  for (const city of cities) {
    if (city.id === target.id) continue;
    const features = featureMaps.get(city.id) ?? {};
    const shared = PEER_FEATURES.filter((feature) => targetFeatures[feature] !== undefined && features[feature] !== undefined);
    if (shared.length < MIN_PEER_FEATURES) continue;
    let distance = 0;
    const gaps: { feature: PeerFeature; gap: number }[] = [];
    for (const feature of shared) {
      const zTarget = ((targetFeatures[feature] as number) - stats[feature].mean) / stats[feature].sd;
      const zCity = ((features[feature] as number) - stats[feature].mean) / stats[feature].sd;
      const gap = Math.abs(zTarget - zCity);
      gaps.push({ feature, gap });
      distance += WEIGHTS[feature] * gap ** 2;
    }
    distance = Math.sqrt(distance / shared.length);
    gaps.sort((a, b) => a.gap - b.gap);
    const phrases = gaps.slice(0, 2).map((gap) => FEATURE_PHRASE[gap.feature]);
    const reason = phrases.length === 2 ? `${capitalize(phrases[0])} and ${phrases[1]}.` : `${capitalize(phrases[0] ?? "similar published figures")}.`;
    matches.push({ city, distance, shared, reason });
  }

  matches.sort((a, b) => a.distance - b.distance || a.city.name.localeCompare(b.city.name));
  return matches.slice(0, limit);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
