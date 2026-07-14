export type AttendanceStatus = 'present' | 'absent' | 'leave' | 'pending';

export interface Subject {
  id: string;
  name: string;
  code?: string;
  teacher?: string;
  color: string; // Tailwind class color e.g., 'blue', 'emerald', 'amber', 'purple', 'indigo', 'rose', 'cyan'
}

export interface PeriodRecord {
  periodNumber: number; // 1 to 7
  subjectId: string | null; // Null means "Free Period / No Subject"
  status: AttendanceStatus;
}

export interface DailyAttendanceRecord {
  date: string; // YYYY-MM-DD
  periods: PeriodRecord[]; // Exactly 7 periods
  isLeaveDay?: boolean; // True if the entire day is marked as on Leave
}

export interface TimetableDay {
  weekday: number; // 1 = Monday, 2 = Tuesday, ..., 6 = Saturday
  periods: (string | null)[]; // Array of 7 subjectIds (or null for Free Period)
}

export type Timetable = Record<number, (string | null)[]>; // weekday -> 7 subjectIds

export interface AlertConfig {
  threshold: number; // Percentage, e.g., 75
  emailEnabled: boolean;
  emailAddress: string;
}

export interface LowAttendanceAlert {
  id: string;
  timestamp: string;
  subjectId: string;
  subjectName: string;
  percentage: number;
  threshold: number;
  message: string;
  isRead: boolean;
}
