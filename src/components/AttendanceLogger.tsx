import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Calendar, 
  Check, 
  X, 
  Minus, 
  Zap, 
  ChevronLeft, 
  ChevronRight, 
  Info, 
  User, 
  BookOpen,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import { Subject, DailyAttendanceRecord, AttendanceStatus, PeriodRecord, Timetable } from '../types';

interface AttendanceLoggerProps {
  records: DailyAttendanceRecord[];
  subjects: Subject[];
  timetable: Timetable;
  onUpdateRecord: (dateStr: string, periods: PeriodRecord[], isLeaveDay?: boolean) => void;
}

const MONTHS_CONFIG = [
  { value: '2026-07', label: 'July' },
  { value: '2026-08', label: 'August' },
  { value: '2026-09', label: 'September' },
  { value: '2026-10', label: 'October' },
  { value: '2026-11', label: 'November' },
  { value: '2026-12', label: 'December' },
];

export default function AttendanceLogger({
  records,
  subjects,
  timetable,
  onUpdateRecord,
}: AttendanceLoggerProps) {
  const [selectedMonth, setSelectedMonth] = useState('2026-07');
  
  // Filter records belonging to the selected month
  const monthRecords = useMemo(() => {
    return records.filter((r) => r.date.startsWith(selectedMonth));
  }, [records, selectedMonth]);

  // Track currently selected active date
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    return monthRecords[0]?.date || '2026-07-01';
  });

  // Ensure selectedDateStr stays inside the selected month if month changes
  const activeRecord = useMemo(() => {
    let current = records.find((r) => r.date === selectedDateStr);
    if (!current || !selectedDateStr.startsWith(selectedMonth)) {
      const firstOfMonth = monthRecords[0];
      if (firstOfMonth) {
        current = firstOfMonth;
        setSelectedDateStr(firstOfMonth.date);
      }
    }
    return current;
  }, [records, selectedDateStr, selectedMonth, monthRecords]);

  // Check if selected day is Saturday (weekday = 6)
  const isSaturdaySelected = useMemo(() => {
    if (!activeRecord) return false;
    const date = new Date(activeRecord.date);
    return date.getDay() === 6;
  }, [activeRecord]);

  // Apply weekday timetable to currently active record (specifically Saturday)
  const handleApplyDayOrder = (fromWeekday: number) => {
    if (!activeRecord) return;
    const weekdayPreset = timetable[fromWeekday] || [null, null, null, null, null, null, null];
    const updatedPeriods = activeRecord.periods.map((p, idx) => {
      const newSubId = weekdayPreset[idx];
      return {
        ...p,
        subjectId: newSubId,
        status: newSubId === null ? ('leave' as const) : ('pending' as const)
      };
    });
    onUpdateRecord(activeRecord.date, updatedPeriods);
  };

  // Quick action: Mark all classes as Present on selected date
  const handleMarkAllPresent = () => {
    if (!activeRecord) return;
    const updatedPeriods = activeRecord.periods.map((p) => {
      // If no subject (Free Period), keep leave
      if (p.subjectId === null) {
        return { ...p, status: 'leave' as const };
      }
      return { ...p, status: 'present' as const };
    });
    onUpdateRecord(activeRecord.date, updatedPeriods);
  };

  // Quick action: Reset all classes to Pending
  const handleResetDay = () => {
    if (!activeRecord) return;
    const updatedPeriods = activeRecord.periods.map((p) => {
      if (p.subjectId === null) {
        return { ...p, status: 'leave' as const };
      }
      return { ...p, status: 'pending' as const };
    });
    onUpdateRecord(activeRecord.date, updatedPeriods);
  };

  // Update status of a single period
  const handlePeriodStatusChange = (periodNum: number, newStatus: AttendanceStatus) => {
    if (!activeRecord) return;
    const updatedPeriods = activeRecord.periods.map((p) => {
      if (p.periodNumber === periodNum) {
        // Toggle behavior: if already clicked, toggle back to 'pending'
        const targetStatus = p.status === newStatus ? ('pending' as const) : newStatus;
        return { ...p, status: targetStatus };
      }
      return p;
    });
    onUpdateRecord(activeRecord.date, updatedPeriods);
  };

  // Change subject of a single period dynamically (Substitution)
  const handlePeriodSubjectChange = (periodNum: number, newSubjectId: string | null) => {
    if (!activeRecord) return;
    const updatedPeriods = activeRecord.periods.map((p) => {
      if (p.periodNumber === periodNum) {
        const status = newSubjectId === null ? ('pending' as const) : p.status;
        return { ...p, subjectId: newSubjectId, status };
      }
      return p;
    });
    onUpdateRecord(activeRecord.date, updatedPeriods);
  };

  // Helper to determine indicator color for date items in calendar
  const getDateStatusDetails = (record: DailyAttendanceRecord) => {
    if (record.isLeaveDay) {
      return { color: 'border-blue-500/20 bg-blue-500/5 hover:border-blue-400', dotColor: 'bg-blue-400' };
    }

    const totalSubjectClasses = record.periods.filter((p) => p.subjectId !== null);
    if (totalSubjectClasses.length === 0) {
      return { color: 'border-dark-border bg-dark-bg/20 opacity-60', dotColor: 'bg-gray-700' };
    }

    const pending = totalSubjectClasses.filter((p) => p.status === 'pending').length;
    const present = totalSubjectClasses.filter((p) => p.status === 'present').length;
    const absent = totalSubjectClasses.filter((p) => p.status === 'absent').length;

    if (pending > 0) {
      // Unmarked or partially unmarked
      return { color: 'border-dark-border hover:border-gray-600', dotColor: 'bg-gray-500' };
    }
    
    if (absent === 0) {
      // 100% Present
      return { color: 'border-gold/30 bg-gold/5 hover:border-gold', dotColor: 'bg-gold' };
    }

    if (present === 0) {
      // 100% Absent
      return { color: 'border-red-500/30 bg-red-500/5 hover:border-red-500', dotColor: 'bg-red-500' };
    }

    // Mixed
    return { color: 'border-gray-500/30 bg-[#151515] hover:border-gray-400', dotColor: 'bg-gray-400' };
  };

  // Format nice human-friendly date string
  const formattedActiveDate = useMemo(() => {
    if (!activeRecord) return '';
    const date = new Date(activeRecord.date);
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  }, [activeRecord]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 animate-fade-in" id="attendance-logger-tab">
      
      {/* LEFT & CENTER PANEL: Months Navigation and Days Grid */}
      <div className="xl:col-span-2 space-y-6">
        {/* Month Selector Tabs */}
        <div className="bg-dark-header border border-dark-border p-3 flex items-center justify-between overflow-x-auto gap-2 rounded-none" id="month-tabs-bar">
          {MONTHS_CONFIG.map((m) => (
            <button
              key={m.value}
              onClick={() => setSelectedMonth(m.value)}
              className={`px-4 py-2 text-xs font-mono uppercase tracking-wider transition-all shrink-0 rounded-none cursor-pointer ${
                selectedMonth === m.value
                  ? 'bg-gold text-black font-bold'
                  : 'text-gray-400 hover:text-white hover:bg-dark-card'
              }`}
            >
              {m.label} 2026
            </button>
          ))}
        </div>

        {/* Days grid of selected Month */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-none">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-3 border-b border-dark-border-light pb-4">
            <h3 className="font-light text-white text-sm uppercase tracking-widest flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gold" />
              <span>Select Academic Day ({monthRecords.length} days)</span>
            </h3>

            {/* Quick explanation guide */}
            <div className="flex flex-wrap items-center gap-3 text-[9px] font-mono uppercase tracking-wider text-gray-500">
              <span className="flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-none bg-gold" />
                <span>100% Present</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-none bg-gray-400" />
                <span>Mixed</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-none bg-red-500" />
                <span>100% Absent</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-none bg-blue-400" />
                <span>Leave Day</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-none bg-gray-600" />
                <span>Pending</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 gap-3" id="calendar-days-grid">
            {monthRecords.map((r) => {
              const dateObj = new Date(r.date);
              const dayNum = dateObj.getDate();
              const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
              const { color, dotColor } = getDateStatusDetails(r);
              const isSelected = r.date === selectedDateStr;

              return (
                <button
                  key={r.date}
                  onClick={() => setSelectedDateStr(r.date)}
                  className={`border p-2.5 flex flex-col items-center justify-between relative transition-all duration-200 cursor-pointer min-h-[64px] rounded-none ${color} ${
                    isSelected 
                      ? 'ring-2 ring-gold border-transparent bg-gold/15' 
                      : ''
                  }`}
                >
                  <span className="text-[9px] font-mono text-gray-500 block uppercase">{weekday}</span>
                  <span className={`text-sm font-light mt-1 ${isSelected ? 'text-gold font-bold' : 'text-gray-300'}`}>
                    {dayNum}
                  </span>
                  
                  {/* Attendance status dot */}
                  <div className={`w-1.5 h-1.5 rounded-none mt-1.5 ${dotColor}`} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: 7-Period Logger Board */}
      <div className="xl:col-span-1" id="period-logger-board">
        {activeRecord ? (
          <div className="bg-dark-card border border-dark-border p-6 rounded-none space-y-6 sticky top-6">
            {/* Header info */}
            <div>
              <span className="text-[9px] font-mono uppercase tracking-widest text-gold bg-gold/5 border border-gold/15 px-2.5 py-1 rounded-none">
                Date Logging Center
              </span>
              <h3 className="font-light font-serif italic text-white text-lg mt-3 leading-tight">
                {formattedActiveDate}
              </h3>
            </div>

            {/* Day Leave Toggle Section */}
            <div className="bg-[#0C0C0C] border border-dark-border p-4 flex items-center justify-between space-x-3 rounded-none">
              <div className="space-y-0.5">
                <span className="text-[9px] font-mono text-blue-400 uppercase tracking-widest block font-bold">
                  Day Status Control
                </span>
                <h4 className="text-xs font-semibold text-white">
                  {activeRecord.isLeaveDay ? "Whole Day on Leave" : "Standard Class Day"}
                </h4>
                <p className="text-[10px] text-gray-500 leading-tight">
                  {activeRecord.isLeaveDay 
                    ? "Percentage completely unaffected" 
                    : "Standard period logging below"}
                </p>
              </div>
              
              <button
                type="button"
                onClick={() => {
                  const currentLeaveState = !!activeRecord.isLeaveDay;
                  onUpdateRecord(
                    activeRecord.date, 
                    activeRecord.periods, 
                    !currentLeaveState
                  );
                }}
                className={`px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest border transition-all cursor-pointer ${
                  activeRecord.isLeaveDay
                    ? 'bg-blue-600/20 border-blue-500 text-blue-400 hover:bg-blue-600/30 font-bold'
                    : 'bg-dark-bg border-dark-border text-gray-400 hover:text-white hover:bg-dark-card'
                }`}
              >
                {activeRecord.isLeaveDay ? "On Leave" : "Mark Leave"}
              </button>
            </div>

            {isSaturdaySelected && (
              <div className="bg-[#0c0c0c] border border-dark-border p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-gold uppercase tracking-widest block">
                    Saturday Day Order
                  </span>
                  <span className="text-[9px] font-mono text-gray-500 uppercase">
                    Load Preset
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { val: 1, label: 'Mon' },
                    { val: 2, label: 'Tue' },
                    { val: 3, label: 'Wed' },
                    { val: 4, label: 'Thu' },
                    { val: 5, label: 'Fri' },
                  ].map((d) => (
                    <button
                      key={d.val}
                      type="button"
                      disabled={!!activeRecord.isLeaveDay}
                      onClick={() => handleApplyDayOrder(d.val)}
                      className={`py-1.5 text-center text-[10px] font-mono font-bold uppercase tracking-wider transition-colors ${
                        activeRecord.isLeaveDay
                          ? 'bg-dark-bg/40 border border-dark-border text-gray-600 cursor-not-allowed'
                          : 'text-gray-300 bg-dark-card border border-dark-border-light hover:border-gold hover:text-gold cursor-pointer'
                      }`}
                      title={`Apply ${d.label}day preset to this Saturday`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                <p className="text-[8px] text-gray-500 font-mono text-center uppercase leading-tight">
                  Load standard weekday timetable presets into today's roster
                </p>
              </div>
            )}

            {/* Quick Actions Bar */}
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={!!activeRecord.isLeaveDay}
                onClick={handleMarkAllPresent}
                className={`flex-1 font-mono font-bold uppercase tracking-wider py-2.5 px-3 rounded-none text-[10px] flex items-center justify-center space-x-1.5 shadow-sm transition-colors ${
                  activeRecord.isLeaveDay
                    ? 'bg-dark-bg border border-dark-border text-gray-600 cursor-not-allowed'
                    : 'bg-gold hover:bg-gold/90 text-black cursor-pointer'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Present All</span>
              </button>
              
              <button
                type="button"
                disabled={!!activeRecord.isLeaveDay}
                onClick={handleResetDay}
                className={`flex-1 border font-mono uppercase tracking-wider py-2.5 px-3 rounded-none text-[10px] flex items-center justify-center space-x-1.5 transition-colors ${
                  activeRecord.isLeaveDay
                    ? 'bg-dark-bg border border-dark-border text-gray-600 cursor-not-allowed'
                    : 'border-dark-border-light hover:bg-[#1A1A1A] text-gray-400 cursor-pointer'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
                <span>Reset Pending</span>
              </button>
            </div>

            {/* List of 7 periods */}
            <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
              {activeRecord.periods.map((p) => {
                const sub = subjects.find(s => s.id === p.subjectId);
                const isFree = p.subjectId === null;
                const isDayLeave = !!activeRecord.isLeaveDay;

                return (
                  <div 
                    key={p.periodNumber} 
                    className={`p-3.5 border rounded-none space-y-3 transition-colors ${
                      isDayLeave ? 'bg-blue-950/5 border-blue-500/10 opacity-75' :
                      p.status === 'present' ? 'bg-gold/5 border-gold/20' :
                      p.status === 'absent' ? 'bg-red-500/5 border-red-500/20' :
                      p.status === 'leave' ? 'bg-dark-bg/60 border-dark-border opacity-70' :
                      'bg-[#121212] border-dark-border'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-mono font-bold text-gold bg-dark-bg border border-dark-border px-2 py-0.5 rounded-none">
                          P{p.periodNumber}
                        </span>
                        
                        {/* Dynamic Subject Selector/Label */}
                        <div className="relative flex items-center">
                          <select
                            value={p.subjectId || ''}
                            disabled={isDayLeave}
                            onChange={(e) => handlePeriodSubjectChange(p.periodNumber, e.target.value || null)}
                            className={`text-xs font-medium text-gray-200 bg-dark-bg border border-dark-border px-2 py-0.5 rounded-none focus:outline-none focus:border-gold cursor-pointer pr-6 appearance-none ${
                              isDayLeave ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                          >
                            <option value="" className="bg-dark-card text-gray-400">Free Period</option>
                            {subjects.map((s) => (
                              <option key={s.id} value={s.id} className="bg-dark-card text-gray-300">
                                {s.name}
                              </option>
                            ))}
                          </select>
                          <span className="text-[8px] text-gray-500 absolute right-1.5 pointer-events-none">▼</span>
                        </div>
                      </div>

                      {/* Instructor short note */}
                      {sub?.teacher && (
                        <span className="text-[10px] text-gray-500 font-mono uppercase">
                          {sub.teacher.split(' ').pop()}
                        </span>
                      )}
                    </div>

                    {/* Status Marking Buttons */}
                    {isDayLeave ? (
                      <div className="bg-blue-500/5 border border-blue-500/10 p-2 text-center text-[10px] font-mono uppercase tracking-wider text-blue-400">
                        Leave Day - Excluded
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {/* Button Present */}
                        <button
                          type="button"
                          onClick={() => handlePeriodStatusChange(p.periodNumber, 'present')}
                          disabled={isFree}
                          className={`py-1 rounded-none text-[10px] font-mono uppercase tracking-wider transition-all border ${
                            p.status === 'present'
                              ? 'bg-gold border-gold text-black font-bold'
                              : isFree
                              ? 'bg-dark-bg/40 border-dark-border text-gray-600 cursor-not-allowed'
                              : 'bg-dark-bg border-dark-border hover:bg-[#1E1E1E] text-gray-400 hover:text-white'
                          }`}
                        >
                          Present
                        </button>

                        {/* Button Absent */}
                        <button
                          type="button"
                          onClick={() => handlePeriodStatusChange(p.periodNumber, 'absent')}
                          disabled={isFree}
                          className={`py-1 rounded-none text-[10px] font-mono uppercase tracking-wider transition-all border ${
                            p.status === 'absent'
                              ? 'bg-red-500 border-red-500 text-white font-bold'
                              : isFree
                              ? 'bg-dark-bg/40 border-dark-border text-gray-600 cursor-not-allowed'
                              : 'bg-dark-bg border-dark-border hover:bg-[#1E1E1E] text-gray-400 hover:text-white'
                          }`}
                        >
                          Absent
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-dark-card border border-dark-border p-6 rounded-none flex flex-col items-center justify-center text-center py-12">
            <Info className="w-8 h-8 text-gray-600 mb-2" />
            <p className="text-sm font-semibold text-gray-400">No session selected</p>
            <p className="text-xs text-gray-500 mt-1">Please select an academic day in the calendar roster to begin.</p>
          </div>
        )}
      </div>

    </div>
  );
}
