import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDay, CONTRIBUTION_WEIGHTS } from '../src/activity/metrics.js';
import { computeActivity } from '../src/activity/score.js';
import { classifyActivity } from '../src/activity/classify.js';

test('normalizeDay no cuenta dos veces cuando los tipos superan el total', () => {
  const day = normalizeDay({ totalContributions: 3, commits: 4, prs: 1, issues: 1, reviews: 0, restricted: 0 });
  assert.equal(day.scaled, true);
  assert.equal(day.weighted, (4 * 1 + 1 * 2 + 1 * 1.5) * 0.5);
  const counted = Object.values(day.counts).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(counted - 3) < 1e-9);
});

test('normalizeDay asigna unidades genéricas cuando los tipos no alcanzan el total', () => {
  const day = normalizeDay({ totalContributions: 5, commits: 2, prs: 1, issues: 0, reviews: 0, restricted: 0 });
  assert.equal(day.generic, 2);
  assert.equal(day.weighted, 2 * CONTRIBUTION_WEIGHTS.commits + 1 * CONTRIBUTION_WEIGHTS.prs + 2 * CONTRIBUTION_WEIGHTS.generic);
  assert.equal(day.scaled, false);
});

test('normalizeDay con total 0 nunca puntúa aunque lleguen contadores', () => {
  const day = normalizeDay({ totalContributions: 0, commits: 5, prs: 2 });
  assert.equal(day.weighted, 0);
  assert.equal(day.total, 0);
});

test('normalizeDay ignora valores negativos o inválidos', () => {
  const day = normalizeDay({ totalContributions: -4, commits: -2, prs: 'x' });
  assert.equal(day.total, 0);
  assert.equal(day.weighted, 0);
});

test('computeActivity pondera 85% hoy + 15% promedio de los 6 días previos', () => {
  const raw = [
    { totalContributions: 2, commits: 2 },
    { totalContributions: 0 },
    { totalContributions: 1, commits: 1 },
    { totalContributions: 0 },
    { totalContributions: 2, commits: 2 },
    { totalContributions: 1, commits: 1 },
    { totalContributions: 1, prs: 1 },
  ];
  const activity = computeActivity(raw);
  const avg = (2 + 0 + 1 + 0 + 2 + 1) / 6;
  assert.equal(activity.today.weighted, 2);
  assert.ok(Math.abs(activity.previousAvg - avg) < 1e-9);
  assert.ok(Math.abs(activity.score - (0.85 * 2 + 0.15 * avg)) < 1e-3);
  assert.equal(activity.activeDaysLast7, 5);
});

test('un día sin contribuciones tiene score 0 aunque la semana sea intensa', () => {
  const raw = [
    { totalContributions: 20, commits: 20 },
    { totalContributions: 20, commits: 20 },
    { totalContributions: 20, commits: 20 },
    { totalContributions: 20, commits: 20 },
    { totalContributions: 20, commits: 20 },
    { totalContributions: 20, commits: 20 },
    { totalContributions: 0 },
  ];
  const activity = computeActivity(raw);
  assert.equal(activity.score, 0);
  const result = classifyActivity(activity, { casual: 2, focus: 8 });
  assert.equal(result.state, 0);
  assert.equal(result.gatedByZeroDay, true);
});

test('classifyActivity aplica los umbrales por defecto', () => {
  const make = (score, total = 1) => ({ score, today: { total, counts: {} } });
  assert.equal(classifyActivity(make(0, 0), { casual: 2, focus: 8 }).state, 0);
  assert.equal(classifyActivity(make(0.5), { casual: 2, focus: 8 }).state, 1);
  assert.equal(classifyActivity(make(1.999), { casual: 2, focus: 8 }).state, 1);
  assert.equal(classifyActivity(make(2), { casual: 2, focus: 8 }).state, 2);
  assert.equal(classifyActivity(make(7.99), { casual: 2, focus: 8 }).state, 2);
  assert.equal(classifyActivity(make(8), { casual: 2, focus: 8 }).state, 3);
  assert.equal(classifyActivity(make(12), { casual: 3, focus: 8 }).name, 'Deep Coding');
});

test('los presets de simulación caen en su estado', async () => {
  const { buildSimulatedDays } = await import('../src/cli/generate.js');
  const now = new Date('2026-03-15T15:00:00Z');
  for (const expected of [0, 1, 2, 3]) {
    const days = buildSimulatedDays({ state: expected, now, timezone: 'America/Guayaquil' });
    const result = classifyActivity(computeActivity(days), { casual: 2, focus: 8 });
    assert.equal(result.state, expected, `estado simulado ${expected}`);
  }
});
