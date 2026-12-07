import { Link } from "react-router-dom";
import type { Estimate } from "../types";
import { formatMoe, formatValue } from "../lib/format";
import { SourceLine } from "./SourceLine";

export type BarTone = "city-black" | "city-all" | "us-black" | "us-all";

export type BarRow = {
  label: string;
  estimate: Estimate;
  tone: BarTone;
};

function domain(values: number[]): number {
  const max = Math.max(...values, 0);
  return max === 0 ? 1 : max * 1.08;
}

export function CompareBars({ caption, rows }: { caption: string; rows: BarRow[] }) {
  const extent = domain(
    rows.flatMap((row) => {
      if (row.estimate.value === null) return [];
      const moe = row.estimate.moe ?? 0;
      return [row.estimate.value + moe];
    }),
  );

  return (
    <figure>
      <figcaption className="kicker">{caption}</figcaption>
      <div className="bars">
        {rows.map((row) => {
          const value = row.estimate.value;
          const moe = row.estimate.moe ?? 0;
          const width = value === null ? 0 : Math.max(0, Math.min(100, (value / extent) * 100));
          const whiskerLeft = value === null ? 0 : Math.max(0, ((value - moe) / extent) * 100);
          const whiskerRight = value === null ? 0 : Math.min(100, ((value + moe) / extent) * 100);
          return (
            <div key={row.label}>
              <div className="bar-top">
                <span>{row.label}</span>
                <b>
                  {formatValue(row.estimate)}
                  {value !== null ? <span className="sub"> {formatMoe(row.estimate)}</span> : null}
                </b>
              </div>
              <div
                className="track"
                role="img"
                aria-label={`${row.label}: ${formatValue(row.estimate)}, ${formatMoe(row.estimate)}`}
              >
                {value !== null ? <div className={`stem tone-${row.tone}`} style={{ width: `${width}%` }} /> : null}
                {value !== null ? <div className={`marker tone-${row.tone}`} style={{ left: `${width}%` }} /> : null}
                {value !== null && row.estimate.moe !== null ? (
                  <div className="whisker" style={{ left: `${whiskerLeft}%`, width: `${Math.max(0, whiskerRight - whiskerLeft)}%` }} />
                ) : null}
              </div>
              {row.estimate.caution ? <span className="caution-chip">Wide margin of error</span> : null}
              {value === null ? <p className="missing">Not available. {row.estimate.unavailable}</p> : null}
            </div>
          );
        })}
      </div>
      <p className="sources-label kicker">Where the numbers come from</p>
      {rows.map((row) => (
        <SourceLine key={row.label} label={row.label} estimate={row.estimate} />
      ))}
    </figure>
  );
}

export function RankBars({
  caption,
  items,
  reference,
}: {
  caption: string;
  items: { label: string; href: string; estimate: Estimate }[];
  reference?: { label: string; value: number };
}) {
  const extent = domain([
    ...(reference ? [reference.value] : []),
    ...items.flatMap((item) => (item.estimate.value === null ? [] : [item.estimate.value + (item.estimate.moe ?? 0)])),
  ]);
  const refLeft = reference ? Math.min(100, (reference.value / extent) * 100) : null;

  return (
    <figure>
      <figcaption className="kicker">{caption}</figcaption>
      <div className="bars">
        {items.map((item) => {
          const value = item.estimate.value;
          const width = value === null ? 0 : Math.max(0, Math.min(100, (value / extent) * 100));
          return (
            <div key={item.href}>
              <div className="bar-top">
                <Link to={item.href}>{item.label}</Link>
                <b>
                  {formatValue(item.estimate)} <span className="sub">{formatMoe(item.estimate)}</span>
                </b>
              </div>
              <div className="track" role="img" aria-label={`${item.label}: ${formatValue(item.estimate)}`}>
                {value !== null ? <div className="stem tone-city-black" style={{ width: `${width}%` }} /> : null}
                {value !== null ? <div className="marker tone-city-black" style={{ left: `${width}%` }} /> : null}
                {refLeft !== null ? (
                  <div className="whisker" style={{ left: `${refLeft}%`, width: "0" }} title={reference?.label} />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      {reference ? <p className="fine">The tick marks the United States figure: {reference.label}.</p> : null}
      <p className="sources-label kicker">Where the numbers come from</p>
      {items.map((item) => (
        <SourceLine key={item.href} label={item.label} estimate={item.estimate} />
      ))}
    </figure>
  );
}

export type PlotPoint = {
  id: string;
  name: string;
  x: number;
  y: number;
  group: "steadier" | "harder" | "pilot" | "other";
};

const PLOT_COLOR: Record<PlotPoint["group"], string> = {
  other: "#CBD5E1",
  steadier: "#3B82F6",
  harder: "#F43F5E",
  pilot: "#0F172A",
};

export function IncomeRentPlot({ points }: { points: PlotPoint[] }) {
  if (points.length < 3) return <p>Not enough reliable cities to draw this chart.</p>;
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const padX = (maxX - minX) * 0.08 || 1;
  const padY = (maxY - minY) * 0.12 || 0.02;
  const x0 = minX - padX;
  const x1 = maxX + padX;
  const y0 = Math.max(0, minY - padY);
  const y1 = maxY + padY;
  const width = 360;
  const height = 250;
  const left = 46;
  const right = 12;
  const top = 12;
  const bottom = 36;
  const sx = (value: number) => left + ((value - x0) / (x1 - x0)) * (width - left - right);
  const sy = (value: number) => top + (1 - (value - y0) / (y1 - y0)) * (height - top - bottom);

  return (
    <figure>
      <figcaption className="kicker">Income and rent burden</figcaption>
      <svg className="scatter" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Black median household income compared with the share of Black renters paying over 30 percent of income.">
        <line x1={left} y1={top} x2={left} y2={height - bottom} stroke="#E0D3C3" />
        <line x1={left} y1={height - bottom} x2={width - right} y2={height - bottom} stroke="#E0D3C3" />
        <text x={left} y={height - 8} fontSize="11">
          Higher Black household income →
        </text>
        <text x="14" y={top + 70} fontSize="11" transform={`rotate(-90 14 ${top + 70})`}>
          Higher rent burden →
        </text>
        {points.map((point) => (
          <circle
            key={point.id}
            cx={sx(point.x)}
            cy={sy(point.y)}
            r={point.group === "other" ? 4 : 6}
            fill={PLOT_COLOR[point.group]}
            stroke={point.group === "pilot" ? "#F59E0B" : "transparent"}
            strokeWidth="3"
          >
            <title>
              {point.name}: income {Math.round(point.x)}, rent burden {(point.y * 100).toFixed(1)}%
            </title>
          </circle>
        ))}
      </svg>
      <ul className="legend">
        <li><i className="swatch" style={{ background: PLOT_COLOR.steadier }} /> Steadier score</li>
        <li><i className="swatch" style={{ background: PLOT_COLOR.harder }} /> Harder score</li>
        <li><i className="swatch" style={{ background: PLOT_COLOR.pilot }} /> Newark</li>
        <li><i className="swatch" style={{ background: PLOT_COLOR.other }} /> Other cities in the set</li>
      </ul>
      <p className="fine">Each dot is a city with a reliable estimate for both measures. Dollars and percentages are on the city pages, with margins of error.</p>
    </figure>
  );
}
