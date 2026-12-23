import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CalendarEvent,
  CalendarViewMode,
  CategoryId,
  NlpSheetInitialState,
} from '../types';
import { CATEGORIES, CATEGORY_LIST } from '../data/seed';
import {
  formatJalaliFull,
  formatJalaliMonthYear,
  formatMinutesToTime,
  getMonthGridCells,
  getPersianWeekdayIndex,
  getWeekKeys,
  parseJalaliKey,
  PERSIAN_WEEKDAYS_SHORT,
  shiftMonth,
  toPersianDigits,
} from '../utils/jalali';
import { getEventsForDate } from '../utils/scheduling';
import { EventCard } from './EventCard';

interface CalendarViewProps {
  todayKey: string;
  selectedDate: string;
  onSelectDate: (key: string) => void;
  events: CalendarEvent[];
  onOpenExport: () => void;
  onOpenNlpSheet: (initial: NlpSheetInitialState) => void;
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onBulkDelete: (ids: string[]) => void;
  onDuplicateEvent: (event: CalendarEvent) => void;
  onToggleReminder: (id: string) => void;
}

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 08:00 to 22:00

export const CalendarView: React.FC<CalendarViewProps> = ({
  todayKey,
  selectedDate,
  onSelectDate,
  events,
  onOpenExport,
  onOpenNlpSheet,
  onEditEvent,
  onDeleteEvent,
  onBulkDelete,
  onDuplicateEvent,
  onToggleReminder,
}) => {
  const initialParsed = parseJalaliKey(selectedDate);
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [displayYear, setDisplayYear] = useState(initialParsed.jy);
  const [displayMonth, setDisplayMonth] = useState(initialParsed.jm);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (selectedCategory !== 'all' && ev.category !== selectedCategory) return false;
      if (q) {
        const hay = `${ev.title} ${ev.location} ${CATEGORIES[ev.category].label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, selectedCategory, searchQuery]);

  const monthCells = useMemo(
    () => getMonthGridCells(displayYear, displayMonth),
    [displayYear, displayMonth]
  );

  const weekKeys = useMemo(() => getWeekKeys(selectedDate), [selectedDate]);

  const dayEvents = useMemo(
    () => getEventsForDate(filteredEvents, selectedDate),
    [filteredEvents, selectedDate]
  );

  const handleShiftMonth = (delta: number) => {
    const next = shiftMonth(displayYear, displayMonth, delta);
    setDisplayYear(next.jy);
    setDisplayMonth(next.jm);
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleMultiSelect = () => {
    if (multiSelectMode) {
      setMultiSelectMode(false);
      setSelectedIds([]);
    } else {
      setMultiSelectMode(true);
    }
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    onBulkDelete(selectedIds);
    setSelectedIds([]);
    setMultiSelectMode(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-28 lg:pb-10">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 pt-2">
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[22px] sm:text-[24px] font-bold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
              {formatJalaliMonthYear(displayYear, displayMonth)}
            </h1>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                aria-label="ماه قبل"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                aria-label="ماه بعد"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            تقویم شمسی و مدیریت رویدادها
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenExport}
            aria-label="خروجی جدولی و گزارش"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline transition-colors cursor-pointer"
          >
            <Table2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleToggleMultiSelect}
            aria-label="انتخاب گروهی"
            aria-pressed={multiSelectMode}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors cursor-pointer ${
              multiSelectMode
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline'
            }`}
          >
            <ListChecks className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Segmented Control & Filters */}
      <section className="flex flex-col gap-3">
        <div
          role="tablist"
          aria-label="نمای تقویم"
          className="grid grid-cols-3 p-1 rounded-xl bg-light-surface-variant dark:bg-dark-surface-variant max-w-md"
        >
          {([
            { id: 'day', label: 'روز' },
            { id: 'week', label: 'هفته' },
            { id: 'month', label: 'ماه' },
          ] as Array<{ id: CalendarViewMode; label: string }>).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(tab.id)}
                className={`py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
          {/* Category Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              aria-pressed={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              همه
            </button>
            {CATEGORY_LIST.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${active ? 'bg-white' : cat.dotClass}`}
                    aria-hidden="true"
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="flex items-center gap-2 bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-xl px-3 py-1.5 sm:w-64 shrink-0">
            <Search className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در عنوان یا مکان..."
              className="w-full bg-transparent border-0 outline-none text-[13px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="پاک کردن جستجو"
                className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Area: Month/Week/Day view + Selected Day List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          {viewMode === 'month' && (
            <section aria-label="نمای ماهانه تقویم">
              <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-3 sm:p-4 flex flex-col gap-2">
                <div className="grid grid-cols-7 text-center text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant pb-1.5 border-b border-light-outline dark:border-dark-outline">
                  {PERSIAN_WEEKDAYS_SHORT.map((wd, idx) => (
                    <span
                      key={wd}
                      className={
                        idx === 6
                          ? 'text-light-on-error-container dark:text-dark-on-error-container'
                          : ''
                      }
                    >
                      {wd}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center tabular-nums">
                  {monthCells.map((cell) => {
                    const cellEvents = getEventsForDate(filteredEvents, cell.key);
                    const isSelected = cell.key === selectedDate;
                    const isToday = cell.key === todayKey;

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => {
                          onSelectDate(cell.key);
                          const p = parseJalaliKey(cell.key);
                          if (p.jy !== displayYear || p.jm !== displayMonth) {
                            setDisplayYear(p.jy);
                            setDisplayMonth(p.jm);
                          }
                        }}
                        className={`flex flex-col items-center justify-start gap-1 py-2 min-h-[52px] rounded-xl transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : isToday
                            ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                            : 'hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                        }`}
                      >
                        <span
                          className={`text-[13px] font-medium leading-5 ${
                            isSelected
                              ? 'text-light-on-primary dark:text-dark-on-primary font-bold'
                              : !cell.isCurrentMonth
                              ? 'text-light-on-surface-variant/50 dark:text-dark-on-surface-variant/50'
                              : cell.isFriday
                              ? 'text-light-on-error-container dark:text-dark-on-error-container'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {toPersianDigits(cell.day)}
                        </span>

                        {cellEvents.length > 0 && (
                          <div className="flex items-center justify-center gap-0.5">
                            {cellEvents.length === 1 ? (
                              <span
                                className={`w-4 h-1 rounded-full ${
                                  isSelected
                                    ? 'bg-light-on-primary dark:bg-dark-on-primary'
                                    : CATEGORIES[cellEvents[0].category].dotClass
                                }`}
                              />
                            ) : (
                              cellEvents.slice(0, 3).map((ev) => (
                                <span
                                  key={ev.id}
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isSelected
                                      ? 'bg-light-on-primary dark:bg-dark-on-primary'
                                      : CATEGORIES[ev.category].dotClass
                                  }`}
                                />
                              ))
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {viewMode === 'week' && (
            <section aria-label="نمای هفتگی تقویم">
              <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-3 flex flex-col gap-2.5">
                {weekKeys.map((key) => {
                  const wdIdx = getPersianWeekdayIndex(key);
                  const keyEvents = getEventsForDate(filteredEvents, key);
                  const isSelected = key === selectedDate;
                  return (
                    <div
                      key={key}
                      onClick={() => onSelectDate(key)}
                      className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/30 dark:bg-dark-primary-container/20'
                          : 'border-light-outline dark:border-dark-outline hover:bg-light-surface-variant/40 dark:hover:bg-dark-surface-variant/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`text-[13px] font-semibold ${
                            wdIdx === 6
                              ? 'text-light-on-error-container dark:text-dark-on-error-container'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {formatJalaliFull(key)}
                        </span>
                        <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {toPersianDigits(keyEvents.length)} رویداد
                        </span>
                      </div>
                      {keyEvents.length === 0 ? (
                        <p className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          بدون رویداد
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {keyEvents.map((ev) => (
                            <span
                              key={ev.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditEvent(ev);
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline text-[12px] text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors"
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${CATEGORIES[ev.category].dotClass}`}
                              />
                              <span className="tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {formatMinutesToTime(ev.startMinutes)}
                              </span>
                              <span className="truncate max-w-[160px]">{ev.title}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {viewMode === 'day' && (
            <section aria-label="نمای روزانه ساعتی">
              <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-3 flex flex-col divide-y divide-light-outline dark:divide-dark-outline">
                {HOURS.map((hour) => {
                  const slotStart = hour * 60;
                  const slotEnd = (hour + 1) * 60;
                  const overlapping = dayEvents.filter(
                    (ev) => ev.startMinutes < slotEnd && ev.endMinutes > slotStart
                  );
                  return (
                    <div key={hour} className="flex items-start gap-3 py-2.5 min-h-[48px]">
                      <span className="w-12 text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums pt-0.5 shrink-0">
                        {formatMinutesToTime(slotStart)}
                      </span>
                      <div className="flex-1 flex flex-col gap-1.5">
                        {overlapping.length === 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenNlpSheet({
                                mode: 'create',
                                date: selectedDate,
                                startMinutes: slotStart,
                                endMinutes: slotEnd,
                              })
                            }
                            className="w-full text-right text-[12px] text-light-on-surface-variant/60 dark:text-dark-on-surface-variant/60 hover:text-light-primary dark:hover:text-dark-primary transition-colors py-0.5 cursor-pointer"
                          >
                            + ثبت رویداد در این ساعت
                          </button>
                        ) : (
                          overlapping.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => onEditEvent(ev)}
                              className="w-full text-right flex items-center gap-2 px-3 py-1.5 rounded-lg bg-light-surface-variant dark:bg-dark-surface-variant hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors cursor-pointer"
                            >
                              <span
                                className={`w-1.5 h-5 rounded-full ${CATEGORIES[ev.category].bgClass} shrink-0`}
                              />
                              <span className="text-[13px] font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                                {ev.title}
                              </span>
                              <span className="mr-auto text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                                {formatMinutesToTime(ev.startMinutes)}–
                                {formatMinutesToTime(ev.endMinutes)}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Selected Day Events List */}
        <main className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              برنامه {formatJalaliFull(selectedDate)}
            </h2>
            {multiSelectMode && selectedIds.length > 0 && (
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-[12px] font-medium cursor-pointer shrink-0 tabular-nums"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف {toPersianDigits(selectedIds.length)} مورد</span>
              </button>
            )}
          </div>

          {dayEvents.length === 0 ? (
            <div className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-6 text-center flex flex-col items-center gap-2">
              <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                رویدادی برای این روز و فیلتر انتخاب‌شده یافت نشد.
              </p>
              <button
                type="button"
                onClick={() => onOpenNlpSheet({ mode: 'create', date: selectedDate })}
                className="text-[13px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                + ثبت رویداد جدید
              </button>
            </div>
          ) : (
            dayEvents.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                displayDate={selectedDate}
                multiSelectMode={multiSelectMode}
                selected={selectedIds.includes(ev.id)}
                onToggleSelect={toggleSelectId}
                onEdit={onEditEvent}
                onDelete={onDeleteEvent}
                onDuplicate={onDuplicateEvent}
                onToggleReminder={onToggleReminder}
              />
            ))
          )}
        </main>
      </div>
    </div>
  );
};
