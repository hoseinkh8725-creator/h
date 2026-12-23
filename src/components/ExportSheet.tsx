import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileSpreadsheet,
  Printer,
  Table2,
  X,
} from 'lucide-react';
import type { CalendarEvent, ReportRange } from '../types';
import { CATEGORIES } from '../data/seed';
import {
  addDays,
  formatJalaliShort,
  formatMinutesToTime,
  getWeekStartKey,
  jalaliMonthLength,
  parseJalaliKey,
  formatJalaliKey,
} from '../utils/jalali';
import { getEventsInRange } from '../utils/scheduling';

interface ExportSheetProps {
  open: boolean;
  todayKey: string;
  selectedDate: string;
  events: CalendarEvent[];
  onClose: () => void;
  onNotify: (message: string) => void;
  onPrintRange?: (rows: Array<CalendarEvent & { instanceDate: string }>, title: string) => void;
}

export const ExportSheet: React.FC<ExportSheetProps> = ({
  open,
  todayKey,
  selectedDate,
  events,
  onClose,
  onNotify,
  onPrintRange,
}) => {
  const [range, setRange] = useState<ReportRange>('week');
  const [copied, setCopied] = useState(false);
  const [customDays, setCustomDays] = useState(14);

  const rangeBounds = useMemo(() => {
    if (range === 'today') return { start: selectedDate, end: selectedDate };
    if (range === 'week') {
      const start = getWeekStartKey(selectedDate);
      return { start, end: addDays(start, 6) };
    }
    if (range === 'month') {
      const { jy, jm } = parseJalaliKey(selectedDate);
      const len = jalaliMonthLength(jy, jm);
      return {
        start: formatJalaliKey(jy, jm, 1),
        end: formatJalaliKey(jy, jm, len),
      };
    }
    return { start: todayKey, end: addDays(todayKey, Math.max(1, customDays) - 1) };
  }, [range, selectedDate, todayKey, customDays]);

  const rows = useMemo(
    () => getEventsInRange(events, rangeBounds.start, rangeBounds.end),
    [events, rangeBounds]
  );

  if (!open) return null;

  const handleCopyText = async () => {
    if (rows.length === 0) {
      onNotify('رویدادی برای کپی در این بازه وجود ندارد.');
      return;
    }

    const header = 'تاریخ | ساعت | عنوان | دسته | مکان';
    const sep = '—'.repeat(32);
    const lines = rows.map(
      (r) =>
        `${formatJalaliShort(r.instanceDate)} | ${formatMinutesToTime(r.startMinutes)} | ${
          r.title
        } | ${CATEGORIES[r.category].label} | ${r.location || '—'}`
    );
    const payload = [header, sep, ...lines].join('\n');

    try {
      await navigator.clipboard.writeText(payload);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = payload;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }

    setCopied(true);
    onNotify('متن جدولی برای ایتا، بله، تلگرام و واتس‌اپ کپی شد.');
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCsv = () => {
    if (rows.length === 0) {
      onNotify('رویدادی برای خروجی CSV وجود ندارد.');
      return;
    }

    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const header = ['تاریخ', 'ساعت شروع', 'ساعت پایان', 'عنوان', 'دسته', 'مکان']
      .map(escapeCell)
      .join(',');
    const body = rows.map((r) =>
      [
        formatJalaliShort(r.instanceDate),
        formatMinutesToTime(r.startMinutes),
        formatMinutesToTime(r.endMinutes),
        r.title,
        CATEGORIES[r.category].label,
        r.location || '',
      ]
        .map(escapeCell)
        .join(',')
    );
    // Add UTF-8 BOM so Microsoft Excel properly renders Persian RTL text
    const csv = '\uFEFF' + [header, ...body].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schedule-report-${rangeBounds.start}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('فایل CSV با موفقیت دانلود شد.');
  };

  const handlePrintPdf = () => {
    const rangeLabel =
      range === 'today'
        ? 'گزارش امروز'
        : range === 'week'
        ? 'گزارش هفته جاری'
        : range === 'month'
        ? 'گزارش ماه جاری'
        : `گزارش ${customDays} روز آینده`;
    onPrintRange?.(rows, rangeLabel);
    window.setTimeout(() => window.print(), 60);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <main
        role="dialog"
        aria-label="خروجی جدولی و گزارش‌گیری"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-light-surface dark:bg-dark-surface border-t sm:border border-light-outline dark:border-dark-outline rounded-t-3xl sm:rounded-3xl px-4 sm:px-5 pt-3 pb-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto sheet-enter"
      >
        <div className="flex justify-center sm:hidden">
          <span
            className="w-10 h-1 rounded-full bg-light-outline dark:bg-dark-outline"
            aria-hidden="true"
          />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Table2
              className="w-5 h-5 text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            />
            <h1 className="text-[20px] font-bold text-light-on-surface dark:text-dark-on-surface">
              خروجی جدولی و گزارش
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنل"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Report Range */}
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            بازه گزارش
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {([
              { id: 'today', label: 'امروز' },
              { id: 'week', label: 'هفته جاری' },
              { id: 'month', label: 'ماه جاری' },
              { id: 'custom', label: 'بازه دلخواه' },
            ] as Array<{ id: ReportRange; label: string }>).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                  range === opt.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {range === 'custom' && (
              <div className="flex items-center gap-1.5 mr-1">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={customDays}
                  onChange={(e) => setCustomDays(Number(e.target.value) || 1)}
                  className="w-14 px-2 py-1 rounded-lg bg-light-surface-variant dark:bg-dark-surface-variant border border-light-outline dark:border-dark-outline text-[12px] text-center tabular-nums"
                />
                <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  روز
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Table Preview */}
        <section
          aria-label="پیش‌نمایش جدول"
          className="border border-light-outline dark:border-dark-outline rounded-2xl overflow-hidden"
        >
          <div className="overflow-x-auto max-h-64 overflow-y-auto">
            <table className="w-full text-right border-collapse">
              <thead className="bg-light-surface-variant dark:bg-dark-surface-variant text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface sticky top-0">
                <tr>
                  <th className="py-2.5 px-3 whitespace-nowrap">تاریخ</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">ساعت</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">عنوان</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">دسته</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">مکان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline dark:divide-dark-outline text-[13px] text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 px-3 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      هیچ رویدادی در این بازه زمانی ثبت نشده است.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={`${r.id}-${r.instanceDate}`}>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {formatJalaliShort(r.instanceDate)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {formatMinutesToTime(r.startMinutes)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap max-w-[180px] truncate">
                        {r.title}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {CATEGORIES[r.category].label}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap max-w-[120px] truncate">
                        {r.location || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3 Export Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handleCopyText}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[13px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {copied
                ? 'متن جدولی کپی شد'
                : 'کپی متن جدولی (ایتا، بله، تلگرام، واتس‌اپ)'}
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface text-[12px] font-medium hover:bg-light-outline dark:hover:bg-dark-outline transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>خروجی CSV / Excel</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-3 rounded-xl bg-light-surface-variant dark:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface text-[12px] font-medium hover:bg-light-outline dark:hover:bg-dark-outline transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>خروجی PDF چاپ</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
