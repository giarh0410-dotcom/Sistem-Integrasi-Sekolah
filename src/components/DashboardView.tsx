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
  Users
} from 'lucide-react';
import { Siswa, Guru, Staf, AbsensiGuru, AbsensiSiswaHarian, TagihanKeuangan, UjianCBT, Role, SchoolSettings, SubTab } from '../types/school';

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
  colorTheme?: string;
  schoolSettings?: SchoolSettings;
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
  colorTheme = 'emerald',
  schoolSettings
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

  return (
    <div className="space-y-6">
      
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
  );
};
