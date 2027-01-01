export const BASE_YEAR = 1404;

const JALALI_BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
  2192, 2262, 2324, 2394, 2456, 3178
];

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

export const WEEKDAYS_EN = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const MONTH_KEYS = [
  'month.farvardin',
  'month.ordibehesht',
  'month.khordad',
  'month.tir',
  'month.mordad',
  'month.shahrivar',
  'month.mehr',
  'month.aban',
  'month.azar',
  'month.dey',
  'month.bahman',
  'month.esfand'
];

export const WEEKDAY_KEYS = [
  'weekday.saturday',
  'weekday.sunday',
  'weekday.monday',
  'weekday.tuesday',
  'weekday.wednesday',
  'weekday.thursday',
  'weekday.friday'
];

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function makeDate(year: number, month: number, day: number): string {
  return `${year}/${pad2(month)}/${pad2(day)}`;
}

export function isLeapYear(year: number): boolean {
  const jy = Number(year);
  if (!Number.isInteger(jy) || jy < JALALI_BREAKS[0] || jy >= JALALI_BREAKS[JALALI_BREAKS.length - 1]) {
    return mod(mod(jy + 12, 33) - 1, 4) === 0;
  }
  let leapJ = -14;
  let jp = JALALI_BREAKS[0];
  let jump = 0;
  for (let i = 1; i < JALALI_BREAKS.length; i += 1) {
    const jm = JALALI_BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  void leapJ;
  return leap === 0;
}

export function monthLength(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isLeapYear(year) ? 30 : 29;
}

export function isValidDate(value: string): boolean {
  if (!/^\d+\/\d+\/\d+$/.test(value.trim())) return false;
  const [year, month, day] = value.trim().split('/').map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < BASE_YEAR || year > 9999 || month < 1 || month > 12) return false;
  return day >= 1 && day <= monthLength(year, month);
}

export function normalizeDate(value: string): string {
  const [year, month, day] = value.trim().split('/').map(Number);
  return makeDate(year, month, day);
}

export function parseDate(value: string): { year: number; month: number; day: number } {
  const [year, month, day] = value.split('/').map(Number);
  return { year, month, day };
}

export function compareDates(a: string, b: string): number {
  const pa = a.split('/').map(Number);
  const pb = b.split('/').map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

export function nextDay(value: string): string {
  let { year, month, day } = parseDate(value);
  day += 1;
  if (day > monthLength(year, month)) {
    day = 1;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return makeDate(year, month, day);
}

export function previousDay(value: string): string {
  let { year, month, day } = parseDate(value);
  day -= 1;
  if (day < 1) {
    month -= 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
    day = monthLength(year, month);
  }
  return makeDate(year, month, day);
}

export function addDays(value: string, amount: number): string {
  let current = value;
  if (amount >= 0) {
    for (let i = 0; i < amount; i++) current = nextDay(current);
  } else {
    for (let i = 0; i < -amount; i++) current = previousDay(current);
  }
  return current;
}

export function weekdayIndex(value: string): number {
  const { year, month, day } = parseDate(value);
  let days = 0;
  for (let y = BASE_YEAR; y < year; y++) {
    days += isLeapYear(y) ? 366 : 365;
  }
  for (let m = 1; m < month; m++) {
    days += monthLength(year, m);
  }
  days += day - 1;
  return ((6 + days) % 7 + 7) % 7;
}

export function monthRange(year: number, month: number): { from: string; to: string } {
  return { from: makeDate(year, month, 1), to: makeDate(year, month, monthLength(year, month)) };
}

export function yearRange(year: number): { from: string; to: string } {
  return { from: makeDate(year, 1, 1), to: makeDate(year, 12, monthLength(year, 12)) };
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  let total = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = (total % 12) + 1;
  return { year: nextYear, month: nextMonth };
}

export function localToday(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    }).formatToParts(new Date());
    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
    const year = get('year');
    const month = get('month');
    const day = get('day');
    if (Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day) && year && month && day) {
      return makeDate(year, month, day);
    }
  } catch {
    // Use the fallback date if Intl Persian calendar data is unavailable.
  }
  return '1405/10/10';
}
