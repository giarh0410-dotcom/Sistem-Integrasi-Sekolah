import React, { useState, useMemo, useRef } from 'react';
import {
  Archive,
  FolderOpen,
  FileText,
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  Printer,
  FileSpreadsheet,
  ExternalLink,
  Upload,
  Lock,
  Globe,
  Shield,
  Star,
  Calendar,
  MapPin,
  Tag,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  LayoutGrid,
  List,
  Copy,
  Check,
  Cloud,
  BarChart3,
  Link2
} from 'lucide-react';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import {
  ArsipDokumenDigital,
  ArsipSubTab,
  JenisArsipDokumen,
  KategoriArsipDokumen,
  StatusArsipDokumen,
  TingkatKerahasiaanArsip,
  Role,
  SchoolSettings,
  Guru,
  Staf
} from '../types/school';
import { dbSaveItem, dbDeleteItem } from '../lib/firebaseSync';
import { uploadDocumentToGoogleDrive } from '../lib/driveArchiveUpload';
import { compressImageFile, formatBytes } from '../utils/imageCompressor';
import { resolveActiveAccountDisplay } from '../lib/guruMapelFilter';
import { googleSignIn } from '../lib/firebase';

interface ArsipDokumenViewProps {
  arsipList: ArsipDokumenDigital[];
  setArsipList: React.Dispatch<React.SetStateAction<ArsipDokumenDigital[]>>;
  currentRole?: Role;
  userEmail?: string;
  loginUsername?: string;
  userGoogleToken?: string;
  setUserGoogleToken?: (token: string) => void;
  schoolSettings?: SchoolSettings;
  guruList?: Guru[];
  stafList?: Staf[];
  subTab?: ArsipSubTab;
  setSubTab?: (subTab: ArsipSubTab) => void;
  theme?: 'dark' | 'light';
}

const KATEGORI_LIST: KategoriArsipDokumen[] = [
  'Surat Masuk',
  'Surat Keluar',
  'SK & Surat Tugas',
  'Kurikulum & Akademik',
  'Keuangan & LPJ',
  'Kepegawaian',
  'Kesiswaan & Alumni',
  'Sarana & Prasarana',
  'Notulen & Berita Acara',
  'Legalitas & Akreditasi',
  'Lainnya'
];

const JENIS_LIST: JenisArsipDokumen[] = ['Masuk', 'Keluar', 'Internal'];
const KERAHASIAAN_LIST: TingkatKerahasiaanArsip[] = ['Publik', 'Internal', 'Rahasia'];
const STATUS_LIST: StatusArsipDokumen[] = ['Aktif', 'Arsip Permanen', 'Perlu Review', 'Kedaluwarsa'];

const UNIT_SUGGESTIONS = [
  'Kepala Sekolah',
  'Tata Usaha (TU)',
  'Kurikulum',
  'Kesiswaan',
  'Sarana & Prasarana',
  'Keuangan / Bendahara',
  'Humas',
  'Bimbingan Konseling (BK)',
  'Perpustakaan',
  'Tahfidz / Keagamaan',
  'Operator / IT'
];

const escapeHtml = (raw: string): string =>
  String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatTanggalIndo = (iso?: string | null): string => {
  if (!iso) return '-';
  const dt = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(dt);
};

const formatTimestampIndo = (iso?: string): string => {
  if (!iso) return '-';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(dt);
};

const printHtmlViaIframe = (title: string, bodyHtml: string) => {
  const existing = document.getElementById('arsip-dokumen-print-iframe');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'arsip-dokumen-print-iframe';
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
  doc.write(`<!doctype html>
    <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 11px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }
          .header h1 { margin: 0 0 3px; font-size: 16px; }
          .header p { margin: 0; color: #334155; font-size: 11px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; vertical-align: top; }
          th { background: #e2e8f0; font-weight: 700; text-align: center; }
          .center { text-align: center; }
          .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
          .meta-box { border: 1px solid #cbd5e1; padding: 8px 10px; border-radius: 6px; }
          .meta-label { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; margin-bottom: 2px; }
          .meta-val { font-size: 11px; font-weight: 600; color: #0f172a; }
          .sig { margin-top: 24px; display: flex; justify-content: space-between; padding: 0 24px; }
        </style>
      </head>
      <body>${bodyHtml}</body>
    </html>`);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
};

interface ArsipFormState {
  kodeArsip: string;
  nomorDokumen: string;
  judul: string;
  kategori: KategoriArsipDokumen;
  jenis: JenisArsipDokumen;
  kerahasiaan: TingkatKerahasiaanArsip;
  status: StatusArsipDokumen;
  tanggalDokumen: string;
  tanggalRetensi: string;
  tahunAjaran: string;
  pengirim: string;
  penerima: string;
  unitBagian: string;
  lokasiFisik: string;
  tagsInput: string;
  ringkasan: string;
  fileUrl: string;
  driveFileId: string;
  fileName: string;
  fileMimeType: string;
  fileSizeBytes: number;
  previewDataUrl: string;
  disematkan: boolean;
}

export const ArsipDokumenView: React.FC<ArsipDokumenViewProps> = ({
  arsipList,
  setArsipList,
  currentRole = 'admin',
  userEmail = '',
  loginUsername = '',
  userGoogleToken = '',
  setUserGoogleToken,
  schoolSettings,
  guruList = [],
  stafList = [],
  subTab: controlledSubTab,
  setSubTab: setControlledSubTab,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const canManageAll = currentRole === 'admin' || currentRole === 'staf';
  const canViewSecret = currentRole === 'admin' || currentRole === 'kepsek';
  const canCreateDoc =
    currentRole === 'admin' ||
    currentRole === 'staf' ||
    currentRole === 'guru' ||
    currentRole === 'guru_bk' ||
    currentRole === 'guru_quran';

  const activeAccount = useMemo(
    () =>
      resolveActiveAccountDisplay({
        currentRole,
        userEmail,
        loginUsername,
        guruList,
        stafList,
        siswaList: [],
        schoolSettings
      }),
    [currentRole, userEmail, loginUsername, guruList, stafList, schoolSettings]
  );

  const actorName = activeAccount.displayName || userEmail || loginUsername || 'Pengguna';

  const [internalSubTab, setInternalSubTab] = useState<ArsipSubTab>('daftar_arsip');
  const activeSubTab = controlledSubTab ?? internalSubTab;
  const setActiveSubTab = (tab: ArsipSubTab) => {
    setInternalSubTab(tab);
    setControlledSubTab?.(tab);
  };

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);
  const defaultTahunAjaran = schoolSettings?.tahunAjaran || '2026/2027';

  // Filters & view state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKategori, setFilterKategori] = useState<string>('Semua');
  const [filterJenis, setFilterJenis] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [filterKerahasiaan, setFilterKerahasiaan] = useState<string>('Semua');
  const [filterTahunAjaran, setFilterTahunAjaran] = useState<string>('Semua');
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [sortBy, setSortBy] = useState<'terbaru' | 'terlama' | 'judul' | 'kode'>('terbaru');
  const [viewMode, setViewMode] = useState<'tabel' | 'grid'>('tabel');
  const [suratTabFilter, setSuratTabFilter] = useState<'Semua' | JenisArsipDokumen>('Semua');

  // Toast & UI feedback
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 3500);
  };

  // Modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState<ArsipDokumenDigital | null>(null);
  const [detailDoc, setDetailDoc] = useState<ArsipDokumenDigital | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArsipDokumenDigital | null>(null);
  const [uploadingDrive, setUploadingDrive] = useState(false);
  const [compressingImage, setCompressingImage] = useState(false);
  const [connectingDrive, setConnectingDrive] = useState(false);
  const [savingForm, setSavingForm] = useState(false);

  const generateNextKodeArsip = (docs: ArsipDokumenDigital[]): string => {
    const year = new Date().getFullYear();
    const prefix = `ARS-${year}-`;
    let maxSeq = 0;
    docs.forEach(d => {
      if (d.kodeArsip && d.kodeArsip.startsWith(prefix)) {
        const num = parseInt(d.kodeArsip.slice(prefix.length), 10);
        if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
  };

  const buildEmptyForm = (overrides?: Partial<ArsipFormState>): ArsipFormState => ({
    kodeArsip: generateNextKodeArsip(arsipList),
    nomorDokumen: '',
    judul: '',
    kategori: 'Surat Masuk',
    jenis: 'Masuk',
    kerahasiaan: 'Internal',
    status: 'Aktif',
    tanggalDokumen: todayIso,
    tanggalRetensi: '',
    tahunAjaran: defaultTahunAjaran,
    pengirim: '',
    penerima: schoolSettings?.namaSekolah || 'Tata Usaha Sekolah',
    unitBagian: 'Tata Usaha (TU)',
    lokasiFisik: '',
    tagsInput: '',
    ringkasan: '',
    fileUrl: '',
    driveFileId: '',
    fileName: '',
    fileMimeType: '',
    fileSizeBytes: 0,
    previewDataUrl: '',
    disematkan: false,
    ...overrides
  });

  const [formState, setFormState] = useState<ArsipFormState>(() => buildEmptyForm());

  // Accessible documents respecting confidentiality level
  const accessibleDocs = useMemo(() => {
    return arsipList.filter(doc => {
      if (doc.kerahasiaan === 'Rahasia') {
        return canViewSecret || doc.diarsipkanOleh === actorName;
      }
      return true;
    });
  }, [arsipList, canViewSecret, actorName]);

  const availableTahunAjaran = useMemo(() => {
    const set = new Set<string>([defaultTahunAjaran]);
    accessibleDocs.forEach(d => {
      if (d.tahunAjaran?.trim()) set.add(d.tahunAjaran.trim());
    });
    return Array.from(set).sort().reverse();
  }, [accessibleDocs, defaultTahunAjaran]);

  const isExpiringSoon = (doc: ArsipDokumenDigital): boolean => {
    if (!doc.tanggalRetensi || doc.status === 'Arsip Permanen') return false;
    const due = new Date(`${doc.tanggalRetensi}T00:00:00`);
    const now = new Date(`${todayIso}T00:00:00`);
    if (Number.isNaN(due.getTime())) return false;
    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 30;
  };

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = accessibleDocs.filter(doc => {
      if (filterKategori !== 'Semua' && doc.kategori !== filterKategori) return false;
      if (filterJenis !== 'Semua' && doc.jenis !== filterJenis) return false;
      if (filterStatus !== 'Semua' && doc.status !== filterStatus) return false;
      if (filterKerahasiaan !== 'Semua' && doc.kerahasiaan !== filterKerahasiaan) return false;
      if (filterTahunAjaran !== 'Semua' && doc.tahunAjaran !== filterTahunAjaran) return false;
      if (onlyStarred && !doc.disematkan) return false;
      if (q) {
        const hay = [
          doc.kodeArsip,
          doc.nomorDokumen,
          doc.judul,
          doc.kategori,
          doc.pengirim,
          doc.penerima,
          doc.unitBagian,
          doc.lokasiFisik,
          doc.ringkasan,
          doc.fileName,
          ...(doc.tags || [])
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (a.disematkan && !b.disematkan) return -1;
      if (!a.disematkan && b.disematkan) return 1;
      if (sortBy === 'terlama') {
        return (a.tanggalDokumen || '').localeCompare(b.tanggalDokumen || '');
      }
      if (sortBy === 'judul') {
        return a.judul.localeCompare(b.judul, 'id');
      }
      if (sortBy === 'kode') {
        return a.kodeArsip.localeCompare(b.kodeArsip, 'id');
      }
      return (b.tanggalDokumen || b.createdAt || '').localeCompare(a.tanggalDokumen || a.createdAt || '');
    });
    return sorted;
  }, [
    accessibleDocs,
    searchQuery,
    filterKategori,
    filterJenis,
    filterStatus,
    filterKerahasiaan,
    filterTahunAjaran,
    onlyStarred,
    sortBy
  ]);

  const suratDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accessibleDocs
      .filter(doc => {
        if (suratTabFilter !== 'Semua' && doc.jenis !== suratTabFilter) return false;
        if (q) {
          const hay = [doc.kodeArsip, doc.nomorDokumen, doc.judul, doc.pengirim, doc.penerima, doc.ringkasan]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.tanggalDokumen || '').localeCompare(a.tanggalDokumen || ''));
  }, [accessibleDocs, suratTabFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const total = accessibleDocs.length;
    const masuk = accessibleDocs.filter(d => d.jenis === 'Masuk').length;
    const keluar = accessibleDocs.filter(d => d.jenis === 'Keluar').length;
    const internal = accessibleDocs.filter(d => d.jenis === 'Internal').length;
    const permanen = accessibleDocs.filter(d => d.status === 'Arsip Permanen').length;
    const perluReview = accessibleDocs.filter(
      d => d.status === 'Perlu Review' || d.status === 'Kedaluwarsa' || isExpiringSoon(d)
    ).length;
    const withAttachment = accessibleDocs.filter(d => Boolean(d.fileUrl || d.previewDataUrl)).length;

    const byKategori = KATEGORI_LIST.map(kat => ({
      kategori: kat,
      count: accessibleDocs.filter(d => d.kategori === kat).length
    })).sort((a, b) => b.count - a.count);

    const byStatus = STATUS_LIST.map(st => ({
      status: st,
      count: accessibleDocs.filter(d => d.status === st).length
    }));

    const byKerahasiaan = KERAHASIAAN_LIST.map(kh => ({
      kerahasiaan: kh,
      count: accessibleDocs.filter(d => d.kerahasiaan === kh).length
    }));

    const lokasiMap = new Map<string, ArsipDokumenDigital[]>();
    accessibleDocs.forEach(d => {
      const key = d.lokasiFisik?.trim() || 'Digital Only (Belum Dipetakan Rak)';
      const arr = lokasiMap.get(key) || [];
      arr.push(d);
      lokasiMap.set(key, arr);
    });
    const byLokasi = Array.from(lokasiMap.entries())
      .map(([lokasi, items]) => ({ lokasi, items }))
      .sort((a, b) => b.items.length - a.items.length);

    return { total, masuk, keluar, internal, permanen, perluReview, withAttachment, byKategori, byStatus, byKerahasiaan, byLokasi };
  }, [accessibleDocs, todayIso]);

  const canModifyDoc = (doc: ArsipDokumenDigital): boolean => {
    if (currentRole === 'admin') return true;
    if (currentRole === 'staf' && doc.kerahasiaan !== 'Rahasia') return true;
    return doc.diarsipkanOleh === actorName;
  };

  const openCreateModal = (overrides?: Partial<ArsipFormState>) => {
    setEditingDoc(null);
    setFormState(buildEmptyForm(overrides));
    setShowFormModal(true);
  };

  const openEditModal = (doc: ArsipDokumenDigital) => {
    setEditingDoc(doc);
    setFormState({
      kodeArsip: doc.kodeArsip || '',
      nomorDokumen: doc.nomorDokumen || '',
      judul: doc.judul || '',
      kategori: doc.kategori,
      jenis: doc.jenis,
      kerahasiaan: doc.kerahasiaan,
      status: doc.status,
      tanggalDokumen: doc.tanggalDokumen || todayIso,
      tanggalRetensi: doc.tanggalRetensi || '',
      tahunAjaran: doc.tahunAjaran || defaultTahunAjaran,
      pengirim: doc.pengirim || '',
      penerima: doc.penerima || '',
      unitBagian: doc.unitBagian || 'Tata Usaha (TU)',
      lokasiFisik: doc.lokasiFisik || '',
      tagsInput: (doc.tags || []).join(', '),
      ringkasan: doc.ringkasan || '',
      fileUrl: doc.fileUrl || '',
      driveFileId: doc.driveFileId || '',
      fileName: doc.fileName || '',
      fileMimeType: doc.fileMimeType || '',
      fileSizeBytes: doc.fileSizeBytes || 0,
      previewDataUrl: doc.previewDataUrl || '',
      disematkan: Boolean(doc.disematkan)
    });
    setShowFormModal(true);
  };

  const handleToggleStar = async (doc: ArsipDokumenDigital) => {
    const nowIso = new Date().toISOString();
    const updated: ArsipDokumenDigital = {
      ...doc,
      disematkan: !doc.disematkan,
      updatedAt: nowIso
    };
    setArsipList(prev => prev.map(item => (item.id === doc.id ? updated : item)));
    try {
      await dbSaveItem('edu_arsipDokumenList', updated);
      showToast(updated.disematkan ? 'Dokumen disematkan ke prioritas.' : 'Sematkan dokumen dilepas.');
    } catch {
      showToast('Perubahan disimpan secara lokal.', 'error');
    }
  };

  const handleConnectGoogleDrive = async () => {
    setConnectingDrive(true);
    try {
      const res = await googleSignIn();
      if (res?.accessToken) {
        setUserGoogleToken?.(res.accessToken);
        showToast('Google Drive berhasil terhubung. Anda dapat mengunggah file dokumen langsung.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Gagal menghubungkan Google Drive.', 'error');
    } finally {
      setConnectingDrive(false);
    }
  };

  const handleUploadDriveFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!userGoogleToken) {
      showToast('Hubungkan akun Google Drive terlebih dahulu untuk mengunggah file.', 'error');
      return;
    }

    setUploadingDrive(true);
    try {
      const result = await uploadDocumentToGoogleDrive(
        file,
        userGoogleToken,
        formState.kodeArsip || formState.judul || undefined
      );
      setFormState(prev => ({
        ...prev,
        fileUrl: result.webViewLink,
        driveFileId: result.fileId,
        fileName: result.fileName,
        fileMimeType: result.mimeType,
        fileSizeBytes: result.sizeBytes
      }));
      showToast(`File "${file.name}" berhasil diunggah ke Google Drive.`);
    } catch (err: any) {
      showToast(err?.message || 'Gagal mengunggah file ke Google Drive.', 'error');
    } finally {
      setUploadingDrive(false);
    }
  };

  const handleAttachPreviewImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Pratinjau cepat hanya mendukung file gambar (JPG, PNG, WebP).', 'error');
      return;
    }
    setCompressingImage(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 720,
        maxHeight: 960,
        quality: 0.72,
        mimeType: 'image/jpeg',
        targetMaxKB: 55
      });
      setFormState(prev => ({
        ...prev,
        previewDataUrl: compressed.dataUrl,
        fileName: prev.fileName || file.name,
        fileMimeType: prev.fileMimeType || 'image/jpeg',
        fileSizeBytes: prev.fileSizeBytes || compressed.compressedSizeBytes
      }));
      showToast(`Scan pratinjau dikompresi ke ${compressed.formattedCompressed}.`);
    } catch {
      showToast('Gagal memproses gambar pratinjau.', 'error');
    } finally {
      setCompressingImage(false);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.judul.trim()) {
      showToast('Judul dokumen wajib diisi.', 'error');
      return;
    }
    if (!formState.kodeArsip.trim()) {
      showToast('Kode arsip wajib diisi.', 'error');
      return;
    }

    setSavingForm(true);
    const nowIso = new Date().toISOString();
    const tags = formState.tagsInput
      .split(',')
      .map(t => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    const prevHistory = editingDoc?.riwayat || [];
    const newEntry = {
      waktu: nowIso,
      pengguna: actorName,
      aksi: editingDoc ? 'Memperbarui metadata/lampiran dokumen' : 'Mengarsipkan dokumen baru'
    };
    const riwayat = [newEntry, ...prevHistory].slice(0, 15);

    const record: ArsipDokumenDigital = {
      id: editingDoc?.id || `ars-${Date.now()}`,
      kodeArsip: formState.kodeArsip.trim(),
      nomorDokumen: formState.nomorDokumen.trim() || '',
      judul: formState.judul.trim(),
      kategori: formState.kategori,
      jenis: formState.jenis,
      kerahasiaan: formState.kerahasiaan,
      status: formState.status,
      tanggalDokumen: formState.tanggalDokumen || todayIso,
      tanggalRetensi: formState.tanggalRetensi.trim() || null,
      tahunAjaran: formState.tahunAjaran.trim() || defaultTahunAjaran,
      pengirim: formState.pengirim.trim() || '-',
      penerima: formState.penerima.trim() || '-',
      unitBagian: formState.unitBagian.trim() || 'Tata Usaha (TU)',
      lokasiFisik: formState.lokasiFisik.trim() || '',
      tags,
      ringkasan: formState.ringkasan.trim() || '',
      fileUrl: formState.fileUrl.trim() || '',
      driveFileId: formState.driveFileId.trim() || '',
      fileName: formState.fileName.trim() || '',
      fileMimeType: formState.fileMimeType.trim() || '',
      fileSizeBytes: formState.fileSizeBytes || 0,
      previewDataUrl: formState.previewDataUrl || '',
      disematkan: formState.disematkan,
      diarsipkanOleh: editingDoc?.diarsipkanOleh || actorName,
      diarsipkanOlehRole: editingDoc?.diarsipkanOlehRole || currentRole,
      riwayat,
      createdAt: editingDoc?.createdAt || nowIso,
      updatedAt: nowIso
    };

    try {
      setArsipList(prev => {
        if (editingDoc) {
          return prev.map(item => (item.id === editingDoc.id ? record : item));
        }
        return [record, ...prev];
      });
      await dbSaveItem('edu_arsipDokumenList', record);
      setShowFormModal(false);
      setEditingDoc(null);
      showToast(editingDoc ? 'Perubahan dokumen arsip berhasil disimpan.' : 'Dokumen berhasil diarsipkan.');
    } catch {
      setShowFormModal(false);
      showToast('Dokumen tersimpan di perangkat, sinkronisasi cloud tertunda.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    const targetTitle = deleteTarget.judul;
    setDeleteTarget(null);
    setDetailDoc(prev => (prev?.id === targetId ? null : prev));
    setArsipList(prev => prev.filter(item => item.id !== targetId));
    try {
      await dbDeleteItem('edu_arsipDokumenList', targetId);
      showToast(`Arsip "${targetTitle}" telah dihapus.`);
    } catch {
      showToast('Arsip dihapus lokal, gagal sinkron ke cloud.', 'error');
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleExportExcel = async () => {
    const source = activeSubTab === 'surat_masuk_keluar' ? suratDocs : filteredDocs;
    if (source.length === 0) {
      showToast('Tidak ada data arsip untuk diekspor.', 'error');
      return;
    }

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Arsip Dokumen Digital');

    ws.mergeCells('A1:L1');
    ws.getCell('A1').value = `DAFTAR ARSIP DOKUMEN DIGITAL — ${(schoolSettings?.namaSekolah || 'SEKOLAH').toUpperCase()}`;
    ws.getCell('A1').font = { bold: true, size: 13 };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells('A2:L2');
    ws.getCell('A2').value = `Dicetak pada: ${formatTimestampIndo(new Date().toISOString())} | Total Dokumen: ${source.length}`;
    ws.getCell('A2').font = { size: 10 };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

    const headers = [
      'No',
      'Kode Arsip',
      'Nomor Dokumen / Surat',
      'Judul Dokumen',
      'Kategori',
      'Jenis',
      'Status',
      'Kerahasiaan',
      'Tanggal Dokumen',
      'Pengirim',
      'Penerima',
      'Lokasi Fisik / Link'
    ];
    const headerRow = ws.addRow([]);
    const hRow = ws.addRow(headers);
    hRow.height = 24;
    headerRow.height = 6;
    hRow.eachCell(cell => {
      cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    source.forEach((d, idx) => {
      const row = ws.addRow([
        idx + 1,
        d.kodeArsip,
        d.nomorDokumen || '-',
        d.judul,
        d.kategori,
        d.jenis,
        d.status,
        d.kerahasiaan,
        d.tanggalDokumen,
        d.pengirim,
        d.penerima,
        d.lokasiFisik || d.fileUrl || '-'
      ]);
      row.height = 20;
      row.eachCell((cell, colNumber) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
        cell.font = { size: 10 };
        cell.alignment = {
          horizontal: colNumber === 1 || colNumber === 6 || colNumber === 7 || colNumber === 8 || colNumber === 9 ? 'center' : 'left',
          vertical: 'middle',
          wrapText: true
        };
      });
    });

    ws.columns = [
      { width: 5 },
      { width: 15 },
      { width: 22 },
      { width: 32 },
      { width: 20 },
      { width: 10 },
      { width: 16 },
      { width: 12 },
      { width: 14 },
      { width: 20 },
      { width: 20 },
      { width: 26 }
    ];

    const buf = await wb.xlsx.writeBuffer();
    saveAs(
      new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `Arsip_Dokumen_Digital_${todayIso}.xlsx`
    );
    showToast('File Excel Daftar Arsip berhasil diunduh.');
  };

  const handlePrintRekapPdf = () => {
    const source = activeSubTab === 'surat_masuk_keluar' ? suratDocs : filteredDocs;
    const rowsHtml = source
      .map(
        (d, idx) => `<tr>
          <td class="center">${idx + 1}</td>
          <td><strong>${escapeHtml(d.kodeArsip)}</strong><br/><span style="color:#64748b;font-size:9px">${escapeHtml(d.nomorDokumen || '-')}</span></td>
          <td><strong>${escapeHtml(d.judul)}</strong><br/><span style="color:#475569;font-size:9px">${escapeHtml(d.ringkasan || '')}</span></td>
          <td class="center">${escapeHtml(d.kategori)}</td>
          <td class="center">${escapeHtml(d.jenis)}</td>
          <td class="center">${escapeHtml(formatTanggalIndo(d.tanggalDokumen))}</td>
          <td>${escapeHtml(d.pengirim)} → ${escapeHtml(d.penerima)}</td>
          <td class="center">${escapeHtml(d.status)}</td>
          <td>${escapeHtml(d.lokasiFisik || 'Digital')}</td>
        </tr>`
      )
      .join('');

    const html = `
      <div class="header">
        <div>
          <h1>Buku Agenda &amp; Rekap Arsip Dokumen Digital</h1>
          <p>${escapeHtml(schoolSettings?.namaSekolah || 'SMP Islam Modern Al Fakhir')} · Total: ${source.length} dokumen</p>
        </div>
        <div style="text-align:right">
          <p>Tanggal Cetak: ${escapeHtml(formatTanggalIndo(todayIso))}</p>
          <p>Tahun Ajaran: ${escapeHtml(filterTahunAjaran === 'Semua' ? defaultTahunAjaran : filterTahunAjaran)}</p>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:28px">No</th>
            <th style="width:115px">Kode / Nomor</th>
            <th>Judul &amp; Ringkasan</th>
            <th style="width:105px">Kategori</th>
            <th style="width:60px">Jenis</th>
            <th style="width:76px">Tanggal</th>
            <th style="width:140px">Pengirim → Penerima</th>
            <th style="width:82px">Status</th>
            <th style="width:100px">Lokasi Rak</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || '<tr><td colspan="9" class="center">Belum ada dokumen arsip.</td></tr>'}</tbody>
      </table>
      <div class="sig">
        <div>
          <p style="margin:0">Mengetahui,</p>
          <p style="margin:2px 0 42px">Kepala Sekolah</p>
          <p style="margin:0;font-weight:700;text-decoration:underline">${escapeHtml(schoolSettings?.kepalaSekolah || '_______________________')}</p>
        </div>
        <div>
          <p style="margin:0">Penanggung Jawab,</p>
          <p style="margin:2px 0 42px">Petugas Arsip / TU</p>
          <p style="margin:0;font-weight:700;text-decoration:underline">${escapeHtml(actorName)}</p>
        </div>
      </div>
    `;
    printHtmlViaIframe(`Rekap Arsip Dokumen ${todayIso}`, html);
  };

  const handlePrintKartuArsip = (doc: ArsipDokumenDigital) => {
    const html = `
      <div class="header">
        <div>
          <h1>Kartu Kendali Arsip Dokumen Digital</h1>
          <p>${escapeHtml(schoolSettings?.namaSekolah || 'SMP Islam Modern Al Fakhir')}</p>
        </div>
        <div style="text-align:right">
          <p style="font-size:14px;font-weight:700">${escapeHtml(doc.kodeArsip)}</p>
          <p>${escapeHtml(doc.status)} · ${escapeHtml(doc.kerahasiaan)}</p>
        </div>
      </div>
      <div class="meta-grid">
        <div class="meta-box">
          <div class="meta-label">Judul Dokumen</div>
          <div class="meta-val">${escapeHtml(doc.judul)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Nomor Surat / Dokumen</div>
          <div class="meta-val">${escapeHtml(doc.nomorDokumen || '-')}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Kategori &amp; Jenis</div>
          <div class="meta-val">${escapeHtml(doc.kategori)} (${escapeHtml(doc.jenis)})</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Tanggal Dokumen / Retensi</div>
          <div class="meta-val">${escapeHtml(formatTanggalIndo(doc.tanggalDokumen))} ${doc.tanggalRetensi ? `s/d ${escapeHtml(formatTanggalIndo(doc.tanggalRetensi))}` : '(Tanpa Batas)'}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Pengirim / Asal</div>
          <div class="meta-val">${escapeHtml(doc.pengirim)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Penerima / Tujuan</div>
          <div class="meta-val">${escapeHtml(doc.penerima)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Unit / Bagian</div>
          <div class="meta-val">${escapeHtml(doc.unitBagian)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Lokasi Fisik / Rak Arsip</div>
          <div class="meta-val">${escapeHtml(doc.lokasiFisik || 'Digital Only')}</div>
        </div>
      </div>
      <div class="meta-box" style="margin-top:10px">
        <div class="meta-label">Ringkasan / Perihal</div>
        <div style="margin-top:4px;line-height:1.5">${escapeHtml(doc.ringkasan || '-')}</div>
      </div>
      ${doc.fileUrl ? `<div class="meta-box" style="margin-top:10px"><div class="meta-label">Tautan Berkas Digital</div><div class="meta-val">${escapeHtml(doc.fileUrl)}</div></div>` : ''}
      <div class="sig">
        <div>
          <p style="margin:0">Mengetahui,</p>
          <p style="margin:2px 0 42px">Kepala Sekolah</p>
          <p style="margin:0;font-weight:700;text-decoration:underline">${escapeHtml(schoolSettings?.kepalaSekolah || '_______________________')}</p>
        </div>
        <div>
          <p style="margin:0">Diarsipkan oleh,</p>
          <p style="margin:2px 0 42px">${escapeHtml(formatTanggalIndo(todayIso))}</p>
          <p style="margin:0;font-weight:700;text-decoration:underline">${escapeHtml(doc.diarsipkanOleh)}</p>
        </div>
      </div>
    `;
    printHtmlViaIframe(`Kartu Arsip ${doc.kodeArsip}`, html);
  };

  // Styling helpers matching existing dark glossy / light theme
  const cardCls = isLight
    ? 'bg-white border-slate-200 text-slate-900 shadow-sm'
    : 'glossy-subcard bg-slate-900/60 border-white/12 text-slate-100';
  const inputCls = isLight
    ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-sky-500'
    : 'bg-slate-950/70 border-slate-700/80 text-white placeholder:text-slate-500 focus:border-sky-400';

  const getStatusBadgeClass = (status: StatusArsipDokumen) => {
    switch (status) {
      case 'Aktif':
        return isLight
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'Arsip Permanen':
        return isLight
          ? 'bg-sky-50 text-sky-700 border-sky-200'
          : 'bg-sky-500/15 text-sky-300 border-sky-500/30';
      case 'Perlu Review':
        return isLight
          ? 'bg-amber-50 text-amber-700 border-amber-200'
          : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'Kedaluwarsa':
      default:
        return isLight
          ? 'bg-rose-50 text-rose-700 border-rose-200'
          : 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    }
  };

  const getJenisBadgeClass = (jenis: JenisArsipDokumen) => {
    if (jenis === 'Masuk') {
      return isLight
        ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    }
    if (jenis === 'Keluar') {
      return isLight
        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
        : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    }
    return isLight
      ? 'bg-slate-100 text-slate-700 border-slate-200'
      : 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  };

  const getKerahasiaanIcon = (level: TingkatKerahasiaanArsip) => {
    if (level === 'Rahasia') return <Lock className="w-3 h-3 text-rose-400" />;
    if (level === 'Publik') return <Globe className="w-3 h-3 text-emerald-400" />;
    return <Shield className="w-3 h-3 text-sky-400" />;
  };

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          className={`fixed bottom-20 md:bottom-6 right-4 z-[60] px-4 py-2.5 rounded-xl border shadow-2xl flex items-center gap-2 text-xs font-bold backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 ${
            toastMsg.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/50 text-rose-100'
              : 'bg-emerald-950/95 border-emerald-500/50 text-emerald-100'
          }`}
        >
          {toastMsg.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-sky-600/25 shrink-0">
            <Archive className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black tracking-tight">
              Pengarsipan Dokumen Digital
            </h2>
            <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              Kelola arsip surat masuk/keluar, SK, dokumen kurikulum, laporan keuangan, dan pemetaan rak fisik sekolah secara terpusat.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportExcel}
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isLight
                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Ekspor Excel</span>
          </button>
          <button
            type="button"
            onClick={handlePrintRekapPdf}
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Rekap PDF</span>
          </button>
          {canCreateDoc && (
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-sky-600/25 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Arsipkan Dokumen</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`p-3.5 rounded-xl border ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-bold uppercase ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Total Arsip
            </span>
            <Archive className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-black mt-1 font-mono tabular-nums">{stats.total}</div>
          <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            {stats.withAttachment} memiliki lampiran digital
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-bold uppercase ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Surat Masuk / Keluar
            </span>
            <FileText className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black mt-1 font-mono tabular-nums">
            {stats.masuk} <span className="text-base font-semibold text-slate-500">/</span> {stats.keluar}
          </div>
          <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            {stats.internal} dokumen internal
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-bold uppercase ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Arsip Permanen
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black mt-1 font-mono tabular-nums">{stats.permanen}</div>
          <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            Disimpan jangka panjang
          </div>
        </div>

        <div className={`p-3.5 rounded-xl border ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-bold uppercase ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Perlu Review
            </span>
            <AlertTriangle className={`w-4 h-4 ${stats.perluReview > 0 ? 'text-amber-400' : 'text-slate-400'}`} />
          </div>
          <div className="text-2xl font-black mt-1 font-mono tabular-nums">{stats.perluReview}</div>
          <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            Retensi &le; 30 hari / kedaluwarsa
          </div>
        </div>
      </div>

      {/* Internal Sub-Tab Navigation */}
      <div className={`p-1.5 rounded-xl border flex flex-wrap gap-1.5 ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/60 border-white/10'}`}>
        {[
          { id: 'daftar_arsip' as ArsipSubTab, label: 'Daftar Arsip', icon: <FolderOpen className="w-3.5 h-3.5" /> },
          { id: 'surat_masuk_keluar' as ArsipSubTab, label: 'Surat Masuk & Keluar', icon: <FileText className="w-3.5 h-3.5" /> },
          { id: 'kategori_rak' as ArsipSubTab, label: 'Kategori & Rak Fisik', icon: <MapPin className="w-3.5 h-3.5" /> },
          { id: 'statistik' as ArsipSubTab, label: 'Statistik & Laporan', icon: <BarChart3 className="w-3.5 h-3.5" /> }
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeSubTab === tab.id
                ? 'bg-sky-600 text-white shadow-sm'
                : isLight
                ? 'text-slate-600 hover:bg-white hover:text-slate-900'
                : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: DAFTAR ARSIP */}
      {activeSubTab === 'daftar_arsip' && (
        <div className="space-y-4">
          {/* Search & Filter Toolbar */}
          <div className={`p-3.5 rounded-xl border space-y-3 ${cardCls}`}>
            <div className="flex flex-col md:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Cari kode arsip, nomor surat, judul, pengirim, lokasi rak, atau tag..."
                  className={`w-full pl-9 pr-3 py-2 text-xs rounded-lg border focus:outline-none ${inputCls}`}
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setOnlyStarred(prev => !prev)}
                  className={`px-3 py-2 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    onlyStarred
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-600 hover:bg-slate-100'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${onlyStarred ? 'fill-amber-400 text-amber-400' : ''}`} />
                  <span>Disematkan</span>
                </button>
                <div className={`flex items-center p-0.5 rounded-lg border ${isLight ? 'bg-slate-100 border-slate-300' : 'bg-slate-950 border-slate-700'}`}>
                  <button
                    type="button"
                    onClick={() => setViewMode('tabel')}
                    title="Tampilan Tabel"
                    className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'tabel' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    title="Tampilan Kartu"
                    className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'grid' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              <select
                value={filterKategori}
                onChange={e => setFilterKategori(e.target.value)}
                className={`text-xs rounded-lg border px-2.5 py-1.5 cursor-pointer focus:outline-none ${inputCls}`}
              >
                <option value="Semua">Semua Kategori</option>
                {KATEGORI_LIST.map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>

              <select
                value={filterJenis}
                onChange={e => setFilterJenis(e.target.value)}
                className={`text-xs rounded-lg border px-2.5 py-1.5 cursor-pointer focus:outline-none ${inputCls}`}
              >
                <option value="Semua">Semua Jenis</option>
                {JENIS_LIST.map(j => (
                  <option key={j} value={j}>{j}</option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className={`text-xs rounded-lg border px-2.5 py-1.5 cursor-pointer focus:outline-none ${inputCls}`}
              >
                <option value="Semua">Semua Status</option>
                {STATUS_LIST.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <select
                value={filterKerahasiaan}
                onChange={e => setFilterKerahasiaan(e.target.value)}
                className={`text-xs rounded-lg border px-2.5 py-1.5 cursor-pointer focus:outline-none ${inputCls}`}
              >
                <option value="Semua">Semua Akses</option>
                {KERAHASIAAN_LIST.map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className={`text-xs rounded-lg border px-2.5 py-1.5 cursor-pointer focus:outline-none ${inputCls}`}
              >
                <option value="terbaru">Urut: Terbaru</option>
                <option value="terlama">Urut: Terlama</option>
                <option value="judul">Urut: Judul A–Z</option>
                <option value="kode">Urut: Kode Arsip</option>
              </select>
            </div>
          </div>

          {/* Content: Empty / Table / Grid */}
          {filteredDocs.length === 0 ? (
            <div className={`rounded-2xl border p-10 text-center space-y-3 ${cardCls}`}>
              <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${isLight ? 'bg-slate-100 text-slate-400' : 'bg-slate-800/80 text-slate-500'}`}>
                <Archive className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold">
                  {accessibleDocs.length === 0 ? 'Belum Ada Dokumen Diarsipkan' : 'Tidak Ada Dokumen Sesuai Filter'}
                </h3>
                <p className={`text-xs max-w-md mx-auto ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  {accessibleDocs.length === 0
                    ? 'Mulai simpan surat masuk, surat keluar, SK, dokumen kurikulum, atau LPJ dengan penomoran otomatis dan tautan Google Drive.'
                    : 'Ubah kata kunci pencarian atau reset filter kategori untuk melihat dokumen lainnya.'}
                </p>
              </div>
              {accessibleDocs.length === 0 && canCreateDoc ? (
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Arsipkan Dokumen Pertama</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterKategori('Semua');
                    setFilterJenis('Semua');
                    setFilterStatus('Semua');
                    setFilterKerahasiaan('Semua');
                    setFilterTahunAjaran('Semua');
                    setOnlyStarred(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    isLight ? 'bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  Reset Filter
                </button>
              )}
            </div>
          ) : viewMode === 'tabel' ? (
            <div className={`rounded-xl border overflow-hidden ${cardCls}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className={`text-[11px] font-bold uppercase border-b ${isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-slate-950/70 text-slate-300 border-slate-800'}`}>
                      <th className="py-3 px-3 text-left w-36">Kode / Nomor</th>
                      <th className="py-3 px-3 text-left min-w-[220px]">Judul Dokumen</th>
                      <th className="py-3 px-2.5 text-left">Kategori</th>
                      <th className="py-3 px-2.5 text-center">Jenis</th>
                      <th className="py-3 px-2.5 text-center">Tanggal</th>
                      <th className="py-3 px-2.5 text-center">Status</th>
                      <th className="py-3 px-2.5 text-left">Lokasi Fisik</th>
                      <th className="py-3 px-3 text-center w-32">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isLight ? 'divide-slate-100' : 'divide-slate-800/80'}`}>
                    {filteredDocs.map(doc => {
                      const expiring = isExpiringSoon(doc);
                      return (
                        <tr
                          key={doc.id}
                          className={`transition-colors ${isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-800/40'}`}
                        >
                          <td className="py-2.5 px-3 align-top">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-sky-400">{doc.kodeArsip}</span>
                              <button
                                type="button"
                                onClick={() => handleCopyText(doc.id, doc.kodeArsip)}
                                title="Salin kode arsip"
                                className="text-slate-400 hover:text-sky-400 cursor-pointer"
                              >
                                {copiedId === doc.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                            {doc.nomorDokumen && (
                              <div className={`text-[10px] font-mono mt-0.5 truncate max-w-[140px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`} title={doc.nomorDokumen}>
                                {doc.nomorDokumen}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <div className="flex items-start gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleStar(doc)}
                                title={doc.disematkan ? 'Lepas sematan' : 'Sematkan dokumen'}
                                className="mt-0.5 shrink-0 cursor-pointer"
                              >
                                <Star className={`w-3.5 h-3.5 ${doc.disematkan ? 'fill-amber-400 text-amber-400' : 'text-slate-500 hover:text-amber-300'}`} />
                              </button>
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setDetailDoc(doc)}
                                  className="font-bold text-left hover:text-sky-400 transition-colors cursor-pointer leading-snug"
                                >
                                  {doc.judul}
                                </button>
                                <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px]">
                                  <span className="inline-flex items-center gap-1 text-slate-400">
                                    {getKerahasiaanIcon(doc.kerahasiaan)}
                                    {doc.kerahasiaan}
                                  </span>
                                  {(doc.fileUrl || doc.previewDataUrl) && (
                                    <span className="inline-flex items-center gap-0.5 text-emerald-400 font-semibold">
                                      <Link2 className="w-3 h-3" />
                                      Lampiran
                                    </span>
                                  )}
                                  {expiring && (
                                    <span className="inline-flex items-center gap-0.5 text-amber-400 font-semibold">
                                      <AlertTriangle className="w-3 h-3" />
                                      Cek Retensi
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 align-top">
                            <span className="text-[11px] font-medium">{doc.kategori}</span>
                            <div className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>{doc.unitBagian}</div>
                          </td>
                          <td className="py-2.5 px-2.5 text-center align-top">
                            <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded border ${getJenisBadgeClass(doc.jenis)}`}>
                              {doc.jenis}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-center align-top whitespace-nowrap font-mono text-[11px]">
                            {formatTanggalIndo(doc.tanggalDokumen)}
                          </td>
                          <td className="py-2.5 px-2.5 text-center align-top">
                            <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded border whitespace-nowrap ${getStatusBadgeClass(doc.status)}`}>
                              {doc.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 align-top text-[11px]">
                            {doc.lokasiFisik ? (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                                <span className="truncate max-w-[130px]" title={doc.lokasiFisik}>{doc.lokasiFisik}</span>
                              </span>
                            ) : (
                              <span className="text-slate-500">Digital</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center align-top">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailDoc(doc)}
                                title="Lihat Detail"
                                className={`p-1.5 rounded-lg cursor-pointer ${isLight ? 'hover:bg-slate-200 text-slate-600' : 'hover:bg-slate-700 text-slate-300'}`}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {doc.fileUrl && (
                                <a
                                  href={doc.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Buka Lampiran"
                                  className={`p-1.5 rounded-lg ${isLight ? 'hover:bg-sky-100 text-sky-600' : 'hover:bg-sky-500/20 text-sky-300'}`}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                              {canModifyDoc(doc) && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(doc)}
                                    title="Edit Arsip"
                                    className={`p-1.5 rounded-lg cursor-pointer ${isLight ? 'hover:bg-amber-100 text-amber-600' : 'hover:bg-amber-500/20 text-amber-300'}`}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(doc)}
                                    title="Hapus Arsip"
                                    className={`p-1.5 rounded-lg cursor-pointer ${isLight ? 'hover:bg-rose-100 text-rose-600' : 'hover:bg-rose-500/20 text-rose-400'}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredDocs.map(doc => (
                <div key={doc.id} className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${cardCls}`}>
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-sky-400">{doc.kodeArsip}</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${getJenisBadgeClass(doc.jenis)}`}>
                          {doc.jenis}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleStar(doc)}
                          className="cursor-pointer"
                        >
                          <Star className={`w-4 h-4 ${doc.disematkan ? 'fill-amber-400 text-amber-400' : 'text-slate-500'}`} />
                        </button>
                      </div>
                    </div>

                    {doc.previewDataUrl && (
                      <div className="h-28 rounded-lg overflow-hidden border border-slate-700/60 bg-slate-950/60">
                        <img
                          src={doc.previewDataUrl}
                          alt={doc.judul}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div>
                      <h4 className="text-sm font-bold leading-snug line-clamp-2">{doc.judul}</h4>
                      {doc.nomorDokumen && (
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">{doc.nomorDokumen}</p>
                      )}
                      {doc.ringkasan && (
                        <p className={`text-xs mt-1.5 line-clamp-2 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                          {doc.ringkasan}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      <span className={`px-2 py-0.5 rounded border font-semibold ${getStatusBadgeClass(doc.status)}`}>
                        {doc.status}
                      </span>
                      <span className={`px-2 py-0.5 rounded border inline-flex items-center gap-1 ${isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-800/70 border-slate-700 text-slate-300'}`}>
                        {getKerahasiaanIcon(doc.kerahasiaan)}
                        {doc.kerahasiaan}
                      </span>
                      <span className={`px-2 py-0.5 rounded border ${isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-800/70 border-slate-700 text-slate-300'}`}>
                        {doc.kategori}
                      </span>
                    </div>
                  </div>

                  <div className={`pt-2.5 border-t flex items-center justify-between gap-2 text-[11px] ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                    <span className="text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatTanggalIndo(doc.tanggalDokumen)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailDoc(doc)}
                        className="px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 font-bold cursor-pointer"
                      >
                        Detail
                      </button>
                      {canModifyDoc(doc) && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(doc)}
                            className="p-1.5 rounded-lg hover:bg-amber-500/20 text-amber-300 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SURAT MASUK & KELUAR */}
      {activeSubTab === 'surat_masuk_keluar' && (
        <div className="space-y-4">
          <div className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Semua', 'Masuk', 'Keluar', 'Internal'] as const).map(j => (
                <button
                  key={j}
                  type="button"
                  onClick={() => setSuratTabFilter(j)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    suratTabFilter === j
                      ? 'bg-sky-600 text-white border-sky-500'
                      : isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {j === 'Semua' ? 'Semua Agenda' : `Surat ${j}`}
                </button>
              ))}
            </div>
            {canCreateDoc && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openCreateModal({ kategori: 'Surat Masuk', jenis: 'Masuk' })}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                  <span>Catat Surat Masuk</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openCreateModal({
                      kategori: 'Surat Keluar',
                      jenis: 'Keluar',
                      pengirim: schoolSettings?.namaSekolah || 'Sekolah',
                      penerima: ''
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Catat Surat Keluar</span>
                </button>
              </div>
            )}
          </div>

          <div className={`rounded-xl border overflow-hidden ${cardCls}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className={`text-[11px] font-bold uppercase border-b ${isLight ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-slate-950/70 text-slate-300 border-slate-800'}`}>
                    <th className="py-2.5 px-3 text-left">Tanggal</th>
                    <th className="py-2.5 px-3 text-left">No. Agenda / Surat</th>
                    <th className="py-2.5 px-3 text-center">Arah</th>
                    <th className="py-2.5 px-3 text-left min-w-[200px]">Perihal</th>
                    <th className="py-2.5 px-3 text-left">Pengirim</th>
                    <th className="py-2.5 px-3 text-left">Penerima</th>
                    <th className="py-2.5 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isLight ? 'divide-slate-100' : 'divide-slate-800/80'}`}>
                  {suratDocs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        Belum ada agenda surat yang tercatat pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    suratDocs.map(doc => (
                      <tr key={doc.id} className={isLight ? 'hover:bg-slate-50' : 'hover:bg-slate-800/40'}>
                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">{formatTanggalIndo(doc.tanggalDokumen)}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-sky-400">{doc.kodeArsip}</div>
                          <div className="text-[10px] font-mono text-slate-400">{doc.nomorDokumen || '-'}</div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold ${getJenisBadgeClass(doc.jenis)}`}>
                            {doc.jenis === 'Masuk' && <ArrowDownLeft className="w-3 h-3" />}
                            {doc.jenis === 'Keluar' && <ArrowUpRight className="w-3 h-3" />}
                            {doc.jenis}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <button type="button" onClick={() => setDetailDoc(doc)} className="font-bold text-left hover:text-sky-400 cursor-pointer">
                            {doc.judul}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-[11px]">{doc.pengirim}</td>
                        <td className="py-2.5 px-3 text-[11px]">{doc.penerima}</td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => setDetailDoc(doc)} className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-300 cursor-pointer">
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" onClick={() => handlePrintKartuArsip(doc)} title="Cetak Lembar Kendali" className="p-1.5 rounded-lg hover:bg-sky-500/20 text-sky-300 cursor-pointer">
                              <Printer className="w-3.5 h-3.5" />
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

      {/* TAB 3: KATEGORI & RAK FISIK */}
      {activeSubTab === 'kategori_rak' && (
        <div className="space-y-5">
          <div>
            <h3 className="text-sm font-bold mb-3">Folder Kategori Arsip</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {stats.byKategori.map(item => (
                <button
                  key={item.kategori}
                  type="button"
                  onClick={() => {
                    setFilterKategori(item.kategori);
                    setActiveSubTab('daftar_arsip');
                  }}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer group ${cardCls} hover:border-sky-400/50`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <FolderOpen className={`w-6 h-6 ${item.count > 0 ? 'text-sky-400' : 'text-slate-500'} group-hover:scale-105 transition-transform`} />
                    <span className={`px-2 py-0.5 rounded-md font-mono text-xs font-bold ${isLight ? 'bg-slate-100 text-slate-700' : 'bg-slate-800 text-slate-200'}`}>
                      {item.count}
                    </span>
                  </div>
                  <div className="text-xs font-bold leading-snug">{item.kategori}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold mb-3">Pemetaan Lokasi Fisik (Lemari / Rak / Ordener)</h3>
            {stats.byLokasi.length === 0 ? (
              <div className={`p-6 rounded-xl border text-center text-xs text-slate-400 ${cardCls}`}>
                Belum ada dokumen yang dipetakan ke lokasi penyimpanan fisik.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {stats.byLokasi.map(group => (
                  <div key={group.lokasi} className={`p-4 rounded-xl border space-y-2.5 ${cardCls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-xs">
                        <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>{group.lokasi}</span>
                      </div>
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {group.items.length} dok
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {group.items.map(d => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDetailDoc(d)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 cursor-pointer ${
                            isLight
                              ? 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                              : 'bg-slate-950/60 border-slate-800 hover:border-sky-500/40'
                          }`}
                        >
                          <span className="truncate font-medium">{d.judul}</span>
                          <span className="font-mono text-[10px] text-sky-400 shrink-0">{d.kodeArsip}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: STATISTIK & LAPORAN */}
      {activeSubTab === 'statistik' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`p-4 rounded-xl border space-y-3 ${cardCls}`}>
            <h3 className="text-sm font-bold">Distribusi per Kategori</h3>
            <div className="space-y-2.5">
              {stats.byKategori.map(item => {
                const pct = stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0;
                return (
                  <div key={item.kategori} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{item.kategori}</span>
                      <span className="font-mono font-bold text-sky-400">{item.count} ({pct}%)</span>
                    </div>
                    <div className={`h-2 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div className={`p-4 rounded-xl border space-y-3 ${cardCls}`}>
              <h3 className="text-sm font-bold">Status Retensi Arsip</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {stats.byStatus.map(s => (
                  <div key={s.status} className={`p-3 rounded-lg border ${getStatusBadgeClass(s.status)}`}>
                    <div className="text-[11px] font-bold">{s.status}</div>
                    <div className="text-xl font-black font-mono mt-0.5">{s.count}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`p-4 rounded-xl border space-y-3 ${cardCls}`}>
              <h3 className="text-sm font-bold">Tingkat Kerahasiaan</h3>
              <div className="space-y-2">
                {stats.byKerahasiaan.map(k => {
                  const pct = stats.total > 0 ? Math.round((k.count / stats.total) * 100) : 0;
                  return (
                    <div key={k.kerahasiaan} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-800/40 last:border-0">
                      <span className="inline-flex items-center gap-2 font-semibold">
                        {getKerahasiaanIcon(k.kerahasiaan)}
                        {k.kerahasiaan}
                      </span>
                      <span className="font-mono font-bold">{k.count} dokumen ({pct}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT ARSIP */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className={`w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border shadow-2xl ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#08152d] border-white/15 text-slate-100'}`}>
            <div className={`sticky top-0 z-10 px-5 py-3.5 border-b flex items-center justify-between ${isLight ? 'bg-white border-slate-200' : 'bg-[#08152d] border-slate-800'}`}>
              <div>
                <h3 className="text-sm font-black">
                  {editingDoc ? 'Edit Dokumen Arsip Digital' : 'Arsipkan Dokumen Digital Baru'}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Lengkapi metadata arsip, lokasi rak fisik, dan lampiran Google Drive / URL dokumen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Kode Arsip *</label>
                  <input
                    type="text"
                    required
                    value={formState.kodeArsip}
                    onChange={e => setFormState({ ...formState, kodeArsip: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs font-mono font-bold focus:outline-none ${inputCls}`}
                    placeholder="ARS-2026-001"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Nomor Dokumen / Surat Resmi</label>
                  <input
                    type="text"
                    value={formState.nomorDokumen}
                    onChange={e => setFormState({ ...formState, nomorDokumen: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs font-mono focus:outline-none ${inputCls}`}
                    placeholder="Contoh: 421.3/018/SMP-AF/XII/2026"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Judul / Perihal Dokumen *</label>
                <input
                  type="text"
                  required
                  value={formState.judul}
                  onChange={e => setFormState({ ...formState, judul: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold focus:outline-none ${inputCls}`}
                  placeholder="Contoh: SK Pengangkatan Wali Kelas Semester Genap 2026/2027"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Kategori</label>
                  <select
                    value={formState.kategori}
                    onChange={e => setFormState({ ...formState, kategori: e.target.value as KategoriArsipDokumen })}
                    className={`w-full px-2.5 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  >
                    {KATEGORI_LIST.map(k => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Jenis</label>
                  <select
                    value={formState.jenis}
                    onChange={e => setFormState({ ...formState, jenis: e.target.value as JenisArsipDokumen })}
                    className={`w-full px-2.5 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  >
                    {JENIS_LIST.map(j => (
                      <option key={j} value={j}>{j}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Kerahasiaan</label>
                  <select
                    value={formState.kerahasiaan}
                    onChange={e => setFormState({ ...formState, kerahasiaan: e.target.value as TingkatKerahasiaanArsip })}
                    className={`w-full px-2.5 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  >
                    {KERAHASIAAN_LIST.map(k => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Status</label>
                  <select
                    value={formState.status}
                    onChange={e => setFormState({ ...formState, status: e.target.value as StatusArsipDokumen })}
                    className={`w-full px-2.5 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  >
                    {STATUS_LIST.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Tanggal Dokumen</label>
                  <input
                    type="date"
                    value={formState.tanggalDokumen}
                    onChange={e => setFormState({ ...formState, tanggalDokumen: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Batas Retensi (Opsional)</label>
                  <input
                    type="date"
                    value={formState.tanggalRetensi}
                    onChange={e => setFormState({ ...formState, tanggalRetensi: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Tahun Ajaran</label>
                  <input
                    type="text"
                    value={formState.tahunAjaran}
                    onChange={e => setFormState({ ...formState, tahunAjaran: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                    placeholder="2026/2027"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Pengirim / Asal Dokumen</label>
                  <input
                    type="text"
                    value={formState.pengirim}
                    onChange={e => setFormState({ ...formState, pengirim: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                    placeholder="Contoh: Dinas Pendidikan Kota / Yayasan"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Penerima / Tujuan</label>
                  <input
                    type="text"
                    value={formState.penerima}
                    onChange={e => setFormState({ ...formState, penerima: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                    placeholder="Contoh: Kepala Sekolah / Seluruh Guru"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Unit / Bagian Penanggung Jawab</label>
                  <input
                    type="text"
                    list="arsip-unit-list"
                    value={formState.unitBagian}
                    onChange={e => setFormState({ ...formState, unitBagian: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  />
                  <datalist id="arsip-unit-list">
                    {UNIT_SUGGESTIONS.map(u => (
                      <option key={u} value={u} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Lokasi Rak / Ordener Fisik</label>
                  <input
                    type="text"
                    value={formState.lokasiFisik}
                    onChange={e => setFormState({ ...formState, lokasiFisik: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                    placeholder="Contoh: Lemari A · Rak 2 · Map Biru"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Ringkasan / Catatan Isi Dokumen</label>
                <textarea
                  rows={3}
                  value={formState.ringkasan}
                  onChange={e => setFormState({ ...formState, ringkasan: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  placeholder="Tuliskan inti perihal, tindak lanjut, atau catatan penting dokumen..."
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Tag / Kata Kunci (pisahkan dengan koma)</label>
                <input
                  type="text"
                  value={formState.tagsInput}
                  onChange={e => setFormState({ ...formState, tagsInput: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                  placeholder="akreditasi, sk-2026, kurikulum"
                />
              </div>

              {/* Lampiran Digital Section */}
              <div className={`p-3.5 rounded-xl border space-y-3 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Cloud className="w-4 h-4 text-sky-400" />
                    <span>Lampiran Berkas Digital</span>
                  </div>
                  {userGoogleToken ? (
                    <label className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingDrive ? 'Mengunggah ke Drive...' : 'Upload ke Google Drive'}</span>
                      <input type="file" onChange={handleUploadDriveFile} disabled={uploadingDrive} className="hidden" />
                    </label>
                  ) : (
                    <button
                      type="button"
                      onClick={handleConnectGoogleDrive}
                      disabled={connectingDrive}
                      className="px-3 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Cloud className="w-3.5 h-3.5" />
                      <span>{connectingDrive ? 'Menghubungkan...' : 'Hubungkan Google Drive'}</span>
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Tautan Dokumen (Google Drive / PDF / Cloud URL)</label>
                  <input
                    type="url"
                    value={formState.fileUrl}
                    onChange={e => setFormState({ ...formState, fileUrl: e.target.value })}
                    className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${inputCls}`}
                    placeholder="https://drive.google.com/file/d/..."
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${isLight ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'}`}>
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{compressingImage ? 'Mengompresi...' : 'Lampirkan Scan / Foto Ringkas'}</span>
                    <input type="file" accept="image/*" onChange={handleAttachPreviewImage} disabled={compressingImage} className="hidden" />
                  </label>
                  {formState.fileName && (
                    <span className="text-[11px] text-emerald-400 font-mono truncate max-w-[260px]">
                      {formState.fileName} {formState.fileSizeBytes > 0 ? `(${formatBytes(formState.fileSizeBytes)})` : ''}
                    </span>
                  )}
                </div>

                {formState.previewDataUrl && (
                  <div className="relative w-32 h-24 rounded-lg overflow-hidden border border-slate-700">
                    <img src={formState.previewDataUrl} alt="Pratinjau" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFormState(prev => ({ ...prev, previewDataUrl: '' }))}
                      className="absolute top-1 right-1 p-1 rounded bg-slate-950/80 text-rose-400 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.disematkan}
                  onChange={e => setFormState({ ...formState, disematkan: e.target.checked })}
                  className="rounded"
                />
                <span>Sematkan sebagai dokumen prioritas di bagian atas daftar</span>
              </label>

              <div className={`pt-3 border-t flex items-center justify-end gap-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${isLight ? 'bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-800 border-slate-700 text-slate-200'}`}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {savingForm ? 'Menyimpan...' : editingDoc ? 'Simpan Perubahan' : 'Arsipkan Dokumen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETAIL & PRATINJAU */}
      {detailDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#08152d] border-white/15 text-slate-100'}`}>
            <div className={`sticky top-0 z-10 px-5 py-3.5 border-b flex items-center justify-between gap-2 ${isLight ? 'bg-white border-slate-200' : 'bg-[#08152d] border-slate-800'}`}>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-sky-400">{detailDoc.kodeArsip}</span>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${getStatusBadgeClass(detailDoc.status)}`}>
                    {detailDoc.status}
                  </span>
                </div>
                <h3 className="text-sm font-black truncate mt-0.5">{detailDoc.judul}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailDoc(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {detailDoc.previewDataUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950/60 max-h-72 flex items-center justify-center">
                  <img src={detailDoc.previewDataUrl} alt={detailDoc.judul} className="max-h-72 object-contain" />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className={`p-3 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                  <div className="text-[10px] font-bold uppercase text-slate-400">Nomor Surat / Dokumen</div>
                  <div className="font-mono font-semibold mt-0.5">{detailDoc.nomorDokumen || '-'}</div>
                </div>
                <div className={`p-3 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                  <div className="text-[10px] font-bold uppercase text-slate-400">Kategori &amp; Jenis</div>
                  <div className="font-semibold mt-0.5">{detailDoc.kategori} ({detailDoc.jenis})</div>
                </div>
                <div className={`p-3 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                  <div className="text-[10px] font-bold uppercase text-slate-400">Pengirim</div>
                  <div className="font-semibold mt-0.5">{detailDoc.pengirim}</div>
                </div>
                <div className={`p-3 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                  <div className="text-[10px] font-bold uppercase text-slate-400">Penerima</div>
                  <div className="font-semibold mt-0.5">{detailDoc.penerima}</div>
                </div>
                <div className={`p-3 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                  <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> Tanggal / Retensi</div>
                  <div className="font-semibold mt-0.5">
                    {formatTanggalIndo(detailDoc.tanggalDokumen)}
                    {detailDoc.tanggalRetensi ? ` · s/d ${formatTanggalIndo(detailDoc.tanggalRetensi)}` : ''}
                  </div>
                </div>
                <div className={`p-3 rounded-xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                  <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1"><MapPin className="w-3 h-3" /> Lokasi Fisik &amp; Unit</div>
                  <div className="font-semibold mt-0.5">{detailDoc.lokasiFisik || 'Digital Only'} · {detailDoc.unitBagian}</div>
                </div>
              </div>

              {detailDoc.ringkasan && (
                <div className={`p-3.5 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Ringkasan / Isi Singkat</div>
                  <p className="leading-relaxed whitespace-pre-wrap">{detailDoc.ringkasan}</p>
                </div>
              )}

              {detailDoc.tags && detailDoc.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-slate-400" />
                  {detailDoc.tags.map(t => (
                    <span key={t} className="px-2 py-0.5 text-[10px] font-semibold rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                      #{t}
                    </span>
                  ))}
                </div>
              )}

              {detailDoc.fileUrl && (
                <div className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${isLight ? 'bg-sky-50 border-sky-200' : 'bg-sky-950/40 border-sky-500/30'}`}>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-sky-400">Berkas Lampiran Digital</div>
                    <div className="text-xs font-mono truncate max-w-md">{detailDoc.fileName || detailDoc.fileUrl}</div>
                  </div>
                  <a
                    href={detailDoc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka File</span>
                  </a>
                </div>
              )}

              {detailDoc.riwayat && detailDoc.riwayat.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Riwayat Arsip</span>
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {detailDoc.riwayat.map((h, i) => (
                      <div key={i} className={`px-3 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/50 border-slate-800'}`}>
                        <div>
                          <span className="font-bold">{h.pengguna}</span> — <span className="text-slate-400">{h.aksi}</span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-500 shrink-0">{formatTimestampIndo(h.waktu)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                <button
                  type="button"
                  onClick={() => handlePrintKartuArsip(detailDoc)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${isLight ? 'bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'}`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Kartu Kendali</span>
                </button>
                <div className="flex items-center gap-2">
                  {canModifyDoc(detailDoc) && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const target = detailDoc;
                          setDetailDoc(null);
                          openEditModal(target);
                        }}
                        className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(detailDoc)}
                        className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#08152d] border-white/15 text-slate-100'}`}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black">Hapus Arsip Dokumen?</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Dokumen <strong className={isLight ? 'text-slate-900' : 'text-white'}>{deleteTarget.kodeArsip} — {deleteTarget.judul}</strong> akan dihapus permanen dari daftar arsip sekolah.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${isLight ? 'bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-800 border-slate-700 text-slate-200'}`}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Ya, Hapus Arsip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
