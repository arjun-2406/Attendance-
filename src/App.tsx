import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  CalendarDays, 
  BookOpen, 
  Clock, 
  BellRing, 
  FileDown, 
  RotateCcw,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Menu,
  X
} from 'lucide-react';

import { Subject, DailyAttendanceRecord, PeriodRecord, Timetable, LowAttendanceAlert } from './types';
import { 
  calculateAttendanceStats, 
  INITIAL_SUBJECTS, 
  INITIAL_TIMETABLE, 
  generateInitialAttendanceRecords,
  checkAndGenerateAlerts,
  MOCK_SUBJECTS,
  MOCK_TIMETABLE,
  generateMockAttendanceRecords
} from './utils';

// Import our sub-components
import Dashboard from './components/Dashboard';
import AttendanceLogger from './components/AttendanceLogger';
import SubjectManager from './components/SubjectManager';
import TimetableEditor from './components/TimetableEditor';
import AlertSimulator from './components/AlertSimulator';
import ReportExporter from './components/ReportExporter';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core Persistent States
  const [subjects, setSubjects] = useState<Subject[]>(() => {
    const saved = localStorage.getItem('attendance_subjects');
    return saved ? JSON.parse(saved) : INITIAL_SUBJECTS;
  });

  const [timetable, setTimetable] = useState<Timetable>(() => {
    const saved = localStorage.getItem('attendance_timetable');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Keys in JSON are strings, convert them back to numbers
        const converted: Timetable = {};
        Object.entries(parsed).forEach(([k, v]) => {
          converted[parseInt(k, 10)] = v as (string | null)[];
        });
        return converted;
      } catch (e) {
        return INITIAL_TIMETABLE;
      }
    }
    return INITIAL_TIMETABLE;
  });

  const [records, setRecords] = useState<DailyAttendanceRecord[]>(() => {
    const saved = localStorage.getItem('attendance_records');
    return saved ? JSON.parse(saved) : generateInitialAttendanceRecords();
  });

  const [threshold, setThreshold] = useState<number>(() => {
    const saved = localStorage.getItem('attendance_threshold');
    return saved ? parseInt(saved, 10) : 75;
  });

  const [emailAddress, setEmailAddress] = useState<string>(() => {
    const saved = localStorage.getItem('attendance_email_address');
    return saved || 'jarjun2406@gmail.com';
  });

  const [emailEnabled, setEmailEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('attendance_email_enabled');
    return saved ? saved === 'true' : true;
  });

  const [alerts, setAlerts] = useState<LowAttendanceAlert[]>(() => {
    const saved = localStorage.getItem('attendance_alerts');
    return saved ? JSON.parse(saved) : [];
  });

  // Save changes to Local Storage
  useEffect(() => {
    localStorage.setItem('attendance_subjects', JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem('attendance_timetable', JSON.stringify(timetable));
  }, [timetable]);

  useEffect(() => {
    localStorage.setItem('attendance_records', JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem('attendance_threshold', String(threshold));
  }, [threshold]);

  useEffect(() => {
    localStorage.setItem('attendance_email_address', emailAddress);
  }, [emailAddress]);

  useEffect(() => {
    localStorage.setItem('attendance_email_enabled', String(emailEnabled));
  }, [emailEnabled]);

  useEffect(() => {
    localStorage.setItem('attendance_alerts', JSON.stringify(alerts));
  }, [alerts]);

  // Derived overall metrics state
  const stats = useMemo(() => {
    return calculateAttendanceStats(records, subjects);
  }, [records, subjects]);

  // Callback to update a single day's attendance record
  const handleUpdateRecord = (dateStr: string, updatedPeriods: PeriodRecord[], isLeaveDay?: boolean) => {
    setRecords((prev) => 
      prev.map((r) => 
        r.date === dateStr 
          ? { ...r, periods: updatedPeriods, isLeaveDay: isLeaveDay !== undefined ? isLeaveDay : r.isLeaveDay } 
          : r
      )
    );

    // If auto email notifications are enabled, we can run a check right after a record updates!
    if (emailEnabled) {
      setTimeout(() => {
        // Recalculate stats with the latest logs
        setRecords((currentRecords) => {
          const freshStats = calculateAttendanceStats(currentRecords, subjects);
          setAlerts((currentAlerts) => {
            const { newAlerts, alertCreated } = checkAndGenerateAlerts(
              freshStats,
              subjects,
              threshold,
              emailAddress,
              currentAlerts
            );
            return newAlerts;
          });
          return currentRecords;
        });
      }, 500);
    }
  };

  // Add Subject
  const handleAddSubject = (newSub: Omit<Subject, 'id'>) => {
    const id = `sub-${Date.now()}`;
    const created: Subject = { id, ...newSub };
    setSubjects((prev) => [...prev, created]);
  };

  // Edit Subject
  const handleEditSubject = (editedSub: Subject) => {
    setSubjects((prev) => prev.map((s) => s.id === editedSub.id ? editedSub : s));
  };

  // Delete Subject safely
  const handleDeleteSubject = (id: string) => {
    // 1. Remove from subjects list
    setSubjects((prev) => prev.filter((s) => s.id !== id));

    // 2. Clear from Timetables
    setTimetable((prev) => {
      const updated: Timetable = {};
      Object.entries(prev).forEach(([weekday, periods]) => {
        const periodArray = periods as (string | null)[];
        updated[parseInt(weekday, 10)] = periodArray.map((p) => p === id ? null : p);
      });
      return updated;
    });

    // 3. Set to null / leave status in Daily Records
    setRecords((prev) => 
      prev.map((record) => ({
        ...record,
        periods: record.periods.map((p) => p.subjectId === id ? { ...p, subjectId: null, status: 'leave' as const } : p)
      }))
    );
  };

  // Clear Alerts History
  const handleClearAlerts = () => {
    setAlerts([]);
  };

  // Mark single alert read
  const handleMarkAlertRead = (id: string) => {
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, isRead: true } : a));
  };

  // Trigger manually run simulated attendance audit
  const handleTriggerSimulation = () => {
    const { newAlerts } = checkAndGenerateAlerts(
      stats,
      subjects,
      threshold,
      emailAddress,
      alerts
    );
    setAlerts(newAlerts);
  };

  // Update Email configurations
  const handleUpdateEmailConfig = (email: string, enabled: boolean) => {
    setEmailAddress(email);
    setEmailEnabled(enabled);
    alert('✓ Low attendance automated notification rules updated!');
  };

  // Import Backup DB from JSON
  const handleImportBackup = (backupStr: string): boolean => {
    try {
      const parsed = JSON.parse(backupStr);
      if (parsed.subjects && Array.isArray(parsed.subjects) && parsed.records && Array.isArray(parsed.records)) {
        setSubjects(parsed.subjects);
        setRecords(parsed.records);
        return true;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };

  // Wrapper to update Timetable AND instantly propagate it to any UNMARKED / PENDING records in the database
  const handleUpdateTimetable = (newTimetable: Timetable) => {
    setTimetable(newTimetable);
    setRecords((prevRecords) => {
      return prevRecords.map((record) => {
        // If a record is fully unmarked/pending, automatically sync it to the new default timetable preset
        const isFullyPending = record.periods.every(
          (p) => p.status === 'pending' || p.status === 'leave'
        );
        
        if (isFullyPending) {
          const date = new Date(record.date);
          const dayOfWeek = date.getDay(); // 1 = Monday, ..., 6 = Saturday
          const defaultPeriods = newTimetable[dayOfWeek] || [null, null, null, null, null, null, null];
          
          return {
            ...record,
            periods: defaultPeriods.map((subjectId, idx) => {
              const periodNumber = idx + 1;
              return {
                periodNumber,
                subjectId,
                status: subjectId === null ? ('leave' as const) : ('pending' as const)
              };
            })
          };
        }
        return record;
      });
    });
  };

  // Factory Reset database back to default initial values or completely blank slate
  const handleFactoryReset = () => {
    const confirmBlank = window.confirm(
      "Would you like to clear the database and Start with a Completely Blank Slate?\n\n• Click [OK] to WIPE ALL subjects, timetables, and logs to start fresh.\n• Click [Cancel] to load the default Demo Mock Dataset with pre-populated records."
    );

    if (confirmBlank) {
      setSubjects(INITIAL_SUBJECTS);
      setTimetable(INITIAL_TIMETABLE);
      setRecords(generateInitialAttendanceRecords());
      setThreshold(75);
      setAlerts([]);
      setEmailAddress('jarjun2406@gmail.com');
      setEmailEnabled(true);
      setActiveTab('dashboard');
      alert('✓ Database has been completely wiped to a blank slate! You can now add your own courses and timetable presets.');
    } else {
      const confirmDemo = window.confirm('Would you like to restore/load the Demo Mock Dataset?');
      if (confirmDemo) {
        setSubjects(MOCK_SUBJECTS);
        setTimetable(MOCK_TIMETABLE);
        setRecords(generateMockAttendanceRecords());
        setThreshold(75);
        setAlerts([]);
        setEmailAddress('jarjun2406@gmail.com');
        setEmailEnabled(true);
        setActiveTab('dashboard');
        alert('✓ Demo Mock Dataset successfully restored.');
      }
    }
  };

  // Sidebar/Header Menu Items list
  const MENU_ITEMS = [
    { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
    { id: 'logger', label: 'Mark Attendance', icon: CalendarDays },
    { id: 'subjects', label: 'Manage Subjects', icon: BookOpen },
    { id: 'timetable', label: 'Class Timetable', icon: Clock },
    { id: 'alerts', label: 'Automated Alerts', icon: BellRing },
    { id: 'reports', label: 'Reports & Export', icon: FileDown },
  ];

  return (
    <div className="min-h-screen bg-dark-bg text-[#E5E5E5] flex flex-col font-sans select-none print:bg-white" id="app-container">
      
      {/* GLOBAL HEADER BAR */}
      <header className="bg-dark-header border-b border-dark-border-light px-6 py-4 flex items-center justify-between sticky top-0 z-40 print:hidden">
        <div className="flex items-center space-x-4">
          <div className="w-9 h-9 bg-gradient-to-br from-gold to-gold-dark rounded-xs rotate-45 flex items-center justify-center text-black -rotate-45 font-bold shadow-md shadow-gold/10">
            <GraduationCap className="w-4 h-4 text-black rotate-45" />
          </div>
          <div>
            <h1 className="font-light tracking-widest text-[#E5E5E5] text-sm sm:text-base uppercase">
              Attend<span className="font-bold text-gold">Pro</span>
              <span className="text-[9px] tracking-tight text-gold/50 ml-2 font-mono">SYSTEM v2.6</span>
            </h1>
            <span className="text-[10px] text-gray-500 tracking-wider block uppercase font-mono">July - December 2026 Term</span>
          </div>
        </div>

        {/* Global Stand status on Top Header */}
        <div className="flex items-center space-x-4">
          <div className="hidden sm:flex items-center space-x-2 bg-dark-card border border-dark-border px-3.5 py-1.5 rounded-none">
            <ShieldCheck className="w-4 h-4 text-gold" />
            <span className="text-xs text-gray-400 font-medium">
              Overall Stand: <strong className={stats.overallPercentage >= threshold ? 'text-gold' : 'text-red-500'}>{stats.overallPercentage}%</strong>
            </span>
          </div>

          {/* Reset factory button */}
          <button
            onClick={handleFactoryReset}
            className="p-2 border border-dark-border-light text-gray-400 hover:text-gold hover:bg-dark-card rounded-none transition-colors flex items-center space-x-1 cursor-pointer text-xs"
            title="Reset Database"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="text-[10px] font-mono uppercase tracking-wider hidden lg:inline">Reset DB</span>
          </button>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-gray-400 hover:text-gold hover:bg-dark-card rounded-none md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* CORE WORKSPACE SECTION */}
      <div className="flex-1 flex flex-col md:flex-row relative">
        
        {/* DESKTOP SIDE NAVIGATION PANEL */}
        <nav className="w-64 bg-dark-header border-r border-dark-border p-5 hidden md:flex flex-col justify-between sticky top-[69px] h-[calc(100vh-69px)] shrink-0 print:hidden">
          <div className="space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-gold px-3.5 block mb-4">
              Navigator
            </span>

            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              // Highlight alerts tab with count badge
              const unreadAlerts = alerts.filter(a => !a.isRead).length;

              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-none text-xs font-medium uppercase tracking-wider transition-all cursor-pointer border-l-2 ${
                    isActive
                      ? 'bg-dark-card border-gold text-gold font-bold'
                      : 'text-gray-400 hover:text-white hover:bg-dark-card border-transparent'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-gold' : 'text-gray-500'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.id === 'alerts' && unreadAlerts > 0 && (
                    <span className={`px-2 py-0.5 rounded-none text-[9px] font-mono font-bold ${
                      isActive ? 'bg-gold text-black' : 'bg-red-500 text-white'
                    }`}>
                      {unreadAlerts}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* User profile details at bottom */}
          <div className="border-t border-dark-border pt-4 flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full border border-gold flex items-center justify-center text-xs font-bold text-gold bg-dark-card font-mono">
              AJ
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold text-gray-300 block truncate uppercase tracking-tight">Arjun J</span>
              <span className="text-[9px] text-gray-500 font-mono block truncate uppercase">Student Portal</span>
            </div>
          </div>
        </nav>

        {/* MOBILE POPUP NAVIGATION MENU */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute inset-x-0 top-0 bg-dark-header border-b border-dark-border-light p-5 shadow-xl z-30 flex flex-col space-y-2 md:hidden print:hidden"
            >
              {MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const unreadAlerts = alerts.filter(a => !a.isRead).length;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-none text-xs font-medium uppercase tracking-wider transition-all border-l-2 ${
                      isActive
                        ? 'bg-dark-card border-gold text-gold font-bold'
                        : 'text-gray-400 hover:bg-dark-card border-transparent'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-gold' : 'text-gray-500'}`} />
                      <span>{item.label}</span>
                    </div>

                    {item.id === 'alerts' && unreadAlerts > 0 && (
                      <span className="px-2 py-0.5 rounded-none text-[9px] font-mono bg-red-500 text-white">
                        {unreadAlerts}
                      </span>
                    )}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* VIEW CONTAINER */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full overflow-hidden print:p-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard
                  stats={stats}
                  subjects={subjects}
                  records={records}
                  alerts={alerts}
                  threshold={threshold}
                  emailAddress={emailAddress}
                  onNavigateToTab={(tab) => setActiveTab(tab)}
                  onMarkDateSelect={() => {}}
                  onUpdateThreshold={setThreshold}
                />
              )}

              {activeTab === 'logger' && (
                <AttendanceLogger
                  records={records}
                  subjects={subjects}
                  timetable={timetable}
                  onUpdateRecord={handleUpdateRecord}
                />
              )}

              {activeTab === 'subjects' && (
                <SubjectManager
                  subjects={subjects}
                  stats={stats}
                  threshold={threshold}
                  onAddSubject={handleAddSubject}
                  onEditSubject={handleEditSubject}
                  onDeleteSubject={handleDeleteSubject}
                  onUpdateThreshold={setThreshold}
                />
              )}

              {activeTab === 'timetable' && (
                <TimetableEditor
                  timetable={timetable}
                  subjects={subjects}
                  onUpdateTimetable={handleUpdateTimetable}
                />
              )}

              {activeTab === 'alerts' && (
                <AlertSimulator
                  alerts={alerts}
                  subjects={subjects}
                  stats={stats}
                  threshold={threshold}
                  emailAddress={emailAddress}
                  emailEnabled={emailEnabled}
                  onUpdateEmailConfig={handleUpdateEmailConfig}
                  onClearAlerts={handleClearAlerts}
                  onMarkAlertRead={handleMarkAlertRead}
                  onTriggerSimulation={handleTriggerSimulation}
                />
              )}

              {activeTab === 'reports' && (
                <ReportExporter
                  stats={stats}
                  subjects={subjects}
                  records={records}
                  threshold={threshold}
                  onImportBackup={handleImportBackup}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* FOOTER */}
      <footer className="bg-[#0A0A0A] border-t border-dark-border-light py-4 text-[9px] uppercase tracking-[0.25em] text-gray-500 px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 print:hidden">
        <div>Administrative Dashboard System — Private Access Only</div>
        <div className="flex flex-wrap gap-4 sm:gap-6 justify-center">
          <span className="text-gold">Auto-Sync Active</span>
          <span>Notifications: [{emailEnabled ? 'Enabled' : 'Disabled'}]</span>
          <span className="text-gray-600 font-mono">July - December 2026 Term</span>
        </div>
      </footer>
    </div>
  );
}

