import React from 'react';
import { motion } from 'motion/react';
import { Clock, HelpCircle, BookOpen, ChevronRight, CalendarRange, Sparkles } from 'lucide-react';
import { Subject, Timetable } from '../types';

interface TimetableEditorProps {
  timetable: Timetable;
  subjects: Subject[];
  onUpdateTimetable: (timetable: Timetable) => void;
}

const WEEKDAYS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

export default function TimetableEditor({
  timetable,
  subjects,
  onUpdateTimetable,
}: TimetableEditorProps) {

  const handlePeriodChange = (weekday: number, periodIdx: number, subjectId: string | null) => {
    const updatedPeriods = [...(timetable[weekday] || [null, null, null, null, null, null, null])];
    updatedPeriods[periodIdx] = subjectId;
    
    onUpdateTimetable({
      ...timetable,
      [weekday]: updatedPeriods,
    });
  };

  const handleSetEntireDayFree = (weekday: number) => {
    onUpdateTimetable({
      ...timetable,
      [weekday]: [null, null, null, null, null, null, null],
    });
  };

  const handleCopyDayPreset = (fromDay: number, toDay: number) => {
    const sourcePeriods = timetable[fromDay] || [null, null, null, null, null, null, null];
    onUpdateTimetable({
      ...timetable,
      [toDay]: [...sourcePeriods],
    });
  };

  return (
    <div className="space-y-8" id="timetable-editor-tab">
      {/* Informative Header card */}
      <div className="bg-dark-card border border-dark-border p-6 rounded-none flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-gold" />
            <h3 className="text-white text-sm uppercase tracking-widest font-light">Standard Weekly Timetable</h3>
          </div>
          <p className="text-xs text-gray-500 max-w-xl">
            Configure the default subject schedules for Monday to Saturday. These presets will auto-populate the 7 daily periods when marking attendance, reducing manual entries.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-gold/5 border border-gold/15 text-gold px-4 py-2.5 rounded-none text-xs font-mono uppercase tracking-widest shrink-0">
          <Sparkles className="w-4 h-4 text-gold animate-pulse" />
          <span>Preset System Sync Active</span>
        </div>
      </div>

      {/* Weekdays Grids */}
      <div className="space-y-6">
        {WEEKDAYS.map((day) => {
          const currentDayPeriods = timetable[day.value] || [null, null, null, null, null, null, null];

          return (
            <div 
              key={day.value} 
              className="bg-dark-card border border-dark-border p-6 rounded-none transition-all duration-200 relative overflow-hidden"
              id={`timetable-day-${day.value}`}
            >
              {/* Day title & actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-dark-border-light pb-4 mb-4 gap-2">
                <div className="flex items-center space-x-2">
                  <CalendarRange className="w-4 h-4 text-gold" />
                  <span className="font-serif italic text-white text-sm">{day.label} Schedule</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleSetEntireDayFree(day.value)}
                  className="text-xs font-mono uppercase tracking-widest text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  Clear Schedule (Free Period Day)
                </button>
              </div>

              {day.value === 6 && (
                <div className="flex flex-wrap items-center gap-3 bg-[#0a0a0a] border border-dark-border p-3 mb-5 text-xs rounded-none">
                  <span className="text-[10px] font-mono text-gold uppercase tracking-wider">
                    Clone Day Order Preset:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { val: 1, label: 'Mon' },
                      { val: 2, label: 'Tue' },
                      { val: 3, label: 'Wed' },
                      { val: 4, label: 'Thu' },
                      { val: 5, label: 'Fri' },
                    ].map((w) => (
                      <button
                        key={w.val}
                        type="button"
                        onClick={() => handleCopyDayPreset(w.val, 6)}
                        className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-gray-300 hover:text-gold hover:border-gold bg-dark-card border border-dark-border-light transition-all cursor-pointer"
                        title={`Copy ${w.label}day default schedule into Saturday preset`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[9px] text-gray-500 font-mono uppercase ml-auto">
                    Missed Day Order Sync
                  </span>
                </div>
              )}

              {/* 7 Periods selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {Array.from({ length: 7 }).map((_, periodIdx) => {
                  const selectedSubId = currentDayPeriods[periodIdx];
                  const selectedSub = subjects.find(s => s.id === selectedSubId);
                  
                  // Color styling based on selected subject's custom color
                  const dropdownBg = selectedSub 
                    ? `border-gold/30 bg-gold/5 text-gold` 
                    : 'bg-dark-bg border-dark-border text-gray-400 hover:border-gray-700';
                  
                  return (
                    <div 
                      key={periodIdx} 
                      className="flex flex-col space-y-1.5"
                    >
                      <span className="text-[10px] font-mono text-gray-500 uppercase tracking-wider block">
                        Period {periodIdx + 1}
                      </span>
                      
                      <div className="relative">
                        <select
                          value={selectedSubId || ''}
                          onChange={(e) => handlePeriodChange(day.value, periodIdx, e.target.value || null)}
                          className={`w-full text-xs font-semibold pl-3 pr-8 py-2.5 border rounded-none focus:outline-none focus:border-gold transition-colors appearance-none cursor-pointer ${dropdownBg}`}
                        >
                          <option value="" className="bg-dark-card text-gray-500">
                            Study / Free
                          </option>
                          {subjects.map((sub) => (
                            <option key={sub.id} value={sub.id} className="bg-dark-card text-gray-300">
                              {sub.name}
                            </option>
                          ))}
                        </select>
                        
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-gray-500">
                          <ChevronRight className="w-3.5 h-3.5 transform rotate-90" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
