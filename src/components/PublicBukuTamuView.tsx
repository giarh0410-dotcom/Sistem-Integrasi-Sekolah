import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  BookUser,
  UserPlus,
  LogOut,
  CheckCircle2,
  Clock,
  Camera,
  RotateCcw,
  Download,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Search,
  Building2,
  Calendar,
  UserCheck,
  Copy,
  Check,
  ShieldCheck
} from 'lucide-react';
import type {
  BukuTamuItem,
  KategoriTamu,
  SchoolSettings,
  Guru,
  Staf
} from '../types/school';
import { dbFetchCollection, dbSaveItem } from '../lib/firebaseSync';
import { compressImageFile } from '../utils/imageCompressor';
import { downloadKartuTamuPdf } from '../lib/bukuTamuPdf';

interface PublicBukuTamuViewProps {
  schoolSettings: SchoolSettings;
  guruList?: Guru[];
  stafList?: Staf[];
  initialTamuList?: BukuTamuItem[];
  onSavedTamu?: (item: BukuTamuItem) => void;
  onSyncRemoteData?: (data: {
    settings?: SchoolSettings;
    guru?: Guru[];
    staf?: Staf[];
    tamu?: BukuTamuItem[];
  }) => void;
  onBackToLogin: () => void;
}

type PublicTab = 'checkin' | 'checkout';

const KATEGORI_TAMU_LIST: KategoriTamu[] = [
  'Wali Murid / Orang Tua',
  'Tamu Dinas / Pengawas',
  'Tamu Umum / Masyarakat',
  'Vendor / Rekanan',
  'Alumni',
  'Jurnalis / Media',
  'Lainnya'
];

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
    month: 'long',
    year: 'numeric'
  });
}

function normalizePhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('62')) return `0${digits.slice(2)}`;
  return digits;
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

export const PublicBukuTamuView: React.FC<PublicBukuTamuViewProps> = ({
  schoolSettings,
  guruList = [],
  stafList = [],
  initialTamuList = [],
  onSavedTamu,
  onSyncRemoteData,
  onBackToLogin
}) => {
  const [activeTab, setActiveTab] = useState<PublicTab>('checkin');
  const [localSettings, setLocalSettings] = useState<SchoolSettings>(schoolSettings);
  const [localGuru, setLocalGuru] = useState<Guru[]>(guruList);
  const [localStaf, setLocalStaf] = useState<Staf[]>(stafList);
  const [localTamuList, setLocalTamuList] = useState<BukuTamuItem[]>(initialTamuList);
  const [loadingRemote, setLoadingRemote] = useState(false);

  // Live clock display
  const [nowClock, setNowClock] = useState(() => getLocalTimeStr());
  useEffect(() => {
    const t = setInterval(() => setNowClock(getLocalTimeStr()), 30_000);
    return () => clearInterval(t);
  }, []);

  // Load freshest school identity, hosts, and guestbook records from Firestore
  useEffect(() => {
    let cancelled = false;
    const loadRemote = async () => {
      setLoadingRemote(true);
      try {
        const [settingsRes, guruRes, stafRes, tamuRes] = await Promise.all([
          dbFetchCollection<SchoolSettings>('edu_schoolSettings', true).catch(() => [] as SchoolSettings[]),
          dbFetchCollection<Guru>('edu_guruList', true).catch(() => [] as Guru[]),
          dbFetchCollection<Staf>('edu_stafList', true).catch(() => [] as Staf[]),
          dbFetchCollection<BukuTamuItem>('edu_bukuTamuList', true).catch(() => [] as BukuTamuItem[])
        ]);
        if (cancelled) return;
        const foundSetting = settingsRes.find((s) => s.namaSekolah) || settingsRes[0];
        if (foundSetting) setLocalSettings((prev) => ({ ...prev, ...foundSetting }));
        if (guruRes.length > 0) setLocalGuru(guruRes);
        if (stafRes.length > 0) setLocalStaf(stafRes);
        if (tamuRes.length > 0) setLocalTamuList(tamuRes);
        onSyncRemoteData?.({
          settings: foundSetting,
          guru: guruRes.length > 0 ? guruRes : undefined,
          staf: stafRes.length > 0 ? stafRes : undefined,
          tamu: tamuRes.length > 0 ? tamuRes : undefined
        });
      } finally {
        if (!cancelled) setLoadingRemote(false);
      }
    };
    void loadRemote();
    return () => {
      cancelled = true;
    };
  }, []);

  const createEmptyForm = () => ({
    namaTamu: '',
    instansiAsal: '',
    kategoriTamu: 'Wali Murid / Orang Tua' as KategoriTamu,
    noHp: '',
    alamat: '',
    bertamuDengan: '',
    keperluan: '',
    jumlahRombongan: 1,
    noKartuTamu: '',
    fotoTamuDataUrl: '',
    tandaTanganDataUrl: ''
  });

  const [form, setForm] = useState(createEmptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<BukuTamuItem | null>(null);
  const [copiedKode, setCopiedKode] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4500);
  };
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Signature canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasDrawnSigRef = useRef(false);

  const initCanvasSurface = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  useEffect(() => {
    if (activeTab === 'checkin' && !submittedRecord) {
      initCanvasSurface();
    }
  }, [activeTab, submittedRecord]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height)
    };
  };

  const handleSigDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    isDrawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleSigMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    hasDrawnSigRef.current = true;
  };

  const handleSigUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (canvasRef.current && hasDrawnSigRef.current) {
      setForm((prev) => ({
        ...prev,
        tandaTanganDataUrl: canvasRef.current!.toDataURL('image/png')
      }));
    }
  };

  const handleClearSig = () => {
    initCanvasSurface();
    hasDrawnSigRef.current = false;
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
      showToast(`Foto berhasil diambil (${compressed.formattedCompressed}).`);
    } catch {
      showToast('Gagal memproses foto. Silakan coba lagi.', 'error');
    } finally {
      setIsCompressingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const hostSuggestions = useMemo(() => {
    const set = new Set<string>();
    if (localSettings?.kepalaSekolah) set.add(`Kepala Sekolah (${localSettings.kepalaSekolah})`);
    else set.add('Kepala Sekolah');
    set.add('Wakil Kepala Sekolah');
    set.add('Tata Usaha (TU)');
    set.add('Bimbingan Konseling (BK)');
    set.add('Bagian Keuangan / Bendahara');
    set.add('Perpustakaan');
    set.add('Panitia PPDB / Humas');
    localGuru.forEach((g) => {
      if (g.nama) set.add(g.nama);
    });
    localStaf.forEach((s) => {
      if (s.nama) set.add(`${s.nama}${s.bagian ? ` (${s.bagian})` : ''}`);
    });
    return Array.from(set);
  }, [localSettings?.kepalaSekolah, localGuru, localStaf]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaTamu.trim()) {
      showToast('Mohon isi Nama Lengkap Anda.', 'error');
      return;
    }
    if (!form.noHp.trim()) {
      showToast('Mohon isi Nomor HP / WhatsApp Anda.', 'error');
      return;
    }
    if (!form.bertamuDengan.trim()) {
      showToast('Mohon pilih atau ketik siapa yang ingin ditemui.', 'error');
      return;
    }
    if (!form.keperluan.trim()) {
      showToast('Mohon jelaskan keperluan kunjungan Anda.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const now = new Date();
      const nowIso = now.toISOString();
      let sigUrl = form.tandaTanganDataUrl;
      if (!sigUrl && hasDrawnSigRef.current && canvasRef.current) {
        sigUrl = canvasRef.current.toDataURL('image/png');
      }

      const record: BukuTamuItem = {
        id: `bt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        kodeKunjungan: generateKodeKunjungan(localTamuList),
        namaTamu: form.namaTamu.trim(),
        instansiAsal: form.instansiAsal.trim() || 'Pribadi / Umum',
        kategoriTamu: form.kategoriTamu,
        noHp: form.noHp.trim(),
        alamat: form.alamat.trim() || undefined,
        bertamuDengan: form.bertamuDengan.trim(),
        keperluan: form.keperluan.trim(),
        tanggal: getLocalDateStr(now),
        jamMasuk: getLocalTimeStr(now),
        jumlahRombongan: Math.max(1, Math.min(200, Number(form.jumlahRombongan) || 1)),
        noKartuTamu: form.noKartuTamu.trim() || undefined,
        status: 'Sedang Berkunjung',
        tandaTanganDataUrl: sigUrl || undefined,
        fotoTamuDataUrl: form.fotoTamuDataUrl || undefined,
        dicatatOleh: 'Check-in Mandiri (Tamu)',
        createdAt: nowIso,
        updatedAt: nowIso
      };

      const cleanRecord = JSON.parse(JSON.stringify(record)) as BukuTamuItem;
      await dbSaveItem('edu_bukuTamuList', cleanRecord);
      setLocalTamuList((prev) => [cleanRecord, ...prev]);
      onSavedTamu?.(cleanRecord);
      setSubmittedRecord(cleanRecord);
      showToast(`Check-in berhasil! Kode kunjungan Anda: ${cleanRecord.kodeKunjungan}`);
    } catch (err) {
      console.error('Gagal menyimpan check-in mandiri:', err);
      showToast('Gagal mengirim data kunjungan. Periksa koneksi internet Anda dan coba lagi.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetForNewGuest = () => {
    setSubmittedRecord(null);
    setForm(createEmptyForm());
    hasDrawnSigRef.current = false;
  };

  const handleCopyKode = (kode: string) => {
    navigator.clipboard?.writeText(kode).catch(() => {});
    setCopiedKode(true);
    setTimeout(() => setCopiedKode(false), 1800);
  };

  const handleDownloadKartu = async (item: BukuTamuItem) => {
    try {
      const fileName = await downloadKartuTamuPdf(item, localSettings);
      showToast(`Kartu kunjungan diunduh: ${fileName}`);
    } catch {
      showToast('Gagal mengunduh kartu kunjungan PDF.', 'error');
    }
  };

  // Self Check-out (lookup by exact Kode Kunjungan or normalized No. HP)
  const [checkoutQuery, setCheckoutQuery] = useState('');
  const [searchingCheckout, setSearchingCheckout] = useState(false);
  const [checkoutSearched, setCheckoutSearched] = useState(false);
  const [matchedVisits, setMatchedVisits] = useState<BukuTamuItem[]>([]);
  const [processingCheckoutId, setProcessingCheckoutId] = useState<string | null>(null);

  const handleSearchCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = checkoutQuery.trim();
    if (!raw) {
      showToast('Masukkan Kode Kunjungan atau Nomor HP Anda.', 'error');
      return;
    }
    const qUpper = raw.toUpperCase();
    const qPhone = normalizePhone(raw);

    if (!qUpper.startsWith('BT-') && qPhone.length < 8) {
      showToast('Masukkan Kode Kunjungan lengkap (mis. BT-202612-001) atau minimal 8 digit Nomor HP.', 'error');
      return;
    }

    setSearchingCheckout(true);
    setCheckoutSearched(false);
    try {
      const latest = await dbFetchCollection<BukuTamuItem>('edu_bukuTamuList', true).catch(() => localTamuList);
      setLocalTamuList(latest);
      const matches = latest.filter((item) => {
        if (item.status !== 'Sedang Berkunjung') return false;
        if (item.kodeKunjungan.toUpperCase() === qUpper) return true;
        if (qPhone.length >= 8 && normalizePhone(item.noHp) === qPhone) return true;
        return false;
      });
      setMatchedVisits(matches);
      setCheckoutSearched(true);
    } finally {
      setSearchingCheckout(false);
    }
  };

  const handleSelfCheckout = async (item: BukuTamuItem) => {
    setProcessingCheckoutId(item.id);
    try {
      const updated: BukuTamuItem = {
        ...item,
        status: 'Selesai',
        jamKeluar: getLocalTimeStr(),
        updatedAt: new Date().toISOString()
      };
      await dbSaveItem('edu_bukuTamuList', updated);
      setLocalTamuList((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setMatchedVisits((prev) => prev.filter((x) => x.id !== updated.id));
      onSavedTamu?.(updated);
      showToast(`Terima kasih ${item.namaTamu}, check-out pukul ${updated.jamKeluar} berhasil dicatat!`);
    } catch {
      showToast('Gagal mencatat check-out. Silakan coba lagi.', 'error');
    } finally {
      setProcessingCheckoutId(null);
    }
  };

  const schoolName = localSettings?.namaSekolah || 'Portal Sekolah';
  const todayStr = getLocalDateStr();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#050b18] via-[#09152b] to-[#040812] text-slate-100 antialiased relative overflow-x-hidden">
      {/* Ambient Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-20 left-[12%] w-[420px] h-[420px] rounded-full bg-teal-500/15 blur-[120px]" />
        <div className="absolute bottom-0 right-[10%] w-[460px] h-[380px] rounded-full bg-sky-500/15 blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToLogin}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-200 text-xs font-bold transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Login Staff / Admin
          </button>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-bold">
            <Calendar className="w-3.5 h-3.5" />
            <span>{formatDateId(todayStr)}</span>
            <span className="opacity-50">•</span>
            <Clock className="w-3.5 h-3.5" />
            <span className="tabular-nums">{nowClock}</span>
          </div>
        </div>

        {/* School Welcome Header Card */}
        <div className="rounded-3xl bg-slate-900/80 backdrop-blur-xl border border-white/15 shadow-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/25 p-2 flex items-center justify-center shrink-0">
              {localSettings?.logoUrl ? (
                <img
                  src={localSettings.logoUrl}
                  alt={schoolName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <BookUser className="w-8 h-8 text-teal-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-teal-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                Buku Tamu Digital • Akses Publik
              </div>
              <h1 className="text-lg sm:text-xl font-black text-white tracking-tight mt-0.5 leading-snug">
                {schoolName}
              </h1>
              <p className="text-xs text-slate-300/90 mt-0.5">
                Selamat datang! Silakan isi formulir kunjungan di bawah ini tanpa perlu login.
              </p>
            </div>
          </div>

          {loadingRemote && (
            <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
              Memuat data sekolah...
            </div>
          )}
        </div>

        {/* Switcher Tabs: Check-in / Check-out */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('checkin')}
            className={`py-3 px-4 rounded-2xl border text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'checkin'
                ? 'bg-teal-600 text-white border-teal-400/60 shadow-lg shadow-teal-600/25'
                : 'bg-slate-900/70 hover:bg-slate-800/80 text-slate-300 border-slate-700/80'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Isi Buku Tamu (Check-in)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('checkout')}
            className={`py-3 px-4 rounded-2xl border text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'checkout'
                ? 'bg-emerald-600 text-white border-emerald-400/60 shadow-lg shadow-emerald-600/25'
                : 'bg-slate-900/70 hover:bg-slate-800/80 text-slate-300 border-slate-700/80'
            }`}
          >
            <LogOut className="w-4 h-4" />
            Check-out Mandiri
          </button>
        </div>

        {/* TAB: CHECK-IN */}
        {activeTab === 'checkin' && (
          <div className="rounded-3xl bg-slate-900/80 backdrop-blur-xl border border-white/15 shadow-2xl p-5 sm:p-6">
            {submittedRecord ? (
              <div className="text-center py-6 space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl font-black text-white">
                    Terima Kasih, {submittedRecord.namaTamu}!
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
                    Kunjungan Anda telah tercatat. Simpan <strong>Kode Kunjungan</strong> di bawah ini untuk check-out saat meninggalkan sekolah.
                  </p>
                </div>

                <div className="max-w-md mx-auto rounded-2xl bg-slate-950/80 border border-teal-500/35 p-5 space-y-3 text-left">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-teal-400">
                        Kode Kunjungan Anda
                      </div>
                      <div className="text-2xl font-mono font-black text-white tracking-wider mt-0.5">
                        {submittedRecord.kodeKunjungan}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyKode(submittedRecord.kodeKunjungan)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      {copiedKode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKode ? 'Disalin' : 'Salin'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400">Tanggal</div>
                      <div className="font-bold text-slate-100 mt-0.5">{formatDateId(submittedRecord.tanggal)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400">Jam Masuk</div>
                      <div className="font-bold text-slate-100 mt-0.5">{submittedRecord.jamMasuk}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Bertemu Dengan</div>
                      <div className="font-bold text-slate-100 mt-0.5">{submittedRecord.bertamuDengan}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[10px] uppercase font-bold text-slate-400">Keperluan</div>
                      <div className="font-semibold text-slate-200 mt-0.5">{submittedRecord.keperluan}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadKartu(submittedRecord)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-black shadow-lg shadow-sky-600/25 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Kartu Kunjungan PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleResetForNewGuest}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-black shadow-lg shadow-teal-600/25 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    Check-in Tamu Lainnya
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left Form Fields */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                          Nama Lengkap *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.namaTamu}
                          onChange={(e) => setForm({ ...form, namaTamu: e.target.value })}
                          placeholder="Contoh: Bpk. Ahmad Fauzi"
                          className="w-full px-3.5 py-3 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/25 text-sm font-semibold text-white placeholder:text-slate-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                          No. HP / WhatsApp *
                        </label>
                        <input
                          type="tel"
                          required
                          value={form.noHp}
                          onChange={(e) => setForm({ ...form, noHp: e.target.value })}
                          placeholder="0812xxxxxxxx"
                          className="w-full px-3.5 py-3 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/25 text-sm font-semibold text-white placeholder:text-slate-500 outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                          Kategori Tamu
                        </label>
                        <select
                          value={form.kategoriTamu}
                          onChange={(e) => setForm({ ...form, kategoriTamu: e.target.value as KategoriTamu })}
                          className="w-full px-3.5 py-3 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/25 text-sm font-semibold text-white outline-none"
                        >
                          {KATEGORI_TAMU_LIST.map((k) => (
                            <option key={k} value={k}>{k}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                          Instansi / Asal / Orang Tua dari
                        </label>
                        <input
                          type="text"
                          value={form.instansiAsal}
                          onChange={(e) => setForm({ ...form, instansiAsal: e.target.value })}
                          placeholder="Mis. Wali Rafi VII-A / Dinas Pendidikan"
                          className="w-full px-3.5 py-3 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/25 text-sm font-semibold text-white placeholder:text-slate-500 outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="sm:col-span-2">
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                          Ingin Bertemu Dengan *
                        </label>
                        <input
                          type="text"
                          required
                          list="public-tamu-host-list"
                          value={form.bertamuDengan}
                          onChange={(e) => setForm({ ...form, bertamuDengan: e.target.value })}
                          placeholder="Pilih atau ketik nama guru/staf/unit"
                          className="w-full px-3.5 py-3 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/25 text-sm font-semibold text-white placeholder:text-slate-500 outline-none"
                        />
                        <datalist id="public-tamu-host-list">
                          {hostSuggestions.map((h) => (
                            <option key={h} value={h} />
                          ))}
                        </datalist>
                      </div>
                      <div>
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                          Jumlah Orang
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={form.jumlahRombongan}
                          onChange={(e) => setForm({ ...form, jumlahRombongan: Math.max(1, Number(e.target.value) || 1) })}
                          className="w-full px-3.5 py-3 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/25 text-sm font-semibold text-white outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                        Keperluan Kunjungan *
                      </label>
                      <textarea
                        required
                        rows={2}
                        value={form.keperluan}
                        onChange={(e) => setForm({ ...form, keperluan: e.target.value })}
                        placeholder="Jelaskan secara singkat maksud kunjungan Anda..."
                        className="w-full px-3.5 py-3 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 focus:ring-2 focus:ring-teal-500/25 text-sm font-semibold text-white placeholder:text-slate-500 outline-none resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                          Alamat (Opsional)
                        </label>
                        <input
                          type="text"
                          value={form.alamat}
                          onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                          placeholder="Alamat tempat tinggal / kantor"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 text-xs font-semibold text-white placeholder:text-slate-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-black uppercase tracking-wider text-slate-300 block mb-1.5">
                          No. Kartu Tamu (Jika Ada)
                        </label>
                        <input
                          type="text"
                          value={form.noKartuTamu}
                          onChange={(e) => setForm({ ...form, noKartuTamu: e.target.value })}
                          placeholder="Contoh: V-01"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/75 border border-slate-700 focus:border-teal-400 text-xs font-semibold text-white placeholder:text-slate-500 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Foto & Tanda Tangan */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-300">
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
                          alt="Foto tamu"
                          className="w-full h-36 object-cover rounded-xl border border-slate-700"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          disabled={isCompressingPhoto}
                          className="w-full h-32 rounded-xl border-2 border-dashed border-slate-700 hover:border-teal-400 text-slate-400 hover:text-teal-300 flex flex-col items-center justify-center gap-1.5 text-xs font-bold transition-all cursor-pointer"
                        >
                          {isCompressingPhoto ? (
                            <>
                              <Loader2 className="w-5 h-5 animate-spin" />
                              <span>Memproses foto...</span>
                            </>
                          ) : (
                            <>
                              <Camera className="w-6 h-6" />
                              <span>Ambil / Unggah Foto</span>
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

                    <div className="rounded-2xl bg-slate-950/70 border border-slate-800 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                          Tanda Tangan (Opsional)
                        </label>
                        <button
                          type="button"
                          onClick={handleClearSig}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Bersihkan
                        </button>
                      </div>
                      <canvas
                        ref={canvasRef}
                        width={360}
                        height={160}
                        onPointerDown={handleSigDown}
                        onPointerMove={handleSigMove}
                        onPointerUp={handleSigUp}
                        onPointerLeave={handleSigUp}
                        className="w-full h-36 rounded-xl border border-slate-300 bg-white touch-none cursor-crosshair"
                      />
                      <p className="text-[10px] text-slate-400">
                        Goreskan tanda tangan di kotak putih di atas.
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-teal-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 disabled:opacity-60 text-white text-sm font-black shadow-xl shadow-teal-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Menyimpan Kunjungan...
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" />
                      Kirim &amp; Check-in Sekarang
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB: CHECK-OUT MANDIRI */}
        {activeTab === 'checkout' && (
          <div className="rounded-3xl bg-slate-900/80 backdrop-blur-xl border border-white/15 shadow-2xl p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base font-black text-white">Check-out Mandiri</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Masukkan <strong>Kode Kunjungan</strong> (contoh: <span className="font-mono text-teal-300">BT-202612-001</span>) atau <strong>Nomor HP</strong> yang Anda gunakan saat check-in.
              </p>
            </div>

            <form onSubmit={handleSearchCheckout} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={checkoutQuery}
                  onChange={(e) => setCheckoutQuery(e.target.value)}
                  placeholder="Ketik Kode Kunjungan atau No. HP..."
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/25 text-sm font-semibold text-white placeholder:text-slate-500 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={searchingCheckout}
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                {searchingCheckout ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Cari Kunjungan
              </button>
            </form>

            {checkoutSearched && matchedVisits.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 py-10 px-4 text-center">
                <AlertCircle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-200">Data Kunjungan Aktif Tidak Ditemukan</div>
                <p className="text-xs text-slate-400 mt-1">
                  Pastikan kode kunjungan atau nomor HP sesuai saat check-in, atau mungkin Anda sudah check-out sebelumnya.
                </p>
              </div>
            )}

            {matchedVisits.length > 0 && (
              <div className="space-y-3">
                {matchedVisits.map((visit) => (
                  <div
                    key={visit.id}
                    className="rounded-2xl bg-slate-950/80 border border-emerald-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="font-mono text-[11px] font-bold text-teal-300">
                        {visit.kodeKunjungan} • Masuk {visit.jamMasuk}
                      </div>
                      <div className="text-sm font-black text-white">{visit.namaTamu}</div>
                      <div className="text-slate-400 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5" /> {visit.instansiAsal}
                      </div>
                      <div className="text-slate-300">
                        Bertemu: <strong>{visit.bertamuDengan}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={processingCheckoutId === visit.id}
                      onClick={() => handleSelfCheckout(visit)}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                      {processingCheckoutId === visit.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <LogOut className="w-4 h-4" />
                      )}
                      Konfirmasi Check-out
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-[11px] text-slate-500 pb-4">
          {schoolName} • Sistem Buku Tamu Digital
        </div>
      </div>

      {/* Toast */}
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
