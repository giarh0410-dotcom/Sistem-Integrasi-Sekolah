import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Plus, AlertCircle, Save, Trash2, Grid, List, Settings, Pencil, CheckCircle2, Gauge, Undo2 } from 'lucide-react';
import { Guru, MataPelajaranItem, RombelKelas, Role, SchoolSettings } from '../../types/school';
import { INITIAL_SCHOOL_SETTINGS } from '../../data/mockData';
import { JadwalReview, CellCoord, CellPayload } from './JadwalReview';
import { JadwalSettings } from './JadwalSettings';
import { JadwalBebanJP } from './JadwalBebanJP';
import {
  TIME_SLOTS,
  TEACHER_MAPPINGS,
  MASTER_SCHEDULE,
  SCHEDULE_CLASSES,
  PIKET_SCHEDULE,
  ScheduleClassItem,
  ScheduleHeaderConfig,
  DockScheduleCard,
  ScheduleEntry,
  BebanJpConfig,
  DEFAULT_BEBAN_JP_CONFIG,
  PiketSchedule,
  PiketMetaConfig,
  PiketDockItem,
  DEFAULT_PIKET_META,
} from '../../types/scheduleData';
import { handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  dbSubscribeCollection,
  dbSubscribeItem,
  dbSaveItemMerge,
  dbAddItem,
  dbDeleteItem,
  dbBatchMergeItems,
  dbSaveCollection,
} from '../../lib/firebaseSync';

interface JadwalMengajarProps {
  guruList: Guru[];
  mapelList: MataPelajaranItem[];
  rombelList: RombelKelas[];
  currentRole?: Role;
  schoolSettings?: SchoolSettings;
}

export interface JadwalMengajarItem {
  id: string;
  guruName: string;
  teacherCode?: string;
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  kelas: string;
  mataPelajaran: string;
  ruang: string;
  isKegiatan?: boolean;
}

const DEFAULT_SCHEDULE_HEADER: ScheduleHeaderConfig = {
  judul: 'JADWAL PELAJARAN',
  namaSekolah: 'SMP ISLAM MODERN AL FAKHIR',
  semester: 'SEMESTER GANJIL',
  tahunAjaran: '2026/2027',
};

function toTitleCaseDay(dayUpper: string): string {
  const map: Record<string, string> = {
    SENIN: 'Senin',
    SELASA: 'Selasa',
    RABU: 'Rabu',
    KAMIS: 'Kamis',
    JUMAT: 'Jumat',
    SABTU: 'Sabtu',
  };
  return map[dayUpper.trim().toUpperCase()] || dayUpper;
}

function inferTingkatFromClassName(className: string): string {
  const up = className.toUpperCase();
  if (up.includes('VIII')) return 'VIII (SMP)';
  if (up.includes('VII')) return 'VII (SMP)';
  if (up.includes('IX')) return 'IX (SMP)';
  if (up.includes('XII')) return 'XII (SMA)';
  if (up.includes('XI')) return 'XI (SMA)';
  if (up.includes('X')) return 'X (SMA)';
  return className;
}

function splitTimeSlot(timeRange: string): { jamMulai: string; jamSelesai: string } {
  const parts = (timeRange || '').split('-').map((p) => p.trim());
  return {
    jamMulai: parts[0] || '07.35',
    jamSelesai: parts[1] || '08.55',
  };
}

export const JadwalMengajar: React.FC<JadwalMengajarProps> = ({ guruList, mapelList, rombelList, currentRole = 'admin', schoolSettings }) => {
  const [activeTab, setActiveTab] = useState<'manage' | 'review' | 'beban_jp' | 'settings'>('review');
  const [jadwalList, setJadwalList] = useState<JadwalMengajarItem[]>([]);
  const [timeSlots, setTimeSlots] = useState<string[]>(TIME_SLOTS);
  const [teacherMappings, setTeacherMappings] = useState(TEACHER_MAPPINGS);
  const [scheduleClasses, setScheduleClasses] = useState<ScheduleClassItem[]>(SCHEDULE_CLASSES);
  const [headerConfig, setHeaderConfig] = useState<ScheduleHeaderConfig>({
    ...DEFAULT_SCHEDULE_HEADER,
    namaSekolah: schoolSettings?.namaSekolah || DEFAULT_SCHEDULE_HEADER.namaSekolah,
  });
  const [bebanJpConfig, setBebanJpConfig] = useState<BebanJpConfig>(DEFAULT_BEBAN_JP_CONFIG);
  const [piketSchedule, setPiketSchedule] = useState<PiketSchedule[]>(PIKET_SCHEDULE);
  const [piketMeta, setPiketMeta] = useState<PiketMetaConfig>(DEFAULT_PIKET_META);
  const [piketDockItems, setPiketDockItems] = useState<PiketDockItem[]>([]);
  const [focusedTeacherCode, setFocusedTeacherCode] = useState<string>('');
  const [dockItems, setDockItems] = useState<DockScheduleCard[]>(() => {
    try {
      const saved = localStorage.getItem('edu_jadwalDockItems');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [manageToast, setManageToast] = useState<string | null>(null);
  const [preGenerateBackup, setPreGenerateBackup] = useState<JadwalMengajarItem[] | null>(null);

  // Auto redirect to review if non-admin tries to access manage or settings (beban_jp stays readable for all roles)
  useEffect(() => {
    if (currentRole !== 'admin' && activeTab !== 'review' && activeTab !== 'beban_jp') {
      setActiveTab('review');
    }
  }, [currentRole, activeTab]);

  // Database Listeners
  useEffect(() => {
    setLoading(true);
    
    // 1. Sync Jadwal List
    const unsubJadwal = dbSubscribeCollection<JadwalMengajarItem>(
      'edu_jadwalList',
      (data) => {
        setJadwalList(data);
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'edu_jadwalList');
        setLoading(false);
      }
    );

    // 2. Sync Settings (including bongkar-pasang classes, slots, header & dock)
    const unsubSettings = dbSubscribeItem<Record<string, any>>(
      'edu_jadwalSettings',
      'global',
      (data) => {
        if (data) {
          if (Array.isArray(data.timeSlots) && data.timeSlots.length > 0) setTimeSlots(data.timeSlots);
          if (Array.isArray(data.teacherMappings) && data.teacherMappings.length > 0) setTeacherMappings(data.teacherMappings);
          if (Array.isArray(data.scheduleClasses) && data.scheduleClasses.length > 0) setScheduleClasses(data.scheduleClasses);
          if (data.headerConfig && typeof data.headerConfig === 'object') {
            setHeaderConfig({ ...DEFAULT_SCHEDULE_HEADER, ...data.headerConfig });
          }
          if (data.bebanJpConfig && typeof data.bebanJpConfig === 'object') {
            setBebanJpConfig({
              ...DEFAULT_BEBAN_JP_CONFIG,
              ...data.bebanJpConfig,
              overrides: data.bebanJpConfig.overrides || {},
            });
          }
          if (Array.isArray(data.dockItems)) {
            setDockItems(data.dockItems);
            try {
              localStorage.setItem('edu_jadwalDockItems', JSON.stringify(data.dockItems));
            } catch {
              // ignore quota errors
            }
          }
          if (Array.isArray(data.piketSchedule)) {
            setPiketSchedule(data.piketSchedule);
          }
          if (data.piketMeta && typeof data.piketMeta === 'object') {
            setPiketMeta({ ...DEFAULT_PIKET_META, ...data.piketMeta });
          }
          if (Array.isArray(data.piketDockItems)) {
            setPiketDockItems(data.piketDockItems);
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'edu_jadwalSettings/global');
      }
    );

    return () => {
      unsubJadwal();
      unsubSettings();
    };
  }, []);

  const refreshSettings = () => {
    // Handled reactively via listener
  };

  // --- Interactive Bongkar Pasang Database Handlers ---
  const saveGlobalSettingsPatch = async (patch: Record<string, any>) => {
    try {
      await dbSaveItemMerge('edu_jadwalSettings', 'global', {
        ...patch,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'edu_jadwalSettings/global');
    }
  };

  const handleUpsertCell = async (
    coord: CellCoord,
    payload: CellPayload,
    existingId?: string
  ): Promise<string | void> => {
    const { jamMulai, jamSelesai } = splitTimeSlot(coord.time);
    const dataToSave = {
      hari: toTitleCaseDay(coord.day),
      jamMulai,
      jamSelesai,
      kelas: inferTingkatFromClassName(coord.className),
      ruang: coord.className,
      mataPelajaran: payload.subject,
      teacherCode: payload.teacherCode || '',
      guruName: payload.guruName || '',
      isKegiatan: false,
      updatedAt: new Date().toISOString(),
    };

    try {
      if (existingId) {
        await dbSaveItemMerge('edu_jadwalList', existingId, dataToSave);
        return existingId;
      } else {
        const ref = await dbAddItem('edu_jadwalList', {
          ...dataToSave,
          createdAt: new Date().toISOString(),
        });
        return ref.id;
      }
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, 'edu_jadwalList');
    }
  };

  const handleDeleteCell = async (entryId: string) => {
    try {
      await dbDeleteItem('edu_jadwalList', entryId);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `edu_jadwalList/${entryId}`);
    }
  };

  const handleMoveOrSwapCells = async ({
    sourceCoord,
    sourceEntry,
    targetCoord,
    targetEntry,
  }: {
    sourceCoord: CellCoord;
    sourceEntry: ScheduleEntry;
    targetCoord: CellCoord;
    targetEntry?: ScheduleEntry;
  }) => {
    const targetTime = splitTimeSlot(targetCoord.time);
    const sourceTime = splitTimeSlot(sourceCoord.time);
    const now = new Date().toISOString();

    try {
      const updates: Array<{ id: string } & Record<string, any>> = [];

      if (sourceEntry.id) {
        updates.push({
          id: sourceEntry.id,
          hari: toTitleCaseDay(targetCoord.day),
          jamMulai: targetTime.jamMulai,
          jamSelesai: targetTime.jamSelesai,
          kelas: inferTingkatFromClassName(targetCoord.className),
          ruang: targetCoord.className,
          updatedAt: now,
        });
      }

      if (targetEntry?.id) {
        updates.push({
          id: targetEntry.id,
          hari: toTitleCaseDay(sourceCoord.day),
          jamMulai: sourceTime.jamMulai,
          jamSelesai: sourceTime.jamSelesai,
          kelas: inferTingkatFromClassName(sourceCoord.className),
          ruang: sourceCoord.className,
          updatedAt: now,
        });
      }

      await dbBatchMergeItems('edu_jadwalList', updates);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'edu_jadwalList');
    }
  };

  const handleSetRowActivity = async ({
    day,
    time,
    activityName,
    existingActivityIds,
  }: {
    day: string;
    time: string;
    activityName: string | null;
    existingActivityIds: string[];
  }) => {
    const { jamMulai, jamSelesai } = splitTimeSlot(time);
    const now = new Date().toISOString();

    try {
      // Remove existing activity docs for this row first
      for (const id of existingActivityIds) {
        await dbDeleteItem('edu_jadwalList', id);
      }

      if (activityName) {
        await dbAddItem('edu_jadwalList', {
          hari: toTitleCaseDay(day),
          jamMulai,
          jamSelesai,
          kelas: 'SEMUA KELAS',
          ruang: 'SEMUA KELAS',
          mataPelajaran: activityName,
          guruName: '-',
          teacherCode: '-',
          isKegiatan: true,
          createdAt: now,
          updatedAt: now,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'edu_jadwalList');
    }
  };

  const handleUpdateClasses = async (nextClasses: ScheduleClassItem[]) => {
    setScheduleClasses(nextClasses);
    await saveGlobalSettingsPatch({ scheduleClasses: nextClasses });
  };

  const handleUpdateTimeSlots = async (nextSlots: string[]) => {
    setTimeSlots(nextSlots);
    await saveGlobalSettingsPatch({ timeSlots: nextSlots });
  };

  const handleUpdateHeader = async (nextHeader: ScheduleHeaderConfig) => {
    setHeaderConfig(nextHeader);
    await saveGlobalSettingsPatch({ headerConfig: nextHeader });
  };

  const handleUpdateBebanJpConfig = async (nextConfig: BebanJpConfig) => {
    setBebanJpConfig(nextConfig);
    await saveGlobalSettingsPatch({ bebanJpConfig: nextConfig });
  };

  const handleUpdateDockItems = async (nextDock: DockScheduleCard[]) => {
    setDockItems(nextDock);
    try {
      localStorage.setItem('edu_jadwalDockItems', JSON.stringify(nextDock));
    } catch {
      // ignore
    }
    await saveGlobalSettingsPatch({ dockItems: nextDock });
  };

  const handleUpdatePiketSchedule = async (nextPiket: PiketSchedule[]) => {
    setPiketSchedule(nextPiket);
    await saveGlobalSettingsPatch({ piketSchedule: nextPiket });
  };

  const handleUpdatePiketMeta = async (nextMeta: PiketMetaConfig) => {
    setPiketMeta(nextMeta);
    await saveGlobalSettingsPatch({ piketMeta: nextMeta });
  };

  const handleUpdatePiketDockItems = async (nextDock: PiketDockItem[]) => {
    setPiketDockItems(nextDock);
    await saveGlobalSettingsPatch({ piketDockItems: nextDock });
  };

  const handleResetLayoutDefaults = async () => {
    setScheduleClasses(SCHEDULE_CLASSES);
    setTimeSlots(TIME_SLOTS);
    await saveGlobalSettingsPatch({
      scheduleClasses: SCHEDULE_CLASSES,
      timeSlots: TIME_SLOTS,
    });
  };

  const handleApplyGeneratedSchedule = async (
    items: Omit<JadwalMengajarItem, 'id'>[],
    mode: 'replace_all' | 'fill_empty'
  ) => {
    const nowIso = new Date().toISOString();
    const stamp = Date.now().toString(36);
    const snapshot = [...jadwalList];

    let nextItems: JadwalMengajarItem[];

    if (mode === 'fill_empty') {
      const makeSlotKey = (item: Pick<JadwalMengajarItem, 'hari' | 'jamMulai' | 'jamSelesai' | 'ruang' | 'kelas' | 'isKegiatan'>) =>
        `${(item.hari || '').toUpperCase()}|${(item.jamMulai || '').replace(':', '.')}|${(item.jamSelesai || '').replace(':', '.')}|${item.isKegiatan ? 'KEGIATAN' : (item.ruang || item.kelas || '').toUpperCase()}`;

      const existingKeys = new Set(jadwalList.map(makeSlotKey));
      const additions: JadwalMengajarItem[] = items
        .filter((it) => !existingKeys.has(makeSlotKey(it)))
        .map((it, idx) => ({
          ...it,
          id: `gen-${stamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: nowIso,
          updatedAt: nowIso,
        })) as JadwalMengajarItem[];

      nextItems = [...jadwalList, ...additions];
    } else {
      nextItems = items.map((it, idx) => ({
        ...it,
        id: `gen-${stamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: nowIso,
        updatedAt: nowIso,
      })) as JadwalMengajarItem[];
    }

    try {
      await dbSaveCollection('edu_jadwalList', nextItems);
      setJadwalList(nextItems);
      setPreGenerateBackup(snapshot);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'edu_jadwalList');
    }
  };

  const handleRevertGeneratedSchedule = async () => {
    if (!preGenerateBackup) return;
    try {
      await dbSaveCollection('edu_jadwalList', preGenerateBackup);
      setJadwalList(preGenerateBackup);
      setPreGenerateBackup(null);
      setManageToast('Jadwal berhasil dikembalikan ke kondisi sebelum generate.');
      setTimeout(() => setManageToast(null), 3500);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'edu_jadwalList');
    }
  };

  const [form, setForm] = useState<Omit<JadwalMengajarItem, 'id'>>({
    guruName: '',
    teacherCode: '',
    hari: 'Senin',
    jamMulai: '07:00',
    jamSelesai: '08:30',
    kelas: '',
    mataPelajaran: '',
    ruang: '',
    isKegiatan: false
  });

  const kegiatanOptions = [
    'Upacara',
    'Sholat Dhuha & Muraja\'ah',
    'Ekstrakurikuler',
    'Pramuka',
    'Muhadhoroh',
    'Temu Walas',
    'Istirahat ke-1',
    'Istirahat ke-2'
  ];

  const [error, setError] = useState('');

  // Conflict detection
  const isTimeConflict = (start1: string, end1: string, start2: string, end2: string) => {
    return (start1 < end2 && end1 > start2);
  };

  const handleAddJadwal = async () => {
    setError('');
    
    if (!form.isKegiatan && (!form.guruName || !form.kelas || !form.mataPelajaran)) {
      setError('Harap lengkapi data Guru, Kelas, dan Mata Pelajaran.');
      return;
    }

    if (form.isKegiatan && !form.mataPelajaran) {
      setError('Harap pilih jenis Kegiatan.');
      return;
    }

    if (form.jamMulai >= form.jamSelesai) {
      setError('Jam Mulai harus lebih awal dari Jam Selesai.');
      return;
    }

    // Conflict detection
    const conflict = jadwalList.find(
      (j) => 
        j.id !== editingId && 
        (j.isKegiatan ? true : j.guruName === form.guruName) && 
        j.hari === form.hari && 
        (j.kelas === form.kelas || form.kelas === 'SEMUA KELAS' || j.kelas === 'SEMUA KELAS') &&
        isTimeConflict(form.jamMulai, form.jamSelesai, j.jamMulai, j.jamSelesai)
    );

    if (conflict && !form.isKegiatan) {
      setError(`Konflik Jadwal! ${form.guruName} sudah memiliki jadwal di kelas ${conflict.kelas} pada jam ${conflict.jamMulai} - ${conflict.jamSelesai}.`);
      return;
    }

    try {
      const submissionData = {
        ...form,
        kelas: form.isKegiatan ? 'SEMUA KELAS' : form.kelas,
        ruang: form.isKegiatan ? 'SEMUA KELAS' : form.ruang,
        guruName: form.isKegiatan ? '-' : form.guruName,
        teacherCode: form.isKegiatan ? '-' : form.teacherCode,
        updatedAt: new Date().toISOString()
      };

      if (editingId) {
        await dbSaveItemMerge('edu_jadwalList', editingId, submissionData);
        setManageToast('Jadwal berhasil diperbarui!');
      } else {
        await dbAddItem('edu_jadwalList', {
          ...submissionData,
          createdAt: new Date().toISOString()
        });
        setManageToast('Jadwal berhasil disimpan!');
      }
      setTimeout(() => setManageToast(null), 3500);
      
      // success message
      setError('');
      setEditingId(null);
      
      // reset form but keep guruName to make it easier for adding multiple classes
      setForm(prev => ({
        ...prev,
        kelas: '',
        mataPelajaran: '',
        ruang: '',
        isKegiatan: false
      }));
    } catch (err) {
      handleFirestoreError(err, editingId ? OperationType.UPDATE : OperationType.CREATE, 'edu_jadwalList');
    }
  };

  const handleDelete = async (id: string) => {
    if (editingId === id) setEditingId(null);
    try {
      await dbDeleteItem('edu_jadwalList', id);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `edu_jadwalList/${id}`);
    }
  };

  const handleEdit = (item: JadwalMengajarItem) => {
    setEditingId(item.id);
    setForm({
      guruName: item.guruName,
      teacherCode: item.teacherCode || '',
      hari: item.hari,
      jamMulai: item.jamMulai,
      jamSelesai: item.jamSelesai,
      kelas: item.kelas,
      mataPelajaran: item.mataPelajaran,
      ruang: item.ruang,
      isKegiatan: item.isKegiatan || false
    });
  };

  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const tingkatList = ['VII (SMP)', 'VIII (SMP)', 'IX (SMP)', 'X (SMA)', 'XI (SMA)', 'XII (SMA)'];
  
  const displayRombel = rombelList && rombelList.length > 0 
    ? rombelList.map(r => r.namaRombel)
    : SCHEDULE_CLASSES.map(c => c.name);
  
  const defaultMapel = [
    'Bahasa Indonesia',
    'Matematika',
    'Bahasa Inggris',
    'IPA (Ilmu Pengetahuan Alam)',
    'IPS (Ilmu Pengetahuan Sosial)',
    'Pendidikan Agama & Budi Pekerti',
    'Pendidikan Pancasila (PKN)',
    'Seni Budaya',
    'PJOK (Olahraga)',
    'Informatika / TIK',
    'Prakarya',
    'Bahasa Daerah / Sunda',
    'Bimbingan Konseling (BK)',
    'Ekstrakurikuler',
    'Upacara',
    'Sholat Dhuha & Muraja\'ah',
    'Pramuka',
    'Muhadhoroh',
    'Istirahat ke-1',
    'Istirahat ke-2'
  ];

  const displayMapel = mapelList && mapelList.length > 0 
    ? mapelList.map(m => m.namaMapel) 
    : defaultMapel;

  const normalizedMasterSchedule: ScheduleEntry[] = useMemo(
    () => [
      ...MASTER_SCHEDULE,
      ...jadwalList.map((j) => {
        const normalizeTime = (t: string) => (t || '').replace(':', '.');
        const timeRange = `${normalizeTime(j.jamMulai)} - ${normalizeTime(j.jamSelesai)}`;
        return {
          id: j.id,
          day: (j.hari || '').toUpperCase(),
          time: timeRange,
          classId: j.ruang || j.kelas,
          subject: j.mataPelajaran,
          teacherCode: j.teacherCode || '',
          guruName: j.guruName,
          isKegiatan: j.isKegiatan,
          kelas: j.kelas,
          ruang: j.ruang,
        };
      }),
    ],
    [jadwalList]
  );

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 border border-slate-800 p-1.5 rounded-2xl w-fit shadow-md">
        <button
          onClick={() => setActiveTab('review')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer border ${
            activeTab === 'review'
              ? 'bg-sky-500/20 text-cyan-300 border-cyan-500/40 shadow-sm'
              : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Grid className="w-4 h-4" /> Review Jadwal
        </button>
        <button
          onClick={() => setActiveTab('beban_jp')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer border ${
            activeTab === 'beban_jp'
              ? 'bg-sky-500/20 text-cyan-300 border-cyan-500/40 shadow-sm'
              : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Gauge className="w-4 h-4" /> Beban JP
        </button>
        {currentRole === 'admin' && (
          <>
            <button
              onClick={() => setActiveTab('manage')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer border ${
                activeTab === 'manage'
                  ? 'bg-sky-500/20 text-cyan-300 border-cyan-500/40 shadow-sm'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <List className="w-4 h-4" /> Kelola Data
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer border ${
                activeTab === 'settings'
                  ? 'bg-sky-500/20 text-cyan-300 border-cyan-500/40 shadow-sm'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Settings className="w-4 h-4" /> Pengaturan
            </button>
          </>
        )}
      </div>

      {currentRole === 'admin' && preGenerateBackup && (
        <div className="bg-emerald-950/90 border border-emerald-500/40 text-emerald-100 px-4 py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Jadwal otomatis baru telah diterapkan dan disimpan ke database ({jadwalList.length} entri).
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRevertGeneratedSchedule}
              className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Batalkan &amp; Kembalikan Sebelumnya</span>
            </button>
            <button
              type="button"
              onClick={() => setPreGenerateBackup(null)}
              className="text-[11px] font-bold text-emerald-300/80 hover:text-white cursor-pointer px-2"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {activeTab === 'beban_jp' ? (
        <JadwalBebanJP
          timeSlots={timeSlots}
          teacherMappings={teacherMappings}
          masterSchedule={normalizedMasterSchedule}
          scheduleClasses={scheduleClasses}
          headerConfig={headerConfig}
          bebanJpConfig={bebanJpConfig}
          schoolSettings={schoolSettings}
          canEdit={currentRole === 'admin'}
          onUpdateBebanJpConfig={handleUpdateBebanJpConfig}
          onJumpToTeacherOnBoard={(code) => {
            setFocusedTeacherCode(code);
            setActiveTab('review');
          }}
        />
      ) : activeTab === 'review' || currentRole !== 'admin' ? (
        <JadwalReview
          timeSlots={timeSlots}
          teacherMappings={teacherMappings}
          scheduleClasses={scheduleClasses}
          headerConfig={headerConfig}
          logoUrl={schoolSettings?.logoUrl || INITIAL_SCHOOL_SETTINGS.logoUrl}
          dockItems={dockItems}
          mapelOptions={displayMapel}
          bebanJpConfig={bebanJpConfig}
          piketSchedule={piketSchedule}
          piketMeta={piketMeta}
          piketDockItems={piketDockItems}
          initialTeacherCode={focusedTeacherCode}
          onOpenBebanJp={() => setActiveTab('beban_jp')}
          canEdit={currentRole === 'admin'}
          onUpsertCell={handleUpsertCell}
          onDeleteCell={handleDeleteCell}
          onMoveOrSwapCells={handleMoveOrSwapCells}
          onSetRowActivity={handleSetRowActivity}
          onUpdateClasses={handleUpdateClasses}
          onUpdateTimeSlots={handleUpdateTimeSlots}
          onUpdateHeader={handleUpdateHeader}
          onUpdateDockItems={handleUpdateDockItems}
          onUpdatePiketSchedule={handleUpdatePiketSchedule}
          onUpdatePiketMeta={handleUpdatePiketMeta}
          onUpdatePiketDockItems={handleUpdatePiketDockItems}
          onResetLayoutDefaults={handleResetLayoutDefaults}
          onApplyGeneratedSchedule={handleApplyGeneratedSchedule}
          masterSchedule={normalizedMasterSchedule}
        />
      ) : activeTab === 'settings' ? (
        <JadwalSettings onSettingsChange={refreshSettings} />
      ) : (
        <div className="bg-slate-950 p-4 sm:p-6 rounded-2xl shadow-lg border border-slate-800 text-slate-100">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="p-2 bg-sky-500/15 text-sky-400 border border-sky-500/30 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-white">Kelola Jadwal Mengajar</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-slate-900/75 p-4 rounded-xl border border-slate-800 space-y-3">
                <h4 className="font-semibold text-slate-200 text-sm mb-4">
                  {editingId ? 'Edit Jadwal' : 'Tambah Jadwal Baru'}
                </h4>
                
                {editingId && (
                  <div className="flex justify-between items-center bg-sky-950/60 border border-sky-500/30 p-2.5 rounded-lg mb-2">
                    <span className="text-[11px] font-bold text-sky-300">Sedang Mengedit...</span>
                    <button 
                      onClick={() => {
                        setEditingId(null);
                        setForm(prev => ({ ...prev, kelas: '', mataPelajaran: '', ruang: '', isKegiatan: false }));
                      }}
                      className="text-[11px] font-bold text-rose-400 hover:underline"
                    >
                      Batal
                    </button>
                  </div>
                )}
                
                {manageToast && (
                  <div className="p-3 bg-emerald-950/70 text-emerald-300 rounded-lg text-xs flex items-center gap-2 border border-emerald-500/40 font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <p>{manageToast}</p>
                  </div>
                )}

                {error && (
                  <div className="p-3 bg-rose-950/70 text-rose-300 rounded-lg text-xs flex items-start gap-2 border border-rose-500/40">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>{error}</p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 mb-2 p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tipe:</span>
                  <div className="flex bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                    <button
                      onClick={() => setForm(prev => ({ ...prev, isKegiatan: false, guruName: '', mataPelajaran: '', ruang: '', kelas: '' }))}
                      className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${!form.isKegiatan ? 'bg-sky-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm' : 'text-slate-400 hover:text-slate-200 border border-transparent'}`}
                    >
                      MATA PELAJARAN
                    </button>
                    <button
                      onClick={() => setForm(prev => ({ ...prev, isKegiatan: true, guruName: '-', teacherCode: '-', ruang: 'SEMUA KELAS', kelas: 'SEMUA KELAS', mataPelajaran: '' }))}
                      className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${form.isKegiatan ? 'bg-sky-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm' : 'text-slate-400 hover:text-slate-200 border border-transparent'}`}
                    >
                      KEGIATAN SEKOLAH
                    </button>
                  </div>
                </div>

                {!form.isKegiatan ? (
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1 block">Guru Pengajar</label>
                    <select 
                      value={form.guruName} 
                      onChange={(e) => {
                        const name = e.target.value;
                        const mapping = teacherMappings.find((t: any) => t.name === name);
                        setForm({...form, guruName: name, teacherCode: mapping?.code || '', isKegiatan: false});
                      }}
                      className="w-full text-sm p-2.5 rounded-lg bg-slate-950 border border-slate-700 outline-none focus:border-cyan-400 font-bold text-slate-100"
                    >
                      <option value="">-- Pilih Guru --</option>
                      {guruList.map(g => (
                        <option key={g.id} value={g.nama}>{g.nama}</option>
                      ))}
                      {teacherMappings.filter((tm: any) => !guruList.find(g => g.nama === tm.name)).map((tm: any) => (
                        <option key={tm.code} value={tm.name}>{tm.name}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1 block">Pilih Kegiatan</label>
                    <select 
                      value={form.mataPelajaran}
                      onChange={(e) => setForm({...form, mataPelajaran: e.target.value, isKegiatan: true})}
                      className="w-full text-sm p-2.5 rounded-lg border border-sky-500/40 outline-none focus:border-cyan-400 font-bold text-cyan-300 bg-sky-950/60"
                    >
                      <option value="">-- Pilih Kegiatan --</option>
                      {kegiatanOptions.map(k => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="text-xs font-bold text-slate-300 mb-1 block">Waktu / Jam Pelajaran</label>
                    <select 
                      onChange={(e) => {
                        const [start, end] = e.target.value.split(' - ');
                        setForm({...form, jamMulai: start, jamSelesai: end});
                      }}
                      className="w-full text-sm p-2.5 rounded-lg bg-slate-950 border border-slate-700 outline-none focus:border-cyan-400 font-bold text-slate-100"
                    >
                      <option value="">-- Pilih Jam Pelajaran --</option>
                      {timeSlots.map((slot, idx) => (
                        <option key={idx} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1 block">Hari</label>
                    <select 
                      value={form.hari}
                      onChange={(e) => setForm({...form, hari: e.target.value})}
                      className="w-full text-sm p-2.5 rounded-lg bg-slate-950 border border-slate-700 outline-none focus:border-cyan-400 font-bold text-slate-100"
                    >
                      {days.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1 block">Tingkat</label>
                    <select 
                      value={form.kelas}
                      onChange={(e) => setForm({...form, kelas: e.target.value})}
                      className="w-full text-sm p-2.5 rounded-lg bg-slate-950 border border-slate-700 outline-none focus:border-cyan-400 font-bold text-slate-100"
                    >
                      <option value="">-- Pilih Tingkat --</option>
                      <option value="SEMUA">(SEMUA)</option>
                      {tingkatList.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1 block">Mata Pelajaran</label>
                    <select 
                      value={form.mataPelajaran}
                      onChange={(e) => setForm({...form, mataPelajaran: e.target.value})}
                      disabled={form.isKegiatan}
                      className={`w-full text-sm p-2.5 rounded-lg border outline-none focus:border-cyan-400 font-bold ${form.isKegiatan ? 'bg-slate-900/50 border-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-950 border-slate-700 text-slate-100'}`}
                    >
                      <option value="">-- Pilih Mapel --</option>
                      {displayMapel.map((m, idx) => (
                        <option key={idx} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-300 mb-1 block">Kelas / Rombel</label>
                    <select 
                      value={form.ruang}
                      onChange={(e) => setForm({...form, ruang: e.target.value})}
                      disabled={form.isKegiatan}
                      className={`w-full text-sm p-2.5 rounded-lg border outline-none focus:border-cyan-400 font-bold ${form.isKegiatan ? 'bg-slate-900/50 border-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-950 border-slate-700 text-slate-100'}`}
                    >
                      <option value="">-- Pilih Rombel --</option>
                      {form.isKegiatan && <option value="SEMUA KELAS">SEMUA KELAS</option>}
                      {displayRombel.map((r, idx) => <option key={idx} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>

                <button 
                  onClick={handleAddJadwal}
                  className={`w-full mt-2 font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm shadow-lg ${
                    editingId ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  {editingId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {editingId ? 'Perbarui Jadwal' : 'Simpan Jadwal'}
                </button>
              </div>
            </div>

            <div className="bg-slate-900/75 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-full max-h-[500px]">
              <div className="p-3 bg-slate-900 border-b border-slate-800 font-bold text-sm text-slate-200 flex justify-between items-center">
                <span>Daftar Jadwal (Semua Guru)</span>
                <span className="bg-sky-500/20 text-sky-300 border border-sky-500/30 px-2.5 py-0.5 rounded-full text-xs">{jadwalList.length} Jadwal</span>
              </div>
              <div className="p-2.5 overflow-y-auto flex-1 space-y-2">
                {jadwalList.length === 0 ? (
                  <div className="text-center text-slate-500 text-sm py-8">
                    Belum ada jadwal tersimpan.
                  </div>
                ) : (
                  jadwalList.sort((a,b) => {
                    const dayWeight: Record<string, number> = { 'Senin': 1, 'Selasa': 2, 'Rabu': 3, 'Kamis': 4, 'Jumat': 5, 'Sabtu': 6 };
                    if (dayWeight[a.hari] !== dayWeight[b.hari]) return dayWeight[a.hari] - dayWeight[b.hari];
                    return a.jamMulai.localeCompare(b.jamMulai);
                  }).map(j => (
                    <div key={j.id} className="bg-slate-950 border border-slate-800 p-3 rounded-lg flex justify-between items-start gap-2 shadow-sm hover:border-sky-500/40 transition-colors">
                      <div>
                        <div className="font-bold text-white text-sm">{j.mataPelajaran} - {j.kelas}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{j.guruName}</div>
                        <div className="flex flex-wrap gap-2 mt-1.5">
                          <span className="text-[10px] bg-indigo-500/15 text-indigo-300 font-semibold px-2 py-0.5 rounded border border-indigo-500/30">
                            {j.hari}
                          </span>
                          <span className="text-[10px] bg-emerald-500/15 text-emerald-300 font-semibold px-2 py-0.5 rounded border border-emerald-500/30">
                            {j.jamMulai} - {j.jamSelesai}
                          </span>
                          {j.ruang && (
                            <span className="text-[10px] bg-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded border border-slate-700">
                              {j.ruang}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button onClick={() => handleEdit(j)} className="text-slate-400 hover:text-sky-400 p-1 transition-colors">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleDelete(j.id)} className="text-slate-400 hover:text-rose-400 p-1 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
