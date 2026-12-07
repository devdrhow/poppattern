import type { Estimate } from "../types";
import { formatCount, formatMoe } from "../lib/format";

export function SourceLine({ label, estimate }: { label?: string; estimate: Estimate }) {
  return (
    <p className="source">
      {label ? <strong>{label}. </strong> : null}
      {estimate.value === null ? "Not available. " : null}
      {estimate.geography}. {estimate.year}. {estimate.table}. {formatMoe(estimate)}. {estimate.universe}.{" "}
      {estimate.baseValue !== null ? (
        <>
          Base {formatCount(estimate.baseValue)}
          {estimate.baseMoe !== null ? ` ±${formatCount(estimate.baseMoe)}` : ""}.{" "}
        </>
      ) : null}
      {estimate.derived ? `${estimate.derived} ` : null}
      {estimate.source}. <a href={estimate.file}>Summary file</a>
      {estimate.caution ? <span className="caution-chip">Wide margin of error — read this lightly</span> : null}
      {estimate.unavailable ? ` ${estimate.unavailable}` : null}
    </p>
  );
}
