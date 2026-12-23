import React, { useMemo, useState } from 'react';
import { Calendar, Search, X } from 'lucide-react';
import type { CalendarEvent } from '../types';
import { CATEGORIES } from '../data/seed';
import { formatJalaliFull, formatMinutesToTime } from '../utils/jalali';

interface SearchModalProps {
  open: boolean;
  events: CalendarEvent[];
  onClose: () => void;
  onSelectEvent: (event: CalendarEvent) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  events,
  onClose,
  onSelectEvent,
}) => {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...events].sort(
      (a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes
    );
    if (!q) return sorted.slice(0, 8);
    return sorted.filter((ev) => {
      const hay = `${ev.title} ${ev.location} ${CATEGORIES[ev.category].label}`.toLowerCase();
      return hay.includes(q);
    });
  }, [events, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 backdrop-blur-xs p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="جستجو در رویدادها"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-3xl p-4 flex flex-col gap-3 max-h-[75vh] sheet-enter"
      >
        <div className="flex items-center gap-2 bg-light-surface-variant dark:bg-dark-surface-variant rounded-2xl px-3.5 py-2.5">
          <Search className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی عنوان، مکان یا دسته‌بندی..."
            autoFocus
            className="w-full bg-transparent border-0 outline-none text-[14px] text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جستجو"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-outline dark:hover:bg-dark-outline cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2 overflow-y-auto">
          {results.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              نتیجه‌ای با این عبارت یافت نشد.
            </p>
          ) : (
            results.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  onSelectEvent(ev);
                  onClose();
                }}
                className="w-full text-right flex items-center justify-between gap-3 p-3 rounded-xl bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-1 h-9 rounded-full ${CATEGORIES[ev.category].bgClass} shrink-0`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {ev.title}
                    </span>
                    <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate tabular-nums">
                      {formatJalaliFull(ev.date)} • {formatMinutesToTime(ev.startMinutes)} تا{' '}
                      {formatMinutesToTime(ev.endMinutes)}
                    </span>
                  </div>
                </div>
                <Calendar className="w-4 h-4 text-light-on-surface-variant shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
