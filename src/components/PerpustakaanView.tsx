import React, { useState, useEffect, useMemo } from 'react';
import {
  Library,
  BookOpen,
  Search,
  Plus,
  Edit3,
  Trash2,
  Bookmark,
  BookmarkCheck,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Users,
  BarChart3,
  FileSpreadsheet,
  ExternalLink,
  X,
  Upload,
  Check,
  AlertCircle,
  Printer,
  Minus,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  BookMarked
} from 'lucide-react';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import {
  BukuPerpustakaan,
  PeminjamanBuku,
  KategoriBukuPerpustakaan,
  FormatBukuPerpustakaan,
  PerpustakaanSubTab,
  StatusPeminjamanBuku,
  Siswa,
  Guru,
  Staf,
  Role,
  SchoolSettings
} from '../types/school';
import { findActiveGuruByEmail } from '../lib/guruMapelFilter';
import { dbSaveItem, dbSaveItemMerge, dbDeleteItem } from '../lib/firebaseSync';
import { compressImageFile } from '../utils/imageCompressor';

interface PerpustakaanViewProps {
  bukuList: BukuPerpustakaan[];
  setBukuList: React.Dispatch<React.SetStateAction<BukuPerpustakaan[]>>;
  peminjamanList: PeminjamanBuku[];
  setPeminjamanList: React.Dispatch<React.SetStateAction<PeminjamanBuku[]>>;
  siswaList: Siswa[];
  guruList: Guru[];
  stafList: Staf[];
  currentRole?: Role;
  userEmail?: string;
  loginUsername?: string;
  schoolSettings?: SchoolSettings;
  subTab?: PerpustakaanSubTab;
  setSubTab?: (subTab: PerpustakaanSubTab) => void;
  theme?: 'dark' | 'light';
}

const KATEGORI_LIST: KategoriBukuPerpustakaan[] = [
  'Buku Pelajaran',
  "Al-Qur'an & Tafsir",
  'Fiksi & Sastra',
  'Referensi & Ensiklopedia',
  'Sains & Teknologi',
  'Karya Guru & Modul',
  'Majalah & Jurnal'
];

const FORMAT_LIST: FormatBukuPerpustakaan[] = [
  'Digital (E-Book)',
  'Cetak & Digital',
  'Cetak Fisik'
];

const getCategorySpineAccent = (kategori: KategoriBukuPerpustakaan): { bg: string; stripe: string; label: string } => {
  switch (kategori) {
    case "Al-Qur'an & Tafsir":
      return { bg: 'from-emerald-900 via-teal-900 to-slate-950', stripe: 'bg-emerald-400', label: 'Al-Qur\'an' };
    case 'Buku Pelajaran':
      return { bg: 'from-sky-900 via-blue-950 to-slate-950', stripe: 'bg-sky-400', label: 'Pelajaran' };
    case 'Sains & Teknologi':
      return { bg: 'from-indigo-900 via-slate-900 to-slate-950', stripe: 'bg-indigo-400', label: 'Teknologi' };
    case 'Fiksi & Sastra':
      return { bg: 'from-amber-900 via-stone-900 to-slate-950', stripe: 'bg-amber-400', label: 'Sastra' };
    case 'Referensi & Ensiklopedia':
      return { bg: 'from-cyan-900 via-slate-900 to-slate-950', stripe: 'bg-cyan-400', label: 'Referensi' };
    case 'Karya Guru & Modul':
      return { bg: 'from-violet-900 via-slate-900 to-slate-950', stripe: 'bg-violet-400', label: 'Modul Guru' };
    case 'Majalah & Jurnal':
    default:
      return { bg: 'from-rose-900 via-slate-900 to-slate-950', stripe: 'bg-rose-400', label: 'Jurnal' };
  }
};

const addDaysIso = (baseDateIso: string, days: number): string => {
  const dt = new Date(baseDateIso);
  if (isNaN(dt.getTime())) return baseDateIso;
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().split('T')[0];
};

const computeOverdueDays = (jatuhTempo: string, referenceIso: string): number => {
  const due = new Date(`${jatuhTempo}T00:00:00`);
  const ref = new Date(`${referenceIso}T00:00:00`);
  if (isNaN(due.getTime()) || isNaN(ref.getTime())) return 0;
  const diff = Math.floor((ref.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
};

const formatRupiah = (amount: number): string => {
  return `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
};

export const PerpustakaanView: React.FC<PerpustakaanViewProps> = ({
  bukuList,
  setBukuList,
  peminjamanList,
  setPeminjamanList,
  siswaList,
  guruList,
  stafList,
  currentRole = 'admin',
  userEmail = '',
  loginUsername = '',
  schoolSettings,
  subTab: controlledSubTab,
  setSubTab: setControlledSubTab,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const isLibraryManager = currentRole === 'admin' || currentRole === 'staf';
  const canContributeBook =
    isLibraryManager || currentRole === 'guru' || currentRole === 'guru_quran' || currentRole === 'guru_bk';
  const isMonitoringOnly = currentRole === 'kepsek';

  const [internalSubTab, setInternalSubTab] = useState<PerpustakaanSubTab>('katalog');
  const activeSubTab = controlledSubTab ?? internalSubTab;
  const setActiveSubTab = (tab: PerpustakaanSubTab) => {
    setInternalSubTab(tab);
    if (setControlledSubTab) setControlledSubTab(tab);
  };

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Resolve current logged-in member identity
  const activeMember = useMemo(() => {
    const emailLower = userEmail.toLowerCase().trim();
    const userLower = loginUsername.toLowerCase().trim();
    const emailPrefix = emailLower.split('@')[0] || '';
    const userPrefix = userLower.split('@')[0] || '';

    if (currentRole === 'siswa') {
      const matchedSiswa = siswaList.find(s => {
        const u = (s.username || '').toLowerCase().trim();
        const e = (s.email || '').toLowerCase().trim();
        const ep = e.split('@')[0] || '';
        const nis = (s.nis || '').toLowerCase().trim();
        const nisn = (s.nisn || '').toLowerCase().trim();
        return (
          (userLower && (u === userLower || u === userPrefix || nis === userLower || nisn === userLower)) ||
          (emailLower && (e === emailLower || ep === emailPrefix || nis === emailPrefix || nisn === emailPrefix))
        );
      });
      if (matchedSiswa) {
        return {
          id: matchedSiswa.id,
          nama: matchedSiswa.nama,
          tipe: 'Siswa' as const,
          kelasOrBagian: matchedSiswa.kelas,
          kode: matchedSiswa.nisn || matchedSiswa.nis,
          telepon: matchedSiswa.teleponWali || '',
          fotoUrl: matchedSiswa.fotoUrl
        };
      }
      return {
        id: `siswa-${userPrefix || emailPrefix || 'tamu'}`,
        nama: loginUsername || userEmail || 'Siswa Perpustakaan',
        tipe: 'Siswa' as const,
        kelasOrBagian: 'Siswa Terdaftar',
        kode: '-',
        telepon: ''
      };
    }

    if (currentRole === 'guru' || currentRole === 'guru_quran' || currentRole === 'guru_bk') {
      const g = findActiveGuruByEmail(guruList, userEmail, currentRole, loginUsername);
      if (g) {
        return {
          id: g.id,
          nama: g.nama,
          tipe: 'Guru' as const,
          kelasOrBagian: g.mataPelajaran || g.jabatan || 'Pendidik',
          kode: g.nip || g.username || '-',
          telepon: g.telepon || '',
          fotoUrl: g.fotoUrl
        };
      }
    }

    if (currentRole === 'staf') {
      const st = stafList.find(
        s =>
          (userLower && (s.username || '').toLowerCase().trim() === userLower) ||
          (emailLower && (s.email || '').toLowerCase().trim() === emailLower)
      );
      if (st) {
        return {
          id: st.id,
          nama: st.nama,
          tipe: 'Staf' as const,
          kelasOrBagian: st.bagian || 'Tata Usaha',
          kode: st.nip || st.nik || '-',
          telepon: st.telepon || '',
          fotoUrl: st.fotoUrl
        };
      }
    }

    return {
      id: `user-${currentRole}`,
      nama:
        currentRole === 'kepsek'
          ? schoolSettings?.kepalaSekolah || 'Kepala Sekolah'
          : 'Administrator Perpustakaan',
      tipe: 'Staf' as const,
      kelasOrBagian: currentRole === 'kepsek' ? 'Kepala Sekolah' : 'Admin Sekolah',
      kode: schoolSettings?.nipKepalaSekolah || '-',
      telepon: ''
    };
  }, [currentRole, userEmail, loginUsername, siswaList, guruList, stafList, schoolSettings]);

  // Persistent per-user bookmarks
  const bookmarkStorageKey = `edu_perpustakaan_bookmarks_${(loginUsername || userEmail || currentRole).toLowerCase()}`;
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(bookmarkStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(bookmarkStorageKey, JSON.stringify(bookmarks));
    } catch {
      // ignore storage write limit
    }
  }, [bookmarks, bookmarkStorageKey]);

  const toggleBookmark = (bukuId: string) => {
    setBookmarks(prev =>
      prev.includes(bukuId) ? prev.filter(id => id !== bukuId) : [...prev, bukuId]
    );
  };

  // Toast alert state
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Catalog Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKategori, setFilterKategori] = useState<string>('Semua');
  const [filterFormat, setFilterFormat] = useState<string>('Semua');
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);

  // Circulation Filters
  const [loanSearch, setLoanSearch] = useState('');
  const [loanStatusFilter, setLoanStatusFilter] = useState<'Semua' | StatusPeminjamanBuku>('Semua');

  // Member Directory Filter & Card Preview
  const [memberTypeFilter, setMemberTypeFilter] = useState<'Siswa' | 'Guru'>('Siswa');
  const [memberSearch, setMemberSearch] = useState('');
  const [previewCardMember, setPreviewCardMember] = useState<{
    id: string;
    nama: string;
    tipe: 'Siswa' | 'Guru';
    kode: string;
    kelasOrBagian: string;
    fotoUrl?: string;
  } | null>(null);

  // E-Book Reader State
  const [readerBook, setReaderBook] = useState<BukuPerpustakaan | null>(null);
  const [readerTheme, setReaderTheme] = useState<'dark' | 'sepia' | 'light'>('sepia');
  const [readerFontSize, setReaderFontSize] = useState<number>(16);
  const [readerChapterIdx, setReaderChapterIdx] = useState<number>(0);

  // Book Add/Edit Modal
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BukuPerpustakaan | null>(null);
  const [isCompressingCover, setIsCompressingCover] = useState(false);
  const [coverCompressionInfo, setCoverCompressionInfo] = useState<string>('');
  const [bookForm, setBookForm] = useState<{
    kodeBuku: string;
    isbn: string;
    judul: string;
    penulis: string;
    penerbit: string;
    tahunTerbit: string;
    kategori: KategoriBukuPerpustakaan;
    tingkatKelas: string;
    bahasa: string;
    halaman: number;
    lokasiRak: string;
    stokTotal: number;
    format: FormatBukuPerpustakaan;
    coverUrl: string;
    fileUrl: string;
    fileName: string;
    deskripsi: string;
    kontenBacaan: string;
  }>({
    kodeBuku: '',
    isbn: '',
    judul: '',
    penulis: '',
    penerbit: '',
    tahunTerbit: '2026',
    kategori: 'Buku Pelajaran',
    tingkatKelas: 'Semua Tingkat',
    bahasa: 'Indonesia',
    halaman: 120,
    lokasiRak: 'Rak Digital',
    stokTotal: 10,
    format: 'Cetak & Digital',
    coverUrl: '',
    fileUrl: '',
    fileName: '',
    deskripsi: '',
    kontenBacaan: ''
  });

  // Delete Confirmation Modal
  const [deleteTargetBook, setDeleteTargetBook] = useState<BukuPerpustakaan | null>(null);
  const [deleteTargetLoan, setDeleteTargetLoan] = useState<PeminjamanBuku | null>(null);

  // Loan Create / Request Modal
  const [loanModalBook, setLoanModalBook] = useState<BukuPerpustakaan | null>(null);
  const [loanFormTipe, setLoanFormTipe] = useState<'Siswa' | 'Guru' | 'Staf'>('Siswa');
  const [loanBorrowerId, setLoanBorrowerId] = useState<string>('');
  const [loanDueDate, setLoanDueDate] = useState<string>(() => addDaysIso(todayIso, 7));
  const [loanNote, setLoanNote] = useState<string>('');

  // Derived Books List Filtering
  const filteredBooks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return bukuList.filter(b => {
      if (onlyBookmarks && !bookmarks.includes(b.id)) return false;
      if (filterKategori !== 'Semua' && b.kategori !== filterKategori) return false;
      if (filterFormat !== 'Semua' && b.format !== filterFormat) return false;
      if (q) {
        const hay = `${b.kodeBuku} ${b.judul} ${b.penulis} ${b.penerbit} ${b.kategori} ${b.tingkatKelas} ${b.isbn || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bukuList, onlyBookmarks, bookmarks, filterKategori, filterFormat, searchQuery]);

  // Normalized Loans with automatic overdue detection
  const enrichedLoans = useMemo(() => {
    return peminjamanList.map(loan => {
      if (loan.status === 'Dipinjam' && loan.jatuhTempo < todayIso) {
        const overdueDays = computeOverdueDays(loan.jatuhTempo, todayIso);
        return {
          ...loan,
          computedStatus: 'Terlambat' as StatusPeminjamanBuku,
          overdueDays,
          suggestedFine: overdueDays * 1000
        };
      }
      return {
        ...loan,
        computedStatus: loan.status,
        overdueDays: 0,
        suggestedFine: loan.denda || 0
      };
    });
  }, [peminjamanList, todayIso]);

  const visibleLoans = useMemo(() => {
    const q = loanSearch.toLowerCase().trim();
    return enrichedLoans.filter(item => {
      if (!isLibraryManager && !isMonitoringOnly) {
        const isOwn =
          item.peminjamId === activeMember.id ||
          item.peminjamNama.toLowerCase().trim() === activeMember.nama.toLowerCase().trim();
        if (!isOwn) return false;
      }
      if (loanStatusFilter !== 'Semua' && item.computedStatus !== loanStatusFilter) return false;
      if (q) {
        const hay = `${item.kodePeminjaman} ${item.judulBuku} ${item.kodeBuku} ${item.peminjamNama} ${item.peminjamKelasOrBagian}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedLoans, isLibraryManager, isMonitoringOnly, activeMember, loanStatusFilter, loanSearch]);

  // Library KPIs
  const totalJudul = bukuList.length;
  const totalStokEksemplar = useMemo(
    () => bukuList.reduce((sum, b) => sum + Number(b.stokTersedia || 0), 0),
    [bukuList]
  );
  const totalEbookReady = useMemo(
    () =>
      bukuList.filter(
        b => b.format !== 'Cetak Fisik' || Boolean(b.kontenBacaan?.trim()) || Boolean(b.fileUrl?.trim())
      ).length,
    [bukuList]
  );
  const activeBorrowCount = useMemo(
    () =>
      enrichedLoans.filter(l => l.computedStatus === 'Dipinjam' || l.computedStatus === 'Terlambat').length,
    [enrichedLoans]
  );
  const pendingLoanCount = useMemo(
    () => enrichedLoans.filter(l => l.computedStatus === 'Menunggu Persetujuan').length,
    [enrichedLoans]
  );

  // Split E-Book content into readable chapters/sections
  const readerChapters = useMemo(() => {
    if (!readerBook) return [];
    const raw = (readerBook.kontenBacaan || '').trim();
    if (!raw) {
      return [
        {
          title: readerBook.judul,
          body: `${readerBook.deskripsi}\n\nInformasi Koleksi:\n• Penulis: ${readerBook.penulis}\n• Penerbit: ${readerBook.penerbit} (${readerBook.tahunTerbit})\n• Kategori: ${readerBook.kategori}\n• Lokasi Rak: ${readerBook.lokasiRak}\n\nNaskah teks lengkap belum ditambahkan pada buku ini. Anda dapat mengunggah berkas atau menyalin materi bacaan melalui tombol Edit Koleksi.`
        }
      ];
    }

    const lines = raw.split(/\n/);
    const chapters: { title: string; body: string }[] = [];
    let currentTitle = 'Pengantar';
    let currentLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (/^(BAB|MODUL|UNIT|CERITA|ENTRI|BAGIAN)\s+\d+/i.test(trimmed)) {
        if (currentLines.join('\n').trim()) {
          chapters.push({ title: currentTitle, body: currentLines.join('\n').trim() });
        }
        currentTitle = trimmed;
        currentLines = [];
      } else {
        currentLines.push(line);
      }
    }
    if (currentLines.join('\n').trim() || chapters.length === 0) {
      chapters.push({ title: currentTitle, body: currentLines.join('\n').trim() });
    }
    return chapters;
  }, [readerBook]);

  // Handlers
  const handleOpenReader = (book: BukuPerpustakaan) => {
    setReaderBook(book);
    setReaderChapterIdx(0);
    const nextReadCount = (book.jumlahDibaca || 0) + 1;
    setBukuList(prev =>
      prev.map(item => (item.id === book.id ? { ...item, jumlahDibaca: nextReadCount } : item))
    );
    if (currentRole === 'siswa') {
      void dbSaveItemMerge('edu_perpustakaanBukuList', book.id, { jumlahDibaca: nextReadCount });
    }
  };

  const openAddBookModal = () => {
    setEditingBook(null);
    setCoverCompressionInfo('');
    const nextCode = `PUST-${String(bukuList.length + 1).padStart(3, '0')}`;
    setBookForm({
      kodeBuku: nextCode,
      isbn: '',
      judul: '',
      penulis: currentRole === 'admin' || currentRole === 'staf' ? '' : activeMember.nama,
      penerbit: schoolSettings?.namaSekolah || 'Pustaka Sekolah',
      tahunTerbit: '2026',
      kategori: currentRole === 'guru_quran' ? "Al-Qur'an & Tafsir" : canContributeBook && !isLibraryManager ? 'Karya Guru & Modul' : 'Buku Pelajaran',
      tingkatKelas: 'Semua Tingkat',
      bahasa: 'Indonesia',
      halaman: 120,
      lokasiRak: isLibraryManager ? 'Rak A-01' : 'Koleksi Digital',
      stokTotal: 10,
      format: 'Cetak & Digital',
      coverUrl: '',
      fileUrl: '',
      fileName: '',
      deskripsi: '',
      kontenBacaan: ''
    });
    setBookModalOpen(true);
  };

  const openEditBookModal = (book: BukuPerpustakaan) => {
    setEditingBook(book);
    setCoverCompressionInfo('');
    setBookForm({
      kodeBuku: book.kodeBuku,
      isbn: book.isbn || '',
      judul: book.judul,
      penulis: book.penulis,
      penerbit: book.penerbit,
      tahunTerbit: book.tahunTerbit,
      kategori: book.kategori,
      tingkatKelas: book.tingkatKelas,
      bahasa: book.bahasa || 'Indonesia',
      halaman: book.halaman || 100,
      lokasiRak: book.lokasiRak,
      stokTotal: book.stokTotal,
      format: book.format,
      coverUrl: book.coverUrl || '',
      fileUrl: book.fileUrl || '',
      fileName: book.fileName || '',
      deskripsi: book.deskripsi,
      kontenBacaan: book.kontenBacaan || ''
    });
    setBookModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('File sampul harus berupa gambar (JPG/PNG/WebP).', 'error');
      return;
    }
    setIsCompressingCover(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 420,
        maxHeight: 580,
        quality: 0.78,
        targetMaxKB: 55
      });
      setBookForm(prev => ({ ...prev, coverUrl: compressed.dataUrl }));
      setCoverCompressionInfo(
        `Sampul dikompresi otomatis (${compressed.formattedOriginal} -> ${compressed.formattedCompressed}, hemat ${compressed.savingsPercent}%).`
      );
    } catch {
      showToast('Gagal memproses gambar sampul.', 'error');
    } finally {
      setIsCompressingCover(false);
    }
  };

  const handleTextFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400_000) {
      showToast('Ukuran berkas teks maksimal 400 KB. Untuk berkas PDF besar, masukkan tautan Google Drive / URL.', 'info');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '').trim();
      setBookForm(prev => ({
        ...prev,
        kontenBacaan: text,
        fileName: file.name
      }));
      showToast(`Naskah "${file.name}" berhasil dimuat ke pembaca E-Book.`);
    };
    reader.readAsText(file);
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.judul.trim() || !bookForm.penulis.trim()) {
      showToast('Judul buku dan nama penulis wajib diisi.', 'error');
      return;
    }

    const total = Math.max(0, Number(bookForm.stokTotal) || 0);
    const nowIso = new Date().toISOString();

    if (editingBook) {
      const activeLoansForBook = enrichedLoans.filter(
        l => l.bukuId === editingBook.id && (l.computedStatus === 'Dipinjam' || l.computedStatus === 'Terlambat')
      ).length;
      const updated: BukuPerpustakaan = {
        ...editingBook,
        kodeBuku: bookForm.kodeBuku.trim() || editingBook.kodeBuku,
        isbn: bookForm.isbn.trim(),
        judul: bookForm.judul.trim(),
        penulis: bookForm.penulis.trim(),
        penerbit: bookForm.penerbit.trim() || 'Pustaka Sekolah',
        tahunTerbit: bookForm.tahunTerbit.trim() || '2026',
        kategori: bookForm.kategori,
        tingkatKelas: bookForm.tingkatKelas.trim() || 'Semua Tingkat',
        bahasa: bookForm.bahasa.trim() || 'Indonesia',
        halaman: Number(bookForm.halaman) || 0,
        lokasiRak: bookForm.lokasiRak.trim() || 'Rak Umum',
        stokTotal: Math.max(total, activeLoansForBook),
        stokTersedia: Math.max(0, total - activeLoansForBook),
        format: bookForm.format,
        coverUrl: bookForm.coverUrl,
        fileUrl: bookForm.fileUrl.trim(),
        fileName: bookForm.fileName.trim(),
        deskripsi: bookForm.deskripsi.trim() || 'Koleksi perpustakaan sekolah.',
        kontenBacaan: bookForm.kontenBacaan,
        updatedAt: nowIso
      };
      setBukuList(prev => prev.map(b => (b.id === updated.id ? updated : b)));
      showToast(`Koleksi "${updated.judul}" berhasil diperbarui.`);
    } else {
      const created: BukuPerpustakaan = {
        id: `buku-${Date.now()}`,
        kodeBuku: bookForm.kodeBuku.trim() || `PUST-${Date.now().toString().slice(-4)}`,
        isbn: bookForm.isbn.trim(),
        judul: bookForm.judul.trim(),
        penulis: bookForm.penulis.trim(),
        penerbit: bookForm.penerbit.trim() || 'Pustaka Sekolah',
        tahunTerbit: bookForm.tahunTerbit.trim() || '2026',
        kategori: bookForm.kategori,
        tingkatKelas: bookForm.tingkatKelas.trim() || 'Semua Tingkat',
        bahasa: bookForm.bahasa.trim() || 'Indonesia',
        halaman: Number(bookForm.halaman) || 0,
        lokasiRak: bookForm.lokasiRak.trim() || 'Rak Umum',
        stokTotal: total,
        stokTersedia: total,
        format: bookForm.format,
        coverUrl: bookForm.coverUrl,
        fileUrl: bookForm.fileUrl.trim(),
        fileName: bookForm.fileName.trim(),
        deskripsi: bookForm.deskripsi.trim() || 'Koleksi perpustakaan sekolah.',
        kontenBacaan: bookForm.kontenBacaan,
        jumlahDibaca: 0,
        jumlahDipinjam: 0,
        dibuatOleh: activeMember.nama,
        updatedAt: nowIso
      };
      setBukuList(prev => [created, ...prev]);
      showToast(`Buku "${created.judul}" berhasil ditambahkan ke katalog.`);
    }
    setBookModalOpen(false);
  };

  const confirmDeleteBook = () => {
    if (!deleteTargetBook) return;
    const targetId = deleteTargetBook.id;
    setBukuList(prev => prev.filter(b => b.id !== targetId));
    void dbDeleteItem('edu_perpustakaanBukuList', targetId);
    showToast(`Koleksi "${deleteTargetBook.judul}" telah dihapus.`);
    setDeleteTargetBook(null);
  };

  const openLoanModal = (book: BukuPerpustakaan) => {
    setLoanModalBook(book);
    setLoanDueDate(addDaysIso(todayIso, 7));
    setLoanNote('');
    if (!isLibraryManager) {
      setLoanFormTipe(activeMember.tipe);
      setLoanBorrowerId(activeMember.id);
    } else {
      setLoanFormTipe('Siswa');
      setLoanBorrowerId(siswaList[0]?.id || '');
    }
  };

  const handleCreateLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loanModalBook) return;
    if (loanModalBook.stokTersedia <= 0) {
      showToast('Stok buku fisik sedang kosong. Anda tetap dapat membaca versi E-Book.', 'error');
      return;
    }

    let borrowerId = activeMember.id;
    let borrowerName = activeMember.nama;
    let borrowerGroup = activeMember.kelasOrBagian;
    let borrowerPhone = activeMember.telepon;
    const borrowerType: 'Siswa' | 'Guru' | 'Staf' = isLibraryManager ? loanFormTipe : activeMember.tipe;

    if (isLibraryManager) {
      if (!loanBorrowerId) {
        showToast('Silakan pilih nama peminjam terlebih dahulu.', 'error');
        return;
      }
      if (loanFormTipe === 'Siswa') {
        const s = siswaList.find(item => item.id === loanBorrowerId);
        if (s) {
          borrowerId = s.id;
          borrowerName = s.nama;
          borrowerGroup = s.kelas;
          borrowerPhone = s.teleponWali || '';
        }
      } else if (loanFormTipe === 'Guru') {
        const g = guruList.find(item => item.id === loanBorrowerId);
        if (g) {
          borrowerId = g.id;
          borrowerName = g.nama;
          borrowerGroup = g.mataPelajaran || g.jabatan;
          borrowerPhone = g.telepon || '';
        }
      } else {
        const st = stafList.find(item => item.id === loanBorrowerId);
        if (st) {
          borrowerId = st.id;
          borrowerName = st.nama;
          borrowerGroup = st.bagian || 'Staf';
          borrowerPhone = st.telepon || '';
        }
      }
    }

    const immediateApprove = isLibraryManager;
    const newLoan: PeminjamanBuku = {
      id: `pinj-${Date.now()}`,
      kodePeminjaman: `PINJ-${todayIso.slice(0, 4)}-${String(peminjamanList.length + 1).padStart(3, '0')}`,
      bukuId: loanModalBook.id,
      kodeBuku: loanModalBook.kodeBuku,
      judulBuku: loanModalBook.judul,
      peminjamId: borrowerId,
      peminjamNama: borrowerName,
      peminjamTipe: borrowerType,
      peminjamKelasOrBagian: borrowerGroup,
      telepon: borrowerPhone,
      tanggalPinjam: todayIso,
      jatuhTempo: loanDueDate || addDaysIso(todayIso, 7),
      status: immediateApprove ? 'Dipinjam' : 'Menunggu Persetujuan',
      denda: 0,
      catatan: loanNote.trim() || undefined,
      petugasNama: immediateApprove ? activeMember.nama : undefined,
      updatedAt: new Date().toISOString()
    };

    setPeminjamanList(prev => [newLoan, ...prev]);

    if (immediateApprove) {
      setBukuList(prev =>
        prev.map(b =>
          b.id === loanModalBook.id
            ? {
                ...b,
                stokTersedia: Math.max(0, (b.stokTersedia || 0) - 1),
                jumlahDipinjam: (b.jumlahDipinjam || 0) + 1
              }
            : b
        )
      );
      showToast(`Peminjaman "${loanModalBook.judul}" untuk ${borrowerName} aktif dicatat.`);
    } else {
      if (currentRole === 'siswa') {
        await dbSaveItem('edu_perpustakaanPeminjamanList', newLoan);
      }
      showToast(`Permohonan peminjaman "${loanModalBook.judul}" dikirim ke petugas perpustakaan.`);
    }

    setLoanModalBook(null);
    setActiveSubTab('sirkulasi');
  };

  const handleApproveLoan = (loan: PeminjamanBuku) => {
    const targetBook = bukuList.find(b => b.id === loan.bukuId);
    if (targetBook && targetBook.stokTersedia <= 0) {
      showToast('Stok buku tersedia sudah 0 sehingga belum dapat disetujui.', 'error');
      return;
    }
    setPeminjamanList(prev =>
      prev.map(item =>
        item.id === loan.id
          ? {
              ...item,
              status: 'Dipinjam',
              petugasNama: activeMember.nama,
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
    if (targetBook) {
      setBukuList(prev =>
        prev.map(b =>
          b.id === targetBook.id
            ? {
                ...b,
                stokTersedia: Math.max(0, (b.stokTersedia || 0) - 1),
                jumlahDipinjam: (b.jumlahDipinjam || 0) + 1
              }
            : b
        )
      );
    }
    showToast(`Peminjaman ${loan.peminjamNama} disetujui.`);
  };

  const handleRejectLoan = (loan: PeminjamanBuku) => {
    setPeminjamanList(prev =>
      prev.map(item =>
        item.id === loan.id
          ? {
              ...item,
              status: 'Ditolak',
              petugasNama: activeMember.nama,
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
    showToast(`Permohonan peminjaman ${loan.peminjamNama} ditolak.`, 'info');
  };

  const handleReturnLoan = (loan: PeminjamanBuku & { suggestedFine?: number }) => {
    const fine = loan.suggestedFine || 0;
    setPeminjamanList(prev =>
      prev.map(item =>
        item.id === loan.id
          ? {
              ...item,
              status: 'Dikembalikan',
              tanggalKembali: todayIso,
              denda: fine,
              petugasNama: activeMember.nama,
              updatedAt: new Date().toISOString()
            }
          : item
      )
    );
    setBukuList(prev =>
      prev.map(b =>
        b.id === loan.bukuId
          ? {
              ...b,
              stokTersedia: Math.min(b.stokTotal, (b.stokTersedia || 0) + 1)
            }
          : b
      )
    );
    showToast(
      fine > 0
        ? `Buku "${loan.judulBuku}" dikembalikan dengan denda keterlambatan ${formatRupiah(fine)}.`
        : `Buku "${loan.judulBuku}" telah dikembalikan tepat waktu.`
    );
  };

  const confirmDeleteLoan = async () => {
    if (!deleteTargetLoan) return;
    const loan = deleteTargetLoan;
    setPeminjamanList(prev => prev.filter(item => item.id !== loan.id));
    if (loan.status === 'Dipinjam' || loan.status === 'Terlambat') {
      setBukuList(prev =>
        prev.map(b =>
          b.id === loan.bukuId
            ? { ...b, stokTersedia: Math.min(b.stokTotal, (b.stokTersedia || 0) + 1) }
            : b
        )
      );
    }
    await dbDeleteItem('edu_perpustakaanPeminjamanList', loan.id);
    showToast(`Data sirkulasi ${loan.kodePeminjaman} telah dihapus.`);
    setDeleteTargetLoan(null);
  };

  // Excel Exports
  const handleExportCatalogExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Katalog Perpustakaan');
    sheet.columns = [
      { header: 'Kode Buku', key: 'kodeBuku', width: 16 },
      { header: 'Judul Buku', key: 'judul', width: 38 },
      { header: 'Penulis', key: 'penulis', width: 26 },
      { header: 'Penerbit', key: 'penerbit', width: 24 },
      { header: 'Tahun', key: 'tahunTerbit', width: 10 },
      { header: 'Kategori', key: 'kategori', width: 24 },
      { header: 'Format', key: 'format', width: 18 },
      { header: 'Tingkat', key: 'tingkatKelas', width: 16 },
      { header: 'Lokasi Rak', key: 'lokasiRak', width: 20 },
      { header: 'Stok Total', key: 'stokTotal', width: 12 },
      { header: 'Tersedia', key: 'stokTersedia', width: 12 },
      { header: 'Dibaca', key: 'jumlahDibaca', width: 10 },
      { header: 'Dipinjam', key: 'jumlahDipinjam', width: 10 }
    ];
    sheet.getRow(1).font = { bold: true };
    bukuList.forEach(b => sheet.addRow(b));
    const buf = await workbook.xlsx.writeBuffer();
    saveAs(new Blob([buf]), `Katalog_Perpustakaan_${todayIso}.xlsx`);
    showToast('Katalog Perpustakaan berhasil diekspor ke Excel.');
  };

  const handleExportLoansExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sirkulasi Peminjaman');
    sheet.columns = [
      { header: 'Kode Pinjam', key: 'kodePeminjaman', width: 16 },
      { header: 'Peminjam', key: 'peminjamNama', width: 26 },
      { header: 'Status Anggota', key: 'peminjamTipe', width: 14 },
      { header: 'Kelas / Bagian', key: 'peminjamKelasOrBagian', width: 22 },
      { header: 'Kode Buku', key: 'kodeBuku', width: 16 },
      { header: 'Judul Buku', key: 'judulBuku', width: 36 },
      { header: 'Tgl Pinjam', key: 'tanggalPinjam', width: 14 },
      { header: 'Jatuh Tempo', key: 'jatuhTempo', width: 14 },
      { header: 'Tgl Kembali', key: 'tanggalKembali', width: 14 },
      { header: 'Status', key: 'computedStatus', width: 20 },
      { header: 'Denda (Rp)', key: 'denda', width: 14 }
    ];
    sheet.getRow(1).font = { bold: true };
    visibleLoans.forEach(l =>
      sheet.addRow({
        ...l,
        tanggalKembali: l.tanggalKembali || '-',
        denda: l.denda || l.suggestedFine || 0
      })
    );
    const buf = await workbook.xlsx.writeBuffer();
    saveAs(new Blob([buf]), `Sirkulasi_Perpustakaan_${todayIso}.xlsx`);
    showToast('Rekap Sirkulasi Perpustakaan berhasil diekspor ke Excel.');
  };

  // Category Stats for Statistik tab
  const categoryStats = useMemo(() => {
    return KATEGORI_LIST.map(kat => {
      const items = bukuList.filter(b => b.kategori === kat);
      return {
        kategori: kat,
        jumlahJudul: items.length,
        totalStok: items.reduce((s, i) => s + Number(i.stokTotal || 0), 0),
        totalDibaca: items.reduce((s, i) => s + Number(i.jumlahDibaca || 0), 0)
      };
    }).filter(s => s.jumlahJudul > 0);
  }, [bukuList]);

  const topReadBooks = useMemo(
    () => [...bukuList].sort((a, b) => (b.jumlahDibaca || 0) - (a.jumlahDibaca || 0)).slice(0, 5),
    [bukuList]
  );

  // Members list
  const memberDirectory = useMemo(() => {
    const q = memberSearch.toLowerCase().trim();
    if (memberTypeFilter === 'Siswa') {
      return siswaList
        .filter(s => !q || `${s.nama} ${s.nisn} ${s.nis} ${s.kelas}`.toLowerCase().includes(q))
        .map(s => ({
          id: s.id,
          nama: s.nama,
          tipe: 'Siswa' as const,
          kode: s.nisn || s.nis || '-',
          kelasOrBagian: s.kelas,
          fotoUrl: s.fotoUrl
        }));
    }
    return guruList
      .filter(g => !q || `${g.nama} ${g.nip} ${g.mataPelajaran}`.toLowerCase().includes(q))
      .map(g => ({
        id: g.id,
        nama: g.nama,
        tipe: 'Guru' as const,
        kode: g.nip || g.username || '-',
        kelasOrBagian: g.mataPelajaran || g.jabatan,
        fotoUrl: g.fotoUrl
      }));
  }, [memberTypeFilter, memberSearch, siswaList, guruList]);

  const cardSurface = isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
    : 'glossy-card border-white/15 text-slate-100';
  const subSurface = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900'
    : 'bg-slate-900/70 border-slate-800 text-slate-100';
  const inputSurface = isLight
    ? 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
    : 'bg-slate-950/75 border-slate-700 text-white placeholder:text-slate-400';

  return (
    <div className="space-y-6 text-left">
      {/* Toast Feedback */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 max-w-md">
          <div
            className={`px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold flex items-center gap-2.5 text-white ${
              toast.type === 'success'
                ? 'bg-emerald-600 border-emerald-500'
                : toast.type === 'error'
                ? 'bg-rose-600 border-rose-500'
                : 'bg-sky-600 border-sky-500'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Main Header & Sub-Tab Navigation */}
      <div className={`rounded-2xl border p-6 ${cardSurface}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
              <span>Perpustakaan Sekolah</span>
              <span aria-hidden="true">·</span>
              <span>{schoolSettings?.namaSekolah || 'SMP Islam Modern Al Fakhir'}</span>
              <span aria-hidden="true">·</span>
              <span>{activeMember.nama}</span>
            </div>
            <h2 className={`text-xl md:text-2xl font-bold tracking-tight flex items-center gap-2.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
              <Library className="w-6 h-6 text-emerald-400 shrink-0" />
              <span>Perpustakaan Digital &amp; E-Library</span>
            </h2>
            <p className={`text-sm max-w-2xl ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              Katalog koleksi cetak dan buku digital interaktif, sirkulasi peminjaman terpadu, serta kartu anggota perpustakaan sekolah.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canContributeBook && (
              <button
                type="button"
                onClick={openAddBookModal}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-emerald-950/30"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Koleksi</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportCatalogExcel}
              className={`px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                  : 'bg-slate-900/80 hover:bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Ekspor Katalog</span>
            </button>
          </div>
        </div>

        {/* KPI Metrics Strip */}
        <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-5 border-t ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
          <div>
            <div className="text-xs text-slate-400 font-medium">Total Judul Koleksi</div>
            <div className={`text-2xl font-bold tabular-nums mt-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {totalJudul}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Eksemplar Tersedia</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-emerald-400">
              {totalStokEksemplar}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">E-Book Siap Baca</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-sky-400">
              {totalEbookReady}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Sedang Dipinjam / Menunggu</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-amber-400">
              {activeBorrowCount} <span className="text-sm font-medium text-slate-400">/ {pendingLoanCount}</span>
            </div>
          </div>
        </div>

        {/* Segmented Sub-Tab Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 mt-5">
          {[
            { id: 'katalog' as const, label: 'Katalog & E-Book', icon: <BookOpen className="w-3.5 h-3.5" /> },
            {
              id: 'sirkulasi' as const,
              label: isLibraryManager || isMonitoringOnly ? 'Sirkulasi & Peminjaman' : 'Peminjaman Saya',
              icon: <Clock className="w-3.5 h-3.5" />
            },
            {
              id: 'anggota' as const,
              label: isLibraryManager || isMonitoringOnly ? 'Anggota & Kartu' : 'Kartu Anggota',
              icon: <CreditCard className="w-3.5 h-3.5" />
            },
            ...(isLibraryManager || isMonitoringOnly
              ? [{ id: 'statistik' as const, label: 'Statistik & Laporan', icon: <BarChart3 className="w-3.5 h-3.5" /> }]
              : [])
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeSubTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : isLight
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-slate-900/70 text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.id === 'sirkulasi' && pendingLoanCount > 0 && isLibraryManager && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold tabular-nums">
                  {pendingLoanCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ======================================================= */}
      {/* TAB 1: KATALOG & E-BOOK DIGITAL                         */}
      {/* ======================================================= */}
      {activeSubTab === 'katalog' && (
        <div className="space-y-5">
          {/* Search & Filter Toolbar */}
          <div className={`rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center gap-3 ${cardSurface}`}>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Cari judul buku, pengarang, kode pustaka, ISBN, atau kelas..."
                className={`w-full pl-10 pr-4 py-2 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 ${inputSurface}`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterKategori}
                onChange={e => setFilterKategori(e.target.value)}
                className={`px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:border-emerald-500 ${inputSurface}`}
              >
                <option value="Semua">Semua Kategori</option>
                {KATEGORI_LIST.map(kat => (
                  <option key={kat} value={kat}>
                    {kat}
                  </option>
                ))}
              </select>

              <select
                value={filterFormat}
                onChange={e => setFilterFormat(e.target.value)}
                className={`px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:border-emerald-500 ${inputSurface}`}
              >
                <option value="Semua">Semua Format</option>
                {FORMAT_LIST.map(fmt => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setOnlyBookmarks(prev => !prev)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  onlyBookmarks
                    ? 'bg-amber-600 border-amber-500 text-white'
                    : isLight
                    ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                    : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Favorit ({bookmarks.length})</span>
              </button>
            </div>
          </div>

          {/* Book Catalog Grid */}
          {filteredBooks.length === 0 ? (
            <div className={`rounded-2xl border p-12 text-center ${cardSurface}`}>
              <BookMarked className="w-10 h-10 text-slate-500 mx-auto mb-3" />
              <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Koleksi Tidak Ditemukan
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                Ubah kata kunci pencarian atau pilih kategori lain untuk melihat koleksi perpustakaan sekolah.
              </p>
              {canContributeBook && (
                <button
                  type="button"
                  onClick={openAddBookModal}
                  className="mt-4 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Koleksi Baru</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredBooks.map(book => {
                const spine = getCategorySpineAccent(book.kategori);
                const isBookmarked = bookmarks.includes(book.id);
                const isReadableDigital =
                  book.format !== 'Cetak Fisik' ||
                  Boolean(book.kontenBacaan?.trim()) ||
                  Boolean(book.fileUrl?.trim());
                const canModifyThisBook =
                  isLibraryManager || (canContributeBook && book.dibuatOleh === activeMember.nama);

                return (
                  <div
                    key={book.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${cardSurface}`}
                  >
                    <div className="flex gap-4">
                      {/* Book Cover Thumbnail or Editorial Hardcover Fallback */}
                      <div className="w-24 h-36 rounded-xl overflow-hidden shrink-0 border border-white/10 shadow-md relative bg-slate-900">
                        {book.coverUrl ? (
                          <img
                            src={book.coverUrl}
                            alt={book.judul}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                            onError={e => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className={`w-full h-full bg-gradient-to-br ${spine.bg} p-2.5 flex flex-col justify-between text-white relative`}>
                            <div className={`h-1 w-8 rounded-full ${spine.stripe}`} />
                            <div>
                              <div className="text-[9px] font-mono text-white/70 truncate">
                                {book.kodeBuku}
                              </div>
                              <div className="text-[11px] font-bold leading-snug line-clamp-3 mt-1">
                                {book.judul}
                              </div>
                            </div>
                            <div className="text-[9px] text-white/75 truncate">
                              {spine.label}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Metadata & Summary */}
                      <div className="min-w-0 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-[11px] text-slate-400 font-medium truncate">
                              {book.kategori} <span aria-hidden="true">·</span> {book.tingkatKelas}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleBookmark(book.id)}
                              title={isBookmarked ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
                              className={`p-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                                isBookmarked
                                  ? 'text-amber-400'
                                  : 'text-slate-400 hover:text-amber-300'
                              }`}
                            >
                              {isBookmarked ? (
                                <BookmarkCheck className="w-4 h-4" />
                              ) : (
                                <Bookmark className="w-4 h-4" />
                              )}
                            </button>
                          </div>

                          <h3
                            className={`text-sm font-bold leading-snug line-clamp-2 mt-1 ${
                              isLight ? 'text-slate-900' : 'text-white'
                            }`}
                          >
                            {book.judul}
                          </h3>

                          <div className="text-xs text-slate-400 mt-1 truncate">
                            {book.penulis} <span aria-hidden="true">·</span> {book.tahunTerbit}
                          </div>
                        </div>

                        <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums">
                          <span
                            className={
                              book.stokTersedia > 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'
                            }
                          >
                            Stok {book.stokTersedia}/{book.stokTotal}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-400">{book.format}</span>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-400">Dibaca {book.jumlahDibaca || 0}x</span>
                        </div>
                      </div>
                    </div>

                    <p className={`text-xs line-clamp-2 leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                      {book.deskripsi}
                    </p>

                    {/* Action Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <div className="flex items-center gap-2">
                        {isReadableDigital && (
                          <button
                            type="button"
                            onClick={() => handleOpenReader(book)}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Baca E-Book</span>
                          </button>
                        )}
                        {!isMonitoringOnly && (
                          <button
                            type="button"
                            onClick={() => openLoanModal(book)}
                            disabled={book.stokTersedia <= 0}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                              book.stokTersedia > 0
                                ? 'bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 cursor-pointer'
                                : 'bg-slate-800/60 text-slate-500 border border-slate-800 cursor-not-allowed'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>{isLibraryManager ? 'Catat Pinjam' : 'Pinjam Buku'}</span>
                          </button>
                        )}
                      </div>

                      {canModifyThisBook && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditBookModal(book)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800/60 transition-colors cursor-pointer"
                            title="Edit Koleksi"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetBook(book)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Hapus Koleksi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 2: SIRKULASI PEMINJAMAN & PENGEMBALIAN              */}
      {/* ======================================================= */}
      {activeSubTab === 'sirkulasi' && (
        <div className="space-y-4">
          <div className={`rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${cardSurface}`}>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Semua', 'Menunggu Persetujuan', 'Dipinjam', 'Terlambat', 'Dikembalikan', 'Ditolak'] as const).map(
                st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLoanStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      loanStatusFilter === st
                        ? 'bg-emerald-600 text-white'
                        : isLight
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'bg-slate-900/70 text-slate-300 hover:text-white border border-slate-800'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 lg:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={loanSearch}
                  onChange={e => setLoanSearch(e.target.value)}
                  placeholder="Cari kode pinjam, nama, buku..."
                  className={`w-full pl-9 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-emerald-500 ${inputSurface}`}
                />
              </div>
              <button
                type="button"
                onClick={handleExportLoansExcel}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  isLight
                    ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ekspor Excel</span>
              </button>
            </div>
          </div>

          <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className={isLight ? 'bg-slate-100 text-slate-700 border-b border-slate-200' : 'bg-slate-950/70 text-slate-300 border-b border-slate-800'}>
                  <tr>
                    <th className="px-4 py-3 font-semibold">Kode</th>
                    <th className="px-4 py-3 font-semibold">Peminjam</th>
                    <th className="px-4 py-3 font-semibold">Judul Koleksi</th>
                    <th className="px-4 py-3 font-semibold">Tgl Pinjam / Tempo</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Denda</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {visibleLoans.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                        Belum ada data sirkulasi peminjaman untuk filter saat ini.
                      </td>
                    </tr>
                  ) : (
                    visibleLoans.map(loan => {
                      const statusStyle =
                        loan.computedStatus === 'Dikembalikan'
                          ? 'text-emerald-400'
                          : loan.computedStatus === 'Dipinjam'
                          ? 'text-sky-400'
                          : loan.computedStatus === 'Menunggu Persetujuan'
                          ? 'text-amber-400'
                          : 'text-rose-400';

                      return (
                        <tr key={loan.id} className={isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-900/50'}>
                          <td className="px-4 py-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                            {loan.kodePeminjaman}
                          </td>
                          <td className="px-4 py-3">
                            <div className={`font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                              {loan.peminjamNama}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {loan.peminjamTipe} · {loan.peminjamKelasOrBagian}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className={`font-medium ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>
                              {loan.judulBuku}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">{loan.kodeBuku}</div>
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">
                            <div>{loan.tanggalPinjam}</div>
                            <div className="text-[11px] text-slate-400">Tempo: {loan.jatuhTempo}</div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`font-semibold ${statusStyle}`}>
                              {loan.computedStatus}
                            </span>
                            {loan.tanggalKembali && (
                              <div className="text-[11px] text-slate-400 font-mono">
                                Kembali: {loan.tanggalKembali}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                            {formatRupiah(loan.denda || loan.suggestedFine || 0)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {isLibraryManager && loan.computedStatus === 'Menunggu Persetujuan' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveLoan(loan)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Setujui</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRejectLoan(loan)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                    <span>Tolak</span>
                                  </button>
                                </>
                              )}
                              {isLibraryManager &&
                                (loan.computedStatus === 'Dipinjam' || loan.computedStatus === 'Terlambat') && (
                                  <button
                                    type="button"
                                    onClick={() => handleReturnLoan(loan)}
                                    className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Kembalikan</span>
                                  </button>
                                )}
                              {(isLibraryManager ||
                                (!isMonitoringOnly &&
                                  loan.computedStatus === 'Menunggu Persetujuan' &&
                                  loan.peminjamId === activeMember.id)) && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTargetLoan(loan)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                                  title="Hapus Riwayat"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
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

      {/* ======================================================= */}
      {/* TAB 3: ANGGOTA & KARTU PERPUSTAKAAN DIGITAL             */}
      {/* ======================================================= */}
      {activeSubTab === 'anggota' && (
        <div className="space-y-5">
          {!isLibraryManager && !isMonitoringOnly ? (
            /* Personal Digital Library Card for Student / Teacher */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <div className="rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-950 via-slate-950 to-slate-900 p-6 text-white shadow-xl space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-300">
                      Kartu Anggota Perpustakaan Digital
                    </div>
                    <h3 className="text-lg font-bold mt-0.5">
                      {schoolSettings?.namaSekolah || 'SMP Islam Modern Al Fakhir'}
                    </h3>
                  </div>
                  <Library className="w-7 h-7 text-emerald-400 shrink-0" />
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-white/10 border border-white/20 overflow-hidden flex items-center justify-center shrink-0">
                    {activeMember.fotoUrl ? (
                      <img
                        src={activeMember.fotoUrl}
                        alt={activeMember.nama}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Users className="w-7 h-7 text-emerald-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-bold truncate">{activeMember.nama}</div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      {activeMember.tipe} · {activeMember.kelasOrBagian}
                    </div>
                    <div className="text-xs font-mono text-emerald-300 mt-1 tabular-nums">
                      ID: {activeMember.kode || activeMember.id}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/10 text-xs">
                  <div>
                    <div className="text-slate-400">Pinjaman Aktif</div>
                    <div className="text-lg font-bold tabular-nums mt-0.5">
                      {visibleLoans.filter(l => l.computedStatus === 'Dipinjam' || l.computedStatus === 'Terlambat').length} Buku
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Koleksi Favorit</div>
                    <div className="text-lg font-bold tabular-nums mt-0.5">{bookmarks.length} Judul</div>
                  </div>
                </div>
              </div>

              <div className={`rounded-2xl border p-6 space-y-3 ${cardSurface}`}>
                <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Tata Tertib Peminjaman
                </h3>
                <ul className={`text-xs space-y-2 leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                  <li>1. Durasi standar peminjaman buku cetak adalah 7 hari kalender dan dapat diperpanjang melalui petugas.</li>
                  <li>2. Seluruh E-Book digital dapat dibaca langsung kapan saja tanpa batas kuota peminjaman.</li>
                  <li>3. Jaga kebersihan buku fisik, hindari melipat halaman, dan laporkan segera apabila terjadi kerusakan.</li>
                </ul>
              </div>
            </div>
          ) : (
            /* Admin / Staf Member Directory */
            <div className="space-y-4">
              <div className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardSurface}`}>
                <div className="flex items-center gap-1.5">
                  {(['Siswa', 'Guru'] as const).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setMemberTypeFilter(t)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        memberTypeFilter === t
                          ? 'bg-emerald-600 text-white'
                          : isLight
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-slate-900 text-slate-300 border border-slate-800'
                      }`}
                    >
                      Anggota {t}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={e => setMemberSearch(e.target.value)}
                    placeholder={`Cari nama atau ID ${memberTypeFilter.toLowerCase()}...`}
                    className={`w-full pl-9 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-emerald-500 ${inputSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {memberDirectory.map(member => {
                  const memberActiveLoans = enrichedLoans.filter(
                    l =>
                      (l.peminjamId === member.id || l.peminjamNama === member.nama) &&
                      (l.computedStatus === 'Dipinjam' || l.computedStatus === 'Terlambat')
                  ).length;
                  const memberTotalLoans = enrichedLoans.filter(
                    l => l.peminjamId === member.id || l.peminjamNama === member.nama
                  ).length;

                  return (
                    <div key={member.id} className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${cardSurface}`}>
                      <div className="min-w-0">
                        <div className={`text-sm font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {member.nama}
                        </div>
                        <div className="text-xs text-slate-400 truncate mt-0.5">
                          {member.kelasOrBagian} · <span className="font-mono">{member.kode}</span>
                        </div>
                        <div className="text-[11px] text-emerald-400 font-medium tabular-nums mt-1.5">
                          Aktif {memberActiveLoans} · Total {memberTotalLoans} pinjaman
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewCardMember(member)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white text-xs font-semibold shrink-0 cursor-pointer transition-colors"
                      >
                        Kartu
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 4: STATISTIK & LAPORAN                              */}
      {/* ======================================================= */}
      {activeSubTab === 'statistik' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={`rounded-2xl border p-5 space-y-4 ${cardSurface}`}>
            <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Distribusi Koleksi per Kategori
            </h3>
            <div className="space-y-3">
              {categoryStats.map(stat => {
                const pct = totalJudul > 0 ? Math.round((stat.jumlahJudul / totalJudul) * 100) : 0;
                return (
                  <div key={stat.kategori} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{stat.kategori}</span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {stat.jumlahJudul} judul · {stat.totalStok} eks · {stat.totalDibaca}x dibaca
                      </span>
                    </div>
                    <div className={`h-2 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`rounded-2xl border p-5 space-y-4 ${cardSurface}`}>
            <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Koleksi Paling Banyak Dibaca
            </h3>
            <div className="divide-y divide-slate-800/60">
              {topReadBooks.map((b, idx) => (
                <div key={b.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="font-mono tabular-nums text-slate-400 w-5">{String(idx + 1).padStart(2, '0')}.</span>
                    <div className="min-w-0">
                      <div className={`font-semibold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {b.judul}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {b.penulis} · {b.kategori}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-sky-400 font-semibold shrink-0">
                    {b.jumlahDibaca || 0}x baca
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: INTERACTIVE E-BOOK READER                        */}
      {/* ======================================================= */}
      {readerBook && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
          <div
            className={`w-full max-w-4xl h-[90vh] rounded-2xl border flex flex-col overflow-hidden shadow-2xl ${
              readerTheme === 'dark'
                ? 'bg-slate-950 border-slate-800 text-slate-100'
                : readerTheme === 'sepia'
                ? 'bg-[#f6eed9] border-[#e2d3b1] text-[#3b2f1e]'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Reader Top Controls */}
            <div className="px-5 py-3.5 border-b border-current/10 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] opacity-70 truncate">
                  {readerBook.kodeBuku} · {readerBook.penulis}
                </div>
                <h3 className="text-sm md:text-base font-bold truncate">{readerBook.judul}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Theme Switcher */}
                <div className="flex items-center gap-1 p-1 rounded-lg bg-black/10">
                  {([
                    { id: 'light' as const, label: 'Terang' },
                    { id: 'sepia' as const, label: 'Sepia' },
                    { id: 'dark' as const, label: 'Gelap' }
                  ]).map(mode => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setReaderTheme(mode.id)}
                      className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        readerTheme === mode.id ? 'bg-emerald-600 text-white' : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {/* Font Size Controls */}
                <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-black/10">
                  <button
                    type="button"
                    onClick={() => setReaderFontSize(s => Math.max(13, s - 1))}
                    className="p-0.5 cursor-pointer"
                    title="Perkecil Teks"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-mono tabular-nums px-1">{readerFontSize}px</span>
                  <button
                    type="button"
                    onClick={() => setReaderFontSize(s => Math.min(24, s + 1))}
                    className="p-0.5 cursor-pointer"
                    title="Perbesar Teks"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {readerBook.fileUrl && (
                  <a
                    href={readerBook.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Tautan File</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setReaderBook(null)}
                  className="p-1.5 rounded-lg bg-black/10 hover:bg-black/20 cursor-pointer"
                  title="Tutup Pembaca"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chapter Tabs if multiple */}
            {readerChapters.length > 1 && (
              <div className="px-5 py-2 border-b border-current/10 flex items-center gap-2 overflow-x-auto">
                {readerChapters.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setReaderChapterIdx(idx)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      readerChapterIdx === idx
                        ? 'bg-emerald-600 text-white'
                        : 'bg-black/5 hover:bg-black/10'
                    }`}
                  >
                    {ch.title}
                  </button>
                ))}
              </div>
            )}

            {/* Reading Canvas */}
            <div className="flex-1 overflow-y-auto px-6 md:px-14 py-8">
              <div className="max-w-2xl mx-auto space-y-5">
                <h4 className="text-lg md:text-xl font-bold">
                  {readerChapters[readerChapterIdx]?.title}
                </h4>
                <div
                  className="whitespace-pre-line leading-relaxed"
                  style={{ fontSize: `${readerFontSize}px`, lineHeight: 1.75 }}
                >
                  {readerChapters[readerChapterIdx]?.body}
                </div>
              </div>
            </div>

            {/* Chapter Navigation Footer */}
            <div className="px-5 py-3 border-t border-current/10 flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={readerChapterIdx === 0}
                onClick={() => setReaderChapterIdx(i => Math.max(0, i - 1))}
                className="px-3 py-1.5 rounded-lg bg-black/10 disabled:opacity-35 inline-flex items-center gap-1 font-semibold cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Bagian Sebelumnya</span>
              </button>
              <span className="font-mono tabular-nums opacity-75">
                Bagian {readerChapterIdx + 1} / {readerChapters.length}
              </span>
              <button
                type="button"
                disabled={readerChapterIdx >= readerChapters.length - 1}
                onClick={() => setReaderChapterIdx(i => Math.min(readerChapters.length - 1, i + 1))}
                className="px-3 py-1.5 rounded-lg bg-black/10 disabled:opacity-35 inline-flex items-center gap-1 font-semibold cursor-pointer"
              >
                <span>Bagian Berikutnya</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: ADD / EDIT BOOK                                  */}
      {/* ======================================================= */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`w-full max-w-2xl rounded-2xl border p-6 shadow-2xl my-8 space-y-5 ${cardSurface}`}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {editingBook ? 'Edit Koleksi Perpustakaan' : 'Tambah Koleksi Perpustakaan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBook} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Kode Pustaka *</label>
                  <input
                    type="text"
                    required
                    value={bookForm.kodeBuku}
                    onChange={e => setBookForm(p => ({ ...p, kodeBuku: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-semibold block mb-1">Judul Buku / E-Book *</label>
                  <input
                    type="text"
                    required
                    value={bookForm.judul}
                    onChange={e => setBookForm(p => ({ ...p, judul: e.target.value }))}
                    placeholder="Contoh: Panduan Praktis Tajwid Al-Qur'an"
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Penulis *</label>
                  <input
                    type="text"
                    required
                    value={bookForm.penulis}
                    onChange={e => setBookForm(p => ({ ...p, penulis: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Penerbit</label>
                  <input
                    type="text"
                    value={bookForm.penerbit}
                    onChange={e => setBookForm(p => ({ ...p, penerbit: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Tahun Terbit</label>
                  <input
                    type="text"
                    value={bookForm.tahunTerbit}
                    onChange={e => setBookForm(p => ({ ...p, tahunTerbit: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Kategori</label>
                  <select
                    value={bookForm.kategori}
                    onChange={e =>
                      setBookForm(p => ({ ...p, kategori: e.target.value as KategoriBukuPerpustakaan }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  >
                    {KATEGORI_LIST.map(kat => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Format Koleksi</label>
                  <select
                    value={bookForm.format}
                    onChange={e =>
                      setBookForm(p => ({ ...p, format: e.target.value as FormatBukuPerpustakaan }))
                    }
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  >
                    {FORMAT_LIST.map(fmt => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Tingkat / Sasaran</label>
                  <input
                    type="text"
                    value={bookForm.tingkatKelas}
                    onChange={e => setBookForm(p => ({ ...p, tingkatKelas: e.target.value }))}
                    placeholder="Semua Tingkat / Kelas 8"
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold block mb-1">ISBN</label>
                  <input
                    type="text"
                    value={bookForm.isbn}
                    onChange={e => setBookForm(p => ({ ...p, isbn: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Lokasi Rak</label>
                  <input
                    type="text"
                    value={bookForm.lokasiRak}
                    onChange={e => setBookForm(p => ({ ...p, lokasiRak: e.target.value }))}
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Jumlah Stok Eksemplar</label>
                  <input
                    type="number"
                    min={0}
                    value={bookForm.stokTotal}
                    onChange={e => setBookForm(p => ({ ...p, stokTotal: Number(e.target.value) }))}
                    className={`w-full px-3 py-2 rounded-xl border tabular-nums ${inputSurface}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Sampul Buku (Kompresi Otomatis)</label>
                  <label className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed cursor-pointer ${subSurface}`}>
                    <Upload className="w-4 h-4 text-emerald-400" />
                    <span>{isCompressingCover ? 'Mengompresi sampul...' : 'Unggah Gambar Sampul'}</span>
                    <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                  </label>
                  {coverCompressionInfo && (
                    <div className="text-[11px] text-emerald-400 mt-1">{coverCompressionInfo}</div>
                  )}
                </div>

                <div>
                  <label className="font-semibold block mb-1">Tautan PDF / Google Drive (Opsional)</label>
                  <input
                    type="url"
                    value={bookForm.fileUrl}
                    onChange={e => setBookForm(p => ({ ...p, fileUrl: e.target.value }))}
                    placeholder="https://drive.google.com/..."
                    className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Ringkasan / Deskripsi Buku</label>
                <textarea
                  rows={2}
                  value={bookForm.deskripsi}
                  onChange={e => setBookForm(p => ({ ...p, deskripsi: e.target.value }))}
                  className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">Isi Bacaan E-Book Interaktif (Gunakan &quot;BAB 1 · Judul&quot; untuk membagi bab)</label>
                  <label className="text-emerald-400 hover:underline cursor-pointer font-semibold">
                    Muat File .txt/.md
                    <input type="file" accept=".txt,.md" onChange={handleTextFileUpload} className="hidden" />
                  </label>
                </div>
                <textarea
                  rows={5}
                  value={bookForm.kontenBacaan}
                  onChange={e => setBookForm(p => ({ ...p, kontenBacaan: e.target.value }))}
                  placeholder={"BAB 1 · PENDAHULUAN\nTulis atau tempelkan materi bacaan digital di sini..."}
                  className={`w-full px-3 py-2 rounded-xl border font-sans ${inputSurface}`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:text-white font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  {editingBook ? 'Simpan Perubahan' : 'Simpan Koleksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: BORROW / LOAN REQUEST                            */}
      {/* ======================================================= */}
      {loanModalBook && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4 ${cardSurface}`}>
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {isLibraryManager ? 'Catat Peminjaman Buku' : 'Ajukan Peminjaman Buku'}
              </h3>
              <button
                type="button"
                onClick={() => setLoanModalBook(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-3 rounded-xl border text-xs ${subSurface}`}>
              <div className="font-bold">{loanModalBook.judul}</div>
              <div className="text-slate-400 mt-0.5">
                {loanModalBook.kodeBuku} · Tersedia {loanModalBook.stokTersedia} eksemplar
              </div>
            </div>

            <form onSubmit={handleCreateLoan} className="space-y-4 text-xs">
              {isLibraryManager ? (
                <>
                  <div>
                    <label className="font-semibold block mb-1">Kategori Peminjam</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Siswa', 'Guru', 'Staf'] as const).map(t => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setLoanFormTipe(t);
                            if (t === 'Siswa') setLoanBorrowerId(siswaList[0]?.id || '');
                            else if (t === 'Guru') setLoanBorrowerId(guruList[0]?.id || '');
                            else setLoanBorrowerId(stafList[0]?.id || '');
                          }}
                          className={`py-2 rounded-lg font-semibold border cursor-pointer ${
                            loanFormTipe === t
                              ? 'bg-emerald-600 border-emerald-500 text-white'
                              : isLight
                              ? 'bg-slate-100 border-slate-300 text-slate-700'
                              : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold block mb-1">Nama Peminjam *</label>
                    <select
                      required
                      value={loanBorrowerId}
                      onChange={e => setLoanBorrowerId(e.target.value)}
                      className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                    >
                      <option value="">-- Pilih {loanFormTipe} --</option>
                      {loanFormTipe === 'Siswa' &&
                        siswaList.map(s => (
                          <option key={s.id} value={s.id}>
                            {s.nama} ({s.kelas})
                          </option>
                        ))}
                      {loanFormTipe === 'Guru' &&
                        guruList.map(g => (
                          <option key={g.id} value={g.id}>
                            {g.nama} - {g.mataPelajaran}
                          </option>
                        ))}
                      {loanFormTipe === 'Staf' &&
                        stafList.map(st => (
                          <option key={st.id} value={st.id}>
                            {st.nama} ({st.bagian})
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              ) : (
                <div className={`p-3 rounded-xl border text-xs ${subSurface}`}>
                  <div className="text-slate-400">Pemohon</div>
                  <div className="font-bold mt-0.5">
                    {activeMember.nama} ({activeMember.tipe} · {activeMember.kelasOrBagian})
                  </div>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1">Rencana Tanggal Kembali</label>
                <input
                  type="date"
                  value={loanDueDate}
                  min={todayIso}
                  onChange={e => setLoanDueDate(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border font-mono ${inputSurface}`}
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Catatan (Opsional)</label>
                <input
                  type="text"
                  value={loanNote}
                  onChange={e => setLoanNote(e.target.value)}
                  placeholder="Contoh: Keperluan tugas literasi"
                  className={`w-full px-3 py-2 rounded-xl border ${inputSurface}`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setLoanModalBook(null)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  {isLibraryManager ? 'Catat Peminjaman' : 'Kirim Permohonan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* MODAL: LIBRARY MEMBER CARD PREVIEW                      */}
      {/* ======================================================= */}
      {previewCardMember && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-5 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Kartu Anggota Perpustakaan
              </h3>
              <button
                type="button"
                onClick={() => setPreviewCardMember(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-emerald-950 via-slate-950 to-slate-900 p-5 text-white space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <div className="text-[10px] text-emerald-300 font-semibold">PERPUSTAKAAN DIGITAL</div>
                  <div className="text-sm font-bold">{schoolSettings?.namaSekolah || 'SMP Islam Modern Al Fakhir'}</div>
                </div>
                <Library className="w-6 h-6 text-emerald-400" />
              </div>

              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-white/10 border border-white/20 overflow-hidden flex items-center justify-center shrink-0">
                  {previewCardMember.fotoUrl ? (
                    <img
                      src={previewCardMember.fotoUrl}
                      alt={previewCardMember.nama}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Users className="w-6 h-6 text-emerald-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{previewCardMember.nama}</div>
                  <div className="text-xs text-slate-300">
                    {previewCardMember.tipe} · {previewCardMember.kelasOrBagian}
                  </div>
                  <div className="text-[11px] font-mono text-emerald-300 mt-0.5">
                    No. Anggota: {previewCardMember.kode}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Kartu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* DELETE CONFIRMATION MODAL                               */}
      {/* ======================================================= */}
      {(deleteTargetBook || deleteTargetLoan) && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-2xl border p-6 shadow-2xl space-y-4 ${cardSurface}`}>
            <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Konfirmasi Penghapusan
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {deleteTargetBook
                ? `Hapus buku "${deleteTargetBook.judul}" dari katalog perpustakaan?`
                : `Hapus data peminjaman ${deleteTargetLoan?.kodePeminjaman} (${deleteTargetLoan?.peminjamNama})?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteTargetBook(null);
                  setDeleteTargetLoan(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={deleteTargetBook ? confirmDeleteBook : confirmDeleteLoan}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
