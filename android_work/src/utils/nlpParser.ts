import type { CategoryId, ParsedEventDraft, RecurrenceType } from '../types';
import {
  addDays,
  formatJalaliKey,
  getPersianWeekdayIndex,
  jalaliMonthLength,
  parseJalaliKey,
  PERSIAN_MONTHS,
  toEnglishDigits,
} from './jalali';

const WORD_NUMBERS: Record<string, number> = {
  یک: 1,
  یه: 1,
  دو: 2,
  سه: 3,
  چهار: 4,
  پنج: 5,
  شش: 6,
  شیش: 6,
  هفت: 7,
  هشت: 8,
  نه: 9,
  ده: 10,
  یازده: 11,
  دوازده: 12,
};

const WEEKDAY_TOKENS: Array<{ patterns: string[]; index: number }> = [
  { patterns: ['پنج‌شنبه', 'پنجشنبه', 'پنج شنبه'], index: 5 },
  { patterns: ['چهارشنبه', 'چهار شنبه'], index: 4 },
  { patterns: ['سه‌شنبه', 'سه شنبه', 'سشنبه'], index: 3 },
  { patterns: ['یک‌شنبه', 'یکشنبه', 'یک شنبه'], index: 1 },
  { patterns: ['دوشنبه', 'دو شنبه'], index: 2 },
  { patterns: ['جمعه'], index: 6 },
  { patterns: ['شنبه'], index: 0 },
];

export function parsePersianEventText(
  rawInput: string,
  baseDateKey: string
): ParsedEventDraft {
  const normalized = toEnglishDigits(rawInput.trim())
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ');

  let date = baseDateKey;
  let startMinutes = 17 * 60;
  let durationMinutes = 60;
  let location = '';
  let recurrence: RecurrenceType = 'none';
  let category: CategoryId = 'work';

  // --- 1. Detect Recurrence ---
  if (/(هر روز|روزانه)/.test(normalized)) {
    recurrence = 'daily';
  } else if (/(هر هفته|هفتگی)/.test(normalized)) {
    recurrence = 'weekly';
  } else if (/(هر ماه|ماهانه)/.test(normalized)) {
    recurrence = 'monthly';
  }

  // --- 2. Detect Date ---
  let dateMatched = false;
  const baseParsed = parseJalaliKey(baseDateKey);

  // Explicit Jalali date: e.g., "4 دی" or "15 بهمن"
  for (let mIdx = 0; mIdx < PERSIAN_MONTHS.length; mIdx++) {
    const mName = PERSIAN_MONTHS[mIdx];
    const re = new RegExp(`(\\d{1,2})\\s+${mName}(?:\\s+(\\d{4}))?`);
    const match = normalized.match(re);
    if (match) {
      const jy = match[2] ? Number(match[2]) : baseParsed.jy;
      const jm = mIdx + 1;
      const maxDay = jalaliMonthLength(jy, jm);
      const jd = Math.max(1, Math.min(maxDay, Number(match[1])));
      date = formatJalaliKey(jy, jm, jd);
      dateMatched = true;
      break;
    }
  }

  if (!dateMatched) {
    if (/(پس فردا|پس‌فردا)/.test(normalized)) {
      date = addDays(baseDateKey, 2);
      dateMatched = true;
    } else if (/فردا/.test(normalized)) {
      date = addDays(baseDateKey, 1);
      dateMatched = true;
    } else if (/(امروز|امشب)/.test(normalized)) {
      date = baseDateKey;
      dateMatched = true;
    }
  }

  if (!dateMatched) {
    for (const wd of WEEKDAY_TOKENS) {
      const found = wd.patterns.some((p) => normalized.includes(p.replace(/\u200c/g, ' ')));
      if (found) {
        const currentWd = getPersianWeekdayIndex(baseDateKey);
        let diff = wd.index - currentWd;
        if (diff <= 0) diff += 7;
        date = addDays(baseDateKey, diff);
        break;
      }
    }
  }

  // --- 3. Detect Duration ---
  let durationFound = false;
  const halfAndHourMatch = normalized.match(
    /(?:به مدت\s*)?(یک|یه|دو|سه|چهار|\d+)\s*ساعت\s*و\s*نیم/
  );
  if (halfAndHourMatch) {
    const h = WORD_NUMBERS[halfAndHourMatch[1]] ?? Number(halfAndHourMatch[1]);
    durationMinutes = Math.round((h + 0.5) * 60);
    durationFound = true;
  } else if (/(?:به مدت\s*)?(?:نیم\s*ساعت|یک\s*و\s*نیم)/.test(normalized)) {
    durationMinutes = normalized.includes('یک و نیم') ? 90 : 30;
    durationFound = true;
  } else {
    const hMinMatch = normalized.match(
      /(?:به مدت\s*)?(\d+|یک|یه|دو|سه|چهار)\s*ساعت(?:\s*و\s*(\d+)\s*دقیقه)?/
    );
    if (hMinMatch) {
      const h = WORD_NUMBERS[hMinMatch[1]] ?? Number(hMinMatch[1]);
      const m = hMinMatch[2] ? Number(hMinMatch[2]) : 0;
      durationMinutes = Math.max(15, h * 60 + m);
      durationFound = true;
    } else {
      const minOnlyMatch = normalized.match(/(?:به مدت\s*)?(\d+)\s*دقیقه/);
      if (minOnlyMatch) {
        durationMinutes = Math.max(15, Number(minOnlyMatch[1]));
        durationFound = true;
      }
    }
  }

  // --- 4. Detect Time (start & optional range "تا ...") ---
  let timeFound = false;
  const rangeMatch = normalized.match(
    /ساعت\s*(\d{1,2})(?:[:.](\d{2}))?\s*(?:تا|-|الی)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(صبح|ظهر|عصر|شب|بعد از ظهر)?/
  );
  if (rangeMatch) {
    let sh = Number(rangeMatch[1]);
    const sm = rangeMatch[2] ? Number(rangeMatch[2]) : 0;
    let eh = Number(rangeMatch[3]);
    const em = rangeMatch[4] ? Number(rangeMatch[4]) : 0;
    const period = rangeMatch[5];
    if (period === 'عصر' || period === 'شب' || period === 'بعد از ظهر') {
      if (sh < 12) sh += 12;
      if (eh < 12) eh += 12;
    }
    startMinutes = Math.min(23 * 60 + 45, sh * 60 + sm);
    const endCandidate = eh * 60 + em;
    if (endCandidate > startMinutes) {
      durationMinutes = endCandidate - startMinutes;
      durationFound = true;
    }
    timeFound = true;
  } else {
    const singleTimeMatch = normalized.match(
      /ساعت\s*(\d{1,2})(?:[:.](\d{2})|\s*و\s*نیم)?\s*(صبح|ظهر|عصر|شب|بعد از ظهر|بعدازظهر)?/
    );
    if (singleTimeMatch) {
      let h = Number(singleTimeMatch[1]);
      let m = 0;
      if (singleTimeMatch[2]) {
        m = Number(singleTimeMatch[2]);
      } else if (singleTimeMatch[0].includes('و نیم')) {
        m = 30;
      }
      const period = singleTimeMatch[3];
      if (period === 'عصر' || period === 'بعد از ظهر' || period === 'بعدازظهر') {
        if (h < 12) h += 12;
      } else if (period === 'شب') {
        if (h >= 1 && h < 12) h += 12;
      } else if (period === 'صبح' && h === 12) {
        h = 0;
      } else if (!period && normalized.includes('امشب') && h >= 1 && h < 12) {
        h += 12;
      }
      startMinutes = Math.min(23 * 60 + 45, Math.max(0, h * 60 + m));
      timeFound = true;
    }
  }

  if (!timeFound) {
    if (normalized.includes('امشب')) startMinutes = 20 * 60;
    else if (normalized.includes('صبح')) startMinutes = 9 * 60;
    else if (normalized.includes('ظهر')) startMinutes = 13 * 60;
    else if (normalized.includes('عصر')) startMinutes = 17 * 60;
  }

  if (!durationFound) {
    if (/(مطالعه|کتاب)/.test(normalized)) durationMinutes = 45;
    else durationMinutes = 60;
  }

  const endMinutes = Math.min(24 * 60, startMinutes + durationMinutes);

  // --- 5. Detect Location ---
  const locationMatch = normalized.match(
    /(?:^|\s)(?:در|توی|تو)\s+([^،,]+?)(?=\s+(?:ساعت|به مدت|از|تا|هر روز|هر هفته|هر ماه|روزانه|هفتگی|ماهانه)|$)/
  );
  if (locationMatch) {
    location = locationMatch[1].trim();
  }

  // --- 6. Detect Category ---
  if (/(فوری|ضروری|اورژانسی|مهلت|ددلاین|مهم)/.test(normalized)) {
    category = 'urgent';
  } else if (/(باشگاه|ورزش|دویدن|شنا|یوگا|دکتر|پزشک|بیمارستان|آزمایش|دندانپزشک|دارو)/.test(normalized)) {
    category = 'health';
  } else if (/(مطالعه|کتاب|درس|کلاس|آموزش|امتحان|تمرین|دوره|پروژه درسی|یادگیری)/.test(normalized)) {
    category = 'study';
  } else if (/(جلسه|هم اندیشی|دفتر|شرکت|قرارداد|فروش|تیم|مشتری|گزارش|مدیر|مصاحبه|آقای|خانم|پروژه)/.test(normalized)) {
    category = 'work';
  } else {
    category = 'personal';
  }

  // --- 7. Clean Title ---
  let title = normalized
    .replace(/(پس فردا|پس‌فردا|فردا|امروز|امشب)/g, '')
    .replace(/(هر روز|روزانه|هر هفته|هفتگی|هر ماه|ماهانه)/g, '')
    .replace(/ساعت\s*\d{1,2}(?:[:.]\d{2}|\s*و\s*نیم)?\s*(?:(?:تا|-|الی)\s*\d{1,2}(?:[:.]\d{2})?)?\s*(?:صبح|ظهر|عصر|شب|بعد از ظهر|بعدازظهر)?/g, '')
    .replace(/(?:به مدت\s*)?(?:یک|یه|دو|سه|چهار|\d+)?\s*ساعت(?:\s*و\s*(?:نیم|\d+\s*دقیقه))?/g, '')
    .replace(/(?:به مدت\s*)?نیم\s*ساعت/g, '')
    .replace(/(?:به مدت\s*)?\d+\s*دقیقه/g, '')
    .replace(/(?:^|\s)(?:در|توی|تو)\s+[^،,]+/g, '')
    .replace(/(پنج شنبه|پنجشنبه|چهارشنبه|چهار شنبه|سه شنبه|سشنبه|یک شنبه|یکشنبه|دوشنبه|دو شنبه|جمعه|شنبه)/g, '');

  for (const mName of PERSIAN_MONTHS) {
    title = title.replace(new RegExp(`\\d{1,2}\\s+${mName}(?:\\s+\\d{4})?`, 'g'), '');
  }

  title = title.replace(/[،,]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!title) {
    title = 'رویداد جدید';
  } else if (title.startsWith('با ') && (category === 'work' || normalized.includes('جلسه'))) {
    title = `جلسه ${title}`;
  }

  return {
    title,
    date,
    startMinutes,
    endMinutes,
    location,
    category,
    recurrence,
  };
}
