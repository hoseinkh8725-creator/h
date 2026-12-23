// Pure TypeScript Jalali (Solar Hijri / Shamsi) <-> Gregorian conversion
// Based on the standard Borkowski algorithm (accurate across 1900–2100).

export interface JalaliDate {
  jy: number;
  jm: number; // 1..12
  jd: number; // 1..31
}

export const PERSIAN_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

// Index 0 = Saturday (شنبه) ... Index 6 = Friday (جمعه)
export const PERSIAN_WEEKDAYS = [
  'شنبه',
  'یک‌شنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
] as const;

export const PERSIAN_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

function jalCal(jy: number): { leap: number; gy: number; march: number } {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jm = 0;
  let jump = 0;

  for (let i = 1; i < bl; i++) {
    jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }

  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): JalaliDate {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;

  if (k >= 0) {
    if (k <= 185) {
      const jm = 1 + div(k, 31);
      const jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }

  const jm = 7 + div(k, 30);
  const jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export function isJalaliLeapYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDate {
  return d2j(g2d(gy, gm, gd));
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): Date {
  const { gy, gm, gd } = d2g(j2d(jy, jm, jd));
  return new Date(gy, gm - 1, gd, 12, 0, 0, 0);
}

export function formatJalaliKey(jy: number, jm: number, jd: number): string {
  return `${String(jy).padStart(4, '0')}-${String(jm).padStart(2, '0')}-${String(jd).padStart(2, '0')}`;
}

export function parseJalaliKey(key: string): JalaliDate {
  const [y, m, d] = key.split('-').map(Number);
  return { jy: y, jm: m, jd: d };
}

export function getTodayJalaliKey(): string {
  const now = new Date();
  const { jy, jm, jd } = gregorianToJalali(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate()
  );
  return formatJalaliKey(jy, jm, jd);
}

export function addDays(key: string, delta: number): string {
  const { jy, jm, jd } = parseJalaliKey(key);
  const next = d2j(j2d(jy, jm, jd) + delta);
  return formatJalaliKey(next.jy, next.jm, next.jd);
}

export function diffDays(a: string, b: string): number {
  const pa = parseJalaliKey(a);
  const pb = parseJalaliKey(b);
  return j2d(pb.jy, pb.jm, pb.jd) - j2d(pa.jy, pa.jm, pa.jd);
}

/** 0 = Saturday (شنبه), 1 = Sunday, ..., 6 = Friday (جمعه) */
export function getPersianWeekdayIndex(key: string): number {
  const { jy, jm, jd } = parseJalaliKey(key);
  const date = jalaliToGregorian(jy, jm, jd);
  // JS getDay(): 0 = Sun, 1 = Mon, ..., 6 = Sat
  return (date.getDay() + 1) % 7;
}

export function getPersianWeekdayName(key: string): string {
  return PERSIAN_WEEKDAYS[getPersianWeekdayIndex(key)];
}

export function getWeekStartKey(key: string): string {
  return addDays(key, -getPersianWeekdayIndex(key));
}

export function getWeekKeys(key: string): string[] {
  const start = getWeekStartKey(key);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export interface MonthCell {
  key: string;
  day: number;
  isCurrentMonth: boolean;
  isFriday: boolean;
}

export function getMonthGridCells(jy: number, jm: number): MonthCell[] {
  const firstKey = formatJalaliKey(jy, jm, 1);
  const startOffset = getPersianWeekdayIndex(firstKey); // 0..6 (Sat..Fri)
  const daysInMonth = jalaliMonthLength(jy, jm);
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: MonthCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const key = addDays(firstKey, i - startOffset);
    const parsed = parseJalaliKey(key);
    cells.push({
      key,
      day: parsed.jd,
      isCurrentMonth: parsed.jy === jy && parsed.jm === jm,
      isFriday: i % 7 === 6,
    });
  }
  return cells;
}

export function shiftMonth(jy: number, jm: number, delta: number): { jy: number; jm: number } {
  let total = jy * 12 + (jm - 1) + delta;
  const newJy = Math.floor(total / 12);
  const newJm = ((total % 12) + 12) % 12 + 1;
  return { jy: newJy, jm: newJm };
}

export function formatJalaliFull(key: string, includeYear = false): string {
  const { jy, jm, jd } = parseJalaliKey(key);
  const wd = getPersianWeekdayName(key);
  const base = `${wd}، ${toPersianDigits(jd)} ${PERSIAN_MONTHS[jm - 1]}`;
  return includeYear ? `${base} ${toPersianDigits(jy)}` : base;
}

export function formatJalaliShort(key: string): string {
  const { jm, jd } = parseJalaliKey(key);
  return `${toPersianDigits(jd)} ${PERSIAN_MONTHS[jm - 1]}`;
}

export function formatJalaliMonthYear(jy: number, jm: number): string {
  return `${PERSIAN_MONTHS[jm - 1]} ${toPersianDigits(jy)}`;
}

export function formatMinutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${toPersianDigits(String(h).padStart(2, '0'))}:${toPersianDigits(String(m).padStart(2, '0'))}`;
}

export function minutesToInputValue(minutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function inputValueToMinutes(value: string): number {
  const [h, m] = value.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(24 * 60, h * 60 + m));
}

export function formatDurationPersian(minutes: number): string {
  if (minutes <= 0) return '۰ دقیقه';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours > 0 && mins === 30) {
    return `${toPersianDigits(hours)} ساعت و نیم`;
  }
  if (hours > 0 && mins > 0) {
    return `${toPersianDigits(hours)} ساعت و ${toPersianDigits(mins)} دقیقه`;
  }
  if (hours > 0) {
    return `${toPersianDigits(hours)} ساعت`;
  }
  return `${toPersianDigits(mins)} دقیقه`;
}

export function formatRelativeDayLabel(key: string, todayKey: string): string {
  const diff = diffDays(todayKey, key);
  if (diff === 0) return 'امروز';
  if (diff === 1) return 'فردا';
  if (diff === 2) return 'پس‌فردا';
  if (diff === -1) return 'دیروز';
  return getPersianWeekdayName(key);
}
