import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  CalendarCheck, 
  Laptop, 
  FileText, 
  Wallet,
  Sparkles,
  Settings,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  ChevronDown,
  ChevronRight,
  Layers,
  BookOpen,
  Calendar,
  Play,
  CreditCard,
  Sliders,
  FileSpreadsheet,
  QrCode,
  Image,
  Cloud,
  MessageSquare,
  FileSignature,
  Clock,
  Building,
  Trophy,
  Coins,
  FolderOpen,
  LayoutList,
  Store,
  HeartHandshake,
  ShieldAlert,
  Award,
  Printer,
  LayoutGrid,
  ClipboardList,
  ClipboardCheck,
  Edit3,
  BarChart3,
  Activity,
  Globe,
  Target,
  Database,
  Library,
  KeyRound,
  Palette,
  Archive,
  TabletSmartphone,
  BookUser,
  UserPlus,
  X
} from 'lucide-react';
import { Role, SubTab, AbsensiSubTab, CbtSubTab, KeuanganSubTab, AdministrasiSubTab, PengaturanSubTab, RaporSubTab, PerpustakaanSubTab, ArsipSubTab, MonitoringTabSubTab, BukuTamuSubTab, Guru, Staf, Siswa, SchoolSettings } from '../types/school';
import { resolveActiveAccountDisplay } from '../lib/guruMapelFilter';
import { isLightHexColor } from '../lib/appearancePresets';

export type TabType = 'dashboard' | 'database' | 'absensi' | 'cbt' | 'administrasi' | 'rapor' | 'keuangan' | 'kasir' | 'supervisi' | 'bimbingan_konseling' | 'perpustakaan' | 'arsip_dokumen' | 'monitoring_tab' | 'buku_tamu' | 'pengaturan';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  userGoogleToken: string;
  currentRole?: Role;
  databaseSubTab: SubTab;
  setDatabaseSubTab: (subTab: SubTab) => void;
  absensiSubTab?: AbsensiSubTab;
  setAbsensiSubTab?: (subTab: AbsensiSubTab) => void;
  cbtSubTab?: CbtSubTab;
  setCbtSubTab?: (subTab: CbtSubTab) => void;
  administrasiSubTab?: AdministrasiSubTab;
  setAdministrasiSubTab?: (subTab: AdministrasiSubTab) => void;
  keuanganSubTab?: KeuanganSubTab;
  setKeuanganSubTab?: (subTab: KeuanganSubTab) => void;
  pengaturanSubTab?: PengaturanSubTab;
  setPengaturanSubTab?: (subTab: PengaturanSubTab) => void;
  raporSubTab?: RaporSubTab;
  setRaporSubTab?: (subTab: RaporSubTab) => void;
  bimbinganSubTab?: 'catatan' | 'janji' | 'pelanggaran' | 'karir';
  setBimbinganSubTab?: (subTab: 'catatan' | 'janji' | 'pelanggaran' | 'karir') => void;
  perpustakaanSubTab?: PerpustakaanSubTab;
  setPerpustakaanSubTab?: (subTab: PerpustakaanSubTab) => void;
  arsipSubTab?: ArsipSubTab;
  setArsipSubTab?: (subTab: ArsipSubTab) => void;
  monitoringTabSubTab?: MonitoringTabSubTab;
  setMonitoringTabSubTab?: (subTab: MonitoringTabSubTab) => void;
  bukuTamuSubTab?: BukuTamuSubTab;
  setBukuTamuSubTab?: (subTab: BukuTamuSubTab) => void;
  siswaCount: number;
  guruCount: number;
  stafCount: number;
  rombelCount: number;
  mapelCount: number;
  ekskulCount?: number;
  bankSoalCount?: number;
  bukuCount?: number;
  arsipCount?: number;
  tabAlertCount?: number;
  bukuTamuActiveCount?: number;
  userEmail?: string;
  loginUsername?: string;
  guruList?: Guru[];
  stafList?: Staf[];
  siswaList?: Siswa[];
  schoolSettings?: SchoolSettings;
  theme?: 'dark' | 'light';
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  userGoogleToken,
  currentRole = 'admin',
  databaseSubTab,
  setDatabaseSubTab: rawSetDatabaseSubTab,
  absensiSubTab = 'scan_barcode',
  setAbsensiSubTab: rawSetAbsensiSubTab,
  cbtSubTab = 'bank_soal',
  setCbtSubTab: rawSetCbtSubTab,
  administrasiSubTab = 'perangkat',
  setAdministrasiSubTab: rawSetAdministrasiSubTab,
  keuanganSubTab = 'pembayaran',
  setKeuanganSubTab: rawSetKeuanganSubTab,
  pengaturanSubTab = 'identitas',
  setPengaturanSubTab: rawSetPengaturanSubTab,
  raporSubTab = 'cetak_rapor',
  setRaporSubTab: rawSetRaporSubTab,
  bimbinganSubTab = 'catatan',
  setBimbinganSubTab: rawSetBimbinganSubTab,
  perpustakaanSubTab = 'katalog',
  setPerpustakaanSubTab: rawSetPerpustakaanSubTab,
  arsipSubTab = 'daftar_arsip',
  setArsipSubTab: rawSetArsipSubTab,
  monitoringTabSubTab = 'perangkat',
  setMonitoringTabSubTab: rawSetMonitoringTabSubTab,
  bukuTamuSubTab = 'daftar_tamu',
  setBukuTamuSubTab: rawSetBukuTamuSubTab,
  siswaCount,
  guruCount,
  stafCount,
  rombelCount,
  mapelCount,
  ekskulCount = 0,
  bankSoalCount,
  bukuCount = 0,
  arsipCount = 0,
  tabAlertCount = 0,
  bukuTamuActiveCount = 0,
  userEmail = '',
  loginUsername = '',
  guruList = [],
  stafList = [],
  siswaList = [],
  schoolSettings,
  theme = 'dark',
  isMobileOpen = false,
  onCloseMobile
}) => {
  const [perangkatOpen, setPerangkatOpen] = useState(currentRole === 'guru_quran');
  useEffect(() => {
    if (currentRole === 'guru_quran') {
      setPerangkatOpen(true);
    }
  }, [currentRole]);

  useEffect(() => {
    if (!isMobileOpen || !onCloseMobile) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const setDatabaseSubTab = (subTab: SubTab) => {
    rawSetDatabaseSubTab(subTab);
    onCloseMobile?.();
  };
  const setAbsensiSubTab = rawSetAbsensiSubTab
    ? (subTab: AbsensiSubTab) => {
        rawSetAbsensiSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setCbtSubTab = rawSetCbtSubTab
    ? (subTab: CbtSubTab) => {
        rawSetCbtSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setAdministrasiSubTab = rawSetAdministrasiSubTab
    ? (subTab: AdministrasiSubTab) => {
        rawSetAdministrasiSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setKeuanganSubTab = rawSetKeuanganSubTab
    ? (subTab: KeuanganSubTab) => {
        rawSetKeuanganSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setPengaturanSubTab = rawSetPengaturanSubTab
    ? (subTab: PengaturanSubTab) => {
        rawSetPengaturanSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setRaporSubTab = rawSetRaporSubTab
    ? (subTab: RaporSubTab) => {
        rawSetRaporSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setBimbinganSubTab = rawSetBimbinganSubTab
    ? (subTab: 'catatan' | 'janji' | 'pelanggaran' | 'karir') => {
        rawSetBimbinganSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setPerpustakaanSubTab = rawSetPerpustakaanSubTab
    ? (subTab: PerpustakaanSubTab) => {
        rawSetPerpustakaanSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setArsipSubTab = rawSetArsipSubTab
    ? (subTab: ArsipSubTab) => {
        rawSetArsipSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setMonitoringTabSubTab = rawSetMonitoringTabSubTab
    ? (subTab: MonitoringTabSubTab) => {
        rawSetMonitoringTabSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const setBukuTamuSubTab = rawSetBukuTamuSubTab
    ? (subTab: BukuTamuSubTab) => {
        rawSetBukuTamuSubTab(subTab);
        onCloseMobile?.();
      }
    : undefined;
  const activeAccount = resolveActiveAccountDisplay({
    currentRole,
    userEmail,
    loginUsername,
    guruList,
    stafList,
    siswaList,
    schoolSettings
  });

  const allMenuItems: { id: TabType; label: string; icon: React.ReactNode; badge?: string; desc: string }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard Overview',
      icon: <LayoutDashboard className="w-5 h-5" />,
      desc: 'Ringkasan Statistik'
    },
    {
      id: 'database',
      label: 'Database Sekolah',
      icon: <Users className="w-5 h-5" />,
      desc: 'Siswa, Guru, Staf, Kelas, Mapel & Ekskul'
    },
    {
      id: 'absensi',
      label: currentRole === 'guru_quran' ? 'Pengajuan Izin' : currentRole === 'guru' ? 'Absensi Kelas & Mapel' : 'Absensi Terpadu',
      icon: <CalendarCheck className="w-5 h-5" />,
      desc: currentRole === 'guru_quran' ? 'Izin & Cuti Guru' : currentRole === 'guru' ? 'Presensi Siswa Per Kelas' : 'Harian, Mapel & Guru'
    },
    {
      id: 'cbt',
      label: 'CBT Ujian & Soal',
      icon: <Laptop className="w-5 h-5" />,
      badge: 'Bank Soal',
      desc: 'PG, Isian, Esai'
    },
    {
      id: 'administrasi',
      label: 'Administrasi Guru',
      icon: <FileText className="w-5 h-5" />,
      badge: 'Modul Ajar',
      desc: currentRole === 'guru_quran' ? 'Perangkat & Jurnal Guru' : 'Modul Ajar, Jadwal, Kalender'
    },
    {
      id: 'rapor',
      label: currentRole === 'guru_quran' ? 'Rapor Tahfidz' : 'Rapor Sekolah',
      icon: <Printer className="w-5 h-5" />,
      badge: currentRole === 'guru_quran' ? "Al-Qur'an" : 'E-Rapor',
      desc: currentRole === 'guru_quran' ? 'Penilaian & Cetak Hafalan' : currentRole === 'siswa' ? 'Rapor Akademik Saya' : 'Cetak, Leger & Nilai'
    },
    {
      id: 'supervisi',
      label: 'Supervisi Guru (PKG)',
      icon: <ShieldCheck className="w-5 h-5" />,
      badge: 'Observasi',
      desc: 'Penilaian Kinerja & Kelas'
    },
    {
      id: 'bimbingan_konseling',
      label: 'Bimbingan Konseling (BK)',
      icon: <HeartHandshake className="w-5 h-5" />,
      badge: 'Konseling',
      desc: 'Sesi, Janji & Pelanggaran'
    },
    {
      id: 'keuangan',
      label: 'Keuangan & Sheets',
      icon: <Wallet className="w-5 h-5" />,
      badge: userGoogleToken ? 'Drive Ready' : 'Sheets',
      desc: 'SPP, UKT & Drive'
    },
    {
      id: 'kasir',
      label: 'Kasir Toko (POS)',
      icon: <Store className="w-5 h-5" />,
      badge: 'Minimarket',
      desc: 'Penjualan & Stok Kasir'
    },
    {
      id: 'perpustakaan',
      label: 'Perpustakaan Digital',
      icon: <Library className="w-5 h-5" />,
      badge: bukuCount > 0 ? `${bukuCount} Buku` : 'E-Library',
      desc: 'Katalog, E-Book & Pinjaman'
    },
    {
      id: 'arsip_dokumen',
      label: 'Arsip Dokumen',
      icon: <Archive className="w-5 h-5" />,
      badge: arsipCount > 0 ? `${arsipCount} Dok` : 'Digital',
      desc: 'Surat, SK & Berkas Digital'
    },
    {
      id: 'monitoring_tab',
      label: currentRole === 'siswa' ? 'Tab & belajar.id Saya' : 'Monitoring Tab Siswa',
      icon: <TabletSmartphone className="w-5 h-5" />,
      badge: tabAlertCount > 0 ? `${tabAlertCount} Alert` : 'belajar.id',
      desc: currentRole === 'siswa' ? 'Check-in & Daftar Aplikasi' : 'Akun, Whitelist App & MDM'
    },
    {
      id: 'buku_tamu',
      label: 'Buku Tamu Digital',
      icon: <BookUser className="w-5 h-5" />,
      badge: bukuTamuActiveCount > 0 ? `${bukuTamuActiveCount} Aktif` : 'Resepsionis',
      desc: 'Check-in, TTD & Rekap PDF'
    },
    {
      id: 'pengaturan',
      label: 'Pengaturan Sekolah',
      icon: <Settings className="w-5 h-5" />,
      desc: 'Identitas, Tampilan & Sync'
    },
  ];

  // Filter menu items based on role
  const menuItems = allMenuItems.filter((item) => {
    if (currentRole === 'kepsek') {
      return item.id === 'absensi' || item.id === 'rapor' || item.id === 'supervisi' || item.id === 'perpustakaan' || item.id === 'arsip_dokumen' || item.id === 'monitoring_tab' || item.id === 'buku_tamu';
    }
    if (currentRole === 'guru') {
      return item.id === 'absensi' || item.id === 'administrasi' || item.id === 'cbt' || item.id === 'rapor' || item.id === 'perpustakaan' || item.id === 'arsip_dokumen' || item.id === 'monitoring_tab' || item.id === 'buku_tamu';
    }
    if (currentRole === 'guru_bk') {
      return item.id === 'bimbingan_konseling' || item.id === 'perpustakaan' || item.id === 'arsip_dokumen' || item.id === 'monitoring_tab' || item.id === 'buku_tamu';
    }
    if (currentRole === 'guru_quran') {
      return item.id === 'rapor' || item.id === 'absensi' || item.id === 'administrasi' || item.id === 'perpustakaan' || item.id === 'arsip_dokumen' || item.id === 'buku_tamu';
    }
    if (currentRole === 'petugas_absensi') {
      return item.id === 'absensi' || item.id === 'buku_tamu';
    }
    if (currentRole === 'staf') {
      return item.id === 'dashboard' || item.id === 'database' || item.id === 'keuangan' || item.id === 'perpustakaan' || item.id === 'arsip_dokumen' || item.id === 'monitoring_tab' || item.id === 'buku_tamu';
    }
    if (currentRole === 'siswa') {
      return item.id === 'cbt' || item.id === 'rapor' || item.id === 'perpustakaan' || item.id === 'monitoring_tab';
    }
    // Admin gets all
    return true;
  });

  const isSidebarLight = schoolSettings?.warnaSidebar
    ? isLightHexColor(schoolSettings.warnaSidebar)
    : theme === 'light';

  return (
    <div
      className={
        isMobileOpen
          ? 'fixed inset-0 z-50 flex md:static md:inset-auto md:z-auto md:block print:hidden'
          : 'hidden md:block print:hidden'
      }
    >
      {isMobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm md:hidden"
        />
      )}
      <aside className={`relative z-10 w-[85vw] max-w-[300px] h-full md:h-auto md:w-64 app-sidebar-surface ${isSidebarLight ? 'sidebar-light text-slate-800 shadow-xl' : 'text-slate-200'} border flex-shrink-0 rounded-r-2xl md:rounded-2xl p-4 overflow-y-auto md:overflow-hidden transition-all duration-300 animate-in fade-in slide-in-from-left duration-300`}>
        {!isSidebarLight && (
          <>
            <div aria-hidden="true" className="pointer-events-none absolute -top-20 -left-10 -right-10 h-40 rounded-[100%] bg-gradient-to-b from-white/[0.09] via-white/[0.02] to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute top-0 left-5 right-5 h-[1px] bg-gradient-to-r from-transparent via-white/55 to-transparent" />
          </>
        )}
        <div className="space-y-3 relative z-10">
          {/* Mobile Drawer Header */}
          <div className={`flex items-center justify-between gap-2 pb-2.5 border-b md:hidden ${isSidebarLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Navigasi Aplikasi</div>
              <div className={`text-xs font-extrabold truncate ${isSidebarLight ? 'text-slate-900' : 'text-white'}`}>
                {schoolSettings?.namaAplikasi?.trim() || 'Menu Utama'}
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                isSidebarLight
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                  : 'bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 border-white/15'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        {/* Active Role Indicator Box */}
        <div className={`glossy-subcard p-3 rounded-xl border flex items-center justify-between ${
          currentRole === 'kepsek' ? 'bg-indigo-950/55 border-indigo-400/35 text-indigo-200' :
          currentRole === 'guru_bk' ? 'bg-teal-950/55 border-teal-400/35 text-teal-200' :
          currentRole === 'guru_quran' ? 'bg-emerald-950/55 border-emerald-400/35 text-emerald-200' :
          currentRole === 'guru' ? 'bg-purple-950/45 border-purple-400/35 text-purple-200' :
          currentRole === 'petugas_absensi' ? 'bg-cyan-950/45 border-cyan-400/35 text-cyan-200' :
          currentRole === 'admin' ? 'bg-blue-950/50 border-sky-400/35 text-sky-200' :
          currentRole === 'staf' ? 'bg-amber-950/45 border-amber-400/35 text-amber-200' :
          'bg-emerald-950/45 border-emerald-400/35 text-emerald-200'
        }`}>
          <div className="flex items-start gap-2.5 min-w-0 w-full">
            <div className="mt-0.5 shrink-0">
              {currentRole === 'kepsek' && <Building className="w-4 h-4 text-indigo-400" />}
              {currentRole === 'guru_bk' && <HeartHandshake className="w-4 h-4 text-teal-400" />}
              {currentRole === 'guru_quran' && <BookOpen className="w-4 h-4 text-emerald-400" />}
              {currentRole === 'guru' && <GraduationCap className="w-4 h-4 text-purple-400" />}
              {currentRole === 'petugas_absensi' && <CalendarCheck className="w-4 h-4 text-cyan-400" />}
              {currentRole === 'admin' && <ShieldCheck className="w-4 h-4 text-blue-400" />}
              {currentRole === 'staf' && <UserCheck className="w-4 h-4 text-amber-400" />}
              {currentRole === 'siswa' && <Users className="w-4 h-4 text-emerald-400" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase font-bold text-slate-400 leading-tight">Akses Peran</div>
              <div className="text-xs font-black uppercase tracking-wide leading-snug">
                {currentRole === 'kepsek' ? 'Kepala Sekolah' : currentRole === 'guru_bk' ? 'Guru Bimbingan Konseling' : currentRole === 'guru_quran' ? "Guru Al-Qur'an" : currentRole === 'guru' ? 'Guru / Pendidik' : currentRole === 'petugas_absensi' ? 'Petugas Absensi' : currentRole === 'staf' ? 'Staf / Tata Usaha' : currentRole === 'siswa' ? 'Siswa / Wali' : 'Administrator'}
              </div>
              {activeAccount.displayName && (
                <div className={`mt-1.5 pt-1.5 border-t ${isSidebarLight ? 'border-slate-200' : 'border-white/10'}`}>
                  <div
                    className={`text-xs font-bold leading-snug break-words ${
                      isSidebarLight ? 'text-slate-800' : 'text-white'
                    }`}
                    title={activeAccount.displayName}
                  >
                    {activeAccount.displayName}
                  </div>
                  {activeAccount.username && (
                    <div
                      className={`text-[10px] font-mono truncate mt-0.5 ${
                        isSidebarLight ? 'text-slate-500' : 'text-slate-300/80'
                      }`}
                    >
                      @{activeAccount.username}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="text-[10px] font-bold tracking-widest text-slate-500 uppercase px-1 pt-1">
          Menu Akses Fitur ({menuItems.length})
        </div>
        
        <div className="space-y-1.5">
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;
            
            if (item.id === 'database') {
              if (currentRole === 'guru' || currentRole === 'guru_bk' || currentRole === 'guru_quran' || currentRole === 'siswa') {
                return null;
              }
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('database');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown nested items */}
                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      <button
                        onClick={() => {
                          setActiveTab('database');
                          setDatabaseSubTab('siswa');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          databaseSubTab === 'siswa'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>Data Siswa</span>
                        </div>
                        <span className="text-[9px] bg-slate-800/80 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          {siswaCount}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('database');
                          setDatabaseSubTab('guru');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          databaseSubTab === 'guru'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Data Guru</span>
                        </div>
                        <span className="text-[9px] bg-slate-800/80 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          {guruCount}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('database');
                          setDatabaseSubTab('staf');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          databaseSubTab === 'staf'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5" />
                          <span>Data Staf</span>
                        </div>
                        <span className="text-[9px] bg-slate-800/80 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          {stafCount}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('database');
                          setDatabaseSubTab('rombel');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          databaseSubTab === 'rombel'
                            ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5" />
                          <span>Data Kelas</span>
                        </div>
                        <span className="text-[9px] bg-slate-800/80 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          {rombelCount}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('database');
                          setDatabaseSubTab('mapel');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          databaseSubTab === 'mapel'
                            ? 'bg-amber-600/10 text-amber-400 border border-amber-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Mata Pelajaran</span>
                        </div>
                        <span className="text-[9px] bg-slate-800/80 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          {mapelCount}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('database');
                          setDatabaseSubTab('ekskul');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          databaseSubTab === 'ekskul'
                            ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Trophy className="w-3.5 h-3.5" />
                          <span>Ekstrakurikuler</span>
                        </div>
                        <span className="text-[9px] bg-slate-800/80 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                          {ekskulCount}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'absensi') {
              if (currentRole === 'kepsek') {
                const isKepsekActive = activeTab === 'absensi' && absensiSubTab === 'perizinan';
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab('absensi');
                      if (rawSetAbsensiSubTab) rawSetAbsensiSubTab('perizinan');
                      onCloseMobile?.();
                    }}
                    className={`w-full text-left px-3.5 py-3 rounded-xl transition-all flex items-center justify-between group cursor-pointer ${
                      isKepsekActive
                        ? `app-sidebar-active-item ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'} font-bold border`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] hover:text-slate-900 text-slate-600' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isKepsekActive ? (isSidebarLight ? 'app-accent-text-solid' : 'app-accent-text') : 'text-slate-500 group-hover:text-slate-300'}`}>
                        <FileSignature className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">Persetujuan Izin</div>
                        <div className={`text-[10px] mt-1 ${isKepsekActive ? (isSidebarLight ? 'text-slate-600' : 'text-slate-300') : 'text-slate-500'}`}>
                          Izin Siswa & Guru
                        </div>
                      </div>
                    </div>

                    <span className="text-[9px] bg-orange-500/20 text-orange-300 border border-orange-500/30 px-1.5 py-0.5 rounded font-bold">
                      Kepsek
                    </span>
                  </button>
                );
              }

              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('absensi');
                      if (currentRole === 'guru_quran' && rawSetAbsensiSubTab) {
                        rawSetAbsensiSubTab('perizinan');
                      }
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown nested items for Absensi */}
                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      {/* 1. Scan Barcode / QR (Admin or Petugas Absensi) */}
                      {(currentRole === 'admin' || currentRole === 'petugas_absensi') && (
                        <button
                          onClick={() => {
                            setActiveTab('absensi');
                            if (setAbsensiSubTab) setAbsensiSubTab('scan_barcode');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            absensiSubTab === 'scan_barcode'
                              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <QrCode className="w-3.5 h-3.5 text-blue-400" />
                            <span>Scan Barcode / QR</span>
                          </div>
                          <span className="text-[9px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-1 py-0.5 rounded font-bold">
                            Kamera
                          </span>
                        </button>
                      )}



                      {/* Rekap Absensi Terpadu */}
                      {currentRole !== 'guru' && currentRole !== 'guru_quran' && currentRole !== 'petugas_absensi' && (
                        <button
                          onClick={() => {
                            setActiveTab('absensi');
                            if (setAbsensiSubTab) setAbsensiSubTab('rekap_absensi');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            absensiSubTab === 'rekap_absensi'
                              ? 'bg-amber-600/10 text-amber-400 border border-amber-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
                            <span>Rekap Absensi (Siswa & Guru)</span>
                          </div>
                          <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 py-0.5 rounded font-bold">
                            Rekap
                          </span>
                        </button>
                      )}

                      
                      {/* Perizinan / Persetujuan Kepala Sekolah */}
                      {currentRole !== 'petugas_absensi' && currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('absensi');
                            if (setAbsensiSubTab) setAbsensiSubTab('perizinan');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            absensiSubTab === 'perizinan'
                              ? 'bg-orange-600/10 text-orange-400 border border-orange-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <FileSignature className="w-3.5 h-3.5 text-orange-400" />
                            <span>
                              {currentRole === 'admin'
                                ? 'Persetujuan Izin Siswa & Guru'
                                : 'Pengajuan Izin & Cuti'}
                            </span>
                          </div>
                          {currentRole === 'admin' && (
                            <span className="text-[9px] bg-orange-500/20 text-orange-300 border border-orange-500/30 px-1 py-0.5 rounded font-bold">
                              Admin
                            </span>
                          )}
                        </button>
                      )}

                      {/* 5. Redaksi Notifikasi WA */}
                      {currentRole !== 'guru' && currentRole !== 'guru_quran' && currentRole !== 'petugas_absensi' && (
                        <button
                          onClick={() => {
                            setActiveTab('absensi');
                            if (setAbsensiSubTab) setAbsensiSubTab('redaksi');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            absensiSubTab === 'redaksi'
                              ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Redaksi Notifikasi WA</span>
                          </div>
                          <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1 py-0.5 rounded font-bold">
                            Baru
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'cbt') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('cbt');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown nested items for CBT */}
                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      {/* 1. Bank Soal */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('bank_soal');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'bank_soal'
                              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                            <span>Bank Soal Ujian</span>
                          </div>
                          {bankSoalCount !== undefined && (
                            <span className="text-[9px] bg-slate-800/80 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                              {bankSoalCount}
                            </span>
                          )}
                        </button>
                      )}

                      {/* 1b. Kisi-Kisi Soal */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('kisi_kisi');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'kisi_kisi'
                              ? 'bg-teal-600/15 text-teal-300 border border-teal-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <ClipboardList className="w-3.5 h-3.5 text-teal-400" />
                            <span>Kisi-Kisi Soal</span>
                          </div>
                        </button>
                      )}

                      {/* 2. Jadwal & Kartu Ujian */}
                      {currentRole !== 'guru' && currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('jadwal_kartu');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'jadwal_kartu'
                              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Jadwal & Kartu Ujian</span>
                          </div>
                        </button>
                      )}

                      {/* 2b. Denah Ruang Ujian */}
                      {currentRole !== 'guru' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('denah_ruang');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'denah_ruang'
                              ? 'bg-sky-600/15 text-sky-300 border border-sky-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <LayoutGrid className="w-3.5 h-3.5 text-sky-400" />
                            <span>Denah Ruang Ujian</span>
                          </div>
                        </button>
                      )}

                      {/* 2b-2. Daftar Peserta per Kelas */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('daftar_peserta');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'daftar_peserta'
                              ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Daftar Peserta per Kelas</span>
                          </div>
                        </button>
                      )}

                      {/* 2c. Daftar Pengawas Ujian */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('daftar_pengawas');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'daftar_pengawas'
                              ? 'bg-cyan-600/15 text-cyan-300 border border-cyan-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Daftar Pengawas Ujian</span>
                          </div>
                        </button>
                      )}

                      {/* 2d. Berita Acara Ujian */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('berita_acara');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'berita_acara'
                              ? 'bg-amber-600/15 text-amber-300 border border-amber-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <FileSignature className="w-3.5 h-3.5 text-amber-400" />
                            <span>Berita Acara Ujian</span>
                          </div>
                        </button>
                      )}

                      {/* 3. Simulasi CBT Anti-Cheat */}
                      {currentRole !== 'guru' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('simulasi_ujian');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'simulasi_ujian'
                              ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Play className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Simulasi CBT Anti-Cheat</span>
                          </div>
                        </button>
                      )}

                      {/* 3a. Monitoring Ujian Live */}
                      {currentRole !== 'siswa' && currentRole !== 'guru' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('monitoring_ujian');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'monitoring_ujian'
                              ? 'bg-cyan-600/15 text-cyan-300 border border-cyan-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Activity className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Monitoring Ujian Live</span>
                          </div>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-extrabold uppercase">
                            Live
                          </span>
                        </button>
                      )}

                      {/* 3b. Koreksi Soal CBT */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('koreksi_soal');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'koreksi_soal'
                              ? 'bg-emerald-600/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Koreksi Soal CBT</span>
                          </div>
                        </button>
                      )}

                      {/* 3c. Input Nilai CBT */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('input_nilai');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'input_nilai'
                              ? 'bg-cyan-600/15 text-cyan-300 border border-cyan-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Input Nilai CBT</span>
                          </div>
                        </button>
                      )}

                      {/* 3d. Rekap Nilai CBT */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('rekap_nilai');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'rekap_nilai'
                              ? 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <ClipboardList className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Rekap Nilai CBT</span>
                          </div>
                        </button>
                      )}

                      {/* 3e. Analisis Nilai CBT */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('analisis_nilai');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'analisis_nilai'
                              ? 'bg-violet-600/15 text-violet-300 border border-violet-500/30 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <BarChart3 className="w-3.5 h-3.5 text-violet-400" />
                            <span>Analisis Nilai CBT</span>
                          </div>
                        </button>
                      )}

                      {/* 4. Hasil Ujian (Firebase) */}
                      {currentRole !== 'siswa' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('hasil_ujian');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'hasil_ujian'
                              ? 'bg-amber-600/10 text-amber-400 border border-amber-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                            <span>Hasil Ujian (Firebase)</span>
                          </div>
                        </button>
                      )}

                      {/* 5. Pengaturan Ujian CBT */}
                      {currentRole !== 'siswa' && currentRole !== 'guru' && (
                        <button
                          onClick={() => {
                            setActiveTab('cbt');
                            if (setCbtSubTab) setCbtSubTab('pengaturan_cbt');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            cbtSubTab === 'pengaturan_cbt'
                              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Settings className="w-3.5 h-3.5 text-slate-300" />
                            <span>Pengaturan Ujian</span>
                          </div>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'administrasi') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('administrasi');
                      if (currentRole === 'guru_quran') {
                        setPerangkatOpen(true);
                      }
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown nested items for Administrasi Guru */}
                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      {/* Sub-Dropdown Perangkat Pembelajaran */}
                      <div>
                        <button
                          onClick={() => setPerangkatOpen(!perangkatOpen)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-bold flex items-center justify-between transition-all ${
                            ['modul_ajar', 'cp', 'atp', 'kktp', 'prota', 'prosem'].includes(administrasiSubTab || '')
                              ? 'text-blue-400 bg-blue-600/5'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>Perangkat Pembelajaran</span>
                          </div>
                          {perangkatOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                        </button>

                        {perangkatOpen && (
                          <div className="pl-4 mt-1 space-y-0.5 border-l border-slate-800/50 ml-1.5">
                            {[
                              { id: 'modul_ajar', label: 'Modul Ajar' },
                              { id: 'cp', label: 'Capaian Pembelajaran (CP)' },
                              { id: 'atp', label: 'Alur Tujuan (ATP)' },
                              { id: 'kktp', label: 'KKTP' },
                              { id: 'prota', label: 'Program Tahunan' },
                              { id: 'prosem', label: 'Program Semester' },
                            ].map((sub) => (
                              <button
                                key={sub.id}
                                onClick={() => {
                                  setActiveTab('administrasi');
                                  if (setAdministrasiSubTab) setAdministrasiSubTab(sub.id as AdministrasiSubTab);
                                }}
                                className={`w-full text-left px-3 py-1.5 rounded-md text-[10px] font-medium transition-all ${
                                  administrasiSubTab === sub.id
                                    ? 'text-blue-400 bg-blue-600/10'
                                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/20'
                                }`}
                              >
                                {sub.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('administrasi');
                            if (setAdministrasiSubTab) setAdministrasiSubTab('jadwal');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            administrasiSubTab === 'jadwal'
                              ? 'bg-amber-600/10 text-amber-400 border border-amber-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span>Jadwal Mengajar</span>
                          </div>
                        </button>
                      )}

                      {currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('administrasi');
                            if (setAdministrasiSubTab) setAdministrasiSubTab('kalender');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            administrasiSubTab === 'kalender'
                              ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Kalender Pendidikan</span>
                          </div>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setActiveTab('administrasi');
                          if (setAdministrasiSubTab) setAdministrasiSubTab('jurnal_guru');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          administrasiSubTab === 'jurnal_guru'
                            ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Jurnal Guru</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('administrasi');
                          if (setAdministrasiSubTab) setAdministrasiSubTab('database_engine');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          administrasiSubTab === 'database_engine'
                            ? 'bg-sky-600/10 text-sky-400 border border-sky-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Database className="w-3.5 h-3.5 text-sky-400" />
                          <span>Mesin Database</span>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'rapor') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('rapor');
                      if (currentRole === 'guru_quran' && rawSetRaporSubTab) {
                        rawSetRaporSubTab('rapor_tahfidz');
                      }
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'} font-bold border`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] hover:text-slate-900 text-slate-600' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? (isSidebarLight ? 'app-accent-text-solid' : 'app-accent-text') : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? (isSidebarLight ? 'text-slate-600' : 'text-slate-300') : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown nested items for Rapor */}
                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      {/* 1. Cetak Rapor */}
                      {currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('cetak_rapor');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'cetak_rapor'
                              ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Printer className="w-3.5 h-3.5 text-indigo-400" />
                            <span>{currentRole === 'siswa' ? 'Rapor Akademik' : 'Daftar & Cetak Rapor'}</span>
                          </div>
                          <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1 py-0.5 rounded font-bold">
                            A4
                          </span>
                        </button>
                      )}

                      {/* 1b. Rapor Bilingual (ID / EN) */}
                      {currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('rapor_bilingual');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'rapor_bilingual'
                              ? 'bg-sky-600/15 text-sky-400 border border-sky-500/25 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Globe className="w-3.5 h-3.5 text-sky-400" />
                            <span>Rapor Bilingual (ID/EN)</span>
                          </div>
                          <span className="text-[9px] bg-sky-500/20 text-sky-300 border border-sky-500/30 px-1 py-0.5 rounded font-bold">
                            ID/EN
                          </span>
                        </button>
                      )}

                      {/* Rapor Tahfidz (Al-Qur'an) */}
                      <button
                        onClick={() => {
                          setActiveTab('rapor');
                          if (setRaporSubTab) setRaporSubTab('rapor_tahfidz');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          raporSubTab === 'rapor_tahfidz'
                            ? 'bg-emerald-600/15 text-emerald-400 border border-emerald-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Rapor Tahfidz (Al-Qur'an)</span>
                        </div>
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1 py-0.5 rounded font-bold">
                          Hafalan
                        </span>
                      </button>

                      {/* 2. Tujuan Pembelajaran (Guru / Admin) */}
                      {currentRole !== 'siswa' && currentRole !== 'kepsek' && currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('tujuan_pembelajaran');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'tujuan_pembelajaran'
                              ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Target className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Tujuan Pembelajaran</span>
                          </div>
                          <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1 py-0.5 rounded font-bold">
                            TP
                          </span>
                        </button>
                      )}

                      {/* 2b. Data Kokurikuler / P5 (Guru / Admin) */}
                      {currentRole !== 'siswa' && currentRole !== 'kepsek' && currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('data_kokurikuler');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'data_kokurikuler'
                              ? 'bg-purple-600/15 text-purple-400 border border-purple-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                            <span>Data Kokurikuler (P5)</span>
                          </div>
                          <span className="text-[9px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1 py-0.5 rounded font-bold">
                            P5
                          </span>
                        </button>
                      )}

                      {/* 3. Input Nilai Massal (Guru / Admin) */}
                      {currentRole !== 'siswa' && currentRole !== 'kepsek' && currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('input_nilai');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'input_nilai'
                              ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Sliders className="w-3.5 h-3.5 text-blue-400" />
                            <span>Input Nilai Massal & Manual</span>
                          </div>
                          <span className="text-[9px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-1 py-0.5 rounded font-bold">
                            Mapel
                          </span>
                        </button>
                      )}

                      {/* 3b. Input Nilai Ekstrakurikuler (Guru / Admin) */}
                      {currentRole !== 'siswa' && currentRole !== 'kepsek' && currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('nilai_ekskul');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'nilai_ekskul'
                              ? 'bg-teal-600/15 text-teal-400 border border-teal-500/25 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Award className="w-3.5 h-3.5 text-teal-400" />
                            <span>Input Nilai Ekskul</span>
                          </div>
                          <span className="text-[9px] bg-teal-500/20 text-teal-300 border border-teal-500/30 px-1 py-0.5 rounded font-bold">
                            Ekskul
                          </span>
                        </button>
                      )}

                      {/* 3. Leger & Ranking */}
                      {currentRole !== 'siswa' && currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('leger_nilai');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'leger_nilai'
                              ? 'bg-amber-600/10 text-amber-400 border border-amber-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Trophy className="w-3.5 h-3.5 text-amber-400" />
                            <span>Leger & Ranking</span>
                          </div>
                          <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 py-0.5 rounded font-bold">
                            Kelas
                          </span>
                        </button>
                      )}

                      {/* 3c. Pengolahan Nilai Semester 1 - 6 (Kelas 7 - 9) */}
                      {currentRole !== 'guru_quran' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('pengolahan_semester');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'pengolahan_semester'
                              ? 'bg-violet-600/15 text-violet-300 border border-violet-500/25 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Layers className="w-3.5 h-3.5 text-violet-400" />
                            <span>Pengolahan Sem 1–6</span>
                          </div>
                          <span className="text-[9px] bg-violet-500/20 text-violet-300 border border-violet-500/30 px-1 py-0.5 rounded font-bold">
                            VII–IX
                          </span>
                        </button>
                      )}

                      {/* 4. Format & Titimangsa */}
                      {currentRole !== 'guru' && currentRole !== 'guru_quran' && currentRole !== 'siswa' && currentRole !== 'kepsek' && (
                        <button
                          onClick={() => {
                            setActiveTab('rapor');
                            if (setRaporSubTab) setRaporSubTab('pengaturan_rapor');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            raporSubTab === 'pengaturan_rapor'
                              ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Settings className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Format & Titimangsa</span>
                          </div>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'keuangan') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('keuangan');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'} font-bold border`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] hover:text-slate-900 text-slate-600' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? (isSidebarLight ? 'app-accent-text-solid' : 'app-accent-text') : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? (isSidebarLight ? 'text-slate-600' : 'text-slate-300') : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown nested items for Keuangan */}
                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      {/* 1. Pembayaran Siswa */}
                      <button
                        onClick={() => {
                          setActiveTab('keuangan');
                          if (setKeuanganSubTab) setKeuanganSubTab('pembayaran');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          keuanganSubTab === 'pembayaran'
                            ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Pembayaran Siswa</span>
                        </div>
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1 py-0.5 rounded font-bold">
                          Kasir
                        </span>
                      </button>

                      {/* 2. Pengaturan Biaya UKT, SPP, Ekskul */}
                      <button
                        onClick={() => {
                          setActiveTab('keuangan');
                          if (setKeuanganSubTab) setKeuanganSubTab('pengaturan_biaya');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          keuanganSubTab === 'pengaturan_biaya'
                            ? 'bg-amber-600/10 text-amber-400 border border-amber-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Sliders className="w-3.5 h-3.5 text-amber-400" />
                          <span>Pengaturan Tarif Biaya</span>
                        </div>
                        <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 py-0.5 rounded font-bold">
                          UKT/SPP
                        </span>
                      </button>

                      {/* 3. Rekap & Google Sheets */}
                      <button
                        onClick={() => {
                          setActiveTab('keuangan');
                          if (setKeuanganSubTab) setKeuanganSubTab('rekap');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          keuanganSubTab === 'rekap'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" />
                          <span>Rekap & Fonnte WA</span>
                        </div>
                      </button>

                      {/* 4. Redaksi Notifikasi WA */}
                      <button
                        onClick={() => {
                          setActiveTab('keuangan');
                          if (setKeuanganSubTab) setKeuanganSubTab('redaksi');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          keuanganSubTab === 'redaksi'
                            ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Redaksi Notifikasi WA</span>
                        </div>
                        <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1 py-0.5 rounded font-bold">
                          Baru
                        </span>
                      </button>

                      {/* 5. Pembayaran Gaji / Payroll */}
                      <button
                        onClick={() => {
                          setActiveTab('keuangan');
                          if (setKeuanganSubTab) setKeuanganSubTab('gaji');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          keuanganSubTab === 'gaji'
                            ? 'bg-rose-600/10 text-rose-400 border border-rose-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Coins className="w-3.5 h-3.5 text-rose-400" />
                          <span>Pembayaran Gaji (Payroll)</span>
                        </div>
                        <span className="text-[9px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1 py-0.5 rounded font-bold animate-pulse">
                          Gaji
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            }



            if (item.id === 'bimbingan_konseling') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('bimbingan_konseling');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown nested items for Bimbingan Konseling */}
                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      <button
                        onClick={() => {
                          setActiveTab('bimbingan_konseling');
                          if (setBimbinganSubTab) setBimbinganSubTab('catatan');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          bimbinganSubTab === 'catatan'
                            ? 'bg-teal-600/10 text-teal-400 border border-teal-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-teal-400" />
                          <span>Catatan Sesi Konseling</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('bimbingan_konseling');
                          if (setBimbinganSubTab) setBimbinganSubTab('janji');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          bimbinganSubTab === 'janji'
                            ? 'bg-teal-600/10 text-teal-400 border border-teal-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Janji Temu Siswa & Guru BK</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('bimbingan_konseling');
                          if (setBimbinganSubTab) setBimbinganSubTab('pelanggaran');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          bimbinganSubTab === 'pelanggaran'
                            ? 'bg-teal-600/10 text-teal-400 border border-teal-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                          <span>Poin Pelanggaran & Tata Tertib</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('bimbingan_konseling');
                          if (setBimbinganSubTab) setBimbinganSubTab('karir');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          bimbinganSubTab === 'karir'
                            ? 'bg-teal-600/10 text-teal-400 border border-teal-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          <span>Bimbingan Karir & Studi Lanjut</span>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'perpustakaan') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('perpustakaan');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-amber-300' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      <button
                        onClick={() => {
                          setActiveTab('perpustakaan');
                          if (setPerpustakaanSubTab) setPerpustakaanSubTab('katalog');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          perpustakaanSubTab === 'katalog'
                            ? 'bg-amber-600/15 text-amber-300 border border-amber-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                          <span>Katalog &amp; E-Book</span>
                        </div>
                        {bukuCount > 0 && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                            {bukuCount}
                          </span>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('perpustakaan');
                          if (setPerpustakaanSubTab) setPerpustakaanSubTab('sirkulasi');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          perpustakaanSubTab === 'sirkulasi'
                            ? 'bg-amber-600/15 text-amber-300 border border-amber-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-sky-400" />
                          <span>{currentRole === 'siswa' ? 'Peminjaman Saya' : 'Sirkulasi & Peminjaman'}</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('perpustakaan');
                          if (setPerpustakaanSubTab) setPerpustakaanSubTab('anggota');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          perpustakaanSubTab === 'anggota'
                            ? 'bg-amber-600/15 text-amber-300 border border-amber-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{currentRole === 'siswa' ? 'Kartu Anggota' : 'Anggota & Kartu'}</span>
                        </div>
                      </button>

                      {(currentRole === 'admin' || currentRole === 'staf' || currentRole === 'kepsek') && (
                        <button
                          onClick={() => {
                            setActiveTab('perpustakaan');
                            if (setPerpustakaanSubTab) setPerpustakaanSubTab('statistik');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                            perpustakaanSubTab === 'statistik'
                              ? 'bg-amber-600/15 text-amber-300 border border-amber-500/25 shadow-sm'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <BarChart3 className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Statistik &amp; Laporan</span>
                          </div>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'arsip_dokumen') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('arsip_dokumen');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-sky-300' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      <button
                        onClick={() => {
                          setActiveTab('arsip_dokumen');
                          if (setArsipSubTab) setArsipSubTab('daftar_arsip');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          arsipSubTab === 'daftar_arsip'
                            ? 'bg-sky-600/15 text-sky-300 border border-sky-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <FolderOpen className="w-3.5 h-3.5 text-sky-400" />
                          <span>Daftar Arsip</span>
                        </div>
                        {arsipCount > 0 && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold">
                            {arsipCount}
                          </span>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('arsip_dokumen');
                          if (setArsipSubTab) setArsipSubTab('surat_masuk_keluar');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          arsipSubTab === 'surat_masuk_keluar'
                            ? 'bg-sky-600/15 text-sky-300 border border-sky-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Surat Masuk &amp; Keluar</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('arsip_dokumen');
                          if (setArsipSubTab) setArsipSubTab('kategori_rak');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          arsipSubTab === 'kategori_rak'
                            ? 'bg-sky-600/15 text-sky-300 border border-sky-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5 text-amber-400" />
                          <span>Kategori &amp; Rak Fisik</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('arsip_dokumen');
                          if (setArsipSubTab) setArsipSubTab('statistik');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          arsipSubTab === 'statistik'
                            ? 'bg-sky-600/15 text-sky-300 border border-sky-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <BarChart3 className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Statistik &amp; Laporan</span>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'monitoring_tab') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('monitoring_tab');
                      if (currentRole === 'siswa') {
                        onCloseMobile?.();
                      }
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>
                    {currentRole !== 'siswa' && (
                      <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                    )}
                  </button>

                  {isActive && currentRole !== 'siswa' && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      <button
                        onClick={() => {
                          setActiveTab('monitoring_tab');
                          if (setMonitoringTabSubTab) setMonitoringTabSubTab('perangkat');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          monitoringTabSubTab === 'perangkat'
                            ? 'bg-cyan-600/15 text-cyan-300 border border-cyan-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <TabletSmartphone className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Inventaris &amp; belajar.id</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('monitoring_tab');
                          if (setMonitoringTabSubTab) setMonitoringTabSubTab('aplikasi');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          monitoringTabSubTab === 'aplikasi'
                            ? 'bg-cyan-600/15 text-cyan-300 border border-cyan-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Whitelist &amp; Blacklist App</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('monitoring_tab');
                          if (setMonitoringTabSubTab) setMonitoringTabSubTab('pelanggaran');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          monitoringTabSubTab === 'pelanggaran'
                            ? 'bg-cyan-600/15 text-cyan-300 border border-cyan-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                          <span>Log Pelanggaran</span>
                        </div>
                        {tabAlertCount > 0 && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">
                            {tabAlertCount}
                          </span>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('monitoring_tab');
                          if (setMonitoringTabSubTab) setMonitoringTabSubTab('konfigurasi');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          monitoringTabSubTab === 'konfigurasi'
                            ? 'bg-cyan-600/15 text-cyan-300 border border-cyan-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                          <span>Konfigurasi &amp; MDM</span>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'buku_tamu') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('buku_tamu');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-teal-300' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      <button
                        onClick={() => {
                          setActiveTab('buku_tamu');
                          if (setBukuTamuSubTab) setBukuTamuSubTab('daftar_tamu');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          bukuTamuSubTab === 'daftar_tamu'
                            ? 'bg-teal-600/15 text-teal-300 border border-teal-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-teal-400" />
                          <span>Daftar Tamu</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('buku_tamu');
                          if (setBukuTamuSubTab) setBukuTamuSubTab('formulir_checkin');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          bukuTamuSubTab === 'formulir_checkin'
                            ? 'bg-teal-600/15 text-teal-300 border border-teal-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Formulir Check-in</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('buku_tamu');
                          if (setBukuTamuSubTab) setBukuTamuSubTab('kunjungan_aktif');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          bukuTamuSubTab === 'kunjungan_aktif'
                            ? 'bg-teal-600/15 text-teal-300 border border-teal-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span>Kunjungan Aktif</span>
                        </div>
                        {bukuTamuActiveCount > 0 && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                            {bukuTamuActiveCount}
                          </span>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('buku_tamu');
                          if (setBukuTamuSubTab) setBukuTamuSubTab('statistik');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          bukuTamuSubTab === 'statistik'
                            ? 'bg-teal-600/15 text-teal-300 border border-teal-500/25 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <BarChart3 className="w-3.5 h-3.5 text-sky-400" />
                          <span>Statistik &amp; Rekap</span>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            if (item.id === 'pengaturan') {
              return (
                <div key={item.id} className="space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('pengaturan');
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                      isActive
                        ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                        : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                        {item.icon}
                      </div>
                      <div>
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                          {item.desc}
                        </div>
                      </div>
                    </div>

                    <ChevronDown className={`w-4 h-4 text-slate-500 group-hover:text-slate-300 transition-transform duration-300 ${isActive ? 'transform rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown nested items for Pengaturan */}
                  {isActive && (
                    <div className="pl-3 pr-1 py-1 space-y-1 border-l border-slate-800 ml-6 mt-1 transition-all">
                      <button
                        onClick={() => {
                          setActiveTab('pengaturan');
                          if (setPengaturanSubTab) setPengaturanSubTab('identitas');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          pengaturanSubTab === 'identitas'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Building className="w-3.5 h-3.5 text-blue-400" />
                          <span>Identitas Sekolah</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('pengaturan');
                          if (setPengaturanSubTab) setPengaturanSubTab('logo');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          pengaturanSubTab === 'logo'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Image className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Logo Sekolah</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('pengaturan');
                          if (setPengaturanSubTab) setPengaturanSubTab('tampilan');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          pengaturanSubTab === 'tampilan'
                            ? 'app-accent-soft app-accent-text border shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Palette className="w-3.5 h-3.5 app-accent-text" />
                          <span>Tampilan &amp; Login</span>
                        </div>
                        <span className="text-[9px] app-accent-soft app-accent-text border px-1 py-0.5 rounded font-bold">
                          Tema
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('pengaturan');
                          if (setPengaturanSubTab) setPengaturanSubTab('fonnte');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          pengaturanSubTab === 'fonnte'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Token Fonnte (WA)</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('pengaturan');
                          if (setPengaturanSubTab) setPengaturanSubTab('jadwal');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          pengaturanSubTab === 'jadwal'
                            ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span>Jadwal Masuk/Pulang</span>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('pengaturan');
                          if (setPengaturanSubTab) setPengaturanSubTab('keamanan');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          pengaturanSubTab === 'keamanan'
                            ? 'bg-sky-600/15 text-sky-300 border border-sky-500/30 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                          <span>Password Admin</span>
                        </div>
                        <span className="text-[9px] bg-sky-500/20 text-sky-300 border border-sky-500/30 px-1 py-0.5 rounded font-bold">
                          Keamanan
                        </span>
                      </button>



                      <button
                        onClick={() => {
                          setActiveTab('pengaturan');
                          if (setPengaturanSubTab) setPengaturanSubTab('database_sheets');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          pengaturanSubTab === 'database_sheets'
                            ? 'bg-emerald-600/15 text-emerald-300 border border-emerald-500/30 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Server & Spreadsheet</span>
                        </div>
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1 py-0.5 rounded font-bold">
                          Sync
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('pengaturan');
                          if (setPengaturanSubTab) setPengaturanSubTab('sistem');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[11px] font-semibold flex items-center justify-between transition-all ${
                          pengaturanSubTab === 'sistem'
                            ? 'bg-rose-600/10 text-rose-400 border border-rose-500/20 shadow-sm'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />
                          <span>Sistem & Database</span>
                        </div>
                        <span className="text-[9px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1 py-0.5 rounded font-bold">
                          Reset
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  onCloseMobile?.();
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all flex items-center justify-between group ${
                  isActive
                    ? `app-sidebar-active-item font-bold border ${isSidebarLight ? 'text-slate-900' : 'app-accent-text'}`
                    : `${isSidebarLight ? 'hover:bg-slate-900/[0.06] text-slate-700' : 'hover:bg-white/[0.06] hover:text-white text-slate-400'} border border-transparent hover:border-white/10`
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`${isActive ? (isSidebarLight ? 'app-accent-text-solid' : 'app-accent-text') : 'text-slate-500 group-hover:text-slate-200'}`}>
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-xs font-bold leading-none">{item.label}</div>
                    <div className={`text-[10px] mt-1 ${isActive ? 'text-slate-200' : 'text-slate-500'}`}>
                      {item.desc}
                    </div>
                  </div>
                </div>

                {item.badge && (
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                    isActive
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'bg-white/[0.06] text-slate-300 border border-white/10'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Integration Callout */}
        <div className="mt-4 pt-3 border-t border-white/12 px-0.5">
          <div className="glossy-subcard rounded-xl p-3 border border-white/15 text-xs">
            <div className={`flex items-center gap-1.5 font-semibold mb-1 relative z-10 ${isSidebarLight ? 'app-accent-text-solid' : 'app-accent-text'}`}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{schoolSettings?.namaAplikasi?.trim() || 'Workspace Sekolah 2026'}</span>
            </div>
            <p className="text-[11px] text-slate-300/80 leading-relaxed relative z-10">
              {currentRole === 'guru_quran'
                ? "Terhubung dengan Google Drive untuk menyimpan Perangkat Pembelajaran, Jurnal Guru & Rapor Tahfidz Al-Qur'an."
                : currentRole === 'guru'
                ? 'Terhubung dengan Google Drive untuk menyimpan Modul Ajar, ATP & Bank Soal Ujian.'
                : 'Ekspor rekap keuangan & absensi langsung ke Google Drive & Spreadsheet secara otomatis.'}
            </p>
          </div>
        </div>

        </div>
      </aside>
    </div>
  );
};
