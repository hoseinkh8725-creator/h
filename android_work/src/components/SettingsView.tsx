import React, { useRef, useState } from 'react';
import {
  BellRing,
  ChevronLeft,
  CloudCog,
  Download,
  Palette,
  Plus,
  Table2,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import type {
  AppSettings,
  CalendarEvent,
  CategoryId,
  EventTemplate,
  ThemeMode,
} from '../types';
import { CATEGORIES, CATEGORY_LIST } from '../data/seed';
import { formatJalaliShort, getTodayJalaliKey } from '../utils/jalali';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  templates: EventTemplate[];
  events: CalendarEvent[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddTemplate: (tpl: Omit<EventTemplate, 'id'>) => void;
  onDeleteTemplate: (id: string) => void;
  onRestoreBackup: (data: {
    events: CalendarEvent[];
    templates?: EventTemplate[];
    settings?: Partial<AppSettings>;
  }) => void;
  onOpenExport: () => void;
  onNotify: (message: string) => void;
}

const REMINDER_OPTIONS = [
  { minutes: 10, label: '۱۰ دقیقه قبل' },
  { minutes: 30, label: '۳۰ دقیقه قبل' },
  { minutes: 60, label: '۱ ساعت قبل' },
  { minutes: 1440, label: '۱ روز قبل' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  templates,
  events,
  onUpdateSettings,
  onAddTemplate,
  onDeleteTemplate,
  onRestoreBackup,
  onOpenExport,
  onNotify,
}) => {
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [newTplText, setNewTplText] = useState('');
  const [newTplCategory, setNewTplCategory] = useState<CategoryId>('work');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadBackup = () => {
    const todayKey = getTodayJalaliKey();
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      jalaliDate: todayKey,
      events,
      templates,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-calendar-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onUpdateSettings({ lastBackupDate: '1405-10-03' });
    onNotify('فایل پشتیبان با موفقیت ذخیره شد.');
  };

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.events)) {
          onNotify('ساختار فایل پشتیبان نامعتبر است.');
          return;
        }
        onRestoreBackup({
          events: parsed.events,
          templates: Array.isArray(parsed.templates) ? parsed.templates : undefined,
          settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : undefined,
        });
        onNotify('اطلاعات از فایل پشتیبان بازیابی شد.');
      } catch {
        onNotify('خطا در خواندن فایل JSON. لطفاً فایل معتبر انتخاب کنید.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplName.trim() || !newTplText.trim()) return;
    onAddTemplate({
      name: newTplName.trim(),
      text: newTplText.trim(),
      category: newTplCategory,
    });
    setNewTplName('');
    setNewTplText('');
    onNotify('قالب جدید اضافه شد.');
  };

  return (
    <div className="flex flex-col gap-5 pb-28 lg:pb-10">
      {/* Header matching Settings.html */}
      <header className="flex items-center justify-between gap-3 pt-2">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[22px] sm:text-[24px] font-bold text-light-on-surface dark:text-dark-on-surface">
            تنظیمات و امکانات
          </h1>
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            سفارشی‌سازی یادآوری، قالب‌ها و پشتیبان‌گیری
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenExport}
          aria-label="خروجی جدولی"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline transition-colors cursor-pointer"
        >
          <Table2 className="w-5 h-5" />
        </button>
      </header>

      {/* Settings Cards Grid */}
      <main className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1: Global Smart Reminder */}
        <section className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BellRing className="w-5 h-5 text-light-primary dark:text-dark-primary" />
              <h2 className="text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                یادآوری عمومی هوشمند
              </h2>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.globalReminderEnabled}
                onChange={(e) =>
                  onUpdateSettings({ globalReminderEnabled: e.target.checked })
                }
                aria-label="فعال‌سازی یادآوری عمومی"
                className="w-5 h-5 rounded accent-[#0E6BA8] cursor-pointer"
              />
            </label>
          </div>
          <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            تمام رویدادها به‌طور خودکار بر اساس این زمان هشدار می‌دهند.
          </p>
          <div className="flex flex-wrap gap-2">
            {REMINDER_OPTIONS.map((opt) => {
              const active = settings.defaultReminderMinutes === opt.minutes;
              return (
                <button
                  key={opt.minutes}
                  type="button"
                  disabled={!settings.globalReminderEnabled}
                  onClick={() =>
                    onUpdateSettings({ defaultReminderMinutes: opt.minutes })
                  }
                  className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap ${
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
        </section>

        {/* Card 2: Templates */}
        <section
          role="button"
          tabIndex={0}
          onClick={() => setTemplatesModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setTemplatesModalOpen(true);
          }}
          className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-light-primary/50 dark:hover:border-dark-primary/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Zap className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0" />
            <div className="flex flex-col min-w-0">
              <h2 className="text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                قالب‌های آماده
              </h2>
              <span className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {templates.map((t) => t.name).join('، ') || 'افزودن قالب جدید'}
              </span>
            </div>
          </div>
          <ChevronLeft className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
        </section>

        {/* Card 3: Appearance & Theme */}
        <section className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <h2 className="text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
              ظاهر و نمایش
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'light', label: 'روشن' },
              { id: 'dark', label: 'تاریک' },
              { id: 'system', label: 'مطابق سیستم' },
            ] as Array<{ id: ThemeMode; label: string }>).map((opt) => {
              const active = settings.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: opt.id })}
                  className={`py-2.5 rounded-xl text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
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
          <div className="flex items-center justify-between pt-2.5 border-t border-light-outline dark:border-dark-outline">
            <span className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              دسته‌بندی‌های رنگی
            </span>
            <div className="flex items-center gap-2">
              {CATEGORY_LIST.map((cat) => (
                <span
                  key={cat.id}
                  title={cat.label}
                  className={`w-3.5 h-3.5 rounded-full ${cat.dotClass}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Card 4: Backup & Restore */}
        <section className="bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <CloudCog className="w-5 h-5 text-light-primary dark:text-dark-primary" />
              <h2 className="text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                پشتیبان‌گیری و بازیابی
              </h2>
            </div>
            <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              آخرین بکاپ:{' '}
              {settings.lastBackupDate
                ? formatJalaliShort(settings.lastBackupDate)
                : 'ندارد'}
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleUploadBackup}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>ذخیره فایل پشتیبان</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface text-[12px] font-medium hover:bg-light-outline dark:hover:bg-dark-outline transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>بازیابی از فایل</span>
            </button>
          </div>
        </section>
      </main>

      {/* Install PWA on Android / Desktop */}
      <PWAInstallButton variant="card" onNotify={onNotify} />

      {/* Templates Manager Modal */}
      {templatesModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setTemplatesModalOpen(false)}
        >
          <div
            role="dialog"
            aria-label="مدیریت قالب‌های آماده"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 max-h-[85vh] overflow-y-auto sheet-enter"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                <h2 className="text-[18px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  مدیریت قالب‌های آماده
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTemplatesModalOpen(false)}
                aria-label="بستن"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-light-background dark:bg-dark-background border border-light-outline dark:border-dark-outline"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        CATEGORIES[tpl.category].dotClass
                      }`}
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {tpl.name}
                      </span>
                      <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {tpl.text}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteTemplate(tpl.id)}
                    aria-label={`حذف قالب ${tpl.name}`}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateTemplate}
              className="flex flex-col gap-3 pt-3 border-t border-light-outline dark:border-dark-outline"
            >
              <span className="text-[13px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                افزودن قالب جدید
              </span>
              <input
                type="text"
                value={newTplName}
                onChange={(e) => setNewTplName(e.target.value)}
                placeholder="نام قالب (مثلاً: جلسه با مشتری)"
                required
                className="px-3.5 py-2.5 rounded-xl bg-light-surface-variant dark:bg-dark-surface-variant border border-light-outline dark:border-dark-outline text-[13px] text-light-on-surface dark:text-dark-on-surface"
              />
              <input
                type="text"
                value={newTplText}
                onChange={(e) => setNewTplText(e.target.value)}
                placeholder="متن هوشمند (مثلاً: فردا ساعت ۱۰ جلسه با مشتری در دفتر)"
                required
                className="px-3.5 py-2.5 rounded-xl bg-light-surface-variant dark:bg-dark-surface-variant border border-light-outline dark:border-dark-outline text-[13px] text-light-on-surface dark:text-dark-on-surface"
              />
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_LIST.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNewTplCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium cursor-pointer ${
                      newTplCategory === cat.id
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        newTplCategory === cat.id ? 'bg-white' : cat.dotClass
                      }`}
                    />
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold cursor-pointer hover:opacity-90"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن قالب</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
