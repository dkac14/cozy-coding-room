import { STATE_META } from './score.js';

export const DEFAULT_THRESHOLDS = Object.freeze({ casual: 2, focus: 8 });

/**
 * 0 Resting: no contributions today.
 * 1 Casual Coding: 0 < score < casual threshold.
 * 2 Focus Mode: casual <= score < focus threshold.
 * 3 Deep Coding: score >= focus threshold.
 */
export function classifyActivity(activity, thresholds = DEFAULT_THRESHOLDS) {
  const { casual, focus } = thresholds;
  const gated = activity.today.total === 0;
  let state;
  if (gated || activity.score <= 0) state = 0;
  else if (activity.score < casual) state = 1;
  else if (activity.score < focus) state = 2;
  else state = 3;

  return {
    state,
    ...STATE_META[state],
    gatedByZeroDay: gated,
    thresholds: { casual, focus },
    score: activity.score,
    reason: explain(activity, thresholds, state, gated),
  };
}

function explain(activity, thresholds, state, gated) {
  const today = activity.today;
  if (gated) return '0 contribuciones únicas hoy en la zona horaria configurada.';
  const parts = [];
  parts.push(`${trim(today.total)} contribuciones hoy`);
  if (today.counts.commits || today.counts.prs || today.counts.issues || today.counts.reviews) {
    parts.push(
      `commits ${trim(today.counts.commits)}, PRs ${trim(today.counts.prs)}, issues ${trim(today.counts.issues)}, reviews ${trim(today.counts.reviews)}`,
    );
  }
  parts.push(`score ${activity.score} (umbrales ${thresholds.casual}/${thresholds.focus})`);
  parts.push(`→ estado ${state}`);
  return parts.join(' · ');
}

function trim(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}
