import { describe, expect, it } from "vitest";
import { appData, cities, nation, pilotCity } from "../lib/data";
import { isCaution } from "../lib/stats";
import type { Estimate } from "../types";

const estimateKeys = [
  "population",
  "blackPopulation",
  "blackShare",
  "medianIncomeBlack",
  "medianIncomeAll",
  "medianRentAll",
  "medianRentBlack",
  "medianHomeValueBlack",
  "medianHomeValueAll",
  "homeownershipBlack",
  "homeownershipAll",
  "rentBurdenBlack",
  "rentBurdenAll",
  "severeRentBurdenBlack",
  "severeRentBurdenAll",
  "familiesWithChildrenBlack",
  "familiesWithChildrenAll",
  "noSpouseWithChildrenBlack",
  "noSpouseWithChildrenAll",
  "childPovertyBlack",
  "childPovertyAll",
  "bachelorsBlack",
  "bachelorsAll",
] as const;

function assertEstimate(label: string, estimate: Estimate) {
  expect(estimate.geography, label).toBeTruthy();
  expect(estimate.year, label).toMatch(/2020/);
  expect(estimate.table, label).toBeTruthy();
  expect(estimate.source, label).toMatch(/Census Bureau/);
  expect(estimate.file, label).toMatch(/census\.gov/);
  if (estimate.value !== null) {
    expect(estimate.value, label).toBeGreaterThanOrEqual(0);
    expect(estimate.moe !== null || Boolean(estimate.moeNote), `${label} margin of error`).toBe(true);
    if (estimate.moe !== null && estimate.value !== 0) {
      expect(estimate.caution, label).toBe(isCaution(estimate.value, estimate.moe));
    }
  } else {
    expect(estimate.unavailable, label).toBeTruthy();
  }
}

describe("committed Census and BEA data", () => {
  it("covers the pilot city and a broad set of places", () => {
    expect(cities.length).toBeGreaterThanOrEqual(80);
    const newark = pilotCity();
    expect(newark?.censusName).toBe("Newark city, New Jersey");
    expect(newark?.state).toBe("NJ");
    expect(cities.map((city) => city.id).filter((id, index, all) => all.indexOf(id) !== index)).toEqual([]);
    expect(nation.censusName).toBe("United States");
  });

  it("gives every shown figure a source, year, geography, and margin of error or an explicit gap", () => {
    for (const record of [nation, ...cities]) {
      for (const key of estimateKeys) {
        assertEstimate(`${record.name} ${key}`, record[key]);
      }
      expect(record.rpp.source).toMatch(/Bureau of Economic Analysis/);
      expect(record.rpp.file).toMatch(/MARPP\.zip/);
      expect(record.rpp.note.toLowerCase()).toMatch(/margin of error/);
    }
    expect(nation.population.moe).toBeNull();
    expect(nation.population.moeNote).toMatch(/controlled/i);
    expect(nation.medianRentBlack.value).toBeNull();
    const newark = pilotCity();
    expect(newark?.medianRentBlack.value).toBeNull();
    expect(newark?.rpp.geographyName).toMatch(/New York-Newark/);
    expect(newark?.rpp.allItems).toBeGreaterThan(100);
    expect(nation.rpp.allItems).toBe(100);
    expect(appData.meta.acsVintage).toBe(2024);
    expect(appData.meta.rppYear).toBe(2024);
  });
});
