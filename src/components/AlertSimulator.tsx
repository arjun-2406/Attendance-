import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, 
  Mail, 
  AlertTriangle, 
  Play, 
  Trash2, 
  Check, 
  Loader2, 
  Smartphone,
  ShieldAlert,
  X
} from 'lucide-react';
import { Subject, LowAttendanceAlert } from '../types';
import { AttendanceStats } from '../utils';

interface AlertSimulatorProps {
  alerts: LowAttendanceAlert[];
  subjects: Subject[];
  stats: AttendanceStats;
  threshold: number;
  emailAddress: string;
  emailEnabled: boolean;
  onUpdateEmailConfig: (email: string, enabled: boolean) => void;
  onClearAlerts: () => void;
  onMarkAlertRead: (id: string) => void;
  onTriggerSimulation: () => void;
}

export default function AlertSimulator({
  alerts,
  subjects,
  stats,
  threshold,
  emailAddress,
  emailEnabled,
  onUpdateEmailConfig,
  onClearAlerts,
  onMarkAlertRead,
  onTriggerSimulation,
}: AlertSimulatorProps) {
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<'success' | 'no-alerts' | null>(null);
  const [selectedEmailPreview, setSelectedEmailPreview] = useState<LowAttendanceAlert | null>(null);

  // Temporary inputs
  const [tempEmail, setTempEmail] = useState(emailAddress);
  const [tempEnabled, setTempEnabled] = useState(emailEnabled);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateEmailConfig(tempEmail.trim(), tempEnabled);
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    setSimulationResult(null);

    // Simulate network checking delays
    setTimeout(() => {
      onTriggerSimulation();
      setIsSimulating(false);
      
      // Determine if any subject is actually low
      const lowCount = Object.values(stats.subjectStats).filter(
        (s) => s.scheduled > 0 && s.percentage < threshold
      ).length;

      if (lowCount > 0) {
        setSimulationResult('success');
      } else {
        setSimulationResult('no-alerts');
      }

      // Automatically fade out simulation status after 3 seconds
      setTimeout(() => {
        setSimulationResult(null);
      }, 3500);
    }, 1500);
  };

  return (
    <div className="space-y-8 animate-fade-in" id="alert-simulator-tab">
      
      {/* Alert Configuration Form and Control Center */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Email Alert Settings */}
        <div className="bg-dark-card border border-dark-border p-6 rounded-none lg:col-span-2">
          <div className="flex items-center space-x-2.5 mb-4 border-b border-dark-border-light pb-3">
            <Mail className="w-4 h-4 text-gold" />
            <h3 className="text-white text-sm uppercase tracking-widest font-light">Automated Dispatcher Config</h3>
          </div>
          <p className="text-xs text-gray-500 mb-6 leading-relaxed">
            Configure the recipient registry where alerts are dispatched when student logs fall below the designated {threshold}% academic threshold.
          </p>

          <form onSubmit={handleSaveConfig} className="space-y-5">
            <div className="flex items-center justify-between p-4 bg-dark-bg border border-dark-border rounded-none">
              <div>
                <span className="text-xs font-semibold text-gray-300 block">Notification Status</span>
                <span className="text-[10px] text-gray-500">Enable automatic warning dispatches during audit logs</span>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={tempEnabled} 
                  onChange={(e) => setTempEnabled(e.target.checked)}
                  className="sr-only peer" 
                />
                <div className="w-11 h-6 bg-gray-800 peer-focus:outline-none rounded-none peer peer-checked:after:translate-x-full peer-checked:after:border-black after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 after:rounded-none after:h-5 after:w-5 after:transition-all peer-checked:bg-gold peer-checked:after:bg-black"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                  Recipient Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. jarjun2406@gmail.com"
                  value={tempEmail}
                  onChange={(e) => setTempEmail(e.target.value)}
                  className="w-full text-xs pl-4 pr-4 py-3 bg-dark-bg border border-dark-border text-gray-200 rounded-none focus:outline-none focus:border-gold font-medium"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full bg-[#1A1A1A] hover:bg-[#252525] text-gold font-mono uppercase tracking-widest border border-dark-border-light py-3 px-4 rounded-none text-xs transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Update Rules</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Simulator Control Trigger */}
        <div className="bg-gradient-to-br from-[#0F0F0F] to-[#151515] border border-dark-border rounded-none p-6 text-white flex flex-col justify-between shadow-sm">
          <div>
            <span className="text-[9px] uppercase tracking-widest bg-gold/10 border border-gold/20 font-mono font-bold px-2 py-1 rounded-none text-gold">
              Administrative Engine
            </span>
            <h3 className="font-serif italic text-white text-base mt-4">Notification Simulator</h3>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              Manually trigger the system-wide attendance audit. This scans all subject logs and simulates automated background email dispatches for any flags.
            </p>
          </div>

          <div className="mt-6 space-y-3">
            {isSimulating ? (
              <button
                disabled
                className="w-full bg-dark-border text-gray-500 py-3 rounded-none font-bold font-mono uppercase tracking-widest text-xs flex items-center justify-center space-x-2 cursor-not-allowed"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Auditing Databases...</span>
              </button>
            ) : (
              <button
                onClick={handleRunSimulation}
                className="w-full bg-gold hover:bg-gold/90 text-black py-3 rounded-none font-bold font-mono uppercase tracking-widest text-xs shadow-md transition-all flex items-center justify-center space-x-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Execute Audit Scan</span>
              </button>
            )}

            {/* Status alerts */}
            <AnimatePresence>
              {simulationResult === 'success' && (
                <motion.div 
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 3 }}
                  className="text-center text-[10px] text-gold font-mono font-semibold"
                >
                  ✓ Notifications Dispatched Successfully!
                </motion.div>
              )}
              {simulationResult === 'no-alerts' && (
                <motion.div 
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 3 }}
                  className="text-center text-[10px] text-gray-400 font-mono font-semibold"
                >
                  ✓ Scan Complete: All Subjects Above {threshold}%.
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Historical Logs of Alerts */}
      <div className="bg-dark-card border border-dark-border p-6 rounded-none">
        <div className="flex items-center justify-between mb-4 border-b border-dark-border-light pb-4">
          <div className="flex items-center space-x-2">
            <Bell className="w-4 h-4 text-gold" />
            <h3 className="text-white text-sm uppercase tracking-widest font-light">Audit Alert Log ({alerts.length})</h3>
          </div>

          {alerts.length > 0 && (
            <button
              onClick={onClearAlerts}
              className="text-xs font-mono uppercase tracking-widest text-gray-500 hover:text-red-400 transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Logs</span>
            </button>
          )}
        </div>

        {alerts.length === 0 ? (
          <div className="text-center py-12 bg-dark-bg/10 border border-dark-border">
            <ShieldAlert className="w-10 h-10 text-gray-700 mx-auto mb-3" />
            <p className="text-sm font-semibold text-gray-400">No alert logs triggered yet</p>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mt-2 leading-relaxed">
              When student attendance for any subject drops below the configured percentage ({threshold}%), an automated trigger is registered and displayed in this log.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-dark-border max-h-[360px] overflow-y-auto pr-1">
            {alerts.map((a) => {
              const formattedTime = new Date(a.timestamp).toLocaleString();
              
              return (
                <div 
                  key={a.id} 
                  className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    !a.isRead ? 'bg-gold/5 -mx-4 px-4' : ''
                  }`}
                >
                  <div className="flex items-start space-x-3.5 min-w-0">
                    <div className="p-2 bg-red-950/20 border border-red-500/20 text-red-400 shrink-0 mt-0.5 rounded-none">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-serif italic text-white truncate">{a.subjectName} Threshold Breach</h4>
                        {!a.isRead && (
                          <span className="w-1.5 h-1.5 rounded-none bg-gold" />
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-1">{a.message}</p>
                      <span className="text-[9px] text-gray-500 block font-mono uppercase mt-1">{formattedTime}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 shrink-0 self-end sm:self-center">
                    <button
                      onClick={() => setSelectedEmailPreview(a)}
                      className="text-xs font-mono font-bold uppercase tracking-wider text-gold hover:text-white bg-gold/5 border border-gold/20 px-3 py-1.5 rounded-none transition-colors flex items-center space-x-1.5 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>View Dispatch</span>
                    </button>

                    {!a.isRead && (
                      <button
                        onClick={() => onMarkAlertRead(a.id)}
                        className="text-[10px] font-mono uppercase tracking-wider text-gray-500 hover:text-gray-300 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Email Notification Popup Dialog Modal */}
      <AnimatePresence>
        {selectedEmailPreview && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="bg-dark-card rounded-none w-full max-w-xl shadow-2xl overflow-hidden border border-dark-border-light"
            >
              {/* Device Frame Window Header */}
              <div className="bg-black text-[#D4AF37] border-b border-dark-border px-6 py-3.5 flex justify-between items-center text-xs">
                <div className="flex items-center space-x-2">
                  <Smartphone className="w-4 h-4 text-gold" />
                  <span className="font-bold font-mono text-[10px] tracking-widest uppercase">SECURE DISPATCH PREVIEW</span>
                </div>
                <button
                  onClick={() => setSelectedEmailPreview(null)}
                  className="p-1 hover:bg-[#1A1A1A] text-gray-500 hover:text-gold transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Email Envelope details */}
              <div className="bg-[#0C0C0C] border-b border-dark-border p-5 space-y-2 text-xs font-mono">
                <div className="grid grid-cols-12 gap-1 text-gray-500">
                  <span className="col-span-2 font-bold uppercase tracking-wider">From:</span>
                  <span className="col-span-10 text-gray-300 font-semibold">
                    Attendance Audit Dispatcher &lt;no-reply@attendance-tracker.edu&gt;
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 text-gray-500">
                  <span className="col-span-2 font-bold uppercase tracking-wider">To:</span>
                  <span className="col-span-10 text-gray-300 font-semibold">{emailAddress || 'Student Registry Office'}</span>
                </div>
                <div className="grid grid-cols-12 gap-1 text-gray-500">
                  <span className="col-span-2 font-bold uppercase tracking-wider">Subject:</span>
                  <span className="col-span-10 text-red-400 font-bold">
                    ⚠️ ALERT: Low Attendance Notification in {selectedEmailPreview.subjectName} ({selectedEmailPreview.percentage}%)
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1 text-gray-500">
                  <span className="col-span-2 font-bold uppercase tracking-wider">Date:</span>
                  <span className="col-span-10 text-gray-400">
                    {new Date(selectedEmailPreview.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Email HTML Body content */}
              <div className="p-6 bg-dark-bg max-h-[300px] overflow-y-auto">
                <div className="border border-dark-border-light p-6 bg-dark-card space-y-4 text-sm text-gray-300 leading-relaxed">
                  <div className="flex items-center space-x-2 text-red-400 border-b border-dark-border pb-3 font-mono text-xs uppercase tracking-wider">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span className="font-bold">Administrative Review Required</span>
                  </div>

                  <p>Dear Faculty Registry Officer / Student Coordinator,</p>
                  
                  <p>
                    This is an automated administrative notification dispatched by the <strong>Attendance Tracker Engine</strong>.
                    An attendance audit has identified that the current log metrics for <strong>{selectedEmailPreview.subjectName}</strong> have fallen below the required academic standard.
                  </p>

                  <div className="p-4 bg-dark-bg rounded-none border border-dark-border grid grid-cols-2 gap-4 text-center font-mono">
                    <div>
                      <span className="text-[9px] text-gray-500 block font-bold uppercase">Current Standing</span>
                      <span className="text-xl font-bold text-red-400 mt-1 block">
                        {selectedEmailPreview.percentage}%
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-gray-500 block font-bold uppercase">Required Minimum</span>
                      <span className="text-xl font-bold text-gray-300 mt-1 block">
                        {selectedEmailPreview.threshold}%
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-400 leading-relaxed">
                    <strong>Audit Assessment Note:</strong> Failing to maintain the minimum required target of {selectedEmailPreview.threshold}% may result in immediate disqualification from terminal examinations, administrative holds, or parent-teacher review. Please log additional periods or consult with <strong>{subjects.find(s => s.id === selectedEmailPreview.subjectId)?.teacher || 'the course instructor'}</strong> immediately to remedy this deficiency.
                  </p>

                  <div className="border-t border-dark-border pt-4 text-[10px] text-gray-500 font-mono">
                    <p className="font-bold text-gray-400 uppercase tracking-wider">Attendance Monitoring Service</p>
                    <p className="mt-0.5">Automated Admin Dispatch • Ref: {selectedEmailPreview.id}</p>
                  </div>
                </div>
              </div>

              {/* Device Frame Footer */}
              <div className="bg-[#0C0C0C] border-t border-dark-border px-6 py-4 flex justify-between items-center text-xs">
                <span className="text-[10px] text-gray-500 font-mono uppercase">SMTP Server Connection Live</span>
                <button
                  onClick={() => setSelectedEmailPreview(null)}
                  className="bg-gold hover:bg-gold/90 text-black font-mono font-bold uppercase tracking-widest py-1.5 px-4 rounded-none text-[10px] cursor-pointer"
                >
                  Close Preview
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
