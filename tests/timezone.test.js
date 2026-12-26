import test from 'node:test';
import assert from 'node:assert/strict';
import { localDateParts, localDateKey, zonedMidnight, recentLocalDays } from '../src/github/timezone.js';

test('localDateParts usa la zona horaria configurada, no UTC', () => {
  const instant = new Date('2026-03-15T03:30:00Z'); // 22:30 del 14 en Guayaquil
  const parts = localDateParts(instant, 'America/Guayaquil');
  assert.equal(localDateKey(parts), '2026-03-14');
  assert.equal(parts.hour, 22);
});

test('el día local cambia a medianoche de Guayaquil (05:00 UTC)', () => {
  const before = recentLocalDays(new Date('2026-03-15T04:59:00Z'), 'America/Guayaquil', 7);
  const after = recentLocalDays(new Date('2026-03-15T05:01:00Z'), 'America/Guayaquil', 7);
  assert.equal(before.at(-1).date, '2026-03-14');
  assert.equal(after.at(-1).date, '2026-03-15');
  // El rango de "hoy" empieza exactamente a las 05:00 UTC.
  assert.equal(after.at(-1).from.toISOString(), '2026-03-15T05:00:00.000Z');
  // A las 23:59 locales el fin del día es "ahora", nunca futuro.
  assert.equal(before.at(-1).to.toISOString(), '2026-03-15T04:59:00.000Z');
  assert.equal(before.at(-1).isToday, true);
  assert.equal(before.length, 7);
});

test('los días anteriores tienen rangos completos de 24 h', () => {
  const days = recentLocalDays(new Date('2026-03-15T15:00:00Z'), 'America/Guayaquil', 7);
  const yesterday = days.at(-2);
  assert.equal(yesterday.date, '2026-03-14');
  assert.equal(yesterday.from.toISOString(), '2026-03-14T05:00:00.000Z');
  assert.equal(yesterday.to.toISOString(), '2026-03-15T05:00:00.000Z');
  assert.equal(yesterday.isToday, false);
});

test('zonedMidnight respeta el horario de verano', () => {
  // 2026-03-08: Estados Unidos pasa a EDT. Medianoche del 7 = EST (05:00Z), la del 9 = EDT (04:00Z).
  const mar7 = zonedMidnight(2026, 3, 7, 'America/New_York');
  const mar8 = zonedMidnight(2026, 3, 8, 'America/New_York');
  const mar9 = zonedMidnight(2026, 3, 9, 'America/New_York');
  assert.equal(mar7.toISOString(), '2026-03-07T05:00:00.000Z');
  assert.equal(mar8.toISOString(), '2026-03-08T05:00:00.000Z');
  assert.equal(mar9.toISOString(), '2026-03-09T04:00:00.000Z');
  assert.equal((mar9 - mar8) / 3600_000, 23);
});

test('funciona con zonas con cambio de fecha (Asia/Tokyo)', () => {
  const days = recentLocalDays(new Date('2026-03-15T16:00:00Z'), 'Asia/Tokyo', 7);
  // 16:00 UTC del 15 = 01:00 del 16 en Tokio.
  assert.equal(days.at(-1).date, '2026-03-16');
  assert.equal(days.at(-1).from.toISOString(), '2026-03-15T15:00:00.000Z');
});
