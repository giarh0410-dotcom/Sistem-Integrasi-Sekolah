import React, { useState, useEffect, useRef, Suspense } from 'react';
import { LoginView } from './components/LoginView';
import { MobileBottomNav } from './components/MobileBottomNav';
import {
  findActiveGuruByEmail,
  findStrictMatchingGuru,
  filterBankSoalForGuru,
  isMuhamadFaisalIdentifier,
  isProtectedAdminOwner,
  resolveGuruRole,
  sanitizeAdminEmails
} from './lib/guruMapelFilter';

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      return await importer();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return await importer();
    }
  });
}

const Header = lazyWithRetry(() => import('./components/Header').then(m => ({ default: m.Header })));
const Sidebar = lazyWithRetry(() => import('./components/Sidebar').then(m => ({ default: m.Sidebar })));
const DashboardView = lazyWithRetry(() => import('./components/DashboardView').then(m => ({ default: m.DashboardView })));
const DatabaseView = lazyWithRetry(() => import('./components/DatabaseView').then(m => ({ default: m.DatabaseView })));
const AbsensiView = lazyWithRetry(() => import('./components/AbsensiView').then(m => ({ default: m.AbsensiView })));
const CbtView = lazyWithRetry(() => import('./components/CbtView').then(m => ({ default: m.CbtView })));
const AdministrasiGuruView = lazyWithRetry(() => import('./components/AdministrasiGuruView').then(m => ({ default: m.AdministrasiGuruView })));
const SupervisiGuruView = lazyWithRetry(() => import('./components/SupervisiGuruView').then(m => ({ default: m.SupervisiGuruView })));
const BimbinganKonselingView = lazyWithRetry(() => import('./components/BimbinganKonselingView').then(m => ({ default: m.BimbinganKonselingView })));
const PerpustakaanView = lazyWithRetry(() => import('./components/PerpustakaanView').then(m => ({ default: m.PerpustakaanView })));
const ArsipDokumenView = lazyWithRetry(() => import('./components/ArsipDokumenView').then(m => ({ default: m.ArsipDokumenView })));
const MonitoringTabSiswaView = lazyWithRetry(() => import('./components/MonitoringTabSiswaView').then(m => ({ default: m.MonitoringTabSiswaView })));
const BukuTamuView = lazyWithRetry(() => import('./components/BukuTamuView').then(m => ({ default: m.BukuTamuView })));
const PublicBukuTamuView = lazyWithRetry(() => import('./components/PublicBukuTamuView').then(m => ({ default: m.PublicBukuTamuView })));
const KeuanganView = lazyWithRetry(() => import('./components/KeuanganView').then(m => ({ default: m.KeuanganView })));
const PengaturanView = lazyWithRetry(() => import('./components/PengaturanView').then(m => ({ default: m.PengaturanView })));
const RaporView = lazyWithRetry(() => import('./components/RaporView').then(m => ({ default: m.RaporView })));
const PublicSlipGajiView = lazyWithRetry(() => import('./components/PublicSlipGajiView').then(m => ({ default: m.PublicSlipGajiView })));
const KasirPOSView = lazyWithRetry(() => import('./components/pos/KasirPOSView').then(m => ({ default: m.KasirPOSView })));
const PosTransaksiView = lazyWithRetry(() => import('./components/pos/TransaksiView').then(m => ({ default: m.TransaksiView })));
const PosProdukView = lazyWithRetry(() => import('./components/pos/ProdukView').then(m => ({ default: m.ProdukView })));
const PosKatalogView = lazyWithRetry(() => import('./components/pos/KatalogView').then(m => ({ default: m.KatalogView })));
const PosStokView = lazyWithRetry(() => import('./components/pos/StokView').then(m => ({ default: m.StokView })));
const PosPelangganView = lazyWithRetry(() => import('./components/pos/PelangganView').then(m => ({ default: m.PelangganView })));
const PosSupplierView = lazyWithRetry(() => import('./components/pos/SupplierView').then(m => ({ default: m.SupplierView })));
const PosLaporanView = lazyWithRetry(() => import('./components/pos/LaporanView').then(m => ({ default: m.LaporanView })));
const PosPengaturanView = lazyWithRetry(() => import('./components/pos/PengaturanView').then(m => ({ default: m.PengaturanView })));
import type { TabType } from './components/Sidebar';

import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_SUPPLIERS,
  INITIAL_CUSTOMERS,
  INITIAL_USERS,
  INITIAL_BRANCHES,
  INITIAL_TRANSACTIONS,
  INITIAL_SETTINGS
} from './data/posMockData';
import { Product, Transaction, StockMovement, Customer, Supplier, StoreSettings } from './types/pos';

import { 
  Role, 
  SubTab,
  AbsensiSubTab,
  CbtSubTab,
  KeuanganSubTab,
  AdministrasiSubTab,
  PengaturanSubTab,
  RaporSubTab,
  RaporSiswa,
  RaporTahfidzSiswa,
  TujuanPembelajaranRapor,
  TarifBiaya,
  Siswa, 
  Guru, 
  Staf, 
  RombelKelas,
  MataPelajaranItem,
  AbsensiSiswaHarian, 
  AbsensiSiswaKelas, 
  AbsensiGuru, 
  BankSoal, 
  UjianCBT, 
  HasilUjian,
  AdministrasiGuru, 
  TagihanKeuangan, 
  TransaksiKeuangan,
  SchoolSettings,
  EkstrakurikulerItem,
  GajiPembayaran,
  JadwalUjianItem,
  KokurikulerItem,
  RekapNilaiSemesterSiswa,
  PerpustakaanSubTab,
  BukuPerpustakaan,
  PeminjamanBuku,
  ArsipSubTab,
  ArsipDokumenDigital,
  MonitoringTabSubTab,
  PerangkatTabSiswa,
  AplikasiPolicyTab,
  LogPelanggaranTab,
  PengaturanPolicyTab,
  BukuTamuSubTab,
  BukuTamuItem,
  CbtSesiAktif
} from './types/school';
import { DEFAULT_TAB_POLICY_SETTINGS } from './lib/tabPolicyExport';
import {
  INITIAL_BUKU_PERPUSTAKAAN,
  INITIAL_PEMINJAMAN_PERPUSTAKAAN
} from './data/perpustakaanData';

import { 
  INITIAL_ROMBEL,
  INITIAL_SISWA, 
  INITIAL_GURU, 
  INITIAL_STAF, 
  INITIAL_MAPEL,
  INITIAL_ABSENSI_SISWA_HARIAN, 
  INITIAL_ABSENSI_SISWA_KELAS, 
  INITIAL_ABSENSI_GURU, 
  INITIAL_BANK_SOAL, 
  INITIAL_UJIAN, 
  INITIAL_ADMINISTRASI, 
  INITIAL_TAGIHAN, 
  INITIAL_TRANSAKSI,
  INITIAL_SCHOOL_SETTINGS,
  INITIAL_TARIF_BIAYA,
  INITIAL_EKSKUL,
  INITIAL_GAJI,
  INITIAL_RAPOR,
  INITIAL_RAPOR_TAHFIDZ,
  INITIAL_TUJUAN_PEMBELAJARAN,
  INITIAL_KOKURIKULER
} from './data/mockData';

import { initAuth, googleSignIn, googleSignOut, isFirestoreQuotaError } from './lib/firebase';
import { exportAllToGoogleSheets } from './lib/googleDriveSync';
import { applyAppearanceCssVariables, mapHexToDashboardColorTheme } from './lib/appearancePresets';
import { 
  validateFirestoreConnection, 
  dbSaveItem, 
  dbFetchCollection, 
  dbSaveCollection,
  dbClearCollection,
  dbSubscribeCollection,
  dbSubscribeItem,
  canonicalStringify,
  isWriteQuotaExhausted,
  isMongoBackendActive,
  invalidateBackendStatusCache
} from './lib/firebaseSync';
import {
  getSheetsDbConfig,
  hasSheetsOAuthToken,
  isSheetsDatabaseActive,
  isSheetsDatabaseConfigured,
  saveSheetsDbConfig
} from './lib/sheetsDatabase';
import {
  fetchServerFullSnapshot,
  getConfiguredServerApiUrl,
  setConfiguredServerApiUrl,
  setServerDbOverride
} from './lib/serverDatabase';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { safeGetNormalizedString, safeGetStorageItem, safeSetStorageItem, safeSetStorageJson, unwrapStoredString } from './utils/safeStorage';
import {
  buildLoginStandbySessionId,
  deleteCbtLiveSessionRecord,
  publishCbtLiveSessionRecord,
  readLocalCbtSesiList,
  resolveActiveSiswaAccount,
  resolveStudentRuangFromStorage
} from './lib/cbtLiveSync';

const VALID_ROLES: Role[] = ['admin', 'guru', 'siswa', 'staf', 'kepsek', 'petugas_absensi', 'guru_bk', 'guru_quran'];

function normalizeStoredRole(raw: string | null | undefined): Role {
  const cleaned = (unwrapStoredString(raw) || '').toLowerCase() as Role;
  return VALID_ROLES.includes(cleaned) ? cleaned : 'admin';
}

function getSavedData<T>(key: string, initial: T): T {
  try {
    let saved: string | null = null;
    let fallbackSaved: string | null = null;
    if (typeof window !== 'undefined') {
      fallbackSaved = localStorage.getItem(`sim_fallback_${key}`);
      saved = localStorage.getItem(key);
    }
    const raw = fallbackSaved || saved;
    if (!raw) return initial;
    if (typeof initial === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return (typeof parsed === 'string' ? parsed : raw) as unknown as T;
      } catch {
        return raw as unknown as T;
      }
    }
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return initial;
    if (Array.isArray(initial) && Array.isArray(parsed)) {
      if (parsed.length === 0 && (initial as any[]).length > 0) return initial;
      const map = new Map<string, any>();
      parsed.forEach(item => {
        if (item && item.id !== undefined) map.set(String(item.id), item);
      });
      (initial as any[]).forEach(item => {
        if (item && item.id !== undefined && !map.has(String(item.id))) {
          map.set(String(item.id), item);
        }
      });
      return Array.from(map.values()) as unknown as T;
    }
    return parsed as T;
  } catch (e) {
    console.error(`Error loading ${key} from localStorage:`, e);
    return initial;
  }
}

export default function App() {
  const [publicSlipId, setPublicSlipId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const search = window.location.search;
      if (!search) return null;
      const params = new URLSearchParams(search);
      if (params.has('slip')) {
        return params.get('slip') || 'portal';
      }
      if (params.has('slip_id')) {
        return params.get('slip_id') || 'portal';
      }
      if (params.has('slipId')) {
        return params.get('slipId') || 'portal';
      }
      if (params.has('gaji')) {
        return params.get('gaji') || 'portal';
      }
      if (params.get('view') === 'slip') {
        return params.get('id') || 'portal';
      }
      const searchLower = search.toLowerCase();
      if (searchLower.includes('slip') || searchLower.includes('?sli')) {
        return 'portal';
      }
      return null;
    } catch {
      return null;
    }
  });
  const [isPublicBukuTamu, setIsPublicBukuTamu] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const pathLower = window.location.pathname.toLowerCase();
      if (pathLower === '/buku-tamu' || pathLower === '/bukutamu' || pathLower.endsWith('/buku-tamu')) {
        return true;
      }
      const params = new URLSearchParams(window.location.search);
      if (
        params.has('buku-tamu') ||
        params.has('buku_tamu') ||
        params.has('bukutamu') ||
        params.get('view') === 'buku-tamu' ||
        params.get('view') === 'buku_tamu' ||
        params.get('page') === 'buku-tamu' ||
        params.get('page') === 'buku_tamu'
      ) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  });

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return safeGetNormalizedString('edu_isLoggedIn') === 'true';
  });
  const [currentRole, setCurrentRole] = useState<Role>(() => {
    return normalizeStoredRole(safeGetStorageItem('edu_currentRole'));
  });
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [databaseSubTab, setDatabaseSubTab] = useState<SubTab>('siswa');
  const [absensiSubTab, setAbsensiSubTab] = useState<AbsensiSubTab>('scan_barcode');
  const [cbtSubTab, setCbtSubTab] = useState<CbtSubTab>('bank_soal');
  const [administrasiSubTab, setAdministrasiSubTab] = useState<AdministrasiSubTab>('jadwal');
  const [keuanganSubTab, setKeuanganSubTab] = useState<KeuanganSubTab>('pembayaran');
  const [pengaturanSubTab, setPengaturanSubTab] = useState<PengaturanSubTab>('identitas');
  const [bimbinganSubTab, setBimbinganSubTab] = useState<'catatan' | 'janji' | 'pelanggaran' | 'karir'>('catatan');
  const [raporSubTab, setRaporSubTab] = useState<RaporSubTab>('cetak_rapor');
  const [perpustakaanSubTab, setPerpustakaanSubTab] = useState<PerpustakaanSubTab>('katalog');
  const [arsipSubTab, setArsipSubTab] = useState<ArsipSubTab>('daftar_arsip');
  const [monitoringTabSubTab, setMonitoringTabSubTab] = useState<MonitoringTabSubTab>('perangkat');
  const [bukuTamuSubTab, setBukuTamuSubTab] = useState<BukuTamuSubTab>('daftar_tamu');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const mobileScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mobileScrollRef.current?.scrollTo({ top: 0 });
  }, [
    activeTab,
    databaseSubTab,
    absensiSubTab,
    cbtSubTab,
    administrasiSubTab,
    keuanganSubTab,
    pengaturanSubTab,
    raporSubTab,
    bimbinganSubTab,
    perpustakaanSubTab,
    arsipSubTab,
    monitoringTabSubTab,
    bukuTamuSubTab
  ]);

  // Google OAuth Auth State
  const [userGoogleToken, setUserGoogleToken] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>(() => {
    const email = safeGetNormalizedString('edu_userEmail') || '';
    const savedRole = normalizeStoredRole(safeGetStorageItem('edu_currentRole'));
    if (!email) {
      return savedRole === 'admin' ? 'giarh0410@gmail.com' : '';
    }
    if (savedRole === 'admin' && (email.includes('belajar.id') || email.includes('giar.hermawan4'))) {
      return 'giarh0410@gmail.com';
    }
    return email;
  });
  const [loginUsername, setLoginUsername] = useState<string>(() => {
    return safeGetNormalizedString('edu_loginUsername') || '';
  });
  const [isDbLoaded, setIsDbLoaded] = useState<boolean>(false);
  const [firebaseSyncStatus, setFirebaseSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'local' | 'error'>('idle');
  const [needsSheetsAuth, setNeedsSheetsAuth] = useState<boolean>(false);
  const [reconnectingSheets, setReconnectingSheets] = useState<boolean>(false);
  const syncStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleSyncStatusReset = (delayMs = 2500) => {
    if (syncStatusTimerRef.current) {
      clearTimeout(syncStatusTimerRef.current);
    }
    syncStatusTimerRef.current = setTimeout(() => {
      setFirebaseSyncStatus('idle');
    }, delayMs);
  };

  // POS State
  const [posTab, setPosTab] = useState('kasir');
  const [products, setProducts] = useState<Product[]>(() => getSavedData('pos_products', INITIAL_PRODUCTS));
  const [categories] = useState(INITIAL_CATEGORIES);
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => getSavedData('pos_suppliers', INITIAL_SUPPLIERS));
  const [customers, setCustomers] = useState<Customer[]>(() => getSavedData('pos_customers', INITIAL_CUSTOMERS));
  const [transactions, setTransactions] = useState<Transaction[]>(() => getSavedData('pos_transactions', INITIAL_TRANSACTIONS));
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(() => getSavedData('pos_stockMovements', []));
  const [posSettings, setPosSettings] = useState<StoreSettings>(() => getSavedData('pos_settings', INITIAL_SETTINGS));
  const [posUsers] = useState(INITIAL_USERS);
  const [posBranches] = useState(INITIAL_BRANCHES);

  const handleCompleteTransaction = (trx: Transaction) => {
    setTransactions(prev => [trx, ...prev]);
    if (trx.customerId && trx.customerId !== 'cust-gen') {
      const earnedPoints = Math.floor(trx.total / 10000);
      setCustomers(prev => prev.map(c => {
        if (c.id === trx.customerId) {
          return {
            ...c,
            points: c.points + earnedPoints,
            totalSpent: c.totalSpent + trx.total
          };
        }
        return c;
      }));
    }
  };

  const handleUpdateStock = (productId: string, qtyChange: number, note: string) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const before = p.stock;
        const after = Math.max(0, before + qtyChange);
        const movement: StockMovement = {
          id: `m-${Date.now()}`,
          productId: p.id,
          productName: p.name,
          type: qtyChange > 0 ? 'in' : 'out',
          qtyChange,
          stockBefore: before,
          stockAfter: after,
          note,
          date: new Date().toISOString().replace('T', ' ').substring(0, 16),
          userId: currentRole,
          userName: userEmail || 'Admin',
          branchId: posSettings.activeBranchId
        };
        setStockMovements(mPrev => [movement, ...mPrev]);
        return { ...p, stock: after };
      }
      return p;
    }));
  };

  // Main School Master Data
  const [rombelList, setRombelList] = useState<RombelKelas[]>(() => {
    const saved = getSavedData<RombelKelas[] | null>('edu_rombelList', null);
    if (Array.isArray(saved) && saved.length > 0) return [...saved];
    return [...INITIAL_ROMBEL];
  });
  const [siswaList, setSiswaList] = useState<Siswa[]>(() => {
    const saved = getSavedData<Siswa[] | null>('edu_siswaList', null);
    if (Array.isArray(saved) && saved.length > 0) {
      return [...saved];
    }
    return [...INITIAL_SISWA];
  });
  const [guruList, setGuruList] = useState<Guru[]>(() => {
    const saved = getSavedData<Guru[] | null>('edu_guruList', null);
    if (Array.isArray(saved) && saved.length > 0) return [...saved];
    return [...INITIAL_GURU];
  });
  const [stafList, setStafList] = useState<Staf[]>(() => {
    const saved = getSavedData<Staf[] | null>('edu_stafList', null);
    if (Array.isArray(saved) && saved.length > 0) return [...saved];
    return [...INITIAL_STAF];
  });
  const [mapelList, setMapelList] = useState<MataPelajaranItem[]>(() => {
    const saved = getSavedData<MataPelajaranItem[] | null>('edu_mapelList', null);
    if (Array.isArray(saved) && saved.length > 0) return [...saved];
    return [...INITIAL_MAPEL];
  });
  const [ekskulList, setEkskulList] = useState<EkstrakurikulerItem[]>(() => {
    const saved = getSavedData<EkstrakurikulerItem[] | null>('edu_ekskulList', null);
    if (Array.isArray(saved) && saved.length > 0) return [...saved];
    return [...INITIAL_EKSKUL];
  });

  // Attendance State
  const [absensiHarian, setAbsensiHarian] = useState<AbsensiSiswaHarian[]>(() => getSavedData('edu_absensiHarian', INITIAL_ABSENSI_SISWA_HARIAN));
  const [absensiKelasList, setAbsensiKelasList] = useState<AbsensiSiswaKelas[]>(() => getSavedData('edu_absensiKelasList', INITIAL_ABSENSI_SISWA_KELAS));
  const [absensiGuruList, setAbsensiGuruList] = useState<AbsensiGuru[]>(() => getSavedData('edu_absensiGuruList', INITIAL_ABSENSI_GURU));

  // CBT State
  const [bankSoalList, setBankSoalList] = useState<BankSoal[]>(() => {
    const saved = getSavedData<BankSoal[]>('edu_bankSoalList', INITIAL_BANK_SOAL);
    if (!saved || saved.length === 0) return INITIAL_BANK_SOAL;
    const hasPabp = saved.some(b => {
      const mp = (b?.mataPelajaran || '').toLowerCase();
      return mp.includes('agama') || mp.includes('pabp');
    });
    const hasFullInfo = saved.some(b => (b?.mataPelajaran || '').toLowerCase().includes('informatika') && (b?.daftarSoal?.length || 0) >= 15);
    if (!hasPabp || !hasFullInfo) {
      const existingIds = new Set(saved.map(b => b?.id));
      const missing = INITIAL_BANK_SOAL.filter(d => !existingIds.has(d.id));
      return [...missing, ...saved];
    }
    return saved;
  });
  const [ujianList, setUjianList] = useState<UjianCBT[]>(() => {
    const saved = getSavedData<UjianCBT[]>('edu_ujianList', INITIAL_UJIAN);
    if (!saved || saved.length === 0) return INITIAL_UJIAN;
    const existingIds = new Set(saved.map(u => u?.id));
    const missing = INITIAL_UJIAN.filter(d => !existingIds.has(d.id));
    return missing.length > 0 ? [...missing, ...saved] : saved;
  });
  const [hasilUjianList, setHasilUjianList] = useState<HasilUjian[]>(() => getSavedData('edu_hasilUjianList', []));

  // Curriculum & Administration State
  const [administrasiList, setAdministrasiList] = useState<AdministrasiGuru[]>(() => getSavedData('edu_administrasiList', INITIAL_ADMINISTRASI));

  // School Report Card (E-Rapor) State
  const [raporList, setRaporList] = useState<RaporSiswa[]>(() => {
    const saved = getSavedData<RaporSiswa[]>('edu_raporList', INITIAL_RAPOR);
    const hasKanzaRapor = saved && saved.some(r => r?.id === 'rap-kanza-2025' || r?.siswaId === 'sis-kanza-01');
    if (!hasKanzaRapor) {
      const kanzaRapor = INITIAL_RAPOR.find(r => r.id === 'rap-kanza-2025');
      if (kanzaRapor) return [kanzaRapor, ...(saved || [])];
    }
    return saved || INITIAL_RAPOR;
  });

  // School Tahfidz Report Card (Rapor Tahfidz Al-Qur'an) State
  const [raporTahfidzList, setRaporTahfidzList] = useState<RaporTahfidzSiswa[]>(() => {
    const saved = getSavedData<RaporTahfidzSiswa[]>('edu_raporTahfidzList', INITIAL_RAPOR_TAHFIDZ);
    const hasZhifani = saved && saved.some(r => r?.id === 'tahfidz-zhifani-2025' || (r?.siswaNama || '').includes('Zhifani'));
    if (!hasZhifani) {
      const zhifani = INITIAL_RAPOR_TAHFIDZ.find(r => r.id === 'tahfidz-zhifani-2025');
      if (zhifani) return [zhifani, ...(saved || [])];
    }
    return saved || INITIAL_RAPOR_TAHFIDZ;
  });

  // Tujuan Pembelajaran (TP) Kurikulum Merdeka for Rapor Sekolah
  const [tujuanPembelajaranList, setTujuanPembelajaranList] = useState<TujuanPembelajaranRapor[]>(() => {
    const saved = getSavedData<TujuanPembelajaranRapor[]>('edu_tujuanPembelajaranList', INITIAL_TUJUAN_PEMBELAJARAN);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_TUJUAN_PEMBELAJARAN;
  });

  // Data Kokurikuler (P5) State
  const [kokurikulerList, setKokurikulerList] = useState<KokurikulerItem[]>(() => {
    const saved = getSavedData<KokurikulerItem[]>('edu_kokurikulerList', INITIAL_KOKURIKULER);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_KOKURIKULER;
  });

  // Pengolahan Nilai Semester 1 - 6 (Kelas 7 - 9) State
  const [nilaiSemesterList, setNilaiSemesterList] = useState<RekapNilaiSemesterSiswa[]>(() => {
    const saved = getSavedData<RekapNilaiSemesterSiswa[]>('edu_nilaiSemesterList', []);
    return Array.isArray(saved) ? saved : [];
  });

  // Perpustakaan Digital State
  const [bukuPerpustakaanList, setBukuPerpustakaanList] = useState<BukuPerpustakaan[]>(() => {
    const saved = getSavedData<BukuPerpustakaan[]>('edu_perpustakaanBukuList', INITIAL_BUKU_PERPUSTAKAAN);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_BUKU_PERPUSTAKAAN;
  });
  const [peminjamanBukuList, setPeminjamanBukuList] = useState<PeminjamanBuku[]>(() => {
    const saved = getSavedData<PeminjamanBuku[]>('edu_perpustakaanPeminjamanList', INITIAL_PEMINJAMAN_PERPUSTAKAAN);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_PEMINJAMAN_PERPUSTAKAAN;
  });

  // Pengarsipan Dokumen Digital State (no mock seed data; synced via Firestore)
  const [arsipDokumenList, setArsipDokumenList] = useState<ArsipDokumenDigital[]>(() => {
    const saved = getSavedData<ArsipDokumenDigital[]>('edu_arsipDokumenList', []);
    return Array.isArray(saved) ? saved : [];
  });

  // Monitoring Tab Siswa (Akun belajar.id / MDM) State (no mock seed data; synced via Firestore)
  const [tabDevicesList, setTabDevicesList] = useState<PerangkatTabSiswa[]>(() => {
    const saved = getSavedData<PerangkatTabSiswa[]>('edu_tabMonitoringDevices', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [tabAppPoliciesList, setTabAppPoliciesList] = useState<AplikasiPolicyTab[]>(() => {
    const saved = getSavedData<AplikasiPolicyTab[]>('edu_tabAppPolicies', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [tabViolationLogsList, setTabViolationLogsList] = useState<LogPelanggaranTab[]>(() => {
    const saved = getSavedData<LogPelanggaranTab[]>('edu_tabViolationLogs', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [tabPolicySettings, setTabPolicySettings] = useState<PengaturanPolicyTab>(() => {
    const saved = getSavedData<PengaturanPolicyTab | null>('edu_tabPolicySettings', null);
    if (saved && typeof saved === 'object' && saved.domainWajib) return { ...DEFAULT_TAB_POLICY_SETTINGS, ...saved, id: 'current' };
    return DEFAULT_TAB_POLICY_SETTINGS;
  });

  // Buku Tamu Digital State (synced via Firestore)
  const [bukuTamuList, setBukuTamuList] = useState<BukuTamuItem[]>(() => {
    const saved = getSavedData<BukuTamuItem[]>('edu_bukuTamuList', []);
    return Array.isArray(saved) ? saved : [];
  });

  // Financial State
  const [tagihanList, setTagihanList] = useState<TagihanKeuangan[]>(() => getSavedData('edu_tagihanList', []));
  const [transaksiList, setTransaksiList] = useState<TransaksiKeuangan[]>(() => getSavedData('edu_transaksiList', []));
  const [tarifBiayaList, setTarifBiayaList] = useState<TarifBiaya[]>(() => getSavedData('edu_tarifBiayaList', INITIAL_TARIF_BIAYA));
  const [gajiList, setGajiList] = useState<GajiPembayaran[]>(() => {
    const saved = getSavedData('edu_gajiList', null);
    if (saved && Array.isArray(saved) && saved.length > 0) return saved;
    return INITIAL_GAJI;
  });

  // School Identity & Settings State
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(() => {
    const saved = getSavedData('edu_schoolSettings', INITIAL_SCHOOL_SETTINGS);
    const hasSyncEmailKey = saved && typeof saved === 'object' && 'googleSyncEmail' in saved;
    const rawSyncEmail = hasSyncEmailKey ? saved.googleSyncEmail : 'giarh0410@gmail.com';
    const syncEmail = typeof rawSyncEmail === 'string' && (rawSyncEmail.includes('belajar.id') || rawSyncEmail.includes('giar.hermawan4')) 
      ? 'giarh0410@gmail.com' 
      : (typeof rawSyncEmail === 'string' ? rawSyncEmail : 'giarh0410@gmail.com');
    const admins = sanitizeAdminEmails(
      saved && Array.isArray(saved.adminEmails) && saved.adminEmails.length > 0
        ? saved.adminEmails
        : ['giarh0410@gmail.com'],
      guruList,
      stafList,
      siswaList
    );

    const hasCustomSavedSchool =
      saved &&
      typeof saved.namaSekolah === 'string' &&
      saved.namaSekolah.trim() !== '' &&
      saved.namaSekolah.trim().toUpperCase() !== 'SMA PERMATA BANGSA';

    const normalizedSettings: SchoolSettings = {
      ...INITIAL_SCHOOL_SETTINGS,
      ...(saved && typeof saved === 'object' ? saved : {}),
      namaSekolah: hasCustomSavedSchool ? saved.namaSekolah : INITIAL_SCHOOL_SETTINGS.namaSekolah,
      npsn: (saved?.npsn && hasCustomSavedSchool) ? saved.npsn : INITIAL_SCHOOL_SETTINGS.npsn,
      alamat: (saved?.alamat && hasCustomSavedSchool) ? saved.alamat : INITIAL_SCHOOL_SETTINGS.alamat,
      kelurahan: (saved?.kelurahan && hasCustomSavedSchool) ? saved.kelurahan : INITIAL_SCHOOL_SETTINGS.kelurahan,
      kecamatan: (saved?.kecamatan && hasCustomSavedSchool) ? saved.kecamatan : INITIAL_SCHOOL_SETTINGS.kecamatan,
      kotaKabupaten: (saved?.kotaKabupaten && hasCustomSavedSchool) ? saved.kotaKabupaten : INITIAL_SCHOOL_SETTINGS.kotaKabupaten,
      provinsi: (saved?.provinsi && hasCustomSavedSchool) ? saved.provinsi : INITIAL_SCHOOL_SETTINGS.provinsi,
      telepon: (saved?.telepon && hasCustomSavedSchool) ? saved.telepon : INITIAL_SCHOOL_SETTINGS.telepon,
      email: (saved?.email && hasCustomSavedSchool) ? saved.email : INITIAL_SCHOOL_SETTINGS.email,
      website: (saved?.website && hasCustomSavedSchool) ? saved.website : INITIAL_SCHOOL_SETTINGS.website,
      kepalaSekolah: (saved?.kepalaSekolah && hasCustomSavedSchool) ? saved.kepalaSekolah : INITIAL_SCHOOL_SETTINGS.kepalaSekolah,
      googleSyncEmail: syncEmail,
      adminEmails: admins,
      logoUrl:
        saved &&
        typeof saved.logoUrl === 'string' &&
        saved.logoUrl &&
        !saved.logoUrl.includes('unsplash') &&
        !saved.logoUrl.includes('y="55"') &&
        !saved.logoUrl.includes('AL FAKHİR')
          ? saved.logoUrl
          : INITIAL_SCHOOL_SETTINGS.logoUrl,
    };
    safeSetStorageJson('edu_schoolSettings', normalizedSettings);
    return normalizedSettings;
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const t = safeGetNormalizedString('edu_theme');
    return t === 'light' ? 'light' : 'dark';
  });
  const [colorTheme, setColorTheme] = useState<string>(() => safeGetNormalizedString('edu_colorTheme') || 'emerald');

  useEffect(() => {
    safeSetStorageItem('edu_theme', theme);
  }, [theme]);

  useEffect(() => {
    safeSetStorageItem('edu_colorTheme', colorTheme);
  }, [colorTheme]);

  useEffect(() => {
    applyAppearanceCssVariables(schoolSettings);
    const appTitle = schoolSettings.namaAplikasi?.trim() || 'Sisma Pro';
    const schoolTitle = schoolSettings.namaSekolah?.trim() || 'Sistem Informasi Sekolah';
    document.title = `${appTitle} — ${schoolTitle}`;
    if (schoolSettings.warnaUtama) {
      setColorTheme(mapHexToDashboardColorTheme(schoolSettings.warnaUtama));
    }
  }, [schoolSettings]);

  // Preload account lists & school identity from Firestore before login so users on new devices/sessions can authenticate
  useEffect(() => {
    if (isLoggedIn) return;
    let active = true;
    const preloadPublicAuthData = async () => {
      try {
        await validateFirestoreConnection();
        const isSystemReset = localStorage.getItem('edu_system_reset') === 'true';
        const isSiswaForceCleared = localStorage.getItem('edu_siswa_force_clear') === 'true' || isSystemReset;
        if (isSystemReset) return;

        const [serverSnap, guruData, stafData, siswaData, settingsData] = await Promise.all([
          fetchServerFullSnapshot().catch(() => null),
          dbFetchCollection<Guru>('edu_guruList', true).catch(() => []),
          dbFetchCollection<Staf>('edu_stafList', true).catch(() => []),
          isSiswaForceCleared ? Promise.resolve([] as Siswa[]) : dbFetchCollection<Siswa>('edu_siswaList', true).catch(() => []),
          dbFetchCollection<SchoolSettings>('edu_schoolSettings', true).catch(() => [])
        ]);

        if (!active) return;
        const snapCols = serverSnap?.success && serverSnap.collections ? serverSnap.collections : null;
        const resolvedGuru = Array.isArray(snapCols?.edu_guruList) && snapCols!.edu_guruList.length > 0
          ? (snapCols!.edu_guruList as Guru[])
          : guruData;
        const resolvedStaf = Array.isArray(snapCols?.edu_stafList) && snapCols!.edu_stafList.length > 0
          ? (snapCols!.edu_stafList as Staf[])
          : stafData;
        const resolvedSiswa = isSiswaForceCleared
          ? []
          : Array.isArray(snapCols?.edu_siswaList) && snapCols!.edu_siswaList.length > 0
          ? (snapCols!.edu_siswaList as Siswa[])
          : siswaData;
        const snapSettings = Array.isArray(snapCols?.edu_schoolSettings)
          ? (snapCols!.edu_schoolSettings as SchoolSettings[])
          : [];
        const foundSetting = snapSettings.find(s => s.namaSekolah) || settingsData.find(s => s.namaSekolah);

        if (resolvedGuru.length > 0) setGuruList(resolvedGuru);
        if (resolvedStaf.length > 0) setStafList(resolvedStaf);
        if (!isSiswaForceCleared && resolvedSiswa.length > 0) setSiswaList(resolvedSiswa);
        if (foundSetting) {
          setSchoolSettings(prev => ({
            ...prev,
            ...foundSetting,
            adminEmails: sanitizeAdminEmails(
              foundSetting.adminEmails,
              resolvedGuru.length > 0 ? resolvedGuru : guruList,
              resolvedStaf.length > 0 ? resolvedStaf : stafList,
              resolvedSiswa.length > 0 ? resolvedSiswa : siswaList
            )
          }));
        }
      } catch {
        // Fallback silently to localStorage/initial lists
      }
    };
    preloadPublicAuthData();
    return () => {
      active = false;
    };
  }, [isLoggedIn]);

  const initialStoragePresenceRef = useRef<Set<string> | null>(null);
  if (initialStoragePresenceRef.current === null) {
    const keys = [
      'edu_rombelList',
      'edu_siswaList',
      'edu_guruList',
      'edu_stafList',
      'edu_mapelList',
      'edu_ekskulList',
      'edu_absensiHarian',
      'edu_absensiKelasList',
      'edu_absensiGuruList',
      'edu_bankSoalList',
      'edu_ujianList',
      'edu_raporList',
      'edu_raporTahfidzList',
      'edu_tujuanPembelajaranList',
      'edu_kokurikulerList',
      'edu_nilaiSemesterList',
      'edu_perpustakaanBukuList',
      'edu_perpustakaanPeminjamanList',
      'edu_arsipDokumenList',
      'edu_tabMonitoringDevices',
      'edu_tabAppPolicies',
      'edu_tabViolationLogs',
      'edu_tabPolicySettings',
      'edu_bukuTamuList',
      'edu_hasilUjianList',
      'edu_tarifBiayaList',
      'edu_tagihanList',
      'edu_transaksiList',
      'edu_gajiList',
      'edu_schoolSettings',
      'pos_products',
      'pos_suppliers',
      'pos_customers',
      'pos_transactions',
      'pos_stockMovements',
      'pos_settings',
    ];
    const present = new Set<string>();
    if (typeof window !== 'undefined' && window.localStorage) {
      keys.forEach((k) => {
        try {
          const raw = window.localStorage.getItem(k);
          if (raw && raw !== '[]' && raw !== 'null') {
            present.add(k);
          }
        } catch {
          // ignore storage read errors
        }
      });
    }
    initialStoragePresenceRef.current = present;
  }

  const remoteCollectionHashRef = useRef<Map<string, string>>(new Map());
  const remoteSettingsHashRef = useRef<string>('');

  const computeCollectionHash = (items: any[]) =>
    canonicalStringify(
      [...(items || [])].sort((a, b) => String(a?.id || '').localeCompare(String(b?.id || '')))
    );

  // Load database from Firestore upon user login
  useEffect(() => {
    if (isLoggedIn) {
      setIsDbLoaded(false);
      let retryTimer: ReturnType<typeof setTimeout> | null = null;
      let cancelled = false;
      const safeFetch = async <T,>(colName: string, fromServer = false): Promise<{ ok: boolean; data: T[] }> => {
        try {
          const data = await dbFetchCollection<T>(colName, fromServer, {
            rethrowOnQuota: true,
            rethrowOnTransient: true
          });
          return { ok: true, data };
        } catch {
          return { ok: false, data: [] };
        }
      };

      const loadAllFromFirestore = async () => {
        try {
          const isSystemReset = localStorage.getItem('edu_system_reset') === 'true';
          if (!isSystemReset) {
            try {
              const serverSnap = await fetchServerFullSnapshot();
              if (serverSnap && serverSnap.success && (serverSnap.totalRecords ?? 0) > 0 && serverSnap.collections) {
                handleHydrateFromSpreadsheet(serverSnap.collections);
                setIsDbLoaded(true);
                return;
              }
            } catch {
              // fall through to standard fetch
            }
          }

          await validateFirestoreConnection();

          const isBackupRestorePending =
            currentRole === 'admin' && localStorage.getItem('edu_backup_restore_pending') === 'true';
          const isDemoSeedRequested =
            currentRole === 'admin' && localStorage.getItem('edu_demo_seed_requested') === 'true';

          // Student session: fetch only student/CBT collections in parallel and NEVER overwrite admin collections
          if (currentRole === 'siswa') {
            if (isSystemReset) {
              setIsDbLoaded(true);
              return;
            }
            const [
              rombelRes,
              siswaRes,
              guruRes,
              mapelRes,
              bankSoalRes,
              ujianRes,
              hasilUjianRes,
              settingsRes,
              raporRes,
              tahfidzRes,
              jadwalRes,
              kokurRes,
              nilaiSemRes,
              bukuPerpusRes,
              pinjamPerpusRes,
              tabDevicesRes,
              tabAppPoliciesRes,
              tabPolicySettingsRes
            ] = await Promise.all([
              safeFetch<RombelKelas>('edu_rombelList', true),
              safeFetch<Siswa>('edu_siswaList', true),
              safeFetch<Guru>('edu_guruList', true),
              safeFetch<MataPelajaranItem>('edu_mapelList', true),
              safeFetch<BankSoal>('edu_bankSoalList'),
              safeFetch<UjianCBT>('edu_ujianList'),
              safeFetch<HasilUjian>('edu_hasilUjianList'),
              safeFetch<SchoolSettings>('edu_schoolSettings', true),
              safeFetch<RaporSiswa>('edu_raporList'),
              safeFetch<RaporTahfidzSiswa>('edu_raporTahfidzList'),
              safeFetch<JadwalUjianItem>('edu_jadwalUjianList'),
              safeFetch<KokurikulerItem>('edu_kokurikulerList'),
              safeFetch<RekapNilaiSemesterSiswa>('edu_nilaiSemesterList'),
              safeFetch<BukuPerpustakaan>('edu_perpustakaanBukuList'),
              safeFetch<PeminjamanBuku>('edu_perpustakaanPeminjamanList'),
              safeFetch<PerangkatTabSiswa>('edu_tabMonitoringDevices'),
              safeFetch<AplikasiPolicyTab>('edu_tabAppPolicies'),
              safeFetch<PengaturanPolicyTab>('edu_tabPolicySettings')
            ]);

            if (rombelRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_rombelList', computeCollectionHash(rombelRes.data));
              setRombelList(rombelRes.data);
            }
            if (siswaRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_siswaList', computeCollectionHash(siswaRes.data));
              setSiswaList(siswaRes.data);
            }
            if (guruRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_guruList', computeCollectionHash(guruRes.data));
              setGuruList(guruRes.data);
            }
            if (mapelRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_mapelList', computeCollectionHash(mapelRes.data));
              setMapelList(mapelRes.data);
            }
            
            // Merge bank soal: Combine remote documents with complete default SAS bank soal
            setBankSoalList(prev => {
              const remote = bankSoalRes.data;
              const bankMap = new Map<string, BankSoal>();
              INITIAL_BANK_SOAL.forEach(b => bankMap.set(b.id, b));
              prev.forEach(b => bankMap.set(b.id, b));
              remote.forEach(b => bankMap.set(b.id, b));
              const merged = Array.from(bankMap.values());
              remoteCollectionHashRef.current.set('edu_bankSoalList', computeCollectionHash(merged));
              safeSetStorageJson('edu_bankSoalList', merged);
              return merged;
            });

            // Merge ujian CBT
            setUjianList(prev => {
              const remote = ujianRes.data;
              const ujianMap = new Map<string, UjianCBT>();
              INITIAL_UJIAN.forEach(u => ujianMap.set(u.id, u));
              prev.forEach(u => ujianMap.set(u.id, u));
              remote.forEach(u => ujianMap.set(u.id, u));
              const merged = Array.from(ujianMap.values());
              remoteCollectionHashRef.current.set('edu_ujianList', computeCollectionHash(merged));
              safeSetStorageJson('edu_ujianList', merged);
              return merged;
            });

            if (jadwalRes.data.length > 0) {
              safeSetStorageJson('edu_jadwalUjianList', jadwalRes.data);
            }

            if (hasilUjianRes.ok && hasilUjianRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_hasilUjianList', computeCollectionHash(hasilUjianRes.data));
              setHasilUjianList(hasilUjianRes.data);
            } else {
              remoteCollectionHashRef.current.set('edu_hasilUjianList', computeCollectionHash(hasilUjianList));
            }
            if (raporRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_raporList', computeCollectionHash(raporRes.data));
              setRaporList(raporRes.data);
            }
            if (tahfidzRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_raporTahfidzList', computeCollectionHash(tahfidzRes.data));
              setRaporTahfidzList(tahfidzRes.data);
            }
            if (kokurRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_kokurikulerList', computeCollectionHash(kokurRes.data));
              setKokurikulerList(kokurRes.data);
            }
            if (nilaiSemRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_nilaiSemesterList', computeCollectionHash(nilaiSemRes.data));
              setNilaiSemesterList(nilaiSemRes.data);
            }
            if (bukuPerpusRes.ok && bukuPerpusRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_perpustakaanBukuList', computeCollectionHash(bukuPerpusRes.data));
              safeSetStorageJson('edu_perpustakaanBukuList', bukuPerpusRes.data);
              setBukuPerpustakaanList(bukuPerpusRes.data);
            }
            if (pinjamPerpusRes.ok && pinjamPerpusRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_perpustakaanPeminjamanList', computeCollectionHash(pinjamPerpusRes.data));
              safeSetStorageJson('edu_perpustakaanPeminjamanList', pinjamPerpusRes.data);
              setPeminjamanBukuList(pinjamPerpusRes.data);
            }
            if (tabDevicesRes.ok && tabDevicesRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_tabMonitoringDevices', computeCollectionHash(tabDevicesRes.data));
              safeSetStorageJson('edu_tabMonitoringDevices', tabDevicesRes.data);
              setTabDevicesList(tabDevicesRes.data);
            }
            if (tabAppPoliciesRes.ok && tabAppPoliciesRes.data.length > 0) {
              remoteCollectionHashRef.current.set('edu_tabAppPolicies', computeCollectionHash(tabAppPoliciesRes.data));
              safeSetStorageJson('edu_tabAppPolicies', tabAppPoliciesRes.data);
              setTabAppPoliciesList(tabAppPoliciesRes.data);
            }
            if (tabPolicySettingsRes.ok && tabPolicySettingsRes.data.length > 0) {
              const found = tabPolicySettingsRes.data.find((x) => x.id === 'current') || tabPolicySettingsRes.data[0];
              if (found) {
                const merged = { ...DEFAULT_TAB_POLICY_SETTINGS, ...found, id: 'current' };
                safeSetStorageJson('edu_tabPolicySettings', merged);
                setTabPolicySettings(merged);
              }
            }
            if (settingsRes.data.length > 0) {
              const foundSetting = settingsRes.data.find(s => s.namaSekolah);
              if (foundSetting) {
                const sanitizedFound: SchoolSettings = {
                  ...foundSetting,
                  adminEmails: sanitizeAdminEmails(
                    foundSetting.adminEmails,
                    guruRes.data.length > 0 ? guruRes.data : guruList,
                    stafList,
                    siswaRes.data.length > 0 ? siswaRes.data : siswaList
                  )
                };
                remoteSettingsHashRef.current = canonicalStringify(sanitizedFound);
                setSchoolSettings(sanitizedFound);
              }
            }

            setIsDbLoaded(true);
            return;
          }

          // Fetch all collections in parallel for admin/guru/staf
          const [
            rombelRes,
            siswaRes,
            guruRes,
            stafRes,
            mapelRes,
            ekskulRes,
            absensiRes,
            absensiKelasRes,
            absensiGuruRes,
            bankSoalRes,
            ujianRes,
            administrasiRes,
            tagihanRes,
            transaksiRes,
            tarifBiayaRes,
            hasilUjianRes,
            settingsRes,
            gajiRes,
            raporRes,
            tahfidzRes,
            tpRes,
            kokurRes,
            nilaiSemRes,
            bukuPerpusRes,
            pinjamPerpusRes,
            arsipDokumenRes,
            tabDevicesRes,
            tabAppPoliciesRes,
            tabViolationLogsRes,
            tabPolicySettingsRes,
            bukuTamuRes
          ] = await Promise.all([
            safeFetch<RombelKelas>('edu_rombelList', true),
            safeFetch<Siswa>('edu_siswaList', true),
            safeFetch<Guru>('edu_guruList', true),
            safeFetch<Staf>('edu_stafList', true),
            safeFetch<MataPelajaranItem>('edu_mapelList', true),
            safeFetch<EkstrakurikulerItem>('edu_ekskulList', true),
            safeFetch<AbsensiSiswaHarian>('edu_absensiHarian'),
            safeFetch<AbsensiSiswaKelas>('edu_absensiKelasList'),
            safeFetch<AbsensiGuru>('edu_absensiGuruList'),
            safeFetch<BankSoal>('edu_bankSoalList'),
            safeFetch<UjianCBT>('edu_ujianList'),
            safeFetch<AdministrasiGuru>('edu_administrasiList'),
            safeFetch<TagihanKeuangan>('edu_tagihanList'),
            safeFetch<TransaksiKeuangan>('edu_transaksiList'),
            safeFetch<TarifBiaya>('edu_tarifBiayaList'),
            safeFetch<HasilUjian>('edu_hasilUjianList'),
            safeFetch<SchoolSettings>('edu_schoolSettings', true),
            safeFetch<GajiPembayaran>('edu_gajiList'),
            safeFetch<RaporSiswa>('edu_raporList'),
            safeFetch<RaporTahfidzSiswa>('edu_raporTahfidzList'),
            safeFetch<TujuanPembelajaranRapor>('edu_tujuanPembelajaranList'),
            safeFetch<KokurikulerItem>('edu_kokurikulerList'),
            safeFetch<RekapNilaiSemesterSiswa>('edu_nilaiSemesterList'),
            safeFetch<BukuPerpustakaan>('edu_perpustakaanBukuList'),
            safeFetch<PeminjamanBuku>('edu_perpustakaanPeminjamanList'),
            safeFetch<ArsipDokumenDigital>('edu_arsipDokumenList'),
            safeFetch<PerangkatTabSiswa>('edu_tabMonitoringDevices'),
            safeFetch<AplikasiPolicyTab>('edu_tabAppPolicies'),
            safeFetch<LogPelanggaranTab>('edu_tabViolationLogs'),
            safeFetch<PengaturanPolicyTab>('edu_tabPolicySettings'),
            safeFetch<BukuTamuItem>('edu_bukuTamuList')
          ]);

          if (cancelled) return;

          const syncFetchedOrSeed = async <T extends { id: string }>(
            colName: string,
            res: { ok: boolean; data: T[] },
            localState: T[],
            setter: React.Dispatch<React.SetStateAction<T[]>>,
            allowSeedFromClient = currentRole === 'admin'
          ) => {
            if (allowSeedFromClient && (isBackupRestorePending || isDemoSeedRequested)) {
              const hadRestoredKey = initialStoragePresenceRef.current?.has(colName) ?? false;
              if (isDemoSeedRequested || hadRestoredKey) {
                remoteCollectionHashRef.current.set(colName, computeCollectionHash(localState));
                try {
                  await dbSaveCollection(colName, localState);
                } catch (restoreErr) {
                  console.warn(`Restore/demo seed skipped for ${colName}:`, restoreErr);
                }
                return;
              }
            }
            if (!res.ok) {
              // Fetch failed; keep current local state and mark hash so we don't overwrite Firestore on load
              remoteCollectionHashRef.current.set(colName, computeCollectionHash(localState));
              return;
            }
            if (res.data.length > 0) {
              remoteCollectionHashRef.current.set(colName, computeCollectionHash(res.data));
              safeSetStorageJson(colName, res.data);
              setter(res.data);
            } else {
              remoteCollectionHashRef.current.set(colName, computeCollectionHash(localState));
              const hadSavedLocal = initialStoragePresenceRef.current?.has(colName) ?? false;
              if (allowSeedFromClient && localState.length > 0 && hadSavedLocal) {
                try {
                  await dbSaveCollection(colName, localState);
                } catch (seedErr) {
                  console.warn(`Initial seed skipped for ${colName}, keeping local state:`, seedErr);
                }
              }
            }
          };

          await syncFetchedOrSeed('edu_rombelList', rombelRes, rombelList, setRombelList);
          await syncFetchedOrSeed('edu_guruList', guruRes, guruList, setGuruList);
          await syncFetchedOrSeed('edu_stafList', stafRes, stafList, setStafList);
          await syncFetchedOrSeed('edu_mapelList', mapelRes, mapelList, setMapelList);
          await syncFetchedOrSeed('edu_ekskulList', ekskulRes, ekskulList, setEkskulList);
          await syncFetchedOrSeed('edu_absensiHarian', absensiRes, absensiHarian, setAbsensiHarian);
          await syncFetchedOrSeed('edu_absensiKelasList', absensiKelasRes, absensiKelasList, setAbsensiKelasList);
          await syncFetchedOrSeed('edu_absensiGuruList', absensiGuruRes, absensiGuruList, setAbsensiGuruList);
          await syncFetchedOrSeed('edu_bankSoalList', bankSoalRes, bankSoalList, setBankSoalList);
          await syncFetchedOrSeed('edu_ujianList', ujianRes, ujianList, setUjianList);
          await syncFetchedOrSeed('edu_raporList', raporRes, raporList, setRaporList);
          await syncFetchedOrSeed('edu_raporTahfidzList', tahfidzRes, raporTahfidzList, setRaporTahfidzList);
          await syncFetchedOrSeed('edu_tujuanPembelajaranList', tpRes, tujuanPembelajaranList, setTujuanPembelajaranList);
          await syncFetchedOrSeed('edu_kokurikulerList', kokurRes, kokurikulerList, setKokurikulerList);
          await syncFetchedOrSeed('edu_nilaiSemesterList', nilaiSemRes, nilaiSemesterList, setNilaiSemesterList);
          await syncFetchedOrSeed('edu_perpustakaanBukuList', bukuPerpusRes, bukuPerpustakaanList, setBukuPerpustakaanList);
          await syncFetchedOrSeed('edu_perpustakaanPeminjamanList', pinjamPerpusRes, peminjamanBukuList, setPeminjamanBukuList);
          await syncFetchedOrSeed('edu_arsipDokumenList', arsipDokumenRes, arsipDokumenList, setArsipDokumenList);
          await syncFetchedOrSeed('edu_tabMonitoringDevices', tabDevicesRes, tabDevicesList, setTabDevicesList);
          await syncFetchedOrSeed('edu_tabAppPolicies', tabAppPoliciesRes, tabAppPoliciesList, setTabAppPoliciesList);
          await syncFetchedOrSeed('edu_tabViolationLogs', tabViolationLogsRes, tabViolationLogsList, setTabViolationLogsList);
          await syncFetchedOrSeed('edu_bukuTamuList', bukuTamuRes, bukuTamuList, setBukuTamuList);
          if (tabPolicySettingsRes.ok && tabPolicySettingsRes.data.length > 0) {
            const found = tabPolicySettingsRes.data.find((x) => x.id === 'current') || tabPolicySettingsRes.data[0];
            if (found) {
              const merged = { ...DEFAULT_TAB_POLICY_SETTINGS, ...found, id: 'current' };
              safeSetStorageJson('edu_tabPolicySettings', merged);
              setTabPolicySettings(merged);
            }
          }

          const isTagihanForceCleared = localStorage.getItem('edu_tagihan_force_clear') === 'true' || isSystemReset;
          const isTransaksiForceCleared = localStorage.getItem('edu_transaksi_force_clear') === 'true' || isSystemReset;
          const isTarifForceCleared = localStorage.getItem('edu_tarif_force_clear') === 'true' || isSystemReset;
          const isSiswaForceCleared = localStorage.getItem('edu_siswa_force_clear') === 'true' || isSystemReset;

          if (isSystemReset) {
            setRombelList([]); setSiswaList([]); setGuruList([]); setStafList([]); setMapelList([]); setEkskulList([]);
            setAbsensiHarian([]); setAbsensiKelasList([]); setAbsensiGuruList([]); setBankSoalList([]); setUjianList([]); setAdministrasiList([]);
            setTagihanList([]); setTransaksiList([]); setTarifBiayaList([]); setHasilUjianList([]); setGajiList([]); setRaporList([]); setRaporTahfidzList([]); setTujuanPembelajaranList([]); setKokurikulerList([]);
            setNilaiSemesterList([]); setBukuPerpustakaanList([]); setPeminjamanBukuList([]); setArsipDokumenList([]);
            setTabDevicesList([]); setTabAppPoliciesList([]); setTabViolationLogsList([]); setTabPolicySettings(DEFAULT_TAB_POLICY_SETTINGS);
            setBukuTamuList([]);
            
            const collectionsToClear = [
              'edu_rombelList', 'edu_siswaList', 'edu_guruList', 'edu_stafList', 'edu_mapelList', 'edu_ekskulList',
              'edu_absensiHarian', 'edu_absensiKelasList', 'edu_absensiGuruList', 'edu_bankSoalList', 'edu_ujianList',
              'edu_administrasiList', 'edu_tagihanList', 'edu_transaksiList', 'edu_tarifBiayaList', 'edu_hasilUjianList',
              'edu_gajiList', 'edu_raporList', 'edu_raporTahfidzList', 'edu_tujuanPembelajaranList', 'edu_kokurikulerList',
              'edu_nilaiSemesterList', 'edu_perpustakaanBukuList', 'edu_perpustakaanPeminjamanList', 'edu_arsipDokumenList',
              'edu_tabMonitoringDevices', 'edu_tabAppPolicies', 'edu_tabViolationLogs', 'edu_tabPolicySettings', 'edu_bukuTamuList'
            ];
            
            Promise.all(collectionsToClear.map(c => dbClearCollection(c))).then(() => {
              localStorage.removeItem('edu_system_reset');
              localStorage.removeItem('edu_tagihan_force_clear');
              localStorage.removeItem('edu_transaksi_force_clear');
              localStorage.removeItem('edu_tarif_force_clear');
              localStorage.removeItem('edu_siswa_force_clear');
            });
            setIsDbLoaded(true);
            return;
          }

          if (isSiswaForceCleared) {
            remoteCollectionHashRef.current.set('edu_siswaList', computeCollectionHash([]));
            setSiswaList([]);
            dbClearCollection('edu_siswaList').then(success => { if (success) localStorage.removeItem('edu_siswa_force_clear'); });
          } else {
            await syncFetchedOrSeed('edu_siswaList', siswaRes, siswaList, setSiswaList);
          }

          if (isTarifForceCleared) {
            remoteCollectionHashRef.current.set('edu_tarifBiayaList', computeCollectionHash([]));
            setTarifBiayaList([]);
            dbClearCollection('edu_tarifBiayaList').then(success => { if (success) localStorage.removeItem('edu_tarif_force_clear'); });
          } else {
            await syncFetchedOrSeed('edu_tarifBiayaList', tarifBiayaRes, tarifBiayaList, setTarifBiayaList);
          }

          if (isTagihanForceCleared) {
            remoteCollectionHashRef.current.set('edu_tagihanList', computeCollectionHash([]));
            setTagihanList([]);
            dbClearCollection('edu_tagihanList').then(success => { if (success) localStorage.removeItem('edu_tagihan_force_clear'); });
          } else {
            await syncFetchedOrSeed('edu_tagihanList', tagihanRes, tagihanList, setTagihanList);
          }

          if (isTransaksiForceCleared) {
            remoteCollectionHashRef.current.set('edu_transaksiList', computeCollectionHash([]));
            setTransaksiList([]);
            dbClearCollection('edu_transaksiList').then(success => { if (success) localStorage.removeItem('edu_transaksi_force_clear'); });
          } else {
            await syncFetchedOrSeed('edu_transaksiList', transaksiRes, transaksiList, setTransaksiList);
          }

          const admClearFlag = localStorage.getItem('edu_clear_adm_v1');
          if (!admClearFlag) {
            try {
              await dbClearCollection('edu_administrasiList');
            } catch (admErr) {
              console.warn('Initial administrasi clear skipped:', admErr);
            }
            setAdministrasiList([]);
            safeSetStorageItem('edu_clear_adm_v1', 'true');
          } else if (administrasiRes.ok && administrasiRes.data.length > 0) {
            setAdministrasiList(administrasiRes.data);
          }

          if (hasilUjianRes.ok && hasilUjianRes.data.length > 0) {
            remoteCollectionHashRef.current.set('edu_hasilUjianList', computeCollectionHash(hasilUjianRes.data));
            safeSetStorageJson('edu_hasilUjianList', hasilUjianRes.data);
            setHasilUjianList(hasilUjianRes.data);
          } else {
            remoteCollectionHashRef.current.set('edu_hasilUjianList', computeCollectionHash(hasilUjianList));
            const hadSavedHasil = initialStoragePresenceRef.current?.has('edu_hasilUjianList') ?? false;
            if (currentRole === 'admin' && hasilUjianList.length > 0 && hadSavedHasil) {
              try {
                await dbSaveCollection('edu_hasilUjianList', hasilUjianList);
              } catch {
                // ignore initial seed error
              }
            }
          }

          await syncFetchedOrSeed('edu_gajiList', gajiRes, gajiList, setGajiList);

          // Sync POS Kasir collections when centralized Server / Sheets backend is active (safe from Firestore edu_* rule constraint)
          const serverBackendAvailable = await isMongoBackendActive();
          if ((serverBackendAvailable || isSheetsDatabaseActive()) && (currentRole === 'admin' || currentRole === 'staf')) {
            const [
              posProdRes,
              posSupRes,
              posCustRes,
              posTrxRes,
              posMovRes,
              posSetRes
            ] = await Promise.all([
              safeFetch<Product>('pos_products'),
              safeFetch<Supplier>('pos_suppliers'),
              safeFetch<Customer>('pos_customers'),
              safeFetch<Transaction>('pos_transactions'),
              safeFetch<StockMovement>('pos_stockMovements'),
              safeFetch<StoreSettings & { id?: string }>('pos_settings')
            ]);
            if (!cancelled) {
              await syncFetchedOrSeed('pos_products', posProdRes, products, setProducts, currentRole === 'admin');
              await syncFetchedOrSeed('pos_suppliers', posSupRes, suppliers, setSuppliers, currentRole === 'admin');
              await syncFetchedOrSeed('pos_customers', posCustRes, customers, setCustomers, currentRole === 'admin');
              await syncFetchedOrSeed('pos_transactions', posTrxRes, transactions, setTransactions, currentRole === 'admin');
              await syncFetchedOrSeed('pos_stockMovements', posMovRes, stockMovements, setStockMovements, currentRole === 'admin');
              if (posSetRes.ok && posSetRes.data.length > 0 && posSetRes.data[0]) {
                const { id: _ignoredId, ...cleanPosSettings } = posSetRes.data[0] as any;
                safeSetStorageJson('pos_settings', cleanPosSettings);
                setPosSettings(prev => ({ ...prev, ...cleanPosSettings }));
              } else if (posSetRes.ok && currentRole === 'admin' && (initialStoragePresenceRef.current?.has('pos_settings') ?? false)) {
                try {
                  await dbSaveItem('pos_settings', { id: 'current', ...posSettings });
                } catch {
                  // ignore initial POS settings seed failure
                }
              }
            }
          }

          if (settingsRes.ok && settingsRes.data.length > 0) {
            const foundSetting = settingsRes.data.find(s => s.namaSekolah);
            if (foundSetting) {
              const sanitizedFound: SchoolSettings = {
                ...foundSetting,
                adminEmails: sanitizeAdminEmails(
                  foundSetting.adminEmails,
                  guruRes.data.length > 0 ? guruRes.data : guruList,
                  stafRes.data.length > 0 ? stafRes.data : stafList,
                  siswaRes.data.length > 0 ? siswaRes.data : siswaList
                )
              };
              remoteSettingsHashRef.current = canonicalStringify({ id: 'current', ...sanitizedFound });
              setSchoolSettings(sanitizedFound);
            }
          } else if (settingsRes.ok) {
            const payload = { id: 'current', ...schoolSettings };
            remoteSettingsHashRef.current = canonicalStringify(payload);
            try {
              await dbSaveItem('edu_schoolSettings', payload);
            } catch (settingsErr) {
              console.warn('Initial settings seed skipped:', settingsErr);
            }
          }

          if (!siswaRes.ok && !isSiswaForceCleared) {
            retryTimer = setTimeout(async () => {
              if (cancelled) return;
              const retrySiswa = await safeFetch<Siswa>('edu_siswaList', true);
              if (!cancelled && retrySiswa.ok && retrySiswa.data.length > 0) {
                remoteCollectionHashRef.current.set('edu_siswaList', computeCollectionHash(retrySiswa.data));
                safeSetStorageJson('edu_siswaList', retrySiswa.data);
                setSiswaList(retrySiswa.data);
              }
            }, 2500);
          }

          if (isBackupRestorePending) {
            localStorage.removeItem('edu_backup_restore_pending');
          }
          if (isDemoSeedRequested) {
            localStorage.removeItem('edu_demo_seed_requested');
          }

          setIsDbLoaded(true);
        } catch (error) {
          console.warn('Initial load from Firestore completed with local fallback:', error);
          setIsDbLoaded(true); // fall back to local storage
        }
      };
      loadAllFromFirestore();
      return () => {
        cancelled = true;
        if (retryTimer) clearTimeout(retryTimer);
      };
    } else {
      setIsDbLoaded(false);
    }
  }, [isLoggedIn, currentRole]);

  // Status-reporting wrappers for Firebase / Sheets saves
  const saveCollectionWithStatus = async (collectionName: string, items: any[]) => {
    const nextHash = computeCollectionHash(items);
    if (remoteCollectionHashRef.current.get(collectionName) === nextHash) {
      return;
    }
    const sheetsActive = isSheetsDatabaseActive();
    if (!sheetsActive && isWriteQuotaExhausted()) {
      remoteCollectionHashRef.current.set(collectionName, nextHash);
      setFirebaseSyncStatus('local');
      scheduleSyncStatusReset(3500);
      return;
    }
    setFirebaseSyncStatus('saving');
    try {
      await dbSaveCollection(collectionName, items);
      remoteCollectionHashRef.current.set(collectionName, nextHash);
      if (!sheetsActive && isWriteQuotaExhausted()) {
        setFirebaseSyncStatus('local');
        scheduleSyncStatusReset(3500);
      } else {
        setFirebaseSyncStatus('saved');
        scheduleSyncStatusReset(2000);
      }
    } catch (e) {
      const errMsg = String((e as any)?.message || e || '');
      if (errMsg.includes('SHEETS_AUTH_REQUIRED')) {
        setNeedsSheetsAuth(true);
        setFirebaseSyncStatus('error');
        scheduleSyncStatusReset(5000);
      } else if (isFirestoreQuotaError(e)) {
        setFirebaseSyncStatus('local');
        scheduleSyncStatusReset(3500);
      } else {
        console.warn(`Sync warning (${collectionName}):`, e);
        setFirebaseSyncStatus('error');
        scheduleSyncStatusReset(5000);
      }
    }
  };

  const saveItemWithStatus = async (collectionName: string, item: any) => {
    const nextHash = canonicalStringify(item);
    if (collectionName === 'edu_schoolSettings' && remoteSettingsHashRef.current === nextHash) {
      return;
    }
    const sheetsActive = isSheetsDatabaseActive();
    if (!sheetsActive && isWriteQuotaExhausted()) {
      if (collectionName === 'edu_schoolSettings') {
        remoteSettingsHashRef.current = nextHash;
      }
      setFirebaseSyncStatus('local');
      scheduleSyncStatusReset(3500);
      return;
    }
    setFirebaseSyncStatus('saving');
    try {
      await dbSaveItem(collectionName, item);
      if (collectionName === 'edu_schoolSettings') {
        remoteSettingsHashRef.current = nextHash;
      }
      if (!sheetsActive && isWriteQuotaExhausted()) {
        setFirebaseSyncStatus('local');
        scheduleSyncStatusReset(3500);
      } else {
        setFirebaseSyncStatus('saved');
        scheduleSyncStatusReset(2000);
      }
    } catch (e) {
      const errMsg = String((e as any)?.message || e || '');
      if (errMsg.includes('SHEETS_AUTH_REQUIRED')) {
        setNeedsSheetsAuth(true);
        setFirebaseSyncStatus('error');
        scheduleSyncStatusReset(5000);
      } else if (isFirestoreQuotaError(e)) {
        setFirebaseSyncStatus('local');
        scheduleSyncStatusReset(3500);
      } else {
        console.warn(`Sync warning (${collectionName}):`, e);
        setFirebaseSyncStatus('error');
        scheduleSyncStatusReset(5000);
      }
    }
  };

  // Sync state to localStorage and Firestore on changes
  useEffect(() => {
    safeSetStorageItem('edu_theme', theme);
  }, [theme]);

  useEffect(() => {
    safeSetStorageJson('edu_rombelList', rombelList);
    if (isDbLoaded && isLoggedIn && currentRole === 'admin') {
      saveCollectionWithStatus('edu_rombelList', rombelList);
    }
  }, [rombelList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_siswaList', siswaList);
    if (isDbLoaded && isLoggedIn && (currentRole === 'admin' || currentRole === 'staf')) {
      saveCollectionWithStatus('edu_siswaList', siswaList);
    }
  }, [siswaList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_guruList', guruList);
    if (isDbLoaded && isLoggedIn && currentRole === 'admin') {
      saveCollectionWithStatus('edu_guruList', guruList);
    }
  }, [guruList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_stafList', stafList);
    if (isDbLoaded && isLoggedIn && currentRole === 'admin') {
      saveCollectionWithStatus('edu_stafList', stafList);
    }
  }, [stafList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_mapelList', mapelList);
    if (isDbLoaded && isLoggedIn && currentRole === 'admin') {
      saveCollectionWithStatus('edu_mapelList', mapelList);
    }
  }, [mapelList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_ekskulList', ekskulList);
    if (isDbLoaded && isLoggedIn && currentRole === 'admin') {
      saveCollectionWithStatus('edu_ekskulList', ekskulList);
    }
  }, [ekskulList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_absensiHarian', absensiHarian);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_absensiHarian', absensiHarian);
    }
  }, [absensiHarian, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_absensiKelasList', absensiKelasList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_absensiKelasList', absensiKelasList);
    }
  }, [absensiKelasList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_absensiGuruList', absensiGuruList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_absensiGuruList', absensiGuruList);
    }
  }, [absensiGuruList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_bankSoalList', bankSoalList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_bankSoalList', bankSoalList);
    }
  }, [bankSoalList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_ujianList', ujianList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_ujianList', ujianList);
    }
  }, [ujianList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_administrasiList', administrasiList);
    // We remove the automatic collection save here because AdministrasiGuruView
    // handles its own persistence via dbSaveCollection and dbDeleteItem
    // to avoid conflict with deletions.
  }, [administrasiList]);

  useEffect(() => {
    safeSetStorageJson('edu_tagihanList', tagihanList);
    if (isDbLoaded && isLoggedIn && (currentRole === 'admin' || currentRole === 'staf')) {
      saveCollectionWithStatus('edu_tagihanList', tagihanList);
    }
  }, [tagihanList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_transaksiList', transaksiList);
    if (isDbLoaded && isLoggedIn && (currentRole === 'admin' || currentRole === 'staf')) {
      saveCollectionWithStatus('edu_transaksiList', transaksiList);
    }
  }, [transaksiList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_tarifBiayaList', tarifBiayaList);
    if (isDbLoaded && isLoggedIn && (currentRole === 'admin' || currentRole === 'staf')) {
      saveCollectionWithStatus('edu_tarifBiayaList', tarifBiayaList);
    }
  }, [tarifBiayaList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_hasilUjianList', hasilUjianList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_hasilUjianList', hasilUjianList);
    }
  }, [hasilUjianList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_gajiList', gajiList);
    if (isDbLoaded && isLoggedIn && (currentRole === 'admin' || currentRole === 'staf')) {
      saveCollectionWithStatus('edu_gajiList', gajiList);
    }
  }, [gajiList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_raporList', raporList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_raporList', raporList);
    }
  }, [raporList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_raporTahfidzList', raporTahfidzList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_raporTahfidzList', raporTahfidzList);
    }
  }, [raporTahfidzList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_tujuanPembelajaranList', tujuanPembelajaranList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_tujuanPembelajaranList', tujuanPembelajaranList);
    }
  }, [tujuanPembelajaranList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_kokurikulerList', kokurikulerList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_kokurikulerList', kokurikulerList);
    }
  }, [kokurikulerList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_nilaiSemesterList', nilaiSemesterList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_nilaiSemesterList', nilaiSemesterList);
    }
  }, [nilaiSemesterList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_perpustakaanBukuList', bukuPerpustakaanList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_perpustakaanBukuList', bukuPerpustakaanList);
    }
  }, [bukuPerpustakaanList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_perpustakaanPeminjamanList', peminjamanBukuList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_perpustakaanPeminjamanList', peminjamanBukuList);
    }
  }, [peminjamanBukuList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_arsipDokumenList', arsipDokumenList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_arsipDokumenList', arsipDokumenList);
    }
  }, [arsipDokumenList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_tabMonitoringDevices', tabDevicesList);
  }, [tabDevicesList]);

  useEffect(() => {
    safeSetStorageJson('edu_tabAppPolicies', tabAppPoliciesList);
  }, [tabAppPoliciesList]);

  useEffect(() => {
    safeSetStorageJson('edu_tabViolationLogs', tabViolationLogsList);
  }, [tabViolationLogsList]);

  useEffect(() => {
    safeSetStorageJson('edu_tabPolicySettings', tabPolicySettings);
  }, [tabPolicySettings]);

  useEffect(() => {
    safeSetStorageJson('edu_bukuTamuList', bukuTamuList);
    if (isDbLoaded && isLoggedIn && currentRole !== 'siswa') {
      saveCollectionWithStatus('edu_bukuTamuList', bukuTamuList);
    }
  }, [bukuTamuList, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('edu_schoolSettings', schoolSettings);
    if (isDbLoaded && isLoggedIn && currentRole === 'admin') {
      saveItemWithStatus('edu_schoolSettings', { id: 'current', ...schoolSettings });
    }
  }, [schoolSettings, isDbLoaded, isLoggedIn, currentRole]);

  // Sync Kasir POS data to localStorage & centralized server when server/sheets backend is active
  const syncPosToServer = async (colName: string, items: any[]) => {
    if (!isDbLoaded || !isLoggedIn || (currentRole !== 'admin' && currentRole !== 'staf')) return;
    const serverReady = (await isMongoBackendActive()) || isSheetsDatabaseActive();
    if (!serverReady) return;
    await saveCollectionWithStatus(colName, items);
  };

  useEffect(() => {
    safeSetStorageJson('pos_products', products);
    void syncPosToServer('pos_products', products);
  }, [products, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('pos_suppliers', suppliers);
    void syncPosToServer('pos_suppliers', suppliers);
  }, [suppliers, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('pos_customers', customers);
    void syncPosToServer('pos_customers', customers);
  }, [customers, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('pos_transactions', transactions);
    void syncPosToServer('pos_transactions', transactions);
  }, [transactions, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('pos_stockMovements', stockMovements);
    void syncPosToServer('pos_stockMovements', stockMovements);
  }, [stockMovements, isDbLoaded, isLoggedIn, currentRole]);

  useEffect(() => {
    safeSetStorageJson('pos_settings', posSettings);
    if (!isDbLoaded || !isLoggedIn || currentRole !== 'admin') return;
    void (async () => {
      const serverReady = (await isMongoBackendActive()) || isSheetsDatabaseActive();
      if (serverReady) {
        await saveItemWithStatus('pos_settings', { id: 'current', ...posSettings });
      }
    })();
  }, [posSettings, isDbLoaded, isLoggedIn, currentRole]);

  // Realtime synchronization from Firestore (Admin <-> TU/Staf/Guru integration)
  useEffect(() => {
    if (!isLoggedIn || !isDbLoaded) return;

    const unsubs: (() => void)[] = [];

    const listenCollection = <T extends { id: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      mergeWithDefaults?: (items: T[]) => T[]
    ) => {
      try {
        const unsub = dbSubscribeCollection<T>(
          colName,
          (items) => {
            if (colName === 'edu_tagihanList' && localStorage.getItem('edu_tagihan_force_clear') === 'true') return;
            if (colName === 'edu_transaksiList' && localStorage.getItem('edu_transaksi_force_clear') === 'true') return;
            if (colName === 'edu_tarifBiayaList' && localStorage.getItem('edu_tarif_force_clear') === 'true') return;
            if (colName === 'edu_siswaList' && localStorage.getItem('edu_siswa_force_clear') === 'true') return;

            const finalItems = mergeWithDefaults ? mergeWithDefaults(items) : items;
            const incomingHash = computeCollectionHash(finalItems);
            remoteCollectionHashRef.current.set(colName, incomingHash);

            setter((prev) => {
              if (computeCollectionHash(prev) !== incomingHash) {
                safeSetStorageJson(colName, finalItems);
                return finalItems;
              }
              return prev;
            });
          },
          (err) => {
            console.warn(`Realtime listener warning (${colName}):`, err);
          }
        );
        unsubs.push(unsub);
      } catch (err) {
        console.error(`Error subscribing to ${colName}:`, err);
      }
    };

    listenCollection<RombelKelas>('edu_rombelList', setRombelList);
    listenCollection<Siswa>('edu_siswaList', setSiswaList);
    listenCollection<MataPelajaranItem>('edu_mapelList', setMapelList);
    listenCollection<BankSoal>('edu_bankSoalList', setBankSoalList, (items) => {
      const itemIds = new Set(items.map(i => i.id));
      const missing = INITIAL_BANK_SOAL.filter(b => !itemIds.has(b.id));
      return [...items, ...missing];
    });
    listenCollection<UjianCBT>('edu_ujianList', setUjianList, (items) => {
      const itemIds = new Set(items.map(i => i.id));
      const missing = INITIAL_UJIAN.filter(u => !itemIds.has(u.id));
      return [...items, ...missing];
    });
    listenCollection<HasilUjian>('edu_hasilUjianList', setHasilUjianList);
    listenCollection<RaporSiswa>('edu_raporList', setRaporList);
    listenCollection<RaporTahfidzSiswa>('edu_raporTahfidzList', setRaporTahfidzList);
    listenCollection<RekapNilaiSemesterSiswa>('edu_nilaiSemesterList', setNilaiSemesterList);
    listenCollection<BukuPerpustakaan>('edu_perpustakaanBukuList', setBukuPerpustakaanList);
    listenCollection<PeminjamanBuku>('edu_perpustakaanPeminjamanList', setPeminjamanBukuList);
    listenCollection<PerangkatTabSiswa>('edu_tabMonitoringDevices', setTabDevicesList);
    listenCollection<AplikasiPolicyTab>('edu_tabAppPolicies', setTabAppPoliciesList);

    if (currentRole !== 'siswa') {
      listenCollection<Guru>('edu_guruList', setGuruList);
      listenCollection<Staf>('edu_stafList', setStafList);
      listenCollection<EkstrakurikulerItem>('edu_ekskulList', setEkskulList);
      listenCollection<AbsensiSiswaHarian>('edu_absensiHarian', setAbsensiHarian);
      listenCollection<AbsensiSiswaKelas>('edu_absensiKelasList', setAbsensiKelasList);
      listenCollection<AbsensiGuru>('edu_absensiGuruList', setAbsensiGuruList);
      listenCollection<AdministrasiGuru>('edu_administrasiList', setAdministrasiList);
      listenCollection<TagihanKeuangan>('edu_tagihanList', setTagihanList);
      listenCollection<TransaksiKeuangan>('edu_transaksiList', setTransaksiList);
      listenCollection<TarifBiaya>('edu_tarifBiayaList', setTarifBiayaList);
      listenCollection<GajiPembayaran>('edu_gajiList', setGajiList);
      listenCollection<TujuanPembelajaranRapor>('edu_tujuanPembelajaranList', setTujuanPembelajaranList);
      listenCollection<KokurikulerItem>('edu_kokurikulerList', setKokurikulerList);
      listenCollection<ArsipDokumenDigital>('edu_arsipDokumenList', setArsipDokumenList);
      listenCollection<LogPelanggaranTab>('edu_tabViolationLogs', setTabViolationLogsList);
      listenCollection<BukuTamuItem>('edu_bukuTamuList', setBukuTamuList);
    }

    // Document listener for school settings
    try {
      const unsubSettings = dbSubscribeItem<SchoolSettings>(
        'edu_schoolSettings',
        'current',
        (data) => {
          if (data) {
            const sanitizedData: SchoolSettings = {
              ...data,
              adminEmails: sanitizeAdminEmails(data.adminEmails, guruList, stafList, siswaList)
            };
            const incomingHash = canonicalStringify({ id: 'current', ...sanitizedData });
            remoteSettingsHashRef.current = incomingHash;
            setSchoolSettings((prev) => {
              if (canonicalStringify({ id: 'current', ...prev }) !== incomingHash) {
                return sanitizedData;
              }
              return prev;
            });
          }
        },
        (err) => {
          console.warn('Realtime settings listener warning:', err);
        }
      );
      unsubs.push(unsubSettings);
    } catch (err) {
      console.error('Error subscribing to edu_schoolSettings:', err);
    }

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [isLoggedIn, isDbLoaded, currentRole]);

  // Auto-sync effect to Google Drive when master data changes and user explicitly opted in
  useEffect(() => {
    if (
      !schoolSettings.googleSyncEnabled ||
      !schoolSettings.sheetsAutoSyncConfirmed ||
      !hasSheetsOAuthToken(userGoogleToken)
    ) {
      return;
    }

    const timer = setTimeout(async () => {
      setSchoolSettings(prev => ({ ...prev, googleSyncStatus: 'syncing' }));

      try {
        const syncData = {
          siswaList,
          guruList,
          stafList,
          rombelList,
          mapelList,
          absensiHarian,
          absensiKelasList
        };

        const res = await exportAllToGoogleSheets(
          userGoogleToken,
          syncData,
          schoolSettings.googleSyncSpreadsheetId
        );

        if (res.success) {
          const nowStr = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
          setSchoolSettings(prev => ({
            ...prev,
            googleSyncSpreadsheetId: res.spreadsheetId || '',
            googleSyncSpreadsheetUrl: res.url || '',
            googleSyncLastTime: nowStr,
            googleSyncStatus: 'success'
          }));
        } else {
          setSchoolSettings(prev => ({ ...prev, googleSyncStatus: 'failed' }));
        }
      } catch {
        setSchoolSettings(prev => ({ ...prev, googleSyncStatus: 'failed' }));
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [
    siswaList,
    guruList,
    stafList,
    rombelList,
    mapelList,
    absensiHarian,
    absensiKelasList,
    schoolSettings.googleSyncEnabled,
    schoolSettings.sheetsAutoSyncConfirmed,
    userGoogleToken,
    schoolSettings.googleSyncSpreadsheetId
  ]);

  // Keep Server / Spreadsheet / Firestore database config aligned with settings
  useEffect(() => {
    if (typeof window !== 'undefined' && schoolSettings.serverApiUrl) {
      const params = new URLSearchParams(window.location.search);
      const hasExplicitParam = Boolean(params.get('serverUrl') || params.get('server'));
      if (!hasExplicitParam && schoolSettings.serverApiUrl !== getConfiguredServerApiUrl()) {
        setConfiguredServerApiUrl(schoolSettings.serverApiUrl);
        invalidateBackendStatusCache();
      }
    }

    const mode = schoolSettings.databaseMode;
    if (mode === 'google_sheets') {
      setServerDbOverride('auto');
      invalidateBackendStatusCache();
      const currentCfg = getSheetsDbConfig();
      if (!currentCfg.enabled || (!currentCfg.spreadsheetId && schoolSettings.googleSyncSpreadsheetId)) {
        saveSheetsDbConfig({
          enabled: true,
          spreadsheetId: currentCfg.spreadsheetId || schoolSettings.googleSyncSpreadsheetId || '',
          appsScriptUrl: currentCfg.appsScriptUrl || schoolSettings.sheetsAppsScriptUrl || ''
        });
      }
    } else if (mode === 'firestore') {
      setServerDbOverride('firestore');
      invalidateBackendStatusCache();
      const currentCfg = getSheetsDbConfig();
      if (currentCfg.enabled) {
        saveSheetsDbConfig({ enabled: false });
      }
    } else if (mode === 'server') {
      setServerDbOverride('server');
      invalidateBackendStatusCache();
      const currentCfg = getSheetsDbConfig();
      if (currentCfg.enabled) {
        saveSheetsDbConfig({ enabled: false });
      }
    }
  }, [
    schoolSettings.databaseMode,
    schoolSettings.serverApiUrl,
    schoolSettings.googleSyncSpreadsheetId,
    schoolSettings.sheetsAppsScriptUrl
  ]);

  useEffect(() => {
    const onAuthRequired = () => {
      setNeedsSheetsAuth(true);
    };
    const onAuthUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<{ accessToken?: string; hasToken?: boolean; email?: string }>).detail;
      const nextToken = detail?.accessToken || '';
      if (detail?.hasToken === false) {
        setUserGoogleToken('');
        return;
      }
      if (nextToken) {
        setUserGoogleToken(nextToken);
        setNeedsSheetsAuth(false);
        if (detail?.email) {
          setUserEmail(detail.email);
        }
      }
    };
    window.addEventListener('edu-sheets-auth-required', onAuthRequired);
    window.addEventListener('edu-sheets-auth-updated', onAuthUpdated);
    return () => {
      window.removeEventListener('edu-sheets-auth-required', onAuthRequired);
      window.removeEventListener('edu-sheets-auth-updated', onAuthUpdated);
    };
  }, []);

  // Save auth details to localStorage for persistence
  useEffect(() => {
    safeSetStorageItem('edu_isLoggedIn', isLoggedIn ? 'true' : 'false');
    safeSetStorageItem('edu_currentRole', currentRole);
    safeSetStorageItem('edu_userEmail', userEmail || '');
    safeSetStorageItem('edu_loginUsername', loginUsername || '');
  }, [isLoggedIn, currentRole, userEmail, loginUsername]);

  // Ensure teacher accounts (especially Muhamad Faisal / Guru Al-Qur'an) resolve to their accurate teacher role
  useEffect(() => {
    if (!isLoggedIn) return;
    if (isProtectedAdminOwner(userEmail) || isProtectedAdminOwner(loginUsername)) return;
    if (currentRole !== 'admin' && currentRole !== 'guru') return;

    const identifier = loginUsername || userEmail;
    const matchedGuru = findStrictMatchingGuru(guruList, userEmail, loginUsername);
    const isFaisal = isMuhamadFaisalIdentifier(loginUsername) || isMuhamadFaisalIdentifier(userEmail);

    if (isFaisal || matchedGuru) {
      const expectedRole = resolveGuruRole(matchedGuru, identifier);
      if (expectedRole !== currentRole) {
        setCurrentRole(expectedRole);
      }
    }
  }, [isLoggedIn, currentRole, userEmail, loginUsername, guruList]);

  // Auto initialize Google OAuth listener
  useEffect(() => {
    initAuth(
      (user, token) => {
        const savedRole = normalizeStoredRole(localStorage.getItem('edu_currentRole'));
        const savedLoggedIn = unwrapStoredString(localStorage.getItem('edu_isLoggedIn')) === 'true';
        if (token) {
          setUserGoogleToken(token);
          setNeedsSheetsAuth(false);
        }
        if (savedLoggedIn && savedRole !== 'admin') {
          return;
        }
        const authEmail = (user.email || '').trim();
        if (authEmail) {
          setUserEmail(authEmail);
        }
        if (!savedLoggedIn) {
          const authEmailLower = authEmail.toLowerCase();
          const sanitizedAdmins = sanitizeAdminEmails(
            schoolSettings.adminEmails,
            guruList,
            stafList,
            siswaList
          );
          if (isProtectedAdminOwner(authEmailLower) || (!isMuhamadFaisalIdentifier(authEmailLower) && sanitizedAdmins.includes(authEmailLower))) {
            setIsLoggedIn(true);
            setCurrentRole('admin');
            return;
          }
          const matchedGuru = findStrictMatchingGuru(guruList, authEmailLower, authEmailLower);
          if (isMuhamadFaisalIdentifier(authEmailLower) || matchedGuru) {
            setIsLoggedIn(true);
            setCurrentRole(resolveGuruRole(matchedGuru, authEmailLower));
            return;
          }
          const matchedStaf = stafList.find(st => (st.email || '').trim().toLowerCase() === authEmailLower);
          if (matchedStaf) {
            setIsLoggedIn(true);
            setCurrentRole('staf');
            return;
          }
          const matchedSiswa = siswaList.find(s => (s.email || '').trim().toLowerCase() === authEmailLower);
          if (matchedSiswa) {
            setIsLoggedIn(true);
            setCurrentRole('siswa');
            return;
          }
          setIsLoggedIn(true);
          setCurrentRole('guru');
        }
      },
      () => {
        setUserGoogleToken('');
      }
    );
  }, []);

  const handleHydrateFromSpreadsheet = (collections: Record<string, any[]>) => {
    const applyCol = <T extends { id?: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      if (Array.isArray(collections[colName])) {
        const items = collections[colName] as T[];
        remoteCollectionHashRef.current.set(colName, computeCollectionHash(items));
        safeSetStorageJson(colName, items);
        setter(items);
      }
    };

    applyCol('edu_rombelList', setRombelList);
    applyCol('edu_siswaList', setSiswaList);
    applyCol('edu_guruList', setGuruList);
    applyCol('edu_stafList', setStafList);
    applyCol('edu_mapelList', setMapelList);
    applyCol('edu_ekskulList', setEkskulList);
    applyCol('edu_absensiHarian', setAbsensiHarian);
    applyCol('edu_absensiKelasList', setAbsensiKelasList);
    applyCol('edu_absensiGuruList', setAbsensiGuruList);
    applyCol('edu_bankSoalList', setBankSoalList);
    applyCol('edu_ujianList', setUjianList);
    applyCol('edu_hasilUjianList', setHasilUjianList);
    applyCol('edu_administrasiList', setAdministrasiList);
    applyCol('edu_tagihanList', setTagihanList);
    applyCol('edu_transaksiList', setTransaksiList);
    applyCol('edu_tarifBiayaList', setTarifBiayaList);
    applyCol('edu_gajiList', setGajiList);
    applyCol('edu_raporList', setRaporList);
    applyCol('edu_raporTahfidzList', setRaporTahfidzList);
    applyCol('edu_tujuanPembelajaranList', setTujuanPembelajaranList);
    applyCol('edu_kokurikulerList', setKokurikulerList);
    applyCol('edu_nilaiSemesterList', setNilaiSemesterList);
    applyCol('edu_perpustakaanBukuList', setBukuPerpustakaanList);
    applyCol('edu_perpustakaanPeminjamanList', setPeminjamanBukuList);
    applyCol('edu_arsipDokumenList', setArsipDokumenList);
    applyCol('edu_tabMonitoringDevices', setTabDevicesList);
    applyCol('edu_tabAppPolicies', setTabAppPoliciesList);
    applyCol('edu_tabViolationLogs', setTabViolationLogsList);
    applyCol('edu_bukuTamuList', setBukuTamuList);

    const extraStorageCols = [
      'edu_jadwalUjianList',
      'edu_cbtSettings',
      'edu_cbtSesiAktifList',
      'edu_denahRuangList',
      'edu_pengawasUjianList',
      'edu_beritaAcaraUjianList',
      'edu_kisiKisiSoalList',
      'edu_jadwalList',
      'edu_jadwalSettings',
      'edu_modulAjarList',
      'edu_kalenderList',
      'edu_supervisi_list',
      'edu_bkKonselingList',
      'edu_bkJanjiTemuList',
    ];
    extraStorageCols.forEach((colKey) => {
      if (Array.isArray(collections[colKey])) {
        safeSetStorageJson(colKey, collections[colKey]);
      }
    });

    applyCol('pos_products', setProducts);
    applyCol('pos_suppliers', setSuppliers);
    applyCol('pos_customers', setCustomers);
    applyCol('pos_transactions', setTransactions);
    applyCol('pos_stockMovements', setStockMovements);
    if (Array.isArray(collections['pos_settings']) && collections['pos_settings'].length > 0) {
      const loadedPos = collections['pos_settings'][0] as StoreSettings & { id?: string };
      if (loadedPos) {
        const { id: _ignoredId, ...cleanPos } = loadedPos as any;
        safeSetStorageJson('pos_settings', cleanPos);
        setPosSettings(prev => ({ ...prev, ...cleanPos }));
      }
    }

    if (Array.isArray(collections['edu_schoolSettings']) && collections['edu_schoolSettings'].length > 0) {
      const loadedSetting = collections['edu_schoolSettings'][0] as SchoolSettings;
      if (loadedSetting) {
        const nextGuru = Array.isArray(collections['edu_guruList']) ? (collections['edu_guruList'] as Guru[]) : guruList;
        const nextStaf = Array.isArray(collections['edu_stafList']) ? (collections['edu_stafList'] as Staf[]) : stafList;
        const nextSiswa = Array.isArray(collections['edu_siswaList']) ? (collections['edu_siswaList'] as Siswa[]) : siswaList;
        const sanitizedSetting: SchoolSettings = {
          ...loadedSetting,
          adminEmails: sanitizeAdminEmails(loadedSetting.adminEmails, nextGuru, nextStaf, nextSiswa)
        };
        remoteSettingsHashRef.current = canonicalStringify({ id: 'current', ...sanitizedSetting });
        setSchoolSettings(prev => ({ ...prev, ...sanitizedSetting }));
      }
    }
  };

  const handleReconnectSheetsAuth = async () => {
    setReconnectingSheets(true);
    try {
      const res = await googleSignIn();
      if (res?.accessToken) {
        setUserGoogleToken(res.accessToken);
        if (res.user?.email) setUserEmail(res.user.email);
        setNeedsSheetsAuth(false);
        setIsDbLoaded(false);
        setTimeout(() => setIsDbLoaded(true), 50);
      }
    } catch (err) {
      console.warn('Gagal menyambungkan ulang Google Sheets:', err);
    } finally {
      setReconnectingSheets(false);
    }
  };

  const handleLoginSuccess = (email: string, token: string, role: Role, username: string = '') => {
    setUserEmail(email);
    setLoginUsername(username);
    setUserGoogleToken(token);
    setCurrentRole(role);
    setIsLoggedIn(true);
    setMobileSidebarOpen(false);
    // Role-based initial tab routing
    if (role === 'kepsek') {
      setActiveTab('absensi');
      setAbsensiSubTab('perizinan');
    } else if (role === 'guru_bk') {
      setActiveTab('bimbingan_konseling');
    } else if (role === 'guru_quran') {
      setActiveTab('rapor');
      setRaporSubTab('rapor_tahfidz');
      setAbsensiSubTab('perizinan');
      setAdministrasiSubTab('modul_ajar');
    } else if (role === 'guru') {
      setActiveTab('cbt');
      setCbtSubTab('bank_soal');
    } else if (role === 'petugas_absensi') {
      setActiveTab('absensi');
      setAbsensiSubTab('scan_barcode');
    } else if (role === 'staf') {
      setActiveTab('dashboard');
    } else if (role === 'siswa') {
      setActiveTab('cbt');
      setCbtSubTab('simulasi_ujian');
    } else {
      setActiveTab('dashboard');
    }
  };

  // Auto switch tab if current activeTab is not allowed for current role
  useEffect(() => {
    if (currentRole === 'kepsek') {
      if (activeTab !== 'absensi' && activeTab !== 'rapor' && activeTab !== 'supervisi' && activeTab !== 'perpustakaan' && activeTab !== 'arsip_dokumen' && activeTab !== 'monitoring_tab' && activeTab !== 'buku_tamu') {
        setActiveTab('absensi');
      }
      if (activeTab === 'absensi' && absensiSubTab !== 'perizinan') {
        setAbsensiSubTab('perizinan');
      }
    } else if (currentRole === 'guru_bk') {
      if (activeTab !== 'bimbingan_konseling' && activeTab !== 'perpustakaan' && activeTab !== 'arsip_dokumen' && activeTab !== 'monitoring_tab' && activeTab !== 'buku_tamu') {
        setActiveTab('bimbingan_konseling');
      }
    } else if (currentRole === 'guru_quran') {
      if (activeTab !== 'rapor' && activeTab !== 'absensi' && activeTab !== 'administrasi' && activeTab !== 'perpustakaan' && activeTab !== 'arsip_dokumen' && activeTab !== 'buku_tamu') {
        setActiveTab('rapor');
      }
      if (raporSubTab !== 'rapor_tahfidz') {
        setRaporSubTab('rapor_tahfidz');
      }
      if (absensiSubTab !== 'perizinan') {
        setAbsensiSubTab('perizinan');
      }
      if (
        administrasiSubTab === 'jadwal' ||
        administrasiSubTab === 'kalender' ||
        (administrasiSubTab as string) === 'rekap_jurnal'
      ) {
        setAdministrasiSubTab('modul_ajar');
      }
    } else if (currentRole === 'guru') {
      if (activeTab !== 'absensi' && activeTab !== 'administrasi' && activeTab !== 'cbt' && activeTab !== 'rapor' && activeTab !== 'perpustakaan' && activeTab !== 'arsip_dokumen' && activeTab !== 'monitoring_tab' && activeTab !== 'buku_tamu') {
        setActiveTab('cbt');
      }
      if (absensiSubTab === 'scan_barcode') {
        setAbsensiSubTab('perizinan');
      }
      if (cbtSubTab === 'pengaturan_cbt' || cbtSubTab === 'jadwal_kartu' || cbtSubTab === 'denah_ruang' || cbtSubTab === 'simulasi_ujian' || cbtSubTab === 'monitoring_ujian') {
        setCbtSubTab('bank_soal');
      }
      if (raporSubTab === 'pengaturan_rapor') {
        setRaporSubTab('cetak_rapor');
      }
    } else if (currentRole === 'petugas_absensi') {
      if (activeTab !== 'absensi' && activeTab !== 'buku_tamu') {
        setActiveTab('absensi');
      }
    } else if (currentRole === 'staf') {
      if (activeTab !== 'dashboard' && activeTab !== 'keuangan' && activeTab !== 'perpustakaan' && activeTab !== 'arsip_dokumen' && activeTab !== 'monitoring_tab' && activeTab !== 'buku_tamu') {
        setActiveTab('dashboard');
      }
    } else if (currentRole === 'siswa') {
      if (activeTab !== 'cbt' && activeTab !== 'rapor' && activeTab !== 'perpustakaan' && activeTab !== 'monitoring_tab') {
        setActiveTab('cbt');
      }
      if (
        cbtSubTab === 'bank_soal' ||
        cbtSubTab === 'kisi_kisi' ||
        cbtSubTab === 'daftar_peserta' ||
        cbtSubTab === 'ai_generator' ||
        cbtSubTab === 'daftar_pengawas' ||
        cbtSubTab === 'berita_acara'
      ) {
        setCbtSubTab('simulasi_ujian');
      }
    }
  }, [currentRole, userEmail, activeTab, cbtSubTab, absensiSubTab, administrasiSubTab, raporSubTab]);

  const studentLoginStartedAtRef = useRef<string>('');
  const activeStandbySessionIdRef = useRef<string>('');

  // Publish & maintain live CBT presence as soon as a student logs in
  useEffect(() => {
    if (!isLoggedIn || currentRole !== 'siswa') {
      if (activeStandbySessionIdRef.current) {
        const prevId = activeStandbySessionIdRef.current;
        activeStandbySessionIdRef.current = '';
        studentLoginStartedAtRef.current = '';
        void deleteCbtLiveSessionRecord(prevId);
      }
      return;
    }

    const activeStudent = resolveActiveSiswaAccount(siswaList, userEmail, loginUsername);
    if (!activeStudent?.id) return;

    const standbyId = buildLoginStandbySessionId(activeStudent.id);
    if (activeStandbySessionIdRef.current && activeStandbySessionIdRef.current !== standbyId) {
      void deleteCbtLiveSessionRecord(activeStandbySessionIdRef.current);
    }
    activeStandbySessionIdRef.current = standbyId;
    if (!studentLoginStartedAtRef.current) {
      studentLoginStartedAtRef.current = new Date().toISOString();
    }

    let lastPrimaryWriteAt = 0;

    const syncLoginPresence = (forceCloudSync: boolean) => {
      try {
        if (sessionStorage.getItem('edu_cbt_active_exam_siswa') === activeStudent.id) {
          return;
        }
      } catch {
        // ignore sessionStorage errors
      }

      const existing = readLocalCbtSesiList().find(item => item.id === standbyId);
      const nowIso = new Date().toISOString();
      const nowMs = Date.now();
      const writePrimaryDb = forceCloudSync || nowMs - lastPrimaryWriteAt >= 35_000;
      if (writePrimaryDb) {
        lastPrimaryWriteAt = nowMs;
      }

      const payload: CbtSesiAktif = {
        id: standbyId,
        ujianId: existing?.ujianId || 'lobby_login',
        judulUjian: existing?.judulUjian || 'Login Portal CBT (Belum Mulai Soal)',
        mataPelajaran: existing?.mataPelajaran || 'Siap Ujian',
        siswaId: activeStudent.id,
        siswaNama: activeStudent.nama,
        nis: activeStudent.nis || activeStudent.nisn || '-',
        kelas: activeStudent.kelas || activeStudent.rombel || '-',
        ruang: resolveStudentRuangFromStorage(activeStudent.id, activeStudent.nama),
        status: 'Login / Siap Ujian',
        soalAktifNo: 0,
        totalSoal: existing?.totalSoal || 0,
        terjawabCount: 0,
        raguCount: 0,
        pelanggaranCount: 0,
        logKecurangan: [],
        sisaDetik: existing?.sisaDetik || 0,
        durasiMenit: existing?.durasiMenit || 0,
        waktuMulai: studentLoginStartedAtRef.current,
        lastHeartbeat: nowIso,
        updatedAt: nowIso
      };

      void publishCbtLiveSessionRecord(payload, { forceCloudSync, writePrimaryDb });
    };

    syncLoginPresence(true);
    const heartbeatTimer = setInterval(() => {
      syncLoginPresence(false);
    }, 25_000);

    return () => {
      clearInterval(heartbeatTimer);
    };
  }, [isLoggedIn, currentRole, userEmail, loginUsername, siswaList]);

  const handleLogout = async () => {
    if (currentRole === 'siswa') {
      const activeStudent = resolveActiveSiswaAccount(siswaList, userEmail, loginUsername);
      const standbyId = activeStandbySessionIdRef.current || (activeStudent?.id ? buildLoginStandbySessionId(activeStudent.id) : '');
      activeStandbySessionIdRef.current = '';
      studentLoginStartedAtRef.current = '';
      try {
        sessionStorage.removeItem('edu_cbt_active_exam_siswa');
      } catch {
        // ignore
      }
      if (standbyId) {
        void deleteCbtLiveSessionRecord(standbyId);
      }
    }
    try {
      await googleSignOut();
    } catch (e) {
      console.error('Logout error:', e);
    }
    setUserEmail('');
    setLoginUsername('');
    setUserGoogleToken('');
    setIsLoggedIn(false);
    setMobileSidebarOpen(false);
    setCurrentRole('admin');
    localStorage.removeItem('edu_isLoggedIn');
    localStorage.removeItem('edu_currentRole');
    localStorage.removeItem('edu_userEmail');
    localStorage.removeItem('edu_loginUsername');
  };

  // If public slip link is accessed, render PublicSlipGajiView directly
  if (publicSlipId) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#0b0f19] text-slate-300 flex items-center justify-center text-sm">Memuat slip gaji...</div>}>
        <PublicSlipGajiView
          slipId={publicSlipId}
          schoolSettings={schoolSettings}
          gajiList={gajiList}
          stafList={stafList}
          guruList={guruList}
          onBackToApp={() => {
            setPublicSlipId(null);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('slip');
              url.searchParams.delete('view');
              url.searchParams.delete('id');
              window.history.pushState({}, '', url.pathname);
            } catch {}
          }}
        />
      </Suspense>
    );
  }

  // If public guestbook link is accessed, render PublicBukuTamuView without login
  if (isPublicBukuTamu) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#050b18] text-slate-300 flex items-center justify-center text-sm">Memuat Buku Tamu Digital...</div>}>
        <PublicBukuTamuView
          schoolSettings={schoolSettings}
          guruList={guruList}
          stafList={stafList}
          initialTamuList={bukuTamuList}
          onSavedTamu={(item) => {
            setBukuTamuList((prev) => {
              const idx = prev.findIndex((x) => x.id === item.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = item;
                return next;
              }
              return [item, ...prev];
            });
          }}
          onSyncRemoteData={({ settings, guru, staf, tamu }) => {
            if (settings) setSchoolSettings((prev) => ({ ...prev, ...settings }));
            if (guru && guru.length > 0) setGuruList(guru);
            if (staf && staf.length > 0) setStafList(staf);
            if (tamu && tamu.length > 0) setBukuTamuList(tamu);
          }}
          onBackToLogin={() => {
            setIsPublicBukuTamu(false);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('buku-tamu');
              url.searchParams.delete('buku_tamu');
              url.searchParams.delete('bukutamu');
              if (url.searchParams.get('view') === 'buku-tamu' || url.searchParams.get('view') === 'buku_tamu') {
                url.searchParams.delete('view');
              }
              if (url.searchParams.get('page') === 'buku-tamu' || url.searchParams.get('page') === 'buku_tamu') {
                url.searchParams.delete('page');
              }
              const nextPath =
                url.pathname.toLowerCase() === '/buku-tamu' || url.pathname.toLowerCase() === '/bukutamu'
                  ? '/'
                  : url.pathname;
              window.history.pushState({}, '', `${nextPath}${url.search}`);
            } catch {
              // ignore
            }
          }}
        />
      </Suspense>
    );
  }

  // If not logged in, render Dashboard Login
  if (!isLoggedIn) {
    return (
      <LoginView
        onLoginSuccess={handleLoginSuccess}
        onOpenPublicSlip={(id) => setPublicSlipId(id || 'portal')}
        onOpenPublicBukuTamu={() => {
          setIsPublicBukuTamu(true);
          try {
            const url = new URL(window.location.href);
            url.searchParams.set('buku-tamu', '1');
            window.history.pushState({}, '', `${url.pathname}${url.search}`);
          } catch {
            // ignore
          }
        }}
        schoolSettings={schoolSettings}
        guruList={guruList}
        stafList={stafList}
        siswaList={siswaList}
        onSyncAccountLists={({ guru, staf, siswa, settings }) => {
          if (guru && guru.length > 0) setGuruList(guru);
          if (staf && staf.length > 0) setStafList(staf);
          if (siswa && siswa.length > 0) setSiswaList(siswa);
          if (settings) {
            setSchoolSettings(prev => ({
              ...prev,
              ...settings,
              adminEmails: sanitizeAdminEmails(
                settings.adminEmails,
                guru && guru.length > 0 ? guru : guruList,
                staf && staf.length > 0 ? staf : stafList,
                siswa && siswa.length > 0 ? siswa : siswaList
              )
            }));
          }
        }}
      />
    );
  }

  const effectiveTheme: 'dark' | 'light' =
    currentRole === 'siswa' || (activeTab === 'cbt' && cbtSubTab === 'simulasi_ujian')
      ? 'dark'
      : theme;

  const showNavigationSidebar = !(activeTab === 'cbt' && cbtSubTab === 'simulasi_ujian' && currentRole === 'siswa');

  const homeTabForRole: TabType =
    currentRole === 'kepsek'
      ? 'absensi'
      : currentRole === 'guru_bk'
      ? 'bimbingan_konseling'
      : currentRole === 'guru_quran'
      ? 'rapor'
      : currentRole === 'guru'
      ? 'cbt'
      : currentRole === 'petugas_absensi'
      ? 'absensi'
      : currentRole === 'siswa'
      ? 'cbt'
      : 'dashboard';

  const mobileTabLabels: Record<TabType, string> = {
    dashboard: 'Dashboard Overview',
    database: 'Database Sekolah',
    absensi: 'Absensi Terpadu',
    cbt: 'CBT Ujian & Soal',
    administrasi: 'Administrasi Guru',
    rapor: 'Rapor Sekolah',
    keuangan: 'Keuangan & Sheets',
    kasir: 'Kasir Toko (POS)',
    supervisi: 'Supervisi Guru',
    bimbingan_konseling: 'Bimbingan Konseling',
    perpustakaan: 'Perpustakaan Digital',
    arsip_dokumen: 'Arsip Dokumen Digital',
    monitoring_tab: 'Monitoring Tab Siswa',
    buku_tamu: 'Buku Tamu Digital',
    pengaturan: 'Pengaturan Sekolah'
  };

  const showMobileBack = showNavigationSidebar && activeTab !== homeTabForRole;

  return (
    <div className={`h-[100dvh] overflow-hidden md:h-auto md:min-h-screen md:overflow-visible print:h-auto print:overflow-visible isolate ${effectiveTheme === 'light' ? 'bg-slate-50 text-slate-900' : 'dark-glossy-theme bg-gradient-to-br from-[#040916] via-[#071329] to-[#030711] text-slate-100'} font-sans flex flex-col antialiased selection:bg-sky-500/40 selection:text-white relative md:overflow-x-clip transition-colors`}>
      
      {/* Luminous Ambient Refraction Backdrop so Glossy Glass Panels Reflect Light */}
      {effectiveTheme === 'dark' && (
        <div className="pointer-events-none fixed inset-0 -z-20 overflow-hidden print:hidden" aria-hidden="true">
          <div className="animate-glossy-orb absolute -top-24 left-[8%] w-[520px] h-[520px] rounded-full app-accent-orb blur-[125px]" />
          <div className="animate-glossy-orb-reverse absolute top-[22%] right-[6%] w-[480px] h-[440px] rounded-full bg-gradient-to-bl from-emerald-400/22 via-teal-500/15 to-transparent blur-[130px]" />
          <div className="animate-glossy-orb absolute -bottom-28 left-[32%] w-[560px] h-[380px] rounded-full bg-gradient-to-tr from-indigo-500/20 via-cyan-400/15 to-transparent blur-[130px]" />
          <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[920px] h-[260px] rounded-full bg-gradient-to-b from-white/[0.09] via-sky-200/[0.05] to-transparent blur-[90px]" />
          <div className="absolute inset-0 opacity-[0.045] bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.85)_1px,transparent_0)] [background-size:28px_28px]" />
        </div>
      )}

      {/* Navbar Header */}
      <div className="shrink-0 relative z-40">
        <Suspense fallback={<div className="h-12 sm:h-16 border-b border-white/10 bg-slate-950/60" />}>
          <Header
            currentRole={currentRole}
            setCurrentRole={setCurrentRole}
            userGoogleToken={userGoogleToken}
            setUserGoogleToken={setUserGoogleToken}
            userEmail={userEmail}
            setUserEmail={setUserEmail}
            schoolSettings={schoolSettings}
            onLogout={handleLogout}
            theme={effectiveTheme}
            setTheme={setTheme}
            firebaseSyncStatus={firebaseSyncStatus}
            colorTheme={colorTheme}
            setColorTheme={setColorTheme}
            onToggleMobileMenu={showNavigationSidebar ? () => setMobileSidebarOpen(prev => !prev) : undefined}
            isMobileMenuOpen={mobileSidebarOpen}
            mobileTitle={showMobileBack ? mobileTabLabels[activeTab] : undefined}
            onMobileBack={showMobileBack ? () => setActiveTab(homeTabForRole) : undefined}
          />
        </Suspense>
      </div>

      {/* Scrollable Middle Viewport (Mobile) / Normal Flow (Desktop) */}
      <div
        ref={mobileScrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain mobile-scroll-viewport md:overflow-visible print:overflow-visible flex flex-col"
      >
        {/* Main App Layout */}
        <div className="flex-1 max-w-[1400px] w-full mx-auto flex flex-col md:flex-row my-2.5 sm:my-4 px-2.5 sm:px-6 gap-3 md:gap-6">
        
        {/* Navigation Sidebar */}
        {showNavigationSidebar && (
          <Suspense fallback={<div className="w-64 shrink-0 hidden md:block" />}>
            <Sidebar
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              userGoogleToken={userGoogleToken}
              currentRole={currentRole}
              databaseSubTab={databaseSubTab}
              setDatabaseSubTab={setDatabaseSubTab}
              absensiSubTab={absensiSubTab}
              setAbsensiSubTab={setAbsensiSubTab}
              cbtSubTab={cbtSubTab}
              setCbtSubTab={setCbtSubTab}
              administrasiSubTab={administrasiSubTab}
              setAdministrasiSubTab={setAdministrasiSubTab}
              keuanganSubTab={keuanganSubTab}
              setKeuanganSubTab={setKeuanganSubTab}
              pengaturanSubTab={pengaturanSubTab}
              setPengaturanSubTab={setPengaturanSubTab}
              raporSubTab={raporSubTab}
              setRaporSubTab={setRaporSubTab}
              bimbinganSubTab={bimbinganSubTab}
              setBimbinganSubTab={setBimbinganSubTab}
              perpustakaanSubTab={perpustakaanSubTab}
              setPerpustakaanSubTab={setPerpustakaanSubTab}
              arsipSubTab={arsipSubTab}
              setArsipSubTab={setArsipSubTab}
              monitoringTabSubTab={monitoringTabSubTab}
              setMonitoringTabSubTab={setMonitoringTabSubTab}
              bukuTamuSubTab={bukuTamuSubTab}
              setBukuTamuSubTab={setBukuTamuSubTab}
              siswaCount={siswaList.length}
              guruCount={guruList.length}
              stafCount={stafList.length}
              rombelCount={rombelList.length}
              mapelCount={mapelList.length}
              ekskulCount={ekskulList.length}
              bukuCount={bukuPerpustakaanList.length}
              arsipCount={arsipDokumenList.length}
              bukuTamuActiveCount={bukuTamuList.filter((t) => t.status === 'Sedang Berkunjung').length}
              tabAlertCount={
                tabViolationLogsList.filter((l) => l.status !== 'Selesai').length +
                tabAppPoliciesList.filter((a) => a.statusPermohonan === 'Menunggu Persetujuan').length
              }
              bankSoalCount={
                currentRole === 'guru'
                  ? filterBankSoalForGuru(
                      bankSoalList,
                      findActiveGuruByEmail(guruList, userEmail, currentRole, loginUsername)
                    ).length
                  : bankSoalList.length
              }
              userEmail={userEmail}
              loginUsername={loginUsername}
              guruList={guruList}
              stafList={stafList}
              siswaList={siswaList}
              schoolSettings={schoolSettings}
              theme={effectiveTheme}
              isMobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
          </Suspense>
        )}

        {/* Content View Area */}
        <main className={`flex-1 min-w-0 relative ${effectiveTheme === 'light' ? 'bg-white text-slate-900 border-slate-200 shadow-xl' : 'text-slate-100 border-white/15'} border rounded-2xl p-3 sm:p-6 transition-colors duration-300`}>
          {effectiveTheme === 'dark' && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 rounded-2xl glossy-panel print:hidden"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-8 right-8 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent print:hidden"
              />
            </>
          )}
          {currentRole !== 'siswa' && (needsSheetsAuth || (isSheetsDatabaseConfigured() && !isSheetsDatabaseActive())) && (
            <div className="mb-4 p-4 rounded-xl border border-amber-500/40 bg-amber-950/40 text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-extrabold text-amber-200">
                  Sesi Akses Google Spreadsheet Perlu Dihubungkan
                </p>
                <p className="text-[11px] text-amber-200/80">
                  Database Spreadsheet sedang aktif. Klik tombol masuk Google di samping untuk memuat dan menyimpan perubahan terbaru langsung ke Google Sheets Anda.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <GoogleSignInButton
                  onClick={handleReconnectSheetsAuth}
                  loading={reconnectingSheets}
                  label="Sign in with Google"
                />
                {currentRole === 'admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('pengaturan');
                      setPengaturanSubTab('database_sheets');
                    }}
                    className="px-3 py-2 bg-slate-900/70 hover:bg-slate-800 text-amber-200 border border-amber-500/30 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Pengaturan Sheets
                  </button>
                )}
              </div>
            </div>
          )}

          <Suspense fallback={<div className="py-16 text-center text-sm text-slate-400">Memuat modul...</div>}>
          {activeTab === 'dashboard' && (
            <DashboardView
              siswaList={siswaList}
              guruList={guruList}
              stafList={stafList}
              absensiGuru={absensiGuruList}
              absensiSiswa={absensiHarian}
              tagihanList={tagihanList}
              ujianList={ujianList}
              onNavigateTab={setActiveTab}
              onOpenDatabase={(subTab) => {
                setActiveTab('database');
                setDatabaseSubTab(subTab);
              }}
              userGoogleToken={userGoogleToken}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              colorTheme={colorTheme}
              schoolSettings={schoolSettings}
              onOpenMobileMenu={() => setMobileSidebarOpen(true)}
              onOpenAdministrasi={(subTab) => {
                setActiveTab('administrasi');
                setAdministrasiSubTab(subTab);
              }}
              onOpenKeuangan={(subTab) => {
                setActiveTab('keuangan');
                setKeuanganSubTab(subTab);
              }}
            />
          )}

          {activeTab === 'database' && currentRole !== 'guru' && currentRole !== 'guru_bk' && currentRole !== 'guru_quran' && currentRole !== 'siswa' && (
            <DatabaseView
              rombelList={rombelList}
              setRombelList={setRombelList}
              siswaList={siswaList}
              setSiswaList={setSiswaList}
              guruList={guruList}
              setGuruList={setGuruList}
              stafList={stafList}
              setStafList={setStafList}
              mapelList={mapelList}
              setMapelList={setMapelList}
              ekskulList={ekskulList}
              setEkskulList={setEkskulList}
              subTab={databaseSubTab}
              setSubTab={setDatabaseSubTab}
              userGoogleToken={userGoogleToken}
              userEmail={userEmail}
              absensiHarian={absensiHarian}
              absensiKelasList={absensiKelasList}
              currentRole={currentRole}
            />
          )}

          {activeTab === 'absensi' && (
            <AbsensiView
              siswaList={siswaList}
              guruList={guruList}
              absensiHarian={absensiHarian}
              setAbsensiHarian={setAbsensiHarian}
              absensiKelasList={absensiKelasList}
              setAbsensiKelasList={setAbsensiKelasList}
              absensiGuruList={absensiGuruList}
              setAbsensiGuruList={setAbsensiGuruList}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              userGoogleToken={userGoogleToken}
              rombelList={rombelList}
              mapelList={mapelList}
              stafList={stafList}
              subTab={absensiSubTab}
              setSubTab={setAbsensiSubTab as any}
              schoolSettings={schoolSettings}
              setSchoolSettings={setSchoolSettings}
            />
          )}

          {activeTab === 'cbt' && (
            <CbtView
              bankSoalList={bankSoalList}
              setBankSoalList={setBankSoalList}
              ujianList={ujianList}
              setUjianList={setUjianList}
              hasilUjianList={hasilUjianList}
              setHasilUjianList={setHasilUjianList}
              siswaList={siswaList}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              subTab={cbtSubTab}
              setSubTab={setCbtSubTab}
              schoolSettings={schoolSettings}
              guruList={guruList}
              stafList={stafList}
              rombelList={rombelList}
              mapelList={mapelList}
            />
          )}

          {activeTab === 'administrasi' && (
            <AdministrasiGuruView
              administrasiList={administrasiList}
              setAdministrasiList={setAdministrasiList}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              guruList={guruList}
              mapelList={mapelList}
              rombelList={rombelList}
              siswaList={siswaList}
              absensiKelasList={absensiKelasList}
              setAbsensiKelasList={setAbsensiKelasList}
              subTab={administrasiSubTab}
              setSubTab={setAdministrasiSubTab}
              userGoogleToken={userGoogleToken}
              schoolSettings={schoolSettings}
              setSchoolSettings={setSchoolSettings}
              absensiHarian={absensiHarian}
              stafList={stafList}
            />
          )}

          {activeTab === 'rapor' && (
            <RaporView
              raporList={raporList}
              setRaporList={setRaporList}
              raporTahfidzList={raporTahfidzList}
              setRaporTahfidzList={setRaporTahfidzList}
              tujuanPembelajaranList={tujuanPembelajaranList}
              setTujuanPembelajaranList={setTujuanPembelajaranList}
              kokurikulerList={kokurikulerList}
              setKokurikulerList={setKokurikulerList}
              nilaiSemesterList={nilaiSemesterList}
              setNilaiSemesterList={setNilaiSemesterList}
              siswaList={siswaList}
              rombelList={rombelList}
              mapelList={mapelList}
              ekskulList={ekskulList}
              absensiHarian={absensiHarian}
              hasilUjianList={hasilUjianList}
              guruList={guruList}
              schoolSettings={schoolSettings}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              subTab={raporSubTab}
              setSubTab={setRaporSubTab}
              theme={theme}
            />
          )}

          {activeTab === 'supervisi' && (
            <SupervisiGuruView
              guruList={guruList}
              schoolSettings={schoolSettings}
            />
          )}

          {activeTab === 'bimbingan_konseling' && (
            <BimbinganKonselingView
              siswaList={siswaList}
              rombelList={rombelList}
              guruList={guruList}
              schoolSettings={schoolSettings}
              currentRole={currentRole}
              subTab={bimbinganSubTab}
              setSubTab={setBimbinganSubTab}
            />
          )}
          
          {activeTab === 'keuangan' && (
            <KeuanganView
              setSiswaList={setSiswaList}
              tagihanList={tagihanList}
              setTagihanList={setTagihanList}
              transaksiList={transaksiList}
              setTransaksiList={setTransaksiList}
              userGoogleToken={userGoogleToken}
              siswaList={siswaList}
              rombelList={rombelList}
              subTab={keuanganSubTab}
              setSubTab={setKeuanganSubTab}
              tarifBiayaList={tarifBiayaList}
              setTarifBiayaList={setTarifBiayaList}
              gajiList={gajiList}
              setGajiList={setGajiList}
              guruList={guruList}
              stafList={stafList}
              schoolSettings={schoolSettings}
              setSchoolSettings={setSchoolSettings}
              ekskulList={ekskulList}
              onRefresh={() => {
                setTagihanList(getSavedData('edu_tagihanList', []));
                setTransaksiList(getSavedData('edu_transaksiList', []));
                setTarifBiayaList(getSavedData('edu_tarifBiayaList', INITIAL_TARIF_BIAYA));
                setGajiList(getSavedData('edu_gajiList', []));
              }}
            />
          )}

          {activeTab === 'kasir' && (
            <div className="space-y-6">
              {/* POS Sub-Navigation Header */}
              <div className="glossy-card flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-white/15">
                <div className="flex items-center gap-2.5">
                  <span className="glossy-icon-well p-2 rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-lg shadow-blue-600/30 font-bold border border-sky-200/40">🛒</span>
                  <div>
                    <h2 className="text-base font-black text-white">KASIR TOKO / KOPERASI MINIMARKET</h2>
                    <p className="text-xs text-slate-300/80">Kelola penjualan kasir, stok barang, katalog, dan laporan harian.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 bg-slate-950/65 backdrop-blur-md p-1 rounded-xl border border-white/12 shadow-inner">
                  {[
                    { id: 'kasir', label: 'Kasir POS' },
                    { id: 'transaksi', label: 'Transaksi' },
                    { id: 'produk', label: 'Produk' },
                    { id: 'katalog', label: 'Katalog' },
                    { id: 'stok', label: 'Stok' },
                    { id: 'pelanggan', label: 'Pelanggan' },
                    { id: 'supplier', label: 'Supplier' },
                    { id: 'laporan', label: 'Laporan' },
                    { id: 'pengaturan', label: 'Pengaturan' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setPosTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        posTab === tab.id
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* POS Views */}
              {posTab === 'kasir' && (
                <KasirPOSView
                  products={products}
                  customers={customers}
                  settings={posSettings}
                  onCompleteTransaction={handleCompleteTransaction}
                  currentUser={{ id: 'user-1', name: userEmail || 'Administrator' }}
                  onUpdateStock={handleUpdateStock}
                />
              )}
              {posTab === 'transaksi' && (
                <PosTransaksiView transactions={transactions} settings={posSettings} />
              )}
              {posTab === 'produk' && (
                <PosProdukView
                  products={products}
                  categories={categories}
                  suppliers={suppliers}
                  onAddProduct={(p) => setProducts([p, ...products])}
                  onUpdateProduct={(p) => setProducts(products.map(item => item.id === p.id ? p : item))}
                  onDeleteProduct={(id) => setProducts(products.filter(item => item.id !== id))}
                />
              )}
              {posTab === 'katalog' && (
                <PosKatalogView
                  products={products}
                  categories={categories}
                  onAddToCart={() => setPosTab('kasir')}
                />
              )}
              {posTab === 'stok' && (
                <PosStokView
                  products={products}
                  stockMovements={stockMovements}
                  onUpdateStock={handleUpdateStock}
                />
              )}
              {posTab === 'pelanggan' && (
                <PosPelangganView
                  customers={customers}
                  onAddCustomer={(c) => setCustomers([c, ...customers])}
                />
              )}
              {posTab === 'supplier' && (
                <PosSupplierView
                  suppliers={suppliers}
                  onAddSupplier={(s) => setSuppliers([s, ...suppliers])}
                />
              )}
              {posTab === 'laporan' && (
                <PosLaporanView
                  transactions={transactions}
                  products={products}
                  categories={categories}
                  stockMovements={stockMovements}
                />
              )}
              {posTab === 'pengaturan' && (
                <PosPengaturanView
                  settings={posSettings}
                  onUpdateSettings={setPosSettings}
                  branches={posBranches}
                />
              )}
            </div>
          )}

          {activeTab === 'perpustakaan' && (
            <PerpustakaanView
              bukuList={bukuPerpustakaanList}
              setBukuList={setBukuPerpustakaanList}
              peminjamanList={peminjamanBukuList}
              setPeminjamanList={setPeminjamanBukuList}
              siswaList={siswaList}
              guruList={guruList}
              stafList={stafList}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              schoolSettings={schoolSettings}
              subTab={perpustakaanSubTab}
              setSubTab={setPerpustakaanSubTab}
              theme={effectiveTheme}
            />
          )}

          {activeTab === 'arsip_dokumen' && currentRole !== 'siswa' && currentRole !== 'petugas_absensi' && (
            <ArsipDokumenView
              arsipList={arsipDokumenList}
              setArsipList={setArsipDokumenList}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              userGoogleToken={userGoogleToken}
              setUserGoogleToken={setUserGoogleToken}
              schoolSettings={schoolSettings}
              guruList={guruList}
              stafList={stafList}
              subTab={arsipSubTab}
              setSubTab={setArsipSubTab}
              theme={effectiveTheme}
            />
          )}

          {activeTab === 'monitoring_tab' && currentRole !== 'petugas_absensi' && currentRole !== 'guru_quran' && (
            <MonitoringTabSiswaView
              devices={tabDevicesList}
              setDevices={setTabDevicesList}
              appPolicies={tabAppPoliciesList}
              setAppPolicies={setTabAppPoliciesList}
              violationLogs={tabViolationLogsList}
              setViolationLogs={setTabViolationLogsList}
              policySettings={tabPolicySettings}
              setPolicySettings={setTabPolicySettings}
              siswaList={siswaList}
              guruList={guruList}
              stafList={stafList}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              schoolSettings={schoolSettings}
              subTab={monitoringTabSubTab}
              setSubTab={setMonitoringTabSubTab}
              theme={effectiveTheme}
            />
          )}

          {activeTab === 'buku_tamu' && currentRole !== 'siswa' && (
            <BukuTamuView
              tamuList={bukuTamuList}
              setTamuList={setBukuTamuList}
              currentRole={currentRole}
              userEmail={userEmail}
              loginUsername={loginUsername}
              schoolSettings={schoolSettings}
              guruList={guruList}
              stafList={stafList}
              subTab={bukuTamuSubTab}
              setSubTab={setBukuTamuSubTab}
              theme={effectiveTheme}
            />
          )}

          {activeTab === 'pengaturan' && (
            <PengaturanView
              schoolSettings={schoolSettings}
              setSchoolSettings={setSchoolSettings}
              currentRole={currentRole}
              userGoogleToken={userGoogleToken}
              setUserGoogleToken={setUserGoogleToken}
              userEmail={userEmail}
              setUserEmail={setUserEmail}
              siswaList={siswaList}
              guruList={guruList}
              stafList={stafList}
              rombelList={rombelList}
              mapelList={mapelList}
              absensiHarian={absensiHarian}
              absensiKelasList={absensiKelasList}
              ekskulList={ekskulList}
              absensiGuruList={absensiGuruList}
              bankSoalList={bankSoalList}
              ujianList={ujianList}
              hasilUjianList={hasilUjianList}
              administrasiList={administrasiList}
              tagihanList={tagihanList}
              transaksiList={transaksiList}
              tarifBiayaList={tarifBiayaList}
              gajiList={gajiList}
              raporList={raporList}
              raporTahfidzList={raporTahfidzList}
              tujuanPembelajaranList={tujuanPembelajaranList}
              kokurikulerList={kokurikulerList}
              bukuPerpustakaanList={bukuPerpustakaanList}
              peminjamanBukuList={peminjamanBukuList}
              nilaiSemesterList={nilaiSemesterList}
              onHydrateFromSpreadsheet={handleHydrateFromSpreadsheet}
              activeSubTab={pengaturanSubTab}
              setActiveSubTab={setPengaturanSubTab}
              theme={theme}
              setTheme={setTheme}
              setColorTheme={setColorTheme}
            />
          )}
          </Suspense>
        </main>

        </div>

        {/* Footer */}
        <footer className={`relative z-10 ${effectiveTheme === 'light' ? 'bg-white text-slate-500 border-slate-200' : 'bg-slate-950/55 backdrop-blur-xl text-slate-400 border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'} border-t py-3.5 md:py-4 text-center text-xs uppercase font-medium tracking-wider transition-colors`}>
          <p>© 2026 {schoolSettings.namaAplikasi?.trim() || 'Sisma Pro Integrated'} • {schoolSettings.namaYayasan?.trim() || 'by gie-technologi'}</p>
        </footer>
      </div>

      {/* Mobile Bottom Tab Navigation */}
      {showNavigationSidebar && (
        <MobileBottomNav
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            setMobileSidebarOpen(false);
          }}
          currentRole={currentRole}
          bimbinganSubTab={bimbinganSubTab}
          setDatabaseSubTab={setDatabaseSubTab}
          setAbsensiSubTab={setAbsensiSubTab}
          setCbtSubTab={setCbtSubTab}
          setAdministrasiSubTab={setAdministrasiSubTab}
          setKeuanganSubTab={setKeuanganSubTab}
          setRaporSubTab={setRaporSubTab}
          setBimbinganSubTab={setBimbinganSubTab}
          setPerpustakaanSubTab={setPerpustakaanSubTab}
          onOpenMenu={() => setMobileSidebarOpen(true)}
          isMenuOpen={mobileSidebarOpen}
          theme={effectiveTheme}
        />
      )}

    </div>
  );
}
