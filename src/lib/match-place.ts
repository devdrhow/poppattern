export type PlaceCandidate = {
  name: string;
  geoId: string;
  sumlevel: string;
  stateFips: string;
  placeFips: string;
};

function stemOf(censusName: string): string {
  return censusName.split(",")[0]?.trim().toLowerCase() ?? "";
}

/** Match a city key to a Census place name without grabbing a longer place that only shares a prefix. */
export function nameMatchesKey(censusName: string, key: string): boolean {
  const stem = stemOf(censusName);
  const wanted = key.toLowerCase();
  if (stem === wanted) return true;
  if (stem.startsWith(`${wanted} city`)) return true;
  if (stem.startsWith(`${wanted}-`)) return true;
  if (stem.startsWith(`${wanted}/`)) return true;
  if (stem.startsWith(`${wanted} consolidated`)) return true;
  if (stem.startsWith(`${wanted} metropolitan`)) return true;
  if (stem.startsWith(`${wanted} metro`)) return true;
  return false;
}

function kindRank(censusName: string): number {
  const name = censusName.toLowerCase();
  if (name.includes("(balance)")) return 0;
  if (name.includes(" city,") || name.includes(" city (")) return 1;
  if (
    name.includes("consolidated government") ||
    name.includes("metropolitan government") ||
    name.includes("metro government")
  ) {
    return 2;
  }
  return 9;
}

export function matchPlace(key: string, stateFips: string, candidates: PlaceCandidate[]): PlaceCandidate {
  const hits = candidates.filter(
    (candidate) => candidate.stateFips === stateFips && nameMatchesKey(candidate.name, key),
  );
  if (hits.length === 0) {
    const nearby = candidates
      .filter((candidate) => candidate.stateFips === stateFips && candidate.name.toLowerCase().includes(key.toLowerCase()))
      .slice(0, 8)
      .map((candidate) => candidate.name);
    throw new Error(`No Census place match for ${key} in state ${stateFips}. Nearby: ${nearby.join(" | ") || "none"}`);
  }
  const ranked = [...hits].sort((a, b) => kindRank(a.name) - kindRank(b.name) || a.geoId.localeCompare(b.geoId));
  const best = ranked[0];
  if (!best || kindRank(best.name) > 2) {
    throw new Error(`Refusing a non-city match for ${key}: ${ranked.map((hit) => hit.name).join(" | ")}`);
  }
  return best;
}
