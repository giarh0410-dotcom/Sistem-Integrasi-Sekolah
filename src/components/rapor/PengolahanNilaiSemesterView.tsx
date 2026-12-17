import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Guru,
  HasilUjian,
  MataPelajaranItem,
  NilaiMapelSemesterItem,
  RaporSiswa,
  RekapNilaiSemesterSiswa,
  Role,
  RombelKelas,
  SchoolSettings,
  Siswa,
} from '../../types/school';

export type SemesterKey = 's1' | 's2' | 's3' | 's4' | 's5' | 's6';
export type TargetScoreSlot = SemesterKey | 'ujianSekolah' | 'ujianTulis' | 'ujianPraktik';

export const SEMESTER_DEFINITIONS: Array<{
  key: SemesterKey;
  label: string;
  shortLabel: string;
  kelasLabel: string;
  tingkat: 7 | 8 | 9;
  semester: 'Ganjil' | 'Genap';
}> = [
  { key: 's1', label: 'Semester 1 (VII Ganjil)', shortLabel: 'Sem 1', kelasLabel: 'Kelas VII Ganjil', tingkat: 7, semester: 'Ganjil' },
  { key: 's2', label: 'Semester 2 (VII Genap)', shortLabel: 'Sem 2', kelasLabel: 'Kelas VII Genap', tingkat: 7, semester: 'Genap' },
  { key: 's3', label: 'Semester 3 (VIII Ganjil)', shortLabel: 'Sem 3', kelasLabel: 'Kelas VIII Ganjil', tingkat: 8, semester: 'Ganjil' },
  { key: 's4', label: 'Semester 4 (VIII Genap)', shortLabel: 'Sem 4', kelasLabel: 'Kelas VIII Genap', tingkat: 8, semester: 'Genap' },
  { key: 's5', label: 'Semester 5 (IX Ganjil)', shortLabel: 'Sem 5', kelasLabel: 'Kelas IX Ganjil', tingkat: 9, semester: 'Ganjil' },
  { key: 's6', label: 'Semester 6 (IX Genap)', shortLabel: 'Sem 6', kelasLabel: 'Kelas IX Genap', tingkat: 9, semester: 'Genap' },
];

const FALLBACK_SUBJECTS: Array<{
  id: string;
  namaMapel: string;
  kkm: number;
  kelompok: 'Kelompok A (Umum / Wajib)' | 'Kelompok B (Pilihan / Mulok)';
}> = [
  { id: 'm-1', namaMapel: 'Pendidikan Agama Islam & Budi Pekerti', kkm: 75, kelompok: 'Kelompok A (Umum / Wajib)' },
  { id: 'm-2', namaMapel: 'Pendidikan Pancasila', kkm: 75, kelompok: 'Kelompok A (Umum / Wajib)' },
  { id: 'm-3', namaMapel: 'Bahasa Indonesia', kkm: 75, kelompok: 'Kelompok A (Umum / Wajib)' },
  { id: 'm-4', namaMapel: 'Matematika', kkm: 75, kelompok: 'Kelompok A (Umum / Wajib)' },
  { id: 'm-5', namaMapel: 'Ilmu Pengetahuan Alam (IPA)', kkm: 75, kelompok: 'Kelompok A (Umum / Wajib)' },
  { id: 'm-6', namaMapel: 'Ilmu Pengetahuan Sosial (IPS)', kkm: 75, kelompok: 'Kelompok A (Umum / Wajib)' },
  { id: 'm-7', namaMapel: 'Bahasa Inggris', kkm: 75, kelompok: 'Kelompok A (Umum / Wajib)' },
  { id: 'm-8', namaMapel: 'Informatika', kkm: 75, kelompok: 'Kelompok B (Pilihan / Mulok)' },
  { id: 'm-9', namaMapel: 'Pendidikan Jasmani, Olahraga & Kesehatan', kkm: 75, kelompok: 'Kelompok B (Pilihan / Mulok)' },
  { id: 'm-10', namaMapel: 'Seni Budaya & Prakarya', kkm: 75, kelompok: 'Kelompok B (Pilihan / Mulok)' },
];

export interface PengolahanNilaiSemesterViewProps {
  siswaList: Siswa[];
  guruList?: Guru[];
  rombelList?: RombelKelas[];
  mapelList?: MataPelajaranItem[];
  raporList: RaporSiswa[];
  hasilUjianList?: HasilUjian[];
  schoolSettings?: SchoolSettings;
  currentRole: Role;
  activeSiswaLogin?: Siswa | null;
  nilaiSemesterList: RekapNilaiSemesterSiswa[];
  setNilaiSemesterList: React.Dispatch<React.SetStateAction<RekapNilaiSemesterSiswa[]>>;
  showToast: (msg: string) => void;
  theme?: 'dark' | 'light';
}

const isValidScore = (val: unknown): val is number =>
  typeof val === 'number' && Number.isFinite(val) && val >= 0 && val <= 100;

const parseScoreInput = (raw: string): number | null => {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed || trimmed === '-') return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num * 10) / 10));
};

const roundTwo = (n: number): number => Math.round(n * 100) / 100;

const avgNumbers = (nums: Array<number | null | undefined>): number | null => {
  const valid = nums.filter(isValidScore);
  if (valid.length === 0) return null;
  return roundTwo(valid.reduce((acc, v) => acc + v, 0) / valid.length);
};

export const detectTingkatKelasNumber = (kelas?: string, tingkatKelas?: string): 7 | 8 | 9 | null => {
  const combined = `${tingkatKelas || ''} ${kelas || ''}`.toLowerCase();
  if (/\bviii\b/.test(combined) || /\b8\b/.test(combined) || /kelas\s*8/.test(combined)) return 8;
  if (/\bix\b/.test(combined) || /\b9\b/.test(combined) || /kelas\s*9/.test(combined)) return 9;
  if (/\bvii\b/.test(combined) || /\b7\b/.test(combined) || /kelas\s*7/.test(combined)) return 7;
  return null;
};

export const mapRaporToSemesterKey = (
  rapor: Pick<RaporSiswa, 'kelas' | 'tingkatKelas' | 'semester'>
): SemesterKey | null => {
  const tingkat = detectTingkatKelasNumber(rapor.kelas, rapor.tingkatKelas);
  if (!tingkat) return null;
  const isGenap = rapor.semester === 'Genap';
  if (tingkat === 7) return isGenap ? 's2' : 's1';
  if (tingkat === 8) return isGenap ? 's4' : 's3';
  if (tingkat === 9) return isGenap ? 's6' : 's5';
  return null;
};

const normalizeSubjectName = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const matchSubjectName = (a: string, b: string): boolean => {
  const na = normalizeSubjectName(a);
  const nb = normalizeSubjectName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  const aliases: Array<[string, string[]]> = [
    ['pai', ['pendidikan agama', 'agama islam', 'budi pekerti']],
    ['pkn', ['pendidikan pancasila', 'ppkn', 'kewarganegaraan']],
    ['ipa', ['ilmu pengetahuan alam']],
    ['ips', ['ilmu pengetahuan sosial']],
    ['pjok', ['pendidikan jasmani', 'olahraga', 'penjaskes']],
    ['sbdp', ['seni budaya', 'prakarya', 'seni rupa', 'seni musik']],
    ['b indo', ['bahasa indonesia']],
    ['b inggris', ['bahasa inggris']],
    ['mtk', ['matematika']],
  ];
  for (const [shortKey, keywords] of aliases) {
    const aHas = na === shortKey || keywords.some(k => na.includes(k));
    const bHas = nb === shortKey || keywords.some(k => nb.includes(k));
    if (aHas && bHas) return true;
  }
  return false;
};

const inferKelompokMapel = (
  namaMapel: string,
  kategori?: string
): 'Kelompok A (Umum / Wajib)' | 'Kelompok B (Pilihan / Mulok)' => {
  if (kategori && (kategori.toLowerCase().includes('mulok') || kategori.toLowerCase().includes('pilihan'))) {
    return 'Kelompok B (Pilihan / Mulok)';
  }
  const n = normalizeSubjectName(namaMapel);
  if (
    n.includes('seni') ||
    n.includes('prakarya') ||
    n.includes('pjok') ||
    n.includes('jasmani') ||
    n.includes('informatika') ||
    n.includes('sunda') ||
    n.includes('arab') ||
    n.includes('tahfidz') ||
    n.includes('mulok')
  ) {
    return 'Kelompok B (Pilihan / Mulok)';
  }
  return 'Kelompok A (Umum / Wajib)';
};

const computeCombinedUsScore = (
  tulis?: number | null,
  praktik?: number | null,
  directUs?: number | null,
  bobotTulis = 60,
  bobotPraktik = 40
): number | null => {
  const hasTulis = isValidScore(tulis);
  const hasPraktik = isValidScore(praktik);
  if (hasTulis && hasPraktik) {
    const totalW = bobotTulis + bobotPraktik || 100;
    return roundTwo((tulis * bobotTulis + praktik * bobotPraktik) / totalW);
  }
  if (hasTulis) return tulis;
  if (hasPraktik) return praktik;
  return isValidScore(directUs) ? directUs : null;
};

const computeMapelStats = (
  item: NilaiMapelSemesterItem,
  bobotRaporPersen = 70,
  bobotUjianPersen = 30,
  bobotUsTulis = 60,
  bobotUsPraktik = 40
) => {
  const avgS1S5 = avgNumbers([item.s1, item.s2, item.s3, item.s4, item.s5]);
  const avgS1S6 = avgNumbers([item.s1, item.s2, item.s3, item.s4, item.s5, item.s6]);
  const effectiveUs = computeCombinedUsScore(
    item.ujianTulis,
    item.ujianPraktik,
    item.ujianSekolah,
    bobotUsTulis,
    bobotUsPraktik
  );

  let nilaiAkhir: number | null = null;
  if (avgS1S6 !== null && effectiveUs !== null) {
    nilaiAkhir = roundTwo((avgS1S6 * bobotRaporPersen + effectiveUs * bobotUjianPersen) / 100);
  } else if (avgS1S6 !== null) {
    nilaiAkhir = avgS1S6;
  } else if (effectiveUs !== null) {
    nilaiAkhir = effectiveUs;
  }

  const refScore = nilaiAkhir ?? avgS1S6 ?? avgS1S5;
  const predikat: 'A' | 'B' | 'C' | 'D' | '-' =
    refScore === null
      ? '-'
      : refScore >= 90
      ? 'A'
      : refScore >= 80
      ? 'B'
      : refScore >= item.kkm
      ? 'C'
      : 'D';

  const tuntas = refScore !== null ? refScore >= item.kkm : null;

  return { avgS1S5, avgS1S6, effectiveUs, nilaiAkhir, predikat, tuntas };
};

const computeStudentSummary = (record: RekapNilaiSemesterSiswa) => {
  const bobotRapor = typeof record.bobotRaporPersen === 'number' ? record.bobotRaporPersen : 70;
  const bobotUjian = typeof record.bobotUjianPersen === 'number' ? record.bobotUjianPersen : 100 - bobotRapor;
  const bobotUsTulis = typeof record.bobotUsTulisPersen === 'number' ? record.bobotUsTulisPersen : 60;
  const bobotUsPraktik = typeof record.bobotUsPraktikPersen === 'number' ? record.bobotUsPraktikPersen : 40;
  const standarMin = typeof record.standarKelulusanMinimal === 'number' ? record.standarKelulusanMinimal : 75;

  const perSemester: Record<SemesterKey, number | null> = {
    s1: avgNumbers(record.nilaiMapel.map(m => m.s1)),
    s2: avgNumbers(record.nilaiMapel.map(m => m.s2)),
    s3: avgNumbers(record.nilaiMapel.map(m => m.s3)),
    s4: avgNumbers(record.nilaiMapel.map(m => m.s4)),
    s5: avgNumbers(record.nilaiMapel.map(m => m.s5)),
    s6: avgNumbers(record.nilaiMapel.map(m => m.s6)),
  };

  const mapelStatsList = record.nilaiMapel.map(m =>
    computeMapelStats(m, bobotRapor, bobotUjian, bobotUsTulis, bobotUsPraktik)
  );

  const avgS1S5 = avgNumbers(mapelStatsList.map(s => s.avgS1S5));
  const avgS1S6 = avgNumbers(mapelStatsList.map(s => s.avgS1S6));
  const avgUjianSekolah = avgNumbers(mapelStatsList.map(s => s.effectiveUs));
  const avgNilaiAkhir = avgNumbers(mapelStatsList.map(s => s.nilaiAkhir));

  const filledSemesterCount = (Object.values(perSemester) as Array<number | null>).filter(
    v => v !== null
  ).length;

  const belowKkmCount = mapelStatsList.filter(s => s.tuntas === false).length;
  const evaluatedMapelCount = mapelStatsList.filter(s => s.tuntas !== null).length;

  const recommendedStatus: RekapNilaiSemesterSiswa['statusKelulusan'] =
    avgNilaiAkhir === null
      ? 'Belum Ditentukan'
      : filledSemesterCount < 6
      ? 'Proses'
      : avgNilaiAkhir >= standarMin && belowKkmCount === 0
      ? 'Lulus'
      : avgNilaiAkhir >= standarMin
      ? 'Lulus Bersyarat'
      : 'Belum Lulus';

  return {
    bobotRapor,
    bobotUjian,
    bobotUsTulis,
    bobotUsPraktik,
    standarMin,
    perSemester,
    avgS1S5,
    avgS1S6,
    avgUjianSekolah,
    avgNilaiAkhir,
    filledSemesterCount,
    belowKkmCount,
    evaluatedMapelCount,
    recommendedStatus,
  };
};

const parseCsvLines = (rawText: string): string[][] => {
  const cleanText = rawText.replace(/^\uFEFF/, '');
  const lines = cleanText.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length === 0) return [];
  const sample = lines[0];
  const sep = (sample.match(/;/g)?.length || 0) > (sample.match(/,/g)?.length || 0) ? ';' : ',';

  return lines.map(line => {
    const cells: string[] = [];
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
      } else if (ch === sep && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
};

export const PengolahanNilaiSemesterView: React.FC<PengolahanNilaiSemesterViewProps> = ({
  siswaList,
  guruList = [],
  rombelList = [],
  mapelList = [],
  raporList,
  hasilUjianList = [],
  schoolSettings,
  currentRole,
  activeSiswaLogin,
  nilaiSemesterList,
  setNilaiSemesterList,
  showToast,
  theme = 'light',
}) => {
  const isStudent = currentRole === 'siswa';
  const isReadOnly = isStudent || currentRole === 'kepsek';

  const effectiveSubjectCatalog = useMemo(() => {
    if (mapelList.length > 0) {
      return mapelList.map((m, idx) => ({
        id: m.id || `mapel-${idx}`,
        namaMapel: m.namaMapel,
        kkm: m.kkm || 75,
        kelompok: inferKelompokMapel(m.namaMapel, m.kategori),
      }));
    }
    return FALLBACK_SUBJECTS;
  }, [mapelList]);

  const availableClasses = useMemo(() => {
    const classSet = new Set<string>();
    rombelList.forEach(r => r.namaRombel && classSet.add(r.namaRombel));
    siswaList.forEach(s => s.kelas && classSet.add(s.kelas));
    return Array.from(classSet).sort((a, b) => a.localeCompare(b));
  }, [rombelList, siswaList]);

  // Top-level modes
  const [viewMode, setViewMode] = useState<'per_siswa' | 'massal_mapel' | 'analisis_mapel' | 'leger_kelulusan'>('per_siswa');

  // Shared filter state
  const [selectedKelas, setSelectedKelas] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Mode 1: Per Siswa
  const [selectedSiswaId, setSelectedSiswaId] = useState<string>('');
  const [draftRecord, setDraftRecord] = useState<RekapNilaiSemesterSiswa | null>(null);
  const [hasUnsavedDraft, setHasUnsavedDraft] = useState<boolean>(false);
  const [pullTargetSlot, setPullTargetSlot] = useState<'auto' | SemesterKey | 'ujianSekolah' | 'ujianTulis'>('auto');
  const [pullOverwrite, setPullOverwrite] = useState<boolean>(false);
  const [showUsBreakdown, setShowUsBreakdown] = useState<boolean>(false);
  const [showSklPanel, setShowSklPanel] = useState<boolean>(false);
  const [newSubjectName, setNewSubjectName] = useState<string>('');
  const [newSubjectKkm, setNewSubjectKkm] = useState<string>('75');
  const [newSubjectKelompok, setNewSubjectKelompok] = useState<'Kelompok A (Umum / Wajib)' | 'Kelompok B (Pilihan / Mulok)'>('Kelompok A (Umum / Wajib)');

  // Mode 2: Massal (Per Mapel S1-S6 OR Per Semester All Mapel)
  const [massalSubMode, setMassalSubMode] = useState<'per_mapel' | 'per_semester'>('per_mapel');
  const [massalKelas, setMassalKelas] = useState<string>('');
  const [massalMapelName, setMassalMapelName] = useState<string>('');
  const [massalDraft, setMassalDraft] = useState<
    Record<
      string,
      {
        s1: number | null;
        s2: number | null;
        s3: number | null;
        s4: number | null;
        s5: number | null;
        s6: number | null;
        ujianTulis: number | null;
        ujianPraktik: number | null;
        ujianSekolah: number | null;
      }
    >
  >({});
  const [bulkSlotTarget, setBulkSlotTarget] = useState<SemesterKey | 'ujianSekolah'>('s6');
  const [bulkSlotValue, setBulkSlotValue] = useState<string>('85');
  const [massalKkmValue, setMassalKkmValue] = useState<string>('75');

  // Mode 2B: Per Semester (All subjects for all students in class)
  const [semGridSlot, setSemGridSlot] = useState<SemesterKey | 'ujianSekolah'>('s6');
  const [semGridDraft, setSemGridDraft] = useState<Record<string, Record<string, number | null>>>({});
  const [semGridQuickMapel, setSemGridQuickMapel] = useState<string>('');
  const [semGridQuickScore, setSemGridQuickScore] = useState<string>('85');

  // CSV Import ref
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Mode 4: Leger Rekap S1-S6, PPDB & Kelulusan
  const [legerSortBy, setLegerSortBy] = useState<'na' | 's1s6' | 's1s5' | 'nama'>('na');
  const [legerColumnMode, setLegerColumnMode] = useState<'lengkap' | 'ppdb' | 'kelulusan'>('lengkap');
  const [globalBobotRapor, setGlobalBobotRapor] = useState<number>(70);
  const [globalStandarMin, setGlobalStandarMin] = useState<number>(75);
  const [syncOverwriteAll, setSyncOverwriteAll] = useState<boolean>(false);
  const [syncIncludeCbtToUs, setSyncIncludeCbtToUs] = useState<boolean>(true);
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, RekapNilaiSemesterSiswa['statusKelulusan']>
  >({});

  // Print Modal (Hidden iframe — never window.open / window.alert)
  const [printPreviewMode, setPrintPreviewMode] = useState<'transkrip' | 'skl' | 'leger_s1s6' | 'leger_ppdb' | null>(null);
  const printContentRef = useRef<HTMLDivElement>(null);

  // Resolve homeroom teacher helper
  const resolveWaliKelas = (kelasName: string): { nama: string; nip: string } => {
    const rombel = rombelList.find(r => r.namaRombel === kelasName);
    const waliNama = rombel?.waliKelasNama || '';
    const guru = guruList.find(g => g.nama === waliNama);
    return {
      nama: waliNama || 'Wali Kelas IX',
      nip: guru?.nip || '-',
    };
  };

  // Build hydrated record for any student from saved `nilaiSemesterList` + existing `raporList` fallback
  const buildRecordForStudent = (siswa: Siswa, seedFromRaporIfEmpty = true): RekapNilaiSemesterSiswa => {
    const existing = nilaiSemesterList.find(
      r => r.siswaId === siswa.id || r.id === siswa.id || (siswa.nisn && r.nisn === siswa.nisn)
    );

    const subjectRowsMap = new Map<string, NilaiMapelSemesterItem>();

    effectiveSubjectCatalog.forEach(subj => {
      subjectRowsMap.set(normalizeSubjectName(subj.namaMapel), {
        mapelId: subj.id,
        namaMapel: subj.namaMapel,
        kelompok: subj.kelompok,
        kkm: subj.kkm || 75,
        s1: null,
        s2: null,
        s3: null,
        s4: null,
        s5: null,
        s6: null,
        ujianTulis: null,
        ujianPraktik: null,
        ujianSekolah: null,
      });
    });

    if (existing) {
      existing.nilaiMapel.forEach(savedItem => {
        const matchedKey = Array.from(subjectRowsMap.keys()).find(k =>
          matchSubjectName(k, savedItem.namaMapel)
        );
        const targetKey = matchedKey || normalizeSubjectName(savedItem.namaMapel);
        const base = subjectRowsMap.get(targetKey);
        subjectRowsMap.set(targetKey, {
          mapelId: savedItem.mapelId || base?.mapelId || `mapel-${targetKey}`,
          namaMapel: base?.namaMapel || savedItem.namaMapel,
          kelompok: savedItem.kelompok || base?.kelompok || inferKelompokMapel(savedItem.namaMapel),
          kkm: savedItem.kkm || base?.kkm || 75,
          s1: savedItem.s1 ?? null,
          s2: savedItem.s2 ?? null,
          s3: savedItem.s3 ?? null,
          s4: savedItem.s4 ?? null,
          s5: savedItem.s5 ?? null,
          s6: savedItem.s6 ?? null,
          ujianTulis: savedItem.ujianTulis ?? null,
          ujianPraktik: savedItem.ujianPraktik ?? null,
          ujianSekolah: savedItem.ujianSekolah ?? null,
          catatan: savedItem.catatan,
        });
      });
    }

    if (!existing && seedFromRaporIfEmpty) {
      const studentRapors = raporList.filter(
        r => r.siswaId === siswa.id || (siswa.nisn && r.nisn === siswa.nisn)
      );
      studentRapors.forEach(rapor => {
        const semKey = mapRaporToSemesterKey(rapor);
        if (!semKey) return;
        rapor.nilaiMapel.forEach(nm => {
          const matchedKey = Array.from(subjectRowsMap.keys()).find(k =>
            matchSubjectName(k, nm.namaMapel)
          );
          const targetKey = matchedKey || normalizeSubjectName(nm.namaMapel);
          const cur = subjectRowsMap.get(targetKey) || {
            mapelId: nm.mapelId,
            namaMapel: nm.namaMapel,
            kelompok: inferKelompokMapel(nm.namaMapel),
            kkm: nm.kkm || 75,
            s1: null,
            s2: null,
            s3: null,
            s4: null,
            s5: null,
            s6: null,
            ujianTulis: null,
            ujianPraktik: null,
            ujianSekolah: null,
          };
          if (cur[semKey] === null || cur[semKey] === undefined) {
            cur[semKey] = nm.nilaiAkhir;
          }
          subjectRowsMap.set(targetKey, cur);
        });
      });
    }

    const wali = resolveWaliKelas(siswa.kelas || '');

    return {
      id: existing?.id || siswa.id,
      siswaId: siswa.id,
      siswaNama: siswa.nama,
      nisn: siswa.nisn || '-',
      nis: siswa.nis || '-',
      kelasAktif: siswa.kelas || '-',
      tahunAjaranS1S2: existing?.tahunAjaranS1S2 || '2024/2025',
      tahunAjaranS3S4: existing?.tahunAjaranS3S4 || '2025/2026',
      tahunAjaranS5S6: existing?.tahunAjaranS5S6 || schoolSettings?.tahunAjaran || '2026/2027',
      tahunAjaranLulus: existing?.tahunAjaranLulus || schoolSettings?.tahunAjaran || '2026/2027',
      bobotRaporPersen: existing?.bobotRaporPersen ?? 70,
      bobotUjianPersen: existing?.bobotUjianPersen ?? 30,
      bobotUsTulisPersen: existing?.bobotUsTulisPersen ?? 60,
      bobotUsPraktikPersen: existing?.bobotUsPraktikPersen ?? 40,
      standarKelulusanMinimal: existing?.standarKelulusanMinimal ?? 75,
      statusKelulusan: existing?.statusKelulusan || 'Proses',
      nomorSuratSkl: existing?.nomorSuratSkl || `421.3/SKL/${siswa.nis || '001'}/2027`,
      tanggalTerbitSkl: existing?.tanggalTerbitSkl || new Date().toISOString().slice(0, 10),
      waliKelasNama: existing?.waliKelasNama || wali.nama,
      waliKelasNip: existing?.waliKelasNip || wali.nip,
      catatanKelulusan: existing?.catatanKelulusan || '',
      nilaiMapel: Array.from(subjectRowsMap.values()),
      updatedAt: existing?.updatedAt,
    };
  };

  // Filtered students list
  const filteredSiswaList = useMemo(() => {
    if (isStudent && activeSiswaLogin) return [activeSiswaLogin];
    const q = searchQuery.toLowerCase().trim();
    return siswaList
      .filter(s => {
        if (selectedKelas !== 'Semua' && s.kelas !== selectedKelas) return false;
        if (q) {
          return (
            s.nama.toLowerCase().includes(q) ||
            (s.nisn || '').toLowerCase().includes(q) ||
            (s.nis || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [siswaList, selectedKelas, searchQuery, isStudent, activeSiswaLogin]);

  const currentStudentIndex = useMemo(
    () => filteredSiswaList.findIndex(s => s.id === selectedSiswaId),
    [filteredSiswaList, selectedSiswaId]
  );

  useEffect(() => {
    if (isStudent && activeSiswaLogin) {
      setSelectedSiswaId(activeSiswaLogin.id);
      return;
    }
    if (filteredSiswaList.length > 0 && !filteredSiswaList.some(s => s.id === selectedSiswaId)) {
      setSelectedSiswaId(filteredSiswaList[0].id);
    }
  }, [filteredSiswaList, selectedSiswaId, isStudent, activeSiswaLogin]);

  useEffect(() => {
    if (!massalKelas && availableClasses.length > 0) {
      setMassalKelas(availableClasses[0]);
    }
  }, [availableClasses, massalKelas]);

  useEffect(() => {
    if (!massalMapelName && effectiveSubjectCatalog.length > 0) {
      setMassalMapelName(effectiveSubjectCatalog[0].namaMapel);
      setSemGridQuickMapel(effectiveSubjectCatalog[0].namaMapel);
    }
  }, [effectiveSubjectCatalog, massalMapelName]);

  // Sync draftRecord when selectedSiswaId or saved data changes
  useEffect(() => {
    const targetSiswa =
      siswaList.find(s => s.id === selectedSiswaId) || filteredSiswaList[0] || null;
    if (!targetSiswa) {
      setDraftRecord(null);
      setHasUnsavedDraft(false);
      return;
    }
    setDraftRecord(buildRecordForStudent(targetSiswa));
    setHasUnsavedDraft(false);
  }, [selectedSiswaId, nilaiSemesterList, siswaList]);

  const siswaInMassalKelas = useMemo(() => {
    return siswaList
      .filter(s => !massalKelas || massalKelas === 'Semua' || s.kelas === massalKelas)
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [siswaList, massalKelas]);

  // Initialize Mode 2A massalDraft
  useEffect(() => {
    if (!massalMapelName) return;
    const matchedSubjMeta = effectiveSubjectCatalog.find(m =>
      matchSubjectName(m.namaMapel, massalMapelName)
    );
    if (matchedSubjMeta) {
      setMassalKkmValue(String(matchedSubjMeta.kkm || 75));
    }
    const nextMap: typeof massalDraft = {};
    siswaInMassalKelas.forEach(siswa => {
      const rec = buildRecordForStudent(siswa);
      const foundSubj = rec.nilaiMapel.find(m => matchSubjectName(m.namaMapel, massalMapelName));
      nextMap[siswa.id] = {
        s1: foundSubj?.s1 ?? null,
        s2: foundSubj?.s2 ?? null,
        s3: foundSubj?.s3 ?? null,
        s4: foundSubj?.s4 ?? null,
        s5: foundSubj?.s5 ?? null,
        s6: foundSubj?.s6 ?? null,
        ujianTulis: foundSubj?.ujianTulis ?? null,
        ujianPraktik: foundSubj?.ujianPraktik ?? null,
        ujianSekolah: foundSubj?.ujianSekolah ?? null,
      };
    });
    setMassalDraft(nextMap);
  }, [massalKelas, massalMapelName, siswaInMassalKelas, nilaiSemesterList]);

  // Initialize Mode 2B semGridDraft (All subjects x All students in class for chosen semester)
  useEffect(() => {
    const nextGrid: Record<string, Record<string, number | null>> = {};
    siswaInMassalKelas.forEach(siswa => {
      const rec = buildRecordForStudent(siswa);
      const rowMap: Record<string, number | null> = {};
      effectiveSubjectCatalog.forEach(subj => {
        const found = rec.nilaiMapel.find(m => matchSubjectName(m.namaMapel, subj.namaMapel));
        rowMap[subj.namaMapel] = found?.[semGridSlot] ?? null;
      });
      nextGrid[siswa.id] = rowMap;
    });
    setSemGridDraft(nextGrid);
  }, [massalKelas, semGridSlot, siswaInMassalKelas, nilaiSemesterList, effectiveSubjectCatalog]);

  // Dashboard KPI + Leger Rows
  const legerRows = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = siswaList
      .filter(s => {
        if (selectedKelas !== 'Semua' && s.kelas !== selectedKelas) return false;
        if (q) {
          return (
            s.nama.toLowerCase().includes(q) ||
            (s.nisn || '').toLowerCase().includes(q) ||
            (s.nis || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .map(siswa => {
        const rec = buildRecordForStudent(siswa);
        const overrideRec: RekapNilaiSemesterSiswa = {
          ...rec,
          bobotRaporPersen: globalBobotRapor,
          bobotUjianPersen: 100 - globalBobotRapor,
          standarKelulusanMinimal: globalStandarMin,
          statusKelulusan: statusOverrides[siswa.id] || rec.statusKelulusan,
        };
        const summary = computeStudentSummary(overrideRec);
        return {
          siswa,
          record: overrideRec,
          summary,
        };
      });

    list.sort((a, b) => {
      if (legerSortBy === 'nama') return a.siswa.nama.localeCompare(b.siswa.nama);
      if (legerSortBy === 's1s5') return (b.summary.avgS1S5 ?? -1) - (a.summary.avgS1S5 ?? -1);
      if (legerSortBy === 's1s6') return (b.summary.avgS1S6 ?? -1) - (a.summary.avgS1S6 ?? -1);
      return (b.summary.avgNilaiAkhir ?? -1) - (a.summary.avgNilaiAkhir ?? -1);
    });

    return list.map((row, idx) => ({ ...row, rank: idx + 1 }));
  }, [
    siswaList,
    selectedKelas,
    searchQuery,
    nilaiSemesterList,
    raporList,
    globalBobotRapor,
    globalStandarMin,
    legerSortBy,
    statusOverrides,
  ]);

  const classDashboardKpi = useMemo(() => {
    const targetRows = isStudent && activeSiswaLogin
      ? legerRows.filter(r => r.siswa.id === activeSiswaLogin.id)
      : legerRows;
    const total = targetRows.length;
    const complete6Count = targetRows.filter(r => r.summary.filledSemesterCount === 6).length;
    const avgS1S5 = avgNumbers(targetRows.map(r => r.summary.avgS1S5));
    const avgS1S6 = avgNumbers(targetRows.map(r => r.summary.avgS1S6));
    const avgNA = avgNumbers(targetRows.map(r => r.summary.avgNilaiAkhir));
    const passingCount = targetRows.filter(
      r => r.summary.avgNilaiAkhir !== null && r.summary.avgNilaiAkhir >= globalStandarMin
    ).length;
    const evaluatedCount = targetRows.filter(r => r.summary.avgNilaiAkhir !== null).length;
    const passPct = evaluatedCount > 0 ? Math.round((passingCount / evaluatedCount) * 100) : 0;

    return { total, complete6Count, avgS1S5, avgS1S6, avgNA, passingCount, passPct };
  }, [legerRows, globalStandarMin, isStudent, activeSiswaLogin]);

  // Mode 3: Per-Subject Analytics across filtered students
  const subjectAnalyticsRows = useMemo(() => {
    const records = legerRows.map(r => r.record);
    return effectiveSubjectCatalog.map((subj, idx) => {
      const matchedItems = records
        .map(rec => rec.nilaiMapel.find(m => matchSubjectName(m.namaMapel, subj.namaMapel)))
        .filter((m): m is NilaiMapelSemesterItem => Boolean(m));

      const semAvgs: Record<SemesterKey, number | null> = {
        s1: avgNumbers(matchedItems.map(m => m.s1)),
        s2: avgNumbers(matchedItems.map(m => m.s2)),
        s3: avgNumbers(matchedItems.map(m => m.s3)),
        s4: avgNumbers(matchedItems.map(m => m.s4)),
        s5: avgNumbers(matchedItems.map(m => m.s5)),
        s6: avgNumbers(matchedItems.map(m => m.s6)),
      };
      const usAvg = avgNumbers(
        matchedItems.map(m => computeCombinedUsScore(m.ujianTulis, m.ujianPraktik, m.ujianSekolah))
      );
      const naList = matchedItems
        .map(m => computeMapelStats(m, globalBobotRapor, 100 - globalBobotRapor).nilaiAkhir)
        .filter(isValidScore);

      const avgNa = avgNumbers(naList);
      const minNa = naList.length > 0 ? Math.min(...naList) : null;
      const maxNa = naList.length > 0 ? Math.max(...naList) : null;
      const passCount = naList.filter(v => v >= (subj.kkm || 75)).length;
      const passPct = naList.length > 0 ? Math.round((passCount / naList.length) * 100) : 0;

      return {
        no: idx + 1,
        subj,
        semAvgs,
        usAvg,
        avgNa,
        minNa,
        maxNa,
        evaluatedCount: naList.length,
        passCount,
        passPct,
      };
    });
  }, [legerRows, effectiveSubjectCatalog, globalBobotRapor]);

  // Mode 1 Handlers
  const handleScoreCellChange = (
    mapelIdx: number,
    field: TargetScoreSlot,
    rawVal: string
  ) => {
    if (!draftRecord || isReadOnly) return;
    const parsed = parseScoreInput(rawVal);
    setDraftRecord(prev => {
      if (!prev) return prev;
      const updated = [...prev.nilaiMapel];
      const item = { ...updated[mapelIdx], [field]: parsed };

      if (field === 'ujianTulis' || field === 'ujianPraktik') {
        item.ujianSekolah = computeCombinedUsScore(
          item.ujianTulis,
          item.ujianPraktik,
          item.ujianSekolah,
          prev.bobotUsTulisPersen ?? 60,
          prev.bobotUsPraktikPersen ?? 40
        );
      }

      updated[mapelIdx] = item;
      return { ...prev, nilaiMapel: updated };
    });
    setHasUnsavedDraft(true);
  };

  const handleMapelMetaChange = (
    mapelIdx: number,
    patch: Partial<Pick<NilaiMapelSemesterItem, 'namaMapel' | 'kkm' | 'kelompok' | 'catatan'>>
  ) => {
    if (!draftRecord || isReadOnly) return;
    setDraftRecord(prev => {
      if (!prev) return prev;
      const updated = [...prev.nilaiMapel];
      updated[mapelIdx] = { ...updated[mapelIdx], ...patch };
      return { ...prev, nilaiMapel: updated };
    });
    setHasUnsavedDraft(true);
  };

  const handleRemoveSubjectRow = (mapelIdx: number) => {
    if (!draftRecord || isReadOnly) return;
    if (draftRecord.nilaiMapel.length <= 1) {
      showToast('Minimal harus ada 1 mata pelajaran.');
      return;
    }
    const targetName = draftRecord.nilaiMapel[mapelIdx]?.namaMapel || 'Mata Pelajaran';
    setDraftRecord(prev =>
      prev
        ? { ...prev, nilaiMapel: prev.nilaiMapel.filter((_, i) => i !== mapelIdx) }
        : prev
    );
    setHasUnsavedDraft(true);
    showToast(`Baris "${targetName}" dihapus dari draf. Klik Simpan untuk menerapkan.`);
  };

  const handlePullFromRaporForStudent = () => {
    if (!draftRecord || isReadOnly) return;
    const studentRapors = raporList.filter(
      r => r.siswaId === draftRecord.siswaId || (draftRecord.nisn !== '-' && r.nisn === draftRecord.nisn)
    );
    const studentCbts = hasilUjianList.filter(
      h => h.siswaId === draftRecord.siswaId || h.siswaNama.toLowerCase() === draftRecord.siswaNama.toLowerCase()
    );

    if (studentRapors.length === 0 && studentCbts.length === 0) {
      showToast(`Belum ada data rapor maupun nilai CBT untuk ${draftRecord.siswaNama}.`);
      return;
    }

    let filledCount = 0;
    const nextMapel = draftRecord.nilaiMapel.map(item => {
      const cloned = { ...item };

      studentRapors.forEach(rapor => {
        const targetKey: TargetScoreSlot | null =
          pullTargetSlot === 'auto' ? mapRaporToSemesterKey(rapor) : pullTargetSlot;
        if (!targetKey) return;

        const matchedRaporMapel = rapor.nilaiMapel.find(nm =>
          matchSubjectName(nm.namaMapel, item.namaMapel)
        );
        if (matchedRaporMapel && isValidScore(matchedRaporMapel.nilaiAkhir)) {
          if (pullOverwrite || cloned[targetKey] === null || cloned[targetKey] === undefined) {
            cloned[targetKey] = matchedRaporMapel.nilaiAkhir;
            filledCount++;
          }
        }
      });

      if (studentCbts.length > 0 && pullTargetSlot !== 'auto') {
        const matchedCbts = studentCbts.filter(c =>
          matchSubjectName(c.mataPelajaran || '', item.namaMapel)
        );
        if (matchedCbts.length > 0 && (pullOverwrite || cloned[pullTargetSlot] === null || cloned[pullTargetSlot] === undefined)) {
          const avgCbt = Math.round(
            matchedCbts.reduce((acc, c) => acc + (c.nilaiTotal || 0), 0) / matchedCbts.length
          );
          cloned[pullTargetSlot] = avgCbt;
          if (pullTargetSlot === 'ujianTulis') {
            cloned.ujianSekolah = computeCombinedUsScore(
              avgCbt,
              cloned.ujianPraktik,
              cloned.ujianSekolah,
              draftRecord.bobotUsTulisPersen ?? 60,
              draftRecord.bobotUsPraktikPersen ?? 40
            );
          }
          filledCount++;
        }
      }

      return cloned;
    });

    setDraftRecord(prev => (prev ? { ...prev, nilaiMapel: nextMapel } : prev));
    setHasUnsavedDraft(true);
    showToast(
      filledCount > 0
        ? `Berhasil menarik ${filledCount} nilai (${pullOverwrite ? 'timpa lama' : 'hanya sel kosong'}). Klik Simpan untuk menyimpan permanen.`
        : 'Tidak ada nilai baru yang ditarik (semua sel sudah terisi atau mapel belum cocok).'
    );
  };

  const handleAddCustomSubject = () => {
    const trimmed = newSubjectName.trim();
    if (!trimmed || !draftRecord || isReadOnly) return;
    if (draftRecord.nilaiMapel.some(m => matchSubjectName(m.namaMapel, trimmed))) {
      showToast(`Mata pelajaran "${trimmed}" sudah ada pada daftar.`);
      return;
    }
    const kkmNum = Math.max(0, Math.min(100, Number(newSubjectKkm) || 75));
    setDraftRecord(prev =>
      prev
        ? {
            ...prev,
            nilaiMapel: [
              ...prev.nilaiMapel,
              {
                mapelId: `custom-${Date.now()}`,
                namaMapel: trimmed,
                kelompok: newSubjectKelompok,
                kkm: kkmNum,
                s1: null,
                s2: null,
                s3: null,
                s4: null,
                s5: null,
                s6: null,
                ujianTulis: null,
                ujianPraktik: null,
                ujianSekolah: null,
              },
            ],
          }
        : prev
    );
    setNewSubjectName('');
    setHasUnsavedDraft(true);
  };

  const handleAutoEvaluateStudentStatus = () => {
    if (!draftRecord || isReadOnly) return;
    const summary = computeStudentSummary(draftRecord);
    setDraftRecord(prev =>
      prev
        ? {
            ...prev,
            statusKelulusan: summary.recommendedStatus,
            catatanKelulusan:
              summary.recommendedStatus === 'Lulus'
                ? 'Memenuhi seluruh kriteria ketuntasan minimal Semester 1–6 dan kelulusan satuan pendidikan.'
                : summary.recommendedStatus === 'Lulus Bersyarat'
                ? `Rata-rata akhir memenuhi standar (${summary.avgNilaiAkhir?.toFixed(2)}), namun terdapat ${summary.belowKkmCount} mapel di bawah KKM.`
                : prev.catatanKelulusan || '',
          }
        : prev
    );
    setHasUnsavedDraft(true);
    showToast(`Status dievaluasi otomatis: ${summary.recommendedStatus}`);
  };

  const handleSaveDraftRecord = () => {
    if (!draftRecord || isReadOnly) return;
    const timestamp = new Date().toISOString();
    const toSave: RekapNilaiSemesterSiswa = {
      ...draftRecord,
      updatedAt: timestamp,
    };
    setNilaiSemesterList(prev => {
      const idx = prev.findIndex(r => r.siswaId === toSave.siswaId || r.id === toSave.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = toSave;
        return next;
      }
      return [toSave, ...prev];
    });
    setHasUnsavedDraft(false);
    showToast(`Rekap nilai Semester 1–6 untuk ${toSave.siswaNama} berhasil disimpan!`);
  };

  // Mode 2A Massal Per Mapel Handlers
  const handleMassalApplyQuickFill = () => {
    if (isReadOnly) return;
    const score = parseScoreInput(bulkSlotValue);
    if (score === null) {
      showToast('Masukkan nilai angka 0–100 yang valid.');
      return;
    }
    setMassalDraft(prev => {
      const next = { ...prev };
      siswaInMassalKelas.forEach(s => {
        const cur = next[s.id] || {
          s1: null,
          s2: null,
          s3: null,
          s4: null,
          s5: null,
          s6: null,
          ujianTulis: null,
          ujianPraktik: null,
          ujianSekolah: null,
        };
        next[s.id] = { ...cur, [bulkSlotTarget]: score };
      });
      return next;
    });
    showToast(`Nilai ${score} diterapkan ke ${bulkSlotTarget.toUpperCase()} untuk ${siswaInMassalKelas.length} siswa.`);
  };

  const handleMassalPullFromRaporOrCbt = (source: 'rapor' | 'cbt') => {
    if (isReadOnly || !massalMapelName) return;
    let count = 0;
    setMassalDraft(prev => {
      const next = { ...prev };
      siswaInMassalKelas.forEach(s => {
        const cur = next[s.id] || {
          s1: null,
          s2: null,
          s3: null,
          s4: null,
          s5: null,
          s6: null,
          ujianTulis: null,
          ujianPraktik: null,
          ujianSekolah: null,
        };
        const updatedRow = { ...cur };

        if (source === 'rapor') {
          const rapors = raporList.filter(r => r.siswaId === s.id || (s.nisn && r.nisn === s.nisn));
          rapors.forEach(r => {
            const matched = r.nilaiMapel.find(nm => matchSubjectName(nm.namaMapel, massalMapelName));
            if (matched && isValidScore(matched.nilaiAkhir)) {
              const autoSlot = mapRaporToSemesterKey(r);
              const slotToUse = autoSlot || (bulkSlotTarget !== 'ujianSekolah' ? bulkSlotTarget : 's6');
              updatedRow[slotToUse] = matched.nilaiAkhir;
              count++;
            }
          });
        } else {
          const cbts = hasilUjianList.filter(
            h =>
              (h.siswaId === s.id || h.siswaNama.toLowerCase() === s.nama.toLowerCase()) &&
              matchSubjectName(h.mataPelajaran || '', massalMapelName)
          );
          if (cbts.length > 0) {
            const avgCbt = Math.round(
              cbts.reduce((acc, c) => acc + (c.nilaiTotal || 0), 0) / cbts.length
            );
            updatedRow[bulkSlotTarget] = avgCbt;
            count++;
          }
        }
        next[s.id] = updatedRow;
      });
      return next;
    });
    showToast(
      count > 0
        ? `Berhasil menarik ${count} entri nilai ${massalMapelName} dari ${source === 'rapor' ? 'Rapor Aktif' : 'Hasil CBT'}. Klik Simpan untuk menyimpan.`
        : `Belum ditemukan nilai ${massalMapelName} pada ${source === 'rapor' ? 'Rapor Aktif' : 'Hasil CBT'} kelas ini.`
    );
  };

  const handleSaveMassal = () => {
    if (isReadOnly || !massalMapelName) return;
    if (siswaInMassalKelas.length === 0) {
      showToast('Tidak ada siswa di kelas ini.');
      return;
    }

    const now = new Date().toISOString();
    const kkmNumber = Math.max(0, Math.min(100, Number(massalKkmValue) || 75));
    const matchedSubjectMeta = effectiveSubjectCatalog.find(m =>
      matchSubjectName(m.namaMapel, massalMapelName)
    );

    setNilaiSemesterList(prev => {
      const mapBySiswaId = new Map<string, RekapNilaiSemesterSiswa>();
      prev.forEach(item => mapBySiswaId.set(item.siswaId, item));

      siswaInMassalKelas.forEach(siswa => {
        const draftRow = massalDraft[siswa.id];
        if (!draftRow) return;

        const baseRecord = mapBySiswaId.get(siswa.id) || buildRecordForStudent(siswa);
        const existingIdx = baseRecord.nilaiMapel.findIndex(m =>
          matchSubjectName(m.namaMapel, massalMapelName)
        );
        const updatedNilaiMapel = [...baseRecord.nilaiMapel];
        const combinedUs = computeCombinedUsScore(
          draftRow.ujianTulis,
          draftRow.ujianPraktik,
          draftRow.ujianSekolah,
          baseRecord.bobotUsTulisPersen ?? 60,
          baseRecord.bobotUsPraktikPersen ?? 40
        );

        const newSubjectPayload: NilaiMapelSemesterItem = {
          mapelId:
            existingIdx >= 0
              ? updatedNilaiMapel[existingIdx].mapelId
              : matchedSubjectMeta?.id || `mapel-${Date.now()}`,
          namaMapel:
            existingIdx >= 0
              ? updatedNilaiMapel[existingIdx].namaMapel
              : matchedSubjectMeta?.namaMapel || massalMapelName,
          kelompok:
            existingIdx >= 0
              ? updatedNilaiMapel[existingIdx].kelompok || inferKelompokMapel(massalMapelName)
              : matchedSubjectMeta?.kelompok || inferKelompokMapel(massalMapelName),
          kkm: kkmNumber,
          s1: draftRow.s1,
          s2: draftRow.s2,
          s3: draftRow.s3,
          s4: draftRow.s4,
          s5: draftRow.s5,
          s6: draftRow.s6,
          ujianTulis: draftRow.ujianTulis,
          ujianPraktik: draftRow.ujianPraktik,
          ujianSekolah: combinedUs,
        };

        if (existingIdx >= 0) {
          updatedNilaiMapel[existingIdx] = newSubjectPayload;
        } else {
          updatedNilaiMapel.push(newSubjectPayload);
        }

        mapBySiswaId.set(siswa.id, {
          ...baseRecord,
          siswaId: siswa.id,
          siswaNama: siswa.nama,
          nisn: siswa.nisn || '-',
          nis: siswa.nis || '-',
          kelasAktif: siswa.kelas || '-',
          nilaiMapel: updatedNilaiMapel,
          updatedAt: now,
        });
      });

      return Array.from(mapBySiswaId.values());
    });

    showToast(
      `Nilai Semester 1–6 mapel "${massalMapelName}" (KKM ${kkmNumber}) untuk ${siswaInMassalKelas.length} siswa berhasil disimpan!`
    );
  };

  // Mode 2B: Save Per Semester (All subjects x All students)
  const handleSemGridQuickFillSubject = () => {
    if (isReadOnly || !semGridQuickMapel) return;
    const score = parseScoreInput(semGridQuickScore);
    if (score === null) {
      showToast('Masukkan nilai angka 0–100 yang valid.');
      return;
    }
    setSemGridDraft(prev => {
      const next = { ...prev };
      siswaInMassalKelas.forEach(s => {
        next[s.id] = {
          ...(next[s.id] || {}),
          [semGridQuickMapel]: score,
        };
      });
      return next;
    });
    showToast(`Nilai ${score} diterapkan ke ${semGridQuickMapel} (${semGridSlot.toUpperCase()}).`);
  };

  const handleSemGridSaveAll = () => {
    if (isReadOnly || siswaInMassalKelas.length === 0) return;
    const now = new Date().toISOString();

    setNilaiSemesterList(prev => {
      const bySiswaId = new Map<string, RekapNilaiSemesterSiswa>();
      prev.forEach(r => bySiswaId.set(r.siswaId, r));

      siswaInMassalKelas.forEach(siswa => {
        const studentRow = semGridDraft[siswa.id];
        if (!studentRow) return;
        const base = bySiswaId.get(siswa.id) || buildRecordForStudent(siswa);
        const updatedMapel = base.nilaiMapel.map(m => {
          const matchingCol = Object.keys(studentRow).find(k => matchSubjectName(k, m.namaMapel));
          if (!matchingCol) return m;
          return {
            ...m,
            [semGridSlot]: studentRow[matchingCol],
          };
        });

        bySiswaId.set(siswa.id, {
          ...base,
          siswaId: siswa.id,
          siswaNama: siswa.nama,
          nisn: siswa.nisn || '-',
          nis: siswa.nis || '-',
          kelasAktif: siswa.kelas || '-',
          nilaiMapel: updatedMapel,
          updatedAt: now,
        });
      });

      return Array.from(bySiswaId.values());
    });

    showToast(
      `Semua nilai mata pelajaran (${semGridSlot.toUpperCase()}) untuk ${siswaInMassalKelas.length} siswa kelas ${massalKelas} berhasil disimpan!`
    );
  };

  // CSV Template Download & Import (Mode 2)
  const handleDownloadCsvTemplate = () => {
    if (massalSubMode === 'per_mapel') {
      const headers = ['NISN', 'Nama Siswa', 'Kelas', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'US'];
      const rows = siswaInMassalKelas.map(s => {
        const row = massalDraft[s.id];
        return [
          `"${s.nisn || s.nis || ''}"`,
          `"${s.nama.replace(/"/g, '""')}"`,
          `"${s.kelas || ''}"`,
          row?.s1 ?? '',
          row?.s2 ?? '',
          row?.s3 ?? '',
          row?.s4 ?? '',
          row?.s5 ?? '',
          row?.s6 ?? '',
          row?.ujianSekolah ?? '',
        ].join(',');
      });
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Template_${massalMapelName.replace(/\s+/g, '_')}_${massalKelas.replace(/\s+/g, '_')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Template CSV "${massalMapelName}" berhasil diunduh!`);
      return;
    }

    const subjNames = effectiveSubjectCatalog.map(s => s.namaMapel);
    const headers = ['NISN', 'Nama Siswa', 'Kelas', ...subjNames.map(n => `"${n.replace(/"/g, '""')}"`)];
    const rows = siswaInMassalKelas.map(s => {
      const gridRow = semGridDraft[s.id] || {};
      return [
        `"${s.nisn || s.nis || ''}"`,
        `"${s.nama.replace(/"/g, '""')}"`,
        `"${s.kelas || ''}"`,
        ...subjNames.map(n => gridRow[n] ?? ''),
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Template_${semGridSlot.toUpperCase()}_${massalKelas.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Template CSV ${semGridSlot.toUpperCase()} seluruh mapel berhasil diunduh!`);
  };

  const handleImportCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseCsvLines(text);
      if (parsed.length < 2) {
        showToast('File CSV kosong atau tidak memiliki baris data.');
        return;
      }

      const headers = parsed[0].map(h => h.trim());
      const headersLower = headers.map(h => h.toLowerCase());
      const nisnIdx = headersLower.findIndex(h => h === 'nisn' || h === 'nis');
      const namaIdx = headersLower.findIndex(h => h.includes('nama'));

      if (nisnIdx === -1 && namaIdx === -1) {
        showToast('Kolom "NISN" atau "Nama Siswa" tidak ditemukan di baris header CSV.');
        return;
      }

      const findStudentMatch = (cells: string[]) => {
        const csvNisn = nisnIdx >= 0 ? (cells[nisnIdx] || '').trim().toLowerCase() : '';
        const csvNama = namaIdx >= 0 ? (cells[namaIdx] || '').trim().toLowerCase() : '';
        return siswaInMassalKelas.find(
          s =>
            (csvNisn && ((s.nisn || '').toLowerCase() === csvNisn || (s.nis || '').toLowerCase() === csvNisn)) ||
            (csvNama && s.nama.toLowerCase() === csvNama)
        );
      };

      const isMultiSemMapelFormat = ['s1', 's2', 's3', 's4', 's5', 's6'].some(k =>
        headersLower.includes(k)
      );

      let matchedStudents = 0;

      if (massalSubMode === 'per_mapel' || isMultiSemMapelFormat) {
        const slotCols: Array<[keyof typeof massalDraft[string], number]> = [
          ['s1', headersLower.findIndex(h => h === 's1' || h === 'sem 1' || h === 'semester 1')],
          ['s2', headersLower.findIndex(h => h === 's2' || h === 'sem 2' || h === 'semester 2')],
          ['s3', headersLower.findIndex(h => h === 's3' || h === 'sem 3' || h === 'semester 3')],
          ['s4', headersLower.findIndex(h => h === 's4' || h === 'sem 4' || h === 'semester 4')],
          ['s5', headersLower.findIndex(h => h === 's5' || h === 'sem 5' || h === 'semester 5')],
          ['s6', headersLower.findIndex(h => h === 's6' || h === 'sem 6' || h === 'semester 6')],
          ['ujianSekolah', headersLower.findIndex(h => h === 'us' || h === 'ujian sekolah')],
        ];

        setMassalDraft(prev => {
          const next = { ...prev };
          parsed.slice(1).forEach(cells => {
            const student = findStudentMatch(cells);
            if (!student) return;
            matchedStudents++;
            const cur = next[student.id] || {
              s1: null,
              s2: null,
              s3: null,
              s4: null,
              s5: null,
              s6: null,
              ujianTulis: null,
              ujianPraktik: null,
              ujianSekolah: null,
            };
            const updated = { ...cur };
            slotCols.forEach(([slot, colIdx]) => {
              if (colIdx >= 0 && cells[colIdx] !== undefined) {
                const val = parseScoreInput(cells[colIdx]);
                if (val !== null) updated[slot] = val;
              }
            });
            next[student.id] = updated;
          });
          return next;
        });
        showToast(
          matchedStudents > 0
            ? `Import CSV berhasil untuk ${matchedStudents} siswa! Klik Simpan untuk menyimpan ke database.`
            : 'Tidak ada siswa yang cocok dengan kelas terpilih pada file CSV.'
        );
      } else {
        // Per-semester multi-subject CSV import
        setSemGridDraft(prev => {
          const next = { ...prev };
          parsed.slice(1).forEach(cells => {
            const student = findStudentMatch(cells);
            if (!student) return;
            matchedStudents++;
            const row = { ...(next[student.id] || {}) };
            headers.forEach((headerName, colIdx) => {
              if (colIdx === nisnIdx || colIdx === namaIdx || headerName.toLowerCase() === 'kelas') return;
              const matchedSubj = effectiveSubjectCatalog.find(m =>
                matchSubjectName(m.namaMapel, headerName)
              );
              if (matchedSubj && cells[colIdx] !== undefined) {
                const val = parseScoreInput(cells[colIdx]);
                if (val !== null) row[matchedSubj.namaMapel] = val;
              }
            });
            next[student.id] = row;
          });
          return next;
        });
        showToast(
          matchedStudents > 0
            ? `Import CSV ${semGridSlot.toUpperCase()} berhasil untuk ${matchedStudents} siswa! Klik Simpan Semua Mapel.`
            : 'Tidak ada siswa atau nama mapel yang cocok di CSV.'
        );
      }
    };
    reader.readAsText(file);
  };

  // Mode 4: Sync ALL students + Evaluate & Save Leger batch
  const handleSyncAllFromRapor = () => {
    if (isReadOnly) return;
    if (siswaList.length === 0) {
      showToast('Data siswa masih kosong.');
      return;
    }
    const now = new Date().toISOString();
    let updatedStudents = 0;

    setNilaiSemesterList(prev => {
      const bySiswaId = new Map<string, RekapNilaiSemesterSiswa>();
      prev.forEach(r => bySiswaId.set(r.siswaId, r));

      siswaList.forEach(siswa => {
        const studentRapors = raporList.filter(
          r => r.siswaId === siswa.id || (siswa.nisn && r.nisn === siswa.nisn)
        );
        const studentCbts = hasilUjianList.filter(
          h => h.siswaId === siswa.id || h.siswaNama.toLowerCase() === siswa.nama.toLowerCase()
        );
        if (studentRapors.length === 0 && (!syncIncludeCbtToUs || studentCbts.length === 0)) return;

        const base = bySiswaId.get(siswa.id) || buildRecordForStudent(siswa, false);
        const clonedMapel = base.nilaiMapel.map(m => ({ ...m }));
        let touched = false;

        studentRapors.forEach(rapor => {
          const semKey = mapRaporToSemesterKey(rapor);
          if (!semKey) return;
          rapor.nilaiMapel.forEach(nm => {
            const idx = clonedMapel.findIndex(m => matchSubjectName(m.namaMapel, nm.namaMapel));
            if (idx >= 0) {
              if (isValidScore(nm.nilaiAkhir) && (syncOverwriteAll || clonedMapel[idx][semKey] == null)) {
                clonedMapel[idx] = { ...clonedMapel[idx], [semKey]: nm.nilaiAkhir };
                touched = true;
              }
            } else if (isValidScore(nm.nilaiAkhir)) {
              clonedMapel.push({
                mapelId: nm.mapelId,
                namaMapel: nm.namaMapel,
                kelompok: inferKelompokMapel(nm.namaMapel),
                kkm: nm.kkm || 75,
                s1: null,
                s2: null,
                s3: null,
                s4: null,
                s5: null,
                s6: null,
                ujianTulis: null,
                ujianPraktik: null,
                ujianSekolah: null,
                [semKey]: nm.nilaiAkhir,
              });
              touched = true;
            }
          });
        });

        if (syncIncludeCbtToUs && studentCbts.length > 0) {
          clonedMapel.forEach((m, idx) => {
            const matchedCbts = studentCbts.filter(c =>
              matchSubjectName(c.mataPelajaran || '', m.namaMapel)
            );
            if (matchedCbts.length > 0 && (syncOverwriteAll || m.ujianSekolah == null)) {
              const avgCbt = Math.round(
                matchedCbts.reduce((acc, c) => acc + (c.nilaiTotal || 0), 0) / matchedCbts.length
              );
              clonedMapel[idx] = { ...m, ujianTulis: avgCbt, ujianSekolah: avgCbt };
              touched = true;
            }
          });
        }

        if (touched) {
          updatedStudents++;
          bySiswaId.set(siswa.id, {
            ...base,
            bobotRaporPersen: globalBobotRapor,
            bobotUjianPersen: 100 - globalBobotRapor,
            standarKelulusanMinimal: globalStandarMin,
            nilaiMapel: clonedMapel,
            updatedAt: now,
          });
        }
      });

      return Array.from(bySiswaId.values());
    });

    showToast(
      updatedStudents > 0
        ? `Berhasil menyinkronkan data Rapor${syncIncludeCbtToUs ? ' & CBT' : ''} untuk ${updatedStudents} siswa!`
        : 'Tidak ada data baru untuk disinkronkan pada mode yang dipilih.'
    );
  };

  const handleAutoEvaluateClassStatuses = () => {
    if (isReadOnly) return;
    const nextOverrides: Record<string, RekapNilaiSemesterSiswa['statusKelulusan']> = {
      ...statusOverrides,
    };
    legerRows.forEach(r => {
      nextOverrides[r.siswa.id] = r.summary.recommendedStatus;
    });
    setStatusOverrides(nextOverrides);
    showToast(
      `Status kelulusan otomatis dievaluasi untuk ${legerRows.length} siswa (Standar ${globalStandarMin}). Klik Simpan Perubahan Leger.`
    );
  };

  const handleSaveLegerBatchChanges = () => {
    if (isReadOnly || legerRows.length === 0) return;
    const now = new Date().toISOString();
    setNilaiSemesterList(prev => {
      const bySiswaId = new Map<string, RekapNilaiSemesterSiswa>();
      prev.forEach(r => bySiswaId.set(r.siswaId, r));

      legerRows.forEach(({ siswa, record }) => {
        bySiswaId.set(siswa.id, {
          ...record,
          bobotRaporPersen: globalBobotRapor,
          bobotUjianPersen: 100 - globalBobotRapor,
          standarKelulusanMinimal: globalStandarMin,
          statusKelulusan: statusOverrides[siswa.id] || record.statusKelulusan,
          updatedAt: now,
        });
      });

      return Array.from(bySiswaId.values());
    });
    setStatusOverrides({});
    showToast(`Bobot formula & status kelulusan ${legerRows.length} siswa berhasil disimpan!`);
  };

  // Export CSV (all modes)
  const handleExportCsv = () => {
    if (viewMode === 'per_siswa' && draftRecord && draftSummary) {
      const headers = [
        'No',
        'Kelompok',
        'Mata Pelajaran',
        'KKM',
        'Sem 1 (VII-1)',
        'Sem 2 (VII-2)',
        'Sem 3 (VIII-1)',
        'Sem 4 (VIII-2)',
        'Sem 5 (IX-1)',
        'Sem 6 (IX-2)',
        'Rata S1-S5',
        'Rata S1-S6',
        'US Tulis',
        'US Praktik',
        'Ujian Sekolah',
        'Nilai Akhir',
        'Predikat',
      ];
      const rows = draftRecord.nilaiMapel.map((m, idx) => {
        const st = computeMapelStats(
          m,
          draftSummary.bobotRapor,
          draftSummary.bobotUjian,
          draftSummary.bobotUsTulis,
          draftSummary.bobotUsPraktik
        );
        return [
          idx + 1,
          `"${m.kelompok || 'Kelompok A (Umum / Wajib)'}"`,
          `"${m.namaMapel.replace(/"/g, '""')}"`,
          m.kkm,
          m.s1 ?? '',
          m.s2 ?? '',
          m.s3 ?? '',
          m.s4 ?? '',
          m.s5 ?? '',
          m.s6 ?? '',
          st.avgS1S5 ?? '',
          st.avgS1S6 ?? '',
          m.ujianTulis ?? '',
          m.ujianPraktik ?? '',
          st.effectiveUs ?? '',
          st.nilaiAkhir ?? '',
          st.predikat,
        ].join(',');
      });
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Transkrip_S1_S6_${draftRecord.siswaNama.replace(/\s+/g, '_')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`CSV transkrip ${draftRecord.siswaNama} berhasil diunduh!`);
      return;
    }

    if (viewMode === 'analisis_mapel') {
      const headers = [
        'No',
        'Mata Pelajaran',
        'KKM',
        'S1',
        'S2',
        'S3',
        'S4',
        'S5',
        'S6',
        'US',
        'Rata Akhir',
        'Min',
        'Max',
        'Tuntas KKM',
        'Persen Tuntas',
      ];
      const rows = subjectAnalyticsRows.map(r =>
        [
          r.no,
          `"${r.subj.namaMapel.replace(/"/g, '""')}"`,
          r.subj.kkm,
          r.semAvgs.s1 ?? '',
          r.semAvgs.s2 ?? '',
          r.semAvgs.s3 ?? '',
          r.semAvgs.s4 ?? '',
          r.semAvgs.s5 ?? '',
          r.semAvgs.s6 ?? '',
          r.usAvg ?? '',
          r.avgNa ?? '',
          r.minNa ?? '',
          r.maxNa ?? '',
          `${r.passCount}/${r.evaluatedCount}`,
          `${r.passPct}%`,
        ].join(',')
      );
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Analisis_Mapel_S1_S6_${selectedKelas.replace(/\s+/g, '_')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Statistik Analisis Mapel Semester 1–6 berhasil diekspor!');
      return;
    }

    const headers = [
      'Peringkat',
      'Nama Siswa',
      'NISN',
      'Kelas',
      'Sem 1 (VII-1)',
      'Sem 2 (VII-2)',
      'Sem 3 (VIII-1)',
      'Sem 4 (VIII-2)',
      'Sem 5 (IX-1)',
      'Sem 6 (IX-2)',
      'Rata S1-S5',
      'Rata S1-S6',
      'Rata US',
      'Nilai Akhir',
      'Status Kelulusan',
    ];
    const rows = legerRows.map(r =>
      [
        r.rank,
        `"${r.siswa.nama.replace(/"/g, '""')}"`,
        `"${r.siswa.nisn || '-'}"`,
        `"${r.siswa.kelas || '-'}"`,
        r.summary.perSemester.s1 ?? '',
        r.summary.perSemester.s2 ?? '',
        r.summary.perSemester.s3 ?? '',
        r.summary.perSemester.s4 ?? '',
        r.summary.perSemester.s5 ?? '',
        r.summary.perSemester.s6 ?? '',
        r.summary.avgS1S5 ?? '',
        r.summary.avgS1S6 ?? '',
        r.summary.avgUjianSekolah ?? '',
        r.summary.avgNilaiAkhir ?? '',
        r.record.statusKelulusan || 'Proses',
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_Nilai_S1_S6_${selectedKelas.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Rekap Nilai Semester 1–6 berhasil diekspor ke CSV!');
  };

  // Hidden iframe print (no window.open / window.alert)
  const handlePrintViaIframe = (landscape: boolean) => {
    const contentEl = printContentRef.current;
    if (!contentEl) return;

    const existingFrame = document.getElementById('pengolahan-semester-print-frame');
    if (existingFrame) existingFrame.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'pengolahan-semester-print-frame';
    iframe.className = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      showToast('Gagal menyiapkan pratinjau cetak.');
      return;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <base href="${window.location.origin}/" />
          <title>Rekap Nilai Semester 1 - 6</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @page {
              size: A4 ${landscape ? 'landscape' : 'portrait'};
              margin: 12mm;
            }
            body {
              font-family: Arial, Helvetica, sans-serif;
              color: #000000;
              background: #ffffff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            table, th, td {
              border-color: #1e293b !important;
            }
          </style>
        </head>
        <body class="p-4">
          ${contentEl.innerHTML}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => iframe.remove(), 1500);
      }
    }, 550);
  };

  const draftSummary = useMemo(
    () => (draftRecord ? computeStudentSummary(draftRecord) : null),
    [draftRecord]
  );

  // SVG Trend Chart points for selected student
  const trendChartPoints = useMemo(() => {
    if (!draftSummary) return { pointsStr: '', coords: [] as Array<{ x: number; y: number; label: string; val: number | null }> };
    const xSteps = [40, 108, 176, 244, 312, 380];
    const coords = SEMESTER_DEFINITIONS.map((sd, idx) => {
      const val = draftSummary.perSemester[sd.key];
      const clamped = val !== null ? Math.max(50, Math.min(100, val)) : null;
      const y = clamped !== null ? 92 - ((clamped - 50) / 50) * 76 : 0;
      return { x: xSteps[idx], y, label: sd.shortLabel, val };
    });
    const validCoords = coords.filter(c => c.val !== null);
    const pointsStr = validCoords.map(c => `${c.x},${c.y.toFixed(1)}`).join(' ');
    return { pointsStr, coords };
  }, [draftSummary]);

  const isLight = theme === 'light';

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Hidden CSV Input */}
      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleImportCsvFile}
        className="hidden"
      />

      {/* Header Banner */}
      <div
        className={`rounded-2xl border p-5 shadow-sm transition-colors ${
          isLight
            ? 'bg-gradient-to-br from-white via-indigo-50/40 to-emerald-50/40 border-slate-200'
            : 'bg-slate-900/75 border-slate-800'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-600/15 text-indigo-500 border border-indigo-500/25">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Pengolahan Nilai Semester 1 – 6 (Kelas VII – IX)
              </h3>
              <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25">
                Transkrip, PPDB & SKL Kelulusan
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isStudent
                ? 'Pantau riwayat perkembangan nilai akademik Anda dari Kelas VII (Sem 1–2), Kelas VIII (Sem 3–4), hingga Kelas IX (Sem 5–6) serta cetak transkrip resmi.'
                : 'Pengolahan nilai lintas semester (S1–S6), input massal per mapel maupun per semester, import/export CSV, analisis ketuntasan mapel, dan cetak SKL / Transkrip resmi.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            {viewMode === 'per_siswa' && (
              <>
                <button
                  type="button"
                  onClick={() => setPrintPreviewMode('transkrip')}
                  className="px-3.5 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Transkrip S1–S6</span>
                </button>
                {!isStudent && (
                  <button
                    type="button"
                    onClick={() => setPrintPreviewMode('skl')}
                    className="px-3.5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Cetak SKL</span>
                  </button>
                )}
              </>
            )}

            {viewMode !== 'per_siswa' && (
              <>
                <button
                  type="button"
                  onClick={() => setPrintPreviewMode('leger_ppdb')}
                  className="px-3.5 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Leger PPDB (S1–S5)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPreviewMode('leger_s1s6')}
                  className="px-3.5 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Leger S1–S6</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase text-slate-400">Siswa Terfilter</p>
            <p className="text-lg font-black text-slate-900 dark:text-white">{classDashboardKpi.total}</p>
          </div>
          <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase text-slate-400">Lengkap 6 Sem</p>
            <p className="text-lg font-black text-violet-600 dark:text-violet-400">
              {classDashboardKpi.complete6Count}{' '}
              <span className="text-xs font-semibold text-slate-400">/ {classDashboardKpi.total}</span>
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase text-slate-400">Rata S1–S5 (PPDB)</p>
            <p className="text-lg font-black text-sky-600 dark:text-sky-400">
              {classDashboardKpi.avgS1S5 !== null ? classDashboardKpi.avgS1S5.toFixed(2) : '-'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase text-slate-400">Rata S1–S6 (SKL)</p>
            <p className="text-lg font-black text-indigo-600 dark:text-indigo-400">
              {classDashboardKpi.avgS1S6 !== null ? classDashboardKpi.avgS1S6.toFixed(2) : '-'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase text-slate-400">Rata Nilai Akhir</p>
            <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {classDashboardKpi.avgNA !== null ? classDashboardKpi.avgNA.toFixed(2) : '-'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <p className="text-[10px] font-bold uppercase text-slate-400">Tuntas ({'>='}{globalStandarMin})</p>
            <p className="text-lg font-black text-amber-600 dark:text-amber-400">
              {classDashboardKpi.passPct}%{' '}
              <span className="text-xs font-semibold text-slate-400">({classDashboardKpi.passingCount})</span>
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        {!isStudent && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-950/70 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('per_siswa')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'per_siswa'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Transkrip & Pengolahan Siswa</span>
              </button>

              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setViewMode('massal_mapel')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === 'massal_mapel'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Input Massal & Import CSV</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setViewMode('analisis_mapel')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'analisis_mapel'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Analisis Mapel S1–S6</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('leger_kelulusan')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'leger_kelulusan'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Leger, PPDB & Kelulusan</span>
              </button>
            </div>

            {!isReadOnly && (
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncOverwriteAll}
                    onChange={e => setSyncOverwriteAll(e.target.checked)}
                    className="rounded text-indigo-600 cursor-pointer"
                  />
                  <span>Timpa Nilai Ada</span>
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncIncludeCbtToUs}
                    onChange={e => setSyncIncludeCbtToUs(e.target.checked)}
                    className="rounded text-indigo-600 cursor-pointer"
                  />
                  <span>CBT → US</span>
                </label>
                <button
                  type="button"
                  onClick={handleSyncAllFromRapor}
                  className="px-3 py-2 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sinkron Rapor & CBT</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MODE 1: TRANSKRIP & PENGOLAHAN PER SISWA (SEMESTER 1 - 6)             */}
      {/* ===================================================================== */}
      {viewMode === 'per_siswa' && (
        <div className="space-y-4">
          {!isStudent && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Filter Kelas
                </label>
                <div className="relative">
                  <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={selectedKelas}
                    onChange={e => setSelectedKelas(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
                  >
                    <option value="Semua">Semua Kelas ({siswaList.length})</option>
                    {availableClasses.map(cls => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Cari Siswa (Nama / NISN)
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Ketik nama atau NISN..."
                    className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400"
                  />
                </div>
              </div>

              <div className="md:col-span-6">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Pilih Siswa ({filteredSiswaList.length} tersedia)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentStudentIndex <= 0}
                    onClick={() => {
                      if (currentStudentIndex > 0) {
                        setSelectedSiswaId(filteredSiswaList[currentStudentIndex - 1].id);
                      }
                    }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                    title="Siswa Sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <select
                    value={selectedSiswaId}
                    onChange={e => setSelectedSiswaId(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs font-bold bg-indigo-50/70 dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
                  >
                    {filteredSiswaList.length === 0 ? (
                      <option value="">Tidak ada siswa ditemukan</option>
                    ) : (
                      filteredSiswaList.map((s, i) => (
                        <option key={s.id} value={s.id}>
                          {i + 1}. {s.nama} — {s.kelas} ({s.nisn || s.nis})
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    type="button"
                    disabled={currentStudentIndex < 0 || currentStudentIndex >= filteredSiswaList.length - 1}
                    onClick={() => {
                      if (currentStudentIndex < filteredSiswaList.length - 1) {
                        setSelectedSiswaId(filteredSiswaList[currentStudentIndex + 1].id);
                      }
                    }}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                    title="Siswa Berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {!draftRecord || !draftSummary ? (
            <div className="p-10 text-center bg-white dark:bg-slate-900/40 rounded-2xl border border-slate-200 dark:border-slate-800">
              <Users className="w-10 h-10 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                Belum ada data siswa yang dipilih
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                {/* Student Summary, Trend Chart & Pull Controls */}
                <div className="xl:col-span-8 p-5 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                          {draftRecord.siswaNama}
                        </h4>
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                          {draftRecord.kelasAktif}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                            draftRecord.statusKelulusan === 'Lulus'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                              : draftRecord.statusKelulusan === 'Belum Lulus'
                              ? 'bg-rose-500/15 text-rose-500 border-rose-500/25'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25'
                          }`}
                        >
                          {draftRecord.statusKelulusan || 'Proses'}
                        </span>
                        {hasUnsavedDraft && (
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                            Belum Disimpan
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        NISN: <span className="font-mono font-semibold">{draftRecord.nisn}</span> • NIS:{' '}
                        <span className="font-mono font-semibold">{draftRecord.nis}</span> • Terisi:{' '}
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          {draftSummary.filledSemesterCount}/6 Semester
                        </span>{' '}
                        • Mapel {'<'} KKM:{' '}
                        <span
                          className={`font-bold ${
                            draftSummary.belowKkmCount > 0 ? 'text-rose-500' : 'text-emerald-500'
                          }`}
                        >
                          {draftSummary.belowKkmCount}
                        </span>
                      </p>
                    </div>

                    {!isReadOnly && (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={pullTargetSlot}
                          onChange={e =>
                            setPullTargetSlot(e.target.value as 'auto' | SemesterKey | 'ujianSekolah' | 'ujianTulis')
                          }
                          className="px-2.5 py-1.5 text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          <option value="auto">Tarik Otomatis (Kelas Rapor)</option>
                          {SEMESTER_DEFINITIONS.map(sd => (
                            <option key={sd.key} value={sd.key}>
                              Tarik ke {sd.shortLabel} ({sd.kelasLabel})
                            </option>
                          ))}
                          <option value="ujianTulis">Tarik CBT ke US Tulis</option>
                          <option value="ujianSekolah">Tarik CBT ke Nilai US</option>
                        </select>
                        <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pullOverwrite}
                            onChange={e => setPullOverwrite(e.target.checked)}
                            className="rounded text-indigo-600 cursor-pointer"
                          />
                          <span>Timpa</span>
                        </label>
                        <button
                          type="button"
                          onClick={handlePullFromRaporForStudent}
                          className="px-3 py-1.5 text-[11px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Tarik Nilai</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveDraftRecord}
                          className="px-3.5 py-1.5 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Nilai</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 6 Semester Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {SEMESTER_DEFINITIONS.map((sd, i) => {
                      const val = draftSummary.perSemester[sd.key];
                      const prevKey = i > 0 ? SEMESTER_DEFINITIONS[i - 1].key : null;
                      const prevVal = prevKey ? draftSummary.perSemester[prevKey] : null;
                      const delta = val !== null && prevVal !== null ? roundTwo(val - prevVal) : null;
                      const pct = val !== null ? Math.min(100, Math.max(0, val)) : 0;

                      return (
                        <div
                          key={sd.key}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-extrabold uppercase text-indigo-600 dark:text-indigo-400">
                                {sd.shortLabel}
                              </span>
                              {delta !== null && (
                                <span
                                  className={`text-[10px] font-bold ${
                                    delta > 0
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : delta < 0
                                      ? 'text-rose-500'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {delta > 0 ? `+${delta}` : delta}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              {sd.kelasLabel}
                            </p>
                          </div>

                          <div>
                            <div className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                              {val !== null ? val.toFixed(2) : '-'}
                            </div>
                            <svg
                              viewBox="0 0 100 6"
                              preserveAspectRatio="none"
                              className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mt-1.5"
                            >
                              <rect
                                x="0"
                                y="0"
                                height="6"
                                width={pct}
                                rx="3"
                                className={
                                  pct >= 88
                                    ? 'fill-emerald-500'
                                    : pct >= 75
                                    ? 'fill-indigo-500'
                                    : pct > 0
                                    ? 'fill-amber-500'
                                    : 'fill-transparent'
                                }
                              />
                            </svg>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* SVG Trajectory Line Chart S1 -> S6 */}
                  <div className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
                        Grafik Tren Perkembangan Nilai (Semester 1 – 6)
                      </span>
                      <span className="text-[10px] text-slate-400">Skala 50 – 100</span>
                    </div>
                    <svg viewBox="0 0 420 112" className="w-full h-24">
                      {/* Grid Lines */}
                      {[20, 44, 68, 92].map((y, idx) => (
                        <g key={y}>
                          <line
                            x1="28"
                            y1={y}
                            x2="400"
                            y2={y}
                            stroke="currentColor"
                            strokeOpacity="0.12"
                            strokeDasharray="3 3"
                            className="text-slate-400"
                          />
                          <text
                            x="4"
                            y={y + 3}
                            fontSize="8"
                            className="fill-slate-400 font-mono"
                          >
                            {100 - idx * 16}
                          </text>
                        </g>
                      ))}
                      {trendChartPoints.pointsStr && (
                        <polyline
                          fill="none"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={trendChartPoints.pointsStr}
                          className="stroke-indigo-500"
                        />
                      )}
                      {trendChartPoints.coords.map(c => (
                        <g key={c.label}>
                          <text
                            x={c.x}
                            y="107"
                            textAnchor="middle"
                            fontSize="9"
                            className="fill-slate-500 dark:fill-slate-400 font-bold"
                          >
                            {c.label}
                          </text>
                          {c.val !== null && (
                            <>
                              <circle
                                cx={c.x}
                                cy={c.y}
                                r="4.5"
                                className="fill-indigo-600 stroke-white dark:stroke-slate-900"
                                strokeWidth="1.5"
                              />
                              <text
                                x={c.x}
                                y={Math.max(11, c.y - 7)}
                                textAnchor="middle"
                                fontSize="8.5"
                                className="fill-slate-800 dark:fill-slate-200 font-bold"
                              >
                                {c.val.toFixed(1)}
                              </text>
                            </>
                          )}
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>

                {/* Right Card: Formula, SKL & Final Grade */}
                <div className="xl:col-span-4 p-5 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                        Pengolahan & Kelulusan
                      </span>
                    </div>
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={handleAutoEvaluateStudentStatus}
                        className="px-2 py-1 text-[10px] font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Auto Evaluasi</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/50">
                      <p className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                        Rata S1–S5 (PPDB)
                      </p>
                      <p className="text-lg font-black text-sky-900 dark:text-sky-100">
                        {draftSummary.avgS1S5 !== null ? draftSummary.avgS1S5.toFixed(2) : '-'}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/50">
                      <p className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                        Rata S1–S6 (SKL)
                      </p>
                      <p className="text-lg font-black text-indigo-900 dark:text-indigo-100">
                        {draftSummary.avgS1S6 !== null ? draftSummary.avgS1S6.toFixed(2) : '-'}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50">
                      <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        Rata Ujian Sekolah
                      </p>
                      <p className="text-lg font-black text-amber-900 dark:text-amber-100">
                        {draftSummary.avgUjianSekolah !== null
                          ? draftSummary.avgUjianSekolah.toFixed(2)
                          : '-'}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50">
                      <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Nilai Akhir Ijazah
                      </p>
                      <p className="text-lg font-black text-emerald-700 dark:text-emerald-300">
                        {draftSummary.avgNilaiAkhir !== null
                          ? draftSummary.avgNilaiAkhir.toFixed(2)
                          : '-'}
                      </p>
                    </div>
                  </div>

                  {/* Weight & SKL Controls */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                          Bobot Rapor ({draftSummary.bobotRapor}%) : US ({draftSummary.bobotUjian}%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={isReadOnly}
                          value={draftSummary.bobotRapor}
                          onChange={e => {
                            const rW = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                            setDraftRecord(prev =>
                              prev
                                ? { ...prev, bobotRaporPersen: rW, bobotUjianPersen: 100 - rW }
                                : prev
                            );
                            setHasUnsavedDraft(true);
                          }}
                          className="w-full px-2.5 py-1.5 text-[11px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                          Standar Kelulusan
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={isReadOnly}
                          value={draftSummary.standarMin}
                          onChange={e => {
                            const minVal = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                            setDraftRecord(prev =>
                              prev ? { ...prev, standarKelulusanMinimal: minVal } : prev
                            );
                            setHasUnsavedDraft(true);
                          }}
                          className="w-full px-2.5 py-1.5 text-[11px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                        Status Kelulusan
                      </label>
                      <select
                        disabled={isReadOnly}
                        value={draftRecord.statusKelulusan || 'Proses'}
                        onChange={e => {
                          setDraftRecord(prev =>
                            prev
                              ? {
                                  ...prev,
                                  statusKelulusan: e.target.value as RekapNilaiSemesterSiswa['statusKelulusan'],
                                }
                              : prev
                          );
                          setHasUnsavedDraft(true);
                        }}
                        className="w-full px-2.5 py-1.5 text-[11px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white disabled:opacity-60"
                      >
                        <option value="Proses">Dalam Proses</option>
                        <option value="Lulus">Lulus</option>
                        <option value="Lulus Bersyarat">Lulus Bersyarat</option>
                        <option value="Belum Lulus">Belum Lulus</option>
                        <option value="Belum Ditentukan">Belum Ditentukan</option>
                      </select>
                    </div>

                    {!isReadOnly && (
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showUsBreakdown}
                            onChange={e => setShowUsBreakdown(e.target.checked)}
                            className="rounded text-indigo-600 cursor-pointer"
                          />
                          <span>Rinci US (Tulis + Praktik)</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowSklPanel(v => !v)}
                          className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer flex items-center gap-1"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>{showSklPanel ? 'Tutup Info SKL' : 'Info Surat SKL'}</span>
                        </button>
                      </div>
                    )}

                    {showSklPanel && !isReadOnly && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 text-[11px]">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block font-bold text-slate-500 mb-0.5">Nomor Surat SKL</label>
                            <input
                              type="text"
                              value={draftRecord.nomorSuratSkl || ''}
                              onChange={e => {
                                setDraftRecord(p => (p ? { ...p, nomorSuratSkl: e.target.value } : p));
                                setHasUnsavedDraft(true);
                              }}
                              className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-500 mb-0.5">Tanggal Terbit SKL</label>
                            <input
                              type="date"
                              value={draftRecord.tanggalTerbitSkl || ''}
                              onChange={e => {
                                setDraftRecord(p => (p ? { ...p, tanggalTerbitSkl: e.target.value } : p));
                                setHasUnsavedDraft(true);
                              }}
                              className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <div>
                            <label className="block font-bold text-slate-500 mb-0.5">TA Kls VII</label>
                            <input
                              type="text"
                              value={draftRecord.tahunAjaranS1S2 || ''}
                              onChange={e => {
                                setDraftRecord(p => (p ? { ...p, tahunAjaranS1S2: e.target.value } : p));
                                setHasUnsavedDraft(true);
                              }}
                              className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-500 mb-0.5">TA Kls VIII</label>
                            <input
                              type="text"
                              value={draftRecord.tahunAjaranS3S4 || ''}
                              onChange={e => {
                                setDraftRecord(p => (p ? { ...p, tahunAjaranS3S4: e.target.value } : p));
                                setHasUnsavedDraft(true);
                              }}
                              className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-500 mb-0.5">TA Kls IX</label>
                            <input
                              type="text"
                              value={draftRecord.tahunAjaranS5S6 || ''}
                              onChange={e => {
                                setDraftRecord(p => (p ? { ...p, tahunAjaranS5S6: e.target.value } : p));
                                setHasUnsavedDraft(true);
                              }}
                              className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-500 mb-0.5">Catatan Kelulusan</label>
                          <input
                            type="text"
                            value={draftRecord.catatanKelulusan || ''}
                            onChange={e => {
                              setDraftRecord(p => (p ? { ...p, catatanKelulusan: e.target.value } : p));
                              setHasUnsavedDraft(true);
                            }}
                            placeholder="Catatan resmi SKL / Wali Kelas..."
                            className="w-full px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Main Subject Grade Matrix */}
              <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                      Matriks Nilai Mata Pelajaran Semester 1 – 6 ({draftRecord.nilaiMapel.length} Mapel)
                    </span>
                  </div>
                  {!isReadOnly && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={newSubjectKelompok}
                        onChange={e =>
                          setNewSubjectKelompok(
                            e.target.value as 'Kelompok A (Umum / Wajib)' | 'Kelompok B (Pilihan / Mulok)'
                          )
                        }
                        className="px-2 py-1 text-[11px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      >
                        <option value="Kelompok A (Umum / Wajib)">Kel. A (Wajib)</option>
                        <option value="Kelompok B (Pilihan / Mulok)">Kel. B (Mulok)</option>
                      </select>
                      <input
                        type="text"
                        value={newSubjectName}
                        onChange={e => setNewSubjectName(e.target.value)}
                        placeholder="Nama mapel baru..."
                        className="px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white w-40"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={newSubjectKkm}
                        onChange={e => setNewSubjectKkm(e.target.value)}
                        title="KKM"
                        className="w-14 px-2 py-1 text-xs text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomSubject}
                        className="px-2.5 py-1 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Mapel</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-3 text-center w-10">No</th>
                        <th className="py-3 px-3 min-w-[200px]">Mata Pelajaran & Kelompok</th>
                        <th className="py-3 px-2 text-center w-16">KKM</th>
                        <th className="py-3 px-2 text-center w-20 bg-sky-50/50 dark:bg-sky-950/20">
                          Sem 1<br />
                          <span className="text-[9px] font-normal">(VII-1)</span>
                        </th>
                        <th className="py-3 px-2 text-center w-20 bg-sky-50/50 dark:bg-sky-950/20">
                          Sem 2<br />
                          <span className="text-[9px] font-normal">(VII-2)</span>
                        </th>
                        <th className="py-3 px-2 text-center w-20 bg-indigo-50/50 dark:bg-indigo-950/20">
                          Sem 3<br />
                          <span className="text-[9px] font-normal">(VIII-1)</span>
                        </th>
                        <th className="py-3 px-2 text-center w-20 bg-indigo-50/50 dark:bg-indigo-950/20">
                          Sem 4<br />
                          <span className="text-[9px] font-normal">(VIII-2)</span>
                        </th>
                        <th className="py-3 px-2 text-center w-20 bg-purple-50/50 dark:bg-purple-950/20">
                          Sem 5<br />
                          <span className="text-[9px] font-normal">(IX-1)</span>
                        </th>
                        <th className="py-3 px-2 text-center w-20 bg-purple-50/50 dark:bg-purple-950/20">
                          Sem 6<br />
                          <span className="text-[9px] font-normal">(IX-2)</span>
                        </th>
                        {showUsBreakdown && !isReadOnly && (
                          <>
                            <th className="py-3 px-2 text-center w-20 bg-amber-50/40 dark:bg-amber-950/15">
                              US Tulis<br />
                              <span className="text-[9px] font-normal">({draftSummary.bobotUsTulis}%)</span>
                            </th>
                            <th className="py-3 px-2 text-center w-20 bg-amber-50/40 dark:bg-amber-950/15">
                              US Praktik<br />
                              <span className="text-[9px] font-normal">({draftSummary.bobotUsPraktik}%)</span>
                            </th>
                          </>
                        )}
                        <th className="py-3 px-2 text-center w-20 bg-amber-50/50 dark:bg-amber-950/20">
                          Ujian<br />
                          <span className="text-[9px] font-normal">(US)</span>
                        </th>
                        <th className="py-3 px-2 text-center w-20">Rata S1–S5</th>
                        <th className="py-3 px-2 text-center w-20">Rata S1–S6</th>
                        <th className="py-3 px-2 text-center w-20 text-emerald-600 dark:text-emerald-400">
                          Nilai Akhir
                        </th>
                        <th className="py-3 px-2 text-center w-14">Pred</th>
                        {!isReadOnly && <th className="py-3 px-2 text-center w-12">Aksi</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                      {draftRecord.nilaiMapel.map((item, idx) => {
                        const stats = computeMapelStats(
                          item,
                          draftSummary.bobotRapor,
                          draftSummary.bobotUjian,
                          draftSummary.bobotUsTulis,
                          draftSummary.bobotUsPraktik
                        );
                        const scoreFields: TargetScoreSlot[] = showUsBreakdown && !isReadOnly
                          ? ['s1', 's2', 's3', 's4', 's5', 's6', 'ujianTulis', 'ujianPraktik', 'ujianSekolah']
                          : ['s1', 's2', 's3', 's4', 's5', 's6', 'ujianSekolah'];

                        return (
                          <tr
                            key={item.mapelId + idx}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-2 px-3 text-center text-slate-400 font-semibold">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3">
                              <div className="font-bold text-slate-800 dark:text-slate-100">
                                {item.namaMapel}
                              </div>
                              {!isReadOnly ? (
                                <select
                                  value={item.kelompok || 'Kelompok A (Umum / Wajib)'}
                                  onChange={e =>
                                    handleMapelMetaChange(idx, {
                                      kelompok: e.target.value as NilaiMapelSemesterItem['kelompok'],
                                    })
                                  }
                                  className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 bg-transparent border-0 p-0 cursor-pointer focus:outline-none"
                                >
                                  <option value="Kelompok A (Umum / Wajib)">Kelompok A (Wajib)</option>
                                  <option value="Kelompok B (Pilihan / Mulok)">Kelompok B (Pilihan/Mulok)</option>
                                </select>
                              ) : (
                                <div className="text-[10px] text-slate-400">
                                  {item.kelompok || 'Kelompok A'}
                                </div>
                              )}
                            </td>
                            <td className="py-2 px-2 text-center">
                              {isReadOnly ? (
                                <span className="font-semibold text-slate-500">{item.kkm}</span>
                              ) : (
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={item.kkm}
                                  onChange={e =>
                                    handleMapelMetaChange(idx, {
                                      kkm: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                                    })
                                  }
                                  className="w-14 text-center px-1 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300"
                                />
                              )}
                            </td>

                            {scoreFields.map(field => {
                              const val = item[field];
                              const belowKkm = isValidScore(val) && val < item.kkm;
                              return (
                                <td key={field} className="py-1.5 px-1.5 text-center">
                                  {isReadOnly ? (
                                    <span
                                      className={`inline-block px-2 py-1 rounded font-bold ${
                                        belowKkm
                                          ? 'text-rose-500 bg-rose-500/10'
                                          : 'text-slate-800 dark:text-slate-100'
                                      }`}
                                    >
                                      {val !== null && val !== undefined ? val : '-'}
                                    </span>
                                  ) : (
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      step="0.1"
                                      value={val ?? ''}
                                      placeholder="-"
                                      onChange={e =>
                                        handleScoreCellChange(idx, field, e.target.value)
                                      }
                                      className={`w-16 text-center px-1.5 py-1.5 rounded-lg border text-xs font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                                        belowKkm
                                          ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                                      }`}
                                    />
                                  )}
                                </td>
                              );
                            })}

                            <td className="py-2 px-2 text-center font-bold text-sky-600 dark:text-sky-400">
                              {stats.avgS1S5 !== null ? stats.avgS1S5.toFixed(1) : '-'}
                            </td>
                            <td className="py-2 px-2 text-center font-bold text-indigo-600 dark:text-indigo-400">
                              {stats.avgS1S6 !== null ? stats.avgS1S6.toFixed(1) : '-'}
                            </td>
                            <td className="py-2 px-2 text-center font-black text-emerald-600 dark:text-emerald-400">
                              {stats.nilaiAkhir !== null ? stats.nilaiAkhir.toFixed(1) : '-'}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <span
                                className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-[11px] font-black ${
                                  stats.predikat === 'A'
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                    : stats.predikat === 'B'
                                    ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                                    : stats.predikat === 'C'
                                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                    : stats.predikat === 'D'
                                    ? 'bg-rose-500/15 text-rose-500'
                                    : 'text-slate-400'
                                }`}
                              >
                                {stats.predikat}
                              </span>
                            </td>
                            {!isReadOnly && (
                              <td className="py-2 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSubjectRow(idx)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                                  title="Hapus mapel dari siswa ini"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-100/90 dark:bg-slate-950/90 border-t-2 border-slate-200 dark:border-slate-700 text-xs font-black text-slate-900 dark:text-white">
                        <td colSpan={3} className="py-3 px-3 text-right uppercase text-[11px]">
                          Rata-Rata Keseluruhan
                        </td>
                        {(['s1', 's2', 's3', 's4', 's5', 's6'] as SemesterKey[]).map(k => (
                          <td key={k} className="py-3 px-2 text-center">
                            {draftSummary.perSemester[k] !== null
                              ? draftSummary.perSemester[k]!.toFixed(2)
                              : '-'}
                          </td>
                        ))}
                        {showUsBreakdown && !isReadOnly && (
                          <>
                            <td className="py-3 px-2 text-center text-slate-400">-</td>
                            <td className="py-3 px-2 text-center text-slate-400">-</td>
                          </>
                        )}
                        <td className="py-3 px-2 text-center text-amber-600 dark:text-amber-400">
                          {draftSummary.avgUjianSekolah !== null
                            ? draftSummary.avgUjianSekolah.toFixed(2)
                            : '-'}
                        </td>
                        <td className="py-3 px-2 text-center text-sky-600 dark:text-sky-400">
                          {draftSummary.avgS1S5 !== null ? draftSummary.avgS1S5.toFixed(2) : '-'}
                        </td>
                        <td className="py-3 px-2 text-center text-indigo-600 dark:text-indigo-400">
                          {draftSummary.avgS1S6 !== null ? draftSummary.avgS1S6.toFixed(2) : '-'}
                        </td>
                        <td className="py-3 px-2 text-center text-emerald-600 dark:text-emerald-400">
                          {draftSummary.avgNilaiAkhir !== null
                            ? draftSummary.avgNilaiAkhir.toFixed(2)
                            : '-'}
                        </td>
                        <td className="py-3 px-2 text-center">-</td>
                        {!isReadOnly && <td className="py-3 px-2" />}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: INPUT MASSAL & IMPORT CSV (PER MAPEL S1-S6 OR PER SEMESTER)   */}
      {/* ===================================================================== */}
      {viewMode === 'massal_mapel' && !isReadOnly && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setMassalSubMode('per_mapel')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    massalSubMode === 'per_mapel'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Per Mapel (Semester 1–6 + US)
                </button>
                <button
                  type="button"
                  onClick={() => setMassalSubMode('per_semester')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    massalSubMode === 'per_semester'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Per Semester (Semua Mapel Sekaligus)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Template CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => csvInputRef.current?.click()}
                  className="px-3 py-1.5 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import CSV</span>
                </button>
              </div>
            </div>

            {massalSubMode === 'per_mapel' ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Pilih Kelas
                  </label>
                  <select
                    value={massalKelas}
                    onChange={e => setMassalKelas(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
                  >
                    {availableClasses.map(cls => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                    <option value="Semua">Semua Kelas</option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Mata Pelajaran & KKM
                  </label>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={massalMapelName}
                      onChange={e => setMassalMapelName(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
                    >
                      {effectiveSubjectCatalog.map(m => (
                        <option key={m.id} value={m.namaMapel}>
                          {m.namaMapel}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={massalKkmValue}
                      onChange={e => setMassalKkmValue(e.target.value)}
                      title="KKM Mapel"
                      className="w-14 px-2 py-2 text-xs font-bold text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Isi Cepat Kolom Semester
                  </label>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={bulkSlotTarget}
                      onChange={e =>
                        setBulkSlotTarget(e.target.value as SemesterKey | 'ujianSekolah')
                      }
                      className="px-2 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
                    >
                      {SEMESTER_DEFINITIONS.map(sd => (
                        <option key={sd.key} value={sd.key}>
                          {sd.shortLabel}
                        </option>
                      ))}
                      <option value="ujianSekolah">US</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={bulkSlotValue}
                      onChange={e => setBulkSlotValue(e.target.value)}
                      className="w-16 px-2 py-2 text-xs font-bold text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleMassalApplyQuickFill}
                      className="px-2.5 py-2 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      Terapkan
                    </button>
                  </div>
                </div>

                <div className="md:col-span-3 flex items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMassalPullFromRaporOrCbt('rapor')}
                    className="flex-1 px-2.5 py-2 text-[11px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl cursor-pointer"
                  >
                    Tarik Rapor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMassalPullFromRaporOrCbt('cbt')}
                    className="flex-1 px-2.5 py-2 text-[11px] font-bold bg-purple-50 hover:bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-xl cursor-pointer"
                  >
                    Tarik CBT
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveMassal}
                    className="px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Pilih Kelas
                  </label>
                  <select
                    value={massalKelas}
                    onChange={e => setMassalKelas(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
                  >
                    {availableClasses.map(cls => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                    <option value="Semua">Semua Kelas</option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Pilih Semester Target
                  </label>
                  <select
                    value={semGridSlot}
                    onChange={e => setSemGridSlot(e.target.value as SemesterKey | 'ujianSekolah')}
                    className="w-full px-3 py-2 text-xs font-bold bg-indigo-50/70 dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
                  >
                    {SEMESTER_DEFINITIONS.map(sd => (
                      <option key={sd.key} value={sd.key}>
                        {sd.label}
                      </option>
                    ))}
                    <option value="ujianSekolah">Ujian Sekolah (US / Akhir Jenjang)</option>
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Isi Cepat Kolom Mapel
                  </label>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={semGridQuickMapel}
                      onChange={e => setSemGridQuickMapel(e.target.value)}
                      className="flex-1 px-2.5 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    >
                      {effectiveSubjectCatalog.map(m => (
                        <option key={m.id} value={m.namaMapel}>
                          {m.namaMapel}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={semGridQuickScore}
                      onChange={e => setSemGridQuickScore(e.target.value)}
                      className="w-16 px-2 py-2 text-xs font-bold text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleSemGridQuickFillSubject}
                      className="px-2.5 py-2 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      Terapkan
                    </button>
                  </div>
                </div>

                <div className="md:col-span-2 flex items-end justify-end">
                  <button
                    type="button"
                    onClick={handleSemGridSaveAll}
                    className="w-full px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Semua Mapel</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {massalSubMode === 'per_mapel' ? (
            <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-3 text-center w-10">No</th>
                      <th className="py-3 px-3 min-w-[200px]">Nama Siswa</th>
                      <th className="py-3 px-2 text-center">Kelas</th>
                      <th className="py-3 px-2 text-center">Sem 1 (VII-1)</th>
                      <th className="py-3 px-2 text-center">Sem 2 (VII-2)</th>
                      <th className="py-3 px-2 text-center">Sem 3 (VIII-1)</th>
                      <th className="py-3 px-2 text-center">Sem 4 (VIII-2)</th>
                      <th className="py-3 px-2 text-center">Sem 5 (IX-1)</th>
                      <th className="py-3 px-2 text-center">Sem 6 (IX-2)</th>
                      <th className="py-3 px-2 text-center">Ujian Sekolah</th>
                      <th className="py-3 px-2 text-center">Rata S1–S5</th>
                      <th className="py-3 px-2 text-center">Rata S1–S6</th>
                      <th className="py-3 px-2 text-center text-emerald-600 dark:text-emerald-400">
                        Nilai Akhir
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                    {siswaInMassalKelas.length === 0 ? (
                      <tr>
                        <td colSpan={13} className="py-8 text-center text-slate-500">
                          Belum ada siswa pada kelas ini.
                        </td>
                      </tr>
                    ) : (
                      siswaInMassalKelas.map((siswa, idx) => {
                        const row = massalDraft[siswa.id] || {
                          s1: null,
                          s2: null,
                          s3: null,
                          s4: null,
                          s5: null,
                          s6: null,
                          ujianTulis: null,
                          ujianPraktik: null,
                          ujianSekolah: null,
                        };
                        const kkmNum = Math.max(0, Math.min(100, Number(massalKkmValue) || 75));
                        const stats = computeMapelStats({
                          mapelId: 'temp',
                          namaMapel: massalMapelName,
                          kkm: kkmNum,
                          ...row,
                        });
                        return (
                          <tr
                            key={siswa.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-2 px-3 text-center text-slate-400 font-semibold">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {siswa.nama}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {siswa.nisn || siswa.nis || '-'}
                              </div>
                            </td>
                            <td className="py-2 px-2 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {siswa.kelas}
                            </td>
                            {(['s1', 's2', 's3', 's4', 's5', 's6', 'ujianSekolah'] as const).map(
                              field => {
                                const val = row[field];
                                const belowKkm = isValidScore(val) && val < kkmNum;
                                return (
                                  <td key={field} className="py-1.5 px-1.5 text-center">
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      step="0.1"
                                      value={val ?? ''}
                                      placeholder="-"
                                      onChange={e => {
                                        const parsed = parseScoreInput(e.target.value);
                                        setMassalDraft(prev => ({
                                          ...prev,
                                          [siswa.id]: {
                                            ...(prev[siswa.id] || row),
                                            [field]: parsed,
                                          },
                                        }));
                                      }}
                                      className={`w-16 text-center px-1.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
                                        belowKkm
                                          ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                                      }`}
                                    />
                                  </td>
                                );
                              }
                            )}
                            <td className="py-2 px-2 text-center font-bold text-sky-600 dark:text-sky-400">
                              {stats.avgS1S5 !== null ? stats.avgS1S5.toFixed(1) : '-'}
                            </td>
                            <td className="py-2 px-2 text-center font-bold text-indigo-600 dark:text-indigo-400">
                              {stats.avgS1S6 !== null ? stats.avgS1S6.toFixed(1) : '-'}
                            </td>
                            <td className="py-2 px-2 text-center font-black text-emerald-600 dark:text-emerald-400">
                              {stats.nilaiAkhir !== null ? stats.nilaiAkhir.toFixed(1) : '-'}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-3 text-center w-10">No</th>
                      <th className="py-3 px-3 min-w-[180px] sticky left-0 bg-slate-50 dark:bg-slate-950">
                        Nama Siswa ({semGridSlot.toUpperCase()})
                      </th>
                      {effectiveSubjectCatalog.map(subj => (
                        <th key={subj.id} className="py-2.5 px-2 text-center min-w-[92px]">
                          <div className="truncate max-w-[92px]" title={subj.namaMapel}>
                            {subj.namaMapel}
                          </div>
                          <span className="text-[9px] font-normal text-slate-400">
                            KKM {subj.kkm}
                          </span>
                        </th>
                      ))}
                      <th className="py-3 px-2 text-center text-emerald-600 dark:text-emerald-400">
                        Rata-Rata
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                    {siswaInMassalKelas.map((siswa, idx) => {
                      const row = semGridDraft[siswa.id] || {};
                      const rowAvg = avgNumbers(
                        effectiveSubjectCatalog.map(m => row[m.namaMapel] ?? null)
                      );
                      return (
                        <tr
                          key={siswa.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          <td className="py-2 px-3 text-center text-slate-400 font-semibold">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3 sticky left-0 bg-white dark:bg-slate-900">
                            <div className="font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                              {siswa.nama}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {siswa.kelas} • {siswa.nisn || '-'}
                            </div>
                          </td>
                          {effectiveSubjectCatalog.map(subj => {
                            const val = row[subj.namaMapel] ?? null;
                            const belowKkm = isValidScore(val) && val < subj.kkm;
                            return (
                              <td key={subj.id} className="py-1.5 px-1.5 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="0.1"
                                  value={val ?? ''}
                                  placeholder="-"
                                  onChange={e => {
                                    const parsed = parseScoreInput(e.target.value);
                                    setSemGridDraft(prev => ({
                                      ...prev,
                                      [siswa.id]: {
                                        ...(prev[siswa.id] || {}),
                                        [subj.namaMapel]: parsed,
                                      },
                                    }));
                                  }}
                                  className={`w-16 text-center px-1.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                                    belowKkm
                                      ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                                  }`}
                                />
                              </td>
                            );
                          })}
                          <td className="py-2 px-2 text-center font-black text-emerald-600 dark:text-emerald-400">
                            {rowAvg !== null ? rowAvg.toFixed(2) : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 3: STATISTIK & ANALISIS MATA PELAJARAN S1 - S6                   */}
      {/* ===================================================================== */}
      {viewMode === 'analisis_mapel' && !isStudent && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="md:col-span-4">
              <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                Filter Kelas Analisis
              </label>
              <select
                value={selectedKelas}
                onChange={e => setSelectedKelas(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
              >
                <option value="Semua">Semua Kelas ({siswaList.length})</option>
                {availableClasses.map(cls => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-8 flex items-end justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Menampilkan rata-rata capaian per mata pelajaran lintas Semester 1–6, nilai tertinggi/terendah, dan tingkat ketuntasan KKM.
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-3 text-center w-10">No</th>
                    <th className="py-3 px-3 min-w-[200px]">Mata Pelajaran</th>
                    <th className="py-3 px-2 text-center">KKM</th>
                    <th className="py-3 px-2 text-center">S1</th>
                    <th className="py-3 px-2 text-center">S2</th>
                    <th className="py-3 px-2 text-center">S3</th>
                    <th className="py-3 px-2 text-center">S4</th>
                    <th className="py-3 px-2 text-center">S5</th>
                    <th className="py-3 px-2 text-center">S6</th>
                    <th className="py-3 px-2 text-center text-amber-600 dark:text-amber-400">US</th>
                    <th className="py-3 px-2 text-center text-emerald-600 dark:text-emerald-400">
                      Rata NA
                    </th>
                    <th className="py-3 px-2 text-center">Min / Max</th>
                    <th className="py-3 px-3 text-center min-w-[130px]">Ketuntasan KKM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {subjectAnalyticsRows.map(row => (
                    <tr
                      key={row.subj.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-2.5 px-3 text-center text-slate-400 font-semibold">
                        {row.no}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {row.subj.namaMapel}
                        </div>
                        <div className="text-[10px] text-slate-400">{row.subj.kelompok}</div>
                      </td>
                      <td className="py-2.5 px-2 text-center font-semibold text-slate-500">
                        {row.subj.kkm}
                      </td>
                      {(['s1', 's2', 's3', 's4', 's5', 's6'] as SemesterKey[]).map(k => (
                        <td
                          key={k}
                          className="py-2.5 px-2 text-center font-semibold text-slate-700 dark:text-slate-200"
                        >
                          {row.semAvgs[k] !== null ? row.semAvgs[k]!.toFixed(1) : '-'}
                        </td>
                      ))}
                      <td className="py-2.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400">
                        {row.usAvg !== null ? row.usAvg.toFixed(1) : '-'}
                      </td>
                      <td className="py-2.5 px-2 text-center font-black text-emerald-600 dark:text-emerald-400">
                        {row.avgNa !== null ? row.avgNa.toFixed(2) : '-'}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[11px] font-mono text-slate-500">
                        {row.minNa !== null && row.maxNa !== null
                          ? `${row.minNa.toFixed(0)} / ${row.maxNa.toFixed(0)}`
                          : '-'}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                          <span className="text-slate-700 dark:text-slate-200">
                            {row.passCount}/{row.evaluatedCount}
                          </span>
                          <span
                            className={
                              row.passPct >= 85
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : row.passPct >= 60
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-500'
                            }
                          >
                            {row.passPct}%
                          </span>
                        </div>
                        <svg
                          viewBox="0 0 100 6"
                          preserveAspectRatio="none"
                          className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden"
                        >
                          <rect
                            x="0"
                            y="0"
                            height="6"
                            width={row.passPct}
                            rx="3"
                            className={
                              row.passPct >= 85
                                ? 'fill-emerald-500'
                                : row.passPct >= 60
                                ? 'fill-amber-500'
                                : 'fill-rose-500'
                            }
                          />
                        </svg>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 4: LEGER REKAP S1 - S6, PPDB & KELULUSAN                         */}
      {/* ===================================================================== */}
      {viewMode === 'leger_kelulusan' && !isStudent && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                Filter Kelas
              </label>
              <select
                value={selectedKelas}
                onChange={e => setSelectedKelas(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
              >
                <option value="Semua">Semua Kelas</option>
                {availableClasses.map(cls => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                Cari Siswa
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Nama atau NISN..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                Tampilan Kolom
              </label>
              <select
                value={legerColumnMode}
                onChange={e => setLegerColumnMode(e.target.value as 'lengkap' | 'ppdb' | 'kelulusan')}
                className="w-full px-2.5 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
              >
                <option value="lengkap">Lengkap (S1–S6 + US)</option>
                <option value="ppdb">Fokus PPDB (S1–S5)</option>
                <option value="kelulusan">Fokus Kelulusan / SKL</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                Bobot Rapor ({globalBobotRapor}%) : US ({100 - globalBobotRapor}%) | Min SKL
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={globalBobotRapor}
                  onChange={e => setGlobalBobotRapor(Number(e.target.value))}
                  className="flex-1 px-2.5 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
                >
                  <option value={100}>100% Rapor</option>
                  <option value={80}>80% : 20% US</option>
                  <option value={70}>70% : 30% US</option>
                  <option value={60}>60% : 40% US</option>
                  <option value={50}>50% : 50% US</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={globalStandarMin}
                  onChange={e => setGlobalStandarMin(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                  title="Standar Kelulusan Minimal"
                  className="w-16 px-2 py-2 text-xs font-bold text-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                Urutkan
              </label>
              <select
                value={legerSortBy}
                onChange={e => setLegerSortBy(e.target.value as 'na' | 's1s6' | 's1s5' | 'nama')}
                className="w-full px-2.5 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white cursor-pointer"
              >
                <option value="na">Peringkat Nilai Akhir</option>
                <option value="s1s6">Rata S1–S6</option>
                <option value="s1s5">Rata S1–S5 (PPDB)</option>
                <option value="nama">Nama (A – Z)</option>
              </select>
            </div>
          </div>

          {!isReadOnly && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200/70 dark:border-indigo-800/50">
              <span className="text-xs font-semibold text-indigo-800 dark:text-indigo-200">
                Pengolahan Kelulusan Massal — Evaluasi otomatis membandingkan Nilai Akhir & ketuntasan KKM terhadap standar minimal ({globalStandarMin}).
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAutoEvaluateClassStatuses}
                  className="px-3 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Evaluasi Status Otomatis</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveLegerBatchChanges}
                  className="px-3.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Perubahan Leger</span>
                </button>
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-3 text-center w-12">Rank</th>
                    <th className="py-3 px-3 min-w-[200px]">Nama Siswa</th>
                    <th className="py-3 px-2 text-center">Kelas</th>
                    <th className="py-3 px-2 text-center">S1</th>
                    <th className="py-3 px-2 text-center">S2</th>
                    <th className="py-3 px-2 text-center">S3</th>
                    <th className="py-3 px-2 text-center">S4</th>
                    <th className="py-3 px-2 text-center">S5</th>
                    {legerColumnMode !== 'ppdb' && <th className="py-3 px-2 text-center">S6</th>}
                    {legerColumnMode !== 'kelulusan' && (
                      <th className="py-3 px-2 text-center text-sky-600 dark:text-sky-400">
                        NR S1–S5
                      </th>
                    )}
                    {legerColumnMode !== 'ppdb' && (
                      <>
                        <th className="py-3 px-2 text-center text-indigo-600 dark:text-indigo-400">
                          NR S1–S6
                        </th>
                        <th className="py-3 px-2 text-center text-amber-600 dark:text-amber-400">US</th>
                        <th className="py-3 px-2 text-center text-emerald-600 dark:text-emerald-400">
                          Nilai Akhir
                        </th>
                        <th className="py-3 px-2 text-center">Status</th>
                      </>
                    )}
                    <th className="py-3 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {legerRows.length === 0 ? (
                    <tr>
                      <td colSpan={15} className="py-10 text-center text-slate-500">
                        Belum ada data siswa yang cocok dengan filter.
                      </td>
                    </tr>
                  ) : (
                    legerRows.map(({ siswa, record, summary, rank }) => (
                      <tr
                        key={siswa.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-black ${
                              rank === 1
                                ? 'bg-amber-400/20 text-amber-500 border border-amber-400/40'
                                : rank === 2
                                ? 'bg-slate-300/20 text-slate-400 border border-slate-400/30'
                                : rank === 3
                                ? 'bg-orange-400/20 text-orange-500 border border-orange-400/30'
                                : 'text-slate-500'
                            }`}
                          >
                            {rank}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {siswa.nama}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            NISN: {siswa.nisn || '-'} • {summary.filledSemesterCount}/6 Sem
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {siswa.kelas}
                        </td>
                        {(['s1', 's2', 's3', 's4', 's5'] as SemesterKey[]).map(k => (
                          <td
                            key={k}
                            className="py-2.5 px-2 text-center font-semibold text-slate-700 dark:text-slate-200"
                          >
                            {summary.perSemester[k] !== null
                              ? summary.perSemester[k]!.toFixed(1)
                              : '-'}
                          </td>
                        ))}
                        {legerColumnMode !== 'ppdb' && (
                          <td className="py-2.5 px-2 text-center font-semibold text-slate-700 dark:text-slate-200">
                            {summary.perSemester.s6 !== null
                              ? summary.perSemester.s6.toFixed(1)
                              : '-'}
                          </td>
                        )}
                        {legerColumnMode !== 'kelulusan' && (
                          <td className="py-2.5 px-2 text-center font-bold text-sky-600 dark:text-sky-400">
                            {summary.avgS1S5 !== null ? summary.avgS1S5.toFixed(2) : '-'}
                          </td>
                        )}
                        {legerColumnMode !== 'ppdb' && (
                          <>
                            <td className="py-2.5 px-2 text-center font-bold text-indigo-600 dark:text-indigo-400">
                              {summary.avgS1S6 !== null ? summary.avgS1S6.toFixed(2) : '-'}
                            </td>
                            <td className="py-2.5 px-2 text-center font-bold text-amber-600 dark:text-amber-400">
                              {summary.avgUjianSekolah !== null
                                ? summary.avgUjianSekolah.toFixed(1)
                                : '-'}
                            </td>
                            <td className="py-2.5 px-2 text-center font-black text-emerald-600 dark:text-emerald-400">
                              {summary.avgNilaiAkhir !== null
                                ? summary.avgNilaiAkhir.toFixed(2)
                                : '-'}
                            </td>
                            <td className="py-2.5 px-2 text-center">
                              {isReadOnly ? (
                                <span className="text-[11px] font-bold">
                                  {record.statusKelulusan || 'Proses'}
                                </span>
                              ) : (
                                <select
                                  value={record.statusKelulusan || 'Proses'}
                                  onChange={e =>
                                    setStatusOverrides(prev => ({
                                      ...prev,
                                      [siswa.id]: e.target.value as RekapNilaiSemesterSiswa['statusKelulusan'],
                                    }))
                                  }
                                  className="px-2 py-1 text-[11px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white cursor-pointer"
                                >
                                  <option value="Proses">Proses</option>
                                  <option value="Lulus">Lulus</option>
                                  <option value="Lulus Bersyarat">Bersyarat</option>
                                  <option value="Belum Lulus">Belum Lulus</option>
                                  <option value="Belum Ditentukan">Belum</option>
                                </select>
                              )}
                            </td>
                          </>
                        )}
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSiswaId(record.siswaId);
                                setViewMode('per_siswa');
                              }}
                              className="px-2 py-1 text-[11px] font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg cursor-pointer"
                            >
                              Detail
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSiswaId(record.siswaId);
                                setPrintPreviewMode('skl');
                              }}
                              className="px-2 py-1 text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg cursor-pointer"
                              title="Cetak SKL Siswa"
                            >
                              SKL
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

      {/* ===================================================================== */}
      {/* PRINT MODAL: TRANSKRIP S1-S6 / SKL / LEGER PPDB / LEGER S1-S6 (A4)    */}
      {/* ===================================================================== */}
      {printPreviewMode && (
        <div className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <span className="text-sm font-bold">
                  {printPreviewMode === 'transkrip'
                    ? `Transkrip Nilai Semester 1–6 — ${draftRecord?.siswaNama || ''}`
                    : printPreviewMode === 'skl'
                    ? `Surat Keterangan Lulus (SKL) — ${draftRecord?.siswaNama || ''}`
                    : printPreviewMode === 'leger_ppdb'
                    ? `Leger PPDB 5 Semester (S1–S5) — ${selectedKelas}`
                    : `Leger Rekap Kelulusan (S1–S6) — ${selectedKelas}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handlePrintViaIframe(
                      printPreviewMode === 'leger_s1s6' || printPreviewMode === 'leger_ppdb'
                    )
                  }
                  className="px-4 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPreviewMode(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto bg-white">
              <div ref={printContentRef} className="space-y-4 text-black">
                {/* Official School Letterhead */}
                <div className="border-b-4 border-double border-black pb-3 flex items-center justify-center gap-4">
                  {schoolSettings?.logoUrl && (
                    <img
                      src={schoolSettings.logoUrl}
                      alt="Logo Sekolah"
                      className="w-16 h-16 object-contain"
                    />
                  )}
                  <div className="text-center">
                    <div className="text-[11px] font-bold uppercase tracking-wider">
                      Yayasan Pendidikan Islam / Pemerintah Kota {schoolSettings?.kotaKabupaten || 'Depok'}
                    </div>
                    <div className="text-lg font-black uppercase">
                      {schoolSettings?.namaSekolah || 'SMP ISLAM MODERN AL FAKHIR'}
                    </div>
                    <div className="text-[11px]">
                      {schoolSettings?.alamat || 'Jl. Pendidikan No. 1'} • NPSN:{' '}
                      {schoolSettings?.npsn || '-'}
                      {schoolSettings?.telepon ? ` • Telp: ${schoolSettings.telepon}` : ''}
                    </div>
                  </div>
                </div>

                {printPreviewMode === 'transkrip' && draftRecord && draftSummary && (
                  <>
                    <div className="text-center">
                      <h2 className="text-sm font-black uppercase underline">
                        TRANSKRIP REKAPITULASI NILAI RAPOR SEMESTER 1 – 6 (KELAS VII – IX)
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-xs py-1">
                      <div>
                        Nama Peserta Didik : <strong>{draftRecord.siswaNama}</strong>
                      </div>
                      <div>
                        Kelas Aktif : <strong>{draftRecord.kelasAktif}</strong>
                      </div>
                      <div>
                        NIS / NISN :{' '}
                        <strong>
                          {draftRecord.nis} / {draftRecord.nisn}
                        </strong>
                      </div>
                      <div>
                        Status Kelulusan :{' '}
                        <strong>{draftRecord.statusKelulusan || 'Proses'}</strong>
                      </div>
                    </div>

                    <table className="w-full border-collapse border border-black text-[10px]">
                      <thead>
                        <tr className="bg-slate-100 font-bold text-center">
                          <th className="border border-black p-1.5 w-7">No</th>
                          <th className="border border-black p-1.5 text-left">Mata Pelajaran</th>
                          <th className="border border-black p-1.5 w-9">KKM</th>
                          <th className="border border-black p-1.5 w-11">S1</th>
                          <th className="border border-black p-1.5 w-11">S2</th>
                          <th className="border border-black p-1.5 w-11">S3</th>
                          <th className="border border-black p-1.5 w-11">S4</th>
                          <th className="border border-black p-1.5 w-11">S5</th>
                          <th className="border border-black p-1.5 w-11">S6</th>
                          <th className="border border-black p-1.5 w-13">Rata S1–5</th>
                          <th className="border border-black p-1.5 w-13">Rata S1–6</th>
                          <th className="border border-black p-1.5 w-11">US</th>
                          <th className="border border-black p-1.5 w-13">Nilai Akhir</th>
                          <th className="border border-black p-1.5 w-9">Pred</th>
                        </tr>
                      </thead>
                      <tbody>
                        {draftRecord.nilaiMapel.map((m, idx) => {
                          const st = computeMapelStats(
                            m,
                            draftSummary.bobotRapor,
                            draftSummary.bobotUjian,
                            draftSummary.bobotUsTulis,
                            draftSummary.bobotUsPraktik
                          );
                          return (
                            <tr key={m.mapelId + idx}>
                              <td className="border border-black p-1 text-center">{idx + 1}</td>
                              <td className="border border-black p-1 font-semibold">
                                {m.namaMapel}
                              </td>
                              <td className="border border-black p-1 text-center">{m.kkm}</td>
                              <td className="border border-black p-1 text-center">{m.s1 ?? '-'}</td>
                              <td className="border border-black p-1 text-center">{m.s2 ?? '-'}</td>
                              <td className="border border-black p-1 text-center">{m.s3 ?? '-'}</td>
                              <td className="border border-black p-1 text-center">{m.s4 ?? '-'}</td>
                              <td className="border border-black p-1 text-center">{m.s5 ?? '-'}</td>
                              <td className="border border-black p-1 text-center">{m.s6 ?? '-'}</td>
                              <td className="border border-black p-1 text-center font-semibold">
                                {st.avgS1S5 !== null ? st.avgS1S5.toFixed(1) : '-'}
                              </td>
                              <td className="border border-black p-1 text-center font-semibold">
                                {st.avgS1S6 !== null ? st.avgS1S6.toFixed(1) : '-'}
                              </td>
                              <td className="border border-black p-1 text-center">
                                {st.effectiveUs ?? '-'}
                              </td>
                              <td className="border border-black p-1 text-center font-bold">
                                {st.nilaiAkhir !== null ? st.nilaiAkhir.toFixed(1) : '-'}
                              </td>
                              <td className="border border-black p-1 text-center font-bold">
                                {st.predikat}
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-100 font-bold text-center">
                          <td colSpan={3} className="border border-black p-1.5 text-right">
                            RATA-RATA KESELURUHAN
                          </td>
                          {(['s1', 's2', 's3', 's4', 's5', 's6'] as SemesterKey[]).map(k => (
                            <td key={k} className="border border-black p-1">
                              {draftSummary.perSemester[k] !== null
                                ? draftSummary.perSemester[k]!.toFixed(2)
                                : '-'}
                            </td>
                          ))}
                          <td className="border border-black p-1">
                            {draftSummary.avgS1S5 !== null ? draftSummary.avgS1S5.toFixed(2) : '-'}
                          </td>
                          <td className="border border-black p-1">
                            {draftSummary.avgS1S6 !== null ? draftSummary.avgS1S6.toFixed(2) : '-'}
                          </td>
                          <td className="border border-black p-1">
                            {draftSummary.avgUjianSekolah !== null
                              ? draftSummary.avgUjianSekolah.toFixed(2)
                              : '-'}
                          </td>
                          <td className="border border-black p-1">
                            {draftSummary.avgNilaiAkhir !== null
                              ? draftSummary.avgNilaiAkhir.toFixed(2)
                              : '-'}
                          </td>
                          <td className="border border-black p-1">-</td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="text-[10px]">
                      Keterangan Predikat: <strong>A</strong> (90–100), <strong>B</strong> (80–89),{' '}
                      <strong>C</strong> ({'>='}KKM–79), <strong>D</strong> ({'<'}KKM). Formula Nilai Akhir:{' '}
                      {draftSummary.bobotRapor}% Rata Rapor S1–S6 + {draftSummary.bobotUjian}% Ujian Sekolah.
                    </div>

                    <div className="pt-6 grid grid-cols-3 gap-6 text-xs">
                      <div className="text-center">
                        <p>Mengetahui,</p>
                        <p className="font-bold">Orang Tua / Wali</p>
                        <div className="h-14" />
                        <p className="font-bold underline">....................................</p>
                      </div>
                      <div className="text-center">
                        <p>&nbsp;</p>
                        <p className="font-bold">Wali Kelas</p>
                        <div className="h-14" />
                        <p className="font-bold underline">{draftRecord.waliKelasNama || 'Wali Kelas'}</p>
                        {draftRecord.waliKelasNip && draftRecord.waliKelasNip !== '-' && (
                          <p>NIP. {draftRecord.waliKelasNip}</p>
                        )}
                      </div>
                      <div className="text-center">
                        <p>
                          {schoolSettings?.kotaKabupaten || 'Depok'},{' '}
                          {new Date().toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </p>
                        <p className="font-bold">Kepala Sekolah</p>
                        <div className="h-14" />
                        <p className="font-bold underline">
                          {schoolSettings?.kepalaSekolah || 'Kepala Sekolah'}
                        </p>
                        {schoolSettings?.nipKepalaSekolah && (
                          <p>NIP. {schoolSettings.nipKepalaSekolah}</p>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {printPreviewMode === 'skl' && draftRecord && draftSummary && (
                  <>
                    <div className="text-center space-y-0.5">
                      <h2 className="text-base font-black uppercase underline">
                        SURAT KETERANGAN LULUS (SKL)
                      </h2>
                      <p className="text-xs font-semibold">
                        Nomor: {draftRecord.nomorSuratSkl || '421.3/SKL/001/2027'}
                      </p>
                    </div>

                    <p className="text-xs leading-relaxed">
                      Yang bertanda tangan di bawah ini, Kepala{' '}
                      <strong>{schoolSettings?.namaSekolah || 'SMP ISLAM MODERN AL FAKHIR'}</strong>, menerangkan dengan sesungguhnya bahwa peserta didik di bawah ini:
                    </p>

                    <div className="pl-6 text-xs space-y-1">
                      <div>Nama Peserta Didik : <strong>{draftRecord.siswaNama}</strong></div>
                      <div>NIS / NISN : <strong>{draftRecord.nis} / {draftRecord.nisn}</strong></div>
                      <div>Kelas Terakhir : <strong>{draftRecord.kelasAktif}</strong></div>
                      <div>Tahun Ajaran : <strong>{draftRecord.tahunAjaranLulus || '2026/2027'}</strong></div>
                    </div>

                    <div className="text-center py-2">
                      <span className="inline-block px-6 py-1.5 border-2 border-black text-sm font-black uppercase tracking-widest">
                        DINYATAKAN: {(draftRecord.statusKelulusan || 'Lulus').toUpperCase()}
                      </span>
                    </div>

                    <p className="text-xs">
                      Berdasarkan hasil pengolahan nilai rapor Semester 1 s.d. Semester 6 dan Nilai Ujian Sekolah Tahun Ajaran {draftRecord.tahunAjaranLulus || '2026/2027'} dengan rincian sebagai berikut:
                    </p>

                    <table className="w-full border-collapse border border-black text-[11px]">
                      <thead>
                        <tr className="bg-slate-100 font-bold text-center">
                          <th className="border border-black p-1.5 w-8">No</th>
                          <th className="border border-black p-1.5 text-left">Mata Pelajaran</th>
                          <th className="border border-black p-1.5 w-20">Rata Rapor (S1–S6)</th>
                          <th className="border border-black p-1.5 w-20">Ujian Sekolah</th>
                          <th className="border border-black p-1.5 w-20">Nilai Akhir Ijazah</th>
                          <th className="border border-black p-1.5 w-14">Predikat</th>
                        </tr>
                      </thead>
                      <tbody>
                        {draftRecord.nilaiMapel.map((m, idx) => {
                          const st = computeMapelStats(
                            m,
                            draftSummary.bobotRapor,
                            draftSummary.bobotUjian,
                            draftSummary.bobotUsTulis,
                            draftSummary.bobotUsPraktik
                          );
                          return (
                            <tr key={m.mapelId + idx}>
                              <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                              <td className="border border-black p-1.5 font-semibold">{m.namaMapel}</td>
                              <td className="border border-black p-1.5 text-center">
                                {st.avgS1S6 !== null ? st.avgS1S6.toFixed(2) : '-'}
                              </td>
                              <td className="border border-black p-1.5 text-center">
                                {st.effectiveUs !== null ? st.effectiveUs.toFixed(1) : '-'}
                              </td>
                              <td className="border border-black p-1.5 text-center font-bold">
                                {st.nilaiAkhir !== null ? st.nilaiAkhir.toFixed(2) : '-'}
                              </td>
                              <td className="border border-black p-1.5 text-center font-bold">
                                {st.predikat}
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-100 font-bold text-center">
                          <td colSpan={2} className="border border-black p-1.5 text-right">
                            RATA-RATA NILAI KELULUSAN
                          </td>
                          <td className="border border-black p-1.5">
                            {draftSummary.avgS1S6 !== null ? draftSummary.avgS1S6.toFixed(2) : '-'}
                          </td>
                          <td className="border border-black p-1.5">
                            {draftSummary.avgUjianSekolah !== null
                              ? draftSummary.avgUjianSekolah.toFixed(2)
                              : '-'}
                          </td>
                          <td className="border border-black p-1.5">
                            {draftSummary.avgNilaiAkhir !== null
                              ? draftSummary.avgNilaiAkhir.toFixed(2)
                              : '-'}
                          </td>
                          <td className="border border-black p-1.5">-</td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="pt-8 flex justify-end text-xs">
                      <div className="text-center w-64">
                        <p>
                          {schoolSettings?.kotaKabupaten || 'Depok'},{' '}
                          {draftRecord.tanggalTerbitSkl
                            ? new Date(draftRecord.tanggalTerbitSkl).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })
                            : new Date().toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })}
                        </p>
                        <p className="font-bold">Kepala Sekolah</p>
                        <div className="h-16" />
                        <p className="font-bold underline">
                          {schoolSettings?.kepalaSekolah || 'Kepala Sekolah'}
                        </p>
                        {schoolSettings?.nipKepalaSekolah && (
                          <p>NIP. {schoolSettings.nipKepalaSekolah}</p>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {(printPreviewMode === 'leger_s1s6' || printPreviewMode === 'leger_ppdb') && (
                  <>
                    <div className="text-center">
                      <h2 className="text-sm font-black uppercase underline">
                        {printPreviewMode === 'leger_ppdb'
                          ? 'LEGER REKAPITULASI NILAI PPDB (SEMESTER 1 – 5)'
                          : 'LEGER REKAPITULASI NILAI SEMESTER 1 – 6 & KELULUSAN'}
                      </h2>
                      <p className="text-xs mt-0.5">
                        Kelas: <strong>{selectedKelas}</strong>
                        {printPreviewMode === 'leger_s1s6' && (
                          <>
                            {' '}
                            • Formula:{' '}
                            <strong>
                              {globalBobotRapor}% Rapor + {100 - globalBobotRapor}% Ujian Sekolah
                            </strong>
                          </>
                        )}
                      </p>
                    </div>

                    <table className="w-full border-collapse border border-black text-[10px]">
                      <thead>
                        <tr className="bg-slate-100 font-bold text-center">
                          <th className="border border-black p-1.5">Rank</th>
                          <th className="border border-black p-1.5 text-left">Nama Siswa</th>
                          <th className="border border-black p-1.5">NISN</th>
                          <th className="border border-black p-1.5">Kelas</th>
                          <th className="border border-black p-1.5">S1</th>
                          <th className="border border-black p-1.5">S2</th>
                          <th className="border border-black p-1.5">S3</th>
                          <th className="border border-black p-1.5">S4</th>
                          <th className="border border-black p-1.5">S5</th>
                          {printPreviewMode === 'leger_s1s6' && (
                            <th className="border border-black p-1.5">S6</th>
                          )}
                          <th className="border border-black p-1.5">NR S1–S5</th>
                          {printPreviewMode === 'leger_s1s6' && (
                            <>
                              <th className="border border-black p-1.5">NR S1–S6</th>
                              <th className="border border-black p-1.5">US</th>
                              <th className="border border-black p-1.5">Nilai Akhir</th>
                              <th className="border border-black p-1.5">Status</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {legerRows.map(({ siswa, record, summary, rank }) => (
                          <tr key={siswa.id}>
                            <td className="border border-black p-1.5 text-center font-bold">{rank}</td>
                            <td className="border border-black p-1.5 font-semibold">{siswa.nama}</td>
                            <td className="border border-black p-1.5 text-center">{siswa.nisn || '-'}</td>
                            <td className="border border-black p-1.5 text-center">{siswa.kelas}</td>
                            {(['s1', 's2', 's3', 's4', 's5'] as SemesterKey[]).map(k => (
                              <td key={k} className="border border-black p-1.5 text-center">
                                {summary.perSemester[k] !== null
                                  ? summary.perSemester[k]!.toFixed(1)
                                  : '-'}
                              </td>
                            ))}
                            {printPreviewMode === 'leger_s1s6' && (
                              <td className="border border-black p-1.5 text-center">
                                {summary.perSemester.s6 !== null
                                  ? summary.perSemester.s6.toFixed(1)
                                  : '-'}
                              </td>
                            )}
                            <td className="border border-black p-1.5 text-center font-semibold">
                              {summary.avgS1S5 !== null ? summary.avgS1S5.toFixed(2) : '-'}
                            </td>
                            {printPreviewMode === 'leger_s1s6' && (
                              <>
                                <td className="border border-black p-1.5 text-center font-semibold">
                                  {summary.avgS1S6 !== null ? summary.avgS1S6.toFixed(2) : '-'}
                                </td>
                                <td className="border border-black p-1.5 text-center">
                                  {summary.avgUjianSekolah !== null
                                    ? summary.avgUjianSekolah.toFixed(1)
                                    : '-'}
                                </td>
                                <td className="border border-black p-1.5 text-center font-bold">
                                  {summary.avgNilaiAkhir !== null
                                    ? summary.avgNilaiAkhir.toFixed(2)
                                    : '-'}
                                </td>
                                <td className="border border-black p-1.5 text-center font-bold">
                                  {record.statusKelulusan || 'Proses'}
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
