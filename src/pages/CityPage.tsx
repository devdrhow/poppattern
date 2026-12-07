import { Link, useParams } from "react-router-dom";
import { CompareBars } from "../components/Charts";
import { DotDivider, ShareWaffle } from "../components/DotMotif";
import { SourceLine } from "../components/SourceLine";
import { getCity, nation, cities } from "../lib/data";
import { formatMoe, formatPercent, formatValue } from "../lib/format";
import { rankPeers } from "../lib/peers";
import { usePageTitle } from "../lib/title";
import type { Estimate } from "../types";

export function CityPage() {
  const { id } = useParams();
  const city = getCity(id);
  usePageTitle(city ? `${city.name}, ${city.state}` : "City");
  if (!city) {
    return (
      <div className="wrap">
        <h1 className="page-title">We don’t have that city yet</h1>
        <Link to="/">Try another city</Link>
      </div>
    );
  }
  const peers = rankPeers(city, cities);

  return (
    <div className="wrap">
      <p className="kicker">{city.stateName}</p>
      <h1 className="page-title">
        {city.name}, {city.state}
      </h1>
      <p className="lede">
        {city.blackPopulation.value !== null && city.population.value !== null
          ? `About ${formatValue(city.blackPopulation)} of ${formatValue(city.population)} residents are Black alone${
              city.blackShare.value !== null ? ` — ${formatPercent(city.blackShare.value)}` : ""
            }. `
          : "Population figures are incomplete for this place. "}
        These are {city.population.year} averages for {city.censusName}, inside the city limits.
      </p>
      <ShareWaffle share={city.blackShare.value} label={`Black alone share of ${city.name}`} />
      <nav className="section-nav" aria-label="On this page">
        <a href="#income">Income</a>
        <a href="#housing">Housing</a>
        <a href="#family">Family</a>
        <a href="#education">Education</a>
        <a href="#peers">Similar places</a>
      </nav>
      <p className="fine">
        The colored dot sits on the estimate. The thin line is the margin of error. Coral is Black households here, sky blue is everyone here, lavender is Black households in the United States, and yellow is everyone in the United States.
      </p>

      <section className="card" id="income">
        <h2>Income</h2>
        <p>Median means half of households are above this and half are below. It is not a paycheck, and it is not the average. Dollars are Census 2024 inflation-adjusted dollars.</p>
        <CompareBars
          caption="Median household income"
          rows={[
            { label: "Black households, this city", estimate: city.medianIncomeBlack, tone: "city-black" },
            { label: "All households, this city", estimate: city.medianIncomeAll, tone: "city-all" },
            { label: "Black households, United States", estimate: nation.medianIncomeBlack, tone: "us-black" },
            { label: "All households, United States", estimate: nation.medianIncomeAll, tone: "us-all" },
          ]}
        />
      </section>

      <section className="card" id="housing">
        <h2>Housing</h2>
        <p>Home value is for owners. Rent is the city’s median for all renters — the detailed tables do not publish a Black median rent. Rent burden is the share of renters paying over 30% of household income.</p>
        <CompareBars
          caption="Median home value, owners"
          rows={[
            { label: "Black homeowners, this city", estimate: city.medianHomeValueBlack, tone: "city-black" },
            { label: "All homeowners, this city", estimate: city.medianHomeValueAll, tone: "city-all" },
            { label: "Black homeowners, United States", estimate: nation.medianHomeValueBlack, tone: "us-black" },
            { label: "All homeowners, United States", estimate: nation.medianHomeValueAll, tone: "us-all" },
          ]}
        />
        <CompareBars
          caption="Median gross rent, all renters"
          rows={[
            { label: "This city", estimate: city.medianRentAll, tone: "city-all" },
            { label: "United States", estimate: nation.medianRentAll, tone: "us-all" },
          ]}
        />
        <p className="missing">{city.medianRentBlack.unavailable}</p>
        <CompareBars
          caption="Homeownership"
          rows={[
            { label: "Black households, this city", estimate: city.homeownershipBlack, tone: "city-black" },
            { label: "All households, this city", estimate: city.homeownershipAll, tone: "city-all" },
            { label: "Black households, United States", estimate: nation.homeownershipBlack, tone: "us-black" },
            { label: "All households, United States", estimate: nation.homeownershipAll, tone: "us-all" },
          ]}
        />
        <CompareBars
          caption="Renters paying over 30% of income"
          rows={compareRows("Black renters", city.rentBurdenBlack, city.rentBurdenAll, nation.rentBurdenBlack, nation.rentBurdenAll)}
        />
        <p>
          Among Black renters here, {formatValue(city.severeRentBurdenBlack)} pay more than half their income (
          {formatMoe(city.severeRentBurdenBlack)}). Among Black renters in the United States, it is{" "}
          {formatValue(nation.severeRentBurdenBlack)} ({formatMoe(nation.severeRentBurdenBlack)}).
        </p>
        <SourceLine label="Black renters paying over half, this city" estimate={city.severeRentBurdenBlack} />
        <SourceLine label="Black renters paying over half, United States" estimate={nation.severeRentBurdenBlack} />
      </section>

      <section className="card" id="family">
        <h2>Family life</h2>
        <p>
          These counts are families — people related by birth, marriage, or adoption — not every household. “No spouse in
          the home” is the Census category closest to a single parent. An unmarried partner can still live there.
        </p>
        <CompareBars
          caption="Families with related children under 18"
          rows={compareRows(
            "Black families",
            city.familiesWithChildrenBlack,
            city.familiesWithChildrenAll,
            nation.familiesWithChildrenBlack,
            nation.familiesWithChildrenAll,
          )}
        />
        <CompareBars
          caption="Of those families, no spouse in the home"
          rows={compareRows(
            "Black families with children",
            city.noSpouseWithChildrenBlack,
            city.noSpouseWithChildrenAll,
            nation.noSpouseWithChildrenBlack,
            nation.noSpouseWithChildrenAll,
          )}
        />
        <CompareBars
          caption="Children under 18 in poverty"
          rows={compareRows("Black children", city.childPovertyBlack, city.childPovertyAll, nation.childPovertyBlack, nation.childPovertyAll)}
        />
      </section>

      <section className="card" id="education">
        <h2>Education</h2>
        <p>Adults age 25 and over with a bachelor’s degree or higher.</p>
        <CompareBars
          caption="Bachelor's degree or higher"
          rows={compareRows("Black adults 25+", city.bachelorsBlack, city.bachelorsAll, nation.bachelorsBlack, nation.bachelorsAll)}
        />
      </section>

      <section className="card" id="peers">
        <DotDivider />
        <h2>Cities that feel similar</h2>
        <p>Similar in size, Black share, income, homeownership, rent burden, and child poverty. Land area is not used. Wide margins of error are left out of the match.</p>
        <div className="stack">
          {peers.length === 0 ? <p>Not enough reliable estimates to suggest a peer.</p> : null}
          {peers.map((peer) => (
            <Link key={peer.city.id} className="peer-link" to={`/city/${peer.city.id}`}>
              <span>
                {peer.city.name}, {peer.city.state}
                <small>{peer.reason}</small>
              </span>
              <span className="chev" aria-hidden="true">›</span>
            </Link>
          ))}
        </div>
        <div className="actions">
          <Link className="button" to={`/compare?from=${city.id}${peers[0] ? `&to=${peers[0].city.id}` : ""}`}>
            See what a paycheck does
          </Link>
        </div>
      </section>
    </div>
  );
}

function compareRows(noun: string, cityBlack: Estimate, cityAll: Estimate, usBlack: Estimate, usAll: Estimate) {
  const allNoun = noun.replace(/^Black /, "All ");
  return [
    { label: `${noun}, this city`, estimate: cityBlack, tone: "city-black" as const },
    { label: `${allNoun}, this city`, estimate: cityAll, tone: "city-all" as const },
    { label: `${noun}, United States`, estimate: usBlack, tone: "us-black" as const },
    { label: `${allNoun}, United States`, estimate: usAll, tone: "us-all" as const },
  ];
}
