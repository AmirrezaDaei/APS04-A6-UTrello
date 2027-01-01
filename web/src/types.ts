export type ActivityType = 'task' | 'event' | 'periodic_event' | 'join_event';

export interface User {
  id?: number;
  username: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  date: string;
  time: number;
}

export interface NormalEvent {
  id: number;
  title: string;
  description: string;
  date: string;
  start_time: number;
  duration: number;
}

export interface PeriodicEvent {
  id: number;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  start_time: number;
  duration: number;
  type: 'Daily' | 'Weekly' | 'Monthly';
  week_days?: string[];
  day?: number;
  dates: string[];
}

export interface JoinEvent {
  id: number;
  title: string;
  description: string;
  host: string;
  date: string;
  start_time: number;
  end_time: number;
  guests: string[];
  responses: Record<string, 'confirmed' | 'rejected'>;
  role: 'host' | 'guest';
  my_response?: 'confirmed' | 'rejected' | 'pending';
  host_accepted: boolean;
}

export interface Invitation extends JoinEvent {}

export interface Activity {
  id: number;
  type: ActivityType;
  title: string;
  description: string;
  date: string;
  time: number;
  start_time?: number;
  end_time?: number;
  duration?: number;
  period_type?: string;
  host?: string;
}

export interface CalendarOccasion {
  id: number | null;
  title: string;
  isHoliday: boolean;
}

export interface CalendarDay {
  day: number;
  weekday: number;
  isHoliday: boolean;
  isWeekend: boolean;
  isToday: boolean;
  occasions: CalendarOccasion[];
}

export interface CalendarMonth {
  month: number;
  days: CalendarDay[];
}

export type CalendarSource = 'time.ir' | 'cache' | 'fallback';

export interface BackupSkippedItem {
  title: string;
  reason: string;
}

export interface BackupImportResult {
  ok: true;
  imported: { tasks: number; events: number; total: number };
  skipped: BackupSkippedItem[];
}

export interface CalendarYear {
  today: string;
  todayWeekday: number;
  currentYear: number;
  year: number;
  source: CalendarSource;
  updatedAt: string | null;
  months: CalendarMonth[];
  holidays: string[];
}
