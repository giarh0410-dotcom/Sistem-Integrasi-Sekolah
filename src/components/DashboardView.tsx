import React from 'react';
import {
  GraduationCap,
  UserCheck,
  CalendarCheck,
  Laptop,
  FileSpreadsheet,
  Wallet,
  ArrowUpRight,
  Sparkles,
  BookOpen,
  Users,
  Calendar,
  Award,
  Library,
  LayoutGrid,
  ChevronRight,
  Layers,
  Coins
} from 'lucide-react';
import { Siswa, Guru, Staf, AbsensiGuru, AbsensiSiswaHarian, TagihanKeuangan, UjianCBT, Role, SchoolSettings, SubTab, AdministrasiSubTab, KeuanganSubTab } from '../types/school';
import { resolveActiveAccountDisplay } from '../lib/guruMapelFilter';

interface DashboardViewProps {
  siswaList: Siswa[];
  guruList: Guru[];
  stafList: Staf[];
  absensiGuru: AbsensiGuru[];
  absensiSiswa: AbsensiSiswaHarian[];
  tagihanList: TagihanKeuangan[];
  ujianList: UjianCBT[];
  onNavigateTab: (tab: any) => void;
  onOpenDatabase?: (subTab: SubTab) => void;
  userGoogleToken: string;
  currentRole?: Role;
  userEmail?: string;
  loginUsername?: string;
  colorTheme?: string;
  schoolSettings?: SchoolSettings;
  onOpenMobileMenu?: () => void;
  onOpenAdministrasi?: (subTab: AdministrasiSubTab) => void;
  onOpenKeuangan?: (subTab: KeuanganSubTab) => void;
}

const getThemeGradient = (theme: string) => {
  switch(theme) {
    case 'blue': return 'from-sky-500/30 via-blue-900/65 to-indigo-950/85 border-sky-300/30 shadow-[0_24px_56px_-14px_rgba(2,6,23,0.88),0_0_46px_-14px_rgba(56,189,248,0.3),inset_0_1.5px_1px_rgba(255,255,255,0.45)]';
    case 'indigo': return 'from-indigo-500/30 via-purple-900/65 to-slate-950/85 border-indigo-300/30 shadow-[0_24px_56px_-14px_rgba(2,6,23,0.88),0_0_46px_-14px_rgba(129,140,248,0.3),inset_0_1.5px_1px_rgba(255,255,255,0.45)]';
    case 'amber': return 'from-amber-500/30 via-amber-900/65 to-orange-950/85 border-amber-300/30 shadow-[0_24px_56px_-14px_rgba(2,6,23,0.88),0_0_46px_-14px_rgba(251,191,36,0.28),inset_0_1.5px_1px_rgba(255,255,255,0.45)]';
    case 'cyan': return 'from-cyan-500/30 via-teal-900/65 to-slate-950/85 border-cyan-300/30 shadow-[0_24px_56px_-14px_rgba(2,6,23,0.88),0_0_46px_-14px_rgba(34,211,238,0.3),inset_0_1.5px_1px_rgba(255,255,255,0.45)]';
    case 'emerald':
    default:
      return 'from-emerald-500/35 via-emerald-900/65 to-teal-950/85 border-emerald-300/30 shadow-[0_24px_56px_-14px_rgba(2,6,23,0.88),0_0_46px_-14px_rgba(16,185,129,0.32),inset_0_1.5px_1px_rgba(255,255,255,0.45)]';
  }
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  siswaList,
  guruList,
  stafList,
  absensiGuru,
  absensiSiswa,
  tagihanList,
  ujianList,
  onNavigateTab,
  onOpenDatabase,
  userGoogleToken,
  currentRole = 'admin',
  userEmail = 'pengguna.sekolah@gmail.com',
  loginUsername = '',
  colorTheme = 'emerald',
  schoolSettings,
  onOpenMobileMenu,
  onOpenAdministrasi,
  onOpenKeuangan
}) => {
  const canAccessDatabase = currentRole === 'admin' || currentRole === 'staf';
  const navigateDatabase = (subTab: SubTab) => {
    if (!canAccessDatabase) return;
    if (onOpenDatabase) {
      onOpenDatabase(subTab);
    } else {
      onNavigateTab('database');
    }
  };
  // Calculations
  const totalSiswa = siswaList.length;
  const totalGuru = guruList.length;
  const totalStaf = stafList.length;

  const siswaHadir = absensiSiswa.filter(a => a.status === 'Hadir').length;
  const persenKehadiranSiswa = totalSiswa ? Math.round((siswaHadir / totalSiswa) * 100) : 0;

  const guruHadir = absensiGuru.filter(a => a.status === 'Hadir').length;
  
  const totalPenerimaan = tagihanList.reduce((acc, curr) => acc + curr.terbayar, 0);
  const totalTunggakan = tagihanList.reduce((acc, curr) => acc + (curr.nominal - curr.terbayar), 0);

  const activeAccount = resolveActiveAccountDisplay({
    currentRole,
    userEmail,
    loginUsername,
    guruList,
    stafList,
    siswaList,
    schoolSettings
  });

  const displayRoleLabel =
    currentRole === 'kepsek'
      ? 'Kepala Sekolah'
      : currentRole === 'guru_bk'
      ? 'Guru BK'
      : currentRole === 'guru_quran'
      ? "Guru Al-Qur'an"
      : currentRole === 'guru'
      ? 'Guru Pendidik'
      : currentRole === 'petugas_absensi'
      ? 'Petugas Absensi'
      : currentRole === 'staf'
      ? 'Staf Tata Usaha'
      : currentRole === 'siswa'
      ? 'Siswa / Wali'
      : 'Administrator';

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date());

  const mobileQuickTiles =
    currentRole === 'staf'
      ? [
          {
            id: 'siswa',
            label: 'Siswa',
            icon: <GraduationCap className="w-5 h-5" />,
            boxClass: 'bg-sky-500/20 text-sky-300 border-sky-400/35',
            onClick: () => navigateDatabase('siswa')
          },
          {
            id: 'guru',
            label: 'Guru',
            icon: <UserCheck className="w-5 h-5" />,
            boxClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/35',
            onClick: () => navigateDatabase('guru')
          },
          {
            id: 'kelas',
            label: 'Kelas',
            icon: <Layers className="w-5 h-5" />,
            boxClass: 'bg-violet-500/20 text-violet-300 border-violet-400/35',
            onClick: () => navigateDatabase('rombel')
          },
          {
            id: 'keuangan',
            label: 'SPP',
            icon: <Wallet className="w-5 h-5" />,
            boxClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
            onClick: () => (onOpenKeuangan ? onOpenKeuangan('pembayaran') : onNavigateTab('keuangan'))
          },
          {
            id: 'rekap',
            label: 'Rekap',
            icon: <FileSpreadsheet className="w-5 h-5" />,
            boxClass: 'bg-blue-500/20 text-blue-300 border-blue-400/35',
            onClick: () => (onOpenKeuangan ? onOpenKeuangan('rekap') : onNavigateTab('keuangan'))
          },
          {
            id: 'gaji',
            label: 'Gaji',
            icon: <Coins className="w-5 h-5" />,
            boxClass: 'bg-amber-500/20 text-amber-300 border-amber-400/35',
            onClick: () => (onOpenKeuangan ? onOpenKeuangan('gaji') : onNavigateTab('keuangan'))
          },
          {
            id: 'perpus',
            label: 'Perpus',
            icon: <Library className="w-5 h-5" />,
            boxClass: 'bg-orange-500/20 text-orange-300 border-orange-400/35',
            onClick: () => onNavigateTab('perpustakaan')
          },
          {
            id: 'lainnya',
            label: 'Lainnya',
            icon: <LayoutGrid className="w-5 h-5" />,
            boxClass: 'bg-slate-500/20 text-slate-200 border-white/20',
            onClick: () => onOpenMobileMenu?.()
          }
        ]
      : [
          {
            id: 'siswa',
            label: 'Siswa',
            icon: <Users className="w-5 h-5" />,
            boxClass: 'bg-sky-500/20 text-sky-300 border-sky-400/35',
            onClick: () => (canAccessDatabase ? navigateDatabase('siswa') : onNavigateTab('absensi'))
          },
          {
            id: 'absensi',
            label: 'Absensi',
            icon: <CalendarCheck className="w-5 h-5" />,
            boxClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35',
            onClick: () => onNavigateTab('absensi')
          },
          {
            id: 'cbt',
            label: 'CBT',
            icon: <Laptop className="w-5 h-5" />,
            boxClass: 'bg-violet-500/20 text-violet-300 border-violet-400/35',
            onClick: () => onNavigateTab('cbt')
          },
          {
            id: 'jadwal',
            label: 'Jadwal',
            icon: <Calendar className="w-5 h-5" />,
            boxClass: 'bg-amber-500/20 text-amber-300 border-amber-400/35',
            onClick: () => (onOpenAdministrasi ? onOpenAdministrasi('jadwal') : onNavigateTab('administrasi'))
          },
          {
            id: 'rapor',
            label: 'Rapor',
            icon: <Award className="w-5 h-5" />,
            boxClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/35',
            onClick: () => onNavigateTab('rapor')
          },
          {
            id: 'keuangan',
            label: 'Keuangan',
            icon: <Wallet className="w-5 h-5" />,
            boxClass: 'bg-teal-500/20 text-teal-300 border-teal-400/35',
            onClick: () => onNavigateTab('keuangan')
          },
          {
            id: 'perpus',
            label: 'Perpus',
            icon: <Library className="w-5 h-5" />,
            boxClass: 'bg-orange-500/20 text-orange-300 border-orange-400/35',
            onClick: () => onNavigateTab('perpustakaan')
          },
          {
            id: 'lainnya',
            label: 'Lainnya',
            icon: <LayoutGrid className="w-5 h-5" />,
            boxClass: 'bg-slate-500/20 text-slate-200 border-white/20',
            onClick: () => onOpenMobileMenu?.()
          }
        ];

  return (
    <div className="space-y-6">

      {/* Mobile Native-App Home View (< md) */}
      <div className="md:hidden space-y-4">
        {/* Greeting + Highlight Banner */}
        <div className={`relative overflow-hidden bg-gradient-to-br ${getThemeGradient(colorTheme)} rounded-2xl p-4 text-white border space-y-3`}>
          <div className="flex items-center justify-between gap-3 relative z-10">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-white/80 leading-tight">
                Halo, <span className="font-bold text-white">{activeAccount.displayName || displayRoleLabel}</span>
              </p>
              <h2 className="text-base font-extrabold tracking-tight text-white truncate mt-0.5">
                {displayRoleLabel}
              </h2>
              <p className="text-[11px] text-white/75 mt-0.5">{todayFormatted}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenMobileMenu?.()}
              className="shrink-0 min-h-[40px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white cursor-pointer"
            >
              Semua Menu
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab(currentRole === 'staf' ? 'keuangan' : 'absensi')}
            className="w-full text-left rounded-xl bg-slate-950/35 hover:bg-slate-950/50 border border-white/15 px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer relative z-10"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-emerald-300">Ringkasan Hari Ini</div>
              <div className="text-xs font-bold text-white truncate tabular-nums mt-0.5">
                {currentRole === 'staf'
                  ? `SPP Masuk Rp ${totalPenerimaan.toLocaleString('id-ID')}`
                  : `${siswaHadir}/${totalSiswa} Siswa Hadir · ${ujianList.length} Ujian CBT`}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />
          </button>
        </div>

        {/* 4-Column Quick Access Icon Grid */}
        <section className="glossy-card rounded-2xl p-4 border space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">Akses Cepat</h3>
            <button
              type="button"
              onClick={() => onOpenMobileMenu?.()}
              className="text-[11px] font-semibold app-accent-text hover:underline cursor-pointer"
            >
              Lihat Semua
            </button>
          </div>
          <div className="grid grid-cols-4 gap-x-2 gap-y-3">
            {mobileQuickTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className="min-h-[44px] flex flex-col items-center justify-start gap-1.5 group cursor-pointer active:scale-95 transition-transform"
              >
                <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shadow-sm ${tile.boxClass}`}>
                  {tile.icon}
                </div>
                <span className="text-[11px] font-semibold text-slate-200 leading-tight text-center truncate w-full">
                  {tile.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 4-Column Compact Stat Row */}
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => canAccessDatabase && navigateDatabase('siswa')}
            className="glossy-subcard rounded-xl p-2.5 border text-center cursor-pointer"
          >
            <div className="text-lg font-extrabold text-sky-300 tabular-nums leading-tight">{totalSiswa}</div>
            <div className="text-[10px] font-semibold text-slate-300 mt-0.5 truncate">Siswa</div>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('absensi')}
            className="glossy-subcard rounded-xl p-2.5 border text-center cursor-pointer"
          >
            <div className="text-lg font-extrabold text-emerald-300 tabular-nums leading-tight">{persenKehadiranSiswa}%</div>
            <div className="text-[10px] font-semibold text-slate-300 mt-0.5 truncate">Hadir</div>
          </button>
          <button
            type="button"
            onClick={() => canAccessDatabase && navigateDatabase('guru')}
            className="glossy-subcard rounded-xl p-2.5 border text-center cursor-pointer"
          >
            <div className="text-lg font-extrabold text-amber-300 tabular-nums leading-tight">{totalGuru + totalStaf}</div>
            <div className="text-[10px] font-semibold text-slate-300 mt-0.5 truncate">Personel</div>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('cbt')}
            className="glossy-subcard rounded-xl p-2.5 border text-center cursor-pointer"
          >
            <div className="text-lg font-extrabold text-violet-300 tabular-nums leading-tight">{ujianList.length}</div>
            <div className="text-[10px] font-semibold text-slate-300 mt-0.5 truncate">CBT</div>
          </button>
        </div>

        {/* Interactive Summary List Card */}
        <section className="glossy-card rounded-2xl border overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">Ringkasan Terkini</h3>
            <span className="text-[11px] text-slate-400">Ketuk untuk detail</span>
          </div>
          <div className="divide-y divide-white/10">
            <button
              type="button"
              onClick={() => onNavigateTab('absensi')}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">Kehadiran Guru</div>
                  <div className="text-[11px] text-slate-400 truncate">Presensi di lokasi hari ini</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-bold text-emerald-300 tabular-nums">{guruHadir}/{totalGuru}</span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => (onOpenKeuangan ? onOpenKeuangan('pembayaran') : onNavigateTab('keuangan'))}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">Pemasukan SPP</div>
                  <div className="text-[11px] text-slate-400 truncate">Total pembayaran terverifikasi</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-bold text-sky-300 tabular-nums">
                  Rp {totalPenerimaan.toLocaleString('id-ID')}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => (onOpenKeuangan ? onOpenKeuangan('rekap') : onNavigateTab('keuangan'))}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">Tunggakan SPP</div>
                  <div className="text-[11px] text-slate-400 truncate">Rekapitulasi tagihan berjalan</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-xs font-bold text-amber-300 tabular-nums">
                  Rp {totalTunggakan.toLocaleString('id-ID')}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* Desktop View (md+) */}
      <div className="hidden md:block space-y-6">
      
      {/* Banner Top Welcome */}
      {currentRole !== 'guru_bk' && (
      <div className={`relative overflow-hidden bg-gradient-to-br ${getThemeGradient(colorTheme)} backdrop-blur-2xl backdrop-saturate-150 rounded-2xl p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border`}>
        {/* Curved top optical gloss reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 -right-16 h-48 rounded-[100%] bg-gradient-to-b from-white/[0.18] via-white/[0.04] to-transparent blur-[1px]"
        />
        {/* Crisp top edge specular highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-8 right-8 h-[1.5px] bg-gradient-to-r from-transparent via-white/70 to-transparent"
        />
        {/* Animated diagonal glass sheen sweep */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
          <div className="animate-glossy-sheen absolute -top-10 bottom-0 w-36 bg-gradient-to-r from-transparent via-white/[0.14] to-transparent blur-[2px]" />
        </div>
        {/* Soft ambient corner glow */}
        <div aria-hidden="true" className="pointer-events-none -right-12 -bottom-16 absolute w-64 h-64 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="space-y-2 relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-950/60 backdrop-blur-md text-emerald-200 border border-emerald-300/35 text-xs font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" /> Portal SIM Sekolah 2026
            </span>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase border backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] ${
              currentRole === 'kepsek' ? 'bg-indigo-500/25 text-indigo-200 border-indigo-300/40' :
              currentRole === 'admin' ? 'bg-sky-500/25 text-sky-200 border-sky-300/40' :
              currentRole === 'guru' ? 'bg-purple-500/25 text-purple-200 border-purple-300/40' :
              currentRole === 'petugas_absensi' ? 'bg-cyan-500/25 text-cyan-200 border-cyan-300/40' :
              currentRole === 'staf' ? 'bg-amber-500/25 text-amber-200 border-amber-300/40' :
              'bg-emerald-500/25 text-emerald-200 border-emerald-300/40'
            }`}>
              Akses: {currentRole === 'kepsek' ? 'Kepala Sekolah' : currentRole === 'petugas_absensi' ? 'Petugas Absensi' : currentRole}
            </span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">
            Selamat Datang, {currentRole === 'kepsek' ? 'Bapak/Ibu Kepala Sekolah' : currentRole === 'admin' ? 'Administrator Sekolah' : currentRole === 'guru' ? 'Bapak/Ibu Guru Pendidik' : currentRole === 'petugas_absensi' ? 'Petugas Absensi & Kehadiran' : currentRole === 'staf' ? 'Staf Tata Usaha & Keuangan' : 'Siswa / Wali Murid'}
          </h2>
          <p className="text-xs text-emerald-50/90 max-w-2xl leading-relaxed">
            {currentRole === 'kepsek' && 'Akses Eksekutif Kepala Sekolah: Pemantauan kehadiran terpadu, persetujuan dan disposisi izin siswa & guru, monitoring bank soal & hasil ujian CBT, serta supervisi administrasi kurikulum dan keuangan.'}
            {currentRole === 'admin' && 'Akses penuh seluruh modul sistem: Manajemen Database Siswa/Guru/Staf, Absensi QR, Ujian CBT, Modul Ajar, serta Laporan Keuangan SPP terintegrasi Google Workspace.'}
            {currentRole === 'guru' && 'Akses khusus Pendidik: Presensi Harian/Kelas, Bank Soal & Ujian Online CBT Anti-Cheat, Administrasi Guru (Modul Ajar, CP, ATP & Jurnal).'}
            {currentRole === 'petugas_absensi' && 'Akses Petugas Absensi: Pengelolaan Presensi Harian Siswa & Guru, Scanner Barcode / QR Code Kehadiran, serta Rekapitulasi Perizinan dan Cuti.'}
            {currentRole === 'staf' && 'Akses Tata Usaha & Administrasi: Pengelolaan Data Master Sekolah, Rekapitulasi Absensi Pegawai/Siswa, dan Pembayaran SPP Keuangan.'}
            {currentRole === 'siswa' && 'Akses Portal Siswa/Wali: Informasi Jadwal Ujian CBT, Kartu Digital QR Presensi, Rekap Kehadiran dan Tagihan SPP Bulanan.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
          <button
            onClick={() => onNavigateTab('keuangan')}
            className="glossy-btn px-4 py-2.5 bg-gradient-to-b from-emerald-400 via-emerald-600 to-teal-700 hover:from-emerald-300 hover:via-emerald-500 hover:to-teal-600 text-white font-semibold rounded-xl text-xs flex items-center gap-2 border border-emerald-200/45 shadow-[0_12px_26px_-6px_rgba(16,185,129,0.55)] cursor-pointer group"
          >
            <FileSpreadsheet className="w-4 h-4 relative z-10" />
            <span className="relative z-10">Ekspor Google Sheets</span>
          </button>
          <button
            onClick={() => onNavigateTab('cbt')}
            className="glossy-btn px-4 py-2.5 bg-gradient-to-b from-white/[0.16] via-emerald-950/65 to-slate-950/85 hover:from-white/[0.24] text-emerald-100 font-semibold rounded-xl text-xs border border-white/25 flex items-center gap-2 cursor-pointer"
          >
            <Laptop className="w-4 h-4 text-emerald-300 relative z-10" />
            <span className="relative z-10">Ujian CBT & Bank Soal</span>
          </button>
        </div>
      </div>
      )}

      {/* Guru BK Welcome Banner */}
      {currentRole === 'guru_bk' && (
        <div className="relative overflow-hidden bg-gradient-to-br from-teal-500/30 via-teal-950/70 to-slate-950/90 backdrop-blur-2xl backdrop-saturate-150 rounded-2xl p-8 text-white shadow-[0_24px_56px_-14px_rgba(2,6,23,0.88),0_0_46px_-14px_rgba(20,184,166,0.3),inset_0_1.5px_1px_rgba(255,255,255,0.45)] border border-teal-300/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-16 -right-16 h-48 rounded-[100%] bg-gradient-to-b from-white/[0.16] via-white/[0.04] to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute top-0 left-8 right-8 h-[1.5px] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-teal-400/20 rounded-full blur-3xl pointer-events-none" />
          <div className="space-y-3 relative z-10">
            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1 bg-teal-500/25 border border-teal-300/40 text-teal-200 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
                <span>✨</span> Portal Layanan Bimbingan Konseling (BK)
              </span>
            </div>
            <h2 className="text-3xl font-black tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">
              Selamat Datang, Guru Bimbingan Konseling (BK)
            </h2>
            <p className="text-slate-200/90 text-sm max-w-2xl leading-relaxed">
              Pusat manajemen konseling akademik, karir, pribadi, sosial, pencatatan poin pelanggaran kedisiplinan, janji temu siswa, dan rekapitulasi penanganan kasus siswa secara komprehensif.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('bimbingan_konseling')}
            className="glossy-btn px-6 py-3.5 bg-gradient-to-b from-teal-400 via-teal-600 to-teal-700 hover:from-teal-300 hover:via-teal-500 text-white border border-teal-200/40 rounded-2xl font-black text-sm shadow-xl shadow-teal-600/35 flex items-center gap-2.5 relative z-10 shrink-0 cursor-pointer"
          >
            <span className="relative z-10">Buka Menu Bimbingan Konseling</span> <span className="relative z-10">➔</span>
          </button>
        </div>
      )}

      {/* Staf Keuangan Welcome Banner */}
      {currentRole === 'staf' && (
        <div className="relative overflow-hidden bg-gradient-to-br from-amber-500/30 via-amber-950/70 to-slate-950/90 backdrop-blur-2xl backdrop-saturate-150 rounded-2xl p-8 text-white shadow-[0_24px_56px_-14px_rgba(2,6,23,0.88),0_0_46px_-14px_rgba(245,158,11,0.28),inset_0_1.5px_1px_rgba(255,255,255,0.45)] border border-amber-300/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-16 -right-16 h-48 rounded-[100%] bg-gradient-to-b from-white/[0.16] via-white/[0.04] to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute top-0 left-8 right-8 h-[1.5px] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />
          <div className="space-y-3 relative z-10">
            <div className="flex items-center gap-2">
              <span className="px-3.5 py-1 bg-amber-500/25 border border-amber-300/40 text-amber-200 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
                <span>💰</span> Portal Keuangan & Tata Usaha (TU)
              </span>
            </div>
            <h2 className="text-3xl font-black tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">
              Selamat Datang, Staf Keuangan & Tata Usaha
            </h2>
            <p className="text-slate-200/90 text-sm max-w-2xl leading-relaxed">
              Pusat pengelolaan pembayaran SPP siswa, tarif biaya UKT, rekapitulasi keuangan, penggajian pegawai (payroll), serta integrasi Google Drive & Spreadsheet secara otomatis.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('keuangan')}
            className="glossy-btn px-6 py-3.5 bg-gradient-to-b from-amber-400 via-amber-600 to-orange-700 hover:from-amber-300 hover:via-amber-500 text-white border border-amber-200/40 rounded-2xl font-black text-sm shadow-xl shadow-amber-600/35 flex items-center gap-2.5 relative z-10 shrink-0 cursor-pointer"
          >
            <span className="relative z-10">Buka Modul Keuangan & Sheets</span> <span className="relative z-10">➔</span>
          </button>
        </div>
      )}

      {/* Grid Quick Stats Cards */}
      {currentRole !== 'guru_bk' && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div
          onClick={() => canAccessDatabase && navigateDatabase('siswa')}
          className={`glossy-card border p-5 rounded-2xl hover:-translate-y-0.5 group ${canAccessDatabase ? 'cursor-pointer hover:border-sky-400/50 transition-all' : ''}`}
        >
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-sky-400/12 blur-2xl group-hover:bg-sky-400/20 transition-colors" />
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Total Siswa</span>
            <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-sky-400/25 to-blue-600/20 text-sky-300 rounded-xl border border-sky-300/30">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2 relative z-10 tabular-nums">
            <span className="text-3xl font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">{totalSiswa}</span>
            <span className="text-xs text-slate-300/80">Siswa Aktif</span>
          </div>
          <p className="text-xs text-sky-300 mt-2 relative z-10 tabular-nums">Kehadiran Hari Ini: <span className="font-semibold text-sky-200">{persenKehadiranSiswa}%</span> ({siswaHadir}/{totalSiswa})</p>
        </div>

        <div
          onClick={() => canAccessDatabase && navigateDatabase('guru')}
          className={`glossy-card border p-5 rounded-2xl hover:-translate-y-0.5 group ${canAccessDatabase ? 'cursor-pointer hover:border-indigo-400/50 transition-all' : ''}`}
        >
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-indigo-400/12 blur-2xl group-hover:bg-indigo-400/20 transition-colors" />
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Guru & Staf</span>
            <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-indigo-400/25 to-indigo-600/20 text-indigo-300 rounded-xl border border-indigo-300/30">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2 relative z-10 tabular-nums">
            <span className="text-3xl font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">{totalGuru + totalStaf}</span>
            <span className="text-xs text-slate-300/80">Personel</span>
          </div>
          <p className="text-xs text-emerald-300 mt-2 relative z-10 tabular-nums">{guruHadir}/{totalGuru} Guru hadir di lokasi</p>
        </div>

        <div className="glossy-card border p-5 rounded-2xl hover:-translate-y-0.5 group">
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-amber-400/12 blur-2xl group-hover:bg-amber-400/20 transition-colors" />
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Ujian CBT Aktif</span>
            <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-amber-400/25 to-orange-600/20 text-amber-300 rounded-xl border border-amber-300/30">
              <Laptop className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2 relative z-10 tabular-nums">
            <span className="text-3xl font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">0{ujianList.length}</span>
            <span className="text-xs text-slate-300/80">Ujian Aktif</span>
          </div>
          <p className="text-xs text-amber-300 mt-2 relative z-10">UTS Ganjil Sedang Berlangsung</p>
        </div>

        <div className="glossy-card border p-5 rounded-2xl hover:-translate-y-0.5 group">
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-emerald-400/12 blur-2xl group-hover:bg-emerald-400/20 transition-colors" />
          <div className="flex items-center justify-between relative z-10">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Total Keuangan SPP</span>
            <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-emerald-400/25 to-teal-600/20 text-emerald-300 rounded-xl border border-emerald-300/30">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 relative z-10 tabular-nums">
            <span className="text-2xl font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              Rp {totalPenerimaan.toLocaleString('id-ID')}
            </span>
          </div>
          <p className="text-xs text-slate-300/80 mt-2 relative z-10 tabular-nums">Tunggakan Siswa: <span className="font-semibold text-amber-300">Rp {totalTunggakan.toLocaleString('id-ID')}</span></p>
        </div>

      </div>
      )}

      {/* Middle Section: Modular Quick Access */}
      {currentRole !== 'guru_bk' && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Module 1: Quick Actions & Navigation */}
        <div className="lg:col-span-2 glossy-card rounded-2xl p-6 border space-y-4">
          <div className="flex items-center justify-between border-b border-white/12 pb-3 relative z-10">
            <h3 className="font-bold text-white flex items-center gap-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
              <BookOpen className="w-5 h-5 text-sky-400" /> Modul Administrasi & Fitur Utama
            </h3>
            <span className="text-xs font-semibold text-slate-300/80">Akses Cepat</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative z-10">
            {canAccessDatabase && (
              <div
                onClick={() => navigateDatabase('siswa')}
                className="glossy-subcard p-4 rounded-xl border hover:-translate-y-0.5 transition-all cursor-pointer group sm:col-span-2"
              >
                <div className="flex items-center justify-between relative z-10">
                  <div className="flex items-center gap-3">
                    <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-blue-400/25 to-indigo-600/20 text-blue-300 rounded-xl group-hover:scale-105 transition-transform border border-blue-300/30">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm">Database Induk Sekolah</h4>
                      <p className="text-xs text-slate-300/80">Kelola Data Siswa, Guru, Staf, Rombel Kelas, Mata Pelajaran &amp; Ekstrakurikuler</p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-300 transition-colors" />
                </div>
              </div>
            )}
            
            <div 
              onClick={() => onNavigateTab('absensi')}
              className="glossy-subcard p-4 rounded-xl border hover:-translate-y-0.5 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-3">
                  <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-sky-400/25 to-blue-600/20 text-sky-300 rounded-xl group-hover:scale-105 transition-transform border border-sky-300/30">
                    <CalendarCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">Absensi Siswa & Guru</h4>
                    <p className="text-xs text-slate-300/80">Harian, kelas mapel, clock-in/out guru</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-sky-300 transition-colors" />
              </div>
            </div>

            <div 
              onClick={() => onNavigateTab('cbt')}
              className="glossy-subcard p-4 rounded-xl border hover:-translate-y-0.5 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-3">
                  <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-purple-400/25 to-violet-600/20 text-purple-300 rounded-xl group-hover:scale-105 transition-transform border border-purple-300/30">
                    <Laptop className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">CBT Bank Soal & AI</h4>
                    <p className="text-xs text-slate-300/80">Template PG, Isian, Esai + Import</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-purple-300 transition-colors" />
              </div>
            </div>

            <div 
              onClick={() => onNavigateTab('administrasi')}
              className="glossy-subcard p-4 rounded-xl border hover:-translate-y-0.5 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-3">
                  <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-emerald-400/25 to-teal-600/20 text-emerald-300 rounded-xl group-hover:scale-105 transition-transform border border-emerald-300/30">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">Administrasi Kurikulum</h4>
                    <p className="text-xs text-slate-300/80">Modul Ajar, ATP, CP, dan Jurnal Mengajar</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-300 transition-colors" />
              </div>
            </div>

            <div 
              onClick={() => onNavigateTab('keuangan')}
              className="glossy-subcard p-4 rounded-xl border hover:-translate-y-0.5 transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-3">
                  <div className="glossy-icon-well p-2.5 bg-gradient-to-b from-amber-400/25 to-orange-600/20 text-amber-300 rounded-xl group-hover:scale-105 transition-transform border border-amber-300/30">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">Keuangan & Google Sheets</h4>
                    <p className="text-xs text-slate-300/80">Tagihan SPP, UKT & Ekspor Drive</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-300 transition-colors" />
              </div>
            </div>

          </div>
        </div>

        {/* Module 2: Status Google Drive Integration */}
        <div className="glossy-card rounded-2xl p-6 border text-white space-y-4 flex flex-col justify-between">
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300 uppercase tracking-wider mb-2">
              <FileSpreadsheet className="w-4 h-4" /> Google Drive & Sheets Integration
            </div>
            <h3 className="text-lg font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">Laporan Spreadsheet Otomatis</h3>
            <p className="text-xs text-slate-300/85 mt-2 leading-relaxed">
              Semua data laporan keuangan (SPP, UKT, Ekskul), absensi harian & rekapitulasi siswa dapat diekspor langsung dalam format Google Sheets yang tersimpan di akun Google Drive Anda.
            </p>

            <div className="mt-4 p-3.5 bg-slate-950/55 backdrop-blur-md rounded-xl border border-white/12 shadow-[inset_0_2px_8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] text-xs space-y-1.5">
              <div className="flex justify-between text-slate-200">
                <span>Status Integrasi:</span>
                <span className={`font-bold ${userGoogleToken ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {userGoogleToken ? 'Terhubung (OAuth Ready)' : 'Belum Login Google'}
                </span>
              </div>
              <div className="flex justify-between text-slate-200">
                <span>Izin Akses:</span>
                <span className="text-slate-400 font-mono text-[10px]">spreadsheets & drive.file</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('keuangan')}
            className="glossy-btn relative z-10 w-full py-3 bg-gradient-to-b from-sky-400 via-blue-600 to-blue-700 hover:from-sky-300 hover:via-blue-500 hover:to-blue-600 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 border border-sky-200/40 shadow-[0_12px_28px_-6px_rgba(37,99,235,0.6)] cursor-pointer group"
          >
            <FileSpreadsheet className="w-4 h-4 relative z-10" />
            <span className="relative z-10">Buka Panel Ekspor Keuangan</span>
          </button>
        </div>

      </div>
      )}

      </div>
    </div>
  );
};
