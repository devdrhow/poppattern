import { describe, expect, it } from "vitest";
import { formatMoe, parseSalary } from "./format";
import { nameMatchesKey } from "./match-place";
import { equivalentSalary, nationalPurchasingPower, rentCheck } from "./paycheck";
import { PEER_FEATURES, peerFeatureValues, rankPeers } from "./peers";
import {
  CONTROLLED_MOE_NOTE,
  interpretPublished,
  isCaution,
  moeProportion,
  ratioEstimate,
  sumCounts,
} from "./stats";
import { eligibleCities, scoreCities } from "./story";
import type { CityRecord, Estimate, Unit } from "../types";

function estimate(value: number | null, unit: Unit = "count", caution = false): Estimate {
  return {
    value,
    moe: value === null ? null : Math.abs(value) * 0.05 || 1,
    relativeMoe: value ? 0.05 : null,
    caution,
    unit,
    table: "B00000",
    universe: "Test universe",
    geography: "Test place",
    year: "2020–2024",
    source: "Test source",
    file: "https://example.test/file",
    derived: null,
    unavailable: value === null ? "missing" : null,
    moeNote: null,
    baseValue: null,
    baseMoe: null,
    baseLabel: null,
  };
}

function city(id: string, values: Partial<Record<string, number>>): CityRecord {
  const blank = estimate(null);
  const base = {
    id,
    name: id,
    state: "NJ",
    stateName: "New Jersey",
    censusName: `${id} city, New Jersey`,
    stateFips: "34",
    placeFips: id,
    sumlevel: "160",
    geoId: id,
    pilot: false,
    population: estimate(values.population ?? 100000),
    blackPopulation: estimate(values.blackPopulation ?? 40000),
    blackShare: estimate(values.blackShare ?? 0.4, "percent"),
    medianIncomeBlack: estimate(values.medianIncomeBlack ?? 50000, "dollars"),
    medianIncomeAll: estimate(60000, "dollars"),
    medianRentAll: estimate(1200, "dollars"),
    medianRentBlack: estimate(null, "dollars"),
    medianHomeValueBlack: estimate(200000, "dollars"),
    medianHomeValueAll: estimate(250000, "dollars"),
    homeownershipBlack: estimate(values.homeownershipBlack ?? 0.4, "percent"),
    homeownershipAll: estimate(0.5, "percent"),
    rentBurdenBlack: estimate(values.rentBurdenBlack ?? 0.45, "percent"),
    rentBurdenAll: estimate(0.4, "percent"),
    severeRentBurdenBlack: estimate(0.2, "percent"),
    severeRentBurdenAll: estimate(0.18, "percent"),
    familiesWithChildrenBlack: estimate(0.5, "percent"),
    familiesWithChildrenAll: estimate(0.45, "percent"),
    noSpouseWithChildrenBlack: estimate(0.5, "percent"),
    noSpouseWithChildrenAll: estimate(0.4, "percent"),
    childPovertyBlack: estimate(values.childPovertyBlack ?? 0.3, "percent"),
    childPovertyAll: estimate(0.2, "percent"),
    bachelorsBlack: estimate(values.bachelorsBlack ?? 0.25, "percent"),
    bachelorsAll: estimate(0.35, "percent"),
    rpp: {
      allItems: 100,
      housing: 100,
      year: 2024,
      geographyName: "Test metro",
      geographyCode: "00000",
      source: "BEA",
      file: "https://apps.bea.gov/regional/zip/MARPP.zip",
      note: "test",
    },
  };
  return { ...base, medianRentBlack: blank, ...({}) } as CityRecord;
}

describe("published cells", () => {
  it("keeps ordinary numbers and rejects Census sentinels", () => {
    expect(interpretPublished("310178")).toEqual({ value: 310178, controlled: false, suppressed: false });
    expect(interpretPublished("-555555555").controlled).toBe(true);
    expect(interpretPublished("-666666666").suppressed).toBe(true);
    expect(interpretPublished("-666666666").value).toBeNull();
  });

  it("flags a wide relative margin of error", () => {
    expect(isCaution(100, 40)).toBe(true);
    expect(isCaution(100, 10)).toBe(false);
    expect(isCaution(0, 5)).toBe(true);
  });

  it("propagates a ratio margin of error", () => {
    const moe = moeProportion(40, 5, 100, 8);
    expect(moe).not.toBeNull();
    expect(moe as number).toBeGreaterThan(0);
    expect(sumCounts([{ value: 10, moe: 3 }, { value: 5, moe: 4 }])).toEqual({ value: 15, moe: 5 });
    const rate = ratioEstimate({ value: 25, moe: null }, { value: 100, moe: 1 }, {
      unit: "percent",
      table: "B17020B",
      universe: "people",
      geography: "Newark city, New Jersey",
      year: "2020–2024",
      source: "Census",
      file: "https://www2.census.gov/test",
      derived: "a ratio",
      unavailable: null,
    });
    expect(rate.value).toBeCloseTo(0.25);
    expect(rate.moe).toBeNull();
    expect(rate.moeNote).toMatch(/no published margin/i);
  });
});

describe("places, peers, and pay", () => {
  it("does not treat a longer place name as the same city", () => {
    expect(nameMatchesKey("Columbus city, Ohio", "Columbus")).toBe(true);
    expect(nameMatchesKey("Columbus Grove village, Ohio", "Columbus")).toBe(false);
    expect(nameMatchesKey("North Charleston city, South Carolina", "Charleston")).toBe(false);
    expect(nameMatchesKey("Charleston city, South Carolina", "Charleston")).toBe(true);
    expect(nameMatchesKey("Nashville-Davidson metropolitan government (balance), Tennessee", "Nashville")).toBe(true);
  });

  it("ranks peers without using land area", () => {
    expect(PEER_FEATURES).not.toContain("landArea");
    expect(PEER_FEATURES).toEqual([
      "logPopulation",
      "blackShare",
      "medianIncomeBlack",
      "homeownershipBlack",
      "rentBurdenBlack",
      "childPovertyBlack",
    ]);
    const anchor = city("anchor", { population: 300000, blackShare: 0.45, medianIncomeBlack: 50000 });
    const close = city("close", { population: 280000, blackShare: 0.47, medianIncomeBlack: 51000 });
    const far = city("far", { population: 2000000, blackShare: 0.1, medianIncomeBlack: 90000, homeownershipBlack: 0.7, rentBurdenBlack: 0.2, childPovertyBlack: 0.1, bachelorsBlack: 0.5 });
    const ranked = rankPeers(anchor, [anchor, close, far]);
    expect(ranked[0]?.city.id).toBe("close");
    expect(peerFeatureValues(anchor).logPopulation).toBeCloseTo(Math.log(300000));
  });

  it("converts a paycheck with regional price parities and rent", () => {
    expect(nationalPurchasingPower(70000, 112.563, 100)).toBeCloseTo(70000 * (100 / 112.563));
    expect(equivalentSalary(70000, 112.563, 100.058)).toBeLessThan(70000);
    const check = rentCheck(60000, 1392, 21);
    expect(check.annualRent).toBe(1392 * 12);
    expect(check.shareMoe).toBeCloseTo((21 * 12) / 60000);
    expect(parseSalary("$62,000")).toBe(62000);
    expect(parseSalary("0")).toBeNull();
    expect(formatMoe({ ...estimate(100, "dollars"), moe: null, moeNote: CONTROLLED_MOE_NOTE })).toBe(CONTROLLED_MOE_NOTE);
  });
});

describe("story score", () => {
  it("puts stronger income and lower hardship above harder cities and drops unreliable ones", () => {
    const strong = city("strong", {
      blackPopulation: 80000,
      medianIncomeBlack: 80000,
      homeownershipBlack: 0.6,
      rentBurdenBlack: 0.3,
      childPovertyBlack: 0.15,
      bachelorsBlack: 0.4,
    });
    const hard = city("hard", {
      blackPopulation: 80000,
      medianIncomeBlack: 35000,
      homeownershipBlack: 0.25,
      rentBurdenBlack: 0.6,
      childPovertyBlack: 0.45,
      bachelorsBlack: 0.15,
    });
    const tiny = city("tiny", { blackPopulation: 1000 });
    const shaky = city("shaky", { blackPopulation: 80000 });
    shaky.medianIncomeBlack = { ...shaky.medianIncomeBlack, caution: true };
    shaky.homeownershipBlack = { ...shaky.homeownershipBlack, caution: true };
    shaky.rentBurdenBlack = { ...shaky.rentBurdenBlack, caution: true };
    shaky.childPovertyBlack = { ...shaky.childPovertyBlack, caution: true };
    shaky.bachelorsBlack = { ...shaky.bachelorsBlack, caution: true };
    const { eligible } = eligibleCities([strong, hard, tiny, shaky]);
    expect(eligible.map((item) => item.id).sort()).toEqual(["hard", "strong"]);
    const scored = scoreCities([strong, hard, tiny, shaky]);
    expect(scored[0]?.city.id).toBe("strong");
    expect(scored[1]?.city.id).toBe("hard");
  });
});
