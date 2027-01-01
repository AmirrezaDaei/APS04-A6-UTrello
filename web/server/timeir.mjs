import fs from 'node:fs';
import path from 'node:path';
import {
  BASE_YEAR,
  jalaliMonthLength,
  makeDateKey,
  todayJalaliKey,
  weekdayIndexKey
} from './jalali.mjs';

const TIMEIR_API_URL = 'https://api.time.ir/v1/event/fa/events/yearlycalendar';
const TIMEIR_ACTION_URL = 'https://www.time.ir/event-year';
const TIMEIR_ACTION_ID = process.env.TIMEIR_ACTION_ID || '7fca86ca1a4519af93bc69256c0d2820f70c1d7384';
const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36';
const REQUEST_TIMEOUT_MS = Number(process.env.TIMEIR_TIMEOUT_MS || 12000);
const CURRENT_YEAR_TTL_MS = 6 * 60 * 60 * 1000;
const OTHER_YEAR_TTL_MS = 24 * 60 * 60 * 1000;
const FAILURE_RETRY_MS = 60 * 1000;

function loadHolidayCsv(file) {
  const set = new Set();
  if (!file || !fs.existsSync(file)) return set;
  const csv = fs.readFileSync(file, 'utf8');
  for (const rawLine of csv.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('day,')) continue;
    const [day, month, year] = line.split(',');
    if (day && month && year) {
      set.add(makeDateKey(Number(year), Number(month), Number(day)));
    }
  }
  return set;
}

function findJsonObjectEnd(text, start) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return -1;
}

function parseActionPayload(text) {
  const startMarker = '{"ok":true';
  const start = text.indexOf(startMarker);
  if (start < 0) throw new Error('time.ir action payload did not contain calendar JSON');
  const end = findJsonObjectEnd(text, start);
  if (end < 0) throw new Error('time.ir action payload JSON is incomplete');
  const parsed = JSON.parse(text.slice(start, end));
  if (!parsed?.ok) throw new Error('time.ir action returned an error payload');
  return parsed;
}

function normalizeRawYear(year, rawMonths) {
  const months = [];
  const holidays = [];
  for (let monthNumber = 1; monthNumber <= 12; monthNumber += 1) {
    const raw = rawMonths.find((item) => Number(item?.month) === monthNumber) || rawMonths[monthNumber - 1];
    const events = Array.isArray(raw?.event_list) ? raw.event_list : [];
    const dayList = Array.isArray(raw?.day_list) ? raw.day_list : [];
    const days = [];
    dayList.forEach((cell, index) => {
      if (!cell || !cell.enabled) return;
      const day = Number(cell.index_in_base1);
      if (!Number.isInteger(day)) return;
      const dayEvents = events
        .filter((event) => Number(event?.jalali_day) === day
          && Boolean(event?.is_holiday)
          && (event?.jalali_month === undefined || Number(event.jalali_month) === monthNumber)
          && (event?.jalali_year === undefined || Number(event.jalali_year) === year))
        .map((event) => ({
          id: event?.id ?? null,
          title: String(event?.title ?? '').trim(),
          isHoliday: true
        }))
        .filter((event) => event.title);
      const isHoliday = Boolean(cell.is_holiday) || dayEvents.length > 0;
      days.push({
        day,
        weekday: index % 7,
        isHoliday,
        isWeekend: Boolean(cell.is_weekend),
        isToday: Boolean(cell.is_today),
        occasions: dayEvents
      });
      if (isHoliday) holidays.push(makeDateKey(year, monthNumber, day));
    });
    days.sort((a, b) => a.day - b.day);
    months.push({ month: monthNumber, days });
  }
  return { months, holidays };
}

async function fetchYearFromTimeIr(year) {
  const directUrl = `${TIMEIR_API_URL}?year=${year}`;
  try {
    const response = await fetch(directUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
        'Accept-Encoding': 'identity',
        Origin: 'https://www.time.ir',
        Referer: 'https://www.time.ir/'
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
    if (response.ok) {
      const json = await response.json();
      if (json?.status_code === 200 && Array.isArray(json.data) && json.data.length > 0) {
        return json.data;
      }
    }
  } catch {
    // Fall back to the Next.js server action below.
  }

  const response = await fetch(TIMEIR_ACTION_URL, {
    method: 'POST',
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/x-component',
      'Content-Type': 'text/plain;charset=UTF-8',
      'Next-Action': TIMEIR_ACTION_ID,
      Origin: 'https://www.time.ir',
      Referer: 'https://www.time.ir/event-year'
    },
    body: JSON.stringify([year]),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  if (!response.ok) throw new Error(`time.ir action returned HTTP ${response.status}`);
  const payload = parseActionPayload(await response.text());
  if (!payload?.ok || !Array.isArray(payload.value?.data) || payload.value.data.length === 0) {
    throw new Error('time.ir action returned no calendar data');
  }
  return payload.value.data;
}

export function createTimeirCalendar({ dataDir, csvFile }) {
  const cacheFile = path.join(dataDir, 'timeir-cache.json');
  const csvHolidays = loadHolidayCsv(csvFile);
  const years = new Map();
  const holidaySets = new Map();
  const inFlight = new Map();
  const failedUntil = new Map();
  let today = todayJalaliKey('Asia/Tehran');

  function registerYear(entry) {
    years.set(entry.year, entry);
    holidaySets.set(entry.year, new Set(entry.holidays));
  }

  function loadCache() {
    try {
      const parsed = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      const cachedYears = parsed && typeof parsed === 'object' && parsed.years ? parsed.years : {};
      for (const [key, value] of Object.entries(cachedYears)) {
        const year = Number(key);
        if (!Number.isInteger(year) || !Array.isArray(value?.months)) continue;
        const months = value.months.map((month) => ({
          month: Number(month.month),
          days: (Array.isArray(month.days) ? month.days : []).map((day) => {
            const holidayOccasions = (Array.isArray(day.occasions) ? day.occasions : [])
              .filter((occasion) => occasion && occasion.isHoliday)
              .map((occasion) => ({ ...occasion, isHoliday: true }));
            return {
              ...day,
              isHoliday: Boolean(day.isHoliday) || holidayOccasions.length > 0,
              occasions: holidayOccasions
            };
          })
        }));
        registerYear({
          year,
          fetchedAt: typeof value.fetchedAt === 'string' ? value.fetchedAt : null,
          source: 'time.ir',
          live: false,
          months,
          holidays: Array.isArray(value.holidays) ? value.holidays.filter((item) => typeof item === 'string') : []
        });
      }
    } catch {
      // A missing or corrupt cache simply means we fetch fresh data.
    }
  }

  function saveCache() {
    const cachedYears = {};
    for (const [year, entry] of years.entries()) {
      if (entry.source !== 'time.ir') continue;
      cachedYears[String(year)] = {
        year,
        fetchedAt: entry.fetchedAt,
        source: 'time.ir',
        months: entry.months,
        holidays: entry.holidays
      };
    }
    const payload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      today,
      years: cachedYears
    };
    try {
      const tempFile = `${cacheFile}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(payload), 'utf8');
      fs.renameSync(tempFile, cacheFile);
    } catch (error) {
      console.error(`[time.ir] unable to write calendar cache: ${error.message}`);
    }
  }

  function buildFallbackYear(year) {
    const months = [];
    const holidays = [];
    for (let monthNumber = 1; monthNumber <= 12; monthNumber += 1) {
      const length = jalaliMonthLength(year, monthNumber);
      const days = [];
      for (let day = 1; day <= length; day += 1) {
        const key = makeDateKey(year, monthNumber, day);
        const isHoliday = csvHolidays.has(key);
        days.push({
          day,
          weekday: weekdayIndexKey(key),
          isHoliday,
          isWeekend: weekdayIndexKey(key) === 6,
          isToday: key === today,
          occasions: []
        });
        if (isHoliday) holidays.push(key);
      }
      months.push({ month: monthNumber, days });
    }
    return {
      year,
      fetchedAt: null,
      source: 'fallback',
      live: false,
      months,
      holidays
    };
  }

  loadCache();
  if (years.size > 0) saveCache();

  async function ensureYear(requestedYear) {
    const year = Number(requestedYear);
    if (!Number.isInteger(year) || year < BASE_YEAR || year > 9999) {
      throw new Error('Invalid Jalali year');
    }
    const existing = years.get(year);
    const currentYear = Number(today.split('/')[0]);
    const ttl = year === currentYear ? CURRENT_YEAR_TTL_MS : OTHER_YEAR_TTL_MS;
    const isFresh = existing
      && existing.source === 'time.ir'
      && existing.fetchedAt
      && Number.isFinite(Date.parse(existing.fetchedAt))
      && Date.now() - Date.parse(existing.fetchedAt) < ttl;
    if (isFresh) return existing;

    const retryAt = failedUntil.get(year);
    if (retryAt && Date.now() < retryAt) {
      if (existing) return existing;
      const fallback = buildFallbackYear(year);
      registerYear(fallback);
      return fallback;
    }
    if (inFlight.has(year)) return inFlight.get(year);

    const task = (async () => {
      try {
        const rawMonths = await fetchYearFromTimeIr(year);
        const normalized = normalizeRawYear(year, rawMonths);
        let marker = null;
        for (const month of normalized.months) {
          for (const day of month.days) {
            if (day.isToday) marker = makeDateKey(year, month.month, day.day);
          }
        }
        if (marker) today = marker;
        const entry = {
          year,
          fetchedAt: new Date().toISOString(),
          source: 'time.ir',
          live: true,
          months: normalized.months,
          holidays: normalized.holidays
        };
        registerYear(entry);
        failedUntil.delete(year);
        saveCache();
        return entry;
      } catch (error) {
        console.error(`[time.ir] failed to load calendar for ${year}: ${error.message}`);
        failedUntil.set(year, Date.now() + FAILURE_RETRY_MS);
        if (existing) {
          existing.live = false;
          return existing;
        }
        const fallback = buildFallbackYear(year);
        registerYear(fallback);
        return fallback;
      } finally {
        inFlight.delete(year);
      }
    })();
    inFlight.set(year, task);
    return task;
  }

  function sourceOf(entry) {
    if (!entry) return 'fallback';
    if (entry.source === 'fallback') return 'fallback';
    return entry.live ? 'time.ir' : 'cache';
  }

  function publicYear(entry) {
    const year = entry.year;
    const months = entry.months.map((month) => ({
      month: month.month,
      days: month.days.map((day) => ({
        ...day,
        isToday: makeDateKey(year, month.month, day.day) === today
      }))
    }));
    return {
      today,
      todayWeekday: weekdayIndexKey(today),
      currentYear: Number(today.split('/')[0]),
      year,
      source: sourceOf(entry),
      updatedAt: entry.fetchedAt,
      months,
      holidays: entry.holidays
    };
  }

  function isHoliday(key) {
    const year = Number(String(key).split('/')[0]);
    const set = holidaySets.get(year);
    if (set) return set.has(key);
    return csvHolidays.has(key);
  }

  function getHolidaysForYear(year) {
    const set = holidaySets.get(Number(year));
    if (set) return [...set];
    return [...csvHolidays].filter((key) => Number(key.split('/')[0]) === Number(year));
  }

  function allHolidays() {
    const result = new Set();
    for (const set of holidaySets.values()) {
      for (const key of set) result.add(key);
    }
    if (result.size === 0) {
      for (const key of csvHolidays) result.add(key);
    }
    return [...result];
  }

  async function ensureYearsForRange(startKey, endKey) {
    const startYear = Number(startKey.split('/')[0]);
    const endYear = Number(endKey.split('/')[0]);
    const yearsToLoad = [];
    for (let year = startYear; year <= endYear && yearsToLoad.length < 15; year += 1) {
      yearsToLoad.push(year);
    }
    for (const year of yearsToLoad) {
      await ensureYear(year);
    }
  }

  function setToday(value) {
    if (typeof value === 'string' && /^\d+\/\d+\/\d+$/.test(value)) today = value;
  }

  return {
    ensureYear,
    ensureYearsForRange,
    publicYear,
    isHoliday,
    getHolidaysForYear,
    allHolidays,
    getToday: () => today,
    setToday
  };
}
