import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  User, 
  Plus, 
  Trash2, 
  Save, 
  AlertCircle,
  Hash,
  BookOpen,
  ArrowUp,
  ArrowDown,
  Pencil,
  X
} from 'lucide-react';
import { 
  TEACHER_MAPPINGS, 
  TIME_SLOTS, 
  SCHEDULE_CLASSES,
  TeacherMapping
} from '../../types/scheduleData';
import { handleFirestoreError, OperationType } from '../../lib/firebase';
import { dbSubscribeItem, dbSaveItemMerge } from '../../lib/firebaseSync';

interface JadwalSettingsProps {
  onSettingsChange: () => void;
}

export const JadwalSettings: React.FC<JadwalSettingsProps> = ({ onSettingsChange }) => {
  const [timeSlots, setTimeSlots] = useState<string[]>(TIME_SLOTS);
  const [teacherMappings, setTeacherMappings] = useState<TeacherMapping[]>(TEACHER_MAPPINGS);
  const [loading, setLoading] = useState(true);
  const [editingTeacherCode, setEditingTeacherCode] = useState<string | null>(null);

  // Sync from database
  useEffect(() => {
    const unsub = dbSubscribeItem<{ timeSlots?: string[]; teacherMappings?: TeacherMapping[] }>(
      'edu_jadwalSettings',
      'global',
      (data) => {
        if (data) {
          if (data.timeSlots) setTimeSlots(data.timeSlots);
          if (data.teacherMappings) setTeacherMappings(data.teacherMappings);
        }
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'edu_jadwalSettings/global');
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const [newTime, setNewTime] = useState('');
  const [newTeacher, setNewTeacher] = useState<TeacherMapping>({ code: '', name: '', subject: '' });
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const saveToFirestore = async (updatedTimeSlots: string[], updatedTeacherMappings: TeacherMapping[]) => {
    try {
      await dbSaveItemMerge('edu_jadwalSettings', 'global', {
        timeSlots: updatedTimeSlots,
        teacherMappings: updatedTeacherMappings,
        updatedAt: new Date().toISOString()
      });
      
      onSettingsChange();
      setMessage({ type: 'success', text: 'Pengaturan berhasil disimpan ke Database!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'edu_jadwalSettings/global');
    }
  };

  const handleAddTimeSlot = () => {
    if (!newTime) return;
    const updated = [...timeSlots, newTime];
    setTimeSlots(updated);
    setNewTime('');
    saveToFirestore(updated, teacherMappings);
  };

  const handleDeleteTimeSlot = (index: number) => {
    const updated = timeSlots.filter((_, i) => i !== index);
    setTimeSlots(updated);
    saveToFirestore(updated, teacherMappings);
  };

  const handleAddTeacher = () => {
    if (!newTeacher.code || !newTeacher.name) return;
    
    let updated;
    if (editingTeacherCode) {
      updated = teacherMappings.map(t => t.code === editingTeacherCode ? newTeacher : t);
      setEditingTeacherCode(null);
    } else {
      updated = [...teacherMappings, newTeacher];
    }
    
    setTeacherMappings(updated);
    setNewTeacher({ code: '', name: '', subject: '' });
    saveToFirestore(timeSlots, updated);
  };

  const handleDeleteTeacher = (code: string) => {
    const updated = teacherMappings.filter(t => t.code !== code);
    setTeacherMappings(updated);
    saveToFirestore(timeSlots, updated);
  };

  const handleEditTeacher = (teacher: TeacherMapping) => {
    setEditingTeacherCode(teacher.code);
    setNewTeacher(teacher);
  };

  const moveSlot = (index: number, direction: 'up' | 'down') => {
    const newSlots = [...timeSlots];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSlots.length) return;
    
    [newSlots[index], newSlots[targetIndex]] = [newSlots[targetIndex], newSlots[index]];
    setTimeSlots(newSlots);
    saveToFirestore(newSlots, teacherMappings);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {message && (
        <div className={`p-4 rounded-xl flex items-center gap-3 border ${
          message.type === 'success' ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300' : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
        }`}>
          {message.type === 'success' ? <Save className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <p className="font-bold">{message.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Time Slots Management */}
        <div className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-sky-500/15 text-sky-400 border border-sky-500/30 rounded-lg">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">Pengaturan Jam (Time Slots)</h3>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex gap-2">
              <input 
                type="text"
                placeholder="Contoh: 07.15 - 08.00"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm font-medium text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 outline-none"
              />
              <button 
                onClick={handleAddTimeSlot}
                className="px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1 sm:pr-2">
              {timeSlots.map((slot, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-900/75 border border-slate-800 rounded-xl group hover:border-sky-500/40 transition-all">
                  <span className="font-bold text-slate-100">{slot}</span>
                  <div className="flex items-center gap-1 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button onClick={() => moveSlot(idx, 'up')} className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"><ArrowUp className="w-4 h-4" /></button>
                    <button onClick={() => moveSlot(idx, 'down')} className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"><ArrowDown className="w-4 h-4" /></button>
                    <button 
                      onClick={() => handleDeleteTimeSlot(idx)}
                      className="p-1.5 hover:bg-rose-500/20 text-rose-400 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Teacher Mappings Management */}
        <div className="bg-slate-950 p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-lg">
                <User className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">Pengaturan Kode Guru</h3>
            </div>
          </div>

          <div className="space-y-4">
            {editingTeacherCode && (
              <div className="flex items-center justify-between bg-emerald-950/60 p-2.5 rounded-lg border border-emerald-500/30">
                <span className="text-sm font-black text-emerald-300">Mode Edit: {editingTeacherCode}</span>
                <button 
                  onClick={() => {
                    setEditingTeacherCode(null);
                    setNewTeacher({ code: '', name: '', subject: '' });
                  }}
                  className="p-1 hover:bg-emerald-500/20 rounded text-emerald-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Hash className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Kode"
                  value={newTeacher.code}
                  onChange={(e) => setNewTeacher({...newTeacher, code: e.target.value})}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm font-bold text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 outline-none"
                />
              </div>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Nama Guru"
                  value={newTeacher.name}
                  onChange={(e) => setNewTeacher({...newTeacher, name: e.target.value})}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm font-bold text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 outline-none"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <BookOpen className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Mata Pelajaran (Opsional)"
                  value={newTeacher.subject}
                  onChange={(e) => setNewTeacher({...newTeacher, subject: e.target.value})}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-sm font-bold text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 outline-none"
                />
              </div>
              <button 
                onClick={handleAddTeacher}
                className={`px-4 py-2.5 text-white rounded-lg transition-colors ${editingTeacherCode ? 'bg-amber-600 hover:bg-amber-500' : 'bg-emerald-600 hover:bg-emerald-500'}`}
              >
                {editingTeacherCode ? <Save className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              </button>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1 sm:pr-2">
              {teacherMappings.map((t) => (
                <div key={t.code} className="flex items-center justify-between p-3 bg-slate-900/75 border border-slate-800 rounded-xl hover:border-emerald-500/40 transition-all group">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 shrink-0 flex items-center justify-center bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-black rounded-lg text-xs">
                      {t.code}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-100 text-sm truncate">{t.name}</div>
                      <div className="text-[10px] text-slate-400 italic truncate">{t.subject}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-all shrink-0">
                    <button 
                      onClick={() => handleEditTeacher(t)}
                      className="p-2 text-sky-400 hover:bg-sky-500/15 rounded-lg transition-all"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteTeacher(t.code)}
                      className="p-2 text-rose-400 hover:bg-rose-500/15 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
