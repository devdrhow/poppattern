import type { CountCell, Estimate, Unit } from "../types";

/** Flag an estimate when its 90% margin of error is more than 30% of the estimate. */
export const RELATIVE_MOE_CAUTION = 0.3;

export const MIN_BLACK_POP_FOR_STORY = 20_000;
export const MIN_STORY_METRICS = 4;
export const PEER_COUNT = 4;
export const MIN_PEER_FEATURES = 3;

export const CENSUS_SOURCE =
  "U.S. Census Bureau, American Community Survey 5-year estimates, table-based summary file";

export const BEA_SOURCE =
  "U.S. Bureau of Economic Analysis, Regional Price Parities by metropolitan area (MARPP)";

/** Read one ACS summary-file cell, including the Bureau's negative sentinel codes. */
export function interpretPublished(raw: string): { value: number | null; controlled: boolean; suppressed: boolean } {
  const text = raw?.trim?.() ?? "";
  if (text === "" || text === "." || text === "(NA)") return { value: null, controlled: false, suppressed: true };
  const n = Number(text);
  if (!Number.isFinite(n)) return { value: null, controlled: false, suppressed: true };
  if (n >= 0) return { value: n, controlled: false, suppressed: false };
  if (n === -555555555) return { value: null, controlled: true, suppressed: false };
  return { value: null, controlled: false, suppressed: true };
}

export const CONTROLLED_MOE_NOTE =
  "The Census Bureau controlled this estimate and did not publish a margin of error.";

export function cleanPublished(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "string" && (raw.trim() === "" || raw.trim() === "." || raw.trim() === "(NA)")) {
    return null;
  }
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export function relativeMoe(value: number | null, moe: number | null): number | null {
  if (value === null || moe === null || value === 0) return null;
  const ratio = Math.abs(moe / value);
  return Number.isFinite(ratio) ? ratio : null;
}

export function isCaution(value: number | null, moe: number | null, threshold = RELATIVE_MOE_CAUTION): boolean {
  if (value === null || moe === null) return false;
  if (value === 0) return moe > 0;
  return Math.abs(moe / value) > threshold;
}

export function sumCounts(parts: CountCell[]): CountCell {
  if (parts.length === 0 || parts.some((part) => part.value === null)) {
    return { value: null, moe: null };
  }
  const value = parts.reduce((total, part) => total + (part.value as number), 0);
  if (parts.some((part) => part.moe === null)) return { value, moe: null };
  const moe = Math.sqrt(parts.reduce((total, part) => total + (part.moe as number) ** 2, 0));
  return { value, moe };
}

/** Margin of error for A − B when B is a subset of A. */
export function moeDifferenceSubset(moeA: number | null, moeB: number | null): number | null {
  if (moeA === null || moeB === null) return null;
  const inside = moeA ** 2 - moeB ** 2;
  if (inside >= 0) return Math.sqrt(inside);
  return Math.sqrt(moeA ** 2 + moeB ** 2);
}

/**
 * Margin of error for X / Y when X is a subset of Y.
 * Uses the Census Bureau approximation. If the subset formula would take
 * the square root of a negative number, uses the independent-ratio form.
 */
export function moeProportion(
  x: number | null,
  moeX: number | null,
  y: number | null,
  moeY: number | null,
): number | null {
  if (x === null || y === null || moeX === null || moeY === null || y === 0) return null;
  const p = x / y;
  const inside = moeX ** 2 - p ** 2 * moeY ** 2;
  const root = inside >= 0 ? Math.sqrt(inside) : Math.sqrt(moeX ** 2 + p ** 2 * moeY ** 2);
  return root / Math.abs(y);
}

export type EstimateMeta = {
  unit: Unit;
  table: string;
  universe: string;
  geography: string;
  year: string;
  source: string;
  file: string;
  derived: string | null;
  unavailable: string | null;
  moeNote?: string | null;
  baseValue?: number | null;
  baseMoe?: number | null;
  baseLabel?: string | null;
};

export function finalizeEstimate(value: number | null, moe: number | null, meta: EstimateMeta): Estimate {
  return {
    value,
    moe,
    relativeMoe: relativeMoe(value, moe),
    caution: isCaution(value, moe),
    unit: meta.unit,
    table: meta.table,
    universe: meta.universe,
    geography: meta.geography,
    year: meta.year,
    source: meta.source,
    file: meta.file,
    derived: meta.derived,
    unavailable: value === null ? meta.unavailable ?? "This estimate was not published." : meta.unavailable,
    moeNote: meta.moeNote ?? null,
    baseValue: meta.baseValue ?? null,
    baseMoe: meta.baseMoe ?? null,
    baseLabel: meta.baseLabel ?? null,
  };
}

export function directEstimate(cell: CountCell, meta: EstimateMeta): Estimate {
  return finalizeEstimate(cell.value, cell.moe, {
    ...meta,
    moeNote: cell.moeNote ?? meta.moeNote ?? null,
    unavailable:
      cell.value === null
        ? (meta.unavailable ?? "The Census Bureau did not publish this estimate.")
        : null,
  });
}

export function ratioEstimate(numerator: CountCell, denominator: CountCell, meta: EstimateMeta): Estimate {
  if (numerator.value === null || denominator.value === null) {
    return finalizeEstimate(null, null, {
      ...meta,
      unavailable: "A count behind this rate was not published, so the rate is left blank.",
    });
  }
  if (denominator.value === 0) {
    return finalizeEstimate(null, null, {
      ...meta,
      unavailable: "The denominator is zero, so this rate cannot be computed.",
    });
  }
  const value = numerator.value / denominator.value;
  const moe = moeProportion(numerator.value, numerator.moe, denominator.value, denominator.moe);
  const missingSourceMoe = numerator.moe === null || denominator.moe === null;
  return finalizeEstimate(value, moe, {
    ...meta,
    moeNote:
      moe === null && missingSourceMoe
        ? "A margin of error could not be computed because a source count has no published margin of error."
        : null,
    baseValue: denominator.value,
    baseMoe: denominator.moe,
  });
}

export function differenceSubset(total: CountCell, subset: CountCell): CountCell {
  if (total.value === null || subset.value === null) return { value: null, moe: null };
  return {
    value: total.value - subset.value,
    moe: moeDifferenceSubset(total.moe, subset.moe),
  };
}
