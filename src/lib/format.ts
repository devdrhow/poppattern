import type { Estimate } from "../types";

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const counts = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatValue(estimate: Estimate): string {
  if (estimate.value === null) return "Not available";
  if (estimate.unit === "dollars") return dollars.format(estimate.value);
  if (estimate.unit === "percent") return percent.format(estimate.value);
  return counts.format(estimate.value);
}

export function formatMoe(estimate: Estimate): string {
  if (estimate.moe === null) return estimate.moeNote ?? "Margin of error not published";
  if (estimate.unit === "dollars") return `±${dollars.format(estimate.moe)}`;
  if (estimate.unit === "percent") {
    const points = Math.abs(estimate.moe * 100);
    const digits = points >= 10 ? 0 : 1;
    return `±${points.toFixed(digits)} percentage points`;
  }
  return `±${counts.format(estimate.moe)}`;
}

export function formatCount(value: number): string {
  return counts.format(value);
}

export function formatDollars(value: number): string {
  return dollars.format(value);
}

export function formatPercent(fraction: number): string {
  return percent.format(fraction);
}

export function formatIndex(value: number): string {
  return value.toFixed(1);
}

export function parseSalary(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}
