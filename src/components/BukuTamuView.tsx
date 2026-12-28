import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  BookUser,
  UserPlus,
  Users,
  Search,
  CheckCircle2,
  Clock,
  LogOut,
  Trash2,
  Edit3,
  Eye,
  Download,
  FileSpreadsheet,
  Camera,
  RotateCcw,
  Phone,
  Building2,
  Calendar,
  BarChart3,
  X,
  AlertCircle,
  Loader2,
  BadgeCheck,
  UserCheck,
  IdCard,
  Copy,
  Check,
  QrCode,
  Link2,
  ExternalLink,
  MessageCircle
} from 'lucide-react';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { BrowserQRCodeSvgWriter } from '@zxing/library';
import type {
  BukuTamuItem,
  BukuTamuSubTab,
  KategoriTamu,
  StatusKunjunganTamu,
  Role,
  SchoolSettings,
  Guru,
  Staf
} from '../types/school';
import { dbSaveItem, dbDeleteItem } from '../lib/firebaseSync';
import { VERCEL_APP_URL } from '../lib/serverDatabase';
import { compressImageFile } from '../utils/imageCompressor';
import { resolveActiveAccountDisplay } from '../lib/guruMapelFilter';
import {
  downloadBukuTamuReportPdf,
  downloadKartuTamuPdf,
  downloadPosterQrBukuTamuPdf
} from '../lib/bukuTamuPdf';

interface BukuTamuViewProps {
  tamuList: BukuTamuItem[];
  setTamuList: React.Dispatch<React.SetStateAction<BukuTamuItem[]>>;
  currentRole?: Role;
  userEmail?: string;
  loginUsername?: string;
  schoolSettings?: SchoolSettings;
  guruList?: Guru[];
  stafList?: Staf[];
  subTab?: BukuTamuSubTab;
  setSubTab?: (tab: BukuTamuSubTab) => void;
  theme?: 'dark' | 'light';
}

const KATEGORI_TAMU_LIST: KategoriTamu[] = [
  'Wali Murid / Orang Tua',
  'Tamu Dinas / Pengawas',
  'Tamu Umum / Masyarakat',
  'Vendor / Rekanan',
  'Alumni',
  'Jurnalis / Media',
  'Lainnya'
];

const STATUS_TAMU_LIST: StatusKunjunganTamu[] = [
  'Sedang Berkunjung',
  'Selesai',
  'Dibatalkan'
];

type PeriodFilter = 'hari_ini' | 'minggu_ini' | 'bulan_ini' | 'semua' | 'kustom';

function getLocalDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getLocalTimeStr(d: Date = new Date()): string {
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function parseLocalDate(dateStr: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || '').trim());
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatDateId(dateStr: string): string {
  return parseLocalDate(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function generateKodeKunjungan(list: BukuTamuItem[]): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `BT-${ym}-`;
  let maxNum = 0;
  for (const item of list) {
    if (item.kodeKunjungan && item.kodeKunjungan.startsWith(prefix)) {
      const n = Number(item.kodeKunjungan.slice(prefix.length));
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

function computeElapsedLabel(tanggal: string, jamMasuk: string): string {
  const dt = parseLocalDate(tanggal);
  const [hh, mm] = String(jamMasuk || '00:00').split(':').map(Number);
  dt.setHours(hh || 0, mm || 0, 0, 0);
  const diffMs = Date.now() - dt.getTime();
  if (diffMs < 60_000) return 'Baru saja';
  const totalMin = Math.floor(diffMs / 60_000);
  if (totalMin < 60) return `${totalMin} menit`;
  const hrs = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  if (hrs < 24) return remMin > 0 ? `${hrs} jam ${remMin} mnt` : `${hrs} jam`;
  const days = Math.floor(hrs / 24);
  return `${days} hari`;
}

export const BukuTamuView: React.FC<BukuTamuViewProps> = ({
  tamuList,
  setTamuList,
  currentRole = 'admin',
  userEmail = '',
  loginUsername = '',
  schoolSettings,
  guruList = [],
  stafList = [],
  subTab,
  setSubTab,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';
  const [internalSubTab, setInternalSubTab] = useState<BukuTamuSubTab>('daftar_tamu');
  const activeSubTab = subTab ?? internalSubTab;
  const setActiveSubTab = setSubTab ?? setInternalSubTab;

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
  const actorName = activeAccount.displayName || userEmail || 'Petugas Sekolah';
  const canDelete = currentRole === 'admin' || currentRole === 'staf' || currentRole === 'petugas_absensi';

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKategori, setFilterKategori] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('bulan_ini');
  const [customStartDate, setCustomStartDate] = useState<string>(() => getLocalDateStr());
  const [customEndDate, setCustomEndDate] = useState<string>(() => getLocalDateStr());

  // Modals & UI state
  const [detailTarget, setDetailTarget] = useState<BukuTamuItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BukuTamuItem | null>(null);
  const [editingItem, setEditingItem] = useState<BukuTamuItem | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingPoster, setIsExportingPoster] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [showDomainEditor, setShowDomainEditor] = useState(false);
  const [publicBaseUrl, setPublicBaseUrl] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('edu_bukuTamuPublicBaseUrl')?.trim();
      if (saved) return saved;
    } catch {
      // ignore storage errors
    }
    return VERCEL_APP_URL;
  });
  const qrContainerRef = useRef<HTMLDivElement | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedKode, setCopiedKode] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const normalizedPublicBaseUrl = useMemo(() => {
    const raw = (publicBaseUrl || VERCEL_APP_URL).trim().replace(/\/+$/, '');
    if (!raw) return VERCEL_APP_URL;
    if (/^https?:\/\//i.test(raw)) return raw;
    return `https://${raw}`;
  }, [publicBaseUrl]);

  const publicBukuTamuUrl = useMemo(() => {
    return `${normalizedPublicBaseUrl}/buku-tamu`;
  }, [normalizedPublicBaseUrl]);

  const handleSavePublicBaseUrl = (value: string) => {
    setPublicBaseUrl(value);
    try {
      const cleaned = value.trim().replace(/\/+$/, '');
      if (!cleaned || cleaned === VERCEL_APP_URL) {
        localStorage.removeItem('edu_bukuTamuPublicBaseUrl');
      } else {
        localStorage.setItem('edu_bukuTamuPublicBaseUrl', cleaned);
      }
    } catch {
      // ignore storage errors
    }
  };

  const handleCopyWaMessage = () => {
    const schoolLabel = schoolSettings?.namaSekolah?.trim() || 'Sekolah';
    const message = [
      `Assalamu'alaikum / Halo,`,
      `Silakan mengisi *Buku Tamu Digital ${schoolLabel}* melalui link berikut (tanpa perlu login):`,
      publicBukuTamuUrl,
      ``,
      `Terima kasih atas kunjungan Anda.`
    ].join('\n');
    navigator.clipboard?.writeText(message).catch(() => {});
    setCopiedWa(true);
    showToast('Pesan undangan WhatsApp dengan link Vercel berhasil disalin!');
    setTimeout(() => setCopiedWa(false), 1800);
  };

  useEffect(() => {
    if (!showQrModal || !qrContainerRef.current) return;
    try {
      const writer = new BrowserQRCodeSvgWriter();
      const svg = writer.write(publicBukuTamuUrl, 196, 196);
      svg.setAttribute('width', '196');
      svg.setAttribute('height', '196');
      svg.style.display = 'block';
      qrContainerRef.current.replaceChildren(svg);
    } catch {
      qrContainerRef.current.replaceChildren();
    }
  }, [showQrModal, publicBukuTamuUrl]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Form state
  const createEmptyForm = () => ({
    kodeKunjungan: generateKodeKunjungan(tamuList),
    namaTamu: '',
    instansiAsal: '',
    kategoriTamu: 'Wali Murid / Orang Tua' as KategoriTamu,
    noHp: '',
    nik: '',
    alamat: '',
    bertamuDengan: '',
    keperluan: '',
    tanggal: getLocalDateStr(),
    jamMasuk: getLocalTimeStr(),
    jamKeluar: '',
    jumlahRombongan: 1,
    noKartuTamu: '',
    status: 'Sedang Berkunjung' as StatusKunjunganTamu,
    catatanPetugas: '',
    fotoTamuDataUrl: '',
    tandaTanganDataUrl: ''
  });

  const [form, setForm] = useState(createEmptyForm);
  const [lastSavedItem, setLastSavedItem] = useState<BukuTamuItem | null>(null);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Signature Canvas Pad
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasDrawnSigRef = useRef(false);
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);

  const initCanvasSurface = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  useEffect(() => {
    if (activeSubTab !== 'formulir_checkin') return;
    initCanvasSurface();
    if (editingItem?.tandaTanganDataUrl && canvasRef.current) {
      const img = new Image();
      img.onload = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx && canvasRef.current) {
          ctx.drawImage(img, 0, 0, canvasRef.current.width, canvasRef.current.height);
          hasDrawnSigRef.current = true;
          setHasDrawnSignature(true);
        }
      };
      img.src = editingItem.tandaTanganDataUrl;
    } else if (!editingItem) {
      hasDrawnSigRef.current = false;
      setHasDrawnSignature(false);
    }
  }, [activeSubTab, editingItem]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handleSigPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    isDrawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleSigPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    hasDrawnSigRef.current = true;
    setHasDrawnSignature(true);
  };

  const handleSigPointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && hasDrawnSigRef.current) {
      setForm((prev) => ({
        ...prev,
        tandaTanganDataUrl: canvas.toDataURL('image/png')
      }));
    }
  };

  const handleClearSignature = () => {
    initCanvasSurface();
    hasDrawnSigRef.current = false;
    setHasDrawnSignature(false);
    setForm((prev) => ({ ...prev, tandaTanganDataUrl: '' }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingPhoto(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 320,
        maxHeight: 380,
        quality: 0.68,
        targetMaxKB: 24,
        mimeType: 'image/jpeg'
      });
      setForm((prev) => ({ ...prev, fotoTamuDataUrl: compressed.dataUrl }));
      showToast(`Foto tamu siap (${compressed.formattedCompressed}).`);
    } catch {
      showToast('Gagal memproses foto tamu.', 'error');
    } finally {
      setIsCompressingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  // Host suggestions (Kepala Sekolah, units, Guru, Staf)
  const hostSuggestions = useMemo(() => {
    const set = new Set<string>();
    if (schoolSettings?.kepalaSekolah) set.add(`Kepala Sekolah (${schoolSettings.kepalaSekolah})`);
    else set.add('Kepala Sekolah');
    set.add('Wakil Kepala Sekolah');
    set.add('Tata Usaha (TU)');
    set.add('Bimbingan Konseling (BK)');
    set.add('Bagian Keuangan / Bendahara');
    set.add('Perpustakaan');
    set.add('Panitia PPDB / Humas');
    guruList.forEach((g) => {
      if (g.nama) set.add(g.nama);
    });
    stafList.forEach((s) => {
      if (s.nama) set.add(`${s.nama}${s.bagian ? ` (${s.bagian})` : ''}`);
    });
    return Array.from(set);
  }, [schoolSettings?.kepalaSekolah, guruList, stafList]);

  // Sorted & filtered data
  const sortedList = useMemo(
    () =>
      [...tamuList].sort((a, b) => {
        const keyA = `${a.tanggal} ${a.jamMasuk} ${a.createdAt || ''}`;
        const keyB = `${b.tanggal} ${b.jamMasuk} ${b.createdAt || ''}`;
        return keyB.localeCompare(keyA);
      }),
    [tamuList]
  );

  const todayStr = getLocalDateStr();

  const kpi = useMemo(() => {
    const hariIni = sortedList.filter((t) => t.tanggal === todayStr).length;
    const aktif = sortedList.filter((t) => t.status === 'Sedang Berkunjung').length;
    const selesai = sortedList.filter((t) => t.status === 'Selesai').length;
    const totalOrang = sortedList.reduce((acc, t) => acc + (Number(t.jumlahRombongan) || 1), 0);
    return { total: sortedList.length, hariIni, aktif, selesai, totalOrang };
  }, [sortedList, todayStr]);

  const activeVisitors = useMemo(
    () => sortedList.filter((t) => t.status === 'Sedang Berkunjung'),
    [sortedList]
  );

  const periodRange = useMemo(() => {
    const now = new Date();
    if (periodFilter === 'hari_ini') {
      return { start: todayStr, end: todayStr, label: `Hari Ini (${formatDateId(todayStr)})` };
    }
    if (periodFilter === 'minggu_ini') {
      const startD = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
      const start = getLocalDateStr(startD);
      return { start, end: todayStr, label: `7 Hari Terakhir (${formatDateId(start)} – ${formatDateId(todayStr)})` };
    }
    if (periodFilter === 'bulan_ini') {
      const startD = new Date(now.getFullYear(), now.getMonth(), 1);
      const endD = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const labelMonth = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
      return { start: getLocalDateStr(startD), end: getLocalDateStr(endD), label: labelMonth };
    }
    if (periodFilter === 'kustom') {
      const s = customStartDate || todayStr;
      const e = customEndDate || s;
      return { start: s, end: e, label: `${formatDateId(s)} – ${formatDateId(e)}` };
    }
    return { start: '', end: '', label: 'Semua Periode' };
  }, [periodFilter, todayStr, customStartDate, customEndDate]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedList.filter((item) => {
      if (filterKategori !== 'ALL' && item.kategoriTamu !== filterKategori) return false;
      if (filterStatus !== 'ALL' && item.status !== filterStatus) return false;
      if (periodRange.start && item.tanggal < periodRange.start) return false;
      if (periodRange.end && item.tanggal > periodRange.end) return false;
      if (!q) return true;
      return (
        item.kodeKunjungan.toLowerCase().includes(q) ||
        item.namaTamu.toLowerCase().includes(q) ||
        item.instansiAsal.toLowerCase().includes(q) ||
        item.bertamuDengan.toLowerCase().includes(q) ||
        item.keperluan.toLowerCase().includes(q) ||
        (item.noHp || '').toLowerCase().includes(q) ||
        (item.noKartuTamu || '').toLowerCase().includes(q)
      );
    });
  }, [sortedList, filterKategori, filterStatus, periodRange, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const byCategory: Record<string, number> = {};
    KATEGORI_TAMU_LIST.forEach((k) => {
      byCategory[k] = 0;
    });
    const byHost: Record<string, number> = {};
    const byMonth: Record<string, number> = {};

    for (const item of sortedList) {
      byCategory[item.kategoriTamu] = (byCategory[item.kategoriTamu] || 0) + 1;
      const host = (item.bertamuDengan || 'Tidak disebutkan').trim();
      byHost[host] = (byHost[host] || 0) + 1;
      const ym = String(item.tanggal || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(ym)) {
        byMonth[ym] = (byMonth[ym] || 0) + 1;
      }
    }

    const topHosts = Object.entries(byHost)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const recentMonths = Object.entries(byMonth)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([ym, count]) => {
        const [y, m] = ym.split('-').map(Number);
        const label = new Date(y, (m || 1) - 1, 1).toLocaleDateString('id-ID', {
          month: 'short',
          year: '2-digit'
        });
        return { ym, label, count };
      });

    return { byCategory, topHosts, recentMonths };
  }, [sortedList]);

  // Actions
  const handleStartNewCheckIn = () => {
    setEditingItem(null);
    setLastSavedItem(null);
    setForm(createEmptyForm());
    setHasDrawnSignature(false);
    setActiveSubTab('formulir_checkin');
  };

  const handleEditItem = (item: BukuTamuItem) => {
    setEditingItem(item);
    setLastSavedItem(null);
    setForm({
      kodeKunjungan: item.kodeKunjungan,
      namaTamu: item.namaTamu,
      instansiAsal: item.instansiAsal,
      kategoriTamu: item.kategoriTamu,
      noHp: item.noHp || '',
      nik: item.nik || '',
      alamat: item.alamat || '',
      bertamuDengan: item.bertamuDengan,
      keperluan: item.keperluan,
      tanggal: item.tanggal,
      jamMasuk: item.jamMasuk,
      jamKeluar: item.jamKeluar || '',
      jumlahRombongan: item.jumlahRombongan || 1,
      noKartuTamu: item.noKartuTamu || '',
      status: item.status,
      catatanPetugas: item.catatanPetugas || '',
      fotoTamuDataUrl: item.fotoTamuDataUrl || '',
      tandaTanganDataUrl: item.tandaTanganDataUrl || ''
    });
    setActiveSubTab('formulir_checkin');
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaTamu.trim()) {
      showToast('Nama tamu wajib diisi.', 'error');
      return;
    }
    if (!form.bertamuDengan.trim()) {
      showToast('Tujuan / bertemu dengan siapa wajib diisi.', 'error');
      return;
    }
    if (!form.keperluan.trim()) {
      showToast('Keperluan kunjungan wajib diisi.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const nowIso = new Date().toISOString();
      let sigUrl = form.tandaTanganDataUrl;
      if (!sigUrl && hasDrawnSignature && canvasRef.current) {
        sigUrl = canvasRef.current.toDataURL('image/png');
      }

      const record: BukuTamuItem = {
        id: editingItem?.id || `bt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        kodeKunjungan: (form.kodeKunjungan || generateKodeKunjungan(tamuList)).trim(),
        namaTamu: form.namaTamu.trim(),
        instansiAsal: form.instansiAsal.trim() || 'Pribadi / Umum',
        kategoriTamu: form.kategoriTamu,
        noHp: form.noHp.trim(),
        nik: form.nik.trim() || undefined,
        alamat: form.alamat.trim() || undefined,
        bertamuDengan: form.bertamuDengan.trim(),
        keperluan: form.keperluan.trim(),
        tanggal: form.tanggal || getLocalDateStr(),
        jamMasuk: form.jamMasuk || getLocalTimeStr(),
        jamKeluar: form.status === 'Selesai' ? form.jamKeluar || getLocalTimeStr() : form.jamKeluar || undefined,
        jumlahRombongan: Math.max(1, Math.min(200, Number(form.jumlahRombongan) || 1)),
        noKartuTamu: form.noKartuTamu.trim() || undefined,
        status: form.status,
        tandaTanganDataUrl: sigUrl || undefined,
        fotoTamuDataUrl: form.fotoTamuDataUrl || undefined,
        catatanPetugas: form.catatanPetugas.trim() || undefined,
        dicatatOleh: editingItem?.dicatatOleh || actorName,
        dicatatOlehRole: editingItem?.dicatatOlehRole || currentRole,
        createdAt: editingItem?.createdAt || nowIso,
        updatedAt: nowIso
      };

      // Clean undefined fields for Firestore compatibility
      const cleanRecord = JSON.parse(JSON.stringify(record)) as BukuTamuItem;

      setTamuList((prev) => {
        const idx = prev.findIndex((x) => x.id === cleanRecord.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = cleanRecord;
          return next;
        }
        return [cleanRecord, ...prev];
      });

      await dbSaveItem('edu_bukuTamuList', cleanRecord);
      setLastSavedItem(cleanRecord);
      showToast(
        editingItem
          ? `Data kunjungan ${cleanRecord.namaTamu} berhasil diperbarui.`
          : `Check-in ${cleanRecord.namaTamu} berhasil dicatat (${cleanRecord.kodeKunjungan}).`
      );
      if (editingItem) {
        setEditingItem(null);
      }
      const nextList = editingItem
        ? tamuList.map((x) => (x.id === cleanRecord.id ? cleanRecord : x))
        : [cleanRecord, ...tamuList];
      setForm({
        ...createEmptyForm(),
        kodeKunjungan: generateKodeKunjungan(nextList)
      });
      initCanvasSurface();
      setHasDrawnSignature(false);
    } catch (err) {
      console.error('Gagal menyimpan buku tamu:', err);
      showToast('Gagal menyimpan ke server, data tersimpan sementara di perangkat ini.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCheckout = async (item: BukuTamuItem) => {
    const nowTime = getLocalTimeStr();
    const updated: BukuTamuItem = {
      ...item,
      status: 'Selesai',
      jamKeluar: item.jamKeluar || nowTime,
      updatedAt: new Date().toISOString()
    };
    setTamuList((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    if (detailTarget?.id === updated.id) setDetailTarget(updated);
    try {
      await dbSaveItem('edu_bukuTamuList', updated);
      showToast(`${item.namaTamu} berhasil check-out pukul ${updated.jamKeluar}.`);
    } catch {
      showToast('Check-out tersimpan lokal; sinkronisasi server tertunda.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setTamuList((prev) => prev.filter((x) => x.id !== target.id));
    if (detailTarget?.id === target.id) setDetailTarget(null);
    try {
      await dbDeleteItem('edu_bukuTamuList', target.id);
      showToast(`Catatan kunjungan ${target.namaTamu} telah dihapus.`);
    } catch {
      showToast('Catatan dihapus lokal; sinkronisasi penghapusan tertunda.', 'error');
    }
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const fileName = await downloadBukuTamuReportPdf({
        items: filteredList,
        periodLabel: periodRange.label,
        schoolSettings
      });
      showToast(`Laporan PDF berhasil diunduh: ${fileName}`);
    } catch (err) {
      console.error('Gagal membuat PDF buku tamu:', err);
      showToast('Gagal membuat file PDF laporan buku tamu.', 'error');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadKartu = async (item: BukuTamuItem) => {
    try {
      const fileName = await downloadKartuTamuPdf(item, schoolSettings);
      showToast(`Kartu kunjungan diunduh: ${fileName}`);
    } catch {
      showToast('Gagal mengunduh kartu kunjungan tamu.', 'error');
    }
  };

  const handleExportExcel = async () => {
    if (filteredList.length === 0) {
      showToast('Tidak ada data kunjungan untuk diekspor.', 'error');
      return;
    }
    setIsExportingExcel(true);
    try {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Buku Tamu');
      ws.columns = [
        { header: 'No', key: 'no', width: 6 },
        { header: 'Kode Kunjungan', key: 'kode', width: 18 },
        { header: 'Tanggal', key: 'tanggal', width: 14 },
        { header: 'Jam Masuk', key: 'masuk', width: 11 },
        { header: 'Jam Keluar', key: 'keluar', width: 11 },
        { header: 'Nama Tamu', key: 'nama', width: 26 },
        { header: 'Instansi / Asal', key: 'instansi', width: 24 },
        { header: 'Kategori', key: 'kategori', width: 24 },
        { header: 'No. HP / WA', key: 'hp', width: 16 },
        { header: 'Rombongan', key: 'rombongan', width: 11 },
        { header: 'No. Kartu', key: 'kartu', width: 12 },
        { header: 'Bertemu Dengan', key: 'tujuan', width: 24 },
        { header: 'Keperluan', key: 'keperluan', width: 32 },
        { header: 'Status', key: 'status', width: 18 },
        { header: 'Dicatat Oleh', key: 'petugas', width: 20 }
      ];
      ws.getRow(1).font = { bold: true };
      filteredList.forEach((item, idx) => {
        ws.addRow({
          no: idx + 1,
          kode: item.kodeKunjungan,
          tanggal: item.tanggal,
          masuk: item.jamMasuk,
          keluar: item.jamKeluar || '-',
          nama: item.namaTamu,
          instansi: item.instansiAsal,
          kategori: item.kategoriTamu,
          hp: item.noHp || '-',
          rombongan: item.jumlahRombongan || 1,
          kartu: item.noKartuTamu || '-',
          tujuan: item.bertamuDengan,
          keperluan: item.keperluan,
          status: item.status,
          petugas: item.dicatatOleh
        });
      });
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      saveAs(blob, `buku-tamu-${getLocalDateStr()}.xlsx`);
      showToast('File Excel Buku Tamu berhasil diunduh.');
    } catch {
      showToast('Gagal mengekspor data ke Excel.', 'error');
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleCopyKode = (kode: string) => {
    navigator.clipboard?.writeText(kode).catch(() => {});
    setCopiedKode(kode);
    setTimeout(() => setCopiedKode(null), 1600);
  };

  // Styling helpers
  const cardCls = isLight
    ? 'bg-white border border-slate-200 shadow-sm text-slate-900'
    : 'bg-slate-900/75 border border-slate-800 text-slate-100';
  const inputCls = isLight
    ? 'bg-slate-50 border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20'
    : 'bg-slate-950 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/25';

  const statusBadgeCls = (status: StatusKunjunganTamu) => {
    if (status === 'Sedang Berkunjung') {
      return isLight
        ? 'bg-amber-100 text-amber-800 border-amber-300'
        : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    }
    if (status === 'Selesai') {
      return isLight
        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    }
    return isLight
      ? 'bg-rose-100 text-rose-800 border-rose-300'
      : 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  };

  const categoryBadgeCls = (kat: KategoriTamu) => {
    switch (kat) {
      case 'Wali Murid / Orang Tua':
        return isLight ? 'bg-sky-100 text-sky-800 border-sky-200' : 'bg-sky-500/15 text-sky-300 border-sky-500/30';
      case 'Tamu Dinas / Pengawas':
        return isLight ? 'bg-indigo-100 text-indigo-800 border-indigo-200' : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
      case 'Vendor / Rekanan':
        return isLight ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'Alumni':
        return isLight ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'Jurnalis / Media':
        return isLight ? 'bg-purple-100 text-purple-800 border-purple-200' : 'bg-purple-500/15 text-purple-300 border-purple-500/30';
      default:
        return isLight ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className={`${cardCls} rounded-3xl p-5 sm:p-6`}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 shrink-0">
              <BookUser className="w-6 h-6" />
            </div>
            <div>
              <h2 className={`text-xl font-black tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Buku Tamu Digital Sekolah
              </h2>
              <p className={`text-xs font-medium mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Catat kunjungan tamu, wali murid, pengawas dinas, dan rekanan lengkap dengan tanda tangan digital serta rekap PDF.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isLight
                  ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                  : 'bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border-indigo-500/30'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              Link &amp; QR Tamu
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExportingExcel}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                isLight
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              }`}
            >
              {isExportingExcel ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
              Excel
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-black border border-sky-400/30 shadow-lg shadow-sky-600/20 transition-all cursor-pointer"
            >
              {isExportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              Unduh PDF
            </button>
            <button
              type="button"
              onClick={handleStartNewCheckIn}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black border border-teal-400/30 shadow-lg shadow-teal-600/20 transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Check-in Tamu
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          {[
            { label: 'Total Kunjungan', value: kpi.total, sub: `${kpi.totalOrang} total orang`, tone: 'teal' },
            { label: 'Tamu Hari Ini', value: kpi.hariIni, sub: formatDateId(todayStr), tone: 'sky' },
            { label: 'Sedang Berkunjung', value: kpi.aktif, sub: 'Belum check-out', tone: 'amber' },
            { label: 'Kunjungan Selesai', value: kpi.selesai, sub: 'Sudah check-out', tone: 'emerald' }
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl p-3.5 border ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'
              }`}
            >
              <div className={`text-[10px] font-black uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {stat.label}
              </div>
              <div
                className={`text-2xl font-black mt-1 ${
                  stat.tone === 'amber'
                    ? isLight ? 'text-amber-600' : 'text-amber-300'
                    : stat.tone === 'sky'
                    ? isLight ? 'text-sky-600' : 'text-sky-300'
                    : stat.tone === 'emerald'
                    ? isLight ? 'text-emerald-600' : 'text-emerald-300'
                    : isLight ? 'text-teal-700' : 'text-teal-300'
                }`}
              >
                {stat.value}
              </div>
              <div className={`text-[11px] font-medium mt-0.5 ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                {stat.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Sub-tab navigation */}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-700/30">
          {(
            [
              { id: 'daftar_tamu' as BukuTamuSubTab, label: 'Daftar Tamu', icon: <Users className="w-3.5 h-3.5" />, count: tamuList.length },
              { id: 'formulir_checkin' as BukuTamuSubTab, label: editingItem ? 'Edit Kunjungan' : 'Formulir Check-in', icon: <UserPlus className="w-3.5 h-3.5" /> },
              { id: 'kunjungan_aktif' as BukuTamuSubTab, label: 'Kunjungan Aktif', icon: <Clock className="w-3.5 h-3.5" />, count: kpi.aktif },
              { id: 'statistik' as BukuTamuSubTab, label: 'Statistik & Rekap', icon: <BarChart3 className="w-3.5 h-3.5" /> }
            ]
          ).map((t) => {
            const active = activeSubTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-teal-600 text-white border-teal-400/50 shadow-md shadow-teal-600/20'
                    : isLight
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                    : 'bg-slate-950/60 hover:bg-slate-800 text-slate-300 border-slate-800'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {typeof t.count === 'number' && t.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                      active ? 'bg-white/20 text-white' : isLight ? 'bg-slate-200 text-slate-700' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: DAFTAR TAMU */}
      {activeSubTab === 'daftar_tamu' && (
        <div className={`${cardCls} rounded-3xl p-4 sm:p-5 space-y-4`}>
          {/* Filter Bar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, instansi, kode, tujuan, no. HP..."
                className={`w-full pl-9 pr-3 py-2.5 rounded-xl text-xs font-semibold outline-none ${inputCls}`}
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={filterKategori}
                onChange={(e) => setFilterKategori(e.target.value)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none ${inputCls}`}
              >
                <option value="ALL">Semua Kategori Tamu</option>
                {KATEGORI_TAMU_LIST.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none ${inputCls}`}
              >
                <option value="ALL">Semua Status</option>
                {STATUS_TAMU_LIST.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none ${inputCls}`}
              >
                <option value="hari_ini">Hari Ini</option>
                <option value="minggu_ini">7 Hari Terakhir</option>
                <option value="bulan_ini">Bulan Ini</option>
                <option value="semua">Semua Periode</option>
                <option value="kustom">Rentang Tanggal Kustom</option>
              </select>
            </div>
          </div>

          {periodFilter === 'kustom' && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-400">Dari:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-400">Sampai:</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                />
              </div>
            </div>
          )}

          {/* Result Count */}
          <div className="flex items-center justify-between text-xs">
            <span className={isLight ? 'text-slate-600 font-medium' : 'text-slate-400 font-medium'}>
              Menampilkan <strong className={isLight ? 'text-slate-900' : 'text-white'}>{filteredList.length}</strong> kunjungan ({periodRange.label})
            </span>
          </div>

          {/* Empty State */}
          {filteredList.length === 0 ? (
            <div
              className={`rounded-2xl border border-dashed py-14 px-6 text-center ${
                isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950/50 border-slate-800'
              }`}
            >
              <BookUser className="w-10 h-10 mx-auto text-teal-400/70 mb-3" />
              <h4 className={`text-sm font-black ${isLight ? 'text-slate-800' : 'text-white'}`}>
                {tamuList.length === 0 ? 'Belum Ada Data Kunjungan Tamu' : 'Tidak Ada Kunjungan Sesuai Filter'}
              </h4>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                {tamuList.length === 0
                  ? 'Mulai catat kedatangan wali murid, tamu dinas, atau rekanan sekolah melalui tombol Check-in Tamu.'
                  : 'Coba ubah filter periode, kategori, atau kata kunci pencarian.'}
              </p>
              <button
                type="button"
                onClick={handleStartNewCheckIn}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Catat Tamu Baru
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto rounded-2xl border border-slate-700/40">
                <table className="w-full text-left text-xs">
                  <thead className={isLight ? 'bg-slate-100 text-slate-600' : 'bg-slate-950/80 text-slate-400'}>
                    <tr className="text-[10px] font-black uppercase tracking-wider">
                      <th className="py-3 px-3.5">Kode & Waktu</th>
                      <th className="py-3 px-3.5">Nama Tamu & Instansi</th>
                      <th className="py-3 px-3.5">Kategori</th>
                      <th className="py-3 px-3.5">Bertemu & Keperluan</th>
                      <th className="py-3 px-3.5">Status</th>
                      <th className="py-3 px-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800/80'}`}>
                    {filteredList.map((item) => (
                      <tr
                        key={item.id}
                        className={isLight ? 'hover:bg-slate-50 transition-colors' : 'hover:bg-slate-800/35 transition-colors'}
                      >
                        <td className="py-3 px-3.5 align-top whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`font-mono font-bold text-[11px] ${isLight ? 'text-teal-700' : 'text-teal-300'}`}>
                              {item.kodeKunjungan}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyKode(item.kodeKunjungan)}
                              className="text-slate-400 hover:text-teal-400 cursor-pointer"
                              title="Salin kode"
                            >
                              {copiedKode === item.kodeKunjungan ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            </button>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {formatDateId(item.tanggal)}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {item.jamMasuk} {item.jamKeluar ? `– ${item.jamKeluar}` : '– Aktif'}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 align-top">
                          <div className="flex items-start gap-2.5">
                            {item.fotoTamuDataUrl ? (
                              <img
                                src={item.fotoTamuDataUrl}
                                alt={item.namaTamu}
                                className="w-9 h-9 rounded-xl object-cover border border-slate-600/40 shrink-0"
                              />
                            ) : (
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${isLight ? 'bg-teal-100 text-teal-700' : 'bg-teal-500/15 text-teal-300 border border-teal-500/30'}`}>
                                {item.namaTamu.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {item.namaTamu}
                                {item.jumlahRombongan > 1 && (
                                  <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-200 font-bold">
                                    +{item.jumlahRombongan - 1} org
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <Building2 className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-[200px]">{item.instansiAsal}</span>
                              </div>
                              {item.noHp && (
                                <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                  <Phone className="w-3 h-3 shrink-0" /> {item.noHp}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3.5 align-top">
                          <span className={`inline-block text-[10px] font-bold px-2 py-1 rounded-lg border ${categoryBadgeCls(item.kategoriTamu)}`}>
                            {item.kategoriTamu}
                          </span>
                          {item.noKartuTamu && (
                            <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                              <IdCard className="w-3 h-3" /> Kartu #{item.noKartuTamu}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3.5 align-top max-w-[240px]">
                          <div className={`font-bold text-[11px] ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                            {item.bertamuDengan}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                            {item.keperluan}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 align-top whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg border ${statusBadgeCls(item.status)}`}>
                            {item.status === 'Selesai' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            {item.status}
                          </span>
                          {item.tandaTanganDataUrl && (
                            <div className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                              <BadgeCheck className="w-3 h-3" /> TTD Tersimpan
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3.5 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {item.status === 'Sedang Berkunjung' && (
                              <button
                                type="button"
                                onClick={() => handleCheckout(item)}
                                title="Check-out sekarang"
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                              >
                                <LogOut className="w-3 h-3" />
                                Keluar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDetailTarget(item)}
                              title="Lihat detail & kartu tamu"
                              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${isLight ? 'border-slate-200 hover:bg-slate-100 text-slate-600' : 'border-slate-700 hover:bg-slate-800 text-slate-300'}`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditItem(item)}
                              title="Edit kunjungan"
                              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${isLight ? 'border-slate-200 hover:bg-slate-100 text-sky-600' : 'border-slate-700 hover:bg-slate-800 text-sky-400'}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                title="Hapus catatan"
                                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${isLight ? 'border-rose-200 hover:bg-rose-50 text-rose-600' : 'border-slate-700 hover:bg-rose-500/15 text-rose-400'}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="lg:hidden space-y-3">
                {filteredList.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-2xl p-4 border space-y-3 ${
                      isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className={`font-mono text-[10px] font-bold ${isLight ? 'text-teal-700' : 'text-teal-300'}`}>
                          {item.kodeKunjungan} • {formatDateId(item.tanggal)} ({item.jamMasuk}{item.jamKeluar ? `–${item.jamKeluar}` : ''})
                        </div>
                        <div className={`font-black text-sm mt-0.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {item.namaTamu}
                        </div>
                        <div className="text-[11px] text-slate-400">{item.instansiAsal}</div>
                      </div>
                      <span className={`text-[10px] font-black px-2 py-1 rounded-lg border shrink-0 ${statusBadgeCls(item.status)}`}>
                        {item.status === 'Sedang Berkunjung' ? 'Aktif' : item.status}
                      </span>
                    </div>
                    <div className="text-xs space-y-1">
                      <div>
                        <span className="text-slate-400">Bertemu:</span>{' '}
                        <strong className={isLight ? 'text-slate-800' : 'text-slate-200'}>{item.bertamuDengan}</strong>
                      </div>
                      <div className="text-slate-400">{item.keperluan}</div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-700/30">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${categoryBadgeCls(item.kategoriTamu)}`}>
                        {item.kategoriTamu}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.status === 'Sedang Berkunjung' && (
                          <button
                            type="button"
                            onClick={() => handleCheckout(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black inline-flex items-center gap-1 cursor-pointer"
                          >
                            <LogOut className="w-3 h-3" /> Keluar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailTarget(item)}
                          className={`p-1.5 rounded-lg border cursor-pointer ${isLight ? 'border-slate-300 text-slate-700' : 'border-slate-700 text-slate-300'}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditItem(item)}
                          className={`p-1.5 rounded-lg border cursor-pointer ${isLight ? 'border-slate-300 text-sky-600' : 'border-slate-700 text-sky-400'}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: FORMULIR CHECK-IN / EDIT */}
      {activeSubTab === 'formulir_checkin' && (
        <form onSubmit={handleSubmitForm} className={`${cardCls} rounded-3xl p-5 sm:p-6 space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/30 pb-4">
            <div>
              <h3 className={`text-base font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {editingItem ? `Edit Kunjungan: ${editingItem.kodeKunjungan}` : 'Formulir Check-in Tamu Baru'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Isi identitas tamu dan tujuan kunjungan. Kolom tanda tangan dan foto bersifat opsional.
              </p>
            </div>
            {editingItem && (
              <button
                type="button"
                onClick={handleStartNewCheckIn}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${isLight ? 'border-slate-300 hover:bg-slate-100 text-slate-700' : 'border-slate-700 hover:bg-slate-800 text-slate-300'}`}
              >
                Batal Edit
              </button>
            )}
          </div>

          {lastSavedItem && !editingItem && (
            <div className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-emerald-950/40 border-emerald-500/35 text-emerald-200'}`}>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-black">
                    Tamu berhasil tercatat: {lastSavedItem.namaTamu} ({lastSavedItem.kodeKunjungan})
                  </div>
                  <div className="opacity-80 mt-0.5">
                    Bertemu {lastSavedItem.bertamuDengan} pukul {lastSavedItem.jamMasuk}. Anda dapat mengunduh kartu kunjungan tamu.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadKartu(lastSavedItem)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Kartu Tamu PDF
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('daftar_tamu')}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${isLight ? 'border-emerald-300 text-emerald-800' : 'border-emerald-500/40 text-emerald-200'}`}
                >
                  Lihat Daftar
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left fields */}
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Kode Kunjungan
                  </label>
                  <input
                    type="text"
                    value={form.kodeKunjungan}
                    onChange={(e) => setForm({ ...form, kodeKunjungan: e.target.value })}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-mono font-bold outline-none ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Tanggal Kunjungan
                  </label>
                  <input
                    type="date"
                    value={form.tanggal}
                    onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Jam Masuk
                    </label>
                    <input
                      type="time"
                      value={form.jamMasuk}
                      onChange={(e) => setForm({ ...form, jamMasuk: e.target.value })}
                      className={`w-full px-2.5 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Jam Keluar
                    </label>
                    <input
                      type="time"
                      value={form.jamKeluar}
                      onChange={(e) => setForm({ ...form, jamKeluar: e.target.value })}
                      className={`w-full px-2.5 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Nama Lengkap Tamu *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.namaTamu}
                    onChange={(e) => setForm({ ...form, namaTamu: e.target.value })}
                    placeholder="Contoh: Bpk. Ahmad Fauzi"
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Instansi / Asal / Wali Kelas
                  </label>
                  <input
                    type="text"
                    value={form.instansiAsal}
                    onChange={(e) => setForm({ ...form, instansiAsal: e.target.value })}
                    placeholder="Contoh: Wali dari Rafi (VII-A) / Dinas Pendidikan"
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Kategori Tamu
                  </label>
                  <select
                    value={form.kategoriTamu}
                    onChange={(e) => setForm({ ...form, kategoriTamu: e.target.value as KategoriTamu })}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                  >
                    {KATEGORI_TAMU_LIST.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    No. HP / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={form.noHp}
                    onChange={(e) => setForm({ ...form, noHp: e.target.value })}
                    placeholder="0812xxxxxxxx"
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Rombongan
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={form.jumlahRombongan}
                      onChange={(e) => setForm({ ...form, jumlahRombongan: Math.max(1, Number(e.target.value) || 1) })}
                      className={`w-full px-2.5 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      No. Kartu
                    </label>
                    <input
                      type="text"
                      value={form.noKartuTamu}
                      onChange={(e) => setForm({ ...form, noKartuTamu: e.target.value })}
                      placeholder="V-01"
                      className={`w-full px-2.5 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Bertemu Dengan (Tujuan) *
                  </label>
                  <input
                    type="text"
                    required
                    list="buku-tamu-host-list"
                    value={form.bertamuDengan}
                    onChange={(e) => setForm({ ...form, bertamuDengan: e.target.value })}
                    placeholder="Pilih atau ketik nama guru/staf/unit"
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                  />
                  <datalist id="buku-tamu-host-list">
                    {hostSuggestions.map((h) => (
                      <option key={h} value={h} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Status Kunjungan
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as StatusKunjunganTamu })}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold outline-none ${inputCls}`}
                  >
                    {STATUS_TAMU_LIST.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                  Keperluan Kunjungan *
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.keperluan}
                  onChange={(e) => setForm({ ...form, keperluan: e.target.value })}
                  placeholder="Contoh: Konsultasi perkembangan belajar siswa, penyerahan surat dinas, pengiriman barang..."
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none resize-none ${inputCls}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Alamat (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.alamat}
                    onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                    placeholder="Alamat domisili / kantor"
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Catatan Petugas (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.catatanPetugas}
                    onChange={(e) => setForm({ ...form, catatanPetugas: e.target.value })}
                    placeholder="Catatan keamanan / tindak lanjut"
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold outline-none ${inputCls}`}
                  />
                </div>
              </div>
            </div>

            {/* Right column: Photo & Signature */}
            <div className="lg:col-span-4 space-y-4">
              {/* Foto Tamu */}
              <div className={`rounded-2xl p-4 border space-y-3 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Foto Tamu (Opsional)
                  </label>
                  {form.fotoTamuDataUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, fotoTamuDataUrl: '' }))}
                      className="text-[10px] font-bold text-rose-400 hover:underline cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                {form.fotoTamuDataUrl ? (
                  <img
                    src={form.fotoTamuDataUrl}
                    alt="Pratinjau foto tamu"
                    className="w-full h-36 object-cover rounded-xl border border-slate-700/40"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={isCompressingPhoto}
                    className={`w-full h-32 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                      isLight
                        ? 'border-slate-300 text-slate-500 hover:border-teal-500 hover:text-teal-700'
                        : 'border-slate-700 text-slate-400 hover:border-teal-400 hover:text-teal-300'
                    }`}
                  >
                    {isCompressingPhoto ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Mengompres foto...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-6 h-6" />
                        <span>Ambil / Unggah Foto</span>
                        <span className="text-[10px] font-normal opacity-75">Otomatis dikompres ringan</span>
                      </>
                    )}
                  </button>
                )}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              {/* Tanda Tangan Digital */}
              <div className={`rounded-2xl p-4 border space-y-2.5 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Tanda Tangan Tamu (Opsional)
                  </label>
                  <button
                    type="button"
                    onClick={handleClearSignature}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Bersihkan
                  </button>
                </div>
                <canvas
                  ref={canvasRef}
                  width={360}
                  height={160}
                  onPointerDown={handleSigPointerDown}
                  onPointerMove={handleSigPointerMove}
                  onPointerUp={handleSigPointerUp}
                  onPointerLeave={handleSigPointerUp}
                  className="w-full h-36 rounded-xl border border-slate-300 bg-white touch-none cursor-crosshair"
                />
                <p className="text-[10px] text-slate-400">
                  Tanda tangani menggunakan mouse atau jari di layar sentuh.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-700/30">
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setActiveSubTab('daftar_tamu');
              }}
              className={`px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${isLight ? 'border-slate-300 hover:bg-slate-100 text-slate-700' : 'border-slate-700 hover:bg-slate-800 text-slate-300'}`}
            >
              Kembali
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white text-xs font-black inline-flex items-center gap-2 shadow-lg shadow-teal-600/20 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
              {editingItem ? 'Simpan Perubahan' : 'Simpan Check-in Tamu'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: KUNJUNGAN AKTIF (MEJA RESEPSIONIS) */}
      {activeSubTab === 'kunjungan_aktif' && (
        <div className={`${cardCls} rounded-3xl p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className={`text-base font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Tamu yang Sedang Berada di Lingkungan Sekolah ({activeVisitors.length})
              </h3>
              <p className="text-xs text-slate-400">
                Tekan tombol <strong>Check-out</strong> saat tamu selesai berkunjung dan mengembalikan kartu tamu.
              </p>
            </div>
          </div>

          {activeVisitors.length === 0 ? (
            <div className={`rounded-2xl border border-dashed py-12 text-center ${isLight ? 'bg-slate-50 border-slate-300' : 'bg-slate-950/50 border-slate-800'}`}>
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400/80 mb-2" />
              <div className={`text-sm font-black ${isLight ? 'text-slate-800' : 'text-white'}`}>
                Tidak Ada Tamu Aktif Saat Ini
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Seluruh tamu yang tercatat sudah menyelesaikan kunjungan (check-out).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeVisitors.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                    isLight ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-950/70 border-amber-500/30'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.fotoTamuDataUrl ? (
                          <img src={item.fotoTamuDataUrl} alt={item.namaTamu} className="w-10 h-10 rounded-xl object-cover shrink-0 border border-amber-400/40" />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center font-black text-xs shrink-0">
                            {item.namaTamu.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className={`font-black text-sm truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                            {item.namaTamu}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{item.instansiAsal}</div>
                        </div>
                      </div>
                      {item.noKartuTamu && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-black shrink-0">
                          #{item.noKartuTamu}
                        </span>
                      )}
                    </div>

                    <div className="text-xs space-y-1 pt-1">
                      <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        Masuk {item.jamMasuk} ({computeElapsedLabel(item.tanggal, item.jamMasuk)})
                      </div>
                      <div>
                        <span className="text-slate-400">Bertemu:</span>{' '}
                        <strong className={isLight ? 'text-slate-800' : 'text-slate-200'}>{item.bertamuDengan}</strong>
                      </div>
                      <div className="text-slate-400 line-clamp-2">{item.keperluan}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-amber-500/20">
                    <button
                      type="button"
                      onClick={() => handleCheckout(item)}
                      className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Check-out Tamu
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailTarget(item)}
                      className={`p-2 rounded-xl border cursor-pointer ${isLight ? 'border-slate-300 text-slate-700' : 'border-slate-700 text-slate-300 hover:bg-slate-800'}`}
                      title="Detail"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: STATISTIK & REKAP */}
      {activeSubTab === 'statistik' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Distribusi Kategori */}
          <div className={`${cardCls} rounded-3xl p-5 space-y-4`}>
            <h3 className={`text-sm font-black uppercase tracking-wide ${isLight ? 'text-slate-800' : 'text-white'}`}>
              Distribusi Kategori Tamu
            </h3>
            <div className="space-y-3">
              {KATEGORI_TAMU_LIST.map((kat) => {
                const count = stats.byCategory[kat] || 0;
                const pct = tamuList.length > 0 ? Math.round((count / tamuList.length) * 100) : 0;
                return (
                  <div key={kat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{kat}</span>
                      <span className="font-black text-teal-400">{count} ({pct}%)</span>
                    </div>
                    <div className={`w-full h-2.5 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-teal-500 to-sky-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-5">
            {/* Tren Bulanan */}
            <div className={`${cardCls} rounded-3xl p-5 space-y-4`}>
              <h3 className={`text-sm font-black uppercase tracking-wide ${isLight ? 'text-slate-800' : 'text-white'}`}>
                Tren Kunjungan 6 Bulan Terakhir
              </h3>
              {stats.recentMonths.length === 0 ? (
                <p className="text-xs text-slate-400 italic">Belum ada data kunjungan tercatat.</p>
              ) : (
                <div className="flex items-end gap-3 h-40 pt-4">
                  {stats.recentMonths.map((m) => {
                    const maxVal = Math.max(...stats.recentMonths.map((x) => x.count), 1);
                    const hPct = Math.max(8, Math.round((m.count / maxVal) * 100));
                    return (
                      <div key={m.ym} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="text-[10px] font-black text-teal-400">{m.count}</span>
                        <div className="w-full flex items-end justify-center flex-1">
                          <div
                            className="w-full max-w-[42px] rounded-t-xl bg-gradient-to-t from-teal-600 to-sky-400"
                            style={{ height: `${hPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-slate-400">{m.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pihak Paling Sering Dikunjungi */}
            <div className={`${cardCls} rounded-3xl p-5 space-y-3`}>
              <h3 className={`text-sm font-black uppercase tracking-wide ${isLight ? 'text-slate-800' : 'text-white'}`}>
                Tujuan / Unit Paling Sering Dikunjungi
              </h3>
              {stats.topHosts.length === 0 ? (
                <p className="text-xs text-slate-400 italic">Belum ada data kunjungan tercatat.</p>
              ) : (
                <div className="divide-y divide-slate-700/30">
                  {stats.topHosts.map(([host, count], i) => (
                    <div key={host} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-md bg-teal-500/15 text-teal-400 font-black text-[10px] flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <span className="font-semibold truncate">{host}</span>
                      </div>
                      <span className="font-black text-slate-300 shrink-0">{count}x</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETAIL & KARTU TAMU */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'}`}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/40 bg-slate-950/60 text-white">
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-teal-400">
                  Detail Kunjungan • {detailTarget.kodeKunjungan}
                </div>
                <h4 className="text-sm font-black mt-0.5">{detailTarget.namaTamu}</h4>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="flex items-start gap-4">
                {detailTarget.fotoTamuDataUrl ? (
                  <img
                    src={detailTarget.fotoTamuDataUrl}
                    alt={detailTarget.namaTamu}
                    className="w-20 h-24 rounded-2xl object-cover border border-slate-600/40 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-teal-500/15 text-teal-400 border border-teal-500/30 flex items-center justify-center text-lg font-black shrink-0">
                    {detailTarget.namaTamu.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="space-y-1.5 min-w-0 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${statusBadgeCls(detailTarget.status)}`}>
                      {detailTarget.status}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${categoryBadgeCls(detailTarget.kategoriTamu)}`}>
                      {detailTarget.kategoriTamu}
                    </span>
                  </div>
                  <div className="font-bold">{detailTarget.instansiAsal}</div>
                  {detailTarget.noHp && <div className="text-slate-400">Telp/WA: {detailTarget.noHp}</div>}
                  {detailTarget.noKartuTamu && <div className="text-slate-400">No. Kartu Tamu: #{detailTarget.noKartuTamu}</div>}
                </div>
              </div>

              <div className={`grid grid-cols-2 gap-3 rounded-2xl p-3.5 text-xs border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Tanggal</div>
                  <div className="font-bold mt-0.5">{formatDateId(detailTarget.tanggal)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Jam Masuk / Keluar</div>
                  <div className="font-bold mt-0.5">{detailTarget.jamMasuk} / {detailTarget.jamKeluar || 'Belum keluar'}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Bertemu Dengan</div>
                  <div className="font-bold mt-0.5">{detailTarget.bertamuDengan}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Rombongan</div>
                  <div className="font-bold mt-0.5">{detailTarget.jumlahRombongan || 1} orang</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[10px] uppercase font-bold text-slate-400">Keperluan</div>
                  <div className="font-semibold mt-0.5">{detailTarget.keperluan}</div>
                </div>
                {detailTarget.alamat && (
                  <div className="col-span-2">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Alamat</div>
                    <div className="font-semibold mt-0.5">{detailTarget.alamat}</div>
                  </div>
                )}
                {detailTarget.catatanPetugas && (
                  <div className="col-span-2">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Catatan Petugas</div>
                    <div className="font-semibold mt-0.5">{detailTarget.catatanPetugas}</div>
                  </div>
                )}
                <div className="col-span-2 text-[11px] text-slate-400">
                  Dicatat oleh: <strong>{detailTarget.dicatatOleh}</strong>
                </div>
              </div>

              {detailTarget.tandaTanganDataUrl && (
                <div className="space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Tanda Tangan Tamu</div>
                  <div className="bg-white rounded-xl border border-slate-300 p-2 inline-block">
                    <img src={detailTarget.tandaTanganDataUrl} alt="Tanda tangan tamu" className="h-20 object-contain" />
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-700/30 flex flex-wrap items-center justify-between gap-2">
              {detailTarget.status === 'Sedang Berkunjung' ? (
                <button
                  type="button"
                  onClick={() => handleCheckout(detailTarget)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Check-out
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadKartu(detailTarget)}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Kartu Tamu PDF
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${isLight ? 'border-slate-300 text-slate-700' : 'border-slate-700 text-slate-300 hover:bg-slate-800'}`}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-3xl border shadow-2xl p-5 space-y-4 ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'}`}>
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-black">Hapus Catatan Kunjungan?</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Data kunjungan <strong>{deleteTarget.namaTamu}</strong> ({deleteTarget.kodeKunjungan}) akan dihapus permanen.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${isLight ? 'border-slate-300 text-slate-700' : 'border-slate-700 text-slate-300 hover:bg-slate-800'}`}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LINK & QR BUKU TAMU TANPA LOGIN (VERCEL) */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto ${isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-slate-900 border-slate-700 text-slate-100'}`}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/40 bg-slate-950/60 text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black">Link Publik Buku Tamu (Vercel)</h4>
                  <p className="text-[11px] text-slate-400">Tanpa login — bagikan link atau tempel QR di pos satpam</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-center">
              <div className="inline-flex items-center justify-center bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
                <div ref={qrContainerRef} />
              </div>

              <div className="text-left space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                    Link Publik Buku Tamu (Vercel)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowDomainEditor((prev) => !prev)}
                    className="text-[10px] font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    {showDomainEditor ? 'Sembunyikan' : 'Ubah Domain'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`flex-1 min-w-0 px-3 py-2.5 rounded-xl text-[11px] font-mono truncate border flex items-center gap-1.5 ${inputCls}`}>
                    <Link2 className="w-3.5 h-3.5 shrink-0 text-teal-400" />
                    <span className="truncate">{publicBukuTamuUrl}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(publicBukuTamuUrl).catch(() => {});
                      setCopiedLink(true);
                      showToast('Link publik Vercel berhasil disalin!');
                      setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLink ? 'Disalin' : 'Salin'}
                  </button>
                </div>

                {showDomainEditor && (
                  <div className={`mt-2 p-3 rounded-xl border space-y-2 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/60 border-slate-800'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-slate-400">Domain Utama Vercel</span>
                      <button
                        type="button"
                        onClick={() => {
                          handleSavePublicBaseUrl(VERCEL_APP_URL);
                          showToast('Domain dikembalikan ke default Vercel.');
                        }}
                        className="text-[10px] font-bold text-teal-400 hover:text-teal-300 cursor-pointer"
                      >
                        Reset Default
                      </button>
                    </div>
                    <input
                      type="text"
                      value={publicBaseUrl}
                      onChange={(e) => handleSavePublicBaseUrl(e.target.value)}
                      placeholder={VERCEL_APP_URL}
                      className={`w-full px-3 py-2 rounded-lg border text-[11px] font-mono ${inputCls}`}
                    />
                    <p className="text-[10px] text-slate-400">
                      Jalur <span className="font-mono">/buku-tamu</span> otomatis ditambahkan di belakang domain.
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={publicBukuTamuUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                    isLight
                      ? 'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100'
                      : 'border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Link
                </a>
                <button
                  type="button"
                  onClick={handleCopyWaMessage}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    isLight
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                  }`}
                >
                  {copiedWa ? <Check className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5" />}
                  {copiedWa ? 'Tersalin' : 'Salin Pesan WA'}
                </button>
              </div>

              <p className={`text-[10.5px] leading-relaxed text-left px-3 py-2 rounded-xl border ${
                isLight
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-amber-500/10 border-amber-500/25 text-amber-200'
              }`}>
                Pastikan pembaruan aplikasi terbaru sudah di-deploy ke Vercel agar alamat <span className="font-mono font-bold">/buku-tamu</span> aktif saat diakses tamu.
              </p>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  disabled={isExportingPoster}
                  onClick={async () => {
                    setIsExportingPoster(true);
                    try {
                      const fn = await downloadPosterQrBukuTamuPdf(publicBukuTamuUrl, schoolSettings);
                      showToast(`Poster QR berhasil diunduh: ${fn}`);
                    } catch {
                      showToast('Gagal membuat poster QR PDF.', 'error');
                    } finally {
                      setIsExportingPoster(false);
                    }
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isExportingPoster ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  Unduh Poster QR (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setShowQrModal(false)}
                  className={`py-2.5 px-4 rounded-xl border text-xs font-bold cursor-pointer ${isLight ? 'border-slate-300 text-slate-700' : 'border-slate-700 text-slate-300 hover:bg-slate-800'}`}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-2xl text-xs font-bold max-w-sm ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/95 border-rose-500/40 text-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="leading-snug break-words">{toast.message}</span>
        </div>
      )}
    </div>
  );
};
