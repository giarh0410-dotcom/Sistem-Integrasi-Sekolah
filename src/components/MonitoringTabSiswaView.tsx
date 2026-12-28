import React, { useEffect, useMemo, useState } from 'react';
import {
  TabletSmartphone,
  ShieldCheck,
  ShieldAlert,
  ShieldBan,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Search,
  Edit3,
  Trash2,
  Lock,
  Unlock,
  FileSpreadsheet,
  Printer,
  Copy,
  Check,
  Download,
  RefreshCw,
  Settings,
  AppWindow,
  Clock,
  X,
  Send,
  Info,
  KeyRound,
  UserCheck,
  Ban,
  Sparkles,
  FileJson,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Zap,
  SlidersHorizontal,
  QrCode,
  MessageSquare,
  ListChecks,
  CheckSquare
} from 'lucide-react';
import { BrowserQRCodeSvgWriter } from '@zxing/library';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import type {
  AplikasiPolicyTab,
  JenisPelanggaranTab,
  KategoriAplikasiTab,
  KebijakanAplikasiTab,
  LogPelanggaranTab,
  MonitoringTabSubTab,
  PengaturanPolicyTab,
  PerangkatTabSiswa,
  Role,
  SchoolSettings,
  Siswa,
  StatusKepatuhanTab,
  StatusMdmPerangkat,
  StatusPelanggaranTab,
  TingkatPelanggaranTab
} from '../types/school';
import { dbDeleteItem, dbSaveItem } from '../lib/firebaseSync';
import {
  DEFAULT_TAB_POLICY_SETTINGS,
  EXTRA_QUICK_APP_TEMPLATES,
  POLICY_PRESETS,
  RECOMMENDED_APP_POLICY_TEMPLATES,
  buildAndroidManagementPolicyJson,
  buildBatchQrCardsHtml,
  buildPaktaIntegritasHtml,
  buildPlainAppListText,
  buildQrPanduanHtml,
  buildTabletPortalUrl,
  buildViolationReportHtml,
  buildWhatsappGuideText,
  isValidBelajarIdEmail,
  normalizeDomain,
  printHtmlViaIframe,
  type AppPolicyTemplate,
  type PolicyPresetItem
} from '../lib/tabPolicyExport';
import { resolveActiveAccountDisplay } from '../lib/guruMapelFilter';
import type { Guru, Staf } from '../types/school';

const QrCodeBox: React.FC<{ value: string; size?: number; className?: string }> = ({
  value,
  size = 156,
  className = ''
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !value) return;
    try {
      const writer = new BrowserQRCodeSvgWriter();
      const svg = writer.write(value, size, size);
      svg.setAttribute('width', String(size));
      svg.setAttribute('height', String(size));
      svg.style.display = 'block';
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
      el.replaceChildren(svg);
    } catch {
      el.replaceChildren();
    }
  }, [value, size]);

  return (
    <div
      ref={containerRef}
      className={`inline-flex items-center justify-center bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm ${className}`}
      aria-label="Kode QR check-in tablet siswa"
    />
  );
};

const TABLET_CHECKLIST_STORAGE_KEY = 'sisma_tab_setup_checklist_v1';
const TABLET_SETUP_CHECKLIST_ITEMS = [
  'Keluarkan akun Gmail pribadi dari tablet (sisakan hanya akun @belajar.id)',
  'Di Google Admin: atur aplikasi agar siswa hanya bisa unduh dari daftar Whitelist',
  'Di tablet: buka Pengaturan → Keamanan → matikan Instal aplikasi tidak dikenal (APK)',
  'Minta siswa scan QR Check-in untuk memastikan status berubah menjadi Patuh'
];

interface MonitoringTabSiswaViewProps {
  devices: PerangkatTabSiswa[];
  setDevices: React.Dispatch<React.SetStateAction<PerangkatTabSiswa[]>>;
  appPolicies: AplikasiPolicyTab[];
  setAppPolicies: React.Dispatch<React.SetStateAction<AplikasiPolicyTab[]>>;
  violationLogs: LogPelanggaranTab[];
  setViolationLogs: React.Dispatch<React.SetStateAction<LogPelanggaranTab[]>>;
  policySettings: PengaturanPolicyTab;
  setPolicySettings: React.Dispatch<React.SetStateAction<PengaturanPolicyTab>>;
  siswaList: Siswa[];
  guruList?: Guru[];
  stafList?: Staf[];
  currentRole?: Role;
  userEmail?: string;
  loginUsername?: string;
  schoolSettings?: SchoolSettings;
  subTab?: MonitoringTabSubTab;
  setSubTab?: (subTab: MonitoringTabSubTab) => void;
  theme?: 'dark' | 'light';
}

const KATEGORI_APP_LIST: KategoriAplikasiTab[] = [
  'Pendidikan',
  'Ujian / CBT',
  "Al-Qur'an & Ibadah",
  'Produktivitas',
  'Game',
  'Media Sosial',
  'Browser Bebas',
  'Toko Aplikasi',
  'Utilitas'
];

const KEBIJAKAN_APP_LIST: KebijakanAplikasiTab[] = [
  'Diizinkan (Whitelist)',
  'Dibatasi Jam Belajar',
  'Diblokir (Blacklist)'
];

const STATUS_MDM_LIST: StatusMdmPerangkat[] = ['Terdaftar MDM', 'Menunggu Enroll', 'Belum Terdaftar'];
const STATUS_KEPATUHAN_LIST: StatusKepatuhanTab[] = ['Patuh', 'Perlu Review', 'Terindikasi Pelanggaran', 'Dikunci Admin'];

const JENIS_PELANGGARAN_LIST: JenisPelanggaranTab[] = [
  'Percobaan Unduh Aplikasi Terlarang',
  'Akun Bukan belajar.id',
  'Akun belajar.id Tidak Cocok',
  'Instalasi APK / Sideload',
  'Penggunaan di Luar Jam Belajar',
  'Melewati Batas Check-in',
  'Keluar Mode Kiosk / CBT',
  'Lainnya'
];

const TINGKAT_LIST: TingkatPelanggaranTab[] = ['Rendah', 'Sedang', 'Tinggi'];
const STATUS_LOG_LIST: StatusPelanggaranTab[] = ['Baru', 'Ditinjau', 'Selesai'];

const formatDateTimeId = (iso?: string): string => {
  if (!iso) return 'Belum pernah';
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

export const MonitoringTabSiswaView: React.FC<MonitoringTabSiswaViewProps> = ({
  devices,
  setDevices,
  appPolicies,
  setAppPolicies,
  violationLogs,
  setViolationLogs,
  policySettings,
  setPolicySettings,
  siswaList,
  guruList = [],
  stafList = [],
  currentRole = 'admin',
  userEmail = '',
  loginUsername = '',
  schoolSettings,
  subTab: controlledSubTab,
  setSubTab: controlledSetSubTab,
  theme = 'dark'
}) => {
  const isDark = theme !== 'light';
  const isSiswa = currentRole === 'siswa';
  const canManage = currentRole === 'admin' || currentRole === 'staf' || currentRole === 'kepsek';

  const [internalSubTab, setInternalSubTab] = useState<MonitoringTabSubTab>('perangkat');
  const activeSubTab = controlledSubTab ?? internalSubTab;
  const setActiveSubTab = (tab: MonitoringTabSubTab) => {
    if (controlledSetSubTab) controlledSetSubTab(tab);
    else setInternalSubTab(tab);
  };

  const activeAccount = useMemo(
    () =>
      resolveActiveAccountDisplay({
        currentRole,
        userEmail,
        loginUsername,
        guruList,
        stafList,
        siswaList,
        schoolSettings
      }),
    [currentRole, userEmail, loginUsername, guruList, stafList, siswaList, schoolSettings]
  );

  // Toast feedback
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast((prev) => (prev?.message === message ? null : prev)), 3600);
  };

  // Filters
  const [deviceSearch, setDeviceSearch] = useState('');
  const [deviceKelasFilter, setDeviceKelasFilter] = useState('Semua');
  const [deviceStatusFilter, setDeviceStatusFilter] = useState<'Semua' | StatusKepatuhanTab>('Semua');

  const [appSearch, setAppSearch] = useState('');
  const [appPolicyFilter, setAppPolicyFilter] = useState<'Semua' | KebijakanAplikasiTab>('Semua');

  const [logSearch, setLogSearch] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'Semua' | StatusPelanggaranTab>('Semua');
  const [logTingkatFilter, setLogTingkatFilter] = useState<'Semua' | TingkatPelanggaranTab>('Semua');

  // Modals
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<PerangkatTabSiswa | null>(null);
  const [deviceForm, setDeviceForm] = useState({
    kodePerangkat: '',
    siswaId: '',
    siswaNama: '',
    nisn: '',
    kelas: '',
    emailBelajarId: '',
    merekModel: '',
    serialNumber: '',
    versiAndroid: '',
    statusMdm: 'Belum Terdaftar' as StatusMdmPerangkat,
    statusKepatuhan: 'Patuh' as StatusKepatuhanTab,
    catatanAdmin: ''
  });

  const [showAppModal, setShowAppModal] = useState(false);
  const [editingApp, setEditingApp] = useState<AplikasiPolicyTab | null>(null);
  const [appForm, setAppForm] = useState({
    namaAplikasi: '',
    packageName: '',
    kategori: 'Pendidikan' as KategoriAplikasiTab,
    kebijakan: 'Diizinkan (Whitelist)' as KebijakanAplikasiTab,
    alasan: '',
    versiMinimum: '',
    managedGooglePlay: true
  });

  const [showLogModal, setShowLogModal] = useState(false);
  const [logForm, setLogForm] = useState({
    perangkatId: '',
    jenisPelanggaran: 'Percobaan Unduh Aplikasi Terlarang' as JenisPelanggaranTab,
    aplikasiTerkait: '',
    tingkat: 'Sedang' as TingkatPelanggaranTab,
    deskripsi: '',
    tindakan: ''
  });

  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'device' | 'app' | 'log';
    id: string;
    label: string;
  } | null>(null);

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<PengaturanPolicyTab>(policySettings || DEFAULT_TAB_POLICY_SETTINGS);
  useEffect(() => {
    if (policySettings) {
      setSettingsDraft(policySettings);
    }
  }, [policySettings]);
  const [copiedJson, setCopiedJson] = useState(false);
  const [showAdvancedMdm, setShowAdvancedMdm] = useState(false);
  const [showDetailSettings, setShowDetailSettings] = useState(false);
  const [showQuickSetup, setShowQuickSetup] = useState<boolean>(() => devices.length === 0 || appPolicies.length === 0);
  const [isQuickSettingUp, setIsQuickSettingUp] = useState(false);
  const [setupDeviceTarget, setSetupDeviceTarget] = useState<PerangkatTabSiswa | null>(null);
  const [isBulkMarking, setIsBulkMarking] = useState(false);
  const [setupChecklist, setSetupChecklist] = useState<boolean[]>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(TABLET_CHECKLIST_STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === TABLET_SETUP_CHECKLIST_ITEMS.length) {
          return parsed.map(Boolean);
        }
      }
    } catch {
      // ignore storage errors
    }
    return TABLET_SETUP_CHECKLIST_ITEMS.map(() => false);
  });

  const toggleSetupChecklistItem = (index: number) => {
    setSetupChecklist((prev) => {
      const next = prev.map((v, i) => (i === index ? !v : v));
      try {
        window.localStorage.setItem(TABLET_CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Student check-in & app request state
  const [checkInEmail, setCheckInEmail] = useState(() => {
    if (typeof window !== 'undefined') {
      const paramEmail = new URLSearchParams(window.location.search).get('email_tab');
      if (paramEmail && paramEmail.includes('@')) return paramEmail.trim();
    }
    return userEmail || '';
  });
  const [checkInAppsText, setCheckInAppsText] = useState('');
  const [isSubmittingCheckIn, setIsSubmittingCheckIn] = useState(false);

  const [studentAppReq, setStudentAppReq] = useState({
    namaAplikasi: '',
    packageName: '',
    kategori: 'Pendidikan' as KategoriAplikasiTab,
    alasan: ''
  });

  // Sync student identity
  const activeSiswa = useMemo(() => {
    if (!isSiswa) return null;
    const uname = String(loginUsername || '').trim().toLowerCase();
    const em = String(userEmail || '').trim().toLowerCase();
    return (
      siswaList.find(
        (s) =>
          (uname && (s.username?.toLowerCase() === uname || s.nisn?.toLowerCase() === uname || s.nis?.toLowerCase() === uname)) ||
          (em && s.email?.toLowerCase() === em) ||
          s.nama.toLowerCase() === activeAccount.displayName.toLowerCase()
      ) || null
    );
  }, [isSiswa, siswaList, loginUsername, userEmail, activeAccount.displayName]);

  const studentDevice = useMemo(() => {
    if (!isSiswa) return null;
    if (activeSiswa) {
      const bySiswa = devices.find((d) => d.siswaId === activeSiswa.id);
      if (bySiswa) return bySiswa;
    }
    const em = String(userEmail || '').trim().toLowerCase();
    if (em) {
      return devices.find((d) => d.emailBelajarId.toLowerCase() === em) || null;
    }
    return null;
  }, [isSiswa, activeSiswa, devices, userEmail]);

  // Derived stats
  const stats = useMemo(() => {
    const totalDevices = devices.length;
    const mdmRegistered = devices.filter((d) => d.statusMdm === 'Terdaftar MDM').length;
    const flaggedDevices = devices.filter(
      (d) => d.statusKepatuhan === 'Perlu Review' || d.statusKepatuhan === 'Terindikasi Pelanggaran' || d.statusKepatuhan === 'Dikunci Admin'
    ).length;
    const whitelistCount = appPolicies.filter(
      (a) => a.statusPermohonan === 'Aktif' && a.kebijakan === 'Diizinkan (Whitelist)'
    ).length;
    const blacklistCount = appPolicies.filter(
      (a) => a.statusPermohonan === 'Aktif' && a.kebijakan === 'Diblokir (Blacklist)'
    ).length;
    const pendingRequests = appPolicies.filter((a) => a.statusPermohonan === 'Menunggu Persetujuan').length;
    const openViolations = violationLogs.filter((l) => l.status !== 'Selesai').length;
    return {
      totalDevices,
      mdmRegistered,
      flaggedDevices,
      whitelistCount,
      blacklistCount,
      pendingRequests,
      openViolations
    };
  }, [devices, appPolicies, violationLogs]);

  const kelasOptions = useMemo(() => {
    const set = new Set<string>();
    devices.forEach((d) => d.kelas && set.add(d.kelas));
    siswaList.forEach((s) => s.kelas && set.add(s.kelas));
    return ['Semua', ...Array.from(set).sort()];
  }, [devices, siswaList]);

  const filteredDevices = useMemo(() => {
    const q = deviceSearch.trim().toLowerCase();
    return devices
      .filter((d) => (deviceKelasFilter === 'Semua' ? true : d.kelas === deviceKelasFilter))
      .filter((d) => (deviceStatusFilter === 'Semua' ? true : d.statusKepatuhan === deviceStatusFilter))
      .filter((d) => {
        if (!q) return true;
        return (
          d.siswaNama.toLowerCase().includes(q) ||
          d.emailBelajarId.toLowerCase().includes(q) ||
          d.kodePerangkat.toLowerCase().includes(q) ||
          (d.serialNumber || '').toLowerCase().includes(q) ||
          d.kelas.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.kelas.localeCompare(b.kelas) || a.siswaNama.localeCompare(b.siswaNama));
  }, [devices, deviceKelasFilter, deviceStatusFilter, deviceSearch]);

  const activeAppPolicies = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return appPolicies
      .filter((a) => a.statusPermohonan === 'Aktif')
      .filter((a) => (appPolicyFilter === 'Semua' ? true : a.kebijakan === appPolicyFilter))
      .filter((a) => {
        if (!q) return true;
        return (
          a.namaAplikasi.toLowerCase().includes(q) ||
          a.packageName.toLowerCase().includes(q) ||
          a.kategori.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.kebijakan.localeCompare(b.kebijakan) || a.namaAplikasi.localeCompare(b.namaAplikasi));
  }, [appPolicies, appPolicyFilter, appSearch]);

  const pendingAppRequests = useMemo(
    () => appPolicies.filter((a) => a.statusPermohonan === 'Menunggu Persetujuan'),
    [appPolicies]
  );

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return violationLogs
      .filter((l) => (logStatusFilter === 'Semua' ? true : l.status === logStatusFilter))
      .filter((l) => (logTingkatFilter === 'Semua' ? true : l.tingkat === logTingkatFilter))
      .filter((l) => {
        if (!q) return true;
        return (
          l.siswaNama.toLowerCase().includes(q) ||
          l.kelas.toLowerCase().includes(q) ||
          (l.emailBelajarId || '').toLowerCase().includes(q) ||
          l.jenisPelanggaran.toLowerCase().includes(q) ||
          (l.aplikasiTerkait || '').toLowerCase().includes(q) ||
          l.deskripsi.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.waktuKejadian.localeCompare(a.waktuKejadian));
  }, [violationLogs, logStatusFilter, logTingkatFilter, logSearch]);

  const mdmPolicyJsonText = useMemo(
    () => JSON.stringify(buildAndroidManagementPolicyJson(settingsDraft, appPolicies), null, 2),
    [settingsDraft, appPolicies]
  );

  // Surface helpers
  const cardCls = isDark
    ? 'bg-slate-900/65 border border-white/10 text-slate-100'
    : 'bg-white border border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark
    ? 'w-full px-3 py-2 rounded-xl bg-slate-950/70 border border-white/15 text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40'
    : 'w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/40';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const tableHeadCls = isDark
    ? 'bg-slate-950/70 text-slate-300 border-b border-white/10'
    : 'bg-slate-100 text-slate-700 border-b border-slate-200';
  const rowBorderCls = isDark ? 'border-b border-white/5 hover:bg-white/[0.03]' : 'border-b border-slate-100 hover:bg-slate-50';

  const statusKepatuhanBadge = (status: StatusKepatuhanTab) => {
    switch (status) {
      case 'Patuh':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'Perlu Review':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'Terindikasi Pelanggaran':
        return 'bg-orange-500/15 text-orange-400 border-orange-500/30';
      case 'Dikunci Admin':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
  };

  const kebijakanBadge = (kebijakan: KebijakanAplikasiTab) => {
    switch (kebijakan) {
      case 'Diizinkan (Whitelist)':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'Dibatasi Jam Belajar':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'Diblokir (Blacklist)':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
  };

  const tingkatBadge = (tingkat: TingkatPelanggaranTab) => {
    switch (tingkat) {
      case 'Rendah':
        return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
      case 'Sedang':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'Tinggi':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
  };

  // Device CRUD
  const openAddDevice = () => {
    const nextIdx = String(devices.length + 1).padStart(3, '0');
    setEditingDevice(null);
    setDeviceForm({
      kodePerangkat: `TAB-${new Date().getFullYear()}-${nextIdx}`,
      siswaId: '',
      siswaNama: '',
      nisn: '',
      kelas: '',
      emailBelajarId: '',
      merekModel: '',
      serialNumber: '',
      versiAndroid: '',
      statusMdm: 'Belum Terdaftar',
      statusKepatuhan: 'Patuh',
      catatanAdmin: ''
    });
    setShowDeviceModal(true);
  };

  const openEditDevice = (device: PerangkatTabSiswa) => {
    setEditingDevice(device);
    setDeviceForm({
      kodePerangkat: device.kodePerangkat,
      siswaId: device.siswaId,
      siswaNama: device.siswaNama,
      nisn: device.nisn || '',
      kelas: device.kelas,
      emailBelajarId: device.emailBelajarId,
      merekModel: device.merekModel || '',
      serialNumber: device.serialNumber || '',
      versiAndroid: device.versiAndroid || '',
      statusMdm: device.statusMdm,
      statusKepatuhan: device.statusKepatuhan,
      catatanAdmin: device.catatanAdmin || ''
    });
    setShowDeviceModal(true);
  };

  const handleSelectSiswaForDevice = (siswaId: string) => {
    const s = siswaList.find((x) => x.id === siswaId);
    if (!s) return;
    setDeviceForm((prev) => ({
      ...prev,
      siswaId: s.id,
      siswaNama: s.nama,
      nisn: s.nisn || '',
      kelas: s.kelas || '',
      emailBelajarId:
        prev.emailBelajarId ||
        (s.email && isValidBelajarIdEmail(s.email, policySettings.domainWajib) ? s.email : '')
    }));
  };

  const handleSaveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceForm.siswaNama.trim() || !deviceForm.kelas.trim()) {
      showToast('Nama siswa dan kelas wajib diisi.', 'error');
      return;
    }
    const cleanEmail = deviceForm.emailBelajarId.trim().toLowerCase();
    if (!cleanEmail) {
      showToast('Email akun belajar.id wajib diisi.', 'error');
      return;
    }
    if (policySettings.strictBelajarId && !isValidBelajarIdEmail(cleanEmail, policySettings.domainWajib)) {
      showToast(`Email harus menggunakan domain @${normalizeDomain(policySettings.domainWajib)} sesuai kebijakan.`, 'error');
      return;
    }

    const now = new Date().toISOString();
    const record: PerangkatTabSiswa = {
      id: editingDevice?.id || `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kodePerangkat: deviceForm.kodePerangkat.trim() || `TAB-${Date.now()}`,
      siswaId: deviceForm.siswaId || `manual-${Date.now()}`,
      siswaNama: deviceForm.siswaNama.trim(),
      nisn: deviceForm.nisn.trim() || '',
      kelas: deviceForm.kelas.trim(),
      emailBelajarId: cleanEmail,
      merekModel: deviceForm.merekModel.trim() || '',
      serialNumber: deviceForm.serialNumber.trim() || '',
      versiAndroid: deviceForm.versiAndroid.trim() || '',
      statusMdm: deviceForm.statusMdm,
      statusKepatuhan: deviceForm.statusKepatuhan,
      lastCheckInAt: editingDevice?.lastCheckInAt || '',
      lastCheckInEmail: editingDevice?.lastCheckInEmail || '',
      lastUserAgent: editingDevice?.lastUserAgent || '',
      installedAppsReported: editingDevice?.installedAppsReported || [],
      jumlahPeringatan: editingDevice?.jumlahPeringatan ?? 0,
      catatanAdmin: deviceForm.catatanAdmin.trim() || '',
      createdAt: editingDevice?.createdAt || now,
      updatedAt: now
    };

    setDevices((prev) =>
      editingDevice ? prev.map((d) => (d.id === record.id ? record : d)) : [record, ...prev]
    );
    await dbSaveItem('edu_tabMonitoringDevices', record);
    setShowDeviceModal(false);
    showToast(editingDevice ? 'Data tablet siswa diperbarui.' : 'Perangkat tablet siswa ditambahkan.');
  };

  const handleSyncFromSiswaList = async () => {
    if (!canManage) return;
    const activeStudents = siswaList.filter((s) => s.status === 'Aktif');
    const existingIds = new Set(devices.map((d) => d.siswaId));
    const missing = activeStudents.filter((s) => !existingIds.has(s.id));
    if (missing.length === 0) {
      showToast('Semua siswa aktif sudah terdaftar di monitoring tablet.', 'info');
      return;
    }

    const now = new Date().toISOString();
    const year = new Date().getFullYear();
    const domain = normalizeDomain(policySettings.domainWajib);
    const created: PerangkatTabSiswa[] = missing.map((s, idx) => {
      const seq = String(devices.length + idx + 1).padStart(3, '0');
      const suggestedEmail =
        s.email && isValidBelajarIdEmail(s.email, domain)
          ? s.email.trim().toLowerCase()
          : `${s.nisn || s.nis || s.id}@siswa.${domain}`;
      return {
        id: `tab-${s.id}`,
        kodePerangkat: `TAB-${year}-${seq}`,
        siswaId: s.id,
        siswaNama: s.nama,
        nisn: s.nisn || '',
        kelas: s.kelas || '-',
        emailBelajarId: suggestedEmail,
        merekModel: '',
        serialNumber: '',
        versiAndroid: '',
        statusMdm: 'Belum Terdaftar',
        statusKepatuhan: 'Patuh',
        installedAppsReported: [],
        jumlahPeringatan: 0,
        catatanAdmin: s.email && isValidBelajarIdEmail(s.email, domain)
          ? 'Sinkron otomatis dari Database Siswa.'
          : 'Lengkapi email belajar.id resmi siswa.',
        createdAt: now,
        updatedAt: now
      };
    });

    setDevices((prev) => [...created, ...prev]);
    for (const item of created) {
      await dbSaveItem('edu_tabMonitoringDevices', item);
    }
    showToast(`${created.length} siswa aktif disinkronkan ke daftar tablet.`);
  };

  const handleUpdateDeviceStatus = async (device: PerangkatTabSiswa, statusKepatuhan: StatusKepatuhanTab) => {
    const updated: PerangkatTabSiswa = {
      ...device,
      statusKepatuhan,
      updatedAt: new Date().toISOString()
    };
    setDevices((prev) => prev.map((d) => (d.id === device.id ? updated : d)));
    await dbSaveItem('edu_tabMonitoringDevices', updated);
    showToast(`Status ${device.siswaNama} diubah ke "${statusKepatuhan}".`);
  };

  const handleToggleDeviceMdm = async (device: PerangkatTabSiswa, nextMdm?: StatusMdmPerangkat) => {
    const targetMdm: StatusMdmPerangkat =
      nextMdm || (device.statusMdm === 'Terdaftar MDM' ? 'Belum Terdaftar' : 'Terdaftar MDM');
    const updated: PerangkatTabSiswa = {
      ...device,
      statusMdm: targetMdm,
      updatedAt: new Date().toISOString()
    };
    setDevices((prev) => prev.map((d) => (d.id === device.id ? updated : d)));
    if (setupDeviceTarget?.id === device.id) {
      setSetupDeviceTarget(updated);
    }
    await dbSaveItem('edu_tabMonitoringDevices', updated);
    showToast(
      targetMdm === 'Terdaftar MDM'
        ? `Tablet ${device.siswaNama} ditandai sudah disetting.`
        : `Status setting tablet ${device.siswaNama} diubah ke "${targetMdm}".`
    );
  };

  const handleBulkMarkMdmRegistered = async (targetDevices: PerangkatTabSiswa[]) => {
    const pending = targetDevices.filter((d) => d.statusMdm !== 'Terdaftar MDM');
    if (pending.length === 0) {
      showToast('Semua tablet pada daftar ini sudah ditandai selesai disetting.', 'info');
      return;
    }
    setIsBulkMarking(true);
    try {
      const now = new Date().toISOString();
      const pendingIds = new Set(pending.map((d) => d.id));
      const updatedList = pending.map((d) => ({ ...d, statusMdm: 'Terdaftar MDM' as StatusMdmPerangkat, updatedAt: now }));
      setDevices((prev) =>
        prev.map((d) => (pendingIds.has(d.id) ? { ...d, statusMdm: 'Terdaftar MDM', updatedAt: now } : d))
      );
      for (const item of updatedList) {
        await dbSaveItem('edu_tabMonitoringDevices', item);
      }
      showToast(`${updatedList.length} tablet berhasil ditandai sudah disetting.`);
    } finally {
      setIsBulkMarking(false);
    }
  };

  const copyPlainText = async (text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMessage);
    } catch {
      showToast('Gagal menyalin otomatis. Silakan coba lagi.', 'error');
    }
  };

  const portalCheckInUrl = useMemo(() => buildTabletPortalUrl(), []);
  const mdmProgressPercent = useMemo(() => {
    if (stats.totalDevices === 0) return 0;
    return Math.round((stats.mdmRegistered / stats.totalDevices) * 100);
  }, [stats.totalDevices, stats.mdmRegistered]);

  // App Policy CRUD
  const openAddApp = () => {
    setEditingApp(null);
    setAppForm({
      namaAplikasi: '',
      packageName: '',
      kategori: 'Pendidikan',
      kebijakan: 'Diizinkan (Whitelist)',
      alasan: '',
      versiMinimum: '',
      managedGooglePlay: true
    });
    setShowAppModal(true);
  };

  const openEditApp = (app: AplikasiPolicyTab) => {
    setEditingApp(app);
    setAppForm({
      namaAplikasi: app.namaAplikasi,
      packageName: app.packageName,
      kategori: app.kategori,
      kebijakan: app.kebijakan,
      alasan: app.alasan,
      versiMinimum: app.versiMinimum || '',
      managedGooglePlay: app.managedGooglePlay
    });
    setShowAppModal(true);
  };

  const handleSaveAppPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    const pkg = appForm.packageName.trim().toLowerCase();
    if (!appForm.namaAplikasi.trim() || !pkg) {
      showToast('Nama aplikasi dan package name Android wajib diisi.', 'error');
      return;
    }

    const now = new Date().toISOString();
    const record: AplikasiPolicyTab = {
      id: editingApp?.id || `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      namaAplikasi: appForm.namaAplikasi.trim(),
      packageName: pkg,
      kategori: appForm.kategori,
      kebijakan: appForm.kebijakan,
      sumber: editingApp?.sumber || 'Admin',
      statusPermohonan: 'Aktif',
      dimohonOleh: editingApp?.dimohonOleh || activeAccount.displayName,
      alasan: appForm.alasan.trim() || 'Kebijakan resmi sekolah.',
      versiMinimum: appForm.versiMinimum.trim() || '',
      managedGooglePlay: appForm.managedGooglePlay,
      catatanReviewer: editingApp?.catatanReviewer || '',
      createdAt: editingApp?.createdAt || now,
      updatedAt: now
    };

    setAppPolicies((prev) =>
      editingApp ? prev.map((a) => (a.id === record.id ? record : a)) : [record, ...prev]
    );
    await dbSaveItem('edu_tabAppPolicies', record);
    setShowAppModal(false);
    showToast(editingApp ? 'Aturan aplikasi diperbarui.' : 'Aturan aplikasi ditambahkan.');
  };

  const handleLoadRecommendedTemplates = async () => {
    const existingPkgs = new Set(appPolicies.map((a) => a.packageName.toLowerCase()));
    const toAdd = RECOMMENDED_APP_POLICY_TEMPLATES.filter((t) => !existingPkgs.has(t.packageName.toLowerCase()));
    if (toAdd.length === 0) {
      showToast('Semua template rekomendasi aplikasi sudah ada.', 'info');
      return;
    }
    const now = new Date().toISOString();
    const created: AplikasiPolicyTab[] = toAdd.map((t, idx) => ({
      id: `app-tpl-${Date.now()}-${idx}`,
      namaAplikasi: t.namaAplikasi,
      packageName: t.packageName,
      kategori: t.kategori,
      kebijakan: t.kebijakan,
      sumber: 'Admin',
      statusPermohonan: 'Aktif',
      dimohonOleh: activeAccount.displayName,
      alasan: t.alasan,
      versiMinimum: '',
      managedGooglePlay: t.managedGooglePlay,
      createdAt: now,
      updatedAt: now
    }));
    setAppPolicies((prev) => [...created, ...prev]);
    for (const item of created) {
      await dbSaveItem('edu_tabAppPolicies', item);
    }
    showToast(`${created.length} template kebijakan aplikasi ditambahkan.`);
  };

  const handleReviewAppRequest = async (app: AplikasiPolicyTab, approve: boolean) => {
    const updated: AplikasiPolicyTab = {
      ...app,
      statusPermohonan: approve ? 'Aktif' : 'Ditolak',
      kebijakan: approve ? 'Diizinkan (Whitelist)' : 'Diblokir (Blacklist)',
      managedGooglePlay: approve,
      catatanReviewer: `${approve ? 'Disetujui' : 'Ditolak'} oleh ${activeAccount.displayName}`,
      updatedAt: new Date().toISOString()
    };
    setAppPolicies((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
    await dbSaveItem('edu_tabAppPolicies', updated);
    showToast(approve ? `Permohonan "${app.namaAplikasi}" disetujui.` : `Permohonan "${app.namaAplikasi}" ditolak.`);
  };

  const handleQuickToggleAppPolicy = async (app: AplikasiPolicyTab, kebijakan: KebijakanAplikasiTab) => {
    const updated: AplikasiPolicyTab = {
      ...app,
      kebijakan,
      managedGooglePlay: kebijakan !== 'Diblokir (Blacklist)',
      updatedAt: new Date().toISOString()
    };
    setAppPolicies((prev) => prev.map((a) => (a.id === app.id ? updated : a)));
    await dbSaveItem('edu_tabAppPolicies', updated);
    showToast(`"${app.namaAplikasi}" diubah ke ${kebijakan}.`);
  };

  const activePresetId = useMemo<'ketat' | 'sedang' | 'pantau' | 'custom'>(() => {
    const matched = POLICY_PRESETS.find((preset) => {
      const s = preset.settings;
      return (
        settingsDraft.strictBelajarId === s.strictBelajarId &&
        settingsDraft.blokirPlayStorePribadi === s.blokirPlayStorePribadi &&
        settingsDraft.blokirUnknownSources === s.blokirUnknownSources &&
        settingsDraft.blokirTambahAkunPribadi === s.blokirTambahAkunPribadi &&
        settingsDraft.modeKioskSaatUjian === s.modeKioskSaatUjian
      );
    });
    return matched ? matched.id : 'custom';
  }, [settingsDraft]);

  const handleApplyPreset = async (preset: PolicyPresetItem) => {
    const updated: PengaturanPolicyTab = {
      ...settingsDraft,
      ...preset.settings,
      id: 'current',
      domainWajib: normalizeDomain(settingsDraft.domainWajib || 'belajar.id'),
      updatedAt: new Date().toISOString()
    };
    setSettingsDraft(updated);
    setPolicySettings(updated);
    await dbSaveItem('edu_tabPolicySettings', updated);
    showToast(`"${preset.nama}" aktif dan langsung tersimpan.`);
  };

  const handleQuickAddApp = async (template: AppPolicyTemplate) => {
    const exists = appPolicies.some((a) => a.packageName.toLowerCase() === template.packageName.toLowerCase());
    if (exists) {
      showToast(`"${template.namaAplikasi}" sudah ada di daftar.`, 'info');
      return;
    }
    const now = new Date().toISOString();
    const record: AplikasiPolicyTab = {
      id: `app-q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      namaAplikasi: template.namaAplikasi,
      packageName: template.packageName,
      kategori: template.kategori,
      kebijakan: template.kebijakan,
      sumber: 'Admin',
      statusPermohonan: 'Aktif',
      dimohonOleh: activeAccount.displayName,
      alasan: template.alasan,
      versiMinimum: '',
      managedGooglePlay: template.managedGooglePlay,
      createdAt: now,
      updatedAt: now
    };
    setAppPolicies((prev) => [record, ...prev]);
    await dbSaveItem('edu_tabAppPolicies', record);
    showToast(`"${template.namaAplikasi}" ditambahkan (${template.kebijakan}).`);
  };

  const handleRunAllQuickSetup = async () => {
    if (!canManage || isQuickSettingUp) return;
    setIsQuickSettingUp(true);
    try {
      let addedStudents = 0;
      let addedApps = 0;

      // Step 1: Sync active students
      const activeStudents = siswaList.filter((s) => s.status === 'Aktif');
      const existingStudentIds = new Set(devices.map((d) => d.siswaId));
      const missingStudents = activeStudents.filter((s) => !existingStudentIds.has(s.id));
      if (missingStudents.length > 0) {
        const now = new Date().toISOString();
        const year = new Date().getFullYear();
        const domain = normalizeDomain(settingsDraft.domainWajib || 'belajar.id');
        const createdDevices: PerangkatTabSiswa[] = missingStudents.map((s, idx) => ({
          id: `tab-${s.id}`,
          kodePerangkat: `TAB-${year}-${String(devices.length + idx + 1).padStart(3, '0')}`,
          siswaId: s.id,
          siswaNama: s.nama,
          nisn: s.nisn || '',
          kelas: s.kelas || '-',
          emailBelajarId:
            s.email && isValidBelajarIdEmail(s.email, domain)
              ? s.email.trim().toLowerCase()
              : `${s.nisn || s.nis || s.id}@siswa.${domain}`,
          merekModel: '',
          serialNumber: '',
          versiAndroid: '',
          statusMdm: 'Belum Terdaftar',
          statusKepatuhan: 'Patuh',
          installedAppsReported: [],
          jumlahPeringatan: 0,
          catatanAdmin:
            s.email && isValidBelajarIdEmail(s.email, domain)
              ? 'Disiapkan lewat Setup Cepat.'
              : 'Lengkapi email belajar.id resmi bila berbeda.',
          createdAt: now,
          updatedAt: now
        }));
        setDevices((prev) => [...createdDevices, ...prev]);
        for (const item of createdDevices) {
          await dbSaveItem('edu_tabMonitoringDevices', item);
        }
        addedStudents = createdDevices.length;
      }

      // Step 2: Load recommended app rules
      const existingPkgs = new Set(appPolicies.map((a) => a.packageName.toLowerCase()));
      const missingApps = RECOMMENDED_APP_POLICY_TEMPLATES.filter((t) => !existingPkgs.has(t.packageName.toLowerCase()));
      if (missingApps.length > 0) {
        const now = new Date().toISOString();
        const createdApps: AplikasiPolicyTab[] = missingApps.map((t, idx) => ({
          id: `app-tpl-${Date.now()}-${idx}`,
          namaAplikasi: t.namaAplikasi,
          packageName: t.packageName,
          kategori: t.kategori,
          kebijakan: t.kebijakan,
          sumber: 'Admin',
          statusPermohonan: 'Aktif',
          dimohonOleh: activeAccount.displayName,
          alasan: t.alasan,
          versiMinimum: '',
          managedGooglePlay: t.managedGooglePlay,
          createdAt: now,
          updatedAt: now
        }));
        setAppPolicies((prev) => [...createdApps, ...prev]);
        for (const item of createdApps) {
          await dbSaveItem('edu_tabAppPolicies', item);
        }
        addedApps = createdApps.length;
      }

      // Step 3: Apply recommended strict preset
      const ketatPreset = POLICY_PRESETS[0];
      const updatedSettings: PengaturanPolicyTab = {
        ...settingsDraft,
        ...ketatPreset.settings,
        id: 'current',
        domainWajib: normalizeDomain(settingsDraft.domainWajib || 'belajar.id'),
        updatedAt: new Date().toISOString()
      };
      setSettingsDraft(updatedSettings);
      setPolicySettings(updatedSettings);
      await dbSaveItem('edu_tabPolicySettings', updatedSettings);

      showToast(
        `Setup selesai! ${addedStudents} siswa & ${addedApps} aturan aplikasi ditambahkan, Mode Ketat diaktifkan.`
      );
    } finally {
      setIsQuickSettingUp(false);
    }
  };

  // Violation Log CRUD
  const handleSaveViolationLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const device = devices.find((d) => d.id === logForm.perangkatId);
    if (!device) {
      showToast('Pilih perangkat/siswa terlebih dahulu.', 'error');
      return;
    }
    if (!logForm.deskripsi.trim()) {
      showToast('Deskripsi pelanggaran wajib diisi.', 'error');
      return;
    }
    const now = new Date().toISOString();
    const newLog: LogPelanggaranTab = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      perangkatId: device.id,
      kodePerangkat: device.kodePerangkat,
      siswaId: device.siswaId,
      siswaNama: device.siswaNama,
      kelas: device.kelas,
      emailBelajarId: device.emailBelajarId,
      jenisPelanggaran: logForm.jenisPelanggaran,
      aplikasiTerkait: logForm.aplikasiTerkait.trim() || '',
      tingkat: logForm.tingkat,
      status: 'Baru',
      deskripsi: logForm.deskripsi.trim(),
      tindakan: logForm.tindakan.trim() || '',
      dilaporkanOleh: activeAccount.displayName,
      waktuKejadian: now,
      updatedAt: now
    };

    const updatedDevice: PerangkatTabSiswa = {
      ...device,
      jumlahPeringatan: (device.jumlahPeringatan || 0) + 1,
      statusKepatuhan:
        logForm.tingkat === 'Tinggi' ? 'Terindikasi Pelanggaran' : device.statusKepatuhan === 'Dikunci Admin' ? 'Dikunci Admin' : 'Perlu Review',
      updatedAt: now
    };

    setViolationLogs((prev) => [newLog, ...prev]);
    setDevices((prev) => prev.map((d) => (d.id === device.id ? updatedDevice : d)));
    await dbSaveItem('edu_tabViolationLogs', newLog);
    await dbSaveItem('edu_tabMonitoringDevices', updatedDevice);
    setShowLogModal(false);
    setLogForm({
      perangkatId: '',
      jenisPelanggaran: 'Percobaan Unduh Aplikasi Terlarang',
      aplikasiTerkait: '',
      tingkat: 'Sedang',
      deskripsi: '',
      tindakan: ''
    });
    showToast('Catatan pelanggaran tersimpan dan status perangkat diperbarui.');
  };

  const handleUpdateLogStatus = async (log: LogPelanggaranTab, status: StatusPelanggaranTab) => {
    const updated: LogPelanggaranTab = {
      ...log,
      status,
      updatedAt: new Date().toISOString()
    };
    setViolationLogs((prev) => prev.map((l) => (l.id === log.id ? updated : l)));
    await dbSaveItem('edu_tabViolationLogs', updated);
    showToast(`Status laporan diubah ke "${status}".`);
  };

  // Delete confirm handler
  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    if (deleteConfirm.type === 'device') {
      setDevices((prev) => prev.filter((d) => d.id !== deleteConfirm.id));
      await dbDeleteItem('edu_tabMonitoringDevices', deleteConfirm.id);
    } else if (deleteConfirm.type === 'app') {
      setAppPolicies((prev) => prev.filter((a) => a.id !== deleteConfirm.id));
      await dbDeleteItem('edu_tabAppPolicies', deleteConfirm.id);
    } else {
      setViolationLogs((prev) => prev.filter((l) => l.id !== deleteConfirm.id));
      await dbDeleteItem('edu_tabViolationLogs', deleteConfirm.id);
    }
    showToast(`"${deleteConfirm.label}" berhasil dihapus.`);
    setDeleteConfirm(null);
  };

  // Save global policy settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: PengaturanPolicyTab = {
      ...settingsDraft,
      id: 'current',
      domainWajib: normalizeDomain(settingsDraft.domainWajib || 'belajar.id'),
      intervalCheckInHari: Math.max(1, Number(settingsDraft.intervalCheckInHari) || 3),
      updatedAt: new Date().toISOString()
    };
    setPolicySettings(updated);
    setSettingsDraft(updated);
    await dbSaveItem('edu_tabPolicySettings', updated);
    showToast('Konfigurasi kebijakan tablet & domain belajar.id disimpan.');
  };

  // Student check-in handler
  const handleStudentCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailEntered = checkInEmail.trim().toLowerCase();
    if (!emailEntered) {
      showToast('Masukkan email akun Google yang aktif di tablet.', 'error');
      return;
    }

    setIsSubmittingCheckIn(true);
    try {
      const now = new Date().toISOString();
      const reportedApps = checkInAppsText
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const isDomainValid = isValidBelajarIdEmail(emailEntered, policySettings.domainWajib);
      const isMatchAssigned = !studentDevice || studentDevice.emailBelajarId.toLowerCase() === emailEntered;
      const blockedApps = appPolicies.filter(
        (a) => a.statusPermohonan === 'Aktif' && a.kebijakan === 'Diblokir (Blacklist)'
      );
      const matchedBlocked = reportedApps.filter((name) => {
        const lower = name.toLowerCase();
        return blockedApps.some(
          (b) => b.namaAplikasi.toLowerCase() === lower || b.packageName.toLowerCase() === lower
        );
      });

      const hasViolation = !isDomainValid || !isMatchAssigned || matchedBlocked.length > 0;
      const deviceId = studentDevice?.id || (activeSiswa ? `tab-${activeSiswa.id}` : `tab-${Date.now()}`);
      const updatedDevice: PerangkatTabSiswa = {
        id: deviceId,
        kodePerangkat: studentDevice?.kodePerangkat || `TAB-${new Date().getFullYear()}-${String(devices.length + 1).padStart(3, '0')}`,
        siswaId: studentDevice?.siswaId || activeSiswa?.id || loginUsername || 'siswa',
        siswaNama: studentDevice?.siswaNama || activeSiswa?.nama || activeAccount.displayName,
        nisn: studentDevice?.nisn || activeSiswa?.nisn || '',
        kelas: studentDevice?.kelas || activeSiswa?.kelas || '-',
        emailBelajarId: studentDevice?.emailBelajarId || emailEntered,
        merekModel: studentDevice?.merekModel || '',
        serialNumber: studentDevice?.serialNumber || '',
        versiAndroid: studentDevice?.versiAndroid || '',
        statusMdm: studentDevice?.statusMdm || 'Belum Terdaftar',
        statusKepatuhan: hasViolation ? 'Terindikasi Pelanggaran' : 'Patuh',
        lastCheckInAt: now,
        lastCheckInEmail: emailEntered,
        lastUserAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 180) : '',
        installedAppsReported: reportedApps,
        jumlahPeringatan: (studentDevice?.jumlahPeringatan || 0) + (hasViolation ? 1 : 0),
        catatanAdmin: studentDevice?.catatanAdmin || '',
        createdAt: studentDevice?.createdAt || now,
        updatedAt: now
      };

      setDevices((prev) =>
        prev.some((d) => d.id === updatedDevice.id)
          ? prev.map((d) => (d.id === updatedDevice.id ? updatedDevice : d))
          : [updatedDevice, ...prev]
      );
      await dbSaveItem('edu_tabMonitoringDevices', updatedDevice);

      if (hasViolation) {
        const jenis: JenisPelanggaranTab = !isDomainValid
          ? 'Akun Bukan belajar.id'
          : !isMatchAssigned
          ? 'Akun belajar.id Tidak Cocok'
          : 'Percobaan Unduh Aplikasi Terlarang';

        const autoLog: LogPelanggaranTab = {
          id: `log-auto-${Date.now()}`,
          perangkatId: updatedDevice.id,
          kodePerangkat: updatedDevice.kodePerangkat,
          siswaId: updatedDevice.siswaId,
          siswaNama: updatedDevice.siswaNama,
          kelas: updatedDevice.kelas,
          emailBelajarId: emailEntered,
          jenisPelanggaran: jenis,
          aplikasiTerkait: matchedBlocked.join(', '),
          tingkat: matchedBlocked.length > 0 || !isDomainValid ? 'Tinggi' : 'Sedang',
          status: 'Baru',
          deskripsi: !isDomainValid
            ? `Check-in menggunakan akun di luar domain @${normalizeDomain(policySettings.domainWajib)} (${emailEntered}).`
            : !isMatchAssigned
            ? `Email check-in (${emailEntered}) berbeda dari akun belajar.id terdaftar (${updatedDevice.emailBelajarId}).`
            : `Siswa melaporkan aplikasi terlarang terpasang: ${matchedBlocked.join(', ')}.`,
          tindakan: 'Otomatis ditandai sistem untuk peninjauan Admin IT / Wali Kelas.',
          dilaporkanOleh: 'Sistem Check-in Siswa',
          waktuKejadian: now,
          updatedAt: now
        };
        setViolationLogs((prev) => [autoLog, ...prev]);
        await dbSaveItem('edu_tabViolationLogs', autoLog);
        showToast('Check-in tercatat dengan peringatan kepatuhan untuk ditinjau admin.', 'error');
      } else {
        showToast('Check-in berhasil! Perangkat dan akun belajar.id terverifikasi patuh.');
      }
      setCheckInAppsText('');
    } finally {
      setIsSubmittingCheckIn(false);
    }
  };

  // Student / Teacher App request
  const handleSubmitAppRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentAppReq.namaAplikasi.trim() || !studentAppReq.alasan.trim()) {
      showToast('Nama aplikasi dan alasan kebutuhan wajib diisi.', 'error');
      return;
    }
    const now = new Date().toISOString();
    const reqItem: AplikasiPolicyTab = {
      id: `app-req-${Date.now()}`,
      namaAplikasi: studentAppReq.namaAplikasi.trim(),
      packageName: studentAppReq.packageName.trim().toLowerCase() || 'belum.diketahui',
      kategori: studentAppReq.kategori,
      kebijakan: 'Diizinkan (Whitelist)',
      sumber: isSiswa ? 'Permohonan Siswa' : 'Permohonan Guru',
      statusPermohonan: 'Menunggu Persetujuan',
      dimohonOleh: activeAccount.displayName,
      alasan: studentAppReq.alasan.trim(),
      managedGooglePlay: false,
      createdAt: now,
      updatedAt: now
    };
    setAppPolicies((prev) => [reqItem, ...prev]);
    await dbSaveItem('edu_tabAppPolicies', reqItem);
    setStudentAppReq({ namaAplikasi: '', packageName: '', kategori: 'Pendidikan', alasan: '' });
    showToast('Permohonan izin aplikasi dikirim ke Admin untuk ditinjau.');
  };

  // Exports
  const handleExportDevicesExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Inventaris Tab Siswa');
    ws.columns = [
      { header: 'Kode Perangkat', key: 'kode', width: 18 },
      { header: 'Nama Siswa', key: 'nama', width: 28 },
      { header: 'NISN', key: 'nisn', width: 16 },
      { header: 'Kelas', key: 'kelas', width: 14 },
      { header: 'Email belajar.id', key: 'email', width: 32 },
      { header: 'Merek / Model', key: 'model', width: 20 },
      { header: 'Serial Number', key: 'serial', width: 20 },
      { header: 'Android', key: 'android', width: 12 },
      { header: 'Status MDM', key: 'mdm', width: 18 },
      { header: 'Status Kepatuhan', key: 'kepatuhan', width: 22 },
      { header: 'Peringatan', key: 'peringatan', width: 12 },
      { header: 'Check-in Terakhir', key: 'checkin', width: 22 }
    ];
    filteredDevices.forEach((d) => {
      ws.addRow({
        kode: d.kodePerangkat,
        nama: d.siswaNama,
        nisn: d.nisn || '-',
        kelas: d.kelas,
        email: d.emailBelajarId,
        model: d.merekModel || '-',
        serial: d.serialNumber || '-',
        android: d.versiAndroid || '-',
        mdm: d.statusMdm,
        kepatuhan: d.statusKepatuhan,
        peringatan: d.jumlahPeringatan,
        checkin: formatDateTimeId(d.lastCheckInAt)
      });
    });
    const buffer = await wb.xlsx.writeBuffer();
    saveAs(new Blob([buffer]), `monitoring-tab-siswa-${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast('Rekap perangkat berhasil diekspor ke Excel.');
  };

  const handleExportLogsExcel = async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Log Pelanggaran Tab');
    ws.columns = [
      { header: 'Waktu', key: 'waktu', width: 22 },
      { header: 'Siswa', key: 'siswa', width: 26 },
      { header: 'Kelas', key: 'kelas', width: 14 },
      { header: 'Email belajar.id', key: 'email', width: 30 },
      { header: 'Jenis Pelanggaran', key: 'jenis', width: 30 },
      { header: 'Aplikasi Terkait', key: 'app', width: 22 },
      { header: 'Tingkat', key: 'tingkat', width: 12 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Deskripsi', key: 'desc', width: 38 },
      { header: 'Tindakan', key: 'tindakan', width: 28 }
    ];
    filteredLogs.forEach((l) => {
      ws.addRow({
        waktu: formatDateTimeId(l.waktuKejadian),
        siswa: l.siswaNama,
        kelas: l.kelas,
        email: l.emailBelajarId || '-',
        jenis: l.jenisPelanggaran,
        app: l.aplikasiTerkait || '-',
        tingkat: l.tingkat,
        status: l.status,
        desc: l.deskripsi,
        tindakan: l.tindakan || '-'
      });
    });
    const buffer = await wb.xlsx.writeBuffer();
    saveAs(new Blob([buffer]), `log-pelanggaran-tab-${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast('Log pelanggaran berhasil diekspor ke Excel.');
  };

  const handleExportMdmCsv = async () => {
    const headers = ['KodePerangkat', 'NamaSiswa', 'Kelas', 'EmailBelajarId', 'SerialNumber', 'MerekModel', 'OUPath', 'StatusMDM'];
    const lines = [
      headers.join(','),
      ...devices.map((d) =>
        [
          d.kodePerangkat,
          d.siswaNama,
          d.kelas,
          d.emailBelajarId,
          d.serialNumber || '',
          d.merekModel || '',
          settingsDraft.ouPathGoogleAdmin || '/Siswa/Tablet-Sekolah',
          d.statusMdm
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      )
    ];
    saveAs(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }), `bulk-mdm-belajar-id-${new Date().toISOString().slice(0, 10)}.csv`);
    showToast('CSV daftar perangkat belajar.id diunduh.');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(mdmPolicyJsonText);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
      showToast('JSON kebijakan Android Management API disalin.');
    } catch {
      showToast('Gagal menyalin otomatis. Silakan blok teks JSON.', 'error');
    }
  };

  const handleDownloadJson = () => {
    saveAs(
      new Blob([mdmPolicyJsonText], { type: 'application/json;charset=utf-8' }),
      `android-mdm-policy-${normalizeDomain(settingsDraft.domainWajib)}.json`
    );
    showToast('File kebijakan JSON MDM berhasil diunduh.');
  };

  // ==========================================
  // STUDENT VIEW (PORTAL KEPATUHAN PERANGKAT)
  // ==========================================
  if (isSiswa) {
    const allowedApps = appPolicies.filter(
      (a) => a.statusPermohonan === 'Aktif' && a.kebijakan !== 'Diblokir (Blacklist)'
    );
    const blockedApps = appPolicies.filter(
      (a) => a.statusPermohonan === 'Aktif' && a.kebijakan === 'Diblokir (Blacklist)'
    );

    return (
      <div className="space-y-5">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border text-xs font-semibold shadow-xl flex items-center gap-2 ${
              toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                : toast.type === 'info'
                ? 'bg-sky-950/95 border-sky-500/40 text-sky-200'
                : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <span>{toast.message}</span>
          </div>
        )}

        <div className={`${cardCls} rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-400">
              <TabletSmartphone className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Portal Tablet Siswa &amp; Akun belajar.id</h1>
              <p className={`text-xs mt-1 ${mutedText}`}>
                Verifikasi penggunaan tablet sekolah Anda, cek daftar aplikasi yang diizinkan, atau ajukan izin aplikasi belajar baru.
              </p>
            </div>
          </div>
          {studentDevice && (
            <span className={`px-3 py-1.5 rounded-full border text-xs font-bold self-start ${statusKepatuhanBadge(studentDevice.statusKepatuhan)}`}>
              {studentDevice.statusKepatuhan}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Device Check-In */}
          <form onSubmit={handleStudentCheckIn} className={`${cardCls} rounded-2xl p-5 space-y-4`}>
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold">Check-in &amp; Verifikasi Akun belajar.id</h2>
            </div>

            {studentDevice ? (
              <div className={`p-3 rounded-xl border text-xs space-y-1 ${isDark ? 'bg-slate-950/50 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <div><span className={mutedText}>Kode Perangkat:</span> <strong>{studentDevice.kodePerangkat}</strong></div>
                <div><span className={mutedText}>Akun Terdaftar:</span> <strong>{studentDevice.emailBelajarId}</strong></div>
                <div><span className={mutedText}>Check-in Terakhir:</span> {formatDateTimeId(studentDevice.lastCheckInAt)}</div>
              </div>
            ) : (
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs">
                Perangkat Anda belum dipetakan oleh admin. Melakukan check-in akan mendaftarkan perangkat untuk ditinjau.
              </div>
            )}

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>
                Email Akun Google Aktif di Tablet (Wajib @{normalizeDomain(policySettings.domainWajib)})
              </label>
              <input
                type="email"
                value={checkInEmail}
                onChange={(e) => setCheckInEmail(e.target.value)}
                placeholder={`nama@${normalizeDomain(policySettings.domainWajib)}`}
                className={inputCls}
                required
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>
                Aplikasi Tambahan yang Terpasang (Opsional, pisahkan dengan koma)
              </label>
              <textarea
                rows={2}
                value={checkInAppsText}
                onChange={(e) => setCheckInAppsText(e.target.value)}
                placeholder="Contoh: Google Classroom, Google Docs"
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingCheckIn}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmittingCheckIn ? 'Memverifikasi...' : 'Kirim Check-in Perangkat'}
            </button>
          </form>

          {/* App Permission Request */}
          <form onSubmit={handleSubmitAppRequest} className={`${cardCls} rounded-2xl p-5 space-y-4`}>
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-bold">Ajukan Izin Aplikasi Belajar</h2>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Nama Aplikasi</label>
              <input
                type="text"
                value={studentAppReq.namaAplikasi}
                onChange={(e) => setStudentAppReq((p) => ({ ...p, namaAplikasi: e.target.value }))}
                placeholder="Contoh: GeoGebra Graphing Calculator"
                className={inputCls}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Package Name (Opsional)</label>
                <input
                  type="text"
                  value={studentAppReq.packageName}
                  onChange={(e) => setStudentAppReq((p) => ({ ...p, packageName: e.target.value }))}
                  placeholder="org.geogebra.android"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Kategori</label>
                <select
                  value={studentAppReq.kategori}
                  onChange={(e) => setStudentAppReq((p) => ({ ...p, kategori: e.target.value as KategoriAplikasiTab }))}
                  className={inputCls}
                >
                  {KATEGORI_APP_LIST.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Alasan Kebutuhan Pembelajaran</label>
              <textarea
                rows={2}
                value={studentAppReq.alasan}
                onChange={(e) => setStudentAppReq((p) => ({ ...p, alasan: e.target.value }))}
                placeholder="Digunakan untuk tugas mata pelajaran..."
                className={inputCls}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              Kirim Permohonan ke Admin
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`${cardCls} rounded-2xl p-5`}>
            <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4" />
              Aplikasi Diizinkan ({allowedApps.length})
            </h3>
            {allowedApps.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>Belum ada daftar aplikasi yang dipublikasikan admin.</p>
            ) : (
              <div className="space-y-2">
                {allowedApps.map((app) => (
                  <div key={app.id} className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${isDark ? 'bg-slate-950/50 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                    <div>
                      <div className="font-semibold">{app.namaAplikasi}</div>
                      <div className={`text-[10px] ${mutedText}`}>{app.kategori}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${kebijakanBadge(app.kebijakan)}`}>
                      {app.kebijakan}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`${cardCls} rounded-2xl p-5`}>
            <h3 className="text-sm font-bold text-rose-400 flex items-center gap-2 mb-3">
              <ShieldBan className="w-4 h-4" />
              Aplikasi Diblokir / Dilarang ({blockedApps.length})
            </h3>
            {blockedApps.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>Belum ada daftar aplikasi yang diblokir.</p>
            ) : (
              <div className="space-y-2">
                {blockedApps.map((app) => (
                  <div key={app.id} className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${isDark ? 'bg-slate-950/50 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                    <div>
                      <div className="font-semibold">{app.namaAplikasi}</div>
                      <div className={`text-[10px] ${mutedText}`}>{app.alasan}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full border border-rose-500/30 bg-rose-500/15 text-rose-400 text-[10px] font-bold">
                      Diblokir
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // ADMIN / STAFF / GURU / KEPSEK VIEW
  // ==========================================
  return (
    <div className="space-y-5">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border text-xs font-semibold shadow-xl flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
              : toast.type === 'info'
              ? 'bg-sky-950/95 border-sky-500/40 text-sky-200'
              : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className={`${cardCls} rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-400 shrink-0">
            <TabletSmartphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold">Monitoring Tab Siswa (Akun belajar.id)</h1>
            <p className={`text-xs mt-1 max-w-2xl ${mutedText}`}>
              Kelola inventaris tablet siswa, verifikasi akun resmi <strong>@{normalizeDomain(policySettings.domainWajib)}</strong>, atur daftar aplikasi Whitelist/Blacklist, catat pelanggaran, dan ekspor kebijakan MDM untuk memblokir unduhan aplikasi di perangkat Android.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManage && (
            <button
              onClick={() => setShowQuickSetup((v) => !v)}
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                showQuickSetup
                  ? isDark
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : isDark
                  ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-200'
                  : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Setup Cepat
            </button>
          )}
          <button
            onClick={() => printHtmlViaIframe('Pakta Integritas Tablet Siswa', buildPaktaIntegritasHtml(settingsDraft, appPolicies, schoolSettings))}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-200' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'}`}
          >
            <Printer className="w-3.5 h-3.5" />
            Pakta Integritas
          </button>
          <button
            onClick={() => setActiveSubTab('konfigurasi')}
            className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            Pengaturan Mode
          </button>
        </div>
      </div>

      {/* Quick 3-Step Setup Wizard */}
      {canManage && showQuickSetup && (
        <div
          className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
            isDark
              ? 'bg-gradient-to-br from-sky-950/60 via-slate-900/80 to-emerald-950/40 border-sky-500/30'
              : 'bg-gradient-to-br from-sky-50 via-white to-emerald-50 border-sky-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold">Setup Cepat dalam 3 Langkah Mudah</h2>
                <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                  Cukup klik tombol di bawah untuk langsung menyiapkan monitoring tablet siswa tanpa setting rumit.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleRunAllQuickSetup}
                disabled={isQuickSettingUp}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {isQuickSettingUp ? 'Menyiapkan...' : 'Aktifkan Semua Sekaligus'}
              </button>
              <button
                onClick={() => setShowQuickSetup(false)}
                title="Tutup Setup Cepat"
                className={`p-2 rounded-xl border ${isDark ? 'border-white/10 hover:bg-white/10 text-slate-400' : 'border-slate-300 hover:bg-slate-100 text-slate-500'}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Step 1 */}
            <div className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${isDark ? 'bg-slate-950/60 border-white/10' : 'bg-white border-slate-200'}`}>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-sky-400">Langkah 1</span>
                  {devices.length > 0 && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                </div>
                <div className="text-xs font-bold">Ambil Data Siswa</div>
                <p className={`text-[11px] ${mutedText}`}>
                  {devices.length > 0
                    ? `${devices.length} siswa sudah terdaftar di monitoring.`
                    : 'Masukkan semua siswa aktif & buatkan mapping belajar.id otomatis.'}
                </p>
              </div>
              <button
                onClick={handleSyncFromSiswaList}
                className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  devices.length > 0
                    ? isDark
                      ? 'bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {devices.length > 0 ? 'Sinkron Ulang Siswa' : 'Sinkron Semua Siswa'}
              </button>
            </div>

            {/* Step 2 */}
            <div className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${isDark ? 'bg-slate-950/60 border-white/10' : 'bg-white border-slate-200'}`}>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-400">Langkah 2</span>
                  {appPolicies.length > 0 && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                </div>
                <div className="text-xs font-bold">Aturan Aplikasi Standar</div>
                <p className={`text-[11px] ${mutedText}`}>
                  {appPolicies.length > 0
                    ? `${stats.whitelistCount} aplikasi boleh & ${stats.blacklistCount} diblokir.`
                    : 'Otomatis izinkan Classroom/Docs/Chrome & blokir TikTok, IG, Game.'}
                </p>
              </div>
              <button
                onClick={handleLoadRecommendedTemplates}
                className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  appPolicies.length > 0
                    ? isDark
                      ? 'bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {appPolicies.length > 0 ? 'Lengkapi Template App' : 'Pasang Aturan Standar'}
              </button>
            </div>

            {/* Step 3 */}
            <div className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${isDark ? 'bg-slate-950/60 border-white/10' : 'bg-white border-slate-200'}`}>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-400">Langkah 3</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-xs font-bold">Pilih Mode Pengawasan</div>
                <p className={`text-[11px] ${mutedText}`}>
                  Aktif saat ini:{' '}
                  <strong>
                    {activePresetId === 'ketat'
                      ? 'Mode Ketat'
                      : activePresetId === 'sedang'
                      ? 'Mode Sedang'
                      : activePresetId === 'pantau'
                      ? 'Mode Pantau Saja'
                      : 'Kustom'}
                  </strong>
                </p>
              </div>
              <button
                onClick={() => setActiveSubTab('konfigurasi')}
                className="w-full py-2 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Pilih Mode &amp; Panduan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Friendly compact notice */}
      <div
        className={`rounded-2xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
          isDark
            ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
            : 'border-amber-300 bg-amber-50 text-amber-900'
        }`}
      >
        <div className="flex items-start gap-2 text-xs">
          <Info className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
          <p>
            <strong>Info singkat:</strong> Aplikasi ini memantau akun <strong>belajar.id</strong> &amp; laporan siswa otomatis. Untuk mengunci tombol unduh di Play Store tablet, buka tab <strong>Pasang ke Tab &amp; Pengaturan</strong>.
          </p>
        </div>
        <button
          onClick={() => setActiveSubTab('konfigurasi')}
          className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold shrink-0 ${
            isDark
              ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/30 text-amber-200'
              : 'bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-900'
          }`}
        >
          Buka Panduan
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`${cardCls} rounded-2xl p-4`}>
          <div className={`text-[11px] font-semibold flex items-center gap-1.5 ${mutedText}`}>
            <TabletSmartphone className="w-3.5 h-3.5 text-sky-400" />
            Perangkat Terdata
          </div>
          <div className="text-2xl font-bold mt-1.5">{stats.totalDevices}</div>
          <div className={`text-[10px] mt-1 ${mutedText}`}>{stats.mdmRegistered} terdaftar MDM</div>
        </div>
        <div className={`${cardCls} rounded-2xl p-4`}>
          <div className={`text-[11px] font-semibold flex items-center gap-1.5 ${mutedText}`}>
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            Perlu Review / Dikunci
          </div>
          <div className="text-2xl font-bold mt-1.5 text-rose-400">{stats.flaggedDevices}</div>
          <div className={`text-[10px] mt-1 ${mutedText}`}>{stats.openViolations} laporan aktif</div>
        </div>
        <div className={`${cardCls} rounded-2xl p-4`}>
          <div className={`text-[11px] font-semibold flex items-center gap-1.5 ${mutedText}`}>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Whitelist / Blacklist
          </div>
          <div className="text-2xl font-bold mt-1.5">
            <span className="text-emerald-400">{stats.whitelistCount}</span>
            <span className={`text-sm mx-1.5 ${mutedText}`}>/</span>
            <span className="text-rose-400">{stats.blacklistCount}</span>
          </div>
          <div className={`text-[10px] mt-1 ${mutedText}`}>Aturan aplikasi aktif</div>
        </div>
        <div className={`${cardCls} rounded-2xl p-4`}>
          <div className={`text-[11px] font-semibold flex items-center gap-1.5 ${mutedText}`}>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            Permohonan Izin App
          </div>
          <div className="text-2xl font-bold mt-1.5 text-amber-400">{stats.pendingRequests}</div>
          <div className={`text-[10px] mt-1 ${mutedText}`}>Menunggu persetujuan</div>
        </div>
      </div>

      {/* Sub-Tab Bar */}
      <div className={`${cardCls} rounded-2xl p-1.5 flex gap-1.5 overflow-x-auto`}>
        {(
          [
            { id: 'perangkat', label: 'Inventaris & belajar.id', icon: TabletSmartphone, badge: stats.totalDevices },
            { id: 'aplikasi', label: 'Whitelist & Blacklist App', icon: AppWindow, badge: stats.pendingRequests || undefined },
            { id: 'pelanggaran', label: 'Log Pelanggaran', icon: ShieldAlert, badge: stats.openViolations || undefined },
            { id: 'konfigurasi', label: 'Pasang ke Tab & Pengaturan', icon: QrCode }
          ] as { id: MonitoringTabSubTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all ${
                active
                  ? 'bg-sky-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-white hover:bg-white/5'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.badge ? (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-sky-500/20 text-sky-400'}`}>
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* TAB 1: INVENTARIS & AKUN BELAJAR.ID */}
      {activeSubTab === 'perangkat' && (
        <div className={`${cardCls} rounded-2xl p-4 sm:p-5 space-y-4`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={deviceSearch}
                  onChange={(e) => setDeviceSearch(e.target.value)}
                  placeholder="Cari nama siswa, email belajar.id, kode tablet..."
                  className={`${inputCls} pl-8`}
                />
              </div>
              <select
                value={deviceKelasFilter}
                onChange={(e) => setDeviceKelasFilter(e.target.value)}
                className={`${inputCls} w-auto min-w-[130px]`}
              >
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>{k === 'Semua' ? 'Semua Kelas' : k}</option>
                ))}
              </select>
              <select
                value={deviceStatusFilter}
                onChange={(e) => setDeviceStatusFilter(e.target.value as 'Semua' | StatusKepatuhanTab)}
                className={`${inputCls} w-auto min-w-[160px]`}
              >
                <option value="Semua">Semua Status</option>
                {STATUS_KEPATUHAN_LIST.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {canManage && (
                <>
                  <button
                    onClick={handleSyncFromSiswaList}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${isDark ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20' : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sinkron Siswa
                  </button>
                  <button
                    onClick={() => handleBulkMarkMdmRegistered(filteredDevices)}
                    disabled={isBulkMarking || filteredDevices.length === 0}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 ${isDark ? 'border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20' : 'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100'}`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    Tandai Terdaftar
                  </button>
                  <button
                    onClick={openAddDevice}
                    className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Tab
                  </button>
                </>
              )}
              <button
                onClick={() =>
                  printHtmlViaIframe(
                    'Kartu QR Check-in Tablet Siswa',
                    buildBatchQrCardsHtml(filteredDevices, settingsDraft, schoolSettings)
                  )
                }
                disabled={filteredDevices.length === 0}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-200' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'}`}
              >
                <QrCode className="w-3.5 h-3.5 text-sky-400" />
                Kartu QR
              </button>
              <button
                onClick={handleExportDevicesExcel}
                disabled={filteredDevices.length === 0}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-200' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'}`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                Excel
              </button>
            </div>
          </div>

          {filteredDevices.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <TabletSmartphone className={`w-10 h-10 mx-auto ${mutedText}`} />
              <div className="text-sm font-bold">Belum Ada Perangkat Tablet Terdaftar</div>
              <p className={`text-xs max-w-md mx-auto ${mutedText}`}>
                Tambahkan perangkat tablet siswa secara manual atau klik <strong>Sinkron Siswa</strong> untuk memetakan siswa aktif dengan akun belajar.id mereka.
              </p>
              {canManage && (
                <div className="flex justify-center gap-2 pt-1">
                  <button
                    onClick={handleSyncFromSiswaList}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    Sinkron dari Data Siswa
                  </button>
                  <button
                    onClick={openAddDevice}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
                  >
                    Tambah Manual
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-xs">
                <thead className={tableHeadCls}>
                  <tr>
                    <th className="px-3 py-2.5 text-left font-bold">Perangkat &amp; Siswa</th>
                    <th className="px-3 py-2.5 text-left font-bold">Akun belajar.id</th>
                    <th className="px-3 py-2.5 text-left font-bold">MDM &amp; Check-in</th>
                    <th className="px-3 py-2.5 text-left font-bold">Status Kepatuhan</th>
                    <th className="px-3 py-2.5 text-center font-bold">Peringatan</th>
                    <th className="px-3 py-2.5 text-right font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDevices.map((d) => {
                    const emailValid = isValidBelajarIdEmail(d.emailBelajarId, policySettings.domainWajib);
                    return (
                      <tr key={d.id} className={rowBorderCls}>
                        <td className="px-3 py-3">
                          <div className="font-bold">{d.siswaNama}</div>
                          <div className={`text-[10px] ${mutedText}`}>
                            {d.kelas} &bull; {d.kodePerangkat}
                            {d.merekModel ? ` &bull; ${d.merekModel}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1.5">
                            <KeyRound className={`w-3 h-3 shrink-0 ${emailValid ? 'text-emerald-400' : 'text-rose-400'}`} />
                            <span className="font-mono text-[11px]">{d.emailBelajarId}</span>
                          </div>
                          {!emailValid && (
                            <div className="text-[10px] text-rose-400 mt-0.5">Bukan domain @{normalizeDomain(policySettings.domainWajib)}</div>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {canManage ? (
                            <button
                              type="button"
                              onClick={() => handleToggleDeviceMdm(d)}
                              title="Klik untuk ubah status setup tablet"
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-colors ${
                                d.statusMdm === 'Terdaftar MDM'
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                                  : d.statusMdm === 'Menunggu Enroll'
                                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30 hover:bg-amber-500/25'
                                  : isDark
                                  ? 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                              }`}
                            >
                              {d.statusMdm === 'Terdaftar MDM' ? 'Sudah Disetting' : 'Belum Disetting'}
                            </button>
                          ) : (
                            <div className="font-semibold text-[11px]">{d.statusMdm}</div>
                          )}
                          <div className={`text-[10px] mt-1 ${mutedText}`}>Check-in: {formatDateTimeId(d.lastCheckInAt)}</div>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold inline-block ${statusKepatuhanBadge(d.statusKepatuhan)}`}>
                            {d.statusKepatuhan}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={`font-bold ${d.jumlahPeringatan > 0 ? 'text-rose-400' : mutedText}`}>
                            {d.jumlahPeringatan}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              title="QR & Panduan Pasang ke Tablet"
                              onClick={() => setSetupDeviceTarget(d)}
                              className="p-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                            </button>
                            <button
                              title="Cetak Pakta Integritas"
                              onClick={() =>
                                printHtmlViaIframe(
                                  `Pakta Integritas - ${d.siswaNama}`,
                                  buildPaktaIntegritasHtml(settingsDraft, appPolicies, schoolSettings, d)
                                )
                              }
                              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            {canManage && (
                              <>
                                {d.statusKepatuhan === 'Dikunci Admin' ? (
                                  <button
                                    title="Buka Kunci / Tandai Patuh"
                                    onClick={() => handleUpdateDeviceStatus(d, 'Patuh')}
                                    className="p-1.5 rounded-lg hover:bg-emerald-500/20 text-emerald-400"
                                  >
                                    <Unlock className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    title="Kunci / Flag Perangkat"
                                    onClick={() => handleUpdateDeviceStatus(d, 'Dikunci Admin')}
                                    className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  title="Edit Perangkat"
                                  onClick={() => openEditDevice(d)}
                                  className="p-1.5 rounded-lg hover:bg-sky-500/20 text-sky-400"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  title="Hapus Perangkat"
                                  onClick={() => setDeleteConfirm({ type: 'device', id: d.id, label: `${d.siswaNama} (${d.kodePerangkat})` })}
                                  className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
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
          )}
        </div>
      )}

      {/* TAB 2: WHITELIST & BLACKLIST APLIKASI */}
      {activeSubTab === 'aplikasi' && (
        <div className="space-y-4">
          {pendingAppRequests.length > 0 && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-amber-300 text-sm font-bold">
                <Clock className="w-4 h-4" />
                Permohonan Izin Aplikasi Menunggu ({pendingAppRequests.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingAppRequests.map((req) => (
                  <div key={req.id} className={`${cardCls} rounded-xl p-3.5 space-y-2`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold">{req.namaAplikasi}</div>
                        <div className={`text-[10px] font-mono ${mutedText}`}>{req.packageName}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 text-[10px] font-bold">
                        {req.sumber}
                      </span>
                    </div>
                    <p className={`text-[11px] ${mutedText}`}>
                      <strong>Pemohon:</strong> {req.dimohonOleh || '-'} &bull; <strong>Alasan:</strong> {req.alasan}
                    </p>
                    {canManage && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => handleReviewAppRequest(req, true)}
                          className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Setujui (Whitelist)
                        </button>
                        <button
                          onClick={() => handleReviewAppRequest(req, false)}
                          className="flex-1 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                        >
                          <Ban className="w-3.5 h-3.5" /> Tolak (Blokir)
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={`${cardCls} rounded-2xl p-4 sm:p-5 space-y-4`}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    placeholder="Cari nama aplikasi atau package Android..."
                    className={`${inputCls} pl-8`}
                  />
                </div>
                <select
                  value={appPolicyFilter}
                  onChange={(e) => setAppPolicyFilter(e.target.value as 'Semua' | KebijakanAplikasiTab)}
                  className={`${inputCls} w-auto min-w-[180px]`}
                >
                  <option value="Semua">Semua Kebijakan</option>
                  {KEBIJAKAN_APP_LIST.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                {canManage && (
                  <>
                    <button
                      onClick={handleLoadRecommendedTemplates}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${isDark ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20' : 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'}`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Template Rekomendasi
                    </button>
                    <button
                      onClick={openAddApp}
                      className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Aplikasi
                    </button>
                  </>
                )}
              </div>
            </div>

            {canManage && (
              <div className={`rounded-xl border p-3 space-y-2 ${isDark ? 'bg-slate-950/40 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <div className={`text-[11px] font-bold ${mutedText}`}>
                  Tambah Cepat Aplikasi Populer (tanpa perlu hafal kode Android):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EXTRA_QUICK_APP_TEMPLATES.map((tpl) => {
                    const alreadyAdded = appPolicies.some(
                      (a) => a.packageName.toLowerCase() === tpl.packageName.toLowerCase()
                    );
                    const isBlock = tpl.kebijakan === 'Diblokir (Blacklist)';
                    return (
                      <button
                        key={tpl.packageName}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => handleQuickAddApp(tpl)}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold flex items-center gap-1 transition-colors disabled:opacity-45 disabled:cursor-default ${
                          alreadyAdded
                            ? isDark
                              ? 'border-white/10 bg-white/5 text-slate-400'
                              : 'border-slate-200 bg-slate-100 text-slate-500'
                            : isBlock
                            ? 'border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                        }`}
                      >
                        {alreadyAdded ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{tpl.namaAplikasi}</span>
                        <span className="text-[9px] opacity-80">
                          ({isBlock ? 'Blokir' : tpl.kebijakan === 'Dibatasi Jam Belajar' ? 'Batasi' : 'Boleh'})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeAppPolicies.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <AppWindow className={`w-10 h-10 mx-auto ${mutedText}`} />
                <div className="text-sm font-bold">Belum Ada Daftar Kebijakan Aplikasi</div>
                <p className={`text-xs max-w-md mx-auto ${mutedText}`}>
                  Tambahkan aplikasi yang boleh dipasang (Whitelist) atau wajib diblokir (Blacklist) di tablet belajar.id siswa.
                </p>
                {canManage && (
                  <div className="flex justify-center gap-2 pt-1">
                    <button
                      onClick={handleLoadRecommendedTemplates}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                    >
                      Muat Template Rekomendasi
                    </button>
                    <button
                      onClick={openAddApp}
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
                    >
                      Tambah Manual
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-xs">
                  <thead className={tableHeadCls}>
                    <tr>
                      <th className="px-3 py-2.5 text-left font-bold">Aplikasi</th>
                      <th className="px-3 py-2.5 text-left font-bold">Kategori</th>
                      <th className="px-3 py-2.5 text-left font-bold">Kebijakan</th>
                      <th className="px-3 py-2.5 text-left font-bold">Managed Play</th>
                      <th className="px-3 py-2.5 text-left font-bold">Alasan</th>
                      {canManage && <th className="px-3 py-2.5 text-right font-bold">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {activeAppPolicies.map((app) => (
                      <tr key={app.id} className={rowBorderCls}>
                        <td className="px-3 py-3">
                          <div className="font-bold">{app.namaAplikasi}</div>
                          <div className={`text-[10px] font-mono ${mutedText}`}>{app.packageName}</div>
                        </td>
                        <td className="px-3 py-3 text-[11px]">{app.kategori}</td>
                        <td className="px-3 py-3">
                          {canManage ? (
                            <select
                              value={app.kebijakan}
                              onChange={(e) => handleQuickToggleAppPolicy(app, e.target.value as KebijakanAplikasiTab)}
                              className={`px-2 py-1 rounded-lg border text-[10px] font-bold bg-transparent cursor-pointer ${kebijakanBadge(app.kebijakan)}`}
                            >
                              {KEBIJAKAN_APP_LIST.map((k) => (
                                <option key={k} value={k} className="bg-slate-900 text-slate-100">
                                  {k}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${kebijakanBadge(app.kebijakan)}`}>
                              {app.kebijakan}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-[11px]">
                          {app.managedGooglePlay ? (
                            <span className="text-emerald-400 font-semibold">Ya (Force/Available)</span>
                          ) : (
                            <span className={mutedText}>Tidak</span>
                          )}
                        </td>
                        <td className={`px-3 py-3 text-[11px] max-w-xs ${mutedText}`}>{app.alasan}</td>
                        {canManage && (
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => openEditApp(app)}
                                className="p-1.5 rounded-lg hover:bg-sky-500/20 text-sky-400"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirm({ type: 'app', id: app.id, label: app.namaAplikasi })}
                                className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LOG PELANGGARAN & AKTIVITAS */}
      {activeSubTab === 'pelanggaran' && (
        <div className={`${cardCls} rounded-2xl p-4 sm:p-5 space-y-4`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Cari siswa, jenis pelanggaran, aplikasi..."
                  className={`${inputCls} pl-8`}
                />
              </div>
              <select
                value={logTingkatFilter}
                onChange={(e) => setLogTingkatFilter(e.target.value as 'Semua' | TingkatPelanggaranTab)}
                className={`${inputCls} w-auto min-w-[130px]`}
              >
                <option value="Semua">Semua Tingkat</option>
                {TINGKAT_LIST.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <select
                value={logStatusFilter}
                onChange={(e) => setLogStatusFilter(e.target.value as 'Semua' | StatusPelanggaranTab)}
                className={`${inputCls} w-auto min-w-[130px]`}
              >
                <option value="Semua">Semua Status</option>
                {STATUS_LOG_LIST.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowLogModal(true)}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat Pelanggaran
              </button>
              <button
                onClick={handleExportLogsExcel}
                disabled={filteredLogs.length === 0}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-200' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'}`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                Excel
              </button>
              <button
                onClick={() => printHtmlViaIframe('Laporan Pelanggaran Tablet Siswa', buildViolationReportHtml(filteredLogs, schoolSettings))}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10 text-slate-200' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'}`}
              >
                <Printer className="w-3.5 h-3.5" />
                PDF
              </button>
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <ShieldCheck className="w-10 h-10 mx-auto text-emerald-400" />
              <div className="text-sm font-bold">Belum Ada Log Pelanggaran</div>
              <p className={`text-xs max-w-md mx-auto ${mutedText}`}>
                Semua peringatan otomatis dari check-in siswa maupun pencatatan manual guru/admin akan tampil di sini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-xs">
                <thead className={tableHeadCls}>
                  <tr>
                    <th className="px-3 py-2.5 text-left font-bold">Waktu &amp; Siswa</th>
                    <th className="px-3 py-2.5 text-left font-bold">Jenis Pelanggaran</th>
                    <th className="px-3 py-2.5 text-left font-bold">Tingkat</th>
                    <th className="px-3 py-2.5 text-left font-bold">Status</th>
                    <th className="px-3 py-2.5 text-left font-bold">Deskripsi &amp; Tindakan</th>
                    {canManage && <th className="px-3 py-2.5 text-right font-bold">Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className={rowBorderCls}>
                      <td className="px-3 py-3">
                        <div className="font-bold">{log.siswaNama}</div>
                        <div className={`text-[10px] ${mutedText}`}>{log.kelas} &bull; {formatDateTimeId(log.waktuKejadian)}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-[11px]">{log.jenisPelanggaran}</div>
                        {log.aplikasiTerkait && (
                          <div className="text-[10px] text-rose-400 mt-0.5">App: {log.aplikasiTerkait}</div>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${tingkatBadge(log.tingkat)}`}>
                          {log.tingkat}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {canManage ? (
                          <select
                            value={log.status}
                            onChange={(e) => handleUpdateLogStatus(log, e.target.value as StatusPelanggaranTab)}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-bold bg-transparent ${isDark ? 'border-white/20 text-slate-200' : 'border-slate-300 text-slate-800'}`}
                          >
                            {STATUS_LOG_LIST.map((s) => (
                              <option key={s} value={s} className="bg-slate-900 text-slate-100">{s}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-[11px] font-semibold">{log.status}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 max-w-xs">
                        <div className="text-[11px]">{log.deskripsi}</div>
                        {log.tindakan && <div className={`text-[10px] mt-0.5 ${mutedText}`}>Tindakan: {log.tindakan}</div>}
                      </td>
                      {canManage && (
                        <td className="px-3 py-3 text-right">
                          <button
                            onClick={() => setDeleteConfirm({ type: 'log', id: log.id, label: `${log.siswaNama} - ${log.jenisPelanggaran}` })}
                            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PASANG KE TABLET SISWA & PENGATURAN */}
      {activeSubTab === 'konfigurasi' && (
        <div className="space-y-4">
          {/* Progress Bar Banner */}
          <div
            className={`rounded-2xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              isDark
                ? 'bg-gradient-to-r from-sky-950/60 via-slate-900/80 to-emerald-950/40 border-sky-500/30'
                : 'bg-gradient-to-r from-sky-50 via-white to-emerald-50 border-sky-200'
            }`}
          >
            <div className="space-y-2 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-sky-400" />
                  Progres Pengaturan ke Tablet Siswa
                </h2>
                <span className="text-xs font-bold text-emerald-400">
                  {stats.mdmRegistered} / {stats.totalDevices} selesai ({mdmProgressPercent}%)
                </span>
              </div>
              <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${mdmProgressPercent}%` }}
                />
              </div>
              <p className={`text-[11px] ${mutedText}`}>
                Gunakan <strong>Scan QR</strong>, <strong>Pesan WhatsApp</strong>, atau <strong>Checklist di bawah</strong> agar konfigurasi ke setiap tablet selesai dalam hitungan menit.
              </p>
            </div>
            {canManage && stats.totalDevices > 0 && (
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleBulkMarkMdmRegistered(devices)}
                  disabled={isBulkMarking}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  {isBulkMarking ? 'Memproses...' : 'Tandai Semua Selesai'}
                </button>
              </div>
            )}
          </div>

          {/* 3 Easy Ways to Configure Student Tablets */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Cara 1: QR Code Check-in */}
            <div className={`${cardCls} rounded-2xl p-5 flex flex-col justify-between gap-4`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-sky-400">Cara 1 • Paling Cepat</span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 text-[10px] font-bold">
                    Scan QR
                  </span>
                </div>
                <h3 className="text-sm font-bold">Scan QR dari Kamera Tablet</h3>
                <p className={`text-[11px] ${mutedText}`}>
                  Tampilkan QR ini di layar/proyektor atau cetak untuk kelas. Siswa cukup scan untuk langsung masuk check-in.
                </p>
              </div>

              <div className="flex justify-center py-1">
                <QrCodeBox value={portalCheckInUrl} size={150} />
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    printHtmlViaIframe(
                      'Poster QR & Panduan Tablet Siswa',
                      buildQrPanduanHtml(settingsDraft, appPolicies, schoolSettings, portalCheckInUrl)
                    )
                  }
                  className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak Poster QR Kelas
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => copyPlainText(portalCheckInUrl, 'Link check-in tablet berhasil disalin.')}
                    className={`py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                  >
                    <Copy className="w-3 h-3" />
                    Salin Link
                  </button>
                  <button
                    type="button"
                    disabled={devices.length === 0}
                    onClick={() =>
                      printHtmlViaIframe(
                        'Kartu QR Per Siswa',
                        buildBatchQrCardsHtml(devices, settingsDraft, schoolSettings)
                      )
                    }
                    className={`py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 disabled:opacity-50 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                  >
                    <QrCode className="w-3 h-3" />
                    Kartu Siswa
                  </button>
                </div>
              </div>
            </div>

            {/* Cara 2: Share via WhatsApp */}
            <div className={`${cardCls} rounded-2xl p-5 flex flex-col justify-between gap-4`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-400">Cara 2 • Tanpa Ribet</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    Grup WA
                  </span>
                </div>
                <h3 className="text-sm font-bold">Kirim Panduan ke Grup WhatsApp</h3>
                <p className={`text-[11px] ${mutedText}`}>
                  Cocok jika tablet dibawa pulang. Tinggal salin pesan siap kirim lalu tempel ke grup wali murid/kelas.
                </p>
                <div className={`p-3 rounded-xl border text-[11px] leading-relaxed whitespace-pre-line max-h-40 overflow-y-auto ${isDark ? 'bg-slate-950/60 border-white/10 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                  {buildWhatsappGuideText(settingsDraft, appPolicies, schoolSettings)}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    copyPlainText(
                      buildWhatsappGuideText(settingsDraft, appPolicies, schoolSettings),
                      'Pesan panduan WhatsApp siap ditempel ke grup kelas/wali murid.'
                    )
                  }
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Salin Pesan Panduan WA
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => printHtmlViaIframe('Pakta Integritas Tablet Siswa', buildPaktaIntegritasHtml(settingsDraft, appPolicies, schoolSettings))}
                    className={`py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                  >
                    <Printer className="w-3 h-3" />
                    Pakta
                  </button>
                  <button
                    type="button"
                    onClick={handleExportMdmCsv}
                    className={`py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                  >
                    <Download className="w-3 h-3" />
                    File CSV
                  </button>
                </div>
              </div>
            </div>

            {/* Cara 3: Interactive Tablet Checklist */}
            <div className={`${cardCls} rounded-2xl p-5 flex flex-col justify-between gap-4`}>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-amber-400">Cara 3 • Kunci Play Store</span>
                  <span className="text-[10px] font-bold text-amber-400">
                    {setupChecklist.filter(Boolean).length}/{TABLET_SETUP_CHECKLIST_ITEMS.length}
                  </span>
                </div>
                <h3 className="text-sm font-bold flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4 text-amber-400" />
                  Checklist Setting Langsung
                </h3>
                <div className="space-y-2">
                  {TABLET_SETUP_CHECKLIST_ITEMS.map((label, idx) => (
                    <label
                      key={idx}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-[11px] cursor-pointer transition-colors ${
                        setupChecklist[idx]
                          ? isDark
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200 line-through opacity-85'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-800 line-through opacity-85'
                          : isDark
                          ? 'bg-slate-950/40 border-white/10 hover:bg-white/[0.03]'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(setupChecklist[idx])}
                        onChange={() => toggleSetupChecklistItem(idx)}
                        className="w-4 h-4 mt-0.5 accent-emerald-500 rounded shrink-0"
                      />
                      <span className="leading-snug">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className={`px-3 py-2 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${isDark ? 'bg-slate-950/50 border-white/10 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                  <div className="min-w-0">
                    <div className={`text-[10px] font-semibold ${mutedText}`}>Akun Google Admin</div>
                    <div className="font-mono font-bold truncate">{settingsDraft.adminWorkspaceEmail || 'giarh0410@gmail.com'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyPlainText(
                        settingsDraft.adminWorkspaceEmail || 'giarh0410@gmail.com',
                        'Email Google Admin disalin.'
                      )
                    }
                    className="p-1.5 rounded-lg hover:bg-amber-500/20 text-amber-400 shrink-0"
                    title="Salin email Google Admin"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                {(settingsDraft.adminWorkspaceEmail || 'giarh0410@gmail.com').toLowerCase().endsWith('@gmail.com') && (
                  <p className={`text-[10px] leading-snug ${isDark ? 'text-amber-300/90' : 'text-amber-800'}`}>
                    Catatan: Akun <strong>@gmail.com</strong> dipakai untuk mengelola aplikasi ini. Untuk mengunci tablet <strong>@belajar.id</strong> di <strong>admin.google.com</strong>, pastikan akun tersebut terdaftar sebagai admin Google Workspace/MDM sekolah.
                  </p>
                )}
                <a
                  href={`https://admin.google.com/?authuser=${encodeURIComponent(settingsDraft.adminWorkspaceEmail || 'giarh0410@gmail.com')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Google Admin Sekolah
                </a>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyPlainText(
                        buildPlainAppListText(appPolicies, 'whitelist'),
                        'Daftar aplikasi DIIZINKAN berhasil disalin.'
                      )
                    }
                    className={`py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 ${isDark ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20' : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                  >
                    <Copy className="w-3 h-3" />
                    Salin Whitelist
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyPlainText(
                        buildPlainAppListText(appPolicies, 'blacklist'),
                        'Daftar aplikasi DIBLOKIR berhasil disalin.'
                      )
                    }
                    className={`py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 ${isDark ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20' : 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'}`}
                  >
                    <Copy className="w-3 h-3" />
                    Salin Blacklist
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 1-Click Mode Presets */}
          <div className={`${cardCls} rounded-2xl p-5 space-y-3`}>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Zap className="w-4 h-4 text-sky-400" />
                Pilih Mode Pengawasan (Cukup 1 Klik)
              </h2>
              <p className={`text-xs mt-0.5 ${mutedText}`}>
                Pilih salah satu mode siap pakai di bawah ini — semua pengaturan otomatis disimpan.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {POLICY_PRESETS.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={!canManage}
                    onClick={() => handleApplyPreset(preset)}
                    className={`text-left rounded-2xl border p-4 transition-all space-y-2 disabled:opacity-70 ${
                      isSelected
                        ? isDark
                          ? 'border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/40'
                          : 'border-sky-500 bg-sky-50 ring-1 ring-sky-400/40'
                        : isDark
                        ? 'border-white/10 bg-slate-950/40 hover:bg-white/[0.04]'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{preset.nama}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          isSelected
                            ? 'bg-sky-500 text-white border-sky-400'
                            : preset.id === 'ketat'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : isDark
                            ? 'bg-white/5 text-slate-300 border-white/15'
                            : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        {isSelected ? 'Aktif' : preset.badge}
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${mutedText}`}>{preset.deskripsi}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Collapsible Detail Settings */}
          <div className={`${cardCls} rounded-2xl overflow-hidden`}>
            <button
              type="button"
              onClick={() => setShowDetailSettings((v) => !v)}
              className={`w-full px-5 py-3.5 flex items-center justify-between text-left text-xs font-bold transition-colors ${
                isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sky-400" />
                Ubah Aturan Detail (Jam Belajar, Pesan Layar Kunci, Akhiran Email) — Opsional
              </span>
              {showDetailSettings ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showDetailSettings && (
              <form onSubmit={handleSaveSettings} className="px-5 pb-5 pt-3 space-y-4 border-t border-white/10">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Akhiran Email Siswa</label>
                    <input
                      type="text"
                      value={settingsDraft.domainWajib}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, domainWajib: e.target.value }))}
                      placeholder="belajar.id"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Jam Mulai Belajar</label>
                    <input
                      type="time"
                      value={settingsDraft.jamBelajarMulai}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, jamBelajarMulai: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Jam Selesai Belajar</label>
                    <input
                      type="time"
                      value={settingsDraft.jamBelajarSelesai}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, jamBelajarSelesai: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Email Google Admin</label>
                    <input
                      type="email"
                      value={settingsDraft.adminWorkspaceEmail || ''}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, adminWorkspaceEmail: e.target.value }))}
                      placeholder="giarh0410@gmail.com"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Jadwal Lapor Tablet (Setiap ... Hari)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={settingsDraft.intervalCheckInHari}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, intervalCheckInHari: Number(e.target.value) || 3 }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Folder Siswa Google Admin (Opsional)</label>
                    <input
                      type="text"
                      value={settingsDraft.ouPathGoogleAdmin || ''}
                      onChange={(e) => setSettingsDraft((p) => ({ ...p, ouPathGoogleAdmin: e.target.value }))}
                      placeholder="/Siswa/Tablet-Sekolah"
                      className={inputCls}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Pesan Saat Tablet Dikunci</label>
                  <textarea
                    rows={2}
                    value={settingsDraft.pesanLayarKunci || ''}
                    onChange={(e) => setSettingsDraft((p) => ({ ...p, pesanLayarKunci: e.target.value }))}
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {(
                    [
                      { key: 'strictBelajarId', label: 'Wajib pakai akun belajar.id (tolak Gmail pribadi)' },
                      { key: 'blokirPlayStorePribadi', label: 'Batasi Play Store hanya aplikasi yang diizinkan' },
                      { key: 'blokirUnknownSources', label: 'Larang install file APK dari luar Play Store' },
                      { key: 'blokirTambahAkunPribadi', label: 'Larang siswa menambahkan akun Google lain' },
                      { key: 'modeKioskSaatUjian', label: 'Kunci layar tetap di aplikasi ujian saat CBT' }
                    ] as { key: keyof PengaturanPolicyTab; label: string }[]
                  ).map((item) => (
                    <label key={item.key} className="flex items-center gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(settingsDraft[item.key])}
                        onChange={(e) => setSettingsDraft((p) => ({ ...p, [item.key]: e.target.checked }))}
                        className="w-4 h-4 accent-sky-500 rounded"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                {canManage && (
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold"
                  >
                    Simpan Perubahan
                  </button>
                )}
              </form>
            )}
          </div>

          {/* Collapsible Technical JSON MDM Section */}
          <div className={`${cardCls} rounded-2xl overflow-hidden`}>
            <button
              type="button"
              onClick={() => setShowAdvancedMdm((v) => !v)}
              className={`w-full px-5 py-3.5 flex items-center justify-between text-left text-xs font-bold transition-colors ${
                isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2">
                <FileJson className="w-4 h-4 text-emerald-400" />
                Pengaturan Teknis / File JSON MDM (Untuk Operator IT)
              </span>
              {showAdvancedMdm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showAdvancedMdm && (
              <div className="px-5 pb-5 pt-3 space-y-3 border-t border-white/10">
                <p className={`text-[11px] ${mutedText}`}>
                  File ini otomatis mengikuti pilihan mode &amp; daftar aplikasi Anda. Salin atau unduh bila sekolah memakai Android Management API / MDM pihak ketiga.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                  >
                    {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedJson ? 'Disalin' : 'Salin JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh File JSON
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-950 text-emerald-300 border border-white/10 text-[10px] font-mono overflow-x-auto max-h-60">
                  {mdmPolicyJsonText}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* DEVICE MODAL */}
      {showDeviceModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveDevice} className={`${cardCls} w-full max-w-lg rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{editingDevice ? 'Edit Perangkat Tablet Siswa' : 'Tambah Perangkat Tablet Siswa'}</h3>
              <button type="button" onClick={() => setShowDeviceModal(false)} className="p-1 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            {!editingDevice && siswaList.length > 0 && (
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Pilih dari Data Siswa</label>
                <select
                  value={deviceForm.siswaId}
                  onChange={(e) => handleSelectSiswaForDevice(e.target.value)}
                  className={inputCls}
                >
                  <option value="">-- Pilih Siswa (Opsional) --</option>
                  {siswaList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} ({s.kelas})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Kode Perangkat</label>
                <input
                  type="text"
                  value={deviceForm.kodePerangkat}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, kodePerangkat: e.target.value }))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Kelas</label>
                <input
                  type="text"
                  value={deviceForm.kelas}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, kelas: e.target.value }))}
                  className={inputCls}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Nama Siswa</label>
                <input
                  type="text"
                  value={deviceForm.siswaNama}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, siswaNama: e.target.value }))}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Email belajar.id</label>
                <input
                  type="email"
                  value={deviceForm.emailBelajarId}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, emailBelajarId: e.target.value }))}
                  placeholder={`siswa@${normalizeDomain(policySettings.domainWajib)}`}
                  className={inputCls}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Merek / Model</label>
                <input
                  type="text"
                  value={deviceForm.merekModel}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, merekModel: e.target.value }))}
                  placeholder="Samsung Tab A9"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Serial Number</label>
                <input
                  type="text"
                  value={deviceForm.serialNumber}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, serialNumber: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Versi Android</label>
                <input
                  type="text"
                  value={deviceForm.versiAndroid}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, versiAndroid: e.target.value }))}
                  placeholder="Android 14"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Status MDM</label>
                <select
                  value={deviceForm.statusMdm}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, statusMdm: e.target.value as StatusMdmPerangkat }))}
                  className={inputCls}
                >
                  {STATUS_MDM_LIST.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Status Kepatuhan</label>
                <select
                  value={deviceForm.statusKepatuhan}
                  onChange={(e) => setDeviceForm((p) => ({ ...p, statusKepatuhan: e.target.value as StatusKepatuhanTab }))}
                  className={inputCls}
                >
                  {STATUS_KEPATUHAN_LIST.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Catatan Admin</label>
              <textarea
                rows={2}
                value={deviceForm.catatanAdmin}
                onChange={(e) => setDeviceForm((p) => ({ ...p, catatanAdmin: e.target.value }))}
                className={inputCls}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeviceModal(false)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold ${isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'}`}
              >
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* APP POLICY MODAL */}
      {showAppModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveAppPolicy} className={`${cardCls} w-full max-w-md rounded-2xl p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">{editingApp ? 'Edit Aturan Aplikasi' : 'Tambah Aturan Aplikasi'}</h3>
              <button type="button" onClick={() => setShowAppModal(false)} className="p-1 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Nama Aplikasi</label>
              <input
                type="text"
                value={appForm.namaAplikasi}
                onChange={(e) => setAppForm((p) => ({ ...p, namaAplikasi: e.target.value }))}
                placeholder="Google Classroom"
                className={inputCls}
                required
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Android Package Name</label>
              <input
                type="text"
                value={appForm.packageName}
                onChange={(e) => setAppForm((p) => ({ ...p, packageName: e.target.value }))}
                placeholder="com.google.android.apps.classroom"
                className={`${inputCls} font-mono`}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Kategori</label>
                <select
                  value={appForm.kategori}
                  onChange={(e) => setAppForm((p) => ({ ...p, kategori: e.target.value as KategoriAplikasiTab }))}
                  className={inputCls}
                >
                  {KATEGORI_APP_LIST.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Kebijakan</label>
                <select
                  value={appForm.kebijakan}
                  onChange={(e) => setAppForm((p) => ({ ...p, kebijakan: e.target.value as KebijakanAplikasiTab }))}
                  className={inputCls}
                >
                  {KEBIJAKAN_APP_LIST.map((k) => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Alasan / Catatan Kebijakan</label>
              <textarea
                rows={2}
                value={appForm.alasan}
                onChange={(e) => setAppForm((p) => ({ ...p, alasan: e.target.value }))}
                className={inputCls}
              />
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={appForm.managedGooglePlay}
                onChange={(e) => setAppForm((p) => ({ ...p, managedGooglePlay: e.target.checked }))}
                className="w-4 h-4 accent-emerald-500 rounded"
              />
              <span>Pasang otomatis / sediakan lewat Managed Google Play</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAppModal(false)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold ${isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'}`}
              >
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIOLATION LOG MODAL */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveViolationLog} className={`${cardCls} w-full max-w-md rounded-2xl p-5 space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Catat Pelanggaran Tablet Siswa</h3>
              <button type="button" onClick={() => setShowLogModal(false)} className="p-1 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Perangkat / Siswa</label>
              <select
                value={logForm.perangkatId}
                onChange={(e) => setLogForm((p) => ({ ...p, perangkatId: e.target.value }))}
                className={inputCls}
                required
              >
                <option value="">-- Pilih Siswa / Tablet --</option>
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.siswaNama} ({d.kelas}) - {d.kodePerangkat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Jenis Pelanggaran</label>
                <select
                  value={logForm.jenisPelanggaran}
                  onChange={(e) => setLogForm((p) => ({ ...p, jenisPelanggaran: e.target.value as JenisPelanggaranTab }))}
                  className={inputCls}
                >
                  {JENIS_PELANGGARAN_LIST.map((j) => (
                    <option key={j} value={j}>{j}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Tingkat</label>
                <select
                  value={logForm.tingkat}
                  onChange={(e) => setLogForm((p) => ({ ...p, tingkat: e.target.value as TingkatPelanggaranTab }))}
                  className={inputCls}
                >
                  {TINGKAT_LIST.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Aplikasi Terkait (Opsional)</label>
              <input
                type="text"
                value={logForm.aplikasiTerkait}
                onChange={(e) => setLogForm((p) => ({ ...p, aplikasiTerkait: e.target.value }))}
                placeholder="Contoh: Roblox / TikTok"
                className={inputCls}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Deskripsi Kejadian</label>
              <textarea
                rows={2}
                value={logForm.deskripsi}
                onChange={(e) => setLogForm((p) => ({ ...p, deskripsi: e.target.value }))}
                className={inputCls}
                required
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Tindakan Awal</label>
              <input
                type="text"
                value={logForm.tindakan}
                onChange={(e) => setLogForm((p) => ({ ...p, tindakan: e.target.value }))}
                placeholder="Peringatan lisan / koordinasi wali kelas"
                className={inputCls}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowLogModal(false)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold ${isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'}`}
              >
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold">
                Simpan Pelanggaran
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${cardCls} w-full max-w-sm rounded-2xl p-5 space-y-4`}>
            <h3 className="text-sm font-bold text-rose-400">Konfirmasi Hapus</h3>
            <p className={`text-xs ${mutedText}`}>
              Yakin ingin menghapus <strong>{deleteConfirm.label}</strong>? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold ${isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'}`}
              >
                Batal
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
      {/* QUICK PER-STUDENT TABLET SETUP MODAL */}
      {setupDeviceTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${cardCls} w-full max-w-lg rounded-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-sky-400" />
                  Pasang ke Tablet — {setupDeviceTarget.siswaNama}
                </h3>
                <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                  Kelas {setupDeviceTarget.kelas} &bull; Kode {setupDeviceTarget.kodePerangkat}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSetupDeviceTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`rounded-xl border p-4 flex flex-col sm:flex-row items-center gap-4 ${isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
              <QrCodeBox value={buildTabletPortalUrl(setupDeviceTarget)} size={140} />
              <div className="space-y-2.5 flex-1 min-w-0 text-center sm:text-left">
                <div>
                  <div className={`text-[10px] font-bold uppercase ${mutedText}`}>Akun belajar.id Siswa</div>
                  <div className="flex items-center justify-center sm:justify-start gap-1.5 mt-0.5">
                    <span className="font-mono text-xs font-bold break-all">{setupDeviceTarget.emailBelajarId}</span>
                    <button
                      type="button"
                      onClick={() => copyPlainText(setupDeviceTarget.emailBelajarId, 'Email belajar.id disalin.')}
                      className="p-1 rounded-md hover:bg-sky-500/20 text-sky-400 shrink-0"
                      title="Salin email"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <ol className={`list-decimal list-inside text-[11px] space-y-1 text-left ${mutedText}`}>
                  <li>Login akun <strong>belajar.id</strong> di atas pada tablet.</li>
                  <li>Matikan izin install APK dari luar Play Store.</li>
                  <li>Scan QR ini dari kamera tablet untuk check-in.</li>
                </ol>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  copyPlainText(
                    buildWhatsappGuideText(settingsDraft, appPolicies, schoolSettings, setupDeviceTarget),
                    `Pesan WA untuk ${setupDeviceTarget.siswaNama} disalin.`
                  )
                }
                className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Salin Panduan WA
              </button>
              <button
                type="button"
                onClick={() =>
                  printHtmlViaIframe(
                    `Kartu Setup Tablet - ${setupDeviceTarget.siswaNama}`,
                    buildQrPanduanHtml(
                      settingsDraft,
                      appPolicies,
                      schoolSettings,
                      buildTabletPortalUrl(setupDeviceTarget),
                      setupDeviceTarget
                    )
                  )
                }
                className={`py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Kartu Siswa
              </button>
            </div>

            {canManage && (
              <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleDeviceMdm(setupDeviceTarget, setupDeviceTarget.statusMdm === 'Terdaftar MDM' ? 'Belum Terdaftar' : 'Terdaftar MDM')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                    setupDeviceTarget.statusMdm === 'Terdaftar MDM'
                      ? isDark
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'
                      : 'bg-sky-600 hover:bg-sky-500 text-white'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {setupDeviceTarget.statusMdm === 'Terdaftar MDM'
                    ? 'Sudah Disetting di Tablet'
                    : 'Tandai Sudah Disetting di Tablet'}
                </button>
                <button
                  type="button"
                  onClick={() => setSetupDeviceTarget(null)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold ${isDark ? 'border-white/15 hover:bg-white/5' : 'border-slate-300 hover:bg-slate-100'}`}
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
