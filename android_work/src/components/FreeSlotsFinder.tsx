import React, { useMemo, useState } from 'react';
import { CalendarCheck2, Plus } from 'lucide-react';
import type { AppSettings, CalendarEvent, NlpSheetInitialState } from '../types';
import {
  addDays,
  diffDays,
  formatDurationPersian,
  formatJalaliFull,
  formatMinutesToTime,
  inputValueToMinutes,
  minutesToInputValue,
  toPersianDigits,
} from '../utils/jalali';
import { findFreeSlotsForDate } from '../utils/scheduling';

type RangeOption = 'today' | 'tomorrow' | 'week' | 'custom';

interface FreeSlotsFinderProps {
  todayKey: string;
  events: CalendarEvent[];
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenNlpSheet: (initial: NlpSheetInitialState) => void;
}

const DURATION_OPTIONS = [
  { minutes: 30, label: '۳۰ دقیقه' },
  { minutes: 60, label: '۱ ساعت' },
  { minutes: 120, label: '۲ ساعت' },
  { minutes: 180, label: '۳ ساعت' },
];

export const FreeSlotsFinder: React.FC<FreeSlotsFinderProps> = ({
  todayKey,
  events,
  settings,
  onUpdateSettings,
  onOpenNlpSheet,
}) => {
  const [range, setRange] = useState<RangeOption>('tomorrow');
  const [minDuration, setMinDuration] = useState<number>(60);
  const [editingHours, setEditingHours] = useState(false);
  const [customDays, setCustomDays] = useState<number>(5);

  const dateKeys = useMemo(() => {
    if (range === 'today') return [todayKey];
    if (range === 'tomorrow') return [addDays(todayKey, 1)];
    if (range === 'week') {
      return Array.from({ length: 7 }, (_, i) => addDays(todayKey, i));
    }
    const count = Math.max(1, Math.min(30, customDays));
    return Array.from({ length: count }, (_, i) => addDays(todayKey, i));
  }, [range, todayKey, customDays]);

  const foundSlots = useMemo(() => {
    const all = dateKeys.flatMap((dateKey) =>
      findFreeSlotsForDate(
        events,
        dateKey,
        settings.workStartMinutes,
        settings.workEndMinutes,
        minDuration
      )
    );
    return all.sort(
      (a, b) => diffDays(b.date, a.date) || a.startMinutes - b.startMinutes
    );
  }, [dateKeys, events, settings.workStartMinutes, settings.workEndMinutes, minDuration]);

  return (
    <div className="flex flex-col gap-5 pb-28 lg:pb-10">
      {/* Header matching FreeSlotsFinder.html */}
      <header className="flex items-center justify-between gap-3 pt-2">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[22px] sm:text-[24px] font-bold text-light-on-surface dark:text-dark-on-surface">
            زمان‌های آزاد
          </h1>
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            یافتن هوشمند بازه‌های خالی برنامه
          </span>
        </div>
        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container shrink-0">
          <CalendarCheck2 className="w-5 h-5" />
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Filter Card */}
        <section
          aria-label="فیلترهای زمان آزاد"
          className="lg:col-span-5 bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex flex-col gap-4"
        >
          {/* Time Range */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              بازه زمانی
            </span>
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'today', label: 'امروز' },
                { id: 'tomorrow', label: 'فردا' },
                { id: 'week', label: 'این هفته' },
                { id: 'custom', label: 'بازه دلخواه' },
              ] as Array<{ id: RangeOption; label: string }>).map((opt) => {
                const active = range === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRange(opt.id)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {range === 'custom' && (
              <div className="flex items-center gap-2 pt-1">
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  از امروز تا
                </span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={customDays}
                  onChange={(e) => setCustomDays(Number(e.target.value) || 1)}
                  className="w-16 px-2.5 py-1 rounded-lg bg-light-surface-variant dark:bg-dark-surface-variant border border-light-outline dark:border-dark-outline text-[13px] text-center tabular-nums text-light-on-surface dark:text-dark-on-surface"
                />
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  روز آینده
                </span>
              </div>
            )}
          </div>

          {/* Minimum Duration */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              حداقل مدت زمان مورد نیاز
            </span>
            <div className="flex flex-wrap gap-2 tabular-nums">
              {DURATION_OPTIONS.map((opt) => {
                const active = minDuration === opt.minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMinDuration(opt.minutes)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Allowed Working Hours */}
          <div className="flex flex-col gap-2.5 pt-3 border-t border-light-outline dark:border-dark-outline">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                محدوده ساعات مجاز
              </span>
              <button
                type="button"
                onClick={() => setEditingHours((prev) => !prev)}
                className="text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline tabular-nums cursor-pointer"
              >
                {formatMinutesToTime(settings.workStartMinutes)} تا{' '}
                {formatMinutesToTime(settings.workEndMinutes)}
              </button>
            </div>

            {editingHours && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="flex flex-col gap-1 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>شروع</span>
                  <input
                    type="time"
                    value={minutesToInputValue(settings.workStartMinutes)}
                    onChange={(e) => {
                      const val = inputValueToMinutes(e.target.value);
                      if (val < settings.workEndMinutes - 60) {
                        onUpdateSettings({ workStartMinutes: val });
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-light-surface-variant dark:bg-dark-surface-variant border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface text-[13px] tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>پایان</span>
                  <input
                    type="time"
                    value={minutesToInputValue(settings.workEndMinutes)}
                    onChange={(e) => {
                      const val = inputValueToMinutes(e.target.value);
                      if (val > settings.workStartMinutes + 60) {
                        onUpdateSettings({ workEndMinutes: val });
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-light-surface-variant dark:bg-dark-surface-variant border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface text-[13px] tabular-nums"
                  />
                </label>
              </div>
            )}
          </div>
        </section>

        {/* Suggested Free Slots Output */}
        <main className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              بازه‌های پیشنهادی
            </h2>
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {toPersianDigits(foundSlots.length)} بازه یافت شد
            </span>
          </div>

          {foundSlots.length === 0 ? (
            <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-8 text-center">
              <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                بازه خالی با این مدت زمان در محدوده انتخاب‌شده یافت نشد. حداقل مدت زمان را کمتر کنید یا بازه را تغییر دهید.
              </p>
            </div>
          ) : (
            foundSlots.map((slot) => (
              <article
                key={`${slot.date}-${slot.startMinutes}-${slot.endMinutes}`}
                className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-1 h-11 rounded-full bg-light-success dark:bg-dark-success shrink-0"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h3 className="text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {formatMinutesToTime(slot.startMinutes)} تا{' '}
                      {formatMinutesToTime(slot.endMinutes)}
                    </h3>
                    <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {formatJalaliFull(slot.date)} • {formatDurationPersian(slot.durationMinutes)}{' '}
                      آزاد
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenNlpSheet({
                      mode: 'create',
                      date: slot.date,
                      startMinutes: slot.startMinutes,
                      endMinutes: Math.min(
                        slot.endMinutes,
                        slot.startMinutes + Math.max(minDuration, 60)
                      ),
                    })
                  }
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container text-[12px] font-semibold hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>رزرو</span>
                </button>
              </article>
            ))
          )}
        </main>
      </div>
    </div>
  );
};
