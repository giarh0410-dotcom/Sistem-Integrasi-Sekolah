import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  Plus,
  Edit3,
  Trash2,
  Save,
  X,
  Download,
  Award,
  Layers,
  Star,
  RotateCcw
} from 'lucide-react';
import {
  Siswa,
  Guru,
  SchoolSettings,
  Role,
  RaporTahfidzSiswa,
  PembelajaranQuranGroup,
  KegiatanQuranGroup,
  getArabicPredikat
} from '../types/school';

// Official Logo SMP Islam Modern Al Fakhir (Vector Octagram with Crescent & Calligraphy)
const AlFakhirLogo = ({ className = 'w-16 h-auto' }: { className?: string }) => (
  <svg viewBox="0 0 200 200" className={className} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Logo SMP Islam Modern Al Fakhir">
    <g transform="translate(100,100)">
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
      <circle cx="0" cy="0" r="58" fill="#0f766e" stroke="#fbbf24" strokeWidth="2.5" />
      <circle cx="0" cy="0" r="53" fill="none" stroke="#fbbf24" strokeWidth="0.75" opacity="0.55" />
      <circle cx="-14" cy="-38" r="2" fill="#fbbf24" />
      <circle cx="0" cy="-41" r="2.6" fill="#fbbf24" />
      <circle cx="14" cy="-38" r="2" fill="#fbbf24" />
      <circle cx="0" cy="-26" r="3.5" fill="#fbbf24" />
      <path d="M-24 -2 Q0 -26 24 -2 L15 5 Q0 -12 -15 5 Z" fill="#fbbf24" />
      <path d="M-28 5 Q0 15 28 5 L28 11 Q0 21 -28 11 Z" fill="#ffffff" />
      <text x="0" y="27" fontSize="6.5" fontFamily="Arial, sans-serif" fontWeight="700" fill="#ffffff" textAnchor="middle" letterSpacing="0.4">
        SMP ISLAM MODERN
      </text>
      <text x="0" y="40" fontSize="10.5" fontFamily="Arial, sans-serif" fontWeight="900" fill="#fbbf24" textAnchor="middle" letterSpacing="0.6">
        AL FAKHIR
      </text>
    </g>
  </svg>
);

const createDefaultPembelajaranQuran = (): PembelajaranQuranGroup[] => [
  {
    id: 'pg-1',
    nomor: 1,
    kategori: 'Pra Tahsin',
    items: [
      { id: 'pi-1', mataPelajaran: 'Utsmani 1', capaianAkhir: 'Hal. 21', kkm: 75, nilai: 80 },
      { id: 'pi-2', mataPelajaran: 'Utsmani 2', capaianAkhir: 'Hal. 16', kkm: 75, nilai: 86 },
      { id: 'pi-3', mataPelajaran: 'Utsmani 3', capaianAkhir: 'Hal. 28', kkm: 75, nilai: 91 }
    ]
  },
  {
    id: 'pg-2',
    nomor: 2,
    kategori: 'Tahfizh',
    items: [
      { id: 'pi-4', mataPelajaran: 'Pra Tahfizh', capaianAkhir: 'QS. An Nas : 6', kkm: 75, nilai: 90 },
      { id: 'pi-5', mataPelajaran: 'Juz 30', capaianAkhir: 'QS. At Takwir : 29', kkm: 75, nilai: 88 },
      { id: 'pi-6', mataPelajaran: 'Juz 29', capaianAkhir: 'QS. Al Mulk : 12', kkm: 75, nilai: 87 }
    ]
  },
  {
    id: 'pg-3',
    nomor: 3,
    kategori: 'Lanjutan',
    items: [
      { id: 'pi-7', mataPelajaran: 'Tahsin Tilawah', capaianAkhir: 'QS. Al Baqarah : 30', kkm: 75, nilai: 85 },
      { id: 'pi-8', mataPelajaran: 'Tahfizh', capaianAkhir: "QS. Al Jumu'ah : 6", kkm: 75, nilai: 85 }
    ]
  },
  {
    id: 'pg-4',
    nomor: 4,
    kategori: 'Teori Tajwid',
    items: [
      { id: 'pi-9', mataPelajaran: 'Materi', capaianAkhir: 'Hukum Nun Mati/ Tanwin', kkm: 80, nilai: 95 }
    ]
  }
];

const createDefaultKegiatanQuran = (): KegiatanQuranGroup[] => [
  {
    id: 'kg-1',
    nomor: 1,
    namaKegiatan: 'Ujian Kenaikan Jilid',
    items: [{ id: 'ki-1', subKegiatan: 'Utsmani', keterangan: '1', kkm: 75, nilai: 80 }]
  },
  {
    id: 'kg-2',
    nomor: 2,
    namaKegiatan: "Ujian Tasmi' (Sekali Duduk)",
    items: [{ id: 'ki-2', subKegiatan: 'Juz', keterangan: '30', kkm: 70, nilai: 80 }]
  },
  {
    id: 'kg-3',
    nomor: 3,
    namaKegiatan: "Sahabat Muroja'ah",
    items: [{ id: 'ki-3', subKegiatan: 'Juz', keterangan: '30', kkm: '', nilai: 'A' }]
  },
  {
    id: 'kg-4',
    nomor: 4,
    namaKegiatan: 'Ujian Tahfizh (KEMENAG)',
    items: [{ id: 'ki-4', subKegiatan: 'Juz', keterangan: '30', kkm: 70, nilai: 90 }]
  }
];

const cloneGroups = <T,>(data: T): T => JSON.parse(JSON.stringify(data));

const computeAverageNumericScore = (
  pembelajaran: PembelajaranQuranGroup[],
  kegiatan: KegiatanQuranGroup[],
  fallbackScore = 85
): number => {
  const nums: number[] = [];
  pembelajaran.forEach(g =>
    g.items.forEach(it => {
      const n = Number(it.nilai);
      if (it.nilai !== '' && it.nilai !== null && it.nilai !== undefined && !isNaN(n) && n > 0) {
        nums.push(n);
      }
    })
  );
  kegiatan.forEach(g =>
    g.items.forEach(it => {
      const n = Number(it.nilai);
      if (it.nilai !== '' && it.nilai !== null && it.nilai !== undefined && !isNaN(n) && n > 0) {
        nums.push(n);
      }
    })
  );
  if (nums.length === 0) return fallbackScore;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
};

const formatSemesterLabel = (sem?: string): string => {
  const s = (sem || '').trim().toUpperCase();
  if (!s || s === '1' || s === 'GANJIL') return 'GANJIL';
  if (s === '2' || s === 'GENAP') return 'GENAP';
  return s;
};

const formatTeacherSignatureName = (name?: string): string => {
  const clean = (name || 'Dedi Setiadi').trim();
  return clean.replace(/^(Ust\.?|Ustadz|Ustadzah)\s+/i, '');
};

const normalizeRaporQuran = (
  r: RaporTahfidzSiswa,
  schoolSettings?: SchoolSettings
): RaporTahfidzSiswa => {
  const hasPembelajaran = Array.isArray(r.pembelajaranQuran) && r.pembelajaranQuran.length > 0;
  const hasKegiatan = Array.isArray(r.kegiatanQuran) && r.kegiatanQuran.length > 0;

  let pembelajaran = hasPembelajaran
    ? cloneGroups(r.pembelajaranQuran!)
    : createDefaultPembelajaranQuran();

  // If upgrading a legacy record without pembelajaranQuran, reflect its top legacy scores in Tahfizh if any
  if (!hasPembelajaran && Array.isArray(r.capaianHafalan) && r.capaianHafalan.length > 0) {
    const scoredSurahs = r.capaianHafalan.filter(h => h.nilai !== null && h.nilai !== undefined);
    if (scoredSurahs.length > 0) {
      pembelajaran = pembelajaran.map(grp => {
        if (grp.kategori.toLowerCase() === 'tahfizh') {
          return {
            ...grp,
            items: scoredSurahs.slice(0, 4).map((h, i) => ({
              id: `legacy-pi-${i + 1}`,
              mataPelajaran: h.juz || 'Tahfizh',
              capaianAkhir: `QS. ${h.namaSurat}`,
              kkm: 75,
              nilai: h.nilai ?? '-'
            }))
          };
        }
        return grp;
      });
    }
  }

  const kegiatan = hasKegiatan ? cloneGroups(r.kegiatanQuran!) : createDefaultKegiatanQuran();

  return {
    ...r,
    kepalaSekolahNama: r.kepalaSekolahNama || schoolSettings?.kepalaSekolah || 'Deny Rahmat, S.Sos.I',
    pembelajaranQuran: pembelajaran,
    kegiatanQuran: kegiatan
  };
};

interface RaporTahfidzViewProps {
  raporTahfidzList: RaporTahfidzSiswa[];
  setRaporTahfidzList: React.Dispatch<React.SetStateAction<RaporTahfidzSiswa[]>>;
  siswaList: Siswa[];
  guruList?: Guru[];
  schoolSettings?: SchoolSettings;
  currentRole?: Role;
  userEmail?: string;
  theme?: 'dark' | 'light';
}

const ARABIC_HELPER_CHARS = ['ص', 'ض', 'ط', 'ظ', 'ث', 'ذ', 'ح', 'خ', 'ع', 'غ', 'ق', 'ش'];

export const RaporTahfidzView: React.FC<RaporTahfidzViewProps> = ({
  raporTahfidzList,
  setRaporTahfidzList,
  siswaList,
  guruList = [],
  schoolSettings,
  currentRole = 'admin',
  userEmail = '',
  theme = 'light'
}) => {
  // Filters & Search
  const [selectedKelas, setSelectedKelas] = useState<string>('Semua');
  const [selectedStatus, setSelectedStatus] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Active print and modal states
  const [activePrintTahfidz, setActivePrintTahfidz] = useState<RaporTahfidzSiswa | null>(null);
  const [modalBookletTab, setModalBookletTab] = useState<'rapor' | 'semua' | 'cover'>('rapor');
  const [editingTahfidz, setEditingTahfidz] = useState<RaporTahfidzSiswa | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [modalKelasFilter, setModalKelasFilter] = useState<string>('Semua');
  const [isManualGuruMode, setIsManualGuruMode] = useState<boolean>(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const printSheetRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Student list classes
  const availableKelasList = useMemo(() => {
    const list = Array.from(new Set(siswaList.map(s => (s.kelas || '').trim()).filter(Boolean)));
    return list.sort((a, b) => a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }));
  }, [siswaList]);

  const modalFilteredSiswaList = useMemo(() => {
    const base =
      modalKelasFilter === 'Semua'
        ? siswaList
        : siswaList.filter(s => (s.kelas || '').trim() === modalKelasFilter);
    return [...base].sort((a, b) => {
      const cmpKelas = (a.kelas || '').localeCompare(b.kelas || '', 'id', {
        numeric: true,
        sensitivity: 'base'
      });
      if (cmpKelas !== 0) return cmpKelas;
      return (a.nama || '').localeCompare(b.nama || '', 'id', { sensitivity: 'base' });
    });
  }, [siswaList, modalKelasFilter]);

  // Current logged in student
  const activeSiswaLogin = useMemo(() => {
    if (currentRole !== 'siswa') return null;
    return (
      siswaList.find(
        s =>
          (s.email && s.email.toLowerCase() === userEmail.toLowerCase()) ||
          (s.username && s.username.toLowerCase() === userEmail.toLowerCase()) ||
          s.nama.toLowerCase().includes(userEmail.split('@')[0].toLowerCase())
      ) || siswaList[0]
    );
  }, [currentRole, userEmail, siswaList]);

  // Grouped & sorted Data Guru options for Guru Al-Qur'an dropdown
  const guruQuranSelectGroups = useMemo(() => {
    const seen = new Set<string>();
    const uniqueGurus: Guru[] = [];
    for (const g of guruList) {
      const cleanName = (g.nama || '').trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueGurus.push({ ...g, nama: cleanName });
      }
    }
    uniqueGurus.sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }));

    const isQuranRelated = (g: Guru) =>
      /(qur|tahfidz|tahsin|tilawah|btq|agama|pai)/i.test(
        `${g.mataPelajaran || ''} ${g.jabatan || ''}`
      );

    return {
      all: uniqueGurus,
      priority: uniqueGurus.filter(isQuranRelated),
      others: uniqueGurus.filter(g => !isQuranRelated(g))
    };
  }, [guruList]);

  // Helper to generate default Rapor Al-Qur'an template for a student
  const generateDefaultTahfidzForSiswa = (s: Siswa): RaporTahfidzSiswa => {
    const loggedInGuru =
      (currentRole === 'guru' || currentRole === 'guru_quran') && userEmail
        ? guruList.find(
            g =>
              (g.email && g.email.toLowerCase() === userEmail.toLowerCase()) ||
              (g.username && g.username.toLowerCase() === userEmail.toLowerCase())
          )
        : undefined;

    const pembimbing =
      loggedInGuru ||
      guruList.find(g =>
        /(qur|tahfidz|tahsin|tilawah|btq)/i.test(`${g.mataPelajaran || ''} ${g.jabatan || ''}`)
      ) ||
      guruList.find(g => /(agama|pai)/i.test(`${g.mataPelajaran || ''} ${g.jabatan || ''}`)) ||
      guruList[0] || {
        nama: 'Ust. Dedi Setiadi',
        nip: '-'
      };

    const pembelajaranQuran = createDefaultPembelajaranQuran();
    const kegiatanQuran = createDefaultKegiatanQuran();
    const avgNilai = computeAverageNumericScore(pembelajaranQuran, kegiatanQuran, 87);

    return {
      id: `tahfidz-${s.id}-${Date.now().toString().slice(-4)}`,
      siswaId: s.id,
      siswaNama: s.nama,
      nisn: s.nisn || '-',
      nis: s.nis || '-',
      namaSekolah: schoolSettings?.namaSekolah || 'SMP ISLAM MODERN AL FAKHIR',
      kelas: s.kelas || 'IX (Umar Bin Khattab)',
      semester: 'Ganjil',
      tahunAjaran: schoolSettings?.tahunAjaran || '2026/2027',
      halaqah: 'Tahfidz',
      pembimbingNama: pembimbing.nama,
      pembimbingNip: pembimbing.nip || '-',
      kepalaSekolahNama: schoolSettings?.kepalaSekolah || 'Deny Rahmat, S.Sos.I',
      kepalaSekolahNip: schoolSettings?.nipKepalaSekolah || '-',
      tempatPenerbitan: 'Depok',
      tanggalPenerbitan: '22 November 2026',
      pembelajaranQuran,
      kegiatanQuran,
      capaianHafalan: [
        { id: 'haf-1', nomor: 1, namaSurat: 'AN NAS', juz: 'PRA TAHFIZH', nilai: 90, predikat: 'ممتاز' },
        { id: 'haf-2', nomor: 2, namaSurat: 'AT TAKWIR', juz: 'JUZ 30', nilai: 88, predikat: 'جيد جدا' },
        { id: 'haf-3', nomor: 3, namaSurat: 'AL MULK', juz: 'JUZ 29', nilai: 87, predikat: 'جيد جدا' }
      ],
      aspekPenilaian: {
        adabHalaqah: 88,
        adabPredikat: 'جيد جدا',
        tajwid: 90,
        tajwidPredikat: 'ممتاز',
        makharijulHuruf: 85,
        makharijPredikat: 'جيد جدا',
        nilaiUjianAlQuran: avgNilai,
        ujianPredikat: getArabicPredikat(avgNilai)
      },
      catatan:
        'Ananda perlu berlatih cara membaca huruf ص - ض - ط - ظ, karena masih sering tertukar saat penyebutannya',
      status: 'Diterbitkan',
      updatedAt: new Date().toISOString()
    };
  };

  // Filtered Rapor Al-Qur'an List (normalized so legacy entries never miss A/B sections)
  const filteredTahfidzList = useMemo(() => {
    const normalizedAll = raporTahfidzList.map(r => normalizeRaporQuran(r, schoolSettings));

    if (currentRole === 'siswa' && activeSiswaLogin) {
      const found = normalizedAll.find(
        r =>
          r.siswaId === activeSiswaLogin.id ||
          r.siswaNama.toLowerCase() === activeSiswaLogin.nama.toLowerCase()
      );
      if (found) return [found];
      return [generateDefaultTahfidzForSiswa(activeSiswaLogin)];
    }

    return normalizedAll.filter(item => {
      const matchKelas = selectedKelas === 'Semua' || (item.kelas || '').trim() === selectedKelas;
      const matchStatus = selectedStatus === 'Semua' || item.status === selectedStatus;
      const matchQuery =
        !searchQuery ||
        item.siswaNama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.nisn || '').includes(searchQuery) ||
        (item.nis || '').includes(searchQuery);
      return matchKelas && matchStatus && matchQuery;
    });
  }, [raporTahfidzList, selectedKelas, selectedStatus, searchQuery, currentRole, activeSiswaLogin, schoolSettings]);

  // Statistics
  const stats = useMemo(() => {
    const normalized = raporTahfidzList.map(r => normalizeRaporQuran(r, schoolSettings));
    const total = normalized.length;
    const diterbitkan = normalized.filter(r => r.status === 'Diterbitkan').length;
    const scores = normalized.map(r =>
      computeAverageNumericScore(
        r.pembelajaranQuran || [],
        r.kegiatanQuran || [],
        r.aspekPenilaian?.nilaiUjianAlQuran || 85
      )
    );
    const avgScore =
      total > 0 ? Math.round(scores.reduce((acc, curr) => acc + curr, 0) / total) : 87;
    const tuntasCount = scores.filter(sc => sc >= 75).length;
    return { total, diterbitkan, avgScore, tuntasCount };
  }, [raporTahfidzList, schoolSettings]);

  // Save or Update Editing Report
  const handleSaveTahfidz = () => {
    if (!editingTahfidz) return;

    const pembelajaran = (editingTahfidz.pembelajaranQuran || []).map((g, idx) => ({
      ...g,
      nomor: idx + 1
    }));
    const kegiatan = (editingTahfidz.kegiatanQuran || []).map((g, idx) => ({
      ...g,
      nomor: idx + 1
    }));

    const avgScore = computeAverageNumericScore(
      pembelajaran,
      kegiatan,
      editingTahfidz.aspekPenilaian?.nilaiUjianAlQuran || 85
    );
    const avgPred = getArabicPredikat(avgScore);

    const payload: RaporTahfidzSiswa = {
      ...editingTahfidz,
      pembelajaranQuran: pembelajaran,
      kegiatanQuran: kegiatan,
      aspekPenilaian: {
        ...editingTahfidz.aspekPenilaian,
        nilaiUjianAlQuran: avgScore,
        ujianPredikat: avgPred
      },
      updatedAt: new Date().toISOString()
    };

    setRaporTahfidzList(prev => {
      const idx = prev.findIndex(r => r.id === payload.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = payload;
        return next;
      }
      return [payload, ...prev];
    });

    setEditingTahfidz(null);
    setIsCreatingNew(false);
    setIsManualGuruMode(false);
    showToast(`Rapor Al-Qur'an untuk ${payload.siswaNama} berhasil disimpan!`);
  };

  // Delete Report
  const handleDeleteTahfidz = (id: string) => {
    setRaporTahfidzList(prev => prev.filter(r => r.id !== id));
    setDeleteConfirmId(null);
    showToast("Rapor Al-Qur'an berhasil dihapus.");
  };

  // Execute Print Window
  const handleExecutePrintTahfidz = (singlePage: boolean = false) => {
    if (!printSheetRef.current || !activePrintTahfidz) return;

    let htmlContent = '';
    if (singlePage) {
      const activeSheet =
        modalBookletTab === 'cover'
          ? printSheetRef.current.querySelector('.tahfidz-sheet-cover')
          : printSheetRef.current.querySelector('.tahfidz-sheet-rapor');
      htmlContent = activeSheet ? activeSheet.outerHTML : printSheetRef.current.innerHTML;
    } else {
      htmlContent = printSheetRef.current.innerHTML;
    }

    const printWin = window.open('', '', 'width=950,height=900');
    if (!printWin) {
      alert(
        'Jendela cetak diblokir oleh browser. Harap izinkan pop-up untuk mencetak Rapor Al-Qur\'an.'
      );
      return;
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Rapor Al-Qur'an - ${activePrintTahfidz.siswaNama} (${activePrintTahfidz.nisn})</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Scheherazade+New:wght@600;700&display=swap" rel="stylesheet">
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 16mm;
            }
            body {
              font-family: "Cambria", "Georgia", "Times New Roman", serif;
              color: #000000;
              background: #ffffff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .font-arabic {
              font-family: "Scheherazade New", "Amiri", "Traditional Arabic", serif;
            }
            .a4-sheet {
              box-sizing: border-box;
              page-break-after: always;
              break-after: page;
              background: #ffffff;
              position: relative;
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
          <div class="max-w-[740px] mx-auto">
            ${htmlContent}
          </div>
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

  // Export Rekap to CSV
  const handleExportCsv = () => {
    if (filteredTahfidzList.length === 0) return;
    const headers = [
      'No',
      'Nama Siswa',
      'NIS',
      'NISN',
      'Kelas',
      'Semester',
      'Tahun Ajaran',
      'Guru Al-Quran',
      'Rata-rata Nilai',
      'Catatan',
      'Status'
    ];
    const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = filteredTahfidzList.map((r, i) => {
      const avg = computeAverageNumericScore(
        r.pembelajaranQuran || [],
        r.kegiatanQuran || [],
        r.aspekPenilaian?.nilaiUjianAlQuran || 85
      );
      return [
        i + 1,
        escapeCsv(r.siswaNama),
        escapeCsv(r.nis),
        escapeCsv(r.nisn),
        escapeCsv(r.kelas),
        escapeCsv(formatSemesterLabel(r.semester)),
        escapeCsv(r.tahunAjaran),
        escapeCsv(r.pembimbingNama),
        avg,
        escapeCsv(r.catatan),
        escapeCsv(r.status)
      ];
    });

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekap_Rapor_AlQuran_${selectedKelas}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Rekap Rapor Al-Qur'an berhasil diekspor ke CSV.");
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

      {/* Top Banner & Header */}
      <div
        className={`${
          theme === 'light'
            ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-white border-emerald-200'
            : 'bg-slate-900/90 border-slate-800'
        } p-6 rounded-2xl border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors`}
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600/10 dark:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-inner">
            <BookOpen className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Rapor Al-Qur'an (Tahfidz &amp; Tahsin)
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white shadow-sm">
                SMP Islam Modern Al Fakhir
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
              Format resmi Rapor Al-Qur'an meliputi Bagian A Pembelajaran Al-Qur'an (Pra Tahsin, Tahfizh, Lanjutan, Teori Tajwid), Bagian B Kegiatan Al-Qur'an, Catatan Huruf &amp; Pengesahan Cetak A4.
            </p>
          </div>
        </div>

        {/* Quick action buttons for Admin & Guru */}
        {currentRole !== 'siswa' && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleExportCsv}
              className="px-3.5 py-2 text-xs font-bold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ekspor Rekap CSV</span>
            </button>

            <button
              onClick={() => {
                const initialKelas = selectedKelas !== 'Semua' ? selectedKelas : 'Semua';
                setModalKelasFilter(initialKelas);
                const pool =
                  initialKelas === 'Semua'
                    ? siswaList
                    : siswaList.filter(s => (s.kelas || '').trim() === initialKelas);
                const unEvaluated =
                  pool.find(s => !raporTahfidzList.some(r => r.siswaId === s.id)) ||
                  pool[0] ||
                  siswaList[0];
                if (!unEvaluated) {
                  showToast('Data siswa belum tersedia.');
                  return;
                }
                const newRapor = generateDefaultTahfidzForSiswa(unEvaluated);
                setEditingTahfidz(newRapor);
                setIsCreatingNew(true);
                setIsManualGuruMode(false);
              }}
              className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Input Rapor Al-Qur'an Baru</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick Stat Cards */}
      {currentRole !== 'siswa' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div
            className={`${
              theme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/60 border-slate-800'
            } p-4 rounded-xl border shadow-sm`}
          >
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total Rapor Al-Qur'an
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {stats.total}
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">
              Tercatat di Sistem Penilaian
            </div>
          </div>
          <div
            className={`${
              theme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/60 border-slate-800'
            } p-4 rounded-xl border shadow-sm`}
          >
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Rapor Diterbitkan
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {stats.diterbitkan}
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Siap cetak &amp; dibagikan</div>
          </div>
          <div
            className={`${
              theme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/60 border-slate-800'
            } p-4 rounded-xl border shadow-sm`}
          >
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Rata-rata Capaian Nilai
            </div>
            <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
              {stats.avgScore} / 100
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5 font-semibold">
              Pembelajaran &amp; Ujian Al-Qur'an
            </div>
          </div>
          <div
            className={`${
              theme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/60 border-slate-800'
            } p-4 rounded-xl border shadow-sm`}
          >
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Tuntas KKM (&ge; 75)
            </div>
            <div className="text-2xl font-black text-amber-500 mt-1">
              {stats.tuntasCount} Siswa
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5 font-semibold">
              Memenuhi Standar Kelulusan
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      {currentRole !== 'siswa' && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-white dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama, NIS, atau NISN siswa..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedKelas}
                onChange={e => setSelectedKelas(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Semua">Semua Kelas</option>
                {availableKelasList.map(k => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={e => setSelectedStatus(e.target.value)}
                className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Semua">Semua Status</option>
                <option value="Diterbitkan">Diterbitkan</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Menampilkan{' '}
            <span className="font-bold text-slate-900 dark:text-white">
              {filteredTahfidzList.length}
            </span>{' '}
            rapor Al-Qur'an
          </div>
        </div>
      )}

      {/* Table of Rapor Al-Qur'an Reports */}
      <div
        className={`${
          theme === 'light' ? 'bg-white border-slate-200' : 'bg-slate-900/60 border-slate-800'
        } rounded-2xl border shadow-sm overflow-hidden`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-3.5 text-center w-12">No</th>
                <th className="p-3.5">Nama Siswa &amp; NIS / NISN</th>
                <th className="p-3.5">Kelas &amp; Semester</th>
                <th className="p-3.5">Guru Al-Qur'an</th>
                <th className="p-3.5">Capaian Pembelajaran (A)</th>
                <th className="p-3.5 text-center">Kegiatan (B)</th>
                <th className="p-3.5 text-center">Rata-rata</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5 text-center">Aksi / Cetak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTahfidzList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500">
                    <BookOpen className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      Belum ada data Rapor Al-Qur'an yang cocok
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Silakan pilih kelas lain atau klik &quot;Input Rapor Al-Qur'an Baru&quot;
                    </p>
                  </td>
                </tr>
              ) : (
                filteredTahfidzList.map((r, idx) => {
                  const pembList = r.pembelajaranQuran || [];
                  const kegList = r.kegiatanQuran || [];
                  const totalItemsA = pembList.reduce((acc, g) => acc + g.items.length, 0);
                  const totalItemsB = kegList.reduce((acc, g) => acc + g.items.length, 0);
                  const avgNilai = computeAverageNumericScore(
                    pembList,
                    kegList,
                    r.aspekPenilaian?.nilaiUjianAlQuran || 85
                  );
                  const previewGroup = pembList.find(g => g.kategori.toLowerCase().includes('tahfizh')) || pembList[0];
                  const latestCapaian = previewGroup?.items[previewGroup.items.length - 1]?.capaianAkhir || '-';

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-3.5 text-center font-mono text-slate-400">{idx + 1}</td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">{r.siswaNama}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                          NIS: {r.nis || '-'} • NISN: {r.nisn || '-'}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {r.kelas}
                        </span>
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                          {r.tahunAjaran} • {formatSemesterLabel(r.semester)}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {r.pembimbingNama}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Kepsek: {r.kepalaSekolahNama}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="text-slate-800 dark:text-slate-200 font-semibold">
                          {totalItemsA} Materi ({pembList.length} Bidang)
                        </div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[170px]">
                          Capaian: {latestCapaian}
                        </div>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {totalItemsB} Kegiatan
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                          {avgNilai}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === 'Diterbitkan'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {r.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setActivePrintTahfidz(normalizeRaporQuran(r, schoolSettings));
                              setModalBookletTab('rapor');
                            }}
                            className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 rounded-lg transition-colors cursor-pointer"
                            title="Lihat & Cetak Rapor Al-Qur'an (A4)"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {currentRole !== 'siswa' && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingTahfidz(normalizeRaporQuran(r, schoolSettings));
                                  setIsCreatingNew(false);
                                  setIsManualGuruMode(false);
                                }}
                                className="p-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-lg transition-colors cursor-pointer"
                                title="Edit Rapor Al-Qur'an"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => setDeleteConfirmId(r.id)}
                                className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors cursor-pointer"
                                title="Hapus Rapor Al-Qur'an"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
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

      {/* Confirmation Modal for Delete */}
      {deleteConfirmId && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Hapus Rapor Al-Qur'an?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Data capaian pembelajaran, kegiatan Al-Qur'an, dan catatan siswa ini akan dihapus.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteTahfidz(deleteConfirmId)}
                className="flex-1 px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ======================================================== */}
      {/* MODAL 1: PREVIEW & CETAK RAPOR AL-QUR'AN (SESUAI PDF)    */}
      {/* ======================================================== */}
      {activePrintTahfidz && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[140] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden text-slate-900 dark:text-white">
            {/* Modal Header Controls */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/90">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-wide">
                    Pratinjau &amp; Cetak Rapor Al-Qur'an (A4)
                  </h3>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {activePrintTahfidz.siswaNama}
                    </span>{' '}
                    • {activePrintTahfidz.kelas} • NIS/NISN:{' '}
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {activePrintTahfidz.nis}/ {activePrintTahfidz.nisn}
                    </span>
                  </div>
                </div>
              </div>

              {/* Navigation Tabs inside modal */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1 bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl border border-slate-300 dark:border-slate-700">
                  <button
                    onClick={() => setModalBookletTab('rapor')}
                    className={`px-3 py-1.5 text-xs rounded-lg transition-all cursor-pointer ${
                      modalBookletTab === 'rapor'
                        ? 'bg-emerald-600 text-white font-black shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60 font-semibold'
                    }`}
                  >
                    Rapor Al-Qur'an
                  </button>
                  <button
                    onClick={() => setModalBookletTab('semua')}
                    className={`px-3 py-1.5 text-xs rounded-lg transition-all cursor-pointer ${
                      modalBookletTab === 'semua'
                        ? 'bg-emerald-600 text-white font-black shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60 font-semibold'
                    }`}
                  >
                    Sampul + Rapor
                  </button>
                  <button
                    onClick={() => setModalBookletTab('cover')}
                    className={`px-3 py-1.5 text-xs rounded-lg transition-all cursor-pointer ${
                      modalBookletTab === 'cover'
                        ? 'bg-emerald-600 text-white font-black shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60 font-semibold'
                    }`}
                  >
                    Sampul Depan
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExecutePrintTahfidz(modalBookletTab === 'rapor')}
                  className="px-4 py-2 text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  onClick={() => setActivePrintTahfidz(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
                  title="Tutup Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Sheet Viewer */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-200 dark:bg-slate-950/90 flex justify-center shadow-inner">
              <div
                ref={printSheetRef}
                className="w-full max-w-[740px] shadow-2xl rounded-sm border border-slate-300 print:border-none print:shadow-none bg-white text-black"
                style={{
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  fontFamily: 'Cambria, Georgia, "Times New Roman", serif'
                }}
              >
                {/* ================================================= */}
                {/* OPSIONAL: SAMPUL DEPAN                            */}
                {/* ================================================= */}
                {(modalBookletTab === 'semua' || modalBookletTab === 'cover') && (
                  <div
                    className="a4-sheet tahfidz-sheet-cover p-8 sm:p-12 flex flex-col justify-between border-b-4 border-dashed border-slate-300 print:border-none min-h-[980px] relative"
                    style={{
                      backgroundColor: '#ffffff',
                      color: '#000000',
                      fontFamily: 'Arial, "Helvetica Neue", sans-serif'
                    }}
                  >
                    <div className="text-center pt-8">
                      <h1 className="text-xl sm:text-2xl font-black tracking-wider" style={{ color: '#000000' }}>
                        LAPORAN
                      </h1>
                      <h2 className="text-lg sm:text-xl font-bold tracking-wide mt-1" style={{ color: '#000000' }}>
                        CAPAIAN PEMBELAJARAN AL-QUR'AN PESERTA DIDIK
                      </h2>
                      <h3 className="text-base sm:text-lg font-bold tracking-normal mt-1" style={{ color: '#000000' }}>
                        TAHUN AJARAN {activePrintTahfidz.tahunAjaran}
                      </h3>
                    </div>

                    <div className="my-10 flex flex-col items-center justify-center">
                      {schoolSettings?.logoUrl &&
                      !schoolSettings.logoUrl.includes('SMP ISLAM MODERN') &&
                      !schoolSettings.logoUrl.includes('images.unsplash.com') ? (
                        <img
                          src={schoolSettings.logoUrl}
                          alt={schoolSettings.namaSekolah || 'Logo Sekolah'}
                          className="w-44 h-44 object-contain drop-shadow-sm"
                        />
                      ) : (
                        <AlFakhirLogo className="w-44 h-auto drop-shadow-sm" />
                      )}
                    </div>

                    <div className="space-y-6 max-w-md mx-auto w-full my-6">
                      <div className="text-center">
                        <div className="text-sm font-bold mb-1" style={{ color: '#000000' }}>
                          Nama Peserta Didik:
                        </div>
                        <div
                          className="border-2 border-black rounded-lg py-2.5 px-4 font-bold text-base sm:text-lg shadow-sm"
                          style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
                        >
                          {activePrintTahfidz.siswaNama}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-bold mb-1" style={{ color: '#000000' }}>
                          NIS / NISN:
                        </div>
                        <div
                          className="border-2 border-black rounded-lg py-2.5 px-4 font-mono font-bold text-base sm:text-lg shadow-sm tracking-wider"
                          style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
                        >
                          {activePrintTahfidz.nis} / {activePrintTahfidz.nisn}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-bold mb-1" style={{ color: '#000000' }}>
                          Kelas / Semester:
                        </div>
                        <div
                          className="border-2 border-black rounded-lg py-2.5 px-4 font-bold text-base sm:text-lg shadow-sm"
                          style={{ backgroundColor: '#ffffff', color: '#000000', borderColor: '#000000' }}
                        >
                          {activePrintTahfidz.kelas} &nbsp;/&nbsp; {formatSemesterLabel(activePrintTahfidz.semester)}
                        </div>
                      </div>
                    </div>

                    <div className="text-center pb-6 pt-4">
                      <div className="font-black text-sm sm:text-base tracking-wide uppercase" style={{ color: '#000000' }}>
                        {activePrintTahfidz.namaSekolah || 'SMP ISLAM MODERN AL FAKHIR DEPOK'}
                      </div>
                      <div className="text-[10px] sm:text-[11px] leading-relaxed mt-1" style={{ color: '#000000' }}>
                        Jl. Kemang RT.03 RW.06 Kel. Pasir Putih Kec. Sawangan<br />
                        Kota Depok 16519 Telp. 085281752123 Website: https://smpialfakhir.sch.id<br />
                        E-mail: smpialfakhir@gmail.com; Instagram: @smpi.alfakhir
                      </div>
                    </div>
                  </div>
                )}

                {/* ================================================= */}
                {/* LEMBAR UTAMA: RAPOR AL-QUR'AN (PERSIS TEMPLATE)   */}
                {/* ================================================= */}
                {(modalBookletTab === 'rapor' || modalBookletTab === 'semua') && (
                  <div
                    className="a4-sheet tahfidz-sheet-rapor px-8 py-7 sm:px-12 sm:py-9 flex flex-col justify-between min-h-[980px] relative"
                    style={{
                      backgroundColor: '#ffffff',
                      color: '#000000',
                      fontFamily: 'Cambria, Georgia, "Times New Roman", serif'
                    }}
                  >
                    <div>
                      {/* Top Header: Centered Small Crest + Title */}
                      <div className="text-center mb-4">
                        <div className="flex justify-center mb-1.5">
                          {schoolSettings?.logoUrl &&
                          !schoolSettings.logoUrl.includes('SMP ISLAM MODERN') &&
                          !schoolSettings.logoUrl.includes('images.unsplash.com') ? (
                            <img
                              src={schoolSettings.logoUrl}
                              alt={schoolSettings.namaSekolah || 'Logo Sekolah'}
                              className="w-14 h-12 object-contain"
                            />
                          ) : (
                            <AlFakhirLogo className="w-12 h-12" />
                          )}
                        </div>
                        <h1
                          className="text-[18px] font-black tracking-wide uppercase leading-tight"
                          style={{
                            color: '#000000',
                            fontFamily: 'Arial, "Helvetica Neue", sans-serif'
                          }}
                        >
                          RAPOR AL-QUR&apos;AN
                        </h1>
                        <div className="text-[13px] tracking-wide uppercase mt-0.5 font-normal">
                          <span>TAHUN AJARAN </span>
                          <span style={{ color: '#000000' }}>{activePrintTahfidz.tahunAjaran}</span>
                          <span> | SEMESTER </span>
                          <span style={{ color: '#000000' }}>
                            {formatSemesterLabel(activePrintTahfidz.semester)}
                          </span>
                        </div>
                      </div>

                      {/* Identity 2-Column Grid */}
                      <div className="grid grid-cols-12 gap-2 text-[12px] leading-snug mb-3.5 mt-3">
                        <div className="col-span-6 space-y-0.5">
                          <div className="grid grid-cols-[88px_10px_1fr]">
                            <span style={{ color: '#000000' }}>Nama Siswa</span>
                            <span style={{ color: '#000000' }}>:</span>
                            <span className="font-medium" style={{ color: '#000000' }}>
                              {activePrintTahfidz.siswaNama}
                            </span>
                          </div>
                          <div className="grid grid-cols-[88px_10px_1fr]">
                            <span style={{ color: '#000000' }}>NIS/ NISN</span>
                            <span style={{ color: '#000000' }}>:</span>
                            <span className="font-medium" style={{ color: '#000000' }}>
                              {activePrintTahfidz.nis}/ {activePrintTahfidz.nisn}
                            </span>
                          </div>
                        </div>

                        <div className="col-span-6 space-y-0.5">
                          <div className="grid grid-cols-[96px_10px_1fr]">
                            <span style={{ color: '#000000' }}>Kelas</span>
                            <span style={{ color: '#000000' }}>:</span>
                            <span className="font-medium" style={{ color: '#000000' }}>
                              {activePrintTahfidz.kelas}
                            </span>
                          </div>
                          <div className="grid grid-cols-[96px_10px_1fr]">
                            <span style={{ color: '#000000' }}>Guru Al-Qur&apos;an</span>
                            <span style={{ color: '#000000' }}>:</span>
                            <span className="font-medium" style={{ color: '#000000' }}>
                              {activePrintTahfidz.pembimbingNama}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* A. PEMBELAJARAN AL-QUR'AN */}
                      <div className="mb-3.5">
                        <div
                          className="text-[12px] font-bold uppercase tracking-wide mb-1"
                          style={{ color: '#000000' }}
                        >
                          A. PEMBELAJARAN AL-QUR&apos;AN
                        </div>
                        <table
                          className="w-full border-collapse text-[12px]"
                          style={{ borderColor: '#000000', color: '#000000' }}
                        >
                          <thead>
                            <tr
                              className="font-bold text-center"
                              style={{
                                backgroundColor: '#ffffff',
                                fontFamily: 'Arial, "Helvetica Neue", sans-serif'
                              }}
                            >
                              <th
                                className="border border-black py-1.5 px-2 w-[38px]"
                                style={{ borderColor: '#000000' }}
                              >
                                NO
                              </th>
                              <th
                                className="border border-black py-1.5 px-3 text-center"
                                style={{ borderColor: '#000000' }}
                              >
                                MATA PELAJARAN
                              </th>
                              <th
                                className="border border-black py-1.5 px-2 w-[180px]"
                                style={{ borderColor: '#000000' }}
                              >
                                CAPAIAN AKHIR
                              </th>
                              <th
                                className="border border-black py-1.5 px-2 w-[62px]"
                                style={{ borderColor: '#000000' }}
                              >
                                KKM
                              </th>
                              <th
                                className="border border-black py-1.5 px-2 w-[68px]"
                                style={{ borderColor: '#000000' }}
                              >
                                NILAI
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {(activePrintTahfidz.pembelajaranQuran || []).map((group, gIdx) => {
                              const items = group.items || [];
                              return (
                                <React.Fragment key={group.id}>
                                  <tr>
                                    <td
                                      rowSpan={items.length + 1}
                                      className="border border-black text-center align-middle font-normal"
                                      style={{ borderColor: '#000000', color: '#000000' }}
                                    >
                                      {group.nomor || gIdx + 1}
                                    </td>
                                    <td
                                      colSpan={4}
                                      className="border border-black px-2 py-0.5 text-left font-bold"
                                      style={{ borderColor: '#000000', color: '#000000' }}
                                    >
                                      {group.kategori}
                                    </td>
                                  </tr>
                                  {items.map(item => (
                                    <tr key={item.id}>
                                      <td
                                        className="border border-black px-2 py-0.5 text-left"
                                        style={{ borderColor: '#000000', color: '#000000' }}
                                      >
                                        {item.mataPelajaran}
                                      </td>
                                      <td
                                        className="border border-black px-2 py-0.5 text-center"
                                        style={{ borderColor: '#000000', color: '#000000' }}
                                      >
                                        {item.capaianAkhir || '-'}
                                      </td>
                                      <td
                                        className="border border-black px-2 py-0.5 text-center"
                                        style={{ borderColor: '#000000', color: '#000000' }}
                                      >
                                        {item.kkm ?? '-'}
                                      </td>
                                      <td
                                        className="border border-black px-2 py-0.5 text-center"
                                        style={{ borderColor: '#000000', color: '#000000' }}
                                      >
                                        {item.nilai !== null && item.nilai !== undefined && item.nilai !== ''
                                          ? item.nilai
                                          : '-'}
                                      </td>
                                    </tr>
                                  ))}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* B. KEGIATAN AL-QUR'AN */}
                      <div className="mb-3.5">
                        <div
                          className="text-[12px] font-bold uppercase tracking-wide mb-1"
                          style={{ color: '#000000' }}
                        >
                          B. KEGIATAN AL-QUR&apos;AN
                        </div>
                        <table
                          className="w-full border-collapse text-[12px]"
                          style={{ borderColor: '#000000', color: '#000000' }}
                        >
                          <thead>
                            <tr
                              className="font-bold text-center"
                              style={{
                                backgroundColor: '#ffffff',
                                fontFamily: 'Arial, "Helvetica Neue", sans-serif'
                              }}
                            >
                              <th
                                className="border border-black py-1.5 px-2 w-[38px]"
                                style={{ borderColor: '#000000' }}
                              >
                                NO
                              </th>
                              <th
                                className="border border-black py-1.5 px-3 text-center"
                                style={{ borderColor: '#000000' }}
                              >
                                KEGIATAN
                              </th>
                              <th
                                className="border border-black py-1.5 px-2 w-[180px]"
                                style={{ borderColor: '#000000' }}
                              >
                                KETERANGAN
                              </th>
                              <th
                                className="border border-black py-1.5 px-2 w-[62px]"
                                style={{ borderColor: '#000000' }}
                              >
                                KKM
                              </th>
                              <th
                                className="border border-black py-1.5 px-2 w-[68px]"
                                style={{ borderColor: '#000000' }}
                              >
                                NILAI
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {(activePrintTahfidz.kegiatanQuran || []).map((group, gIdx) => {
                              const items = group.items || [];
                              return (
                                <React.Fragment key={group.id}>
                                  <tr>
                                    <td
                                      rowSpan={items.length + 1}
                                      className="border border-black text-center align-middle font-normal"
                                      style={{ borderColor: '#000000', color: '#000000' }}
                                    >
                                      {group.nomor || gIdx + 1}
                                    </td>
                                    <td
                                      colSpan={4}
                                      className="border border-black px-2 py-0.5 text-left font-bold"
                                      style={{ borderColor: '#000000', color: '#000000' }}
                                    >
                                      {group.namaKegiatan}
                                    </td>
                                  </tr>
                                  {items.map(item => {
                                    const hasKkm =
                                      item.kkm !== null &&
                                      item.kkm !== undefined &&
                                      String(item.kkm).trim() !== '' &&
                                      String(item.kkm).trim() !== '-';

                                    return (
                                      <tr key={item.id}>
                                        <td
                                          className="border border-black px-2 py-0.5 text-left"
                                          style={{ borderColor: '#000000', color: '#000000' }}
                                        >
                                          {item.subKegiatan}
                                        </td>
                                        <td
                                          className="border border-black px-2 py-0.5 text-center"
                                          style={{ borderColor: '#000000', color: '#000000' }}
                                        >
                                          {item.keterangan || '-'}
                                        </td>
                                        {hasKkm ? (
                                          <>
                                            <td
                                              className="border border-black px-2 py-0.5 text-center"
                                              style={{ borderColor: '#000000', color: '#000000' }}
                                            >
                                              {item.kkm}
                                            </td>
                                            <td
                                              className="border border-black px-2 py-0.5 text-center"
                                              style={{ borderColor: '#000000', color: '#000000' }}
                                            >
                                              {item.nilai !== null && item.nilai !== undefined && item.nilai !== ''
                                                ? item.nilai
                                                : '-'}
                                            </td>
                                          </>
                                        ) : (
                                          <td
                                            colSpan={2}
                                            className="border border-black px-2 py-0.5 text-center font-medium"
                                            style={{ borderColor: '#000000', color: '#000000' }}
                                          >
                                            {item.nilai !== null && item.nilai !== undefined && item.nilai !== ''
                                              ? item.nilai
                                              : '-'}
                                          </td>
                                        )}
                                      </tr>
                                    );
                                  })}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* C. CATATAN */}
                      <div className="mb-4">
                        <div
                          className="text-[12px] font-bold uppercase tracking-wide mb-1"
                          style={{ color: '#000000' }}
                        >
                          C. CATATAN
                        </div>
                        <div
                          dir="auto"
                          className="border border-black px-3 py-2.5 text-[12px] text-center leading-relaxed min-h-[38px] flex items-center justify-center"
                          style={{
                            borderColor: '#000000',
                            color: '#000000',
                            backgroundColor: '#ffffff'
                          }}
                        >
                          <span className="whitespace-pre-line">
                            {activePrintTahfidz.catatan || '-'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Footer: Titimangsa & Tanda Tangan */}
                    <div className="pt-1 text-[12px]" style={{ color: '#000000' }}>
                      {/* Right-aligned Date */}
                      <div className="flex justify-end mb-2">
                        <div className="w-[260px] text-left leading-snug">
                          <div className="grid grid-cols-[78px_10px_1fr]">
                            <span>Diberikan di</span>
                            <span>:</span>
                            <span>{activePrintTahfidz.tempatPenerbitan || 'Depok'}</span>
                          </div>
                          <div className="grid grid-cols-[78px_10px_1fr]">
                            <span>Tanggal</span>
                            <span>:</span>
                            <span style={{ color: '#000000' }}>
                              {activePrintTahfidz.tanggalPenerbitan || '22 November 2026'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Top Row Signatures: Orang Tua/Wali & Guru Al-Qur'an */}
                      <div className="grid grid-cols-2 gap-6 text-center mt-1">
                        <div>
                          <div>Orang Tua/ Wali</div>
                          <div className="h-14"></div>
                          <div>
                            ( &nbsp;……………………………….&nbsp; )
                          </div>
                        </div>
                        <div>
                          <div>Guru Al-Qur&apos;an</div>
                          <div className="h-14"></div>
                          <div style={{ color: '#000000' }}>
                            ( {formatTeacherSignatureName(activePrintTahfidz.pembimbingNama)} )
                          </div>
                        </div>
                      </div>

                      {/* Bottom Centered Signature: Kepala Sekolah */}
                      <div className="text-center mt-2">
                        <div>Mengetahui,</div>
                        <div>Kepala Sekolah</div>
                        <div className="h-14"></div>
                        <div>
                          ( {activePrintTahfidz.kepalaSekolahNama || 'Deny Rahmat, S.Sos.I'} )
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ======================================================== */}
      {/* MODAL 2: INPUT & EDIT RAPOR AL-QUR'AN                    */}
      {/* ======================================================== */}
      {editingTahfidz && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[140] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden text-slate-900 dark:text-white">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isCreatingNew
                      ? "Input Rapor Al-Qur'an Siswa Baru"
                      : "Edit Rapor Al-Qur'an (Bagian A, B & Catatan)"}
                  </h3>
                  <div className="text-[11px] text-slate-500">
                    {editingTahfidz.siswaNama} • {editingTahfidz.kelas} • NIS/NISN:{' '}
                    {editingTahfidz.nis}/ {editingTahfidz.nisn}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditingTahfidz(null);
                  setIsCreatingNew(false);
                  setIsManualGuruMode(false);
                }}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="p-5 overflow-y-auto space-y-6 text-xs">
              {/* Student Picker with Class Filter if Creating New */}
              {isCreatingNew && (
                <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800/60 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-3">
                    <div>
                      <label className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1.5 mb-1.5">
                        <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Filter Kelas:</span>
                      </label>
                      <select
                        value={modalKelasFilter}
                        onChange={e => {
                          const nextKelas = e.target.value;
                          setModalKelasFilter(nextKelas);
                          const candidates = (
                            nextKelas === 'Semua'
                              ? siswaList
                              : siswaList.filter(s => (s.kelas || '').trim() === nextKelas)
                          ).sort((a, b) =>
                            (a.nama || '').localeCompare(b.nama || '', 'id', {
                              sensitivity: 'base'
                            })
                          );
                          const nextTarget =
                            candidates.find(s => !raporTahfidzList.some(r => r.siswaId === s.id)) ||
                            candidates[0];
                          if (nextTarget) {
                            const newTemplate = generateDefaultTahfidzForSiswa(nextTarget);
                            setEditingTahfidz(prev =>
                              prev
                                ? {
                                    ...newTemplate,
                                    semester: prev.semester,
                                    tahunAjaran: prev.tahunAjaran,
                                    pembimbingNama: prev.pembimbingNama,
                                    kepalaSekolahNama: prev.kepalaSekolahNama,
                                    tempatPenerbitan: prev.tempatPenerbitan,
                                    tanggalPenerbitan: prev.tanggalPenerbitan
                                  }
                                : newTemplate
                            );
                          }
                        }}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="Semua">Semua Kelas ({siswaList.length})</option>
                        {availableKelasList.map(k => {
                          const count = siswaList.filter(s => (s.kelas || '').trim() === k).length;
                          return (
                            <option key={k} value={k}>
                              {k} ({count} siswa)
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="font-bold text-slate-900 dark:text-white text-xs">
                          Pilih Siswa Target:
                        </label>
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {modalFilteredSiswaList.length} siswa
                          {modalKelasFilter !== 'Semua' ? ` di ${modalKelasFilter}` : ''}
                        </span>
                      </div>
                      <select
                        value={editingTahfidz.siswaId}
                        onChange={e => {
                          const targetSiswa =
                            modalFilteredSiswaList.find(s => s.id === e.target.value) ||
                            siswaList.find(s => s.id === e.target.value);
                          if (targetSiswa) {
                            const newTemplate = generateDefaultTahfidzForSiswa(targetSiswa);
                            setEditingTahfidz(prev =>
                              prev
                                ? {
                                    ...newTemplate,
                                    semester: prev.semester,
                                    tahunAjaran: prev.tahunAjaran,
                                    pembimbingNama: prev.pembimbingNama,
                                    kepalaSekolahNama: prev.kepalaSekolahNama,
                                    tempatPenerbitan: prev.tempatPenerbitan,
                                    tanggalPenerbitan: prev.tanggalPenerbitan
                                  }
                                : newTemplate
                            );
                          }
                        }}
                        disabled={modalFilteredSiswaList.length === 0}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                      >
                        {modalFilteredSiswaList.length === 0 ? (
                          <option value="">Tidak ada siswa di kelas ini</option>
                        ) : (
                          modalFilteredSiswaList.map(s => {
                            const sudahAda = raporTahfidzList.some(r => r.siswaId === s.id);
                            return (
                              <option key={s.id} value={s.id}>
                                {s.nama} ({s.kelas}) - NISN: {s.nisn}
                                {sudahAda ? ' • [Sudah Ada]' : ''}
                              </option>
                            );
                          })
                        )}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* General Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Tahun Ajaran &amp; Semester
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editingTahfidz.tahunAjaran}
                      onChange={e =>
                        setEditingTahfidz({ ...editingTahfidz, tahunAjaran: e.target.value })
                      }
                      placeholder="2026/2027"
                      className="w-28 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <select
                      value={
                        formatSemesterLabel(editingTahfidz.semester) === 'GENAP'
                          ? 'Genap'
                          : 'Ganjil'
                      }
                      onChange={e =>
                        setEditingTahfidz({ ...editingTahfidz, semester: e.target.value })
                      }
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="Ganjil">Ganjil</option>
                      <option value="Genap">Genap</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Guru Al-Qur&apos;an
                    </label>
                    {guruQuranSelectGroups.all.length > 0 && (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {guruQuranSelectGroups.all.length} guru
                      </span>
                    )}
                  </div>
                  {isManualGuruMode ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={editingTahfidz.pembimbingNama}
                        onChange={e =>
                          setEditingTahfidz({
                            ...editingTahfidz,
                            pembimbingNama: e.target.value,
                            pembimbingNip: '-'
                          })
                        }
                        placeholder="Ketik nama Guru Al-Qur'an..."
                        className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-lg border border-emerald-500 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setIsManualGuruMode(false)}
                        title="Kembali ke pilihan daftar guru"
                        className="px-3 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0 cursor-pointer"
                      >
                        Daftar
                      </button>
                    </div>
                  ) : (
                    <select
                      value={editingTahfidz.pembimbingNama || ''}
                      onChange={e => {
                        const val = e.target.value;
                        if (val === '__MANUAL__') {
                          setIsManualGuruMode(true);
                          return;
                        }
                        const matchedGuru = guruQuranSelectGroups.all.find(
                          g => g.nama === val
                        );
                        setEditingTahfidz({
                          ...editingTahfidz,
                          pembimbingNama: val,
                          pembimbingNip: matchedGuru?.nip || '-'
                        });
                      }}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {!editingTahfidz.pembimbingNama && (
                        <option value="">-- Pilih Guru Al-Qur&apos;an --</option>
                      )}
                      {editingTahfidz.pembimbingNama &&
                        !guruQuranSelectGroups.all.some(
                          g => g.nama === editingTahfidz.pembimbingNama
                        ) && (
                          <option value={editingTahfidz.pembimbingNama}>
                            {editingTahfidz.pembimbingNama}
                          </option>
                        )}
                      {guruQuranSelectGroups.priority.length > 0 ? (
                        <>
                          <optgroup label="Guru Al-Qur'an / Tahfidz / PAI">
                            {guruQuranSelectGroups.priority.map(g => (
                              <option key={g.id} value={g.nama}>
                                {g.nama}
                                {g.mataPelajaran ? ` — ${g.mataPelajaran}` : ''}
                              </option>
                            ))}
                          </optgroup>
                          {guruQuranSelectGroups.others.length > 0 && (
                            <optgroup label="Semua Guru Lainnya">
                              {guruQuranSelectGroups.others.map(g => (
                                <option key={g.id} value={g.nama}>
                                  {g.nama}
                                  {g.mataPelajaran ? ` — ${g.mataPelajaran}` : ''}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </>
                      ) : (
                        guruQuranSelectGroups.all.map(g => (
                          <option key={g.id} value={g.nama}>
                            {g.nama}
                            {g.mataPelajaran ? ` — ${g.mataPelajaran}` : ''}
                          </option>
                        ))
                      )}
                      <option value="__MANUAL__">+ Ketik Nama Guru Manual...</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={editingTahfidz.kepalaSekolahNama}
                    onChange={e =>
                      setEditingTahfidz({ ...editingTahfidz, kepalaSekolahNama: e.target.value })
                    }
                    placeholder="Deny Rahmat, S.Sos.I"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Diberikan di &amp; Tanggal
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editingTahfidz.tempatPenerbitan}
                      onChange={e =>
                        setEditingTahfidz({ ...editingTahfidz, tempatPenerbitan: e.target.value })
                      }
                      placeholder="Depok"
                      className="w-28 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      value={editingTahfidz.tanggalPenerbitan}
                      onChange={e =>
                        setEditingTahfidz({ ...editingTahfidz, tanggalPenerbitan: e.target.value })
                      }
                      placeholder="22 November 2026"
                      className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION A: PEMBELAJARAN AL-QUR'AN */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-600" />
                    <span>A. Pembelajaran Al-Qur'an</span>
                  </h4>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTahfidz({
                          ...editingTahfidz,
                          pembelajaranQuran: createDefaultPembelajaranQuran()
                        });
                      }}
                      className="text-[11px] font-semibold text-slate-500 hover:text-emerald-600 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Standar PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const current = editingTahfidz.pembelajaranQuran || [];
                        const nextNo = current.length + 1;
                        setEditingTahfidz({
                          ...editingTahfidz,
                          pembelajaranQuran: [
                            ...current,
                            {
                              id: `pg-${Date.now()}`,
                              nomor: nextNo,
                              kategori: 'Kategori Baru',
                              items: [
                                {
                                  id: `pi-${Date.now()}`,
                                  mataPelajaran: 'Materi Baru',
                                  capaianAkhir: '-',
                                  kkm: 75,
                                  nilai: 85
                                }
                              ]
                            }
                          ]
                        });
                      }}
                      className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Tambah Kelompok
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {(editingTahfidz.pembelajaranQuran || []).map((group, gIdx) => (
                    <div
                      key={group.id}
                      className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/40 dark:bg-slate-800/20"
                    >
                      {/* Group Header */}
                      <div className="px-3 py-2 bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className="w-6 h-6 rounded-md bg-emerald-600 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                            {gIdx + 1}
                          </span>
                          <input
                            type="text"
                            value={group.kategori}
                            onChange={e => {
                              const nextGroups = cloneGroups(editingTahfidz.pembelajaranQuran || []);
                              nextGroups[gIdx].kategori = e.target.value;
                              setEditingTahfidz({ ...editingTahfidz, pembelajaranQuran: nextGroups });
                            }}
                            className="px-2.5 py-1 text-xs font-bold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white w-56"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const nextGroups = cloneGroups(editingTahfidz.pembelajaranQuran || []);
                              nextGroups[gIdx].items.push({
                                id: `pi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                                mataPelajaran: 'Baris Baru',
                                capaianAkhir: '-',
                                kkm: 75,
                                nilai: 85
                              });
                              setEditingTahfidz({ ...editingTahfidz, pembelajaranQuran: nextGroups });
                            }}
                            className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Baris
                          </button>
                          {(editingTahfidz.pembelajaranQuran || []).length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextGroups = (editingTahfidz.pembelajaranQuran || []).filter(
                                  (_, idx) => idx !== gIdx
                                );
                                setEditingTahfidz({ ...editingTahfidz, pembelajaranQuran: nextGroups });
                              }}
                              className="p-1 text-slate-400 hover:text-rose-500"
                              title="Hapus kelompok ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Group Items Table */}
                      <table className="w-full text-left text-xs">
                        <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40">
                          <tr>
                            <th className="p-2 pl-3">Mata Pelajaran</th>
                            <th className="p-2">Capaian Akhir</th>
                            <th className="p-2 w-20 text-center">KKM</th>
                            <th className="p-2 w-24 text-center">Nilai</th>
                            <th className="p-2 w-10 text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                          {group.items.map((item, iIdx) => (
                            <tr key={item.id}>
                              <td className="p-2 pl-3">
                                <input
                                  type="text"
                                  value={item.mataPelajaran}
                                  onChange={e => {
                                    const nextGroups = cloneGroups(
                                      editingTahfidz.pembelajaranQuran || []
                                    );
                                    nextGroups[gIdx].items[iIdx].mataPelajaran = e.target.value;
                                    setEditingTahfidz({
                                      ...editingTahfidz,
                                      pembelajaranQuran: nextGroups
                                    });
                                  }}
                                  className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.capaianAkhir}
                                  onChange={e => {
                                    const nextGroups = cloneGroups(
                                      editingTahfidz.pembelajaranQuran || []
                                    );
                                    nextGroups[gIdx].items[iIdx].capaianAkhir = e.target.value;
                                    setEditingTahfidz({
                                      ...editingTahfidz,
                                      pembelajaranQuran: nextGroups
                                    });
                                  }}
                                  placeholder="cth: Hal. 21 atau QS. An Nas : 6"
                                  className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="text"
                                  value={item.kkm ?? ''}
                                  onChange={e => {
                                    const nextGroups = cloneGroups(
                                      editingTahfidz.pembelajaranQuran || []
                                    );
                                    nextGroups[gIdx].items[iIdx].kkm = e.target.value;
                                    setEditingTahfidz({
                                      ...editingTahfidz,
                                      pembelajaranQuran: nextGroups
                                    });
                                  }}
                                  className="w-16 px-2 py-1 text-xs text-center font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="text"
                                  value={item.nilai ?? ''}
                                  onChange={e => {
                                    const nextGroups = cloneGroups(
                                      editingTahfidz.pembelajaranQuran || []
                                    );
                                    nextGroups[gIdx].items[iIdx].nilai = e.target.value;
                                    setEditingTahfidz({
                                      ...editingTahfidz,
                                      pembelajaranQuran: nextGroups
                                    });
                                  }}
                                  placeholder="85"
                                  className="w-20 px-2 py-1 text-xs text-center font-mono font-bold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-1 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="p-2 text-center">
                                {group.items.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextGroups = cloneGroups(
                                        editingTahfidz.pembelajaranQuran || []
                                      );
                                      nextGroups[gIdx].items = nextGroups[gIdx].items.filter(
                                        (_, idx) => idx !== iIdx
                                      );
                                      setEditingTahfidz({
                                        ...editingTahfidz,
                                        pembelajaranQuran: nextGroups
                                      });
                                    }}
                                    className="text-slate-400 hover:text-rose-500"
                                    title="Hapus baris"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION B: KEGIATAN AL-QUR'AN */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>B. Kegiatan Al-Qur'an</span>
                  </h4>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTahfidz({
                          ...editingTahfidz,
                          kegiatanQuran: createDefaultKegiatanQuran()
                        });
                      }}
                      className="text-[11px] font-semibold text-slate-500 hover:text-emerald-600 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Standar PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const current = editingTahfidz.kegiatanQuran || [];
                        setEditingTahfidz({
                          ...editingTahfidz,
                          kegiatanQuran: [
                            ...current,
                            {
                              id: `kg-${Date.now()}`,
                              nomor: current.length + 1,
                              namaKegiatan: 'Kegiatan Al-Qur\'an Baru',
                              items: [
                                {
                                  id: `ki-${Date.now()}`,
                                  subKegiatan: 'Juz',
                                  keterangan: '30',
                                  kkm: 75,
                                  nilai: 85
                                }
                              ]
                            }
                          ]
                        });
                      }}
                      className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Tambah Kegiatan
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/40 dark:bg-slate-800/20">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/80">
                      <tr>
                        <th className="p-2.5 text-center w-10">No</th>
                        <th className="p-2.5">Nama Kegiatan</th>
                        <th className="p-2.5 w-32">Sub / Label</th>
                        <th className="p-2.5 w-28">Keterangan</th>
                        <th className="p-2.5 w-24 text-center" title="Kosongkan KKM untuk nilai huruf (seperti Sahabat Muroja'ah: A)">
                          KKM (Opsional)
                        </th>
                        <th className="p-2.5 w-24 text-center">Nilai / Predikat</th>
                        <th className="p-2.5 w-10 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                      {(editingTahfidz.kegiatanQuran || []).map((group, gIdx) =>
                        group.items.map((item, iIdx) => (
                          <tr key={item.id}>
                            <td className="p-2 text-center font-mono font-bold text-slate-400">
                              {iIdx === 0 ? gIdx + 1 : ''}
                            </td>
                            <td className="p-2">
                              {iIdx === 0 ? (
                                <input
                                  type="text"
                                  value={group.namaKegiatan}
                                  onChange={e => {
                                    const nextKeg = cloneGroups(editingTahfidz.kegiatanQuran || []);
                                    nextKeg[gIdx].namaKegiatan = e.target.value;
                                    setEditingTahfidz({ ...editingTahfidz, kegiatanQuran: nextKeg });
                                  }}
                                  className="w-full px-2 py-1 text-xs font-bold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                />
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">
                                  Lanjutan {group.namaKegiatan}
                                </span>
                              )}
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.subKegiatan}
                                onChange={e => {
                                  const nextKeg = cloneGroups(editingTahfidz.kegiatanQuran || []);
                                  nextKeg[gIdx].items[iIdx].subKegiatan = e.target.value;
                                  setEditingTahfidz({ ...editingTahfidz, kegiatanQuran: nextKeg });
                                }}
                                placeholder="Utsmani / Juz"
                                className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </td>
                            <td className="p-2">
                              <input
                                type="text"
                                value={item.keterangan}
                                onChange={e => {
                                  const nextKeg = cloneGroups(editingTahfidz.kegiatanQuran || []);
                                  nextKeg[gIdx].items[iIdx].keterangan = e.target.value;
                                  setEditingTahfidz({ ...editingTahfidz, kegiatanQuran: nextKeg });
                                }}
                                placeholder="1 / 30"
                                className="w-full px-2 py-1 text-xs text-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <input
                                type="text"
                                value={item.kkm ?? ''}
                                onChange={e => {
                                  const nextKeg = cloneGroups(editingTahfidz.kegiatanQuran || []);
                                  nextKeg[gIdx].items[iIdx].kkm = e.target.value;
                                  setEditingTahfidz({ ...editingTahfidz, kegiatanQuran: nextKeg });
                                }}
                                placeholder="-"
                                title="Biarkan kosong agar kolom KKM & Nilai digabung seperti Sahabat Muroja'ah"
                                className="w-16 px-2 py-1 text-xs text-center font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </td>
                            <td className="p-2 text-center">
                              <input
                                type="text"
                                value={item.nilai ?? ''}
                                onChange={e => {
                                  const nextKeg = cloneGroups(editingTahfidz.kegiatanQuran || []);
                                  nextKeg[gIdx].items[iIdx].nilai = e.target.value;
                                  setEditingTahfidz({ ...editingTahfidz, kegiatanQuran: nextKeg });
                                }}
                                placeholder="80 / A"
                                className="w-20 px-2 py-1 text-xs text-center font-mono font-bold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </td>
                            <td className="p-2 text-center">
                              {(editingTahfidz.kegiatanQuran || []).length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextKeg = (editingTahfidz.kegiatanQuran || []).filter(
                                      (_, idx) => idx !== gIdx
                                    );
                                    setEditingTahfidz({ ...editingTahfidz, kegiatanQuran: nextKeg });
                                  }}
                                  className="text-slate-400 hover:text-rose-500"
                                  title="Hapus kegiatan"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SECTION C: CATATAN */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-xs uppercase text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-emerald-600" />
                    <span>C. Catatan Guru Al-Qur'an</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 mr-1">Sisipkan Huruf:</span>
                    {ARABIC_HELPER_CHARS.map(ch => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() =>
                          setEditingTahfidz({
                            ...editingTahfidz,
                            catatan: `${editingTahfidz.catatan || ''}${editingTahfidz.catatan ? ' ' : ''}${ch}`
                          })
                        }
                        className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-slate-300 dark:border-slate-700 font-arabic text-sm cursor-pointer"
                        title={`Sisipkan huruf ${ch}`}
                      >
                        {ch}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTahfidz({
                          ...editingTahfidz,
                          catatan:
                            'Ananda perlu berlatih cara membaca huruf ص - ض - ط - ظ, karena masih sering tertukar saat penyebutannya'
                        })
                      }
                      className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline ml-2 cursor-pointer"
                    >
                      Gunakan Contoh PDF
                    </button>
                  </div>
                </div>
                <textarea
                  rows={3}
                  dir="auto"
                  value={editingTahfidz.catatan}
                  onChange={e => setEditingTahfidz({ ...editingTahfidz, catatan: e.target.value })}
                  className="w-full p-3 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white leading-relaxed focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Status Selector */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Status Penerbitan Rapor
                </span>
                <select
                  value={editingTahfidz.status}
                  onChange={e =>
                    setEditingTahfidz({ ...editingTahfidz, status: e.target.value as any })
                  }
                  className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Diterbitkan">Diterbitkan (Siap Cetak)</option>
                  <option value="Draft">Draft (Belum Selesai)</option>
                </select>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-800/80">
              <button
                onClick={() => {
                  setEditingTahfidz(null);
                  setIsCreatingNew(false);
                  setIsManualGuruMode(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                onClick={handleSaveTahfidz}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Rapor Al-Qur'an</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
