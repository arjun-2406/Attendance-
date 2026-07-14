import { Subject, DailyAttendanceRecord, AttendanceStatus, Timetable, LowAttendanceAlert } from './types';

// Helper to check if a date is a Sunday
export function isSunday(date: Date): boolean {
  return date.getDay() === 0;
}

// Format date as YYYY-MM-DD in local timezone
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Get the weekday index (1 = Monday, ..., 6 = Saturday, 0 = Sunday)
export function getWeekdayIndex(dateStr: string): number {
  const date = new Date(dateStr);
  return date.getDay(); // 0 = Sunday, 1 = Monday, ...
}

// Generate all working days (Monday-Saturday) from July 1, 2026 to Dec 31, 2026
export function generateWorkingDays(): string[] {
  const start = new Date('2026-07-01');
  const end = new Date('2026-12-31');
  const days: string[] = [];
  
  const current = new Date(start);
  while (current <= end) {
    if (!isSunday(current)) {
      days.push(formatDate(current));
    }
    current.setDate(current.getDate() + 1);
  }
  return days;
}

// Helper to get month name
export function getMonthName(monthIndex: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[monthIndex];
}

// Helper to get month abbreviation from date string
export function getMonthAbbrFromDate(dateStr: string): string {
  const month = parseInt(dateStr.split('-')[1], 10);
  const monthsAbbr = [
    '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];
  return monthsAbbr[month] || '';
}

// Initial Subjects list - Blank by default
export const INITIAL_SUBJECTS: Subject[] = [];

// Default Timetable weekday -> 7 periods - Blank/Free by default
export const INITIAL_TIMETABLE: Timetable = {
  1: [null, null, null, null, null, null, null],
  2: [null, null, null, null, null, null, null],
  3: [null, null, null, null, null, null, null],
  4: [null, null, null, null, null, null, null],
  5: [null, null, null, null, null, null, null],
  6: [null, null, null, null, null, null, null],
};

// Default Mock Dataset for testing or administrative demos
export const MOCK_SUBJECTS: Subject[] = [
  { id: 'sub-1', name: 'Mathematics', code: 'MATH-301', teacher: 'Prof. Richard Feynman', color: 'indigo' },
  { id: 'sub-2', name: 'Physics', code: 'PHYS-302', teacher: 'Dr. Marie Curie', color: 'sky' },
  { id: 'sub-3', name: 'Chemistry', code: 'CHEM-303', teacher: 'Dr. Linus Pauling', color: 'teal' },
  { id: 'sub-4', name: 'Computer Science', code: 'CS-304', teacher: 'Prof. Alan Turing', color: 'emerald' },
  { id: 'sub-5', name: 'English Literature', code: 'ENG-305', teacher: 'Ms. Emily Dickinson', color: 'amber' },
  { id: 'sub-6', name: 'History & Civics', code: 'HIST-306', teacher: 'Mr. Herodotus', color: 'purple' },
];

export const MOCK_TIMETABLE: Timetable = {
  1: ['sub-1', 'sub-2', 'sub-3', null, 'sub-4', 'sub-5', 'sub-6'],
  2: ['sub-4', 'sub-4', 'sub-1', null, 'sub-2', 'sub-3', 'sub-5'],
  3: ['sub-3', 'sub-1', 'sub-2', null, 'sub-6', 'sub-4', 'sub-5'],
  4: ['sub-2', 'sub-3', 'sub-1', null, 'sub-5', 'sub-6', 'sub-4'],
  5: ['sub-1', 'sub-2', 'sub-4', null, 'sub-3', 'sub-5', 'sub-6'],
  6: ['sub-6', 'sub-5', 'sub-4', null, 'sub-1', 'sub-2', 'sub-3'],
};

// Generate initial blank records for July 1st to Dec 31st, 2026
export function generateInitialAttendanceRecords(): DailyAttendanceRecord[] {
  const workingDays = generateWorkingDays();
  const records: DailyAttendanceRecord[] = [];
  
  workingDays.forEach((dateStr) => {
    const date = new Date(dateStr);
    const dayOfWeek = date.getDay(); // 1 = Monday, ..., 6 = Saturday
    const defaultPeriods = INITIAL_TIMETABLE[dayOfWeek] || [null, null, null, null, null, null, null];
    
    const record: DailyAttendanceRecord = {
      date: dateStr,
      periods: defaultPeriods.map((subjectId, idx) => {
        const periodNumber = idx + 1;
        return {
          periodNumber,
          subjectId,
          status: subjectId === null ? ('leave' as const) : ('pending' as const),
        };
      }),
    };
    
    records.push(record);
  });
  
  return records;
}

// Generate mock-filled attendance records for demo/reset capability
export function generateMockAttendanceRecords(): DailyAttendanceRecord[] {
  const workingDays = generateWorkingDays();
  const records: DailyAttendanceRecord[] = [];
  
  // Pivot date: August 12th, 2026
  const pivotDate = new Date('2026-08-12');
  
  workingDays.forEach((dateStr) => {
    const date = new Date(dateStr);
    const dayOfWeek = date.getDay(); // 1 = Monday, ..., 6 = Saturday
    const defaultPeriods = MOCK_TIMETABLE[dayOfWeek] || [null, null, null, null, null, null, null];
    
    const record: DailyAttendanceRecord = {
      date: dateStr,
      periods: defaultPeriods.map((subjectId, idx) => {
        const periodNumber = idx + 1;
        
        // If it is before pivot date, pre-populate with realistic attendance
        if (date <= pivotDate) {
          if (subjectId === null) {
            return { periodNumber, subjectId: null, status: 'leave' };
          }
          
          let presentChance = 0.85;
          if (subjectId === 'sub-1') presentChance = 0.82;
          else if (subjectId === 'sub-2') presentChance = 0.72;
          else if (subjectId === 'sub-3') presentChance = 0.78;
          else if (subjectId === 'sub-4') presentChance = 0.90;
          else if (subjectId === 'sub-5') presentChance = 0.85;
          else if (subjectId === 'sub-6') presentChance = 0.65;
          
          // Add some randomly leave classes (e.g. 5% chance)
          const isClassOnLeave = Math.random() < 0.05;
          if (isClassOnLeave) {
            return { periodNumber, subjectId, status: 'leave' };
          }
          
          const isPresent = Math.random() < presentChance;
          return {
            periodNumber,
            subjectId,
            status: isPresent ? 'present' : 'absent',
          };
        } else {
          // Future dates are pending
          return {
            periodNumber,
            subjectId,
            status: subjectId === null ? 'leave' : 'pending',
          };
        }
      }),
    };
    
    records.push(record);
  });
  
  return records;
}

export interface AttendanceStats {
  overallPercentage: number;
  totalPresent: number;
  totalAbsent: number;
  totalLeave: number;
  totalPending: number;
  totalScheduled: number; // present + absent
  
  // Subject wise: subjectId -> stats
  subjectStats: Record<string, {
    subjectId: string;
    name: string;
    color: string;
    present: number;
    absent: number;
    leave: number;
    pending: number;
    scheduled: number;
    percentage: number;
  }>;
  
  // Monthly wise: "YYYY-MM" -> stats
  monthlyStats: Record<string, {
    monthStr: string; // e.g. "2026-07"
    monthName: string; // e.g. "July"
    present: number;
    absent: number;
    leave: number;
    pending: number;
    scheduled: number;
    percentage: number;
  }>;
}

// Calculate attendance stats
export function calculateAttendanceStats(
  records: DailyAttendanceRecord[],
  subjects: Subject[]
): AttendanceStats {
  const stats: AttendanceStats = {
    overallPercentage: 0,
    totalPresent: 0,
    totalAbsent: 0,
    totalLeave: 0,
    totalPending: 0,
    totalScheduled: 0,
    subjectStats: {},
    monthlyStats: {},
  };
  
  // Initialize subject stats
  subjects.forEach(sub => {
    stats.subjectStats[sub.id] = {
      subjectId: sub.id,
      name: sub.name,
      color: sub.color,
      present: 0,
      absent: 0,
      leave: 0,
      pending: 0,
      scheduled: 0,
      percentage: 100, // Default 100% if no classes held yet
    };
  });
  
  // Initialize monthly stats for July to December 2026
  const months = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
  months.forEach(m => {
    const monthNum = parseInt(m.split('-')[1], 10);
    stats.monthlyStats[m] = {
      monthStr: m,
      monthName: getMonthName(monthNum - 1),
      present: 0,
      absent: 0,
      leave: 0,
      pending: 0,
      scheduled: 0,
      percentage: 100,
    };
  });
  
  // Aggregate records
  records.forEach(record => {
    const monthStr = record.date.substring(0, 7); // "YYYY-MM"
    const mStats = stats.monthlyStats[monthStr];
    const isDayOnLeave = !!record.isLeaveDay;
    
    record.periods.forEach(p => {
      const status = isDayOnLeave ? 'leave' : p.status;
      const subId = p.subjectId;
      
      // Global counters
      if (status === 'present') stats.totalPresent++;
      else if (status === 'absent') stats.totalAbsent++;
      else if (status === 'leave') stats.totalLeave++;
      else if (status === 'pending') stats.totalPending++;
      
      // Monthly stats aggregator
      if (mStats) {
        if (status === 'present') mStats.present++;
        else if (status === 'absent') mStats.absent++;
        else if (status === 'leave') mStats.leave++;
        else if (status === 'pending') mStats.pending++;
      }
      
      // Subject-wise stats aggregator (ignore if period is a Free Period)
      if (subId && stats.subjectStats[subId]) {
        const sStats = stats.subjectStats[subId];
        if (status === 'present') sStats.present++;
        else if (status === 'absent') sStats.absent++;
        else if (status === 'leave') sStats.leave++;
        else if (status === 'pending') sStats.pending++;
      }
    });
  });
  
  // Calculate final percentages
  
  // 1. Global Percentage
  stats.totalScheduled = stats.totalPresent + stats.totalAbsent;
  stats.overallPercentage = stats.totalScheduled > 0 
    ? Math.round((stats.totalPresent / stats.totalScheduled) * 1000) / 10 
    : 100;
    
  // 2. Subject Percentages
  subjects.forEach(sub => {
    const sStats = stats.subjectStats[sub.id];
    sStats.scheduled = sStats.present + sStats.absent;
    sStats.percentage = sStats.scheduled > 0
      ? Math.round((sStats.present / sStats.scheduled) * 1000) / 10
      : 100;
  });
  
  // 3. Monthly Percentages
  months.forEach(m => {
    const mStats = stats.monthlyStats[m];
    if (mStats) {
      mStats.scheduled = mStats.present + mStats.absent;
      mStats.percentage = mStats.scheduled > 0
        ? Math.round((mStats.present / mStats.scheduled) * 1000) / 10
        : 100;
    }
  });
  
  return stats;
}

// Generate CSV export for Attendance Overview
export function exportAttendanceSummaryCSV(stats: AttendanceStats, subjects: Subject[]): string {
  let csv = 'Subject Code,Subject Name,Teacher,Classes Present,Classes Absent,Total Classes,Attendance Percentage,Status\n';
  
  subjects.forEach(sub => {
    const sStats = stats.subjectStats[sub.id];
    const percentage = sStats.percentage;
    const status = percentage < 75 ? 'LOW ATTENDANCE' : 'GOOD';
    csv += `"${sub.code || ''}","${sub.name}","${sub.teacher || ''}",${sStats.present},${sStats.absent},${sStats.scheduled},${percentage}%,${status}\n`;
  });
  
  csv += `\nOVERALL STATS\n`;
  csv += `Overall Attendance,${stats.overallPercentage}%\n`;
  csv += `Total Classes Present,${stats.totalPresent}\n`;
  csv += `Total Classes Absent,${stats.totalAbsent}\n`;
  csv += `Total Classes Held,${stats.totalScheduled}\n`;
  csv += `Total Leave Periods,${stats.totalLeave}\n`;
  csv += `Total Pending Periods,${stats.totalPending}\n`;
  
  return csv;
}

// Generate CSV export for Daily Logs
export function exportDailyLogsCSV(records: DailyAttendanceRecord[], subjects: Subject[]): string {
  const subjectMap = new Map<string, string>();
  subjects.forEach(s => subjectMap.set(s.id, s.name));
  
  let csv = 'Date,Period 1,Period 2,Period 3,Period 4,Period 5,Period 6,Period 7\n';
  
  records.forEach(record => {
    const rowCells = [record.date];
    for (let i = 0; i < 7; i++) {
      const p = record.periods[i];
      if (!p) {
        rowCells.push('N/A');
        continue;
      }
      
      const subName = p.subjectId ? (subjectMap.get(p.subjectId) || 'Unknown') : 'Free Period';
      const statusLabel = p.status.toUpperCase();
      rowCells.push(`"${subName} (${statusLabel})"`);
    }
    csv += rowCells.join(',') + '\n';
  });
  
  return csv;
}

// Check for subjects with low attendance and trigger simulated notifications
export function checkAndGenerateAlerts(
  stats: AttendanceStats,
  subjects: Subject[],
  threshold: number,
  emailAddress: string,
  existingAlerts: LowAttendanceAlert[]
): { newAlerts: LowAttendanceAlert[]; alertCreated: boolean } {
  const newAlerts: LowAttendanceAlert[] = [...existingAlerts];
  let alertCreated = false;
  
  subjects.forEach((sub) => {
    const sStats = stats.subjectStats[sub.id];
    // Check if classes are actually scheduled, to prevent false alerts on 100% default with 0 classes
    if (sStats.scheduled > 0 && sStats.percentage < threshold) {
      // Check if an unread alert already exists for this subject with roughly similar percentage
      const alreadyAlerted = existingAlerts.some(
        (a) => a.subjectId === sub.id && !a.isRead && Math.abs(a.percentage - sStats.percentage) < 0.5
      );
      
      if (!alreadyAlerted) {
        const timestamp = new Date().toISOString();
        const alertId = `alert-${Date.now()}-${sub.id}`;
        const alert: LowAttendanceAlert = {
          id: alertId,
          timestamp,
          subjectId: sub.id,
          subjectName: sub.name,
          percentage: sStats.percentage,
          threshold,
          message: `Low attendance alert! Your attendance in ${sub.name} is ${sStats.percentage}%, which is below the required threshold of ${threshold}%. Please take immediate administrative review.`,
          isRead: false,
        };
        newAlerts.unshift(alert); // Add to beginning
        alertCreated = true;
      }
    }
  });
  
  return { newAlerts, alertCreated };
}
