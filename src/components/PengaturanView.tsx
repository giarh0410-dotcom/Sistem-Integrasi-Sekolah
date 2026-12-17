import React, { useState, useRef } from 'react';
import { 
  Building2, 
  Image as ImageIcon, 
  Upload, 
  Save, 
  CheckCircle2, 
  RotateCcw, 
  Sparkles, 
  School, 
  Phone, 
  Mail, 
  Globe, 
  MapPin, 
  UserCheck, 
  Award, 
  Calendar,
  CreditCard,
  Laptop,
  Check,
  FileText,
  Cloud,
  Loader2,
  LogIn,
  ExternalLink,
  ShieldAlert,
  AlertCircle,
  Database,
  RefreshCw,
  MessageSquare,
  Key,
  Eye,
  EyeOff,
  Send,
  Smartphone,
  Copy,
  Zap,
  Sliders,
  Clock,
  Timer,
  Layers,
  Download,
  UploadCloud,
  FileSpreadsheet,
  Link2,
  Code2,
  ShieldCheck,
  LogOut,
  Server,
  HardDrive,
  Share2,
  Lock,
  KeyRound
} from 'lucide-react';
import {
  SchoolSettings,
  Siswa,
  Guru,
  Staf,
  RombelKelas,
  MataPelajaranItem,
  AbsensiSiswaHarian,
  AbsensiSiswaKelas,
  FonnteConfig,
  PengaturanSubTab,
  EkstrakurikulerItem,
  AbsensiGuru,
  BankSoal,
  UjianCBT,
  HasilUjian,
  AdministrasiGuru,
  TagihanKeuangan,
  TransaksiKeuangan,
  TarifBiaya,
  GajiPembayaran,
  RaporSiswa,
  RaporTahfidzSiswa,
  TujuanPembelajaranRapor,
  KokurikulerItem,
  BukuPerpustakaan,
  PeminjamanBuku,
  RekapNilaiSemesterSiswa
} from '../types/school';
import {
  FIREBASE_AUTHORIZED_DOMAINS_URL,
  GOOGLE_OAUTH_AUDIENCE_URL,
  googleSignIn,
  googleSignOut,
  isOAuthAccessBlockedError,
  isUnauthorizedDomainError
} from '../lib/firebase';
import { getFonnteDeviceStatus, sendFonnteMessage, FonnteDeviceStatus } from '../lib/fonnte';
import { safeRestoreStorageValue, safeSetStorageItem, unwrapStoredString } from '../utils/safeStorage';
import {
  ALL_DB_COLLECTIONS,
  buildShareableSheetsLink,
  buildSpreadsheetUrl,
  createOrSyncFullDatabaseSpreadsheet,
  extractSpreadsheetId,
  FullSnapshotPayload,
  getRecommendedAppsScriptCode,
  getSheetsDbConfig,
  hasSheetsAppsScriptBridge,
  hasSheetsOAuthToken,
  loadFullSnapshotFromSpreadsheet,
  normalizeAppsScriptUrl,
  saveSheetsDbConfig,
  SheetsDatabaseConfig
} from '../lib/sheetsDatabase';
import { invalidateBackendStatusCache, pullAllCollectionsFromFirestoreDirect, dbSaveItem } from '../lib/firebaseSync';
import {
  ALL_SERVER_SYNC_COLLECTIONS,
  buildShareableVercelServerLink,
  DEFAULT_REMOTE_SERVER_URL,
  fetchServerDbStatus,
  fetchServerFullSnapshot,
  FIRESTORE_DATABASE_ID,
  getConfiguredServerApiUrl,
  getServerDbOverride,
  normalizeServerApiUrl,
  pushServerFullSnapshot,
  SERVER_OWNER_EMAIL,
  ServerDbStatusResponse,
  setConfiguredServerApiUrl,
  setServerDbOverride,
  VERCEL_APP_URL
} from '../lib/serverDatabase';
import { GoogleSignInButton } from './GoogleSignInButton';
import { WorkspaceConfirmModal, WorkspaceConfirmAction } from './WorkspaceConfirmModal';
import { compressImageFile, compressBase64String, formatBytes } from '../utils/imageCompressor';
import {
  evaluatePasswordStrength,
  hasCustomAdminPassword,
  hashAdminPassword,
  verifyAdminPassword
} from '../lib/adminAuth';
import { PengaturanTampilanSection } from './PengaturanTampilanSection';

interface PengaturanViewProps {
  schoolSettings: SchoolSettings;
  setSchoolSettings: React.Dispatch<React.SetStateAction<SchoolSettings>>;
  currentRole?: string;
  userGoogleToken?: string;
  setUserGoogleToken?: (token: string) => void;
  userEmail?: string;
  setUserEmail?: (email: string) => void;
  siswaList?: Siswa[];
  guruList?: Guru[];
  stafList?: Staf[];
  rombelList?: RombelKelas[];
  mapelList?: MataPelajaranItem[];
  absensiHarian?: AbsensiSiswaHarian[];
  absensiKelasList?: AbsensiSiswaKelas[];
  ekskulList?: EkstrakurikulerItem[];
  absensiGuruList?: AbsensiGuru[];
  bankSoalList?: BankSoal[];
  ujianList?: UjianCBT[];
  hasilUjianList?: HasilUjian[];
  administrasiList?: AdministrasiGuru[];
  tagihanList?: TagihanKeuangan[];
  transaksiList?: TransaksiKeuangan[];
  tarifBiayaList?: TarifBiaya[];
  gajiList?: GajiPembayaran[];
  raporList?: RaporSiswa[];
  raporTahfidzList?: RaporTahfidzSiswa[];
  tujuanPembelajaranList?: TujuanPembelajaranRapor[];
  kokurikulerList?: KokurikulerItem[];
  bukuPerpustakaanList?: BukuPerpustakaan[];
  peminjamanBukuList?: PeminjamanBuku[];
  nilaiSemesterList?: RekapNilaiSemesterSiswa[];
  onHydrateFromSpreadsheet?: (collections: Record<string, any[]>) => void;
  activeSubTab: PengaturanSubTab;
  setActiveSubTab: (tab: PengaturanSubTab) => void;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  setColorTheme?: (theme: string) => void;
}

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  schoolSettings,
  setSchoolSettings,
  currentRole,
  userGoogleToken,
  setUserGoogleToken,
  userEmail,
  setUserEmail,
  siswaList,
  guruList,
  stafList,
  rombelList,
  mapelList,
  absensiHarian,
  absensiKelasList,
  ekskulList,
  absensiGuruList,
  bankSoalList,
  ujianList,
  hasilUjianList,
  administrasiList,
  tagihanList,
  transaksiList,
  tarifBiayaList,
  gajiList,
  raporList,
  raporTahfidzList,
  tujuanPembelajaranList,
  kokurikulerList,
  bukuPerpustakaanList,
  peminjamanBukuList,
  nilaiSemesterList,
  onHydrateFromSpreadsheet,
  activeSubTab,
  setActiveSubTab,
  theme,
  setTheme,
  setColorTheme
}) => {
  const [formData, setFormData] = useState<SchoolSettings>({ ...schoolSettings });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupFileInputRef = useRef<HTMLInputElement>(null);
  const [systemFeedback, setSystemFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmRestoreDemo, setConfirmRestoreDemo] = useState(false);
  const [pendingBackupData, setPendingBackupData] = useState<Record<string, unknown> | null>(null);

  // Google Spreadsheet Database Config State
  const [sheetsConfig, setSheetsConfig] = useState<SheetsDatabaseConfig>(() => getSheetsDbConfig());
  const [sheetIdInput, setSheetIdInput] = useState<string>(() => getSheetsDbConfig().spreadsheetId || schoolSettings.googleSyncSpreadsheetId || '');
  const [appsScriptInput, setAppsScriptInput] = useState<string>(() => getSheetsDbConfig().appsScriptUrl || schoolSettings.sheetsAppsScriptUrl || '');
  const [showAppsScriptGuide, setShowAppsScriptGuide] = useState(false);
  const [sheetsBusy, setSheetsBusy] = useState(false);
  const [sheetsAuthBusy, setSheetsAuthBusy] = useState(false);
  const [sheetsFeedback, setSheetsFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    unauthorizedHost?: string;
    oauthTestingBlocked?: boolean;
  } | null>(null);
  const [workspaceConfirm, setWorkspaceConfirm] = useState<WorkspaceConfirmAction | null>(null);

  // Centralized Server Database State
  const [serverStatus, setServerStatus] = useState<ServerDbStatusResponse | null>(null);
  const [serverLoading, setServerLoading] = useState(false);
  const [serverBusy, setServerBusy] = useState(false);
  const [serverFeedback, setServerFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [serverUrlInput, setServerUrlInput] = useState<string>(
    () => getConfiguredServerApiUrl() || schoolSettings.serverApiUrl || DEFAULT_REMOTE_SERVER_URL
  );

  const refreshServerStatus = async () => {
    setServerLoading(true);
    try {
      const status = await fetchServerDbStatus();
      setServerStatus(status);
    } catch (err: any) {
      setServerStatus({
        enabled: false,
        connected: false,
        error: err?.message || 'Tidak dapat menghubungi server',
      });
    } finally {
      setServerLoading(false);
    }
  };

  React.useEffect(() => {
    if (activeSubTab === 'database_sheets' || activeSubTab === 'sistem') {
      void refreshServerStatus();
    }
  }, [activeSubTab]);

  React.useEffect(() => {
    const syncListener = () => {
      const latest = getSheetsDbConfig();
      setSheetsConfig(latest);
      if (latest.spreadsheetId) setSheetIdInput(latest.spreadsheetId);
      if (latest.appsScriptUrl !== undefined) setAppsScriptInput(latest.appsScriptUrl);
    };
    const syncServerUrlListener = () => {
      const activeRemote = getConfiguredServerApiUrl();
      if (activeRemote) {
        setServerUrlInput(activeRemote);
      }
    };
    window.addEventListener('edu-sheets-config-updated', syncListener);
    window.addEventListener('edu-server-url-changed', syncServerUrlListener);
    return () => {
      window.removeEventListener('edu-sheets-config-updated', syncListener);
      window.removeEventListener('edu-server-url-changed', syncServerUrlListener);
    };
  }, []);

  // Fonnte Token local testing & editing state
  const [showFonnteToken, setShowFonnteToken] = useState(false);
  const [isCheckingFonnte, setIsCheckingFonnte] = useState(false);
  const [fonnteDeviceStatus, setFonnteDeviceStatus] = useState<FonnteDeviceStatus | null>(null);
  const [testPhoneTarget, setTestPhoneTarget] = useState('081298765432');
  const [testMessageText, setTestMessageText] = useState('Halo, ini adalah pesan uji coba integrasi Token Fonnte WhatsApp Gateway dari SMP Modern Al Fakhir.');
  const [sendingTestWA, setSendingTestWA] = useState(false);

  // Admin Password Change state
  const [currentAdminPass, setCurrentAdminPass] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [confirmAdminPass, setConfirmAdminPass] = useState('');
  const [showCurrentAdminPass, setShowCurrentAdminPass] = useState(false);
  const [showNewAdminPass, setShowNewAdminPass] = useState(false);
  const [showConfirmAdminPass, setShowConfirmAdminPass] = useState(false);
  const [adminPassBusy, setAdminPassBusy] = useState(false);
  const [adminPassFeedback, setAdminPassFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Synchronize internal form state when prop settings change
  React.useEffect(() => {
    setFormData({ ...schoolSettings });
  }, [schoolSettings]);

  const normalizedCurrentRole = (unwrapStoredString(currentRole) || 'siswa').toLowerCase();

  if (normalizedCurrentRole !== 'admin') {
    return (
      <div className="bg-[#121212] border border-red-950/50 rounded-2xl p-10 text-center max-w-xl mx-auto space-y-6 my-16 shadow-2xl">
        <div className="w-16 h-16 rounded-full bg-red-950/40 text-red-500 flex items-center justify-center mx-auto border border-red-900/40">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-white">Akses Terbatas: Hanya Admin</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Halaman pengaturan sistem, identitas sekolah, dan konfigurasi sinkronisasi Google Drive hanya diperuntukkan bagi akun dengan peran <strong>ADMIN</strong>.
          </p>
        </div>
        <div className="pt-2">
          <p className="text-[10px] text-slate-500">
            Peran Anda saat ini: <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold uppercase">{normalizedCurrentRole || 'Siswa'}</span>
          </p>
        </div>
      </div>
    );
  }

  // Preset Logos List
  const presetLogos = [
    {
      id: 'tutwuri',
      nama: 'Tut Wuri Handayani (Kemendikdasmen)',
      url: 'https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=150&auto=format&fit=crop&q=80',
      tag: 'Kementerian'
    },
    {
      id: 'shield_gold',
      nama: 'Perisai Gold Pendidikan',
      url: 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=150&auto=format&fit=crop&q=80',
      tag: 'Prestasi'
    },
    {
      id: 'torch_blue',
      nama: 'Obor Cendekia Biru',
      url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=150&auto=format&fit=crop&q=80',
      tag: 'Akademik'
    },
    {
      id: 'crest_emerald',
      nama: 'Emblem Hijau Islami/Modren',
      url: 'https://images.unsplash.com/photo-1562774053-701939374585?w=150&auto=format&fit=crop&q=80',
      tag: 'Nasional'
    }
  ];

  const handleInputChange = (field: keyof SchoolSettings, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSchoolSettings(prev => ({
      ...prev,
      ...formData,
      adminPasswordHash: prev.adminPasswordHash,
      adminPasswordUpdatedAt: prev.adminPasswordUpdatedAt
    }));
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 4000);
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminPassFeedback(null);

    const cur = currentAdminPass.trim();
    const next = newAdminPass.trim();
    const conf = confirmAdminPass.trim();

    if (!cur) {
      setAdminPassFeedback({ type: 'error', text: 'Masukkan kata sandi Admin saat ini terlebih dahulu.' });
      return;
    }
    if (next.length < 6) {
      setAdminPassFeedback({ type: 'error', text: 'Kata sandi baru minimal harus terdiri dari 6 karakter.' });
      return;
    }
    if (next !== conf) {
      setAdminPassFeedback({ type: 'error', text: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }
    if (next === cur) {
      setAdminPassFeedback({ type: 'error', text: 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.' });
      return;
    }

    setAdminPassBusy(true);
    try {
      const validCurrent = await verifyAdminPassword(cur, schoolSettings);
      if (!validCurrent) {
        setAdminPassFeedback({ type: 'error', text: 'Kata sandi saat ini tidak sesuai. Periksa kembali lalu coba lagi.' });
        return;
      }

      const nextHash = await hashAdminPassword(next);
      const updatedAt = new Date().toISOString();
      const nextSettings: SchoolSettings = {
        ...schoolSettings,
        adminPasswordHash: nextHash,
        adminPasswordUpdatedAt: updatedAt
      };

      setSchoolSettings(nextSettings);
      setFormData(nextSettings);
      safeSetStorageItem('edu_schoolSettings', JSON.stringify(nextSettings));

      try {
        await dbSaveItem('edu_schoolSettings', { id: 'current', ...nextSettings });
      } catch (syncErr) {
        console.warn('Sinkronisasi password admin tertunda:', syncErr);
      }

      setCurrentAdminPass('');
      setNewAdminPass('');
      setConfirmAdminPass('');
      setAdminPassFeedback({
        type: 'success',
        text: 'Password Admin berhasil diperbarui dan disinkronkan. Kata sandi bawaan sebelumnya otomatis dinonaktifkan.'
      });
    } catch {
      setAdminPassFeedback({
        type: 'error',
        text: 'Terjadi kesalahan saat memproses perubahan kata sandi. Silakan coba lagi.'
      });
    } finally {
      setAdminPassBusy(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar yang valid (PNG, JPG, WEBP, SVG).');
      return;
    }

    try {
      const res = await compressImageFile(file, {
        maxWidth: 320,
        maxHeight: 320,
        quality: 0.85,
        targetMaxKB: 35,
        removeLightBg: true,
      });
      setFormData(prev => ({ ...prev, logoUrl: res.dataUrl }));
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err) {
      console.error(err);
      const reader = new FileReader();
      reader.onload = (ev) => {
        setFormData(prev => ({ ...prev, logoUrl: ev.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
    if (e.target) e.target.value = '';
  };

  const handleResetLogo = () => {
    setFormData(prev => ({
      ...prev,
      logoUrl: 'https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?w=150&auto=format&fit=crop&q=80'
    }));
  };

  return (
    <div className="space-y-6">
      
      {/* Save Success Toast Banner */}
      {savedSuccess && (
        <div className="p-4 bg-emerald-950/90 border border-emerald-500/50 rounded-2xl text-emerald-200 text-xs font-bold flex items-center justify-between gap-3 shadow-xl animate-fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>Berhasil menyimpan Pengaturan Sekolah &amp; Tampilan! Perubahan langsung diterapkan ke seluruh sistem.</span>
          </div>
          <button onClick={() => setSavedSuccess(false)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* SUBTAB 1: IDENTITAS SEKOLAH FORM */}
      {activeSubTab === 'identitas' && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-[#121212] border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            
            {/* Section 1: Profil Utama */}
            <div>
              <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2 mb-4">
                <School className="w-4 h-4" /> Profil Utama Sekolah
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-300 block mb-1">Nama Resmi Sekolah / Satuan Pendidikan *</label>
                  <input
                    type="text"
                    required
                    value={formData.namaSekolah || ''}
                    onChange={e => handleInputChange('namaSekolah', e.target.value)}
                    placeholder="Contoh: SMA PERMATA BANGSA"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">NPSN (Nomor Pokok Sekolah Nasional) *</label>
                  <input
                    type="text"
                    required
                    value={formData.npsn || ''}
                    onChange={e => handleInputChange('npsn', e.target.value)}
                    placeholder="Contoh: 20109876"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-mono font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Bentuk Pendidikan</label>
                  <select
                    value={formData.bentukPendidikan || 'SMA'}
                    onChange={e => handleInputChange('bentukPendidikan', e.target.value)}
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="SMA">SMA (Sekolah Menengah Atas)</option>
                    <option value="SMK">SMK (Sekolah Menengah Kejuruan)</option>
                    <option value="MA">MA (Madrasah Aliyah)</option>
                    <option value="SMP">SMP (Sekolah Menengah Pertama)</option>
                    <option value="MTs">MTs (Madrasah Tsanawiyah)</option>
                    <option value="SD">SD / MI</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Status Sekolah</label>
                  <select
                    value={formData.statusSekolah || 'Swasta'}
                    onChange={e => handleInputChange('statusSekolah', e.target.value)}
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Swasta">Swasta</option>
                    <option value="Negeri">Negeri</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Status Akreditasi</label>
                  <input
                    type="text"
                    value={formData.akreditasi || ''}
                    onChange={e => handleInputChange('akreditasi', e.target.value)}
                    placeholder="A (Unggul)"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Alamat & Kontak */}
            <div>
              <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2 mb-4">
                <MapPin className="w-4 h-4" /> Alamat & Kontak Resmi
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-300 block mb-1">Jalan / Alamat Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={formData.alamat || ''}
                    onChange={e => handleInputChange('alamat', e.target.value)}
                    placeholder="Jl. Education No. 123"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">RT / RW</label>
                  <input
                    type="text"
                    value={formData.rtRw || ''}
                    onChange={e => handleInputChange('rtRw', e.target.value)}
                    placeholder="005 / 002"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Kelurahan / Desa</label>
                  <input
                    type="text"
                    value={formData.kelurahan || ''}
                    onChange={e => handleInputChange('kelurahan', e.target.value)}
                    placeholder="Kebayoran Baru"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Kecamatan</label>
                  <input
                    type="text"
                    value={formData.kecamatan || ''}
                    onChange={e => handleInputChange('kecamatan', e.target.value)}
                    placeholder="Kebayoran Baru"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Kota / Kabupaten</label>
                  <input
                    type="text"
                    value={formData.kotaKabupaten || ''}
                    onChange={e => handleInputChange('kotaKabupaten', e.target.value)}
                    placeholder="Kota Jakarta Selatan"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Provinsi</label>
                  <input
                    type="text"
                    value={formData.provinsi || ''}
                    onChange={e => handleInputChange('provinsi', e.target.value)}
                    placeholder="DKI Jakarta"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Kode Pos</label>
                  <input
                    type="text"
                    value={formData.kodePos || ''}
                    onChange={e => handleInputChange('kodePos', e.target.value)}
                    placeholder="12110"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-mono font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Nomor Telepon / WA Center</label>
                  <input
                    type="text"
                    value={formData.telepon || ''}
                    onChange={e => handleInputChange('telepon', e.target.value)}
                    placeholder="(021) 555-0199"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-mono font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Email Resmi Sekolah</label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={e => handleInputChange('email', e.target.value)}
                    placeholder="info@permatabangsa.sch.id"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Website Sekolah</label>
                  <input
                    type="text"
                    value={formData.website || ''}
                    onChange={e => handleInputChange('website', e.target.value)}
                    placeholder="https://permatabangsa.sch.id"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Pimpinan & Tahun Ajaran */}
            <div>
              <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2 mb-4">
                <UserCheck className="w-4 h-4" /> Pimpinan Sekolah & Tahun Ajaran
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Nama Kepala Sekolah (Lengkap Gelar)</label>
                  <input
                    type="text"
                    value={formData.kepalaSekolah || ''}
                    onChange={e => handleInputChange('kepalaSekolah', e.target.value)}
                    placeholder="Dr. H. Ahmad Dahlan, M.Pd."
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">NUPTK Kepala Sekolah</label>
                  <input
                    type="text"
                    value={formData.nipKepalaSekolah || ''}
                    onChange={e => handleInputChange('nipKepalaSekolah', e.target.value)}
                    placeholder="197501152000031001"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-mono font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">No. WhatsApp Kepala Sekolah</label>
                  <input
                    type="text"
                    value={formData.teleponKepsek || ''}
                    onChange={e => handleInputChange('teleponKepsek', e.target.value)}
                    placeholder="081298765432"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Tahun Ajaran Aktif</label>
                  <input
                    type="text"
                    value={formData.tahunAjaran || ''}
                    onChange={e => handleInputChange('tahunAjaran', e.target.value)}
                    placeholder="2026/2027"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Semester Aktif</label>
                  <select
                    value={formData.semesterAktif || 'Ganjil'}
                    onChange={e => handleInputChange('semesterAktif', e.target.value)}
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Ganjil">Semester Ganjil</option>
                    <option value="Genap">Semester Genap</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Nama Kasir (Untuk Kuitansi)</label>
                  <input
                    type="text"
                    value={formData.namaKasir || ''}
                    onChange={e => handleInputChange('namaKasir', e.target.value)}
                    placeholder="Contoh: Bendahara TU"
                    className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-bold text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2 pt-2 border-t border-slate-800/80">
                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={!!formData.hideQuickDemoLogin}
                      onChange={e => {
                        const val = e.target.checked;
                        setFormData(prev => ({ ...prev, hideQuickDemoLogin: val }));
                      }}
                      className="w-4 h-4 rounded bg-[#181818] border-slate-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-zinc-900 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-white block">Sembunyikan Menu Akses Cepat / Akun Demo di Halaman Login</span>
                      <span className="text-[11px] text-slate-400 block">Hilangkan tombol pilihan login cepat/demo (Kepala Sekolah, Admin, Guru, dll.) dari halaman utama login untuk keamanan produksi.</span>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Bottom Form Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="submit"
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-blue-600/30"
              >
                <Save className="w-4 h-4" /> Simpan Identitas Sekolah
              </button>
            </div>

          </div>
        </form>
      )}

      {/* SUBTAB 2: GANTI LOGO SEKOLAH */}
      {activeSubTab === 'logo' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column: Upload & Options */}
          <div className="lg:col-span-2 bg-[#121212] border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            
            <div>
              <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2 mb-3">
                <Upload className="w-4 h-4" /> Upload Logo Baru Sekolah
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Unggah gambar logo sekolah dari komputer/HP Anda. Format yang didukung: PNG, JPG, WEBP, atau SVG.
              </p>

              {/* Hidden File Input */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*"
                className="hidden"
              />

              {/* Dropzone Container */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-blue-500 bg-[#181818] hover:bg-slate-800/60 rounded-2xl p-8 text-center cursor-pointer transition-all space-y-3 group"
              >
                <div className="w-14 h-14 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex items-center justify-center mx-auto text-blue-400 group-hover:scale-110 transition-all">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Klik untuk Pilih Gambar Logo dari Perangkat</p>
                  <p className="text-[10px] text-slate-500 mt-1">Disarankan gambar berlatar transparan (.PNG) ukuran persegi (1:1)</p>
                </div>
              </div>
            </div>

            {/* Custom URL Option */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="text-xs font-bold text-slate-300 block">Atau Masukkan URL Gambar Logo Online:</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.logoUrl}
                  onChange={e => handleInputChange('logoUrl', e.target.value)}
                  placeholder="https://domain-sekolah.sch.id/logo.png"
                  className="flex-1 p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleResetLogo}
                  className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all border border-slate-700 shrink-0"
                  title="Kembalikan Logo Default"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>
            </div>

            {/* Preset Logos Library */}
            <div className="pt-2 border-t border-slate-800 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" /> Pilihan Preset Logo Standar Pendidikan
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {presetLogos.map(preset => {
                  const isSelected = formData.logoUrl === preset.url;
                  return (
                    <div
                      key={preset.id}
                      onClick={() => setFormData(prev => ({ ...prev, logoUrl: preset.url }))}
                      className={`p-3 bg-[#181818] rounded-xl border cursor-pointer transition-all space-y-2 relative group text-center ${
                        isSelected
                          ? 'border-blue-500 bg-blue-950/20 ring-2 ring-blue-500/40'
                          : 'border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center text-[9px]">
                          ✓
                        </span>
                      )}
                      <img
                        src={preset.url}
                        alt={preset.nama}
                        className="w-12 h-12 object-contain mx-auto rounded-lg bg-white/10 p-1"
                      />
                      <div>
                        <div className="text-[11px] font-bold text-white line-clamp-1">{preset.nama}</div>
                        <span className="text-[9px] text-slate-500 uppercase font-semibold block mt-0.5">{preset.tag}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleSave}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-blue-600/30"
              >
                <Save className="w-4 h-4" /> Simpan Perubahan Logo
              </button>
            </div>

          </div>

          {/* Right Column: Live Preview Cards */}
          <div className="space-y-4">
            <div className="bg-[#121212] border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
                <Sparkles className="w-4 h-4 text-amber-400" /> Live Preview Logo Sekolah
              </h3>

              {/* Header Preview */}
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 font-bold uppercase">1. Tampilan Header Aplikasi:</span>
                <div className="p-3 bg-[#0A0A0A] rounded-xl border border-slate-800 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white/10 border border-slate-700 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                    <img src={formData.logoUrl} alt="Logo Preview" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase">{formData.namaSekolah}</h4>
                    <p className="text-[9px] text-slate-500">NPSN: {formData.npsn} • Akreditasi {formData.akreditasi}</p>
                  </div>
                </div>
              </div>

              {/* Student Card Preview */}
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 font-bold uppercase">2. Tampilan KOP Kartu Peserta Ujian:</span>
                <div className="p-3 bg-white text-slate-900 rounded-xl border border-slate-300 space-y-2">
                  <div className="flex items-center gap-2.5 border-b border-slate-300 pb-2">
                    <img src={formData.logoUrl} alt="Logo Kartu" className="w-8 h-8 object-contain shrink-0" />
                    <div>
                      <h5 className="text-[11px] font-black uppercase leading-tight">{formData.namaSekolah}</h5>
                      <p className="text-[8px] font-bold text-slate-600">KARTU UJIAN CBT • T.A {formData.tahunAjaran}</p>
                    </div>
                  </div>
                  <div className="text-[9px] text-slate-600 flex justify-between font-mono">
                    <span>Siswa: Ahmad Rizky</span>
                    <span>Kelas: VIII - Al Biruni</span>
                  </div>
                </div>
              </div>

              {/* Print Document Preview */}
              <div className="space-y-1">
                <span className="text-[10px] text-slate-500 font-bold uppercase">3. Tampilan Dokumen Modul / KOP Surat:</span>
                <div className="p-3 bg-slate-100 text-slate-900 rounded-xl border border-slate-300 text-center space-y-1">
                  <img src={formData.logoUrl} alt="Logo Doc" className="w-7 h-7 object-contain mx-auto" />
                  <h6 className="text-[10px] font-extrabold uppercase tracking-wide leading-tight">{formData.namaSekolah}</h6>
                  <p className="text-[8px] text-slate-600">{formData.alamat} • Telp: {formData.telepon}</p>
                </div>
              </div>

            </div>
          </div>

        </div>
      )}

      {/* SUBTAB 3: PENGATURAN TAMPILAN, BRANDING & HALAMAN LOGIN */}
      {activeSubTab === 'tampilan' && (
        <PengaturanTampilanSection
          formData={formData}
          setFormData={setFormData}
          schoolSettings={schoolSettings}
          setSchoolSettings={setSchoolSettings}
          setColorTheme={setColorTheme}
          onSaved={() => {
            setSavedSuccess(true);
            setTimeout(() => setSavedSuccess(false), 4000);
          }}
        />
      )}

      {/* SUBTAB 4: TOKEN FONNTE (WHATSAPP GATEWAY) */}
      {activeSubTab === 'fonnte' && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Main Fonnte Container */}
          <div className="bg-[#121212] border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2 mb-1">
                  <MessageSquare className="w-4 h-4 text-emerald-400" /> Integrasi Token Fonnte WhatsApp Gateway
                </h3>
                <a
                  href="https://fonnte.com"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 bg-emerald-950/50 border border-emerald-500/30 hover:bg-emerald-900/50 text-emerald-300 font-bold rounded-lg text-xs flex items-center gap-1.5 transition-all"
                >
                  Buka Fonnte.com <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-slate-400">
                Hubungkan akun Fonnte WhatsApp API Anda untuk mengirimkan pesan notifikasi kehadiran siswa (Masuk & Pulang) langsung ke nomor HP WhatsApp Orang Tua / Wali secara otomatis saat scan ID Barcode.
              </p>
            </div>

            {/* Grid layout for Token Input & Connection Status */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Card 1: API Token Configuration */}
              <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <Key className="w-4 h-4 text-emerald-400" /> Fonnte Account API Token
                  </h4>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase border border-emerald-500/30">
                    Fonnte v2 API
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-300 block">Token API Fonnte Anda *</label>
                  <div className="relative flex items-center">
                    <input
                      type={showFonnteToken ? 'text' : 'password'}
                      value={formData.fonnteToken || ''}
                      onChange={e => handleInputChange('fonnteToken', e.target.value)}
                      placeholder="Masukkan Token Fonnte (contoh: FONNTE_TOKEN_2026_XYZ)"
                      className="w-full p-2.5 pr-20 bg-[#121212] border border-slate-700 rounded-xl text-xs font-mono font-bold text-emerald-300 focus:border-emerald-500 focus:outline-none"
                    />
                    <div className="absolute right-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowFonnteToken(!showFonnteToken)}
                        className="p-1 text-slate-400 hover:text-white transition-colors"
                        title={showFonnteToken ? 'Sembunyikan Token' : 'Tampilkan Token'}
                      >
                        {showFonnteToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (formData.fonnteToken) {
                            navigator.clipboard.writeText(formData.fonnteToken);
                            alert('Token Fonnte berhasil disalin ke clipboard!');
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-white transition-colors"
                        title="Salin Token"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Dapatkan token resmi dari dashboard menu Device / API di website Fonnte (https://fonnte.com).
                  </p>
                </div>

                {/* Info Watermark Fonnte */}
                <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-xl space-y-1">
                  <p className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    💡 Info Watermark "Sent via fonnte.com"
                  </p>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Teks <code className="text-amber-200 font-mono">"Sent via fonnte.com"</code> ditambahkan secara otomatis oleh server Fonnte untuk akun dengan paket <b>Free / Trial</b>. Untuk menyembunyikan atau menghilangkan watermark tersebut, silakan upgrade akun Fonnte Anda ke paket <b>Pro / Berlangganan</b> di website resmi Fonnte.
                  </p>
                </div>

                {/* Auto Sending Toggles */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between p-3 bg-[#121212] rounded-xl border border-slate-800">
                    <div>
                      <h5 className="text-xs font-bold text-white">Auto-Send WA Presensi Siswa</h5>
                      <p className="text-[10px] text-slate-500">Kirim notifikasi otomatis ke orang tua saat barcode siswa discan.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const cur = formData.fonnteConfig?.autoSendAbsensi ?? true;
                        const nextCfg: FonnteConfig = {
                          ...(formData.fonnteConfig || {
                            apiKey: formData.fonnteToken || '',
                            senderName: formData.namaSekolah,
                            templateReminder: '',
                            templateReceipt: '',
                            enabled: true
                          }),
                          autoSendAbsensi: !cur
                        };
                        setFormData(prev => ({ ...prev, fonnteConfig: nextCfg }));
                      }}
                      className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                        (formData.fonnteConfig?.autoSendAbsensi ?? true) ? 'bg-emerald-600' : 'bg-slate-700 opacity-60'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        (formData.fonnteConfig?.autoSendAbsensi ?? true) ? 'translate-x-5' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-[#121212] rounded-xl border border-slate-800">
                    <div>
                      <h5 className="text-xs font-bold text-white">Auto-Send WA Bukti Kuitansi</h5>
                      <p className="text-[10px] text-slate-500">Kirim struk bukti pembayaran SPP & Keuangan via Fonnte WA.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const cur = formData.fonnteConfig?.autoSendKeuangan ?? true;
                        const nextCfg: FonnteConfig = {
                          ...(formData.fonnteConfig || {
                            apiKey: formData.fonnteToken || '',
                            senderName: formData.namaSekolah,
                            templateReminder: '',
                            templateReceipt: '',
                            enabled: true
                          }),
                          autoSendKeuangan: !cur
                        };
                        setFormData(prev => ({ ...prev, fonnteConfig: nextCfg }));
                      }}
                      className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                        (formData.fonnteConfig?.autoSendKeuangan ?? true) ? 'bg-emerald-600' : 'bg-slate-700 opacity-60'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        (formData.fonnteConfig?.autoSendKeuangan ?? true) ? 'translate-x-5' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-[#121212] rounded-xl border border-slate-800">
                    <div>
                      <h5 className="text-xs font-bold text-white">Auto-Send WA Perizinan ke Kepala Sekolah</h5>
                      <p className="text-[10px] text-slate-500">Kirim notifikasi & link persetujuan izin otomatis ke nomor Kepala Sekolah.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const cur = formData.fonnteConfig?.autoSendPerizinan ?? true;
                        const nextCfg: FonnteConfig = {
                          ...(formData.fonnteConfig || {
                            apiKey: formData.fonnteToken || '',
                            senderName: formData.namaSekolah,
                            templateReminder: '',
                            templateReceipt: '',
                            enabled: true
                          }),
                          autoSendPerizinan: !cur
                        };
                        setFormData(prev => ({ ...prev, fonnteConfig: nextCfg }));
                      }}
                      className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                        (formData.fonnteConfig?.autoSendPerizinan ?? true) ? 'bg-emerald-600' : 'bg-slate-700 opacity-60'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        (formData.fonnteConfig?.autoSendPerizinan ?? true) ? 'translate-x-5' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSave}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/30"
                  >
                    <Save className="w-4 h-4" /> Simpan Konfigurasi Token Fonnte
                  </button>
                </div>

              </div>

              {/* Card 2: Device Status & Connection Tester */}
              <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-emerald-400" /> Status Device & Kuota Fonnte Gateway
                    </h4>
                    <button
                      type="button"
                      disabled={isCheckingFonnte}
                      onClick={async () => {
                        setIsCheckingFonnte(true);
                        const res = await getFonnteDeviceStatus(formData.fonnteToken || '');
                        setFonnteDeviceStatus(res);
                        setIsCheckingFonnte(false);
                      }}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg text-[11px] flex items-center gap-1.5 transition-all border border-slate-700"
                    >
                      {isCheckingFonnte ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      Cek Status Device
                    </button>
                  </div>

                  {fonnteDeviceStatus ? (
                    <div className="space-y-3">
                      <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-xl flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping shrink-0" />
                          <div>
                            <p className="text-xs font-black text-emerald-300">{fonnteDeviceStatus.message}</p>
                            <p className="text-[10px] text-slate-400">Device: {fonnteDeviceStatus.device}</p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">
                          ONLINE
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-2.5 bg-[#121212] rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-500 uppercase font-semibold">Nomor Pengirim / Sender</span>
                          <p className="font-bold text-white font-mono">{fonnteDeviceStatus.sender}</p>
                        </div>
                        <div className="p-2.5 bg-[#121212] rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-500 uppercase font-semibold">Paket Layanan</span>
                          <p className="font-bold text-emerald-400">{fonnteDeviceStatus.package}</p>
                        </div>
                        <div className="p-2.5 bg-[#121212] rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-500 uppercase font-semibold">Sisa Kuota Notif</span>
                          <p className="font-bold text-amber-400">{fonnteDeviceStatus.quota}</p>
                        </div>
                        <div className="p-2.5 bg-[#121212] rounded-xl border border-slate-800">
                          <span className="text-[10px] text-slate-500 uppercase font-semibold">Masa Aktif Paket</span>
                          <p className="font-bold text-white">{fonnteDeviceStatus.expired}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#121212] rounded-xl border border-slate-800 text-center space-y-2">
                      <Zap className="w-8 h-8 text-emerald-500 mx-auto opacity-80" />
                      <p className="text-xs font-bold text-slate-300">Token Fonnte Aktif di Sistem</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Klik tombol <span className="text-emerald-400 font-bold">"Cek Status Device"</span> di atas untuk memverifikasi koneksi WhatsApp Gateway dan mengecek kuota pengiriman pesan.
                      </p>
                    </div>
                  )}
                </div>

                {/* Quick Test Message Tool */}
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <h5 className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-emerald-400" /> Uji Coba Kirim WA via Token Fonnte
                  </h5>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={testPhoneTarget}
                      onChange={e => setTestPhoneTarget(e.target.value)}
                      placeholder="Nomor HP (contoh: 081298765432)"
                      className="w-2/5 p-2 bg-[#121212] border border-slate-700 rounded-xl text-xs font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={sendingTestWA}
                      onClick={async () => {
                        if (!testPhoneTarget.trim()) {
                          alert('Mohon masukkan nomor HP tujuan untuk tes!');
                          return;
                        }
                        setSendingTestWA(true);
                        const res = await sendFonnteMessage(
                          testPhoneTarget,
                          testMessageText,
                          formData.fonnteToken
                        );
                        setSendingTestWA(false);
                        alert(res.message);
                      }}
                      className="w-3/5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-md"
                    >
                      {sendingTestWA ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Kirim Pesan Uji Coba
                    </button>
                  </div>
                </div>

              </div>

            </div>

            {/* Section: Templates Manager */}
            <div className="pt-4 border-t border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                    <Sliders className="w-4 h-4" /> Template Pesan WhatsApp Presensi & Keuangan
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Variabel dinamis yang dapat digunakan: <code className="bg-slate-800 text-amber-300 px-1 py-0.5 rounded text-[10px]">&#123;NAMA_SISWA&#125;</code>, <code className="bg-slate-800 text-amber-300 px-1 py-0.5 rounded text-[10px]">&#123;KELAS&#125;</code>, <code className="bg-slate-800 text-amber-300 px-1 py-0.5 rounded text-[10px]">&#123;JAM_SCAN&#125;</code>, <code className="bg-slate-800 text-amber-300 px-1 py-0.5 rounded text-[10px]">&#123;TANGGAL&#125;</code>, <code className="bg-slate-800 text-amber-300 px-1 py-0.5 rounded text-[10px]">&#123;NAMA_SEKOLAH&#125;</code>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Template Presensi Masuk */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-4 space-y-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Template Presensi Masuk Siswa
                  </span>
                  <textarea
                    rows={6}
                    value={formData.fonnteConfig?.templateAbsensiMasuk || `*PRESENSI SEKOLAH - NOTIFIKASI MASUK*\n\nYth. Bapak/Ibu Wali dari *{NAMA_SISWA}* (*Kelas {KELAS}*),\n\nKami menginformasikan bahwa siswa/i atas nama *{NAMA_SISWA}* telah *HADIR & MELAKUKAN PRESENSI MASUK* di sekolah pada:\n🗓 Tanggal: *{TANGGAL}*\n⏰ Jam Scan: *{JAM_SCAN} WIB*\n📍 Status: *Hadir Tepat Waktu*\n\nTerima kasih atas perhatian dan kerja sama Bapak/Ibu Wali Murid.\n\n_{NAMA_SEKOLAH}_`}
                    onChange={e => {
                      const val = e.target.value;
                      setFormData(prev => ({
                        ...prev,
                        fonnteConfig: {
                          ...(prev.fonnteConfig || { apiKey: '', senderName: '', templateReminder: '', templateReceipt: '', enabled: true }),
                          templateAbsensiMasuk: val
                        }
                      }));
                    }}
                    className="w-full p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-xs font-mono text-slate-200 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {/* Template Presensi Pulang */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-4 space-y-2">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-400" /> Template Presensi Pulang Siswa
                  </span>
                  <textarea
                    rows={6}
                    value={formData.fonnteConfig?.templateAbsensiPulang || `*PRESENSI SEKOLAH - NOTIFIKASI PULANG*\n\nYth. Bapak/Ibu Wali dari *{NAMA_SISWA}* (*Kelas {KELAS}*),\n\nKami menginformasikan bahwa siswa/i atas nama *{NAMA_SISWA}* telah *SELESAI KBM & PRESENSI PULANG* dari sekolah pada:\n🗓 Tanggal: *{TANGGAL}*\n⏰ Jam Scan: *{JAM_SCAN} WIB*\n📍 Status: *Sudah Pulang*\n\nTerima kasih dan selamat beristirahat.\n\n_{NAMA_SEKOLAH}_`}
                    onChange={e => {
                      const val = e.target.value;
                      setFormData(prev => ({
                        ...prev,
                        fonnteConfig: {
                          ...(prev.fonnteConfig || { apiKey: '', senderName: '', templateReminder: '', templateReceipt: '', enabled: true }),
                          templateAbsensiPulang: val
                        }
                      }));
                    }}
                    className="w-full p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-xs font-mono text-slate-200 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/30"
                >
                  <Save className="w-4 h-4" /> Simpan Semua Pengaturan Fonnte
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* SUBTAB 5: JADWAL PRESENSI MASUK & PULANG */}
      {activeSubTab === 'jadwal' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-[#121212] border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            
            <div className="border-b border-slate-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-400" /> Pengaturan Jadwal Jam Masuk & Jam Pulang Sekolah
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Atur batasan jam presensi siswa dan guru untuk penentuan otomatis status Tepat Waktu, Terlambat, maupun Pulang Cepat pada scanner barcode.
                </p>
              </div>
              <span className="px-3 py-1 bg-blue-950/60 border border-blue-500/30 text-blue-300 rounded-xl text-xs font-bold self-start sm:self-auto flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5" /> Berlaku untuk Presensi Barcode & Online
              </span>
            </div>
            {/* Jadwal Siswa */}
            <div className="pt-2">
              <h4 className="text-sm font-bold text-white mb-3">Jadwal Siswa</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Card 1: Jam Masuk Utama */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      <LogIn className="w-4 h-4 text-emerald-400" /> Jam Masuk Utama
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      Target Masuk
                    </span>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Target Jam Masuk (WIB) *</label>
                    <input
                      type="time"
                      value={formData.jadwalPresensi?.jamMasuk || '07:00'}
                      onChange={e => {
                        const val = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          jadwalPresensi: {
                            ...(prev.jadwalPresensi || { jamMasuk: '07:00', jamToleransi: '07:15', jamPulang: '14:30', hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }),
                            jamMasuk: val
                          }
                        }));
                      }}
                      className="w-full p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-sm font-mono font-bold text-white focus:border-blue-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Siswa yang scan sebelum jam ini dicatat sebagai <span className="text-emerald-400 font-bold">Hadir Tepat Waktu</span>.
                    </p>
                  </div>
                </div>

                {/* Card 2: Batas Toleransi Terlambat */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Timer className="w-4 h-4 text-amber-400" /> Batas Toleransi
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      Batas Maksimal
                    </span>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Jam Batas Toleransi (WIB) *</label>
                    <input
                      type="time"
                      value={formData.jadwalPresensi?.jamToleransi || '07:15'}
                      onChange={e => {
                        const val = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          jadwalPresensi: {
                            ...(prev.jadwalPresensi || { jamMasuk: '07:00', jamToleransi: '07:15', jamPulang: '14:30', hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }),
                            jamToleransi: val
                          }
                        }));
                      }}
                      className="w-full p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-sm font-mono font-bold text-amber-300 focus:border-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Scan setelah jam ini dicatat sebagai <span className="text-rose-400 font-bold">Terlambat</span>.
                    </p>
                  </div>
                </div>

                {/* Card 3: Jam Pulang Sekolah */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-blue-400" /> Jam Pulang Sekolah
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px] font-bold">
                      Target Pulang
                    </span>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Jam Pulang Resmi (WIB) *</label>
                    <input
                      type="time"
                      value={formData.jadwalPresensi?.jamPulang || '14:30'}
                      onChange={e => {
                        const val = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          jadwalPresensi: {
                            ...(prev.jadwalPresensi || { jamMasuk: '07:00', jamToleransi: '07:15', jamPulang: '14:30', hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }),
                            jamPulang: val
                          }
                        }));
                      }}
                      className="w-full p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-sm font-mono font-bold text-blue-300 focus:border-blue-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Scan sebelum jam ini dicatat <span className="text-amber-300 font-bold">Pulang Cepat</span>.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Jadwal Guru & Staf */}
            <div className="pt-2">
              <h4 className="text-sm font-bold text-white mb-3">Jadwal Guru & Staf</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Card 1: Jam Masuk Utama */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      <LogIn className="w-4 h-4 text-emerald-400" /> Jam Masuk Utama
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      Target Masuk
                    </span>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Target Jam Masuk (WIB) *</label>
                    <input
                      type="time"
                      value={formData.jadwalPresensi?.jamMasukGuru || '06:45'}
                      onChange={e => {
                        const val = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          jadwalPresensi: {
                            ...(prev.jadwalPresensi || { jamMasuk: '07:00', jamToleransi: '07:15', jamPulang: '14:30', jamMasukGuru: '06:45', jamToleransiGuru: '07:00', jamPulangGuru: '15:00', hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }),
                            jamMasukGuru: val
                          }
                        }));
                      }}
                      className="w-full p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-sm font-mono font-bold text-white focus:border-blue-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Guru/Staf yang scan sebelum jam ini dicatat sebagai <span className="text-emerald-400 font-bold">Hadir Tepat Waktu</span>.
                    </p>
                  </div>
                </div>

                {/* Card 2: Batas Toleransi Terlambat */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Timer className="w-4 h-4 text-amber-400" /> Batas Toleransi
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      Batas Maksimal
                    </span>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Jam Batas Toleransi (WIB) *</label>
                    <input
                      type="time"
                      value={formData.jadwalPresensi?.jamToleransiGuru || '07:00'}
                      onChange={e => {
                        const val = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          jadwalPresensi: {
                            ...(prev.jadwalPresensi || { jamMasuk: '07:00', jamToleransi: '07:15', jamPulang: '14:30', jamMasukGuru: '06:45', jamToleransiGuru: '07:00', jamPulangGuru: '15:00', hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }),
                            jamToleransiGuru: val
                          }
                        }));
                      }}
                      className="w-full p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-sm font-mono font-bold text-amber-300 focus:border-amber-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Scan setelah jam ini dicatat sebagai <span className="text-rose-400 font-bold">Terlambat</span>.
                    </p>
                  </div>
                </div>

                {/* Card 3: Jam Pulang Sekolah */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-blue-400" /> Jam Pulang
                    </span>
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px] font-bold">
                      Target Pulang
                    </span>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">Jam Pulang Resmi (WIB) *</label>
                    <input
                      type="time"
                      value={formData.jadwalPresensi?.jamPulangGuru || '15:00'}
                      onChange={e => {
                        const val = e.target.value;
                        setFormData(prev => ({
                          ...prev,
                          jadwalPresensi: {
                            ...(prev.jadwalPresensi || { jamMasuk: '07:00', jamToleransi: '07:15', jamPulang: '14:30', jamMasukGuru: '06:45', jamToleransiGuru: '07:00', jamPulangGuru: '15:00', hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }),
                            jamPulangGuru: val
                          }
                        }));
                      }}
                      className="w-full p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-sm font-mono font-bold text-blue-300 focus:border-blue-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Scan sebelum jam ini dicatat <span className="text-amber-300 font-bold">Pulang Cepat</span>.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Hari Kerja Operasional & Auto Switch */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              
              {/* Hari Operasional Sekolah */}
              <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-400" /> Hari Operasional Sekolah
                </h4>
                <p className="text-[11px] text-slate-400">Pilih hari kerja di mana presensi harian wajib dilaksanakan:</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map(hari => {
                    const currentDays = formData.jadwalPresensi?.hariKerja || ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
                    const isSelected = currentDays.includes(hari);
                    return (
                      <button
                        type="button"
                        key={hari}
                        onClick={() => {
                          const nextDays = isSelected
                            ? currentDays.filter(d => d !== hari)
                            : [...currentDays, hari];
                          setFormData(prev => ({
                            ...prev,
                            jadwalPresensi: {
                              ...(prev.jadwalPresensi || { jamMasuk: '07:00', jamToleransi: '07:15', jamPulang: '14:30', hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }),
                              hariKerja: nextDays
                            }
                          }));
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                            : 'bg-[#121212] text-slate-500 border border-slate-800 hover:text-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" />} {hari}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Auto Switch Mode Scanner */}
              <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" /> Auto Switch Mode Scanner (Masuk / Pulang)
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Sistem akan secara otomatis mengubah mode scanner ke <span className="text-emerald-400 font-bold">"Masuk"</span> pada pagi hari dan otomatis beralih ke <span className="text-amber-400 font-bold">"Pulang"</span> setelah lewat tengah hari / mendekati jam pulang.
                  </p>
                </div>

                <div className="flex items-center justify-between p-3 bg-[#121212] rounded-xl border border-slate-800">
                  <div>
                    <h5 className="text-xs font-bold text-white">Aktifkan Auto-Switch Mode</h5>
                    <p className="text-[10px] text-slate-500">Ganti mode scan otomatis mengikuti jam server realtime</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = formData.jadwalPresensi?.autoSwitchScanMode ?? true;
                      setFormData(prev => ({
                        ...prev,
                        jadwalPresensi: {
                          ...(prev.jadwalPresensi || { jamMasuk: '07:00', jamToleransi: '07:15', jamPulang: '14:30', hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] }),
                          autoSwitchScanMode: !cur
                        }
                      }));
                    }}
                    className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                      (formData.jadwalPresensi?.autoSwitchScanMode ?? true) ? 'bg-blue-600' : 'bg-slate-700 opacity-60'
                    }`}
                  >
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      (formData.jadwalPresensi?.autoSwitchScanMode ?? true) ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              </div>

            </div>

            {/* Status Classification Rule Preview Box */}
            <div className="p-4 bg-[#181818] border border-slate-800 rounded-2xl space-y-2 text-xs">
              <h5 className="font-bold text-slate-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Ringkasan Aturan Keterlambatan Realtime
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div className="p-2.5 bg-[#121212] rounded-xl border border-slate-800 space-y-0.5">
                  <span className="text-[10px] text-emerald-400 font-bold uppercase">Sebelum {formData.jadwalPresensi?.jamMasuk || '07:00'}</span>
                  <p className="font-bold text-white">Hadir Tepat Waktu</p>
                </div>
                <div className="p-2.5 bg-[#121212] rounded-xl border border-slate-800 space-y-0.5">
                  <span className="text-[10px] text-amber-400 font-bold uppercase">{formData.jadwalPresensi?.jamMasuk || '07:00'} s/d {formData.jadwalPresensi?.jamToleransi || '07:15'}</span>
                  <p className="font-bold text-white">Hadir (Toleransi)</p>
                </div>
                <div className="p-2.5 bg-[#121212] rounded-xl border border-slate-800 space-y-0.5">
                  <span className="text-[10px] text-rose-400 font-bold uppercase">Setelah {formData.jadwalPresensi?.jamToleransi || '07:15'}</span>
                  <p className="font-bold text-white">Terlambat X Menit</p>
                </div>
                <div className="p-2.5 bg-[#121212] rounded-xl border border-slate-800 space-y-0.5">
                  <span className="text-[10px] text-blue-400 font-bold uppercase">Jam Pulang {formData.jadwalPresensi?.jamPulang || '14:30'}</span>
                  <p className="font-bold text-white">Pulang Sesuai Jadwal</p>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSave}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-blue-600/30"
              >
                <Save className="w-4 h-4" /> Simpan Jadwal Masuk & Pulang
              </button>
            </div>

          </div>
        </div>
      )}



      {/* SUBTAB 5B: KEAMANAN & GANTI PASSWORD ADMIN */}
      {activeSubTab === 'keamanan' && (() => {
        const isCustomActive = hasCustomAdminPassword(schoolSettings);
        const strength = evaluatePasswordStrength(newAdminPass);
        const formattedUpdatedAt = schoolSettings.adminPasswordUpdatedAt
          ? new Date(schoolSettings.adminPasswordUpdatedAt).toLocaleString('id-ID', {
              dateStyle: 'medium',
              timeStyle: 'short'
            })
          : null;

        return (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-[#121212] border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-sky-400 uppercase tracking-wider flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-sky-400" /> Keamanan Akun &amp; Ganti Password Admin
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Perbarui kata sandi login Administrator agar akses manajemen sekolah tetap aman di seluruh perangkat.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold border self-start sm:self-center ${
                    isCustomActive
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {isCustomActive ? 'Password Kustom Aktif' : 'Menggunakan Password Bawaan'}
                </span>
              </div>

              {/* Status Banner */}
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isCustomActive
                    ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200'
                    : 'bg-amber-950/25 border-amber-500/35 text-amber-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-xl shrink-0 ${isCustomActive ? 'bg-emerald-500/20' : 'bg-amber-500/20'}`}>
                    <ShieldCheck className={`w-5 h-5 ${isCustomActive ? 'text-emerald-400' : 'text-amber-400'}`} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold">
                      {isCustomActive
                        ? 'Kata Sandi Kustom Admin Sudah Aktif'
                        : 'Disarankan Segera Mengganti Password Bawaan Admin'}
                    </p>
                    <p className="text-[11px] opacity-85 leading-relaxed">
                      {isCustomActive
                        ? `Password login Admin (${userEmail || 'giarh0410@gmail.com'} / admin) dilindungi dengan hash PBKDF2-SHA256 dan tersinkron ke database.${formattedUpdatedAt ? ` Diperbarui terakhir: ${formattedUpdatedAt}.` : ''}`
                        : 'Saat ini akun Admin masih menerima kata sandi bawaan sistem. Ganti dengan kata sandi pribadi minimal 6 karakter agar hanya Anda yang dapat masuk sebagai Admin.'}
                    </p>
                  </div>
                </div>
              </div>

              {adminPassFeedback && (
                <div
                  role="alert"
                  className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
                    adminPassFeedback.type === 'success'
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {adminPassFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                    <span>{adminPassFeedback.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdminPassFeedback(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={handleChangeAdminPassword} className="lg:col-span-2 bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      Kata Sandi Saat Ini *
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showCurrentAdminPass ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={currentAdminPass}
                        onChange={e => setCurrentAdminPass(e.target.value)}
                        placeholder={isCustomActive ? 'Masukkan kata sandi Admin aktif saat ini' : 'Masukkan kata sandi saat ini (bawaan: admin)'}
                        className="w-full p-2.5 pl-9 pr-10 bg-[#121212] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentAdminPass(prev => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 cursor-pointer"
                        aria-label={showCurrentAdminPass ? 'Sembunyikan kata sandi saat ini' : 'Tampilkan kata sandi saat ini'}
                      >
                        {showCurrentAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      Kata Sandi Baru *
                    </label>
                    <div className="relative">
                      <Key className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showNewAdminPass ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newAdminPass}
                        onChange={e => setNewAdminPass(e.target.value)}
                        placeholder="Minimal 6 karakter (kombinasi huruf & angka)"
                        className="w-full p-2.5 pl-9 pr-10 bg-[#121212] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewAdminPass(prev => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 cursor-pointer"
                        aria-label={showNewAdminPass ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                      >
                        {showNewAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {newAdminPass.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <div className="grid grid-cols-4 gap-1.5">
                          {[1, 2, 3, 4].map(level => (
                            <div
                              key={level}
                              className={`h-1.5 rounded-full transition-colors ${
                                level <= strength.score ? strength.barClass : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                        <p className={`text-[10px] font-bold ${strength.textClass}`}>
                          Kekuatan Kata Sandi: {strength.label}
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      Konfirmasi Kata Sandi Baru *
                    </label>
                    <div className="relative">
                      <CheckCircle2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showConfirmAdminPass ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmAdminPass}
                        onChange={e => setConfirmAdminPass(e.target.value)}
                        placeholder="Ulangi kata sandi baru"
                        className="w-full p-2.5 pl-9 pr-10 bg-[#121212] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmAdminPass(prev => !prev)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 cursor-pointer"
                        aria-label={showConfirmAdminPass ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                      >
                        {showConfirmAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {confirmAdminPass.length > 0 && newAdminPass !== confirmAdminPass && (
                      <p className="text-[10px] font-bold text-rose-400 mt-1">
                        Konfirmasi kata sandi belum cocok.
                      </p>
                    )}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={adminPassBusy}
                      className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white font-extrabold rounded-xl text-xs transition-all flex items-center gap-2 shadow-lg shadow-sky-600/25 cursor-pointer"
                    >
                      {adminPassBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {adminPassBusy ? 'Menyimpan...' : 'Simpan Password Admin Baru'}
                    </button>
                  </div>
                </form>

                {/* Info Sidebar */}
                <div className="bg-[#181818] border border-slate-800 rounded-2xl p-5 space-y-4">
                  <h4 className="text-xs font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2.5">
                    <ShieldCheck className="w-4 h-4 text-sky-400" /> Info Akun Administrator
                  </h4>
                  <div className="space-y-3 text-[11px]">
                    <div className="p-3 bg-[#121212] rounded-xl border border-slate-800 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-500">Username / Email Admin</span>
                      <p className="font-mono font-bold text-white break-all">admin</p>
                      <p className="font-mono text-sky-300 break-all">{userEmail || 'giarh0410@gmail.com'}</p>
                    </div>
                    <div className="p-3 bg-[#121212] rounded-xl border border-slate-800 space-y-1.5 text-slate-400 leading-relaxed">
                      <p className="font-bold text-slate-200">Ketentuan Keamanan:</p>
                      <ul className="list-disc pl-4 space-y-1">
                        <li>Kata sandi disimpan dalam bentuk hash teracak (PBKDF2-SHA256) dan tidak pernah disimpan sebagai teks polos.</li>
                        <li>Perubahan berlaku langsung di perangkat ini dan disinkronkan ke database untuk login perangkat lain.</li>
                        <li>Setelah diganti, kata sandi bawaan lama tidak lagi diterima.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* SUBTAB 6: DATABASE GOOGLE SPREADSHEET (BEBAS KUOTA HARIAN) */}
      {activeSubTab === 'database_sheets' && (() => {
        const hasOAuth = hasSheetsOAuthToken(userGoogleToken);
        const hasBridge = hasSheetsAppsScriptBridge();
        const isSheetsMode = sheetsConfig.enabled || schoolSettings.databaseMode === 'google_sheets';
        const isFirestoreMode =
          !isSheetsMode &&
          (schoolSettings.databaseMode === 'firestore' || getServerDbOverride() === 'firestore');
        const activeEngine: 'server' | 'google_sheets' | 'firestore' = isSheetsMode
          ? 'google_sheets'
          : isFirestoreMode
          ? 'firestore'
          : 'server';
        const effectiveSheetId = extractSpreadsheetId(sheetIdInput || sheetsConfig.spreadsheetId || schoolSettings.googleSyncSpreadsheetId || '');
        const shareableUrl = effectiveSheetId ? buildShareableSheetsLink(effectiveSheetId, sheetsConfig.appsScriptUrl) : '';
        const serverAccessUrl = typeof window !== 'undefined' ? window.location.origin : '';
        const activeConfiguredServer = getConfiguredServerApiUrl();
        const resolvedEndpointLabel =
          serverStatus?.resolvedServerUrl || activeConfiguredServer || serverAccessUrl || DEFAULT_REMOTE_SERVER_URL;
        const shareableVercelUrl = buildShareableVercelServerLink(serverUrlInput || activeConfiguredServer);

        const readLocalCollection = (colName: string): any[] => {
          try {
            const raw = localStorage.getItem(colName);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
            if (parsed && typeof parsed === 'object') {
              return [{ id: 'current', ...parsed }];
            }
            return [];
          } catch {
            return [];
          }
        };

        const buildFullSnapshot = (includeExtended = false): FullSnapshotPayload => {
          const snapshot: FullSnapshotPayload = {};
          const fromProps: Record<string, any[] | undefined> = {
            edu_rombelList: rombelList,
            edu_siswaList: siswaList,
            edu_guruList: guruList,
            edu_stafList: stafList,
            edu_mapelList: mapelList,
            edu_ekskulList: ekskulList,
            edu_absensiHarian: absensiHarian,
            edu_absensiKelasList: absensiKelasList,
            edu_absensiGuruList: absensiGuruList,
            edu_bankSoalList: bankSoalList,
            edu_ujianList: ujianList,
            edu_hasilUjianList: hasilUjianList,
            edu_administrasiList: administrasiList,
            edu_tagihanList: tagihanList,
            edu_transaksiList: transaksiList,
            edu_tarifBiayaList: tarifBiayaList,
            edu_gajiList: gajiList,
            edu_raporList: raporList,
            edu_raporTahfidzList: raporTahfidzList,
            edu_tujuanPembelajaranList: tujuanPembelajaranList,
            edu_kokurikulerList: kokurikulerList,
            edu_perpustakaanBukuList: bukuPerpustakaanList,
            edu_perpustakaanPeminjamanList: peminjamanBukuList,
            edu_nilaiSemesterList: nilaiSemesterList,
          };

          const colList = includeExtended ? ALL_SERVER_SYNC_COLLECTIONS : ALL_DB_COLLECTIONS;
          colList.forEach((colName) => {
            if (colName === 'edu_schoolSettings') {
              snapshot[colName] = [{ id: 'current', ...schoolSettings }];
              return;
            }
            const propItems = fromProps[colName];
            snapshot[colName] = propItems !== undefined ? propItems : readLocalCollection(colName);
          });

          return snapshot;
        };

        const handleGoogleConnect = async (): Promise<string> => {
          setSheetsAuthBusy(true);
          setSheetsFeedback(null);
          try {
            const res = await googleSignIn();
            if (res?.accessToken) {
              setUserGoogleToken?.(res.accessToken);
              if (res.user?.email) setUserEmail?.(res.user.email);
              setSheetsFeedback({
                type: 'success',
                text: `Berhasil terhubung ke Google Sheets & Drive sebagai ${res.user?.email || 'Akun Google'}.`,
              });
              return res.accessToken;
            }
            setSheetsFeedback({
              type: 'error',
              text: 'Login Google dibatalkan atau diblokir mode Testing (Error 403). Tambahkan email ke daftar Test users di Google Cloud Console, atau gunakan Jembatan Apps Script Web App di bawah agar dapat akses tanpa login Google.',
              oauthTestingBlocked: true,
            });
            return '';
          } catch (err: any) {
            const unauthorizedHost = isUnauthorizedDomainError(err) && typeof window !== 'undefined'
              ? window.location.hostname
              : undefined;
            const oauthTestingBlocked = isOAuthAccessBlockedError(err);
            setSheetsFeedback({
              type: 'error',
              text: err?.message || 'Gagal menghubungkan akun Google.',
              unauthorizedHost,
              oauthTestingBlocked,
            });
            return '';
          } finally {
            setSheetsAuthBusy(false);
          }
        };

        const handleGoogleDisconnect = async () => {
          setSheetsAuthBusy(true);
          try {
            await googleSignOut();
            setUserGoogleToken?.('');
            setSheetsFeedback({ type: 'success', text: 'Koneksi akun Google telah diputuskan.' });
          } finally {
            setSheetsAuthBusy(false);
          }
        };

        const handleSelectDatabaseMode = (mode: 'server' | 'google_sheets' | 'firestore') => {
          const enableSheets = mode === 'google_sheets';
          if (mode === 'server') {
            setServerDbOverride('server');
          } else if (mode === 'firestore') {
            setServerDbOverride('firestore');
          } else {
            setServerDbOverride('auto');
          }
          invalidateBackendStatusCache();
          const updatedCfg = saveSheetsDbConfig({
            enabled: enableSheets,
            spreadsheetId: effectiveSheetId || sheetsConfig.spreadsheetId,
          });
          setSheetsConfig(updatedCfg);
          setSchoolSettings(prev => ({
            ...prev,
            databaseMode: mode,
            googleSyncSpreadsheetId: updatedCfg.spreadsheetId || prev.googleSyncSpreadsheetId,
            googleSyncSpreadsheetUrl: updatedCfg.spreadsheetUrl || prev.googleSyncSpreadsheetUrl,
          }));
          const feedbackMsg =
            mode === 'server'
              ? 'Mode Server Terpusat diaktifkan! Seluruh data disimpan di server dan dapat diakses otomatis oleh perangkat lain di mana pun.'
              : mode === 'google_sheets'
              ? 'Mode Database Google Spreadsheet diaktifkan! Seluruh pembacaan & penyimpanan data dialihkan ke Google Sheets (tanpa batas kuota harian).'
              : 'Mode Database dialihkan ke Firebase Firestore Cloud.';
          setServerFeedback({ type: 'success', text: feedbackMsg });
          setSheetsFeedback({ type: 'success', text: feedbackMsg });
        };

        const handleAutoCompressAllPhotos = async () => {
          setServerBusy(true);
          setServerFeedback(null);
          try {
            let compressedCount = 0;
            let savedBytes = 0;
            const newSiswaList = await Promise.all(
              (siswaList || []).map(async (s) => {
                if (s.fotoUrl && s.fotoUrl.startsWith('data:image/') && s.fotoUrl.length > 40_000) {
                  const prevLen = s.fotoUrl.length;
                  const compressed = await compressBase64String(s.fotoUrl, { maxWidth: 320, maxHeight: 360, quality: 0.72, targetMaxKB: 30 });
                  compressedCount++;
                  savedBytes += Math.max(0, prevLen - compressed.length);
                  return { ...s, fotoUrl: compressed };
                }
                return s;
              })
            );
            const newGuruList = await Promise.all(
              (guruList || []).map(async (g) => {
                if (g.fotoUrl && g.fotoUrl.startsWith('data:image/') && g.fotoUrl.length > 40_000) {
                  const prevLen = g.fotoUrl.length;
                  const compressed = await compressBase64String(g.fotoUrl, { maxWidth: 320, maxHeight: 360, quality: 0.72, targetMaxKB: 30 });
                  compressedCount++;
                  savedBytes += Math.max(0, prevLen - compressed.length);
                  return { ...g, fotoUrl: compressed };
                }
                return g;
              })
            );
            const newStafList = await Promise.all(
              (stafList || []).map(async (st) => {
                if (st.fotoUrl && st.fotoUrl.startsWith('data:image/') && st.fotoUrl.length > 40_000) {
                  const prevLen = st.fotoUrl.length;
                  const compressed = await compressBase64String(st.fotoUrl, { maxWidth: 320, maxHeight: 360, quality: 0.72, targetMaxKB: 30 });
                  compressedCount++;
                  savedBytes += Math.max(0, prevLen - compressed.length);
                  return { ...st, fotoUrl: compressed };
                }
                return st;
              })
            );

            let newLogoUrl = schoolSettings.logoUrl;
            if (newLogoUrl && newLogoUrl.startsWith('data:image/') && newLogoUrl.length > 50_000) {
              const prevLen = newLogoUrl.length;
              newLogoUrl = await compressBase64String(newLogoUrl, { maxWidth: 320, maxHeight: 320, quality: 0.8, targetMaxKB: 35 });
              compressedCount++;
              savedBytes += Math.max(0, prevLen - newLogoUrl.length);
              setSchoolSettings(prev => ({ ...prev, logoUrl: newLogoUrl }));
            }

            if (compressedCount > 0) {
              onHydrateFromSpreadsheet?.({
                edu_siswaList: newSiswaList,
                edu_guruList: newGuruList,
                edu_stafList: newStafList,
              });
              setServerFeedback({
                type: 'success',
                text: `Berhasil mengompresi ${compressedCount} foto! Menghemat ${formatBytes(savedBytes)} ruang penyimpanan database. Data kini siap dikirim ke server.`,
              });
            } else {
              setServerFeedback({
                type: 'success',
                text: 'Semua foto di database sudah terkompresi optimal (ukuran sangat ringan).',
              });
            }
          } catch (err: any) {
            setServerFeedback({
              type: 'error',
              text: err?.message || 'Gagal mengompresi foto.',
            });
          } finally {
            setServerBusy(false);
          }
        };

        const handleRequestPushAllToServer = () => {
          const snapshot = buildFullSnapshot(true);
          const totalItems = Object.values(snapshot).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
          setWorkspaceConfirm({
            title: 'Kirim & Simpan Semua Data ke Server Terpusat',
            description: 'Seluruh koleksi data sekolah, CBT, absensi, rapor, administrasi guru, keuangan, dan Kasir POS dari perangkat ini akan disimpan ke Server Terpusat agar perangkat lain langsung dapat mengakses data terbaru.',
            targetLabel: serverStatus?.engineLabel || 'Server Terpusat (Built-in Storage)',
            affectedItems: [
              `${ALL_SERVER_SYNC_COLLECTIONS.length} koleksi lengkap (${totalItems} total rekaman data)`,
              `Master (Siswa ${siswaList?.length ?? 0}, Guru ${guruList?.length ?? 0}, Rombel ${rombelList?.length ?? 0})`,
              `Akademik & Keuangan (CBT, Rapor, Tagihan ${tagihanList?.length ?? 0}, Transaksi ${transaksiList?.length ?? 0}, POS Kasir)`
            ],
            confirmLabel: 'Ya, Simpan Semua ke Server',
            variant: 'primary',
            onConfirm: async () => {
              setServerBusy(true);
              setServerFeedback(null);
              try {
                const res = await pushServerFullSnapshot(snapshot, false);
                await refreshServerStatus();
                setServerFeedback({
                  type: 'success',
                  text: `Berhasil menyimpan ${res.totalCollections} koleksi (${res.totalRecords} data) ke ${res.engineLabel}. Semua perangkat lain kini dapat mengakses data ini.`,
                });
              } catch (err: any) {
                setServerFeedback({
                  type: 'error',
                  text: err?.message || 'Gagal mengirim data ke server.',
                });
              } finally {
                setServerBusy(false);
                setWorkspaceConfirm(null);
              }
            }
          });
        };

        const handleRequestPullFromServer = () => {
          setWorkspaceConfirm({
            title: 'Muat & Sinkronkan Semua Data dari Server',
            description: 'Data lokal di browser ini akan diperbarui menggunakan seluruh data terbaru yang tersimpan di Server Terpusat.',
            targetLabel: serverStatus?.engineLabel || 'Server Terpusat',
            affectedItems: [
              `${serverStatus?.totalCollections ?? 0} koleksi aktif (${serverStatus?.totalRecords ?? 0} total rekaman data) di Server`,
              'Menyegarkan Siswa, Guru, Keuangan, CBT, E-Rapor, Jadwal, Administrasi & Kasir POS'
            ],
            confirmLabel: 'Ya, Muat Data dari Server',
            variant: 'warning',
            onConfirm: async () => {
              setServerBusy(true);
              setServerFeedback(null);
              try {
                let res = await fetchServerFullSnapshot();
                if (!res.collections || Object.keys(res.collections).length === 0 || res.totalRecords === 0) {
                  const localSnap = buildFullSnapshot(true);
                  await pushServerFullSnapshot(localSnap, false);
                  res = await fetchServerFullSnapshot();
                  if (!res.collections || Object.keys(res.collections).length === 0 || res.totalRecords === 0) {
                    res = {
                      success: true,
                      mode: 'server-disk',
                      engineLabel: 'Server Terpusat (Lokal)',
                      totalCollections: Object.keys(localSnap).length,
                      totalRecords: Object.values(localSnap).reduce((acc: number, arr: any) => acc + (Array.isArray(arr) ? arr.length : 0), 0),
                      collections: localSnap,
                    };
                  }
                }
                onHydrateFromSpreadsheet?.(res.collections);
                await refreshServerStatus();
                setServerFeedback({
                  type: 'success',
                  text: `Berhasil memuat ${res.totalCollections} koleksi (${res.totalRecords} total rekaman data) dari ${res.engineLabel}.`,
                });
              } catch (err: any) {
                const localSnap = buildFullSnapshot(true);
                onHydrateFromSpreadsheet?.(localSnap);
                setServerFeedback({
                  type: 'success',
                  text: `Server offline. Data lokal berhasil dimuat dan disinkronkan (${Object.keys(localSnap).length} koleksi).`,
                });
              } finally {
                setServerBusy(false);
                setWorkspaceConfirm(null);
              }
            }
          });
        };

        const handleDownloadServerSnapshot = async () => {
          setServerBusy(true);
          setServerFeedback(null);
          try {
            let exportData: any;
            try {
              exportData = await fetchServerFullSnapshot();
            } catch {
              const snapshot = buildFullSnapshot(true);
              const totalRecords = Object.values(snapshot).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0);
              exportData = {
                success: true,
                mode: 'server-disk',
                engineLabel: 'Server Lokal / Browser Snapshot',
                totalCollections: Object.keys(snapshot).length,
                totalRecords,
                updatedAt: new Date().toISOString(),
                collections: snapshot,
              };
            }
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `Server-Database-Snapshot-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            URL.revokeObjectURL(url);
            setServerFeedback({
              type: 'success',
              text: `Snapshot backup (${exportData.totalRecords || 0} data) berhasil diunduh.`,
            });
          } catch (err: any) {
            setServerFeedback({
              type: 'error',
              text: err?.message || 'Gagal mengunduh snapshot backup.',
            });
          } finally {
            setServerBusy(false);
          }
        };

        const handleSaveRemoteServerUrl = async (rawTargetUrl: string) => {
          const trimmed = rawTargetUrl.trim();
          const normalized = trimmed ? normalizeServerApiUrl(trimmed) : '';
          if (trimmed && !normalized) {
            setServerFeedback({
              type: 'error',
              text: 'Masukkan URL server https://... yang valid (contoh: https://ais-pre-...run.app).',
            });
            return;
          }

          setServerBusy(true);
          setServerFeedback(null);
          try {
            const saved = setConfiguredServerApiUrl(normalized);
            setServerUrlInput(saved || '');
            setServerDbOverride('server');
            invalidateBackendStatusCache();

            const status = await fetchServerDbStatus(saved || undefined);
            setServerStatus(status);
            setSchoolSettings((prev) => ({
              ...prev,
              serverApiUrl: saved || '',
              databaseMode: 'server',
            }));

            const targetDisplay = status.resolvedServerUrl || saved || serverAccessUrl;
            setServerFeedback({
              type: status.connected ? 'success' : 'error',
              text: status.connected
                ? `Terhubung ke server ${SERVER_OWNER_EMAIL} (${targetDisplay}) — tersedia ${status.totalRecords ?? 0} data (${status.totalCollections ?? 0} koleksi).`
                : `URL disimpan, namun server ${targetDisplay} belum merespons (${status.error || 'Offline'}).`,
            });
          } catch (err: any) {
            setServerFeedback({
              type: 'error',
              text: err?.message || 'Gagal menghubungkan ke server tujuan.',
            });
          } finally {
            setServerBusy(false);
          }
        };

        const handleRequestMigrateFirestoreToServer = () => {
          const targetEndpoint = normalizeServerApiUrl(serverUrlInput) || activeConfiguredServer || serverAccessUrl;
          setWorkspaceConfirm({
            title: `Salin Data Firestore ke Server (${SERVER_OWNER_EMAIL})`,
            description: `Sistem akan mengambil koleksi terbaru dari Firestore (${FIRESTORE_DATABASE_ID}) serta melengkapi dengan data aktif di perangkat ini, lalu menyimpannya ke Server Terpusat agar ${VERCEL_APP_URL} dan semua perangkat langsung sinkron.`,
            targetLabel: `${SERVER_OWNER_EMAIL} — ${targetEndpoint}`,
            affectedItems: [
              `Sumber Firestore DB: ${FIRESTORE_DATABASE_ID}`,
              `Target Server: ${targetEndpoint}`,
              `${ALL_SERVER_SYNC_COLLECTIONS.length} koleksi sekolah, CBT, rapor, administrasi & Kasir POS`,
            ],
            confirmLabel: 'Ya, Salin Firestore → Server',
            variant: 'primary',
            onConfirm: async () => {
              setServerBusy(true);
              setServerFeedback(null);
              try {
                const directRes = await pullAllCollectionsFromFirestoreDirect(ALL_SERVER_SYNC_COLLECTIONS);
                const mergedSnapshot: Record<string, any[]> = { ...buildFullSnapshot(true) };
                for (const [colName, colItems] of Object.entries(directRes.collections)) {
                  if (Array.isArray(colItems) && colItems.length > 0) {
                    mergedSnapshot[colName] = colItems;
                  }
                }
                const pushRes = await pushServerFullSnapshot(mergedSnapshot, false);
                await refreshServerStatus();
                setServerFeedback({
                  type: 'success',
                  text: directRes.quotaLimited
                    ? `Berhasil menyalin ${pushRes.totalCollections} koleksi (${pushRes.totalRecords} data) dari cache/aplikasi ke ${pushRes.engineLabel} (sebagian baca Firestore dibatasi kuota).`
                    : `Berhasil menyalin ${pushRes.totalCollections} koleksi (${pushRes.totalRecords} data) dari Firestore ke ${pushRes.engineLabel} (${SERVER_OWNER_EMAIL}).`,
                });
              } catch (err: any) {
                setServerFeedback({
                  type: 'error',
                  text: err?.message || 'Gagal menyalin data dari Firestore ke Server.',
                });
              } finally {
                setServerBusy(false);
                setWorkspaceConfirm(null);
              }
            },
          });
        };

        const handleSaveSheetLink = () => {
          const cleanId = extractSpreadsheetId(sheetIdInput);
          if (!cleanId) {
            setSheetsFeedback({ type: 'error', text: 'Masukkan URL atau ID Google Spreadsheet yang valid.' });
            return;
          }
          const updated = saveSheetsDbConfig({
            enabled: true,
            spreadsheetId: cleanId,
            spreadsheetUrl: buildSpreadsheetUrl(cleanId),
          });
          setSheetsConfig(updated);
          setSchoolSettings(prev => ({
            ...prev,
            databaseMode: 'google_sheets',
            googleSyncSpreadsheetId: cleanId,
            googleSyncSpreadsheetUrl: updated.spreadsheetUrl,
          }));
          setSheetsFeedback({
            type: 'success',
            text: `Spreadsheet ID "${cleanId}" berhasil dihubungkan dan ditetapkan sebagai database aktif.`,
          });
        };

        const handleRequestCreateNewSpreadsheet = () => {
          setWorkspaceConfirm({
            title: 'Buat Spreadsheet Database Baru di Google Drive',
            description: 'Sistem akan membuat file Google Spreadsheet baru di Google Drive Anda, menyiapkan sheet "_DB_MASTER_STORE" serta tab laporan siap baca, dan mengisi seluruh data sekolah saat ini.',
            targetLabel: `File Baru: Database ${schoolSettings.namaSekolah || 'Sekolah'}`,
            affectedItems: [
              `Siswa (${siswaList?.length ?? 0}), Guru (${guruList?.length ?? 0}), Staf (${stafList?.length ?? 0})`,
              `Rombel (${rombelList?.length ?? 0}), Mapel (${mapelList?.length ?? 0}), Ekskul (${ekskulList?.length ?? 0})`,
              `CBT (Bank Soal ${bankSoalList?.length ?? 0}, Ujian ${ujianList?.length ?? 0}, Hasil ${hasilUjianList?.length ?? 0})`,
              `Keuangan (Tagihan ${tagihanList?.length ?? 0}, Transaksi ${transaksiList?.length ?? 0}, Gaji ${gajiList?.length ?? 0})`,
              `E-Rapor (${raporList?.length ?? 0}), Tahfidz (${raporTahfidzList?.length ?? 0}), Absensi & Pengaturan`
            ],
            confirmLabel: hasOAuth ? 'Buat Spreadsheet Sekarang' : 'Login Google & Buat Spreadsheet',
            variant: 'primary',
            onConfirm: async () => {
              setSheetsBusy(true);
              try {
                let token = userGoogleToken || '';
                if (!hasSheetsOAuthToken(token)) {
                  token = await handleGoogleConnect();
                  if (!token) {
                    setWorkspaceConfirm(null);
                    return;
                  }
                }
                const snapshot = buildFullSnapshot();
                const res = await createOrSyncFullDatabaseSpreadsheet({
                  snapshot,
                  explicitToken: token,
                  createNew: true,
                  title: `Database ${schoolSettings.namaSekolah || 'Sistem Sekolah'} (Master)`,
                  includeReportTabs: true,
                });
                setSheetIdInput(res.spreadsheetId);
                setSheetsConfig(getSheetsDbConfig());
                setSchoolSettings(prev => ({
                  ...prev,
                  databaseMode: 'google_sheets',
                  googleSyncSpreadsheetId: res.spreadsheetId,
                  googleSyncSpreadsheetUrl: res.spreadsheetUrl,
                  googleSyncLastTime: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                  googleSyncStatus: 'success',
                }));
                setSheetsFeedback({ type: 'success', text: res.message });
              } catch (err: any) {
                setSheetsFeedback({ type: 'error', text: err?.message || 'Gagal membuat Spreadsheet baru.' });
              } finally {
                setSheetsBusy(false);
                setWorkspaceConfirm(null);
              }
            }
          });
        };

        const handleRequestPushAllToSpreadsheet = () => {
          if (!effectiveSheetId && !hasOAuth) {
            handleRequestCreateNewSpreadsheet();
            return;
          }
          setWorkspaceConfirm({
            title: 'Simpan Semua Koleksi Data ke Google Spreadsheet',
            description: 'Tindakan ini akan menulis ulang isi tab "_DB_MASTER_STORE" dan memperbarui tab laporan di Google Spreadsheet dengan seluruh data terbaru dari aplikasi ini.',
            targetLabel: effectiveSheetId
              ? `${sheetsConfig.spreadsheetTitle || 'Spreadsheet Terhubung'} (${effectiveSheetId})`
              : 'Buat Spreadsheet Baru di Google Drive',
            affectedItems: [
              `${ALL_DB_COLLECTIONS.length} koleksi database lengkap (_DB_MASTER_STORE)`,
              `Siswa (${siswaList?.length ?? 0}), Guru (${guruList?.length ?? 0}), Staf (${stafList?.length ?? 0})`,
              `Tagihan (${tagihanList?.length ?? 0}), Transaksi (${transaksiList?.length ?? 0}), Gaji (${gajiList?.length ?? 0})`,
              `Rapor (${raporList?.length ?? 0}), Tahfidz (${raporTahfidzList?.length ?? 0}), Bank Soal (${bankSoalList?.length ?? 0})`
            ],
            confirmLabel: hasOAuth || hasBridge ? 'Ya, Simpan ke Spreadsheet' : 'Login Google & Simpan',
            variant: effectiveSheetId ? 'warning' : 'primary',
            onConfirm: async () => {
              setSheetsBusy(true);
              try {
                let token = userGoogleToken || '';
                if (!hasSheetsOAuthToken(token) && !hasBridge) {
                  token = await handleGoogleConnect();
                  if (!token) {
                    setWorkspaceConfirm(null);
                    return;
                  }
                }
                const snapshot = buildFullSnapshot();
                const res = await createOrSyncFullDatabaseSpreadsheet({
                  snapshot,
                  explicitToken: token,
                  spreadsheetId: effectiveSheetId || undefined,
                  createNew: !effectiveSheetId,
                  includeReportTabs: true,
                });
                setSheetIdInput(res.spreadsheetId);
                setSheetsConfig(getSheetsDbConfig());
                setSchoolSettings(prev => ({
                  ...prev,
                  databaseMode: 'google_sheets',
                  googleSyncSpreadsheetId: res.spreadsheetId,
                  googleSyncSpreadsheetUrl: res.spreadsheetUrl,
                  googleSyncLastTime: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                  googleSyncStatus: 'success',
                }));
                setSheetsFeedback({ type: 'success', text: res.message });
              } catch (err: any) {
                setSheetsFeedback({ type: 'error', text: err?.message || 'Gagal menyimpan data ke Spreadsheet.' });
              } finally {
                setSheetsBusy(false);
                setWorkspaceConfirm(null);
              }
            }
          });
        };

        const handleRequestPullFromSpreadsheet = () => {
          if (!effectiveSheetId) {
            setSheetsFeedback({ type: 'error', text: 'Hubungkan atau tempel ID Spreadsheet terlebih dahulu sebelum memuat data.' });
            return;
          }
          setWorkspaceConfirm({
            title: 'Muat & Pulihkan Semua Data dari Spreadsheet',
            description: 'Seluruh data yang tersimpan di browser ini akan digantikan oleh data master terbaru yang tersimpan di tab "_DB_MASTER_STORE" Google Spreadsheet.',
            targetLabel: `${sheetsConfig.spreadsheetTitle || 'Spreadsheet Terhubung'} (${effectiveSheetId})`,
            affectedItems: [
              'Seluruh 25+ koleksi aplikasi (Siswa, Guru, Keuangan, CBT, E-Rapor, Absensi, Pengaturan)',
              'Cache penyimpanan lokal akan disegarkan otomatis sesuai isi Spreadsheet'
            ],
            confirmLabel: hasOAuth || hasBridge ? 'Ya, Muat dari Spreadsheet' : 'Login Google & Muat Data',
            variant: 'warning',
            onConfirm: async () => {
              setSheetsBusy(true);
              try {
                let token = userGoogleToken || '';
                if (!hasSheetsOAuthToken(token) && !hasBridge) {
                  token = await handleGoogleConnect();
                  if (!token) {
                    setWorkspaceConfirm(null);
                    return;
                  }
                }
                const result = await loadFullSnapshotFromSpreadsheet({
                  spreadsheetId: effectiveSheetId,
                  explicitToken: token,
                });
                saveSheetsDbConfig({
                  enabled: true,
                  spreadsheetId: result.spreadsheetId,
                  spreadsheetTitle: result.spreadsheetTitle,
                  lastSyncTime: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
                });
                onHydrateFromSpreadsheet?.(result.collections);
                setSheetsConfig(getSheetsDbConfig());
                setSheetsFeedback({
                  type: 'success',
                  text: `Berhasil memuat ${Object.keys(result.collections).length} koleksi (${result.totalRecords} total rekaman data) dari Google Spreadsheet "${result.spreadsheetTitle}".`,
                });
              } catch (err: any) {
                setSheetsFeedback({ type: 'error', text: err?.message || 'Gagal membaca data dari Spreadsheet.' });
              } finally {
                setSheetsBusy(false);
                setWorkspaceConfirm(null);
              }
            }
          });
        };

        const handleToggleAutoSync = () => {
          const nextEnabled = !(schoolSettings.googleSyncEnabled && schoolSettings.sheetsAutoSyncConfirmed);
          if (!nextEnabled) {
            saveSheetsDbConfig({ autoSync: false, autoSyncConsentGranted: false });
            setSchoolSettings(prev => ({
              ...prev,
              googleSyncEnabled: false,
              sheetsAutoSyncConfirmed: false,
            }));
            setSheetsFeedback({ type: 'success', text: 'Auto-sync laporan Google Spreadsheet dimatikan.' });
            return;
          }
          setWorkspaceConfirm({
            title: 'Aktifkan Sinkronisasi Otomatis ke Spreadsheet',
            description: 'Setelah diaktifkan, setiap perubahan data master & laporan akan otomatis disinkronkan ke Google Spreadsheet target tanpa kuota harian Firestore.',
            targetLabel: effectiveSheetId
              ? `${sheetsConfig.spreadsheetTitle || 'Spreadsheet Terhubung'} (${effectiveSheetId})`
              : 'Buat Spreadsheet otomatis saat sinkronisasi pertama',
            affectedItems: [
              'Pembaruan otomatis tab _DB_MASTER_STORE serta tab laporan manusiawi',
              'Dapat dimatikan kapan saja dari halaman ini'
            ],
            confirmLabel: 'Aktifkan Auto-Sync',
            variant: 'primary',
            onConfirm: () => {
              saveSheetsDbConfig({
                enabled: true,
                autoSync: true,
                autoSyncConsentGranted: true,
                spreadsheetId: effectiveSheetId,
              });
              setSchoolSettings(prev => ({
                ...prev,
                databaseMode: 'google_sheets',
                googleSyncEnabled: true,
                sheetsAutoSyncConfirmed: true,
                googleSyncSpreadsheetId: effectiveSheetId || prev.googleSyncSpreadsheetId,
              }));
              setSheetsConfig(getSheetsDbConfig());
              setSheetsFeedback({ type: 'success', text: 'Sinkronisasi otomatis Google Spreadsheet berhasil diaktifkan.' });
              setWorkspaceConfirm(null);
            }
          });
        };

        const handleSaveAndTestBridge = async () => {
          const validUrl = normalizeAppsScriptUrl(appsScriptInput);
          if (appsScriptInput.trim() && !validUrl) {
            setSheetsFeedback({
              type: 'error',
              text: 'URL Apps Script harus dimulai dengan https://script.google.com/macros/s/...',
            });
            return;
          }
          setSheetsBusy(true);
          try {
            const updated = saveSheetsDbConfig({
              appsScriptUrl: validUrl,
              enabled: validUrl ? true : sheetsConfig.enabled,
            });
            setSheetsConfig(updated);
            setSchoolSettings(prev => ({
              ...prev,
              sheetsAppsScriptUrl: validUrl,
              databaseMode: validUrl ? 'google_sheets' : prev.databaseMode,
            }));
            if (validUrl) {
              const testRes = await loadFullSnapshotFromSpreadsheet({
                spreadsheetId: effectiveSheetId || undefined,
              });
              setSheetsFeedback({
                type: 'success',
                text: `Bridge Apps Script aktif! Terhubung ke "${testRes.spreadsheetTitle}" (${testRes.totalRecords} data siap diakses lintas browser tanpa login Google).`,
              });
            } else {
              setSheetsFeedback({ type: 'success', text: 'URL Bridge Apps Script dikosongkan.' });
            }
          } catch (err: any) {
            setSheetsFeedback({
              type: 'error',
              text: `URL disimpan, namun uji koneksi gagal: ${err?.message || 'Pastikan Web App sudah di-deploy dengan akses Anyone.'}`,
            });
          } finally {
            setSheetsBusy(false);
          }
        };

        return (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* SERVER DATABASE TERPUSAT (MULTI-DEVICE) */}
            <div className="bg-[#121212] border border-sky-500/35 rounded-2xl overflow-hidden shadow-xl">
              <div className="p-5 border-b border-slate-800 bg-gradient-to-r from-sky-950/60 via-[#151a24] to-[#121212] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-sky-500/15 border border-sky-500/30 rounded-xl shrink-0">
                    <Server className="w-6 h-6 text-sky-400" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold text-base text-white">Server Database Terpusat (Akses Semua Perangkat)</h3>
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase ${
                        serverStatus?.connected
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      }`}>
                        {serverLoading ? 'Memeriksa...' : serverStatus?.connected ? 'Server Online' : 'Offline'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Semua data sekolah, absensi, CBT, rapor, administrasi guru, keuangan, dan Kasir POS disimpan langsung di Server sehingga perangkat lain (laptop, tablet, HP guru/staf/siswa) dapat mengakses data yang sama dari mana pun.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={serverLoading}
                  onClick={() => void refreshServerStatus()}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${serverLoading ? 'animate-spin' : ''}`} /> Segarkan Status
                </button>
              </div>

              <div className="p-6 space-y-5">
                {serverFeedback && (
                  <div className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
                    serverFeedback.type === 'success'
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                  }`}>
                    <div className="flex items-center gap-2">
                      {serverFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                      <span>{serverFeedback.text}</span>
                    </div>
                    <button type="button" onClick={() => setServerFeedback(null)} className="text-slate-400 hover:text-white">✕</button>
                  </div>
                )}

                {/* Live Server Telemetry Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 bg-[#181818] border border-slate-800 rounded-xl space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-sky-400" /> Mesin Penyimpanan Server
                    </span>
                    <p className="text-xs font-extrabold text-white">
                      {serverStatus?.engineLabel || 'Server Terpusat (Built-in Storage)'}
                    </p>
                  </div>
                  <div className="p-3.5 bg-[#181818] border border-slate-800 rounded-xl space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-emerald-400" /> Data Tersimpan di Server
                    </span>
                    <p className="text-xs font-extrabold text-emerald-300">
                      {serverStatus?.totalRecords ?? 0} Rekaman ({serverStatus?.totalCollections ?? 0} Koleksi)
                    </p>
                  </div>
                  <div className="p-3.5 bg-[#181818] border border-slate-800 rounded-xl space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" /> Pembaruan Server Terakhir
                    </span>
                    <p className="text-xs font-bold text-slate-200">
                      {serverStatus?.updatedAt
                        ? new Date(serverStatus.updatedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
                        : 'Belum ada sinkronisasi'}
                    </p>
                  </div>
                </div>

                {serverStatus?.warning && !(serverStatus.mode === 'server-disk' && serverStatus.warning.includes('MongoDB')) && (
                  <div className="p-3.5 bg-amber-950/35 border border-amber-500/35 rounded-xl flex items-start gap-2.5 text-[11px] text-amber-200 leading-relaxed">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{serverStatus.warning}</span>
                  </div>
                )}

                {serverStatus?.ephemeral && (
                  <div className="p-3.5 bg-amber-950/35 border border-amber-500/35 rounded-xl flex items-start gap-2.5 text-[11px] text-amber-200 leading-relaxed">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Lingkungan server ini memakai penyimpanan sementara (ephemeral). Untuk hosting serverless agar data tetap permanen saat server restart, tambahkan <code className="text-amber-100 font-bold">MONGODB_URI</code> atau <code className="text-amber-100 font-bold">FIREBASE_RTDB_URL</code> pada variabel lingkungan server.
                    </span>
                  </div>
                )}

                {/* KONEKSI DOMAIN VERCEL <-> SERVER GIARH0410@GMAIL.COM */}
                <div className="p-4 bg-[#161922] border border-sky-500/35 rounded-xl space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <h4 className="text-xs font-extrabold text-sky-300 flex items-center gap-2">
                        <Globe className="w-4 h-4 text-sky-400 shrink-0" />
                        Koneksi Domain Vercel ↔ Server {SERVER_OWNER_EMAIL}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Hubungkan <span className="text-slate-200 font-semibold">{VERCEL_APP_URL}</span> langsung ke server pusat <span className="text-sky-300 font-semibold">{SERVER_OWNER_EMAIL}</span>.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-[10px] font-bold text-sky-200 shrink-0">
                      Firestore ID: {FIRESTORE_DATABASE_ID.slice(0, 22)}…
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                    <div className="p-2.5 bg-[#12141b] border border-slate-800 rounded-lg">
                      <span className="text-slate-400 block">Akun Pemilik Server</span>
                      <span className="font-bold text-white font-mono">{SERVER_OWNER_EMAIL}</span>
                    </div>
                    <div className="p-2.5 bg-[#12141b] border border-slate-800 rounded-lg min-w-0">
                      <span className="text-slate-400 block">Endpoint Server Aktif Saat Ini</span>
                      <span className="font-bold text-emerald-300 font-mono truncate block" title={resolvedEndpointLabel}>
                        {resolvedEndpointLabel}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-slate-300 block">
                      URL Server Pusat ({SERVER_OWNER_EMAIL})
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={serverUrlInput}
                        onChange={(e) => setServerUrlInput(e.target.value)}
                        placeholder="Kosongkan untuk Server Lokal (Sama) atau masukkan URL kustom..."
                        className="flex-1 bg-[#101218] border border-slate-700 focus:border-sky-500 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono outline-none"
                      />
                      <button
                        type="button"
                        disabled={serverBusy}
                        onClick={() => void handleSaveRemoteServerUrl(serverUrlInput)}
                        className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                      >
                        {serverBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
                        Simpan & Hubungkan
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={serverBusy}
                        onClick={() => {
                          setServerUrlInput('');
                          void handleSaveRemoteServerUrl('');
                        }}
                        className="px-3 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-500/35 rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Gunakan Server Lokal ({SERVER_OWNER_EMAIL})
                      </button>
                      <button
                        type="button"
                        disabled={serverBusy}
                        onClick={() => {
                          setServerUrlInput('');
                          void handleSaveRemoteServerUrl('');
                        }}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Pakai Server Domain Ini
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(shareableVercelUrl);
                          setServerFeedback({
                            type: 'success',
                            text: `Tautan Vercel otomatis terhubung ke server disalin: ${shareableVercelUrl}`,
                          });
                        }}
                        className="px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/35 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" /> Salin Link vercel.app/?serverUrl=...
                      </button>
                    </div>
                  </div>
                </div>

                {/* Multi-device Server Access URL */}
                <div className="p-4 bg-[#181818] border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-sky-400 shrink-0" />
                      Alamat Akses Perangkat Lain (HP / Laptop / Tablet)
                    </h4>
                    <p className="text-[11px] text-slate-400 truncate font-mono">
                      {shareableVercelUrl || serverAccessUrl || 'https://...'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const linkToCopy = shareableVercelUrl || serverAccessUrl;
                      if (linkToCopy) {
                        navigator.clipboard.writeText(linkToCopy);
                        setServerFeedback({
                          type: 'success',
                          text: 'Tautan akses server berhasil disalin! Buka alamat tersebut di perangkat lain untuk langsung mengakses data server.',
                        });
                      }
                    }}
                    className="px-3.5 py-2 bg-sky-600/20 hover:bg-sky-600/30 text-sky-200 border border-sky-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin Tautan Akses
                  </button>
                </div>

                {/* Server Actions: Push All, Pull All, Migrate Firestore, Download Snapshot, Auto Compress Photos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <button
                    type="button"
                    disabled={serverBusy}
                    onClick={handleRequestPushAllToServer}
                    className="py-3 px-3 bg-sky-600 hover:bg-sky-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-sky-600/20 cursor-pointer disabled:opacity-60"
                  >
                    {serverBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                    Kirim ke Server
                  </button>
                  <button
                    type="button"
                    disabled={serverBusy}
                    onClick={handleRequestPullFromServer}
                    className="py-3 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-emerald-600/20 cursor-pointer disabled:opacity-60"
                  >
                    {serverBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    Muat dari Server
                  </button>
                  <button
                    type="button"
                    disabled={serverBusy}
                    onClick={handleAutoCompressAllPhotos}
                    className="py-3 px-3 bg-amber-600 hover:bg-amber-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-amber-600/20 cursor-pointer disabled:opacity-60"
                    title="Kompres otomatis seluruh pas foto profil dan logo di database ke ukuran ultra-ringan"
                  >
                    {serverBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    Kompres Foto
                  </button>
                  <button
                    type="button"
                    disabled={serverBusy}
                    onClick={handleRequestMigrateFirestoreToServer}
                    className="py-3 px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-indigo-600/20 cursor-pointer disabled:opacity-60"
                  >
                    {serverBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                    Salin Firestore
                  </button>
                  <button
                    type="button"
                    disabled={serverBusy}
                    onClick={() => void handleDownloadServerSnapshot()}
                    className="py-3 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <FileText className="w-4 h-4 text-sky-400" />
                    Unduh Backup
                  </button>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-emerald-400 bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-500/20">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>Fitur Kompresi Foto Otomatis aktif: Setiap pas foto siswa, guru, staf, logo, dan produk otomatis dikompresi ringan (menghemat 90-98% ukuran file, mencegah Payload 413).</span>
                </div>

                {/* 1. Database Engine Selector (3 Engines) */}
                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                    1. Pilih Mesin Database Utama Aplikasi
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() => handleSelectDatabaseMode('server')}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                        activeEngine === 'server'
                          ? 'bg-sky-950/40 border-sky-500 ring-2 ring-sky-500/30'
                          : 'bg-[#181818] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-sky-300 flex items-center gap-2">
                          <Server className="w-4 h-4 shrink-0" /> Server Terpusat
                        </span>
                        {activeEngine === 'server' && (
                          <span className="px-2 py-0.5 rounded bg-sky-500 text-slate-950 text-[10px] font-black">AKTIF</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Menyimpan seluruh data ke server terpusat (Built-in / MongoDB / RTDB) agar langsung bisa diakses semua perangkat di mana saja tanpa login Google.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectDatabaseMode('google_sheets')}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                        activeEngine === 'google_sheets'
                          ? 'bg-emerald-950/35 border-emerald-500 ring-2 ring-emerald-500/30'
                          : 'bg-[#181818] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-2">
                          <FileSpreadsheet className="w-4 h-4 shrink-0" /> Google Spreadsheet
                        </span>
                        {activeEngine === 'google_sheets' && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-black">AKTIF</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Membaca & menyimpan seluruh koleksi melalui Google Sheets API + tab laporan otomatis tanpa batas kuota harian.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectDatabaseMode('firestore')}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                        activeEngine === 'firestore'
                          ? 'bg-indigo-950/35 border-indigo-500 ring-2 ring-indigo-500/30'
                          : 'bg-[#181818] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-indigo-300 flex items-center gap-2">
                          <Database className="w-4 h-4 shrink-0" /> Firebase Firestore
                        </span>
                        {activeEngine === 'firestore' && (
                          <span className="px-2 py-0.5 rounded bg-indigo-500 text-white text-[10px] font-black">AKTIF</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Database cloud bawaan Firebase dengan listener real-time (terikat kuota paket Firestore Anda).
                      </p>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#121212] border border-emerald-500/30 rounded-2xl overflow-hidden shadow-xl">
              <div className="p-5 border-b border-slate-800 bg-gradient-to-r from-emerald-950/50 via-[#151a24] to-[#121212] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/30 rounded-xl shrink-0">
                    <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold text-base text-white">Database Google Spreadsheet (Tanpa Batas Kuota)</h3>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-extrabold uppercase">
                        {isSheetsMode ? 'Aktif Dipakai' : 'Siap Diaktifkan'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      Simpan seluruh 25+ koleksi aplikasi (Siswa, Guru, Keuangan, CBT, E-Rapor, Absensi, Pengaturan) langsung di Google Sheets Anda sehingga tidak dibatasi kuota tulis harian Firestore.
                    </p>
                  </div>
                </div>
                {sheetsConfig.spreadsheetUrl && (
                  <a
                    href={sheetsConfig.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Buka Spreadsheet
                  </a>
                )}
              </div>

              <div className="p-6 space-y-6">
                {sheetsFeedback && !sheetsFeedback.text.toLowerCase().includes('429') && !sheetsFeedback.text.toLowerCase().includes('quota') && (
                  <div className={`p-3.5 rounded-xl border text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    sheetsFeedback.type === 'success'
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                  }`}>
                    <div className="flex items-start gap-2">
                      {sheetsFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-2">
                        <span>{sheetsFeedback.text}</span>
                        {sheetsFeedback.unauthorizedHost && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(sheetsFeedback.unauthorizedHost!);
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" /> Salin {sheetsFeedback.unauthorizedHost}
                            </button>
                            <a
                              href={FIREBASE_AUTHORIZED_DOMAINS_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" /> Buka Authorized Domains Firebase
                            </a>
                          </div>
                        )}
                        {sheetsFeedback.oauthTestingBlocked && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <a
                              href={GOOGLE_OAUTH_AUDIENCE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-[11px] font-extrabold flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" /> Tambah Test Users / Publish App (Google Cloud)
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                    <button type="button" onClick={() => setSheetsFeedback(null)} className="text-slate-400 hover:text-white self-end sm:self-center">✕</button>
                  </div>
                )}

                {/* 2. Google Workspace Account Connection */}
                <div className="p-4 bg-[#181818] border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-white flex items-center gap-2">
                      <ShieldCheck className={`w-4 h-4 ${hasOAuth ? 'text-emerald-400' : 'text-amber-400'}`} />
                      2. Koneksi Akun Google Sheets & Drive
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      {hasOAuth
                        ? `Terhubung dengan izin Google Sheets & Drive (${userEmail || 'Akun Google'}).`
                        : 'Masuk dengan akun Google untuk membuat, membaca, dan menulis langsung ke file Spreadsheet di Google Drive Anda.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {hasOAuth ? (
                      <button
                        type="button"
                        disabled={sheetsAuthBusy}
                        onClick={handleGoogleDisconnect}
                        className="px-4 py-2 bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border border-rose-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Putuskan Google
                      </button>
                    ) : (
                      <GoogleSignInButton
                        onClick={handleGoogleConnect}
                        loading={sheetsAuthBusy}
                        label="Sign in with Google"
                      />
                    )}
                  </div>
                </div>

                {/* 3. Target Spreadsheet Configuration */}
                <div className="p-4 bg-[#181818] border border-slate-800 rounded-xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-2">
                        <Cloud className="w-4 h-4 text-sky-400" />
                        3. Target Google Spreadsheet Database
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Tempel URL/ID Google Spreadsheet yang sudah ada atau buat Spreadsheet Master baru di Google Drive Anda.
                      </p>
                    </div>
                    {sheetsConfig.lastSyncTime && (
                      <span className="text-[10px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-lg font-semibold">
                        Sync Terakhir: {sheetsConfig.lastSyncTime}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col md:flex-row gap-2">
                    <input
                      type="text"
                      value={sheetIdInput}
                      onChange={e => setSheetIdInput(e.target.value)}
                      placeholder="Tempel URL atau Spreadsheet ID (misal: https://docs.google.com/spreadsheets/d/...)"
                      className="flex-1 p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveSheetLink}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs border border-slate-700 transition-all cursor-pointer shrink-0"
                    >
                      Hubungkan ID
                    </button>
                    <button
                      type="button"
                      disabled={sheetsBusy}
                      onClick={handleRequestCreateNewSpreadsheet}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20 cursor-pointer shrink-0 disabled:opacity-60"
                    >
                      {sheetsBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      Buat Spreadsheet Baru
                    </button>
                  </div>

                  {/* Auto-Sync Opt-in */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-white">Sinkronisasi Laporan Otomatis (Auto-Sync)</p>
                      <p className="text-[10px] text-slate-400">Perbarui laporan & database Spreadsheet secara otomatis saat ada perubahan data master.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleAutoSync}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                        schoolSettings.googleSyncEnabled && schoolSettings.sheetsAutoSyncConfirmed
                          ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {schoolSettings.googleSyncEnabled && schoolSettings.sheetsAutoSyncConfirmed ? 'Auto-Sync Aktif (Matikan)' : 'Aktifkan Auto-Sync'}
                    </button>
                  </div>
                </div>

                {/* 4. Manual 2-Way Backup & Restore */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl space-y-3 flex flex-col justify-between">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-emerald-200 flex items-center gap-2">
                        <UploadCloud className="w-4 h-4 text-emerald-400" />
                        Simpan Semua Data ke Spreadsheet
                      </h4>
                      <p className="text-[11px] text-emerald-300/80 leading-relaxed">
                        Menulis seluruh 25+ koleksi aplikasi secara utuh (lossless) ke tab <code className="text-emerald-200">_DB_MASTER_STORE</code> sekaligus memperbarui 10 tab laporan Excel rapi.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={sheetsBusy}
                      onClick={handleRequestPushAllToSpreadsheet}
                      className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {sheetsBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                      Simpan Penuh ke Spreadsheet
                    </button>
                  </div>

                  <div className="p-4 bg-sky-950/20 border border-sky-500/30 rounded-xl space-y-3 flex flex-col justify-between">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-sky-200 flex items-center gap-2">
                        <Download className="w-4 h-4 text-sky-400" />
                        Muat & Pulihkan dari Spreadsheet
                      </h4>
                      <p className="text-[11px] text-sky-300/80 leading-relaxed">
                        Menarik seluruh data terbaru dari Spreadsheet target ke perangkat/browser ini secara langsung tanpa perlu impor file JSON manual.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={sheetsBusy}
                      onClick={handleRequestPullFromSpreadsheet}
                      className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {sheetsBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      Muat Data dari Spreadsheet
                    </button>
                  </div>
                </div>

                {/* 5. Cross-browser Link & Optional Apps Script Bridge */}
                <div className="p-4 bg-[#181818] border border-slate-800 rounded-xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-2">
                        <Link2 className="w-4 h-4 text-purple-400" />
                        4. Akses Lintas Browser & Perangkat Lain
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Buka tautan konfigurasi di browser/HP lain agar langsung terhubung ke Spreadsheet yang sama tanpa input ID ulang.
                      </p>
                    </div>
                    {shareableUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(shareableUrl);
                          setSheetsFeedback({ type: 'success', text: 'Tautan akses lintas browser disalin ke clipboard!' });
                        }}
                        className="px-3.5 py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-200 border border-purple-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" /> Salin Link Browser Lain
                      </button>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          <Code2 className="w-4 h-4 text-amber-400" />
                          Jembatan Apps Script Web App (Opsional: Akses Siswa/Guru Tanpa Login Google)
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Jika ingin Siswa & Guru di browser lain mengakses Spreadsheet tanpa wajib klik Sign in with Google, deploy skrip jembatan di Spreadsheet Anda lalu tempel URL-nya di sini.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAppsScriptGuide(prev => !prev)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-lg text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        {showAppsScriptGuide ? 'Sembunyikan Kode' : 'Lihat Kode Apps Script'}
                      </button>
                    </div>

                    {showAppsScriptGuide && (
                      <div className="p-3 bg-[#101218] border border-slate-800 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            Extensions &gt; Apps Script &gt; Deploy Web App (Anyone)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(getRecommendedAppsScriptCode(effectiveSheetId));
                              setSheetsFeedback({ type: 'success', text: 'Kode Apps Script berhasil disalin!' });
                            }}
                            className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" /> Salin Kode
                          </button>
                        </div>
                        <pre className="text-[10px] font-mono text-slate-300 bg-black/50 p-3 rounded-lg overflow-x-auto max-h-52">
                          {getRecommendedAppsScriptCode(effectiveSheetId)}
                        </pre>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={appsScriptInput}
                        onChange={e => setAppsScriptInput(e.target.value)}
                        placeholder="https://script.google.com/macros/s/.../exec"
                        className="flex-1 p-2.5 bg-[#121212] border border-slate-700 rounded-xl text-xs font-mono text-white focus:border-amber-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={sheetsBusy}
                        onClick={handleSaveAndTestBridge}
                        className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-extrabold rounded-xl text-xs transition-all cursor-pointer shrink-0 disabled:opacity-60"
                      >
                        Simpan & Uji Bridge
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* SUBTAB 7: SISTEM & DATABASE (RESET) */}
      {activeSubTab === 'sistem' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="p-4 bg-sky-950/25 border border-sky-500/35 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-sky-500/20 rounded-xl shrink-0">
                <Server className="w-5 h-5 text-sky-400" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-sky-200">Server Terpusat &amp; Database Spreadsheet</h4>
                <p className="text-[11px] text-sky-300/80">Simpan seluruh data di Server Terpusat agar semua perangkat bisa mengaksesnya dari mana pun, atau hubungkan Google Sheets.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveSubTab('keamanan')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-sky-200 border border-sky-500/30 font-extrabold rounded-xl text-xs cursor-pointer flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-sky-400" /> Ganti Password Admin
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('database_sheets')}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-extrabold rounded-xl text-xs cursor-pointer"
              >
                Kelola Server &amp; Spreadsheet
              </button>
            </div>
          </div>
          <div className="bg-[#121212] border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-800 bg-[#151515] flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm flex items-center gap-2 text-rose-400">
                  <ShieldAlert className="w-4 h-4 text-rose-500" />
                  Manajemen Database & Reset Sistem
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Hapus data demo dan bersihkan database untuk mulai dari awal</p>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="p-4 bg-rose-950/20 border border-rose-500/30 rounded-xl space-y-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-rose-500/20 rounded-lg shrink-0">
                    <AlertCircle className="w-5 h-5 text-rose-500" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-xs text-rose-200">Hapus Seluruh Data Demo (Factory Reset)</h4>
                    <p className="text-[11px] text-rose-300/80 leading-relaxed">
                      Tindakan ini akan menghapus <strong>SELURUH</strong> data yang ada di database Firestore Anda, termasuk:
                      Siswa, Guru, Staf, Rombel, Mata Pelajaran, Tagihan Keuangan, Transaksi, dan Absensi.
                    </p>
                  </div>
                </div>
                
                <div className="pt-2">
                  <button
                    onClick={() => {
                      const confirmText = "HAPUS_SEMUA_DATA";
                      const userInput = window.prompt(`Ketik "${confirmText}" untuk mengkonfirmasi penghapusan seluruh data sistem secara permanen:`);
                      
                      if (userInput === confirmText) {
                        safeSetStorageItem('edu_system_reset', 'true');
                        alert('Sistem akan direset. Aplikasi akan memuat ulang untuk membersihkan database.');
                        window.location.reload();
                      }
                    }}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-extrabold rounded-xl text-xs transition-all shadow-lg shadow-rose-600/20 flex items-center gap-2 cursor-pointer w-full sm:w-auto justify-center"
                  >
                    <Zap className="w-4 h-4 text-amber-300" />
                    Reset Data & Bersihkan Database
                  </button>
                </div>
              </div>

              {systemFeedback && (
                <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  systemFeedback.type === 'success'
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                }`}>
                  {systemFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{systemFeedback.text}</span>
                </div>
              )}

              <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl space-y-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-emerald-500/20 rounded-lg shrink-0">
                    <Database className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-xs text-emerald-200">Pulihkan Database Awal (Data Demo Lengkap)</h4>
                    <p className="text-[11px] text-emerald-300/80 leading-relaxed">
                      Kembalikan seluruh data demo awal (Siswa, Guru, Rombel, Jadwal Ujian, Keuangan, dan Absensi) jika sebelumnya terhapus atau direset.
                    </p>
                  </div>
                </div>
                
                <div className="pt-2">
                  {!confirmRestoreDemo ? (
                    <button
                      onClick={() => setConfirmRestoreDemo(true)}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2 cursor-pointer w-full sm:w-auto justify-center"
                    >
                      <RefreshCw className="w-4 h-4 text-white" />
                      Pulihkan Database Awal
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          localStorage.removeItem('edu_system_reset');
                          localStorage.removeItem('edu_siswa_force_clear');
                          localStorage.removeItem('edu_tagihan_force_clear');
                          localStorage.removeItem('edu_transaksi_force_clear');
                          localStorage.removeItem('edu_tarif_force_clear');
                          localStorage.removeItem('edu_guruList');
                          localStorage.removeItem('edu_rombelList');
                          localStorage.removeItem('edu_siswaList');
                          localStorage.removeItem('edu_mapelList');
                          localStorage.removeItem('edu_tagihanList');
                          localStorage.removeItem('edu_transaksiList');
                          safeSetStorageItem('edu_demo_seed_requested', 'true');
                          setSystemFeedback({ type: 'success', text: 'Database awal berhasil dipulihkan! Halaman akan dimuat ulang...' });
                          setTimeout(() => window.location.reload(), 600);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs transition-all cursor-pointer"
                      >
                        Ya, Pulihkan Sekarang
                      </button>
                      <button
                        onClick={() => setConfirmRestoreDemo(false)}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Backup & Restore JSON Feature */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-blue-950/20 border border-blue-500/30 rounded-xl space-y-3 flex flex-col justify-between">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-blue-500/20 rounded-lg shrink-0">
                      <Download className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-xs text-blue-200">Backup Data Sistem (JSON)</h4>
                      <p className="text-[11px] text-blue-300/80 leading-relaxed">
                        Unduh seluruh database aplikasi (Siswa, Guru, Keuangan, CBT, Absensi, Rapor, dll.) ke dalam file backup berformat JSON untuk arsip atau migrasi.
                      </p>
                    </div>
                  </div>
                  
                  <div className="pt-2">
                    <button
                      onClick={() => {
                        const backupData: Record<string, any> = {};
                        for (let i = 0; i < localStorage.length; i++) {
                          const key = localStorage.key(i);
                          if (
                            key &&
                            (key.startsWith('edu_') || key.startsWith('sim_') || key.startsWith('pos_')) &&
                            key !== 'edu_system_reset' &&
                            key !== 'edu_backup_restore_pending' &&
                            key !== 'edu_demo_seed_requested'
                          ) {
                            const val = localStorage.getItem(key);
                            if (val !== null) {
                              try {
                                const parsed = JSON.parse(val);
                                backupData[key] = typeof parsed === 'string' ? (unwrapStoredString(parsed) ?? parsed) : parsed;
                              } catch {
                                backupData[key] = unwrapStoredString(val) ?? val;
                              }
                            }
                          }
                        }
                        backupData._backupVersion = '2.0';
                        backupData._backupTimestamp = new Date().toISOString();

                        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
                        const downloadAnchor = document.createElement('a');
                        downloadAnchor.setAttribute("href", dataStr);
                        downloadAnchor.setAttribute("download", `Database-Sekolah-Backup-${new Date().toISOString().split('T')[0]}.json`);
                        document.body.appendChild(downloadAnchor);
                        downloadAnchor.click();
                        downloadAnchor.remove();
                        setSystemFeedback({ type: 'success', text: 'File backup JSON berhasil diunduh.' });
                      }}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl text-xs transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2 cursor-pointer w-full justify-center"
                    >
                      <Download className="w-4 h-4 text-white" />
                      Unduh Backup JSON
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-purple-950/20 border border-purple-500/30 rounded-xl space-y-3 flex flex-col justify-between">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-purple-500/20 rounded-lg shrink-0">
                      <UploadCloud className="w-5 h-5 text-purple-400" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-xs text-purple-200">Pulihkan Data dari File Backup</h4>
                      <p className="text-[11px] text-purple-300/80 leading-relaxed">
                        Unggah file backup JSON sebelumnya untuk mengembalikan seluruh data sekolah secara utuh ke perangkat ini.
                      </p>
                    </div>
                  </div>
                  
                  <div className="pt-2">
                    <input
                      type="file"
                      accept=".json"
                      ref={backupFileInputRef}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          try {
                            const content = ev.target?.result as string;
                            const parsed = JSON.parse(content);
                            if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
                              throw new Error('Format file backup tidak valid');
                            }
                            setPendingBackupData(parsed);
                            setSystemFeedback(null);
                          } catch (err) {
                            setSystemFeedback({ type: 'error', text: 'Gagal membaca file backup: Pastikan file JSON backup valid.' });
                            console.error(err);
                          }
                          if (e.target) e.target.value = '';
                        };
                        reader.readAsText(file);
                      }}
                      className="hidden"
                    />
                    {!pendingBackupData ? (
                      <button
                        onClick={() => backupFileInputRef.current?.click()}
                        className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-extrabold rounded-xl text-xs transition-all shadow-lg shadow-purple-600/20 flex items-center gap-2 cursor-pointer w-full justify-center"
                      >
                        <UploadCloud className="w-4 h-4 text-white" />
                        Unggah File Backup (.json)
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-[11px] text-purple-200 font-semibold">
                          File backup siap dipulihkan. Data saat ini akan ditimpa. Lanjutkan?
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              Object.keys(pendingBackupData).forEach(key => {
                                if (!key.startsWith('_')) {
                                  safeRestoreStorageValue(key, pendingBackupData[key]);
                                }
                              });
                              localStorage.removeItem('edu_system_reset');
                              localStorage.removeItem('edu_siswa_force_clear');
                              safeSetStorageItem('edu_backup_restore_pending', 'true');
                              setPendingBackupData(null);
                              setSystemFeedback({ type: 'success', text: 'Database berhasil dipulihkan dari file backup! Halaman akan dimuat ulang...' });
                              setTimeout(() => window.location.reload(), 600);
                            }}
                            className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white font-extrabold rounded-xl text-xs transition-all cursor-pointer flex-1"
                          >
                            Ya, Timpa & Pulihkan
                          </button>
                          <button
                            onClick={() => setPendingBackupData(null)}
                            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-indigo-950/20 border border-indigo-500/30 rounded-xl space-y-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-indigo-500/20 rounded-lg shrink-0">
                    <Database className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-xs text-indigo-200">Mode Persiapan Produksi</h4>
                    <p className="text-[11px] text-indigo-300/80 leading-relaxed">
                      Setelah melakukan reset, sistem tidak akan memuat data demo (INITIAL DATA) lagi. Anda harus menginput data Siswa dan Rombel secara manual atau melalui impor Excel.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <WorkspaceConfirmModal
        action={workspaceConfirm}
        busy={sheetsBusy || serverBusy}
        onClose={() => !(sheetsBusy || serverBusy) && setWorkspaceConfirm(null)}
      />

    </div>
  );
};
