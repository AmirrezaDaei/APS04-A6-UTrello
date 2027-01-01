import {
  BASE_YEAR,
  isLeapJalaliYear,
  jalaliDaysFromBase,
  jalaliMonthLength,
  makeDateKey
} from './jalali.mjs';

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const TEHRAN_OFFSET_MS = 210 * 60 * 1000;
const ANCHOR_GREGORIAN_UTC = Date.UTC(2025, 2, 21); // 1404/01/01
const ICS_LINE_LIMIT = 75;

function pad2(value) {
  return String(value).padStart(2, '0');
}

function jalaliFromDays(days) {
  let year = BASE_YEAR;
  let remaining = days;
  if (remaining >= 0) {
    while (remaining >= (isLeapJalaliYear(year) ? 366 : 365)) {
      remaining -= isLeapJalaliYear(year) ? 366 : 365;
      year += 1;
    }
  } else {
    while (remaining < 0) {
      year -= 1;
      remaining += isLeapJalaliYear(year) ? 366 : 365;
    }
  }
  let month = 1;
  while (remaining >= jalaliMonthLength(year, month)) {
    remaining -= jalaliMonthLength(year, month);
    month += 1;
  }
  return { year, month, day: remaining + 1 };
}

export function gregorianToJalali(gy, gm, gd) {
  const days = Math.round((Date.UTC(gy, gm - 1, gd) - ANCHOR_GREGORIAN_UTC) / DAY_MS);
  return jalaliFromDays(days);
}

function jalaliToGregorianParts(year, month, day) {
  const date = new Date(ANCHOR_GREGORIAN_UTC + jalaliDaysFromBase(year, month, day) * DAY_MS);
  return { gy: date.getUTCFullYear(), gm: date.getUTCMonth() + 1, gd: date.getUTCDate() };
}

function jalaliDateHourToUtcMs(dateKey, hour) {
  const [year, month, day] = dateKey.split('/').map(Number);
  const localWallAsUtc = ANCHOR_GREGORIAN_UTC + jalaliDaysFromBase(year, month, day) * DAY_MS + hour * HOUR_MS;
  return localWallAsUtc - TEHRAN_OFFSET_MS;
}

function utcMsToTehranWallParts(ms) {
  const shifted = new Date(ms + TEHRAN_OFFSET_MS);
  return {
    gy: shifted.getUTCFullYear(),
    gm: shifted.getUTCMonth() + 1,
    gd: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds()
  };
}

function formatUtcIcs(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function unescapeIcsText(value) {
  return String(value ?? '')
    .replace(/\\[nN]/g, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\');
}

function foldLine(line) {
  if (Buffer.byteLength(line, 'utf8') <= ICS_LINE_LIMIT) return line;
  const chunks = [];
  let current = '';
  let currentBytes = 0;
  for (const char of line) {
    const charBytes = Buffer.byteLength(char, 'utf8');
    const limit = chunks.length === 0 ? ICS_LINE_LIMIT : ICS_LINE_LIMIT - 1;
    if (currentBytes + charBytes > limit && current.length > 0) {
      chunks.push(current);
      current = char;
      currentBytes = charBytes;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks.join('\r\n ');
}

function activityDurationHours(activity) {
  const start = typeof activity.start_time === 'number' ? activity.start_time : activity.time;
  if (activity.type === 'task') return 1;
  if (typeof activity.duration === 'number' && activity.duration >= 1) return activity.duration;
  if (typeof activity.end_time === 'number') return Math.max(1, activity.end_time - start);
  return 1;
}

export function buildIcs(activities, { calendarName = 'UTrello' } = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UTrello//Calendar Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    'X-WR-TIMEZONE:Asia/Tehran'
  ];
  const stamp = formatUtcIcs(Date.now());
  for (const activity of activities) {
    const startHour = typeof activity.start_time === 'number' ? activity.start_time : activity.time;
    const durationHours = activityDurationHours(activity);
    const startMs = jalaliDateHourToUtcMs(activity.date, startHour);
    const endMs = startMs + durationHours * HOUR_MS;
    const uidDate = activity.date.replace(/\//g, '');
    const title = activity.title || activity.type;
    const description = activity.description || '';
    lines.push(
      'BEGIN:VEVENT',
      `UID:utrello-${activity.type}-${activity.id}-${uidDate}@utrello.local`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatUtcIcs(startMs)}`,
      `DTEND:${formatUtcIcs(endMs)}`,
      `SUMMARY:${escapeIcsText(title)}`
    );
    if (description) lines.push(`DESCRIPTION:${escapeIcsText(description)}`);
    lines.push(
      `CATEGORIES:${escapeIcsText(activity.type)}`,
      `X-UTRELLO-TYPE:${escapeIcsText(activity.type)}`,
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}

function parsePropertyLine(line) {
  const colonIndex = line.indexOf(':');
  if (colonIndex < 0) return null;
  const left = line.slice(0, colonIndex);
  const value = line.slice(colonIndex + 1);
  const parts = left.split(';');
  const name = parts[0].toUpperCase();
  const params = {};
  for (const part of parts.slice(1)) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    const key = part.slice(0, eq).toUpperCase();
    const rawValue = part.slice(eq + 1).replace(/^"|"$/g, '');
    params[key] = rawValue;
  }
  return { name, params, value };
}

function zonedWallTimeToUtcMs(gy, gm, gd, hour, minute, second, timeZone) {
  const targetUtc = Date.UTC(gy, gm - 1, gd, hour, minute, second);
  let timestamp = targetUtc;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(new Date(timestamp));
      const get = (type) => Number(parts.find((part) => part.type === type)?.value);
      const observed = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
      const diff = targetUtc - observed;
      timestamp += diff;
      if (diff === 0) break;
    } catch {
      return null;
    }
  }
  return timestamp;
}

function parseIcsDateValue(value, params) {
  const trimmed = String(value || '').trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(trimmed);
  if (dateOnly || String(params?.VALUE || '').toUpperCase() === 'DATE') {
    const match = dateOnly || /^(\d{4})(\d{2})(\d{2})/.exec(trimmed);
    if (!match) return null;
    return { allDay: true, ms: null, gy: Number(match[1]), gm: Number(match[2]), gd: Number(match[3]) };
  }
  const datetime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i.exec(trimmed);
  if (!datetime) return null;
  const gy = Number(datetime[1]);
  const gm = Number(datetime[2]);
  const gd = Number(datetime[3]);
  const hour = Number(datetime[4]);
  const minute = Number(datetime[5]);
  const second = Number(datetime[6] || '0');
  const isUtc = Boolean(datetime[7]);
  if (isUtc) {
    return { allDay: false, ms: Date.UTC(gy, gm - 1, gd, hour, minute, second) };
  }
  const timeZone = params?.TZID;
  if (timeZone) {
    const ms = zonedWallTimeToUtcMs(gy, gm, gd, hour, minute, second, timeZone);
    if (ms !== null) return { allDay: false, ms };
  }
  return { allDay: false, ms: Date.UTC(gy, gm - 1, gd, hour, minute, second) - TEHRAN_OFFSET_MS };
}

export function parseIcsForImport(text) {
  const unfolded = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n[ \t]/g, '');
  const lines = unfolded.split('\n');
  const rawEvents = [];
  let foundCalendar = false;
  let foundEvent = false;
  let current = null;
  let inAlarm = false;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line) continue;
    const upper = line.toUpperCase();
    if (upper === 'BEGIN:VCALENDAR') {
      foundCalendar = true;
      continue;
    }
    if (upper === 'BEGIN:VEVENT') {
      foundEvent = true;
      current = {};
      inAlarm = false;
      continue;
    }
    if (upper === 'END:VEVENT') {
      if (current) rawEvents.push(current);
      current = null;
      inAlarm = false;
      continue;
    }
    if (!current) continue;
    if (upper === 'BEGIN:VALARM') {
      inAlarm = true;
      continue;
    }
    if (upper === 'END:VALARM') {
      inAlarm = false;
      continue;
    }
    if (inAlarm) continue;
    const property = parsePropertyLine(line);
    if (!property) continue;
    if (['SUMMARY', 'DESCRIPTION', 'DTSTART', 'DTEND', 'UID', 'RRULE', 'X-UTRELLO-TYPE'].includes(property.name)) {
      current[property.name] = property;
    }
  }

  const items = [];
  const skipped = [];
  for (const rawEvent of rawEvents) {
    const title = rawEvent.SUMMARY ? unescapeIcsText(rawEvent.SUMMARY.value).trim() : 'Imported event';
    const safeTitle = title || 'Imported event';
    const description = rawEvent.DESCRIPTION ? unescapeIcsText(rawEvent.DESCRIPTION.value).trim() : '';
    if (rawEvent.RRULE) {
      skipped.push({ title: safeTitle, reason: 'Unsupported Recurrence' });
      continue;
    }
    const dtstart = rawEvent.DTSTART;
    if (!dtstart) {
      skipped.push({ title: safeTitle, reason: 'Bad Request' });
      continue;
    }
    const start = parseIcsDateValue(dtstart.value, dtstart.params);
    if (!start) {
      skipped.push({ title: safeTitle, reason: 'Bad Request' });
      continue;
    }
    const end = rawEvent.DTEND ? parseIcsDateValue(rawEvent.DTEND.value, rawEvent.DTEND.params) : null;

    if (start.allDay) {
      const jalali = gregorianToJalali(start.gy, start.gm, start.gd);
      if (jalali.year < BASE_YEAR || jalali.year > 9999) {
        skipped.push({ title: safeTitle, reason: 'Bad Request' });
        continue;
      }
      items.push({
        kind: 'task',
        title: safeTitle,
        description,
        date: makeDateKey(jalali.year, jalali.month, jalali.day),
        hour: 9,
        duration: 1
      });
      continue;
    }

    const wall = utcMsToTehranWallParts(start.ms);
    const jalali = gregorianToJalali(wall.gy, wall.gm, wall.gd);
    if (jalali.year < BASE_YEAR || jalali.year > 9999) {
      skipped.push({ title: safeTitle, reason: 'Bad Request' });
      continue;
    }
    let duration = 1;
    if (end && !end.allDay && end.ms > start.ms) {
      duration = Math.max(1, Math.min(24 * 365, Math.ceil((end.ms - start.ms) / HOUR_MS)));
    }
    const forcedTask = rawEvent['X-UTRELLO-TYPE']?.value?.trim().toLowerCase() === 'task';
    items.push({
      kind: forcedTask ? 'task' : 'event',
      title: safeTitle,
      description,
      date: makeDateKey(jalali.year, jalali.month, jalali.day),
      hour: wall.hour,
      duration
    });
  }

  return { foundCalendar, foundEvent, items, skipped };
}
