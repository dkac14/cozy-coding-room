export const CONTRIBUTION_WEIGHTS = Object.freeze({
  commits: 1.0,
  issues: 1.5,
  prs: 2.0,
  reviews: 2.0,
  restricted: 1.0,
  generic: 1.0,
});

/**
 * Normalizes one day of GitHub contributions.
 *
 * `contributionCalendar.totalContributions` is GitHub's deduplicated count of
 * unique contributions. The per-type counters can occasionally add up to more
 * (or fewer) than that number, so we rescale the typed counts to never count a
 * contribution twice and assign any leftover units to a generic weight-1 type.
 */
export function normalizeDay(raw = {}) {
  const total = nonNegative(raw.totalContributions);
  const counts = {
    commits: nonNegative(raw.commits),
    issues: nonNegative(raw.issues),
    prs: nonNegative(raw.prs),
    reviews: nonNegative(raw.reviews),
    restricted: nonNegative(raw.restricted),
  };
  const typedSum = counts.commits + counts.issues + counts.prs + counts.reviews + counts.restricted;

  if (total === 0 || typedSum === 0) {
    // No unique contributions counted by GitHub: nothing is scored, even if a
    // verbose breakdown arrived (e.g. private counters without calendar data).
    return {
      date: raw.date ?? null,
      total,
      counts: typedSum > 0 && total > 0 ? counts : { commits: 0, issues: 0, prs: 0, reviews: 0, restricted: 0 },
      generic: total,
      weighted: 0,
      scaled: typedSum > total && total > 0,
    };
  }

  if (typedSum > total) {
    const factor = total / typedSum;
    const normalized = Object.fromEntries(Object.entries(counts).map(([key, value]) => [key, value * factor]));
    const weighted = Object.entries(normalized).reduce((sum, [key, value]) => sum + value * CONTRIBUTION_WEIGHTS[key], 0);
    return {
      date: raw.date ?? null,
      total,
      counts: normalized,
      generic: 0,
      weighted,
      scaled: true,
    };
  }

  const weightedTyped = Object.entries(counts).reduce((sum, [key, value]) => sum + value * CONTRIBUTION_WEIGHTS[key], 0);
  const generic = total - typedSum;
  return {
    date: raw.date ?? null,
    total,
    counts,
    generic,
    weighted: weightedTyped + generic * CONTRIBUTION_WEIGHTS.generic,
    scaled: false,
  };
}

function nonNegative(value) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
