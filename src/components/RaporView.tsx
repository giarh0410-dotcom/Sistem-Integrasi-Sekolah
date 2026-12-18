import React, { useState, useMemo, useRef, useEffect } from 'react';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { 
  GraduationCap, 
  Printer, 
  Search, 
  Filter, 
  CheckCircle2, 
  AlertCircle, 
  FileSpreadsheet, 
  Edit3, 
  Trash2, 
  Save, 
  X, 
  BookOpen, 
  Check, 
  Trophy, 
  Award, 
  Sparkles, 
  RefreshCw, 
  Sliders, 
  UserCheck, 
  Calendar, 
  Share2, 
  FileText, 
  ShieldCheck, 
  Layers, 
  ArrowUpDown,
  Download,
  Info,
  Globe,
  Languages,
  Plus,
  Target
} from 'lucide-react';
import { 
  Siswa, 
  Guru, 
  RombelKelas, 
  MataPelajaranItem, 
  EkstrakurikulerItem, 
  AbsensiSiswaHarian, 
  HasilUjian, 
  SchoolSettings, 
  Role, 
  RaporSubTab, 
  RaporSiswa, 
  RaporTahfidzSiswa,
  TujuanPembelajaranRapor,
  KokurikulerItem,
  RekapNilaiSemesterSiswa,
  NilaiMapelRapor, 
  NilaiEkskulRapor, 
  PresensiRapor 
} from '../types/school';
import { RaporTahfidzView } from './RaporTahfidzView';
import { PengolahanNilaiSemesterView } from './rapor/PengolahanNilaiSemesterView';
import { INITIAL_RAPOR_TAHFIDZ, INITIAL_TUJUAN_PEMBELAJARAN, INITIAL_KOKURIKULER } from '../data/mockData';
import {
  RaporLanguageMode,
  translateSubjectName,
  translatePredicate,
  getOverallPredicateFromAvg,
  translateEkskulName,
  translateEkskulPredicate,
  generateEnglishEkskulDesc,
  generateEnglishCompetency,
  generateEnglishHomeroomNote,
  generateEnglishProjekP5,
  translatePromotionStatus,
  translateGender,
  translateFamilyStatus,
  translateOccupation,
  translateSemester,
  translateReligion,
  formatTanggalBilingual
} from '../lib/bilingualRapor';

// Official Emblem of Kota Depok (Uploaded Image Asset)
const KotaDepokLogo = ({ className = "w-28 h-auto" }: { className?: string }) => (
  <img
    src="/assets/aistudio/logo_pemda_depok_533ec855.png"
    alt="Logo Pemerintah Kota Depok"
    className={`object-contain ${className}`}
  />
);

// Official Logo SMP Islam Modern Al Fakhir
const AlFakhirLogo = ({ className = "w-32 h-auto" }: { className?: string }) => (
  <svg viewBox="0 0 200 200" className={className} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Logo SMP Islam Modern Al Fakhir">
    <g transform="translate(100,100)">
      {/* Outer 8-Point Rub el Hizb Octagram */}
      <polygon 
        points="0,-88 25.7,-62 62,-62 62,-25.7 88,0 62,25.7 62,62 25.7,62 0,88 -25.7,62 -62,62 -62,25.7 -88,0 -62,-25.7 -62,-62 -25.7,-62" 
        fill="#ffffff" 
        stroke="#0d9488" 
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <polygon 
        points="0,-80 23,-56 56,-56 56,-23 80,0 56,23 56,56 23,56 0,80 -23,56 -56,56 -56,23 -80,0 -56,-23 -56,-56 -23,-56" 
        fill="#ffffff" 
        stroke="#115e59" 
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Central Teal Disc with Inner Gold Ring */}
      <circle cx="0" cy="0" r="58" fill="#0f766e" stroke="#fbbf24" strokeWidth="2.5" />
      <circle cx="0" cy="0" r="53" fill="none" stroke="#fbbf24" strokeWidth="0.75" opacity="0.55" />

      {/* Top Decorative Stars */}
      <circle cx="-14" cy="-38" r="2" fill="#fbbf24" />
      <circle cx="0" cy="-41" r="2.6" fill="#fbbf24" />
      <circle cx="14" cy="-38" r="2" fill="#fbbf24" />

      {/* Gold Dome / Mosque Arch Emblem (Upper Zone) */}
      <circle cx="0" cy="-26" r="3.5" fill="#fbbf24" />
      <path d="M-24 -2 Q0 -26 24 -2 L15 5 Q0 -12 -15 5 Z" fill="#fbbf24" />

      {/* Open Book Ribbon (Middle Zone, Clear Gap Above Text) */}
      <path d="M-28 5 Q0 15 28 5 L28 11 Q0 21 -28 11 Z" fill="#ffffff" />

      {/* School Name Typography (Strictly Inside Inner Ring) */}
      <text x="0" y="27" fontSize="6.5" fontFamily="Arial, sans-serif" fontWeight="700" fill="#ffffff" textAnchor="middle" letterSpacing="0.4">
        SMP ISLAM MODERN
      </text>
      <text x="0" y="40" fontSize="10.5" fontFamily="Arial, sans-serif" fontWeight="900" fill="#fbbf24" textAnchor="middle" letterSpacing="0.6">
        AL FAKHIR
      </text>
    </g>
  </svg>
);

interface DaftarNilaiRowDraft {
  materi1: number | null;
  materi2: number | null;
  materi3: number | null;
  bab1: number | null;
  bab2: number | null;
  bab3: number | null;
  ujianPraktik: number | null;
  sts: number | null;
  sas: number | null;
  nilaiRaportManual: number | null;
  capaian: string;
}

const toNullableScore = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.min(100, parsed));
};

const calcAvgScores = (values: Array<number | null>): number | null => {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  const avg = valid.reduce((acc, cur) => acc + cur, 0) / valid.length;
  return Math.round(avg * 10) / 10;
};

const formatDaftarScore = (value: number | null): string => {
  if (value === null || !Number.isFinite(value)) return '';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
};

const formatDaftarSum = (value: number): string => {
  if (!Number.isFinite(value) || value === 0) return '0';
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
};

const getPredikatByScore = (score: number): 'A' | 'B' | 'C' | 'D' => {
  if (score >= 88) return 'A';
  if (score >= 78) return 'B';
  if (score >= 68) return 'C';
  return 'D';
};

const computeDaftarNilaiMetrics = (
  row: {
    materi1: number | null;
    materi2: number | null;
    materi3: number | null;
    bab1: number | null;
    bab2: number | null;
    bab3: number | null;
    ujianPraktik: number | null;
    sts?: number | null;
    sas: number | null;
    nilaiRaportManual?: number | null;
  },
  kkm: number
) => {
  const rataFormatif = calcAvgScores([row.materi1, row.materi2, row.materi3]);
  const rataSumatif = calcAvgScores([row.bab1, row.bab2, row.bab3]);
  const components = [rataFormatif, rataSumatif, row.ujianPraktik, row.sts ?? null, row.sas].filter(
    (v): v is number => v !== null
  );
  const autoRaport =
    components.length > 0
      ? Math.round(components.reduce((acc, cur) => acc + cur, 0) / components.length)
      : null;
  const nilaiRaport =
    row.nilaiRaportManual !== undefined && row.nilaiRaportManual !== null
      ? row.nilaiRaportManual
      : autoRaport;
  const isTuntas = nilaiRaport !== null && nilaiRaport >= kkm;
  const isTidakTuntas = nilaiRaport !== null && nilaiRaport < kkm;
  return {
    rataFormatif,
    rataSumatif,
    autoRaport,
    nilaiRaport,
    isTuntas,
    isTidakTuntas
  };
};

const escapeDaftarHtml = (raw: string): string =>
  String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const printDaftarNilaiIframe = (title: string, htmlBody: string) => {
  const existing = document.getElementById('rapor-daftar-nilai-print-iframe');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'rapor-daftar-nilai-print-iframe';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeDaftarHtml(title)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; font-size: 11px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .header { margin-bottom: 10px; border-bottom: 2px solid #0f172a; padding-bottom: 6px; display: flex; justify-content: space-between; align-items: flex-end; }
    .header h1 { margin: 0; font-size: 15px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; }
    .header p { margin: 2px 0 0; font-size: 11px; color: #334155; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th, td { border: 1px solid #0f172a; padding: 4px 5px; font-size: 10px; text-align: center; }
    th { background: #cbd5e1; color: #0f172a; font-weight: 700; }
    th.sub-white { background: #ffffff; }
    th.ketuntasan-head, td.ketuntasan-cell { background: #cfe2f3; }
    td.left { text-align: left; }
    tfoot td { background: #cbd5e1; font-weight: 800; }
    tfoot td.ketuntasan-cell { background: #cfe2f3; }
  </style>
</head>
<body>${htmlBody}</body>
</html>`);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
};

interface RaporViewProps {
  siswaList: Siswa[];
  guruList?: Guru[];
  rombelList?: RombelKelas[];
  mapelList?: MataPelajaranItem[];
  ekskulList?: EkstrakurikulerItem[];
  absensiHarian?: AbsensiSiswaHarian[];
  hasilUjianList?: HasilUjian[];
  schoolSettings?: SchoolSettings;
  currentRole?: Role;
  userEmail?: string;
  loginUsername?: string;
  subTab?: RaporSubTab;
  setSubTab?: (subTab: RaporSubTab) => void;
  raporList: RaporSiswa[];
  setRaporList: React.Dispatch<React.SetStateAction<RaporSiswa[]>>;
  raporTahfidzList?: RaporTahfidzSiswa[];
  setRaporTahfidzList?: React.Dispatch<React.SetStateAction<RaporTahfidzSiswa[]>>;
  tujuanPembelajaranList?: TujuanPembelajaranRapor[];
  setTujuanPembelajaranList?: React.Dispatch<React.SetStateAction<TujuanPembelajaranRapor[]>>;
  kokurikulerList?: KokurikulerItem[];
  setKokurikulerList?: React.Dispatch<React.SetStateAction<KokurikulerItem[]>>;
  nilaiSemesterList?: RekapNilaiSemesterSiswa[];
  setNilaiSemesterList?: React.Dispatch<React.SetStateAction<RekapNilaiSemesterSiswa[]>>;
  theme?: 'dark' | 'light';
}

export const RaporView: React.FC<RaporViewProps> = ({
  siswaList,
  guruList = [],
  rombelList = [],
  mapelList = [],
  ekskulList = [],
  absensiHarian = [],
  hasilUjianList = [],
  schoolSettings,
  currentRole = 'admin',
  userEmail = '',
  loginUsername = '',
  subTab: externalSubTab,
  setSubTab: externalSetSubTab,
  raporList,
  setRaporList,
  raporTahfidzList: externalTahfidzList,
  setRaporTahfidzList: externalSetTahfidzList,
  tujuanPembelajaranList: externalTpList,
  setTujuanPembelajaranList: externalSetTpList,
  kokurikulerList: externalKokurList,
  setKokurikulerList: externalSetKokurList,
  nilaiSemesterList: externalNilaiSemesterList,
  setNilaiSemesterList: externalSetNilaiSemesterList,
  theme = 'light'
}) => {
  const [internalTahfidzList, setInternalTahfidzList] = useState<RaporTahfidzSiswa[]>(() => {
    try {
      const saved = localStorage.getItem('edu_raporTahfidzList');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_RAPOR_TAHFIDZ;
  });

  const tahfidzList = externalTahfidzList || internalTahfidzList;
  const setTahfidzList = externalSetTahfidzList || setInternalTahfidzList;

  const [internalTpList, setInternalTpList] = useState<TujuanPembelajaranRapor[]>(() => {
    try {
      const saved = localStorage.getItem('edu_tujuanPembelajaranList');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_TUJUAN_PEMBELAJARAN;
  });

  const tpList = externalTpList || internalTpList;
  const setTpList = externalSetTpList || setInternalTpList;

  const [internalKokurList, setInternalKokurList] = useState<KokurikulerItem[]>(() => {
    try {
      const saved = localStorage.getItem('edu_kokurikulerList');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_KOKURIKULER;
  });

  const kokurList = externalKokurList || internalKokurList;
  const setKokurList = externalSetKokurList || setInternalKokurList;

  const [internalNilaiSemesterList, setInternalNilaiSemesterList] = useState<RekapNilaiSemesterSiswa[]>(() => {
    try {
      const saved = localStorage.getItem('edu_nilaiSemesterList');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const nilaiSemesterData = externalNilaiSemesterList || internalNilaiSemesterList;
  const setNilaiSemesterData = externalSetNilaiSemesterList || setInternalNilaiSemesterList;

  const [internalSubTab, setInternalSubTab] = useState<RaporSubTab>('cetak_rapor');
  const subTab = externalSubTab || internalSubTab;
  const setSubTab = externalSetSubTab || setInternalSubTab;

  useEffect(() => {
    if (currentRole === 'guru' && subTab === 'pengaturan_rapor') {
      setSubTab('cetak_rapor');
    } else if (currentRole === 'guru_quran' && subTab !== 'rapor_tahfidz') {
      setSubTab('rapor_tahfidz');
    }
  }, [currentRole, subTab]);

  // Filter & Search states
  const [selectedKelas, setSelectedKelas] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSemester, setSelectedSemester] = useState<'Ganjil' | 'Genap'>('Genap');
  const [selectedTahunAjaran, setSelectedTahunAjaran] = useState<string>('2026/2027');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal Preview & Cetak Rapor
  const [activePrintRapor, setActivePrintRapor] = useState<RaporSiswa | null>(null);
  const [modalBookletTab, setModalBookletTab] = useState<'semua' | 'cover' | 'sekolah' | 'siswa' | 'nilai'>('semua');
  const [modalLanguageMode, setModalLanguageMode] = useState<RaporLanguageMode>('bilingual');
  const [bilingualPreviewMode, setBilingualPreviewMode] = useState<RaporLanguageMode>('bilingual');
  const printContainerRef = useRef<HTMLDivElement>(null);

  const openPrintRapor = (rapor: RaporSiswa, mode: RaporLanguageMode = 'id', initialBookletTab: 'semua' | 'cover' | 'sekolah' | 'siswa' | 'nilai' = 'semua') => {
    setModalLanguageMode(mode);
    setModalBookletTab(initialBookletTab);
    setActivePrintRapor(rapor);
  };

  // Matching student profile for full 17 identity details
  const activeSiswaObj = useMemo(() => {
    if (!activePrintRapor) return null;
    return siswaList.find(s => s.id === activePrintRapor.siswaId || s.nisn === activePrintRapor.nisn) || null;
  }, [activePrintRapor, siswaList]);

  // Modal Edit Rapor
  const [editingRapor, setEditingRapor] = useState<RaporSiswa | null>(null);
  const [showBilingualEditFields, setShowBilingualEditFields] = useState<boolean>(false);

  // Input Massal & Manual Nilai State
  const [inputNilaiMode, setInputNilaiMode] = useState<'massal' | 'manual_siswa'>('massal');
  const [inputMassalKelas, setInputMassalKelas] = useState<string>('');
  const [inputMassalMapel, setInputMassalMapel] = useState<string>('');
  const [inputMassalGuruMapel, setInputMassalGuruMapel] = useState<string>('');
  const [massalNilaiState, setMassalNilaiState] = useState<Record<string, DaftarNilaiRowDraft>>({});
  const [bulkQuickScore, setBulkQuickScore] = useState<string>('85');
  const [bulkQuickTarget, setBulkQuickTarget] = useState<
    'all' | 'materi1' | 'materi2' | 'materi3' | 'bab1' | 'bab2' | 'bab3' | 'ujianPraktik' | 'sts' | 'sas'
  >('materi1');
  const [customInputKkm, setCustomInputKkm] = useState<number>(75);
  const [showMassalCapaian, setShowMassalCapaian] = useState<boolean>(false);

  // Input Nilai Manual Per Siswa State
  const [manualSiswaId, setManualSiswaId] = useState<string>('');
  const [manualRaporDraft, setManualRaporDraft] = useState<RaporSiswa | null>(null);
  const [newManualMapelName, setNewManualMapelName] = useState<string>('');

  // Input Nilai Ekstrakurikuler State
  const PREDIKAT_EKSKUL_LIST: Array<'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang'> = [
    'Sangat Baik',
    'Baik',
    'Cukup',
    'Kurang',
  ];
  const [ekskulInputMode, setEkskulInputMode] = useState<'per_ekskul' | 'per_siswa'>('per_ekskul');
  const [selectedEkskulId, setSelectedEkskulId] = useState<string>('');
  const [customEkskulName, setCustomEkskulName] = useState<string>('');
  const [ekskulFilterKelas, setEkskulFilterKelas] = useState<string>('Anggota');
  const [ekskulSearchQuery, setEkskulSearchQuery] = useState<string>('');
  const [bulkEkskulPredikat, setBulkEkskulPredikat] = useState<'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang'>('Sangat Baik');
  const [ekskulDraftMap, setEkskulDraftMap] = useState<
    Record<
      string,
      {
        included: boolean;
        predikat: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
        keterangan: string;
        keteranganEn: string;
      }
    >
  >({});
  const [newManualEkskulId, setNewManualEkskulId] = useState<string>('');
  const [newManualEkskulCustom, setNewManualEkskulCustom] = useState<string>('');

  // Tujuan Pembelajaran (TP) State
  const [tpSearchQuery, setTpSearchQuery] = useState<string>('');
  const [tpFilterMapel, setTpFilterMapel] = useState<string>('Semua');
  const [tpFilterFase, setTpFilterFase] = useState<string>('Semua');
  const [tpFilterTingkat, setTpFilterTingkat] = useState<string>('Semua');
  const [tpFilterSemester, setTpFilterSemester] = useState<string>('Semua');
  const [isTpFormOpen, setIsTpFormOpen] = useState<boolean>(false);
  const [editingTpId, setEditingTpId] = useState<string | null>(null);
  const [tpFormDraft, setTpFormDraft] = useState<{
    kodeTp: string;
    mataPelajaran: string;
    fase: string;
    tingkatKelas: string;
    semester: 'Ganjil' | 'Genap';
    tujuanPembelajaran: string;
    tujuanPembelajaranEn: string;
  }>({
    kodeTp: '',
    mataPelajaran: 'Matematika',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 7',
    semester: 'Genap',
    tujuanPembelajaran: '',
    tujuanPembelajaranEn: '',
  });
  const [selectedMassalTpId, setSelectedMassalTpId] = useState<string>('');

  // Data Kokurikuler (P5) State
  const DIMENSI_P5_LIST = [
    'Beriman & Bertakwa kepada Tuhan YME',
    'Berkebhinekaan Global',
    'Gotong Royong',
    'Mandiri',
    'Bernalar Kritis',
    'Kreatif',
  ];
  const PREDIKAT_P5_LIST: Array<'Sangat Berkembang' | 'Berkembang Sesuai Harapan' | 'Mulai Berkembang' | 'Belum Berkembang'> = [
    'Sangat Berkembang',
    'Berkembang Sesuai Harapan',
    'Mulai Berkembang',
    'Belum Berkembang',
  ];
  const [kokurSearchQuery, setKokurSearchQuery] = useState<string>('');
  const [kokurFilterTingkat, setKokurFilterTingkat] = useState<string>('Semua');
  const [kokurFilterSemester, setKokurFilterSemester] = useState<string>('Semua');
  const [isKokurFormOpen, setIsKokurFormOpen] = useState<boolean>(false);
  const [editingKokurId, setEditingKokurId] = useState<string | null>(null);
  const [kokurFormDraft, setKokurFormDraft] = useState<{
    namaProjek: string;
    namaProjekEn: string;
    fase: string;
    tingkatKelas: string;
    semester: 'Ganjil' | 'Genap';
    tahunAjaran: string;
    deskripsi: string;
    deskripsiEn: string;
    dimensi: string[];
  }>({
    namaProjek: '',
    namaProjekEn: '',
    fase: 'Fase D',
    tingkatKelas: 'Semua Kelas',
    semester: 'Genap',
    tahunAjaran: '2026/2027',
    deskripsi: '',
    deskripsiEn: '',
    dimensi: ['Beriman & Bertakwa kepada Tuhan YME', 'Gotong Royong', 'Kreatif'],
  });
  const [gradingKokurId, setGradingKokurId] = useState<string | null>(null);
  const [gradingFilterKelas, setGradingFilterKelas] = useState<string>('Semua');
  const [gradingDraftMap, setGradingDraftMap] = useState<
    Record<string, { predikat: 'Sangat Berkembang' | 'Berkembang Sesuai Harapan' | 'Mulai Berkembang' | 'Belum Berkembang'; catatan: string }>
  >({});

  // Leger Print Modal
  const [showLegerPrintModal, setShowLegerPrintModal] = useState<boolean>(false);
  const legerPrintRef = useRef<HTMLDivElement>(null);

  // Settings State
  const [tampilkanRanking, setTampilkanRanking] = useState<boolean>(false);
  const [tanggalTitimangsa, setTanggalTitimangsa] = useState<string>('2026-06-20');
  const [tempatTitimangsa, setTempatTitimangsa] = useState<string>(schoolSettings?.kotaKabupaten || 'Jakarta Selatan');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Flexible class matcher (handles "VIII - Al Biruni" vs "Al Biruni", whitespace, case)
  const isSiswaInKelas = (s: Siswa, targetKelas: string): boolean => {
    if (!targetKelas || targetKelas === 'Semua') return true;
    const norm = (val?: string) => (val || '').trim().toLowerCase();
    const sKelas = norm(s.kelas);
    const sRombel = norm(s.rombel);
    const tKelas = norm(targetKelas);
    if (!tKelas) return true;
    if (sKelas === tKelas || sRombel === tKelas) return true;
    const stripPrefix = (v: string) => v.replace(/^(vii|viii|ix|x|xi|xii|kelas\s*\d+|\d+)\s*[-–]\s*/i, '').trim();
    const sClean = stripPrefix(sKelas);
    const tClean = stripPrefix(tKelas);
    return (sClean !== '' && sClean === tClean) || sKelas.endsWith(tClean) || tKelas.endsWith(sClean);
  };

  // Effective subjects list with fallback
  const effectiveMapelList = useMemo(() => {
    if (mapelList.length > 0) return mapelList;
    return [
      { id: 'm-1', namaMapel: 'Pendidikan Agama Islam & Budi Pekerti', kkm: 75 },
      { id: 'm-2', namaMapel: 'Pendidikan Pancasila', kkm: 75 },
      { id: 'm-3', namaMapel: 'Bahasa Indonesia', kkm: 75 },
      { id: 'm-4', namaMapel: 'Matematika', kkm: 75 },
      { id: 'm-5', namaMapel: 'Ilmu Pengetahuan Alam (IPA)', kkm: 75 },
      { id: 'm-6', namaMapel: 'Ilmu Pengetahuan Sosial (IPS)', kkm: 70 },
      { id: 'm-7', namaMapel: 'Bahasa Inggris', kkm: 75 },
      { id: 'm-8', namaMapel: 'Informatika', kkm: 75 },
      { id: 'm-9', namaMapel: 'Pendidikan Jasmani, Olahraga & Kesehatan', kkm: 75 },
      { id: 'm-10', namaMapel: 'Seni Budaya & Prakarya', kkm: 75 },
    ] as MataPelajaranItem[];
  }, [mapelList]);

  // Available classes list from rombel or siswa
  const availableKelasList = useMemo(() => {
    const set = new Set<string>();
    siswaList.forEach(s => {
      if (s.kelas && s.kelas.trim()) set.add(s.kelas.trim());
    });
    rombelList.forEach(r => {
      if (r.namaRombel && r.namaRombel.trim()) set.add(r.namaRombel.trim());
    });
    if (set.size === 0) {
      ['VII - Ibnu Sina', 'VIII - Al Biruni', 'IX - Umar bin Khattab', 'IX - Utsman bin Affan'].forEach(k => set.add(k));
    }
    return Array.from(set).sort();
  }, [rombelList, siswaList]);

  // Keep inputMassalKelas & inputMassalMapel synced with real options
  useEffect(() => {
    if (availableKelasList.length > 0) {
      if (!inputMassalKelas || (inputMassalKelas !== 'Semua' && !availableKelasList.includes(inputMassalKelas))) {
        const classWithStudents = availableKelasList.find(k => siswaList.some(s => isSiswaInKelas(s, k)));
        setInputMassalKelas(classWithStudents || availableKelasList[0]);
      }
    }
  }, [availableKelasList, siswaList, inputMassalKelas]);

  useEffect(() => {
    if (effectiveMapelList.length > 0) {
      if (!inputMassalMapel || !effectiveMapelList.some(m => m.namaMapel === inputMassalMapel)) {
        const math = effectiveMapelList.find(m => m.namaMapel.toLowerCase().includes('matematika'));
        setInputMassalMapel(math?.namaMapel || effectiveMapelList[0].namaMapel);
      }
    }
  }, [effectiveMapelList, inputMassalMapel]);

  // Keep manualSiswaId synced with siswaList
  useEffect(() => {
    if (siswaList.length > 0 && (!manualSiswaId || !siswaList.some(s => s.id === manualSiswaId))) {
      setManualSiswaId(siswaList[0].id);
    }
  }, [siswaList, manualSiswaId]);

  // Current active logged in student (if role is siswa)
  const activeSiswaLogin = useMemo(() => {
    if (currentRole !== 'siswa') return null;
    const emailLower = userEmail?.toLowerCase().trim() || '';
    const found = siswaList.find(s => 
      (s.email && s.email.toLowerCase() === emailLower) || 
      (s.username && s.username.toLowerCase() === emailLower.split('@')[0])
    );
    return found || siswaList[0] || null;
  }, [currentRole, userEmail, siswaList]);

  // Helper to generate full default rapor for a student
  const generateDefaultRaporForSiswa = (siswa: Siswa): RaporSiswa => {
    // Cari wali kelas rombel
    const rombel = rombelList.find(r => r.namaRombel === siswa.kelas);
    const matchedGuru = guruList.find(g => g.nama === rombel?.waliKelasNama);
    
    // Cari rekap absensi
    const siswaAbsen = absensiHarian.filter(a => a.siswaId === siswa.id);
    const sakitCount = siswaAbsen.filter(a => a.status === 'Sakit').length;
    const izinCount = siswaAbsen.filter(a => a.status === 'Izin').length;
    const alpaCount = siswaAbsen.filter(a => a.status === 'Alpha').length;

    // Nilai mapel standar
    const defaultMapel: NilaiMapelRapor[] = (mapelList.length > 0 ? mapelList : [
      { id: 'm-1', namaMapel: 'Pendidikan Agama Islam & Budi Pekerti', kkm: 75 },
      { id: 'm-2', namaMapel: 'Pendidikan Pancasila', kkm: 75 },
      { id: 'm-3', namaMapel: 'Bahasa Indonesia', kkm: 75 },
      { id: 'm-4', namaMapel: 'Matematika', kkm: 75 },
      { id: 'm-5', namaMapel: 'Ilmu Pengetahuan Alam (IPA)', kkm: 75 },
      { id: 'm-6', namaMapel: 'Ilmu Pengetahuan Sosial (IPS)', kkm: 70 },
      { id: 'm-7', namaMapel: 'Bahasa Inggris', kkm: 75 },
      { id: 'm-8', namaMapel: 'Informatika', kkm: 75 },
      { id: 'm-9', namaMapel: 'Pendidikan Jasmani, Olahraga & Kesehatan', kkm: 75 },
      { id: 'm-10', namaMapel: 'Seni Budaya & Prakarya', kkm: 75 },
    ] as any[]).map((m: any, idx: number) => {
      // Periksa apakah ada nilai CBT untuk mapel ini
      const cbt = hasilUjianList.find(h => h.siswaId === siswa.id || h.siswaNama === siswa.nama);
      const baseScore = cbt?.nilaiTotal && cbt.nilaiTotal > 40 ? Math.min(100, Math.max(75, cbt.nilaiTotal + (idx % 5))) : (84 + (idx % 10));
      const formatif = Math.min(100, baseScore - 2 + (idx % 3));
      const sumatif = Math.min(100, baseScore + 2);
      const akhir = Math.round((formatif + sumatif) / 2);
      const predikat: 'A' | 'B' | 'C' | 'D' = akhir >= 88 ? 'A' : akhir >= 78 ? 'B' : akhir >= 68 ? 'C' : 'D';

      return {
        mapelId: m.id || `mapel-${idx}`,
        namaMapel: m.namaMapel || m.nama || 'Mata Pelajaran',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: m.kkm || 75,
        nilaiFormatif: formatif,
        nilaiSumatif: sumatif,
        nilaiAkhir: akhir,
        capaianKompetensi: `Menunjukkan penguasaan sangat baik dalam capaian pembelajaran ${m.namaMapel || 'mata pelajaran'} dan berpartisipasi aktif dalam kegiatan asesmen sumatif.`,
        predikat
      };
    });

    const matchedMemberEkskul = ekskulList.filter(e =>
      Array.isArray(e.anggotaSiswaIds) && e.anggotaSiswaIds.includes(siswa.id)
    );
    const defaultEkskul: NilaiEkskulRapor[] =
      matchedMemberEkskul.length > 0
        ? matchedMemberEkskul.map(e => ({
            ekskulId: e.id,
            namaEkskul: e.namaEkskul,
            namaEkskulEn: translateEkskulName(e.namaEkskul),
            predikat: 'Baik',
            keterangan: `Aktif berpartisipasi, kooperatif, dan menunjukkan perkembangan yang baik dalam kegiatan ${e.namaEkskul}.`,
            keteranganEn: generateEnglishEkskulDesc(e.namaEkskul, 'Baik')
          }))
        : [
            {
              namaEkskul: 'Praja Muda Karana (Pramuka)',
              namaEkskulEn: 'Scouting (Pramuka)',
              predikat: 'Sangat Baik',
              keterangan: 'Aktif, disiplin, dan patuh terhadap kode kehormatan Dasa Darma Pramuka.'
            },
            {
              namaEkskul: 'Robotik & Literasi Digital',
              namaEkskulEn: 'Robotics & Digital Literacy',
              predikat: 'Baik',
              keterangan: 'Menunjukkan kreativitas dan kerja sama kelompok yang baik dalam eksperimen teknologi.'
            }
          ];

    return {
      id: `rap-${siswa.id}-${Date.now().toString().slice(-4)}`,
      siswaId: siswa.id,
      siswaNama: siswa.nama,
      nisn: siswa.nisn || '0081234567',
      nis: siswa.nis || '10200',
      kelas: siswa.kelas || 'IX - Utsman bin Affan',
      tingkatKelas: siswa.tingkatKelas || 'Kelas 9',
      fase: 'Fase D',
      semester: selectedSemester,
      tahunAjaran: selectedTahunAjaran,
      kurikulum: 'Kurikulum Merdeka',
      tanggalRapor: tanggalTitimangsa,
      tempatPenerbitan: tempatTitimangsa,
      nilaiMapel: defaultMapel,
      nilaiEkskul: defaultEkskul,
      presensi: {
        sakit: Math.max(0, sakitCount),
        izin: Math.max(0, izinCount),
        tanpaKeterangan: Math.max(0, alpaCount)
      },
      catatanWaliKelas: `Ananda ${siswa.nama} menunjukkan perkembangan belajar yang positif, berakhlak mulia, dan tekun. Pertahankan semangat belajar yang tinggi dan tingkatkan prestasimu ke jenjang berikutnya.`,
      projekPancasila: 'Berkembang Sangat Baik dalam dimensi Beriman, Bertakwa kepada Tuhan YME, Mandiri, dan Bernalar Kritis dalam projek P5 Gaya Hidup Berkelanjutan.',
      statusKenaikan: siswa.kelas.includes('9') ? 'Lulus' : 'Naik ke Kelas Berikutnya',
      waliKelasNama: rombel?.waliKelasNama || matchedGuru?.nama || 'Giar Hermawan, S.Kom',
      waliKelasNip: matchedGuru?.nip || '198204102010011010',
      kepalaSekolahNama: schoolSettings?.kepalaSekolah || 'Dr. H. Ahmad Dahlan, M.Pd.',
      kepalaSekolahNip: schoolSettings?.nipKepalaSekolah || '197508151999031002',
      status: 'Diterbitkan',
      updatedAt: new Date().toISOString()
    };
  };

  // Filtered Rapor List
  const filteredRaporList = useMemo(() => {
    // If role is siswa, ONLY show their own report card
    if (currentRole === 'siswa' && activeSiswaLogin) {
      const myRapor = raporList.find(r => r.siswaId === activeSiswaLogin.id || r.siswaNama.toLowerCase() === activeSiswaLogin.nama.toLowerCase());
      if (myRapor) return [myRapor];
      return [generateDefaultRaporForSiswa(activeSiswaLogin)];
    }

    return siswaList
      .filter(s => {
        const matchKelas = selectedKelas === 'Semua' || isSiswaInKelas(s, selectedKelas);
        const matchQuery = !searchQuery || 
          s.nama.toLowerCase().includes(searchQuery.toLowerCase()) || 
          s.nisn?.includes(searchQuery) || 
          s.nis?.includes(searchQuery);
        return matchKelas && matchQuery;
      })
      .map(s => {
        const found = raporList.find(r => r.siswaId === s.id || r.siswaNama.toLowerCase() === s.nama.toLowerCase());
        return found || generateDefaultRaporForSiswa(s);
      });
  }, [siswaList, raporList, selectedKelas, searchQuery, currentRole, activeSiswaLogin]);

  // Leger Data for selected class
  const legerData = useMemo(() => {
    const targetKelas = inputMassalKelas || availableKelasList[0];
    const siswaInClass = siswaList.filter(s => isSiswaInKelas(s, targetKelas));
    
    const records = siswaInClass.map(s => {
      const rapor = raporList.find(r => r.siswaId === s.id) || generateDefaultRaporForSiswa(s);
      const totalNilai = rapor.nilaiMapel.reduce((sum, m) => sum + (m.nilaiAkhir || 0), 0);
      const rataRata = rapor.nilaiMapel.length > 0 ? Number((totalNilai / rapor.nilaiMapel.length).toFixed(1)) : 0;
      return {
        siswa: s,
        rapor,
        totalNilai,
        rataRata
      };
    });

    // Sort by rataRata descending to compute ranking
    const sorted = [...records].sort((a, b) => b.rataRata - a.rataRata);
    return sorted.map((item, idx) => ({
      ...item,
      ranking: idx + 1
    }));
  }, [siswaList, raporList, inputMassalKelas, availableKelasList]);

  // Synchronize massal input table when class/mapel changes
  const siswaInMassalKelas = useMemo(() => {
    return siswaList.filter(s => isSiswaInKelas(s, inputMassalKelas));
  }, [siswaList, inputMassalKelas]);

  const getEmptyDaftarNilaiRow = (mapelName: string): DaftarNilaiRowDraft => ({
    materi1: null,
    materi2: null,
    materi3: null,
    bab1: null,
    bab2: null,
    bab3: null,
    ujianPraktik: null,
    sts: null,
    sas: null,
    nilaiRaportManual: null,
    capaian: `Menunjukkan pemahaman baik dalam capaian pembelajaran ${mapelName}.`
  });

  const availableTahunAjaranList = useMemo(() => {
    const set = new Set<string>(['2024/2025', '2025/2026', '2026/2027', '2027/2028']);
    if (schoolSettings?.tahunAjaran?.trim()) set.add(schoolSettings.tahunAjaran.trim());
    if (selectedTahunAjaran?.trim()) set.add(selectedTahunAjaran.trim());
    raporList.forEach(r => {
      if (r.tahunAjaran?.trim()) set.add(r.tahunAjaran.trim());
    });
    return Array.from(set).sort();
  }, [schoolSettings?.tahunAjaran, selectedTahunAjaran, raporList]);

  const availableGuruMapelOptions = useMemo(() => {
    const set = new Set<string>();
    guruList.forEach(g => {
      if (g.nama?.trim()) set.add(g.nama.trim());
    });
    effectiveMapelList.forEach(m => {
      if (m.guruPengampuNama?.trim()) set.add(m.guruPengampuNama.trim());
    });
    raporList.forEach(r => {
      r.nilaiMapel.forEach(m => {
        if (m.guruPengampuNama?.trim()) set.add(m.guruPengampuNama.trim());
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
  }, [guruList, effectiveMapelList, raporList]);

  useEffect(() => {
    const normalizedTarget = inputMassalMapel.trim().toLowerCase();
    const matched = effectiveMapelList.find(
      m => m.namaMapel.trim().toLowerCase() === normalizedTarget
    );
    setCustomInputKkm(matched?.kkm ?? 75);

    // Resolve saved guruPengampuNama in class first, otherwise fallback to subject/teacher master
    let detectedGuru = '';
    for (const s of siswaInMassalKelas) {
      const savedRapor = raporList.find(
        r => r.siswaId === s.id || r.siswaNama.trim().toLowerCase() === s.nama.trim().toLowerCase()
      );
      const savedMapel = savedRapor?.nilaiMapel.find(
        m => m.namaMapel.trim().toLowerCase() === normalizedTarget
      );
      if (savedMapel?.guruPengampuNama?.trim()) {
        detectedGuru = savedMapel.guruPengampuNama.trim();
        break;
      }
    }
    if (!detectedGuru && matched?.guruPengampuNama?.trim()) {
      detectedGuru = matched.guruPengampuNama.trim();
    }
    if (!detectedGuru && normalizedTarget) {
      const matchedGuru = guruList.find(g =>
        (g.mataPelajaran || '').trim().toLowerCase().includes(normalizedTarget)
      );
      if (matchedGuru?.nama?.trim()) {
        detectedGuru = matchedGuru.nama.trim();
      }
    }
    setInputMassalGuruMapel(detectedGuru);
  }, [inputMassalMapel, inputMassalKelas, effectiveMapelList, guruList, siswaInMassalKelas, raporList]);

  const handleInitMassalValues = () => {
    const normalizedTarget = inputMassalMapel.trim().toLowerCase();
    const matchedSubjectMeta = effectiveMapelList.find(
      m => m.namaMapel.trim().toLowerCase() === normalizedTarget
    );
    const activeKkm = matchedSubjectMeta?.kkm ?? customInputKkm ?? 75;
    const map: Record<string, DaftarNilaiRowDraft> = {};

    siswaInMassalKelas.forEach(s => {
      const savedRapor = raporList.find(
        r => r.siswaId === s.id || r.siswaNama.trim().toLowerCase() === s.nama.trim().toLowerCase()
      );
      const savedMapel = savedRapor?.nilaiMapel.find(
        m => m.namaMapel.trim().toLowerCase() === normalizedTarget
      );

      if (!savedMapel) {
        map[s.id] = getEmptyDaftarNilaiRow(inputMassalMapel);
        return;
      }

      const hasGranular =
        savedMapel.formatifMateri1 !== undefined ||
        savedMapel.formatifMateri2 !== undefined ||
        savedMapel.formatifMateri3 !== undefined ||
        savedMapel.sumatifBab1 !== undefined ||
        savedMapel.sumatifBab2 !== undefined ||
        savedMapel.sumatifBab3 !== undefined ||
        savedMapel.ujianPraktik !== undefined ||
        savedMapel.nilaiSts !== undefined ||
        savedMapel.nilaiSas !== undefined;

      if (hasGranular) {
        const draft: DaftarNilaiRowDraft = {
          materi1: toNullableScore(savedMapel.formatifMateri1),
          materi2: toNullableScore(savedMapel.formatifMateri2),
          materi3: toNullableScore(savedMapel.formatifMateri3),
          bab1: toNullableScore(savedMapel.sumatifBab1),
          bab2: toNullableScore(savedMapel.sumatifBab2),
          bab3: toNullableScore(savedMapel.sumatifBab3),
          ujianPraktik: toNullableScore(savedMapel.ujianPraktik),
          sts: toNullableScore(savedMapel.nilaiSts),
          sas: toNullableScore(savedMapel.nilaiSas),
          nilaiRaportManual: null,
          capaian:
            savedMapel.capaianKompetensi ||
            `Menunjukkan penguasaan baik dalam capaian pembelajaran ${inputMassalMapel}.`
        };
        const metrics = computeDaftarNilaiMetrics(draft, activeKkm);
        if (
          Number.isFinite(savedMapel.nilaiAkhir) &&
          savedMapel.nilaiAkhir > 0 &&
          metrics.autoRaport !== savedMapel.nilaiAkhir
        ) {
          draft.nilaiRaportManual = savedMapel.nilaiAkhir;
        }
        map[s.id] = draft;
      } else {
        const draft: DaftarNilaiRowDraft = {
          materi1: toNullableScore(savedMapel.nilaiFormatif),
          materi2: null,
          materi3: null,
          bab1: toNullableScore(savedMapel.nilaiSumatif),
          bab2: null,
          bab3: null,
          ujianPraktik: null,
          sts: null,
          sas: null,
          nilaiRaportManual: null,
          capaian:
            savedMapel.capaianKompetensi ||
            `Menunjukkan penguasaan baik dalam capaian pembelajaran ${inputMassalMapel}.`
        };
        const metrics = computeDaftarNilaiMetrics(draft, activeKkm);
        if (
          Number.isFinite(savedMapel.nilaiAkhir) &&
          metrics.autoRaport !== savedMapel.nilaiAkhir
        ) {
          draft.nilaiRaportManual = savedMapel.nilaiAkhir;
        }
        map[s.id] = draft;
      }
    });
    setMassalNilaiState(map);
  };

  // Auto-load massal values whenever class, subject, or tab changes
  useEffect(() => {
    if (subTab === 'input_nilai' && inputMassalKelas && inputMassalMapel) {
      handleInitMassalValues();
    }
  }, [subTab, inputMassalKelas, inputMassalMapel, siswaInMassalKelas.length, raporList]);

  // Summary Totals Row ("Jumlah") for Massal Input Table
  const massalTableSummary = useMemo(() => {
    let sumMateri1 = 0;
    let sumMateri2 = 0;
    let sumMateri3 = 0;
    let sumRataFormatif = 0;
    let sumBab1 = 0;
    let sumBab2 = 0;
    let sumBab3 = 0;
    let sumRataSumatif = 0;
    let countTuntas = 0;
    let countTidakTuntas = 0;
    let sumPraktik = 0;
    let sumSts = 0;
    let sumSas = 0;
    let sumRaport = 0;

    siswaInMassalKelas.forEach(s => {
      const row = massalNilaiState[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
      const m = computeDaftarNilaiMetrics(row, customInputKkm);
      if (row.materi1 !== null) sumMateri1 += row.materi1;
      if (row.materi2 !== null) sumMateri2 += row.materi2;
      if (row.materi3 !== null) sumMateri3 += row.materi3;
      if (m.rataFormatif !== null) sumRataFormatif += m.rataFormatif;
      if (row.bab1 !== null) sumBab1 += row.bab1;
      if (row.bab2 !== null) sumBab2 += row.bab2;
      if (row.bab3 !== null) sumBab3 += row.bab3;
      if (m.rataSumatif !== null) sumRataSumatif += m.rataSumatif;
      if (m.isTuntas) countTuntas += 1;
      if (m.isTidakTuntas) countTidakTuntas += 1;
      if (row.ujianPraktik !== null) sumPraktik += row.ujianPraktik;
      if (row.sts !== null) sumSts += row.sts;
      if (row.sas !== null) sumSas += row.sas;
      if (m.nilaiRaport !== null) sumRaport += m.nilaiRaport;
    });

    const roundOne = (n: number) => Math.round(n * 10) / 10;
    return {
      sumMateri1: roundOne(sumMateri1),
      sumMateri2: roundOne(sumMateri2),
      sumMateri3: roundOne(sumMateri3),
      sumRataFormatif: roundOne(sumRataFormatif),
      sumBab1: roundOne(sumBab1),
      sumBab2: roundOne(sumBab2),
      sumBab3: roundOne(sumBab3),
      sumRataSumatif: roundOne(sumRataSumatif),
      countTuntas,
      countTidakTuntas,
      sumPraktik: roundOne(sumPraktik),
      sumSts: roundOne(sumSts),
      sumSas: roundOne(sumSas),
      sumRaport: roundOne(sumRaport)
    };
  }, [siswaInMassalKelas, massalNilaiState, inputMassalMapel, customInputKkm]);

  // Pull STS / SAS from CBT results
  const handlePullSasFromCbt = () => {
    const normalizedMapel = inputMassalMapel.trim().toLowerCase();
    let matchedStsCount = 0;
    let matchedSasCount = 0;
    const next: Record<string, DaftarNilaiRowDraft> = { ...massalNilaiState };

    siswaInMassalKelas.forEach(s => {
      const candidates = hasilUjianList.filter(
        h =>
          h.siswaId === s.id ||
          h.siswaNama.trim().toLowerCase() === s.nama.trim().toLowerCase()
      );
      if (candidates.length === 0) return;

      const bySubjectList = candidates.filter(h => {
        const examMapel = (h.mataPelajaran || h.judulUjian || '').trim().toLowerCase();
        return (
          examMapel === normalizedMapel ||
          (normalizedMapel && examMapel.includes(normalizedMapel)) ||
          (examMapel && normalizedMapel.includes(examMapel))
        );
      });

      const activeList = bySubjectList.length > 0 ? bySubjectList : candidates;
      const stsCandidate = activeList.find(h => /\b(sts|pts|tengah semester)\b/i.test(`${h.judulUjian || ''} ${h.mataPelajaran || ''}`));
      const sasCandidate = activeList.find(h => !/\b(sts|pts|tengah semester)\b/i.test(`${h.judulUjian || ''} ${h.mataPelajaran || ''}`));

      const prevRow = next[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
      const updatedRow: DaftarNilaiRowDraft = { ...prevRow, nilaiRaportManual: null };
      let changed = false;

      if (stsCandidate) {
        updatedRow.sts = toNullableScore(stsCandidate.nilaiTotal);
        matchedStsCount += 1;
        changed = true;
      }
      if (sasCandidate) {
        updatedRow.sas = toNullableScore(sasCandidate.nilaiTotal);
        matchedSasCount += 1;
        changed = true;
      }

      if (changed) {
        next[s.id] = updatedRow;
      }
    });

    setMassalNilaiState(next);
    const totalMatched = matchedStsCount + matchedSasCount;
    if (totalMatched > 0) {
      const parts: string[] = [];
      if (matchedStsCount > 0) parts.push(`STS (${matchedStsCount} siswa)`);
      if (matchedSasCount > 0) parts.push(`SAS (${matchedSasCount} siswa)`);
      showToast(`Nilai ${parts.join(' & ')} dari CBT berhasil ditarik (${inputMassalMapel}).`);
    } else {
      showToast(`Belum ada hasil CBT yang sesuai untuk siswa di kelas ${inputMassalKelas}.`);
    }
  };

  // Export Daftar Nilai to Excel matching PDF layout
  const handleExportDaftarNilaiExcel = async () => {
    if (siswaInMassalKelas.length === 0) {
      showToast('Tidak ada data siswa untuk diekspor.');
      return;
    }

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Daftar Nilai');

    ws.mergeCells('A1:P1');
    ws.getCell('A1').value = `DAFTAR NILAI MATA PELAJARAN ${inputMassalMapel.toUpperCase()}`;
    ws.getCell('A1').font = { bold: true, size: 13 };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells('A2:P2');
    ws.getCell('A2').value = `Kelas: ${inputMassalKelas} | Guru Mapel: ${inputMassalGuruMapel || '-'} | Semester ${selectedSemester} | Tahun Ajaran ${selectedTahunAjaran} | KKM: ${customInputKkm}`;
    ws.getCell('A2').font = { size: 10 };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

    // Header Row 4 & Row 5
    ws.mergeCells('A4:A5');
    ws.mergeCells('B4:B5');
    ws.mergeCells('C4:E4');
    ws.mergeCells('F4:F5');
    ws.mergeCells('G4:I4');
    ws.mergeCells('J4:J5');
    ws.mergeCells('K4:L4');
    ws.mergeCells('M4:M5');
    ws.mergeCells('N4:N5');
    ws.mergeCells('O4:O5');
    ws.mergeCells('P4:P5');

    ws.getCell('A4').value = 'No';
    ws.getCell('B4').value = 'Nama Siswa';
    ws.getCell('C4').value = 'Formatif Harian';
    ws.getCell('C5').value = 'Materi 1';
    ws.getCell('D5').value = 'Materi 2';
    ws.getCell('E5').value = 'Materi 3';
    ws.getCell('F4').value = 'Rata-rata Nilai Formatif Harian';
    ws.getCell('G4').value = 'Sumatif Harian';
    ws.getCell('G5').value = 'Bab 1';
    ws.getCell('H5').value = 'Bab 2';
    ws.getCell('I5').value = 'Bab 3';
    ws.getCell('J4').value = 'Rata-rata Nilai Sumatif Harian';
    ws.getCell('K4').value = 'Ketuntasan';
    ws.getCell('K5').value = 'Tuntas';
    ws.getCell('L5').value = 'Tidak Tuntas';
    ws.getCell('M4').value = 'Ujian Praktik';
    ws.getCell('N4').value = 'Nilai Sumatif Tengah Semester (STS)';
    ws.getCell('O4').value = 'Nilai Sumatif Akhir Semester (SAS)';
    ws.getCell('P4').value = 'Nilai Raport';

    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };

    [4, 5].forEach(r => {
      const row = ws.getRow(r);
      row.height = r === 4 ? 26 : 22;
      for (let c = 1; c <= 16; c++) {
        const cell = row.getCell(c);
        const isKetuntasan = c === 11 || c === 12;
        const isWhiteSub = r === 5 && ((c >= 3 && c <= 5) || (c >= 7 && c <= 9));
        cell.font = { bold: true, size: 10 };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = thinBorder;
        if (isKetuntasan) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCFE2F3' } };
        } else if (!isWhiteSub) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCBD5E1' } };
        }
      }
    });

    siswaInMassalKelas.forEach((s, idx) => {
      const draft = massalNilaiState[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
      const m = computeDaftarNilaiMetrics(draft, customInputKkm);
      const row = ws.addRow([
        idx + 1,
        s.nama,
        draft.materi1 ?? '',
        draft.materi2 ?? '',
        draft.materi3 ?? '',
        m.rataFormatif ?? '',
        draft.bab1 ?? '',
        draft.bab2 ?? '',
        draft.bab3 ?? '',
        m.rataSumatif ?? '',
        m.isTuntas ? '✓' : '',
        m.isTidakTuntas ? '✓' : '',
        draft.ujianPraktik ?? '',
        draft.sts ?? '',
        draft.sas ?? '',
        m.nilaiRaport ?? ''
      ]);
      row.height = 20;
      for (let c = 1; c <= 16; c++) {
        const cell = row.getCell(c);
        cell.border = thinBorder;
        cell.font = { size: 10, bold: c === 16 };
        cell.alignment = { horizontal: c === 2 ? 'left' : 'center', vertical: 'middle' };
        if (c === 11 || c === 12) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCFE2F3' } };
        }
      }
    });

    const footerRow = ws.addRow([
      '',
      'Jumlah',
      massalTableSummary.sumMateri1,
      massalTableSummary.sumMateri2,
      massalTableSummary.sumMateri3,
      massalTableSummary.sumRataFormatif,
      massalTableSummary.sumBab1,
      massalTableSummary.sumBab2,
      massalTableSummary.sumBab3,
      massalTableSummary.sumRataSumatif,
      massalTableSummary.countTuntas,
      massalTableSummary.countTidakTuntas,
      massalTableSummary.sumPraktik,
      massalTableSummary.sumSts,
      massalTableSummary.sumSas,
      massalTableSummary.sumRaport
    ]);
    footerRow.height = 22;
    for (let c = 1; c <= 16; c++) {
      const cell = footerRow.getCell(c);
      cell.border = thinBorder;
      cell.font = { bold: true, size: 10 };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: c === 11 || c === 12 ? 'FFCFE2F3' : 'FFCBD5E1' }
      };
    }

    ws.columns = [
      { width: 5 },
      { width: 28 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
      { width: 14 },
      { width: 10 },
      { width: 10 },
      { width: 10 },
      { width: 14 },
      { width: 9 },
      { width: 12 },
      { width: 12 },
      { width: 15 },
      { width: 15 },
      { width: 12 }
    ];

    ws.addRow([]);
    const sigLabelRow = ws.addRow([
      '',
      'Mengetahui, Kepala Sekolah',
      '', '', '', '', '', '', '', '', '', '',
      'Guru Mata Pelajaran',
      '', '', ''
    ]);
    sigLabelRow.font = { size: 10 };
    ws.addRow([]);
    ws.addRow([]);
    const sigNameRow = ws.addRow([
      '',
      schoolSettings?.kepalaSekolah || 'Kepala Sekolah',
      '', '', '', '', '', '', '', '', '', '',
      inputMassalGuruMapel || '_______________________',
      '', '', ''
    ]);
    sigNameRow.font = { bold: true, size: 10 };

    const buf = await wb.xlsx.writeBuffer();
    saveAs(
      new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `Daftar_Nilai_${inputMassalMapel.replace(/\s+/g, '_')}_${inputMassalKelas.replace(/\s+/g, '_')}_${selectedSemester}.xlsx`
    );
    showToast('File Excel Daftar Nilai berhasil diunduh.');
  };

  // Print Daftar Nilai PDF matching PDF layout
  const handlePrintDaftarNilai = () => {
    const rowsHtml = siswaInMassalKelas
      .map((s, idx) => {
        const draft = massalNilaiState[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
        const m = computeDaftarNilaiMetrics(draft, customInputKkm);
        return `<tr>
          <td>${idx + 1}</td>
          <td class="left">${escapeDaftarHtml(s.nama)}</td>
          <td>${formatDaftarScore(draft.materi1)}</td>
          <td>${formatDaftarScore(draft.materi2)}</td>
          <td>${formatDaftarScore(draft.materi3)}</td>
          <td>${formatDaftarScore(m.rataFormatif)}</td>
          <td>${formatDaftarScore(draft.bab1)}</td>
          <td>${formatDaftarScore(draft.bab2)}</td>
          <td>${formatDaftarScore(draft.bab3)}</td>
          <td>${formatDaftarScore(m.rataSumatif)}</td>
          <td class="ketuntasan-cell">${m.isTuntas ? '✓' : ''}</td>
          <td class="ketuntasan-cell">${m.isTidakTuntas ? '✓' : ''}</td>
          <td>${formatDaftarScore(draft.ujianPraktik)}</td>
          <td>${formatDaftarScore(draft.sts)}</td>
          <td>${formatDaftarScore(draft.sas)}</td>
          <td><strong>${formatDaftarScore(m.nilaiRaport)}</strong></td>
        </tr>`;
      })
      .join('');

    const html = `
      <div class="header">
        <div>
          <h1>Daftar Nilai — ${escapeDaftarHtml(inputMassalMapel)}</h1>
          <p>${escapeDaftarHtml(schoolSettings?.namaSekolah || 'SMP Islam Modern Al Fakhir')} · Kelas ${escapeDaftarHtml(inputMassalKelas)} · Guru Mapel: <strong>${escapeDaftarHtml(inputMassalGuruMapel || '-')}</strong></p>
        </div>
        <div style="text-align:right">
          <p>Semester ${escapeDaftarHtml(selectedSemester)} · Tahun Ajaran ${escapeDaftarHtml(selectedTahunAjaran)}</p>
          <p>KKM: <strong>${customInputKkm}</strong></p>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th rowspan="2" style="width:28px">No</th>
            <th rowspan="2" style="width:170px">Nama Siswa</th>
            <th colspan="3">Formatif Harian</th>
            <th rowspan="2">Rata-rata Nilai Formatif Harian</th>
            <th colspan="3">Sumatif Harian</th>
            <th rowspan="2">Rata-rata Nilai Sumatif Harian</th>
            <th colspan="2" class="ketuntasan-head">Ketuntasan</th>
            <th rowspan="2">Ujian Praktik</th>
            <th rowspan="2">Nilai Sumatif Tengah Semester (STS)</th>
            <th rowspan="2">Nilai Sumatif Akhir Semester (SAS)</th>
            <th rowspan="2">Nilai Raport</th>
          </tr>
          <tr>
            <th class="sub-white">Materi 1</th>
            <th class="sub-white">Materi 2</th>
            <th class="sub-white">Materi 3</th>
            <th class="sub-white">Bab 1</th>
            <th class="sub-white">Bab 2</th>
            <th class="sub-white">Bab 3</th>
            <th class="ketuntasan-head">Tuntas</th>
            <th class="ketuntasan-head">Tidak Tuntas</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr>
            <td></td>
            <td>Jumlah</td>
            <td>${formatDaftarSum(massalTableSummary.sumMateri1)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumMateri2)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumMateri3)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumRataFormatif)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumBab1)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumBab2)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumBab3)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumRataSumatif)}</td>
            <td class="ketuntasan-cell">${massalTableSummary.countTuntas}</td>
            <td class="ketuntasan-cell">${massalTableSummary.countTidakTuntas}</td>
            <td>${formatDaftarSum(massalTableSummary.sumPraktik)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumSts)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumSas)}</td>
            <td>${formatDaftarSum(massalTableSummary.sumRaport)}</td>
          </tr>
        </tfoot>
      </table>
      <div style="margin-top:22px; display:flex; justify-content:space-between; padding:0 24px; font-size:11px;">
        <div>
          <p style="margin:0;">Mengetahui,</p>
          <p style="margin:2px 0 38px;">Kepala Sekolah</p>
          <p style="margin:0; font-weight:700; text-decoration:underline;">${escapeDaftarHtml(schoolSettings?.kepalaSekolah || '_______________________')}</p>
        </div>
        <div>
          <p style="margin:0;">${escapeDaftarHtml(tempatTitimangsa || 'Depok')}, ${escapeDaftarHtml(tanggalTitimangsa || '')}</p>
          <p style="margin:2px 0 38px;">Guru Mata Pelajaran</p>
          <p style="margin:0; font-weight:700; text-decoration:underline;">${escapeDaftarHtml(inputMassalGuruMapel || '_______________________')}</p>
        </div>
      </div>
    `;
    printDaftarNilaiIframe(`Daftar Nilai ${inputMassalMapel} - ${inputMassalKelas} (${selectedSemester} ${selectedTahunAjaran})`, html);
  };

  // Auto-load manual student draft whenever manualSiswaId or raporList changes
  useEffect(() => {
    if (!manualSiswaId) {
      setManualRaporDraft(null);
      return;
    }
    const targetSiswa = siswaList.find(s => s.id === manualSiswaId);
    if (!targetSiswa) return;
    const existing = raporList.find(r => r.siswaId === targetSiswa.id || r.siswaNama.toLowerCase() === targetSiswa.nama.toLowerCase());
    setManualRaporDraft(existing ? JSON.parse(JSON.stringify(existing)) : generateDefaultRaporForSiswa(targetSiswa));
  }, [manualSiswaId, siswaList, raporList]);

  const handleSaveManualSiswaDraft = () => {
    if (!manualRaporDraft) return;
    setRaporList(prev => {
      const idx = prev.findIndex(r => r.siswaId === manualRaporDraft.siswaId);
      const updatedRecord: RaporSiswa = {
        ...manualRaporDraft,
        updatedAt: new Date().toISOString()
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = updatedRecord;
        return copy;
      }
      return [updatedRecord, ...prev];
    });
    showToast(`Nilai manual rapor ${manualRaporDraft.siswaNama} berhasil disimpan!`);
  };

  // Sync / Auto-generate all report cards from CBT & Absensi
  const handleAutoSyncFromCbtAndAbsensi = () => {
    const updated: RaporSiswa[] = siswaList.map(s => {
      const existing = raporList.find(r => r.siswaId === s.id);
      const base = existing || generateDefaultRaporForSiswa(s);
      
      // Update attendance from real Absensi database
      const sAbsen = absensiHarian.filter(a => a.siswaId === s.id);
      const sakit = sAbsen.filter(a => a.status === 'Sakit').length;
      const izin = sAbsen.filter(a => a.status === 'Izin').length;
      const alpa = sAbsen.filter(a => a.status === 'Alpha').length;

      // Update CBT score for CBT exams
      const cbt = hasilUjianList.find(h => h.siswaId === s.id || h.siswaNama === s.nama);
      const updatedMapel = base.nilaiMapel.map(m => {
        if (cbt && (m.namaMapel.toLowerCase().includes('matematika') || m.namaMapel.toLowerCase().includes('informatika'))) {
          const sumatifCbt = cbt.nilaiTotal || m.nilaiSumatif;
          const akhir = Math.round((m.nilaiFormatif + sumatifCbt) / 2);
          return {
            ...m,
            nilaiSumatif: sumatifCbt,
            nilaiAkhir: akhir,
            predikat: (akhir >= 88 ? 'A' : akhir >= 78 ? 'B' : akhir >= 68 ? 'C' : 'D') as any
          };
        }
        return m;
      });

      return {
        ...base,
        presensi: { sakit, izin, tanpaKeterangan: alpa },
        nilaiMapel: updatedMapel,
        updatedAt: new Date().toISOString()
      };
    });

    setRaporList(updated);
    showToast('Berhasil menyinkronkan nilai CBT & presensi kehadiran seluruh siswa!');
  };

  // Save Massal Grades
  const handleSaveMassalNilai = () => {
    if (siswaInMassalKelas.length === 0) {
      showToast('Tidak ada siswa pada kelas terpilih untuk disimpan.');
      return;
    }

    const normalizedTargetMapel = inputMassalMapel.trim().toLowerCase();
    const matchedSubjectMeta = effectiveMapelList.find(
      m => m.namaMapel.trim().toLowerCase() === normalizedTargetMapel
    );

    const updated = [...raporList];
    let savedCount = 0;

    siswaInMassalKelas.forEach((s, i) => {
      const currentValues = massalNilaiState[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
      const metrics = computeDaftarNilaiMetrics(currentValues, customInputKkm);
      const hasAnyValue =
        currentValues.materi1 !== null ||
        currentValues.materi2 !== null ||
        currentValues.materi3 !== null ||
        currentValues.bab1 !== null ||
        currentValues.bab2 !== null ||
        currentValues.bab3 !== null ||
        currentValues.ujianPraktik !== null ||
        currentValues.sts !== null ||
        currentValues.sas !== null ||
        currentValues.nilaiRaportManual !== null;

      const idx = updated.findIndex(
        r => r.siswaId === s.id || r.siswaNama.trim().toLowerCase() === s.nama.trim().toLowerCase()
      );
      const baseRapor = idx >= 0 ? updated[idx] : generateDefaultRaporForSiswa(s);

      const existingMapelIdx = baseRapor.nilaiMapel.findIndex(
        m => m.namaMapel.trim().toLowerCase() === normalizedTargetMapel
      );
      const existingMapel = existingMapelIdx >= 0 ? baseRapor.nilaiMapel[existingMapelIdx] : undefined;

      if (!hasAnyValue && !existingMapel) {
        return;
      }

      const formatifAkhir = metrics.rataFormatif !== null ? Math.round(metrics.rataFormatif) : 0;
      const sumatifParts = [metrics.rataSumatif, currentValues.ujianPraktik, currentValues.sts, currentValues.sas].filter(
        (v): v is number => v !== null
      );
      const sumatifAkhir =
        sumatifParts.length > 0
          ? Math.round(sumatifParts.reduce((a, b) => a + b, 0) / sumatifParts.length)
          : metrics.nilaiRaport ?? 0;
      const finalScore = metrics.nilaiRaport !== null ? Math.round(metrics.nilaiRaport) : 0;
      const predikat = getPredikatByScore(finalScore);

      const mapelObj: NilaiMapelRapor = {
        ...(existingMapel || {}),
        mapelId: existingMapel?.mapelId || matchedSubjectMeta?.id || `m-${Date.now()}-${i}`,
        namaMapel: existingMapel?.namaMapel || inputMassalMapel,
        kelompok: existingMapel?.kelompok || 'Kelompok A (Umum / Wajib)',
        kkm: customInputKkm,
        nilaiFormatif: formatifAkhir,
        nilaiSumatif: sumatifAkhir,
        nilaiAkhir: finalScore,
        capaianKompetensi:
          currentValues.capaian ||
          existingMapel?.capaianKompetensi ||
          `Menunjukkan penguasaan ${finalScore >= 88 ? 'sangat baik' : finalScore >= 78 ? 'baik' : 'cukup'} dalam capaian pembelajaran ${inputMassalMapel}.`,
        predikat,
        formatifMateri1: currentValues.materi1 ?? null,
        formatifMateri2: currentValues.materi2 ?? null,
        formatifMateri3: currentValues.materi3 ?? null,
        sumatifBab1: currentValues.bab1 ?? null,
        sumatifBab2: currentValues.bab2 ?? null,
        sumatifBab3: currentValues.bab3 ?? null,
        ujianPraktik: currentValues.ujianPraktik ?? null,
        nilaiSts: currentValues.sts ?? null,
        nilaiSas: currentValues.sas ?? null,
        guruPengampuNama: inputMassalGuruMapel || existingMapel?.guruPengampuNama || ''
      };

      const newMapelList = [...baseRapor.nilaiMapel];
      if (existingMapelIdx >= 0) {
        newMapelList[existingMapelIdx] = mapelObj;
      } else {
        newMapelList.push(mapelObj);
      }

      const updatedRapor: RaporSiswa = {
        ...baseRapor,
        semester: selectedSemester,
        tahunAjaran: selectedTahunAjaran,
        nilaiMapel: newMapelList,
        updatedAt: new Date().toISOString()
      };

      if (idx >= 0) {
        updated[idx] = updatedRapor;
      } else {
        updated.push(updatedRapor);
      }
      savedCount += 1;
    });

    if (savedCount === 0) {
      showToast('Isi minimal satu nilai siswa terlebih dahulu sebelum menyimpan.');
      return;
    }

    setRaporList(updated);
    const kelasLabel = inputMassalKelas === 'Semua' ? 'semua kelas' : `kelas ${inputMassalKelas}`;
    showToast(`Daftar Nilai ${inputMassalMapel} untuk ${kelasLabel} (${savedCount} siswa) berhasil disimpan!`);
  };

  // ==========================================
  // INPUT NILAI EKSTRAKURIKULER HANDLERS
  // ==========================================
  const buildDefaultEkskulKeterangan = (
    namaEkskul: string,
    predikat: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang'
  ): string => {
    const nama = namaEkskul.trim() || 'Ekstrakurikuler';
    if (predikat === 'Sangat Baik') {
      return `Sangat aktif, disiplin, dan menunjukkan capaian prestasi yang membanggakan dalam kegiatan ${nama}.`;
    }
    if (predikat === 'Baik') {
      return `Aktif berpartisipasi, kooperatif, dan menunjukkan perkembangan yang baik dalam kegiatan ${nama}.`;
    }
    if (predikat === 'Cukup') {
      return `Cukup aktif mengikuti latihan dan kegiatan ${nama}, terus tingkatkan konsistensi dan keterlibatan.`;
    }
    return `Perlu bimbingan untuk meningkatkan kehadiran dan keaktifan dalam mengikuti kegiatan ${nama}.`;
  };

  useEffect(() => {
    if (ekskulList.length > 0) {
      if (!selectedEkskulId || (selectedEkskulId !== '__custom__' && !ekskulList.some(e => e.id === selectedEkskulId))) {
        setSelectedEkskulId(ekskulList[0].id);
      }
      if (!newManualEkskulId || (newManualEkskulId !== '__custom__' && !ekskulList.some(e => e.id === newManualEkskulId))) {
        setNewManualEkskulId(ekskulList[0].id);
      }
    } else {
      if (!selectedEkskulId) setSelectedEkskulId('__custom__');
      if (!newManualEkskulId) setNewManualEkskulId('__custom__');
    }
  }, [ekskulList, selectedEkskulId, newManualEkskulId]);

  const activeMasterEkskul = useMemo(
    () => ekskulList.find(e => e.id === selectedEkskulId) || null,
    [ekskulList, selectedEkskulId]
  );

  const activeTargetEkskulName = useMemo(() => {
    if (selectedEkskulId === '__custom__') return customEkskulName.trim();
    return activeMasterEkskul?.namaEkskul || '';
  }, [selectedEkskulId, customEkskulName, activeMasterEkskul]);

  useEffect(() => {
    if (subTab !== 'nilai_ekskul') return;
    const targetNameLower = activeTargetEkskulName.trim().toLowerCase();
    const nextDraft: Record<
      string,
      {
        included: boolean;
        predikat: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
        keterangan: string;
        keteranganEn: string;
      }
    > = {};

    siswaList.forEach(s => {
      const existingRapor =
        raporList.find(r => r.siswaId === s.id || r.siswaNama.trim().toLowerCase() === s.nama.trim().toLowerCase()) ||
        generateDefaultRaporForSiswa(s);

      const matchedEntry = existingRapor.nilaiEkskul.find(
        e =>
          (activeMasterEkskul && e.ekskulId === activeMasterEkskul.id) ||
          (targetNameLower !== '' && e.namaEkskul.trim().toLowerCase() === targetNameLower)
      );
      const isRegisteredMember = Boolean(activeMasterEkskul?.anggotaSiswaIds?.includes(s.id));
      const predikat: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang' = matchedEntry?.predikat || 'Baik';
      const labelName = activeTargetEkskulName || 'Ekstrakurikuler';

      nextDraft[s.id] = {
        included: Boolean(matchedEntry) || isRegisteredMember,
        predikat,
        keterangan: matchedEntry?.keterangan || buildDefaultEkskulKeterangan(labelName, predikat),
        keteranganEn: matchedEntry?.keteranganEn || generateEnglishEkskulDesc(labelName, predikat),
      };
    });

    setEkskulDraftMap(nextDraft);
  }, [subTab, selectedEkskulId, activeMasterEkskul, activeTargetEkskulName, siswaList, raporList]);

  const visibleEkskulSiswa = useMemo(() => {
    const q = ekskulSearchQuery.trim().toLowerCase();
    return siswaList.filter(s => {
      const matchQuery =
        !q ||
        s.nama.toLowerCase().includes(q) ||
        (s.nisn || '').toLowerCase().includes(q) ||
        (s.kelas || '').toLowerCase().includes(q);
      if (!matchQuery) return false;

      if (ekskulFilterKelas === 'Anggota') {
        const isMember = Boolean(activeMasterEkskul?.anggotaSiswaIds?.includes(s.id));
        const isIncluded = Boolean(ekskulDraftMap[s.id]?.included);
        return isMember || isIncluded;
      }
      if (ekskulFilterKelas === 'Semua') return true;
      return isSiswaInKelas(s, ekskulFilterKelas);
    });
  }, [siswaList, ekskulSearchQuery, ekskulFilterKelas, activeMasterEkskul, ekskulDraftMap]);

  const handleSaveMassalEkskul = () => {
    if (!activeTargetEkskulName.trim()) {
      showToast('Pilih atau tuliskan nama kegiatan ekstrakurikuler terlebih dahulu.');
      return;
    }
    const targetName = activeTargetEkskulName.trim();
    const targetNameLower = targetName.toLowerCase();
    const targetEnName = translateEkskulName(targetName);
    const studentsToProcess = visibleEkskulSiswa.length > 0 ? visibleEkskulSiswa : siswaList;

    if (studentsToProcess.length === 0) {
      showToast('Tidak ada data siswa untuk disimpan.');
      return;
    }

    const updated = [...raporList];
    let includedCount = 0;

    studentsToProcess.forEach(s => {
      const draft = ekskulDraftMap[s.id];
      if (!draft) return;

      const idx = updated.findIndex(
        r => r.siswaId === s.id || r.siswaNama.trim().toLowerCase() === s.nama.trim().toLowerCase()
      );
      const baseRapor = idx >= 0 ? updated[idx] : generateDefaultRaporForSiswa(s);

      const filteredEkskul = (baseRapor.nilaiEkskul || []).filter(
        e =>
          !(activeMasterEkskul && e.ekskulId === activeMasterEkskul.id) &&
          e.namaEkskul.trim().toLowerCase() !== targetNameLower
      );

      if (draft.included) {
        filteredEkskul.push({
          ekskulId: activeMasterEkskul?.id,
          namaEkskul: targetName,
          namaEkskulEn: targetEnName,
          predikat: draft.predikat,
          keterangan: draft.keterangan.trim() || buildDefaultEkskulKeterangan(targetName, draft.predikat),
          keteranganEn: draft.keteranganEn.trim() || generateEnglishEkskulDesc(targetName, draft.predikat),
        });
        includedCount++;
      }

      const nextRapor: RaporSiswa = {
        ...baseRapor,
        nilaiEkskul: filteredEkskul,
        updatedAt: new Date().toISOString(),
      };

      if (idx >= 0) {
        updated[idx] = nextRapor;
      } else {
        updated.push(nextRapor);
      }
    });

    setRaporList(updated);
    showToast(`Nilai ekstrakurikuler "${targetName}" (${includedCount} peserta masuk rapor) berhasil disimpan!`);
  };

  // Save Edited Single Rapor
  const handleSaveEditedRapor = () => {
    if (!editingRapor) return;
    setRaporList(prev => {
      const idx = prev.findIndex(r => r.siswaId === editingRapor.siswaId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...editingRapor, updatedAt: new Date().toISOString() };
        return copy;
      }
      return [editingRapor, ...prev];
    });
    showToast(`Rapor siswa ${editingRapor.siswaNama} berhasil diperbarui!`);
    setEditingRapor(null);
  };

  // Update Status Keputusan (Naik / Tidak Naik / - / Lulus / Sedang Berjalan) inline
  const handleUpdateStatusKenaikan = (
    rapor: RaporSiswa,
    newStatus: NonNullable<RaporSiswa['statusKenaikan']>
  ) => {
    setRaporList(prev => {
      const idx = prev.findIndex(
        r =>
          r.siswaId === rapor.siswaId ||
          r.siswaNama.trim().toLowerCase() === rapor.siswaNama.trim().toLowerCase()
      );
      const updatedRecord: RaporSiswa = {
        ...rapor,
        statusKenaikan: newStatus,
        updatedAt: new Date().toISOString(),
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], statusKenaikan: newStatus, updatedAt: new Date().toISOString() };
        return copy;
      }
      return [updatedRecord, ...prev];
    });
    const labelMap: Record<string, string> = {
      'Naik ke Kelas Berikutnya': 'Naik (Naik ke Kelas Berikutnya)',
      'Tinggal di Kelas': 'Tidak Naik (Tinggal di Kelas)',
      '-': '-',
      Lulus: 'Lulus',
      'Sedang Berjalan': 'Sedang Berjalan',
    };
    showToast(`Keputusan ${rapor.siswaNama} diubah ke: ${labelMap[newStatus] || newStatus}`);
  };

  // Helper to infer Fase from Tingkat Kelas
  const inferFaseFromTingkat = (tingkat: string): string => {
    const numMatch = tingkat.match(/\d+/);
    const num = numMatch ? Number(numMatch[0]) : 7;
    if (num <= 2) return 'Fase A';
    if (num <= 4) return 'Fase B';
    if (num <= 6) return 'Fase C';
    if (num <= 9) return 'Fase D';
    if (num === 10) return 'Fase E';
    return 'Fase F';
  };

  const availableTingkatList = useMemo(() => {
    const defaults = ['Kelas 7', 'Kelas 8', 'Kelas 9', 'Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6', 'Kelas 10', 'Kelas 11', 'Kelas 12'];
    const fromData = new Set<string>();
    rombelList.forEach(r => { if (r.tingkatKelas?.trim()) fromData.add(r.tingkatKelas.trim()); });
    siswaList.forEach(s => { if (s.tingkatKelas?.trim()) fromData.add(s.tingkatKelas.trim()); });
    tpList.forEach(tp => { if (tp.tingkatKelas?.trim()) fromData.add(tp.tingkatKelas.trim()); });
    defaults.forEach(d => fromData.add(d));
    return Array.from(fromData).sort((a, b) => {
      const na = Number(a.match(/\d+/)?.[0] || 99);
      const nb = Number(b.match(/\d+/)?.[0] || 99);
      return na - nb || a.localeCompare(b);
    });
  }, [rombelList, siswaList, tpList]);

  const filteredTpList = useMemo(() => {
    return tpList.filter(tp => {
      const q = tpSearchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        tp.tujuanPembelajaran.toLowerCase().includes(q) ||
        (tp.tujuanPembelajaranEn || '').toLowerCase().includes(q) ||
        (tp.kodeTp || '').toLowerCase().includes(q) ||
        tp.mataPelajaran.toLowerCase().includes(q);
      const matchMapel =
        tpFilterMapel === 'Semua' ||
        tp.mataPelajaran.trim().toLowerCase() === tpFilterMapel.trim().toLowerCase();
      const matchFase = tpFilterFase === 'Semua' || tp.fase === tpFilterFase;
      const matchTingkat = tpFilterTingkat === 'Semua' || tp.tingkatKelas === tpFilterTingkat;
      const matchSemester = tpFilterSemester === 'Semua' || tp.semester === tpFilterSemester;
      return matchQuery && matchMapel && matchFase && matchTingkat && matchSemester;
    });
  }, [tpList, tpSearchQuery, tpFilterMapel, tpFilterFase, tpFilterTingkat, tpFilterSemester]);

  const handleOpenNewTpForm = () => {
    setEditingTpId(null);
    setTpFormDraft({
      kodeTp: '',
      mataPelajaran:
        tpFilterMapel !== 'Semua'
          ? tpFilterMapel
          : effectiveMapelList[0]?.namaMapel || 'Matematika',
      fase: tpFilterFase !== 'Semua' ? tpFilterFase : 'Fase D',
      tingkatKelas: tpFilterTingkat !== 'Semua' ? tpFilterTingkat : 'Kelas 7',
      semester:
        tpFilterSemester === 'Ganjil' || tpFilterSemester === 'Genap'
          ? tpFilterSemester
          : selectedSemester,
      tujuanPembelajaran: '',
      tujuanPembelajaranEn: '',
    });
    setIsTpFormOpen(true);
  };

  const handleEditTp = (tp: TujuanPembelajaranRapor) => {
    setEditingTpId(tp.id);
    setTpFormDraft({
      kodeTp: tp.kodeTp || '',
      mataPelajaran: tp.mataPelajaran,
      fase: tp.fase,
      tingkatKelas: tp.tingkatKelas,
      semester: tp.semester,
      tujuanPembelajaran: tp.tujuanPembelajaran,
      tujuanPembelajaranEn: tp.tujuanPembelajaranEn || '',
    });
    setIsTpFormOpen(true);
  };

  const handleSaveTp = () => {
    if (!tpFormDraft.tujuanPembelajaran.trim()) {
      showToast('Deskripsi Tujuan Pembelajaran wajib diisi.');
      return;
    }
    const nowIso = new Date().toISOString();
    if (editingTpId) {
      setTpList(prev =>
        prev.map(item =>
          item.id === editingTpId
            ? {
                ...item,
                kodeTp: tpFormDraft.kodeTp.trim(),
                mataPelajaran: tpFormDraft.mataPelajaran.trim(),
                fase: tpFormDraft.fase,
                tingkatKelas: tpFormDraft.tingkatKelas,
                semester: tpFormDraft.semester,
                tujuanPembelajaran: tpFormDraft.tujuanPembelajaran.trim(),
                tujuanPembelajaranEn: tpFormDraft.tujuanPembelajaranEn.trim(),
                updatedAt: nowIso,
              }
            : item
        )
      );
      showToast('Tujuan Pembelajaran berhasil diperbarui!');
    } else {
      const newItem: TujuanPembelajaranRapor = {
        id: `tp-${Date.now()}`,
        kodeTp: tpFormDraft.kodeTp.trim(),
        mataPelajaran: tpFormDraft.mataPelajaran.trim(),
        fase: tpFormDraft.fase,
        tingkatKelas: tpFormDraft.tingkatKelas,
        semester: tpFormDraft.semester,
        tujuanPembelajaran: tpFormDraft.tujuanPembelajaran.trim(),
        tujuanPembelajaranEn: tpFormDraft.tujuanPembelajaranEn.trim(),
        updatedAt: nowIso,
      };
      setTpList(prev => [newItem, ...prev]);
      showToast('Tujuan Pembelajaran baru berhasil ditambahkan!');
    }
    setIsTpFormOpen(false);
    setEditingTpId(null);
  };

  const handleDeleteTp = (id: string) => {
    setTpList(prev => prev.filter(item => item.id !== id));
    showToast('Tujuan Pembelajaran berhasil dihapus.');
  };

  const isSiswaMatchTingkat = (s: Siswa, targetTingkat: string): boolean => {
    if (!targetTingkat || targetTingkat === 'Semua') return true;
    const normTingkat = targetTingkat.trim().toLowerCase();
    if ((s.tingkatKelas || '').trim().toLowerCase() === normTingkat) return true;
    const num = targetTingkat.match(/\d+/)?.[0];
    const romanMap: Record<string, string> = {
      '1': 'i', '2': 'ii', '3': 'iii', '4': 'iv', '5': 'v', '6': 'vi',
      '7': 'vii', '8': 'viii', '9': 'ix', '10': 'x', '11': 'xi', '12': 'xii',
    };
    const kelasLower = (s.kelas || '').trim().toLowerCase();
    if (num && (kelasLower.includes(num) || (romanMap[num] && new RegExp(`\\b${romanMap[num]}\\b`, 'i').test(kelasLower)))) {
      return true;
    }
    return false;
  };

  const handleApplyTpToRapor = (tp: TujuanPembelajaranRapor) => {
    const matchedSiswa = siswaList.filter(s => isSiswaMatchTingkat(s, tp.tingkatKelas));
    const targetStudents = matchedSiswa.length > 0 ? matchedSiswa : siswaList;
    if (targetStudents.length === 0) {
      showToast('Belum ada data siswa yang tersedia untuk diperbarui.');
      return;
    }

    const normMapel = tp.mataPelajaran.trim().toLowerCase();
    const updated = [...raporList];
    let updatedCount = 0;

    targetStudents.forEach(s => {
      const idx = updated.findIndex(
        r => r.siswaId === s.id || r.siswaNama.trim().toLowerCase() === s.nama.trim().toLowerCase()
      );
      const baseRapor = idx >= 0 ? updated[idx] : generateDefaultRaporForSiswa(s);
      const mapelIdx = baseRapor.nilaiMapel.findIndex(
        m => m.namaMapel.trim().toLowerCase() === normMapel
      );

      let newMapelList = [...baseRapor.nilaiMapel];
      if (mapelIdx >= 0) {
        newMapelList[mapelIdx] = {
          ...newMapelList[mapelIdx],
          capaianKompetensi: tp.tujuanPembelajaran,
          ...(tp.tujuanPembelajaranEn ? { capaianKompetensiEn: tp.tujuanPembelajaranEn } : {}),
        };
      } else {
        newMapelList.push({
          mapelId: `m-tp-${Date.now()}-${updatedCount}`,
          namaMapel: tp.mataPelajaran,
          kelompok: 'Kelompok A (Umum / Wajib)',
          kkm: 75,
          nilaiFormatif: 85,
          nilaiSumatif: 87,
          nilaiAkhir: 86,
          capaianKompetensi: tp.tujuanPembelajaran,
          ...(tp.tujuanPembelajaranEn ? { capaianKompetensiEn: tp.tujuanPembelajaranEn } : {}),
          predikat: 'B',
        });
      }

      const nextRapor: RaporSiswa = {
        ...baseRapor,
        fase: tp.fase || baseRapor.fase,
        tingkatKelas: tp.tingkatKelas || baseRapor.tingkatKelas,
        nilaiMapel: newMapelList,
        updatedAt: new Date().toISOString(),
      };

      if (idx >= 0) {
        updated[idx] = nextRapor;
      } else {
        updated.push(nextRapor);
      }
      updatedCount++;
    });

    setRaporList(updated);
    showToast(
      `TP "${tp.mataPelajaran}" (${tp.tingkatKelas} · ${tp.semester}) diterapkan ke ${updatedCount} rapor siswa!`
    );
  };

  // ==========================================
  // DATA KOKURIKULER (P5) HANDLERS
  // ==========================================
  const filteredKokurList = useMemo(() => {
    const q = kokurSearchQuery.trim().toLowerCase();
    return kokurList.filter(k => {
      const matchQuery =
        !q ||
        k.namaProjek.toLowerCase().includes(q) ||
        (k.namaProjekEn || '').toLowerCase().includes(q) ||
        k.deskripsi.toLowerCase().includes(q) ||
        k.dimensi.some(d => d.toLowerCase().includes(q));
      const matchTingkat =
        kokurFilterTingkat === 'Semua' ||
        k.tingkatKelas === 'Semua Kelas' ||
        k.tingkatKelas === kokurFilterTingkat;
      const matchSemester =
        kokurFilterSemester === 'Semua' || k.semester === kokurFilterSemester;
      return matchQuery && matchTingkat && matchSemester;
    });
  }, [kokurList, kokurSearchQuery, kokurFilterTingkat, kokurFilterSemester]);

  const handleOpenNewKokurForm = () => {
    setEditingKokurId(null);
    setKokurFormDraft({
      namaProjek: '',
      namaProjekEn: '',
      fase: kokurFilterTingkat !== 'Semua' ? inferFaseFromTingkat(kokurFilterTingkat) : 'Fase D',
      tingkatKelas: kokurFilterTingkat !== 'Semua' ? kokurFilterTingkat : 'Semua Kelas',
      semester:
        kokurFilterSemester === 'Ganjil' || kokurFilterSemester === 'Genap'
          ? kokurFilterSemester
          : selectedSemester,
      tahunAjaran: selectedTahunAjaran,
      deskripsi: '',
      deskripsiEn: '',
      dimensi: ['Beriman & Bertakwa kepada Tuhan YME', 'Gotong Royong', 'Kreatif'],
    });
    setIsKokurFormOpen(true);
  };

  const handleEditKokur = (item: KokurikulerItem) => {
    setEditingKokurId(item.id);
    setKokurFormDraft({
      namaProjek: item.namaProjek,
      namaProjekEn: item.namaProjekEn || '',
      fase: item.fase,
      tingkatKelas: item.tingkatKelas,
      semester: item.semester,
      tahunAjaran: item.tahunAjaran,
      deskripsi: item.deskripsi,
      deskripsiEn: item.deskripsiEn || '',
      dimensi: item.dimensi || [],
    });
    setIsKokurFormOpen(true);
  };

  const handleToggleKokurDimensi = (dimensiName: string) => {
    setKokurFormDraft(prev => {
      const exists = prev.dimensi.includes(dimensiName);
      return {
        ...prev,
        dimensi: exists ? prev.dimensi.filter(d => d !== dimensiName) : [...prev.dimensi, dimensiName],
      };
    });
  };

  const handleSaveKokur = () => {
    if (!kokurFormDraft.namaProjek.trim() || !kokurFormDraft.deskripsi.trim()) {
      showToast('Nama Projek dan Deskripsi Kokurikuler wajib diisi.');
      return;
    }
    if (kokurFormDraft.dimensi.length === 0) {
      showToast('Pilih minimal 1 dimensi Profil Pelajar Pancasila.');
      return;
    }
    const nowIso = new Date().toISOString();
    if (editingKokurId) {
      setKokurList(prev =>
        prev.map(item =>
          item.id === editingKokurId
            ? {
                ...item,
                namaProjek: kokurFormDraft.namaProjek.trim(),
                namaProjekEn: kokurFormDraft.namaProjekEn.trim(),
                fase: kokurFormDraft.fase,
                tingkatKelas: kokurFormDraft.tingkatKelas,
                semester: kokurFormDraft.semester,
                tahunAjaran: kokurFormDraft.tahunAjaran,
                deskripsi: kokurFormDraft.deskripsi.trim(),
                deskripsiEn: kokurFormDraft.deskripsiEn.trim(),
                dimensi: kokurFormDraft.dimensi,
                updatedAt: nowIso,
              }
            : item
        )
      );
      showToast('Data Projek Kokurikuler (P5) berhasil diperbarui!');
    } else {
      const newItem: KokurikulerItem = {
        id: `kokur-${Date.now()}`,
        namaProjek: kokurFormDraft.namaProjek.trim(),
        namaProjekEn: kokurFormDraft.namaProjekEn.trim(),
        fase: kokurFormDraft.fase,
        tingkatKelas: kokurFormDraft.tingkatKelas,
        semester: kokurFormDraft.semester,
        tahunAjaran: kokurFormDraft.tahunAjaran,
        deskripsi: kokurFormDraft.deskripsi.trim(),
        deskripsiEn: kokurFormDraft.deskripsiEn.trim(),
        dimensi: kokurFormDraft.dimensi,
        catatanSiswa: {},
        updatedAt: nowIso,
      };
      setKokurList(prev => [newItem, ...prev]);
      showToast('Projek Kokurikuler (P5) baru berhasil ditambahkan!');
    }
    setIsKokurFormOpen(false);
    setEditingKokurId(null);
  };

  const handleDeleteKokur = (id: string) => {
    setKokurList(prev => prev.filter(item => item.id !== id));
    if (gradingKokurId === id) setGradingKokurId(null);
    showToast('Data Projek Kokurikuler berhasil dihapus.');
  };

  const isSiswaMatchKokur = (s: Siswa, item: KokurikulerItem): boolean => {
    if (!item.tingkatKelas || item.tingkatKelas === 'Semua Kelas' || item.tingkatKelas === 'Semua') return true;
    return isSiswaMatchTingkat(s, item.tingkatKelas);
  };

  const handleOpenGradingKokur = (item: KokurikulerItem) => {
    setGradingKokurId(item.id);
    setGradingFilterKelas('Semua');
    const draft: Record<string, { predikat: 'Sangat Berkembang' | 'Berkembang Sesuai Harapan' | 'Mulai Berkembang' | 'Belum Berkembang'; catatan: string }> = {};
    const targetStudents = siswaList.filter(s => isSiswaMatchKokur(s, item));
    const listToLoad = targetStudents.length > 0 ? targetStudents : siswaList;
    listToLoad.forEach(s => {
      const existing = item.catatanSiswa?.[s.id];
      draft[s.id] = {
        predikat: existing?.predikat || 'Berkembang Sesuai Harapan',
        catatan:
          existing?.catatan ||
          `Menunjukkan capaian ${existing?.predikat || 'Berkembang Sesuai Harapan'} dalam projek "${item.namaProjek}" pada dimensi ${item.dimensi.slice(0, 2).join(' dan ')}.`,
      };
    });
    setGradingDraftMap(draft);
  };

  const handleSaveGradingKokur = (alsoApplyToRapor: boolean = false) => {
    if (!gradingKokurId) return;
    const targetItem = kokurList.find(k => k.id === gradingKokurId);
    if (!targetItem) return;

    const mergedCatatanSiswa = {
      ...(targetItem.catatanSiswa || {}),
      ...gradingDraftMap,
    };

    const updatedItem: KokurikulerItem = {
      ...targetItem,
      catatanSiswa: mergedCatatanSiswa,
      updatedAt: new Date().toISOString(),
    };

    setKokurList(prev => prev.map(k => (k.id === gradingKokurId ? updatedItem : k)));

    if (alsoApplyToRapor) {
      handleApplyKokurToRapor(updatedItem);
    } else {
      showToast(`Penilaian siswa pada projek "${targetItem.namaProjek}" berhasil disimpan!`);
    }
    setGradingKokurId(null);
  };

  const handleApplyKokurToRapor = (item: KokurikulerItem) => {
    const matchedSiswa = siswaList.filter(s => isSiswaMatchKokur(s, item));
    const targetStudents = matchedSiswa.length > 0 ? matchedSiswa : siswaList;
    if (targetStudents.length === 0) {
      showToast('Belum ada data siswa untuk diterapkan.');
      return;
    }

    const updated = [...raporList];
    let count = 0;

    targetStudents.forEach(s => {
      const idx = updated.findIndex(
        r => r.siswaId === s.id || r.siswaNama.trim().toLowerCase() === s.nama.trim().toLowerCase()
      );
      const baseRapor = idx >= 0 ? updated[idx] : generateDefaultRaporForSiswa(s);
      const penilaian = item.catatanSiswa?.[s.id];
      const predikatText = penilaian?.predikat || 'Berkembang Sesuai Harapan';
      const dimensiListText = item.dimensi.join(', ');
      const deskripsiId = penilaian?.catatan?.trim()
        ? `${item.namaProjek} (${predikatText}): ${penilaian.catatan.trim()}`
        : `${predikatText} dalam projek P5 "${item.namaProjek}" pada dimensi ${dimensiListText}.`;

      const predikatEnMap: Record<string, string> = {
        'Sangat Berkembang': 'Developed Very Well',
        'Berkembang Sesuai Harapan': 'Developed As Expected',
        'Mulai Berkembang': 'Starting to Develop',
        'Belum Berkembang': 'Not Yet Developed',
      };
      const enTitle = item.namaProjekEn || item.namaProjek;
      const deskripsiEn = `${predikatEnMap[predikatText] || 'Developed As Expected'} in the P5 Co-curricular Project "${enTitle}" across dimensions: ${dimensiListText}.`;

      const nextRapor: RaporSiswa = {
        ...baseRapor,
        projekPancasila: deskripsiId,
        projekPancasilaEn: deskripsiEn,
        updatedAt: new Date().toISOString(),
      };

      if (idx >= 0) {
        updated[idx] = nextRapor;
      } else {
        updated.push(nextRapor);
      }
      count++;
    });

    setRaporList(updated);
    showToast(`Data Kokurikuler "${item.namaProjek}" diterapkan ke ${count} rapor siswa!`);
  };

  // Print Window Execution for Official Report Card (Booklet A4 Multi-Halaman)
  const handleExecutePrintRapor = (printSingle: boolean = false) => {
    const printContent = printContainerRef.current;
    if (!printContent) return;

    const printWin = window.open('', '', 'width=1000,height=900');
    if (!printWin) {
      alert('Jendela cetak diblokir oleh browser. Harap izinkan pop-up untuk mencetak buku rapor.');
      return;
    }

    let htmlContent = '';
    if (printSingle && modalBookletTab !== 'semua') {
      const pageEl = printContent.querySelector(`[data-booklet-page="${modalBookletTab}"]`);
      htmlContent = pageEl ? pageEl.outerHTML : printContent.innerHTML;
    } else {
      htmlContent = printContent.innerHTML;
    }

    const langLabel = modalLanguageMode === 'bilingual' ? 'Bilingual (ID-EN)' : modalLanguageMode === 'en' ? 'English' : 'Resmi';
    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <base href="${window.location.origin}/" />
          <title>Rapor ${langLabel} - ${activePrintRapor?.siswaNama} (${activePrintRapor?.nisn})</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 14mm 12mm 14mm;
            }
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #000000;
              background-color: #ffffff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              margin: 0;
              padding: 0;
            }
            .a4-sheet {
              box-sizing: border-box;
              min-height: 258mm;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              page-break-after: always;
              break-after: page;
              padding: 5mm 0;
            }
            .a4-sheet:last-child {
              page-break-after: auto;
              break-after: auto;
            }
            @media print {
              .no-print { display: none !important; }
              body { margin: 0; padding: 0; }
              .a4-sheet {
                page-break-after: always !important;
                break-after: page !important;
                min-height: 260mm !important;
              }
              .a4-sheet:last-child {
                page-break-after: auto !important;
                break-after: auto !important;
              }
            }
            table, th, td {
              border-color: #000000 !important;
            }
          </style>
        </head>
        <body class="p-2">
          <div class="max-w-[760px] mx-auto">
            ${htmlContent}
          </div>
          <script>
            setTimeout(() => {
              window.print();
              window.close();
            }, 600);
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  // Print Leger Window Execution
  const handleExecutePrintLeger = () => {
    const printContent = legerPrintRef.current;
    if (!printContent) return;

    const printWin = window.open('', '', 'width=1100,height=800');
    if (!printWin) {
      alert('Jendela cetak diblokir. Harap izinkan pop-up untuk mencetak leger nilai.');
      return;
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Leger Nilai & Peringkat - Kelas ${inputMassalKelas}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @page {
              size: landscape;
              margin: 10mm;
            }
            body {
              font-family: Arial, sans-serif;
              color: #000;
              background: #fff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            @media print {
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body class="p-6">
          ${printContent.innerHTML}
          <script>
            setTimeout(() => {
              window.print();
              window.close();
            }, 500);
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[120] bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Top Banner & Title (hidden for guru_quran since RaporTahfidzView has its own dedicated header) */}
      {currentRole !== 'guru_quran' && (
      <div className={`${theme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/80 border-slate-800'} p-6 rounded-2xl border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors`}>
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="p-2 bg-blue-600/10 text-blue-600 rounded-xl border border-blue-500/20">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {currentRole === 'siswa' ? 'Rapor Hasil Belajar Siswa' : 'Rapor Sekolah & E-Rapor Kurikulum Merdeka'}
            </h2>
            <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 rounded-md">
              Semester {selectedSemester} • {selectedTahunAjaran}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {currentRole === 'siswa' 
              ? 'Pantau perolehan nilai akademik, deskripsi capaian kompetensi, catatan wali kelas, dan cetak rapor resmi Anda.'
              : 'Manajemen penilaian rapor resmi, cetak dokumen standar Kemdikbudristek, leger nilai kelas, dan konversi capaian kompetensi.'}
          </p>
        </div>

        {currentRole !== 'siswa' && (
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={handleAutoSyncFromCbtAndAbsensi}
              className="px-3.5 py-2 text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800 border border-blue-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Perbarui data nilai rapor dari riwayat CBT dan absensi kelas"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tarik dari CBT & Presensi</span>
            </button>
            <button
              onClick={() => setShowLegerPrintModal(true)}
              className="px-4 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Leger Nilai</span>
            </button>
          </div>
        )}
      </div>
      )}

      {/* Navigation Sub-Tabs (For non-student and non-guru_quran roles) */}
      {currentRole !== 'siswa' && currentRole !== 'guru_quran' && (
        <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <button
            onClick={() => setSubTab('cetak_rapor')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'cetak_rapor'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Daftar & Cetak Rapor Siswa</span>
          </button>

          <button
            onClick={() => setSubTab('rapor_bilingual')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'rapor_bilingual'
                ? 'bg-sky-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Rapor Bilingual (ID / EN)</span>
          </button>

          <button
            onClick={() => setSubTab('tujuan_pembelajaran')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'tujuan_pembelajaran'
                ? 'bg-indigo-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>Tujuan Pembelajaran</span>
          </button>

          <button
            onClick={() => setSubTab('data_kokurikuler')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'data_kokurikuler'
                ? 'bg-purple-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Data Kokurikuler (P5)</span>
          </button>

          <button
            onClick={() => {
              setSubTab('input_nilai');
              handleInitMassalValues();
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'input_nilai'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Input Nilai Massal & Manual</span>
          </button>

          <button
            onClick={() => setSubTab('nilai_ekskul')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'nilai_ekskul'
                ? 'bg-teal-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Input Nilai Ekskul</span>
          </button>

          <button
            onClick={() => setSubTab('leger_nilai')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'leger_nilai'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Leger & Peringkat Kelas</span>
          </button>

          <button
            onClick={() => setSubTab('pengolahan_semester')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'pengolahan_semester'
                ? 'bg-violet-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Pengolahan Nilai Sem 1–6</span>
          </button>

          <button
            onClick={() => setSubTab('rapor_tahfidz')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'rapor_tahfidz'
                ? 'bg-emerald-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Rapor Tahfidz (Al-Qur'an)</span>
          </button>

          {currentRole !== 'guru' && currentRole !== 'kepsek' && (
            <button
              onClick={() => setSubTab('pengaturan_rapor')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
                subTab === 'pengaturan_rapor'
                  ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Format & Titimangsa Rapor</span>
            </button>
          )}
        </div>
      )}

      {/* Student Role Tab Selector between Academic, Bilingual, Semester 1-6 & Tahfidz */}
      {currentRole === 'siswa' && (
        <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <button
            onClick={() => setSubTab('cetak_rapor')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab !== 'rapor_tahfidz' && subTab !== 'rapor_bilingual' && subTab !== 'pengolahan_semester'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Rapor Akademik (Kurikulum Merdeka)</span>
          </button>

          <button
            onClick={() => setSubTab('rapor_bilingual')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'rapor_bilingual'
                ? 'bg-sky-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Rapor Bilingual (ID / EN)</span>
          </button>

          <button
            onClick={() => setSubTab('pengolahan_semester')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'pengolahan_semester'
                ? 'bg-violet-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Transkrip Nilai Sem 1–6</span>
          </button>

          <button
            onClick={() => setSubTab('rapor_tahfidz')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'rapor_tahfidz'
                ? 'bg-emerald-600 text-white shadow-sm font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Rapor Tahfidz (Al-Qur'an)</span>
          </button>
        </div>
      )}

      {/* SUBTAB 1: DAFTAR & CETAK RAPOR SISWA */}
      {(subTab === 'cetak_rapor' || (currentRole === 'siswa' && subTab !== 'rapor_tahfidz' && subTab !== 'rapor_bilingual' && subTab !== 'pengolahan_semester')) && (
        <div className="space-y-4">
          
          {/* Controls: Search & Filter */}
          {currentRole !== 'siswa' && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari nama atau NISN siswa..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-slate-400" />
                  <select
                    value={selectedKelas}
                    onChange={e => setSelectedKelas(e.target.value)}
                    className="text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="Semua">Semua Kelas ({siswaList.length} Siswa)</option>
                    {availableKelasList.map(k => (
                      <option key={k} value={k}>
                        {k} ({siswaList.filter(s => s.kelas === k).length} Siswa)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 self-end sm:self-center">
                Menampilkan <span className="font-bold text-slate-900 dark:text-white">{filteredRaporList.length}</span> buku rapor
              </div>
            </div>
          )}

          {/* Student Report Cards Table */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase text-[11px] tracking-wider">
                    <th className="py-3 px-4">No</th>
                    <th className="py-3 px-4">Identitas Siswa</th>
                    <th className="py-3 px-4">Kelas & Fase</th>
                    <th className="py-3 px-4 text-center">Rata-Rata Nilai</th>
                    <th className="py-3 px-4 text-center">Predikat</th>
                    <th className="py-3 px-4 text-center">Ketidakhadiran</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {filteredRaporList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        Tidak ada data rapor yang cocok dengan pencarian atau filter kelas.
                      </td>
                    </tr>
                  ) : (
                    filteredRaporList.map((rapor, idx) => {
                      const totalNilai = rapor.nilaiMapel.reduce((sum, m) => sum + (m.nilaiAkhir || 0), 0);
                      const avg = rapor.nilaiMapel.length > 0 ? (totalNilai / rapor.nilaiMapel.length).toFixed(1) : '0';
                      const avgNum = Number(avg);
                      const overallPredikat = avgNum >= 88 ? 'A (Sangat Baik)' : avgNum >= 78 ? 'B (Baik)' : avgNum >= 68 ? 'C (Cukup)' : 'D (Perlu Bimbingan)';

                      return (
                        <tr key={rapor.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3.5 px-4 font-mono text-slate-400">{idx + 1}</td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 dark:text-white leading-tight">
                              {rapor.siswaNama}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                              NISN: {rapor.nisn} • NIS: {rapor.nis}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block">{rapor.kelas}</span>
                            <span className="text-[10px] text-slate-400">{rapor.fase} • Kurikulum Merdeka</span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`inline-block font-mono font-bold text-sm px-2 py-0.5 rounded ${
                              avgNum >= 88 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' :
                              avgNum >= 75 ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300' :
                              'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                            }`}>
                              {avg}
                            </span>
                            <span className="block text-[10px] text-slate-400 mt-0.5">{rapor.nilaiMapel.length} Mata Pelajaran</span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{overallPredikat}</span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                              <span title="Sakit">S: {rapor.presensi.sakit}</span>
                              <span>•</span>
                              <span title="Izin">I: {rapor.presensi.izin}</span>
                              <span>•</span>
                              <span title="Alpa / Tanpa Keterangan" className={rapor.presensi.tanpaKeterangan > 0 ? 'text-rose-500 font-bold' : ''}>
                                A: {rapor.presensi.tanpaKeterangan}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full border border-emerald-500/20">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{rapor.status}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openPrintRapor(rapor, 'id')}
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                                title="Lihat dan Cetak Lembar Rapor Resmi (Bahasa Indonesia)"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Cetak Rapor</span>
                              </button>

                              <button
                                onClick={() => openPrintRapor(rapor, 'bilingual', 'nilai')}
                                className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                                title="Preview & Cetak Rapor Bilingual (Indonesia / English)"
                              >
                                <Globe className="w-3.5 h-3.5" />
                                <span>Bilingual</span>
                              </button>

                              {currentRole !== 'siswa' && (
                                <button
                                  onClick={() => {
                                    setShowBilingualEditFields(false);
                                    setEditingRapor(rapor);
                                  }}
                                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
                                  title="Edit Nilai & Catatan Rapor"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 1B: RAPOR BILINGUAL (INDONESIA & ENGLISH) */}
      {subTab === 'rapor_bilingual' && (
        <div className="space-y-4">
          {/* Header Banner Rapor Bilingual */}
          <div className="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-sky-600 dark:text-sky-400 font-semibold">
                <Globe className="w-4 h-4" />
                <span>Dual-Language Academic Report</span>
                <span aria-hidden="true">·</span>
                <span>Kurikulum Merdeka</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Rapor Sekolah Bilingual (Indonesia & English)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
                Cetak dokumen rapor resmi dua bahasa (Indonesia & Inggris) atau mode Bahasa Inggris penuh lengkap dengan transkrip mata pelajaran, capaian kompetensi, ekstrakurikuler, presensi, dan catatan wali kelas.
              </p>
            </div>

            {/* Segmented Mode Selector for Bilingual Workspace */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0 self-start lg:self-center">
              {[
                { id: 'bilingual' as RaporLanguageMode, label: 'Bilingual (ID / EN)' },
                { id: 'en' as RaporLanguageMode, label: 'English Only' },
                { id: 'id' as RaporLanguageMode, label: 'Bahasa Indonesia' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setBilingualPreviewMode(m.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    bilingualPreviewMode === m.id
                      ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search & Class Filter for Non-Student */}
          {currentRole !== 'siswa' && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari nama atau NISN siswa..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-slate-400" />
                  <select
                    value={selectedKelas}
                    onChange={e => setSelectedKelas(e.target.value)}
                    className="text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-sky-500 cursor-pointer"
                  >
                    <option value="Semua">Semua Kelas ({siswaList.length} Siswa)</option>
                    {availableKelasList.map(k => (
                      <option key={k} value={k}>
                        {k} ({siswaList.filter(s => s.kelas === k).length} Siswa)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 self-end sm:self-center">
                Mode cetak: <span className="font-bold text-slate-900 dark:text-white">
                  {bilingualPreviewMode === 'bilingual' ? 'Bilingual (ID / EN)' : bilingualPreviewMode === 'en' ? 'English Only' : 'Bahasa Indonesia'}
                </span>
              </div>
            </div>
          )}

          {/* Bilingual Report List */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px]">
                    <th className="py-3 px-4">No</th>
                    <th className="py-3 px-4">Identitas Siswa / Student</th>
                    <th className="py-3 px-4">Kelas / Class</th>
                    <th className="py-3 px-4 text-center">Rata-Rata / Avg</th>
                    <th className="py-3 px-4 text-center">Predikat / Grade</th>
                    <th className="py-3 px-4 text-center">Keputusan / Status</th>
                    <th className="py-3 px-4 text-right">Aksi / Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {filteredRaporList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        Tidak ada data rapor siswa yang cocok.
                      </td>
                    </tr>
                  ) : (
                    filteredRaporList.map((rapor, idx) => {
                      const totalNilai = rapor.nilaiMapel.reduce((sum, m) => sum + (m.nilaiAkhir || 0), 0);
                      const avgNum = rapor.nilaiMapel.length > 0 ? Number((totalNilai / rapor.nilaiMapel.length).toFixed(1)) : 0;
                      const predObj = getOverallPredicateFromAvg(avgNum);
                      const promoObj = translatePromotionStatus(rapor.statusKenaikan);

                      return (
                        <tr key={rapor.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-400">{idx + 1}</td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 dark:text-white leading-tight">
                              {rapor.siswaNama}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                              NISN: {rapor.nisn} · NIS: {rapor.nis}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-800 dark:text-slate-200">{rapor.kelas}</div>
                            <div className="text-[10px] text-slate-400">
                              {translateSemester(rapor.semester).id} / {translateSemester(rapor.semester).en}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-white">
                              {avgNum.toFixed(1)}
                            </span>
                            <div className="text-[10px] text-slate-400">{rapor.nilaiMapel.length} Subjects</div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {predObj.grade} · {predObj.id}
                            </div>
                            <div className="text-[10px] italic text-slate-500 dark:text-slate-400">
                              {predObj.en}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {currentRole !== 'siswa' ? (
                              <div className="inline-flex flex-col items-center gap-1">
                                <select
                                  aria-label={`Keputusan status ${rapor.siswaNama}`}
                                  value={rapor.statusKenaikan || 'Naik ke Kelas Berikutnya'}
                                  onChange={e =>
                                    handleUpdateStatusKenaikan(
                                      rapor,
                                      e.target.value as NonNullable<RaporSiswa['statusKenaikan']>
                                    )
                                  }
                                  className={`text-xs font-semibold rounded-lg px-2.5 py-1 border cursor-pointer focus:outline-none focus:ring-1 focus:ring-sky-500 ${
                                    rapor.statusKenaikan === 'Tinggal di Kelas'
                                      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                      : rapor.statusKenaikan === '-'
                                      ? 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                      : rapor.statusKenaikan === 'Sedang Berjalan'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                  }`}
                                >
                                  <option value="Naik ke Kelas Berikutnya">Naik (Naik ke Kelas Berikutnya)</option>
                                  <option value="Tinggal di Kelas">Tidak Naik (Tinggal di Kelas)</option>
                                  <option value="-">-</option>
                                  <option value="Lulus">Lulus</option>
                                  <option value="Sedang Berjalan">Sedang Berjalan</option>
                                </select>
                                <div className="text-[10px] italic text-slate-500 dark:text-slate-400">
                                  {promoObj.en}
                                </div>
                              </div>
                            ) : (
                              <>
                                <div
                                  className={`font-semibold ${
                                    rapor.statusKenaikan === 'Tinggal di Kelas'
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : rapor.statusKenaikan === '-'
                                      ? 'text-slate-500 dark:text-slate-400'
                                      : 'text-emerald-700 dark:text-emerald-400'
                                  }`}
                                >
                                  {promoObj.id}
                                </div>
                                <div className="text-[10px] italic text-slate-500 dark:text-slate-400">
                                  {promoObj.en}
                                </div>
                              </>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openPrintRapor(rapor, bilingualPreviewMode, 'semua')}
                                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                                title="Preview & Cetak Buku Rapor Bilingual Lengkap"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Preview & Cetak</span>
                              </button>

                              <button
                                onClick={() => openPrintRapor(rapor, bilingualPreviewMode, 'nilai')}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                title="Langsung ke Lembar Nilai Akademik Bilingual"
                              >
                                Lembar Nilai
                              </button>

                              {currentRole !== 'siswa' && (
                                <button
                                  onClick={() => {
                                    setShowBilingualEditFields(true);
                                    setEditingRapor(rapor);
                                  }}
                                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg transition-colors cursor-pointer border border-slate-200 dark:border-slate-700"
                                  title="Edit Terjemahan Inggris & Nilai"
                                >
                                  <Languages className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB: TUJUAN PEMBELAJARAN (FASE, TINGKAT KELAS, SEMESTER, TUJUAN PEMBELAJARAN) */}
      {subTab === 'tujuan_pembelajaran' && currentRole !== 'siswa' && (
        <div className="space-y-4">
          {/* Header Banner */}
          <div className="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                <Target className="w-4 h-4" />
                <span>Kurikulum Merdeka</span>
                <span aria-hidden="true">·</span>
                <span>Fase, Tingkat Kelas & Semester</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Bank Tujuan Pembelajaran (TP) Rapor Sekolah
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
                Kelola daftar Tujuan Pembelajaran berdasarkan Fase, Tingkat Kelas, dan Semester sebagai referensi resmi deskripsi Capaian Kompetensi pada rapor siswa.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
              <button
                type="button"
                onClick={handleOpenNewTpForm}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Tujuan Pembelajaran</span>
              </button>
            </div>
          </div>

          {/* Form Tambah / Edit Tujuan Pembelajaran */}
          {isTpFormOpen && (
            <div className="p-5 bg-white dark:bg-slate-900/70 rounded-xl border border-indigo-200 dark:border-indigo-800/70 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {editingTpId ? 'Edit Tujuan Pembelajaran' : 'Tambah Tujuan Pembelajaran Baru'}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setIsTpFormOpen(false);
                    setEditingTpId(null);
                  }}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    value={tpFormDraft.mataPelajaran}
                    onChange={e => setTpFormDraft({ ...tpFormDraft, mataPelajaran: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
                  >
                    {effectiveMapelList.map(m => (
                      <option key={m.id} value={m.namaMapel}>
                        {m.namaMapel}
                      </option>
                    ))}
                    {!effectiveMapelList.some(m => m.namaMapel === tpFormDraft.mataPelajaran) && (
                      <option value={tpFormDraft.mataPelajaran}>{tpFormDraft.mataPelajaran}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Tingkat Kelas
                  </label>
                  <select
                    value={tpFormDraft.tingkatKelas}
                    onChange={e => {
                      const nextTingkat = e.target.value;
                      setTpFormDraft({
                        ...tpFormDraft,
                        tingkatKelas: nextTingkat,
                        fase: inferFaseFromTingkat(nextTingkat),
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
                  >
                    {availableTingkatList.map(t => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Fase
                  </label>
                  <select
                    value={tpFormDraft.fase}
                    onChange={e => setTpFormDraft({ ...tpFormDraft, fase: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
                  >
                    <option value="Fase A">Fase A (Kelas 1–2)</option>
                    <option value="Fase B">Fase B (Kelas 3–4)</option>
                    <option value="Fase C">Fase C (Kelas 5–6)</option>
                    <option value="Fase D">Fase D (Kelas 7–9)</option>
                    <option value="Fase E">Fase E (Kelas 10)</option>
                    <option value="Fase F">Fase F (Kelas 11–12)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Semester
                  </label>
                  <select
                    value={tpFormDraft.semester}
                    onChange={e =>
                      setTpFormDraft({
                        ...tpFormDraft,
                        semester: e.target.value as 'Ganjil' | 'Genap',
                      })
                    }
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
                  >
                    <option value="Ganjil">Ganjil (1)</option>
                    <option value="Genap">Genap (2)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Kode TP (Opsional)
                  </label>
                  <input
                    type="text"
                    value={tpFormDraft.kodeTp}
                    onChange={e => setTpFormDraft({ ...tpFormDraft, kodeTp: e.target.value })}
                    placeholder="Contoh: TP-MTK-7.1"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Deskripsi Tujuan Pembelajaran (Indonesia)
                  </label>
                  <textarea
                    rows={2}
                    value={tpFormDraft.tujuanPembelajaran}
                    onChange={e =>
                      setTpFormDraft({ ...tpFormDraft, tujuanPembelajaran: e.target.value })
                    }
                    placeholder="Tuliskan tujuan pembelajaran yang akan dicapai peserta didik..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="text-xs">
                <label className="block text-[11px] font-bold text-sky-700 dark:text-sky-300 mb-1">
                  Learning Objective / English Translation (Opsional untuk Rapor Bilingual)
                </label>
                <textarea
                  rows={2}
                  value={tpFormDraft.tujuanPembelajaranEn}
                  onChange={e =>
                    setTpFormDraft({ ...tpFormDraft, tujuanPembelajaranEn: e.target.value })
                  }
                  placeholder="Optional English version for Bilingual Report Card..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsTpFormOpen(false);
                    setEditingTpId(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveTp}
                  className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingTpId ? 'Simpan Perubahan' : 'Simpan Tujuan Pembelajaran'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Filter Bar */}
          <div className="p-4 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3 flex-1">
              <div className="w-full sm:w-56">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Cari Tujuan Pembelajaran
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari deskripsi atau kode TP..."
                    value={tpSearchQuery}
                    onChange={e => setTpSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Mata Pelajaran
                </label>
                <select
                  value={tpFilterMapel}
                  onChange={e => setTpFilterMapel(e.target.value)}
                  className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-medium cursor-pointer"
                >
                  <option value="Semua">Semua Mata Pelajaran</option>
                  {effectiveMapelList.map(m => (
                    <option key={m.id} value={m.namaMapel}>
                      {m.namaMapel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Fase
                </label>
                <select
                  value={tpFilterFase}
                  onChange={e => setTpFilterFase(e.target.value)}
                  className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-medium cursor-pointer"
                >
                  <option value="Semua">Semua Fase</option>
                  <option value="Fase A">Fase A</option>
                  <option value="Fase B">Fase B</option>
                  <option value="Fase C">Fase C</option>
                  <option value="Fase D">Fase D</option>
                  <option value="Fase E">Fase E</option>
                  <option value="Fase F">Fase F</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Tingkat Kelas
                </label>
                <select
                  value={tpFilterTingkat}
                  onChange={e => setTpFilterTingkat(e.target.value)}
                  className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-medium cursor-pointer"
                >
                  <option value="Semua">Semua Tingkat</option>
                  {availableTingkatList.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Semester
                </label>
                <select
                  value={tpFilterSemester}
                  onChange={e => setTpFilterSemester(e.target.value)}
                  className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-medium cursor-pointer"
                >
                  <option value="Semua">Semua Semester</option>
                  <option value="Ganjil">Ganjil (1)</option>
                  <option value="Genap">Genap (2)</option>
                </select>
              </div>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan <span className="font-bold text-slate-900 dark:text-white tabular-nums">{filteredTpList.length}</span> Tujuan Pembelajaran
            </div>
          </div>

          {/* Table Tujuan Pembelajaran */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px]">
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4 w-52">Mata Pelajaran</th>
                    <th className="py-3 px-4 w-24 text-center">Fase</th>
                    <th className="py-3 px-4 w-28 text-center">Tingkat Kelas</th>
                    <th className="py-3 px-4 w-24 text-center">Semester</th>
                    <th className="py-3 px-4">Tujuan Pembelajaran</th>
                    <th className="py-3 px-4 w-48 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {filteredTpList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        Belum ada Tujuan Pembelajaran yang sesuai filter. Klik Tambah Tujuan Pembelajaran untuk membuat baru.
                      </td>
                    </tr>
                  ) : (
                    filteredTpList.map((tp, idx) => (
                      <tr key={tp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4 text-center font-mono tabular-nums text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 dark:text-white leading-snug">
                            {tp.mataPelajaran}
                          </div>
                          {tp.kodeTp && (
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                              {tp.kodeTp}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold text-indigo-700 dark:text-indigo-300">
                          {tp.fase}
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold text-slate-800 dark:text-slate-200">
                          {tp.tingkatKelas}
                        </td>
                        <td className="py-3.5 px-4 text-center font-medium text-slate-700 dark:text-slate-300">
                          {tp.semester}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-slate-900 dark:text-slate-100 leading-relaxed">
                            {tp.tujuanPembelajaran}
                          </div>
                          {tp.tujuanPembelajaranEn && (
                            <div className="text-[11px] italic text-slate-500 dark:text-slate-400 mt-1">
                              {tp.tujuanPembelajaranEn}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleApplyTpToRapor(tp)}
                              className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              title="Terapkan ke Capaian Kompetensi Rapor Siswa"
                            >
                              Terapkan ke Rapor
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditTp(tp)}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                              title="Edit Tujuan Pembelajaran"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTp(tp.id)}
                              className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                              title="Hapus Tujuan Pembelajaran"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB: DATA KOKURIKULER (PROJEK PENGUATAN PROFIL PELAJAR PANCASILA / P5) */}
      {subTab === 'data_kokurikuler' && currentRole !== 'siswa' && (
        <div className="space-y-4">
          {/* Header Banner */}
          <div className="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-purple-600 dark:text-purple-400 font-semibold">
                <Sparkles className="w-4 h-4" />
                <span>Kurikulum Merdeka</span>
                <span aria-hidden="true">·</span>
                <span>Projek Penguatan Profil Pelajar Pancasila (P5)</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Data Kokurikuler & Penilaian Projek P5 Rapor Sekolah
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
                Kelola tema projek kokurikuler (P5), dimensi profil pelajar Pancasila, serta input predikat perkembangan siswa untuk dicetak pada buku rapor.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
              <button
                type="button"
                onClick={handleOpenNewKokurForm}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Projek Kokurikuler</span>
              </button>
            </div>
          </div>

          {/* Form Tambah / Edit Projek Kokurikuler */}
          {isKokurFormOpen && (
            <div className="p-5 bg-white dark:bg-slate-900/70 rounded-xl border border-purple-200 dark:border-purple-800/70 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {editingKokurId ? 'Edit Projek Kokurikuler (P5)' : 'Tambah Projek Kokurikuler (P5) Baru'}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setIsKokurFormOpen(false);
                    setEditingKokurId(null);
                  }}
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Nama Tema / Projek Kokurikuler (Indonesia) *
                  </label>
                  <input
                    type="text"
                    value={kokurFormDraft.namaProjek}
                    onChange={e => setKokurFormDraft({ ...kokurFormDraft, namaProjek: e.target.value })}
                    placeholder="Contoh: Kewirausahaan Kreatif & Pengolahan Sampah Organik"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Project Title (English - Opsional untuk Rapor Bilingual)
                  </label>
                  <input
                    type="text"
                    value={kokurFormDraft.namaProjekEn}
                    onChange={e => setKokurFormDraft({ ...kokurFormDraft, namaProjekEn: e.target.value })}
                    placeholder="e.g., Creative Entrepreneurship & Organic Waste Management"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Tingkat Kelas Sasaran
                  </label>
                  <select
                    value={kokurFormDraft.tingkatKelas}
                    onChange={e => {
                      const nextTingkat = e.target.value;
                      setKokurFormDraft({
                        ...kokurFormDraft,
                        tingkatKelas: nextTingkat,
                        fase: nextTingkat === 'Semua Kelas' ? 'Fase D' : inferFaseFromTingkat(nextTingkat),
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
                  >
                    <option value="Semua Kelas">Semua Kelas</option>
                    {availableTingkatList.map(t => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Fase
                  </label>
                  <select
                    value={kokurFormDraft.fase}
                    onChange={e => setKokurFormDraft({ ...kokurFormDraft, fase: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
                  >
                    {['Fase A', 'Fase B', 'Fase C', 'Fase D', 'Fase E', 'Fase F'].map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Semester
                  </label>
                  <select
                    value={kokurFormDraft.semester}
                    onChange={e => setKokurFormDraft({ ...kokurFormDraft, semester: e.target.value as 'Ganjil' | 'Genap' })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Tahun Ajaran
                  </label>
                  <input
                    type="text"
                    value={kokurFormDraft.tahunAjaran}
                    onChange={e => setKokurFormDraft({ ...kokurFormDraft, tahunAjaran: e.target.value })}
                    placeholder="2026/2027"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold"
                  />
                </div>
              </div>

              {/* Dimensi Profil Pelajar Pancasila */}
              <div className="text-xs">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">
                  Dimensi Profil Pelajar Pancasila yang Dikembangkan *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {DIMENSI_P5_LIST.map(dim => {
                    const checked = kokurFormDraft.dimensi.includes(dim);
                    return (
                      <label
                        key={dim}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-700 text-purple-800 dark:text-purple-200 font-semibold'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleKokurDimensi(dim)}
                          className="rounded text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-[11px]">{dim}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Deskripsi Projek & Capaian (Bahasa Indonesia) *
                  </label>
                  <textarea
                    rows={3}
                    value={kokurFormDraft.deskripsi}
                    onChange={e => setKokurFormDraft({ ...kokurFormDraft, deskripsi: e.target.value })}
                    placeholder="Jelaskan kegiatan projek dan tujuan penguatan karakter peserta didik..."
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white leading-relaxed"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                    Project Description (English - Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={kokurFormDraft.deskripsiEn}
                    onChange={e => setKokurFormDraft({ ...kokurFormDraft, deskripsiEn: e.target.value })}
                    placeholder="Optional English description for bilingual report card..."
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white leading-relaxed"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsKokurFormOpen(false);
                    setEditingKokurId(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveKokur}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingKokurId ? 'Simpan Perubahan' : 'Simpan Projek'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Filter Bar */}
          <div className="p-4 bg-white dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama projek, tema, atau dimensi..."
                  value={kokurSearchQuery}
                  onChange={e => setKokurSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <select
                value={kokurFilterTingkat}
                onChange={e => setKokurFilterTingkat(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
              >
                <option value="Semua">Semua Tingkat Kelas</option>
                {availableTingkatList.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>

              <select
                value={kokurFilterSemester}
                onChange={e => setKokurFilterSemester(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
              >
                <option value="Semua">Semua Semester</option>
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan <span className="font-bold text-slate-900 dark:text-white">{filteredKokurList.length}</span> projek kokurikuler
            </div>
          </div>

          {/* Kokurikuler List */}
          {filteredKokurList.length === 0 ? (
            <div className="p-12 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
              Belum ada data projek kokurikuler yang sesuai filter. Klik Tambah Projek Kokurikuler untuk membuat baru.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredKokurList.map((item, idx) => {
                const assessedCount = Object.keys(item.catatanSiswa || {}).length;
                return (
                  <div
                    key={item.id}
                    className="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4 hover:border-purple-300 dark:hover:border-purple-700/70 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center flex-wrap gap-2 text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                            <span className="font-mono">P5 #{idx + 1}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.fase}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.tingkatKelas}</span>
                            <span aria-hidden="true">·</span>
                            <span>Semester {item.semester} ({item.tahunAjaran})</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                            {item.namaProjek}
                          </h4>
                          {item.namaProjekEn && (
                            <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
                              {item.namaProjekEn}
                            </p>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0">
                          {assessedCount} siswa dinilai
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.deskripsi}
                      </p>

                      {item.dimensi && item.dimensi.length > 0 && (
                        <div className="pt-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                            Dimensi Profil Pelajar Pancasila
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {item.dimensi.map(d => (
                              <span
                                key={d}
                                className="px-2 py-0.5 text-[11px] font-medium bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 rounded-md"
                              >
                                {d}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenGradingKokur(item)}
                          className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Penilaian Siswa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyKokurToRapor(item)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Sinkronkan deskripsi & predikat projek ini ke data Rapor Siswa"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Terapkan ke Rapor</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditKokur(item)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                          title="Edit Projek Kokurikuler"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKokur(item.id)}
                          className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                          title="Hapus Projek Kokurikuler"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* SUBTAB 2: INPUT NILAI MASSAL & MANUAL */}
      {subTab === 'input_nilai' && currentRole !== 'siswa' && (
        <div className="space-y-4">
          {/* Mode Switcher: Per Mapel (Massal) vs Manual Per Siswa */}
          <div className="p-4 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Input Nilai Manual & Daftar Nilai Siswa
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lengkapi nilai Formatif Harian (Materi 1–3), Sumatif Harian (Bab 1–3), Ketuntasan, Ujian Praktik, STS, SAS, dan Nilai Raport.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setInputNilaiMode('massal')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    inputNilaiMode === 'massal'
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Per Mapel (Massal Kelas)
                </button>
                <button
                  type="button"
                  onClick={() => setInputNilaiMode('manual_siswa')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    inputNilaiMode === 'manual_siswa'
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Input Manual Per Siswa
                </button>
              </div>
              {currentRole !== 'guru_quran' && (
                <button
                  type="button"
                  onClick={() => setSubTab('pengolahan_semester')}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Buka Nilai Sem 1–6 (VII–IX)
                </button>
              )}
            </div>
          </div>

          {/* MODE 1: INPUT MASSAL PER MAPEL (SESUAI FORMAT DAFTAR NILAI) */}
          {inputNilaiMode === 'massal' && (
            <>
              <div className="p-4 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex items-end gap-3 flex-wrap">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pilih Kelas / Rombel:</label>
                      <select
                        value={inputMassalKelas}
                        onChange={e => setInputMassalKelas(e.target.value)}
                        className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                      >
                        <option value="Semua">Semua Kelas ({siswaList.length} Siswa)</option>
                        {availableKelasList.map(k => (
                          <option key={k} value={k}>
                            {k} ({siswaList.filter(s => isSiswaInKelas(s, k)).length} Siswa)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Mata Pelajaran:</label>
                      <select
                        value={inputMassalMapel}
                        onChange={e => setInputMassalMapel(e.target.value)}
                        className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                      >
                        {effectiveMapelList.map(m => (
                          <option key={m.id} value={m.namaMapel}>{m.namaMapel}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Guru Mapel:</label>
                      <select
                        value={inputMassalGuruMapel}
                        onChange={e => setInputMassalGuruMapel(e.target.value)}
                        className="min-w-[180px] text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                      >
                        <option value="">-- Pilih Guru Mapel --</option>
                        {availableGuruMapelOptions.map(namaGuru => (
                          <option key={namaGuru} value={namaGuru}>{namaGuru}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Semester:</label>
                      <select
                        value={selectedSemester}
                        onChange={e => setSelectedSemester(e.target.value as 'Ganjil' | 'Genap')}
                        className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Tahun Ajaran:</label>
                      <select
                        value={selectedTahunAjaran}
                        onChange={e => setSelectedTahunAjaran(e.target.value)}
                        className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                      >
                        {availableTahunAjaranList.map(ta => (
                          <option key={ta} value={ta}>{ta}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">KKM / KKTP:</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={customInputKkm}
                        onChange={e => setCustomInputKkm(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                        className="w-20 text-center py-2 px-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-900 dark:text-white"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        handleInitMassalValues();
                        showToast(`Data siswa kelas ${inputMassalKelas} dimuat ulang.`);
                      }}
                      className="px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Muat Ulang</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePullSasFromCbt}
                      className="px-3 py-2 text-xs font-semibold bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      title="Ambil nilai STS/SAS otomatis dari hasil Ujian CBT"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ambil STS/SAS CBT</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportDaftarNilaiExcel}
                      className="px-3 py-2 text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Ekspor Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintDaftarNilai}
                      className="px-3 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Cetak PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveMassalNilai}
                      className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Nilai Semua Siswa</span>
                    </button>
                  </div>
                </div>

                {/* Second toolbar row: Isi Cepat Kolom, Capaian Toggle & Terapkan TP */}
                <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">Isi Cepat:</span>
                    <select
                      value={bulkQuickTarget}
                      onChange={e => setBulkQuickTarget(e.target.value as any)}
                      className="py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white cursor-pointer"
                    >
                      <option value="materi1">Formatif Materi 1</option>
                      <option value="materi2">Formatif Materi 2</option>
                      <option value="materi3">Formatif Materi 3</option>
                      <option value="bab1">Sumatif Bab 1</option>
                      <option value="bab2">Sumatif Bab 2</option>
                      <option value="bab3">Sumatif Bab 3</option>
                      <option value="ujianPraktik">Ujian Praktik</option>
                      <option value="sts">Nilai STS</option>
                      <option value="sas">Nilai SAS</option>
                      <option value="all">Semua Komponen</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={bulkQuickScore}
                      onChange={e => setBulkQuickScore(e.target.value)}
                      className="w-16 text-center py-1.5 px-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const score = Math.max(0, Math.min(100, Number(bulkQuickScore) || 0));
                        const next: Record<string, DaftarNilaiRowDraft> = {};
                        siswaInMassalKelas.forEach(s => {
                          const cur = massalNilaiState[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
                          if (bulkQuickTarget === 'all') {
                            next[s.id] = {
                              ...cur,
                              materi1: score,
                              materi2: score,
                              materi3: score,
                              bab1: score,
                              bab2: score,
                              bab3: score,
                              ujianPraktik: score,
                              sts: score,
                              sas: score,
                              nilaiRaportManual: null
                            };
                          } else {
                            next[s.id] = {
                              ...cur,
                              [bulkQuickTarget]: score,
                              nilaiRaportManual: null
                            };
                          }
                        });
                        setMassalNilaiState(next);
                        showToast(`Nilai ${score} diterapkan ke ${siswaInMassalKelas.length} siswa.`);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Terapkan ke Semua
                    </button>

                    {tpList.some(tp => tp.mataPelajaran.trim().toLowerCase() === inputMassalMapel.trim().toLowerCase()) && (
                      <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
                        <select
                          value={selectedMassalTpId}
                          onChange={e => setSelectedMassalTpId(e.target.value)}
                          className="max-w-[200px] py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white cursor-pointer"
                        >
                          <option value="">Pilih Tujuan Pembelajaran...</option>
                          {tpList
                            .filter(tp => tp.mataPelajaran.trim().toLowerCase() === inputMassalMapel.trim().toLowerCase())
                            .map(tp => (
                              <option key={tp.id} value={tp.id}>
                                {tp.tingkatKelas} ({tp.semester}) · {tp.tujuanPembelajaran.slice(0, 38)}...
                              </option>
                            ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const matchedTp = tpList.find(t => t.id === selectedMassalTpId);
                            if (!matchedTp) {
                              showToast('Pilih Tujuan Pembelajaran terlebih dahulu.');
                              return;
                            }
                            const next: Record<string, DaftarNilaiRowDraft> = {};
                            siswaInMassalKelas.forEach(s => {
                              const cur = massalNilaiState[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
                              next[s.id] = { ...cur, capaian: matchedTp.tujuanPembelajaran };
                            });
                            setMassalNilaiState(next);
                            showToast(`Tujuan Pembelajaran diterapkan ke ${siswaInMassalKelas.length} siswa.`);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Terapkan TP
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMassalCapaian(prev => !prev)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        showMassalCapaian
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {showMassalCapaian ? 'Sembunyikan Kolom Capaian' : 'Tampilkan Kolom Capaian'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const emptyMap: Record<string, DaftarNilaiRowDraft> = {};
                        siswaInMassalKelas.forEach(s => {
                          emptyMap[s.id] = getEmptyDaftarNilaiRow(inputMassalMapel);
                        });
                        setMassalNilaiState(emptyMap);
                        showToast('Seluruh sel nilai di tabel dikosongkan (belum disimpan ke database).');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 rounded-lg transition-colors cursor-pointer"
                    >
                      Kosongkan Tabel
                    </button>
                  </div>
                </div>
              </div>

              {/* Table Input Massal matching DAFTAR NILAI PDF */}
              <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold text-[11px]">
                        <th rowSpan={2} className="py-2.5 px-2 w-10 text-center border border-slate-300 dark:border-slate-700">
                          No
                        </th>
                        <th rowSpan={2} className="py-2.5 px-3 min-w-[190px] text-center border border-slate-300 dark:border-slate-700">
                          Nama Siswa
                        </th>
                        <th colSpan={3} className="py-2 px-2 text-center border border-slate-300 dark:border-slate-700">
                          Formatif Harian
                        </th>
                        <th rowSpan={2} className="py-2 px-2 w-24 text-center border border-slate-300 dark:border-slate-700 leading-tight">
                          Rata-rata Nilai Formatif Harian
                        </th>
                        <th colSpan={3} className="py-2 px-2 text-center border border-slate-300 dark:border-slate-700">
                          Sumatif Harian
                        </th>
                        <th rowSpan={2} className="py-2 px-2 w-24 text-center border border-slate-300 dark:border-slate-700 leading-tight">
                          Rata-rata Nilai Sumatif Harian
                        </th>
                        <th colSpan={2} className="py-2 px-2 text-center border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-slate-900 dark:text-sky-100">
                          Ketuntasan
                        </th>
                        <th rowSpan={2} className="py-2 px-2 w-20 text-center border border-slate-300 dark:border-slate-700 leading-tight">
                          Ujian Praktik
                        </th>
                        <th rowSpan={2} className="py-2 px-2 w-24 text-center border border-slate-300 dark:border-slate-700 leading-tight">
                          Nilai Sumatif Tengah Semester (STS)
                        </th>
                        <th rowSpan={2} className="py-2 px-2 w-24 text-center border border-slate-300 dark:border-slate-700 leading-tight">
                          Nilai Sumatif Akhir Semester (SAS)
                        </th>
                        <th rowSpan={2} className="py-2 px-2 w-20 text-center border border-slate-300 dark:border-slate-700 leading-tight">
                          Nilai Raport
                        </th>
                        {showMassalCapaian && (
                          <th rowSpan={2} className="py-2 px-3 min-w-[220px] text-center border border-slate-300 dark:border-slate-700">
                            Capaian Kompetensi
                          </th>
                        )}
                      </tr>
                      <tr className="text-[11px] font-semibold">
                        <th className="py-1.5 px-1.5 w-16 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                          Materi 1
                        </th>
                        <th className="py-1.5 px-1.5 w-16 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                          Materi 2
                        </th>
                        <th className="py-1.5 px-1.5 w-16 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                          Materi 3
                        </th>
                        <th className="py-1.5 px-1.5 w-16 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                          Bab 1
                        </th>
                        <th className="py-1.5 px-1.5 w-16 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                          Bab 2
                        </th>
                        <th className="py-1.5 px-1.5 w-16 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                          Bab 3
                        </th>
                        <th className="py-1.5 px-2 w-16 text-center border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-slate-900 dark:text-sky-100">
                          Tuntas
                        </th>
                        <th className="py-1.5 px-2 w-20 text-center border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-slate-900 dark:text-sky-100">
                          Tidak Tuntas
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {siswaInMassalKelas.length === 0 ? (
                        <tr>
                          <td colSpan={showMassalCapaian ? 17 : 16} className="py-10 text-center space-y-2 border border-slate-200 dark:border-slate-800">
                            <div className="text-slate-400">
                              Tidak ada siswa yang terdaftar di kelas <span className="font-semibold text-slate-200">{inputMassalKelas}</span>.
                            </div>
                            <div className="flex items-center justify-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setInputMassalKelas('Semua')}
                                className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer"
                              >
                                Tampilkan Semua Siswa ({siswaList.length})
                              </button>
                              <button
                                type="button"
                                onClick={() => setInputNilaiMode('manual_siswa')}
                                className="px-3 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer"
                              >
                                Buka Input Manual Per Siswa
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        siswaInMassalKelas.map((s, idx) => {
                          const current = massalNilaiState[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
                          const metrics = computeDaftarNilaiMetrics(current, customInputKkm);

                          const updateField = (
                            field: keyof Omit<DaftarNilaiRowDraft, 'capaian'>,
                            rawValue: string
                          ) => {
                            const parsed = toNullableScore(rawValue);
                            setMassalNilaiState(prev => {
                              const prevRow = prev[s.id] || getEmptyDaftarNilaiRow(inputMassalMapel);
                              return {
                                ...prev,
                                [s.id]: {
                                  ...prevRow,
                                  [field]: parsed,
                                  ...(field !== 'nilaiRaportManual' ? { nilaiRaportManual: null } : {})
                                }
                              };
                            });
                          };

                          const scoreInputClass =
                            'w-full h-8 text-center px-1 bg-transparent hover:bg-slate-100/70 dark:hover:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 border border-transparent focus:border-blue-500 rounded font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-white focus:outline-none';

                          return (
                            <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                              <td className="py-1.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                                {idx + 1}
                              </td>
                              <td className="py-1.5 px-3 text-left border border-slate-300 dark:border-slate-700">
                                <span className="font-semibold text-slate-900 dark:text-white block leading-snug">{s.nama}</span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {s.nisn || s.nis} · {s.kelas}
                                </span>
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.materi1 ?? ''}
                                  onChange={e => updateField('materi1', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.materi2 ?? ''}
                                  onChange={e => updateField('materi2', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.materi3 ?? ''}
                                  onChange={e => updateField('materi3', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="py-1.5 px-2 text-center font-mono tabular-nums font-bold text-slate-800 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-300 dark:border-slate-700">
                                {formatDaftarScore(metrics.rataFormatif)}
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.bab1 ?? ''}
                                  onChange={e => updateField('bab1', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.bab2 ?? ''}
                                  onChange={e => updateField('bab2', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.bab3 ?? ''}
                                  onChange={e => updateField('bab3', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="py-1.5 px-2 text-center font-mono tabular-nums font-bold text-slate-800 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-300 dark:border-slate-700">
                                {formatDaftarScore(metrics.rataSumatif)}
                              </td>
                              <td className="py-1.5 px-2 text-center font-bold border border-slate-300 dark:border-slate-700 bg-sky-100/75 dark:bg-sky-950/45 text-emerald-700 dark:text-emerald-300">
                                {metrics.isTuntas ? '✓' : ''}
                              </td>
                              <td className="py-1.5 px-2 text-center font-bold border border-slate-300 dark:border-slate-700 bg-sky-100/75 dark:bg-sky-950/45 text-rose-600 dark:text-rose-400">
                                {metrics.isTidakTuntas ? '✓' : ''}
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.ujianPraktik ?? ''}
                                  onChange={e => updateField('ujianPraktik', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.sts ?? ''}
                                  onChange={e => updateField('sts', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={current.sas ?? ''}
                                  onChange={e => updateField('sas', e.target.value)}
                                  className={scoreInputClass}
                                />
                              </td>
                              <td className="p-0.5 border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/30">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  placeholder="-"
                                  value={metrics.nilaiRaport ?? ''}
                                  onChange={e => updateField('nilaiRaportManual', e.target.value)}
                                  title="Dihitung otomatis dari rata-rata komponen terisi, atau isi manual untuk menyesuaikan"
                                  className={`w-full h-8 text-center px-1 rounded font-mono tabular-nums text-xs font-extrabold focus:outline-none border ${
                                    metrics.nilaiRaport === null
                                      ? 'bg-transparent border-transparent text-slate-400 focus:border-blue-500'
                                      : metrics.nilaiRaport >= customInputKkm
                                      ? 'bg-emerald-50/80 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                      : 'bg-rose-50/80 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                  }`}
                                />
                              </td>
                              {showMassalCapaian && (
                                <td className="p-1 border border-slate-300 dark:border-slate-700">
                                  <input
                                    type="text"
                                    value={current.capaian}
                                    onChange={e => {
                                      const val = e.target.value;
                                      setMassalNilaiState(prev => ({
                                        ...prev,
                                        [s.id]: { ...current, capaian: val }
                                      }));
                                    }}
                                    className="w-full py-1 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                                    placeholder="Tuliskan capaian kompetensi..."
                                  />
                                </td>
                              )}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {siswaInMassalKelas.length > 0 && (
                      <tfoot>
                        <tr className="bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold text-xs">
                          <td className="py-2.5 px-2 text-center border border-slate-300 dark:border-slate-700"></td>
                          <td className="py-2.5 px-3 text-center border border-slate-300 dark:border-slate-700">Jumlah</td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumMateri1)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumMateri2)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumMateri3)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumRataFormatif)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumBab1)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumBab2)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumBab3)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumRataSumatif)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-emerald-800 dark:text-emerald-200">
                            {massalTableSummary.countTuntas}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-rose-800 dark:text-rose-200">
                            {massalTableSummary.countTidakTuntas}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumPraktik)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumSts)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumSas)}
                          </td>
                          <td className="py-2.5 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">
                            {formatDaftarSum(massalTableSummary.sumRaport)}
                          </td>
                          {showMassalCapaian && (
                            <td className="py-2.5 px-3 border border-slate-300 dark:border-slate-700"></td>
                          )}
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </>
          )}

          {/* MODE 2: INPUT NILAI MANUAL PER SISWA (LENGKAP SEMUA MAPEL & KOMPONEN RAPOR) */}
          {inputNilaiMode === 'manual_siswa' && (
            <div className="space-y-4">
              {/* Student Picker & Action Header */}
              <div className="p-4 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-end gap-3 flex-wrap">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Filter Kelas:</label>
                    <select
                      value={inputMassalKelas}
                      onChange={e => {
                        const nextKelas = e.target.value;
                        setInputMassalKelas(nextKelas);
                        const firstInClass = siswaList.find(s => isSiswaInKelas(s, nextKelas));
                        if (firstInClass) setManualSiswaId(firstInClass.id);
                      }}
                      className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                    >
                      <option value="Semua">Semua Kelas ({siswaList.length} Siswa)</option>
                      {availableKelasList.map(k => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-[260px]">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pilih Siswa:</label>
                    <select
                      value={manualSiswaId}
                      onChange={e => setManualSiswaId(e.target.value)}
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                    >
                      {(inputMassalKelas === 'Semua' ? siswaList : siswaInMassalKelas.length > 0 ? siswaInMassalKelas : siswaList).map(s => (
                        <option key={s.id} value={s.id}>
                          {s.nama} ({s.kelas} · NISN {s.nisn})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Semester:</label>
                    <select
                      value={manualRaporDraft?.semester || selectedSemester}
                      onChange={e => {
                        const nextSem = e.target.value as 'Ganjil' | 'Genap';
                        setSelectedSemester(nextSem);
                        if (manualRaporDraft) {
                          setManualRaporDraft({ ...manualRaporDraft, semester: nextSem });
                        }
                      }}
                      className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                    >
                      <option value="Ganjil">Ganjil</option>
                      <option value="Genap">Genap</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Tahun Ajaran:</label>
                    <select
                      value={manualRaporDraft?.tahunAjaran || selectedTahunAjaran}
                      onChange={e => {
                        const nextTA = e.target.value;
                        setSelectedTahunAjaran(nextTA);
                        if (manualRaporDraft) {
                          setManualRaporDraft({ ...manualRaporDraft, tahunAjaran: nextTA });
                        }
                      }}
                      className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                    >
                      {availableTahunAjaranList.map(ta => (
                        <option key={ta} value={ta}>{ta}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {manualRaporDraft && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openPrintRapor(manualRaporDraft, 'bilingual', 'nilai')}
                      className="px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Preview Rapor</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveManualSiswaDraft}
                      className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Nilai Manual Siswa</span>
                    </button>
                  </div>
                )}
              </div>

              {manualRaporDraft ? (
                <div className="space-y-4">
                  {/* Nilai Semua Mata Pelajaran (Sesuai Format Daftar Nilai) */}
                  <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden shadow-sm">
                    <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Daftar Nilai Mata Pelajaran — {manualRaporDraft.siswaNama} ({manualRaporDraft.nilaiMapel.length} Mapel)
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={newManualMapelName}
                          onChange={e => setNewManualMapelName(e.target.value)}
                          placeholder="Nama mapel baru..."
                          className="text-xs px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white w-48"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const name = newManualMapelName.trim() || 'Mata Pelajaran Tambahan';
                            const newItem: NilaiMapelRapor = {
                              mapelId: `m-manual-${Date.now()}`,
                              namaMapel: name,
                              kelompok: 'Kelompok A (Umum / Wajib)',
                              kkm: 75,
                              nilaiFormatif: 0,
                              nilaiSumatif: 0,
                              nilaiAkhir: 0,
                              capaianKompetensi: `Menunjukkan pemahaman baik dalam capaian pembelajaran ${name}.`,
                              predikat: 'D',
                              formatifMateri1: null,
                              formatifMateri2: null,
                              formatifMateri3: null,
                              sumatifBab1: null,
                              sumatifBab2: null,
                              sumatifBab3: null,
                              ujianPraktik: null,
                              nilaiSts: null,
                              nilaiSas: null
                            };
                            setManualRaporDraft({
                              ...manualRaporDraft,
                              nilaiMapel: [...manualRaporDraft.nilaiMapel, newItem]
                            });
                            setNewManualMapelName('');
                          }}
                          className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Mapel</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold text-[11px]">
                            <th rowSpan={2} className="py-2.5 px-2 w-10 text-center border border-slate-300 dark:border-slate-700">No</th>
                            <th rowSpan={2} className="py-2.5 px-3 min-w-[180px] text-center border border-slate-300 dark:border-slate-700">Mata Pelajaran</th>
                            <th colSpan={3} className="py-2 px-2 text-center border border-slate-300 dark:border-slate-700">Formatif Harian</th>
                            <th rowSpan={2} className="py-2 px-2 w-24 text-center border border-slate-300 dark:border-slate-700 leading-tight">Rata-rata Nilai Formatif Harian</th>
                            <th colSpan={3} className="py-2 px-2 text-center border border-slate-300 dark:border-slate-700">Sumatif Harian</th>
                            <th rowSpan={2} className="py-2 px-2 w-24 text-center border border-slate-300 dark:border-slate-700 leading-tight">Rata-rata Nilai Sumatif Harian</th>
                            <th colSpan={2} className="py-2 px-2 text-center border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-slate-900 dark:text-sky-100">Ketuntasan</th>
                            <th rowSpan={2} className="py-2 px-2 w-20 text-center border border-slate-300 dark:border-slate-700 leading-tight">Ujian Praktik</th>
                            <th rowSpan={2} className="py-2 px-2 w-24 text-center border border-slate-300 dark:border-slate-700 leading-tight">Nilai Sumatif Tengah Semester (STS)</th>
                            <th rowSpan={2} className="py-2 px-2 w-24 text-center border border-slate-300 dark:border-slate-700 leading-tight">Nilai Sumatif Akhir Semester (SAS)</th>
                            <th rowSpan={2} className="py-2 px-2 w-20 text-center border border-slate-300 dark:border-slate-700 leading-tight">Nilai Raport</th>
                            <th rowSpan={2} className="py-2 px-2 w-12 text-center border border-slate-300 dark:border-slate-700">Hapus</th>
                          </tr>
                          <tr className="text-[11px] font-semibold">
                            <th className="py-1.5 px-1.5 w-14 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">Materi 1</th>
                            <th className="py-1.5 px-1.5 w-14 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">Materi 2</th>
                            <th className="py-1.5 px-1.5 w-14 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">Materi 3</th>
                            <th className="py-1.5 px-1.5 w-14 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">Bab 1</th>
                            <th className="py-1.5 px-1.5 w-14 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">Bab 2</th>
                            <th className="py-1.5 px-1.5 w-14 text-center border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">Bab 3</th>
                            <th className="py-1.5 px-2 w-16 text-center border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-slate-900 dark:text-sky-100">Tuntas</th>
                            <th className="py-1.5 px-2 w-20 text-center border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-slate-900 dark:text-sky-100">Tidak Tuntas</th>
                          </tr>
                        </thead>
                        <tbody>
                          {manualRaporDraft.nilaiMapel.map((m, idx) => {
                            const hasGranular =
                              m.formatifMateri1 !== undefined ||
                              m.formatifMateri2 !== undefined ||
                              m.formatifMateri3 !== undefined ||
                              m.sumatifBab1 !== undefined ||
                              m.sumatifBab2 !== undefined ||
                              m.sumatifBab3 !== undefined ||
                              m.ujianPraktik !== undefined ||
                              m.nilaiSts !== undefined ||
                              m.nilaiSas !== undefined;
                            const m1 = hasGranular ? toNullableScore(m.formatifMateri1) : toNullableScore(m.nilaiFormatif);
                            const m2 = hasGranular ? toNullableScore(m.formatifMateri2) : null;
                            const m3 = hasGranular ? toNullableScore(m.formatifMateri3) : null;
                            const b1 = hasGranular ? toNullableScore(m.sumatifBab1) : toNullableScore(m.nilaiSumatif);
                            const b2 = hasGranular ? toNullableScore(m.sumatifBab2) : null;
                            const b3 = hasGranular ? toNullableScore(m.sumatifBab3) : null;
                            const up = hasGranular ? toNullableScore(m.ujianPraktik) : null;
                            const sts = hasGranular ? toNullableScore(m.nilaiSts) : null;
                            const sas = hasGranular ? toNullableScore(m.nilaiSas) : null;

                            const rowMetrics = computeDaftarNilaiMetrics(
                              {
                                materi1: m1,
                                materi2: m2,
                                materi3: m3,
                                bab1: b1,
                                bab2: b2,
                                bab3: b3,
                                ujianPraktik: up,
                                sts,
                                sas,
                                nilaiRaportManual:
                                  hasGranular || (m.nilaiAkhir > 0 && m.nilaiAkhir !== Math.round(((m1 || 0) + (b1 || 0)) / 2))
                                    ? m.nilaiAkhir
                                    : null
                              },
                              m.kkm || 75
                            );
                            const displayRaport =
                              rowMetrics.nilaiRaport !== null ? rowMetrics.nilaiRaport : m.nilaiAkhir > 0 ? m.nilaiAkhir : null;
                            const isRowTuntas = displayRaport !== null && displayRaport >= (m.kkm || 75);
                            const isRowTidakTuntas = displayRaport !== null && displayRaport < (m.kkm || 75);

                            const updateManualComponent = (
                              patch: Partial<{
                                formatifMateri1: number | null;
                                formatifMateri2: number | null;
                                formatifMateri3: number | null;
                                sumatifBab1: number | null;
                                sumatifBab2: number | null;
                                sumatifBab3: number | null;
                                ujianPraktik: number | null;
                                nilaiSts: number | null;
                                nilaiSas: number | null;
                              }>
                            ) => {
                              const nextM1 = patch.formatifMateri1 !== undefined ? patch.formatifMateri1 : m1;
                              const nextM2 = patch.formatifMateri2 !== undefined ? patch.formatifMateri2 : m2;
                              const nextM3 = patch.formatifMateri3 !== undefined ? patch.formatifMateri3 : m3;
                              const nextB1 = patch.sumatifBab1 !== undefined ? patch.sumatifBab1 : b1;
                              const nextB2 = patch.sumatifBab2 !== undefined ? patch.sumatifBab2 : b2;
                              const nextB3 = patch.sumatifBab3 !== undefined ? patch.sumatifBab3 : b3;
                              const nextUp = patch.ujianPraktik !== undefined ? patch.ujianPraktik : up;
                              const nextSts = patch.nilaiSts !== undefined ? patch.nilaiSts : sts;
                              const nextSas = patch.nilaiSas !== undefined ? patch.nilaiSas : sas;

                              const nextMetrics = computeDaftarNilaiMetrics(
                                {
                                  materi1: nextM1,
                                  materi2: nextM2,
                                  materi3: nextM3,
                                  bab1: nextB1,
                                  bab2: nextB2,
                                  bab3: nextB3,
                                  ujianPraktik: nextUp,
                                  sts: nextSts,
                                  sas: nextSas
                                },
                                m.kkm || 75
                              );

                              const fScore = nextMetrics.rataFormatif !== null ? Math.round(nextMetrics.rataFormatif) : 0;
                              const sParts = [nextMetrics.rataSumatif, nextUp, nextSts, nextSas].filter((v): v is number => v !== null);
                              const sScore = sParts.length > 0 ? Math.round(sParts.reduce((a, b) => a + b, 0) / sParts.length) : 0;
                              const aScore = nextMetrics.nilaiRaport !== null ? Math.round(nextMetrics.nilaiRaport) : 0;

                              const updatedList = [...manualRaporDraft.nilaiMapel];
                              updatedList[idx] = {
                                ...m,
                                formatifMateri1: nextM1,
                                formatifMateri2: nextM2,
                                formatifMateri3: nextM3,
                                sumatifBab1: nextB1,
                                sumatifBab2: nextB2,
                                sumatifBab3: nextB3,
                                ujianPraktik: nextUp,
                                nilaiSts: nextSts,
                                nilaiSas: nextSas,
                                nilaiFormatif: fScore,
                                nilaiSumatif: sScore,
                                nilaiAkhir: aScore,
                                predikat: getPredikatByScore(aScore)
                              };
                              setManualRaporDraft({ ...manualRaporDraft, nilaiMapel: updatedList });
                            };

                            const cellInputClass =
                              'w-full h-8 text-center px-1 bg-transparent hover:bg-slate-100/70 dark:hover:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-800 border border-transparent focus:border-blue-500 rounded font-mono tabular-nums text-xs font-semibold text-slate-900 dark:text-white focus:outline-none';

                            return (
                              <tr key={m.mapelId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                                <td className="py-1.5 px-2 text-center font-mono tabular-nums text-slate-500 border border-slate-300 dark:border-slate-700">{idx + 1}</td>
                                <td className="p-1 border border-slate-300 dark:border-slate-700 space-y-1">
                                  <input
                                    type="text"
                                    value={m.namaMapel}
                                    onChange={e => {
                                      const updated = [...manualRaporDraft.nilaiMapel];
                                      updated[idx] = { ...m, namaMapel: e.target.value };
                                      setManualRaporDraft({ ...manualRaporDraft, nilaiMapel: updated });
                                    }}
                                    className="w-full py-1 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-semibold text-slate-900 dark:text-white"
                                  />
                                  <select
                                    value={
                                      m.guruPengampuNama ??
                                      effectiveMapelList.find(
                                        em => em.namaMapel.trim().toLowerCase() === m.namaMapel.trim().toLowerCase()
                                      )?.guruPengampuNama ??
                                      ''
                                    }
                                    onChange={e => {
                                      const updated = [...manualRaporDraft.nilaiMapel];
                                      updated[idx] = { ...m, guruPengampuNama: e.target.value };
                                      setManualRaporDraft({ ...manualRaporDraft, nilaiMapel: updated });
                                    }}
                                    className="w-full py-0.5 px-1.5 bg-slate-50/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded text-[10px] text-slate-600 dark:text-slate-300 cursor-pointer"
                                    title="Pilih Guru Mapel"
                                  >
                                    <option value="">Guru Mapel...</option>
                                    {availableGuruMapelOptions.map(namaGuru => (
                                      <option key={namaGuru} value={namaGuru}>{namaGuru}</option>
                                    ))}
                                  </select>
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={m1 ?? ''} onChange={e => updateManualComponent({ formatifMateri1: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={m2 ?? ''} onChange={e => updateManualComponent({ formatifMateri2: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={m3 ?? ''} onChange={e => updateManualComponent({ formatifMateri3: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="py-1.5 px-2 text-center font-mono tabular-nums font-bold text-slate-800 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-300 dark:border-slate-700">
                                  {formatDaftarScore(rowMetrics.rataFormatif)}
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={b1 ?? ''} onChange={e => updateManualComponent({ sumatifBab1: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={b2 ?? ''} onChange={e => updateManualComponent({ sumatifBab2: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={b3 ?? ''} onChange={e => updateManualComponent({ sumatifBab3: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="py-1.5 px-2 text-center font-mono tabular-nums font-bold text-slate-800 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800/40 border border-slate-300 dark:border-slate-700">
                                  {formatDaftarScore(rowMetrics.rataSumatif)}
                                </td>
                                <td className="py-1.5 px-2 text-center font-bold border border-slate-300 dark:border-slate-700 bg-sky-100/75 dark:bg-sky-950/45 text-emerald-700 dark:text-emerald-300">
                                  {isRowTuntas ? '✓' : ''}
                                </td>
                                <td className="py-1.5 px-2 text-center font-bold border border-slate-300 dark:border-slate-700 bg-sky-100/75 dark:bg-sky-950/45 text-rose-600 dark:text-rose-400">
                                  {isRowTidakTuntas ? '✓' : ''}
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={up ?? ''} onChange={e => updateManualComponent({ ujianPraktik: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={sts ?? ''} onChange={e => updateManualComponent({ nilaiSts: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input type="number" min="0" max="100" placeholder="-" value={sas ?? ''} onChange={e => updateManualComponent({ nilaiSas: toNullableScore(e.target.value) })} className={cellInputClass} />
                                </td>
                                <td className="p-0.5 border border-slate-300 dark:border-slate-700">
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="-"
                                    value={displayRaport ?? ''}
                                    onChange={e => {
                                      const val = toNullableScore(e.target.value) ?? 0;
                                      const updated = [...manualRaporDraft.nilaiMapel];
                                      updated[idx] = { ...m, nilaiAkhir: val, predikat: getPredikatByScore(val) };
                                      setManualRaporDraft({ ...manualRaporDraft, nilaiMapel: updated });
                                    }}
                                    className="w-full h-8 text-center px-1 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded font-mono tabular-nums font-extrabold text-blue-700 dark:text-blue-300"
                                  />
                                </td>
                                <td className="py-1.5 px-2 text-center border border-slate-300 dark:border-slate-700">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setManualRaporDraft({
                                        ...manualRaporDraft,
                                        nilaiMapel: manualRaporDraft.nilaiMapel.filter((_, i) => i !== idx)
                                      });
                                    }}
                                    className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                                    title="Hapus Mata Pelajaran"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        {manualRaporDraft.nilaiMapel.length > 0 && (() => {
                          let sM1 = 0, sM2 = 0, sM3 = 0, sRF = 0, sB1 = 0, sB2 = 0, sB3 = 0, sRS = 0, cT = 0, cTT = 0, sUP = 0, sSTS = 0, sSAS = 0, sRap = 0;
                          manualRaporDraft.nilaiMapel.forEach(m => {
                            const hasG = m.formatifMateri1 !== undefined || m.sumatifBab1 !== undefined || m.ujianPraktik !== undefined || m.nilaiSts !== undefined || m.nilaiSas !== undefined;
                            const rm1 = hasG ? toNullableScore(m.formatifMateri1) : toNullableScore(m.nilaiFormatif);
                            const rm2 = hasG ? toNullableScore(m.formatifMateri2) : null;
                            const rm3 = hasG ? toNullableScore(m.formatifMateri3) : null;
                            const rb1 = hasG ? toNullableScore(m.sumatifBab1) : toNullableScore(m.nilaiSumatif);
                            const rb2 = hasG ? toNullableScore(m.sumatifBab2) : null;
                            const rb3 = hasG ? toNullableScore(m.sumatifBab3) : null;
                            const rup = hasG ? toNullableScore(m.ujianPraktik) : null;
                            const rsts = hasG ? toNullableScore(m.nilaiSts) : null;
                            const rsas = hasG ? toNullableScore(m.nilaiSas) : null;
                            const met = computeDaftarNilaiMetrics({ materi1: rm1, materi2: rm2, materi3: rm3, bab1: rb1, bab2: rb2, bab3: rb3, ujianPraktik: rup, sts: rsts, sas: rsas }, m.kkm || 75);
                            const valR = met.nilaiRaport !== null ? met.nilaiRaport : m.nilaiAkhir > 0 ? m.nilaiAkhir : null;
                            if (rm1 !== null) sM1 += rm1;
                            if (rm2 !== null) sM2 += rm2;
                            if (rm3 !== null) sM3 += rm3;
                            if (met.rataFormatif !== null) sRF += met.rataFormatif;
                            if (rb1 !== null) sB1 += rb1;
                            if (rb2 !== null) sB2 += rb2;
                            if (rb3 !== null) sB3 += rb3;
                            if (met.rataSumatif !== null) sRS += met.rataSumatif;
                            if (valR !== null) {
                              sRap += valR;
                              if (valR >= (m.kkm || 75)) cT += 1;
                              else cTT += 1;
                            }
                            if (rup !== null) sUP += rup;
                            if (rsts !== null) sSTS += rsts;
                            if (rsas !== null) sSAS += rsas;
                          });
                          return (
                            <tfoot>
                              <tr className="bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold text-xs">
                                <td className="py-2 px-2 border border-slate-300 dark:border-slate-700"></td>
                                <td className="py-2 px-3 text-center border border-slate-300 dark:border-slate-700">Jumlah</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sM1)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sM2)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sM3)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(Math.round(sRF * 10) / 10)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sB1)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sB2)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sB3)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(Math.round(sRS * 10) / 10)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-emerald-800 dark:text-emerald-200">{cT}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700 bg-sky-200/80 dark:bg-sky-900/60 text-rose-800 dark:text-rose-200">{cTT}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sUP)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sSTS)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sSAS)}</td>
                                <td className="py-2 px-2 text-center font-mono tabular-nums border border-slate-300 dark:border-slate-700">{formatDaftarSum(sRap)}</td>
                                <td className="py-2 px-2 border border-slate-300 dark:border-slate-700"></td>
                              </tr>
                            </tfoot>
                          );
                        })()}
                      </table>
                    </div>
                  </div>

                  {/* Presensi, Catatan Wali Kelas & Keputusan */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-4 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Ketidakhadiran & Status Kenaikan
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Sakit (Hari)</label>
                          <input
                            type="number"
                            min="0"
                            value={manualRaporDraft.presensi.sakit}
                            onChange={e => setManualRaporDraft({
                              ...manualRaporDraft,
                              presensi: { ...manualRaporDraft.presensi, sakit: Math.max(0, Number(e.target.value) || 0) }
                            })}
                            className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Izin (Hari)</label>
                          <input
                            type="number"
                            min="0"
                            value={manualRaporDraft.presensi.izin}
                            onChange={e => setManualRaporDraft({
                              ...manualRaporDraft,
                              presensi: { ...manualRaporDraft.presensi, izin: Math.max(0, Number(e.target.value) || 0) }
                            })}
                            className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Alpha (Hari)</label>
                          <input
                            type="number"
                            min="0"
                            value={manualRaporDraft.presensi.tanpaKeterangan}
                            onChange={e => setManualRaporDraft({
                              ...manualRaporDraft,
                              presensi: { ...manualRaporDraft.presensi, tanpaKeterangan: Math.max(0, Number(e.target.value) || 0) }
                            })}
                            className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                      <div className="text-xs">
                        <label className="block text-[11px] text-slate-500 mb-1">Keputusan Kenaikan / Kelulusan</label>
                        <select
                          value={manualRaporDraft.statusKenaikan || 'Naik ke Kelas Berikutnya'}
                          onChange={e => setManualRaporDraft({ ...manualRaporDraft, statusKenaikan: e.target.value as any })}
                          className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-slate-900 dark:text-white cursor-pointer"
                        >
                          <option value="Naik ke Kelas Berikutnya">Naik (Naik ke Kelas Berikutnya)</option>
                          <option value="Tinggal di Kelas">Tidak Naik (Tinggal di Kelas)</option>
                          <option value="-">- (Belum Ditentukan)</option>
                          <option value="Lulus">Lulus</option>
                          <option value="Sedang Berjalan">Sedang Berjalan</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-4 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">
                        Catatan Wali Kelas & Projek P5
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Catatan Wali Kelas</label>
                        <textarea
                          rows={2}
                          value={manualRaporDraft.catatanWaliKelas}
                          onChange={e => setManualRaporDraft({ ...manualRaporDraft, catatanWaliKelas: e.target.value })}
                          className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Capaian Projek P5</label>
                        <textarea
                          rows={2}
                          value={manualRaporDraft.projekPancasila || ''}
                          onChange={e => setManualRaporDraft({ ...manualRaporDraft, projekPancasila: e.target.value })}
                          className="w-full p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Kegiatan Ekstrakurikuler dalam Input Manual Per Siswa */}
                  <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                        <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                        <span>Nilai Kegiatan Ekstrakurikuler ({manualRaporDraft.nilaiEkskul.length} Kegiatan)</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={newManualEkskulId}
                          onChange={e => setNewManualEkskulId(e.target.value)}
                          className="text-xs px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white cursor-pointer"
                        >
                          {ekskulList.map(ek => (
                            <option key={ek.id} value={ek.id}>
                              {ek.namaEkskul}
                            </option>
                          ))}
                          <option value="__custom__">+ Nama Ekskul Custom...</option>
                        </select>
                        {newManualEkskulId === '__custom__' && (
                          <input
                            type="text"
                            value={newManualEkskulCustom}
                            onChange={e => setNewManualEkskulCustom(e.target.value)}
                            placeholder="Nama ekskul..."
                            className="text-xs px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white w-40"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const selectedObj = ekskulList.find(ek => ek.id === newManualEkskulId);
                            const name =
                              newManualEkskulId === '__custom__'
                                ? newManualEkskulCustom.trim() || 'Ekstrakurikuler Pilihan'
                                : selectedObj?.namaEkskul || 'Ekstrakurikuler Pilihan';
                            const newItem: NilaiEkskulRapor = {
                              ekskulId: selectedObj?.id,
                              namaEkskul: name,
                              namaEkskulEn: translateEkskulName(name),
                              predikat: 'Baik',
                              keterangan: buildDefaultEkskulKeterangan(name, 'Baik'),
                              keteranganEn: generateEnglishEkskulDesc(name, 'Baik'),
                            };
                            setManualRaporDraft({
                              ...manualRaporDraft,
                              nilaiEkskul: [...manualRaporDraft.nilaiEkskul, newItem],
                            });
                            setNewManualEkskulCustom('');
                          }}
                          className="px-3 py-1.5 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Ekskul</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase text-[11px]">
                            <th className="py-2.5 px-3 w-10 text-center">No</th>
                            <th className="py-2.5 px-3 w-56">Nama Ekstrakurikuler</th>
                            <th className="py-2.5 px-3 w-36 text-center">Predikat</th>
                            <th className="py-2.5 px-3">Keterangan / Deskripsi Capaian</th>
                            <th className="py-2.5 px-2 w-12 text-center">Hapus</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {manualRaporDraft.nilaiEkskul.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-6 text-center text-slate-400">
                                Belum ada nilai ekstrakurikuler untuk siswa ini. Klik Tambah Ekskul di atas.
                              </td>
                            </tr>
                          ) : (
                            manualRaporDraft.nilaiEkskul.map((ek, idx) => (
                              <tr key={`${ek.ekskulId || ek.namaEkskul}-${idx}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                                <td className="py-2.5 px-3 text-center font-mono text-slate-400">{idx + 1}</td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="text"
                                    value={ek.namaEkskul}
                                    onChange={e => {
                                      const updated = [...manualRaporDraft.nilaiEkskul];
                                      updated[idx] = {
                                        ...ek,
                                        namaEkskul: e.target.value,
                                        namaEkskulEn: translateEkskulName(e.target.value),
                                      };
                                      setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: updated });
                                    }}
                                    className="w-full py-1.5 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-slate-900 dark:text-white"
                                  />
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <select
                                    value={ek.predikat}
                                    onChange={e => {
                                      const nextPred = e.target.value as 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
                                      const updated = [...manualRaporDraft.nilaiEkskul];
                                      updated[idx] = {
                                        ...ek,
                                        predikat: nextPred,
                                        keteranganEn: generateEnglishEkskulDesc(ek.namaEkskul, nextPred),
                                      };
                                      setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: updated });
                                    }}
                                    className="w-full py-1.5 px-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-slate-900 dark:text-white cursor-pointer"
                                  >
                                    {PREDIKAT_EKSKUL_LIST.map(p => (
                                      <option key={p} value={p}>{p}</option>
                                    ))}
                                  </select>
                                </td>
                                <td className="py-2.5 px-3">
                                  <input
                                    type="text"
                                    value={ek.keterangan}
                                    onChange={e => {
                                      const updated = [...manualRaporDraft.nilaiEkskul];
                                      updated[idx] = { ...ek, keterangan: e.target.value };
                                      setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: updated });
                                    }}
                                    className="w-full py-1.5 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-200"
                                  />
                                </td>
                                <td className="py-2.5 px-2 text-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setManualRaporDraft({
                                        ...manualRaporDraft,
                                        nilaiEkskul: manualRaporDraft.nilaiEkskul.filter((_, i) => i !== idx),
                                      })
                                    }
                                    className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                                    title="Hapus Ekstrakurikuler"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800">
                  Belum ada data siswa yang tersedia untuk diinput nilainya.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 2b: INPUT NILAI EKSTRAKURIKULER */}
      {subTab === 'nilai_ekskul' && currentRole !== 'siswa' && (
        <div className="space-y-4">
          {/* Header & Mode Switcher */}
          <div className="p-5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-teal-600 dark:text-teal-400 font-semibold">
                <Award className="w-4 h-4" />
                <span>Ekstrakurikuler & Pengembangan Diri</span>
                <span aria-hidden="true">·</span>
                <span>Sinkron dengan Data Rapor Sekolah</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Input Nilai Ekstrakurikuler Rapor Siswa
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
                Input predikat dan deskripsi capaian kegiatan ekstrakurikuler secara massal per cabang ekskul atau lengkapi daftar ekskul secara manual per siswa.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0 self-start lg:self-center">
              <button
                type="button"
                onClick={() => setEkskulInputMode('per_ekskul')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  ekskulInputMode === 'per_ekskul'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Per Ekskul (Massal)
              </button>
              <button
                type="button"
                onClick={() => setEkskulInputMode('per_siswa')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  ekskulInputMode === 'per_siswa'
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Manual Per Siswa
              </button>
            </div>
          </div>

          {/* MODE A: PER EKSTRAKURIKULER (MASSAL) */}
          {ekskulInputMode === 'per_ekskul' && (
            <>
              {/* Filter & Bulk Controls */}
              <div className="p-4 bg-white dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-wrap items-end gap-3 flex-1">
                    <div className="min-w-[220px]">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Pilih Kegiatan Ekstrakurikuler:
                      </label>
                      <select
                        value={selectedEkskulId}
                        onChange={e => setSelectedEkskulId(e.target.value)}
                        className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                      >
                        {ekskulList.map(ek => (
                          <option key={ek.id} value={ek.id}>
                            {ek.namaEkskul} ({ek.anggotaSiswaIds?.length || 0} Anggota)
                          </option>
                        ))}
                        <option value="__custom__">+ Ekstrakurikuler Lainnya (Custom)...</option>
                      </select>
                    </div>

                    {selectedEkskulId === '__custom__' && (
                      <div className="min-w-[200px]">
                        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                          Nama Ekskul Custom:
                        </label>
                        <input
                          type="text"
                          value={customEkskulName}
                          onChange={e => setCustomEkskulName(e.target.value)}
                          placeholder="Contoh: Panahan / Paskibra"
                          className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Filter Peserta / Kelas:
                      </label>
                      <select
                        value={ekskulFilterKelas}
                        onChange={e => setEkskulFilterKelas(e.target.value)}
                        className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                      >
                        {activeMasterEkskul && (
                          <option value="Anggota">
                            Anggota Terdaftar & Masuk Rapor ({activeMasterEkskul.anggotaSiswaIds?.length || 0} Terdaftar)
                          </option>
                        )}
                        <option value="Semua">Semua Siswa ({siswaList.length} Siswa)</option>
                        {availableKelasList.map(k => (
                          <option key={k} value={k}>
                            {k} ({siswaList.filter(s => isSiswaInKelas(s, k)).length} Siswa)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="relative flex-1 min-w-[180px] max-w-xs">
                      <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                        Cari Siswa:
                      </label>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={ekskulSearchQuery}
                          onChange={e => setEkskulSearchQuery(e.target.value)}
                          placeholder="Nama, NISN, atau kelas..."
                          className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveMassalEkskul}
                    className="px-4 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Nilai Ekskul ke Rapor</span>
                  </button>
                </div>

                {/* Club Metadata + Quick Bulk Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    {activeMasterEkskul ? (
                      <>
                        <span>
                          Pembina: <strong className="text-slate-800 dark:text-slate-200">{activeMasterEkskul.pembinaNama}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Jadwal: <strong className="text-slate-800 dark:text-slate-200">{activeMasterEkskul.hariLatihan}, {activeMasterEkskul.jamMulai}–{activeMasterEkskul.jamSelesai}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Masuk Rapor: <strong className="text-teal-600 dark:text-teal-400">{visibleEkskulSiswa.filter(s => ekskulDraftMap[s.id]?.included).length}</strong> / {visibleEkskulSiswa.length} siswa tampil
                        </span>
                      </>
                    ) : (
                      <span>
                        Mode Ekskul Custom — menargetkan <strong className="text-slate-800 dark:text-slate-200">{visibleEkskulSiswa.length}</strong> siswa
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={bulkEkskulPredikat}
                      onChange={e => setBulkEkskulPredikat(e.target.value as 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang')}
                      className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-semibold text-slate-900 dark:text-white cursor-pointer"
                    >
                      {PREDIKAT_EKSKUL_LIST.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const targetName = activeTargetEkskulName || 'Ekstrakurikuler';
                        setEkskulDraftMap(prev => {
                          const next = { ...prev };
                          let affected = 0;
                          visibleEkskulSiswa.forEach(s => {
                            const cur = prev[s.id];
                            if (cur?.included) {
                              next[s.id] = {
                                ...cur,
                                predikat: bulkEkskulPredikat,
                                keterangan: buildDefaultEkskulKeterangan(targetName, bulkEkskulPredikat),
                                keteranganEn: generateEnglishEkskulDesc(targetName, bulkEkskulPredikat),
                              };
                              affected++;
                            }
                          });
                          showToast(
                            affected > 0
                              ? `Predikat "${bulkEkskulPredikat}" & deskripsi diterapkan ke ${affected} peserta aktif.`
                              : 'Centang minimal 1 siswa di kolom Masuk Rapor terlebih dahulu.'
                          );
                          return next;
                        });
                      }}
                      className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-900/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Terapkan ke Peserta Aktif
                    </button>
                    {activeMasterEkskul && (
                      <button
                        type="button"
                        onClick={() => {
                          const memberIds = new Set(activeMasterEkskul.anggotaSiswaIds || []);
                          setEkskulDraftMap(prev => {
                            const next = { ...prev };
                            siswaList.forEach(s => {
                              if (memberIds.has(s.id) && next[s.id]) {
                                next[s.id] = { ...next[s.id], included: true };
                              }
                            });
                            return next;
                          });
                          showToast(`${activeMasterEkskul.anggotaSiswaIds?.length || 0} anggota terdaftar ditandai masuk rapor.`);
                        }}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Tarik Anggota Terdaftar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Table Input Nilai Ekskul */}
              <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase text-[11px]">
                        <th className="py-3 px-3 w-10 text-center">No</th>
                        <th className="py-3 px-3 w-24 text-center">Masuk Rapor</th>
                        <th className="py-3 px-3 w-56">Nama Siswa & Kelas</th>
                        <th className="py-3 px-3 w-40">Predikat</th>
                        <th className="py-3 px-3">Keterangan / Deskripsi Capaian (ID & EN)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {visibleEkskulSiswa.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center space-y-2 text-slate-400">
                            <div>
                              Tidak ada siswa terdaftar pada filter ini untuk ekskul{' '}
                              <span className="font-semibold text-slate-700 dark:text-slate-200">
                                {activeTargetEkskulName || '(Belum dipilih)'}
                              </span>.
                            </div>
                            <div>
                              <button
                                type="button"
                                onClick={() => setEkskulFilterKelas('Semua')}
                                className="px-3 py-1.5 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg cursor-pointer"
                              >
                                Tampilkan Semua Siswa ({siswaList.length}) untuk Menambah Peserta
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        visibleEkskulSiswa.map((s, idx) => {
                          const targetName = activeTargetEkskulName || 'Ekstrakurikuler';
                          const draft = ekskulDraftMap[s.id] || {
                            included: false,
                            predikat: 'Baik' as const,
                            keterangan: buildDefaultEkskulKeterangan(targetName, 'Baik'),
                            keteranganEn: generateEnglishEkskulDesc(targetName, 'Baik'),
                          };
                          const isRegistered = Boolean(activeMasterEkskul?.anggotaSiswaIds?.includes(s.id));

                          return (
                            <tr
                              key={s.id}
                              className={`transition-colors ${
                                draft.included
                                  ? 'hover:bg-teal-50/30 dark:hover:bg-teal-950/15'
                                  : 'opacity-65 bg-slate-50/40 dark:bg-slate-900/30'
                              }`}
                            >
                              <td className="py-3 px-3 text-center font-mono text-slate-400">{idx + 1}</td>
                              <td className="py-3 px-3 text-center">
                                <label className="inline-flex items-center justify-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={draft.included}
                                    onChange={e => {
                                      const checked = e.target.checked;
                                      setEkskulDraftMap(prev => ({
                                        ...prev,
                                        [s.id]: { ...draft, included: checked },
                                      }));
                                    }}
                                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                                  />
                                </label>
                              </td>
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-slate-900 dark:text-white">{s.nama}</span>
                                  {isRegistered && (
                                    <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded">
                                      Anggota
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono">
                                  NISN: {s.nisn} · {s.kelas}
                                </div>
                              </td>
                              <td className="py-3 px-3">
                                <select
                                  disabled={!draft.included}
                                  value={draft.predikat}
                                  onChange={e => {
                                    const nextPred = e.target.value as 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
                                    setEkskulDraftMap(prev => ({
                                      ...prev,
                                      [s.id]: {
                                        ...draft,
                                        predikat: nextPred,
                                        keterangan: buildDefaultEkskulKeterangan(targetName, nextPred),
                                        keteranganEn: generateEnglishEkskulDesc(targetName, nextPred),
                                      },
                                    }));
                                  }}
                                  className={`w-full px-2.5 py-1.5 border rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 ${
                                    draft.predikat === 'Sangat Baik'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                      : draft.predikat === 'Baik'
                                      ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800'
                                      : draft.predikat === 'Cukup'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                                      : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                  }`}
                                >
                                  {PREDIKAT_EKSKUL_LIST.map(p => (
                                    <option key={p} value={p}>{p}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-3 space-y-1.5">
                                <input
                                  type="text"
                                  disabled={!draft.included}
                                  value={draft.keterangan}
                                  onChange={e =>
                                    setEkskulDraftMap(prev => ({
                                      ...prev,
                                      [s.id]: { ...draft, keterangan: e.target.value },
                                    }))
                                  }
                                  placeholder="Keterangan capaian ekstrakurikuler (Bahasa Indonesia)..."
                                  className="w-full py-1.5 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white disabled:opacity-50"
                                />
                                <input
                                  type="text"
                                  disabled={!draft.included}
                                  value={draft.keteranganEn}
                                  onChange={e =>
                                    setEkskulDraftMap(prev => ({
                                      ...prev,
                                      [s.id]: { ...draft, keteranganEn: e.target.value },
                                    }))
                                  }
                                  placeholder="English description (opsional untuk Rapor Bilingual)..."
                                  className="w-full py-1 px-2.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 rounded-lg text-[11px] italic text-slate-600 dark:text-slate-300 disabled:opacity-50"
                                />
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* MODE B: MANUAL PER SISWA */}
          {ekskulInputMode === 'per_siswa' && (
            <div className="space-y-4">
              <div className="p-4 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-end gap-3 flex-wrap">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Filter Kelas:</label>
                    <select
                      value={inputMassalKelas}
                      onChange={e => {
                        const nextKelas = e.target.value;
                        setInputMassalKelas(nextKelas);
                        const firstInClass = siswaList.find(s => isSiswaInKelas(s, nextKelas));
                        if (firstInClass) setManualSiswaId(firstInClass.id);
                      }}
                      className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                    >
                      <option value="Semua">Semua Kelas ({siswaList.length} Siswa)</option>
                      {availableKelasList.map(k => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-[260px]">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pilih Siswa:</label>
                    <select
                      value={manualSiswaId}
                      onChange={e => setManualSiswaId(e.target.value)}
                      className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-semibold cursor-pointer"
                    >
                      {(inputMassalKelas === 'Semua' ? siswaList : siswaInMassalKelas.length > 0 ? siswaInMassalKelas : siswaList).map(s => (
                        <option key={s.id} value={s.id}>
                          {s.nama} ({s.kelas} · NISN {s.nisn})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {manualRaporDraft && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        const memberClubs = ekskulList.filter(ek => ek.anggotaSiswaIds?.includes(manualRaporDraft.siswaId));
                        if (memberClubs.length === 0) {
                          showToast(`${manualRaporDraft.siswaNama} belum terdaftar sebagai anggota di data Ekstrakurikuler.`);
                          return;
                        }
                        const merged = [...manualRaporDraft.nilaiEkskul];
                        let added = 0;
                        memberClubs.forEach(club => {
                          const exists = merged.some(
                            e => e.ekskulId === club.id || e.namaEkskul.trim().toLowerCase() === club.namaEkskul.trim().toLowerCase()
                          );
                          if (!exists) {
                            merged.push({
                              ekskulId: club.id,
                              namaEkskul: club.namaEkskul,
                              namaEkskulEn: translateEkskulName(club.namaEkskul),
                              predikat: 'Baik',
                              keterangan: buildDefaultEkskulKeterangan(club.namaEkskul, 'Baik'),
                              keteranganEn: generateEnglishEkskulDesc(club.namaEkskul, 'Baik'),
                            });
                            added++;
                          }
                        });
                        setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: merged });
                        showToast(
                          added > 0
                            ? `${added} ekstrakurikuler dari keanggotaan siswa berhasil ditambahkan!`
                            : 'Semua ekstrakurikuler terdaftar siswa sudah ada di daftar.'
                        );
                      }}
                      className="px-3 py-2 text-xs font-semibold bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/40 dark:hover:bg-teal-900/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Tarik dari Anggota Ekskul</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openPrintRapor(manualRaporDraft, 'bilingual', 'nilai')}
                      className="px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Preview Rapor</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveManualSiswaDraft}
                      className="px-4 py-2 text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Nilai Ekskul Siswa</span>
                    </button>
                  </div>
                )}
              </div>

              {manualRaporDraft ? (
                <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                  <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Daftar Kegiatan Ekstrakurikuler — {manualRaporDraft.siswaNama} ({manualRaporDraft.nilaiEkskul.length} Kegiatan)
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={newManualEkskulId}
                        onChange={e => setNewManualEkskulId(e.target.value)}
                        className="text-xs px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white cursor-pointer"
                      >
                        {ekskulList.map(ek => (
                          <option key={ek.id} value={ek.id}>
                            {ek.namaEkskul}
                          </option>
                        ))}
                        <option value="__custom__">+ Ekskul Custom...</option>
                      </select>
                      {newManualEkskulId === '__custom__' && (
                        <input
                          type="text"
                          value={newManualEkskulCustom}
                          onChange={e => setNewManualEkskulCustom(e.target.value)}
                          placeholder="Nama ekstrakurikuler..."
                          className="text-xs px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white w-48"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const selectedObj = ekskulList.find(ek => ek.id === newManualEkskulId);
                          const name =
                            newManualEkskulId === '__custom__'
                              ? newManualEkskulCustom.trim() || 'Ekstrakurikuler Pilihan'
                              : selectedObj?.namaEkskul || 'Ekstrakurikuler Pilihan';
                          const newItem: NilaiEkskulRapor = {
                            ekskulId: selectedObj?.id,
                            namaEkskul: name,
                            namaEkskulEn: translateEkskulName(name),
                            predikat: 'Baik',
                            keterangan: buildDefaultEkskulKeterangan(name, 'Baik'),
                            keteranganEn: generateEnglishEkskulDesc(name, 'Baik'),
                          };
                          setManualRaporDraft({
                            ...manualRaporDraft,
                            nilaiEkskul: [...manualRaporDraft.nilaiEkskul, newItem],
                          });
                          setNewManualEkskulCustom('');
                        }}
                        className="px-3 py-1.5 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Ekskul</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase text-[11px]">
                          <th className="py-2.5 px-3 w-10 text-center">No</th>
                          <th className="py-2.5 px-3 w-60">Kegiatan Ekstrakurikuler (ID & EN)</th>
                          <th className="py-2.5 px-3 w-40">Predikat</th>
                          <th className="py-2.5 px-3">Keterangan / Deskripsi Capaian (ID & EN)</th>
                          <th className="py-2.5 px-2 w-12 text-center">Hapus</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {manualRaporDraft.nilaiEkskul.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-slate-400">
                              Belum ada kegiatan ekstrakurikuler pada rapor siswa ini. Tambahkan kegiatan di atas.
                            </td>
                          </tr>
                        ) : (
                          manualRaporDraft.nilaiEkskul.map((ek, idx) => (
                            <tr key={`${ek.ekskulId || ek.namaEkskul}-${idx}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                              <td className="py-3 px-3 text-center font-mono text-slate-400 align-top">{idx + 1}</td>
                              <td className="py-3 px-3 space-y-1.5 align-top">
                                <input
                                  type="text"
                                  value={ek.namaEkskul}
                                  onChange={e => {
                                    const updated = [...manualRaporDraft.nilaiEkskul];
                                    updated[idx] = {
                                      ...ek,
                                      namaEkskul: e.target.value,
                                      namaEkskulEn: translateEkskulName(e.target.value),
                                    };
                                    setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: updated });
                                  }}
                                  className="w-full py-1.5 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-semibold text-slate-900 dark:text-white"
                                />
                                <input
                                  type="text"
                                  value={ek.namaEkskulEn || translateEkskulName(ek.namaEkskul)}
                                  onChange={e => {
                                    const updated = [...manualRaporDraft.nilaiEkskul];
                                    updated[idx] = { ...ek, namaEkskulEn: e.target.value };
                                    setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: updated });
                                  }}
                                  placeholder="English club name..."
                                  className="w-full py-1 px-2.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 rounded-lg text-[11px] italic text-slate-600 dark:text-slate-300"
                                />
                              </td>
                              <td className="py-3 px-3 align-top">
                                <select
                                  value={ek.predikat}
                                  onChange={e => {
                                    const nextPred = e.target.value as 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
                                    const updated = [...manualRaporDraft.nilaiEkskul];
                                    updated[idx] = {
                                      ...ek,
                                      predikat: nextPred,
                                      keterangan: buildDefaultEkskulKeterangan(ek.namaEkskul, nextPred),
                                      keteranganEn: generateEnglishEkskulDesc(ek.namaEkskul, nextPred),
                                    };
                                    setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: updated });
                                  }}
                                  className="w-full py-1.5 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-bold text-slate-900 dark:text-white cursor-pointer"
                                >
                                  {PREDIKAT_EKSKUL_LIST.map(p => (
                                    <option key={p} value={p}>{p}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-3 space-y-1.5 align-top">
                                <input
                                  type="text"
                                  value={ek.keterangan}
                                  onChange={e => {
                                    const updated = [...manualRaporDraft.nilaiEkskul];
                                    updated[idx] = { ...ek, keterangan: e.target.value };
                                    setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: updated });
                                  }}
                                  className="w-full py-1.5 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-200"
                                />
                                <input
                                  type="text"
                                  value={ek.keteranganEn || generateEnglishEkskulDesc(ek.namaEkskul, ek.predikat)}
                                  onChange={e => {
                                    const updated = [...manualRaporDraft.nilaiEkskul];
                                    updated[idx] = { ...ek, keteranganEn: e.target.value };
                                    setManualRaporDraft({ ...manualRaporDraft, nilaiEkskul: updated });
                                  }}
                                  placeholder="English description..."
                                  className="w-full py-1 px-2.5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 rounded-lg text-[11px] italic text-slate-600 dark:text-slate-300"
                                />
                              </td>
                              <td className="py-3 px-2 text-center align-top">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setManualRaporDraft({
                                      ...manualRaporDraft,
                                      nilaiEkskul: manualRaporDraft.nilaiEkskul.filter((_, i) => i !== idx),
                                    })
                                  }
                                  className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                                  title="Hapus Ekstrakurikuler"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-400 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800">
                  Belum ada data siswa yang tersedia.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 3: LEGER NILAI & PERINGKAT KELAS */}
      {subTab === 'leger_nilai' && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-500 uppercase">Pilih Rombel / Kelas:</label>
              <select
                value={inputMassalKelas}
                onChange={e => setInputMassalKelas(e.target.value)}
                className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white font-bold cursor-pointer"
              >
                {availableKelasList.map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setShowLegerPrintModal(true)}
              className="px-4 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Rekap Leger Nilai</span>
            </button>
          </div>

          {/* Leger Table */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[11px]">
                    <th className="py-3 px-3 text-center w-10">Rank</th>
                    <th className="py-3 px-3 w-48">Nama Siswa</th>
                    <th className="py-3 px-2 text-center">NISN</th>
                    {mapelList.map(m => (
                      <th key={m.id} className="py-3 px-2 text-center" title={m.namaMapel}>
                        {m.namaMapel.length > 8 ? `${m.namaMapel.substring(0, 6)}..` : m.namaMapel}
                      </th>
                    ))}
                    <th className="py-3 px-3 text-center bg-blue-50/50 dark:bg-blue-950/20 font-bold">Total</th>
                    <th className="py-3 px-3 text-center bg-emerald-50/50 dark:bg-emerald-950/20 font-bold">Rata-Rata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {legerData.length === 0 ? (
                    <tr>
                      <td colSpan={mapelList.length + 5} className="py-12 text-center text-slate-400">
                        Tidak ada data siswa untuk kelas {inputMassalKelas}.
                      </td>
                    </tr>
                  ) : (
                    legerData.map((item) => (
                      <tr key={item.siswa.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        <td className="py-3 px-3 text-center font-bold">
                          {item.ranking <= 3 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-400 text-amber-950 font-bold text-xs shadow-sm">
                              {item.ranking}
                            </span>
                          ) : (
                            <span className="font-mono text-slate-500">{item.ranking}</span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                          {item.siswa.nama}
                        </td>
                        <td className="py-3 px-2 text-center font-mono text-[11px] text-slate-400">
                          {item.siswa.nisn}
                        </td>
                        {mapelList.map(m => {
                          const mapelItem = item.rapor.nilaiMapel.find(nm => nm.namaMapel === m.namaMapel);
                          const score = mapelItem?.nilaiAkhir ?? '-';
                          return (
                            <td key={m.id} className="py-3 px-2 text-center font-mono text-slate-700 dark:text-slate-300">
                              {score}
                            </td>
                          );
                        })}
                        <td className="py-3 px-3 text-center font-mono font-bold text-blue-700 dark:text-blue-400 bg-blue-50/30 dark:bg-blue-950/10">
                          {item.totalNilai}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/10">
                          {item.rataRata}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: PENGATURAN & TITIMANGSA RAPOR */}
      {subTab === 'pengaturan_rapor' && currentRole !== 'guru' && currentRole !== 'siswa' && currentRole !== 'kepsek' && (
        <div className="bg-white dark:bg-slate-900/60 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-2xl space-y-5">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Format & Titimangsa Buku Rapor</h3>
            <p className="text-xs text-slate-500">Konfigurasi tanggal penerbitan, kepala sekolah, dan tanda tangan resmi pada lembar cetak rapor.</p>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Semester Aktif:</label>
                <select
                  value={selectedSemester}
                  onChange={e => setSelectedSemester(e.target.value as any)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 font-semibold text-slate-900 dark:text-white"
                >
                  <option value="Ganjil">Semester Ganjil (1)</option>
                  <option value="Genap">Semester Genap (2)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Tahun Ajaran:</label>
                <input
                  type="text"
                  value={selectedTahunAjaran}
                  onChange={e => setSelectedTahunAjaran(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Tanggal Titimangsa Rapor:</label>
                <input
                  type="date"
                  value={tanggalTitimangsa}
                  onChange={e => setTanggalTitimangsa(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Tempat Penerbitan:</label>
                <input
                  type="text"
                  value={tempatTitimangsa}
                  onChange={e => setTempatTitimangsa(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white font-semibold"
                  placeholder="cth: Jakarta Selatan"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tampilkanRanking}
                  onChange={e => setTampilkanRanking(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-0 cursor-pointer"
                />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Tampilkan Ranking Kelas pada Lembar Catatan Rapor Siswa
                </span>
              </label>
              <p className="text-[11px] text-slate-400 mt-1 pl-6">
                Sesuai panduan Kurikulum Merdeka, peringkat siswa umumnya ditampilkan pada Leger Guru, namun Anda dapat mengaktifkannya jika diperlukan sekolah.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  showToast('Pengaturan format & titimangsa rapor berhasil disimpan!');
                }}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                Simpan Pengaturan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: RAPOR TAHFIDZ AL-QUR'AN */}
      {subTab === 'rapor_tahfidz' && (
        <RaporTahfidzView
          raporTahfidzList={tahfidzList}
          setRaporTahfidzList={setTahfidzList}
          siswaList={siswaList}
          guruList={guruList}
          schoolSettings={schoolSettings}
          currentRole={currentRole}
          userEmail={userEmail}
          loginUsername={loginUsername}
          theme={theme}
        />
      )}

      {/* SUBTAB 6: PENGOLAHAN NILAI SEMESTER 1 - 6 (KELAS 7 - 9) */}
      {subTab === 'pengolahan_semester' && currentRole !== 'guru_quran' && (
        <PengolahanNilaiSemesterView
          siswaList={siswaList}
          guruList={guruList}
          rombelList={rombelList}
          mapelList={mapelList}
          raporList={raporList}
          hasilUjianList={hasilUjianList}
          schoolSettings={schoolSettings}
          currentRole={currentRole}
          activeSiswaLogin={activeSiswaLogin}
          nilaiSemesterList={nilaiSemesterData}
          setNilaiSemesterList={setNilaiSemesterData}
          showToast={showToast}
          theme={theme}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: PREVIEW & CETAK RAPOR RESMI / BILINGUAL (A4 STANDAR)             */}
      {/* ========================================================================= */}
      {activePrintRapor && (() => {
        const isBi = modalLanguageMode === 'bilingual';
        const isEn = modalLanguageMode === 'en';
        const isId = modalLanguageMode === 'id';
        const showId = !isEn;
        const showEn = !isId;

        const avgScoreNum = Number(
          (
            activePrintRapor.nilaiMapel.reduce((sum, m) => sum + m.nilaiAkhir, 0) /
            (activePrintRapor.nilaiMapel.length || 1)
          ).toFixed(1)
        );
        const semObj = translateSemester(activePrintRapor.semester);
        const promoObj = translatePromotionStatus(activePrintRapor.statusKenaikan);
        const tglRaporObj = formatTanggalBilingual(activePrintRapor.tanggalRapor);
        const tglLahirObj = formatTanggalBilingual(activeSiswaObj?.tanggalLahir || '2012-10-23');
        const tglDiterimaObj = formatTanggalBilingual(activeSiswaObj?.diterimaTanggal || '01 Juli 2025');
        const genderObj = translateGender(activeSiswaObj?.jenisKelamin);
        const enReligion = translateReligion(activeSiswaObj?.agama || 'Islam');
        const enFamilyStatus = translateFamilyStatus(activeSiswaObj?.statusKeluarga || 'Anak Kandung');
        const enJobAyah = translateOccupation(activeSiswaObj?.pekerjaanAyah || 'Karyawan Swasta');
        const enJobIbu = translateOccupation(activeSiswaObj?.pekerjaanIbu || 'Wiraswasta');
        const enJobWali = translateOccupation(activeSiswaObj?.pekerjaanWali || '-');

        const biText = (idStr: string, enStr: string, enItalic = true) => {
          if (isId) return <>{idStr}</>;
          if (isEn) return <>{enStr}</>;
          return (
            <span>
              <span>{idStr}</span>
              <span className={`block text-[9px] text-slate-600 font-normal leading-tight ${enItalic ? 'italic' : ''}`}>
                {enStr}
              </span>
            </span>
          );
        };

        const biInline = (idStr: string, enStr: string) => {
          if (isId) return idStr;
          if (isEn) return enStr;
          return `${idStr} / ${enStr}`;
        };

        return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[150] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-5xl w-full p-4 sm:p-6 shadow-2xl space-y-5 my-6 max-h-[92vh] overflow-y-auto border border-slate-200">
            
            {/* Header Actions & Booklet Navigator */}
            <div className="border-b border-slate-200 pb-4 space-y-3 no-print">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-bold text-sky-700 uppercase">
                      {isBi ? 'Buku Rapor Bilingual (ID / EN)' : isEn ? 'English Academic Report Card' : 'Buku Rapor Lengkap Resmi'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">
                      NPSN: {schoolSettings?.npsn || '70048660'}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-lg text-slate-900 mt-1">
                    {activePrintRapor.siswaNama}
                  </h3>
                  <p className="text-xs text-slate-500">
                    NISN: <span className="font-mono font-semibold">{activePrintRapor.nisn}</span> · NIS: <span className="font-mono font-semibold">{activePrintRapor.nis}</span> · Kelas: <span className="font-bold">{activePrintRapor.kelas}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Language Switcher inside Print Modal */}
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                    {[
                      { id: 'id' as RaporLanguageMode, label: 'Indonesia' },
                      { id: 'bilingual' as RaporLanguageMode, label: 'Bilingual (ID/EN)' },
                      { id: 'en' as RaporLanguageMode, label: 'English' },
                    ].map(lang => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => setModalLanguageMode(lang.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          modalLanguageMode === lang.id
                            ? 'bg-white text-sky-700 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>

                  {/* Cetak Semua Halaman */}
                  <button
                    onClick={() => handleExecutePrintRapor(false)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 cursor-pointer transition-all whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4" /> {isEn ? 'Print Full Report Card' : 'Cetak Buku Rapor Lengkap'}
                  </button>

                  {/* Cetak Halaman Aktif */}
                  {modalBookletTab !== 'semua' && (
                    <button
                      onClick={() => handleExecutePrintRapor(true)}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-300 cursor-pointer transition-all whitespace-nowrap"
                    >
                      <Download className="w-4 h-4 text-slate-600" /> {isEn ? 'Print This Page' : 'Cetak Halaman Ini'}
                    </button>
                  )}

                  <button
                    onClick={() => setActivePrintRapor(null)}
                    className="p-2 hover:bg-slate-100 text-slate-500 rounded-xl cursor-pointer"
                    title="Tutup"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Navigation Page Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pt-2 pb-1 text-xs">
                {[
                  { id: 'semua', label: isEn ? 'Full Booklet (All Pages)' : isBi ? 'Semua Halaman (All Pages)' : 'Buku Lengkap (Semua Halaman)' },
                  { id: 'cover', label: isEn ? '1. Cover' : '1. Cover / Sampul' },
                  { id: 'sekolah', label: isEn ? '2. School Identity' : isBi ? '2. Identitas Sekolah / School' : '2. Identitas Sekolah' },
                  { id: 'siswa', label: isEn ? '3. Student Identity' : isBi ? '3. Identitas Siswa / Student' : '3. Identitas Siswa' },
                  { id: 'nilai', label: isEn ? '4. Academic Report' : isBi ? '4. Nilai Akademik / Grades' : '4. Capaian Nilai Belajar' }
                ].map(p => (
                  <button
                    key={p.id}
                    onClick={() => setModalBookletTab(p.id as any)}
                    className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      modalBookletTab === p.id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Printable Paper Area (Container for all pages) */}
            <div ref={printContainerRef} className="bg-white p-4 sm:p-6 border border-slate-300 rounded-xl text-black font-sans leading-relaxed text-xs shadow-inner">
              
              {/* ========================================================= */}
              {/* HALAMAN 1: COVER / SAMPUL RAPOR */}
              {/* ========================================================= */}
              {(modalBookletTab === 'semua' || modalBookletTab === 'cover') && (
                <div data-booklet-page="cover" className="a4-sheet bg-white p-8 flex flex-col items-center justify-between min-h-[255mm] text-center">
                  
                  {/* Bagian Atas: Lambang Kota Depok & Judul SMP */}
                  <div className="flex flex-col items-center w-full pt-4">
                    <KotaDepokLogo className="w-28 sm:w-32 h-auto mb-5" />

                    {showId && (
                      <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-black font-sans mb-0.5">
                        LAPORAN HASIL BELAJAR PESERTA DIDIK
                      </h1>
                    )}
                    {showEn && (
                      <div className={`${isEn ? 'text-xl sm:text-2xl font-black uppercase tracking-wider text-black mb-1' : 'text-sm sm:text-base font-bold uppercase tracking-wider text-slate-700 italic mb-2'}`}>
                        STUDENT ACADEMIC PROGRESS REPORT
                      </div>
                    )}

                    <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-black font-sans mt-1">
                      {showId ? 'SEKOLAH MENENGAH PERTAMA ( SMP )' : 'JUNIOR HIGH SCHOOL ( SMP )'}
                    </h2>
                    {isBi && (
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-700 italic">
                        JUNIOR HIGH SCHOOL
                      </div>
                    )}
                  </div>

                  {/* Bagian Tengah: Logo Sekolah & Kotak Nama Siswa */}
                  <div className="flex flex-col items-center w-full my-6">
                    {schoolSettings?.logoUrl &&
                    !schoolSettings.logoUrl.includes('SMP ISLAM MODERN') &&
                    !schoolSettings.logoUrl.includes('images.unsplash.com') ? (
                      <img
                        src={schoolSettings.logoUrl}
                        alt={schoolSettings.namaSekolah || 'Logo Sekolah'}
                        className="w-32 sm:w-36 h-32 sm:h-36 object-contain mb-8"
                      />
                    ) : (
                      <AlFakhirLogo className="w-32 sm:w-36 h-auto mb-8" />
                    )}

                    <div className="w-full max-w-[480px] space-y-5">
                      <div>
                        <div className="text-xs font-bold text-black uppercase tracking-wide mb-1.5">
                          {biInline('Nama Peserta Didik', "Student's Full Name")}
                        </div>
                        <div className="border-2 border-black py-2.5 px-6 font-black text-sm sm:text-base tracking-wider uppercase text-black bg-white">
                          {activePrintRapor.siswaNama}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-bold text-black uppercase tracking-wide mb-1.5">
                          {biInline('NISN / NIS', 'National Student ID (NISN) / School ID')}
                        </div>
                        <div className="border-2 border-black py-2 px-6 font-bold text-sm tracking-widest text-black font-mono bg-white">
                          {activePrintRapor.nisn} / {activePrintRapor.nis}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bagian Bawah: Kementerian Pendidikan */}
                  <div className="w-full pb-6 text-center">
                    {showId && (
                      <>
                        <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-black font-sans">
                          KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH
                        </div>
                        <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-black font-sans mt-0.5">
                          REPUBLIK INDONESIA
                        </div>
                      </>
                    )}
                    {showEn && (
                      <div className={`${isEn ? 'text-sm sm:text-base font-extrabold uppercase tracking-wider text-black' : 'text-[11px] font-semibold uppercase tracking-wider text-slate-700 italic mt-1'}`}>
                        MINISTRY OF PRIMARY AND SECONDARY EDUCATION · REPUBLIC OF INDONESIA
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* Page Divider for Preview */}
              {modalBookletTab === 'semua' && (
                <div className="no-print my-8 border-t-2 border-dashed border-slate-300 relative text-center">
                  <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider relative -top-3">
                    {biInline('Batas Halaman 1 (Cover) & Halaman 2', 'Page Break 1 & 2')}
                  </span>
                </div>
              )}

              {/* ========================================================= */}
              {/* HALAMAN 2: IDENTITAS SATUAN PENDIDIKAN (SEKOLAH) */}
              {/* ========================================================= */}
              {(modalBookletTab === 'semua' || modalBookletTab === 'sekolah') && (
                <div data-booklet-page="sekolah" className="a4-sheet bg-white p-8 flex flex-col justify-between min-h-[255mm]">
                  
                  {/* Header */}
                  <div className="text-center pt-6 mb-10">
                    <h1 className="text-lg font-black uppercase tracking-wider text-black font-sans">
                      {biInline('IDENTITAS SATUAN PENDIDIKAN', 'SCHOOL IDENTITY')}
                    </h1>
                    <h2 className="text-base font-bold uppercase text-black font-sans tracking-wide mt-1">
                      {biInline('SEKOLAH MENENGAH PERTAMA (SMP)', 'JUNIOR HIGH SCHOOL')}
                    </h2>
                  </div>

                  {/* Tabel Data Identitas Sekolah */}
                  <div className="max-w-[620px] mx-auto w-full text-xs font-sans text-black leading-relaxed space-y-3.5 my-auto">
                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">{biText('Nama Sekolah', 'School Name')}</span>
                      <span className="font-bold">: {schoolSettings?.namaSekolah || 'SMP ISLAM MODERN AL FAKHIR'}</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">{biText('NPSN', 'National School ID (NPSN)')}</span>
                      <span className="font-mono font-bold">: {schoolSettings?.npsn || '70048660'}</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">{biText('NIS / NSS / NDS', 'School Registration Number')}</span>
                      <span>: -</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">{biText('Alamat Sekolah', 'School Address')}</span>
                      <span>: {schoolSettings?.alamat || 'Kp. Kekupu RT. 003 RW. 006'}</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">{biText('Kelurahan / Desa', 'Village / Sub-District')}</span>
                      <span>: {schoolSettings?.kelurahan || 'Pasir Putih'}</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">{biText('Kecamatan', 'District')}</span>
                      <span>: {schoolSettings?.kecamatan || 'Kec. Sawangan'}</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">{biText('Kota / Kabupaten', 'City / Regency')}</span>
                      <span>: {schoolSettings?.kotaKabupaten || 'Kota Depok'}</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">{biText('Provinsi', 'Province')}</span>
                      <span>: {schoolSettings?.provinsi || 'Prov. Jawa Barat'}</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">Website</span>
                      <span>: {schoolSettings?.website || 'http://www.smpialfakhir.sch.id/'}</span>
                    </div>

                    <div className="flex items-start">
                      <span className="w-56 font-bold shrink-0">E-mail</span>
                      <span>: {schoolSettings?.email || 'smpialfakhir@gmail.com'}</span>
                    </div>
                  </div>

                  <div className="pb-8"></div>
                </div>
              )}

              {/* Page Divider for Preview */}
              {modalBookletTab === 'semua' && (
                <div className="no-print my-8 border-t-2 border-dashed border-slate-300 relative text-center">
                  <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider relative -top-3">
                    {biInline('Batas Halaman 2 (Identitas Sekolah) & Halaman 3', 'Page Break 2 & 3')}
                  </span>
                </div>
              )}

              {/* ========================================================= */}
              {/* HALAMAN 3: IDENTITAS PESERTA DIDIK (17 BUTIR LENGKAP) */}
              {/* ========================================================= */}
              {(modalBookletTab === 'semua' || modalBookletTab === 'siswa') && (
                <div data-booklet-page="siswa" className="a4-sheet bg-white p-8 flex flex-col justify-between min-h-[255mm]">
                  
                  <div>
                    {/* Header Judul */}
                    <div className="text-center mb-5">
                      <h2 className="text-sm font-black uppercase tracking-wider text-black font-sans">
                        {biInline('IDENTITAS PESERTA DIDIK', 'STUDENT IDENTITY')}
                      </h2>
                    </div>

                    {/* Daftar 17 Poin Data Lengkap Peserta Didik */}
                    <div className="space-y-1.5 text-[10.5px] text-black font-sans leading-snug">
                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">1.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Nama Lengkap Peserta Didik', "Student's Full Name")}</span>
                        <span className="font-bold">: {activePrintRapor.siswaNama}</span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">2.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Nomor Induk / NISN', 'Student ID / National ID (NISN)')}</span>
                        <span className="font-mono">: {activePrintRapor.nis} / {activePrintRapor.nisn}</span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">3.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Tempat, Tanggal Lahir', 'Place & Date of Birth')}</span>
                        <span>
                          : {activeSiswaObj?.tempatLahir || 'JAKARTA'}, {isId ? tglLahirObj.id : isEn ? tglLahirObj.en : `${tglLahirObj.id} (${tglLahirObj.en})`}
                        </span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">4.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Jenis Kelamin', 'Gender')}</span>
                        <span>: {isId ? genderObj.id : isEn ? genderObj.en : `${genderObj.id} / ${genderObj.en}`}</span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">5.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Agama', 'Religion')}</span>
                        <span>: {isEn ? enReligion : activeSiswaObj?.agama || 'Islam'}</span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">6.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Status dalam Keluarga', 'Status in Family')}</span>
                        <span>
                          : {isId ? (activeSiswaObj?.statusKeluarga || 'Anak Kandung') : isEn ? enFamilyStatus : `${activeSiswaObj?.statusKeluarga || 'Anak Kandung'} / ${enFamilyStatus}`}
                        </span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">7.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Anak ke', 'Child Order')}</span>
                        <span>: {activeSiswaObj?.anakKe || 1}</span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">8.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Alamat Peserta Didik', 'Student Address')}</span>
                        <span className="flex-1">: {activeSiswaObj?.alamat || 'Jl. Raya Pasir Putih Perum Bumi Agung Residence Blok B No. 2, Sawangan, Depok'}</span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">9.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Nomor Telepon Rumah', 'Home Phone Number')}</span>
                        <span>: {activeSiswaObj?.teleponRumah || activeSiswaObj?.teleponWali || '082129152188'}</span>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">10.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Sekolah Asal', 'Previous School')}</span>
                        <span>: {activeSiswaObj?.asalSekolah || 'SD INSAN NURUL FIKRI'}</span>
                      </div>

                      <div className="flex flex-col">
                        <div className="flex items-start">
                          <span className="w-6 font-semibold shrink-0">11.</span>
                          <span className="w-64 font-semibold shrink-0">{biText('Diterima di sekolah ini', 'Admitted to this School')}</span>
                          <span>:</span>
                        </div>
                        <div className="pl-6 space-y-1 mt-0.5">
                          <div className="flex items-start">
                            <span className="w-64 pl-4 text-slate-800 shrink-0">{biInline('Di kelas', 'In Grade / Class')}</span>
                            <span>: {activeSiswaObj?.diterimaDiKelas || activePrintRapor.kelas.split(' - ')[0] || 'VII'}</span>
                          </div>
                          <div className="flex items-start">
                            <span className="w-64 pl-4 text-slate-800 shrink-0">{biInline('Pada tanggal', 'Admission Date')}</span>
                            <span>: {isId ? tglDiterimaObj.id : isEn ? tglDiterimaObj.en : `${tglDiterimaObj.id} (${tglDiterimaObj.en})`}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <div className="flex items-start">
                          <span className="w-6 font-semibold shrink-0">12.</span>
                          <span className="w-64 font-semibold shrink-0">{biText('Nama Orang Tua', "Parents' Names")}</span>
                          <span>:</span>
                        </div>
                        <div className="pl-6 space-y-1 mt-0.5">
                          <div className="flex items-start">
                            <span className="w-64 pl-4 text-slate-800 shrink-0">{biInline('a. Ayah', 'a. Father')}</span>
                            <span className="font-semibold">: {activeSiswaObj?.namaAyah || 'HADI MULYONO'}</span>
                          </div>
                          <div className="flex items-start">
                            <span className="w-64 pl-4 text-slate-800 shrink-0">{biInline('b. Ibu', 'b. Mother')}</span>
                            <span className="font-semibold">: {activeSiswaObj?.namaIbu || 'USWATUN KHASANAH'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <div className="flex items-start">
                          <span className="w-6 font-semibold shrink-0">13.</span>
                          <span className="w-64 font-semibold shrink-0">{biText('Alamat Orang Tua', "Parents' Address")}</span>
                          <span className="flex-1">: {activeSiswaObj?.alamat || 'Jl. Raya Pasir Putih Perum Bumi Agung Residence Blok B No. 2, Sawangan, Depok'}</span>
                        </div>
                        <div className="pl-6 mt-0.5">
                          <div className="flex items-start">
                            <span className="w-64 pl-4 text-slate-800 shrink-0">{biInline('Nomor Telepon Rumah', 'Phone Number')}</span>
                            <span>: {activeSiswaObj?.teleponRumah || activeSiswaObj?.teleponWali || '082129152188'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <div className="flex items-start">
                          <span className="w-6 font-semibold shrink-0">14.</span>
                          <span className="w-64 font-semibold shrink-0">{biText('Pekerjaan Orang Tua', "Parents' Occupations")}</span>
                          <span>:</span>
                        </div>
                        <div className="pl-6 space-y-1 mt-0.5">
                          <div className="flex items-start">
                            <span className="w-64 pl-4 text-slate-800 shrink-0">{biInline('a. Ayah', 'a. Father')}</span>
                            <span>: {isId ? (activeSiswaObj?.pekerjaanAyah || 'Karyawan Swasta') : isEn ? enJobAyah : `${activeSiswaObj?.pekerjaanAyah || 'Karyawan Swasta'} (${enJobAyah})`}</span>
                          </div>
                          <div className="flex items-start">
                            <span className="w-64 pl-4 text-slate-800 shrink-0">{biInline('b. Ibu', 'b. Mother')}</span>
                            <span>: {isId ? (activeSiswaObj?.pekerjaanIbu || 'Wiraswasta') : isEn ? enJobIbu : `${activeSiswaObj?.pekerjaanIbu || 'Wiraswasta'} (${enJobIbu})`}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">15.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Nama Wali Siswa', 'Legal Guardian Name')}</span>
                        <span>: {activeSiswaObj?.namaWali && activeSiswaObj?.namaWali !== activeSiswaObj?.namaAyah ? activeSiswaObj.namaWali : '-'}</span>
                      </div>

                      <div className="flex flex-col">
                        <div className="flex items-start">
                          <span className="w-6 font-semibold shrink-0">16.</span>
                          <span className="w-64 font-semibold shrink-0">{biText('Alamat Wali Peserta Didik', 'Guardian Address')}</span>
                          <span>: {activeSiswaObj?.alamatWali || '-'}</span>
                        </div>
                        <div className="pl-6 mt-0.5">
                          <div className="flex items-start">
                            <span className="w-64 pl-4 text-slate-800 shrink-0">{biInline('Nomor Telepon Rumah', 'Phone Number')}</span>
                            <span>: {activeSiswaObj?.teleponWali && activeSiswaObj?.namaWali !== activeSiswaObj?.namaAyah ? activeSiswaObj.teleponWali : '-'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start">
                        <span className="w-6 font-semibold shrink-0">17.</span>
                        <span className="w-64 font-semibold shrink-0">{biText('Pekerjaan Wali Peserta Didik', 'Guardian Occupation')}</span>
                        <span>: {isId ? (activeSiswaObj?.pekerjaanWali || '-') : enJobWali}</span>
                      </div>
                    </div>
                  </div>

                  {/* Foto 3x4 & Tanda Tangan Kepala Sekolah */}
                  <div className="grid grid-cols-2 items-end pt-5 mt-5">
                    {/* Kotak Pas Foto 3x4 */}
                    <div className="flex justify-center">
                      <div className="w-24 h-32 border border-slate-700 flex flex-col items-center justify-center text-[10px] text-slate-500 bg-slate-50 relative overflow-hidden">
                        {activeSiswaObj?.fotoUrl ? (
                          <img 
                            src={activeSiswaObj.fotoUrl} 
                            alt="Foto Siswa" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-2">
                            <div className="w-8 h-8 rounded-full bg-slate-300 mx-auto mb-1"></div>
                            <span>{biInline('Pas Foto', 'Photo')}<br/>3 x 4</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tanda Tangan Kepala Sekolah */}
                    <div className="text-left pl-8 text-xs font-sans">
                      <div>
                        {schoolSettings?.kotaKabupaten || 'Kota Depok'}, {isId ? tglDiterimaObj.id : isEn ? tglDiterimaObj.en : `${tglDiterimaObj.id} / ${tglDiterimaObj.en}`}
                      </div>
                      <div className="font-semibold">{biInline('Kepala Sekolah', 'School Principal')}</div>
                      <div className="h-14"></div>
                      <div className="font-bold underline">{schoolSettings?.kepalaSekolah || 'Nurhidayati'}</div>
                      <div className="text-[11px] text-slate-700">NIP. {schoolSettings?.nipKepalaSekolah !== '-' ? schoolSettings?.nipKepalaSekolah : ''}</div>
                    </div>
                  </div>

                </div>
              )}

              {/* Page Divider for Preview */}
              {modalBookletTab === 'semua' && (
                <div className="no-print my-8 border-t-2 border-dashed border-slate-300 relative text-center">
                  <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider relative -top-3">
                    {biInline('Batas Halaman 3 (Identitas Siswa) & Halaman 4 (Nilai Belajar)', 'Page Break 3 & 4')}
                  </span>
                </div>
              )}

              {/* ========================================================= */}
              {/* HALAMAN 4: LAPORAN CAPAIAN HASIL BELAJAR (NILAI AKADEMIK) */}
              {/* ========================================================= */}
              {(modalBookletTab === 'semua' || modalBookletTab === 'nilai') && (
                <div data-booklet-page="nilai" className="a4-sheet bg-white p-5 flex flex-col justify-between min-h-[255mm]">
                  
                  <div>
                    {/* Kop Surat Sekolah */}
                    <div className="flex items-center gap-4 border-b-2 border-black pb-2.5 mb-3">
                      <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                        {schoolSettings?.logoUrl &&
                        !schoolSettings.logoUrl.includes('SMP ISLAM MODERN') &&
                        !schoolSettings.logoUrl.includes('images.unsplash.com') ? (
                          <img
                            src={schoolSettings.logoUrl}
                            alt={schoolSettings.namaSekolah || 'Logo Sekolah'}
                            className="w-16 h-16 object-contain"
                          />
                        ) : (
                          <AlFakhirLogo className="w-16 h-auto" />
                        )}
                      </div>
                      <div className="flex-1 text-center">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-black">
                          {biInline('YAYASAN PENDIDIKAN ISLAM MODERN AL FAKHÍR', 'AL-FAKHIR ISLAMIC MODERN EDUCATION FOUNDATION')}
                        </div>
                        <h1 className="text-lg font-black uppercase text-black tracking-tight font-sans">
                          {schoolSettings?.namaSekolah || 'SMP ISLAM MODERN AL FAKHIR'}
                        </h1>
                        <div className="text-[10px] text-black font-sans leading-tight">
                          {schoolSettings?.alamat || 'Kp. Kekupu RT. 003 RW. 006, Pasir Putih'}, {schoolSettings?.kotaKabupaten || 'Kota Depok'}, {schoolSettings?.provinsi || 'Prov. Jawa Barat'}
                        </div>
                        <div className="text-[9px] text-black font-sans mt-0.5">
                          NPSN: {schoolSettings?.npsn || '70048660'} · {biInline('Akreditasi', 'Accredited')}: {schoolSettings?.akreditasi || 'A (Unggul)'} · Email: {schoolSettings?.email || 'smpialfakhir@gmail.com'}
                        </div>
                      </div>
                    </div>

                    {/* Judul Rapor */}
                    <div className="text-center mb-3 font-sans">
                      {showId && (
                        <h2 className="text-sm font-extrabold uppercase tracking-wide underline">
                          LAPORAN HASIL BELAJAR (RAPOR PESERTA DIDIK)
                        </h2>
                      )}
                      {showEn && (
                        <div className={`${isEn ? 'text-sm font-extrabold uppercase tracking-wide underline' : 'text-[11px] font-bold uppercase tracking-wider text-slate-700 italic mt-0.5'}`}>
                          ACADEMIC PROGRESS REPORT (BILINGUAL TRANSCRIPT)
                        </div>
                      )}
                      <div className="text-[10px] font-semibold text-black mt-0.5">
                        {biInline(`KURIKULUM MERDEKA · ${activePrintRapor.fase.toUpperCase()}`, `NATIONAL MERDEKA CURRICULUM · ${activePrintRapor.fase.toUpperCase().replace('FASE', 'PHASE')}`)}
                      </div>
                    </div>

                    {/* Data Identitas Peserta Didik */}
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[10.5px] mb-3 bg-slate-50 p-2.5 rounded border border-slate-300 font-sans">
                      <div className="flex">
                        <span className="w-40 font-semibold shrink-0">{biInline('Nama Siswa', 'Student Name')}</span>
                        <span className="font-bold">: {activePrintRapor.siswaNama}</span>
                      </div>
                      <div className="flex">
                        <span className="w-36 font-semibold shrink-0">{biInline('Kelas / Rombel', 'Class / Grade')}</span>
                        <span className="font-bold">: {activePrintRapor.kelas}</span>
                      </div>
                      <div className="flex">
                        <span className="w-40 font-semibold shrink-0">{biInline('NISN / NIS', 'NISN / Student ID')}</span>
                        <span className="font-mono">: {activePrintRapor.nisn} / {activePrintRapor.nis}</span>
                      </div>
                      <div className="flex">
                        <span className="w-36 font-semibold shrink-0">{biInline('Semester', 'Semester')}</span>
                        <span>: {isId ? semObj.id : isEn ? semObj.en : `${semObj.id} / ${semObj.en}`}</span>
                      </div>
                      <div className="flex">
                        <span className="w-40 font-semibold shrink-0">{biInline('Nama Sekolah', 'School')}</span>
                        <span>: {schoolSettings?.namaSekolah || 'SMP ISLAM MODERN AL FAKHIR'}</span>
                      </div>
                      <div className="flex">
                        <span className="w-36 font-semibold shrink-0">{biInline('Tahun Ajaran', 'Academic Year')}</span>
                        <span>: {activePrintRapor.tahunAjaran}</span>
                      </div>
                    </div>

                    {/* Tabel A: Nilai Akademik & Capaian Pembelajaran */}
                    <div className="mb-3">
                      <h3 className="font-sans font-bold text-[10.5px] text-black uppercase mb-1">
                        {biInline('A. NILAI AKADEMIK & CAPAIAN KOMPETENSI', 'A. ACADEMIC ACHIEVEMENT & COMPETENCY DESCRIPTION')}
                      </h3>
                      <table className="w-full text-left border-collapse border border-black text-[9.5px] font-sans">
                        <thead>
                          <tr className="bg-slate-100 font-bold text-center">
                            <th className="border border-black p-1.5 w-7">No</th>
                            <th className="border border-black p-1.5 w-44 text-left">{biInline('Mata Pelajaran', 'Subject')}</th>
                            <th className="border border-black p-1.5 w-14">{biInline('Nilai Akhir', 'Score')}</th>
                            <th className="border border-black p-1.5 w-14">{biInline('Predikat', 'Grade')}</th>
                            <th className="border border-black p-1.5 text-left">{biInline('Capaian Kompetensi', 'Competency Achievement')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activePrintRapor.nilaiMapel.map((m, i) => {
                            const enSubject = translateSubjectName(m.namaMapel, m.namaMapelEn);
                            const enComp = generateEnglishCompetency(m.namaMapel, m.predikat, m.nilaiAkhir, m.capaianKompetensiEn);
                            const predLabel = translatePredicate(m.predikat);

                            return (
                              <tr key={m.mapelId}>
                                <td className="border border-black p-1.5 text-center font-mono tabular-nums align-top">{i + 1}</td>
                                <td className="border border-black p-1.5 align-top">
                                  {showId && <div className="font-semibold text-black">{m.namaMapel}</div>}
                                  {showEn && (
                                    <div className={`${isEn ? 'font-semibold text-black' : 'text-[8.5px] italic text-slate-600 mt-0.5'}`}>
                                      {enSubject}
                                    </div>
                                  )}
                                </td>
                                <td className="border border-black p-1.5 text-center font-mono tabular-nums font-bold align-top">
                                  {m.nilaiAkhir}
                                </td>
                                <td className="border border-black p-1.5 text-center align-top">
                                  <div className="font-bold">{m.predikat}</div>
                                  {showEn && (
                                    <div className="text-[8px] text-slate-600 italic leading-tight">
                                      {predLabel.en}
                                    </div>
                                  )}
                                </td>
                                <td className="border border-black p-1.5 leading-snug align-top">
                                  {showId && <div>{m.capaianKompetensi}</div>}
                                  {showEn && (
                                    <div className={`${isEn ? 'text-black' : 'text-[8.5px] italic text-slate-700 mt-0.5 border-t border-slate-200 pt-0.5'}`}>
                                      {enComp}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                          <tr className="bg-slate-50 font-bold">
                            <td colSpan={2} className="border border-black p-1.5 text-center uppercase">
                              {biInline('Rata-Rata Nilai', 'Average Score')}
                            </td>
                            <td className="border border-black p-1.5 text-center font-mono tabular-nums font-extrabold">
                              {avgScoreNum.toFixed(1)}
                            </td>
                            <td colSpan={2} className="border border-black p-1.5 text-black font-normal">
                              {biInline('Rata-rata seluruh perolehan mata pelajaran', 'Overall cumulative average across all subjects')}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Grid: Tabel B (Ekstrakurikuler) & Tabel C (Presensi) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3 font-sans text-[9.5px]">
                      <div>
                        <h3 className="font-bold text-[10.5px] text-black uppercase mb-1">
                          {biInline('B. KEGIATAN EKSTRAKURIKULER', 'B. EXTRACURRICULAR ACTIVITIES')}
                        </h3>
                        <table className="w-full border-collapse border border-black">
                          <thead>
                            <tr className="bg-slate-100 font-bold text-center">
                              <th className="border border-black p-1 w-7">No</th>
                              <th className="border border-black p-1 text-left">{biInline('Kegiatan', 'Activity')}</th>
                              <th className="border border-black p-1 w-20">{biInline('Predikat', 'Grade')}</th>
                              <th className="border border-black p-1 text-left">{biInline('Keterangan', 'Remarks')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {activePrintRapor.nilaiEkskul.length === 0 ? (
                              <tr>
                                <td className="border border-black p-1 text-center">-</td>
                                <td colSpan={3} className="border border-black p-1 text-center italic text-slate-500">
                                  {biInline('Tidak mengikuti kegiatan ekstrakurikuler', 'No extracurricular activities recorded')}
                                </td>
                              </tr>
                            ) : (
                              activePrintRapor.nilaiEkskul.map((e, idx) => {
                                const enEkskul = translateEkskulName(e.namaEkskul, e.namaEkskulEn);
                                const predEkskul = translateEkskulPredicate(e.predikat);
                                const enDesc = generateEnglishEkskulDesc(e.namaEkskul, e.predikat, e.keteranganEn);
                                return (
                                  <tr key={idx}>
                                    <td className="border border-black p-1 text-center align-top">{idx + 1}</td>
                                    <td className="border border-black p-1 align-top">
                                      {showId && <div className="font-semibold">{e.namaEkskul}</div>}
                                      {showEn && <div className={isEn ? 'font-semibold' : 'text-[8.5px] italic text-slate-600'}>{enEkskul}</div>}
                                    </td>
                                    <td className="border border-black p-1 text-center font-bold align-top">
                                      {showId && <div>{predEkskul.id}</div>}
                                      {showEn && <div className={isEn ? '' : 'text-[8.5px] italic font-normal text-slate-600'}>{predEkskul.en}</div>}
                                    </td>
                                    <td className="border border-black p-1 align-top">
                                      {showId && <div>{e.keterangan}</div>}
                                      {showEn && <div className={isEn ? '' : 'text-[8.5px] italic text-slate-600 mt-0.5'}>{enDesc}</div>}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div>
                        <h3 className="font-bold text-[10.5px] text-black uppercase mb-1">
                          {biInline('C. KETIDAKHADIRAN (PRESENSI)', 'C. ATTENDANCE RECORD')}
                        </h3>
                        <table className="w-full border-collapse border border-black">
                          <thead>
                            <tr className="bg-slate-100 font-bold text-center">
                              <th className="border border-black p-1 w-7">No</th>
                              <th className="border border-black p-1 text-left">{biInline('Alasan Ketidakhadiran', 'Absence Category')}</th>
                              <th className="border border-black p-1 w-24">{biInline('Jumlah', 'Total Days')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="border border-black p-1 text-center font-mono">1</td>
                              <td className="border border-black p-1">{biInline('Sakit', 'Sick Leave')}</td>
                              <td className="border border-black p-1 text-center font-mono font-bold">
                                {activePrintRapor.presensi.sakit} {biInline('hari', 'day(s)')}
                              </td>
                            </tr>
                            <tr>
                              <td className="border border-black p-1 text-center font-mono">2</td>
                              <td className="border border-black p-1">{biInline('Izin', 'Excused Absence')}</td>
                              <td className="border border-black p-1 text-center font-mono font-bold">
                                {activePrintRapor.presensi.izin} {biInline('hari', 'day(s)')}
                              </td>
                            </tr>
                            <tr>
                              <td className="border border-black p-1 text-center font-mono">3</td>
                              <td className="border border-black p-1">{biInline('Tanpa Keterangan (Alpha)', 'Unexcused Absence')}</td>
                              <td className="border border-black p-1 text-center font-mono font-bold">
                                {activePrintRapor.presensi.tanpaKeterangan} {biInline('hari', 'day(s)')}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* D. Capaian Kokurikuler / P5 & Catatan Wali Kelas */}
                    {(() => {
                      const matchingKokur = kokurList.filter(k => {
                        const sMatch = activeSiswaObj
                          ? isSiswaMatchKokur(activeSiswaObj, k)
                          : (k.tingkatKelas === 'Semua Kelas' || k.tingkatKelas === activePrintRapor.tingkatKelas);
                        const hasGrade = Boolean(k.catatanSiswa?.[activePrintRapor.siswaId]);
                        return sMatch || hasGrade;
                      });
                      const hasProjekSection = matchingKokur.length > 0 || Boolean(activePrintRapor.projekPancasila);
                      return (
                        <div className="mb-2.5 font-sans text-[9.5px] space-y-2">
                          {hasProjekSection && (
                            <div className="border border-black p-2 rounded">
                              <div className="font-bold text-[10px] text-black uppercase mb-1">
                                {biInline(
                                  'D. DATA KOKURIKULER & CAPAIAN PROJEK PROFIL PELAJAR PANCASILA (P5):',
                                  'D. CO-CURRICULAR & PANCASILA STUDENT PROFILE PROJECT (P5) ACHIEVEMENT:'
                                )}
                              </div>
                              {matchingKokur.length > 0 ? (
                                <table className="w-full border-collapse border border-black text-[9px] mt-1">
                                  <thead>
                                    <tr className="bg-slate-100 font-bold text-center">
                                      <th className="border border-black p-1 w-6">No</th>
                                      <th className="border border-black p-1 text-left w-[36%]">
                                        {biInline('Tema Projek & Dimensi', 'Project Theme & Dimensions')}
                                      </th>
                                      <th className="border border-black p-1 w-24">
                                        {biInline('Predikat', 'Predicate')}
                                      </th>
                                      <th className="border border-black p-1 text-left">
                                        {biInline('Deskripsi Capaian', 'Achievement Description')}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {matchingKokur.map((k, kIdx) => {
                                      const gradeObj = k.catatanSiswa?.[activePrintRapor.siswaId];
                                      const predId = gradeObj?.predikat || 'Berkembang Sesuai Harapan';
                                      const predEnMap: Record<string, string> = {
                                        'Sangat Berkembang': 'Developed Very Well',
                                        'Berkembang Sesuai Harapan': 'Developed As Expected',
                                        'Mulai Berkembang': 'Starting to Develop',
                                        'Belum Berkembang': 'Not Yet Developed',
                                      };
                                      const predEn = predEnMap[predId] || 'Developed As Expected';
                                      const descId = gradeObj?.catatan || k.deskripsi;
                                      const descEn = k.deskripsiEn || generateEnglishProjekP5();
                                      return (
                                        <tr key={k.id}>
                                          <td className="border border-black p-1 text-center align-top">{kIdx + 1}</td>
                                          <td className="border border-black p-1 align-top">
                                            {showId && <div className="font-bold text-black">{k.namaProjek}</div>}
                                            {showEn && (
                                              <div className={isEn ? 'font-bold text-black' : 'text-[8px] italic text-slate-700'}>
                                                {k.namaProjekEn || k.namaProjek}
                                              </div>
                                            )}
                                            <div className="text-[8px] text-slate-700 mt-0.5">
                                              Dimensi: {k.dimensi.join(', ')}
                                            </div>
                                          </td>
                                          <td className="border border-black p-1 text-center font-bold align-top">
                                            {showId && <div>{predId}</div>}
                                            {showEn && (
                                              <div className={isEn ? '' : 'text-[8px] italic font-normal text-slate-600'}>
                                                {predEn}
                                              </div>
                                            )}
                                          </td>
                                          <td className="border border-black p-1 align-top leading-snug">
                                            {showId && <div>{descId}</div>}
                                            {showEn && (
                                              <div className={isEn ? '' : 'text-[8px] italic text-slate-700 mt-0.5'}>
                                                {descEn}
                                              </div>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              ) : (
                                <>
                                  {showId && <p className="text-black leading-snug">{activePrintRapor.projekPancasila}</p>}
                                  {showEn && (
                                    <p className={`${isEn ? 'text-black leading-snug' : 'italic text-slate-700 leading-snug mt-0.5 text-[8.5px]'}`}>
                                      {generateEnglishProjekP5(activePrintRapor.projekPancasilaEn)}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>
                          )}

                          <div className="border border-black p-2 rounded">
                            <div className="font-bold text-[10px] text-black uppercase mb-0.5">
                              {biInline(
                                `${hasProjekSection ? 'E' : 'D'}. CATATAN PERKEMBANGAN & MOTIVASI WALI KELAS:`,
                                `${hasProjekSection ? 'E' : 'D'}. HOMEROOM TEACHER'S NOTES & MOTIVATION:`
                              )}
                            </div>
                            {showId && (
                              <p className="italic text-black leading-snug">
                                "{activePrintRapor.catatanWaliKelas}"
                              </p>
                            )}
                            {showEn && (
                              <p className={`italic leading-snug ${isEn ? 'text-black' : 'text-slate-700 mt-0.5 text-[8.5px]'}`}>
                                "{generateEnglishHomeroomNote(activePrintRapor.siswaNama, avgScoreNum, activePrintRapor.catatanWaliKelasEn)}"
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Keputusan Kenaikan */}
                    <div className="mb-2.5 font-sans text-[10px] p-2 border border-black rounded text-center font-bold bg-slate-50">
                      {activePrintRapor.statusKenaikan === '-' ? (
                        <>
                          {showId && (
                            <div>
                              Keputusan Kenaikan / Kelulusan: <span className="text-black">-</span>
                            </div>
                          )}
                          {showEn && (
                            <div className={isEn ? '' : 'text-[9px] italic font-semibold text-slate-700 mt-0.5'}>
                              Promotion / Graduation Decision: <span className="text-black">-</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          {showId && (
                            <div>
                              Keputusan: Berdasarkan hasil penilaian, peserta didik dinyatakan:{' '}
                              <span className="uppercase underline text-black">{promoObj.id}</span>
                            </div>
                          )}
                          {showEn && (
                            <div className={isEn ? '' : 'text-[9px] italic font-semibold text-slate-700 mt-0.5'}>
                              Decision: Based on academic evaluation, the student is officially declared:{' '}
                              <span className="uppercase underline text-black">{promoObj.en}</span>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {/* Grading Scale Legend */}
                    <div className="mb-2 font-sans text-[8.5px] text-slate-700 flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 border border-slate-300 rounded px-2 py-1">
                      <span className="font-bold text-black">{biInline('Skala Predikat:', 'Grading Scale:')}</span>
                      <span>A (88–100): {biInline('Sangat Baik', 'Excellent')}</span>
                      <span>B (78–87): {biInline('Baik', 'Good')}</span>
                      <span>C (68–77): {biInline('Cukup', 'Satisfactory')}</span>
                      <span>D (&lt;68): {biInline('Perlu Bimbingan', 'Needs Guidance')}</span>
                    </div>
                  </div>

                  {/* Titimangsa & Tanda Tangan */}
                  <div className="font-sans text-[9.5px] pt-1">
                    <div className="flex justify-end mb-2">
                      <div>
                        {activePrintRapor.tempatPenerbitan || 'Kota Depok'}, {isId ? tglRaporObj.id : isEn ? tglRaporObj.en : `${tglRaporObj.id} / ${tglRaporObj.en}`}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 text-center gap-4">
                      <div>
                        <div>{biInline('Mengetahui,', 'Acknowledged by,')}</div>
                        <div className="font-bold">{biInline('Orang Tua / Wali Murid,', 'Parent / Legal Guardian,')}</div>
                        <div className="h-12"></div>
                        <div className="border-b border-black w-36 mx-auto"></div>
                        <div className="text-[9px] text-black mt-0.5">( ....................................... )</div>
                      </div>

                      <div className="flex flex-col items-center justify-center">
                        <div className="p-1 border border-black rounded bg-white shadow-sm inline-block">
                          <div className="w-12 h-12 bg-black text-white flex flex-col items-center justify-center text-[6px] text-center font-mono font-bold p-1 leading-tight">
                            <span>{isId ? 'RESMI' : 'OFFICIAL'}</span>
                            <span>AL-FAKHIR</span>
                            <span>{isBi ? 'BILINGUAL' : 'VERIFIED'}</span>
                          </div>
                        </div>
                        <span className="text-[8px] text-black mt-1 font-mono">
                          {biInline('Dokumen Sah Digital', 'Digitally Verified Document')}
                        </span>
                      </div>

                      <div>
                        <div>{biInline('Wali Kelas,', 'Homeroom Teacher,')}</div>
                        <div className="font-bold">{activePrintRapor.kelas}</div>
                        <div className="h-12"></div>
                        <div className="font-bold underline">{activePrintRapor.waliKelasNama}</div>
                        <div className="text-[9px] text-black font-mono">NIP. {activePrintRapor.waliKelasNip}</div>
                      </div>
                    </div>

                    <div className="text-center mt-3">
                      <div>{biInline('Mengetahui,', 'Approved by,')}</div>
                      <div className="font-bold">
                        {biInline('Kepala Sekolah', 'School Principal')} {schoolSettings?.namaSekolah || 'SMP ISLAM MODERN AL FAKHIR'}
                      </div>
                      <div className="h-11"></div>
                      <div className="font-bold underline">{activePrintRapor.kepalaSekolahNama}</div>
                      <div className="text-[9px] text-black font-mono">NIP. {activePrintRapor.kepalaSekolahNip !== '-' ? activePrintRapor.kepalaSekolahNip : ''}</div>
                    </div>
                  </div>

                </div>
              )}

            </div>

          </div>
        </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT NILAI & CATATAN RAPOR INDIVIDU */}
      {/* ========================================================================= */}
      {editingRapor && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[150] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 my-8 max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800">
            
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 gap-3">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Edit Buku Rapor Siswa
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {editingRapor.siswaNama} · {editingRapor.kelas} · NISN: {editingRapor.nisn}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBilingualEditFields(prev => !prev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    showBilingualEditFields
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Mode Bilingual (EN)</span>
                </button>
                <button
                  onClick={() => setEditingRapor(null)}
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              
              {/* Presensi */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="font-bold text-slate-700 dark:text-slate-300 block mb-2">Presensi Ketidakhadiran (Hari):</span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Sakit:</label>
                    <input
                      type="number"
                      min="0"
                      value={editingRapor.presensi.sakit}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setEditingRapor({
                          ...editingRapor,
                          presensi: { ...editingRapor.presensi, sakit: val }
                        });
                      }}
                      className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Izin:</label>
                    <input
                      type="number"
                      min="0"
                      value={editingRapor.presensi.izin}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setEditingRapor({
                          ...editingRapor,
                          presensi: { ...editingRapor.presensi, izin: val }
                        });
                      }}
                      className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Tanpa Keterangan (Alpha):</label>
                    <input
                      type="number"
                      min="0"
                      value={editingRapor.presensi.tanpaKeterangan}
                      onChange={e => {
                        const val = Number(e.target.value);
                        setEditingRapor({
                          ...editingRapor,
                          presensi: { ...editingRapor.presensi, tanpaKeterangan: val }
                        });
                      }}
                      className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Tabel Nilai Mapel */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Nilai Mata Pelajaran:</span>
                  {showBilingualEditFields && (
                    <button
                      type="button"
                      onClick={() => {
                        const avg = editingRapor.nilaiMapel.reduce((s, x) => s + x.nilaiAkhir, 0) / (editingRapor.nilaiMapel.length || 1);
                        setEditingRapor({
                          ...editingRapor,
                          nilaiMapel: editingRapor.nilaiMapel.map(m => ({
                            ...m,
                            namaMapelEn: m.namaMapelEn || translateSubjectName(m.namaMapel),
                            capaianKompetensiEn: m.capaianKompetensiEn || generateEnglishCompetency(m.namaMapel, m.predikat, m.nilaiAkhir)
                          })),
                          catatanWaliKelasEn: editingRapor.catatanWaliKelasEn || generateEnglishHomeroomNote(editingRapor.siswaNama, avg),
                          projekPancasilaEn: editingRapor.projekPancasilaEn || generateEnglishProjekP5()
                        });
                        showToast('Terjemahan Bahasa Inggris otomatis terisi!');
                      }}
                      className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border border-sky-200 dark:border-sky-800 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Languages className="w-3 h-3" />
                      <span>Isi Otomatis Terjemahan Inggris</span>
                    </button>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold sticky top-0">
                      <tr>
                        <th className="p-2.5">Mata Pelajaran</th>
                        <th className="p-2.5 w-24 text-center">Formatif</th>
                        <th className="p-2.5 w-24 text-center">Sumatif</th>
                        <th className="p-2.5 w-24 text-center">Nilai Akhir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {editingRapor.nilaiMapel.map((m, idx) => (
                        <React.Fragment key={m.mapelId}>
                          <tr>
                            <td className="p-2.5 font-semibold">
                              <div>{m.namaMapel}</div>
                              {showBilingualEditFields && (
                                <div className="text-[11px] text-sky-600 dark:text-sky-400 font-normal italic mt-0.5">
                                  {translateSubjectName(m.namaMapel, m.namaMapelEn)}
                                </div>
                              )}
                            </td>
                            <td className="p-2.5 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={m.nilaiFormatif}
                                onChange={e => {
                                  const val = Number(e.target.value);
                                  const newAkhir = Math.round((val + m.nilaiSumatif) / 2);
                                  const updatedMapel = [...editingRapor.nilaiMapel];
                                  updatedMapel[idx] = {
                                    ...m,
                                    nilaiFormatif: val,
                                    nilaiAkhir: newAkhir,
                                    predikat: (newAkhir >= 88 ? 'A' : newAkhir >= 78 ? 'B' : newAkhir >= 68 ? 'C' : 'D') as any
                                  };
                                  setEditingRapor({ ...editingRapor, nilaiMapel: updatedMapel });
                                }}
                                className="w-16 p-1 text-center bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                              />
                            </td>
                            <td className="p-2.5 text-center">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={m.nilaiSumatif}
                                onChange={e => {
                                  const val = Number(e.target.value);
                                  const newAkhir = Math.round((m.nilaiFormatif + val) / 2);
                                  const updatedMapel = [...editingRapor.nilaiMapel];
                                  updatedMapel[idx] = {
                                    ...m,
                                    nilaiSumatif: val,
                                    nilaiAkhir: newAkhir,
                                    predikat: (newAkhir >= 88 ? 'A' : newAkhir >= 78 ? 'B' : newAkhir >= 68 ? 'C' : 'D') as any
                                  };
                                  setEditingRapor({ ...editingRapor, nilaiMapel: updatedMapel });
                                }}
                                className="w-16 p-1 text-center bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                              />
                            </td>
                            <td className="p-2.5 text-center font-mono font-bold text-blue-600">
                              {m.nilaiAkhir}
                            </td>
                          </tr>
                          {showBilingualEditFields && (
                            <tr className="bg-slate-50/70 dark:bg-slate-800/30">
                              <td colSpan={4} className="px-2.5 pb-2.5 pt-1">
                                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                                  English Competency Description ({translateSubjectName(m.namaMapel, m.namaMapelEn)}):
                                </label>
                                <input
                                  type="text"
                                  value={m.capaianKompetensiEn || ''}
                                  onChange={e => {
                                    const updatedMapel = [...editingRapor.nilaiMapel];
                                    updatedMapel[idx] = { ...m, capaianKompetensiEn: e.target.value };
                                    setEditingRapor({ ...editingRapor, nilaiMapel: updatedMapel });
                                  }}
                                  placeholder={generateEnglishCompetency(m.namaMapel, m.predikat, m.nilaiAkhir)}
                                  className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] text-slate-800 dark:text-slate-200"
                                />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Nilai Kegiatan Ekstrakurikuler */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    Nilai Kegiatan Ekstrakurikuler ({editingRapor.nilaiEkskul.length}):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const defaultName = ekskulList[0]?.namaEkskul || 'Praja Muda Karana (Pramuka)';
                      setEditingRapor({
                        ...editingRapor,
                        nilaiEkskul: [
                          ...editingRapor.nilaiEkskul,
                          {
                            ekskulId: ekskulList[0]?.id,
                            namaEkskul: defaultName,
                            namaEkskulEn: translateEkskulName(defaultName),
                            predikat: 'Baik',
                            keterangan: buildDefaultEkskulKeterangan(defaultName, 'Baik'),
                            keteranganEn: generateEnglishEkskulDesc(defaultName, 'Baik'),
                          },
                        ],
                      });
                    }}
                    className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah Ekskul</span>
                  </button>
                </div>
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                      <tr>
                        <th className="p-2 w-48">Ekstrakurikuler</th>
                        <th className="p-2 w-32">Predikat</th>
                        <th className="p-2">Keterangan</th>
                        <th className="p-2 w-10 text-center">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {editingRapor.nilaiEkskul.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-3 text-center text-slate-400">
                            Belum ada data ekstrakurikuler. Klik Tambah Ekskul.
                          </td>
                        </tr>
                      ) : (
                        editingRapor.nilaiEkskul.map((ek, idx) => (
                          <tr key={`${ek.ekskulId || ek.namaEkskul}-${idx}`}>
                            <td className="p-2">
                              <input
                                type="text"
                                list="ekskul-master-options"
                                value={ek.namaEkskul}
                                onChange={e => {
                                  const val = e.target.value;
                                  const matchedClub = ekskulList.find(c => c.namaEkskul.toLowerCase() === val.trim().toLowerCase());
                                  const updated = [...editingRapor.nilaiEkskul];
                                  updated[idx] = {
                                    ...ek,
                                    ekskulId: matchedClub?.id ?? ek.ekskulId,
                                    namaEkskul: val,
                                    namaEkskulEn: translateEkskulName(val),
                                  };
                                  setEditingRapor({ ...editingRapor, nilaiEkskul: updated });
                                }}
                                className="w-full p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-semibold"
                              />
                            </td>
                            <td className="p-2">
                              <select
                                value={ek.predikat}
                                onChange={e => {
                                  const nextPred = e.target.value as 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
                                  const updated = [...editingRapor.nilaiEkskul];
                                  updated[idx] = {
                                    ...ek,
                                    predikat: nextPred,
                                    keteranganEn: generateEnglishEkskulDesc(ek.namaEkskul, nextPred),
                                  };
                                  setEditingRapor({ ...editingRapor, nilaiEkskul: updated });
                                }}
                                className="w-full p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-semibold cursor-pointer"
                              >
                                {PREDIKAT_EKSKUL_LIST.map(p => (
                                  <option key={p} value={p}>{p}</option>
                                ))}
                              </select>
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={ek.keterangan}
                                onChange={e => {
                                  const updated = [...editingRapor.nilaiEkskul];
                                  updated[idx] = { ...ek, keterangan: e.target.value };
                                  setEditingRapor({ ...editingRapor, nilaiEkskul: updated });
                                }}
                                className="w-full p-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingRapor({
                                    ...editingRapor,
                                    nilaiEkskul: editingRapor.nilaiEkskul.filter((_, i) => i !== idx),
                                  })
                                }
                                className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                  <datalist id="ekskul-master-options">
                    {ekskulList.map(ek => (
                      <option key={ek.id} value={ek.namaEkskul} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Catatan Wali Kelas */}
              <div className={showBilingualEditFields ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Catatan & Motivasi Wali Kelas (ID):</label>
                  <textarea
                    rows={3}
                    value={editingRapor.catatanWaliKelas}
                    onChange={e => setEditingRapor({ ...editingRapor, catatanWaliKelas: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    placeholder="Tuliskan catatan apresiasi dan motivasi bagi siswa..."
                  />
                </div>
                {showBilingualEditFields && (
                  <div>
                    <label className="block text-sky-700 dark:text-sky-300 font-bold mb-1">Homeroom Teacher's Notes (EN):</label>
                    <textarea
                      rows={3}
                      value={editingRapor.catatanWaliKelasEn || ''}
                      onChange={e => setEditingRapor({ ...editingRapor, catatanWaliKelasEn: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-sky-200 dark:border-sky-800 rounded-xl text-xs text-slate-900 dark:text-white"
                      placeholder={generateEnglishHomeroomNote(
                        editingRapor.siswaNama,
                        editingRapor.nilaiMapel.reduce((s, x) => s + x.nilaiAkhir, 0) / (editingRapor.nilaiMapel.length || 1)
                      )}
                    />
                  </div>
                )}
              </div>

              {/* Projek P5 */}
              <div className={showBilingualEditFields ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Capaian Projek P5 (ID):</label>
                  <textarea
                    rows={2}
                    value={editingRapor.projekPancasila || ''}
                    onChange={e => setEditingRapor({ ...editingRapor, projekPancasila: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                    placeholder="Uraikan capaian projek penguatan profil pelajar pancasila..."
                  />
                </div>
                {showBilingualEditFields && (
                  <div>
                    <label className="block text-sky-700 dark:text-sky-300 font-bold mb-1">Pancasila Project Achievement (EN):</label>
                    <textarea
                      rows={2}
                      value={editingRapor.projekPancasilaEn || ''}
                      onChange={e => setEditingRapor({ ...editingRapor, projekPancasilaEn: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-sky-200 dark:border-sky-800 rounded-xl text-xs text-slate-900 dark:text-white"
                      placeholder={generateEnglishProjekP5()}
                    />
                  </div>
                )}
              </div>

              {/* Keputusan Kenaikan */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Status Kenaikan / Kelulusan:</label>
                <select
                  value={editingRapor.statusKenaikan || 'Naik ke Kelas Berikutnya'}
                  onChange={e => setEditingRapor({ ...editingRapor, statusKenaikan: e.target.value as any })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  <option value="Naik ke Kelas Berikutnya">Naik (Naik ke Kelas Berikutnya)</option>
                  <option value="Tinggal di Kelas">Tidak Naik (Tinggal di Kelas)</option>
                  <option value="-">- (Belum Ditentukan)</option>
                  <option value="Lulus">Lulus</option>
                  <option value="Sedang Berjalan">Sedang Berjalan</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingRapor(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditedRapor}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Simpan Perubahan
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: CETAK LEGER KELAS PRINT PREVIEW */}
      {/* ========================================================================= */}
      {showLegerPrintModal && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[150] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl max-w-5xl w-full p-6 shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">Leger Nilai & Rekapitulasi Hasil Belajar</h3>
                <p className="text-xs text-slate-500">Kelas: {inputMassalKelas} • Semester {selectedSemester} • Tahun Ajaran {selectedTahunAjaran}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExecutePrintLeger}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Cetak Leger
                </button>
                <button
                  onClick={() => setShowLegerPrintModal(false)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div ref={legerPrintRef} className="p-6 bg-white border border-slate-200 rounded-xl text-xs font-sans">
              <div className="text-center mb-4">
                <h2 className="text-sm font-bold uppercase">{schoolSettings?.namaSekolah || 'SMP ISLAM MODERN AL FAKHÍR'}</h2>
                <h3 className="text-xs font-bold uppercase underline">LEGER NILAI HASIL BELAJAR SISWA</h3>
                <div className="text-[10px] text-slate-600 mt-0.5">
                  Kelas: {inputMassalKelas} | Semester: {selectedSemester} | Tahun Ajaran: {selectedTahunAjaran}
                </div>
              </div>

              <table className="w-full border-collapse border border-slate-400 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 font-bold text-center">
                    <th className="border border-slate-400 p-1.5 w-8">Rank</th>
                    <th className="border border-slate-400 p-1.5 w-48 text-left">Nama Siswa</th>
                    <th className="border border-slate-400 p-1.5 w-20">NISN</th>
                    {mapelList.map(m => (
                      <th key={m.id} className="border border-slate-400 p-1.5">
                        {m.namaMapel.length > 8 ? `${m.namaMapel.substring(0, 7)}.` : m.namaMapel}
                      </th>
                    ))}
                    <th className="border border-slate-400 p-1.5 w-14 font-extrabold">Total</th>
                    <th className="border border-slate-400 p-1.5 w-14 font-extrabold">Rata-Rata</th>
                  </tr>
                </thead>
                <tbody>
                  {legerData.map(item => (
                    <tr key={item.siswa.id}>
                      <td className="border border-slate-400 p-1.5 text-center font-mono font-bold">{item.ranking}</td>
                      <td className="border border-slate-400 p-1.5 font-semibold">{item.siswa.nama}</td>
                      <td className="border border-slate-400 p-1.5 text-center font-mono">{item.siswa.nisn}</td>
                      {mapelList.map(m => {
                        const mScore = item.rapor.nilaiMapel.find(nm => nm.namaMapel === m.namaMapel);
                        return (
                          <td key={m.id} className="border border-slate-400 p-1.5 text-center font-mono">
                            {mScore?.nilaiAkhir ?? '-'}
                          </td>
                        );
                      })}
                      <td className="border border-slate-400 p-1.5 text-center font-mono font-bold">{item.totalNilai}</td>
                      <td className="border border-slate-400 p-1.5 text-center font-mono font-extrabold">{item.rataRata}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid grid-cols-2 text-center text-[10px] mt-8 pt-4">
                <div>
                  <div>Mengetahui,</div>
                  <div className="font-bold">Kepala Sekolah,</div>
                  <div className="h-14"></div>
                  <div className="font-bold underline">{schoolSettings?.kepalaSekolah || 'Dr. H. Ahmad Dahlan, M.Pd.'}</div>
                  <div className="text-[9px]">NIP. {schoolSettings?.nipKepalaSekolah || '197508151999031002'}</div>
                </div>
                <div>
                  <div>Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                  <div className="font-bold">Wali Kelas {inputMassalKelas},</div>
                  <div className="h-14"></div>
                  <div className="font-bold underline">{legerData[0]?.rapor?.waliKelasNama || 'Giar Hermawan, S.Kom'}</div>
                  <div className="text-[9px]">NIP. {legerData[0]?.rapor?.waliKelasNip || '198204102010011010'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: PENILAIAN SISWA DATA KOKURIKULER (P5) */}
      {/* ========================================================================= */}
      {gradingKokurId && (() => {
        const activeKokur = kokurList.find(k => k.id === gradingKokurId);
        if (!activeKokur) return null;
        const matchedStudents = siswaList.filter(s => isSiswaMatchKokur(s, activeKokur));
        const baseStudents = matchedStudents.length > 0 ? matchedStudents : siswaList;
        const visibleStudents = baseStudents.filter(
          s => gradingFilterKelas === 'Semua' || isSiswaInKelas(s, gradingFilterKelas)
        );
        const setBulkPredikatAll = (predikat: 'Sangat Berkembang' | 'Berkembang Sesuai Harapan' | 'Mulai Berkembang' | 'Belum Berkembang') => {
          setGradingDraftMap(prev => {
            const next = { ...prev };
            visibleStudents.forEach(s => {
              next[s.id] = {
                predikat,
                catatan: `Menunjukkan capaian ${predikat} dalam projek "${activeKokur.namaProjek}" pada dimensi ${activeKokur.dimensi.slice(0, 2).join(' dan ')}.`,
              };
            });
            return next;
          });
        };

        return (
          <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[150] flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-5xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <div className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                    Penilaian Projek Kokurikuler (P5) · {activeKokur.fase} · {activeKokur.tingkatKelas}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {activeKokur.namaProjek}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Dimensi: {activeKokur.dimensi.join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGradingKokurId(null)}
                  className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={gradingFilterKelas}
                    onChange={e => setGradingFilterKelas(e.target.value)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer"
                  >
                    <option value="Semua">Semua Kelas ({baseStudents.length} Siswa)</option>
                    {availableKelasList.map(k => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Set Massal:</span>
                  {PREDIKAT_P5_LIST.map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setBulkPredikatAll(p)}
                      className="px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                    >
                      {p === 'Sangat Berkembang' ? 'SB' : p === 'Berkembang Sesuai Harapan' ? 'BSH' : p === 'Mulai Berkembang' ? 'MB' : 'BB'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px]">
                      <th className="py-2.5 px-3 w-10 text-center">No</th>
                      <th className="py-2.5 px-3 w-52">Nama Siswa & Kelas</th>
                      <th className="py-2.5 px-3 w-52">Predikat Perkembangan</th>
                      <th className="py-2.5 px-3">Catatan Capaian Projek</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleStudents.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400">
                          Tidak ada siswa pada filter kelas terpilih.
                        </td>
                      </tr>
                    ) : (
                      visibleStudents.map((s, sIdx) => {
                        const cur = gradingDraftMap[s.id] || {
                          predikat: 'Berkembang Sesuai Harapan' as const,
                          catatan: '',
                        };
                        return (
                          <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                            <td className="py-2.5 px-3 text-center font-mono text-slate-400">{sIdx + 1}</td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-900 dark:text-white">{s.nama}</div>
                              <div className="text-[11px] text-slate-400">{s.kelas}</div>
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                value={cur.predikat}
                                onChange={e => {
                                  const nextPred = e.target.value as 'Sangat Berkembang' | 'Berkembang Sesuai Harapan' | 'Mulai Berkembang' | 'Belum Berkembang';
                                  setGradingDraftMap(prev => ({
                                    ...prev,
                                    [s.id]: {
                                      predikat: nextPred,
                                      catatan:
                                        prev[s.id]?.catatan ||
                                        `Menunjukkan capaian ${nextPred} dalam projek "${activeKokur.namaProjek}".`,
                                    },
                                  }));
                                }}
                                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-semibold cursor-pointer text-[11px]"
                              >
                                {PREDIKAT_P5_LIST.map(p => (
                                  <option key={p} value={p}>{p}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={cur.catatan}
                                onChange={e =>
                                  setGradingDraftMap(prev => ({
                                    ...prev,
                                    [s.id]: {
                                      predikat: cur.predikat,
                                      catatan: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Catatan perkembangan siswa pada projek ini..."
                                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white text-[11px]"
                              />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setGradingKokurId(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveGradingKokur(false)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Penilaian</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveGradingKokur(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Simpan & Terapkan ke Rapor</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
};
