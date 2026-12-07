import { Link } from "react-router-dom";
import { Feedback } from "../components/Feedback";
import { IncomeRentPlot, RankBars, type PlotPoint } from "../components/Charts";
import { cities, nation, pilotCity } from "../lib/data";
import { formatValue } from "../lib/format";
import { MIN_BLACK_POP_FOR_STORY, MIN_STORY_METRICS, RELATIVE_MOE_CAUTION } from "../lib/stats";
import { STORY_METRICS, storySelection, type ScoredCity } from "../lib/story";
import { usePageTitle } from "../lib/title";

export function StoryPage() {
  usePageTitle("Story");
  const story = storySelection(cities);
  const pilot = pilotCity();
  const pilotRank = pilot ? story.ranked.findIndex((row) => row.city.id === pilot.id) : -1;
  const points = plotPoints(story.ranked, story.steadier, story.harder, pilot?.id);

  return (
    <div className="wrap">
      <p className="kicker">A story from the numbers</p>
      <h1 className="page-title">Where the numbers look steadier</h1>
      <p className="lede">
        Five cities where income, homeownership, rent, child poverty, and college attainment look stronger for Black
        households — and five where those same Census estimates look harder. This is a reading of the cities in this app,
        not a verdict on where a family should live.
      </p>

      <section className="card">
        <h2>How the score works</h2>
        <p>
          A city is included when at least {MIN_BLACK_POP_FOR_STORY.toLocaleString("en-US")} residents are Black alone and
          at least {MIN_STORY_METRICS} of the five measures have a margin of error no larger than{" "}
          {Math.round(RELATIVE_MOE_CAUTION * 100)}% of the estimate. {story.eligibleCount} cities qualify. {story.excluded}{" "}
          are left out.
        </p>
        <p>
          Each measure is turned into a percentile inside that group. Higher income, homeownership, and college attainment
          raise the score. Higher rent burden and child poverty lower it. The score is the average of those percentiles,
          from 0 to 100. It is not a Census product, and it has no margin of error of its own. The estimates under it do.
        </p>
      </section>

      <section className="card">
        <h2>Steadier on these five measures</h2>
        <ol className="stack">
          {story.steadier.map((row, index) => (
            <li key={row.city.id} className="story-rank">
              <Link to={`/city/${row.city.id}`}>
                {index + 1}. {row.city.name}, {row.city.state}
              </Link>
              <span className="score">{Math.round(row.score)}</span>
            </li>
          ))}
        </ol>
        <RankBars
          caption="Black median household income"
          reference={
            nation.medianIncomeBlack.value !== null
              ? { label: `United States, Black households ${formatValue(nation.medianIncomeBlack)}`, value: nation.medianIncomeBlack.value }
              : undefined
          }
          items={story.steadier.map((row) => ({
            label: `${row.city.name}, ${row.city.state}`,
            href: `/city/${row.city.id}`,
            estimate: row.city.medianIncomeBlack,
          }))}
        />
        {story.steadier[0] ? <ScoreParts row={story.steadier[0]} /> : null}
      </section>

      {story.harder.length > 0 ? (
        <section className="card">
          <h2>Where these measures look harder</h2>
          <p>
            A lower score means the published estimates look harder on income, housing costs, child poverty, or college
            attainment. It does not measure culture, safety, schools, or whether a family would thrive there.
          </p>
          <ol className="stack">
            {story.harder.map((row) => (
              <li key={row.city.id} className="story-rank">
                <Link to={`/city/${row.city.id}`}>
                  {row.city.name}, {row.city.state}
                </Link>
                <span className="score">{Math.round(row.score)}</span>
              </li>
            ))}
          </ol>
          <RankBars
            caption="Black children under 18 in poverty"
            reference={
              nation.childPovertyBlack.value !== null
                ? { label: `United States ${formatValue(nation.childPovertyBlack)}`, value: nation.childPovertyBlack.value }
                : undefined
            }
            items={story.harder.map((row) => ({
              label: `${row.city.name}, ${row.city.state}`,
              href: `/city/${row.city.id}`,
              estimate: row.city.childPovertyBlack,
            }))}
          />
        </section>
      ) : null}

      <section className="card">
        <h2>Income against rent burden</h2>
        <IncomeRentPlot points={points} />
        <table className="numbers">
          <thead>
            <tr>
              <th>City</th>
              <th>Black median income</th>
              <th>Black rent burden</th>
            </tr>
          </thead>
          <tbody>
            {points
              .filter((point) => point.group !== "other")
              .map((point) => {
                const city = cities.find((item) => item.id === point.id);
                if (!city) return null;
                return (
                  <tr key={point.id}>
                    <td>
                      <Link to={`/city/${city.id}`}>
                        {city.name}, {city.state}
                      </Link>
                    </td>
                    <td>{formatValue(city.medianIncomeBlack)}</td>
                    <td>{formatValue(city.rentBurdenBlack)}</td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </section>

      {pilot && pilotRank >= 0 ? (
        <section className="card">
          <h2>Newark in this set</h2>
          <p>
            {pilot.name} ranks {pilotRank + 1} of {story.ranked.length} on this score. Black median household income is{" "}
            {formatValue(pilot.medianIncomeBlack)}, compared with {formatValue(nation.medianIncomeBlack)} for Black
            households nationwide. Black homeownership is {formatValue(pilot.homeownershipBlack)}, and{" "}
            {formatValue(pilot.rentBurdenBlack)} of Black renters pay over 30% of income.
          </p>
          <Link to={`/city/${pilot.id}`}>See Newark’s full profile</Link>
        </section>
      ) : (
        <section className="card">
          <h2>Newark in this set</h2>
          <p>Newark does not have enough reliable estimates to join this ranking.</p>
        </section>
      )}

      <section className="card">
        <h2>What the five measures are</h2>
        <ul>
          {STORY_METRICS.map((metric) => (
            <li key={metric.key}>
              {metric.label}
              {metric.higherIsBetter ? " (higher raises the score)" : " (higher lowers the score)"}
            </li>
          ))}
        </ul>
        <p>
          <Link to="/methods#score">The full method</Link>
        </p>
      </section>

      <Feedback />
    </div>
  );
}

function ScoreParts({ row }: { row: ScoredCity }) {
  return (
    <>
      <h3>
        Why {row.city.name} leads on this score
      </h3>
      <ul>
        {STORY_METRICS.map((metric) => {
          const part = row.parts[metric.key];
          const estimate = row.city[metric.key];
          return (
            <li key={metric.key}>
              {metric.label}: {formatValue(estimate)}
              {part === undefined ? " (left out of the score)" : ` · percentile ${Math.round(part)}`}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function plotPoints(
  ranked: ScoredCity[],
  steadier: ScoredCity[],
  harder: ScoredCity[],
  pilotId: string | undefined,
): PlotPoint[] {
  const steadierIds = new Set(steadier.map((row) => row.city.id));
  const harderIds = new Set(harder.map((row) => row.city.id));
  const points: PlotPoint[] = [];
  for (const row of ranked) {
    const income = row.city.medianIncomeBlack;
    const burden = row.city.rentBurdenBlack;
    if (income.value === null || income.caution || burden.value === null || burden.caution) continue;
    const group = row.city.id === pilotId ? "pilot" : steadierIds.has(row.city.id) ? "steadier" : harderIds.has(row.city.id) ? "harder" : "other";
    points.push({ id: row.city.id, name: `${row.city.name}, ${row.city.state}`, x: income.value, y: burden.value, group });
  }
  return points;
}
