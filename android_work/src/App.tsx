import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  Plus,
  RotateCcw,
  Settings,
  Table2,
} from 'lucide-react';
import type {
  ActiveTab,
  AppSettings,
  CalendarEvent,
  EventTemplate,
  NlpSheetInitialState,
} from './types';
import {
  CATEGORIES,
  DEFAULT_SETTINGS,
  DEFAULT_TODAY_KEY,
  SEED_EVENTS,
  SEED_TEMPLATES,
} from './data/seed';
import { HomeDashboard } from './components/HomeDashboard';
import { CalendarView } from './components/CalendarView';
import { FreeSlotsFinder } from './components/FreeSlotsFinder';
import { SettingsView } from './components/SettingsView';
import { NlpQuickAddSheet } from './components/NlpQuickAddSheet';
import { ExportSheet } from './components/ExportSheet';
import { SearchModal } from './components/SearchModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { formatJalaliShort, formatMinutesToTime, toPersianDigits } from './utils/jalali';

const STORAGE_KEYS = {
  events: 'smart_calendar_events_v1',
  templates: 'smart_calendar_templates_v1',
  settings: 'smart_calendar_settings_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  Icon: typeof CalendarDays;
}> = [
  { id: 'home', label: 'خانه', Icon: CalendarDays },
  { id: 'calendar', label: 'تقویم', Icon: CalendarRange },
  { id: 'free-slots', label: 'زمان آزاد', Icon: CalendarCheck2 },
  { id: 'settings', label: 'تنظیمات', Icon: Settings },
];

interface SnackbarState {
  message: string;
  undoEvents?: CalendarEvent[];
}

interface PendingDelete {
  ids: string[];
  label: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedDate, setSelectedDate] = useState<string>(DEFAULT_TODAY_KEY);

  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    loadJson<CalendarEvent[]>(STORAGE_KEYS.events, SEED_EVENTS)
  );
  const [templates, setTemplates] = useState<EventTemplate[]>(() =>
    loadJson<EventTemplate[]>(STORAGE_KEYS.templates, SEED_TEMPLATES)
  );
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [nlpSheet, setNlpSheet] = useState<{
    open: boolean;
    initial: NlpSheetInitialState | null;
  }>({ open: false, initial: null });
  const [exportOpen, setExportOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [printPayload, setPrintPayload] = useState<{
    title: string;
    rows: Array<CalendarEvent & { instanceDate: string }>;
  } | null>(null);

  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);
  const snackbarTimerRef = useRef<number | null>(null);

  // Sync persistence to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
    } catch {
      // Ignore quota errors
    }
  }, [events]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.templates, JSON.stringify(templates));
    } catch {
      // Ignore quota errors
    }
  }, [templates]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  // Apply light/dark/system theme class on <html>
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isDark =
    settings.theme === 'dark' || (settings.theme === 'system' && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const showSnackbar = useCallback(
    (message: string, undoEvents?: CalendarEvent[]) => {
      if (snackbarTimerRef.current) {
        window.clearTimeout(snackbarTimerRef.current);
      }
      setSnackbar({ message, undoEvents });
      snackbarTimerRef.current = window.setTimeout(() => {
        setSnackbar(null);
        snackbarTimerRef.current = null;
      }, undoEvents ? 5500 : 3000);
    },
    []
  );

  const notify = useCallback(
    (message: string) => showSnackbar(message),
    [showSnackbar]
  );

  const handleUndo = () => {
    if (!snackbar?.undoEvents) return;
    setEvents(snackbar.undoEvents);
    if (snackbarTimerRef.current) {
      window.clearTimeout(snackbarTimerRef.current);
      snackbarTimerRef.current = null;
    }
    setSnackbar({ message: 'آخرین تغییر با موفقیت بازگردانی شد.' });
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbar(null);
      snackbarTimerRef.current = null;
    }, 2500);
  };

  const handleToggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: isDark ? 'light' : 'dark',
    }));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleOpenNlpSheet = (initial: NlpSheetInitialState) => {
    setNlpSheet({ open: true, initial });
  };

  const handleSaveEvent = (
    draft: Omit<CalendarEvent, 'id'>,
    existingId?: string
  ) => {
    const previousSnapshot = events;
    if (existingId) {
      setEvents((prev) =>
        prev.map((ev) => (ev.id === existingId ? { ...draft, id: existingId } : ev))
      );
      setSelectedDate(draft.date);
      showSnackbar('تغییرات رویداد ذخیره شد.', previousSnapshot);
    } else {
      const id = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setEvents((prev) => [...prev, { ...draft, id }]);
      setSelectedDate(draft.date);
      showSnackbar('رویداد جدید ثبت شد.', previousSnapshot);
    }
  };

  const handleEditEvent = (event: CalendarEvent) => {
    handleOpenNlpSheet({
      mode: 'edit',
      eventId: event.id,
      title: event.title,
      date: event.date,
      startMinutes: event.startMinutes,
      endMinutes: event.endMinutes,
      location: event.location,
      category: event.category,
      recurrence: event.recurrence,
      reminderEnabled: event.reminderEnabled,
      reminderMinutesBefore: event.reminderMinutesBefore,
    });
  };

  const requestDeleteEvent = (id: string) => {
    const ev = events.find((e) => e.id === id);
    setPendingDelete({
      ids: [id],
      label: ev ? `«${ev.title}»` : 'این رویداد',
    });
  };

  const requestBulkDelete = (ids: string[]) => {
    if (ids.length === 0) return;
    setPendingDelete({
      ids,
      label: `${toPersianDigits(ids.length)} رویداد انتخاب‌شده`,
    });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const previousSnapshot = events;
    const idSet = new Set(pendingDelete.ids);
    setEvents((prev) => prev.filter((ev) => !idSet.has(ev.id)));
    const msg =
      pendingDelete.ids.length === 1
        ? 'رویداد حذف شد.'
        : `${toPersianDigits(pendingDelete.ids.length)} رویداد حذف شد.`;
    setPendingDelete(null);
    showSnackbar(msg, previousSnapshot);
  };

  const handleDuplicateEvent = (event: CalendarEvent) => {
    const previousSnapshot = events;
    const copy: CalendarEvent = {
      ...event,
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${event.title} (کپی)`,
    };
    setEvents((prev) => [...prev, copy]);
    showSnackbar('رویداد تکثیر شد.', previousSnapshot);
  };

  const handleToggleReminder = (id: string) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === id ? { ...ev, reminderEnabled: !ev.reminderEnabled } : ev
      )
    );
  };

  const handleAddTemplate = (tpl: Omit<EventTemplate, 'id'>) => {
    setTemplates((prev) => [...prev, { ...tpl, id: `tpl-${Date.now()}` }]);
  };

  const handleDeleteTemplate = (id: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    notify('قالب حذف شد.');
  };

  const handleRestoreBackup = (data: {
    events: CalendarEvent[];
    templates?: EventTemplate[];
    settings?: Partial<AppSettings>;
  }) => {
    const previousSnapshot = events;
    setEvents(data.events);
    if (data.templates) setTemplates(data.templates);
    if (data.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
    showSnackbar('اطلاعات بازیابی شد.', previousSnapshot);
  };

  const printableRows = useMemo(() => {
    if (printPayload) return printPayload.rows;
    return [...events]
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes)
      .map((ev) => ({ ...ev, instanceDate: ev.date }));
  }, [events, printPayload]);

  return (
    <div className="min-h-screen bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <OfflineIndicator />

      {/* Main Responsive Shell: RTL Sidebar on Desktop + Bottom Nav on Mobile */}
      <div className="min-h-screen max-w-7xl mx-auto flex flex-col lg:flex-row no-print">
        {/* Desktop Sidebar Rail */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-light-surface dark:bg-dark-surface border-l border-light-outline dark:border-dark-outline p-5 justify-between">
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-2.5 px-2">
              <span className="w-9 h-9 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary inline-flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5" />
              </span>
              <span className="text-[18px] font-extrabold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                تقویم هوشمند
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleOpenNlpSheet({ mode: 'create', date: selectedDate })}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[14px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>ثبت هوشمند</span>
            </button>

            <nav aria-label="ناوبری اصلی دسکتاپ" className="flex flex-col gap-1.5">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveTab(id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-semibold'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-2">
            <PWAInstallButton variant="sidebar" onNotify={notify} />
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-light-outline dark:border-dark-outline text-[13px] font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant transition-colors cursor-pointer"
            >
              <Table2 className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
              <span>خروجی جدولی و گزارش</span>
            </button>
          </div>
        </aside>

        {/* Active View Content */}
        <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-4">
          {activeTab === 'home' && (
            <HomeDashboard
              todayKey={DEFAULT_TODAY_KEY}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              events={events}
              templates={templates}
              settings={settings}
              isDark={isDark}
              onToggleTheme={handleToggleTheme}
              onOpenNlpSheet={handleOpenNlpSheet}
              onOpenSearch={() => setSearchOpen(true)}
              onEditEvent={handleEditEvent}
              onDeleteEvent={requestDeleteEvent}
              onDuplicateEvent={handleDuplicateEvent}
              onToggleReminder={handleToggleReminder}
              onNotify={notify}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              todayKey={DEFAULT_TODAY_KEY}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              events={events}
              onOpenExport={() => setExportOpen(true)}
              onOpenNlpSheet={handleOpenNlpSheet}
              onEditEvent={handleEditEvent}
              onDeleteEvent={requestDeleteEvent}
              onBulkDelete={requestBulkDelete}
              onDuplicateEvent={handleDuplicateEvent}
              onToggleReminder={handleToggleReminder}
            />
          )}

          {activeTab === 'free-slots' && (
            <FreeSlotsFinder
              todayKey={DEFAULT_TODAY_KEY}
              events={events}
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onOpenNlpSheet={handleOpenNlpSheet}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              templates={templates}
              events={events}
              onUpdateSettings={handleUpdateSettings}
              onAddTemplate={handleAddTemplate}
              onDeleteTemplate={handleDeleteTemplate}
              onRestoreBackup={handleRestoreBackup}
              onOpenExport={() => setExportOpen(true)}
              onNotify={notify}
            />
          )}
        </div>
      </div>

      {/* Mobile Floating Action Button (bottom-left thumb zone in RTL) */}
      <button
        type="button"
        onClick={() => handleOpenNlpSheet({ mode: 'create', date: selectedDate })}
        className="lg:hidden fixed bottom-20 left-4 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold shadow-md border border-light-outline/40 dark:border-dark-outline/40 cursor-pointer no-print"
      >
        <Plus className="w-5 h-5" aria-hidden="true" />
        <span>ثبت هوشمند</span>
      </button>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="ناوبری اصلی"
        className="lg:hidden fixed bottom-0 inset-x-0 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border-t border-light-outline dark:border-dark-outline z-20 no-print"
      >
        <div className="grid grid-cols-4 py-2 max-w-lg mx-auto">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                  active
                    ? 'text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <span
                  className={`px-4 py-1 rounded-full inline-flex items-center justify-center transition-colors ${
                    active
                      ? 'bg-light-primary-container dark:bg-dark-primary-container'
                      : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-medium whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Sheets & Modals */}
      <NlpQuickAddSheet
        open={nlpSheet.open}
        initial={nlpSheet.initial}
        todayKey={DEFAULT_TODAY_KEY}
        events={events}
        templates={templates}
        settings={settings}
        onClose={() => setNlpSheet({ open: false, initial: null })}
        onSave={handleSaveEvent}
        onDelete={requestDeleteEvent}
      />

      <ExportSheet
        open={exportOpen}
        todayKey={DEFAULT_TODAY_KEY}
        selectedDate={selectedDate}
        events={events}
        onClose={() => setExportOpen(false)}
        onNotify={notify}
        onPrintRange={(rows, title) => setPrintPayload({ rows, title })}
      />

      <SearchModal
        open={searchOpen}
        events={events}
        onClose={() => setSearchOpen(false)}
        onSelectEvent={(ev) => {
          setSelectedDate(ev.date);
          handleEditEvent(ev);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="تایید حذف"
        description={`آیا از حذف ${pendingDelete?.label || 'این مورد'} مطمئن هستید؟ پس از حذف نیز می‌توانید عملیات را برگردانید.`}
        confirmLabel="بله، حذف شود"
        cancelLabel="انصراف"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Undo Snackbar */}
      {snackbar && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-surface text-[13px] font-medium shadow-xl fade-enter whitespace-nowrap no-print"
        >
          <span>{snackbar.message}</span>
          {snackbar.undoEvents && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-semibold hover:opacity-90 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازگردانی</span>
            </button>
          )}
        </div>
      )}

      {/* Print-only clean PDF report */}
      <div className="hidden print-only p-8 text-black" dir="rtl">
        <h1 className="text-2xl font-bold mb-4">
          {printPayload?.title || 'گزارش برنامه تقویم هوشمند'}
        </h1>
        <table className="w-full text-right border-collapse border border-gray-300">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 p-2">تاریخ</th>
              <th className="border border-gray-300 p-2">ساعت</th>
              <th className="border border-gray-300 p-2">عنوان</th>
              <th className="border border-gray-300 p-2">دسته</th>
              <th className="border border-gray-300 p-2">مکان</th>
            </tr>
          </thead>
          <tbody>
            {printableRows.map((ev) => (
              <tr key={`${ev.id}-${ev.instanceDate}`}>
                <td className="border border-gray-300 p-2">
                  {formatJalaliShort(ev.instanceDate)}
                </td>
                <td className="border border-gray-300 p-2">
                  {formatMinutesToTime(ev.startMinutes)} -{' '}
                  {formatMinutesToTime(ev.endMinutes)}
                </td>
                <td className="border border-gray-300 p-2">{ev.title}</td>
                <td className="border border-gray-300 p-2">
                  {CATEGORIES[ev.category].label}
                </td>
                <td className="border border-gray-300 p-2">{ev.location || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
