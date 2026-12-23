import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Mic,
  MicOff,
  Moon,
  PlusCircle,
  Search,
  Send,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  CalendarEvent,
  EventTemplate,
  NlpSheetInitialState,
} from '../types';
import { CATEGORIES } from '../data/seed';
import {
  formatDurationPersian,
  formatJalaliFull,
  formatMinutesToTime,
  formatRelativeDayLabel,
  getPersianWeekdayIndex,
  getWeekKeys,
  parseJalaliKey,
  PERSIAN_WEEKDAYS_SHORT,
  toPersianDigits,
} from '../utils/jalali';
import { findFreeSlotsForDate, getEventsForDate } from '../utils/scheduling';
import { EventCard } from './EventCard';

interface HomeDashboardProps {
  todayKey: string;
  selectedDate: string;
  onSelectDate: (key: string) => void;
  events: CalendarEvent[];
  templates: EventTemplate[];
  settings: AppSettings;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenNlpSheet: (initial: NlpSheetInitialState) => void;
  onOpenSearch: () => void;
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onDuplicateEvent: (event: CalendarEvent) => void;
  onToggleReminder: (id: string) => void;
  onNotify: (message: string) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  todayKey,
  selectedDate,
  onSelectDate,
  events,
  templates,
  settings,
  isDark,
  onToggleTheme,
  onOpenNlpSheet,
  onOpenSearch,
  onEditEvent,
  onDeleteEvent,
  onDuplicateEvent,
  onToggleReminder,
  onNotify,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const [isListening, setIsListening] = useState(false);

  const weekKeys = useMemo(() => getWeekKeys(selectedDate), [selectedDate]);
  const dayEvents = useMemo(
    () => getEventsForDate(events, selectedDate),
    [events, selectedDate]
  );

  const freeSlots = useMemo(
    () =>
      findFreeSlotsForDate(
        events,
        selectedDate,
        settings.workStartMinutes,
        settings.workEndMinutes,
        30
      ),
    [events, selectedDate, settings.workStartMinutes, settings.workEndMinutes]
  );

  const selectedParsed = parseJalaliKey(selectedDate);
  const relativeLabel = formatRelativeDayLabel(selectedDate, todayKey);

  // Build timeline items interleaving events and free gaps > 30 minutes
  const timelineItems = useMemo(() => {
    const items: Array<
      | { kind: 'event'; event: CalendarEvent }
      | { kind: 'gap'; start: number; end: number; duration: number; key: string }
    > = [];

    for (let i = 0; i < dayEvents.length; i++) {
      const ev = dayEvents[i];
      items.push({ kind: 'event', event: ev });

      if (i < dayEvents.length - 1) {
        const nextEv = dayEvents[i + 1];
        const gapDuration = nextEv.startMinutes - ev.endMinutes;
        if (gapDuration >= 30) {
          items.push({
            kind: 'gap',
            start: ev.endMinutes,
            end: nextEv.startMinutes,
            duration: gapDuration,
            key: `gap-${ev.endMinutes}-${nextEv.startMinutes}`,
          });
        }
      }
    }
    return items;
  }, [dayEvents]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickInput.trim();
    if (!trimmed) {
      onOpenNlpSheet({ mode: 'create', date: selectedDate });
      return;
    }
    onOpenNlpSheet({ mode: 'create', text: trimmed, date: selectedDate });
    setQuickInput('');
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      onNotify('مرورگر شما از ورودی صوتی پشتیبانی نمی‌کند؛ می‌توانید متن را تایپ کنید.');
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const recognition = new (SpeechRecognition as any)();
      recognition.lang = 'fa-IR';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setIsListening(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setQuickInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          onNotify('متن صوتی دریافت شد.');
        }
        setIsListening(false);
      };
      recognition.onerror = () => {
        setIsListening(false);
        onNotify('دریافت صدا ناموفق بود. دوباره تلاش کنید.');
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognition.start();
    } catch {
      setIsListening(false);
      onNotify('امکان فعال‌سازی میکروفون وجود ندارد.');
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-28 lg:pb-10">
      {/* Header matching HomeDashboard.html */}
      <header className="flex items-center justify-between gap-3 pt-2">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[26px] sm:text-[28px] leading-tight font-extrabold text-light-on-surface dark:text-dark-on-surface">
              {formatJalaliFull(selectedDate)}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container text-[12px] font-medium tabular-nums whitespace-nowrap shrink-0">
              {toPersianDigits(dayEvents.length)} رویداد
            </span>
          </div>
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {relativeLabel} • {toPersianDigits(selectedParsed.jy)}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="تغییر حالت روشن و تاریک"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="جستجو در رویدادها"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline transition-colors cursor-pointer"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Responsive Grid: Single column on mobile, balanced 2-column on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* 7-day Horizontal Week Strip */}
          <section aria-label="نوار تقویم هفتگی">
            <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-3 grid grid-cols-7 gap-1 text-center">
              {weekKeys.map((key) => {
                const parsed = parseJalaliKey(key);
                const wdIndex = getPersianWeekdayIndex(key);
                const isSelected = key === selectedDate;
                const isFriday = wdIndex === 6;
                const keyEvents = getEventsForDate(events, key);
                const firstCat = keyEvents[0] ? CATEGORIES[keyEvents[0].category] : null;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectDate(key)}
                    aria-current={isSelected ? 'date' : undefined}
                    className={`flex flex-col items-center gap-1 py-2.5 rounded-full transition-colors duration-150 cursor-pointer min-h-[68px] justify-center ${
                      isSelected
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : isFriday
                        ? 'text-light-on-error-container dark:text-dark-on-error-container hover:bg-light-error-container/50 dark:hover:bg-dark-error-container/40'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                    }`}
                  >
                    <span className="text-[12px] font-medium">
                      {PERSIAN_WEEKDAYS_SHORT[wdIndex]}
                    </span>
                    <span
                      className={`text-[13px] font-semibold tabular-nums ${
                        isSelected
                          ? 'text-light-on-primary dark:text-dark-on-primary'
                          : isFriday
                          ? 'text-light-on-error-container dark:text-dark-on-error-container'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {toPersianDigits(parsed.jd)}
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected
                          ? keyEvents.length > 0
                            ? 'bg-light-on-primary dark:bg-dark-on-primary'
                            : 'bg-transparent'
                          : firstCat
                          ? firstCat.dotClass
                          : 'bg-transparent'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Quick NLP Bar */}
          <section aria-label="ثبت سریع هوشمند">
            <form
              onSubmit={handleQuickSubmit}
              className="flex items-center gap-2 bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-xl p-1.5 pr-3.5 focus-within:border-light-primary dark:focus-within:border-dark-primary transition-colors"
            >
              <Sparkles
                className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              />
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="مثلاً: فردا ساعت ۵ جلسه با آقای رضایی..."
                className="w-full bg-transparent border-0 outline-none text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant text-[14px] py-2"
              />
              {quickInput && (
                <button
                  type="button"
                  onClick={() => setQuickInput('')}
                  aria-label="پاک کردن متن"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label={isListening ? 'توقف ضبط صوتی' : 'ورود صوتی'}
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full shrink-0 transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-light-error-container text-light-error dark:bg-dark-error-container dark:text-dark-error'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <button
                type="submit"
                aria-label="تحلیل و ثبت سریع"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Send className="w-4 h-4 -scale-x-100" />
              </button>
            </form>
          </section>

          {/* Timeline Event Cards + Smart Free Gaps */}
          <main className="flex flex-col gap-3">
            {timelineItems.length === 0 ? (
              <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-8 flex flex-col items-center justify-center text-center gap-3">
                <span className="w-12 h-12 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-primary dark:text-dark-primary inline-flex items-center justify-center">
                  <CalendarPlus className="w-6 h-6" />
                </span>
                <div className="flex flex-col gap-1">
                  <h2 className="text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                    برنامه‌ای برای این روز ثبت نشده است
                  </h2>
                  <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    با یک جمله ساده اولین رویداد خود را اضافه کنید.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenNlpSheet({ mode: 'create', date: selectedDate })}
                  className="mt-1 px-4 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  افزودن رویداد جدید
                </button>
              </div>
            ) : (
              timelineItems.map((item) => {
                if (item.kind === 'event') {
                  return (
                    <EventCard
                      key={item.event.id}
                      event={item.event}
                      displayDate={selectedDate}
                      onEdit={onEditEvent}
                      onDelete={onDeleteEvent}
                      onDuplicate={onDuplicateEvent}
                      onToggleReminder={onToggleReminder}
                    />
                  );
                }

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      onOpenNlpSheet({
                        mode: 'create',
                        date: selectedDate,
                        startMinutes: item.start,
                        endMinutes: Math.min(item.end, item.start + 60),
                      })
                    }
                    className="flex items-center gap-3 py-1 group cursor-pointer w-full"
                  >
                    <span className="flex-1 h-px bg-light-outline dark:bg-dark-outline" />
                    <span className="px-3 py-1 rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container text-[12px] font-medium inline-flex items-center gap-1.5 group-hover:opacity-90 transition-opacity tabular-nums whitespace-nowrap">
                      <PlusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {formatDurationPersian(item.duration)} آزاد (
                        {formatMinutesToTime(item.start)} تا {formatMinutesToTime(item.end)})
                      </span>
                    </span>
                    <span className="flex-1 h-px bg-light-outline dark:bg-dark-outline" />
                  </button>
                );
              })
            )}
          </main>
        </div>

        {/* Desktop companion column for balanced spaciousness */}
        <aside className="hidden lg:flex lg:col-span-4 flex-col gap-4">
          <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                بازه‌های آزاد امروز
              </h2>
              <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {toPersianDigits(freeSlots.length)} بازه
              </span>
            </div>
            {freeSlots.length === 0 ? (
              <p className="text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                در محدوده ساعات کاری شما بازه خالی باقی نمانده است.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {freeSlots.slice(0, 4).map((slot) => (
                  <button
                    key={`${slot.startMinutes}-${slot.endMinutes}`}
                    type="button"
                    onClick={() =>
                      onOpenNlpSheet({
                        mode: 'create',
                        date: selectedDate,
                        startMinutes: slot.startMinutes,
                        endMinutes: Math.min(slot.endMinutes, slot.startMinutes + 60),
                      })
                    }
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline hover:border-light-success dark:hover:border-dark-success transition-colors cursor-pointer text-right"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-1 h-8 rounded-full bg-light-success dark:bg-dark-success shrink-0" />
                      <div className="flex flex-col">
                        <span className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {formatMinutesToTime(slot.startMinutes)} تا{' '}
                          {formatMinutesToTime(slot.endMinutes)}
                        </span>
                        <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {formatDurationPersian(slot.durationMinutes)}
                        </span>
                      </div>
                    </div>
                    <span className="text-[12px] font-medium text-light-on-success-container dark:text-dark-on-success-container bg-light-success-container dark:bg-dark-success-container px-2.5 py-1 rounded-full shrink-0">
                      + رزرو
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              قالب‌های سریع
            </h2>
            <div className="flex flex-wrap gap-2">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() =>
                    onOpenNlpSheet({
                      mode: 'create',
                      text: tpl.text,
                      date: selectedDate,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface text-[12px] font-medium hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors cursor-pointer"
                >
                  <span className={`w-2 h-2 rounded-full ${CATEGORIES[tpl.category].dotClass}`} />
                  <span>{tpl.name}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
