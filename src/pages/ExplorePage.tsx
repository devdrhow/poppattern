import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DotDivider } from "../components/DotMotif";
import { HeroBubbles, LogoMark } from "../components/LogoMark";
import { APP_NAME, APP_TAGLINE } from "../config";
import { cities, nation, pilotCity } from "../lib/data";
import { formatPercent, formatValue } from "../lib/format";
import { rankPeers } from "../lib/peers";
import { storySelection } from "../lib/story";
import { usePageTitle } from "../lib/title";
import type { CityRecord } from "../types";

function placeLabel(city: CityRecord): string {
  return `${city.name}, ${city.state}`;
}

export function ExplorePage() {
  usePageTitle();
  const [query, setQuery] = useState("");
  const pilot = pilotCity();
  const needle = query.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!needle) return cities;
    return cities.filter((city) => `${city.name} ${city.state} ${city.stateName}`.toLowerCase().includes(needle));
  }, [needle]);
  const peers = pilot ? rankPeers(pilot, cities) : [];
  const story = storySelection(cities);
  const grouped = useMemo(() => {
    const groups = new Map<string, CityRecord[]>();
    for (const city of matches) {
      const list = groups.get(city.stateName) ?? [];
      list.push(city);
      groups.set(city.stateName, list);
    }
    return [...groups.entries()];
  }, [matches]);

  return (
    <>
      <header className="mast">
        <HeroBubbles />
        <div className="wrap brand-stack">
          <LogoMark size={96} />
          <h1>{APP_NAME}</h1>
          <p className="tagline">{APP_TAGLINE}</p>
        </div>
      </header>
      <div className="wrap">
        <div className="search">
          <label htmlFor="city-search">Find a city</label>
          <input
            id="city-search"
            type="search"
            inputMode="search"
            autoComplete="off"
            placeholder="Newark, Atlanta, your state…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <p className="hint">{cities.length} cities with sizable Black communities. Figures are Census places, not whole metro areas.</p>

        {pilot && !needle ? (
          <article className="card">
            <p className="kicker">Around {pilot.name}</p>
            <h2>{placeLabel(pilot)}</h2>
            <p className="lead">
              About {formatValue(pilot.blackPopulation)} of {formatValue(pilot.population)} residents are Black alone
              {pilot.blackShare.value !== null ? ` — ${formatPercent(pilot.blackShare.value)}` : ""}.
            </p>
            <div className="stats">
              <div className="pilot-stat">
                <span className="sub">Black median income</span>
                <strong>{formatValue(pilot.medianIncomeBlack)}</strong>
                <p className="sub">U.S. Black households: {formatValue(nation.medianIncomeBlack)}</p>
              </div>
              <div className="pilot-stat">
                <span className="sub">Black homeownership</span>
                <strong>{formatValue(pilot.homeownershipBlack)}</strong>
                <p className="sub">U.S. Black households: {formatValue(nation.homeownershipBlack)}</p>
              </div>
              <div className="pilot-stat">
                <span className="sub">Black renters over 30% of income</span>
                <strong>{formatValue(pilot.rentBurdenBlack)}</strong>
                <p className="sub">U.S. Black renters: {formatValue(nation.rentBurdenBlack)}</p>
              </div>
            </div>
            <div className="actions">
              <Link className="button" to={`/city/${pilot.id}`}>
                See the city stats
              </Link>
              <Link className="button-quiet" to={`/compare?from=${pilot.id}`}>
                See what a paycheck does
              </Link>
            </div>
          </article>
        ) : null}

        {pilot && !needle ? (
          <section>
            <DotDivider />
            <h2>Cities that feel similar</h2>
            <p className="fine">Matched on population, Black share, income, homeownership, rent burden, and child poverty. Not land area.</p>
            <div className="stack">
              {peers.map((peer) => (
                <Link key={peer.city.id} className="peer-link" to={`/city/${peer.city.id}`}>
                  <span>
                    {placeLabel(peer.city)}
                    <small>{peer.reason}</small>
                  </span>
                  <span className="chev" aria-hidden="true">›</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {!needle && story.steadier[0] ? (
          <article className="card">
            <p className="kicker">A story from the numbers</p>
            <h2>Where the numbers look steadier</h2>
            <p>
              Among {story.eligibleCount} cities with reliable estimates, {story.steadier[0].city.name} is at the top of a
              simple score built from income, homeownership, rent burden, child poverty, and college attainment.
            </p>
            <Link to="/story">Show me this story</Link>
          </article>
        ) : null}

        <section>
          <h2>{needle ? "Cities that match" : "Try another city"}</h2>
          {matches.length === 0 ? <p>No city matched. Try another name.</p> : null}
          {needle
            ? matches.map((city) => (
                <Link key={city.id} className="city-link" to={`/city/${city.id}`}>
                  <span>
                    {placeLabel(city)}
                    <small>
                      {city.blackShare.value !== null ? `${formatPercent(city.blackShare.value)} Black alone` : "Share isn’t available"}
                    </small>
                  </span>
                  <span className="chev" aria-hidden="true">›</span>
                </Link>
              ))
            : grouped.map(([stateName, group]) => (
                <details key={stateName} className="state-group" open={stateName === "New Jersey"}>
                  <summary>
                    {stateName} ({group.length})
                  </summary>
                  {group.map((city) => (
                    <Link key={city.id} className="city-link" to={`/city/${city.id}`}>
                      <span>
                        {city.name}
                        <small>
                          {city.blackShare.value !== null ? `${formatPercent(city.blackShare.value)} Black alone` : "Share isn’t available"}
                        </small>
                      </span>
                      <span className="chev" aria-hidden="true">›</span>
                    </Link>
                  ))}
                </details>
              ))}
        </section>
      </div>
    </>
  );
}
