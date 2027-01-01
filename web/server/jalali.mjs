export const BASE_YEAR = 1404;

const JALALI_BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
  2192, 2262, 2324, 2394, 2456, 3178
];

function div(a, b) {
  return Math.trunc(a / b);
}

function mod(a, b) {
  return a - Math.trunc(a / b) * b;
}

export function pad2(value) {
  return String(value).padStart(2, '0');
}

export function makeDateKey(year, month, day) {
  return `${year}/${pad2(month)}/${pad2(day)}`;
}

export function isLeapJalaliYear(year) {
  const jy = Number(year);
  if (!Number.isInteger(jy) || jy < JALALI_BREAKS[0] || jy >= JALALI_BREAKS[JALALI_BREAKS.length - 1]) {
    // Fallback to the well-known 33-year cycle approximation outside the table range.
    return mod(mod(jy + 12, 33) - 1, 4) === 0;
  }
  const gy = jy + 621;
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
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  void leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return leap === 0;
}

export function jalaliMonthLength(year, month) {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isLeapJalaliYear(year) ? 30 : 29;
}

export function jalaliDaysFromBase(year, month, day) {
  let days = 0;
  for (let y = BASE_YEAR; y < year; y += 1) {
    days += isLeapJalaliYear(y) ? 366 : 365;
  }
  for (let m = 1; m < month; m += 1) {
    days += jalaliMonthLength(year, m);
  }
  days += day - 1;
  return days;
}

export function weekdayIndexKey(key) {
  const [year, month, day] = key.split('/').map(Number);
  const days = jalaliDaysFromBase(year, month, day);
  return ((6 + days) % 7 + 7) % 7;
}

export function nextDayKey(key) {
  let [year, month, day] = key.split('/').map(Number);
  day += 1;
  if (day > jalaliMonthLength(year, month)) {
    day = 1;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return makeDateKey(year, month, day);
}

export function todayJalaliKey(timeZone = 'Asia/Tehran') {
  try {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric'
    }).formatToParts(new Date());
    const get = (type) => Number(parts.find((part) => part.type === type)?.value);
    const year = get('year');
    const month = get('month');
    const day = get('day');
    if (Number.isInteger(year) && Number.isInteger(month) && Number.isInteger(day) && year && month && day) {
      return makeDateKey(year, month, day);
    }
  } catch {
    // Ignore Intl failures and use the known fallback below.
  }
  return '1405/10/10';
}
