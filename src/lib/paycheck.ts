/** BEA indexes are relative to the national price level, so a higher index buys less. */
export function nationalPurchasingPower(salary: number, placeRpp: number, usRpp: number): number {
  return salary * (usRpp / placeRpp);
}

/** Nominal salary in city B with the same all-items purchasing power as `salary` in city A. */
export function equivalentSalary(salary: number, rppA: number, rppB: number): number {
  return salary * (rppB / rppA);
}

export function rentCheck(salary: number, monthlyRent: number, monthlyRentMoe: number | null): {
  annualRent: number;
  annualRentMoe: number | null;
  share: number;
  shareMoe: number | null;
  left: number;
  leftMoe: number | null;
} {
  const annualRent = monthlyRent * 12;
  const annualRentMoe = monthlyRentMoe === null ? null : monthlyRentMoe * 12;
  return {
    annualRent,
    annualRentMoe,
    share: annualRent / salary,
    shareMoe: annualRentMoe === null ? null : annualRentMoe / salary,
    left: salary - annualRent,
    leftMoe: annualRentMoe,
  };
}
