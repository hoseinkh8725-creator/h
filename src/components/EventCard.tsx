import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  Copy,
  MapPin,
  MoreVertical,
  Pencil,
  Repeat,
  Trash2,
} from 'lucide-react';
import type { CalendarEvent } from '../types';
import { CATEGORIES, RECURRENCE_LABELS } from '../data/seed';
import { formatMinutesToTime } from '../utils/jalali';

interface EventCardProps {
  event: CalendarEvent;
  displayDate?: string;
  multiSelectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (id: string) => void;
  onDuplicate: (event: CalendarEvent) => void;
  onToggleReminder: (id: string) => void;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  multiSelectMode = false,
  selected = false,
  onToggleSelect,
  onEdit,
  onDelete,
  onDuplicate,
  onToggleReminder,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const category = CATEGORIES[event.category];

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const LocationIcon = event.category === 'study' ? BookOpen : MapPin;

  return (
    <article
      className={`group relative bg-light-surface dark:bg-dark-surface border rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors duration-150 ${
        selected
          ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/40 dark:bg-dark-primary-container/25'
          : 'border-light-outline dark:border-dark-outline hover:border-light-primary/40 dark:hover:border-dark-primary/40'
      }`}
    >
      <div
        className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
        onClick={() => {
          if (multiSelectMode && onToggleSelect) {
            onToggleSelect(event.id);
          } else {
            onEdit(event);
          }
        }}
      >
        {multiSelectMode && (
          <input
            type="checkbox"
            checked={selected}
            onChange={(e) => {
              e.stopPropagation();
              onToggleSelect?.(event.id);
            }}
            onClick={(e) => e.stopPropagation()}
            aria-label={`انتخاب ${event.title}`}
            className="w-5 h-5 rounded border-light-outline dark:border-dark-outline text-light-primary focus:ring-light-primary shrink-0 cursor-pointer accent-[#0E6BA8]"
          />
        )}

        <span
          className={`w-1 self-stretch min-h-[44px] rounded-full ${category.bgClass} shrink-0`}
          aria-hidden="true"
        />

        <div className="flex flex-col items-end shrink-0 tabular-nums w-12">
          <span className="text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface leading-5">
            {formatMinutesToTime(event.startMinutes)}
          </span>
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-4">
            {formatMinutesToTime(event.endMinutes)}
          </span>
        </div>

        <div className="flex flex-col gap-1 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
              {event.title}
            </h3>
            {event.reminderEnabled && (
              <Bell
                className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary shrink-0"
                aria-label="یادآوری فعال"
              />
            )}
            {event.recurrence !== 'none' && (
              <span
                className="inline-flex items-center gap-0.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                title={`تکرار: ${RECURRENCE_LABELS[event.recurrence]}`}
              >
                <Repeat className="w-3 h-3" aria-hidden="true" />
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant min-w-0">
            {event.location ? (
              <span className="inline-flex items-center gap-1 min-w-0 truncate">
                <LocationIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{event.location}</span>
              </span>
            ) : (
              <span className="text-[12px]">{category.label}</span>
            )}
          </div>
        </div>
      </div>

      {!multiSelectMode && (
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
            aria-label="گزینه‌های رویداد"
            aria-expanded={menuOpen}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute left-0 top-10 z-40 w-44 bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-xl shadow-lg py-1.5 fade-enter"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(event);
                }}
                className="w-full px-3 py-2 text-right text-[13px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center gap-2 cursor-pointer"
              >
                <Pencil className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                <span>ویرایش رویداد</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleReminder(event.id);
                }}
                className="w-full px-3 py-2 text-right text-[13px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center gap-2 cursor-pointer"
              >
                {event.reminderEnabled ? (
                  <>
                    <BellOff className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                    <span>خاموش کردن یادآوری</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                    <span>فعال‌سازی یادآوری</span>
                  </>
                )}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onDuplicate(event);
                }}
                className="w-full px-3 py-2 text-right text-[13px] text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                <span>تکثیر رویداد</span>
              </button>
              <div className="my-1 h-px bg-light-outline dark:bg-dark-outline" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(event.id);
                }}
                className="w-full px-3 py-2 text-right text-[13px] text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف</span>
              </button>
            </div>
          )}
        </div>
      )}
    </article>
  );
};
