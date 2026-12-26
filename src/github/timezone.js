const partsFormatterCache = new Map();

function partsFormatter(timeZone) {
  if (!partsFormatterCache.has(timeZone)) {
    partsFormatterCache.set(
      timeZone,
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }),
    );
  }
  return partsFormatterCache.get(timeZone);
}

export function localDateParts(date, timeZone) {
  const parts = partsFormatter(timeZone).formatToParts(date);
  const out = {};
  for (const part of parts) {
    if (part.type !== 'literal') out[part.type] = Number(part.value);
  }
  return {
    year: out.year,
    month: out.month,
    day: out.day,
    hour: out.hour,
    minute: out.minute,
    second: out.second,
  };
}

function pad(n, width = 2) {
  return String(n).padStart(width, '0');
}

export function localDateKey(parts) {
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

/** Offset of the time zone at a given instant, in milliseconds (local - UTC). */
function timeZoneOffsetMs(instantMs, timeZone) {
  const p = localDateParts(new Date(instantMs), timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(instantMs / 1000) * 1000;
}

/**
 * UTC instant of local midnight for a Y-M-D calendar date in a time zone.
 * Uses Intl so DST transitions are handled without extra dependencies.
 */
export function zonedMidnight(year, month, day, timeZone) {
  const guess = Date.UTC(year, month - 1, day, 0, 0, 0);
  let instant = guess - timeZoneOffsetMs(guess, timeZone);
  // Second pass settles dates near DST changes.
  instant = guess - timeZoneOffsetMs(instant, timeZone);
  return new Date(instant);
}

function addDays(year, month, day, delta) {
  const d = new Date(Date.UTC(year, month - 1, day + delta));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/**
 * Local-day ranges for the last `days` days (oldest first, today last).
 * `to` of today is clamped to `now` so partial days never look into the future.
 */
export function recentLocalDays(now, timeZone, days = 7) {
  const today = localDateParts(now, timeZone);
  const result = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const ymd = addDays(today.year, today.month, today.day, -offset);
    const next = addDays(ymd.year, ymd.month, ymd.day, 1);
    const from = zonedMidnight(ymd.year, ymd.month, ymd.day, timeZone);
    const end = zonedMidnight(next.year, next.month, next.day, timeZone);
    const isToday = offset === 0;
    const to = isToday ? new Date(Math.min(now.getTime(), end.getTime())) : end;
    result.push({
      date: `${ymd.year}-${pad(ymd.month)}-${pad(ymd.day)}`,
      from,
      to,
      isToday,
    });
  }
  return result;
}
