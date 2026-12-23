import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  Clock,
  MapPin,
  Repeat,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  CalendarEvent,
  CategoryId,
  EventTemplate,
  NlpSheetInitialState,
  RecurrenceType,
} from '../types';
import { CATEGORIES, CATEGORY_LIST, RECURRENCE_LABELS } from '../data/seed';
import {
  addDays,
  formatJalaliFull,
  formatMinutesToTime,
  inputValueToMinutes,
  minutesToInputValue,
  toPersianDigits,
} from '../utils/jalali';
import { parsePersianEventText } from '../utils/nlpParser';
import { findConflicts, suggestAlternativeSlots } from '../utils/scheduling';

type EditableField = 'title' | 'date' | 'time' | 'location' | 'category' | 'recurrence' | null;

interface NlpQuickAddSheetProps {
  open: boolean;
  initial: NlpSheetInitialState | null;
  todayKey: string;
  events: CalendarEvent[];
  templates: EventTemplate[];
  settings: AppSettings;
  onClose: () => void;
  onSave: (event: Omit<CalendarEvent, 'id'>, existingId?: string) => void;
  onDelete?: (id: string) => void;
}

const DEFAULT_DEMO_TEXT =
  'فردا ساعت ۵ عصر با آقای رضایی به مدت یک ساعت و نیم در دفتر مرکزی';

export const NlpQuickAddSheet: React.FC<NlpQuickAddSheetProps> = ({
  open,
  initial,
  todayKey,
  events,
  templates,
  settings,
  onClose,
  onSave,
  onDelete,
}) => {
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayKey);
  const [startMinutes, setStartMinutes] = useState(17 * 60);
  const [endMinutes, setEndMinutes] = useState(18 * 60 + 30);
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<CategoryId>('work');
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [activeEditor, setActiveEditor] = useState<EditableField>(null);
  const [manualOverride, setManualOverride] = useState(false);

  const isEdit = initial?.mode === 'edit' && Boolean(initial.eventId);

  // Initialize state whenever the sheet opens
  useEffect(() => {
    if (!open || !initial) return;
    setActiveEditor(null);

    if (initial.mode === 'edit' && initial.eventId) {
      setManualOverride(true);
      setText(initial.title || '');
      setTitle(initial.title || 'رویداد');
      setDate(initial.date || todayKey);
      setStartMinutes(initial.startMinutes ?? 9 * 60);
      setEndMinutes(initial.endMinutes ?? 10 * 60);
      setLocation(initial.location || '');
      setCategory(initial.category || 'work');
      setRecurrence(initial.recurrence || 'none');
      setReminderEnabled(initial.reminderEnabled ?? settings.globalReminderEnabled);
      return;
    }

    if (initial.text && initial.text.trim()) {
      const parsed = parsePersianEventText(initial.text, todayKey);
      setManualOverride(false);
      setText(initial.text);
      setTitle(parsed.title);
      setDate(parsed.date);
      setStartMinutes(parsed.startMinutes);
      setEndMinutes(parsed.endMinutes);
      setLocation(parsed.location);
      setCategory(parsed.category);
      setRecurrence(parsed.recurrence);
      setReminderEnabled(settings.globalReminderEnabled);
      return;
    }

    if (initial.startMinutes !== undefined && initial.endMinutes !== undefined) {
      // Opened from a free slot "+ رزرو" or timeline gap
      setManualOverride(true);
      setText('');
      setTitle('');
      setDate(initial.date || todayKey);
      setStartMinutes(initial.startMinutes);
      setEndMinutes(initial.endMinutes);
      setLocation('');
      setCategory('work');
      setRecurrence('none');
      setReminderEnabled(settings.globalReminderEnabled);
      setActiveEditor('title');
      return;
    }

    // Fresh open from FAB: pre-fill the signature Stitch NLP sentence so conflict detection is immediately visible
    const demoParsed = parsePersianEventText(DEFAULT_DEMO_TEXT, todayKey);
    setManualOverride(false);
    setText(DEFAULT_DEMO_TEXT);
    setTitle(demoParsed.title);
    setDate(demoParsed.date);
    setStartMinutes(demoParsed.startMinutes);
    setEndMinutes(demoParsed.endMinutes);
    setLocation(demoParsed.location);
    setCategory(demoParsed.category);
    setRecurrence(demoParsed.recurrence);
    setReminderEnabled(settings.globalReminderEnabled);
  }, [open, initial, todayKey, settings.globalReminderEnabled]);

  const handleTextChange = (nextText: string) => {
    setText(nextText);
    if (!isEdit && nextText.trim()) {
      const parsed = parsePersianEventText(nextText, todayKey);
      if (!manualOverride) {
        setTitle(parsed.title);
        setDate(parsed.date);
        setStartMinutes(parsed.startMinutes);
        setEndMinutes(parsed.endMinutes);
        setLocation(parsed.location);
        setCategory(parsed.category);
        setRecurrence(parsed.recurrence);
      } else if (!title) {
        setTitle(parsed.title);
      }
    }
  };

  const applyTemplate = (tplText: string) => {
    const parsed = parsePersianEventText(tplText, todayKey);
    setManualOverride(false);
    setText(tplText);
    setTitle(parsed.title);
    setDate(parsed.date);
    setStartMinutes(parsed.startMinutes);
    setEndMinutes(parsed.endMinutes);
    setLocation(parsed.location);
    setCategory(parsed.category);
    setRecurrence(parsed.recurrence);
    setActiveEditor(null);
  };

  const conflicts = useMemo(
    () =>
      findConflicts(
        events,
        date,
        startMinutes,
        endMinutes,
        isEdit ? initial?.eventId : undefined
      ),
    [events, date, startMinutes, endMinutes, isEdit, initial?.eventId]
  );

  const durationMinutes = Math.max(15, endMinutes - startMinutes);

  const suggestions = useMemo(() => {
    if (conflicts.length === 0) return [];
    return suggestAlternativeSlots(
      events,
      date,
      startMinutes,
      durationMinutes,
      settings.workStartMinutes,
      settings.workEndMinutes,
      isEdit ? initial?.eventId : undefined
    );
  }, [
    conflicts.length,
    events,
    date,
    startMinutes,
    durationMinutes,
    settings.workStartMinutes,
    settings.workEndMinutes,
    isEdit,
    initial?.eventId,
  ]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = (title || text).trim() || 'رویداد جدید';
    const safeEnd = endMinutes > startMinutes ? endMinutes : Math.min(24 * 60, startMinutes + 60);
    onSave(
      {
        title: finalTitle,
        date,
        startMinutes,
        endMinutes: safeEnd,
        location: location.trim(),
        category,
        recurrence,
        reminderEnabled,
        reminderMinutesBefore: settings.defaultReminderMinutes,
      },
      isEdit ? initial?.eventId : undefined
    );
    onClose();
  };

  const quickDates = Array.from({ length: 14 }, (_, i) => addDays(todayKey, i - 1));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <main
        role="dialog"
        aria-label={isEdit ? 'ویرایش رویداد' : 'ثبت هوشمند رویداد'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-light-surface dark:bg-dark-surface border-t sm:border border-light-outline dark:border-dark-outline rounded-t-3xl sm:rounded-3xl px-4 sm:px-5 pt-3 pb-6 flex flex-col gap-4 max-h-[92vh] overflow-y-auto sheet-enter"
      >
        {/* Drag handle */}
        <div className="flex justify-center sm:hidden">
          <span
            className="w-10 h-1 rounded-full bg-light-outline dark:bg-dark-outline"
            aria-hidden="true"
          />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles
              className="w-5 h-5 text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            />
            <h1 className="text-[20px] font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEdit ? 'ویرایش رویداد' : 'ثبت هوشمند رویداد'}
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنل"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Stage 1: Natural Language Input */}
          {!isEdit && (
            <div className="flex flex-col gap-2">
              <label
                htmlFor="nlp-textarea"
                className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                رویداد خود را به زبان ساده بنویسید
              </label>
              <textarea
                id="nlp-textarea"
                rows={2}
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="مثلاً: فردا ساعت ۵ عصر جلسه با آقای رضایی به مدت یک ساعت و نیم در دفتر مرکزی"
                className="w-full px-3.5 py-2.5 rounded-xl bg-light-surface-variant dark:bg-dark-surface-variant border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface text-[14px] leading-6 focus:border-light-primary dark:focus:border-dark-primary outline-none resize-none"
              />

              {/* Templates row */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                  قالب‌ها:
                </span>
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.text)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface text-[12px] font-medium hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors cursor-pointer"
                  >
                    <span className={`w-2 h-2 rounded-full ${CATEGORIES[tpl.category].dotClass}`} />
                    <span>{tpl.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stage 2: Structured Live Preview with Editable Chips */}
          <section
            aria-label="پیش‌نمایش ساختاریافته"
            className="bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline rounded-2xl p-3.5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                اطلاعات استخراج‌شده (برای ویرایش لمس کنید)
              </span>
              {!isEdit && (
                <span className="text-[12px] font-medium text-light-primary dark:text-dark-primary shrink-0">
                  تحلیل خودکار
                </span>
              )}
            </div>

            {/* Editable Title inline */}
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setManualOverride(true);
              }}
              placeholder="عنوان رویداد..."
              aria-label="عنوان رویداد"
              className="w-full px-3 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary outline-none"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveEditor(activeEditor === 'date' ? null : 'date')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-medium cursor-pointer transition-colors ${
                  activeEditor === 'date'
                    ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface dark:bg-dark-surface border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
                <span>{formatJalaliFull(date)}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveEditor(activeEditor === 'time' ? null : 'time')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-medium tabular-nums cursor-pointer transition-colors ${
                  activeEditor === 'time'
                    ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface dark:bg-dark-surface border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
                <span>
                  {formatMinutesToTime(startMinutes)} تا {formatMinutesToTime(endMinutes)} (
                  {toPersianDigits(durationMinutes)} دقیقه)
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveEditor(activeEditor === 'location' ? null : 'location')
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-medium cursor-pointer transition-colors ${
                  activeEditor === 'location'
                    ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface dark:bg-dark-surface border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
                <span>{location || 'افزودن مکان'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveEditor(activeEditor === 'category' ? null : 'category')
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-medium cursor-pointer transition-colors ${
                  activeEditor === 'category'
                    ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface dark:bg-dark-surface border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${CATEGORIES[category].dotClass}`} />
                <span>دسته: {CATEGORIES[category].label}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveEditor(activeEditor === 'recurrence' ? null : 'recurrence')
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-medium cursor-pointer transition-colors ${
                  activeEditor === 'recurrence'
                    ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface dark:bg-dark-surface border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <Repeat className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                <span>{RECURRENCE_LABELS[recurrence]}</span>
              </button>

              <button
                type="button"
                onClick={() => setReminderEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-medium cursor-pointer transition-colors ${
                  reminderEnabled
                    ? 'bg-light-surface dark:bg-dark-surface border-light-primary/50 dark:border-dark-primary/50 text-light-on-surface dark:text-dark-on-surface'
                    : 'bg-light-surface dark:bg-dark-surface border-light-outline dark:border-dark-outline text-light-on-surface-variant dark:text-dark-on-surface-variant line-through'
                }`}
              >
                <Bell className="w-3.5 h-3.5 text-light-primary dark:text-dark-primary" />
                <span>{reminderEnabled ? 'یادآوری روشن' : 'یادآوری خاموش'}</span>
              </button>
            </div>

            {/* Inline Chip Editors */}
            {activeEditor === 'date' && (
              <div className="pt-2 border-t border-light-outline dark:border-dark-outline flex gap-1.5 overflow-x-auto pb-1">
                {quickDates.map((dKey) => (
                  <button
                    key={dKey}
                    type="button"
                    onClick={() => {
                      setDate(dKey);
                      setManualOverride(true);
                      setActiveEditor(null);
                    }}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer ${
                      dKey === date
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {formatJalaliFull(dKey)}
                  </button>
                ))}
              </div>
            )}

            {activeEditor === 'time' && (
              <div className="pt-2 border-t border-light-outline dark:border-dark-outline grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>شروع</span>
                  <input
                    type="time"
                    value={minutesToInputValue(startMinutes)}
                    onChange={(e) => {
                      const nextStart = inputValueToMinutes(e.target.value);
                      setStartMinutes(nextStart);
                      if (endMinutes <= nextStart) {
                        setEndMinutes(Math.min(24 * 60, nextStart + 60));
                      }
                      setManualOverride(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-[13px] tabular-nums text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>پایان</span>
                  <input
                    type="time"
                    value={minutesToInputValue(endMinutes)}
                    onChange={(e) => {
                      const nextEnd = inputValueToMinutes(e.target.value);
                      if (nextEnd > startMinutes) {
                        setEndMinutes(nextEnd);
                        setManualOverride(true);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-[13px] tabular-nums text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>
              </div>
            )}

            {activeEditor === 'location' && (
              <div className="pt-2 border-t border-light-outline dark:border-dark-outline">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setManualOverride(true);
                  }}
                  placeholder="مکان رویداد (مثلاً: دفتر مرکزی، اتاق جلسات)"
                  autoFocus
                  className="w-full px-3 py-2 rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-[13px] text-light-on-surface dark:text-dark-on-surface outline-none focus:border-light-primary"
                />
              </div>
            )}

            {activeEditor === 'category' && (
              <div className="pt-2 border-t border-light-outline dark:border-dark-outline flex flex-wrap gap-2">
                {CATEGORY_LIST.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setManualOverride(true);
                      setActiveEditor(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer ${
                      category === cat.id
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        category === cat.id ? 'bg-white' : cat.dotClass
                      }`}
                    />
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>
            )}

            {activeEditor === 'recurrence' && (
              <div className="pt-2 border-t border-light-outline dark:border-dark-outline flex flex-wrap gap-2">
                {(['none', 'daily', 'weekly', 'monthly'] as RecurrenceType[]).map((rec) => (
                  <button
                    key={rec}
                    type="button"
                    onClick={() => {
                      setRecurrence(rec);
                      setManualOverride(true);
                      setActiveEditor(null);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer ${
                      recurrence === rec
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {RECURRENCE_LABELS[rec]}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Stage 3: Real-time Conflict Alert Banner */}
          {conflicts.length > 0 && (
            <section
              aria-live="polite"
              className="bg-light-error-container dark:bg-dark-error-container border border-light-error dark:border-dark-error rounded-2xl p-3.5 flex flex-col gap-2.5 fade-enter"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="w-5 h-5 text-light-on-error-container dark:text-dark-on-error-container shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-[13px] leading-6 text-light-on-error-container dark:text-dark-on-error-container tabular-nums">
                  این زمان با رویداد «{conflicts[0].title} -{' '}
                  {formatMinutesToTime(conflicts[0].startMinutes)} تا{' '}
                  {formatMinutesToTime(conflicts[0].endMinutes)}» هم‌پوشانی دارد.
                </p>
              </div>

              {suggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-medium text-light-on-error-container dark:text-dark-on-error-container">
                    پیشنهاد زمان آزاد:
                  </span>
                  {suggestions.map((slot) => (
                    <button
                      key={`${slot.startMinutes}-${slot.endMinutes}`}
                      type="button"
                      onClick={() => {
                        setStartMinutes(slot.startMinutes);
                        setEndMinutes(slot.endMinutes);
                        setManualOverride(true);
                      }}
                      className="px-3 py-1 rounded-full bg-light-surface dark:bg-dark-surface border border-light-error dark:border-dark-error text-light-on-surface dark:text-dark-on-surface text-[12px] font-medium tabular-nums cursor-pointer hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors"
                    >
                      {formatMinutesToTime(slot.startMinutes)} تا{' '}
                      {formatMinutesToTime(slot.endMinutes)}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2.5">
            {isEdit && onDelete && initial?.eventId && (
              <button
                type="button"
                onClick={() => {
                  onDelete(initial.eventId!);
                  onClose();
                }}
                aria-label="حذف رویداد"
                className="inline-flex items-center justify-center px-4 py-3 rounded-xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container hover:opacity-90 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{isEdit ? 'ذخیره تغییرات' : 'تایید و ثبت رویداد'}</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
