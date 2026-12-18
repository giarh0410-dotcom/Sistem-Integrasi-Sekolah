import React, { useState, useEffect, useMemo } from 'react';
import { 
  BookOpen, 
  Save, 
  FileSpreadsheet,
  User,
  Clock,
  GraduationCap,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  XCircle,
  History,
  LayoutDashboard,
  FileBarChart,
  Zap,
  Trash2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { RekapJurnal } from './RekapJurnal';
import { 
  Siswa, 
  Guru, 
  AbsensiSiswaKelas, 
  StatusAbsensi,
  RombelKelas,
  MataPelajaranItem,
  SchoolSettings,
  Role
} from '../../types/school';
import { exportAllToGoogleSheets } from '../../lib/googleDriveSync';
import { getSheetsDbConfig, hasSheetsAppsScriptBridge, hasSheetsOAuthToken } from '../../lib/sheetsDatabase';
import { WorkspaceConfirmModal, WorkspaceConfirmAction } from '../WorkspaceConfirmModal';
import { SCHEDULE_CLASSES, TEACHER_MAPPINGS, MASTER_SCHEDULE } from '../../types/scheduleData';
import { googleSignIn, handleFirestoreError, OperationType } from '../../lib/firebase';
import { dbSubscribeCollection } from '../../lib/firebaseSync';
import { JadwalMengajarItem } from './JadwalMengajar';
import { findActiveGuruByEmail } from '../../lib/guruMapelFilter';

interface JurnalGuruProps {
  siswaList: Siswa[];
  guruList: Guru[];
  rombelList?: RombelKelas[];
  mapelList?: MataPelajaranItem[];
  absensiKelasList: AbsensiSiswaKelas[];
  setAbsensiKelasList: React.Dispatch<React.SetStateAction<AbsensiSiswaKelas[]>>;
  userGoogleToken?: string;
  schoolSettings?: SchoolSettings;
  absensiHarian?: any[]; // For syncing
  stafList?: any[]; // For syncing
  currentRole?: Role;
  userEmail?: string;
  loginUsername?: string;
}

export const JurnalGuru: React.FC<JurnalGuruProps> = ({
  siswaList,
  guruList,
  rombelList = [],
  mapelList = [],
  absensiKelasList,
  setAbsensiKelasList,
  userGoogleToken = '',
  schoolSettings,
  absensiHarian = [],
  stafList = [],
  currentRole,
  userEmail = '',
  loginUsername = ''
}) => {
  const loggedInTeacher = findActiveGuruByEmail(guruList, userEmail, currentRole, loginUsername);

  // Dynamic selection lists
  const subjectsOptions = Array.from(new Set([
    ...(loggedInTeacher?.mataPelajaran ? [loggedInTeacher.mataPelajaran] : []),
    ...(currentRole === 'guru_quran' ? ["Al Qur'an", 'Tahfidz'] : []),
    ...mapelList.map(m => m.namaMapel),
    ...TEACHER_MAPPINGS.map(t => t.subject.split(' & ')[0].split(' 7')[0].split(' 8')[0].split(' 9')[0]),
    'Informatika',
    'Bahasa Indonesia',
    'Bahasa Inggris',
    'Matematika',
    'IPA',
    'IPS',
    'Pendidikan Pancasila',
    'Seni Budaya',
    'PJOK',
    'Bahasa Arab',
    'Bahasa Jepang',
    'Bahasa Korea'
  ])).filter(Boolean);

  const teachersOptions = Array.from(new Set([
    ...(loggedInTeacher?.nama ? [loggedInTeacher.nama] : []),
    ...guruList.map(g => g.nama),
    ...TEACHER_MAPPINGS.map(t => t.name),
    'Giar Hermawan, S.Kom',
    'Deny Rahmat, S.Sos.I',
    'Arifah Hilyati, S.S, M.Pd'
  ])).filter(Boolean);

  const hoursOptions = [
    '1 - 2 (07:00 - 08:30)',
    '3 - 4 (08:30 - 10:00)',
    '5 - 6 (10:15 - 11:45)',
    '7 - 8 (12:30 - 14:00)',
    '9 - 10 (14:00 - 15:30)'
  ];

  // Dynamic list of available classes strictly from rombelList database
  const availableKelasOptions = useMemo(() => {
    const rawSet = new Set<string>();
    rombelList.forEach(r => { if (r.namaRombel && r.namaRombel.trim()) rawSet.add(r.namaRombel.trim()); });
    
    if (rawSet.size === 0) {
      SCHEDULE_CLASSES.forEach(c => rawSet.add(c.name));
    }

    return Array.from(rawSet).sort((a, b) => {
      const getGrade = (s: string) => {
        if (s.startsWith('VII -') || s.startsWith('7 -')) return 7;
        if (s.startsWith('VIII -') || s.startsWith('8 -')) return 8;
        if (s.startsWith('IX -') || s.startsWith('9 -')) return 9;
        return 99;
      };
      const gradeA = getGrade(a);
      const gradeB = getGrade(b);
      if (gradeA !== gradeB) return gradeA - gradeB;
      return a.localeCompare(b, undefined, { numeric: true });
    });
  }, [rombelList]);

  const [mapelKelas, setMapelKelas] = useState(() => availableKelasOptions.includes('IX - Utsman bin Affan') ? 'IX - Utsman bin Affan' : (availableKelasOptions[0] || 'IX - Utsman bin Affan'));
  const [mapelNama, setMapelNama] = useState(
    loggedInTeacher?.mataPelajaran ||
      (currentRole === 'guru_quran' ? "Al Qur'an" : subjectsOptions[0] || 'Informatika')
  );
  const [mapelGuru, setMapelGuru] = useState(loggedInTeacher?.nama || teachersOptions[0] || 'Guru Pengampu');
  const [mapelJam, setMapelJam] = useState(hoursOptions[0] || '1 - 2 (07:00 - 08:30)');
  const [mapelMateri, setMapelMateri] = useState('');
  const [mapelTujuan, setMapelTujuan] = useState('');
  const [mapelMetode, setMapelMetode] = useState('');
  const [mapelMedia, setMapelMedia] = useState('');
  const [mapelRefleksi, setMapelRefleksi] = useState('');
  const [mapelTindakLanjut, setMapelTindakLanjut] = useState('');
  const [selectedTanggal, setSelectedTanggal] = useState(new Date().toISOString().split('T')[0]);

  // Auto ensure mapelKelas is valid if available options change
  useEffect(() => {
    if (availableKelasOptions.length > 0 && !availableKelasOptions.includes(mapelKelas)) {
      setMapelKelas(availableKelasOptions[0]);
    }
  }, [availableKelasOptions, mapelKelas]);

  useEffect(() => {
    if (loggedInTeacher) {
      if (loggedInTeacher.nama) setMapelGuru(loggedInTeacher.nama);
      if (loggedInTeacher.mataPelajaran) setMapelNama(loggedInTeacher.mataPelajaran);
    }
  }, [loggedInTeacher?.id]);

  // Memoized student list for Absensi Mapel
  const classSiswaMapelList = useMemo(() => {
    if (!mapelKelas) return [];
    const target = mapelKelas.trim().toLowerCase();
    return siswaList
      .filter(s => s.kelas && s.kelas.trim().toLowerCase() === target)
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [siswaList, mapelKelas]);
  
  const [localMapelState, setLocalMapelState] = useState<Record<string, StatusAbsensi>>({});
  const [viewMode, setViewMode] = useState<'input' | 'rekap'>('input');
  const [savingToDrive, setSavingToDrive] = useState(false);
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string | null>(
    getSheetsDbConfig().spreadsheetUrl || schoolSettings?.googleSyncSpreadsheetUrl || null
  );
  const [jadwalList, setJadwalList] = useState<JadwalMengajarItem[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedReviewJurnal, setSelectedReviewJurnal] = useState<AbsensiSiswaKelas | null>(null);
  const [workspaceConfirm, setWorkspaceConfirm] = useState<WorkspaceConfirmAction | null>(null);
  const [jurnalToast, setJurnalToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showJurnalToast = (text: string, type: 'success' | 'error' = 'success') => {
    setJurnalToast({ type, text });
    setTimeout(() => {
      setJurnalToast(prev => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleExportCustomExcel = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Rekap Jurnal', {
        views: [{ showGridLines: true }]
      });

      // Title rows
      worksheet.mergeCells('A1:P1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = 'SEKOLAH ISLAM MODERN AL FAKHIR';
      titleCell.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E293B' }
      };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

      worksheet.mergeCells('A2:P2');
      const subtitleCell = worksheet.getCell('A2');
      subtitleCell.value = 'REKAPITULASI JURNAL MENGAJAR & PRESENSI KELAS (BOXED & FORMATTED)';
      subtitleCell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      subtitleCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF334155' }
      };
      subtitleCell.alignment = { horizontal: 'center', vertical: 'middle' };

      worksheet.mergeCells('A3:P3');
      const dateCell = worksheet.getCell('A3');
      dateCell.value = `Tanggal Ekspor: ${new Date().toLocaleDateString('id-ID')} | Total Sesi: ${absensiKelasList.length}`;
      dateCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: 'FF475569' } };
      dateCell.alignment = { horizontal: 'center', vertical: 'middle' };

      worksheet.addRow([]);

      // Headers row
      worksheet.getRow(5).values = [
        'No', 'Tanggal', 'Kelas', 'Mata Pelajaran', 'Guru Pengampu', 'Jam Ke', 
        'Materi / Ringkasan Jurnal', 'Tujuan Pembelajaran', 'Metode Pembelajaran', 
        'Media Pembelajaran', 'Refleksi Guru', 'Tindak Lanjut', 'Hadir', 'Sakit', 'Izin', 'Alpha'
      ];

      worksheet.columns = [
        { key: 'no', width: 6 },
        { key: 'tanggal', width: 14 },
        { key: 'kelas', width: 14 },
        { key: 'mataPelajaran', width: 22 },
        { key: 'guru', width: 22 },
        { key: 'jam', width: 15 },
        { key: 'materi', width: 35 },
        { key: 'tujuan', width: 35 },
        { key: 'metode', width: 25 },
        { key: 'media', width: 25 },
        { key: 'refleksi', width: 35 },
        { key: 'tindakLanjut', width: 35 },
        { key: 'hadir', width: 8 },
        { key: 'sakit', width: 8 },
        { key: 'izin', width: 8 },
        { key: 'alpha', width: 8 }
      ];

      const headerRow = worksheet.getRow(5);
      headerRow.height = 28;
      headerRow.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };

      const cellBorder = {
        top: { style: 'thin' as const, color: { argb: 'FF94A3B8' } },
        left: { style: 'thin' as const, color: { argb: 'FF94A3B8' } },
        bottom: { style: 'thin' as const, color: { argb: 'FF94A3B8' } },
        right: { style: 'thin' as const, color: { argb: 'FF94A3B8' } }
      };

      headerRow.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF0F172A' }
        };
        cell.border = cellBorder;
      });

      absensiKelasList.forEach((j, index) => {
        const itemCounts: Record<StatusAbsensi, number> = { Hadir: 0, Sakit: 0, Izin: 0, Alpha: 0 };
        if (j.kehadiranMap) {
          (Object.values(j.kehadiranMap) as StatusAbsensi[]).forEach(s => {
            if (itemCounts[s] !== undefined) itemCounts[s]++;
          });
        }

        const dataRow = worksheet.addRow({
          no: index + 1,
          tanggal: j.tanggal,
          kelas: j.kelas,
          mataPelajaran: j.mataPelajaran,
          guru: j.guruNama,
          jam: j.jamKe.split(' (')[0],
          materi: j.materi,
          tujuan: j.tujuanPembelajaran || '',
          metode: j.metodePembelajaran || '',
          media: j.mediaPembelajaran || '',
          refleksi: j.refleksi || '',
          tindakLanjut: j.tindakLanjut || '',
          hadir: itemCounts.Hadir,
          sakit: itemCounts.Sakit,
          izin: itemCounts.Izin,
          alpha: itemCounts.Alpha
        });

        dataRow.height = 24;
        const isEven = index % 2 === 0;
        const rowBgColor = isEven ? 'FFFFFFFF' : 'F8FAFCFF';

        dataRow.eachCell((cell, colNumber) => {
          cell.font = { name: 'Arial', size: 9, color: { argb: 'FF334155' } };
          cell.border = cellBorder;
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: rowBgColor }
          };

          if (colNumber === 1 || colNumber === 2 || colNumber === 3 || colNumber === 6 || colNumber >= 13) {
            cell.alignment = { vertical: 'middle', horizontal: 'center' };
          } else {
            cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
          }

          if (colNumber >= 14 && colNumber <= 16) {
            const val = Number(cell.value);
            if (val > 0) {
              cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: colNumber === 16 ? 'FFE11D48' : 'FFD97706' } };
            }
          }
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      saveAs(blob, `Rekap_Kotak_Jurnal_Mengajar_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (error) {
      console.error('Failed to export custom formatted excel:', error);
      alert('Gagal mengekspor rekap Excel.');
    }
  };

  const handleDeleteJurnal = (id: string) => {
    const updatedList = absensiKelasList.filter(item => item.id !== id);
    setAbsensiKelasList(updatedList);
    setDeletingId(null);
    showJurnalToast('Jurnal & Absensi Kelas berhasil dihapus.', 'success');
  };

  const executeManualSheetsSync = async (overrideToken?: string) => {
    setSavingToDrive(true);
    try {
      const cfg = getSheetsDbConfig();
      const res = await exportAllToGoogleSheets(
        overrideToken || userGoogleToken,
        {
          siswaList,
          guruList,
          stafList,
          rombelList,
          mapelList,
          absensiHarian,
          absensiKelasList
        },
        cfg.spreadsheetId || schoolSettings?.googleSyncSpreadsheetId || undefined
      );

      if (res.success) {
        if (res.url) {
          setSpreadsheetUrl(res.url);
        }
        showJurnalToast(res.message, 'success');
      } else {
        showJurnalToast(`Gagal sinkron ke Google Sheets: ${res.message}`, 'error');
      }
    } catch (err: any) {
      showJurnalToast(err?.message || 'Terjadi kesalahan saat menyinkronkan ke Google Sheets.', 'error');
    } finally {
      setSavingToDrive(false);
      setWorkspaceConfirm(null);
    }
  };

  const handleRequestManualSheetsSync = () => {
    const cfg = getSheetsDbConfig();
    const hasToken = hasSheetsOAuthToken(userGoogleToken);
    const hasBridge = hasSheetsAppsScriptBridge();
    const targetId = cfg.spreadsheetId || schoolSettings?.googleSyncSpreadsheetId || '';

    setWorkspaceConfirm({
      title: 'Sinkronkan Jurnal & Presensi ke Google Sheets',
      description: !hasToken && !hasBridge
        ? 'Anda perlu menghubungkan akun Google terlebih dahulu sebelum menyinkronkan data Jurnal Guru ke Google Spreadsheet.'
        : 'Tindakan ini akan memperbarui lembar laporan Jurnal & Absensi Mapel serta database di Google Spreadsheet target.',
      targetLabel: targetId
        ? `${cfg.spreadsheetTitle || 'Spreadsheet Sekolah'} (${targetId})`
        : 'Buat Spreadsheet Baru di Google Drive',
      affectedItems: [
        `Jurnal & Absensi Kelas (${absensiKelasList.length} sesi)`,
        `Absensi Harian (${absensiHarian.length} catatan)`,
        'Data master Siswa, Guru, Rombel & Mapel terkait'
      ],
      confirmLabel: !hasToken && !hasBridge ? 'Login Google & Sinkronkan' : 'Ya, Sinkronkan ke Sheets',
      variant: targetId ? 'warning' : 'primary',
      onConfirm: async () => {
        if (!hasToken && !hasBridge) {
          setSavingToDrive(true);
          try {
            const authRes = await googleSignIn();
            const freshToken = authRes?.accessToken || '';
            if (!freshToken) {
              showJurnalToast('Login Google dibatalkan atau izin Spreadsheet belum diberikan.', 'error');
              setSavingToDrive(false);
              setWorkspaceConfirm(null);
              return;
            }
            await executeManualSheetsSync(freshToken);
          } catch (err: any) {
            showJurnalToast(err?.message || 'Gagal menghubungkan akun Google.', 'error');
            setSavingToDrive(false);
            setWorkspaceConfirm(null);
          }
        } else {
          await executeManualSheetsSync();
        }
      }
    });
  };

  // Fetch Schedule for Auto-fill
  useEffect(() => {
    const unsub = dbSubscribeCollection<JadwalMengajarItem>(
      'edu_jadwalList',
      (data) => {
        setJadwalList(data);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'edu_jadwalList');
      }
    );
    return () => unsub();
  }, []);

  const handleAutoFill = () => {
    const now = new Date();
    const currentDay = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'][now.getDay()];
    const currentClock = `${now.getHours().toString().padStart(2, '0')}.${now.getMinutes().toString().padStart(2, '0')}`;
    
    const normalize = (t: string) => t.replace(':', '.');
    const nowNorm = normalize(currentClock);

    // Try to find matching session in schedules
    const allSchedules = [
      ...MASTER_SCHEDULE,
      ...jadwalList.map(j => ({
        day: j.hari.toUpperCase(),
        time: `${j.jamMulai} - ${j.jamSelesai}`,
        classId: j.ruang || j.kelas,
        subject: j.mataPelajaran,
        teacherCode: j.teacherCode || ''
      }))
    ];

    const currentSession = allSchedules.find(s => {
      if (s.day !== currentDay) return false;
      const [start, end] = s.time.split(' - ');
      return nowNorm >= normalize(start) && nowNorm <= normalize(end);
    });

    if (currentSession) {
      // Find proper class name from options
      const matchedKelas = availableKelasOptions.find(k => 
        k === currentSession.classId || 
        k.includes(currentSession.classId) || 
        currentSession.classId.includes(k)
      );
      
      if (matchedKelas) setMapelKelas(matchedKelas);
      setMapelNama(currentSession.subject);
      setMapelJam(currentSession.time);
      
      // Auto fill teacher based on code
      if (currentSession.teacherCode) {
        const teacher = TEACHER_MAPPINGS.find(t => t.code === currentSession.teacherCode);
        if (teacher) setMapelGuru(teacher.name);
      }
    } else {
      alert('Tidak ada jadwal yang sedang berlangsung saat ini.');
    }
  };

  // Auto fill teacher based on selected subject from mapelList
  useEffect(() => {
    if (mapelList && mapelList.length > 0) {
      const matchingMapel = mapelList.find(m => m.namaMapel === mapelNama);
      if (matchingMapel) {
        setMapelGuru(matchingMapel.guruPengampuNama);
      }
    }
  }, [mapelNama, mapelList]);

  // Reset local mapel state when class changes to clear previous selections
  useEffect(() => {
    setLocalMapelState({});
  }, [mapelKelas]);

  const handleSaveAbsensiMapel = () => {
    const finalKehadiranMap: Record<string, StatusAbsensi> = {};
    classSiswaMapelList.forEach(s => {
      finalKehadiranMap[s.id] = localMapelState[s.id] || 'Hadir';
    });

    const newEntry: AbsensiSiswaKelas = {
      id: `abk-${Date.now()}`,
      kelas: mapelKelas,
      mataPelajaran: mapelNama,
      guruNama: mapelGuru,
      tanggal: selectedTanggal,
      jamKe: mapelJam,
      materi: mapelMateri,
      tujuanPembelajaran: mapelTujuan,
      metodePembelajaran: mapelMetode,
      mediaPembelajaran: mapelMedia,
      refleksi: mapelRefleksi,
      tindakLanjut: mapelTindakLanjut,
      kehadiranMap: finalKehadiranMap,
      catatan: 'Absensi jurnal mengajar berhasil disimpan.'
    };
    
    setAbsensiKelasList(prev => [newEntry, ...prev]);
    setMapelMateri('');
    setMapelTujuan('');
    setMapelMetode('');
    setMapelMedia('');
    setMapelRefleksi('');
    setMapelTindakLanjut('');
    showJurnalToast('Jurnal & Absensi Kelas berhasil disimpan ke database aktif.', 'success');
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Main Container */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden text-slate-100"
      >
        {/* Header Section */}
        <div className="bg-slate-900 px-5 sm:px-8 py-6 text-white relative overflow-hidden border-b border-slate-800">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-500 rounded-2xl shadow-lg shadow-amber-500/20">
                {viewMode === 'input' ? (
                  <BookOpen className="w-6 h-6 text-slate-900" />
                ) : (
                  <FileBarChart className="w-6 h-6 text-slate-900" />
                )}
              </div>
              <div>
                <h3 className="font-bold text-xl tracking-tight text-white">
                  {viewMode === 'input' ? 'Jurnal Guru & Kehadiran Siswa' : 'Rekapitulasi Jurnal & Kehadiran'}
                </h3>
                <p className="text-slate-400 text-sm opacity-90 font-medium">
                  {viewMode === 'input' 
                    ? 'Manajemen pembelajaran dan presensi siswa per mata pelajaran' 
                    : 'Laporan ringkasan jurnal mengajar dan statistik kehadiran siswa'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {viewMode === 'input' && (
                <button
                  onClick={handleAutoFill}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-black transition-all"
                >
                  <Zap className="w-4 h-4 fill-amber-500" />
                  UPDATE OTOMATIS
                </button>
              )}
              
              {/* View Mode Dropdown */}
              <div className="flex items-center gap-3">
              <div className="flex flex-col gap-1.5 min-w-[200px]">
                <div className="flex items-center gap-2 ml-1 text-slate-400">
                  <LayoutDashboard className="w-3 h-3" />
                  <label className="text-[10px] font-black uppercase tracking-widest">Pilih Tampilan</label>
                </div>
                <div className="relative group">
                  <select 
                    value={viewMode}
                    onChange={(e) => setViewMode(e.target.value as 'input' | 'rekap')}
                    className="w-full h-11 px-4 bg-slate-950/80 hover:bg-slate-950 border border-slate-700 rounded-2xl text-xs font-black text-white focus:outline-none focus:ring-4 focus:ring-amber-500/20 focus:border-amber-500/50 cursor-pointer appearance-none transition-all pr-10"
                  >
                    <option value="input" className="bg-slate-900 text-white font-bold">Input Jurnal & Presensi</option>
                    <option value="rekap" className="bg-slate-900 text-white font-bold">Rekap Laporan Jurnal</option>
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-amber-500">
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
          
          {/* Subtle decorative background */}
          <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl"></div>
          <div className="absolute right-20 -top-10 w-20 h-20 bg-blue-400/10 rounded-full blur-2xl"></div>
        </div>

        <AnimatePresence mode="wait">
          {viewMode === 'input' ? (
            <motion.div 
              key="input-form"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="p-5 sm:p-8 space-y-8"
            >
              {/* Header Controls Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 ml-1 text-slate-400">
                    <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                    <label className="text-[11px] font-black uppercase tracking-widest">Kelas</label>
                  </div>
                  <div className="relative group">
                    <select 
                      value={mapelKelas} 
                      onChange={e => setMapelKelas(e.target.value)}
                      className="w-full h-12 px-4 bg-slate-900 border border-slate-700 rounded-2xl text-sm font-bold text-slate-100 focus:text-white focus:bg-slate-950 focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 cursor-pointer appearance-none transition-all pr-12 shadow-sm group-hover:border-slate-600"
                    >
                      {availableKelasOptions.map(k => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-amber-400 transition-colors">
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 ml-1 text-slate-400">
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                    <label className="text-[11px] font-black uppercase tracking-widest">Mata Pelajaran</label>
                  </div>
                  <div className="relative group">
                    <select 
                      value={mapelNama} 
                      onChange={e => setMapelNama(e.target.value)}
                      className="w-full h-12 px-4 bg-slate-900 border border-slate-700 rounded-2xl text-sm font-bold text-slate-100 focus:text-white focus:bg-slate-950 focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 cursor-pointer appearance-none transition-all pr-12 shadow-sm group-hover:border-slate-600"
                    >
                      {subjectsOptions.map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-amber-400 transition-colors">
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 ml-1 text-slate-400">
                    <User className="w-3.5 h-3.5 text-amber-400" />
                    <label className="text-[11px] font-black uppercase tracking-widest">Guru Pengajar</label>
                  </div>
                  <div className="relative group">
                    <select 
                      value={mapelGuru} 
                      onChange={e => setMapelGuru(e.target.value)}
                      className="w-full h-12 px-4 bg-slate-900 border border-slate-700 rounded-2xl text-sm font-bold text-slate-100 focus:text-white focus:bg-slate-950 focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 cursor-pointer appearance-none transition-all pr-12 shadow-sm group-hover:border-slate-600"
                    >
                      {teachersOptions.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-amber-400 transition-colors">
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 ml-1 text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <label className="text-[11px] font-black uppercase tracking-widest">Jam Ke- / Waktu</label>
                  </div>
                  <div className="relative group">
                    <select 
                      value={mapelJam} 
                      onChange={e => setMapelJam(e.target.value)}
                      className="w-full h-12 px-4 bg-slate-900 border border-slate-700 rounded-2xl text-sm font-bold text-slate-100 focus:text-white focus:bg-slate-950 focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 cursor-pointer appearance-none transition-all pr-12 shadow-sm group-hover:border-slate-600"
                    >
                      {hoursOptions.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 group-hover:text-amber-400 transition-colors">
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Journal Entry Section */}
              <div className="bg-slate-900/75 rounded-3xl p-5 sm:p-6 border border-slate-800 space-y-6">
                <div>
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1 mb-3 block">Materi Pembelajaran / Ringkasan Jurnal Kelas</label>
                  <textarea 
                    rows={3} 
                    value={mapelMateri} 
                    onChange={e => setMapelMateri(e.target.value)}
                    placeholder="Tuliskan ringkasan materi atau jurnal mengajar di sini..."
                    className="w-full p-4 sm:p-5 bg-slate-950 border border-slate-700 rounded-2xl text-sm font-medium text-slate-100 focus:text-white focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 shadow-sm transition-all placeholder:text-slate-500" 
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1 mb-3 block">Tujuan Pembelajaran</label>
                    <textarea 
                      rows={2} 
                      value={mapelTujuan} 
                      onChange={e => setMapelTujuan(e.target.value)}
                      placeholder="Tuliskan tujuan pembelajaran untuk sesi ini..."
                      className="w-full p-4 sm:p-5 bg-slate-950 border border-slate-700 rounded-2xl text-sm font-medium text-slate-100 focus:text-white focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 shadow-sm transition-all placeholder:text-slate-500" 
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1 mb-3 block">Metode Pembelajaran</label>
                    <textarea 
                      rows={2} 
                      value={mapelMetode} 
                      onChange={e => setMapelMetode(e.target.value)}
                      placeholder="Contoh: Diskusi Kelompok, Ceramah Interaktif, PBL, Demonstrasi..."
                      className="w-full p-4 sm:p-5 bg-slate-950 border border-slate-700 rounded-2xl text-sm font-medium text-slate-100 focus:text-white focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 shadow-sm transition-all placeholder:text-slate-500" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-1">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1 mb-3 block">Media Pembelajaran</label>
                    <textarea 
                      rows={3} 
                      value={mapelMedia} 
                      onChange={e => setMapelMedia(e.target.value)}
                      placeholder="Contoh: Proyektor, Slide PPT, Papan Tulis, Alat Peraga..."
                      className="w-full p-4 sm:p-5 bg-slate-950 border border-slate-700 rounded-2xl text-sm font-medium text-slate-100 focus:text-white focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 shadow-sm transition-all placeholder:text-slate-500" 
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1 mb-3 block">Refleksi Pembelajaran</label>
                    <textarea 
                      rows={3} 
                      value={mapelRefleksi} 
                      onChange={e => setMapelRefleksi(e.target.value)}
                      placeholder="Evaluasi kelas, kesulitan siswa, atau temuan menarik..."
                      className="w-full p-4 sm:p-5 bg-slate-950 border border-slate-700 rounded-2xl text-sm font-medium text-slate-100 focus:text-white focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 shadow-sm transition-all placeholder:text-slate-500" 
                    />
                  </div>
                  <div className="md:col-span-1">
                    <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1 mb-3 block">Tindak Lanjut</label>
                    <textarea 
                      rows={3} 
                      value={mapelTindakLanjut} 
                      onChange={e => setMapelTindakLanjut(e.target.value)}
                      placeholder="Rencana remidial, pengayaan, atau pekerjaan rumah..."
                      className="w-full p-4 sm:p-5 bg-slate-950 border border-slate-700 rounded-2xl text-sm font-medium text-slate-100 focus:text-white focus:outline-none focus:ring-4 focus:ring-amber-500/15 focus:border-amber-400 shadow-sm transition-all placeholder:text-slate-500" 
                    />
                  </div>
                </div>
              </div>

              {/* Attendance Checklist Grid */}
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <h4 className="font-black text-[11px] uppercase tracking-[0.2em] text-slate-300">
                    Daftar Kehadiran Siswa <span className="text-amber-300 bg-amber-500/15 border border-amber-500/30 px-3 py-1 rounded-full ml-2">({classSiswaMapelList.length} Siswa)</span>
                  </h4>
                  <div className="flex flex-wrap gap-4 text-[10px] font-bold text-slate-400">
                    <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3 h-3 text-emerald-400" /> Hadir</span>
                    <span className="flex items-center gap-1.5"><AlertCircle className="w-3 h-3 text-amber-400" /> Sakit</span>
                    <span className="flex items-center gap-1.5"><HelpCircle className="w-3 h-3 text-sky-400" /> Izin</span>
                    <span className="flex items-center gap-1.5"><XCircle className="w-3 h-3 text-rose-400" /> Alpha</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1 sm:pr-2 custom-scrollbar">
                  <AnimatePresence mode="popLayout">
                    {classSiswaMapelList.length === 0 ? (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-20 bg-slate-900/60 rounded-3xl border border-dashed border-slate-700 col-span-2 space-y-3"
                      >
                        <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto shadow-sm">
                          <User className="w-8 h-8 text-slate-400" />
                        </div>
                        <p className="text-sm font-bold text-slate-200">Tidak ada data siswa</p>
                        <p className="text-xs text-slate-400 px-10">Silakan tambahkan siswa di kelas <span className="text-white font-bold">{mapelKelas}</span> melalui menu Database Siswa.</p>
                      </motion.div>
                    ) : (
                      classSiswaMapelList.map((s, index) => {
                        const status = localMapelState[s.id] || 'Hadir';
                        return (
                          <motion.div 
                            key={s.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.03 }}
                            className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-2 group ${
                              status === 'Hadir' ? 'bg-slate-900/80 border-slate-800 hover:border-amber-500/40' :
                              status === 'Sakit' ? 'bg-amber-950/35 border-amber-500/30 hover:border-amber-400/50' :
                              status === 'Izin' ? 'bg-sky-950/35 border-sky-500/30 hover:border-sky-400/50' :
                              'bg-rose-950/35 border-rose-500/30 hover:border-rose-400/50'
                            }`}
                          >
                            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                              <div className={`w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-xl flex items-center justify-center font-black text-xs transition-colors shadow-sm ${
                                status === 'Hadir' ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' :
                                status === 'Sakit' ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30' :
                                status === 'Izin' ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30' :
                                'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                              }`}>
                                {s.nama.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()}
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="font-black text-slate-100 text-sm tracking-tight truncate">{s.nama}</span>
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">NISN: {s.nisn}</span>
                              </div>
                            </div>
                            
                            <div className="flex bg-slate-950 border border-slate-800 p-1 rounded-xl gap-1 shrink-0">
                              {(['Hadir', 'Sakit', 'Izin', 'Alpha'] as StatusAbsensi[]).map(st => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => setLocalMapelState(prev => ({ ...prev, [s.id]: st }))}
                                  className={`px-2.5 sm:px-3 py-2 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                                    status === st 
                                      ? st === 'Hadir' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                                        : st === 'Sakit' ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20'
                                        : st === 'Izin' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                                        : 'bg-rose-600 text-white shadow-lg shadow-rose-600/20'
                                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                                  }`}
                                >
                                  {st[0]}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        );
                      })
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Form Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-between pt-8 gap-4 border-t border-slate-800">
                <div className="flex flex-wrap items-center gap-3">
                  {spreadsheetUrl && (
                    <a 
                      href={spreadsheetUrl} 
                      target="_blank" 
                      referrerPolicy="no-referrer"
                      rel="noopener noreferrer" 
                      className="group flex items-center gap-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl transition-all hover:bg-amber-500/20"
                    >
                      <div className="p-2 bg-slate-900 rounded-lg shadow-sm border border-slate-800">
                        <FileSpreadsheet className="w-4 h-4 text-amber-400" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-amber-400/70 uppercase tracking-widest">Google Drive Sync</p>
                        <p className="text-xs font-bold text-amber-300">Buka Database Spreadsheet</p>
                      </div>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleRequestManualSheetsSync}
                    disabled={savingToDrive}
                    className="flex items-center gap-2 px-4 py-3 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 rounded-2xl text-xs font-black transition-all cursor-pointer disabled:opacity-60"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>{savingToDrive ? 'Menyinkronkan...' : 'Sinkron Laporan ke Google Sheets'}</span>
                  </button>
                </div>
                
                <button
                  type="button"
                  onClick={handleSaveAbsensiMapel}
                  disabled={savingToDrive}
                  className={`group relative overflow-hidden px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl text-sm transition-all flex items-center gap-3 shadow-2xl shadow-blue-600/20 active:scale-95 ${
                    savingToDrive ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-amber-400/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
                  <Save className="w-5 h-5 text-amber-300 group-hover:scale-110 transition-transform" /> 
                  <span>Simpan Jurnal & Presensi</span>
                </button>
              </div>
              {jurnalToast && (
                <div className={`p-3 rounded-2xl text-xs font-bold flex items-center justify-between border ${
                  jurnalToast.type === 'success'
                    ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
                }`}>
                  <div className="flex items-center gap-2">
                    {jurnalToast.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                    <span>{jurnalToast.text}</span>
                  </div>
                  <button type="button" onClick={() => setJurnalToast(null)} className="text-slate-400 hover:text-white">✕</button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="rekap-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="p-5 sm:p-8"
            >
              <RekapJurnal 
                absensiKelasList={absensiKelasList}
                siswaList={siswaList}
                guruList={guruList}
                rombelList={rombelList}
                mapelList={mapelList}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* History Section - Only show when in input mode */}
      {viewMode === 'input' && (
        <div className="bg-slate-950 rounded-3xl p-5 sm:p-8 border border-slate-800 shadow-2xl space-y-6 text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-sky-500/15 border border-sky-500/30 rounded-xl">
              <History className="w-5 h-5 text-sky-400" />
            </div>
            <h3 className="font-black text-white text-lg tracking-tight">Riwayat Jurnal Kelas</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowReviewModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[11px] font-black rounded-xl border border-sky-500/30 transition-all cursor-pointer"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Review Tabel Jurnal</span>
            </button>
            <button
              onClick={handleExportCustomExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[11px] font-black rounded-xl border border-emerald-500/30 transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Rekap Excel Kotak</span>
            </button>
            <span className="text-[10px] font-bold text-slate-400 bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-800 uppercase tracking-wider">Record Terbaru</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence>
            {absensiKelasList.map((item, idx) => (
              <motion.div 
                key={item.id} 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="p-5 bg-slate-900/75 rounded-2xl border border-slate-800 flex flex-col gap-3 group hover:bg-slate-900 hover:border-sky-500/40 transition-all"
              >
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 bg-slate-950 border border-slate-700 rounded-full text-[10px] font-black text-slate-300 uppercase tracking-widest">{item.tanggal}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-2 py-1 rounded-lg">{item.jamKe.split(' (')[0]}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingId(item.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 rounded-lg transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
                      title="Hapus Jurnal Kelas"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="font-black text-white text-sm">{item.mataPelajaran} <span className="text-slate-400 font-bold ml-1">— {item.kelas}</span></div>
                  <p className="text-xs text-slate-400 font-bold">Guru: {item.guruNama}</p>
                  
                  <div className="pt-2.5 border-t border-slate-800 space-y-2 text-xs text-slate-300 font-medium">
                    <div>
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Materi / Jurnal:</span>
                      <p className="text-slate-200 italic">"{item.materi}"</p>
                    </div>

                    {item.tujuanPembelajaran && (
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Tujuan Pembelajaran:</span>
                        <p className="text-slate-200">{item.tujuanPembelajaran}</p>
                      </div>
                    )}

                    {item.metodePembelajaran && (
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Metode Pembelajaran:</span>
                        <p className="text-slate-200">{item.metodePembelajaran}</p>
                      </div>
                    )}

                    {item.mediaPembelajaran && (
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Media Pembelajaran:</span>
                        <p className="text-slate-200">{item.mediaPembelajaran}</p>
                      </div>
                    )}

                    {item.refleksi && (
                      <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 mt-1">
                        <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider block">Refleksi Guru:</span>
                        <p className="text-slate-200 italic">"{item.refleksi}"</p>
                      </div>
                    )}

                    {item.tindakLanjut && (
                      <div className="p-2.5 bg-sky-500/10 rounded-xl border border-sky-500/20">
                        <span className="text-[10px] font-black uppercase text-sky-400 tracking-wider block">Tindak Lanjut:</span>
                        <p className="text-slate-200">{item.tindakLanjut}</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {absensiKelasList.length === 0 && (
            <div className="col-span-2 py-10 flex flex-col items-center justify-center bg-slate-900/60 rounded-3xl border border-dashed border-slate-700">
              <History className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-xs text-slate-400 font-bold italic uppercase tracking-widest">Belum ada riwayat jurnal kelas</p>
            </div>
          )}
        </div>
      </div>
    )}

    {/* Custom Delete Confirmation Modal */}
    <AnimatePresence>
      {deletingId && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-slate-950 rounded-3xl p-6 max-w-sm w-full border border-slate-800 shadow-2xl space-y-4 text-slate-100"
          >
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 bg-rose-500/15 border border-rose-500/30 rounded-2xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="font-black text-white text-base">Hapus Jurnal Kelas?</h4>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed font-medium">
              Apakah Anda yakin ingin menghapus jurnal kelas ini? Data kehadiran siswa untuk sesi ini juga akan dihapus secara permanen dari sistem dan Google Sheets.
            </p>
            <div className="flex items-center gap-3 justify-end pt-2">
              <button
                onClick={() => setDeletingId(null)}
                className="px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteJurnal(deletingId)}
                className="px-4 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-lg shadow-rose-600/20 transition-all"
              >
                Ya, Hapus Jurnal
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

      {/* Review Jurnal Modal */}
      <AnimatePresence>
        {showReviewModal && (
          <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-950 rounded-3xl p-6 md:p-8 max-w-4xl w-full border border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto custom-scrollbar text-slate-100"
            >
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-5">
                <div className="space-y-1">
                  <h3 className="font-black text-white text-xl tracking-tight flex items-center gap-2">
                    <History className="w-6 h-6 text-sky-400" />
                    Review Tabel Jurnal Kelas
                  </h3>
                  <p className="text-xs text-slate-400 font-semibold">Tinjau seluruh data pembelajaran dan presensi kelas dalam format tabel yang rapi.</p>
                </div>
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-all"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              {/* Table Container */}
              <div className="overflow-x-auto border border-slate-800 rounded-2xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 border-b border-slate-800">
                      <th className="px-4 py-3.5 text-xs font-black text-slate-400 uppercase tracking-wider text-center w-12">No</th>
                      <th className="px-4 py-3.5 text-xs font-black text-slate-400 uppercase tracking-wider">Tanggal</th>
                      <th className="px-4 py-3.5 text-xs font-black text-slate-400 uppercase tracking-wider">Kelas</th>
                      <th className="px-4 py-3.5 text-xs font-black text-slate-400 uppercase tracking-wider">Mata Pelajaran</th>
                      <th className="px-4 py-3.5 text-xs font-black text-slate-400 uppercase tracking-wider">Guru</th>
                      <th className="px-4 py-3.5 text-xs font-black text-slate-400 uppercase tracking-wider">Materi</th>
                      <th className="px-4 py-3.5 text-xs font-black text-slate-400 uppercase tracking-wider text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-xs font-semibold text-slate-200">
                    {absensiKelasList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-slate-500 italic">Belum ada data jurnal kelas.</td>
                      </tr>
                    ) : (
                      absensiKelasList.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-900/70 transition-colors">
                          <td className="px-4 py-3 text-center text-slate-500">{idx + 1}</td>
                          <td className="px-4 py-3 whitespace-nowrap">{item.tanggal}</td>
                          <td className="px-4 py-3"><span className="px-2 py-0.5 bg-sky-500/15 text-sky-300 border border-sky-500/30 rounded-md font-bold">{item.kelas}</span></td>
                          <td className="px-4 py-3 font-bold text-white">{item.mataPelajaran}</td>
                          <td className="px-4 py-3 text-slate-400">{item.guruNama}</td>
                          <td className="px-4 py-3 max-w-[180px] truncate">{item.materi}</td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => setSelectedReviewJurnal(item)}
                                className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 rounded-lg text-[11px] font-black transition-all cursor-pointer"
                              >
                                Detail
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Action */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={handleExportCustomExcel}
                  className="px-5 py-2.5 text-xs font-black text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Ekspor Excel Kotak</span>
                </button>
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="px-5 py-2.5 text-xs font-black text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Selected Review Detail Modal */}
      <AnimatePresence>
        {selectedReviewJurnal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-950 rounded-3xl p-6 md:p-8 max-w-2xl w-full border border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto custom-scrollbar text-slate-100"
            >
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded-lg text-[10px] font-black uppercase tracking-wider">{selectedReviewJurnal.kelas}</span>
                    <span className="px-2.5 py-1 bg-sky-500/15 text-sky-300 border border-sky-500/30 rounded-lg text-[10px] font-black uppercase tracking-wider">{selectedReviewJurnal.jamKe.split(' (')[0]}</span>
                    <span className="text-slate-400 text-xs font-bold">{selectedReviewJurnal.tanggal}</span>
                  </div>
                  <h3 className="font-black text-white text-lg tracking-tight">{selectedReviewJurnal.mataPelajaran}</h3>
                  <p className="text-xs text-slate-400 font-bold flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-slate-400" /> Guru: {selectedReviewJurnal.guruNama}</p>
                </div>
                <button
                  onClick={() => setSelectedReviewJurnal(null)}
                  className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Grid content */}
              <div className="space-y-5">
                {/* 1. Jurnal / Materi */}
                <div className="p-4 bg-slate-900/75 rounded-2xl border border-slate-800">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Materi / Ringkasan Jurnal:</span>
                  <p className="text-slate-200 text-sm font-medium leading-relaxed italic">"{selectedReviewJurnal.materi}"</p>
                </div>

                {/* 2. Tujuan & Metode */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-900/75 rounded-2xl border border-slate-800">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Tujuan Pembelajaran:</span>
                    <p className="text-slate-200 text-xs font-semibold leading-relaxed">{selectedReviewJurnal.tujuanPembelajaran || 'Tidak diisi'}</p>
                  </div>
                  <div className="p-4 bg-slate-900/75 rounded-2xl border border-slate-800">
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Metode Pembelajaran:</span>
                    <p className="text-slate-200 text-xs font-semibold leading-relaxed">{selectedReviewJurnal.metodePembelajaran || 'Tidak diisi'}</p>
                  </div>
                </div>

                {/* 3. Media */}
                <div className="p-4 bg-slate-900/75 rounded-2xl border border-slate-800">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block mb-1">Media Pembelajaran:</span>
                  <p className="text-slate-200 text-xs font-semibold leading-relaxed">{selectedReviewJurnal.mediaPembelajaran || 'Tidak diisi'}</p>
                </div>

                {/* 4. Refleksi & Tindak Lanjut */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-amber-500/10 rounded-2xl border border-amber-500/20">
                    <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider block mb-1">Refleksi Guru:</span>
                    <p className="text-slate-200 text-xs font-semibold leading-relaxed italic">"{selectedReviewJurnal.refleksi || 'Tidak diisi'}"</p>
                  </div>
                  <div className="p-4 bg-sky-500/10 rounded-2xl border border-sky-500/20">
                    <span className="text-[10px] font-black uppercase text-sky-400 tracking-wider block mb-1">Tindak Lanjut:</span>
                    <p className="text-slate-200 text-xs font-semibold leading-relaxed">{selectedReviewJurnal.tindakLanjut || 'Tidak diisi'}</p>
                  </div>
                </div>

                {/* 5. Kehadiran */}
                <div className="p-4 bg-slate-900/75 rounded-2xl border border-slate-800 space-y-3">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Presensi Kehadiran Siswa:</span>
                  <div className="flex flex-wrap gap-3">
                    {(() => {
                      const c: Record<StatusAbsensi, number> = { Hadir: 0, Sakit: 0, Izin: 0, Alpha: 0 };
                      if (selectedReviewJurnal.kehadiranMap) {
                        (Object.values(selectedReviewJurnal.kehadiranMap) as StatusAbsensi[]).forEach(status => {
                          if (c[status] !== undefined) c[status]++;
                        });
                      }
                      return (
                        <>
                          <span className="text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-lg">Hadir: {c.Hadir}</span>
                          <span className="text-xs font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-lg">Sakit: {c.Sakit}</span>
                          <span className="text-xs font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-2.5 py-1 rounded-lg">Izin: {c.Izin}</span>
                          <span className="text-xs font-bold text-rose-300 bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 rounded-lg">Alpha: {c.Alpha}</span>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setSelectedReviewJurnal(null)}
                  className="px-5 py-2.5 text-xs font-black text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all"
                >
                  Tutup Rincian
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    <WorkspaceConfirmModal
      action={workspaceConfirm}
      busy={savingToDrive}
      onClose={() => !savingToDrive && setWorkspaceConfirm(null)}
    />
  </div>
);
};
