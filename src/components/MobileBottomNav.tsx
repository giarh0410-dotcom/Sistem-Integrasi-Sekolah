import React from 'react';
import {
  Home,
  CalendarCheck,
  Laptop,
  GraduationCap,
  Wallet,
  BookOpen,
  ClipboardList,
  HeartHandshake,
  Calendar,
  ShieldAlert,
  Library,
  LayoutGrid,
  Users,
  FileSignature,
  QrCode
} from 'lucide-react';
import {
  Role,
  SubTab,
  AbsensiSubTab,
  CbtSubTab,
  AdministrasiSubTab,
  KeuanganSubTab,
  RaporSubTab,
  PerpustakaanSubTab
} from '../types/school';
import type { TabType } from './Sidebar';

interface MobileBottomNavProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  currentRole: Role;
  bimbinganSubTab?: 'catatan' | 'janji' | 'pelanggaran' | 'karir';
  setDatabaseSubTab?: (sub: SubTab) => void;
  setAbsensiSubTab?: (sub: AbsensiSubTab) => void;
  setCbtSubTab?: (sub: CbtSubTab) => void;
  setAdministrasiSubTab?: (sub: AdministrasiSubTab) => void;
  setKeuanganSubTab?: (sub: KeuanganSubTab) => void;
  setRaporSubTab?: (sub: RaporSubTab) => void;
  setBimbinganSubTab?: (sub: 'catatan' | 'janji' | 'pelanggaran' | 'karir') => void;
  setPerpustakaanSubTab?: (sub: PerpustakaanSubTab) => void;
  onOpenMenu: () => void;
  isMenuOpen: boolean;
  theme: 'dark' | 'light';
}

interface NavActionItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  currentRole,
  bimbinganSubTab = 'catatan',
  setDatabaseSubTab,
  setAbsensiSubTab,
  setCbtSubTab,
  setAdministrasiSubTab,
  setKeuanganSubTab,
  setRaporSubTab,
  setBimbinganSubTab,
  setPerpustakaanSubTab,
  onOpenMenu,
  isMenuOpen,
  theme
}) => {
  const buildItems = (): NavActionItem[] => {
    const moreItem: NavActionItem = {
      id: 'more',
      label: 'Lainnya',
      icon: <LayoutGrid className="w-5 h-5" />,
      isActive: isMenuOpen,
      onClick: onOpenMenu
    };

    if (currentRole === 'guru') {
      return [
        {
          id: 'cbt',
          label: 'Soal CBT',
          icon: <Laptop className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'cbt',
          onClick: () => {
            setActiveTab('cbt');
            setCbtSubTab?.('bank_soal');
          }
        },
        {
          id: 'administrasi',
          label: 'Jadwal',
          icon: <Calendar className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'administrasi',
          onClick: () => {
            setActiveTab('administrasi');
            setAdministrasiSubTab?.('jadwal');
          }
        },
        {
          id: 'rapor',
          label: 'Nilai',
          icon: <GraduationCap className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'rapor',
          onClick: () => {
            setActiveTab('rapor');
            setRaporSubTab?.('input_nilai');
          }
        },
        {
          id: 'absensi',
          label: 'Izin',
          icon: <CalendarCheck className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'absensi',
          onClick: () => {
            setActiveTab('absensi');
            setAbsensiSubTab?.('perizinan');
          }
        },
        moreItem
      ];
    }

    if (currentRole === 'siswa') {
      return [
        {
          id: 'cbt',
          label: 'Ujian CBT',
          icon: <Laptop className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'cbt',
          onClick: () => {
            setActiveTab('cbt');
            setCbtSubTab?.('simulasi_ujian');
          }
        },
        {
          id: 'rapor',
          label: 'Nilai Saya',
          icon: <GraduationCap className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'rapor',
          onClick: () => {
            setActiveTab('rapor');
            setRaporSubTab?.('cetak_rapor');
          }
        },
        {
          id: 'perpustakaan',
          label: 'Perpus',
          icon: <Library className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'perpustakaan',
          onClick: () => {
            setActiveTab('perpustakaan');
            setPerpustakaanSubTab?.('katalog');
          }
        },
        moreItem
      ];
    }

    if (currentRole === 'kepsek') {
      return [
        {
          id: 'absensi',
          label: 'Izin',
          icon: <FileSignature className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'absensi',
          onClick: () => {
            setActiveTab('absensi');
            setAbsensiSubTab?.('perizinan');
          }
        },
        {
          id: 'rapor',
          label: 'Rapor',
          icon: <GraduationCap className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'rapor',
          onClick: () => {
            setActiveTab('rapor');
            setRaporSubTab?.('cetak_rapor');
          }
        },
        {
          id: 'supervisi',
          label: 'Supervisi',
          icon: <ClipboardList className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'supervisi',
          onClick: () => setActiveTab('supervisi')
        },
        {
          id: 'perpustakaan',
          label: 'Perpus',
          icon: <Library className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'perpustakaan',
          onClick: () => {
            setActiveTab('perpustakaan');
            setPerpustakaanSubTab?.('katalog');
          }
        },
        moreItem
      ];
    }

    if (currentRole === 'guru_quran') {
      return [
        {
          id: 'rapor',
          label: 'Tahfidz',
          icon: <BookOpen className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'rapor',
          onClick: () => {
            setActiveTab('rapor');
            setRaporSubTab?.('rapor_tahfidz');
          }
        },
        {
          id: 'administrasi',
          label: 'Modul',
          icon: <ClipboardList className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'administrasi',
          onClick: () => {
            setActiveTab('administrasi');
            setAdministrasiSubTab?.('modul_ajar');
          }
        },
        {
          id: 'absensi',
          label: 'Izin',
          icon: <CalendarCheck className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'absensi',
          onClick: () => {
            setActiveTab('absensi');
            setAbsensiSubTab?.('perizinan');
          }
        },
        {
          id: 'perpustakaan',
          label: 'Perpus',
          icon: <Library className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'perpustakaan',
          onClick: () => {
            setActiveTab('perpustakaan');
            setPerpustakaanSubTab?.('katalog');
          }
        },
        moreItem
      ];
    }

    if (currentRole === 'guru_bk') {
      return [
        {
          id: 'bk_catatan',
          label: 'Konseling',
          icon: <HeartHandshake className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'bimbingan_konseling' && bimbinganSubTab === 'catatan',
          onClick: () => {
            setActiveTab('bimbingan_konseling');
            setBimbinganSubTab?.('catatan');
          }
        },
        {
          id: 'bk_janji',
          label: 'Janji',
          icon: <Calendar className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'bimbingan_konseling' && bimbinganSubTab === 'janji',
          onClick: () => {
            setActiveTab('bimbingan_konseling');
            setBimbinganSubTab?.('janji');
          }
        },
        {
          id: 'bk_pelanggaran',
          label: 'Tertib',
          icon: <ShieldAlert className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'bimbingan_konseling' && bimbinganSubTab === 'pelanggaran',
          onClick: () => {
            setActiveTab('bimbingan_konseling');
            setBimbinganSubTab?.('pelanggaran');
          }
        },
        {
          id: 'perpustakaan',
          label: 'Perpus',
          icon: <Library className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'perpustakaan',
          onClick: () => {
            setActiveTab('perpustakaan');
            setPerpustakaanSubTab?.('katalog');
          }
        },
        moreItem
      ];
    }

    if (currentRole === 'petugas_absensi') {
      return [
        {
          id: 'absensi',
          label: 'Scan QR',
          icon: <QrCode className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'absensi',
          onClick: () => {
            setActiveTab('absensi');
            setAbsensiSubTab?.('scan_barcode');
          }
        },
        moreItem
      ];
    }

    if (currentRole === 'staf') {
      return [
        {
          id: 'dashboard',
          label: 'Beranda',
          icon: <Home className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'dashboard',
          onClick: () => setActiveTab('dashboard')
        },
        {
          id: 'database',
          label: 'Data',
          icon: <Users className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'database',
          onClick: () => {
            setActiveTab('database');
            setDatabaseSubTab?.('siswa');
          }
        },
        {
          id: 'keuangan',
          label: 'Keuangan',
          icon: <Wallet className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'keuangan',
          onClick: () => {
            setActiveTab('keuangan');
            setKeuanganSubTab?.('pembayaran');
          }
        },
        {
          id: 'perpustakaan',
          label: 'Perpus',
          icon: <Library className="w-5 h-5" />,
          isActive: !isMenuOpen && activeTab === 'perpustakaan',
          onClick: () => {
            setActiveTab('perpustakaan');
            setPerpustakaanSubTab?.('katalog');
          }
        },
        moreItem
      ];
    }

    // Default: Admin
    return [
      {
        id: 'dashboard',
        label: 'Beranda',
        icon: <Home className="w-5 h-5" />,
        isActive: !isMenuOpen && activeTab === 'dashboard',
        onClick: () => setActiveTab('dashboard')
      },
      {
        id: 'absensi',
        label: 'Absensi',
        icon: <CalendarCheck className="w-5 h-5" />,
        isActive: !isMenuOpen && activeTab === 'absensi',
        onClick: () => setActiveTab('absensi')
      },
      {
        id: 'cbt',
        label: 'CBT',
        icon: <Laptop className="w-5 h-5" />,
        isActive: !isMenuOpen && activeTab === 'cbt',
        onClick: () => setActiveTab('cbt')
      },
      {
        id: 'rapor',
        label: 'Nilai',
        icon: <GraduationCap className="w-5 h-5" />,
        isActive: !isMenuOpen && activeTab === 'rapor',
        onClick: () => setActiveTab('rapor')
      },
      moreItem
    ];
  };

  const items = buildItems();
  const gridColsClass =
    items.length === 2
      ? 'grid-cols-2'
      : items.length === 4
      ? 'grid-cols-4'
      : 'grid-cols-5';

  return (
    <nav
      aria-label="Navigasi Cepat Mobile"
      className={`md:hidden shrink-0 relative z-40 w-full h-14 border-t backdrop-blur-xl print:hidden ${
        theme === 'light'
          ? 'bg-white/95 border-slate-200 text-slate-500 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]'
          : 'bg-[#061024]/95 border-white/12 text-slate-400 shadow-[0_-8px_28px_rgba(2,6,23,0.78)]'
      }`}
    >
      <div className={`grid ${gridColsClass} h-full max-w-lg mx-auto px-1`}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            aria-current={item.isActive ? 'page' : undefined}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer relative ${
              item.isActive
                ? theme === 'light'
                  ? 'app-accent-text-solid font-bold'
                  : 'app-accent-text font-bold'
                : theme === 'light'
                ? 'hover:text-slate-900 font-medium'
                : 'hover:text-white font-medium'
            }`}
          >
            {item.isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 rounded-full app-accent-btn"
              />
            )}
            <span className="shrink-0">{item.icon}</span>
            <span className="text-[10px] leading-none tracking-tight whitespace-nowrap truncate max-w-full">
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};
