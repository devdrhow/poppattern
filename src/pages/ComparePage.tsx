import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DotLoader } from "../components/DotMotif";
import { SourceLine } from "../components/SourceLine";
import { cities, getCity, nation, pilotCity } from "../lib/data";
import { formatDollars, formatIndex, formatPercent, parseSalary } from "../lib/format";
import { equivalentSalary, nationalPurchasingPower, rentCheck } from "../lib/paycheck";
import { rankPeers } from "../lib/peers";
import { usePageTitle } from "../lib/title";
import type { CityRecord } from "../types";

export function ComparePage() {
  usePageTitle("Same paycheck");
  const [params, setParams] = useSearchParams();
  const pilot = pilotCity();
  const fallbackTo = pilot ? rankPeers(pilot, cities)[0]?.city.id : cities[1]?.id;
  const from = getCity(params.get("from") ?? undefined) ?? pilot ?? cities[0];
  const to = getCity(params.get("to") ?? undefined) ?? getCity(fallbackTo) ?? cities[1] ?? from;
  const [salaryText, setSalaryText] = useState("");
  const salary = parseSalary(salaryText);
  const ordered = useMemo(
    () => [...cities].sort((a, b) => a.state.localeCompare(b.state) || a.name.localeCompare(b.name)),
    [],
  );

  function setCity(which: "from" | "to", id: string) {
    const next = new URLSearchParams(params);
    next.set(which, id);
    if (which === "from" && !next.get("to") && to) next.set("to", to.id);
    if (which === "to" && !next.get("from") && from) next.set("from", from.id);
    setParams(next, { replace: true });
  }

  return (
    <div className="wrap">
      <p className="kicker">Money and place</p>
      <h1 className="page-title">Same paycheck. Different city.</h1>
      <p className="lede">
        Type a yearly amount before taxes. The price comparison uses the metro-area price index. The rent check uses each
        city’s median rent. Your number stays on this screen and is not saved.
      </p>
      <div className="field">
        <label htmlFor="salary">Yearly pay, before taxes</label>
        <input
          id="salary"
          inputMode="decimal"
          autoComplete="off"
          placeholder="Type an amount"
          value={salaryText}
          onChange={(event) => setSalaryText(event.target.value)}
        />
        {salaryText && salary === null ? <p className="hint">Use a number greater than zero. Commas and a dollar sign are fine.</p> : null}
      </div>
      <div className="pair">
        <CityField id="city-a" label="City A" value={from?.id ?? ""} cities={ordered} onChange={(id) => setCity("from", id)} />
        <CityField id="city-b" label="City B" value={to?.id ?? ""} cities={ordered} onChange={(id) => setCity("to", id)} />
      </div>
      {from && to ? <Results salary={salary} from={from} to={to} /> : null}
    </div>
  );
}

function CityField({
  id,
  label,
  value,
  cities: options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  cities: CityRecord[];
  onChange: (id: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="city-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((city) => (
          <option key={city.id} value={city.id}>
            {city.name}, {city.state}
          </option>
        ))}
      </select>
    </div>
  );
}

function Results({ salary, from, to }: { salary: number | null; from: CityRecord; to: CityRecord }) {
  const sameMetro = from.rpp.geographyCode && from.rpp.geographyCode === to.rpp.geographyCode;
  return (
    <section className="card" aria-live="polite">
      <h2>
        {from.name} and {to.name}
      </h2>
      {sameMetro ? (
        <div className="callout">
          <p>
            These cities are in the same metro area, {from.rpp.geographyName}. BEA gives them the same price index,{" "}
            {from.rpp.allItems !== null ? formatIndex(from.rpp.allItems) : "which was not published"}. The rent check
            below is where the cities can differ, because median rent is measured inside the city limits.
          </p>
        </div>
      ) : null}
      {salary === null ? (
        <DotLoader label="Type a yearly paycheck to see the comparison." />
      ) : (
        <>
          <div className="result-grid">
            <PowerCard salary={salary} city={from} />
            <PowerCard salary={salary} city={to} />
          </div>
          {from.rpp.allItems !== null && to.rpp.allItems !== null ? (
            <div className="callout">
              <p>
                A paycheck of {formatDollars(salary)} in {from.name} buys about as much as{" "}
                <strong>{formatDollars(equivalentSalary(salary, from.rpp.allItems, to.rpp.allItems))}</strong> would in{" "}
                {to.name}, using all-items metro price indexes.
              </p>
              <p className="fine">
                Calculated as paycheck × ({to.name} index {formatIndex(to.rpp.allItems)} ÷ {from.name} index{" "}
                {formatIndex(from.rpp.allItems)}). This is not a Census estimate and has no margin of error of its own.
                BEA does not publish a margin of error for the index.
              </p>
            </div>
          ) : (
            <p>A price-index comparison is unavailable because one of these metros is missing from the BEA file.</p>
          )}
          <h3>If you paid the city’s median rent</h3>
          <div className="result-grid">
            <RentCard salary={salary} city={from} />
            <RentCard salary={salary} city={to} />
          </div>
          <p className="fine">
            Median rent is what a typical renter already pays in that city, not a prediction of your rent. It is not
            limited to Black renters. Taxes, childcare, and debt are not subtracted.
          </p>
        </>
      )}
      <h3>Where these price numbers come from</h3>
      <IndexNote city={from} />
      <IndexNote city={to} />
      <p className="fine">
        United States all-items index {nation.rpp.allItems !== null ? formatIndex(nation.rpp.allItems) : "unavailable"},{" "}
        {nation.rpp.year ?? "year not published"}. {nation.rpp.source}.
      </p>
      <p>
        <Link to={`/city/${from.id}`}>Open {from.name}</Link>
        {" · "}
        <Link to={`/city/${to.id}`}>Open {to.name}</Link>
      </p>
    </section>
  );
}

function PowerCard({ salary, city }: { salary: number; city: CityRecord }) {
  if (city.rpp.allItems === null || nation.rpp.allItems === null) {
    return (
      <div className="result-card">
        <span className="sub">{city.name}</span>
        <strong>Price index unavailable</strong>
      </div>
    );
  }
  const power = nationalPurchasingPower(salary, city.rpp.allItems, nation.rpp.allItems);
  return (
    <div className="result-card">
      <span className="sub">{city.name} buying power, U.S. prices</span>
      <strong>{formatDollars(power)}</strong>
      <p className="sub">
        Metro index {formatIndex(city.rpp.allItems)} · {city.rpp.geographyName}
      </p>
    </div>
  );
}

function RentCard({ salary, city }: { salary: number; city: CityRecord }) {
  if (city.medianRentAll.value === null) {
    return (
      <div className="result-card">
        <span className="sub">{city.name} median rent</span>
        <strong>Not available</strong>
        <SourceLine estimate={city.medianRentAll} />
      </div>
    );
  }
  const check = rentCheck(salary, city.medianRentAll.value, city.medianRentAll.moe);
  return (
    <div className="result-card">
      <span className="sub">{city.name} median rent</span>
      <strong>{formatPercent(check.share)} of this pay</strong>
      <p className="sub">
        {formatDollars(check.annualRent)} a year
        {check.annualRentMoe !== null ? ` (±${formatDollars(check.annualRentMoe)})` : ""}. About {formatDollars(check.left)}{" "}
        left before taxes
        {check.leftMoe !== null ? ` (±${formatDollars(check.leftMoe)})` : ""}.
      </p>
      {check.shareMoe !== null ? (
        <p className="sub">Margin of error on that share: ±{(check.shareMoe * 100).toFixed(1)} percentage points.</p>
      ) : null}
      {city.medianRentAll.caution ? <span className="caution-chip">Wide margin of error on the rent</span> : null}
      <SourceLine estimate={city.medianRentAll} />
    </div>
  );
}

function IndexNote({ city }: { city: CityRecord }) {
  return (
    <p className="source">
      {city.name}: all items {city.rpp.allItems !== null ? formatIndex(city.rpp.allItems) : "not available"}, housing{" "}
      {city.rpp.housing !== null ? formatIndex(city.rpp.housing) : "not available"}. {city.rpp.geographyName ?? "Metro not matched"}.{" "}
      {city.rpp.year ?? "Year not published"}. {city.rpp.note} {city.rpp.source}.{" "}
      <a href={city.rpp.file}>BEA file</a>. Margin of error: not published by BEA for this index.
    </p>
  );
}
