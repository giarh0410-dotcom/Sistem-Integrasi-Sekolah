import React, { useState, useRef, useEffect, useMemo } from 'react';
import ExcelJS from 'exceljs';
import { getStudentPhoto } from '../lib/studentPhoto';
import { 
  Users, 
  GraduationCap, 
  UserCheck, 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  X, 
  CheckCircle2,
  FileSpreadsheet,
  Phone,
  Mail,
  MapPin,
  Calendar,
  QrCode,
  CreditCard,
  Download,
  Upload,
  FileText,
  Sparkles,
  FolderDown,
  Camera,
  Image as ImageIcon,
  UploadCloud,
  User,
  Layers,
  School,
  Eye,
  BookOpen,
  Award,
  UserPlus,
  Check,
  Clock,
  BookCheck,
  Home,
  Trophy,
  Activity,
  ShieldAlert,
  DollarSign,
  CheckSquare,
  Square,
  AlertCircle,
  LayoutGrid,
  List,
  RefreshCw,
  ChevronDown,
  FileDown,
  Loader2,
  CopyCheck,
  KeyRound,
  Copy,
  ExternalLink
} from 'lucide-react';
import { Siswa, Guru, Staf, RombelKelas, MataPelajaranItem, ScheduleSlot, SubTab, EkstrakurikulerItem } from '../types/school';
import { INITIAL_ROMBEL, INITIAL_MAPEL, INITIAL_EKSKUL } from '../data/mockData';
import { KartuDigitalModal } from './KartuDigitalModal';
import { SiswaDuplicateModal } from './SiswaDuplicateModal';
import { SiswaCredentialsModal } from './SiswaCredentialsModal';
import { GuruCredentialsModal } from './GuruCredentialsModal';
import { SiswaPhotoDownloadModal } from './SiswaPhotoDownloadModal';
import { SiswaPhotoImportModal } from './SiswaPhotoImportModal';
import { downloadSingleStudentPhoto } from '../utils/photoDownload';
import { exportAllToGoogleSheets } from '../lib/googleDriveSync';
import { getSheetsDbConfig, hasSheetsAppsScriptBridge, hasSheetsOAuthToken } from '../lib/sheetsDatabase';
import {
  FIREBASE_AUTHORIZED_DOMAINS_URL,
  GOOGLE_OAUTH_AUDIENCE_URL,
  googleSignIn,
  isOAuthAccessBlockedError,
  isUnauthorizedDomainError
} from '../lib/firebase';
import { WorkspaceConfirmModal, WorkspaceConfirmAction } from './WorkspaceConfirmModal';
import { exportSiswaToExcel, exportSiswaToCsv, exportSiswaToPdf, exportSiswaCredentialsToExcel } from '../lib/exportSiswa';
import { exportGuruToExcel, exportGuruToCsv, exportGuruToPdf, exportGuruCredentialsToExcel } from '../lib/exportGuru';
import { summarizeSiswaDuplicates } from '../lib/duplicateSiswa';
import { generateSingleSiswaCredential, generateSingleGuruCredential } from '../lib/credentialGenerator';

interface DatabaseViewProps {
  rombelList?: RombelKelas[];
  setRombelList?: React.Dispatch<React.SetStateAction<RombelKelas[]>>;
  siswaList: Siswa[];
  setSiswaList: React.Dispatch<React.SetStateAction<Siswa[]>>;
  guruList: Guru[];
  setGuruList: React.Dispatch<React.SetStateAction<Guru[]>>;
  stafList: Staf[];
  setStafList: React.Dispatch<React.SetStateAction<Staf[]>>;
  mapelList?: MataPelajaranItem[];
  setMapelList?: React.Dispatch<React.SetStateAction<MataPelajaranItem[]>>;
  ekskulList?: EkstrakurikulerItem[];
  setEkskulList?: React.Dispatch<React.SetStateAction<EkstrakurikulerItem[]>>;
  subTab?: SubTab;
  setSubTab?: (subTab: SubTab) => void;
  userGoogleToken?: string;
  userEmail?: string;
  absensiHarian?: any[];
  absensiKelasList?: any[];
  currentRole?: string;
}

const normalizeDateForInput = (d: any): string => {
  if (!d) return '';
  const str = String(d).trim();
  
  // Handle Excel Serial Date (e.g. 41581)
  if (/^\d{4,6}$/.test(str)) {
    const serial = parseInt(str);
    try {
      // Excel serial date to JS Date
      // 25569 is the number of days between 1900-01-01 and 1970-01-01
      const date = new Date(Math.round((serial - 25569) * 86400 * 1000));
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    } catch (e) {
      console.error("Error normalizing excel date", e);
    }
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const p = str.split(/[\/\-]/);
  if (p.length === 3 && p[2].length === 4) return `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}`;
  if (p.length === 3 && p[0].length === 4) return `${p[0]}-${p[1].padStart(2, '0')}-${p[2].padStart(2, '0')}`;
  return str;
};

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  rombelList: propsRombelList,
  setRombelList: setPropsRombelList,
  siswaList,
  setSiswaList,
  guruList,
  setGuruList,
  stafList,
  setStafList,
  mapelList: propsMapelList,
  setMapelList: setPropsMapelList,
  ekskulList: propsEkskulList,
  setEkskulList: setPropsEkskulList,
  subTab: propsSubTab,
  setSubTab: propsSetSubTab,
  userGoogleToken = '',
  userEmail = '',
  absensiHarian = [],
  absensiKelasList = [],
  currentRole = 'admin'
}) => {
  const [localSubTab, setLocalSubTab] = useState<SubTab>('siswa');
  const subTab = propsSubTab || localSubTab;
  const setSubTab = propsSetSubTab || setLocalSubTab;
  const [search, setSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState('Semua');
  const [filterGender, setFilterGender] = useState('Semua');

  // Fallback state for Rombel if props not provided
  const [localRombelList, setLocalRombelList] = useState<RombelKelas[]>(INITIAL_ROMBEL);
  const activeRombelList = propsRombelList || localRombelList;
  const setActiveRombelList = (action: React.SetStateAction<RombelKelas[]>) => {
    if (setPropsRombelList) {
      setPropsRombelList(action);
    } else {
      setLocalRombelList(action);
    }
  };

  // Fallback state for Mata Pelajaran if props not provided
  const [localMapelList, setLocalMapelList] = useState<MataPelajaranItem[]>(INITIAL_MAPEL);
  const activeMapelList = propsMapelList || localMapelList;
  const setActiveMapelList = (action: React.SetStateAction<MataPelajaranItem[]>) => {
    if (setPropsMapelList) {
      setPropsMapelList(action);
    } else {
      setLocalMapelList(action);
    }
  };

  // Fallback state for Ekstrakurikuler if props not provided
  const [localEkskulList, setLocalEkskulList] = useState<EkstrakurikulerItem[]>(INITIAL_EKSKUL);
  const activeEkskulList = propsEkskulList || localEkskulList;
  const setActiveEkskulList = (action: React.SetStateAction<EkstrakurikulerItem[]>) => {
    if (setPropsEkskulList) {
      setPropsEkskulList(action);
    } else {
      setLocalEkskulList(action);
    }
  };

  const [syncingToDrive, setSyncingToDrive] = useState(false);
  const [databaseSpreadsheetUrl, setDatabaseSpreadsheetUrl] = useState<string | null>(() => getSheetsDbConfig().spreadsheetUrl || null);
  const [workspaceConfirm, setWorkspaceConfirm] = useState<WorkspaceConfirmAction | null>(null);
  const [unauthorizedDomainHost, setUnauthorizedDomainHost] = useState<string | null>(null);
  const [oauthBlockedHint, setOauthBlockedHint] = useState<boolean>(false);

  const runSheetsSync = async (overrideToken?: string) => {
    setSyncingToDrive(true);
    try {
      const cfg = getSheetsDbConfig();
      const tokenToUse = overrideToken || userGoogleToken;
      const res = await exportAllToGoogleSheets(
        tokenToUse,
        {
          siswaList,
          guruList,
          stafList,
          rombelList: activeRombelList,
          mapelList: activeMapelList,
          absensiHarian,
          absensiKelasList
        },
        cfg.spreadsheetId || undefined
      );

      if (res.success) {
        if (res.url) {
          setDatabaseSpreadsheetUrl(res.url);
        }
        showToast(res.message, 'success');
      } else {
        showToast(`Sinkronisasi Gagal: ${res.message}`, 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Terjadi kesalahan saat menyinkronkan data ke Google Sheets.', 'error');
    } finally {
      setSyncingToDrive(false);
      setWorkspaceConfirm(null);
    }
  };

  const handleSyncAllToGoogleSheets = () => {
    const cfg = getSheetsDbConfig();
    const hasToken = hasSheetsOAuthToken(userGoogleToken);
    const hasBridge = hasSheetsAppsScriptBridge();

    setWorkspaceConfirm({
      title: 'Sinkronkan Database ke Google Sheets',
      description: !hasToken && !hasBridge
        ? 'Anda perlu menghubungkan akun Google terlebih dahulu sebelum menulis seluruh koleksi data sekolah ke Google Spreadsheet.'
        : 'Operasi ini akan menulis dan memperbarui seluruh koleksi data sekolah serta tab laporan di Google Spreadsheet target.',
      targetLabel: cfg.spreadsheetId
        ? `${cfg.spreadsheetTitle || 'Spreadsheet Terhubung'} (${cfg.spreadsheetId})`
        : 'Buat Spreadsheet Database Baru di Google Drive',
      affectedItems: [
        `Data Siswa (${siswaList.length} data)`,
        `Data Guru (${guruList.length} data) & Staf (${stafList.length} data)`,
        `Rombel (${activeRombelList.length} kelas) & Mata Pelajaran (${activeMapelList.length} mapel)`,
        `Absensi Harian (${absensiHarian.length}) & Jurnal Kelas (${absensiKelasList.length})`,
        'Seluruh koleksi CBT, Keuangan, E-Rapor, dan Pengaturan di _DB_MASTER_STORE'
      ],
      confirmLabel: !hasToken && !hasBridge ? 'Login Google & Sinkronkan' : 'Ya, Sinkronkan Sekarang',
      variant: cfg.spreadsheetId ? 'warning' : 'primary',
      onConfirm: async () => {
        if (!hasToken && !hasBridge) {
          setSyncingToDrive(true);
          try {
            const authRes = await googleSignIn();
            const freshToken = authRes?.accessToken || '';
            if (!freshToken) {
              setOauthBlockedHint(true);
              showToast('Login Google dibatalkan atau diblokir mode Testing (Error 403). Lihat panduan di atas tabel atau gunakan Apps Script Bridge.', 'error');
              setSyncingToDrive(false);
              setWorkspaceConfirm(null);
              return;
            }
            setUnauthorizedDomainHost(null);
            setOauthBlockedHint(false);
            await runSheetsSync(freshToken);
          } catch (err: any) {
            if (isUnauthorizedDomainError(err)) {
              const host = typeof window !== 'undefined' ? window.location.hostname : '';
              setUnauthorizedDomainHost(host || 'domain-ini');
            } else if (isOAuthAccessBlockedError(err)) {
              setOauthBlockedHint(true);
            }
            showToast(err?.message || 'Gagal menghubungkan akun Google.', 'error');
            setSyncingToDrive(false);
            setWorkspaceConfirm(null);
          }
        } else {
          await runSheetsSync();
        }
      }
    });
  };

  // Mapel specific state & filters
  const [filterKategoriMapel, setFilterKategoriMapel] = useState<string>('Semua');
  const [filterHariMapel, setFilterHariMapel] = useState<string>('Semua');

  // Form State for Mata Pelajaran
  const [formMapel, setFormMapel] = useState<Omit<MataPelajaranItem, 'id'>>({
    kodeMapel: 'MP-MAT-01',
    namaMapel: '',
    kategori: 'Wajib Umum',
    tingkatKelas: 'Kelas 7',
    guruPengampuNama: guruList[0]?.nama || 'Drs. Hendra Kusuma, M.Pd.',
    nipGuru: guruList[0]?.nip || '198501152010011002',
    alokasiJamPerMinggu: 4,
    kkm: 75,
    kurikulum: 'Kurikulum Merdeka' as any,
    catatan: '',
    jadwalMengajar: [
      { id: 'js-new-1', hari: 'Senin', jamMulai: '07:30', jamSelesai: '09:00', kelasTarget: 'VIII - Al Biruni', ruangan: 'Ruang R.101 (Gedung A)' }
    ]
  });

  // Temporary state for schedule builder inside MAPEL form
  const [newScheduleHari, setNewScheduleHari] = useState<string>('Senin');
  const [newScheduleKelasTarget, setNewScheduleKelasTarget] = useState<string>('');
  const [newScheduleJamMulai, setNewScheduleJamMulai] = useState<string>('07:30');
  const [newScheduleJamSelesai, setNewScheduleJamSelesai] = useState<string>('09:00');
  const [newScheduleRuangan, setNewScheduleRuangan] = useState<string>('');

  // Rombel / Kelas specific state
  const [filterTingkat, setFilterTingkat] = useState<string>('Semua');
  const [rombelViewMode, setRombelViewMode] = useState<'grid' | 'table'>('grid');
  const [activeRombelDetail, setActiveRombelDetail] = useState<RombelKelas | null>(null);
  const [studentToAssign, setStudentToAssign] = useState<string>('');
  const [detailStudentSearch, setDetailStudentSearch] = useState<string>('');
  const [selectedSiswaIdsForRombel, setSelectedSiswaIdsForRombel] = useState<string[]>([]);
  const [studentSearchInput, setStudentSearchInput] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'warning' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'warning' | 'error' = 'success') => {
    setToastMsg({ text, type });
    const duration = type === 'error' ? 10_000 : 4_000;
    setTimeout(() => {
      setToastMsg(prev => (prev?.text === text ? null : prev));
    }, duration);
  };

  // --- Helper: Robust Student <-> Kelas / Rombel Matching ---
  const normalizeKelasStr = (val?: string) => (val || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const stripTingkatPrefix = (val?: string) => {
    const clean = normalizeKelasStr(val);
    return clean
      .replace(/^(kelas\s*)?(vii|viii|ix|x|xi|xii|7|8|9|10|11|12)\s*[-–—:/|]\s*/i, '')
      .replace(/^(kelas\s*)?(vii|viii|ix|7|8|9)\s+/i, '')
      .trim();
  };

  const extractGradeNumberFromText = (val?: string): string | null => {
    const t = normalizeKelasStr(val);
    if (!t) return null;
    if (/(^|[^a-z])ix([^a-z]|$)/i.test(t) || /(^|\D)9(\D|$)/.test(t)) return '9';
    if (/(^|[^a-z])viii([^a-z]|$)/i.test(t) || /(^|\D)8(\D|$)/.test(t)) return '8';
    if (/(^|[^a-z])vii([^a-z]|$)/i.test(t) || /(^|\D)7(\D|$)/.test(t)) return '7';
    if (/(^|[^a-z])xii([^a-z]|$)/i.test(t) || /(^|\D)12(\D|$)/.test(t)) return '12';
    if (/(^|[^a-z])xi([^a-z]|$)/i.test(t) || /(^|\D)11(\D|$)/.test(t)) return '11';
    if (/(^|[^a-z])x([^a-z]|$)/i.test(t) || /(^|\D)10(\D|$)/.test(t)) return '10';
    return null;
  };

  const inferTingkatKelas = (kelasName?: string, fallbackTingkat?: string): string => {
    const g = extractGradeNumberFromText(fallbackTingkat) || extractGradeNumberFromText(kelasName);
    if (g === '7') return 'Kelas 7';
    if (g === '8') return 'Kelas 8';
    if (g === '9') return 'Kelas 9';
    if (g === '10') return 'Kelas 10';
    if (g === '11') return 'Kelas 11';
    if (g === '12') return 'Kelas 12';
    return 'Kelas 7';
  };

  const isStudentInRombel = (s: Siswa, rombel: RombelKelas): boolean => {
    const rName = normalizeKelasStr(rombel.namaRombel);
    if (!rName) return false;
    const sKelas = normalizeKelasStr(s.kelas);
    const sRombel = normalizeKelasStr(s.rombel);
    if (sKelas === rName || (sRombel && sRombel === rName)) return true;

    // Flexible match when student stores rombel name without grade prefix (e.g. "Ibnu Sina" vs "VII - Ibnu Sina")
    const rSuffix = stripTingkatPrefix(rombel.namaRombel);
    const sKelasSuffix = stripTingkatPrefix(s.kelas);
    const sRombelSuffix = stripTingkatPrefix(s.rombel);
    if (!rSuffix) return false;

    const suffixMatched =
      (sKelas && (sKelas === rSuffix || sKelasSuffix === rSuffix)) ||
      (sRombel && (sRombel === rSuffix || sRombelSuffix === rSuffix));

    if (!suffixMatched) return false;

    const sGrade = extractGradeNumberFromText(s.tingkatKelas) || extractGradeNumberFromText(s.kelas);
    const rGrade = extractGradeNumberFromText(rombel.tingkatKelas) || extractGradeNumberFromText(rombel.namaRombel);
    if (sGrade && rGrade && sGrade !== rGrade) return false;
    return true;
  };

  const getStudentsInRombel = (rombel: RombelKelas): Siswa[] => {
    return siswaList.filter(s => isStudentInRombel(s, rombel));
  };

  const unmatchedStudentClasses = Array.from(
    new Set(
      siswaList
        .map(s => (s.kelas || '').trim())
        .filter(k => k && k.toLowerCase() !== 'belum ada kelas' && k !== '-')
    )
  ).filter(rawKelas => {
    const sampleSiswa = siswaList.find(s => (s.kelas || '').trim() === rawKelas);
    return !activeRombelList.some(r => sampleSiswa ? isStudentInRombel(sampleSiswa, r) : normalizeKelasStr(r.namaRombel) === normalizeKelasStr(rawKelas));
  });

  const handleSyncRombelFromSiswa = () => {
    if (unmatchedStudentClasses.length === 0) {
      showToast('Semua kelas dari Data Siswa sudah tersinkronisasi dengan Data Kelas.', 'success');
      return;
    }
    const defaultTahun = activeRombelList[0]?.tahunAjaran || '2026/2027';
    const defaultSemester = activeRombelList[0]?.semester || 'Ganjil';
    const newRombels: RombelKelas[] = unmatchedStudentClasses.map((kelasName, idx) => {
      const sampleSiswa = siswaList.find(s => (s.kelas || '').trim() === kelasName);
      const countInClass = siswaList.filter(s => (s.kelas || '').trim() === kelasName).length;
      const tingkat = inferTingkatKelas(kelasName, sampleSiswa?.tingkatKelas);
      return {
        id: `rombel-sync-${Date.now()}-${idx}`,
        namaRombel: kelasName,
        tingkatKelas: tingkat,
        jurusanPeminatan: 'Umum',
        waliKelasNama: guruList[idx % Math.max(1, guruList.length)]?.nama || 'Belum Ditentukan',
        ruangan: `Ruang R.${101 + activeRombelList.length + idx}`,
        kurikulum: 'Kurikulum Merdeka',
        tahunAjaran: defaultTahun,
        semester: defaultSemester,
        ketuaKelasNama: '',
        kapasitas: Math.max(32, countInClass + 4),
        catatan: 'Disinkronkan otomatis dari Data Siswa'
      };
    });
    setActiveRombelList(prev => [...prev, ...newRombels]);
    showToast(`Berhasil menambahkan ${newRombels.length} kelas baru dari Data Siswa.`, 'success');
  };

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    activeRombelList.forEach(r => {
      if (r.namaRombel) set.add(r.namaRombel.trim());
    });
    if (set.size === 0) {
      ['VII - Ibnu Khaldun', 'VII - Ibnu Sina', 'VII - Ibnu Al Haytam', 'VIII - Al Kindi', 'VIII - Al Khawarizmi', 'VIII - Al Farabi', 'VIII - Al Biruni', 'IX - Umar bin Khattab', 'IX - Utsman bin Affan'].forEach(k => set.add(k));
    }
    return Array.from(set).sort();
  }, [activeRombelList]);

  const handleBatchChangeClass = (targetKelas: string) => {
    if (!targetKelas) return;
    setSiswaList(prev => prev.map(s => selectedSiswaIds.includes(s.id) ? { ...s, kelas: targetKelas } : s));
    showToast(`Berhasil memindahkan ${selectedSiswaIds.length} siswa terpilih ke kelas ${targetKelas}!`, 'success');
    setSelectedSiswaIds([]);
  };

  const handleDistributeClasses = () => {
    const rombels = activeRombelList.map(r => r.namaRombel).filter(Boolean);
    if (rombels.length === 0) {
      showToast('Belum ada data Rombel / Kelas aktif.', 'warning');
      return;
    }
    if (siswaList.length === 0) {
      showToast('Belum ada data siswa untuk didistribusikan.', 'warning');
      return;
    }
    setWorkspaceConfirm({
      title: 'Distribusi Kelas Siswa Otomatis',
      description: `Distribusikan ulang seluruh ${siswaList.length} siswa secara merata ke dalam ${rombels.length} kelas aktif?`,
      targetLabel: rombels.join(', '),
      confirmLabel: 'Ya, Distribusikan Sekarang',
      variant: 'warning',
      onConfirm: () => {
        setSiswaList(prev => prev.map((s, index) => ({
          ...s,
          kelas: rombels[index % rombels.length],
          rombel: rombels[index % rombels.length]
        })));
        setWorkspaceConfirm(null);
        showToast(`Berhasil mendistribusikan ${siswaList.length} siswa secara merata ke ${rombels.length} kelas!`, 'success');
      }
    });
  };

  const handleExportRombelCsv = () => {
    let csv = 'Nama Kelas / Rombel,Tingkat,Jurusan / Peminatan,Wali Kelas,Ruangan,Kurikulum,Tahun Ajaran,Semester,Ketua Kelas,Total Siswa,Laki-laki,Perempuan,Kapasitas,Catatan,Daftar Nama Siswa\n';
    activeRombelList.forEach(r => {
      const members = getStudentsInRombel(r);
      const countL = members.filter(s => s.jenisKelamin === 'L').length;
      const countP = members.filter(s => s.jenisKelamin === 'P').length;
      const memberNames = members.map(s => s.nama).join('; ');
      csv += `"${(r.namaRombel || '').replace(/"/g, '""')}","${(r.tingkatKelas || '-').replace(/"/g, '""')}","${(r.jurusanPeminatan || 'Umum').replace(/"/g, '""')}","${(r.waliKelasNama || '-').replace(/"/g, '""')}","${(r.ruangan || '-').replace(/"/g, '""')}","${(r.kurikulum || '-').replace(/"/g, '""')}","${(r.tahunAjaran || '-').replace(/"/g, '""')}","${(r.semester || '-').replace(/"/g, '""')}","${(r.ketuaKelasNama || '-').replace(/"/g, '""')}","${members.length}","${countL}","${countP}","${r.kapasitas}","${(r.catatan || '').replace(/"/g, '""')}","${memberNames.replace(/"/g, '""')}"\n`;
    });
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Database_Kelas_Rombel_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Data ${activeRombelList.length} kelas berhasil diekspor ke CSV.`, 'success');
  };

  // Form State for Rombel
  const [formRombel, setFormRombel] = useState<Omit<RombelKelas, 'id'>>({
    namaRombel: '',
    tingkatKelas: 'Kelas 7',
    jurusanPeminatan: 'Umum',
    waliKelasNama: guruList[0]?.nama || '',
    ruangan: 'Ruang R.101',
    kurikulum: 'Kurikulum Merdeka' as any,
    tahunAjaran: '2026/2027',
    semester: 'Ganjil',
    ketuaKelasNama: '',
    kapasitas: 32,
    catatan: ''
  });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalFormError, setModalFormError] = useState<string>('');

  // Student Detail Modal State
  const [selectedSiswaDetail, setSelectedSiswaDetail] = useState<Siswa | null>(null);
  const [detailTab, setDetailTab] = useState<'biodata' | 'akademik' | 'wali'>('biodata');

  // Delete Confirmation State
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<{
    id: string;
    nama: string;
    targetType: 'siswa' | 'guru' | 'staf' | 'rombel' | 'mapel' | 'ekskul';
  } | null>(null);

  // Multi-Selection & Bulk Delete State
  const [selectedSiswaIds, setSelectedSiswaIds] = useState<string[]>([]);
  const [selectedGuruIds, setSelectedGuruIds] = useState<string[]>([]);
  const [selectedStafIds, setSelectedStafIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState<{
    targetType: 'siswa' | 'guru' | 'staf';
    mode: 'selected' | 'all' | 'filtered';
    count: number;
    targetName: string;
  } | null>(null);

  // Unduh Data Siswa Dropdown State
  const [showSiswaExportMenu, setShowSiswaExportMenu] = useState(false);
  const [siswaExportScope, setSiswaExportScope] = useState<'filtered' | 'selected' | 'all'>('all');
  const [isExportingSiswa, setIsExportingSiswa] = useState(false);
  const siswaExportMenuRef = useRef<HTMLDivElement>(null);

  // Unduh Data Guru Dropdown State
  const [showGuruExportMenu, setShowGuruExportMenu] = useState(false);
  const [guruExportScope, setGuruExportScope] = useState<'filtered' | 'selected' | 'all'>('all');
  const [isExportingGuru, setIsExportingGuru] = useState(false);
  const guruExportMenuRef = useRef<HTMLDivElement>(null);

  // Cek Data Ganda Siswa Modal State
  const [showSiswaDuplicateModal, setShowSiswaDuplicateModal] = useState(false);

  // Generate Username & Password Siswa Modal State
  const [showGenerateCredentialsModal, setShowGenerateCredentialsModal] = useState(false);
  const siswaMissingCredentialsCount = useMemo(
    () => siswaList.filter(s => !s.username?.trim() || !s.password?.trim()).length,
    [siswaList]
  );

  // Generate Username & Password Guru Modal State
  const [showGenerateGuruCredentialsModal, setShowGenerateGuruCredentialsModal] = useState(false);
  const guruMissingCredentialsCount = useMemo(
    () => guruList.filter(g => !g.username?.trim() || !g.password?.trim()).length,
    [guruList]
  );

  // Unduh Pasfoto Siswa Modal State
  const [showSiswaPhotoModal, setShowSiswaPhotoModal] = useState(false);
  const [showSiswaPhotoImportModal, setShowSiswaPhotoImportModal] = useState(false);

  const handleApplyImportedStudentPhotos = (photoByStudentId: Map<string, string>) => {
    if (photoByStudentId.size === 0) return;
    setSiswaList(prev =>
      prev.map(s => {
        const nextFoto = photoByStudentId.get(s.id);
        return nextFoto ? { ...s, fotoUrl: nextFoto } : s;
      })
    );
    showToast(`Berhasil mengimpor dan menerapkan pasfoto untuk ${photoByStudentId.size} siswa.`, 'success');
  };

  const handleDownloadSinglePhoto = async (siswa: Siswa) => {
    showToast(`Mengunduh pasfoto ${siswa.nama}...`, 'warning');
    const ok = await downloadSingleStudentPhoto(siswa);
    if (ok) {
      showToast(`Pasfoto ${siswa.nama} berhasil diunduh.`, 'success');
    } else {
      showToast(`Gagal mengunduh pasfoto ${siswa.nama}.`, 'error');
    }
  };

  useEffect(() => {
    if (!showSiswaExportMenu) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (siswaExportMenuRef.current && !siswaExportMenuRef.current.contains(e.target as Node)) {
        setShowSiswaExportMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSiswaExportMenu(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showSiswaExportMenu]);

  useEffect(() => {
    if (!showGuruExportMenu) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (guruExportMenuRef.current && !guruExportMenuRef.current.contains(e.target as Node)) {
        setShowGuruExportMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuruExportMenu(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showGuruExportMenu]);

  // Ekskul specific state & filters
  const [filterKategoriEkskul, setFilterKategoriEkskul] = useState<string>('Semua');
  const [filterHariEkskul, setFilterHariEkskul] = useState<string>('Semua');
  const [filterStatusEkskul, setFilterStatusEkskul] = useState<string>('Semua');

  // Active Ekskul for Member Enrollment Modal
  const [activeEkskulMembersModal, setActiveEkskulMembersModal] = useState<EkstrakurikulerItem | null>(null);
  const [ekskulMemberSearch, setEkskulMemberSearch] = useState<string>('');
  const [ekskulMemberKelasFilter, setEkskulMemberKelasFilter] = useState<string>('Semua');

  const [scheduleError, setScheduleError] = useState<string>('');

  // Form State for Ekstrakurikuler
  const [formEkskul, setFormEkskul] = useState<Omit<EkstrakurikulerItem, 'id'>>({
    kodeEkskul: 'EKS-01',
    namaEkskul: '',
    kategori: 'Olahraga',
    pembinaNama: guruList[0]?.nama || '',
    nipPembina: guruList[0]?.nip || '',
    kontakPembina: guruList[0]?.telepon || '',
    hariLatihan: 'Jumat',
    jamMulai: '15:00',
    jamSelesai: '17:00',
    tempat: 'Lapangan Utama Sekolah',
    tingkatTarget: 'Semua Tingkat (Kelas 7, 8, 9)',
    kuotaMaksimal: 30,
    anggotaSiswaIds: [],
    status: 'Aktif',
    biayaIuran: 0,
    deskripsi: ''
  });

  // Custom Mapel Input State for Guru Form
  const [customMapelInput, setCustomMapelInput] = useState<string>('');
  const [cardModalData, setCardModalData] = useState<{
    type: 'siswa' | 'guru' | 'staf';
    data: Siswa | Guru | Staf;
  } | null>(null);

  // Quick Photo Upload Modal State
  const [quickPhotoData, setQuickPhotoData] = useState<{
    type: 'siswa' | 'guru' | 'staf';
    data: Siswa | Guru | Staf;
  } | null>(null);
  const quickPhotoFileInputRef = useRef<HTMLInputElement>(null);

  // Photo Input Ref for Form Modal
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Preset Sample Pas Foto
  const PRESET_PHOTOS = {
    L: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80'
    ],
    P: [
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80'
    ]
  };

  // Form States for Siswa
  const [formSiswa, setFormSiswa] = useState<Omit<Siswa, 'id'>>({
    nisn: '',
    nis: '',
    nik: '',
    nama: '',
    kelas: 'VIII - Al Biruni',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2008-01-01',
    agama: 'Islam',
    alamat: '',
    alamatLengkap: '',
    namaWali: '',
    teleponWali: '',
    status: 'Aktif',
    golonganDarah: 'O',
    kodeBarcode: '',
    fotoUrl: '',
    email: '',
    asalSekolah: '',
    anakKe: 1,
    jumlahSaudara: 0,
    beratBadan: 0,
    tinggiBadan: 0,
    namaAyah: '',
    namaIbu: '',
    tempatLahirOrtu: '',
    tanggalLahirOrtu: '',
    pendidikanOrtu: '',
    pekerjaanOrtu: '',
    nikOrtu: ''
  });

  // Form States for Guru
  const [formGuru, setFormGuru] = useState<Omit<Guru, 'id'>>({
    nip: '',
    nik: '',
    nama: '',
    gelarDepan: '',
    gelarBelakang: '',
    mataPelajaran: '',
    jabatan: 'Guru Mata Pelajaran',
    email: '',
    telepon: '',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '1985-01-01',
    agama: 'Islam',
    alamatLengkap: '',
    pendidikanTerakhir: 'S1 Pendidikan',
    sertifikasiGuru: true,
    status: 'PNS',
    kodeBarcode: '',
    fotoUrl: '',
    username: '',
    password: ''
  });

  // Form States for Staf
  const [formStaf, setFormStaf] = useState<Omit<Staf, 'id'>>({
    nik: '',
    nama: '',
    bagian: 'Tata Usaha',
    email: '',
    telepon: '',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '1990-01-01',
    agama: 'Islam',
    alamatLengkap: '',
    pendidikanTerakhir: 'D3 / S1',
    status: 'Tetap',
    kodeBarcode: '',
    fotoUrl: '',
    username: '',
    password: ''
  });

  const getCurrentFotoUrl = () => {
    if (subTab === 'siswa') return formSiswa.fotoUrl || '';
    if (subTab === 'guru') return formGuru.fotoUrl || '';
    return formStaf.fotoUrl || '';
  };

  const setCurrentFotoUrl = (url: string) => {
    if (subTab === 'siswa') setFormSiswa(prev => ({ ...prev, fotoUrl: url }));
    else if (subTab === 'guru') setFormGuru(prev => ({ ...prev, fotoUrl: url }));
    else if (subTab === 'staf') setFormStaf(prev => ({ ...prev, fotoUrl: url }));
  };

  const compressImageToBase64 = (file: File, callback: (base64: string) => void) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 400;
        const MAX_HEIGHT = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          callback(canvas.toDataURL('image/jpeg', 0.7));
        } else {
          callback(dataUrl); // Fallback
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('Ukuran foto terlalu besar. Maksimal 5MB.', 'warning');
      return;
    }

    compressImageToBase64(file, (dataUrl) => {
      setCurrentFotoUrl(dataUrl);
    });
  };

  const applyPhotoToPerson = (id: string, type: 'siswa' | 'guru' | 'staf', fotoUrl: string) => {
    if (type === 'siswa') {
      setSiswaList(prev => prev.map(s => s.id === id ? { ...s, fotoUrl } : s));
    } else if (type === 'guru') {
      setGuruList(prev => prev.map(g => g.id === id ? { ...g, fotoUrl } : g));
    } else if (type === 'staf') {
      setStafList(prev => prev.map(st => st.id === id ? { ...st, fotoUrl } : st));
    }
    setQuickPhotoData(null);
  };

  // --- TEMPLATE & IMPORT DATA MASTER STATE & HANDLERS ---
  const [showTemplateHubModal, setShowTemplateHubModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importTargetType, setImportTargetType] = useState<'siswa' | 'guru' | 'staf'>('siswa');

  // Handle Download Template CSV
  const handleDownloadTemplate = (type: 'siswa' | 'guru' | 'staf') => {
    const toCsvLine = (cells: (string | number)[]) =>
      cells.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',') + '\r\n';

    let content = '';
    let filename = '';

    if (type === 'siswa') {
      const headers = [
        'No', 'Nama', 'L/P', 'NISN', 'NIS', 'NIK', 'TempatLahir', 'TanggalLahir', 'Agama',
        'Alamat', 'RT', 'RW', 'Kelurahan', 'Kecamatan', 'Kota', 'Provinsi',
        'NamaAyah', 'TempatLahirAyah', 'TanggalLahirAyah', 'JenjangPendidikanAyah', 'PekerjaanAyah', 'PenghasilanAyah', 'NIKAyah',
        'NamaIbu', 'TempatLahirIbu', 'TanggalLahirIbu', 'JenjangPendidikanIbu', 'PekerjaanIbu', 'PenghasilanIbu', 'NIKIbu',
        'NamaWali', 'TeleponWali', 'Kelas/Rombel', 'AsalSekolah', 'AnakKe', 'JumlahSaudara', 'BeratBadan', 'TinggiBadan'
      ];
      const rows = [
        [
          1, 'Abidzar Hamzi Syarif', 'L', '136085723', '24250001', '3276011110130000', 'Depok', '2013-11-11', 'Islam',
          'Perum Taman Melati Premiere Boulevard', '01', '02', 'Kel. Pengasinan', 'Kec. Sawangan', 'Kota Depok', 'Jawa Barat',
          'Syarif Hermansyah', 'Jakarta', '1961-01-15', 'D3', 'Karyawan Swasta', '10,000,000', '3276010101610000',
          'Anita Kurniawan', 'Bogor', '1984-04-06', 'S1', 'Ibu Rumah Tangga', '', '3276046408840000',
          'Syarif Hermansyah', '081311855987', 'VIII - Al Biruni', 'AI Learning Center / PKBM HIAIMA', 3, 3, 45, 147
        ],
        [
          2, 'Adisty Alfatha', 'P', '26270002', '3179511118', '3276044208130000', 'Bogor', '2013-08-02', 'Islam',
          'Jl. Permata Kp. Pulo', '03', '04', 'Kel. Pasir Putih', 'Kec. Sawangan', 'Kota Depok', 'Jawa Barat',
          'Agi Prayatna', 'Jakarta', '1987-05-26', 'S1', 'Karyawan Swasta', '10,000,000', '3276012605870000',
          'Dewi Dahimahsyah', 'Bogor', '1996-12-06', 'D3', 'Wiraswasta', '5,000,000', '3276014612960000',
          'Agi Prayatna', '087604104652', 'VIII - Al Khawarizmi', 'MIS Attaqwa', 1, 1, 40, 145
        ]
      ];
      content = toCsvLine(headers) + rows.map(toCsvLine).join('');
      filename = 'Template_Data_Peserta_Didik_Al_Fakhir.csv';
    } else if (type === 'guru') {
      const headers = ['NIP', 'NIK', 'Nama', 'GelarDepan', 'GelarBelakang', 'MataPelajaran', 'Jabatan', 'Email', 'Telepon', 'JenisKelamin', 'TempatLahir', 'TanggalLahir', 'Agama', 'Pendidikan', 'Status'];
      const rows = [
        ['198501152010011002', '3171011501850002', 'Ahmad Dahlan', 'Drs.', 'M.Pd.', 'Matematika Tingkat Lanjut', 'Guru Utama', 'ahmad@sekolah.sch.id', '081122334455', 'L', 'Bandung', '1985-01-15', 'Islam', 'S2 Pendidikan', 'PNS'],
        ['198903202015022001', '3171022003890001', 'Dewi Kartika', 'S.Pd.', 'M.Si.', 'Fisika', 'Guru Mata Pelajaran', 'dewi@sekolah.sch.id', '081233445566', 'P', 'Surakarta', '1989-03-20', 'Islam', 'S1 Fisika', 'PNS'],
        ['198305122008011003', '3171031205830003', 'Ustadz H. Abdullah', 'Lc.', 'M.Ag.', "Al-Qur'an & Tahfidz", 'Guru Pembina Tahfidz', 'abdullah@sekolah.sch.id', '081333445577', 'L', 'Yogyakarta', '1983-05-12', 'Islam', 'S2 Tafsir', 'PNS']
      ];
      content = toCsvLine(headers) + rows.map(toCsvLine).join('');
      filename = 'Template_Import_Data_Guru_Lengkap_2026.csv';
    } else {
      const headers = ['NIK', 'Nama', 'Bagian', 'Email', 'Telepon', 'JenisKelamin', 'TempatLahir', 'TanggalLahir', 'Agama', 'Pendidikan', 'Status'];
      const rows = [
        ['3171022002900003', 'Rina Hastuti', 'Tata Usaha & Keuangan', 'rina@sekolah.sch.id', '081299887766', 'P', 'Surakarta', '1990-02-20', 'Islam', 'S1 Akuntansi', 'Tetap'],
        ['3171031505880004', 'Joko Widodo', 'Laboran Komputer', 'joko@sekolah.sch.id', '081388776655', 'L', 'Yogyakarta', '1988-05-15', 'Islam', 'D3 Informatika', 'Kontrak']
      ];
      content = toCsvLine(headers) + rows.map(toCsvLine).join('');
      filename = 'Template_Import_Data_Staf_2026.csv';
    }

    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Template "${filename}" berhasil diunduh.`, 'success');
  };

  // Helper to clean NIK from scientific notation (e.g. 3.27604E+15 or 3,27604E+15) or non-digit characters
  const cleanNik = (val: any): string => {
    if (!val) return '';
    let str = String(val).trim();
    str = str.replace(',', '.');
    if (str.includes('E') || str.includes('e')) {
      const num = Number(str);
      if (!isNaN(num)) return num.toFixed(0);
    }
    return str;
  };

  const handleFixAllNik = () => {
    setSiswaList(prev => prev.map(s => ({
      ...s,
      nik: cleanNik(s.nik),
      nikAyah: cleanNik(s.nikAyah),
      nikIbu: cleanNik(s.nikIbu)
    })));
    showToast('Berhasil memperbaiki seluruh format NIK siswa (menghapus notasi ilmiah/eksponensial Excel).', 'success');
  };

  const handleFixAllDates = () => {
    setSiswaList(prev => prev.map(s => ({
      ...s,
      tanggalLahir: normalizeDateForInput(s.tanggalLahir),
      tanggalLahirAyah: normalizeDateForInput(s.tanggalLahirAyah),
      tanggalLahirIbu: normalizeDateForInput(s.tanggalLahirIbu)
    })));
    setGuruList(prev => prev.map(g => ({
      ...g,
      tanggalLahir: normalizeDateForInput(g.tanggalLahir)
    })));
    setStafList(prev => prev.map(st => ({
      ...st,
      tanggalLahir: normalizeDateForInput(st.tanggalLahir)
    })));
    showToast('Berhasil memperbaiki seluruh format Tanggal Lahir menjadi format YYYY-MM-DD.', 'success');
  };

  // Handle File Import
  const handleTriggerImport = (type: 'siswa' | 'guru' | 'staf') => {
    setImportTargetType(type);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const parseDelimitedRow = (line: string, delimiter: string): string[] => {
    if (delimiter === '\t') {
      return line.split('\t').map(c => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
    }
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const excelCellToString = (val: ExcelJS.CellValue): string => {
    if (val === null || val === undefined) return '';
    if (val instanceof Date) {
      if (isNaN(val.getTime())) return '';
      const y = val.getFullYear();
      const m = String(val.getMonth() + 1).padStart(2, '0');
      const d = String(val.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    if (typeof val === 'object') {
      if ('richText' in val && Array.isArray(val.richText)) {
        return val.richText.map(t => t.text).join('').trim();
      }
      if ('text' in val && typeof val.text === 'string') {
        return val.text.trim();
      }
      if ('result' in val && val.result !== undefined) {
        return excelCellToString(val.result as ExcelJS.CellValue);
      }
      if ('hyperlink' in val && typeof val.hyperlink === 'string') {
        return ('text' in val && val.text ? String(val.text) : val.hyperlink).trim();
      }
    }
    return String(val).trim();
  };

  const importTableRows = (rawRows: string[][]) => {
    if (rawRows.length <= 1) {
      showToast('File kosong atau hanya berisi baris header.', 'warning');
      return;
    }

    // Auto-skip title/banner rows from exported Excel workbooks until real table header
    let headerIndex = 0;
    for (let i = 0; i < Math.min(rawRows.length, 6); i++) {
      const joined = rawRows[i].map(c => c.toLowerCase()).join('|');
      if (
        (joined.includes('nama') && (joined.includes('nisn') || joined.includes('nis') || joined.includes('nip') || joined.includes('nik') || joined.includes('bagian')))
      ) {
        headerIndex = i;
        break;
      }
    }

    const headerRow = rawRows[headerIndex].map(h => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
    const dataRows = rawRows.slice(headerIndex + 1).filter(cols => cols.some(c => c.trim() !== ''));

    if (dataRows.length === 0) {
      showToast('Tidak ada baris data yang ditemukan pada file.', 'warning');
      return;
    }

    const colGetter = (cols: string[], aliases: string[], fallbackIndex: number): string => {
      for (const alias of aliases) {
        const idx = headerRow.findIndex(h => h === alias || h.includes(alias));
        if (idx !== -1 && idx < cols.length) {
          return (cols[idx] || '').trim();
        }
      }
      return (cols[fallbackIndex] || '').trim();
    };

    if (importTargetType === 'siswa') {
      let duplicateCount = 0;
      const validNewItems: Siswa[] = [];

      dataRows.forEach((cols, idx) => {
        const nama = colGetter(cols, ['namalengkapsiswa', 'namalengkap', 'nama'], 1) || `Siswa Impor ${idx + 1}`;
        const jkRaw = colGetter(cols, ['lp', 'jeniskelamin', 'jk'], 2).toUpperCase();
        const jenisKelamin = (jkRaw.startsWith('P') ? 'P' : 'L') as 'L' | 'P';
        const nisn = colGetter(cols, ['nisn'], 3) || `008${Math.floor(1000000 + Math.random() * 9000000)}`;
        const nis = colGetter(cols, ['nis'], 4) || `${1000 + idx}`;
        const nik = cleanNik(colGetter(cols, ['nik'], 5)) || `317100000000000${idx}`;
        const tempatLahir = colGetter(cols, ['tempatlahir'], 6) || 'Depok';
        const tanggalLahir = normalizeDateForInput(colGetter(cols, ['tanggallahir', 'tgllahir'], 7) || '2013-01-01');
        const agama = colGetter(cols, ['agama'], 8) || 'Islam';
        const alamat = colGetter(cols, ['alamatlengkap', 'alamat'], 9) || 'Jl. Sekolah No. 1';
        const rt = colGetter(cols, ['rt'], 10);
        const rw = colGetter(cols, ['rw'], 11);
        const kelurahan = colGetter(cols, ['kelurahan'], 12);
        const kecamatan = colGetter(cols, ['kecamatan'], 13);
        const kota = colGetter(cols, ['kota'], 14);
        const provinsi = colGetter(cols, ['provinsi'], 15);

        const namaAyah = colGetter(cols, ['namaayah'], 16);
        const tempatLahirAyah = colGetter(cols, ['tempatlahirayah'], 17);
        const tanggalLahirAyah = normalizeDateForInput(colGetter(cols, ['tanggallahirayah'], 18));
        const pendidikanAyah = colGetter(cols, ['jenjangpendidikanayah', 'pendidikanayah'], 19);
        const pekerjaanAyah = colGetter(cols, ['pekerjaanayah'], 20);
        const penghasilanAyah = colGetter(cols, ['penghasilanayah'], 21);
        const nikAyah = cleanNik(colGetter(cols, ['nikayah'], 22));

        const namaIbu = colGetter(cols, ['namaibu'], 23);
        const tempatLahirIbu = colGetter(cols, ['tempatlahiribu'], 24);
        const tanggalLahirIbu = normalizeDateForInput(colGetter(cols, ['tanggallahiribu'], 25));
        const pendidikanIbu = colGetter(cols, ['jenjangpendidikanibu', 'pendidikanibu'], 26);
        const pekerjaanIbu = colGetter(cols, ['pekerjaanibu'], 27);
        const penghasilanIbu = colGetter(cols, ['penghasilanibu'], 28);
        const nikIbu = cleanNik(colGetter(cols, ['nikibu'], 29));

        const namaWali = colGetter(cols, ['namawali'], 30) || namaAyah || namaIbu;
        const teleponWali = colGetter(cols, ['teleponwali', 'telpwali', 'hpwali'], 31) || '';
        const kelas = colGetter(cols, ['kelasrombel', 'kelas', 'rombel'], 32) || activeRombelList[0]?.namaRombel || 'VIII - Al Biruni';
        const asalSekolah = colGetter(cols, ['asalsekolah'], 33);
        const anakKeRaw = colGetter(cols, ['anakke'], 34);
        const jmlSaudaraRaw = colGetter(cols, ['jumlahsaudara'], 35);
        const bbRaw = colGetter(cols, ['beratbadan', 'beratkg'], 36);
        const tbRaw = colGetter(cols, ['tinggibadan', 'tinggicm'], 37);

        const anakKe = anakKeRaw ? parseInt(anakKeRaw, 10) || undefined : undefined;
        const jumlahSaudara = jmlSaudaraRaw ? parseInt(jmlSaudaraRaw, 10) || undefined : undefined;
        const beratBadan = bbRaw ? parseInt(bbRaw, 10) || undefined : undefined;
        const tinggiBadan = tbRaw ? parseInt(tbRaw, 10) || undefined : undefined;

        const isDuplicate = siswaList.some(s =>
          (nisn && s.nisn && s.nisn.trim() === nisn.trim()) ||
          (nis && s.nis && s.nis.trim() === nis.trim()) ||
          (nik && s.nik && s.nik.trim() === nik.trim())
        ) || validNewItems.some(s =>
          (nisn && s.nisn && s.nisn.trim() === nisn.trim()) ||
          (nis && s.nis && s.nis.trim() === nis.trim()) ||
          (nik && s.nik && s.nik.trim() === nik.trim())
        );

        const alamatParts = [alamat, rt || rw ? `RT ${rt || '01'}/RW ${rw || '01'}` : '', kelurahan, kecamatan, kota, provinsi].filter(Boolean);

        if (isDuplicate) {
          duplicateCount++;
        } else {
          validNewItems.push({
            id: `sis-imp-${Date.now()}-${idx}`,
            nama,
            jenisKelamin,
            nisn,
            nis,
            nik,
            tempatLahir,
            tanggalLahir,
            agama,
            alamat,
            alamatLengkap: alamatParts.join(', '),
            teleponWali,
            namaAyah,
            tempatLahirAyah,
            tanggalLahirAyah,
            pendidikanAyah,
            pekerjaanAyah,
            penghasilanAyah,
            nikAyah,
            namaIbu,
            tempatLahirIbu,
            tanggalLahirIbu,
            pendidikanIbu,
            pekerjaanIbu,
            penghasilanIbu,
            nikIbu,
            namaWali,
            asalSekolah,
            anakKe,
            jumlahSaudara,
            beratBadan,
            tinggiBadan,
            kelas,
            rombel: kelas,
            status: 'Aktif',
            kodeBarcode: `SIS-${nisn || '008'}`
          });
        }
      });

      if (validNewItems.length > 0) {
        setSiswaList(prev => [...validNewItems, ...prev]);
      }
      showToast(
        `Berhasil mengimpor ${validNewItems.length} data siswa baru.${duplicateCount > 0 ? ` (${duplicateCount} data ganda dilewati)` : ''}`,
        validNewItems.length > 0 ? 'success' : 'warning'
      );
    } else if (importTargetType === 'guru') {
      let duplicateCount = 0;
      const validNewItems: Guru[] = [];

      dataRows.forEach((cols, idx) => {
        const nip = cleanNik(colGetter(cols, ['nip', 'nuptk'], 0)) || `19850101201001100${idx}`;
        const nik = cleanNik(colGetter(cols, ['nik'], 1)) || `31710000000000${idx}`;

        let namaRaw = colGetter(cols, ['namalengkap', 'nama'], 2) || `Guru ${idx + 1}`;
        let gelarDepan = colGetter(cols, ['gelardepan'], 3);
        let gelarBelakang = colGetter(cols, ['gelarbelakang'], 4);

        if (!gelarDepan && !gelarBelakang && namaRaw.includes(',')) {
          const parts = namaRaw.split(',').map(p => p.trim());
          if (parts.length >= 2) {
            namaRaw = parts[0];
            if (namaRaw.startsWith('Dr.') || namaRaw.startsWith('Prof.')) {
              gelarDepan = namaRaw.split(' ')[0];
              namaRaw = namaRaw.split(' ').slice(1).join(' ');
            }
            gelarBelakang = parts.slice(1).join(', ');
          }
        }
        const nama = namaRaw;
        const mataPelajaran = colGetter(cols, ['matapelajaran', 'mapel'], 5) || 'Umum';
        const jabatan = colGetter(cols, ['jabatan'], 6) || 'Guru Mata Pelajaran';
        const email = colGetter(cols, ['email'], 7) || `guru${idx}@sekolah.sch.id`;
        const telepon = colGetter(cols, ['telepon', 'telp', 'hp'], 8) || '08123456789';
        const jkRaw = colGetter(cols, ['jeniskelamin', 'lp', 'jk'], 9).toUpperCase();
        const jenisKelamin = (jkRaw.startsWith('P') ? 'P' : 'L') as 'L' | 'P';
        const tempatLahir = colGetter(cols, ['tempatlahir'], 10) || 'Jakarta';
        const tanggalLahir = normalizeDateForInput(colGetter(cols, ['tanggallahir', 'tgllahir'], 11) || '1985-01-01');
        const agama = colGetter(cols, ['agama'], 12) || 'Islam';
        const pendidikanTerakhir = colGetter(cols, ['pendidikanterakhir', 'pendidikan'], 13) || 'S1 Pendidikan';
        const status = (colGetter(cols, ['status'], 14) as any) || 'PNS';

        const isDuplicate = guruList.some(g =>
          (nip && g.nip && g.nip.trim() === nip.trim()) ||
          (nik && g.nik && g.nik.trim() === nik.trim()) ||
          (email && g.email && g.email.toLowerCase() === email.toLowerCase())
        ) || validNewItems.some(g =>
          (nip && g.nip && g.nip.trim() === nip.trim()) ||
          (nik && g.nik && g.nik.trim() === nik.trim()) ||
          (email && g.email && g.email.toLowerCase() === email.toLowerCase())
        );

        if (isDuplicate) {
          duplicateCount++;
        } else {
          validNewItems.push({
            id: `gur-imp-${Date.now()}-${idx}`,
            nip,
            nik,
            nama,
            gelarDepan,
            gelarBelakang,
            mataPelajaran,
            jabatan,
            email,
            telepon,
            jenisKelamin,
            tempatLahir,
            tanggalLahir,
            agama,
            alamatLengkap: 'Jl. Pendidikan No. 1',
            pendidikanTerakhir,
            sertifikasiGuru: true,
            status,
            kodeBarcode: `GUR-${nip || '1985'}`
          });
        }
      });

      if (validNewItems.length > 0) {
        setGuruList(prev => [...validNewItems, ...prev]);
      }
      showToast(
        `Berhasil mengimpor ${validNewItems.length} data guru baru.${duplicateCount > 0 ? ` (${duplicateCount} data ganda dilewati)` : ''}`,
        validNewItems.length > 0 ? 'success' : 'warning'
      );
    } else {
      let duplicateCount = 0;
      const validNewItems: Staf[] = [];

      dataRows.forEach((cols, idx) => {
        const nik = cleanNik(colGetter(cols, ['nik', 'idstaf'], 0)) || `31710000000000${idx}`;
        const nama = colGetter(cols, ['namalengkap', 'nama'], 1) || `Staf ${idx + 1}`;
        const bagian = colGetter(cols, ['bagian', 'divisi'], 2) || 'Tata Usaha';
        const email = colGetter(cols, ['email'], 3) || `staf${idx}@sekolah.sch.id`;
        const telepon = colGetter(cols, ['telepon', 'telp', 'hp'], 4) || '08123456789';
        const jkRaw = colGetter(cols, ['jeniskelamin', 'lp', 'jk'], 5).toUpperCase();
        const jenisKelamin = (jkRaw.startsWith('P') ? 'P' : 'L') as 'L' | 'P';
        const tempatLahir = colGetter(cols, ['tempatlahir'], 6) || 'Jakarta';
        const tanggalLahir = normalizeDateForInput(colGetter(cols, ['tanggallahir', 'tgllahir'], 7) || '1990-01-01');
        const agama = colGetter(cols, ['agama'], 8) || 'Islam';
        const pendidikanTerakhir = colGetter(cols, ['pendidikanterakhir', 'pendidikan'], 9) || 'S1';
        const status = (colGetter(cols, ['status'], 10) as any) || 'Tetap';

        const isDuplicate = stafList.some(s =>
          (nik && s.nik && s.nik.trim() === nik.trim()) ||
          (email && s.email && s.email.toLowerCase() === email.toLowerCase())
        ) || validNewItems.some(s =>
          (nik && s.nik && s.nik.trim() === nik.trim()) ||
          (email && s.email && s.email.toLowerCase() === email.toLowerCase())
        );

        if (isDuplicate) {
          duplicateCount++;
        } else {
          validNewItems.push({
            id: `stf-imp-${Date.now()}-${idx}`,
            nik,
            nama,
            bagian,
            email,
            telepon,
            jenisKelamin,
            tempatLahir,
            tanggalLahir,
            agama,
            alamatLengkap: 'Jl. Pendidikan No. 1',
            pendidikanTerakhir,
            status,
            kodeBarcode: `STF-${nik || '3171'}`
          });
        }
      });

      if (validNewItems.length > 0) {
        setStafList(prev => [...validNewItems, ...prev]);
      }
      showToast(
        `Berhasil mengimpor ${validNewItems.length} data staf baru.${duplicateCount > 0 ? ` (${duplicateCount} data ganda dilewati)` : ''}`,
        validNewItems.length > 0 ? 'success' : 'warning'
      );
    }
  };

  const handleProcessImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();

    try {
      if (lowerName.endsWith('.xlsx')) {
        const buffer = await file.arrayBuffer();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(buffer);
        const sheet = workbook.worksheets[0];
        if (!sheet) {
          showToast('Sheet Excel tidak ditemukan di dalam file.', 'warning');
          return;
        }
        const rawRows: string[][] = [];
        sheet.eachRow({ includeEmpty: false }, (row) => {
          const vals = row.values as ExcelJS.CellValue[];
          const rowStrings: string[] = [];
          for (let c = 1; c < vals.length; c++) {
            rowStrings.push(excelCellToString(vals[c]));
          }
          if (rowStrings.some(v => v !== '')) {
            rawRows.push(rowStrings);
          }
        });
        importTableRows(rawRows);
        return;
      }

      const text = (await file.text()).replace(/^\uFEFF/, '');
      if (!text.trim()) {
        showToast('File yang dipilih kosong.', 'warning');
        return;
      }

      if (lowerName.endsWith('.json')) {
        const jsonData = JSON.parse(text);
        if (!Array.isArray(jsonData)) {
          showToast('Format JSON harus berupa array data.', 'warning');
          return;
        }
        const normalized = jsonData.map((item: any, idx: number) => ({
          ...item,
          id: item?.id || `${importTargetType}-json-${Date.now()}-${idx}`
        }));
        if (importTargetType === 'siswa') setSiswaList(prev => [...normalized, ...prev]);
        if (importTargetType === 'guru') setGuruList(prev => [...normalized, ...prev]);
        if (importTargetType === 'staf') setStafList(prev => [...normalized, ...prev]);
        showToast(`Berhasil mengimpor ${normalized.length} data ${importTargetType.toUpperCase()} dari JSON.`, 'success');
        return;
      }

      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
      if (lines.length <= 1) {
        showToast('File kosong atau hanya berisi baris header.', 'warning');
        return;
      }
      const firstLine = lines[0] || '';
      const delimiter = firstLine.includes('\t') ? '\t' : (firstLine.includes(';') ? ';' : ',');
      const rawRows = lines.map(line => parseDelimitedRow(line, delimiter));
      importTableRows(rawRows);
    } catch (err) {
      console.error('Import error:', err);
      showToast('Gagal memproses file. Gunakan format .xlsx, .csv, atau .json sesuai template.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Filtered lists
  const normalizedSearch = search.trim().toLowerCase();
  const filteredSiswa = siswaList.filter(s => {
    const matchSearch = !normalizedSearch ||
                        (s.nama || '').toLowerCase().includes(normalizedSearch) || 
                        (s.nis || '').toLowerCase().includes(normalizedSearch) || 
                        (s.nisn || '').toLowerCase().includes(normalizedSearch) ||
                        (s.kelas || '').toLowerCase().includes(normalizedSearch);
    const matchedRombelObj = filterKelas === 'Semua'
      ? null
      : activeRombelList.find(r => r.namaRombel === filterKelas);
    const matchKelas = filterKelas === 'Semua' ||
                       (s.kelas || '') === filterKelas ||
                       (matchedRombelObj ? isStudentInRombel(s, matchedRombelObj) : false);
    const matchGender = filterGender === 'Semua' || s.jenisKelamin === filterGender;
    return matchSearch && matchKelas && matchGender;
  });

  const isSiswaFiltered =
    search.trim() !== '' || filterKelas !== 'Semua' || filterGender !== 'Semua';

  const effectiveSiswaExportScope: 'selected' | 'filtered' | 'all' =
    siswaExportScope === 'selected' && selectedSiswaIds.length > 0
      ? 'selected'
      : siswaExportScope === 'filtered' && isSiswaFiltered
      ? 'filtered'
      : siswaExportScope === 'all'
      ? 'all'
      : selectedSiswaIds.length > 0
      ? 'selected'
      : isSiswaFiltered
      ? 'filtered'
      : 'all';

  const siswaExportTargetList: Siswa[] =
    effectiveSiswaExportScope === 'selected'
      ? siswaList.filter(s => selectedSiswaIds.includes(s.id))
      : effectiveSiswaExportScope === 'filtered'
      ? filteredSiswa
      : siswaList;

  const handleToggleSiswaExportMenu = () => {
    setShowSiswaExportMenu(prev => {
      const next = !prev;
      if (next) {
        if (selectedSiswaIds.length > 0) {
          setSiswaExportScope('selected');
        } else if (isSiswaFiltered) {
          setSiswaExportScope('filtered');
        } else {
          setSiswaExportScope('all');
        }
      }
      return next;
    });
  };

  const handleDownloadSiswa = async (format: 'xlsx' | 'csv' | 'pdf' | 'akun_xlsx') => {
    if (siswaExportTargetList.length === 0) {
      showToast('Tidak ada data siswa yang dapat diunduh.', 'warning');
      return;
    }

    let filterLabel = 'Semua Data Siswa';
    let fileNamePrefix = 'data_siswa';

    if (effectiveSiswaExportScope === 'selected') {
      filterLabel = `${siswaExportTargetList.length} Siswa Terpilih`;
      fileNamePrefix = 'data_siswa_terpilih';
    } else if (effectiveSiswaExportScope === 'filtered') {
      const parts: string[] = [];
      if (filterKelas !== 'Semua') parts.push(`Kelas ${filterKelas}`);
      if (filterGender !== 'Semua') parts.push(filterGender === 'L' ? 'Laki-laki' : 'Perempuan');
      if (search.trim()) parts.push(`Pencarian "${search.trim()}"`);
      filterLabel = parts.length > 0 ? parts.join(' • ') : 'Semua Data Siswa';
      fileNamePrefix = filterKelas !== 'Semua' ? `data_siswa_${filterKelas}` : 'data_siswa_filter';
    }

    setIsExportingSiswa(true);
    try {
      let fileName = '';
      if (format === 'xlsx') {
        fileName = await exportSiswaToExcel(siswaExportTargetList, { filterLabel, fileNamePrefix });
      } else if (format === 'csv') {
        fileName = exportSiswaToCsv(siswaExportTargetList, { filterLabel, fileNamePrefix });
      } else if (format === 'akun_xlsx') {
        fileName = await exportSiswaCredentialsToExcel(siswaExportTargetList, {
          filterLabel,
          fileNamePrefix: fileNamePrefix.replace(/^data_siswa/, 'akun_login_siswa')
        });
      } else {
        fileName = exportSiswaToPdf(siswaExportTargetList, { filterLabel, fileNamePrefix });
      }
      setShowSiswaExportMenu(false);
      showToast(
        `Berhasil mengunduh ${siswaExportTargetList.length} data siswa (${fileName}).`,
        'success'
      );
    } catch (err) {
      console.error('Gagal mengunduh data siswa:', err);
      showToast('Gagal mengunduh data siswa. Silakan coba lagi.', 'error');
    } finally {
      setIsExportingSiswa(false);
    }
  };

  // --- Cek Data Ganda Siswa ---
  const siswaDuplicateSummary = useMemo(
    () => summarizeSiswaDuplicates(siswaList),
    [siswaList]
  );

  const handleDeleteDuplicateStudents = (idsToDelete: string[], toastText: string) => {
    const removeSet = new Set(idsToDelete);
    setSiswaList(prev => prev.filter(s => !removeSet.has(s.id)));
    setSelectedSiswaIds(prev => prev.filter(id => !removeSet.has(id)));
    showToast(toastText, 'success');
  };

  const handleMergeDuplicateGroup = (
    mergedKeep: Siswa,
    idsToRemove: string[],
    toastText: string
  ) => {
    const removeSet = new Set(idsToRemove);
    setSiswaList(prev =>
      prev
        .filter(s => !removeSet.has(s.id))
        .map(s => (s.id === mergedKeep.id ? mergedKeep : s))
    );
    setSelectedSiswaIds(prev => prev.filter(id => !removeSet.has(id)));
    showToast(toastText, 'success');
  };

  const handleBulkAutoCleanDuplicates = (
    updates: Map<string, Siswa>,
    idsToRemove: string[],
    toastText: string
  ) => {
    const removeSet = new Set(idsToRemove);
    setSiswaList(prev =>
      prev
        .filter(s => !removeSet.has(s.id))
        .map(s => updates.get(s.id) || s)
    );
    setSelectedSiswaIds(prev => prev.filter(id => !removeSet.has(id)));
    showToast(toastText, 'success');
  };

  const handleEditStudentFromDuplicate = (s: Siswa) => {
    setEditingId(s.id);
    setFormSiswa({
      ...s,
      tanggalLahir: normalizeDateForInput(s.tanggalLahir),
      email: s.email || '',
      asalSekolah: s.asalSekolah || '',
      anakKe: s.anakKe !== undefined ? s.anakKe : 1,
      jumlahSaudara: s.jumlahSaudara !== undefined ? s.jumlahSaudara : 0,
      beratBadan: s.beratBadan !== undefined ? s.beratBadan : 0,
      tinggiBadan: s.tinggiBadan !== undefined ? s.tinggiBadan : 0,
      namaAyah: s.namaAyah || '',
      namaIbu: s.namaIbu || '',
      tempatLahirOrtu: s.tempatLahirOrtu || '',
      tanggalLahirOrtu: normalizeDateForInput(s.tanggalLahirOrtu || ''),
      pendidikanOrtu: s.pendidikanOrtu || '',
      pekerjaanOrtu: s.pekerjaanOrtu || '',
      nikOrtu: s.nikOrtu || ''
    });
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleSelectDuplicatesInTable = (ids: string[]) => {
    setSelectedSiswaIds(ids);
    showToast(
      `${ids.length} baris siswa ganda ditandai pada tabel utama.`,
      'warning'
    );
  };

  const filteredGuru = guruList.filter(g => 
    (g.nama || '').toLowerCase().includes(normalizedSearch) || 
    (g.nip || '').includes(search) ||
    (g.mataPelajaran || '').toLowerCase().includes(normalizedSearch)
  );

  const isGuruFiltered = search.trim() !== '';

  const effectiveGuruExportScope: 'selected' | 'filtered' | 'all' =
    guruExportScope === 'selected' && selectedGuruIds.length > 0
      ? 'selected'
      : guruExportScope === 'filtered' && isGuruFiltered
      ? 'filtered'
      : guruExportScope === 'all'
      ? 'all'
      : selectedGuruIds.length > 0
      ? 'selected'
      : isGuruFiltered
      ? 'filtered'
      : 'all';

  const guruExportTargetList: Guru[] =
    effectiveGuruExportScope === 'selected'
      ? guruList.filter(g => selectedGuruIds.includes(g.id))
      : effectiveGuruExportScope === 'filtered'
      ? filteredGuru
      : guruList;

  const handleToggleGuruExportMenu = () => {
    setShowGuruExportMenu(prev => {
      const next = !prev;
      if (next) {
        if (selectedGuruIds.length > 0) {
          setGuruExportScope('selected');
        } else if (isGuruFiltered) {
          setGuruExportScope('filtered');
        } else {
          setGuruExportScope('all');
        }
      }
      return next;
    });
  };

  const handleDownloadGuru = async (format: 'xlsx' | 'csv' | 'pdf' | 'akun_xlsx') => {
    if (guruExportTargetList.length === 0) {
      showToast('Tidak ada data guru yang dapat diunduh.', 'warning');
      return;
    }

    let filterLabel = 'Semua Data Guru';
    let fileNamePrefix = 'data_guru';

    if (effectiveGuruExportScope === 'selected') {
      filterLabel = `${guruExportTargetList.length} Guru Terpilih`;
      fileNamePrefix = 'data_guru_terpilih';
    } else if (effectiveGuruExportScope === 'filtered') {
      filterLabel = search.trim() ? `Pencarian "${search.trim()}"` : 'Semua Data Guru';
      fileNamePrefix = 'data_guru_filter';
    }

    setIsExportingGuru(true);
    try {
      let fileName = '';
      if (format === 'xlsx') {
        fileName = await exportGuruToExcel(guruExportTargetList, { filterLabel, fileNamePrefix });
      } else if (format === 'csv') {
        fileName = exportGuruToCsv(guruExportTargetList, { filterLabel, fileNamePrefix });
      } else if (format === 'akun_xlsx') {
        fileName = await exportGuruCredentialsToExcel(guruExportTargetList, {
          filterLabel,
          fileNamePrefix: fileNamePrefix.replace(/^data_guru/, 'akun_login_guru')
        });
      } else {
        fileName = exportGuruToPdf(guruExportTargetList, { filterLabel, fileNamePrefix });
      }
      setShowGuruExportMenu(false);
      showToast(
        `Berhasil mengunduh ${guruExportTargetList.length} data guru (${fileName}).`,
        'success'
      );
    } catch (err) {
      console.error('Gagal mengunduh data guru:', err);
      showToast('Gagal mengunduh data guru. Silakan coba lagi.', 'error');
    } finally {
      setIsExportingGuru(false);
    }
  };

  const filteredStaf = stafList.filter(st => 
    (st.nama || '').toLowerCase().includes(normalizedSearch) || 
    (st.nik || '').includes(search) ||
    (st.bagian || '').toLowerCase().includes(normalizedSearch)
  );

  const filteredRombel = activeRombelList.filter(r => {
    const matchSearch = !normalizedSearch ||
                        (r.namaRombel || '').toLowerCase().includes(normalizedSearch) ||
                        (r.waliKelasNama || '').toLowerCase().includes(normalizedSearch) ||
                        (r.ruangan || '').toLowerCase().includes(normalizedSearch) ||
                        (r.jurusanPeminatan || '').toLowerCase().includes(normalizedSearch) ||
                        (r.ketuaKelasNama && r.ketuaKelasNama.toLowerCase().includes(normalizedSearch));
    const matchTingkat = filterTingkat === 'Semua' || r.tingkatKelas === filterTingkat;
    return matchSearch && matchTingkat;
  });

  const filteredMapel = activeMapelList.filter(m => {
    const matchSearch = (m.namaMapel || '').toLowerCase().includes(normalizedSearch) || 
                        (m.kodeMapel || '').toLowerCase().includes(normalizedSearch) || 
                        (m.guruPengampuNama || '').toLowerCase().includes(normalizedSearch);
    const matchKategori = filterKategoriMapel === 'Semua' || m.kategori === filterKategoriMapel;
    const matchHari = filterHariMapel === 'Semua' || (m.jadwalMengajar || []).some(j => j.hari === filterHariMapel);
    return matchSearch && matchKategori && matchHari;
  });

  const filteredEkskul = activeEkskulList.filter(e => {
    const matchSearch = (e.namaEkskul || '').toLowerCase().includes(normalizedSearch) ||
                        (e.kodeEkskul || '').toLowerCase().includes(normalizedSearch) ||
                        (e.pembinaNama || '').toLowerCase().includes(normalizedSearch) ||
                        (e.tempat || '').toLowerCase().includes(normalizedSearch);
    const matchKategori = filterKategoriEkskul === 'Semua' || e.kategori === filterKategoriEkskul;
    const matchHari = filterHariEkskul === 'Semua' || e.hariLatihan === filterHariEkskul;
    const matchStatus = filterStatusEkskul === 'Semua' || e.status === filterStatusEkskul;
    return matchSearch && matchKategori && matchHari && matchStatus;
  });

  const handleExportEkskulCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let csv = 'Kode Ekskul,Nama Ekstrakurikuler,Kategori,Pembina,NIP Pembina,Kontak,Hari Latihan,Jam Latihan,Tempat,Tingkat Target,Kuota,Jumlah Anggota,Biaya Iuran (Rp),Status,Deskripsi,Daftar Nama Siswa Anggota\n';
    activeEkskulList.forEach(e => {
      const anggotaIds = e.anggotaSiswaIds || [];
      const studentNames = anggotaIds
        .map(sid => siswaList.find(s => s.id === sid)?.nama || sid)
        .join('; ');
      csv += [
        esc(e.kodeEkskul), esc(e.namaEkskul), esc(e.kategori), esc(e.pembinaNama),
        esc(e.nipPembina || '-'), esc(e.kontakPembina || '-'), esc(e.hariLatihan),
        esc(`${e.jamMulai} - ${e.jamSelesai}`), esc(e.tempat), esc(e.tingkatTarget),
        esc(e.kuotaMaksimal), esc(anggotaIds.length), esc(e.biayaIuran),
        esc(e.status), esc(e.deskripsi || ''), esc(studentNames)
      ].join(',') + '\n';
    });
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Database_Kelas_Ekstrakurikuler_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Data ${activeEkskulList.length} ekstrakurikuler berhasil diekspor ke CSV.`, 'success');
  };

  const toggleStudentInEkskul = (ekskulId: string, siswaId: string) => {
    setActiveEkskulList(prev => prev.map(e => {
      if (e.id === ekskulId) {
        const currentIds = e.anggotaSiswaIds || [];
        const exists = currentIds.includes(siswaId);
        const updated = exists 
          ? currentIds.filter(id => id !== siswaId)
          : [...currentIds, siswaId];
        return { ...e, anggotaSiswaIds: updated };
      }
      return e;
    }));
    if (activeEkskulMembersModal && activeEkskulMembersModal.id === ekskulId) {
      setActiveEkskulMembersModal(prev => {
        if (!prev) return null;
        const currentIds = prev.anggotaSiswaIds || [];
        const exists = currentIds.includes(siswaId);
        const updated = exists 
          ? currentIds.filter(id => id !== siswaId)
          : [...currentIds, siswaId];
        return { ...prev, anggotaSiswaIds: updated };
      });
    }
  };

  const handleExportMapelCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let csv = 'Kode Mapel,Nama Mata Pelajaran,Kategori,Tingkat Kelas,Guru Pengampu,NIP,Alokasi JP/Minggu,KKM,Kurikulum,Jadwal & Jam Mengajar\n';
    activeMapelList.forEach(m => {
      const jadwalStr = (m.jadwalMengajar || [])
        .map(j => `${j.hari} ${j.jamMulai}-${j.jamSelesai} (${j.kelasTarget} - ${j.ruangan || '-'})`)
        .join(' | ');
      csv += [
        esc(m.kodeMapel), esc(m.namaMapel), esc(m.kategori), esc(m.tingkatKelas),
        esc(m.guruPengampuNama), esc(m.nipGuru || '-'), esc(m.alokasiJamPerMinggu),
        esc(m.kkm), esc(m.kurikulum), esc(jadwalStr)
      ].join(',') + '\n';
    });
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Database_Mata_Pelajaran_Sekolah_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Data ${activeMapelList.length} mata pelajaran berhasil diekspor ke CSV.`, 'success');
  };

  // Open Modal Add
  const handleOpenAdd = () => {
    setModalMode('add');
    setEditingId(null);
    setModalFormError('');
    if (subTab === 'siswa') {
      const defaultRombel = activeRombelList[0];
      setFormSiswa({
        nisn: '',
        nis: '',
        nik: '',
        nama: '',
        kelas: defaultRombel?.namaRombel || 'VIII - Al Biruni',
        tingkatKelas: defaultRombel?.tingkatKelas || 'Kelas 7',
        rombel: defaultRombel?.namaRombel || '',
        jenisKelamin: 'L',
        tempatLahir: 'Jakarta',
        tanggalLahir: '2008-01-01',
        agama: 'Islam',
        alamat: '',
        alamatLengkap: '',
        namaWali: '',
        teleponWali: '',
        status: 'Aktif',
        golonganDarah: 'O',
        kodeBarcode: '',
        fotoUrl: '',
        email: '',
        username: '',
        password: '',
        asalSekolah: '',
        anakKe: 1,
        jumlahSaudara: 0,
        beratBadan: 0,
        tinggiBadan: 0,
        namaAyah: '',
        namaIbu: '',
        tempatLahirOrtu: '',
        tanggalLahirOrtu: '',
        pendidikanOrtu: '',
        pekerjaanOrtu: '',
        nikOrtu: ''
      });
    } else if (subTab === 'guru') {
      setFormGuru({
        nip: '',
        nik: '',
        nama: '',
        gelarDepan: '',
        gelarBelakang: '',
        mataPelajaran: '',
        jabatan: 'Guru Mata Pelajaran',
        email: '',
        username: '',
        password: '',
        telepon: '',
        jenisKelamin: 'L',
        tempatLahir: 'Jakarta',
        tanggalLahir: '1985-01-01',
        agama: 'Islam',
        alamatLengkap: '',
        pendidikanTerakhir: 'S1 Pendidikan',
        sertifikasiGuru: true,
        status: 'PNS',
        kodeBarcode: '',
        fotoUrl: ''
      });
    } else if (subTab === 'staf') {
      setFormStaf({
        nik: '',
        nama: '',
        bagian: 'Tata Usaha',
        email: '',
        username: '',
        password: '',
        telepon: '',
        jenisKelamin: 'L',
        tempatLahir: 'Jakarta',
        tanggalLahir: '1990-01-01',
        agama: 'Islam',
        alamatLengkap: '',
        pendidikanTerakhir: 'D3 / S1',
        status: 'Tetap',
        kodeBarcode: '',
        fotoUrl: ''
      });
    } else if (subTab === 'rombel') {
      setSelectedSiswaIdsForRombel([]);
      setFormRombel({
        namaRombel: '',
        tingkatKelas: 'Kelas 7',
        jurusanPeminatan: 'MIPA / Umum',
        waliKelasNama: guruList[0]?.nama || 'Drs. Hendra Kusuma, M.Pd.',
        ruangan: 'Ruang R.101 (Gedung A)',
        kurikulum: 'Kurikulum Merdeka' as any,
        tahunAjaran: '2026/2027',
        semester: 'Ganjil',
        ketuaKelasNama: '',
        kapasitas: 36,
        catatan: ''
      });
    } else if (subTab === 'mapel') {
      const defaultGuru = guruList[0];
      setScheduleError('');
      setFormMapel({
        kodeMapel: `MP-${Date.now().toString().slice(-4)}`,
        namaMapel: '',
        kategori: 'Wajib Umum',
        tingkatKelas: 'Semua Tingkat',
        guruPengampuNama: defaultGuru?.nama || '',
        nipGuru: defaultGuru?.nip || '',
        alokasiJamPerMinggu: 4,
        kkm: 75,
        kurikulum: 'Kurikulum Merdeka',
        catatan: '',
        jadwalMengajar: []
      });
    } else if (subTab === 'ekskul') {
      const defaultGuru = guruList[0];
      const newNum = String(activeEkskulList.length + 1).padStart(2, '0');
      setFormEkskul({
        kodeEkskul: `EKS-${newNum}`,
        namaEkskul: '',
        kategori: 'Olahraga',
        pembinaNama: defaultGuru?.nama || '',
        nipPembina: defaultGuru?.nip || '',
        kontakPembina: defaultGuru?.telepon || '',
        hariLatihan: 'Jumat',
        jamMulai: '15:00',
        jamSelesai: '17:00',
        tempat: 'Lapangan Utama / Aula',
        tingkatTarget: 'Semua Tingkat (Kelas 7, 8, 9)',
        kuotaMaksimal: 30,
        anggotaSiswaIds: [],
        status: 'Aktif',
        biayaIuran: 0,
        deskripsi: ''
      });
    }
    setIsModalOpen(true);
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setModalFormError('');
    if (subTab === 'siswa') {
      const trimmedNama = (formSiswa.nama || '').trim();
      if (!trimmedNama) {
        const msg = 'Nama Lengkap Siswa wajib diisi.';
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }

      const trimmedEmail = (formSiswa.email || '').trim();
      if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        const msg = 'Format Email Siswa tidak valid. Kosongkan atau periksa kembali alamat email.';
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }

      const normalizeCodeForCheck = (val?: string) => {
        const clean = (val || '').trim();
        if (!clean || clean === '-' || clean === '--' || /^0+$/.test(clean)) return '';
        return clean;
      };

      const trimmedNisn = (formSiswa.nisn || '').trim();
      const trimmedNis = (formSiswa.nis || '').trim();
      const cleanedNik = cleanNik(formSiswa.nik);

      const nisnKey = normalizeCodeForCheck(trimmedNisn);
      const nisKey = normalizeCodeForCheck(trimmedNis);
      const nikKey = normalizeCodeForCheck(cleanedNik);

      const duplicate = siswaList.find(s => {
        if (editingId && s.id === editingId) return false;
        const matchNisn = nisnKey !== '' && normalizeCodeForCheck(s.nisn) === nisnKey;
        const matchNis = nisKey !== '' && normalizeCodeForCheck(s.nis) === nisKey;
        const matchNik = nikKey !== '' && normalizeCodeForCheck(cleanNik(s.nik)) === nikKey;
        return matchNisn || matchNis || matchNik;
      });

      if (duplicate) {
        const conflictFields: string[] = [];
        if (nisnKey && normalizeCodeForCheck(duplicate.nisn) === nisnKey) conflictFields.push(`NISN "${trimmedNisn}"`);
        if (nisKey && normalizeCodeForCheck(duplicate.nis) === nisKey) conflictFields.push(`NIS "${trimmedNis}"`);
        if (nikKey && normalizeCodeForCheck(cleanNik(duplicate.nik)) === nikKey) conflictFields.push(`NIK "${cleanedNik}"`);
        const msg = `Data ganda: ${conflictFields.join(', ')} sudah terdaftar atas nama "${duplicate.nama}" (Kelas: ${duplicate.kelas || '-'}).`;
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }

      const resolvedAlamat = (formSiswa.alamat || formSiswa.alamatLengkap || '').trim();
      const resolvedKelas = (formSiswa.kelas || '').trim() || 'Belum Ada Kelas';
      const resolvedWali =
        (formSiswa.namaWali || '').trim() ||
        (formSiswa.namaAyah || '').trim() ||
        (formSiswa.namaIbu || '').trim();
      const resolvedTeleponWali =
        (formSiswa.teleponWali || '').trim() ||
        (formSiswa.teleponAyah || '').trim() ||
        (formSiswa.teleponIbu || '').trim();

      const cleanedForm = {
        ...formSiswa,
        nama: trimmedNama,
        nisn: trimmedNisn,
        nis: trimmedNis,
        nik: cleanedNik,
        nikAyah: cleanNik(formSiswa.nikAyah),
        nikIbu: cleanNik(formSiswa.nikIbu),
        email: trimmedEmail,
        username: (formSiswa.username || '').trim(),
        password: (formSiswa.password || '').trim(),
        kelas: resolvedKelas,
        rombel: resolvedKelas === 'Belum Ada Kelas' ? '' : resolvedKelas,
        alamat: resolvedAlamat,
        alamatLengkap: resolvedAlamat,
        namaWali: resolvedWali,
        teleponWali: resolvedTeleponWali,
        status: formSiswa.status || 'Aktif'
      };

      if (modalMode === 'add') {
        const newSiswa: Siswa = { ...cleanedForm, id: `sis-${Date.now()}` };
        setSiswaList(prev => [newSiswa, ...prev]);
        showToast(`Data siswa "${cleanedForm.nama}" berhasil ditambahkan.`, 'success');
      } else if (editingId) {
        setSiswaList(prev => prev.map(s => s.id === editingId ? { ...cleanedForm, id: editingId } : s));
        showToast(`Perubahan data siswa "${cleanedForm.nama}" berhasil disimpan.`, 'success');
      }
      setModalFormError('');
      setIsModalOpen(false);
      return;
    } else if (subTab === 'guru') {
      const trimmedNamaGuru = (formGuru.nama || '').trim();
      if (!trimmedNamaGuru) {
        const msg = 'Nama Lengkap Guru wajib diisi.';
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }
      const cleanedFormGuru = {
        ...formGuru,
        nama: trimmedNamaGuru,
        nip: cleanNik(formGuru.nip),
        nik: cleanNik(formGuru.nik),
        email: (formGuru.email || '').trim(),
        username: (formGuru.username || '').trim(),
        password: (formGuru.password || '').trim(),
      };
      if (modalMode === 'add') {
        const newGuru: Guru = { ...cleanedFormGuru, id: `gur-${Date.now()}` };
        setGuruList(prev => [newGuru, ...prev]);

        // Auto-register mapel to activeMapelList if not already present
        if (newGuru.mataPelajaran) {
          const mapels = newGuru.mataPelajaran.split(',').map(m => m.trim()).filter(Boolean);
          mapels.forEach(mName => {
            const exists = activeMapelList.some(m => (m.namaMapel || '').toLowerCase() === mName.toLowerCase());
            if (!exists) {
              const codePrefix = mName.slice(0, 3).toUpperCase();
              const newMapelEntry: MataPelajaranItem = {
                id: `mapel-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                kodeMapel: `MP-${codePrefix}-${Math.floor(10 + Math.random() * 90)}`,
                namaMapel: mName,
                kategori: 'Wajib Umum',
                tingkatKelas: 'Semua Tingkat',
                guruPengampuNama: newGuru.nama,
                nipGuru: newGuru.nip || '-',
                alokasiJamPerMinggu: 2,
                kkm: 75,
                kurikulum: 'Kurikulum Merdeka',
                catatan: `Mata pelajaran otomatis terhubung dengan guru ${newGuru.nama}`,
                jadwalMengajar: []
              };
              setActiveMapelList(prev => [...prev, newMapelEntry]);
            }
          });
        }
        showToast(`Data guru "${cleanedFormGuru.nama}" berhasil ditambahkan.`, 'success');
      } else if (editingId) {
        const originalGuru = guruList.find(g => g.id === editingId);
        setGuruList(prev => prev.map(g => g.id === editingId ? { ...cleanedFormGuru, id: editingId } : g));

        // Sync teacher name & subjects in activeMapelList
        if (originalGuru && (originalGuru.nama !== cleanedFormGuru.nama || originalGuru.nip !== cleanedFormGuru.nip)) {
          setActiveMapelList(prev => prev.map(m => {
            if (m.guruPengampuNama === originalGuru.nama) {
              return { ...m, guruPengampuNama: cleanedFormGuru.nama, nipGuru: cleanedFormGuru.nip || m.nipGuru };
            }
            return m;
          }));
        }

        // Check for newly added mapels in this teacher's subject list
        if (cleanedFormGuru.mataPelajaran) {
          const mapels = cleanedFormGuru.mataPelajaran.split(',').map(m => m.trim()).filter(Boolean);
          mapels.forEach(mName => {
            const exists = activeMapelList.some(m => (m.namaMapel || '').toLowerCase() === mName.toLowerCase());
            if (!exists) {
              const codePrefix = mName.slice(0, 3).toUpperCase();
              const newMapelEntry: MataPelajaranItem = {
                id: `mapel-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                kodeMapel: `MP-${codePrefix}-${Math.floor(10 + Math.random() * 90)}`,
                namaMapel: mName,
                kategori: 'Wajib Umum',
                tingkatKelas: 'Semua Tingkat',
                guruPengampuNama: cleanedFormGuru.nama,
                nipGuru: cleanedFormGuru.nip || '-',
                alokasiJamPerMinggu: 2,
                kkm: 75,
                kurikulum: 'Kurikulum Merdeka',
                catatan: `Mata pelajaran terhubung dengan guru ${cleanedFormGuru.nama}`,
                jadwalMengajar: []
              };
              setActiveMapelList(prev => [...prev, newMapelEntry]);
            }
          });
        }
        showToast(`Perubahan data guru "${cleanedFormGuru.nama}" berhasil disimpan.`, 'success');
      }
    } else if (subTab === 'staf') {
      const trimmedNamaStaf = (formStaf.nama || '').trim();
      if (!trimmedNamaStaf) {
        const msg = 'Nama Lengkap Staf wajib diisi.';
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }
      const cleanedFormStaf = {
        ...formStaf,
        nama: trimmedNamaStaf,
        nik: cleanNik(formStaf.nik),
        email: (formStaf.email || '').trim(),
        username: (formStaf.username || '').trim(),
        password: (formStaf.password || '').trim(),
      };
      if (modalMode === 'add') {
        const newStaf: Staf = { ...cleanedFormStaf, id: `stf-${Date.now()}` };
        setStafList(prev => [newStaf, ...prev]);
        showToast(`Data staf "${cleanedFormStaf.nama}" berhasil ditambahkan.`, 'success');
      } else if (editingId) {
        setStafList(prev => prev.map(st => st.id === editingId ? { ...cleanedFormStaf, id: editingId } : st));
        showToast(`Perubahan data staf "${cleanedFormStaf.nama}" berhasil disimpan.`, 'success');
      }
    } else if (subTab === 'rombel') {
      const trimmedNama = (formRombel.namaRombel || '').trim();
      if (!trimmedNama) {
        const msg = 'Nama Kelas / Rombel wajib diisi.';
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }
      const duplicateRombel = activeRombelList.find(r =>
        normalizeKelasStr(r.namaRombel) === normalizeKelasStr(trimmedNama) &&
        (modalMode === 'add' || r.id !== editingId)
      );
      if (duplicateRombel) {
        const msg = `Kelas "${trimmedNama}" sudah ada di database.`;
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }

      const cleanedFormRombel = {
        ...formRombel,
        namaRombel: trimmedNama,
        ruangan: (formRombel.ruangan || '').trim() || 'Ruang Kelas',
        jurusanPeminatan: (formRombel.jurusanPeminatan || '').trim() || 'Umum',
        waliKelasNama: (formRombel.waliKelasNama || '').trim() || 'Belum Ditentukan'
      };

      if (modalMode === 'add') {
        const newRombel: RombelKelas = { ...cleanedFormRombel, id: `rombel-${Date.now()}` };
        setActiveRombelList(prev => [newRombel, ...prev]);
        if (selectedSiswaIdsForRombel.length > 0) {
          setSiswaList(prev => prev.map(s => {
            if (selectedSiswaIdsForRombel.includes(s.id)) {
              return { ...s, kelas: newRombel.namaRombel, tingkatKelas: newRombel.tingkatKelas, rombel: newRombel.namaRombel };
            }
            return s;
          }));
        }
        showToast(`Kelas "${newRombel.namaRombel}" berhasil ditambahkan.`, 'success');
      } else if (editingId) {
        const updatedRombel: RombelKelas = { ...cleanedFormRombel, id: editingId };
        const originalRombel = activeRombelList.find(r => r.id === editingId);
        setActiveRombelList(prev => prev.map(r => r.id === editingId ? updatedRombel : r));
        setSiswaList(prev => prev.map(s => {
          if (selectedSiswaIdsForRombel.includes(s.id)) {
            return { ...s, kelas: updatedRombel.namaRombel, tingkatKelas: updatedRombel.tingkatKelas, rombel: updatedRombel.namaRombel };
          }
          if (originalRombel && isStudentInRombel(s, originalRombel)) {
            return { ...s, kelas: 'Belum Ada Kelas', rombel: '' };
          }
          return s;
        }));
        showToast(`Perubahan kelas "${updatedRombel.namaRombel}" berhasil disimpan.`, 'success');
      }
    } else if (subTab === 'mapel') {
      const trimmedMapel = (formMapel.namaMapel || '').trim();
      if (!trimmedMapel) {
        const msg = 'Nama Mata Pelajaran wajib diisi.';
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }
      const cleanedMapel = {
        ...formMapel,
        namaMapel: trimmedMapel,
        kodeMapel: (formMapel.kodeMapel || '').trim() || `MP-${Date.now().toString().slice(-4)}`,
        jadwalMengajar: formMapel.jadwalMengajar || []
      };
      if (modalMode === 'add') {
        const newMapel: MataPelajaranItem = { ...cleanedMapel, id: `mapel-${Date.now()}` };
        setActiveMapelList(prev => [newMapel, ...prev]);
        showToast(`Mata pelajaran "${cleanedMapel.namaMapel}" berhasil ditambahkan.`, 'success');
      } else if (editingId) {
        setActiveMapelList(prev => prev.map(m => m.id === editingId ? { ...cleanedMapel, id: editingId } : m));
        showToast(`Perubahan mata pelajaran "${cleanedMapel.namaMapel}" berhasil disimpan.`, 'success');
      }
    } else if (subTab === 'ekskul') {
      const trimmedEkskul = (formEkskul.namaEkskul || '').trim();
      if (!trimmedEkskul) {
        const msg = 'Nama Ekstrakurikuler wajib diisi.';
        setModalFormError(msg);
        showToast(msg, 'warning');
        return;
      }
      const cleanedEkskul = {
        ...formEkskul,
        namaEkskul: trimmedEkskul,
        kodeEkskul: (formEkskul.kodeEkskul || '').trim() || `EKS-${activeEkskulList.length + 1}`,
        anggotaSiswaIds: formEkskul.anggotaSiswaIds || []
      };
      if (modalMode === 'add') {
        const newEkskul: EkstrakurikulerItem = { ...cleanedEkskul, id: `eks-${Date.now()}` };
        setActiveEkskulList(prev => [newEkskul, ...prev]);
        showToast(`Ekstrakurikuler "${cleanedEkskul.namaEkskul}" berhasil ditambahkan.`, 'success');
      } else if (editingId) {
        setActiveEkskulList(prev => prev.map(e => e.id === editingId ? { ...cleanedEkskul, id: editingId } : e));
        showToast(`Perubahan ekstrakurikuler "${cleanedEkskul.namaEkskul}" berhasil disimpan.`, 'success');
      }
    }
    setIsModalOpen(false);
  };

  // Delete Handlers
  const handleDelete = (id: string, name?: string, type?: 'siswa' | 'guru' | 'staf' | 'rombel' | 'mapel' | 'ekskul') => {
    const currentType = type || (subTab as 'siswa' | 'guru' | 'staf' | 'rombel' | 'mapel' | 'ekskul');
    let itemName = name || '';

    if (!itemName) {
      if (currentType === 'siswa') itemName = siswaList.find(s => s.id === id)?.nama || 'Siswa';
      else if (currentType === 'guru') itemName = guruList.find(g => g.id === id)?.nama || 'Guru';
      else if (currentType === 'staf') itemName = stafList.find(st => st.id === id)?.nama || 'Staf';
      else if (currentType === 'rombel') itemName = activeRombelList.find(r => r.id === id)?.namaRombel || 'Rombel';
      else if (currentType === 'mapel') itemName = activeMapelList.find(m => m.id === id)?.namaMapel || 'Mata Pelajaran';
      else if (currentType === 'ekskul') itemName = activeEkskulList.find(e => e.id === id)?.namaEkskul || 'Kelas Ekstrakurikuler';
    }

    setDeleteConfirmItem({ id, nama: itemName, targetType: currentType });
  };

  const executeDelete = () => {
    if (!deleteConfirmItem) return;

    const { id, nama, targetType } = deleteConfirmItem;

    if (targetType === 'siswa') {
      setSiswaList(prev => prev.filter(s => s.id !== id));
      setSelectedSiswaIds(prev => prev.filter(sid => sid !== id));
      showToast(`Data siswa "${nama}" berhasil dihapus.`, 'success');
    } else if (targetType === 'guru') {
      setGuruList(prev => prev.filter(g => g.id !== id));
      setSelectedGuruIds(prev => prev.filter(gid => gid !== id));
      showToast(`Data guru "${nama}" berhasil dihapus.`, 'success');
    } else if (targetType === 'staf') {
      setStafList(prev => prev.filter(st => st.id !== id));
      setSelectedStafIds(prev => prev.filter(stid => stid !== id));
      showToast(`Data staf "${nama}" berhasil dihapus.`, 'success');
    } else if (targetType === 'rombel') {
      const deletedRombel = activeRombelList.find(r => r.id === id);
      setActiveRombelList(prev => prev.filter(r => r.id !== id));
      if (deletedRombel) {
        setSiswaList(prev => prev.map(s => 
          isStudentInRombel(s, deletedRombel)
            ? { ...s, kelas: 'Belum Ada Kelas', rombel: '' } 
            : s
        ));
        showToast(`Kelas "${deletedRombel.namaRombel}" berhasil dihapus.`, 'success');
      }
    } else if (targetType === 'mapel') {
      setActiveMapelList(prev => prev.filter(m => m.id !== id));
      showToast(`Mata pelajaran "${nama}" berhasil dihapus.`, 'success');
    } else if (targetType === 'ekskul') {
      setActiveEkskulList(prev => prev.filter(e => e.id !== id));
      showToast(`Ekstrakurikuler "${nama}" berhasil dihapus.`, 'success');
    }

    setDeleteConfirmItem(null);
  };

  // Multi-Selection Helpers for Siswa
  const isAllSiswaSelected = filteredSiswa.length > 0 && filteredSiswa.every(s => selectedSiswaIds.includes(s.id));
  const isSomeSiswaSelected = filteredSiswa.some(s => selectedSiswaIds.includes(s.id)) && !isAllSiswaSelected;

  const handleToggleSelectAllSiswa = (checked: boolean) => {
    if (checked) {
      const allFilteredIds = filteredSiswa.map(s => s.id);
      setSelectedSiswaIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
    } else {
      const filteredSet = new Set(filteredSiswa.map(s => s.id));
      setSelectedSiswaIds(prev => prev.filter(id => !filteredSet.has(id)));
    }
  };

  const handleToggleSelectSiswa = (id: string) => {
    setSelectedSiswaIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Multi-Selection Helpers for Guru
  const isAllGuruSelected = filteredGuru.length > 0 && filteredGuru.every(g => selectedGuruIds.includes(g.id));
  const isSomeGuruSelected = filteredGuru.some(g => selectedGuruIds.includes(g.id)) && !isAllGuruSelected;

  const handleToggleSelectAllGuru = (checked: boolean) => {
    if (checked) {
      const allFilteredIds = filteredGuru.map(g => g.id);
      setSelectedGuruIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
    } else {
      const filteredSet = new Set(filteredGuru.map(g => g.id));
      setSelectedGuruIds(prev => prev.filter(id => !filteredSet.has(id)));
    }
  };

  const handleToggleSelectGuru = (id: string) => {
    setSelectedGuruIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Multi-Selection Helpers for Staf
  const isAllStafSelected = filteredStaf.length > 0 && filteredStaf.every(st => selectedStafIds.includes(st.id));
  const isSomeStafSelected = filteredStaf.some(st => selectedStafIds.includes(st.id)) && !isAllStafSelected;

  const handleToggleSelectAllStaf = (checked: boolean) => {
    if (checked) {
      const allFilteredIds = filteredStaf.map(st => st.id);
      setSelectedStafIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
    } else {
      const filteredSet = new Set(filteredStaf.map(st => st.id));
      setSelectedStafIds(prev => prev.filter(id => !filteredSet.has(id)));
    }
  };

  const handleToggleSelectStaf = (id: string) => {
    setSelectedStafIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Bulk Delete Execution
  const executeBulkDelete = () => {
    if (!bulkDeleteModal) return;
    const { targetType, mode } = bulkDeleteModal;

    if (targetType === 'siswa') {
      if (mode === 'all') {
        setSiswaList([]);
        setSelectedSiswaIds([]);
      } else if (mode === 'filtered') {
        const filteredSet = new Set(filteredSiswa.map(s => s.id));
        setSiswaList(prev => prev.filter(s => !filteredSet.has(s.id)));
        setSelectedSiswaIds(prev => prev.filter(id => !filteredSet.has(id)));
      } else {
        const selectedSet = new Set(selectedSiswaIds);
        setSiswaList(prev => prev.filter(s => !selectedSet.has(s.id)));
        setSelectedSiswaIds([]);
      }
    } else if (targetType === 'guru') {
      if (mode === 'all') {
        setGuruList([]);
        setSelectedGuruIds([]);
      } else if (mode === 'filtered') {
        const filteredSet = new Set(filteredGuru.map(g => g.id));
        setGuruList(prev => prev.filter(g => !filteredSet.has(g.id)));
        setSelectedGuruIds(prev => prev.filter(id => !filteredSet.has(id)));
      } else {
        const selectedSet = new Set(selectedGuruIds);
        setGuruList(prev => prev.filter(g => !selectedSet.has(g.id)));
        setSelectedGuruIds([]);
      }
    } else if (targetType === 'staf') {
      if (mode === 'all') {
        setStafList([]);
        setSelectedStafIds([]);
      } else if (mode === 'filtered') {
        const filteredSet = new Set(filteredStaf.map(st => st.id));
        setStafList(prev => prev.filter(st => !filteredSet.has(st.id)));
        setSelectedStafIds(prev => prev.filter(id => !filteredSet.has(id)));
      } else {
        const selectedSet = new Set(selectedStafIds);
        setStafList(prev => prev.filter(st => !selectedSet.has(st.id)));
        setSelectedStafIds([]);
      }
    }

    setBulkDeleteModal(null);
    showToast(`Berhasil menghapus ${bulkDeleteModal.targetName}.`, 'success');
  };

  return (
    <div className="space-y-6 min-w-0 max-w-full">
      {/* Floating Toast Notification (positioned below sticky Header) */}
      {toastMsg && (
        <div
          className={`fixed top-20 right-5 z-[100] max-w-lg px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md flex items-start gap-2.5 text-xs font-bold leading-relaxed animate-in fade-in slide-in-from-top-3 duration-200 ${
            toastMsg.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
              : toastMsg.type === 'warning'
              ? 'bg-amber-950/95 border-amber-500/40 text-amber-200'
              : 'bg-rose-950/95 border-rose-500/40 text-rose-200'
          }`}
        >
          {toastMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          )}
          <span className="flex-1">{toastMsg.text}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-slate-400 hover:text-white p-0.5 rounded shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      
      {/* Top Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#121212] p-4 sm:p-5 rounded-xl border border-slate-800 shadow-sm">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5 flex-wrap">
            <Users className="w-5 h-5 text-blue-400" /> Database Induk Sekolah
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wider flex items-center gap-1.5">
              {subTab === 'siswa' && (
                <>
                  <GraduationCap className="w-3.5 h-3.5 text-blue-400" /> Data Siswa ({siswaList.length})
                </>
              )}
              {subTab === 'guru' && (
                <>
                  <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Data Guru ({guruList.length})
                </>
              )}
              {subTab === 'staf' && (
                <>
                  <Users className="w-3.5 h-3.5 text-blue-400" /> Data Staf ({stafList.length})
                </>
              )}
              {subTab === 'rombel' && (
                <>
                  <Layers className="w-3.5 h-3.5 text-indigo-400" /> Data Kelas ({activeRombelList.length})
                </>
              )}
              {subTab === 'mapel' && (
                <>
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" /> Mata Pelajaran ({activeMapelList.length})
                </>
              )}
              {subTab === 'ekskul' && (
                <>
                  <Trophy className="w-3.5 h-3.5 text-emerald-400" /> Kelas Ekstrakurikuler ({activeEkskulList.length})
                </>
              )}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {subTab === 'ekskul' 
              ? 'Manajemen program, pembina, jadwal latihan, kuota, dan keanggotaan ekstrakurikuler'
              : subTab === 'mapel'
              ? 'Manajemen kurikulum, mata pelajaran, alokasi jam, dan jadwal mengajar guru'
              : subTab === 'rombel'
              ? 'Manajemen data kelas, rombongan belajar, wali kelas, ruangan, kapasitas, dan pembagian siswa'
              : 'Manajemen data master Siswa, Guru, Staf Kependidikan, dan Kelas'}
          </p>
        </div>

        {/* Google Sheets Sync panel */}
        <div className="flex flex-wrap items-center gap-2">
          {databaseSpreadsheetUrl && (
            <a
              href={databaseSpreadsheetUrl}
              target="_blank"
              referrerPolicy="no-referrer"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> Buka Spreadsheet
            </a>
          )}
          <button
            onClick={handleSyncAllToGoogleSheets}
            disabled={syncingToDrive}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/20"
          >
            {syncingToDrive ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
                Sinkronisasi...
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-4 h-4 text-emerald-300" /> Sinkron Google Sheets
              </>
            )}
          </button>
        </div>
      </div>

      {unauthorizedDomainHost && (
        <div className="p-4 bg-rose-950/40 border border-rose-500/40 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-extrabold text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              Domain <code className="px-1.5 py-0.5 rounded bg-rose-900/60 text-white">{unauthorizedDomainHost}</code> Belum Diizinkan di Firebase Auth
            </p>
            <p className="text-[11px] text-rose-200/80 leading-relaxed">
              Tambahkan domain di atas pada menu <strong>Firebase Console &gt; Authentication &gt; Settings &gt; Authorized domains</strong> agar Login Google berfungsi di alamat ini (atau gunakan Jembatan Apps Script / Server Terpusat di menu Pengaturan tanpa login Google).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(unauthorizedDomainHost);
                showToast(`Domain "${unauthorizedDomainHost}" disalin!`, 'success');
              }}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Salin Domain
            </button>
            <a
              href={FIREBASE_AUTHORIZED_DOMAINS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Buka Authorized Domains
            </a>
            <button
              type="button"
              onClick={() => setUnauthorizedDomainHost(null)}
              className="px-2.5 py-2 text-slate-300 hover:text-white rounded-xl text-[11px] font-bold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {oauthBlockedHint && !unauthorizedDomainHost && (
        <div className="p-4 bg-amber-950/35 border border-amber-500/40 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-extrabold text-amber-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              Akses Login Google Dibatasi Mode Testing (Error 403: access_denied)?
            </p>
            <p className="text-[11px] text-amber-200/85 leading-relaxed">
              Jika Google menampilkan <em>"has not completed the Google verification process"</em> saat memakai akun selain pengembang, tambahkan email tersebut ke daftar <strong>Test users</strong> (atau klik <strong>Publish App</strong>) di Google Cloud Console &gt; Audience. Anda juga dapat memakai <strong>Jembatan Apps Script</strong> atau <strong>Server Terpusat</strong> di Pengaturan tanpa login Google.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={GOOGLE_OAUTH_AUDIENCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Tambah Test Users (Google Cloud)
            </a>
            <button
              type="button"
              onClick={() => setOauthBlockedHint(false)}
              className="px-2.5 py-2 text-slate-300 hover:text-white rounded-xl text-[11px] font-bold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Quick Sub-Tab Navigation */}
      <div className="flex flex-wrap items-center gap-2 bg-[#121212] p-2 rounded-xl border border-slate-800 shadow-sm">
        {[
          { id: 'siswa' as SubTab, label: 'Data Siswa', count: siswaList.length, icon: <GraduationCap className="w-3.5 h-3.5" />, activeCls: 'bg-blue-600/15 text-blue-400 border-blue-500/40' },
          { id: 'guru' as SubTab, label: 'Data Guru', count: guruList.length, icon: <UserCheck className="w-3.5 h-3.5" />, activeCls: 'bg-blue-600/15 text-blue-400 border-blue-500/40' },
          { id: 'staf' as SubTab, label: 'Data Staf', count: stafList.length, icon: <Users className="w-3.5 h-3.5" />, activeCls: 'bg-blue-600/15 text-blue-400 border-blue-500/40' },
          { id: 'rombel' as SubTab, label: 'Data Kelas', count: activeRombelList.length, icon: <Layers className="w-3.5 h-3.5" />, activeCls: 'bg-indigo-600/15 text-indigo-400 border-indigo-500/40' },
          { id: 'mapel' as SubTab, label: 'Mata Pelajaran', count: activeMapelList.length, icon: <BookOpen className="w-3.5 h-3.5" />, activeCls: 'bg-amber-600/15 text-amber-400 border-amber-500/40' },
          { id: 'ekskul' as SubTab, label: 'Ekstrakurikuler', count: activeEkskulList.length, icon: <Trophy className="w-3.5 h-3.5" />, activeCls: 'bg-emerald-600/15 text-emerald-400 border-emerald-500/40' }
        ].map(tab => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubTab(tab.id);
                setSearch('');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-all flex items-center gap-2 ${
                active
                  ? `${tab.activeCls} shadow-sm`
                  : 'bg-[#181818] text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-900/90 text-[10px] font-mono text-slate-300">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Hidden File Input for Template Import */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleProcessImportFile} 
        accept=".xls,.xlsx,.csv,.txt,.json" 
        className="hidden" 
      />

      {/* Filter and Action Bar */}
      <div className="relative z-30 flex flex-col gap-3 bg-[#121212] p-4 rounded-xl border border-slate-800 shadow-sm min-w-0">
        {/* Row 1: Search & Filters */}
        <div className="flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center gap-2.5 w-full min-w-0">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <input
              type="text"
              placeholder={
                subTab === 'siswa'
                  ? "Cari nama siswa, NISN, NIS, atau kelas..."
                  : subTab === 'guru'
                  ? "Cari nama guru, NUPTK/NIP, atau mata pelajaran..."
                  : subTab === 'staf'
                  ? "Cari nama staf, NIK, atau bagian..."
                  : subTab === 'rombel' 
                  ? "Cari Rombel, Wali Kelas, Ruangan..." 
                  : subTab === 'mapel'
                  ? "Cari nama mapel, kode, atau guru pengampu..."
                  : "Cari ekskul, pembina, hari, atau tempat latihan..."
              }
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:ring-1 focus:ring-blue-500 focus:border-blue-500/60 focus:outline-none transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                title="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Class & Gender Filter for Siswa */}
          {subTab === 'siswa' && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 flex-1 sm:flex-none min-w-0">
                <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <select
                  value={filterKelas}
                  onChange={e => setFilterKelas(e.target.value)}
                  className="w-full sm:w-auto min-w-0 bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="Semua">Semua Kelas / Rombel</option>
                  {Array.from(
                    new Set([
                      ...activeRombelList.map(r => r.namaRombel),
                      ...unmatchedStudentClasses
                    ])
                  ).map(k => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 flex-1 sm:flex-none min-w-0">
                <select
                  value={filterGender}
                  onChange={e => setFilterGender(e.target.value)}
                  className="w-full sm:w-auto min-w-0 bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="Semua">Semua L/P</option>
                  <option value="L">L - Laki-laki</option>
                  <option value="P">P - Perempuan</option>
                </select>
              </div>
            </div>
          )}

          {/* Tingkat Filter & View Toggle for Rombel / Kelas */}
          {subTab === 'rombel' && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <select
                  value={filterTingkat}
                  onChange={e => setFilterTingkat(e.target.value)}
                  className="w-full sm:w-auto bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="Semua">Semua Tingkat</option>
                  <option value="Kelas 7">Kelas 7</option>
                  <option value="Kelas 8">Kelas 8</option>
                  <option value="Kelas 9">Kelas 9</option>
                </select>
              </div>

              <div className="flex items-center bg-[#181818] border border-slate-800 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setRombelViewMode('grid')}
                  title="Tampilan Kartu"
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all ${
                    rombelViewMode === 'grid'
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Kartu
                </button>
                <button
                  type="button"
                  onClick={() => setRombelViewMode('table')}
                  title="Tampilan Tabel"
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all ${
                    rombelViewMode === 'table'
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> Tabel
                </button>
              </div>
            </div>
          )}

          {/* Kategori & Hari Filter for Mapel */}
          {subTab === 'mapel' && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select
                value={filterKategoriMapel}
                onChange={e => setFilterKategoriMapel(e.target.value)}
                className="bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-amber-500 focus:outline-none"
              >
                <option value="Semua">Semua Kategori Mapel</option>
                <option value="Wajib Umum">Wajib Umum</option>
                <option value="Peminatan MIPA">Peminatan MIPA</option>
                <option value="Peminatan IPS">Peminatan IPS</option>
                <option value="Muatan Lokal">Muatan Lokal</option>
                <option value="Informatika & Teknologi">Informatika & Teknologi</option>
                <option value="Pilihan">Pilihan</option>
                <option value="Vokasional">Vokasional</option>
              </select>

              <select
                value={filterHariMapel}
                onChange={e => setFilterHariMapel(e.target.value)}
                className="bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-amber-500 focus:outline-none"
              >
                <option value="Semua">Semua Hari Mengajar</option>
                <option value="Senin">Senin</option>
                <option value="Selasa">Selasa</option>
                <option value="Rabu">Rabu</option>
                <option value="Kamis">Kamis</option>
                <option value="Jumat">Jumat</option>
                <option value="Sabtu">Sabtu</option>
              </select>
            </div>
          )}

          {/* Kategori, Hari, & Status Filter for Ekskul */}
          {subTab === 'ekskul' && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <select
                  value={filterKategoriEkskul}
                  onChange={e => setFilterKategoriEkskul(e.target.value)}
                  className="bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="Semua">Semua Kategori</option>
                  <option value="Olahraga">Olahraga</option>
                  <option value="Seni & Budaya">Seni & Budaya</option>
                  <option value="Keagamaan">Keagamaan</option>
                  <option value="Sains & Teknologi">Sains & Teknologi</option>
                  <option value="Kepanduan & Bela Negara">Kepanduan & Bela Negara</option>
                  <option value="Bahasa & Komunikasi">Bahasa & Komunikasi</option>
                </select>
              </div>

              <select
                value={filterHariEkskul}
                onChange={e => setFilterHariEkskul(e.target.value)}
                className="bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="Semua">Semua Hari Latihan</option>
                <option value="Senin">Senin</option>
                <option value="Selasa">Selasa</option>
                <option value="Rabu">Rabu</option>
                <option value="Kamis">Kamis</option>
                <option value="Jumat">Jumat</option>
                <option value="Sabtu">Sabtu</option>
                <option value="Minggu">Minggu</option>
              </select>

              <select
                value={filterStatusEkskul}
                onChange={e => setFilterStatusEkskul(e.target.value)}
                className="bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="Semua">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
          )}
        </div>

        {/* Row 2: Result Summary & Action Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <span>
              {subTab === 'siswa' && (
                <>Menampilkan <strong className="text-slate-200">{filteredSiswa.length}</strong> dari <strong className="text-slate-200">{siswaList.length}</strong> siswa</>
              )}
              {subTab === 'guru' && (
                <>Menampilkan <strong className="text-slate-200">{filteredGuru.length}</strong> dari <strong className="text-slate-200">{guruList.length}</strong> guru</>
              )}
              {subTab === 'staf' && (
                <>Menampilkan <strong className="text-slate-200">{filteredStaf.length}</strong> dari <strong className="text-slate-200">{stafList.length}</strong> staf</>
              )}
              {subTab === 'rombel' && (
                <>Menampilkan <strong className="text-slate-200">{filteredRombel.length}</strong> dari <strong className="text-slate-200">{activeRombelList.length}</strong> rombel</>
              )}
              {subTab === 'mapel' && (
                <>Menampilkan <strong className="text-slate-200">{filteredMapel.length}</strong> dari <strong className="text-slate-200">{activeMapelList.length}</strong> mata pelajaran</>
              )}
              {subTab === 'ekskul' && (
                <>Menampilkan <strong className="text-slate-200">{filteredEkskul.length}</strong> dari <strong className="text-slate-200">{activeEkskulList.length}</strong> ekstrakurikuler</>
              )}
            </span>

            {((search.trim() !== '') ||
              (subTab === 'siswa' && (filterKelas !== 'Semua' || filterGender !== 'Semua')) ||
              (subTab === 'rombel' && filterTingkat !== 'Semua') ||
              (subTab === 'mapel' && (filterKategoriMapel !== 'Semua' || filterHariMapel !== 'Semua')) ||
              (subTab === 'ekskul' && (filterKategoriEkskul !== 'Semua' || filterHariEkskul !== 'Semua' || filterStatusEkskul !== 'Semua'))) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  if (subTab === 'siswa') {
                    setFilterKelas('Semua');
                    setFilterGender('Semua');
                  } else if (subTab === 'rombel') {
                    setFilterTingkat('Semua');
                  } else if (subTab === 'mapel') {
                    setFilterKategoriMapel('Semua');
                    setFilterHariMapel('Semua');
                  } else if (subTab === 'ekskul') {
                    setFilterKategoriEkskul('Semua');
                    setFilterHariEkskul('Semua');
                    setFilterStatusEkskul('Semua');
                  }
                }}
                className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 font-semibold transition-colors flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Reset Filter
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-start sm:justify-end">
            {subTab === 'rombel' && (
              <>
                <button
                  type="button"
                  onClick={handleSyncRombelFromSiswa}
                  className="px-3 py-2 bg-[#181818] hover:bg-indigo-950/60 text-indigo-300 border border-indigo-500/30 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                  title="Deteksi & tambahkan kelas otomatis dari Data Siswa"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
                  Sinkron dari Siswa
                  {unmatchedStudentClasses.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-indigo-500 text-white text-[10px] font-black leading-none">
                      +{unmatchedStudentClasses.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleExportRombelCsv}
                  className="px-3 py-2 bg-[#181818] hover:bg-slate-800 text-indigo-300 border border-indigo-500/30 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                  title="Ekspor Database Kelas ke CSV"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-400" /> Ekspor Kelas CSV
                </button>
              </>
            )}

            {subTab === 'mapel' && (
              <button
                onClick={handleExportMapelCsv}
                className="px-3 py-2 bg-[#181818] hover:bg-slate-800 text-amber-300 border border-amber-500/30 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                title="Ekspor Database Mata Pelajaran ke CSV"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" /> Ekspor Mapel CSV
              </button>
            )}

            {subTab === 'ekskul' && (
              <button
                onClick={handleExportEkskulCsv}
                className="px-3 py-2 bg-[#181818] hover:bg-slate-800 text-emerald-300 border border-emerald-500/30 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                title="Ekspor Database Ekstrakurikuler ke CSV"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" /> Ekspor Ekskul CSV
              </button>
            )}

            {subTab !== 'rombel' && subTab !== 'mapel' && subTab !== 'ekskul' && (
              <>
                {subTab === 'siswa' && (
                  <button
                    type="button"
                    onClick={() => setShowSiswaDuplicateModal(true)}
                    className={`px-3 py-2 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap border ${
                      siswaDuplicateSummary.totalGroups > 0
                        ? 'bg-amber-950/80 hover:bg-amber-900/90 text-amber-200 border-amber-500/45'
                        : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border-slate-700'
                    }`}
                    title="Pindai dan bersihkan data siswa ganda berdasarkan NISN, NIS, NIK, atau Nama"
                  >
                    <CopyCheck
                      className={`w-3.5 h-3.5 ${
                        siswaDuplicateSummary.totalGroups > 0
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    />
                    <span>Cek Data Ganda</span>
                    {siswaDuplicateSummary.totalGroups > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black leading-none">
                        {siswaDuplicateSummary.totalGroups}
                      </span>
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-emerald-400" title="Tidak ada data ganda" />
                    )}
                  </button>
                )}

                {subTab === 'siswa' && (
                  <button
                    type="button"
                    onClick={handleDistributeClasses}
                    className="px-3 py-2 bg-purple-950/80 hover:bg-purple-900/90 text-purple-200 border border-purple-500/40 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                    title="Distribusikan siswa secara merata ke seluruh rombel kelas"
                  >
                    <Users className="w-3.5 h-3.5 text-purple-400" />
                    <span>Distribusi Kelas</span>
                  </button>
                )}

                {subTab === 'siswa' && (
                  <button
                    type="button"
                    onClick={() => setShowGenerateCredentialsModal(true)}
                    className="px-3 py-2 bg-amber-950/80 hover:bg-amber-900/90 text-amber-200 border border-amber-500/45 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                    title="Generate username dan password login siswa & CBT secara otomatis"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    <span>Generate Akun</span>
                    {siswaMissingCredentialsCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black leading-none">
                        {siswaMissingCredentialsCount}
                      </span>
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-emerald-400" title="Semua siswa memiliki akun lengkap" />
                    )}
                  </button>
                )}

                {subTab === 'siswa' && (
                  <div className="relative" ref={siswaExportMenuRef}>
                    <button
                      type="button"
                      onClick={handleToggleSiswaExportMenu}
                      disabled={isExportingSiswa || siswaList.length === 0}
                      className="px-3 py-2 bg-cyan-950/80 hover:bg-cyan-900/90 disabled:opacity-50 disabled:cursor-not-allowed text-cyan-200 border border-cyan-500/40 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                      title="Unduh Data Siswa ke Excel, PDF, atau CSV"
                    >
                      {isExportingSiswa ? (
                        <Loader2 className="w-3.5 h-3.5 text-cyan-300 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-cyan-300" />
                      )}
                      <span>
                        Unduh Data
                        {selectedSiswaIds.length > 0 ? ` (${selectedSiswaIds.length})` : ''}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-cyan-300 transition-transform ${
                          showSiswaExportMenu ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {showSiswaExportMenu && (
                      <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 bg-[#141923] border border-slate-700/90 rounded-xl shadow-2xl p-2.5 z-50 text-left">
                        <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-800 mb-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                            Unduh Data Siswa
                          </span>
                          <span className="text-[11px] font-bold text-cyan-300 bg-cyan-950/80 border border-cyan-700/50 px-2 py-0.5 rounded-md">
                            {siswaExportTargetList.length} siswa
                          </span>
                        </div>

                        {(selectedSiswaIds.length > 0 || isSiswaFiltered) && (
                          <div className="mb-2.5 px-1">
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                              Cakupan Data
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {selectedSiswaIds.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setSiswaExportScope('selected')}
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                    effectiveSiswaExportScope === 'selected'
                                      ? 'bg-cyan-600/25 text-cyan-200 border-cyan-500/50'
                                      : 'bg-slate-800/70 text-slate-400 border-slate-700 hover:text-slate-200'
                                  }`}
                                >
                                  Terpilih ({selectedSiswaIds.length})
                                </button>
                              )}
                              {isSiswaFiltered && (
                                <button
                                  type="button"
                                  onClick={() => setSiswaExportScope('filtered')}
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                    effectiveSiswaExportScope === 'filtered'
                                      ? 'bg-cyan-600/25 text-cyan-200 border-cyan-500/50'
                                      : 'bg-slate-800/70 text-slate-400 border-slate-700 hover:text-slate-200'
                                  }`}
                                >
                                  Sesuai Filter ({filteredSiswa.length})
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSiswaExportScope('all')}
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                  effectiveSiswaExportScope === 'all'
                                    ? 'bg-cyan-600/25 text-cyan-200 border-cyan-500/50'
                                    : 'bg-slate-800/70 text-slate-400 border-slate-700 hover:text-slate-200'
                                }`}
                              >
                                Semua ({siswaList.length})
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <button
                            type="button"
                            disabled={isExportingSiswa || siswaExportTargetList.length === 0}
                            onClick={() => handleDownloadSiswa('xlsx')}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-emerald-950/60 border border-transparent hover:border-emerald-700/40 transition-all text-left disabled:opacity-50"
                          >
                            <div className="w-8 h-8 rounded-lg bg-emerald-950/90 border border-emerald-700/50 flex items-center justify-center shrink-0">
                              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Unduh Excel (.xlsx)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Data lengkap + Sheet Rekap per Kelas
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={isExportingSiswa || siswaExportTargetList.length === 0}
                            onClick={() => handleDownloadSiswa('pdf')}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-rose-950/60 border border-transparent hover:border-rose-700/40 transition-all text-left disabled:opacity-50"
                          >
                            <div className="w-8 h-8 rounded-lg bg-rose-950/90 border border-rose-700/50 flex items-center justify-center shrink-0">
                              <FileDown className="w-4 h-4 text-rose-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Unduh PDF (A4)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Tabel A4 Landscape rapi siap cetak
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={isExportingSiswa || siswaExportTargetList.length === 0}
                            onClick={() => handleDownloadSiswa('csv')}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-sky-950/60 border border-transparent hover:border-sky-700/40 transition-all text-left disabled:opacity-50"
                          >
                            <div className="w-8 h-8 rounded-lg bg-sky-950/90 border border-sky-700/50 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4 text-sky-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Unduh CSV (.csv)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Format teks UTF-8 untuk spreadsheet
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={isExportingSiswa || siswaExportTargetList.length === 0}
                            onClick={() => handleDownloadSiswa('akun_xlsx')}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-amber-950/60 border border-transparent hover:border-amber-700/40 transition-all text-left disabled:opacity-50"
                          >
                            <div className="w-8 h-8 rounded-lg bg-amber-950/90 border border-amber-700/50 flex items-center justify-center shrink-0">
                              <KeyRound className="w-4 h-4 text-amber-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Daftar Akun Login (.xlsx)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Username &amp; Password untuk Login / CBT
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShowSiswaExportMenu(false);
                              setShowSiswaPhotoModal(true);
                            }}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-emerald-950/60 border border-transparent hover:border-emerald-700/40 transition-all text-left"
                          >
                            <div className="w-8 h-8 rounded-lg bg-emerald-950/90 border border-emerald-700/50 flex items-center justify-center shrink-0">
                              <Camera className="w-4 h-4 text-emerald-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Unduh Pasfoto (.zip)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Arsip ZIP foto siswa siap cetak
                              </div>
                            </div>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {subTab === 'siswa' && (
                  <button
                    type="button"
                    onClick={() => setShowSiswaPhotoModal(true)}
                    className="px-3 py-2 bg-emerald-950/80 hover:bg-emerald-900/90 text-emerald-200 border border-emerald-500/40 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
                    title="Unduh foto siswa dalam format file ZIP (Per Siswa / Per Kelas / Seluruh Siswa)"
                  >
                    <Camera className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      Unduh Foto
                      {selectedSiswaIds.length > 0 ? ` (${selectedSiswaIds.length})` : ''}
                    </span>
                  </button>
                )}

                {subTab === 'siswa' && (
                  <button
                    type="button"
                    onClick={() => setShowSiswaPhotoImportModal(true)}
                    className="px-3 py-2 bg-cyan-950/80 hover:bg-cyan-900/90 text-cyan-200 border border-cyan-500/40 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
                    title="Unduh template import foto & unggah pasfoto siswa secara massal (ZIP, Banyak Foto, Excel/CSV)"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Import Foto</span>
                  </button>
                )}

                {subTab === 'guru' && (
                  <button
                    type="button"
                    onClick={() => setShowGenerateGuruCredentialsModal(true)}
                    className="px-3 py-2 bg-amber-950/80 hover:bg-amber-900/90 text-amber-200 border border-amber-500/45 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
                    title="Generate username dan password akun login guru secara otomatis"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    <span>Generate Akun</span>
                    {guruMissingCredentialsCount > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black leading-none">
                        {guruMissingCredentialsCount}
                      </span>
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-emerald-400" title="Semua guru memiliki akun lengkap" />
                    )}
                  </button>
                )}

                {subTab === 'guru' && (
                  <div className="relative" ref={guruExportMenuRef}>
                    <button
                      type="button"
                      onClick={handleToggleGuruExportMenu}
                      disabled={isExportingGuru || guruList.length === 0}
                      className="px-3 py-2 bg-cyan-950/80 hover:bg-cyan-900/90 disabled:opacity-50 disabled:cursor-not-allowed text-cyan-200 border border-cyan-500/40 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer"
                      title="Unduh Data Guru ke Excel, PDF, atau CSV"
                    >
                      {isExportingGuru ? (
                        <Loader2 className="w-3.5 h-3.5 text-cyan-300 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-cyan-300" />
                      )}
                      <span>
                        Unduh Data
                        {selectedGuruIds.length > 0 ? ` (${selectedGuruIds.length})` : ''}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-cyan-300 transition-transform ${
                          showGuruExportMenu ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {showGuruExportMenu && (
                      <div className="absolute left-0 mt-2 w-72 bg-[#141923] border border-slate-700/90 rounded-xl shadow-2xl p-2.5 z-50 text-left">
                        <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-800 mb-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                            Unduh Data Guru
                          </span>
                          <span className="text-[11px] font-bold text-cyan-300 bg-cyan-950/80 border border-cyan-700/50 px-2 py-0.5 rounded-md">
                            {guruExportTargetList.length} guru
                          </span>
                        </div>

                        {(selectedGuruIds.length > 0 || isGuruFiltered) && (
                          <div className="mb-2.5 px-1">
                            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-1.5">
                              Cakupan Data
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {selectedGuruIds.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setGuruExportScope('selected')}
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                    effectiveGuruExportScope === 'selected'
                                      ? 'bg-cyan-600/25 text-cyan-200 border-cyan-500/50'
                                      : 'bg-slate-800/70 text-slate-400 border-slate-700 hover:text-slate-200'
                                  }`}
                                >
                                  Terpilih ({selectedGuruIds.length})
                                </button>
                              )}
                              {isGuruFiltered && (
                                <button
                                  type="button"
                                  onClick={() => setGuruExportScope('filtered')}
                                  className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                    effectiveGuruExportScope === 'filtered'
                                      ? 'bg-cyan-600/25 text-cyan-200 border-cyan-500/50'
                                      : 'bg-slate-800/70 text-slate-400 border-slate-700 hover:text-slate-200'
                                  }`}
                                >
                                  Sesuai Filter ({filteredGuru.length})
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setGuruExportScope('all')}
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                  effectiveGuruExportScope === 'all'
                                    ? 'bg-cyan-600/25 text-cyan-200 border-cyan-500/50'
                                    : 'bg-slate-800/70 text-slate-400 border-slate-700 hover:text-slate-200'
                                }`}
                              >
                                Semua ({guruList.length})
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <button
                            type="button"
                            disabled={isExportingGuru || guruExportTargetList.length === 0}
                            onClick={() => handleDownloadGuru('xlsx')}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-emerald-950/60 border border-transparent hover:border-emerald-700/40 transition-all text-left disabled:opacity-50"
                          >
                            <div className="w-8 h-8 rounded-lg bg-emerald-950/90 border border-emerald-700/50 flex items-center justify-center shrink-0">
                              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Unduh Excel (.xlsx)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Data lengkap + Sheet Rekap Status Guru
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={isExportingGuru || guruExportTargetList.length === 0}
                            onClick={() => handleDownloadGuru('pdf')}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-rose-950/60 border border-transparent hover:border-rose-700/40 transition-all text-left disabled:opacity-50"
                          >
                            <div className="w-8 h-8 rounded-lg bg-rose-950/90 border border-rose-700/50 flex items-center justify-center shrink-0">
                              <FileDown className="w-4 h-4 text-rose-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Unduh PDF (A4)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Tabel A4 Landscape rapi siap cetak
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={isExportingGuru || guruExportTargetList.length === 0}
                            onClick={() => handleDownloadGuru('csv')}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-sky-950/60 border border-transparent hover:border-sky-700/40 transition-all text-left disabled:opacity-50"
                          >
                            <div className="w-8 h-8 rounded-lg bg-sky-950/90 border border-sky-700/50 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4 text-sky-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Unduh CSV (.csv)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Format teks UTF-8 untuk spreadsheet
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            disabled={isExportingGuru || guruExportTargetList.length === 0}
                            onClick={() => handleDownloadGuru('akun_xlsx')}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-amber-950/60 border border-transparent hover:border-amber-700/40 transition-all text-left disabled:opacity-50"
                          >
                            <div className="w-8 h-8 rounded-lg bg-amber-950/90 border border-amber-700/50 flex items-center justify-center shrink-0">
                              <KeyRound className="w-4 h-4 text-amber-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-100">Daftar Akun Login (.xlsx)</div>
                              <div className="text-[10px] text-slate-400 truncate">
                                Email, Username &amp; Password Guru
                              </div>
                            </div>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={() => handleDownloadTemplate(subTab as 'siswa' | 'guru' | 'staf')}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                  title={`Unduh Template CSV Data ${subTab.toUpperCase()}`}
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" /> Template CSV
                </button>

                <button
                  onClick={() => handleTriggerImport(subTab as 'siswa' | 'guru' | 'staf')}
                  className="px-3 py-2 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/50 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                  title={`Import File Template ke Database ${subTab.toUpperCase()}`}
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-400" /> Import File
                </button>

                <button
                  onClick={() => setShowTemplateHubModal(true)}
                  className="px-3 py-2 bg-purple-950/80 hover:bg-purple-900 text-purple-300 border border-purple-700/50 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                >
                  <FolderDown className="w-3.5 h-3.5 text-purple-400" /> Pusat Template
                </button>

                <button
                  onClick={() => {
                    if (subTab === 'siswa') {
                      if (selectedSiswaIds.length > 0) {
                        setBulkDeleteModal({
                          targetType: 'siswa',
                          mode: 'selected',
                          count: selectedSiswaIds.length,
                          targetName: `${selectedSiswaIds.length} Siswa Terpilih`
                        });
                      } else {
                        setBulkDeleteModal({
                          targetType: 'siswa',
                          mode: 'all',
                          count: siswaList.length,
                          targetName: `Semua Data Siswa (${siswaList.length} Siswa)`
                        });
                      }
                    } else if (subTab === 'guru') {
                      if (selectedGuruIds.length > 0) {
                        setBulkDeleteModal({
                          targetType: 'guru',
                          mode: 'selected',
                          count: selectedGuruIds.length,
                          targetName: `${selectedGuruIds.length} Guru Terpilih`
                        });
                      } else {
                        setBulkDeleteModal({
                          targetType: 'guru',
                          mode: 'all',
                          count: guruList.length,
                          targetName: `Semua Data Guru (${guruList.length} Guru)`
                        });
                      }
                    } else if (subTab === 'staf') {
                      if (selectedStafIds.length > 0) {
                        setBulkDeleteModal({
                          targetType: 'staf',
                          mode: 'selected',
                          count: selectedStafIds.length,
                          targetName: `${selectedStafIds.length} Staf Terpilih`
                        });
                      } else {
                        setBulkDeleteModal({
                          targetType: 'staf',
                          mode: 'all',
                          count: stafList.length,
                          targetName: `Semua Data Staf (${stafList.length} Staf)`
                        });
                      }
                    }
                  }}
                  className="px-3 py-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                  title={
                    subTab === 'siswa' && selectedSiswaIds.length > 0
                      ? `Hapus ${selectedSiswaIds.length} Siswa Terpilih`
                      : `Pilih & Hapus Semua Data ${subTab.toUpperCase()}`
                  }
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  {subTab === 'siswa' && selectedSiswaIds.length > 0
                    ? `Hapus Terpilih (${selectedSiswaIds.length})`
                    : subTab === 'guru' && selectedGuruIds.length > 0
                    ? `Hapus Terpilih (${selectedGuruIds.length})`
                    : subTab === 'staf' && selectedStafIds.length > 0
                    ? `Hapus Terpilih (${selectedStafIds.length})`
                    : 'Hapus Semua'}
                </button>
              </>
            )}

            <button
              onClick={handleOpenAdd}
              className={`px-3.5 py-2 font-semibold rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap ${
                subTab === 'rombel' 
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white ring-1 ring-indigo-400/50' 
                  : subTab === 'mapel'
                  ? 'bg-amber-600 hover:bg-amber-500 text-white ring-1 ring-amber-400/50'
                  : subTab === 'ekskul'
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white ring-1 ring-emerald-400/50'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              <Plus className="w-4 h-4" />
              Tambah {subTab === 'siswa' ? 'Siswa' : subTab === 'guru' ? 'Guru' : subTab === 'staf' ? 'Staf' : subTab === 'mapel' ? 'Mata Pelajaran' : subTab === 'ekskul' ? 'Ekskul' : 'Kelas'} Baru
            </button>
          </div>
        </div>
      </div>

      {/* STATS OVERVIEW FOR ACTIVE SUBTAB */}
      {subTab === 'siswa' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-blue-500/30 transition-all">
            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20 shadow-inner">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Siswa Terdaftar</p>
              <p className="text-xl font-black text-white mt-0.5">
                {siswaList.length} <span className="text-[10px] font-normal text-slate-400">Siswa</span>
              </p>
              <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-400">
                <span className="text-green-400 font-bold flex items-center">
                  {siswaList.filter(s => s.status === 'Aktif').length}
                </span>
                <span>Aktif</span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">{siswaList.filter(s => s.status === 'Alumni').length} Alumni</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSubTab('rombel');
              setSearch('');
            }}
            className="text-left bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-indigo-500/50 hover:bg-indigo-950/10 transition-all cursor-pointer group"
          >
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20 shadow-inner group-hover:bg-indigo-500/20 transition-colors">
              <Layers className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Rombongan Belajar</p>
              <p className="text-xl font-black text-white mt-0.5">
                {activeRombelList.length} <span className="text-[10px] font-normal text-slate-400">Kelas / Rombel</span>
              </p>
              <p className="text-[10px] text-indigo-300 mt-1 truncate group-hover:text-indigo-200">
                Kelola Data Kelas & Wali Kelas →
              </p>
            </div>
          </button>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-emerald-500/30 transition-all">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shadow-inner">
              <Users className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Keseimbangan Gender</p>
              <p className="text-base font-black text-white mt-0.5 flex items-center justify-between">
                <span>{siswaList.filter(s => s.jenisKelamin === 'L').length} L <span className="text-[10px] font-normal text-slate-500">vs</span> {siswaList.filter(s => s.jenisKelamin === 'P').length} P</span>
              </p>
              <div className="w-full bg-slate-900 h-1.5 rounded-full mt-2 overflow-hidden flex border border-slate-800/80">
                <div 
                  className="bg-blue-500 h-full transition-all" 
                  style={{ width: `${(siswaList.filter(s => s.jenisKelamin === 'L').length / (siswaList.length || 1)) * 100}%` }} 
                />
                <div 
                  className="bg-rose-500 h-full transition-all" 
                  style={{ width: `${(siswaList.filter(s => s.jenisKelamin === 'P').length / (siswaList.length || 1)) * 100}%` }} 
                />
              </div>
            </div>
          </div>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-purple-500/30 transition-all">
            <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20 shadow-inner">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Persentase Keaktifan</p>
              <p className="text-xl font-black text-white mt-0.5">
                {siswaList.length ? Math.round((siswaList.filter(s => s.status === 'Aktif').length / siswaList.length) * 100) : 0}% <span className="text-[10px] font-normal text-slate-400">Aktif</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                {siswaList.filter(s => s.status === 'Pindah').length} Siswa Pindah / Mutasi Keluar
              </p>
            </div>
          </div>
        </div>
      )}

      {subTab === 'guru' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-purple-500/30 transition-all">
            <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Tenaga Pendidik</p>
              <p className="text-xl font-black text-white mt-0.5">
                {guruList.length} <span className="text-[10px] font-normal text-slate-400">Guru</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                PNS: {guruList.filter(g => g.status === 'PNS').length} | GTT/GTY: {guruList.filter(g => g.status !== 'PNS').length}
              </p>
            </div>
          </div>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-amber-500/30 transition-all">
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Kualifikasi S2/S3</p>
              <p className="text-xl font-black text-white mt-0.5">
                {guruList.filter(g => g.pendidikanTerakhir?.includes('S2') || g.pendidikanTerakhir?.includes('S3')).length} <span className="text-[10px] font-normal text-slate-400">Guru</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                Sarjana (S1): {guruList.filter(g => g.pendidikanTerakhir?.includes('S1')).length} Guru
              </p>
            </div>
          </div>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-emerald-500/30 transition-all">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Sertifikasi Guru</p>
              <p className="text-xl font-black text-white mt-0.5">
                {guruList.filter(g => g.sertifikasiGuru).length} <span className="text-[10px] font-normal text-slate-400">Guru</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                Proses/Belum: {guruList.filter(g => !g.sertifikasiGuru).length} Guru
              </p>
            </div>
          </div>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-indigo-500/30 transition-all">
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bidang Pengajaran</p>
              <p className="text-xl font-black text-white mt-0.5">
                {new Set(guruList.map(g => g.mataPelajaran)).size} <span className="text-[10px] font-normal text-slate-400">Bidang</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                {activeMapelList.length} Mata Pelajaran aktif
              </p>
            </div>
          </div>
        </div>
      )}

      {subTab === 'staf' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-pink-500/30 transition-all">
            <div className="p-3 bg-pink-500/10 text-pink-400 rounded-xl border border-pink-500/20">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Kependidikan</p>
              <p className="text-xl font-black text-white mt-0.5">
                {stafList.length} <span className="text-[10px] font-normal text-slate-400">Staf</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                Tetap: {stafList.filter(s => s.status === 'Tetap').length} | Kontrak: {stafList.filter(s => s.status !== 'Tetap').length}
              </p>
            </div>
          </div>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-indigo-500/30 transition-all">
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Divisi & Bidang Kerja</p>
              <p className="text-xl font-black text-white mt-0.5">
                {new Set(stafList.map(s => s.bagian)).size} <span className="text-[10px] font-normal text-slate-400">Bagian</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                TU, Keuangan, Perpustakaan, IT
              </p>
            </div>
          </div>
        </div>
      )}

      {subTab === 'ekskul' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-emerald-500/30 transition-all">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shadow-inner">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Ekstrakurikuler</p>
              <p className="text-xl font-black text-white mt-0.5">
                {activeEkskulList.length} <span className="text-[10px] font-normal text-slate-400">Klub</span>
              </p>
              <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-400">
                <span className="text-emerald-400 font-bold">
                  {activeEkskulList.filter(e => e.status === 'Aktif').length}
                </span>
                <span>Aktif</span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">{activeEkskulList.filter(e => e.status === 'Nonaktif').length} Nonaktif</span>
              </div>
            </div>
          </div>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-blue-500/30 transition-all">
            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20 shadow-inner">
              <Users className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Siswa Terdaftar</p>
              <p className="text-xl font-black text-white mt-0.5">
                {activeEkskulList.reduce((acc, curr) => acc + (curr.anggotaSiswaIds ? curr.anggotaSiswaIds.length : 0), 0)} <span className="text-[10px] font-normal text-slate-400">Pendaftaran</span>
              </p>
              <p className="text-[10px] text-blue-300 mt-1 truncate">
                Partisipasi minat & bakat siswa
              </p>
            </div>
          </div>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-amber-500/30 transition-all">
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20 shadow-inner">
              <Award className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Kategori Bidang</p>
              <p className="text-xl font-black text-white mt-0.5">
                {new Set(activeEkskulList.map(e => e.kategori)).size} <span className="text-[10px] font-normal text-slate-400">Bidang</span>
              </p>
              <p className="text-[10px] text-amber-300 mt-1 truncate">
                Olahraga, Seni, Sains, Kepanduan
              </p>
            </div>
          </div>

          <div className="bg-[#121212] p-4 rounded-xl border border-slate-800 flex items-center gap-3 shadow-md hover:border-purple-500/30 transition-all">
            <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20 shadow-inner">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Guru Pembina</p>
              <p className="text-xl font-black text-white mt-0.5">
                {new Set(activeEkskulList.map(e => e.pembinaNama)).size} <span className="text-[10px] font-normal text-slate-400">Pembina</span>
              </p>
              <p className="text-[10px] text-purple-300 mt-1 truncate">
                Pendampingan intensif & prestasi
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MULTI-SELECT ACTIVE ACTION BANNER */}
      {subTab === 'siswa' && selectedSiswaIds.length > 0 && (
        <div className="bg-gradient-to-r from-blue-950/90 via-slate-900 to-rose-950/60 p-3.5 px-4 rounded-xl border border-blue-500/40 flex flex-wrap items-center justify-between gap-3 shadow-xl animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-black text-sm shadow-inner">
              {selectedSiswaIds.length}
            </div>
            <div>
              <p className="text-xs font-black text-white flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-blue-400" />
                <span>{selectedSiswaIds.length} Siswa Terpilih</span>
              </p>
              <p className="text-[11px] text-slate-400">
                {selectedSiswaIds.length === siswaList.length 
                  ? 'Seluruh data siswa dalam database telah dipilih.' 
                  : `Dari ${filteredSiswa.length} data yang tampil (${siswaList.length} total siswa terdaftar).`}
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {selectedSiswaIds.length < filteredSiswa.length ? (
              <button
                type="button"
                onClick={() => handleToggleSelectAllSiswa(true)}
                className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
              >
                <CheckSquare className="w-3.5 h-3.5" /> Pilih Semua Yang Tampil ({filteredSiswa.length})
              </button>
            ) : selectedSiswaIds.length < siswaList.length ? (
              <button
                type="button"
                onClick={() => setSelectedSiswaIds(siswaList.map(s => s.id))}
                className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Pilih Seluruh Siswa Database ({siswaList.length})
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setSelectedSiswaIds([])}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 border border-slate-700"
            >
              <X className="w-3.5 h-3.5" /> Batalkan Pilihan
            </button>

            <div className="flex items-center gap-1.5">
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    handleBatchChangeClass(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="px-3 py-1.5 bg-blue-900/60 border border-blue-500/60 text-white rounded-lg text-xs font-bold focus:outline-none focus:border-blue-400 cursor-pointer"
                defaultValue=""
              >
                <option value="" disabled>Pindah Kelas ({selectedSiswaIds.length})...</option>
                {classOptions.map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowGenerateCredentialsModal(true)}
              className="px-3 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/45 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" /> Generate Akun ({selectedSiswaIds.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setBulkDeleteModal({
                  targetType: 'siswa',
                  mode: 'selected',
                  count: selectedSiswaIds.length,
                  targetName: `${selectedSiswaIds.length} Siswa Terpilih`
                });
              }}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-black transition-all shadow-lg shadow-rose-600/25 flex items-center gap-1.5 border border-rose-500/40"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hapus Terpilih ({selectedSiswaIds.length})
            </button>
          </div>
        </div>
      )}

      {/* MULTI-SELECT ACTIVE ACTION BANNER (GURU) */}
      {subTab === 'guru' && selectedGuruIds.length > 0 && (
        <div className="bg-gradient-to-r from-purple-950/90 via-slate-900 to-amber-950/60 p-3.5 px-4 rounded-xl border border-purple-500/40 flex flex-wrap items-center justify-between gap-3 shadow-xl animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 font-black text-sm shadow-inner">
              {selectedGuruIds.length}
            </div>
            <div>
              <p className="text-xs font-black text-white flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-purple-400" />
                <span>{selectedGuruIds.length} Guru Terpilih</span>
              </p>
              <p className="text-[11px] text-slate-400">
                {selectedGuruIds.length === guruList.length
                  ? 'Seluruh data guru dalam database telah dipilih.'
                  : `Dari ${filteredGuru.length} data yang tampil (${guruList.length} total guru terdaftar).`}
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {selectedGuruIds.length < filteredGuru.length ? (
              <button
                type="button"
                onClick={() => handleToggleSelectAllGuru(true)}
                className="px-3 py-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
              >
                <CheckSquare className="w-3.5 h-3.5" /> Pilih Semua Yang Tampil ({filteredGuru.length})
              </button>
            ) : selectedGuruIds.length < guruList.length ? (
              <button
                type="button"
                onClick={() => setSelectedGuruIds(guruList.map(g => g.id))}
                className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Pilih Seluruh Guru Database ({guruList.length})
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setSelectedGuruIds([])}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 border border-slate-700"
            >
              <X className="w-3.5 h-3.5" /> Batalkan Pilihan
            </button>

            <button
              type="button"
              onClick={() => setShowGenerateGuruCredentialsModal(true)}
              className="px-3 py-1.5 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/45 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" /> Generate Akun ({selectedGuruIds.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setBulkDeleteModal({
                  targetType: 'guru',
                  mode: 'selected',
                  count: selectedGuruIds.length,
                  targetName: `${selectedGuruIds.length} Guru Terpilih`
                });
              }}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-black transition-all shadow-lg shadow-rose-600/25 flex items-center gap-1.5 border border-rose-500/40"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hapus Terpilih ({selectedGuruIds.length})
            </button>
          </div>
        </div>
      )}

      {/* TABLE DATA LIST */}
      <div className="bg-[#121212] rounded-xl border border-slate-800 shadow-sm overflow-hidden">
        
        {subTab === 'siswa' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#181818] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-3 py-3 w-10 text-center">
                    <input 
                      type="checkbox" 
                      checked={isAllSiswaSelected} 
                      ref={el => { if (el) el.indeterminate = isSomeSiswaSelected; }} 
                      onChange={(e) => handleToggleSelectAllSiswa(e.target.checked)} 
                      title={isAllSiswaSelected ? "Batalkan pilihan semua" : "Pilih semua data siswa"}
                      className="w-4 h-4 rounded border-slate-700 bg-[#181818] text-blue-600 focus:ring-blue-500 focus:ring-offset-0 cursor-pointer accent-blue-600" 
                    />
                  </th>
                  <th className="px-4 py-3">Foto & Nama Siswa</th>
                  <th className="px-4 py-3">NISN / NIS</th>
                  <th className="px-4 py-3">Kelas</th>
                  <th className="px-4 py-3">L/P</th>
                  <th className="px-4 py-3">Orang Tua / Wali</th>
                  <th className="px-4 py-3">Telepon Wali</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredSiswa.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      Tidak ada data siswa yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredSiswa.map(s => {
                    const isSelected = selectedSiswaIds.includes(s.id);
                    return (
                    <tr key={s.id} className={`border-b transition-colors ${isSelected ? 'bg-blue-950/25 border-blue-500/30' : 'hover:bg-slate-800/20 border-slate-800/40'}`}>
                      <td className="px-3 py-3 text-center">
                        <input 
                          type="checkbox" 
                          checked={isSelected} 
                          onChange={() => handleToggleSelectSiswa(s.id)} 
                          className="w-4 h-4 rounded border-slate-700 bg-[#181818] text-blue-600 focus:ring-blue-500 focus:ring-offset-0 cursor-pointer accent-blue-600" 
                        />
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="flex items-center gap-3">
                          <div 
                            className="relative shrink-0 group cursor-pointer" 
                            onClick={() => setQuickPhotoData({ type: 'siswa', data: s })}
                            title="Klik untuk ganti foto"
                          >
                            <img 
                              src={getStudentPhoto(s)} 
                              alt={s.nama} 
                              className="w-10 h-10 rounded-full object-cover border-2 border-slate-700 group-hover:border-blue-500 transition-all shadow-md"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadSinglePhoto(s);
                              }}
                              className="absolute -top-1 -right-1 p-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md z-10 cursor-pointer"
                              title="Unduh Pasfoto Siswa (JPG)"
                            >
                              <Download className="w-2.5 h-2.5" />
                            </button>
                            <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#121212] ${
                              s.status === 'Aktif' ? 'bg-emerald-500' : 'bg-slate-500'
                            }`} />
                          </div>
                          <div>
                            <span 
                              onClick={() => {
                                setSelectedSiswaDetail(s);
                                setDetailTab('biodata');
                              }}
                              className="text-white font-extrabold hover:text-blue-400 cursor-pointer block transition-colors hover:underline whitespace-nowrap"
                            >
                              {s.nama}
                            </span>
                            <span className="text-[10px] text-slate-500 block truncate max-w-[180px] flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-600 shrink-0" /> {s.alamat || 'Alamat tidak diisi'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                        <div className="font-mono text-slate-300 font-bold">{s.nisn}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">NIS: {s.nis}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                        <span className="inline-block px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono text-[11px] whitespace-nowrap">
                          {s.kelas}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-bold">
                        {s.jenisKelamin === 'L' ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/20 inline-flex items-center text-[11px] font-mono">
                            L
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-pink-500/15 text-pink-400 border border-pink-500/20 inline-flex items-center text-[11px] font-mono">
                            P
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                        <div className="text-slate-300 font-bold">{s.namaAyah || s.namaIbu || 'Orang Tua'}</div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-600 shrink-0" /> Ayah / Ibu Kandung
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-400">{s.teleponWali}</span>
                          {s.teleponWali && (
                            <button
                              onClick={() => {
                                let formattedPhone = (s.teleponWali || '').trim().replace(/\D/g, '');
                                if (!formattedPhone) {
                                  showToast('Nomor telepon wali belum diisi.', 'warning');
                                  return;
                                }
                                if (formattedPhone.startsWith('0')) formattedPhone = '62' + formattedPhone.slice(1);
                                else if (formattedPhone.startsWith('8')) formattedPhone = '62' + formattedPhone;
                                const parentName = s.namaAyah || s.namaIbu || 'Orang Tua';
                                const text = encodeURIComponent(`Halo Bapak/Ibu ${parentName}, kami dari sekolah ingin menginformasikan perihal perkembangan akademik anak Anda yang bernama *${s.nama}*...`);
                                window.open(`https://wa.me/${formattedPhone}?text=${text}`, '_blank');
                              }}
                              title="Hubungi Orang Tua di WhatsApp"
                              className="p-1 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20 rounded-md transition-all shrink-0"
                            >
                              <Phone className="w-3.5 h-3.5 fill-emerald-500/10" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-xs whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => {
                              setSelectedSiswaDetail(s);
                              setDetailTab('biodata');
                            }}
                            title="Lihat Profil Lengkap"
                            className="p-1.5 text-blue-400 hover:text-blue-300 hover:bg-blue-600/15 border border-blue-500/20 rounded-lg transition-all"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setCardModalData({ type: 'siswa', data: s })}
                            title="Cetak Kartu Digital & Barcode"
                            className="p-1.5 text-purple-400 hover:text-purple-300 hover:bg-purple-600/15 border border-purple-500/20 rounded-lg transition-all"
                          >
                            <CreditCard className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDownloadSinglePhoto(s)}
                            title="Unduh Pasfoto Siswa (JPG)"
                            className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-600/15 border border-emerald-500/20 rounded-lg transition-all"
                          >
                            <Camera className="w-4 h-4" />
                          </button>
                           <>
                              <button 
                                onClick={() => {
                                  setEditingId(s.id);
                                  setFormSiswa({
                                    ...s,
                                    tanggalLahir: normalizeDateForInput(s.tanggalLahir),
                                    email: s.email || '',
                                    asalSekolah: s.asalSekolah || '',
                                    anakKe: s.anakKe !== undefined ? s.anakKe : 1,
                                    jumlahSaudara: s.jumlahSaudara !== undefined ? s.jumlahSaudara : 0,
                                    beratBadan: s.beratBadan !== undefined ? s.beratBadan : 0,
                                    tinggiBadan: s.tinggiBadan !== undefined ? s.tinggiBadan : 0,
                                    namaAyah: s.namaAyah || '',
                                    namaIbu: s.namaIbu || '',
                                    tempatLahirOrtu: s.tempatLahirOrtu || '',
                                    tanggalLahirOrtu: normalizeDateForInput(s.tanggalLahirOrtu || ''),
                                    pendidikanOrtu: s.pendidikanOrtu || '',
                                    pekerjaanOrtu: s.pekerjaanOrtu || '',
                                    nikOrtu: s.nikOrtu || ''
                                  });
                                  setModalMode('edit');
                                  setIsModalOpen(true);
                                }}
                                title="Ubah Biodata Siswa"
                                className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors border border-slate-800"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDelete(s.id, s.nama, 'siswa')}
                                title="Hapus Data Siswa"
                                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors border border-slate-800"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'guru' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#181818] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-3 py-3 w-10 text-center">
                    <input 
                      type="checkbox" 
                      checked={isAllGuruSelected} 
                      ref={el => { if (el) el.indeterminate = isSomeGuruSelected; }} 
                      onChange={(e) => handleToggleSelectAllGuru(e.target.checked)} 
                      title={isAllGuruSelected ? "Batalkan pilihan semua" : "Pilih semua data guru"}
                      className="w-4 h-4 rounded border-slate-700 bg-[#181818] text-purple-600 focus:ring-purple-500 focus:ring-offset-0 cursor-pointer accent-purple-600" 
                    />
                  </th>
                  <th className="px-4 py-3">Foto & Nama Guru</th>
                  <th className="px-4 py-3">Mata Pelajaran</th>
                  <th className="px-4 py-3">Kontak Email / Telp</th>
                  <th className="px-4 py-3">Status Pegawai</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredGuru.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Tidak ada data guru yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredGuru.map(g => {
                    const isSelected = selectedGuruIds.includes(g.id);
                    return (
                    <tr key={g.id} className={`border-b transition-colors ${isSelected ? 'bg-purple-950/25 border-purple-500/30' : 'hover:bg-slate-800/30 border-slate-800/40'}`}>
                      <td className="px-3 py-3 text-center">
                        <input 
                          type="checkbox" 
                          checked={isSelected} 
                          onChange={() => handleToggleSelectGuru(g.id)} 
                          className="w-4 h-4 rounded border-slate-700 bg-[#181818] text-purple-600 focus:ring-purple-500 focus:ring-offset-0 cursor-pointer accent-purple-600" 
                        />
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">
                      <div className="flex items-center gap-3">
                        <div 
                          className="relative group cursor-pointer shrink-0" 
                          onClick={() => setQuickPhotoData({ type: 'guru', data: g })}
                          title="Klik untuk Upload / Ganti Foto"
                        >
                          <img 
                            src={g.fotoUrl || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=100&auto=format&fit=crop&q=80'} 
                            alt={g.nama} 
                            className="w-10 h-10 shrink-0 aspect-square rounded-full object-cover border-2 border-slate-700/80 group-hover:border-purple-400 transition-all shadow-sm"
                          />
                          <div className="absolute inset-0 bg-slate-950/60 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center text-purple-400 transition-opacity">
                            <Camera className="w-4 h-4" />
                          </div>
                        </div>
                        <div className="text-white font-bold leading-tight">{g.nama}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-[240px]">
                        {g.mataPelajaran ? (
                          g.mataPelajaran.split(',').map(m => m.trim()).filter(Boolean).map((mapelItem, mIdx) => (
                            <span 
                              key={mIdx} 
                              className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 font-semibold text-[11px] whitespace-nowrap shadow-sm inline-block"
                            >
                              {mapelItem}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-500 italic text-[11px]">- Belum diatur -</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-200">{g.email}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{g.telepon}</div>
                      {g.username && (
                        <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-[10px] font-mono text-amber-300">
                          <KeyRound className="w-2.5 h-2.5 shrink-0" />
                          <span>{g.username}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20 font-bold text-[10px]">
                        {g.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      <button 
                        onClick={() => setQuickPhotoData({ type: 'guru', data: g })}
                        title="Upload / Ganti Foto Guru"
                        className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setCardModalData({ type: 'guru', data: g })}
                        title="Cetak Kartu Digital & Barcode"
                        className="px-2 py-1 text-purple-400 hover:bg-purple-600/20 bg-purple-600/10 border border-purple-500/30 rounded-lg transition-colors text-[10px] font-bold inline-flex items-center gap-1"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Kartu ID
                      </button>
                      <button 
                        onClick={() => {
                          setEditingId(g.id);
                          setFormGuru({
                            nip: g.nip || '',
                            nik: g.nik || '',
                            nama: g.nama || '',
                            gelarDepan: g.gelarDepan || '',
                            gelarBelakang: g.gelarBelakang || '',
                            mataPelajaran: g.mataPelajaran || '',
                            jabatan: g.jabatan || 'Guru Mata Pelajaran',
                            email: g.email || '',
                            telepon: g.telepon || '',
                            jenisKelamin: g.jenisKelamin || 'L',
                            tempatLahir: g.tempatLahir || 'Jakarta',
                            tanggalLahir: normalizeDateForInput(g.tanggalLahir || '1985-01-01'),
                            agama: g.agama || 'Islam',
                            alamatLengkap: g.alamatLengkap || '',
                            pendidikanTerakhir: g.pendidikanTerakhir || 'S1 Pendidikan',
                            sertifikasiGuru: g.sertifikasiGuru ?? true,
                            status: g.status || 'PNS',
                            kodeBarcode: g.kodeBarcode || `GUR-${g.nip}`,
                            fotoUrl: g.fotoUrl || '',
                            username: g.username || '',
                            password: g.password || ''
                          });
                          setModalMode('edit');
                          setIsModalOpen(true);
                        }}
                        title="Edit Data Guru"
                        className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(g.id, g.nama, 'guru')}
                        title="Hapus Data Guru"
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
            </table>
          </div>
        )}

        {subTab === 'staf' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#181818] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-3 py-3 w-10 text-center">
                    <input 
                      type="checkbox" 
                      checked={isAllStafSelected} 
                      ref={el => { if (el) el.indeterminate = isSomeStafSelected; }} 
                      onChange={(e) => handleToggleSelectAllStaf(e.target.checked)} 
                      title={isAllStafSelected ? "Batalkan pilihan semua" : "Pilih semua data staf"}
                      className="w-4 h-4 rounded border-slate-700 bg-[#181818] text-amber-600 focus:ring-amber-500 focus:ring-offset-0 cursor-pointer accent-amber-600" 
                    />
                  </th>
                  <th className="px-4 py-3">Foto & Nama Staf</th>
                  <th className="px-4 py-3">NIK</th>
                  <th className="px-4 py-3">Bagian / Divisi</th>
                  <th className="px-4 py-3">Email & Telepon</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredStaf.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      Tidak ada data staf yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredStaf.map(st => {
                    const isSelected = selectedStafIds.includes(st.id);
                    return (
                    <tr key={st.id} className={`border-b transition-colors ${isSelected ? 'bg-amber-950/25 border-amber-500/30' : 'hover:bg-slate-800/30 border-slate-800/40'}`}>
                      <td className="px-3 py-3 text-center">
                        <input 
                          type="checkbox" 
                          checked={isSelected} 
                          onChange={() => handleToggleSelectStaf(st.id)} 
                          className="w-4 h-4 rounded border-slate-700 bg-[#181818] text-amber-600 focus:ring-amber-500 focus:ring-offset-0 cursor-pointer accent-amber-600" 
                        />
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">
                      <div className="flex items-center gap-3">
                        <div 
                          className="relative group cursor-pointer" 
                          onClick={() => setQuickPhotoData({ type: 'staf', data: st })}
                          title="Klik untuk Upload / Ganti Foto"
                        >
                          <img 
                            src={st.fotoUrl || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80'} 
                            alt={st.nama} 
                            className="w-10 h-10 rounded-full object-cover border-2 border-slate-700 group-hover:border-amber-400 transition-all shadow-sm"
                          />
                          <div className="absolute inset-0 bg-slate-950/60 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center text-amber-400 transition-opacity">
                            <Camera className="w-4 h-4" />
                          </div>
                        </div>
                        <div className="text-white font-bold">{st.nama}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-400">{st.nik}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                        {st.bagian}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-200">{st.email}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{st.telepon}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-300">{st.status}</td>
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      <button 
                        onClick={() => setQuickPhotoData({ type: 'staf', data: st })}
                        title="Upload / Ganti Foto Staf"
                        className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setCardModalData({ type: 'staf', data: st })}
                        title="Cetak Kartu Digital & Barcode"
                        className="px-2 py-1 text-amber-400 hover:bg-amber-600/20 bg-amber-600/10 border border-amber-500/30 rounded-lg transition-colors text-[10px] font-bold inline-flex items-center gap-1"
                      >
                        <CreditCard className="w-3.5 h-3.5" /> Kartu ID
                      </button>
                      <button 
                        onClick={() => {
                          setEditingId(st.id);
                          setFormStaf({
                            nik: st.nik || '',
                            nama: st.nama || '',
                            bagian: st.bagian || 'Tata Usaha',
                            email: st.email || '',
                            telepon: st.telepon || '',
                            jenisKelamin: st.jenisKelamin || 'L',
                            tempatLahir: st.tempatLahir || 'Jakarta',
                            tanggalLahir: normalizeDateForInput(st.tanggalLahir || '1990-01-01'),
                            agama: st.agama || 'Islam',
                            alamatLengkap: st.alamatLengkap || '',
                            pendidikanTerakhir: st.pendidikanTerakhir || 'D3 / S1',
                            status: st.status || 'Tetap',
                            kodeBarcode: st.kodeBarcode || `STF-${st.nik}`,
                            fotoUrl: st.fotoUrl || '',
                            username: st.username || '',
                            password: st.password || ''
                          });
                          setModalMode('edit');
                          setIsModalOpen(true);
                        }}
                        title="Edit Data Staf"
                        className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(st.id, st.nama, 'staf')}
                        title="Hapus Data Staf"
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
            </table>
          </div>
        )}

        {subTab === 'rombel' && (() => {
          const totalEnrolledInRombels = siswaList.filter(s => activeRombelList.some(r => isStudentInRombel(s, r))).length;
          const unassignedStudentsCount = Math.max(0, siswaList.length - totalEnrolledInRombels);
          const count7 = activeRombelList.filter(r => r.tingkatKelas === 'Kelas 7').length;
          const count8 = activeRombelList.filter(r => r.tingkatKelas === 'Kelas 8').length;
          const count9 = activeRombelList.filter(r => r.tingkatKelas === 'Kelas 9').length;
          const activeTahun = activeRombelList[0]?.tahunAjaran || '2026/2027';
          const activeSem = activeRombelList[0]?.semester || 'Ganjil';

          const openEditRombel = (rombel: RombelKelas) => {
            setEditingId(rombel.id);
            const currentStudents = getStudentsInRombel(rombel).map(s => s.id);
            setSelectedSiswaIdsForRombel(currentStudents);
            setFormRombel({
              namaRombel: rombel.namaRombel,
              tingkatKelas: rombel.tingkatKelas,
              jurusanPeminatan: rombel.jurusanPeminatan || 'Umum',
              waliKelasNama: rombel.waliKelasNama,
              ruangan: rombel.ruangan,
              kurikulum: rombel.kurikulum,
              tahunAjaran: rombel.tahunAjaran,
              semester: rombel.semester,
              ketuaKelasNama: rombel.ketuaKelasNama || '',
              kapasitas: rombel.kapasitas,
              catatan: rombel.catatan || ''
            });
            setModalMode('edit');
            setIsModalOpen(true);
          };

          return (
          <div className="p-5 space-y-6">
            {/* Auto-Sync Banner if unmatched classes exist on Siswa */}
            {unmatchedStudentClasses.length > 0 && (
              <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-indigo-500/20 text-indigo-300 rounded-lg border border-indigo-500/30 shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-indigo-200">
                      Ditemukan {unmatchedStudentClasses.length} nama kelas pada Data Siswa yang belum terdaftar di Data Kelas
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      Kelas terdeteksi: <span className="text-slate-200 font-semibold">{unmatchedStudentClasses.slice(0, 6).join(', ')}{unmatchedStudentClasses.length > 6 ? `, +${unmatchedStudentClasses.length - 6} lainnya` : ''}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSyncRombelFromSiswa}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 shrink-0 shadow-sm"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sinkronkan {unmatchedStudentClasses.length} Kelas
                </button>
              </div>
            )}

            {/* Rombel Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Kelas / Rombel</p>
                  <p className="text-xl font-black text-white">{activeRombelList.length} <span className="text-xs font-normal text-slate-400">Kelas</span></p>
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                    Kls 7: <span className="text-indigo-300 font-bold">{count7}</span> • Kls 8: <span className="text-indigo-300 font-bold">{count8}</span> • Kls 9: <span className="text-indigo-300 font-bold">{count9}</span>
                  </p>
                </div>
              </div>

              <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
                  <School className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Kuota / Kapasitas</p>
                  <p className="text-xl font-black text-white">
                    {activeRombelList.reduce((acc, r) => acc + (r.kapasitas || 0), 0)} <span className="text-xs font-normal text-slate-400">Kursi</span>
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Rata-rata {activeRombelList.length ? Math.round(activeRombelList.reduce((acc, r) => acc + (r.kapasitas || 0), 0) / activeRombelList.length) : 0} siswa / kelas
                  </p>
                </div>
              </div>

              <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Siswa Terdaftar di Kelas</p>
                  <p className="text-xl font-black text-white">
                    {totalEnrolledInRombels} <span className="text-xs font-normal text-slate-400">/ {siswaList.length} Siswa</span>
                  </p>
                  <p className={`text-[10px] mt-0.5 ${unassignedStudentsCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {unassignedStudentsCount > 0 ? `${unassignedStudentsCount} siswa belum masuk kelas` : 'Seluruh siswa sudah masuk kelas'}
                  </p>
                </div>
              </div>

              <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tahun Ajaran Aktif</p>
                  <p className="text-sm font-bold text-white mt-0.5">{activeTahun} <span className="text-xs text-amber-400 font-semibold">({activeSem})</span></p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {new Set(activeRombelList.map(r => r.waliKelasNama).filter(Boolean)).size} Wali Kelas ditugaskan
                  </p>
                </div>
              </div>
            </div>

            {/* Rombel List: Empty / Grid Cards / Table View */}
            {filteredRombel.length === 0 ? (
              <div className="text-center py-12 bg-[#181818] rounded-xl border border-slate-800/80">
                <Layers className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h4 className="text-base font-bold text-slate-300">Tidak ada Kelas / Rombel ditemukan</h4>
                <p className="text-xs text-slate-500 mt-1">Coba ubah kata kunci pencarian, filter tingkat, atau buat kelas baru.</p>
                <button
                  onClick={handleOpenAdd}
                  className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition-all inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Tambah Kelas Baru
                </button>
              </div>
            ) : rombelViewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredRombel.map(rombel => {
                  const members = getStudentsInRombel(rombel);
                  const countSiswa = members.length;
                  const countL = members.filter(s => s.jenisKelamin === 'L').length;
                  const countP = members.filter(s => s.jenisKelamin === 'P').length;
                  const percentage = Math.min(100, Math.round((countSiswa / Math.max(1, rombel.kapasitas || 32)) * 100));

                  return (
                    <div 
                      key={rombel.id}
                      className="bg-[#181818] rounded-2xl border border-slate-800/90 hover:border-indigo-500/50 p-5 shadow-lg transition-all flex flex-col justify-between space-y-4 group"
                    >
                      <div className="space-y-3">
                        {/* Header Badge */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-lg font-black text-white group-hover:text-indigo-400 transition-colors">
                                {rombel.namaRombel}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 text-[10px] font-bold">
                                {rombel.tingkatKelas}
                              </span>
                            </div>
                            <span className="text-xs text-slate-400 font-medium">{rombel.jurusanPeminatan || 'Umum'}</span>
                          </div>

                          <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-bold shrink-0">
                            {rombel.kurikulum}
                          </span>
                        </div>

                        {/* Details List */}
                        <div className="space-y-2 text-xs text-slate-300 bg-[#121212] p-3 rounded-xl border border-slate-800/60">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 font-semibold flex items-center gap-1.5 shrink-0">
                              <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Wali Kelas:
                            </span>
                            <span className="font-bold text-white text-right truncate max-w-[180px]" title={rombel.waliKelasNama}>
                              {rombel.waliKelasNama || '-'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 font-semibold flex items-center gap-1.5 shrink-0">
                              <MapPin className="w-3.5 h-3.5 text-amber-400" /> Ruangan:
                            </span>
                            <span className="font-semibold text-slate-200 truncate">{rombel.ruangan || '-'}</span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 font-semibold flex items-center gap-1.5 shrink-0">
                              <Calendar className="w-3.5 h-3.5 text-emerald-400" /> Periode:
                            </span>
                            <span className="font-medium text-slate-300">{rombel.tahunAjaran} ({rombel.semester})</span>
                          </div>

                          {rombel.ketuaKelasNama && (
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                              <span className="text-slate-500 font-semibold flex items-center gap-1.5 shrink-0">
                                <GraduationCap className="w-3.5 h-3.5 text-purple-400" /> Ketua Kelas:
                              </span>
                              <span className="font-medium text-slate-300 truncate">{rombel.ketuaKelasNama}</span>
                            </div>
                          )}
                        </div>

                        {/* Kapasitas, Gender & Progress Bar */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400 font-semibold flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-indigo-400" />
                              <span>{countL} L</span>
                              <span className="text-slate-600">•</span>
                              <span>{countP} P</span>
                            </span>
                            <span className="font-bold text-white">
                              {countSiswa} <span className="text-slate-500 font-normal">/ {rombel.kapasitas} Siswa</span>
                            </span>
                          </div>

                          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-500 ${
                                percentage >= 100 ? 'bg-rose-500' : percentage >= 90 ? 'bg-amber-500' : 'bg-indigo-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                        <button
                          onClick={() => {
                            setDetailStudentSearch('');
                            setStudentToAssign('');
                            setActiveRombelDetail(rombel);
                          }}
                          className="px-3 py-1.5 bg-indigo-600/15 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 flex-1 justify-center"
                        >
                          <Eye className="w-3.5 h-3.5" /> Lihat Siswa ({countSiswa})
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEditRombel(rombel)}
                            title="Edit Data Kelas"
                            className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDelete(rombel.id, rombel.namaRombel, 'rombel')}
                            title="Hapus Kelas"
                            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto bg-[#181818] rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-[#121212] border-b border-slate-800 text-slate-400 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="px-4 py-3">Nama Kelas</th>
                      <th className="px-4 py-3">Tingkat</th>
                      <th className="px-4 py-3">Wali Kelas</th>
                      <th className="px-4 py-3">Ruangan</th>
                      <th className="px-4 py-3 text-center">Siswa (L / P)</th>
                      <th className="px-4 py-3 text-center">Kapasitas</th>
                      <th className="px-4 py-3">Kurikulum</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredRombel.map(rombel => {
                      const members = getStudentsInRombel(rombel);
                      const countSiswa = members.length;
                      const countL = members.filter(s => s.jenisKelamin === 'L').length;
                      const countP = members.filter(s => s.jenisKelamin === 'P').length;
                      const percentage = Math.min(100, Math.round((countSiswa / Math.max(1, rombel.kapasitas || 32)) * 100));

                      return (
                        <tr key={rombel.id} className="hover:bg-slate-800/35 transition-colors">
                          <td className="px-4 py-3">
                            <div className="font-bold text-white">{rombel.namaRombel}</div>
                            <div className="text-[10px] text-slate-500">{rombel.jurusanPeminatan || 'Umum'} • {rombel.tahunAjaran} ({rombel.semester})</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold whitespace-nowrap">
                              {rombel.tingkatKelas}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-200">{rombel.waliKelasNama || '-'}</td>
                          <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{rombel.ruangan || '-'}</td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <span className="font-bold text-white">{countSiswa}</span>
                            <span className="text-[10px] text-slate-400 ml-1.5">({countL} L / {countP} P)</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col items-center gap-1 min-w-[90px]">
                              <span className="text-[10px] font-mono text-slate-300">{countSiswa}/{rombel.kapasitas} ({percentage}%)</span>
                              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${percentage >= 100 ? 'bg-rose-500' : percentage >= 90 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{rombel.kurikulum}</td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => {
                                  setDetailStudentSearch('');
                                  setStudentToAssign('');
                                  setActiveRombelDetail(rombel);
                                }}
                                title="Lihat & Kelola Siswa"
                                className="px-2.5 py-1 bg-indigo-600/15 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-[11px] font-bold transition-all inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> Siswa
                              </button>
                              <button
                                onClick={() => openEditRombel(rombel)}
                                title="Edit Kelas"
                                className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-slate-800 rounded-lg transition-colors"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(rombel.id, rombel.namaRombel, 'rombel')}
                                title="Hapus Kelas"
                                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          );
        })()}

        {subTab === 'mapel' && (
          <div className="p-5 space-y-6">
            {/* Mapel Statistics Header */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Mata Pelajaran</p>
                  <p className="text-xl font-black text-white">{activeMapelList.length} <span className="text-xs font-normal text-slate-400">Mapel</span></p>
                </div>
              </div>

              <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Alokasi Beban Jam</p>
                  <p className="text-xl font-black text-white">
                    {activeMapelList.reduce((acc, m) => acc + (m.alokasiJamPerMinggu || 0), 0)} <span className="text-xs font-normal text-slate-400">JP / Minggu</span>
                  </p>
                </div>
              </div>

              <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Guru Pengampu Active</p>
                  <p className="text-xl font-black text-white">
                    {new Set(activeMapelList.map(m => m.guruPengampuNama).filter(Boolean)).size} <span className="text-xs font-normal text-slate-400">Guru</span>
                  </p>
                </div>
              </div>

              <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 flex items-center gap-3">
                <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Sesi Mengajar Terjadwal</p>
                  <p className="text-xl font-black text-white">
                    {activeMapelList.reduce((acc, m) => acc + (m.jadwalMengajar?.length || 0), 0)} <span className="text-xs font-normal text-slate-400">Sesi / Minggu</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Mapel Grid Cards */}
            {filteredMapel.length === 0 ? (
              <div className="text-center py-12 bg-[#181818] rounded-xl border border-slate-800/80">
                <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <h4 className="text-base font-bold text-slate-300">Tidak ada Mata Pelajaran ditemukan</h4>
                <p className="text-xs text-slate-500 mt-1">Coba sesuaikan pencarian atau tambahkan mata pelajaran baru.</p>
                <button
                  onClick={handleOpenAdd}
                  className="mt-4 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-lg transition-all inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Tambah Mata Pelajaran Baru
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredMapel.map(mapel => (
                  <div 
                    key={mapel.id}
                    className="bg-[#181818] rounded-2xl border border-slate-800/90 hover:border-amber-500/50 p-5 shadow-lg transition-all flex flex-col justify-between space-y-4 group"
                  >
                    <div className="space-y-3">
                      {/* Header Badge */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-black text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 font-mono">
                              {mapel.kodeMapel}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-bold">
                              {mapel.tingkatKelas}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-white group-hover:text-amber-300 transition-colors mt-1.5">
                            {mapel.namaMapel}
                          </h3>
                        </div>

                        <span className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-amber-300 text-[10px] font-bold shrink-0">
                          KKM: {mapel.kkm}
                        </span>
                      </div>

                      {/* Main Details Box */}
                      <div className="space-y-2 text-xs text-slate-300 bg-[#121212] p-3 rounded-xl border border-slate-800/60">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Guru Pengampu:
                          </span>
                          <span className="font-bold text-white text-right truncate max-w-[170px]" title={mapel.guruPengampuNama}>
                            {mapel.guruPengampuNama}
                          </span>
                        </div>

                        {mapel.nipGuru && (
                          <div className="flex items-center justify-between text-[11px] text-slate-400 pl-5">
                            <span>NIP: {mapel.nipGuru}</span>
                            <span className="text-emerald-400 font-semibold">{mapel.kategori}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                          <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-400" /> Alokasi Beban:
                          </span>
                          <span className="font-bold text-amber-300">{mapel.alokasiJamPerMinggu} JP / Minggu</span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                            <BookCheck className="w-3.5 h-3.5 text-indigo-400" /> Kurikulum:
                          </span>
                          <span className="font-medium text-slate-300">{mapel.kurikulum}</span>
                        </div>
                      </div>

                      {/* Schedule Slots Section */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400 font-bold flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-emerald-400" /> Jadwal & Jam Mengajar ({(mapel.jadwalMengajar || []).length})
                          </span>
                        </div>

                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {(mapel.jadwalMengajar || []).length === 0 ? (
                            <div className="p-2.5 bg-[#121212] border border-dashed border-slate-800 rounded-lg text-[11px] text-slate-500 text-center">
                              Belum ada jadwal mengajar terdaftar.
                            </div>
                          ) : (
                            (mapel.jadwalMengajar || []).map((jadwal, idx) => (
                              <div 
                                key={jadwal.id || idx}
                                className="p-2 bg-[#121212] border border-slate-800 rounded-lg flex items-center justify-between text-xs hover:border-slate-700 transition-colors"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                                    {jadwal.hari}
                                  </span>
                                  <span className="font-mono text-slate-200 text-[11px]">
                                    {jadwal.jamMulai} - {jadwal.jamSelesai}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 text-right">
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-[10px] font-bold">
                                    {jadwal.kelasTarget}
                                  </span>
                                  {jadwal.ruangan && (
                                    <span className="text-[10px] text-slate-400 truncate max-w-[80px]" title={jadwal.ruangan}>
                                      {jadwal.ruangan}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          setEditingId(mapel.id);
                          setFormMapel({
                            kodeMapel: mapel.kodeMapel,
                            namaMapel: mapel.namaMapel,
                            kategori: mapel.kategori,
                            tingkatKelas: mapel.tingkatKelas,
                            guruPengampuNama: mapel.guruPengampuNama,
                            nipGuru: mapel.nipGuru || '',
                            alokasiJamPerMinggu: mapel.alokasiJamPerMinggu,
                            kkm: mapel.kkm,
                            kurikulum: mapel.kurikulum,
                            catatan: mapel.catatan || '',
                            jadwalMengajar: mapel.jadwalMengajar
                          });
                          setModalMode('edit');
                          setIsModalOpen(true);
                        }}
                        className="px-3 py-1.5 bg-amber-600/15 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 flex-1 justify-center"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit Mata Pelajaran
                      </button>

                      <button
                        onClick={() => handleDelete(mapel.id, mapel.namaMapel, 'mapel')}
                        title="Hapus Mata Pelajaran"
                        className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors border border-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {subTab === 'ekskul' && (
          <div className="p-4 sm:p-5">
            {filteredEkskul.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Trophy className="w-12 h-12 mx-auto text-slate-700 mb-3" />
                <p className="font-semibold text-sm text-slate-400">Tidak ada data kelas ekstrakurikuler yang cocok.</p>
                <p className="text-xs text-slate-500 mt-1">Coba ubah kata kunci pencarian atau filter kategori/hari.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredEkskul.map(ekskul => {
                  const memberCount = ekskul.anggotaSiswaIds ? ekskul.anggotaSiswaIds.length : 0;
                  const kuotaPercent = Math.min(100, Math.round((memberCount / (ekskul.kuotaMaksimal || 1)) * 100));
                  
                  const categoryBadgeColor = 
                    ekskul.kategori === 'Olahraga' 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : ekskul.kategori === 'Seni & Budaya'
                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      : ekskul.kategori === 'Keagamaan'
                      ? 'bg-teal-500/10 text-teal-400 border-teal-500/20'
                      : ekskul.kategori === 'Sains & Teknologi'
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                      : ekskul.kategori === 'Kepanduan & Bela Negara'
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : 'bg-purple-500/10 text-purple-400 border-purple-500/20';

                  return (
                    <div 
                      key={ekskul.id} 
                      className="bg-[#181818] rounded-xl border border-slate-800 p-4.5 flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all shadow-md group"
                    >
                      {/* Top Header Card */}
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="font-mono text-[11px] font-bold text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                                {ekskul.kodeEkskul}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${categoryBadgeColor}`}>
                                {ekskul.kategori}
                              </span>
                            </div>
                            <h3 className="font-black text-white text-base group-hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                              <Trophy className="w-4 h-4 text-emerald-400 shrink-0" />
                              {ekskul.namaEkskul}
                            </h3>
                          </div>
                          
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider shrink-0 ${
                            ekskul.status === 'Aktif' 
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}>
                            {ekskul.status}
                          </span>
                        </div>

                        {ekskul.deskripsi && (
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            {ekskul.deskripsi}
                          </p>
                        )}

                        {/* Coach & Schedule info */}
                        <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Pembina:
                            </span>
                            <span className="font-bold text-slate-200 text-right truncate max-w-[160px]" title={ekskul.pembinaNama}>
                              {ekskul.pembinaNama}
                            </span>
                          </div>

                          {ekskul.kontakPembina && (
                            <div className="flex items-center justify-between text-[11px] text-slate-400 pl-5">
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-500" /> Kontak:
                              </span>
                              <span className="font-mono text-slate-300">{ekskul.kontakPembina}</span>
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-1 border-t border-slate-800/50">
                            <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-emerald-400" /> Hari & Jam:
                            </span>
                            <span className="font-bold text-emerald-300">
                              {ekskul.hariLatihan}, {ekskul.jamMulai} - {ekskul.jamSelesai}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-rose-400" /> Tempat:
                            </span>
                            <span className="font-medium text-slate-300 text-right truncate max-w-[160px]" title={ekskul.tempat}>
                              {ekskul.tempat}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5 text-indigo-400" /> Target Kelas:
                            </span>
                            <span className="font-medium text-slate-300">
                              {ekskul.tingkatTarget}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                              <DollarSign className="w-3.5 h-3.5 text-amber-400" /> Biaya Iuran:
                            </span>
                            <span className="font-bold text-amber-300">
                              {ekskul.biayaIuran > 0 ? `Rp ${ekskul.biayaIuran.toLocaleString('id-ID')} / bln` : 'Gratis (Sekolah)'}
                            </span>
                          </div>
                        </div>

                        {/* Quota & Enrollment progress */}
                        <div className="bg-[#121212] p-3 rounded-lg border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400 font-bold flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-blue-400" /> Anggota Terdaftar
                            </span>
                            <span className="font-bold text-slate-200">
                              <span className="text-emerald-400">{memberCount}</span> / {ekskul.kuotaMaksimal} Siswa
                            </span>
                          </div>
                          
                          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                            <div 
                              className={`h-full transition-all duration-300 ${
                                kuotaPercent >= 100 
                                  ? 'bg-rose-500' 
                                  : kuotaPercent >= 80 
                                  ? 'bg-amber-500' 
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${kuotaPercent}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-slate-500 text-right">
                            Keterisian Kuota: {kuotaPercent}% {kuotaPercent >= 100 ? '(Penuh)' : ''}
                          </p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-2 border-t border-slate-800 space-y-2">
                        <button
                          onClick={() => {
                            setActiveEkskulMembersModal(ekskul);
                            setEkskulMemberSearch('');
                            setEkskulMemberKelasFilter('Semua');
                          }}
                          className="w-full py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                        >
                          <Users className="w-3.5 h-3.5" /> Kelola Anggota Siswa ({memberCount})
                        </button>

                        <div className="flex items-center justify-between gap-2">
                          <button
                            onClick={() => {
                              setEditingId(ekskul.id);
                              setFormEkskul({
                                kodeEkskul: ekskul.kodeEkskul,
                                namaEkskul: ekskul.namaEkskul,
                                kategori: ekskul.kategori,
                                pembinaNama: ekskul.pembinaNama,
                                nipPembina: ekskul.nipPembina || '',
                                kontakPembina: ekskul.kontakPembina || '',
                                hariLatihan: ekskul.hariLatihan,
                                jamMulai: ekskul.jamMulai,
                                jamSelesai: ekskul.jamSelesai,
                                tempat: ekskul.tempat,
                                tingkatTarget: ekskul.tingkatTarget,
                                kuotaMaksimal: ekskul.kuotaMaksimal,
                                anggotaSiswaIds: ekskul.anggotaSiswaIds || [],
                                status: ekskul.status,
                                biayaIuran: ekskul.biayaIuran || 0,
                                deskripsi: ekskul.deskripsi || ''
                              });
                              setModalMode('edit');
                              setIsModalOpen(true);
                            }}
                            className="px-3 py-1.5 bg-[#121212] hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 flex-1 justify-center"
                          >
                            <Edit className="w-3.5 h-3.5 text-blue-400" /> Edit Ekskul
                          </button>

                          <button
                            onClick={() => handleDelete(ekskul.id, ekskul.namaEkskul, 'ekskul')}
                            title="Hapus Ekstrakurikuler"
                            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors border border-slate-800"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>

      {/* MODAL ADD / EDIT */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121212] rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col border border-slate-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 p-5 pb-4 shrink-0">
              <h3 className="font-bold text-white text-base">
                {modalMode === 'add' ? 'Tambah' : 'Edit'}{' '}
                {subTab === 'siswa'
                  ? 'Data Siswa'
                  : subTab === 'guru'
                  ? 'Data Guru'
                  : subTab === 'staf'
                  ? 'Data Staf'
                  : subTab === 'mapel'
                  ? 'Mata Pelajaran'
                  : subTab === 'ekskul'
                  ? 'Ekstrakurikuler'
                  : 'Data Kelas / Rombel'}
              </h3>
              <button type="button" onClick={() => { setModalFormError(''); setIsModalOpen(false); }} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate={subTab === 'siswa'} className="flex-1 flex flex-col min-h-0 text-slate-200">
              <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
              
              {/* Photo Upload Section (Siswa, Guru, Staf only) */}
              {subTab !== 'rombel' && subTab !== 'mapel' && (
                <div className="bg-[#181818] p-3 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-blue-400" /> Pas Foto {subTab.toUpperCase()}
                    </label>
                    {getCurrentFotoUrl() && (
                      <button 
                        type="button" 
                        onClick={() => setCurrentFotoUrl('')} 
                        className="text-[10px] text-rose-400 hover:underline font-semibold"
                      >
                        Hapus Foto
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative group shrink-0">
                      <img
                        src={getCurrentFotoUrl() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                        alt="Preview Foto"
                        className="w-14 h-16 object-cover rounded-xl border-2 border-blue-500/50 shadow-md bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center text-white text-[9px] font-bold"
                      >
                        Ganti
                      </button>
                    </div>

                    <div className="flex-1 space-y-1.5 overflow-hidden">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                        >
                          <Upload className="w-3.5 h-3.5" /> Upload File Foto
                        </button>
                        <input
                          type="file"
                          ref={photoInputRef}
                          onChange={handlePhotoFileUpload}
                          accept="image/*"
                          className="hidden"
                        />
                      </div>

                      <div>
                        <span className="text-[10px] font-semibold text-slate-400 block mb-1">Pas Foto Sampel:</span>
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                          {PRESET_PHOTOS[subTab === 'siswa' ? formSiswa.jenisKelamin : subTab === 'guru' ? (formGuru.jenisKelamin || 'L') : (formStaf.jenisKelamin || 'L')].map((pUrl, idx) => (
                            <img
                              key={idx}
                              src={pUrl}
                              alt={`Sampel ${idx + 1}`}
                              onClick={() => setCurrentFotoUrl(pUrl)}
                              className={`w-6 h-6 rounded-md object-cover cursor-pointer border hover:scale-110 transition-all shrink-0 ${
                                getCurrentFotoUrl() === pUrl ? 'border-2 border-blue-400 ring-2 ring-blue-500/30' : 'border-slate-700 opacity-70 hover:opacity-100'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {subTab === 'siswa' && (
                <>
                  {/* BAGIAN I: DATA PRIBADI SISWA */}
                  <div className="space-y-3">
                    <h4 className="text-[11px] font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" /> 1. Data Pribadi Siswa
                    </h4>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">NISN</label>
                        <input 
                          type="text" 
                          value={formSiswa.nisn} 
                          onChange={e => { setModalFormError(''); setFormSiswa({ ...formSiswa, nisn: e.target.value as any }); }}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">NIS</label>
                        <input 
                          type="text" 
                          value={formSiswa.nis} 
                          onChange={e => { setModalFormError(''); setFormSiswa({ ...formSiswa, nis: e.target.value as any }); }}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">No. NIK Siswa</label>
                        <input 
                          type="text" 
                          placeholder="NIK 16 digit"
                          value={formSiswa.nik || ''} 
                          onChange={e => setFormSiswa({ ...formSiswa, nik: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Email Siswa</label>
                        <input 
                          type="email" 
                          placeholder="siswa@sekolah.sch.id"
                          value={formSiswa.email || ''} 
                          onChange={e => setFormSiswa({ ...formSiswa, email: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>

                    <div className="bg-[#161616] border border-slate-800 rounded-xl p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                          Akun Login &amp; Ujian CBT
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const creds = generateSingleSiswaCredential(
                              {
                                id: editingId || '',
                                nama: formSiswa.nama || 'siswa',
                                nisn: formSiswa.nisn,
                                nis: formSiswa.nis,
                                tanggalLahir: formSiswa.tanggalLahir
                              },
                              siswaList
                            );
                            setFormSiswa(prev => ({
                              ...prev,
                              username: creds.username,
                              password: creds.password
                            }));
                          }}
                          className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors"
                          title="Buat username unik dan password otomatis dari data siswa"
                        >
                          <Sparkles className="w-3 h-3" /> Generate Otomatis
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-400">Username Akun</label>
                          <input 
                            type="text" 
                            placeholder="username_siswa"
                            value={formSiswa.username || ''} 
                            onChange={e => setFormSiswa({ ...formSiswa, username: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-400">Password Akun</label>
                          <input 
                            type="text" 
                            placeholder="password"
                            value={formSiswa.password || ''} 
                            onChange={e => setFormSiswa({ ...formSiswa, password: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Nama Lengkap Siswa <span className="text-rose-400">*</span></label>
                      <input 
                        type="text" 
                        required 
                        value={formSiswa.nama} 
                        onChange={e => { setModalFormError(''); setFormSiswa({ ...formSiswa, nama: e.target.value as any }); }}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Tingkat Kelas</label>
                        <select 
                          value={formSiswa.tingkatKelas || 'Kelas 7'} 
                          onChange={e => {
                            const newTingkat = e.target.value;
                            const matchingRombel = activeRombelList.find(r => r.tingkatKelas === newTingkat);
                            const nextKelas = matchingRombel ? matchingRombel.namaRombel : formSiswa.kelas;
                            setFormSiswa({ 
                              ...formSiswa, 
                              tingkatKelas: newTingkat,
                              kelas: nextKelas,
                              rombel: nextKelas === 'Belum Ada Kelas' ? '' : nextKelas
                            });
                          }}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                        >
                          <option value="Kelas 7">Kelas 7</option>
                          <option value="Kelas 8">Kelas 8</option>
                          <option value="Kelas 9">Kelas 9</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Rombel / Sub-Kelas</label>
                        <select 
                          value={formSiswa.kelas} 
                          onChange={e => setFormSiswa({ ...formSiswa, kelas: e.target.value as any, rombel: e.target.value === 'Belum Ada Kelas' ? '' : e.target.value })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                        >
                          {activeRombelList
                            .filter(r => !formSiswa.tingkatKelas || r.tingkatKelas === formSiswa.tingkatKelas)
                            .map(r => (
                              <option key={r.id} value={r.namaRombel}>{r.namaRombel} ({r.tingkatKelas})</option>
                            ))}
                          {activeRombelList.filter(r => !formSiswa.tingkatKelas || r.tingkatKelas === formSiswa.tingkatKelas).length === 0 && (
                            activeRombelList.map(r => (
                              <option key={r.id} value={r.namaRombel}>{r.namaRombel} ({r.tingkatKelas})</option>
                            ))
                          )}
                          <option value="Belum Ada Kelas">Belum Ada Kelas</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Tempat Lahir</label>
                        <input 
                          type="text" 
                          value={formSiswa.tempatLahir} 
                          onChange={e => setFormSiswa({ ...formSiswa, tempatLahir: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Tanggal Lahir</label>
                        <div className="relative w-full">
                          <input 
                            type="date" 
                            value={normalizeDateForInput(formSiswa.tanggalLahir)} 
                            onChange={e => setFormSiswa({ ...formSiswa, tanggalLahir: e.target.value })}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                          />
                          <div className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white flex justify-between items-center group focus-within:border-amber-500 transition-colors">
                            <span>
                              {formSiswa.tanggalLahir 
                                ? normalizeDateForInput(formSiswa.tanggalLahir).split('-').reverse().join('/') 
                                : <span className="text-slate-500">dd/mm/yyyy</span>}
                            </span>
                            <Calendar className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-500 transition-colors" />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Jenis Kelamin</label>
                        <select 
                          value={formSiswa.jenisKelamin} 
                          onChange={e => setFormSiswa({ ...formSiswa, jenisKelamin: e.target.value as 'L' | 'P' })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                        >
                          <option value="L">Laki-laki (L)</option>
                          <option value="P">Perempuan (P)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Agama</label>
                        <select 
                          value={formSiswa.agama || 'Islam'} 
                          onChange={e => setFormSiswa({ ...formSiswa, agama: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                        >
                          <option value="Islam">Islam</option>
                          <option value="Kristen">Kristen</option>
                          <option value="Katolik">Katolik</option>
                          <option value="Hindu">Hindu</option>
                          <option value="Buddha">Buddha</option>
                          <option value="Konghucu">Konghucu</option>
                        </select>
                      </div>
                    </div>


                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Alamat Tempat Tinggal</label>
                      <input 
                        type="text" 
                        placeholder="contoh: Jl. Merdeka No. 12"
                        value={formSiswa.alamat} 
                        onChange={e => setFormSiswa({ ...formSiswa, alamat: e.target.value, alamatLengkap: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>
                  </div>

                  {/* BAGIAN II: FISIK & KELUARGA SISWA */}
                  <div className="border-t border-slate-800/80 pt-4 space-y-3">
                    <h4 className="text-[11px] font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" /> 2. Data Fisik & Keluarga
                    </h4>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Anak Ke-</label>
                        <input 
                          type="number" 
                          min={1}
                          value={formSiswa.anakKe || 1} 
                          onChange={e => setFormSiswa({ ...formSiswa, anakKe: parseInt(e.target.value) || 1 })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Jumlah Saudara Kandung</label>
                        <input 
                          type="number" 
                          min={0}
                          value={formSiswa.jumlahSaudara || 0} 
                          onChange={e => setFormSiswa({ ...formSiswa, jumlahSaudara: parseInt(e.target.value) || 0 })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Berat Badan (kg)</label>
                        <input 
                          type="number" 
                          min={0}
                          value={formSiswa.beratBadan || 0} 
                          onChange={e => setFormSiswa({ ...formSiswa, beratBadan: parseInt(e.target.value) || 0 })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Tinggi Badan (cm)</label>
                        <input 
                          type="number" 
                          min={0}
                          value={formSiswa.tinggiBadan || 0} 
                          onChange={e => setFormSiswa({ ...formSiswa, tinggiBadan: parseInt(e.target.value) || 0 })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>
                  </div>

                  {/* BAGIAN III: IDENTITAS ORANG TUA / WALI */}
                  <div className="border-t border-slate-800/80 pt-4 space-y-4">
                    <h4 className="text-[11px] font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5" /> 3. Identitas Ayah Kandung
                    </h4>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Nama Lengkap Ayah</label>
                        <input 
                          type="text" 
                          placeholder="Nama Lengkap Ayah"
                          value={formSiswa.namaAyah || ''} 
                          onChange={e => setFormSiswa({ ...formSiswa, namaAyah: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">NIK Ayah (16 Digit)</label>
                        <input 
                          type="text" 
                          placeholder="NIK 16 digit"
                          value={formSiswa.nikAyah || ''} 
                          onChange={e => setFormSiswa({ ...formSiswa, nikAyah: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Tempat Lahir Ayah</label>
                        <input 
                          type="text" 
                          placeholder="contoh: Bandung"
                          value={formSiswa.tempatLahirAyah || ''} 
                          onChange={e => setFormSiswa({ ...formSiswa, tempatLahirAyah: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Tanggal Lahir Ayah</label>
                        <input 
                          type="date" 
                          value={normalizeDateForInput(formSiswa.tanggalLahirAyah)} 
                          onChange={e => setFormSiswa({ ...formSiswa, tanggalLahirAyah: e.target.value })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400">Pendidikan Ayah</label>
                        <select 
                          value={formSiswa.pendidikanAyah || 'SMA / Sederajat'} 
                          onChange={e => setFormSiswa({ ...formSiswa, pendidikanAyah: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                        >
                          <option value="SD">SD</option>
                          <option value="SMP">SMP</option>
                          <option value="SMA / Sederajat">SMA / Sederajat</option>
                          <option value="Diploma">Diploma</option>
                          <option value="Sarjana (S1)">Sarjana (S1)</option>
                          <option value="Magister (S2)/Doktor">Magister / Doktor</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400">Pekerjaan Ayah</label>
                        <input 
                          type="text" 
                          placeholder="PNS / Wiraswasta"
                          value={formSiswa.pekerjaanAyah || ''} 
                          onChange={e => setFormSiswa({ ...formSiswa, pekerjaanAyah: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400">No. Telepon Ayah</label>
                        <input 
                          type="text" 
                          placeholder="0812..."
                          value={formSiswa.teleponAyah || ''} 
                          onChange={e => setFormSiswa({ ...formSiswa, teleponAyah: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>

                    <div className="border-t border-slate-800/80 pt-4 space-y-4">
                      <h4 className="text-[11px] font-bold text-amber-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Home className="w-3.5 h-3.5" /> 4. Identitas Ibu Kandung
                      </h4>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-400">Nama Lengkap Ibu</label>
                          <input 
                            type="text" 
                            placeholder="Nama Lengkap Ibu"
                            value={formSiswa.namaIbu || ''} 
                            onChange={e => setFormSiswa({ ...formSiswa, namaIbu: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-400">NIK Ibu (16 Digit)</label>
                          <input 
                            type="text" 
                            placeholder="NIK 16 digit"
                            value={formSiswa.nikIbu || ''} 
                            onChange={e => setFormSiswa({ ...formSiswa, nikIbu: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-400">Tempat Lahir Ibu</label>
                          <input 
                            type="text" 
                            placeholder="contoh: Jakarta"
                            value={formSiswa.tempatLahirIbu || ''} 
                            onChange={e => setFormSiswa({ ...formSiswa, tempatLahirIbu: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-400">Tanggal Lahir Ibu</label>
                          <input 
                            type="date" 
                            value={normalizeDateForInput(formSiswa.tanggalLahirIbu)} 
                            onChange={e => setFormSiswa({ ...formSiswa, tanggalLahirIbu: e.target.value })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400">Pendidikan Ibu</label>
                          <select 
                            value={formSiswa.pendidikanIbu || 'SMA / Sederajat'} 
                            onChange={e => setFormSiswa({ ...formSiswa, pendidikanIbu: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                          >
                            <option value="SD">SD</option>
                            <option value="SMP">SMP</option>
                            <option value="SMA / Sederajat">SMA / Sederajat</option>
                            <option value="Diploma">Diploma</option>
                            <option value="Sarjana (S1)">Sarjana (S1)</option>
                            <option value="Magister (S2)/Doktor">Magister / Doktor</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400">Pekerjaan Ibu</label>
                          <input 
                            type="text" 
                            placeholder="Ibu Rumah Tangga / PNS"
                            value={formSiswa.pekerjaanIbu || ''} 
                            onChange={e => setFormSiswa({ ...formSiswa, pekerjaanIbu: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400">No. Telepon Ibu</label>
                          <input 
                            type="text" 
                            placeholder="0812..."
                            value={formSiswa.teleponIbu || ''} 
                            onChange={e => setFormSiswa({ ...formSiswa, teleponIbu: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                      </div>
                    </div>


                  </div>
                </>
              )}

              {subTab === 'guru' && (() => {
                // Combine master database mapel list + rich national curriculum subjects
                const masterSchoolMapels = activeMapelList.map(m => m.namaMapel);

                const nationalSubjectsGrouped: { [group: string]: string[] } = {
                  'Pendidikan Agama & Budi Pekerti': [
                    'Pendidikan Agama Islam',
                    'Pendidikan Agama Kristen',
                    'Pendidikan Agama Katolik',
                    'Pendidikan Agama Hindu',
                    'Pendidikan Agama Buddha',
                    'Pendidikan Agama Konghucu',
                    'Tahfidz & Tilawah Al-Qur\'an',
                    'Fiqih',
                    'Akidah Akhlak',
                    'Sejarah Kebudayaan Islam (SKI)',
                    'Al-Qur\'an Hadis'
                  ],
                  'Bahasa & Komunikasi': [
                    'Bahasa Indonesia',
                    'Bahasa Indonesia Tingkat Lanjut',
                    'Bahasa Inggris',
                    'Bahasa Inggris Komunikasi & TOEFL',
                    'Bahasa Arab',
                    'Bahasa Daerah / Sunda / Jawa',
                    'Bahasa Mandarin',
                    'Bahasa Jepang'
                  ],
                  'Matematika & Ilmu Pengetahuan Alam (MIPA)': [
                    'Matematika',
                    'Matematika Tingkat Lanjut',
                    'Ilmu Pengetahuan Alam (IPA)',
                    'Fisika',
                    'Kimia',
                    'Biologi',
                    'Biologi & Lingkungan Hidup'
                  ],
                  'Ilmu Pengetahuan Sosial & Kewarganegaraan': [
                    'Ilmu Pengetahuan Sosial (IPS)',
                    'Pendidikan Pancasila / PKn',
                    'Sejarah Indonesia',
                    'Sejarah Peminatan',
                    'Geografi',
                    'Sosiologi',
                    'Ekonomi & Bisnis',
                    'Akuntansi'
                  ],
                  'Informatika, Vokasi & Prakarya': [
                    'Informatika',
                    'Teknologi Informasi & Komunikasi (TIK)',
                    'Prakarya & Kewirausahaan (PKWU)',
                    'Robotika & Coding',
                    'Desain Komunikasi Visual (DKV)'
                  ],
                  'Seni, Olahraga & Bimbingan': [
                    'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
                    'Seni Budaya',
                    'Seni Musik',
                    'Seni Rupa',
                    'Seni Tari',
                    'Seni Teater',
                    'Bimbingan Konseling (BK)',
                    'Guru Kelas / Tematik SD-SMP'
                  ]
                };

                const availableJabatanOptions = [
                  'Kepala Sekolah',
                  'Guru Pembina / Wakasek Kurikulum',
                  'Wakasek Kesiswaan',
                  'Wakasek Sarana Prasarana',
                  'Wakasek Hubungan Masyarakat',
                  'Guru Mata Pelajaran',
                  'Guru Kelas / Wali Kelas',
                  'Kepala Laboratorium Komputer',
                  'Kepala Laboratorium IPA',
                  'Kepala Perpustakaan',
                  'Pembina OSIS',
                  'Koordinator BK'
                ];

                const jabatanOptionsToRender = Array.from(new Set([
                  ...(formGuru.jabatan ? [formGuru.jabatan] : []),
                  ...availableJabatanOptions
                ])).filter(Boolean);

                // Current selected mapels as array
                const currentSelectedMapels = formGuru.mataPelajaran 
                  ? formGuru.mataPelajaran.split(',').map(m => m.trim()).filter(Boolean)
                  : [];

                const handleAddSubject = (subjectName: string) => {
                  const trimmed = subjectName.trim();
                  if (!trimmed) return;
                  if (!currentSelectedMapels.some(m => m.toLowerCase() === trimmed.toLowerCase())) {
                    const updated = [...currentSelectedMapels, trimmed];
                    setFormGuru({ ...formGuru, mataPelajaran: updated.join(', ') });
                  }
                  setCustomMapelInput('');
                };

                const handleRemoveSubject = (subjectName: string) => {
                  const updated = currentSelectedMapels.filter(m => m.toLowerCase() !== subjectName.toLowerCase());
                  setFormGuru({ ...formGuru, mataPelajaran: updated.join(', ') });
                };

                const handleQuickSelectSingle = (subjectName: string) => {
                  setFormGuru({ ...formGuru, mataPelajaran: subjectName });
                };

                return (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">NUPTK / NIP</label>
                        <input 
                          type="text" 
                          required 
                          placeholder="contoh: 19850115..."
                          value={formGuru.nip} 
                          onChange={e => setFormGuru({ ...formGuru, nip: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">NIK (Opsional)</label>
                        <input 
                          type="text" 
                          placeholder="317101..."
                          value={formGuru.nik || ''} 
                          onChange={e => setFormGuru({ ...formGuru, nik: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Nama Lengkap & Gelar</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="contoh: Drs. Ahmad Dahlan, M.Pd."
                        value={formGuru.nama} 
                        onChange={e => setFormGuru({ ...formGuru, nama: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>

                    {/* Enhanced Mata Pelajaran Selection Block */}
                    <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-xs font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                            <BookOpen className="w-3.5 h-3.5 text-amber-400" /> Mata Pelajaran yang Diampu
                          </label>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            Pilih dari master database sekolah, kurikulum nasional, atau ketik mapel kustom. Guru dapat mengampu lebih dari 1 mapel.
                          </p>
                        </div>
                        {currentSelectedMapels.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setFormGuru({ ...formGuru, mataPelajaran: '' })}
                            className="text-[10px] text-rose-400 hover:text-rose-300 font-semibold px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20"
                          >
                            Reset Pilihan
                          </button>
                        )}
                      </div>

                      {/* Selected Mapels Pills */}
                      <div className="p-2.5 bg-[#121212] border border-slate-800/80 rounded-lg min-h-[44px] flex flex-wrap items-center gap-1.5">
                        {currentSelectedMapels.length === 0 ? (
                          <span className="text-xs text-slate-500 italic flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-slate-600" /> Belum ada mata pelajaran dipilih. Pilih dari daftar di bawah atau ketik langsung.
                          </span>
                        ) : (
                          currentSelectedMapels.map((subject, sIdx) => (
                            <span 
                              key={sIdx}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/15 text-purple-300 border border-purple-500/30 text-xs font-bold shadow-sm"
                            >
                              <span>{subject}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveSubject(subject)}
                                className="hover:bg-purple-500/30 text-purple-400 hover:text-white rounded-full p-0.5 transition-colors"
                                title="Hapus Mata Pelajaran ini"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))
                        )}
                      </div>

                      {/* Select from list & custom input */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        {/* Dropdown Selector */}
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 block mb-1">
                            Pilih dari Daftar Master Mapel:
                          </label>
                          <select 
                            value=""
                            onChange={e => {
                              if (e.target.value) {
                                handleAddSubject(e.target.value);
                              }
                            }}
                            className="w-full p-2 bg-[#121212] border border-slate-700 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                          >
                            <option value="">-- + Pilih & Tambahkan Mapel --</option>
                            
                            {/* Master School Mapels */}
                            {masterSchoolMapels.length > 0 && (
                              <optgroup label="⭐ Master Mapel Terdaftar di Sekolah">
                                {Array.from(new Set(masterSchoolMapels)).map(m => (
                                  <option key={`master-${m}`} value={m}>
                                    {m} {currentSelectedMapels.includes(m) ? '(Sudah dipilih)' : ''}
                                  </option>
                                ))}
                              </optgroup>
                            )}

                            {/* Grouped National Subjects */}
                            {Object.entries(nationalSubjectsGrouped).map(([groupTitle, subjects]) => (
                              <optgroup key={groupTitle} label={`📚 ${groupTitle}`}>
                                {subjects.map(subj => (
                                  <option key={subj} value={subj}>
                                    {subj} {currentSelectedMapels.includes(subj) ? '(Sudah dipilih)' : ''}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>

                        {/* Custom Mapel Input */}
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 block mb-1">
                            Atau Ketik Mapel Baru / Kustom:
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              placeholder="Ketik nama mapel baru..."
                              value={customMapelInput}
                              onChange={e => setCustomMapelInput(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddSubject(customMapelInput);
                                }
                              }}
                              className="w-full p-2 bg-[#121212] border border-slate-700 text-white rounded-lg text-xs focus:outline-none focus:border-amber-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddSubject(customMapelInput)}
                              disabled={!customMapelInput.trim()}
                              className="px-3 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:hover:bg-amber-600 text-white font-bold text-xs rounded-lg transition-all shrink-0 flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" /> Tambah
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Quick Chips of Master School Subjects */}
                      {masterSchoolMapels.length > 0 && (
                        <div className="pt-1 border-t border-slate-800/80">
                          <p className="text-[10px] text-slate-500 mb-1.5 font-semibold">
                            Rekomendasi Cepat (Klik untuk memilih):
                          </p>
                          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                            {Array.from(new Set(masterSchoolMapels)).slice(0, 8).map(m => {
                              const isSelected = currentSelectedMapels.includes(m);
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => isSelected ? handleRemoveSubject(m) : handleAddSubject(m)}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-all ${
                                    isSelected 
                                      ? 'bg-purple-600 text-white border-purple-500 shadow-sm' 
                                      : 'bg-slate-900/90 text-slate-400 border-slate-700 hover:border-slate-500 hover:text-slate-200'
                                  }`}
                                >
                                  {isSelected ? '✓ ' : '+ '}{m}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Jabatan / Tugas Tambahan</label>
                        <select 
                          required 
                          value={formGuru.jabatan} 
                          onChange={e => setFormGuru({ ...formGuru, jabatan: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-semibold focus:outline-none focus:border-amber-500" 
                        >
                          <option value="">-- Pilih Jabatan / Tugas --</option>
                          {jabatanOptionsToRender.map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Status Pegawai</label>
                        <select 
                          value={formGuru.status} 
                          onChange={e => setFormGuru({ ...formGuru, status: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                        >
                          <option value="PNS">PNS</option>
                          <option value="PPPK">PPPK</option>
                          <option value="GTY">Guru Tetap Yayasan (GTY)</option>
                          <option value="GTT">Guru Tidak Tetap (GTT)</option>
                          <option value="Honorer">Honorer</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Tempat Lahir</label>
                        <input 
                          type="text" 
                          value={formGuru.tempatLahir || ''} 
                          onChange={e => setFormGuru({ ...formGuru, tempatLahir: e.target.value })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Tanggal Lahir</label>
                        <input 
                          type="date" 
                          value={normalizeDateForInput(formGuru.tanggalLahir)} 
                          onChange={e => setFormGuru({ ...formGuru, tanggalLahir: e.target.value })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Jenis Kelamin</label>
                        <select 
                          value={formGuru.jenisKelamin || 'L'} 
                          onChange={e => setFormGuru({ ...formGuru, jenisKelamin: e.target.value as 'L' | 'P' })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold"
                        >
                          <option value="L">Laki-laki (L)</option>
                          <option value="P">Perempuan (P)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Agama</label>
                        <select 
                          value={formGuru.agama || 'Islam'} 
                          onChange={e => setFormGuru({ ...formGuru, agama: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                        >
                          <option value="Islam">Islam</option>
                          <option value="Kristen">Kristen</option>
                          <option value="Katolik">Katolik</option>
                          <option value="Hindu">Hindu</option>
                          <option value="Buddha">Buddha</option>
                          <option value="Konghucu">Konghucu</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">Email</label>
                        <input 
                          type="email" 
                          required 
                          value={formGuru.email} 
                          onChange={e => setFormGuru({ ...formGuru, email: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400">No. HP / WhatsApp</label>
                        <input 
                          type="text" 
                          required 
                          value={formGuru.telepon} 
                          onChange={e => setFormGuru({ ...formGuru, telepon: e.target.value as any })}
                          className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                        />
                      </div>
                    </div>
                    {/* Akun Login Guru */}
                    <div className="mt-3 p-3 bg-amber-500/5 border border-amber-500/25 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5" /> Akun Login Guru
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const creds = generateSingleGuruCredential(
                              {
                                id: editingId || '',
                                nama: formGuru.nama || 'guru',
                                nip: formGuru.nip,
                                nik: formGuru.nik,
                                email: formGuru.email,
                                tanggalLahir: formGuru.tanggalLahir
                              },
                              guruList
                            );
                            setFormGuru(prev => ({
                              ...prev,
                              username: creds.username,
                              password: creds.password
                            }));
                          }}
                          className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors"
                          title="Buat username unik dan password otomatis dari data guru"
                        >
                          <Sparkles className="w-3 h-3" /> Generate Otomatis
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-slate-400">Username Akun</label>
                          <input 
                            type="text" 
                            placeholder="username_guru"
                            value={formGuru.username || ''} 
                            onChange={e => setFormGuru({ ...formGuru, username: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-400">Password Akun</label>
                          <input 
                            type="text" 
                            placeholder="password"
                            value={formGuru.password || ''} 
                            onChange={e => setFormGuru({ ...formGuru, password: e.target.value as any })}
                            className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-amber-500" 
                          />
                        </div>
                      </div>
                    </div>
                  </>
                );
              })()}

              {subTab === 'staf' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">NIK Staf</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="317101..."
                        value={formStaf.nik} 
                        onChange={e => setFormStaf({ ...formStaf, nik: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Status Pegawai</label>
                      <select 
                        value={formStaf.status} 
                        onChange={e => setFormStaf({ ...formStaf, status: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold"
                      >
                        <option value="Tetap">Tetap</option>
                        <option value="Kontrak">Kontrak</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Nama Lengkap</label>
                    <input 
                      type="text" 
                      required 
                      value={formStaf.nama} 
                      onChange={e => setFormStaf({ ...formStaf, nama: e.target.value as any })}
                      className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Bagian / Divisi</label>
                    <select 
                      value={formStaf.bagian} 
                      onChange={e => setFormStaf({ ...formStaf, bagian: e.target.value as any })}
                      className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                    >
                      <option value="Bendahara / Keuangan">Bendahara / Keuangan</option>
                      <option value="Tata Usaha">Tata Usaha</option>
                      <option value="Perpustakaan">Perpustakaan</option>
                      <option value="Sarana & Prasarana (TUK)">Sarana & Prasarana (TUK)</option>
                      <option value="Kebersihan & Keamanan">Kebersihan & Keamanan</option>
                      <option value="Teknologi Informasi (IT)">Teknologi Informasi (IT)</option>
                      <option value="Administrasi Akademik">Administrasi Akademik</option>
                      <option value="Humas & Layanan Siswa">Humas & Layanan Siswa</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Tempat Lahir</label>
                      <input 
                        type="text" 
                        value={formStaf.tempatLahir || ''} 
                        onChange={e => setFormStaf({ ...formStaf, tempatLahir: e.target.value })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Tanggal Lahir</label>
                      <input 
                        type="date" 
                        value={normalizeDateForInput(formStaf.tanggalLahir)} 
                        onChange={e => setFormStaf({ ...formStaf, tanggalLahir: e.target.value })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Jenis Kelamin</label>
                      <select 
                        value={formStaf.jenisKelamin || 'L'} 
                        onChange={e => setFormStaf({ ...formStaf, jenisKelamin: e.target.value as 'L' | 'P' })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold"
                      >
                        <option value="L">Laki-laki (L)</option>
                        <option value="P">Perempuan (P)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Agama</label>
                      <select 
                        value={formStaf.agama || 'Islam'} 
                        onChange={e => setFormStaf({ ...formStaf, agama: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                      >
                        <option value="Islam">Islam</option>
                        <option value="Kristen">Kristen</option>
                        <option value="Katolik">Katolik</option>
                        <option value="Hindu">Hindu</option>
                        <option value="Buddha">Buddha</option>
                        <option value="Konghucu">Konghucu</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Email</label>
                      <input 
                        type="email" 
                        required 
                        value={formStaf.email} 
                        onChange={e => setFormStaf({ ...formStaf, email: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">No. HP / WhatsApp</label>
                      <input 
                        type="text" 
                        required 
                        value={formStaf.telepon} 
                        onChange={e => setFormStaf({ ...formStaf, telepon: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Username Akun</label>
                      <input 
                        type="text" 
                        placeholder="username_staf"
                        value={formStaf.username || ''} 
                        onChange={e => setFormStaf({ ...formStaf, username: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Password Akun</label>
                      <input 
                        type="text" 
                        placeholder="password"
                        value={formStaf.password || ''} 
                        onChange={e => setFormStaf({ ...formStaf, password: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                  </div>
                </>
              )}

              {subTab === 'rombel' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Nama Rombel / Kelas</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="contoh: VIII - Al Biruni, 7-A"
                        value={formRombel.namaRombel} 
                        onChange={e => setFormRombel({ ...formRombel, namaRombel: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Tingkat Kelas</label>
                      <select 
                        value={formRombel.tingkatKelas} 
                        onChange={e => setFormRombel({ ...formRombel, tingkatKelas: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold"
                      >
                        <option value="Kelas 7">Kelas 7</option>
                        <option value="Kelas 8">Kelas 8</option>
                        <option value="Kelas 9">Kelas 9</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Jurusan / Peminatan</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="contoh: MIPA, IPS, Umum"
                        value={formRombel.jurusanPeminatan} 
                        onChange={e => setFormRombel({ ...formRombel, jurusanPeminatan: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Kurikulum</label>
                      <select 
                        value={formRombel.kurikulum} 
                        onChange={e => setFormRombel({ ...formRombel, kurikulum: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold"
                      >
                        <option value="Kurikulum Merdeka">Kurikulum Merdeka</option>
                        <option value="Kurikulum 2013">Kurikulum 2013</option>
                        <option value="KTSP 2006">KTSP 2006</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Wali Kelas</label>
                      <select 
                        value={formRombel.waliKelasNama} 
                        onChange={e => setFormRombel({ ...formRombel, waliKelasNama: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold"
                      >
                        <option value="">-- Pilih Wali Kelas --</option>
                        {guruList.map(g => (
                          <option key={g.id} value={g.nama}>{g.nama} ({g.mataPelajaran || 'Guru'})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Ruangan Kelas</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="contoh: Ruang R.101 (Gedung A)"
                        value={formRombel.ruangan} 
                        onChange={e => setFormRombel({ ...formRombel, ruangan: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Tahun Ajaran</label>
                      <input 
                        type="text" 
                        required 
                        value={formRombel.tahunAjaran} 
                        onChange={e => setFormRombel({ ...formRombel, tahunAjaran: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Semester</label>
                      <select 
                        value={formRombel.semester} 
                        onChange={e => setFormRombel({ ...formRombel, semester: e.target.value as 'Ganjil' | 'Genap' })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Kapasitas Maks</label>
                      <input 
                        type="number" 
                        required 
                        min={1}
                        max={60}
                        value={formRombel.kapasitas} 
                        onChange={e => setFormRombel({ ...formRombel, kapasitas: parseInt(e.target.value) || 36 })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white" 
                      />
                    </div>
                  </div>

                  {/* Student Selection for Rombel */}
                  <div className="border-t border-slate-800/80 pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                        <Users className="w-4 h-4" /> Anggota Rombel ({selectedSiswaIdsForRombel.length} Siswa)
                      </h4>
                      <span className="text-[10px] text-slate-500 font-medium">Maks. Kapasitas: {formRombel.kapasitas}</span>
                    </div>

                    <div className="bg-[#181818] p-3 rounded-xl border border-slate-800 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {/* Search field for available students */}
                        <div>
                          <label className="text-[10px] text-slate-500 block mb-0.5">Cari Nama / NISN Siswa</label>
                          <input
                            type="text"
                            placeholder="Ketik untuk memfilter..."
                            value={studentSearchInput}
                            onChange={e => setStudentSearchInput(e.target.value)}
                            className="w-full p-1.5 bg-[#121212] border border-slate-700 text-white rounded text-[11px] focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        {/* Dropdown list of available students */}
                        <div>
                          <label className="text-[10px] text-slate-500 block mb-0.5">Pilih Siswa untuk Ditambahkan</label>
                          <select
                            value=""
                            onChange={e => {
                              const val = e.target.value;
                              if (val) {
                                if (selectedSiswaIdsForRombel.length >= formRombel.kapasitas) {
                                  showToast(`Kapasitas maksimal kelas (${formRombel.kapasitas} siswa) sudah tercapai!`, 'warning');
                                  return;
                                }
                                setSelectedSiswaIdsForRombel(prev => [...prev, val]);
                                setStudentSearchInput('');
                              }
                            }}
                            className="w-full p-1.5 bg-[#121212] border border-slate-700 text-white rounded text-[11px] focus:outline-none focus:border-amber-500"
                          >
                            <option value="">-- Pilih & Tambahkan Siswa --</option>
                            {siswaList
                              .filter(s => {
                                const otherRombels = activeRombelList.filter(r => r.id !== editingId);
                                const isSiswaInOtherRombel = otherRombels.some(r => isStudentInRombel(s, r));
                                return !isSiswaInOtherRombel && !selectedSiswaIdsForRombel.includes(s.id);
                              })
                              .filter(s => {
                                const q = studentSearchInput.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  (s.nama || '').toLowerCase().includes(q) ||
                                  (s.nisn || '').toLowerCase().includes(q) ||
                                  (s.nis || '').toLowerCase().includes(q)
                                );
                              })
                              .map(s => (
                                <option key={s.id} value={s.id}>
                                  {s.nama} ({s.nisn || s.nis || '-'}) {s.kelas && s.kelas !== 'Belum Ada Kelas' ? `[${s.kelas}]` : '[Belum Ada Kelas]'}
                                </option>
                              ))
                            }
                          </select>
                        </div>
                      </div>

                      {/* Enrolled students grid */}
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                        {selectedSiswaIdsForRombel.map(id => {
                          const student = siswaList.find(s => s.id === id);
                          if (!student) return null;
                          return (
                            <div key={student.id} className="p-2 bg-[#121212] border border-slate-800 rounded-lg flex items-center justify-between text-xs hover:border-slate-700 transition-colors">
                              <div className="flex items-center gap-2">
                                <img
                                  src={student.fotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                                  alt={student.nama}
                                  className="w-6 h-6 rounded-full object-cover border border-slate-700"
                                  referrerPolicy="no-referrer"
                                />
                                <div>
                                  <span className="font-bold text-slate-200">{student.nama}</span>
                                  <span className="text-slate-500 text-[10px] ml-1.5 font-mono">({student.nisn || student.nis})</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSiswaIdsForRombel(prev => prev.filter(item => item !== id));
                                }}
                                className="text-slate-400 hover:text-rose-400 p-1 rounded-lg hover:bg-slate-800 transition-colors"
                                title="Keluarkan dari Rombel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                        {selectedSiswaIdsForRombel.length === 0 && (
                          <div className="p-3 text-center text-xs text-slate-500">
                            Belum ada siswa dalam rombel ini. Pilih siswa dari dropdown di atas.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Ketua Kelas (Opsional)</label>
                    <select 
                      value={formRombel.ketuaKelasNama || ''} 
                      onChange={e => setFormRombel({ ...formRombel, ketuaKelasNama: e.target.value as any })}
                      className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                    >
                      <option value="">-- Pilih Ketua Kelas --</option>
                      {selectedSiswaIdsForRombel.map(id => {
                        const s = siswaList.find(item => item.id === id);
                        if (!s) return null;
                        return (
                          <option key={s.id} value={s.nama}>{s.nama}</option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Catatan / Deskripsi</label>
                    <textarea 
                      rows={2}
                      placeholder="Catatan khusus rombel..."
                      value={formRombel.catatan || ''} 
                      onChange={e => setFormRombel({ ...formRombel, catatan: e.target.value as any })}
                      className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white resize-none focus:outline-none" 
                    />
                  </div>
                </>
              )}

              {subTab === 'mapel' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Kode Mata Pelajaran</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="contoh: MP-MAT-01"
                        value={formMapel.kodeMapel} 
                        onChange={e => setFormMapel({ ...formMapel, kodeMapel: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Nama Mata Pelajaran</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="contoh: Matematika Wajib"
                        value={formMapel.namaMapel} 
                        onChange={e => setFormMapel({ ...formMapel, namaMapel: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Kategori Mapel</label>
                      <select 
                        value={formMapel.kategori} 
                        onChange={e => setFormMapel({ ...formMapel, kategori: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                      >
                        <option value="Wajib Umum">Wajib Umum</option>
                        <option value="Peminatan MIPA">Peminatan MIPA</option>
                        <option value="Peminatan IPS">Peminatan IPS</option>
                        <option value="Muatan Lokal">Muatan Lokal</option>
                        <option value="Informatika & Teknologi">Informatika & Teknologi</option>
                        <option value="Pilihan">Pilihan</option>
                        <option value="Vokasional">Vokasional</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 mb-1 block">Tingkat Kelas (Dapat Dipilih Lebih dari Satu)</label>
                      <div className="max-h-36 overflow-y-auto p-2.5 bg-[#181818] border border-slate-800 rounded-xl space-y-1.5">
                        {['Semua Tingkat', 'Kelas 7', 'Kelas 8', 'Kelas 9'].map(tingkat => {
                          const selectedTingkats = formMapel.tingkatKelas ? formMapel.tingkatKelas.split(',').map(s => s.trim()) : [];
                          const isChecked = selectedTingkats.includes(tingkat);
                          return (
                            <label key={tingkat} className="flex items-center gap-2.5 px-2.5 py-1.5 hover:bg-slate-800/80 rounded-lg cursor-pointer text-xs text-slate-200 transition-colors">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  let updated: string[];
                                  if (tingkat === 'Semua Tingkat') {
                                    updated = ['Semua Tingkat'];
                                  } else {
                                    const withoutSemua = selectedTingkats.filter(t => t !== 'Semua Tingkat');
                                    if (withoutSemua.includes(tingkat)) {
                                      updated = withoutSemua.filter(t => t !== tingkat);
                                    } else {
                                      updated = [...withoutSemua, tingkat];
                                    }
                                  }
                                  setFormMapel({ ...formMapel, tingkatKelas: updated.length > 0 ? updated.join(', ') : 'Kelas 7' });
                                }}
                                className="rounded border-slate-700 bg-slate-900 text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                              />
                              <span className="font-semibold">{tingkat}</span>
                            </label>
                          );
                        })}
                      </div>

                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Guru Pengampu</label>
                      {guruList.length > 0 ? (
                        <select 
                          value={guruList.some(g => g.nama === formMapel.guruPengampuNama) ? formMapel.guruPengampuNama : ''} 
                          onChange={e => {
                            const selectedNama = e.target.value;
                            const selectedGuru = guruList.find(g => g.nama === selectedNama);
                            setFormMapel({ 
                              ...formMapel, 
                              guruPengampuNama: selectedNama,
                              nipGuru: selectedGuru ? (selectedGuru.nip || '-') : '-'
                            });
                          }}
                          className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500 mb-1.5"
                        >
                          <option value="">-- Pilih dari Daftar Guru --</option>
                          {guruList.map(g => (
                            <option key={g.id} value={g.nama}>{g.nama} ({g.nip || 'GTY'})</option>
                          ))}
                        </select>
                      ) : null}
                      <input
                        type="text"
                        required
                        placeholder="Atau ketik nama guru pengampu..."
                        value={formMapel.guruPengampuNama}
                        onChange={e => setFormMapel({ ...formMapel, guruPengampuNama: e.target.value })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Alokasi JP / Minggu</label>
                      <input 
                        type="number" 
                        required 
                        min={1}
                        max={24}
                        value={formMapel.alokasiJamPerMinggu} 
                        onChange={e => setFormMapel({ ...formMapel, alokasiJamPerMinggu: parseInt(e.target.value) || 2 })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">KKM</label>
                      <input 
                        type="number" 
                        required 
                        min={0}
                        max={100}
                        value={formMapel.kkm} 
                        onChange={e => setFormMapel({ ...formMapel, kkm: parseInt(e.target.value) || 75 })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Kurikulum</label>
                      <select 
                        value={formMapel.kurikulum} 
                        onChange={e => setFormMapel({ ...formMapel, kurikulum: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-amber-500"
                      >
                        <option value="Kurikulum Merdeka">Kurikulum Merdeka</option>
                        <option value="Kurikulum 2013">Kurikulum 2013</option>
                        <option value="KTSP 2006">KTSP 2006</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Catatan Tambahan</label>
                    <textarea 
                      rows={2}
                      placeholder="Catatan mapel..."
                      value={formMapel.catatan || ''} 
                      onChange={e => setFormMapel({ ...formMapel, catatan: e.target.value as any })}
                      className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white resize-none focus:outline-none focus:border-amber-500" 
                    />
                  </div>

                  {/* Jadwal & Rombel Assignments */}
                  <div className="border-t border-slate-800/80 pt-3 space-y-3">
                    <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                      <Calendar className="w-4 h-4" /> Kelas Target & Jadwal Mengajar
                    </h4>

                    {/* Current schedules list */}
                    {formMapel.jadwalMengajar.length === 0 ? (
                      <div className="p-2 bg-[#181818] border border-slate-800 text-center text-xs text-slate-500 rounded-lg">
                        Belum ada kelas pengajaran atau jadwal mengajar.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                        {formMapel.jadwalMengajar.map((jadwal, idx) => (
                          <div 
                            key={jadwal.id || idx}
                            className="p-2 bg-[#181818] border border-slate-800 rounded-lg flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold">
                                {jadwal.hari}
                              </span>
                              <span className="font-mono text-slate-300">
                                {jadwal.jamMulai}-{jadwal.jamSelesai}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20 text-[10px] font-bold">
                                {jadwal.kelasTarget}
                              </span>
                              {jadwal.ruangan && (
                                <span className="text-slate-400 text-[11px] truncate max-w-[80px]">
                                  ({jadwal.ruangan})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setFormMapel({
                                  ...formMapel,
                                  jadwalMengajar: formMapel.jadwalMengajar.filter((_, i) => i !== idx)
                                });
                              }}
                              className="text-slate-500 hover:text-rose-400 font-bold transition-colors ml-2"
                              title="Hapus Kelas & Jadwal Ini"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Schedule Builder Inputs */}
                    <div className="bg-[#181818] p-3 rounded-xl border border-slate-800 space-y-2">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                        + Tambah Kelas & Sesi Mengajar Baru
                      </span>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-500 block mb-0.5">Hari</label>
                          <select
                            value={newScheduleHari}
                            onChange={e => setNewScheduleHari(e.target.value)}
                            className="w-full p-1.5 bg-[#121212] border border-slate-700 text-white rounded text-[11px]"
                          >
                            <option value="Senin">Senin</option>
                            <option value="Selasa">Selasa</option>
                            <option value="Rabu">Rabu</option>
                            <option value="Kamis">Kamis</option>
                            <option value="Jumat">Jumat</option>
                            <option value="Sabtu">Sabtu</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-500 block mb-0.5">Kelas / Rombel Pengajaran</label>
                          <select
                            value={newScheduleKelasTarget}
                            onChange={e => setNewScheduleKelasTarget(e.target.value)}
                            className="w-full p-1.5 bg-[#121212] border border-slate-700 text-white rounded text-[11px]"
                          >
                            <option value="">-- Pilih Rombel --</option>
                            {activeRombelList.map(r => (
                              <option key={r.id} value={r.namaRombel}>{r.namaRombel}</option>
                            ))}
                            <option value="Semua Kelas">Semua Kelas</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-500 block mb-0.5">Jam Mulai</label>
                          <input
                            type="text"
                            placeholder="07:30"
                            value={newScheduleJamMulai}
                            onChange={e => setNewScheduleJamMulai(e.target.value)}
                            className="w-full p-1 bg-[#121212] border border-slate-700 text-white rounded text-[11px] font-mono text-center"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-500 block mb-0.5">Jam Selesai</label>
                          <input
                            type="text"
                            placeholder="09:00"
                            value={newScheduleJamSelesai}
                            onChange={e => setNewScheduleJamSelesai(e.target.value)}
                            className="w-full p-1 bg-[#121212] border border-slate-700 text-white rounded text-[11px] font-mono text-center"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-500 block mb-0.5">Ruangan / Lab</label>
                          <input
                            type="text"
                            placeholder="R.101"
                            value={newScheduleRuangan}
                            onChange={e => setNewScheduleRuangan(e.target.value)}
                            className="w-full p-1 bg-[#121212] border border-slate-700 text-white rounded text-[11px]"
                          />
                        </div>
                      </div>

                      {scheduleError && (
                        <p className="text-[11px] text-rose-400 font-semibold flex items-center gap-1 pt-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {scheduleError}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (!newScheduleKelasTarget) {
                            setScheduleError('Silakan pilih Kelas / Rombel pengajaran terlebih dahulu.');
                            return;
                          }
                          setScheduleError('');
                          const trimmedRoom = newScheduleRuangan.trim();
                          const formattedRoom = trimmedRoom
                            ? trimmedRoom.toLowerCase().startsWith('ruang') || trimmedRoom.toLowerCase().startsWith('lab')
                              ? trimmedRoom
                              : `Ruang ${trimmedRoom}`
                            : 'Ruang Kelas';
                          const newAssignment = {
                            id: `js-${Date.now()}`,
                            hari: newScheduleHari,
                            jamMulai: newScheduleJamMulai || '07:30',
                            jamSelesai: newScheduleJamSelesai || '09:00',
                            kelasTarget: newScheduleKelasTarget,
                            ruangan: formattedRoom
                          };
                          setFormMapel({
                            ...formMapel,
                            jadwalMengajar: [...formMapel.jadwalMengajar, newAssignment]
                          });
                          setNewScheduleRuangan('');
                        }}
                        className="w-full mt-2 py-1.5 bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/30 text-amber-300 text-[10px] font-bold rounded-lg transition-all"
                      >
                        + Tambahkan Kelas & Sesi Ini
                      </button>
                    </div>
                  </div>
                </>
              )}

              {subTab === 'ekskul' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Kode Ekskul *</label>
                      <input 
                        required 
                        placeholder="Contoh: EKS-PMR"
                        value={formEkskul.kodeEkskul} 
                        onChange={e => setFormEkskul({ ...formEkskul, kodeEkskul: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white uppercase font-mono focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Nama Ekstrakurikuler *</label>
                      <input 
                        required 
                        placeholder="Contoh: Palang Merah Remaja"
                        value={formEkskul.namaEkskul} 
                        onChange={e => setFormEkskul({ ...formEkskul, namaEkskul: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Kategori Bidang *</label>
                      <select 
                        value={formEkskul.kategori} 
                        onChange={e => setFormEkskul({ ...formEkskul, kategori: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-emerald-500"
                      >
                        <option value="Olahraga">Olahraga</option>
                        <option value="Seni & Budaya">Seni & Budaya</option>
                        <option value="Keagamaan">Keagamaan</option>
                        <option value="Sains & Teknologi">Sains & Teknologi</option>
                        <option value="Kepanduan & Bela Negara">Kepanduan & Bela Negara</option>
                        <option value="Bahasa & Komunikasi">Bahasa & Komunikasi</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Status Klub *</label>
                      <select 
                        value={formEkskul.status} 
                        onChange={e => setFormEkskul({ ...formEkskul, status: e.target.value as 'Aktif' | 'Nonaktif' })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-emerald-500"
                      >
                        <option value="Aktif">Aktif</option>
                        <option value="Nonaktif">Nonaktif</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3 bg-[#181818] rounded-xl border border-slate-800 space-y-3">
                    <label className="text-[11px] font-bold text-emerald-400 block uppercase tracking-wider">
                      Informasi Pembina / Pelatih
                    </label>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Pilih Guru Pembina atau Tulis Nama</label>
                        <select
                          value={formEkskul.pembinaNama}
                          onChange={e => {
                            const selectedGuru = guruList.find(g => g.nama === e.target.value);
                            setFormEkskul({
                              ...formEkskul,
                              pembinaNama: e.target.value,
                              nipPembina: selectedGuru ? (selectedGuru.nip || '') : formEkskul.nipPembina,
                              kontakPembina: selectedGuru ? (selectedGuru.telepon || '') : formEkskul.kontakPembina
                            });
                          }}
                          className="w-full p-2 bg-[#121212] border border-slate-700 text-white rounded-lg text-xs focus:outline-none focus:border-emerald-500"
                        >
                          <option value="">-- Pilih dari Daftar Guru --</option>
                          {guruList.map(g => (
                            <option key={g.id} value={g.nama}>{g.nama} ({g.mataPelajaran})</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Nama Pembina / Pelatih Luar *</label>
                        <input
                          required
                          placeholder="Nama lengkap pembina"
                          value={formEkskul.pembinaNama}
                          onChange={e => setFormEkskul({ ...formEkskul, pembinaNama: e.target.value as any })}
                          className="w-full p-2 bg-[#121212] border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">NIP / NUPTK Pembina</label>
                        <input
                          placeholder="NIP jika guru tetap"
                          value={formEkskul.nipPembina || ''}
                          onChange={e => setFormEkskul({ ...formEkskul, nipPembina: e.target.value as any })}
                          className="w-full p-2 bg-[#121212] border border-slate-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-1">Kontak Telepon / WA</label>
                        <input
                          placeholder="081234567890"
                          value={formEkskul.kontakPembina || ''}
                          onChange={e => setFormEkskul({ ...formEkskul, kontakPembina: e.target.value as any })}
                          className="w-full p-2 bg-[#121212] border border-slate-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Hari Latihan *</label>
                      <select 
                        value={formEkskul.hariLatihan} 
                        onChange={e => setFormEkskul({ ...formEkskul, hariLatihan: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-emerald-500"
                      >
                        <option value="Senin">Senin</option>
                        <option value="Selasa">Selasa</option>
                        <option value="Rabu">Rabu</option>
                        <option value="Kamis">Kamis</option>
                        <option value="Jumat">Jumat</option>
                        <option value="Sabtu">Sabtu</option>
                        <option value="Minggu">Minggu</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Jam Mulai *</label>
                      <input 
                        type="text"
                        placeholder="15:30"
                        value={formEkskul.jamMulai} 
                        onChange={e => setFormEkskul({ ...formEkskul, jamMulai: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-mono text-center focus:outline-none focus:border-emerald-500" 
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Jam Selesai *</label>
                      <input 
                        type="text"
                        placeholder="17:00"
                        value={formEkskul.jamSelesai} 
                        onChange={e => setFormEkskul({ ...formEkskul, jamSelesai: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-mono text-center focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Tempat / Lokasi Latihan *</label>
                      <input 
                        required 
                        placeholder="Contoh: Lapangan Utama, Ruang Musik"
                        value={formEkskul.tempat} 
                        onChange={e => setFormEkskul({ ...formEkskul, tempat: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Tingkat Kelas Target</label>
                      <select 
                        value={formEkskul.tingkatTarget} 
                        onChange={e => setFormEkskul({ ...formEkskul, tingkatTarget: e.target.value as any })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 text-white rounded-lg text-xs font-semibold focus:outline-none focus:border-emerald-500"
                      >
                        <option value="Semua Tingkat (Kelas 7, 8, 9)">Semua Tingkat (Kelas 7, 8, 9)</option>
                        <option value="Kelas 7 & 8">Kelas 7 & 8</option>
                        <option value="Khusus Kelas 7">Khusus Kelas 7</option>
                        <option value="Khusus Kelas 8">Khusus Kelas 8</option>
                        <option value="Khusus Kelas 9">Khusus Kelas 9</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Kuota Maksimal Siswa</label>
                      <input 
                        type="number"
                        min="1"
                        max="200"
                        value={formEkskul.kuotaMaksimal} 
                        onChange={e => setFormEkskul({ ...formEkskul, kuotaMaksimal: Number(e.target.value) || 30 })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-400">Iuran / Biaya (Rp per Bulan)</label>
                      <input 
                        type="number"
                        min="0"
                        step="5000"
                        placeholder="0 jika gratis"
                        value={formEkskul.biayaIuran} 
                        onChange={e => setFormEkskul({ ...formEkskul, biayaIuran: Number(e.target.value) || 0 })}
                        className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-400">Deskripsi & Program Kerja</label>
                    <textarea 
                      rows={2}
                      placeholder="Uraian singkat program kegiatan, target lomba/prestasi..."
                      value={formEkskul.deskripsi || ''} 
                      onChange={e => setFormEkskul({ ...formEkskul, deskripsi: e.target.value as any })}
                      className="w-full p-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white resize-none focus:outline-none focus:border-emerald-500" 
                    />
                  </div>
                </>
              )}

              </div>

              {modalFormError && (
                <div className="mx-5 mt-3 p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-start gap-2 shrink-0">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{modalFormError}</span>
                </div>
              )}

              <div className="p-5 pt-3 flex justify-end gap-2 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => { setModalFormError(''); setIsModalOpen(false); }}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg text-xs font-bold text-white transition-colors ${
                    subTab === 'rombel' 
                      ? 'bg-indigo-600 hover:bg-indigo-500' 
                      : subTab === 'mapel'
                      ? 'bg-amber-600 hover:bg-amber-500'
                      : subTab === 'ekskul'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-blue-600 hover:bg-blue-500'
                  }`}
                >
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ROMBEL MEMBER DETAIL MODAL */}
      {activeRombelDetail && (() => {
        const detailMembers = getStudentsInRombel(activeRombelDetail);
        const detailCountL = detailMembers.filter(s => s.jenisKelamin === 'L').length;
        const detailCountP = detailMembers.filter(s => s.jenisKelamin === 'P').length;
        const assignableStudents = siswaList
          .filter(s => !isStudentInRombel(s, activeRombelDetail))
          .filter(s => {
            const q = detailStudentSearch.trim().toLowerCase();
            if (!q) return true;
            return (
              (s.nama || '').toLowerCase().includes(q) ||
              (s.nisn || '').toLowerCase().includes(q) ||
              (s.nis || '').toLowerCase().includes(q) ||
              (s.kelas || '').toLowerCase().includes(q)
            );
          });

        return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121212] rounded-2xl max-w-3xl w-full p-6 border border-slate-800 shadow-2xl space-y-5 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-600/20 text-indigo-400 rounded-xl border border-indigo-500/30">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-white text-lg flex items-center gap-2 flex-wrap">
                    Anggota Kelas: {activeRombelDetail.namaRombel}
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold">
                      {activeRombelDetail.tingkatKelas}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Wali Kelas: <span className="text-indigo-300 font-semibold">{activeRombelDetail.waliKelasNama}</span> • Ruangan: {activeRombelDetail.ruangan} • {detailCountL} L / {detailCountP} P
                  </p>
                </div>
              </div>
              <button onClick={() => setActiveRombelDetail(null)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Assign Student Form */}
            <div className="bg-[#181818] p-4 rounded-xl border border-slate-800 space-y-2.5 shrink-0">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-emerald-400" /> Tambahkan atau Pindahkan Siswa ke Kelas Ini
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Filter nama / NISN..."
                  value={detailStudentSearch}
                  onChange={e => setDetailStudentSearch(e.target.value)}
                  className="sm:col-span-4 p-2 bg-[#121212] border border-slate-700 text-white rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <select
                  value={studentToAssign}
                  onChange={e => setStudentToAssign(e.target.value)}
                  className="sm:col-span-5 p-2 bg-[#121212] border border-slate-700 text-white rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">-- Pilih Siswa ({assignableStudents.length} tersedia) --</option>
                  {assignableStudents.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.nama} ({s.nisn || s.nis || '-'}) {s.kelas && s.kelas !== 'Belum Ada Kelas' ? `[${s.kelas}]` : '[Belum Ada Kelas]'}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (studentToAssign) {
                      if (detailMembers.length >= activeRombelDetail.kapasitas) {
                        showToast(`Kapasitas kelas ${activeRombelDetail.namaRombel} (${activeRombelDetail.kapasitas} siswa) sudah penuh.`, 'warning');
                        return;
                      }
                      const targetSiswa = siswaList.find(s => s.id === studentToAssign);
                      setSiswaList(prev => prev.map(s => s.id === studentToAssign ? {
                        ...s,
                        kelas: activeRombelDetail.namaRombel,
                        tingkatKelas: activeRombelDetail.tingkatKelas,
                        rombel: activeRombelDetail.namaRombel
                      } : s));
                      setStudentToAssign('');
                      setDetailStudentSearch('');
                      if (targetSiswa) {
                        showToast(`${targetSiswa.nama} ditambahkan ke kelas ${activeRombelDetail.namaRombel}.`, 'success');
                      }
                    }
                  }}
                  disabled={!studentToAssign}
                  className="sm:col-span-3 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-lg text-xs transition-all flex items-center gap-1.5 justify-center shrink-0 shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Tambahkan
                </button>
              </div>
            </div>

            {/* Enrolled Students Table */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Daftar Siswa Terdaftar ({detailMembers.length} / {activeRombelDetail.kapasitas} Siswa)
                </h4>
              </div>

              {detailMembers.length === 0 ? (
                <div className="text-center py-8 bg-[#181818] rounded-xl border border-slate-800">
                  <Users className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-xs text-slate-400">Belum ada siswa yang terdaftar di kelas ini.</p>
                </div>
              ) : (
                <div className="bg-[#181818] rounded-xl border border-slate-800 overflow-hidden">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-[#121212] border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                      <tr>
                        <th className="px-4 py-2.5">Siswa</th>
                        <th className="px-4 py-2.5">NISN / NIS</th>
                        <th className="px-4 py-2.5">L/P</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {detailMembers.map(s => (
                          <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="px-4 py-2.5 font-bold text-white flex items-center gap-2.5">
                              <img
                                src={s.fotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                                alt={s.nama}
                                className="w-7 h-7 rounded-full object-cover border border-slate-700"
                                referrerPolicy="no-referrer"
                              />
                              {s.nama}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-slate-400 whitespace-nowrap">{s.nisn || '-'} / {s.nis || '-'}</td>
                            <td className="px-4 py-2.5 font-semibold text-slate-300">{s.jenisKelamin}</td>
                            <td className="px-4 py-2.5">
                              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                                {s.status}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                onClick={() => {
                                  setSiswaList(prev => prev.map(item => item.id === s.id ? { ...item, kelas: 'Belum Ada Kelas', rombel: '' } : item));
                                  showToast(`${s.nama} dikeluarkan dari kelas ${activeRombelDetail.namaRombel}.`, 'success');
                                }}
                                className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg text-[10px] font-bold transition-all"
                              >
                                Keluarkan
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end shrink-0">
              <button
                onClick={() => setActiveRombelDetail(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-all"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* EKSKUL MEMBERSHIP MANAGEMENT MODAL */}
      {activeEkskulMembersModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121212] rounded-2xl max-w-4xl w-full p-6 border border-slate-800 shadow-2xl space-y-5 max-h-[90vh] flex flex-col">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-white text-lg">
                      Keanggotaan: {activeEkskulMembersModal.namaEkskul}
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px] font-bold border border-slate-700">
                      {activeEkskulMembersModal.kodeEkskul}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                      {activeEkskulMembersModal.kategori}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                    <span>Pembina: <strong className="text-slate-200">{activeEkskulMembersModal.pembinaNama}</strong></span>
                    <span>•</span>
                    <span>Jadwal: <strong className="text-emerald-300">{activeEkskulMembersModal.hariLatihan} ({activeEkskulMembersModal.jamMulai} - {activeEkskulMembersModal.jamSelesai})</strong></span>
                    <span>•</span>
                    <span>Lokasi: <strong className="text-slate-200">{activeEkskulMembersModal.tempat}</strong></span>
                  </p>
                </div>
              </div>

              <button 
                onClick={() => setActiveEkskulMembersModal(null)} 
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quota & Capacity Info Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-[#181818] rounded-xl border border-slate-800 shrink-0 text-xs">
              <div className="flex items-center justify-between p-2 rounded-lg bg-[#121212] border border-slate-800/80">
                <span className="text-slate-400 font-medium">Terdaftar Saat Ini:</span>
                <span className="font-black text-emerald-400 text-sm">
                  {(activeEkskulMembersModal.anggotaSiswaIds || []).length} Siswa
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-[#121212] border border-slate-800/80">
                <span className="text-slate-400 font-medium">Kapasitas Kuota:</span>
                <span className="font-black text-white text-sm">
                  {activeEkskulMembersModal.kuotaMaksimal} Siswa
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-[#121212] border border-slate-800/80">
                <span className="text-slate-400 font-medium">Sisa Slot Kursi:</span>
                <span className={`font-black text-sm ${
                  activeEkskulMembersModal.kuotaMaksimal - (activeEkskulMembersModal.anggotaSiswaIds || []).length <= 0
                    ? 'text-rose-400'
                    : 'text-amber-400'
                }`}>
                  {Math.max(0, activeEkskulMembersModal.kuotaMaksimal - (activeEkskulMembersModal.anggotaSiswaIds || []).length)} Slot
                </span>
              </div>
            </div>

            {/* Search and Filters for Member modal */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Cari nama siswa atau NISN..."
                  value={ekskulMemberSearch}
                  onChange={e => setEkskulMemberSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-[#181818] border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-slate-500" />
                <select
                  value={ekskulMemberKelasFilter}
                  onChange={e => setEkskulMemberKelasFilter(e.target.value)}
                  className="bg-[#181818] border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:border-emerald-500 w-full sm:w-auto"
                >
                  <option value="Semua">Semua Kelas Siswa</option>
                  {Array.from(new Set(siswaList.map(s => s.kelas))).filter(Boolean).map(k => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Main Member Lists Section */}
            <div className="flex-1 overflow-y-auto space-y-6 min-h-0 pr-1">
              
              {/* SECTION 1: ANGGOTA TERDAFTAR */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4" /> Daftar Anggota Aktif ({(activeEkskulMembersModal.anggotaSiswaIds || []).length})
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Siswa resmi terdaftar dalam kegiatan
                  </span>
                </div>

                {(activeEkskulMembersModal.anggotaSiswaIds || []).length === 0 ? (
                  <div className="p-6 bg-[#181818] border border-slate-800 rounded-xl text-center text-slate-500 text-xs">
                    Belum ada siswa yang terdaftar di ekstrakurikuler ini. Silakan tambahkan dari daftar di bawah.
                  </div>
                ) : (
                  <div className="bg-[#181818] rounded-xl border border-slate-800 overflow-hidden">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-[#121212] border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                        <tr>
                          <th className="px-4 py-2.5">Nama Siswa</th>
                          <th className="px-4 py-2.5">NISN / NIS</th>
                          <th className="px-4 py-2.5">Kelas</th>
                          <th className="px-4 py-2.5">L/P</th>
                          <th className="px-4 py-2.5">No. Telepon Wali</th>
                          <th className="px-4 py-2.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {siswaList
                          .filter(s => (activeEkskulMembersModal.anggotaSiswaIds || []).includes(s.id))
                          .filter(s => {
                            const matchSearch = (s.nama || '').toLowerCase().includes(ekskulMemberSearch.toLowerCase()) ||
                                                (s.nisn || '').includes(ekskulMemberSearch) ||
                                                (s.nis || '').includes(ekskulMemberSearch);
                            const matchKelas = ekskulMemberKelasFilter === 'Semua' || s.kelas === ekskulMemberKelasFilter;
                            return matchSearch && matchKelas;
                          })
                          .map(s => (
                            <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                              <td className="px-4 py-2.5 font-bold text-white flex items-center gap-2.5">
                                <img
                                  src={getStudentPhoto(s)}
                                  alt={s.nama}
                                  className="w-7 h-7 rounded-full object-cover border border-slate-700"
                                />
                                {s.nama}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-slate-400 whitespace-nowrap">{s.nisn} / {s.nis}</td>
                              <td className="px-4 py-2.5 font-semibold text-slate-200 whitespace-nowrap">
                                <span className="inline-block px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] whitespace-nowrap">
                                  {s.kelas}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 font-semibold text-slate-400">{s.jenisKelamin}</td>
                              <td className="px-4 py-2.5 font-mono text-slate-400">{s.teleponWali || '-'}</td>
                              <td className="px-4 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updatedIds = (activeEkskulMembersModal.anggotaSiswaIds || []).filter(id => id !== s.id);
                                    const updatedEkskul = { ...activeEkskulMembersModal, anggotaSiswaIds: updatedIds };
                                    setActiveEkskulList(prev => prev.map(e => e.id === updatedEkskul.id ? updatedEkskul : e));
                                    setActiveEkskulMembersModal(updatedEkskul);
                                  }}
                                  className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 ml-auto"
                                >
                                  <X className="w-3 h-3" /> Keluarkan
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* SECTION 2: TAMBAH / DAFTARKAN SISWA LAIN */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /> Daftarkan Siswa Baru ke Ekskul Ini
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Pilih siswa untuk diikutsertakan
                  </span>
                </div>

                {(activeEkskulMembersModal.anggotaSiswaIds || []).length >= activeEkskulMembersModal.kuotaMaksimal ? (
                  <div className="p-4 bg-rose-950/30 border border-rose-800/50 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>Kuota siswa untuk ekstrakurikuler ini telah <strong>PENUH</strong> ({activeEkskulMembersModal.kuotaMaksimal} siswa). Anda dapat menambah batas kuota di menu Edit Ekskul.</span>
                  </div>
                ) : (
                  <div className="bg-[#181818] rounded-xl border border-slate-800 overflow-hidden">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-[#121212] border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                        <tr>
                          <th className="px-4 py-2.5">Nama Siswa</th>
                          <th className="px-4 py-2.5">NISN / NIS</th>
                          <th className="px-4 py-2.5">Kelas</th>
                          <th className="px-4 py-2.5">L/P</th>
                          <th className="px-4 py-2.5 text-right">Aksi Pendaftaran</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {siswaList
                          .filter(s => !(activeEkskulMembersModal.anggotaSiswaIds || []).includes(s.id))
                          .filter(s => {
                            const matchSearch = (s.nama || '').toLowerCase().includes(ekskulMemberSearch.toLowerCase()) ||
                                                (s.nisn || '').includes(ekskulMemberSearch) ||
                                                (s.nis || '').includes(ekskulMemberSearch);
                            const matchKelas = ekskulMemberKelasFilter === 'Semua' || s.kelas === ekskulMemberKelasFilter;
                            return matchSearch && matchKelas;
                          })
                          .slice(0, 15) // Limit view to 15 for fast performance
                          .map(s => (
                            <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                              <td className="px-4 py-2.5 font-bold text-white flex items-center gap-2.5">
                                <img
                                  src={getStudentPhoto(s)}
                                  alt={s.nama}
                                  className="w-7 h-7 rounded-full object-cover border border-slate-700"
                                />
                                {s.nama}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-slate-400 whitespace-nowrap">{s.nisn} / {s.nis}</td>
                              <td className="px-4 py-2.5 font-semibold text-slate-200 whitespace-nowrap">
                                <span className="inline-block px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] whitespace-nowrap">
                                  {s.kelas}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 font-semibold text-slate-400">{s.jenisKelamin}</td>
                              <td className="px-4 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const currentIds = activeEkskulMembersModal.anggotaSiswaIds || [];
                                    if (currentIds.length >= activeEkskulMembersModal.kuotaMaksimal) {
                                      return;
                                    }
                                    const updatedIds = [...currentIds, s.id];
                                    const updatedEkskul = { ...activeEkskulMembersModal, anggotaSiswaIds: updatedIds };
                                    setActiveEkskulList(prev => prev.map(e => e.id === updatedEkskul.id ? updatedEkskul : e));
                                    setActiveEkskulMembersModal(updatedEkskul);
                                  }}
                                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 ml-auto shadow-sm"
                                >
                                  <Plus className="w-3 h-3" /> Daftarkan
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-800 flex justify-end shrink-0">
              <button
                onClick={() => setActiveEkskulMembersModal(null)}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-md"
              >
                Selesai & Tutup
              </button>
            </div>

          </div>
        </div>
      )}

      {/* DIGITAL CARD MODAL */}
      {cardModalData && (
        <KartuDigitalModal
          type={cardModalData.type}
          data={cardModalData.data}
          onClose={() => setCardModalData(null)}
        />
      )}

      {/* PUSAT TEMPLATE DATA MASTER MODAL */}
      {showTemplateHubModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#121212] border border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-6 text-white my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FolderDown className="w-5 h-5 text-purple-400" /> Pusat Template Data Master Sekolah 2026
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Unduh format template resmi CSV/Excel untuk pengisian massal data Siswa, Guru, dan Staf Kependidikan.
                </p>
              </div>
              <button
                onClick={() => setShowTemplateHubModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Grid 3 Template Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Card Template Siswa */}
              <div className="bg-[#181818] p-5 rounded-xl border border-slate-800 hover:border-blue-500/50 transition-all space-y-3 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-2">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Template Data Siswa</h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Format resmi untuk pendataan biodata peserta didik baru, NISN, NIK, Wali, dan data kelas.
                  </p>
                  <div className="mt-3 p-2.5 bg-slate-900 rounded-lg border border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wide">Struktur Kolom (Kotak Rapi CSV):</div>
                    <div className="grid grid-cols-3 gap-1 text-[9px] font-mono">
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">NISN</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">NIS</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">NIK</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Nama</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Rombel</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">L/P</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">TempatLahir</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">TglLahir</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Agama</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Alamat</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">NamaAyah</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">NamaIbu</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">NamaWali</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">TelpWali</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">AsalSekolah</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => handleDownloadTemplate('siswa')}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh Template CSV (Kotak Rapi)
                  </button>
                  <button
                    onClick={handleFixAllDates}
                    className="w-full py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1.5 transition-all border border-amber-600/30"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Perbaiki Format Tanggal (Excel Fix)
                  </button>
                  <button
                    onClick={() => {
                      setShowTemplateHubModal(false);
                      handleTriggerImport('siswa');
                    }}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-blue-300 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all border border-slate-700"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-400" /> Import Data Siswa
                  </button>
                </div>
              </div>

              {/* Card Template Guru */}
              <div className="bg-[#181818] p-5 rounded-xl border border-slate-800 hover:border-purple-500/50 transition-all space-y-3 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-2">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Template Data Guru</h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Format resmi pendataan Tenaga Pendidik, NIP/NUPTK, Gelar, Mata Pelajaran, dan Sertifikasi.
                  </p>
                  <div className="mt-3 p-2.5 bg-slate-900 rounded-lg border border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-bold text-purple-400 uppercase tracking-wide">Struktur Kolom (Kotak Rapi CSV):</div>
                    <div className="grid grid-cols-2 gap-1 text-[9px] font-mono">
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">NIP / NIK</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Nama Lengkap</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Gelar Depan/Belakang</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Mata Pelajaran</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Email & Telepon</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Pendidikan & Status</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => handleDownloadTemplate('guru')}
                    className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh Template CSV
                  </button>
                  <button
                    onClick={() => {
                      setShowTemplateHubModal(false);
                      handleTriggerImport('guru');
                    }}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-purple-300 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all border border-slate-700"
                  >
                    <Upload className="w-3.5 h-3.5 text-purple-400" /> Import Data Guru
                  </button>
                </div>
              </div>

              {/* Card Template Staf */}
              <div className="bg-[#181818] p-5 rounded-xl border border-slate-800 hover:border-emerald-500/50 transition-all space-y-3 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-2">
                    <Users className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-sm text-white">Template Data Staf</h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Format resmi pendataan Tenaga Kependidikan, Tata Usaha, Keuangan, Perpustakaan & Laboran.
                  </p>
                  <div className="mt-3 p-2.5 bg-slate-900 rounded-lg border border-slate-800 space-y-1.5">
                    <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">Struktur Kolom (Kotak Rapi CSV):</div>
                    <div className="grid grid-cols-2 gap-1 text-[9px] font-mono">
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">NIK / ID Staf</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Nama Lengkap</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Bagian / Divisi</div>
                      <div className="bg-slate-800/80 border border-slate-700/60 p-1 rounded text-center text-slate-200">Status Karyawan</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => handleDownloadTemplate('staf')}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh Template CSV
                  </button>
                  <button
                    onClick={() => {
                      setShowTemplateHubModal(false);
                      handleTriggerImport('staf');
                    }}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all border border-slate-700"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-400" /> Import Data Staf
                  </button>
                </div>
              </div>

            </div>

            {/* Template & Import Pasfoto Siswa Card */}
            <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white">Template &amp; Import Pasfoto Siswa</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    Unduh template ZIP / Excel mapping foto siswa dan unggah pasfoto massal dengan pencocokan otomatis NISN/NIS/Nama.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowTemplateHubModal(false);
                  setShowSiswaPhotoImportModal(true);
                }}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 shrink-0 transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Buka Template Import Foto
              </button>
            </div>

            {/* Instruction Footer */}
            <div className="p-4 bg-slate-900/90 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" /> Petunjuk Penggunaan Template & Import Data:
              </div>
              <ol className="list-decimal list-inside space-y-1 text-slate-400 text-[11px]">
                <li>Unduh template file `.csv` sesuai kategori yang Anda butuhkan (Siswa, Guru, atau Staf).</li>
                <li>Buka file menggunakan Microsoft Excel, Google Sheets, atau aplikasi Spreadsheet.</li>
                <li>Isi data sesuai urutan kolom header (Jangan mengubah atau menghapus nama kolom header).</li>
                <li>Simpan kembali file dalam format `.csv` atau `.json`.</li>
                <li>Klik tombol <span className="text-emerald-400 font-bold">Import Data</span> untuk mengunggah dan memasukkan data secara massal ke database sekolah.</li>
              </ol>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowTemplateHubModal(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK PHOTO UPLOAD MODAL */}
      {quickPhotoData && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121212] rounded-2xl max-w-md w-full p-6 border border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">Upload Pas Foto {quickPhotoData.type.toUpperCase()}</h3>
                  <p className="text-xs text-slate-400 font-medium">{quickPhotoData.data.nama}</p>
                </div>
              </div>
              <button onClick={() => setQuickPhotoData(null)} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center space-y-4">
              {/* Preview Avatar */}
              <div className="relative group">
                <img
                  src={getStudentPhoto(quickPhotoData.data)}
                  alt={quickPhotoData.data.nama}
                  className="w-28 h-32 object-cover rounded-2xl border-2 border-emerald-500 shadow-xl bg-slate-900"
                />
              </div>

              <input
                type="file"
                ref={quickPhotoFileInputRef}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 5 * 1024 * 1024) {
                    showToast('Ukuran file foto maksimal 5MB.', 'warning');
                    return;
                  }
                  compressImageToBase64(file, (dataUrl) => {
                    applyPhotoToPerson(quickPhotoData.data.id, quickPhotoData.type, dataUrl);
                  });
                }}
                accept="image/*"
                className="hidden"
              />

              <div className="w-full space-y-3">
                <button
                  type="button"
                  onClick={() => quickPhotoFileInputRef.current?.click()}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
                >
                  <UploadCloud className="w-4 h-4" /> Upload File Foto dari Komputer / HP
                </button>

                <div className="bg-[#181818] p-3 rounded-xl border border-slate-800 text-center">
                  <span className="text-[11px] font-semibold text-slate-300 block mb-2">Atau Pilih Pas Foto Sampel:</span>
                  <div className="flex items-center justify-center gap-2">
                    {PRESET_PHOTOS[quickPhotoData.data.jenisKelamin === 'P' ? 'P' : 'L'].map((pUrl, idx) => (
                      <img
                        key={idx}
                        src={pUrl}
                        alt={`Sampel ${idx + 1}`}
                        onClick={() => applyPhotoToPerson(quickPhotoData.data.id, quickPhotoData.type, pUrl)}
                        className="w-10 h-10 rounded-xl object-cover cursor-pointer border border-slate-700 hover:border-emerald-400 hover:scale-110 transition-all shadow-sm"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs">
              <div className="flex items-center gap-3">
                {quickPhotoData.data.fotoUrl ? (
                  <button
                    onClick={() => applyPhotoToPerson(quickPhotoData.data.id, quickPhotoData.type, '')}
                    className="text-rose-400 hover:underline text-xs font-semibold cursor-pointer"
                  >
                    Hapus Foto
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => handleDownloadSinglePhoto(quickPhotoData.data as Siswa)}
                  className="text-emerald-400 hover:text-emerald-300 hover:underline text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" /> Unduh Foto
                </button>
              </div>
              <button
                onClick={() => setQuickPhotoData(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT DETAIL MODAL */}
      {selectedSiswaDetail && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#121212] border border-slate-800 rounded-3xl max-w-4xl w-full p-6 shadow-2xl text-white my-8 overflow-hidden flex flex-col md:flex-row gap-6">
            
            {/* Left Profile Card Column */}
            <div className="md:w-1/3 flex flex-col items-center text-center p-5 bg-[#181818] rounded-2xl border border-slate-800/80 space-y-4 relative overflow-hidden shrink-0">
              {/* Decorative accent top strip */}
              <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-blue-600 to-indigo-600" />
              
              {/* Photo */}
              <div className="relative group mt-2">
                <img 
                  src={getStudentPhoto(selectedSiswaDetail)} 
                  alt={selectedSiswaDetail.nama} 
                  className="w-32 h-36 object-cover rounded-2xl border-4 border-slate-800 group-hover:border-blue-500/50 shadow-xl transition-all"
                />
                <button
                  onClick={() => {
                    setQuickPhotoData({ type: 'siswa', data: selectedSiswaDetail });
                    setSelectedSiswaDetail(null);
                  }}
                  className="absolute bottom-2 right-2 p-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white shadow-lg shadow-blue-500/20 transition-all border border-blue-400/20"
                  title="Ganti Foto Siswa"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>

              {/* Name & Title */}
              <div className="space-y-1">
                <h4 className="text-base font-black text-white">{selectedSiswaDetail.nama}</h4>
                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold border border-blue-500/20">
                    Siswa Aktif
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 text-[10px] font-bold border border-indigo-500/20">
                    {selectedSiswaDetail.kelas}
                  </span>
                </div>
              </div>

              {/* MOCK BARCODE DESIGN */}
              <div className="w-full bg-[#121212] p-3 rounded-xl border border-slate-800/80 flex flex-col items-center space-y-1.5">
                <div className="text-[9px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  <QrCode className="w-3 h-3 text-blue-400" /> Kartu Identitas Digital
                </div>
                {/* Visual Barcode lookalike with code text */}
                <div className="h-9 w-44 bg-white rounded p-1 flex items-stretch justify-between shadow-inner">
                  {[2,1,3,1,2,3,1,2,1,3,2,1,2,1,3,1,2,1].map((bar, i) => (
                    <div 
                      key={i} 
                      className="bg-black shrink-0" 
                      style={{ width: `${bar * 1.5}px` }} 
                    />
                  ))}
                </div>
                <div className="font-mono text-[10px] text-slate-400 font-bold tracking-widest">{selectedSiswaDetail.nisn || '0081234567'}</div>
              </div>

              {/* Quick ID Card Trigger Button */}
              <div className="w-full space-y-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSinglePhoto(selectedSiswaDetail)}
                  className="w-full py-2 bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 hover:text-emerald-200 font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all border border-emerald-500/35 cursor-pointer shadow-md"
                  title="Unduh pasfoto siswa ini (JPG)"
                >
                  <Download className="w-3.5 h-3.5" /> Unduh Pasfoto Siswa
                </button>
                <button
                  onClick={() => {
                    setCardModalData({ type: 'siswa', data: selectedSiswaDetail });
                    setSelectedSiswaDetail(null);
                  }}
                  className="w-full py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-blue-500/10 border border-blue-400/20 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Cetak Kartu Digital
                </button>
              </div>
            </div>

            {/* Right Side Detail Information Area */}
            <div className="flex-1 flex flex-col space-y-4 font-sans">
              
              {/* Dynamic Sub-tabs for detail view */}
              <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <button
                  onClick={() => setDetailTab('biodata')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    detailTab === 'biodata' 
                      ? 'bg-blue-600 text-white shadow-sm' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  Biodata Lengkap
                </button>
                <button
                  onClick={() => setDetailTab('akademik')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    detailTab === 'akademik' 
                      ? 'bg-blue-600 text-white shadow-sm' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  Akademik & Kelas
                </button>
                <button
                  onClick={() => setDetailTab('wali')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    detailTab === 'wali' 
                      ? 'bg-blue-600 text-white shadow-sm' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  Orang Tua / Kontak
                </button>
              </div>

              {/* Tab 1: Biodata */}
              {detailTab === 'biodata' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Nomor Induk Siswa Nasional (NISN)</p>
                    <p className="text-sm font-bold text-white font-mono tracking-wider">{selectedSiswaDetail.nisn}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Nomor Induk Siswa (NIS)</p>
                    <p className="text-sm font-bold text-white font-mono tracking-wider">{selectedSiswaDetail.nis}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Nomor Induk Kependudukan (NIK)</p>
                    <p className="text-sm font-bold text-white font-mono tracking-wider">{selectedSiswaDetail.nik || '-'}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Jenis Kelamin</p>
                    <p className="text-sm font-bold text-white flex items-center gap-1.5">
                      {selectedSiswaDetail.jenisKelamin === 'L' ? 'Laki-Laki (L)' : 'Perempuan (P)'}
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Tempat, Tanggal Lahir</p>
                    <p className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-400 shrink-0" /> {selectedSiswaDetail.tempatLahir}, {normalizeDateForInput(selectedSiswaDetail.tanggalLahir).split('-').reverse().join('/')}
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Agama & Golongan Darah</p>
                    <p className="text-sm font-bold text-white flex items-center gap-1.5">
                      <span>{selectedSiswaDetail.agama || 'Islam'}</span>
                      <span className="text-slate-600">•</span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold">Golongan Darah: {selectedSiswaDetail.golonganDarah || 'O'}</span>
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Asal Sekolah & Email</p>
                    <p className="text-sm font-bold text-white">
                      {selectedSiswaDetail.asalSekolah || '-'} <span className="text-slate-500">({selectedSiswaDetail.email || 'Email tidak diset'})</span>
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-amber-500/25 space-y-1.5 sm:col-span-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold text-amber-400 uppercase flex items-center gap-1">
                        <KeyRound className="w-3 h-3" /> Akun Login Siswa &amp; CBT
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const creds = generateSingleSiswaCredential(selectedSiswaDetail, siswaList);
                          const updated = { ...selectedSiswaDetail, username: creds.username, password: creds.password };
                          setSiswaList(prev => prev.map(item => item.id === selectedSiswaDetail.id ? updated : item));
                          setSelectedSiswaDetail(updated);
                          showToast(`Akun baru untuk ${selectedSiswaDetail.nama} berhasil dibuat.`, 'success');
                        }}
                        className="px-2 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/35 rounded-md text-[10px] font-bold flex items-center gap-1 transition-colors"
                      >
                        <Sparkles className="w-3 h-3" /> {selectedSiswaDetail.username && selectedSiswaDetail.password ? 'Buat Ulang' : 'Generate Akun'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-500 block">Username</span>
                        <span className="font-mono font-bold text-white">{selectedSiswaDetail.username || '-'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block">Password</span>
                        <span className="font-mono font-bold text-emerald-300">{selectedSiswaDetail.password || '-'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Urutan Keluarga & Fisik</p>
                    <p className="text-sm font-bold text-amber-400">
                      Anak ke-{selectedSiswaDetail.anakKe || 1} <span className="text-slate-500">dari</span> {(selectedSiswaDetail.anakKe || 1) + (selectedSiswaDetail.jumlahSaudara || 0)} <span className="text-slate-500">Bersaudara</span>
                      <span className="text-slate-600 px-1.5">•</span>
                      <span className="text-slate-200">{selectedSiswaDetail.beratBadan || '-'} kg</span> / <span className="text-slate-200">{selectedSiswaDetail.tinggiBadan || '-'} cm</span>
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1 sm:col-span-2">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Alamat Lengkap Rumah</p>
                    <p className="text-sm font-bold text-white flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <span>{selectedSiswaDetail.alamatLengkap || selectedSiswaDetail.alamat || 'Alamat tidak diisi lengkap'}</span>
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 2: Akademik */}
              {detailTab === 'akademik' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Rombongan Belajar (Rombel)</p>
                    <p className="text-sm font-bold text-white font-mono">{selectedSiswaDetail.kelas}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Wali Kelas Pengampu</p>
                    <p className="text-sm font-bold text-indigo-300">
                      {activeRombelList.find(r => isStudentInRombel(selectedSiswaDetail, r))?.waliKelasNama || 'Belum Ditentukan'}
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Kurikulum Pendidikan</p>
                    <p className="text-sm font-bold text-white">
                      {activeRombelList.find(r => isStudentInRombel(selectedSiswaDetail, r))?.kurikulum || 'Kurikulum Merdeka'}
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Tahun Ajaran & Semester</p>
                    <p className="text-sm font-bold text-white">
                      {activeRombelList.find(r => isStudentInRombel(selectedSiswaDetail, r))?.tahunAjaran || '2026/2027'} - {activeRombelList.find(r => isStudentInRombel(selectedSiswaDetail, r))?.semester || 'Ganjil'}
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-2 sm:col-span-2">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Catatan Perkembangan Siswa</p>
                    <div className="p-3 bg-[#121212] rounded-lg border border-slate-800 text-slate-400 text-[11px] leading-relaxed">
                      Siswa berkelakuan baik, rajin, aktif dalam kegiatan organisasi sekolah, serta memiliki kehadiran di atas 95%. Perlu pembinaan berkala untuk mempertahankan prestasi belajarnya.
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Wali & Kontak */}
              {detailTab === 'wali' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Nama Ayah Kandung</p>
                    <p className="text-sm font-bold text-white">{selectedSiswaDetail.namaAyah || '-'}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Nama Ibu Kandung</p>
                    <p className="text-sm font-bold text-white">{selectedSiswaDetail.namaIbu || '-'}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">NIK Orang Tua (Ayah / Ibu)</p>
                    <p className="text-sm font-bold text-white font-mono tracking-wider">{selectedSiswaDetail.nikOrtu || '-'}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Tempat, Tanggal Lahir Ortu</p>
                    <p className="text-sm font-bold text-white">
                      {selectedSiswaDetail.tempatLahirOrtu || '-'}
                      {selectedSiswaDetail.tanggalLahirOrtu && (
                        <>
                          <span className="text-slate-600 px-1">,</span>
                          <span className="text-blue-400">{normalizeDateForInput(selectedSiswaDetail.tanggalLahirOrtu).split('-').reverse().join('/')}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Pendidikan Terakhir Ortu</p>
                    <p className="text-sm font-bold text-indigo-300">{selectedSiswaDetail.pendidikanOrtu || '-'}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Pekerjaan Orang Tua</p>
                    <p className="text-sm font-bold text-white">{selectedSiswaDetail.pekerjaanOrtu || '-'}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Nama Wali (Kontak Utama)</p>
                    <p className="text-sm font-bold text-amber-400">{selectedSiswaDetail.namaWali}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">No. Telepon / HP Aktif</p>
                    <p className="text-sm font-bold text-white font-mono">{selectedSiswaDetail.teleponWali}</p>
                  </div>

                  <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/60 space-y-1 flex items-center justify-between sm:col-span-2">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Metode Notifikasi WA</p>
                      <p className="text-xs font-bold text-green-400 mt-1">Fonnte Gateway Ready</p>
                    </div>
                    <span className="w-2.5 h-2.5 rounded-full bg-green-500 block animate-pulse" />
                  </div>

                  {/* High Quality Action Button for WhatsApp Chat */}
                  <div className="sm:col-span-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        let formattedPhone = (selectedSiswaDetail.teleponWali || '').trim().replace(/\D/g, '');
                        if (!formattedPhone) {
                          showToast('Nomor telepon wali belum diisi.', 'warning');
                          return;
                        }
                        if (formattedPhone.startsWith('0')) formattedPhone = '62' + formattedPhone.slice(1);
                        else if (formattedPhone.startsWith('8')) formattedPhone = '62' + formattedPhone;
                        const text = encodeURIComponent(`Halo Bapak/Ibu ${selectedSiswaDetail.namaWali || 'Orang Tua'}, perkenalkan kami dari pihak sekolah ingin menyampaikan laporan bulanan perkembangan akademik anak Anda yang bernama *${selectedSiswaDetail.nama}*...`);
                        window.open(`https://wa.me/${formattedPhone}?text=${text}`, '_blank');
                      }}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/15 border border-emerald-500/20"
                    >
                      <Phone className="w-4 h-4" /> Hubungi Orang Tua via WhatsApp (Buka Chat Baru)
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom control actions */}
              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2 shrink-0">
                <button
                  onClick={() => {
                    setEditingId(selectedSiswaDetail.id);
                    setFormSiswa({
                      ...selectedSiswaDetail,
                      tanggalLahir: normalizeDateForInput(selectedSiswaDetail.tanggalLahir),
                      email: selectedSiswaDetail.email || '',
                      asalSekolah: selectedSiswaDetail.asalSekolah || '',
                      anakKe: selectedSiswaDetail.anakKe !== undefined ? selectedSiswaDetail.anakKe : 1,
                      jumlahSaudara: selectedSiswaDetail.jumlahSaudara !== undefined ? selectedSiswaDetail.jumlahSaudara : 0,
                      beratBadan: selectedSiswaDetail.beratBadan !== undefined ? selectedSiswaDetail.beratBadan : 0,
                      tinggiBadan: selectedSiswaDetail.tinggiBadan !== undefined ? selectedSiswaDetail.tinggiBadan : 0,
                      namaAyah: selectedSiswaDetail.namaAyah || '',
                      namaIbu: selectedSiswaDetail.namaIbu || '',
                      tempatLahirOrtu: selectedSiswaDetail.tempatLahirOrtu || '',
                      tanggalLahirOrtu: normalizeDateForInput(selectedSiswaDetail.tanggalLahirOrtu || ''),
                      pendidikanOrtu: selectedSiswaDetail.pendidikanOrtu || '',
                      pekerjaanOrtu: selectedSiswaDetail.pekerjaanOrtu || '',
                      nikOrtu: selectedSiswaDetail.nikOrtu || ''
                    });
                    setModalMode('edit');
                    setSelectedSiswaDetail(null);
                    setIsModalOpen(true);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-blue-400 font-bold rounded-xl text-xs flex items-center gap-1 border border-slate-700"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit Biodata
                </button>
                <button
                  onClick={() => setSelectedSiswaDetail(null)}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-all"
                >
                  Tutup Profil
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* BULK DELETE CONFIRMATION MODAL */}
      {bulkDeleteModal && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#121212] border border-rose-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-white">
                  {bulkDeleteModal.mode === 'all' 
                    ? `Konfirmasi Hapus Semua Data ${bulkDeleteModal.targetType.toUpperCase()}` 
                    : `Konfirmasi Hapus ${bulkDeleteModal.count} Data ${bulkDeleteModal.targetType.toUpperCase()}`}
                </h3>
                <p className="text-xs text-rose-400 font-medium mt-0.5">
                  Tindakan ini permanen dan tidak dapat dibatalkan!
                </p>
              </div>
            </div>

            <div className="bg-[#181818] p-4 rounded-xl border border-slate-800/80 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p>
                Apakah Anda yakin ingin menghapus <span className="font-extrabold text-rose-400 text-sm">{bulkDeleteModal.targetName}</span> dari database sekolah?
              </p>
              {bulkDeleteModal.mode === 'all' && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-300 text-[11px] flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>Semua catatan data {bulkDeleteModal.targetType} akan dihapus secara menyeluruh dari sistem.</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/60">
              <button
                type="button"
                onClick={() => setBulkDeleteModal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeBulkDelete}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-extrabold transition-all shadow-lg shadow-rose-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" /> Ya, Hapus {bulkDeleteModal.count} Data Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmItem && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-white">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-white">Konfirmasi Hapus Data</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>
            </div>

            <div className="bg-[#181818] p-3.5 rounded-xl border border-slate-800/80 text-xs text-slate-300 leading-relaxed">
              Apakah Anda yakin ingin menghapus {deleteConfirmItem.targetType === 'rombel' ? 'Rombel / Kelas' : deleteConfirmItem.targetType === 'mapel' ? 'Mata Pelajaran' : deleteConfirmItem.targetType.toUpperCase()} <span className="font-bold text-rose-400 text-sm">{deleteConfirmItem.nama}</span> dari database?
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/60">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-rose-600/20 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" /> Ya, Hapus Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CEK DATA GANDA SISWA MODAL */}
      <SiswaDuplicateModal
        isOpen={showSiswaDuplicateModal}
        onClose={() => setShowSiswaDuplicateModal(false)}
        siswaList={siswaList}
        summary={siswaDuplicateSummary}
        onDeleteStudents={handleDeleteDuplicateStudents}
        onMergeGroup={handleMergeDuplicateGroup}
        onBulkAutoClean={handleBulkAutoCleanDuplicates}
        onEditStudent={handleEditStudentFromDuplicate}
        onSelectDuplicatesInTable={handleSelectDuplicatesInTable}
        onNotify={showToast}
      />

      {/* GENERATE USERNAME & PASSWORD SISWA MODAL */}
      <SiswaCredentialsModal
        isOpen={showGenerateCredentialsModal}
        onClose={() => setShowGenerateCredentialsModal(false)}
        siswaList={siswaList}
        filteredSiswa={filteredSiswa}
        selectedSiswaIds={selectedSiswaIds}
        isFiltered={isSiswaFiltered}
        onApplyCredentials={(updatedList, summaryMsg) => {
          setSiswaList(updatedList);
          showToast(summaryMsg, 'success');
        }}
        onNotify={showToast}
      />

      {/* GENERATE USERNAME & PASSWORD GURU MODAL */}
      <GuruCredentialsModal
        isOpen={showGenerateGuruCredentialsModal}
        onClose={() => setShowGenerateGuruCredentialsModal(false)}
        guruList={guruList}
        filteredGuru={filteredGuru}
        selectedGuruIds={selectedGuruIds}
        isFiltered={isGuruFiltered}
        onApplyCredentials={(updatedList, summaryMsg) => {
          setGuruList(updatedList);
          showToast(summaryMsg, 'success');
        }}
        onNotify={showToast}
      />

      {/* UNDUH FOTO SISWA MODAL */}
      <SiswaPhotoDownloadModal
        isOpen={showSiswaPhotoModal}
        onClose={() => setShowSiswaPhotoModal(false)}
        siswaList={siswaList}
        filteredSiswa={filteredSiswa}
        selectedSiswaIds={selectedSiswaIds}
        isFiltered={isSiswaFiltered}
        currentFilterKelas={filterKelas}
        rombelList={activeRombelList}
        onNotify={showToast}
      />

      {/* TEMPLATE & IMPORT FOTO SISWA MODAL */}
      <SiswaPhotoImportModal
        isOpen={showSiswaPhotoImportModal}
        onClose={() => setShowSiswaPhotoImportModal(false)}
        siswaList={siswaList}
        onApplyPhotos={handleApplyImportedStudentPhotos}
        onNotify={showToast}
      />

      {/* GOOGLE SHEETS CONFIRMATION MODAL */}
      <WorkspaceConfirmModal
        action={workspaceConfirm}
        busy={syncingToDrive}
        onClose={() => !syncingToDrive && setWorkspaceConfirm(null)}
      />

    </div>
  );
};
