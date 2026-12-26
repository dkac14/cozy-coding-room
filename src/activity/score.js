import { normalizeDay } from './metrics.js';

export const STATE_META = Object.freeze({
  0: { name: 'Resting', label: 'Reposo' },
  1: { name: 'Casual Coding', label: 'Casual Coding' },
  2: { name: 'Focus Mode', label: 'Focus Mode' },
  3: { name: 'Deep Coding', label: 'Deep Coding' },
});

/**
 * Converts raw GitHub days (oldest -> today) into a normalized activity object.
 * `score = 0.85 * weightedToday + 0.15 * average(weighted previous 6 days)`.
 */
export function computeActivity(rawDays) {
  if (!Array.isArray(rawDays) || rawDays.length === 0) {
    throw new Error('computeActivity necesita al menos un día de actividad.');
  }
  const days = rawDays.map((day) => normalizeDay(day));
  const today = days[days.length - 1];
  const previous = days.slice(0, -1);
  const recentAvg = previous.length ? previous.reduce((sum, d) => sum + d.weighted, 0) / previous.length : 0;
  const activeDaysLast7 = days.filter((d) => d.total > 0).length;
  const score = today.total === 0 ? 0 : 0.85 * today.weighted + 0.15 * recentAvg;

  return {
    today,
    days,
    previousAvg: recentAvg,
    activeDaysLast7,
    score: round(score),
    rawScore: score,
  };
}

function round(n) {
  return Math.round(n * 1000) / 1000;
}
