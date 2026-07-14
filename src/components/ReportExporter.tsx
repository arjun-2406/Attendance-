import React, { useRef, useState } from 'react';
import { 
  Download, 
  Printer, 
  Database, 
  Upload, 
  AlertTriangle,
  ClipboardList,
  CheckCircle,
  X
} from 'lucide-react';
import { Subject, DailyAttendanceRecord } from '../types';
import { 
  AttendanceStats, 
  exportAttendanceSummaryCSV, 
  exportDailyLogsCSV 
} from '../utils';

interface ReportExporterProps {
  stats: AttendanceStats;
  subjects: Subject[];
  records: DailyAttendanceRecord[];
  threshold: number;
  onImportBackup: (backupData: string) => boolean;
}

export default function ReportExporter({
  stats,
  subjects,
  records,
  threshold,
  onImportBackup,
}: ReportExporterProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Trigger feedback message that auto-clears
  const showFeedback = (message: string, type: 'success' | 'error') => {
    setFeedback({ message, type });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  // Download summary CSV
  const handleDownloadSummaryCSV = () => {
    try {
      const csvContent = exportAttendanceSummaryCSV(stats, subjects);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'attendance_summary_report.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showFeedback('Attendance summary CSV downloaded successfully!', 'success');
    } catch (e) {
      showFeedback('Failed to generate summary report.', 'error');
    }
  };

  // Download detailed logs CSV
  const handleDownloadDetailedCSV = () => {
    try {
      const csvContent = exportDailyLogsCSV(records, subjects);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'attendance_detailed_daily_logs.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showFeedback('Detailed daily logs CSV downloaded successfully!', 'success');
    } catch (e) {
      showFeedback('Failed to generate daily logs sheet.', 'error');
    }
  };

  // Download complete JSON backup
  const handleDownloadJSONBackup = () => {
    try {
      const backupObj = {
        version: '1.0',
        timestamp: new Date().toISOString(),
        subjects,
        records,
      };
      const jsonString = JSON.stringify(backupObj, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'attendance_database_backup.json');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showFeedback('Local database backup exported successfully!', 'success');
    } catch (e) {
      showFeedback('Failed to export system database backup.', 'error');
    }
  };

  // Upload and restore JSON backup
  const handleUploadJSONBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        showFeedback('Could not read the uploaded file.', 'error');
        return;
      }

      const success = onImportBackup(text);
      if (success) {
        showFeedback('Database successfully restored from backup file!', 'success');
      } else {
        showFeedback('Failed to restore database. Invalid backup file format.', 'error');
      }
    };
    reader.readAsText(file);
    // Reset file input value so same file can be uploaded again
    if (e.target) e.target.value = '';
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8 animate-fade-in" id="report-exporter-tab">
      
      {/* Inline Feedback Banner */}
      {feedback && (
        <div 
          className={`p-4 border font-mono text-xs flex justify-between items-center transition-all ${
            feedback.type === 'success' 
              ? 'bg-gold/10 border-gold/30 text-gold' 
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}
          id="exporter-feedback-banner"
        >
          <div className="flex items-center space-x-2">
            <span className="font-bold">[{feedback.type === 'success' ? 'SYSTEM' : 'ERROR'}]</span>
            <span>{feedback.message}</span>
          </div>
          <button 
            onClick={() => setFeedback(null)}
            className="p-1 hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* EXPORT OPTIONS TOP BAR */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* CSV Summary */}
        <div className="bg-dark-card border border-dark-border p-5 rounded-none flex flex-col justify-between hover:border-gray-700 transition-colors">
          <div className="space-y-2">
            <div className="p-2.5 bg-gold/5 border border-gold/15 text-gold rounded-none w-fit">
              <ClipboardList className="w-4 h-4" />
            </div>
            <h4 className="font-light text-white text-sm font-serif italic mt-1">Attendance Summary CSV</h4>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Download overall metrics, attendance counts, and standings per subject.
            </p>
          </div>
          <button
            onClick={handleDownloadSummaryCSV}
            className="w-full mt-5 bg-gold hover:bg-gold/90 text-black py-2.5 rounded-none font-bold font-mono uppercase tracking-widest text-[10px] flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>

        {/* Detailed logs CSV */}
        <div className="bg-dark-card border border-dark-border p-5 rounded-none flex flex-col justify-between hover:border-gray-700 transition-colors">
          <div className="space-y-2">
            <div className="p-2.5 bg-gold/5 border border-gold/15 text-gold rounded-none w-fit">
              <ClipboardList className="w-4 h-4" />
            </div>
            <h4 className="font-light text-white text-sm font-serif italic mt-1">Detailed Daily Logs CSV</h4>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Download the complete day-by-day, period-by-period attendance grid sheet.
            </p>
          </div>
          <button
            onClick={handleDownloadDetailedCSV}
            className="w-full mt-5 bg-transparent hover:bg-gold/5 text-gold border border-gold/30 hover:border-gold py-2.5 rounded-none font-bold font-mono uppercase tracking-widest text-[10px] flex items-center justify-center space-x-1.5 cursor-pointer transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Grid Logs</span>
          </button>
        </div>

        {/* Print Report PDF */}
        <div className="bg-dark-card border border-dark-border p-5 rounded-none flex flex-col justify-between hover:border-gray-700 transition-colors">
          <div className="space-y-2">
            <div className="p-2.5 bg-gold/5 border border-gold/15 text-gold rounded-none w-fit">
              <Printer className="w-4 h-4" />
            </div>
            <h4 className="font-light text-white text-sm font-serif italic mt-1">Print Academic Report</h4>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Generates a printer-friendly layout designed for academic or administrative review.
            </p>
          </div>
          <button
            onClick={handlePrint}
            className="w-full mt-5 bg-[#1A1A1A] hover:bg-[#252525] text-gray-300 border border-dark-border-light py-2.5 rounded-none font-bold font-mono uppercase tracking-widest text-[10px] flex items-center justify-center space-x-1.5 cursor-pointer transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-gold" />
            <span>Print Report (PDF)</span>
          </button>
        </div>

        {/* Backup & Restore database */}
        <div className="bg-dark-card border border-dark-border p-5 rounded-none flex flex-col justify-between hover:border-gray-700 transition-colors">
          <div className="space-y-2">
            <div className="p-2.5 bg-gold/5 border border-gold/15 text-gold rounded-none w-fit">
              <Database className="w-4 h-4" />
            </div>
            <h4 className="font-light text-white text-sm font-serif italic mt-1">Backup & Restore Center</h4>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              Export the entire database as a JSON file, or restore data from a previous backup file.
            </p>
          </div>
          
          <div className="grid grid-cols-2 gap-2 mt-5">
            <button
              onClick={handleDownloadJSONBackup}
              className="bg-dark-bg hover:bg-[#1A1A1A] text-gray-300 border border-dark-border py-2 rounded-none font-bold font-mono uppercase tracking-wider text-[9px] flex items-center justify-center space-x-1 cursor-pointer transition-colors"
            >
              <Download className="w-3 h-3" />
              <span>Backup</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-gold hover:bg-gold/90 text-black py-2 rounded-none font-bold font-mono uppercase tracking-wider text-[9px] flex items-center justify-center space-x-1 cursor-pointer transition-colors"
            >
              <Upload className="w-3 h-3" />
              <span>Restore</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleUploadJSONBackup}
              accept=".json"
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* FULL FORMATTED PREVIEW REPORT TABLE */}
      <div className="bg-dark-card border border-dark-border p-6 rounded-none print:bg-black print:text-white print:border-none space-y-6" id="report-printable-area">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-dark-border pb-5 gap-4">
          <div className="flex items-center space-x-3">
            <ClipboardList className="w-5 h-5 text-gold print:hidden" />
            <div>
              <h3 className="text-white text-base uppercase tracking-widest font-light">Official Attendance & Progress Report</h3>
              <p className="text-xs text-gray-500 mt-1">July 2026 - December 2026 Academic Term</p>
            </div>
          </div>
          
          <div className="text-left sm:text-right">
            <span className="text-[9px] text-gray-500 block font-mono font-bold uppercase tracking-wider">Overall Attendance Standing</span>
            <span className={`text-xl font-mono font-bold block mt-1 ${stats.overallPercentage >= threshold ? 'text-gold' : 'text-red-400'}`}>
              {stats.overallPercentage}%
            </span>
          </div>
        </div>

        {/* Core summary statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-dark-bg p-4 rounded-none border border-dark-border print:bg-transparent print:border print:border-gray-800">
          <div className="text-center">
            <span className="text-[9px] text-gray-500 uppercase font-mono tracking-wider block">Total Scheduled Classes</span>
            <span className="text-sm font-bold text-gray-300 mt-1 block">{stats.totalScheduled} periods</span>
          </div>
          <div className="text-center border-l border-dark-border">
            <span className="text-[9px] text-gray-500 uppercase font-mono tracking-wider block">Periods Attended</span>
            <span className="text-sm font-bold text-gold mt-1 block">{stats.totalPresent} periods</span>
          </div>
          <div className="text-center border-l border-dark-border">
            <span className="text-[9px] text-gray-500 uppercase font-mono tracking-wider block">Periods Missed</span>
            <span className="text-sm font-bold text-red-400 mt-1 block">{stats.totalAbsent} periods</span>
          </div>
          <div className="text-center border-l border-dark-border">
            <span className="text-[9px] text-gray-500 uppercase font-mono tracking-wider block">Target Threshold</span>
            <span className="text-sm font-bold text-gray-400 mt-1 block">{threshold}% minimum</span>
          </div>
        </div>

        {/* Course performance table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-dark-border bg-dark-header text-gray-400 text-[9px] uppercase font-mono tracking-wider font-bold">
                <th className="py-3 px-4">Subject Code</th>
                <th className="py-3 px-4">Subject Name</th>
                <th className="py-3 px-4">Instructor</th>
                <th className="py-3 px-4 text-center">Attended</th>
                <th className="py-3 px-4 text-center">Missed</th>
                <th className="py-3 px-4 text-center">Held</th>
                <th className="py-3 px-4 text-right">Attendance %</th>
                <th className="py-3 px-4 text-right">Administrative Stand</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border">
              {subjects.map((sub) => {
                const subStat = stats.subjectStats[sub.id] || {
                  present: 0,
                  absent: 0,
                  leave: 0,
                  pending: 0,
                  scheduled: 0,
                  percentage: 100,
                };
                const isAlert = subStat.scheduled > 0 && subStat.percentage < threshold;

                return (
                  <tr key={sub.id} className="hover:bg-dark-bg/20 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-gold">{sub.code || 'N/A'}</td>
                    <td className="py-3.5 px-4 font-light text-gray-200">{sub.name}</td>
                    <td className="py-3.5 px-4 text-gray-400 font-mono text-xs">{sub.teacher || 'Unassigned'}</td>
                    <td className="py-3.5 px-4 text-center font-mono text-gray-300">{subStat.present}</td>
                    <td className="py-3.5 px-4 text-center font-mono text-gray-300">{subStat.absent}</td>
                    <td className="py-3.5 px-4 text-center font-mono text-gray-300">{subStat.scheduled}</td>
                    <td className={`py-3.5 px-4 text-right font-mono font-bold ${isAlert ? 'text-red-400' : 'text-gold'}`}>
                      {subStat.percentage}%
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isAlert ? (
                        <span className="inline-flex items-center space-x-1 text-red-400 font-mono font-bold bg-red-500/5 border border-red-500/15 px-2.5 py-0.5 rounded-none text-[9px] uppercase tracking-wider">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Flagged</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-gold font-mono font-bold bg-gold/5 border border-gold/15 px-2.5 py-0.5 rounded-none text-[9px] uppercase tracking-wider">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          <span>Satisfactory</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Official-style certificate/signoff block for print only */}
        <div className="hidden print:block border-t border-gray-800 pt-10 mt-12 grid grid-cols-2 gap-8 text-[#E5E5E5] font-mono">
          <div className="space-y-4">
            <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">Administrative Reviewer Remarks</p>
            <div className="h-14 border border-dashed border-gray-800 bg-black" />
            <div className="flex justify-between items-center text-[9px] text-gray-400 font-semibold pt-4">
              <span>Reviewer Signature: _______________________</span>
              <span>Date: ____________________</span>
            </div>
          </div>
          
          <div className="flex flex-col justify-end text-right text-[9px] text-gray-500 space-y-1">
            <p className="font-bold text-gray-300 text-xs">Official Document Verified</p>
            <p>Generated via Attendance System</p>
            <p>Authorized Student Registry Portal Server Audit</p>
          </div>
        </div>
      </div>

    </div>
  );
}
