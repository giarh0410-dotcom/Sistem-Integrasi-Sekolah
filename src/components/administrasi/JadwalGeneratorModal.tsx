import React, { useMemo, useState, useEffect } from 'react';
import {
  Wand2,
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
  Search,
  CalendarDays,
  Gauge,
  School,
  SlidersHorizontal,
  Coffee,
  Save,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import {
  BebanJpConfig,
  ScheduleClassItem,
  ScheduleEntry,
  TeacherMapping,
  calculateSlotJp,
} from '../../types/scheduleData';
import type { JadwalMengajarItem } from './JadwalMengajar';
import {
  GENERATOR_DAYS,
  GeneratorDay,
  RoutineSlotRule,
  ScheduleGeneratorConfig,
  TeacherSubjectAssignment,
  buildDefaultRoutineRules,
  buildInitialAssignments,
  generateSchedulePlan,
} from '../../lib/jadwalGenerator';

interface JadwalGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeSlots: string[];
  teacherMappings: TeacherMapping[];
  scheduleClasses: ScheduleClassItem[];
  bebanJpConfig: BebanJpConfig;
  existingEntries: ScheduleEntry[];
  mapelOptions?: string[];
  onApplyGenerated: (
    items: Omit<JadwalMengajarItem, 'id'>[],
    mode: 'replace_all' | 'fill_empty'
  ) => Promise<void>;
}

const KEGIATAN_OPTIONS = [
  'UPACARA',
  "SHOLAT DHUHA & MURAJA'AH",
  'ISTIRAHAT KE-1',
  'ISTIRAHAT KE-2',
  'PRAMUKA',
  'MUHADHOROH',
  'TEMU WALAS',
  'EKSTRAKURIKULER',
];

export const JadwalGeneratorModal: React.FC<JadwalGeneratorModalProps> = ({
  isOpen,
  onClose,
  timeSlots,
  teacherMappings,
  scheduleClasses,
  bebanJpConfig,
  existingEntries,
  mapelOptions = [],
  onApplyGenerated,
}) => {
  const hasExistingLessons = useMemo(
    () => existingEntries.some((e) => !e.isKegiatan && e.teacherCode && e.teacherCode !== '-'),
    [existingEntries]
  );

  const [activeModalTab, setActiveModalTab] = useState<'config' | 'preview'>('config');
  const [previewSubTab, setPreviewSubTab] = useState<'grid' | 'guru' | 'kelas'>('grid');
  const [previewDay, setPreviewDay] = useState<GeneratorDay>('SENIN');

  const [config, setConfig] = useState<ScheduleGeneratorConfig>(() => ({
    mode: hasExistingLessons ? 'fill_empty' : 'replace_all',
    activeDays: [...GENERATOR_DAYS],
    applyAutoRoutines: true,
    avoidSameSubjectTwiceADay: true,
    enforceMaxJp: true,
    balanceTeacherDailyLoad: true,
    seed: 1,
  }));

  const [assignments, setAssignments] = useState<TeacherSubjectAssignment[]>(() =>
    buildInitialAssignments(teacherMappings, scheduleClasses, bebanJpConfig)
  );
  const [routineRules, setRoutineRules] = useState<RoutineSlotRule[]>(() =>
    buildDefaultRoutineRules(timeSlots)
  );

  const [showRoutineEditor, setShowRoutineEditor] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAssignTeacherCode, setNewAssignTeacherCode] = useState(teacherMappings[0]?.code || '');
  const [newAssignSubject, setNewAssignSubject] = useState('');
  const [newAssignJp, setNewAssignJp] = useState(2);
  const [isApplying, setIsApplying] = useState(false);

  // Sync defaults cleanly whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setActiveModalTab('config');
    setConfig((prev) => ({
      ...prev,
      mode: hasExistingLessons ? 'fill_empty' : 'replace_all',
    }));
    setAssignments((prev) =>
      prev.length > 0
        ? prev
        : buildInitialAssignments(teacherMappings, scheduleClasses, bebanJpConfig)
    );
    setRoutineRules((prev) =>
      prev.length === timeSlots.length ? prev : buildDefaultRoutineRules(timeSlots)
    );
  }, [isOpen, hasExistingLessons, teacherMappings, scheduleClasses, bebanJpConfig, timeSlots]);

  // Real-time projected JP per teacher & per class from assignments
  const projectionStats = useMemo(() => {
    const byTeacher = new Map<string, number>();
    const byClass = new Map<string, number>();

    teacherMappings.forEach((t) => {
      const ekui = bebanJpConfig.overrides?.[t.code]?.ekuivalensiJp || 0;
      byTeacher.set(t.code, ekui);
    });
    scheduleClasses.forEach((c) => byClass.set(c.id, 0));

    let totalRequestedJp = 0;
    assignments.forEach((a) => {
      if (!a.enabled) return;
      const subtotal = a.targetClassIds.length * a.jpPerClass;
      totalRequestedJp += subtotal;
      byTeacher.set(a.teacherCode, (byTeacher.get(a.teacherCode) || 0) + subtotal);
      a.targetClassIds.forEach((cid) => {
        byClass.set(cid, (byClass.get(cid) || 0) + a.jpPerClass);
      });
    });

    // Weekly capacity per class
    let weeklySlotsJpPerClass = 0;
    config.activeDays.forEach((day) => {
      timeSlots.forEach((slot, idx) => {
        const rule = routineRules.find((r) => r.slotIndex === idx);
        const isRoutine =
          config.applyAutoRoutines &&
          rule?.enabled &&
          Boolean((rule.dayOverrides?.[day] || rule.defaultActivity || '').trim());
        if (!isRoutine) {
          weeklySlotsJpPerClass += calculateSlotJp(slot, bebanJpConfig);
        }
      });
    });

    return { byTeacher, byClass, totalRequestedJp, weeklySlotsJpPerClass };
  }, [assignments, teacherMappings, scheduleClasses, bebanJpConfig, config, timeSlots, routineRules]);

  // Live generated result when in preview tab
  const generatedResult = useMemo(() => {
    if (!isOpen || activeModalTab !== 'preview') return null;
    return generateSchedulePlan({
      assignments,
      routineRules,
      config,
      timeSlots,
      scheduleClasses,
      teacherMappings,
      bebanJpConfig,
      existingEntries,
    });
  }, [
    isOpen,
    activeModalTab,
    assignments,
    routineRules,
    config,
    timeSlots,
    scheduleClasses,
    teacherMappings,
    bebanJpConfig,
    existingEntries,
  ]);

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return assignments;
    return assignments.filter(
      (a) =>
        a.teacherCode.toLowerCase().includes(q) ||
        a.teacherName.toLowerCase().includes(q) ||
        a.subject.toLowerCase().includes(q)
    );
  }, [assignments, searchQuery]);

  if (!isOpen) return null;

  const toggleDay = (day: GeneratorDay) => {
    setConfig((prev) => {
      const exists = prev.activeDays.includes(day);
      if (exists && prev.activeDays.length <= 1) return prev;
      const nextDays = exists
        ? prev.activeDays.filter((d) => d !== day)
        : GENERATOR_DAYS.filter((d) => d === day || prev.activeDays.includes(d));
      return { ...prev, activeDays: nextDays };
    });
  };

  const toggleClassOnAssignment = (assignId: string, classId: string) => {
    setAssignments((prev) =>
      prev.map((a) => {
        if (a.id !== assignId) return a;
        const exists = a.targetClassIds.includes(classId);
        return {
          ...a,
          targetClassIds: exists
            ? a.targetClassIds.filter((c) => c !== classId)
            : [...a.targetClassIds, classId],
        };
      })
    );
  };

  const assignGradeBatch = (assignId: string, gradeToken: 'VII' | 'VIII' | 'IX' | 'ALL') => {
    const matchingIds = scheduleClasses
      .filter((cls) => {
        if (gradeToken === 'ALL') return true;
        const up = cls.name.toUpperCase();
        if (gradeToken === 'VII') return /\bVII\b/.test(up) && !/\bVIII\b/.test(up);
        if (gradeToken === 'VIII') return /\bVIII\b/.test(up);
        return /\bIX\b/.test(up);
      })
      .map((c) => c.id);

    setAssignments((prev) =>
      prev.map((a) => {
        if (a.id !== assignId) return a;
        const allSelected = matchingIds.every((id) => a.targetClassIds.includes(id));
        const nextIds = allSelected
          ? a.targetClassIds.filter((id) => !matchingIds.includes(id))
          : Array.from(new Set([...a.targetClassIds, ...matchingIds]));
        return { ...a, targetClassIds: nextIds };
      })
    );
  };

  const handleAddCustomAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = teacherMappings.find((t) => t.code === newAssignTeacherCode);
    if (!teacher) return;
    const subj = newAssignSubject.trim() || teacher.subject || 'Mata Pelajaran';
    const newRow: TeacherSubjectAssignment = {
      id: `assign-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      teacherCode: teacher.code,
      teacherName: teacher.name,
      subject: subj,
      targetClassIds: scheduleClasses.slice(0, 2).map((c) => c.id),
      jpPerClass: Math.max(1, Math.min(10, newAssignJp)),
      enabled: true,
    };
    setAssignments((prev) => [newRow, ...prev]);
    setNewAssignSubject('');
    setShowAddForm(false);
  };

  const handleConfirmApply = async () => {
    if (!generatedResult || isApplying) return;
    setIsApplying(true);
    try {
      await onApplyGenerated(generatedResult.items, config.mode);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-950 text-slate-100 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500/25 to-emerald-500/20 border border-cyan-400/40 text-cyan-300">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>Generate Jadwal Mengajar Otomatis</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-extrabold uppercase">
                  Anti-Bentrok Guru
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Susun jadwal seluruh kelas &amp; guru otomatis berdasarkan Beban JP, slot waktu, dan kegiatan rutin sekolah.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Step Switcher */}
            <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveModalTab('config')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeModalTab === 'config'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                1. Atur Kebutuhan JP
              </button>
              <button
                type="button"
                onClick={() => setActiveModalTab('preview')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeModalTab === 'preview'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>2. Pratinjau &amp; Simpan</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {activeModalTab === 'config' ? (
            <>
              {/* Quick KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Rombel / Kelas</div>
                  <div className="text-lg font-black text-white mt-0.5 tabular-nums">
                    {scheduleClasses.length} Kelas
                  </div>
                  <div className="text-[11px] text-cyan-300">
                    Kapasitas {projectionStats.weeklySlotsJpPerClass} JP / kelas
                  </div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Guru &amp; Aturan Aktif</div>
                  <div className="text-lg font-black text-white mt-0.5 tabular-nums">
                    {assignments.filter((a) => a.enabled).length} Aturan
                  </div>
                  <div className="text-[11px] text-emerald-300">
                    Dari {teacherMappings.length} guru terdaftar
                  </div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Total Permintaan JP</div>
                  <div className="text-lg font-black text-white mt-0.5 tabular-nums">
                    {projectionStats.totalRequestedJp} JP
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Total slot kelas: {projectionStats.weeklySlotsJpPerClass * scheduleClasses.length} JP
                  </div>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Durasi Standar JP</div>
                  <div className="text-lg font-black text-white mt-0.5 tabular-nums">
                    {bebanJpConfig.hitungMode === 'durasi'
                      ? `${bebanJpConfig.menitPerJp} Mnt / JP`
                      : '1 Slot = 1 JP'}
                  </div>
                  <div className="text-[11px] text-amber-300">
                    Target {bebanJpConfig.defaultMinJp}–{bebanJpConfig.defaultMaxJp} JP/guru
                  </div>
                </div>
              </div>

              {/* Generation Settings & Constraints */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Left: Mode & Days */}
                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 block mb-1.5">
                        Mode Penjadwalan
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfig({ ...config, mode: 'replace_all' })}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            config.mode === 'replace_all'
                              ? 'bg-cyan-500/15 border-cyan-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <div className="text-xs font-black">Susun Ulang Total</div>
                          <div className="text-[10px] opacity-80 mt-0.5">
                            Reset papan lalu generate seluruh jadwal baru bebas bentrok.
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfig({ ...config, mode: 'fill_empty' })}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            config.mode === 'fill_empty'
                              ? 'bg-emerald-500/15 border-emerald-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <div className="text-xs font-black">Isi Slot Kosong Saja</div>
                          <div className="text-[10px] opacity-80 mt-0.5">
                            Pertahankan kartu yang sudah terpasang &amp; isi sisa target JP.
                          </div>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 block mb-1.5">
                        Hari Aktif KBM
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {GENERATOR_DAYS.map((day) => {
                          const active = config.activeDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => toggleDay(day)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                                active
                                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                  : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right: Constraint Checkboxes */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 block mb-1">
                      Aturan Optimasi Solver
                    </label>
                    <label className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.avoidSameSubjectTwiceADay}
                        onChange={(e) =>
                          setConfig({ ...config, avoidSameSubjectTwiceADay: e.target.checked })
                        }
                        className="mt-0.5 accent-cyan-400"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-100">
                          Sebar mapel merata Senin–Jumat
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Hindari mapel yang sama muncul berulang di hari yang sama pada 1 kelas.
                        </div>
                      </div>
                    </label>
                    <label className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.enforceMaxJp}
                        onChange={(e) => setConfig({ ...config, enforceMaxJp: e.target.checked })}
                        className="mt-0.5 accent-cyan-400"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-100">
                          Patuhi batas maksimal JP guru ({bebanJpConfig.defaultMaxJp} JP)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Mencegah guru menerima jam melebihi batas maksimal di Standar Beban JP.
                        </div>
                      </div>
                    </label>
                    <label className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.applyAutoRoutines}
                        onChange={(e) =>
                          setConfig({ ...config, applyAutoRoutines: e.target.checked })
                        }
                        className="mt-0.5 accent-cyan-400"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-100">
                            Pasang kegiatan rutin (Upacara, Dhuha, Istirahat)
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setShowRoutineEditor((p) => !p);
                            }}
                            className="text-[10px] font-bold text-cyan-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            <span>Atur Slot</span>
                            {showRoutineEditor ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Slot istirahat &amp; ibadah tidak akan diisi pelajaran KBM.
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Collapsible Routine Slot Editor */}
                {showRoutineEditor && config.applyAutoRoutines && (
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Coffee className="w-3.5 h-3.5" />
                      <span>Konfigurasi Baris Kegiatan Rutin / Istirahat</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[220px] overflow-y-auto pr-1">
                      {routineRules.map((rule) => (
                        <div
                          key={rule.slotIndex}
                          className={`p-2.5 rounded-xl border text-xs space-y-1.5 ${
                            rule.enabled
                              ? 'bg-amber-500/10 border-amber-500/40'
                              : 'bg-slate-950/60 border-slate-800 opacity-75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={rule.enabled}
                                onChange={(e) =>
                                  setRoutineRules((prev) =>
                                    prev.map((r) =>
                                      r.slotIndex === rule.slotIndex
                                        ? { ...r, enabled: e.target.checked }
                                        : r
                                    )
                                  )
                                }
                                className="accent-amber-400"
                              />
                              <span className="text-white">{rule.timeRange}</span>
                            </label>
                            <span className="text-[10px] text-slate-400">
                              {calculateSlotJp(rule.timeRange, bebanJpConfig)} JP
                            </span>
                          </div>
                          {rule.enabled && (
                            <div className="space-y-1.5 pt-1">
                              <select
                                value={rule.defaultActivity}
                                onChange={(e) =>
                                  setRoutineRules((prev) =>
                                    prev.map((r) =>
                                      r.slotIndex === rule.slotIndex
                                        ? { ...r, defaultActivity: e.target.value }
                                        : r
                                    )
                                  )
                                }
                                className="w-full px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-bold text-amber-200 outline-none"
                              >
                                {KEGIATAN_OPTIONS.map((k) => (
                                  <option key={k} value={k}>
                                    {k}
                                  </option>
                                ))}
                              </select>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] text-slate-400 shrink-0">Senin:</span>
                                <input
                                  type="text"
                                  value={rule.dayOverrides?.SENIN || ''}
                                  onChange={(e) =>
                                    setRoutineRules((prev) =>
                                      prev.map((r) =>
                                        r.slotIndex === rule.slotIndex
                                          ? {
                                              ...r,
                                              dayOverrides: {
                                                ...(r.dayOverrides || {}),
                                                SENIN: e.target.value,
                                              },
                                            }
                                          : r
                                      )
                                    )
                                  }
                                  placeholder="Sama dengan default"
                                  className="w-full px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[10px] text-slate-200 outline-none"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Teacher-Subject-Class Assignment Editor */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Distribusi Mapel, Kelas Target &amp; Kebutuhan JP Guru</span>
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Otomatis dibagi merata dari Data Guru &amp; Mapel. Anda bisa menyesuaikan target JP/kelas atau rombel di bawah.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari guru / mapel..."
                        className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400 w-44 sm:w-52"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setAssignments(
                          buildInitialAssignments(teacherMappings, scheduleClasses, bebanJpConfig)
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      title="Hitung ulang pembagian kelas seimbang otomatis"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Reset Otomatis</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowAddForm((p) => !p)}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Aturan</span>
                    </button>
                  </div>
                </div>

                {/* Add Custom Assignment Form */}
                {showAddForm && (
                  <form
                    onSubmit={handleAddCustomAssignment}
                    className="p-3 rounded-xl bg-slate-950 border border-amber-500/40 flex flex-wrap items-end gap-2.5"
                  >
                    <div className="flex-1 min-w-[180px]">
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">Guru</label>
                      <select
                        value={newAssignTeacherCode}
                        onChange={(e) => setNewAssignTeacherCode(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white outline-none"
                      >
                        {teacherMappings.map((t) => (
                          <option key={t.code} value={t.code}>
                            [{t.code}] {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex-1 min-w-[160px]">
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">
                        Mata Pelajaran
                      </label>
                      <input
                        type="text"
                        list="generator-mapel-list"
                        value={newAssignSubject}
                        onChange={(e) => setNewAssignSubject(e.target.value)}
                        placeholder="Nama mata pelajaran..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white outline-none"
                      />
                      <datalist id="generator-mapel-list">
                        {mapelOptions.map((m, i) => (
                          <option key={i} value={m} />
                        ))}
                      </datalist>
                    </div>
                    <div className="w-24">
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">JP/Kelas</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={newAssignJp}
                        onChange={(e) => setNewAssignJp(Number(e.target.value) || 2)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      Tambahkan
                    </button>
                  </form>
                )}

                {/* Assignments Cards List */}
                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {filteredAssignments.map((assign) => {
                    const totalTeacherJp = projectionStats.byTeacher.get(assign.teacherCode) || 0;
                    const maxJp =
                      bebanJpConfig.overrides?.[assign.teacherCode]?.maxJp ??
                      bebanJpConfig.defaultMaxJp;
                    const minJp =
                      bebanJpConfig.overrides?.[assign.teacherCode]?.targetJp ??
                      bebanJpConfig.defaultMinJp;
                    const isOver = totalTeacherJp > maxJp;
                    const isIdeal = totalTeacherJp >= minJp && totalTeacherJp <= maxJp;

                    return (
                      <div
                        key={assign.id}
                        className={`p-3 rounded-xl border transition-all ${
                          assign.enabled
                            ? 'bg-slate-950/90 border-slate-800'
                            : 'bg-slate-950/40 border-slate-800/50 opacity-55'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={assign.enabled}
                              onChange={(e) =>
                                setAssignments((prev) =>
                                  prev.map((a) =>
                                    a.id === assign.id ? { ...a, enabled: e.target.checked } : a
                                  )
                                )
                              }
                              className="accent-cyan-400 cursor-pointer"
                            />
                            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-black">
                              {assign.teacherCode}
                            </span>
                            <span className="text-xs font-bold text-white truncate">
                              {assign.teacherName}
                            </span>
                            <input
                              type="text"
                              value={assign.subject}
                              onChange={(e) =>
                                setAssignments((prev) =>
                                  prev.map((a) =>
                                    a.id === assign.id ? { ...a, subject: e.target.value } : a
                                  )
                                )
                              }
                              className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-emerald-300 outline-none focus:border-cyan-400 w-40 sm:w-48"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black tabular-nums border ${
                                isOver
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                  : isIdeal
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              }`}
                              title="Estimasi total JP guru ini dari semua aturan aktif"
                            >
                              Total Guru: {totalTeacherJp}/{minJp}–{maxJp} JP
                            </span>

                            {/* JP per Class Stepper */}
                            <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg overflow-hidden">
                              <button
                                type="button"
                                onClick={() =>
                                  setAssignments((prev) =>
                                    prev.map((a) =>
                                      a.id === assign.id
                                        ? { ...a, jpPerClass: Math.max(1, a.jpPerClass - 1) }
                                        : a
                                    )
                                  )
                                }
                                className="px-2 py-1 text-xs font-black text-slate-300 hover:bg-slate-800 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="px-2 text-[11px] font-black text-white tabular-nums">
                                {assign.jpPerClass} JP/Kls
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setAssignments((prev) =>
                                    prev.map((a) =>
                                      a.id === assign.id
                                        ? { ...a, jpPerClass: Math.min(10, a.jpPerClass + 1) }
                                        : a
                                    )
                                  )
                                }
                                className="px-2 py-1 text-xs font-black text-slate-300 hover:bg-slate-800 cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setAssignments((prev) => prev.filter((a) => a.id !== assign.id))
                              }
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              title="Hapus aturan ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Class Pills Selector */}
                        <div className="mt-2 pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-500 mr-1">
                            Kelas ({assign.targetClassIds.length}):
                          </span>
                          {scheduleClasses.map((cls) => {
                            const selected = assign.targetClassIds.includes(cls.id);
                            return (
                              <button
                                key={cls.id}
                                type="button"
                                onClick={() => toggleClassOnAssignment(assign.id, cls.id)}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                                  selected
                                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                                }`}
                              >
                                {cls.name}
                              </button>
                            );
                          })}
                          <div className="ml-auto flex items-center gap-1">
                            {(['VII', 'VIII', 'IX', 'ALL'] as const).map((g) => (
                              <button
                                key={g}
                                type="button"
                                onClick={() => assignGradeBatch(assign.id, g)}
                                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[9px] font-extrabold text-slate-300 cursor-pointer"
                              >
                                {g === 'ALL' ? 'Semua' : g}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* TAB 2: PREVIEW & VALIDATION */
            generatedResult && (
              <div className="space-y-4">
                {/* Solver Outcome Summary */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40">
                    <div className="text-[10px] font-extrabold uppercase text-emerald-300">
                      Validasi Bentrok Guru
                    </div>
                    <div className="text-xl font-black text-white mt-1 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      <span>{generatedResult.stats.conflictCount} Bentrok</span>
                    </div>
                    <div className="text-[10px] text-emerald-200/80 mt-0.5">
                      Dijamin 0 guru mengajar 2 kelas bersamaan
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] font-extrabold uppercase text-slate-400">
                      Sesi KBM Terpasang
                    </div>
                    <div className="text-xl font-black text-white mt-1 tabular-nums">
                      {generatedResult.stats.totalPlacedSessions} Sesi
                    </div>
                    <div className="text-[10px] text-cyan-300 mt-0.5">
                      + {generatedResult.stats.routineRowsCount} baris kegiatan rutin
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] font-extrabold uppercase text-slate-400">
                      Total JP Terjadwal
                    </div>
                    <div className="text-xl font-black text-white mt-1 tabular-nums">
                      {generatedResult.stats.totalPlacedJp} JP
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Dari permintaan {generatedResult.stats.totalRequestedJp} JP
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] font-extrabold uppercase text-slate-400">
                      Keterpenuhan Target
                    </div>
                    <div className="text-xl font-black text-white mt-1 tabular-nums">
                      {generatedResult.stats.fulfillmentPercent}%
                    </div>
                    <div className="text-[10px] text-amber-300 mt-0.5">
                      {generatedResult.stats.unplacedDemands.length === 0
                        ? 'Semua kebutuhan JP terpenuhi'
                        : `${generatedResult.stats.unplacedDemands.length} penugasan belum penuh`}
                    </div>
                  </div>
                </div>

                {/* Warning if any demands could not fit */}
                {generatedResult.stats.unplacedDemands.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-black text-amber-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        Sebagian Kebutuhan JP Belum Terpasang ({generatedResult.stats.unplacedDemands.length} item)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-[84px] overflow-y-auto">
                      {generatedResult.stats.unplacedDemands.map((u, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 rounded-lg bg-slate-950/90 border border-amber-500/30 text-[10px] text-amber-100"
                        >
                          <b>[{u.teacherCode}] {u.subject}</b> di {u.className} (kurang {u.remainingJp} JP — {u.reason})
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preview Sub-tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setPreviewSubTab('grid')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        previewSubTab === 'grid'
                          ? 'bg-sky-500/25 text-cyan-200 border border-cyan-500/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>Preview Papan Jadwal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSubTab('guru')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        previewSubTab === 'guru'
                          ? 'bg-sky-500/25 text-cyan-200 border border-cyan-500/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Gauge className="w-3.5 h-3.5" />
                      <span>Cek Beban JP Guru</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewSubTab('kelas')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        previewSubTab === 'kelas'
                          ? 'bg-sky-500/25 text-cyan-200 border border-cyan-500/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <School className="w-3.5 h-3.5" />
                      <span>Cek JP per Kelas</span>
                    </button>
                  </div>

                  {previewSubTab === 'grid' && (
                    <div className="flex flex-wrap items-center gap-1">
                      {config.activeDays.map((day) => (
                        <button
                          key={day}
                          type="button"
                          onClick={() => setPreviewDay(day)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            previewDay === day
                              ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Preview Content */}
                {previewSubTab === 'grid' && (
                  <div className="bg-slate-950 text-slate-100 rounded-xl border border-slate-800 overflow-x-auto">
                    <table className="w-full border-collapse text-[10px]">
                      <thead>
                        <tr className="bg-slate-900 border-b border-slate-800">
                          <th className="p-2 border-r border-slate-800 text-left font-black text-slate-300 w-24">
                            Waktu
                          </th>
                          {scheduleClasses.map((cls) => (
                            <th
                              key={cls.id}
                              className="p-2 border-r border-slate-800 text-center font-black text-slate-200 min-w-[105px]"
                            >
                              {cls.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {timeSlots.map((slot, sIdx) => {
                          const slotRows = generatedResult.previewEntries.filter(
                            (e) =>
                              e.day === previewDay &&
                              e.time.replace(/\s+/g, '') === slot.replace(/\s+/g, '')
                          );
                          const routine = slotRows.find((e) => e.isKegiatan);
                          if (routine) {
                            return (
                              <tr key={sIdx} className="bg-amber-950/50 border-b border-slate-800">
                                <td className="p-1.5 border-r border-slate-800 font-bold text-slate-300 whitespace-nowrap">
                                  {slot}
                                </td>
                                <td
                                  colSpan={scheduleClasses.length}
                                  className="p-1.5 text-center font-black text-amber-300 uppercase tracking-wide"
                                >
                                  {routine.subject}
                                </td>
                              </tr>
                            );
                          }

                          return (
                            <tr key={sIdx} className="border-b border-slate-800 hover:bg-slate-900/70">
                              <td className="p-1.5 border-r border-slate-800 font-bold text-slate-300 whitespace-nowrap">
                                {slot}
                              </td>
                              {scheduleClasses.map((cls) => {
                                const cell = slotRows.find(
                                  (e) => !e.isKegiatan && e.classId === cls.name
                                );
                                return (
                                  <td
                                    key={cls.id}
                                    className="p-1 border-r border-slate-800 align-middle"
                                  >
                                    {cell ? (
                                      <div className="px-1.5 py-1 rounded bg-sky-950/75 border border-sky-500/40 text-slate-100 leading-tight">
                                        <div className="font-black truncate">{cell.subject}</div>
                                        <div className="text-[9px] text-cyan-300 font-bold truncate">
                                          [{cell.teacherCode}] {cell.guruName}
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="text-center text-slate-600">-</div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {previewSubTab === 'guru' && (
                  <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-950 border-b border-slate-800 text-[10px] uppercase text-slate-400">
                          <th className="p-2.5 text-left">Guru</th>
                          <th className="p-2 text-center">Sen</th>
                          <th className="p-2 text-center">Sel</th>
                          <th className="p-2 text-center">Rab</th>
                          <th className="p-2 text-center">Kam</th>
                          <th className="p-2 text-center">Jum</th>
                          <th className="p-2.5 text-center">Tatap Muka</th>
                          <th className="p-2.5 text-center">Total JP</th>
                          <th className="p-2.5 text-center">Target</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {generatedResult.stats.teacherSummary.map((t) => {
                          const ok = t.totalJp >= t.targetMinJp && t.totalJp <= t.targetMaxJp;
                          const over = t.totalJp > t.targetMaxJp;
                          return (
                            <tr key={t.code} className="hover:bg-slate-800/40">
                              <td className="p-2.5">
                                <span className="font-black text-cyan-300 mr-1.5">[{t.code}]</span>
                                <span className="font-bold text-white">{t.name}</span>
                              </td>
                              {GENERATOR_DAYS.map((d) => (
                                <td key={d} className="p-2 text-center tabular-nums text-slate-300">
                                  {t.dailyJp[d] || 0}
                                </td>
                              ))}
                              <td className="p-2.5 text-center font-bold text-slate-200 tabular-nums">
                                {t.jpTatapMuka}
                              </td>
                              <td className="p-2.5 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded font-black tabular-nums ${
                                    over
                                      ? 'bg-rose-500/20 text-rose-300'
                                      : ok
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-amber-500/20 text-amber-300'
                                  }`}
                                >
                                  {t.totalJp} JP
                                </span>
                              </td>
                              <td className="p-2.5 text-center text-slate-400 tabular-nums">
                                {t.targetMinJp}–{t.targetMaxJp}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {previewSubTab === 'kelas' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {generatedResult.stats.classSummary.map((c) => {
                      const pct = Math.min(
                        100,
                        Math.round((c.totalJp / Math.max(1, c.maxAvailableJp)) * 100)
                      );
                      return (
                        <div
                          key={c.classId}
                          className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-white">{c.className}</span>
                            <span className="text-xs font-black text-cyan-300 tabular-nums">
                              {c.totalJp} / {c.maxAvailableJp} JP
                            </span>
                          </div>
                          <progress
                            value={pct}
                            max={100}
                            className="w-full h-2 rounded-full overflow-hidden bg-slate-800 accent-emerald-400"
                          />
                          <div className="text-[10px] text-slate-400">
                            {c.sessionsCount} sesi terjadwal ({pct}% slot terisi)
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Batal
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {activeModalTab === 'config' ? (
              <button
                type="button"
                onClick={() => setActiveModalTab('preview')}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:brightness-110 text-slate-950 text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
                <span>Generate Preview Jadwal</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setActiveModalTab('config')}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Ubah Aturan
                </button>
                <button
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, seed: prev.seed + 1 }))}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-xs font-bold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Acak Variasi Baru</span>
                </button>
                <button
                  type="button"
                  disabled={isApplying}
                  onClick={handleConfirmApply}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {isApplying
                      ? 'Menyimpan Jadwal...'
                      : 'Terapkan ke Papan & Simpan Database'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
