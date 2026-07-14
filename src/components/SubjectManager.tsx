import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Sliders, 
  AlertCircle, 
  User, 
  Hash, 
  Grid, 
  X, 
  Info, 
  Save
} from 'lucide-react';
import { Subject } from '../types';
import { AttendanceStats } from '../utils';

interface SubjectManagerProps {
  subjects: Subject[];
  stats: AttendanceStats;
  threshold: number;
  onAddSubject: (sub: Omit<Subject, 'id'>) => void;
  onEditSubject: (sub: Subject) => void;
  onDeleteSubject: (id: string) => void;
  onUpdateThreshold: (newVal: number) => void;
}

const COLOR_OPTIONS = [
  { value: 'indigo', label: 'Indigo', bg: 'bg-indigo-500', hex: '#6366F1' },
  { value: 'sky', label: 'Sky Blue', bg: 'bg-sky-500', hex: '#0EA5E9' },
  { value: 'teal', label: 'Teal', bg: 'bg-teal-500', hex: '#14B8A6' },
  { value: 'emerald', label: 'Emerald', bg: 'bg-emerald-500', hex: '#10B981' },
  { value: 'amber', label: 'Amber', bg: 'bg-amber-500', hex: '#F59E0B' },
  { value: 'purple', label: 'Purple', bg: 'bg-purple-500', hex: '#A855F7' },
  { value: 'rose', label: 'Rose Red', bg: 'bg-rose-500', hex: '#F43F5E' },
  { value: 'cyan', label: 'Cyan', bg: 'bg-cyan-500', hex: '#06B6D4' },
];

export default function SubjectManager({
  subjects,
  stats,
  threshold,
  onAddSubject,
  onEditSubject,
  onDeleteSubject,
  onUpdateThreshold,
}: SubjectManagerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [teacher, setTeacher] = useState('');
  const [color, setColor] = useState('indigo');

  const handleOpenAdd = () => {
    setName('');
    setCode('');
    setTeacher('');
    setColor('indigo');
    setIsAdding(true);
  };

  const handleOpenEdit = (sub: Subject) => {
    setEditingSubject(sub);
    setName(sub.name);
    setCode(sub.code || '');
    setTeacher(sub.teacher || '');
    setColor(sub.color);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingSubject) {
      onEditSubject({
        id: editingSubject.id,
        name: name.trim(),
        code: code.trim() || undefined,
        teacher: teacher.trim() || undefined,
        color,
      });
      setEditingSubject(null);
    } else {
      onAddSubject({
        name: name.trim(),
        code: code.trim() || undefined,
        teacher: teacher.trim() || undefined,
        color,
      });
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-8" id="subject-manager-tab">
      {/* Configuration & Threshold Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-dark-card border border-dark-border p-6 rounded-none md:col-span-2">
          <div className="flex items-center justify-between mb-4 border-b border-dark-border-light pb-3">
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-gold" />
              <h3 className="text-white text-sm uppercase tracking-widest font-light">Attendance Target & Rules</h3>
            </div>
          </div>
          <p className="text-xs text-gray-500 mb-6 leading-relaxed">
            Configure the minimum required attendance percentage. Subjects falling below this threshold will automatically flag warning notices and register alert notifications.
          </p>

          <div className="space-y-5">
            <div className="flex justify-between items-center text-xs font-mono uppercase tracking-wider">
              <span className="text-gray-400">Minimum Required Threshold</span>
              <span className="text-gold bg-gold/5 border border-gold/15 px-3 py-1 rounded-none font-bold">
                {threshold}%
              </span>
            </div>
            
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

            <div className="flex items-start space-x-2.5 text-[11px] text-gray-400 bg-dark-bg p-3.5 rounded-none border border-dark-border">
              <Info className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span className="leading-relaxed">
                Standard academic boards require a minimum of <strong>75%</strong> attendance. We will automatically flag any course with aggregate logged session stats below {threshold}% with alerts.
              </span>
            </div>
          </div>
        </div>

        {/* Action Quick Add card */}
        <div className="bg-gradient-to-br from-gold to-gold-dark rounded-none p-6 text-black flex flex-col justify-between shadow-md">
          <div>
            <h3 className="font-light text-base uppercase tracking-widest border-b border-black/10 pb-2 mb-2 font-serif italic">Courses Editor</h3>
            <p className="text-xs text-black/80 leading-relaxed">
              Add new subjects, assign teachers, and customize indicators for structured daily period logging.
            </p>
          </div>
          <button
            onClick={handleOpenAdd}
            className="w-full mt-6 bg-black hover:bg-black/90 text-gold py-3 rounded-none font-bold font-mono uppercase tracking-widest text-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 inline mr-1.5" />
            <span>Add New Course</span>
          </button>
        </div>
      </div>

      {/* Main Subjects Table & Cards Grid */}
      <div className="space-y-4">
        <h3 className="text-white text-sm uppercase tracking-widest font-light">Your Subjects ({subjects.length})</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="subjects-grid">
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
              <motion.div
                key={sub.id}
                layout
                className="bg-dark-card border border-dark-border p-5 rounded-none relative flex flex-col justify-between hover:border-gray-700 transition-colors border-t-2 border-t-gold"
              >
                <div className="space-y-4 pt-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[9px] font-mono uppercase font-bold text-gold bg-gold/5 px-2 py-0.5 rounded-none border border-gold/15">
                        {sub.code || 'NO CODE'}
                      </span>
                      <h4 className="text-base font-light text-white mt-2 tracking-tight">{sub.name}</h4>
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleOpenEdit(sub)}
                        className="p-1.5 hover:bg-dark-bg text-gray-500 hover:text-gold rounded-none transition-colors cursor-pointer"
                        title="Edit Subject"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingSubject(sub)}
                        className="p-1.5 hover:bg-red-950/30 text-gray-500 hover:text-red-400 rounded-none transition-colors cursor-pointer"
                        title="Delete Subject"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Teacher Info */}
                  <div className="flex items-center space-x-2 text-xs text-gray-400 font-mono">
                    <User className="w-3.5 h-3.5 text-gray-600" />
                    <span>{sub.teacher || 'Unassigned Instructor'}</span>
                  </div>

                  {/* Statistics block */}
                  <div className="grid grid-cols-3 gap-2 border-y border-dark-border py-3 text-center bg-dark-bg/20 font-mono">
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Attended</span>
                      <span className="text-xs font-bold text-gold block mt-0.5">{subStat.present}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Missed</span>
                      <span className="text-xs font-bold text-red-400 block mt-0.5">{subStat.absent}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Total Held</span>
                      <span className="text-xs font-bold text-gray-300 block mt-0.5">{subStat.scheduled}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-gray-500 uppercase font-mono tracking-wider">Attendance Standing</span>
                    <span className={`text-lg font-mono font-bold ${isAlert ? 'text-red-500' : 'text-gold'}`}>
                      {subStat.percentage}%
                    </span>
                  </div>

                  {isAlert ? (
                    <span className="flex items-center space-x-1 bg-red-500/5 text-red-400 border border-red-500/15 px-2 py-0.5 rounded-none text-[9px] font-mono font-bold uppercase tracking-wider">
                      <AlertCircle className="w-3 h-3" />
                      <span>CRITICAL ALERT</span>
                    </span>
                  ) : (
                    <span className="bg-gold/5 text-gold border border-gold/15 px-2 py-0.5 rounded-none text-[9px] font-mono font-bold uppercase tracking-wider">
                      SAFE STATUS
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Modal Dialog */}
      <AnimatePresence>
        {(isAdding || editingSubject) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="bg-dark-card rounded-none w-full max-w-md border border-dark-border-light overflow-hidden shadow-2xl"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-dark-border-light flex justify-between items-center bg-[#0C0C0C]">
                <h3 className="font-light uppercase tracking-widest text-sm text-white">
                  {editingSubject ? 'Edit Course Details' : 'Add New Academic Course'}
                </h3>
                <button
                  onClick={() => {
                    setIsAdding(false);
                    setEditingSubject(null);
                  }}
                  className="p-1.5 hover:bg-dark-bg rounded-none text-gray-400 hover:text-gold transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSave} className="p-6 space-y-5">
                {/* Name */}
                <div>
                  <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                    Subject / Course Name *
                  </label>
                  <div className="relative">
                    <Grid className="w-4 h-4 text-gray-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Advanced Quantum Physics"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full text-sm pl-10 pr-4 py-2.5 bg-dark-bg border border-dark-border text-gray-200 rounded-none focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                {/* Code & Teacher */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Subject Code
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-gray-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="e.g. PH-410"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className="w-full text-sm pl-10 pr-4 py-2.5 bg-dark-bg border border-dark-border text-gray-200 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      Instructor
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="e.g. Dr. Watson"
                        value={teacher}
                        onChange={(e) => setTeacher(e.target.value)}
                        className="w-full text-sm pl-10 pr-4 py-2.5 bg-dark-bg border border-dark-border text-gray-200 rounded-none focus:outline-none focus:border-gold"
                      />
                    </div>
                  </div>
                </div>

                {/* Color Selection (kept for data integrity, styled elegantly as simple boxes) */}
                <div>
                  <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-2">
                    Card Visual Tag Color
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {COLOR_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setColor(opt.value)}
                        className={`p-2 rounded-none border flex flex-col items-center justify-center space-y-1 transition-all ${
                          color === opt.value
                            ? 'border-gold bg-gold/5 font-bold text-gold'
                            : 'border-dark-border hover:bg-[#1A1A1A] text-gray-500'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-none ${opt.bg}`} />
                        <span className="text-[8px] font-mono uppercase tracking-tighter mt-1">{opt.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  className="w-full mt-6 bg-gold hover:bg-gold/90 text-black font-mono font-bold py-3 rounded-none text-xs uppercase tracking-widest flex items-center justify-center space-x-2 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{editingSubject ? 'Save Changes' : 'Create Subject'}</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {deletingSubject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="bg-dark-card rounded-none w-full max-w-sm border border-dark-border-light overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 border-b border-dark-border-light flex justify-between items-center bg-[#0C0C0C]">
                <h3 className="font-light uppercase tracking-widest text-xs text-red-400 flex items-center space-x-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                  <span>Confirm Course Deletion</span>
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-xs text-gray-400 leading-relaxed">
                  Are you sure you want to delete <strong className="text-white">{deletingSubject.name}</strong>?
                </p>
                <div className="bg-red-500/5 border border-red-500/15 p-3 text-[11px] text-red-400 leading-relaxed font-mono">
                  This will set this course period to &quot;Free Period&quot; (Leave status) across all timetables and logged daily records. This action cannot be undone.
                </div>
                <div className="flex space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setDeletingSubject(null)}
                    className="flex-1 py-2.5 border border-dark-border hover:bg-dark-bg text-gray-400 hover:text-white text-xs font-mono uppercase tracking-widest transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSubject(deletingSubject.id);
                      setDeletingSubject(null);
                    }}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-mono font-bold uppercase tracking-widest transition-all cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
