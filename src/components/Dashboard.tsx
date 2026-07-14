import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  CheckCircle2, 
  XCircle, 
  MinusCircle, 
  AlertTriangle, 
  Calendar, 
  BookOpen, 
  TrendingUp, 
  TrendingDown,
  Bell, 
  Mail, 
  Award,
  ChevronRight,
  Info,
  Sparkles,
  Layers
} from 'lucide-react';
import { Subject, DailyAttendanceRecord, LowAttendanceAlert } from '../types';
import { AttendanceStats } from '../utils';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell
} from 'recharts';

interface DashboardProps {
  stats: AttendanceStats;
  subjects: Subject[];
  records: DailyAttendanceRecord[];
  alerts: LowAttendanceAlert[];
  threshold: number;
  emailAddress: string;
  onNavigateToTab: (tab: string) => void;
  onMarkDateSelect: (dateStr: string) => void;
  onUpdateThreshold?: (val: number) => void;
}

interface SubjectInsight {
  status: 'critical' | 'ontrack' | 'empty';
  text: string;
  consecutiveNeeded: number;
  missableCount: number;
}

// Convert subject color name to theme hex colors for Recharts
const getColorHex = (colorName: string): string => {
  const map: Record<string, string> = {
    indigo: '#6366F1',
    sky: '#0EA5E9',
    teal: '#14B8A6',
    amber: '#F59E0B',
    red: '#EF4444',
    purple: '#A855F7',
    rose: '#F43F5E',
    emerald: '#10B981',
  };
  return map[colorName] || '#D4AF37';
};

// Calculate smart actionable insights for each subject
function calculateSubjectInsight(
  present: number,
  absent: number,
  threshold: number
): SubjectInsight {
  const scheduled = present + absent;
  if (scheduled === 0) {
    return {
      status: 'empty',
      text: 'No classes scheduled yet. Create timetables to begin tracking.',
      consecutiveNeeded: 0,
      missableCount: 0,
    };
  }

  const currentPercentage = (present / scheduled) * 100;
  const targetFraction = threshold / 100;

  if (currentPercentage < threshold) {
    // Below threshold: calculate minimum consecutive classes needed to attend
    // (present + x) / (scheduled + x) >= target
    const needed = Math.ceil(
      (targetFraction * scheduled - present) / (1 - targetFraction)
    );
    return {
      status: 'critical',
      text: `Attend next ${needed} classes consecutively to recover to ${threshold}%.`,
      consecutiveNeeded: needed,
      missableCount: 0,
    };
  } else {
    // Above threshold: calculate maximum consecutive classes they can afford to miss
    // present / (scheduled + y) >= target
    const missable = Math.floor(
      (present - targetFraction * scheduled) / targetFraction
    );
    return {
      status: 'ontrack',
      text: missable > 0 
        ? `You can safely miss the next ${missable} classes while staying above ${threshold}%.`
        : `At threshold! You cannot miss any classes without falling below ${threshold}%.`,
      consecutiveNeeded: 0,
      missableCount: missable,
    };
  }
}

export default function Dashboard({
  stats,
  subjects,
  records,
  alerts,
  threshold,
  emailAddress,
  onNavigateToTab,
  onMarkDateSelect,
  onUpdateThreshold,
}: DashboardProps) {
  const [activeReportTab, setActiveReportTab] = useState<'all' | 'critical' | 'ontrack'>('all');

  // Target Analyzer Math
  const targetMath = useMemo(() => {
    const present = stats.totalPresent;
    const absent = stats.totalAbsent;
    const scheduled = stats.totalScheduled;
    const currentPct = stats.overallPercentage;
    const targetPct = threshold;
    const targetFraction = targetPct / 100;

    if (scheduled === 0) {
      return {
        status: 'empty' as const,
        classesNeeded: 0,
        classesMissable: 0,
        postMissPct: 100,
        postAttendPct: 100,
      };
    }

    if (currentPct < targetPct) {
      // Below target: calculate minimum consecutive classes needed to attend
      // (present + x) / (scheduled + x) >= targetFraction
      const needed = Math.ceil(
        (targetFraction * scheduled - present) / (1 - targetFraction)
      );
      const postAttend = Math.round(((present + needed) / (scheduled + needed)) * 100);
      return {
        status: 'critical' as const,
        classesNeeded: Math.max(0, needed),
        classesMissable: 0,
        postMissPct: 0,
        postAttendPct: postAttend,
      };
    } else {
      // Above target: calculate maximum consecutive classes they can afford to miss
      // present / (scheduled + y) >= targetFraction
      const missable = Math.floor(
        (present - targetFraction * scheduled) / targetFraction
      );
      
      const nextMissCount = Math.max(0, missable) + 1;
      const postMiss = Math.round((present / (scheduled + nextMissCount)) * 100);

      return {
        status: 'ontrack' as const,
        classesNeeded: 0,
        classesMissable: Math.max(0, missable),
        postMissPct: postMiss,
        postAttendPct: 0,
      };
    }
  }, [stats.totalPresent, stats.totalAbsent, stats.totalScheduled, stats.overallPercentage, threshold]);

  const lowAttendanceSubjects = useMemo(() => {
    return Object.values(stats.subjectStats).filter(
      (s) => s.scheduled > 0 && s.percentage < threshold
    );
  }, [stats.subjectStats, threshold]);

  const pendingDaysCount = useMemo(() => {
    return records.filter(
      (r) => r.periods.some((p) => p.status === 'pending')
    ).length;
  }, [records]);

  // Format monthly stats for Recharts
  const monthlyChartData = useMemo(() => {
    return Object.values(stats.monthlyStats).map(m => ({
      month: m.monthName,
      percentage: m.percentage,
      present: m.present,
      absent: m.absent,
      scheduled: m.scheduled,
    }));
  }, [stats.monthlyStats]);

  // Format subject wise data for Recharts
  const subjectChartData = useMemo(() => {
    return Object.values(stats.subjectStats).map((subStat) => {
      const sub = subjects.find((s) => s.id === subStat.subjectId);
      return {
        subjectId: subStat.subjectId,
        name: sub ? sub.name : 'Unknown',
        code: sub ? sub.code || 'N/A' : '',
        percentage: subStat.percentage,
        present: subStat.present,
        absent: subStat.absent,
        scheduled: subStat.scheduled,
        color: getColorHex(sub?.color || 'gold'),
      };
    });
  }, [stats.subjectStats, subjects]);

  // Custom tooltips for Recharts
  const CustomMonthlyTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-dark-card border border-dark-border-light p-3.5 shadow-2xl font-mono text-xs space-y-1">
          <p className="text-white font-medium">{label}</p>
          <div className="pt-1.5 border-t border-dark-border-light space-y-0.5">
            <p className="text-gold font-bold">Attendance: {data.percentage}%</p>
            <p className="text-gray-400 text-[10px]">
              Attended: <span className="text-gray-200">{data.present}</span> / <span className="text-gray-200">{data.scheduled}</span>
            </p>
            <p className="text-gray-500 text-[9px] uppercase">
              {data.percentage >= threshold ? '✓ Met Target' : '⚠️ Below Target'}
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  const CustomSubjectTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-dark-card border border-dark-border-light p-3.5 shadow-2xl font-mono text-xs space-y-1">
          <p className="text-white font-semibold">{data.name}</p>
          <p className="text-gray-500 text-[9px] uppercase tracking-wider">{data.code}</p>
          <div className="pt-1.5 border-t border-dark-border-light space-y-0.5">
            <p className="font-bold text-gold">Attendance: {data.percentage}%</p>
            <p className="text-gray-400 text-[10px]">
              Attended: <span className="text-gray-200">{data.present}</span> / <span className="text-gray-200">{data.scheduled}</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8" id="dashboard-tab">
      {/* Onboarding / Pristine Blank Database Welcome Banner */}
      {subjects.length === 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dashed border-gold/30 p-8 text-center space-y-6"
          id="blank-database-onboarding"
        >
          <div className="max-w-xl mx-auto space-y-3">
            <div className="w-12 h-12 rounded-none bg-gold/5 border border-gold/20 mx-auto flex items-center justify-center text-gold mb-2">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="text-base font-light text-white uppercase tracking-widest">
              Welcome to Your Pristine Database!
            </h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              We have initialized a completely clean slate as requested. Your roster is clear, ready for you to register your courses, setup standard weekly timetable slots, and begin marking attendance.
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto pt-2 text-left">
            <div className="bg-dark-bg/40 border border-dark-border p-4.5 space-y-2.5">
              <span className="text-[9px] font-mono text-gold uppercase tracking-widest block">Step 1</span>
              <h4 className="text-xs text-white uppercase font-semibold">Create Subjects</h4>
              <p className="text-[10px] text-gray-500 leading-normal">Go to Manage Subjects and define your course name, code, teacher, and target goals.</p>
              <button 
                onClick={() => onNavigateToTab('subjects')}
                className="mt-1.5 text-[10px] font-mono uppercase tracking-widest text-gold hover:underline cursor-pointer flex items-center"
              >
                Add Subjects <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </button>
            </div>
            
            <div className="bg-dark-bg/40 border border-dark-border p-4.5 space-y-2.5">
              <span className="text-[9px] font-mono text-gold uppercase tracking-widest block">Step 2</span>
              <h4 className="text-xs text-white uppercase font-semibold">Set Timetable</h4>
              <p className="text-[10px] text-gray-500 leading-normal">Map your subjects to standard weekday period blocks (Periods 1-7).</p>
              <button 
                onClick={() => onNavigateToTab('timetable')}
                className="mt-1.5 text-[10px] font-mono uppercase tracking-widest text-gold hover:underline cursor-pointer flex items-center"
              >
                Setup Timetable <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </button>
            </div>
            
            <div className="bg-dark-bg/40 border border-dark-border p-4.5 space-y-2.5">
              <span className="text-[9px] font-mono text-gold uppercase tracking-widest block">Step 3</span>
              <h4 className="text-xs text-white uppercase font-semibold">Mark Attendance</h4>
              <p className="text-[10px] text-gray-500 leading-normal">Select active days and mark Present, Absent, or Cancelled with a single tap.</p>
              <button 
                onClick={() => onNavigateToTab('logger')}
                className="mt-1.5 text-[10px] font-mono uppercase tracking-widest text-gold hover:underline cursor-pointer flex items-center"
              >
                Start Marking <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </button>
            </div>
          </div>
          
          <div className="text-[9px] text-gray-500 font-mono uppercase border-t border-dark-border pt-4">
            Need sample data to explore? Click the <strong className="text-gold">"Reset DB"</strong> button at the top header anytime to load the pre-populated demo database!
          </div>
        </motion.div>
      )}

      {/* Top Banner Alert / Status */}
      {lowAttendanceSubjects.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-4 bg-red-950/20 border border-red-900/50 text-red-200 rounded-none"
          id="low-attendance-banner"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-red-950 text-red-500 border border-red-900/30">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="font-semibold text-sm uppercase tracking-wider text-red-400">Low Attendance Trigger Alert</h4>
              <p className="text-xs text-gray-400">
                {lowAttendanceSubjects.length} {lowAttendanceSubjects.length === 1 ? 'subject' : 'subjects'} currently registering below your critical {threshold}% threshold.
              </p>
            </div>
          </div>
          <button 
            onClick={() => onNavigateToTab('alerts')}
            className="flex items-center text-xs font-mono uppercase tracking-widest text-[#D4AF37] hover:text-white transition-colors cursor-pointer"
          >
            Review Alerts <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </motion.div>
      )}

      {/* Main Core Gauge and Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="stats-overview-grid">
        
        {/* Overall Circular Progress Gauge */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-none flex flex-col items-center justify-center text-center border-l-2 border-l-gold">
          <h3 className="text-gray-500 text-[10px] uppercase tracking-widest mb-4">Aggregate Attendance</h3>
          
          <div className="relative w-40 h-40 flex items-center justify-center mb-4">
            {/* SVG circle gauge */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              {/* Outer Track */}
              <circle
                cx="50"
                cy="50"
                r="42"
                strokeWidth="6"
                stroke="#1A1A1A"
                fill="transparent"
              />
              {/* Active Segment */}
              <motion.circle
                cx="50"
                cy="50"
                r="42"
                strokeWidth="6"
                stroke={stats.overallPercentage >= threshold ? '#D4AF37' : '#EF4444'}
                fill="transparent"
                strokeDasharray="263.89"
                initial={{ strokeDashoffset: 263.89 }}
                animate={{ strokeDashoffset: 263.89 - (263.89 * Math.min(stats.overallPercentage, 100)) / 100 }}
                transition={{ duration: 1, ease: 'easeOut' }}
                strokeLinecap="square"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-4xl font-light text-white tracking-tight">
                {stats.overallPercentage}<span className="text-lg opacity-50">%</span>
              </span>
              <span className={`text-[9px] px-2 py-0.5 mt-2 font-mono uppercase tracking-wider border ${
                stats.overallPercentage >= threshold 
                  ? 'bg-gold/5 text-gold border-gold/20' 
                  : 'bg-red-500/5 text-red-400 border-red-500/20'
              }`}>
                {stats.overallPercentage >= threshold ? 'GOOD STANDING' : 'ATTN REQUIRED'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 w-full border-t border-dark-border pt-4 text-center font-mono">
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-tighter block mb-0.5">Classes Attended</span>
              <span className="text-xs font-bold text-gray-300">{stats.totalPresent} periods</span>
            </div>
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-tighter block mb-0.5">Target Threshold</span>
              <span className="text-xs font-bold text-gold">{threshold}%</span>
            </div>
          </div>
        </div>

        {/* Quick Stats Summary Grid */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4" id="quick-stats-blocks">
          {/* Card: Present */}
          <div className="bg-dark-card border border-dark-border p-5 rounded-none flex items-start space-x-4">
            <div className="p-3 bg-dark-bg text-gold border border-dark-border-light">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 block uppercase tracking-widest">Attended Periods</span>
              <h4 className="text-3xl font-light text-white mt-1">{stats.totalPresent}</h4>
              <p className="text-xs text-gray-400 mt-1">Confirmed classroom attendance</p>
            </div>
          </div>

          {/* Card: Absent */}
          <div className="bg-dark-card border border-dark-border p-5 rounded-none flex items-start space-x-4">
            <div className="p-3 bg-dark-bg text-red-400 border border-dark-border-light">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 block uppercase tracking-widest">Missed Periods</span>
              <h4 className="text-3xl font-light text-red-400 mt-1">{stats.totalAbsent}</h4>
              <p className="text-xs text-gray-400 mt-1">Absences or missed classes logged</p>
            </div>
          </div>

          {/* Card: Scheduled Info */}
          <div className="bg-dark-card border border-dark-border p-5 rounded-none flex items-start space-x-4">
            <div className="p-3 bg-dark-bg text-gray-400 border border-dark-border-light">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 block uppercase tracking-widest">Academic Sessions</span>
              <h4 className="text-3xl font-light text-white mt-1">{stats.totalScheduled}</h4>
              <p className="text-xs text-gray-400 mt-1">Classes held with definitive status</p>
            </div>
          </div>

          {/* Card: Pending Days to Mark */}
          <div className="bg-dark-card border border-dark-border p-5 rounded-none flex items-start space-x-4">
            <div className="p-3 bg-dark-bg text-[#8C6F1D] border border-dark-border-light">
              <MinusCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-gray-500 block uppercase tracking-widest">Pending Roster Days</span>
              <h4 className="text-3xl font-light text-gray-400 mt-1">{pendingDaysCount}</h4>
              <p className="text-xs text-gray-400 mt-1">Roster days yet to be complete</p>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Target Analyzer */}
      <div className="bg-dark-card border border-dark-border p-6 rounded-none space-y-6 animate-fade-in" id="target-analyzer-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-dark-border-light pb-4">
          <div>
            <h3 className="text-[#E5E5E5] text-sm uppercase tracking-widest font-light flex items-center">
              <Sparkles className="w-4 h-4 text-gold mr-2 animate-pulse" />
              Attendance Target Analyzer
            </h3>
            <p className="text-xs text-gray-500 mt-1">Set your goal and track minimum classes required or buffer capacity</p>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-gold bg-gold/5 border border-gold/10 px-3 py-1.5 rounded-none mt-2 sm:mt-0">
            Term Goal Integration
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Controls & Progress bar */}
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs font-mono uppercase tracking-wider">
              <span className="text-gray-400">Adjust Target Goal</span>
              <span className="text-gold bg-gold/5 border border-gold/15 px-3 py-1 rounded-none font-bold">
                {threshold}%
              </span>
            </div>

            {onUpdateThreshold ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-4">
                  <span className="text-xs text-gray-600 font-mono">50%</span>
                  <input
                    type="range"
                    min="50"
                    max="95"
                    step="1"
                    value={threshold}
                    onChange={(e) => onUpdateThreshold(Number(e.target.value))}
                    className="w-full accent-gold h-1 bg-[#1A1A1A] rounded-none appearance-none cursor-pointer"
                  />
                  <span className="text-xs text-gray-600 font-mono">95%</span>
                </div>
                <p className="text-[10px] text-gray-500 italic">Drag to update the target and dynamically recalculate required schedules.</p>
              </div>
            ) : (
              <div className="text-xs text-gray-400">Target goal: {threshold}% (Configure in Subjects tab)</div>
            )}

            {/* Visual Progress Track */}
            <div className="pt-4 space-y-2">
              <div className="flex justify-between text-[10px] font-mono uppercase text-gray-500">
                <span>Standing: {stats.overallPercentage}%</span>
                <span>Target: {threshold}%</span>
              </div>
              
              <div className="relative w-full h-4 bg-[#111111] border border-dark-border overflow-visible">
                {/* Progress bar fill */}
                <div
                  className={`h-full transition-all duration-500 ${
                    stats.overallPercentage >= threshold ? 'bg-gold' : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min(stats.overallPercentage, 100)}%` }}
                />
                
                {/* Target threshold indicator line */}
                <div 
                  className="absolute top-[-4px] bottom-[-4px] w-0.5 bg-yellow-400 z-10 shadow-lg flex items-center justify-center"
                  style={{ left: `${threshold}%` }}
                >
                  {/* Indicator flag */}
                  <span className="absolute bottom-full mb-1 text-[8px] font-mono bg-yellow-400 text-black px-1.5 py-0.5 font-bold uppercase tracking-tight whitespace-nowrap">
                    {threshold}% Goal
                  </span>
                </div>
              </div>
              
              <div className="flex justify-between text-[9px] font-mono text-gray-600">
                <span>0%</span>
                <span>50%</span>
                <span>{threshold}% (Goal)</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          {/* Analysis Action Insights Column */}
          <div className="flex flex-col justify-between">
            {targetMath.status === 'empty' ? (
              <div className="bg-dark-bg border border-dark-border p-4 h-full flex flex-col justify-center items-center text-center space-y-2">
                <BookOpen className="w-8 h-8 text-gray-600" />
                <h4 className="text-xs font-mono uppercase text-gray-400 font-bold">No Sessions Held</h4>
                <p className="text-[11px] text-gray-500 max-w-xs leading-relaxed">
                  Log overall or subject-specific attendances in the Attendance Logger tab to compute real-time targets.
                </p>
              </div>
            ) : targetMath.status === 'ontrack' ? (
              <div className="bg-gold/5 border border-gold/15 p-5 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 text-gold mb-3">
                    <Award className="w-5 h-5" />
                    <span className="text-xs font-mono uppercase tracking-wider font-bold">Exceeding Target Standing</span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Great work! Your current aggregate attendance of <strong className="text-white">{stats.overallPercentage}%</strong> is in safe standing relative to your goal of <strong className="text-gold">{threshold}%</strong>.
                  </p>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gold/10 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-mono uppercase text-gray-500 tracking-wider block">Safe Absences Buffer</span>
                    <span className="text-2xl font-mono font-bold text-gold block mt-0.5">
                      {targetMath.classesMissable} classes
                    </span>
                  </div>
                  <div className="text-right max-w-[180px]">
                    <span className="text-[9px] font-mono uppercase text-gray-500 tracking-wider block">Next Absence Standing</span>
                    <span className="text-xs font-mono font-bold text-gray-300 block mt-0.5">
                      {targetMath.classesMissable > 0 
                        ? `Drops to ~${targetMath.postMissPct}%` 
                        : `Drops below ${threshold}% immediately`}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-red-500/5 border border-red-500/15 p-5 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 text-red-400 mb-3">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                    <span className="text-xs font-mono uppercase tracking-wider font-bold">Standing Deficit Warning</span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Attention required. Your current standing of <strong className="text-white">{stats.overallPercentage}%</strong> is below your required target of <strong className="text-red-400">{threshold}%</strong>.
                  </p>
                </div>
                
                <div className="mt-4 pt-4 border-t border-red-500/10 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-mono uppercase text-gray-500 tracking-wider block">Consecutive Classes Needed</span>
                    <span className="text-2xl font-mono font-bold text-red-400 block mt-0.5">
                      {targetMath.classesNeeded} classes
                    </span>
                  </div>
                  <div className="text-right max-w-[180px]">
                    <span className="text-[9px] font-mono uppercase text-gray-500 tracking-wider block">Projected Recovery Standing</span>
                    <span className="text-xs font-mono font-bold text-gray-300 block mt-0.5">
                      Recovers to ~{targetMath.postAttendPct}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Attendance Progress Dashboard Section with Recharts Trend Chart */}
      <div className="bg-dark-card border border-dark-border p-6 rounded-none" id="monthly-progress-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 border-b border-dark-border-light pb-4">
          <div>
            <h3 className="text-[#E5E5E5] text-sm uppercase tracking-widest font-light flex items-center">
              <TrendingUp className="w-4 h-4 text-gold mr-2" />
              Monthly Attendance Trends
            </h3>
            <p className="text-xs text-gray-500 mt-1">Interactive progress trajectory over the six month academic period</p>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-gold bg-gold/5 border border-gold/10 px-3 py-1.5 rounded-none mt-2 sm:mt-0">
            July - December 2026
          </span>
        </div>

        {/* Monthly Attendance Recharts Trend Area Chart */}
        {subjects.length > 0 && stats.totalScheduled > 0 ? (
          <div className="h-64 sm:h-72 w-full mb-8" id="monthly-recharts-trend-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyChartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorPercentage" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#D4AF37" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1A1A1A" strokeDasharray="3 3" vertical={false} />
                <XAxis 
                  dataKey="month" 
                  stroke="#555555" 
                  fontSize={10} 
                  fontFamily="JetBrains Mono, monospace" 
                  tickLine={false}
                  dy={10}
                />
                <YAxis 
                  stroke="#555555" 
                  fontSize={10} 
                  fontFamily="JetBrains Mono, monospace" 
                  domain={[0, 100]} 
                  tickCount={6}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomMonthlyTooltip />} />
                <ReferenceLine 
                  y={threshold} 
                  stroke="#EF4444" 
                  strokeDasharray="4 4" 
                  label={{ 
                    value: `Min Threshold (${threshold}%)`, 
                    fill: '#EF4444', 
                    fontSize: 8, 
                    fontFamily: 'JetBrains Mono, monospace',
                    position: 'insideBottomRight',
                    offset: 10
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="percentage" 
                  name="Attendance Percentage" 
                  stroke="#D4AF37" 
                  strokeWidth={1.5}
                  fillOpacity={1} 
                  fill="url(#colorPercentage)" 
                  activeDot={{ r: 4, stroke: '#080808', strokeWidth: 1.5, fill: '#D4AF37' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-gray-500 font-mono border border-dashed border-dark-border-light mb-8">
            No class schedules recorded yet to generate trend chart.
          </div>
        )}

        {/* Individual Month Grid Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" id="monthly-grid-cards">
          {Object.entries(stats.monthlyStats).map(([monthKey, mStats]) => {
            const isTargetMet = mStats.percentage >= threshold;
            const progressColor = isTargetMet ? 'bg-gold' : 'bg-red-500';
            const progressBg = isTargetMet ? 'bg-gold/5 border border-gold/20' : 'bg-red-500/5 border border-red-500/20';
            
            return (
              <div 
                key={monthKey} 
                className="border border-dark-border p-4 bg-dark-bg/40 hover:bg-dark-bg transition-colors flex flex-col justify-between rounded-none"
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-serif italic text-white text-sm">{mStats.monthName}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-none font-mono ${progressBg} ${isTargetMet ? 'text-gold' : 'text-red-400'}`}>
                      {mStats.percentage}%
                    </span>
                  </div>

                  {/* Micro stats */}
                  <div className="flex text-[10px] text-gray-500 space-x-2 mb-4 font-mono uppercase tracking-tighter">
                    <span>Attended: <strong className="text-gray-300">{mStats.present}</strong></span>
                    <span>/</span>
                    <span>Missed: <strong className="text-gray-300">{mStats.absent}</strong></span>
                    <span>/</span>
                    <span>Total: <strong className="text-gray-300">{mStats.scheduled}</strong></span>
                  </div>
                </div>

                {/* Horizontal Progress Bar */}
                <div className="w-full bg-[#1A1A1A] h-1 rounded-none overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(mStats.percentage, 100)}%` }}
                    transition={{ duration: 0.8 }}
                    className={`h-full ${progressColor}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expanded Subject Wise Performance & Analytics Report */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-lower-grid">
        {/* Subject wise detailed report card */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-none lg:col-span-2 flex flex-col" id="subject-wise-report-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 border-b border-dark-border-light pb-4 gap-4">
            <div>
              <h3 className="text-[#E5E5E5] text-sm uppercase tracking-widest font-light flex items-center">
                <Layers className="w-4 h-4 text-gold mr-2" />
                Subject Analytics Report
              </h3>
              <p className="text-xs text-gray-500 mt-1">Course standings, color-coded distributions, and actionable consecutive metrics</p>
            </div>
            
            <div className="flex items-center gap-1.5 self-start sm:self-auto">
              <button 
                type="button"
                onClick={() => setActiveReportTab('all')}
                className={`px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider transition-colors ${
                  activeReportTab === 'all'
                    ? 'bg-gold text-black font-semibold'
                    : 'bg-dark-bg text-gray-400 hover:text-white border border-dark-border-light'
                }`}
              >
                All Courses
              </button>
              <button 
                type="button"
                onClick={() => setActiveReportTab('critical')}
                className={`px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider transition-colors ${
                  activeReportTab === 'critical'
                    ? 'bg-red-500 text-white font-semibold'
                    : 'bg-dark-bg text-gray-400 hover:text-white border border-dark-border-light'
                }`}
              >
                Below Target
              </button>
              <button 
                type="button"
                onClick={() => setActiveReportTab('ontrack')}
                className={`px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider transition-colors ${
                  activeReportTab === 'ontrack'
                    ? 'bg-gold/10 text-gold border border-gold/30'
                    : 'bg-dark-bg text-gray-400 hover:text-white border border-dark-border-light'
                }`}
              >
                On Track
              </button>
            </div>
          </div>

          {/* Recharts Subject Comparison Bar Chart */}
          {subjects.length > 0 && stats.totalScheduled > 0 && activeReportTab === 'all' && (
            <div className="mb-6 bg-dark-bg/20 p-4 border border-dark-border-light">
              <span className="text-[9px] font-mono uppercase text-gray-500 tracking-widest block mb-4">
                Relative Subject Standings (%)
              </span>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectChartData.filter(d => d.scheduled > 0)}
                    margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                    barSize={24}
                  >
                    <CartesianGrid stroke="#1A1A1A" strokeDasharray="3 3" vertical={false} />
                    <XAxis 
                      dataKey="code" 
                      stroke="#555555" 
                      fontSize={9} 
                      fontFamily="JetBrains Mono, monospace" 
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#555555" 
                      fontSize={9} 
                      fontFamily="JetBrains Mono, monospace" 
                      domain={[0, 100]}
                      tickCount={5}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip content={<CustomSubjectTooltip />} cursor={{ fill: 'rgba(212, 175, 55, 0.03)' }} />
                    <ReferenceLine 
                      y={threshold} 
                      stroke="#EF4444" 
                      strokeDasharray="3 3" 
                      label={{ 
                        value: `${threshold}% Goal`, 
                        fill: '#EF4444', 
                        fontSize: 7, 
                        fontFamily: 'JetBrains Mono, monospace', 
                        position: 'insideTopRight' 
                      }} 
                    />
                    <Bar dataKey="percentage" radius={[0, 0, 0, 0]}>
                      {subjectChartData.filter(d => d.scheduled > 0).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Analytical Feed List */}
          <div className="space-y-4 flex-1">
            {subjects.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-500 font-mono">
                No subjects registered. Setup subjects in the "Manage Subjects" tab.
              </div>
            ) : (
              (() => {
                let filteredStats = Object.values(stats.subjectStats);
                if (activeReportTab === 'critical') {
                  filteredStats = filteredStats.filter(s => s.scheduled > 0 && s.percentage < threshold);
                } else if (activeReportTab === 'ontrack') {
                  filteredStats = filteredStats.filter(s => s.scheduled === 0 || s.percentage >= threshold);
                }

                if (filteredStats.length === 0) {
                  return (
                    <div className="py-12 text-center text-xs text-gray-500 font-mono border border-dashed border-dark-border-light">
                      No subjects matched the active filter tab.
                    </div>
                  );
                }

                return filteredStats.map((subStat) => {
                  const sub = subjects.find(s => s.id === subStat.subjectId);
                  if (!sub) return null;

                  const isAlert = subStat.scheduled > 0 && subStat.percentage < threshold;
                  const insight = calculateSubjectInsight(subStat.present, subStat.absent, threshold);
                  const subColorHex = getColorHex(sub.color);

                  return (
                    <div 
                      key={subStat.subjectId} 
                      className="p-4 border border-dark-border bg-dark-bg/20 hover:bg-dark-bg/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative rounded-none"
                    >
                      {/* Left Block: Course Details & Color Strip */}
                      <div className="flex items-start space-x-3.5 min-w-0">
                        <div className="w-1.5 h-11 shrink-0" style={{ backgroundColor: subColorHex }} />
                        <div className="min-w-0">
                          <span className="text-sm font-medium text-gray-200 block truncate">{sub.name}</span>
                          <span className="text-[10px] text-gray-500 font-mono block uppercase truncate mt-0.5">
                            {sub.code || 'No Code'} • {sub.teacher || 'No Instructor'}
                          </span>
                          
                          {/* Inline Smart Actionable Advice */}
                          <div className="mt-2 flex items-center space-x-1.5 text-[10px] font-mono uppercase">
                            {insight.status === 'critical' ? (
                              <>
                                <TrendingDown className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                <span className="text-red-400 font-bold tracking-tight">
                                  CONSECUTIVE REQUIRED: {insight.consecutiveNeeded}
                                </span>
                              </>
                            ) : insight.status === 'ontrack' ? (
                              <>
                                <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                <span className="text-emerald-400 font-bold tracking-tight">
                                  BUFFER SESSIONS: {insight.missableCount} SAFE
                                </span>
                              </>
                            ) : (
                              <>
                                <Info className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                                <span className="text-gray-500 tracking-tight">No attendance data</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Block: Stats & Actionable Insights */}
                      <div className="flex items-center justify-between sm:justify-end space-x-6 shrink-0 border-t border-dark-border sm:border-t-0 pt-3 sm:pt-0">
                        <div className="text-left sm:text-right">
                          <span className="text-xs font-mono text-gray-300 block">{subStat.present}/{subStat.scheduled} Periods</span>
                          <span className="text-[9px] uppercase tracking-wider text-gray-500 block">Attended Log</span>
                        </div>
                        
                        <div className="flex flex-col items-end min-w-[80px]">
                          <div className="flex items-center space-x-1 font-mono">
                            <span className={`text-sm font-extrabold ${isAlert ? 'text-red-500 animate-pulse' : 'text-gold'}`}>
                              {subStat.percentage}%
                            </span>
                            {isAlert && <AlertTriangle className="w-3.5 h-3.5 text-red-500" />}
                          </div>
                          
                          <span className={`text-[8px] font-mono px-1.5 py-0.5 mt-1 border ${
                            insight.status === 'critical'
                              ? 'bg-red-500/5 text-red-400 border-red-500/10'
                              : insight.status === 'ontrack'
                                ? 'bg-gold/5 text-gold border-gold/10'
                                : 'bg-dark-border text-gray-500 border-transparent'
                          } uppercase`}>
                            {insight.status === 'critical' ? 'CRITICAL' : insight.status === 'ontrack' ? 'ON TRACK' : 'FREE'}
                          </span>
                        </div>
                      </div>

                      {/* Bottom Insight micro-tip bar */}
                      <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-dark-border" />
                    </div>
                  );
                });
              })()
            )}
          </div>
        </div>

        {/* Notifications and Alerts quick center */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-none flex flex-col justify-between" id="notifications-quick-center">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-dark-border-light pb-4">
              <h3 className="text-[#E5E5E5] text-sm uppercase tracking-widest font-light flex items-center">
                <Bell className="w-4 h-4 text-gold mr-2" />
                Alert Status
              </h3>
              <div className="relative">
                <Bell className="w-4 h-4 text-gray-400" />
                {alerts.filter(a => !a.isRead).length > 0 && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                )}
              </div>
            </div>

            {/* Alert Rules details */}
            <div className="p-3.5 bg-dark-bg border border-dark-border-light rounded-none mb-6 space-y-3 font-mono">
              <div className="flex items-center space-x-2 text-xs text-gray-400">
                <TrendingUp className="w-4 h-4 text-gold" />
                <span>Limit Threshold: <strong className="text-gold">{threshold}%</strong></span>
              </div>
              <div className="flex items-center space-x-2 text-xs text-gray-400">
                <Mail className="w-4 h-4 text-gold" />
                <span className="truncate">Recipient: <strong className="text-gray-300">{emailAddress || 'Not Configured'}</strong></span>
              </div>
            </div>

            {/* Recent alert alerts */}
            <div className="space-y-3 max-h-[140px] overflow-y-auto pr-1">
              {alerts.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-xs text-gray-500">All systems green. No active alerts.</p>
                </div>
              ) : (
                alerts.slice(0, 2).map((a) => (
                  <div key={a.id} className="p-2.5 border border-red-950 bg-red-950/10 rounded-none flex items-start space-x-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-red-400 truncate">{a.subjectName} Alert</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5 truncate">{a.percentage}% attendance</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button 
            onClick={() => onNavigateToTab('alerts')}
            className="w-full py-2.5 text-center text-xs font-mono uppercase tracking-widest text-gold bg-gold/5 border border-gold/15 hover:bg-gold/10 hover:text-white transition-colors mt-6 block cursor-pointer"
          >
            Rules Panel
          </button>
        </div>
      </div>
    </div>
  );
}

