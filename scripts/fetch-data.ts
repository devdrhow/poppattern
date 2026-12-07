import { execFileSync } from "node:child_process";
import { createReadStream, createWriteStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CITY_SEEDS, STATES, type CitySeed } from "./cities.ts";
import { matchPlace, type PlaceCandidate } from "../src/lib/match-place.ts";
import {
  BEA_SOURCE,
  CENSUS_SOURCE,
  MIN_BLACK_POP_FOR_STORY,
  MIN_PEER_FEATURES,
  MIN_STORY_METRICS,
  PEER_COUNT,
  RELATIVE_MOE_CAUTION,
  CONTROLLED_MOE_NOTE,
  differenceSubset,
  directEstimate,
  interpretPublished,
  ratioEstimate,
  sumCounts,
  type EstimateMeta,
} from "../src/lib/stats.ts";
import type { AppData, CityRecord, CountCell, Estimate, IndicatorBundle, NationalRecord, PriceParity } from "../src/types.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cacheDir = resolve(root, ".cache/acs");
const ACS_VINTAGE = 2024;
const ACS_SPAN = "2020–2024";
const SF = "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF";
const BEA_URL = "https://apps.bea.gov/regional/zip/MARPP.zip";
const BEA_MEMBER = "MARPP_MSA_2008_2024.csv";
const USER_AGENT = "WorkingTitleCivicPrototype/0.1 (educational data build; public ACS summary files)";

const TABLES: Record<string, string[]> = {
  B01003: ["001"],
  B02001: ["001", "003"],
  B19013: ["001"],
  B19013B: ["001"],
  B25064: ["001"],
  B25077: ["001"],
  B25077B: ["001"],
  B25003: ["001", "002"],
  B25003B: ["001", "002"],
  B25140: ["010", "011", "012", "013"],
  B25140B: ["010", "011", "012", "013"],
  B17020: ["003", "004", "005", "011", "012", "013"],
  B17020B: ["003", "004", "005", "011", "012", "013"],
  B17010: ["001", "004", "011", "017", "024", "031", "037"],
  B17010B: ["001", "004", "011", "017", "024", "031", "037"],
  B15003: ["001", "022", "023", "024", "025"],
  C15002B: ["001", "006", "011"],
};

type GeoRow = {
  name: string;
  geoId: string;
  sumlevel: string;
  stateFips: string;
  placeFips: string;
};

type RppRow = { allItems: number | null; housing: number | null; name: string };

function fileFor(table: string): string {
  return `${SF}/data/5YRData/acsdt5y2024-${table.toLowerCase()}.dat`;
}

function assertRange(label: string, value: number | null, min: number, max: number): void {
  if (value === null || value < min || value > max) {
    throw new Error(`Sanity check failed for ${label}: ${value} is outside ${min}–${max}. Refusing to write data.`);
  }
}

async function download(url: string, dest: string): Promise<void> {
  mkdirSync(dirname(dest), { recursive: true });
  let expected = 0;
  try {
    const head = await fetch(url, { method: "HEAD", headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(60_000) });
    expected = Number(head.headers.get("content-length") ?? 0);
  } catch {
    expected = 0;
  }
  if (existsSync(dest) && statSync(dest).size > 0 && (expected === 0 || statSync(dest).size === expected)) {
    console.log(`cached ${dest.split("/").pop()} (${statSync(dest).size} bytes)`);
    return;
  }
  console.log(`downloading ${url}`);
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(600_000) });
  if (!response.ok || !response.body) throw new Error(`Download failed ${response.status} ${url}`);
  const partial = `${dest}.partial`;
  const stream = createWriteStream(partial);
  const reader = response.body.getReader();
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (!stream.write(value)) await new Promise((resolveWrite) => stream.once("drain", resolveWrite));
  }
  await new Promise<void>((resolveClose, rejectClose) => {
    stream.end(() => resolveClose());
    stream.on("error", rejectClose);
  });
  if (expected && received !== expected) {
    throw new Error(`Short download for ${url}: got ${received}, expected ${expected}`);
  }
  const { renameSync } = await import("node:fs");
  renameSync(partial, dest);
  console.log(`saved ${dest.split("/").pop()} (${received} bytes)`);
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (const char of line) {
    if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells;
}

async function readGeo(path: string, stateFips: Set<string>): Promise<{ places: GeoRow[]; us: GeoRow }> {
  const places: GeoRow[] = [];
  let us: GeoRow | null = null;
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  let header: string[] | null = null;
  for await (const line of rl) {
    if (!header) {
      header = line.split("|");
      continue;
    }
    const cells = line.split("|");
    const col = (name: string) => cells[header!.indexOf(name)] ?? "";
    if (col("COMPONENT") !== "00") continue;
    const sumlevel = col("SUMLEVEL");
    const geoId = col("GEO_ID");
    const name = col("NAME");
    if (sumlevel === "010" && geoId === "0100000US") {
      us = { name, geoId, sumlevel, stateFips: "", placeFips: "" };
      continue;
    }
    if (sumlevel !== "160") continue;
    const state = col("STATE").padStart(2, "0");
    if (!stateFips.has(state)) continue;
    const afterUs = geoId.split("US")[1] ?? "";
    places.push({
      name,
      geoId,
      sumlevel,
      stateFips: state,
      placeFips: (col("PLACE") || afterUs.slice(2)).padStart(5, "0"),
    });
  }
  if (!us) throw new Error("United States geography row was not in the Census geography file.");
  return { places, us };
}

async function readTable(path: string, table: string, lines: string[], wanted: Set<string>): Promise<Map<string, Record<string, CountCell>>> {
  const out = new Map<string, Record<string, CountCell>>();
  const rl = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  let header: string[] | null = null;
  const lineSet = new Set(lines);
  for await (const line of rl) {
    if (!header) {
      header = line.split("|");
      for (const code of lines) {
        const estimate = `${table}_E${code}`;
        const moe = `${table}_M${code}`;
        if (!header.includes(estimate) || !header.includes(moe)) {
          throw new Error(`${path} is missing ${estimate} or ${moe}`);
        }
      }
      continue;
    }
    const geoId = line.slice(0, line.indexOf("|"));
    if (!wanted.has(geoId)) continue;
    const cells = line.split("|");
    const record: Record<string, CountCell> = {};
    for (const code of lineSet) {
      const estimateIndex = header.indexOf(`${table}_E${code}`);
      const moeIndex = header.indexOf(`${table}_M${code}`);
      const estimate = interpretPublished(cells[estimateIndex] ?? "");
      const margin = interpretPublished(cells[moeIndex] ?? "");
      let moeNote: string | null = null;
      if (margin.controlled) moeNote = CONTROLLED_MOE_NOTE;
      else if (estimate.value !== null && margin.value === null) {
        moeNote = "The Census Bureau did not publish a margin of error for this estimate.";
      }
      record[code] = { value: estimate.value, moe: margin.value, moeNote };
    }
    out.set(geoId, record);
  }
  return out;
}

function loadBea(csvText: string): Map<string, RppRow> {
  const lines = csvText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const header = parseCsvLine(lines[0] ?? "");
  const index = (name: string) => header.indexOf(name);
  const map = new Map<string, RppRow>();
  for (const line of lines.slice(1)) {
    const cells = parseCsvLine(line);
    const fips = (cells[index("GeoFIPS")] ?? "").trim();
    const description = (cells[index("Description")] ?? "").trim();
    const name = (cells[index("GeoName")] ?? "").trim();
    const raw = cells[index("2024")];
    const value = raw === undefined || raw === "(NA)" || raw === "" ? null : Number(raw);
    const number = value !== null && Number.isFinite(value) ? value : null;
    const current = map.get(fips) ?? { allItems: null, housing: null, name };
    if (description.startsWith("RPPs: All items")) current.allItems = number;
    if (description.includes("Services: Housing")) current.housing = number;
    current.name = name;
    map.set(fips, current);
  }
  return map;
}

function blankRent(meta: Omit<EstimateMeta, "unavailable" | "derived" | "unit">): Estimate {
  return directEstimate(
    { value: null, moe: null },
    {
      ...meta,
      unit: "dollars",
      derived: null,
      unavailable:
        "The ACS detailed tables publish median gross rent for all renters (table B25064), not for Black householders.",
    },
  );
}

function bundleFor(geoId: string, geography: string, tables: Map<string, Map<string, Record<string, CountCell>>>): IndicatorBundle {
  const get = (table: string, line: string): CountCell => {
    const row = tables.get(table)?.get(geoId)?.[line];
    return row ?? { value: null, moe: null };
  };
  const meta = (table: string, universe: string, derived: string | null, unit: Estimate["unit"]): EstimateMeta => ({
    unit,
    table,
    universe,
    geography,
    year: ACS_SPAN,
    source: CENSUS_SOURCE,
    file: fileFor(table.split(" ")[0] ?? table),
    derived,
    unavailable: null,
  });

  const population = directEstimate(get("B01003", "001"), {
    ...meta("B01003", "Total population", null, "count"),
    baseLabel: null,
  });
  const blackPopulation = directEstimate(get("B02001", "003"), {
    ...meta("B02001", "Total population", null, "count"),
  });
  const blackShare = ratioEstimate(get("B02001", "003"), get("B02001", "001"), {
    ...meta(
      "B02001",
      "Total population",
      "Black or African American alone divided by the total population in table B02001. Margin of error uses the Census approximation for a ratio.",
      "percent",
    ),
    baseLabel: "total population in the race table",
  });

  const medianIncomeBlack = directEstimate(get("B19013B", "001"), {
    ...meta("B19013B", "Households with a householder who is Black or African American alone", null, "dollars"),
  });
  const medianIncomeAll = directEstimate(get("B19013", "001"), {
    ...meta("B19013", "Households", null, "dollars"),
  });
  const medianRentAll = directEstimate(get("B25064", "001"), {
    ...meta("B25064", "Renter-occupied units paying cash rent", null, "dollars"),
  });
  const medianRentBlack = blankRent(meta("B25064", "Renter-occupied units paying cash rent", null, "dollars"));
  const medianHomeValueBlack = directEstimate(get("B25077B", "001"), {
    ...meta("B25077B", "Owner-occupied units with a householder who is Black or African American alone", null, "dollars"),
  });
  const medianHomeValueAll = directEstimate(get("B25077", "001"), {
    ...meta("B25077", "Owner-occupied housing units", null, "dollars"),
  });

  const ownership = (table: string, universe: string) =>
    ratioEstimate(get(table, "002"), get(table, "001"), {
      ...meta(table, universe, "Owner-occupied units divided by occupied units. Margin of error uses the Census approximation for a ratio.", "percent"),
      baseLabel: "occupied housing units",
    });

  const rentBurden = (table: string, universe: string, severe: boolean) => {
    const rented = get(table, "010");
    const notCalculated = get(table, "013");
    const numerator = get(table, severe ? "012" : "011");
    const denominator = differenceSubset(rented, notCalculated);
    return ratioEstimate(numerator, denominator, {
      ...meta(
        table,
        universe,
        severe
          ? "Renters whose housing cost is over 50% of income, divided by rented units where the cost was calculated (rented minus not calculated)."
          : "Renters whose housing cost is over 30% of income, divided by rented units where the cost was calculated (rented minus not calculated).",
        "percent",
      ),
      baseLabel: "renter households with a calculated housing-cost share",
    });
  };

  const families = (table: string, universe: string) => {
    const total = get(table, "001");
    const withChildren = sumCounts(["004", "011", "017", "024", "031", "037"].map((line) => get(table, line)));
    const noSpouse = sumCounts(["011", "017", "031", "037"].map((line) => get(table, line)));
    const familiesWithChildren = ratioEstimate(withChildren, total, {
      ...meta(
        table,
        universe,
        "Families with related children under 18 (married-couple, male householder, and female householder, below and above poverty) divided by all families.",
        "percent",
      ),
      baseLabel: "families",
    });
    const noSpouseWithChildren = ratioEstimate(noSpouse, withChildren, {
      ...meta(
        table,
        universe,
        "Families with related children under 18 and no spouse in the home, divided by all families with related children under 18. This is not a perfect count of single parents: an unmarried partner may still live there.",
        "percent",
      ),
      baseLabel: "families with related children under 18",
    });
    return { familiesWithChildren, noSpouseWithChildren };
  };

  const childPoverty = (table: string, universe: string) => {
    const below = sumCounts(["003", "004", "005"].map((line) => get(table, line)));
    const above = sumCounts(["011", "012", "013"].map((line) => get(table, line)));
    const children = sumCounts([below, above]);
    return ratioEstimate(below, children, {
      ...meta(
        table,
        universe,
        "People under 18 below the poverty line divided by people under 18 for whom poverty status is determined (under 6, 6 to 11, and 12 to 17, below and above poverty).",
        "percent",
      ),
      baseLabel: "children under 18 with a poverty status",
    });
  };

  const bachelorsBlackNumerator = sumCounts([get("C15002B", "006"), get("C15002B", "011")]);
  const bachelorsAllNumerator = sumCounts(["022", "023", "024", "025"].map((line) => get("B15003", line)));
  const blackFamilies = families(
    "B17010B",
    "Families with a householder who is Black or African American alone",
  );
  const allFamilies = families("B17010", "Families");

  return {
    population,
    blackPopulation,
    blackShare,
    medianIncomeBlack,
    medianIncomeAll,
    medianRentAll,
    medianRentBlack,
    medianHomeValueBlack,
    medianHomeValueAll,
    homeownershipBlack: ownership("B25003B", "Occupied units with a householder who is Black or African American alone"),
    homeownershipAll: ownership("B25003", "Occupied housing units"),
    rentBurdenBlack: rentBurden("B25140B", "Occupied units with a Black alone householder", false),
    rentBurdenAll: rentBurden("B25140", "Occupied housing units", false),
    severeRentBurdenBlack: rentBurden("B25140B", "Occupied units with a Black alone householder", true),
    severeRentBurdenAll: rentBurden("B25140", "Occupied housing units", true),
    familiesWithChildrenBlack: blackFamilies.familiesWithChildren,
    familiesWithChildrenAll: allFamilies.familiesWithChildren,
    noSpouseWithChildrenBlack: blackFamilies.noSpouseWithChildren,
    noSpouseWithChildrenAll: allFamilies.noSpouseWithChildren,
    childPovertyBlack: childPoverty("B17020B", "Black or African American alone population for whom poverty status is determined"),
    childPovertyAll: childPoverty("B17020", "Population for whom poverty status is determined"),
    bachelorsBlack: ratioEstimate(bachelorsBlackNumerator, get("C15002B", "001"), {
      ...meta(
        "C15002B",
        "Black or African American alone population 25 years and over",
        "Men and women with a bachelor's degree or higher, divided by adults 25 and over.",
        "percent",
      ),
      baseLabel: "Black adults 25 and over",
    }),
    bachelorsAll: ratioEstimate(bachelorsAllNumerator, get("B15003", "001"), {
      ...meta(
        "B15003",
        "Population 25 years and over",
        "Bachelor's, master's, professional, and doctorate degrees, divided by adults 25 and over.",
        "percent",
      ),
      baseLabel: "adults 25 and over",
    }),
  };
}

function priceParity(row: RppRow | undefined, code: string, note: string): PriceParity {
  return {
    allItems: row?.allItems ?? null,
    housing: row?.housing ?? null,
    year: row?.allItems == null ? null : 2024,
    geographyName: row?.name ?? null,
    geographyCode: row ? code : null,
    source: BEA_SOURCE,
    file: BEA_URL,
    note,
  };
}

function cityRecord(seed: CitySeed, place: PlaceCandidate, bundle: IndicatorBundle, rpp: PriceParity): CityRecord {
  const state = STATES[seed.stateFips];
  if (!state) throw new Error(`Missing state name for ${seed.stateFips}`);
  return {
    id: `${seed.stateFips}-${place.placeFips}`,
    name: seed.key,
    state: state.postal,
    stateName: state.name,
    censusName: place.name,
    stateFips: seed.stateFips,
    placeFips: place.placeFips,
    sumlevel: place.sumlevel,
    geoId: place.geoId,
    pilot: Boolean(seed.pilot),
    ...bundle,
    rpp,
  };
}

async function main(): Promise<void> {
  mkdirSync(cacheDir, { recursive: true });
  const geoPath = resolve(cacheDir, "Geos20245YR.txt");
  await download(`${SF}/documentation/Geos20245YR.txt`, geoPath);
  const tablePaths = new Map<string, string>();
  for (const table of Object.keys(TABLES)) {
    const dest = resolve(cacheDir, `acsdt5y2024-${table.toLowerCase()}.dat`);
    await download(fileFor(table), dest);
    tablePaths.set(table, dest);
  }
  const beaZip = resolve(cacheDir, "MARPP.zip");
  await download(BEA_URL, beaZip);

  const stateFips = new Set(CITY_SEEDS.map((seed) => seed.stateFips));
  const { places, us } = await readGeo(geoPath, stateFips);
  const candidates: PlaceCandidate[] = places;
  const matched = CITY_SEEDS.map((seed) => ({ seed, place: matchPlace(seed.key, seed.stateFips, candidates) }));
  console.log("Matched places:");
  for (const { seed, place } of matched) console.log(`  ${seed.key}, ${STATES[seed.stateFips]?.postal} -> ${place.name} [${place.geoId}]`);

  const wanted = new Set<string>([us.geoId, ...matched.map((item) => item.place.geoId)]);
  const extracts = new Map<string, Map<string, Record<string, CountCell>>>();
  for (const [table, lines] of Object.entries(TABLES)) {
    console.log(`reading ${table}`);
    extracts.set(table, await readTable(tablePaths.get(table)!, table, lines, wanted));
  }

  const beaCsv = execFileSync("unzip", ["-p", beaZip, BEA_MEMBER], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
  const bea = loadBea(beaCsv);
  for (const seed of CITY_SEEDS) {
    const row = bea.get(seed.cbsa);
    if (!row?.name.includes(seed.cbsaHint)) {
      throw new Error(`BEA metro ${seed.cbsa} for ${seed.key} did not match hint "${seed.cbsaHint}". Found: ${row?.name ?? "missing"}`);
    }
  }
  const usBea = bea.get("00000");
  if (!usBea) throw new Error("BEA file has no United States row.");

  const rppNote =
    "BEA publishes this index for the metropolitan area, not the city. U.S. = 100. BEA does not publish a margin of error for the index in this file. Housing differences inside a metro show up in the Census median rent, which is measured for the city.";

  const usBundle = bundleFor(us.geoId, us.name, extracts);
  const national: NationalRecord = {
    id: "us",
    name: "United States",
    censusName: us.name,
    geoId: us.geoId,
    ...usBundle,
    rpp: priceParity(
      usBea,
      "00000",
      "National index base. Metro indexes are expressed as a percentage of this level. BEA does not publish a margin of error for the index in this file.",
    ),
  };

  const cities = matched
    .map(({ seed, place }) =>
      cityRecord(
        seed,
        place,
        bundleFor(place.geoId, place.name, extracts),
        priceParity(bea.get(seed.cbsa), seed.cbsa, rppNote),
      ),
    )
    .sort((a, b) => a.stateName.localeCompare(b.stateName) || a.name.localeCompare(b.name));

  assertRange("US population", national.population.value, 300_000_000, 360_000_000);
  assertRange("US Black population", national.blackPopulation.value, 35_000_000, 55_000_000);
  assertRange("US median income", national.medianIncomeAll.value, 60_000, 120_000);
  assertRange("US Black median income", national.medianIncomeBlack.value, 40_000, 90_000);
  assertRange("US median rent", national.medianRentAll.value, 900, 2_500);
  assertRange("US homeownership", national.homeownershipAll.value, 0.5, 0.75);
  assertRange("US Black homeownership", national.homeownershipBlack.value, 0.3, 0.6);
  assertRange("US bachelor's", national.bachelorsAll.value, 0.25, 0.5);
  assertRange("US Black bachelor's", national.bachelorsBlack.value, 0.15, 0.45);
  assertRange("US Black child poverty", national.childPovertyBlack.value, 0.1, 0.5);
  assertRange("US Black rent burden", national.rentBurdenBlack.value, 0.25, 0.75);
  assertRange("US RPP", national.rpp.allItems, 99, 101);

  const newark = cities.find((city) => city.pilot);
  if (!newark) throw new Error("Pilot city was not built.");
  assertRange("Newark population", newark.population.value, 250_000, 400_000);
  assertRange("Newark Black share", newark.blackShare.value, 0.4, 0.65);
  assertRange("Newark Black median income", newark.medianIncomeBlack.value, 30_000, 90_000);
  assertRange("Newark RPP", newark.rpp.allItems, 100, 130);
  if (!newark.rpp.geographyName?.includes("New York-Newark")) {
    throw new Error(`Newark RPP geography looks wrong: ${newark.rpp.geographyName}`);
  }
  if (newark.medianRentBlack.value !== null) {
    throw new Error("Black median rent should stay unpublished.");
  }

  const data: AppData = {
    meta: {
      acsVintage: ACS_VINTAGE,
      acsSpan: ACS_SPAN,
      acsProduct: "acs5 table-based summary file",
      acsRetrieved: new Date().toISOString(),
      geographyNote:
        "Cities are Census places (summary level 160), including consolidated-city balances such as Indianapolis and Nashville. They are not metropolitan areas. A city and its suburbs can look very different.",
      raceNote:
        "Unless a label says otherwise, Black means Black or African American alone. People who are Black and another race are not included in these alone tables. Table B25140 uses the Census title Black alone householder.",
      apiNote:
        "On December 6, 2026, Census data API queries redirected to a missing-key page. This file was built from the Census Bureau's public table-based ACS summary files for the same detailed tables. Those files do not require a key.",
      highRelativeMoe: RELATIVE_MOE_CAUTION,
      rppYear: 2024,
      rppRelease:
        "BEA MARPP, last updated February 19, 2026: new statistics for 2024 and revised statistics for 2008–2023. Metropolitan areas follow OMB bulletin 23-01.",
      rppFile: BEA_URL,
      rppRetrieved: new Date().toISOString(),
      minBlackPopulationForStory: MIN_BLACK_POP_FOR_STORY,
      minStoryMetrics: MIN_STORY_METRICS,
      peerCount: PEER_COUNT,
      minPeerFeatures: MIN_PEER_FEATURES,
    },
    us: national,
    cities,
  };

  const out = resolve(root, "src/data/app-data.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`wrote ${cities.length} cities to ${out}`);
  console.log(
    `Newark Black median income ${newark.medianIncomeBlack.value} ± ${newark.medianIncomeBlack.moe}; US Black ${national.medianIncomeBlack.value} ± ${national.medianIncomeBlack.moe}`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
