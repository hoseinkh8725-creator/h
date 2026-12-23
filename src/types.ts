export type CategoryId = 'work' | 'study' | 'personal' | 'health' | 'urgent';

export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ActiveTab = 'home' | 'calendar' | 'free-slots' | 'settings';

export type CalendarViewMode = 'day' | 'week' | 'month';

export type ReportRange = 'today' | 'week' | 'month' | 'custom';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  bgClass: string;
  textClass: string;
  dotClass: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  /** Jalali date string YYYY-MM-DD (e.g. "1405-10-03") */
  date: string;
  /** Minutes from midnight (0..1440) */
  startMinutes: number;
  /** Minutes from midnight (0..1440) */
  endMinutes: number;
  location: string;
  category: CategoryId;
  recurrence: RecurrenceType;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
  notes?: string;
}

export interface EventTemplate {
  id: string;
  name: string;
  text: string;
  category: CategoryId;
}

export interface AppSettings {
  globalReminderEnabled: boolean;
  defaultReminderMinutes: number;
  theme: ThemeMode;
  workStartMinutes: number;
  workEndMinutes: number;
  lastBackupDate: string | null;
}

export interface FreeSlot {
  date: string;
  startMinutes: number;
  endMinutes: number;
  durationMinutes: number;
}

export interface ParsedEventDraft {
  title: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  location: string;
  category: CategoryId;
  recurrence: RecurrenceType;
}

export interface NlpSheetInitialState {
  mode: 'create' | 'edit';
  eventId?: string;
  text?: string;
  date?: string;
  startMinutes?: number;
  endMinutes?: number;
  title?: string;
  location?: string;
  category?: CategoryId;
  recurrence?: RecurrenceType;
  reminderEnabled?: boolean;
  reminderMinutesBefore?: number;
}
