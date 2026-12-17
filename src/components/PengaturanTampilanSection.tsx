import React, { useEffect, useRef, useState } from 'react';
import {
  Palette,
  Layout,
  Sparkles,
  Building2,
  Image as ImageIcon,
  Upload,
  RotateCcw,
  Save,
  Eye,
  Check,
  Monitor,
  Sliders,
  Type,
  PanelLeft,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { SchoolSettings } from '../types/school';
import {
  PRIMARY_COLOR_PRESETS,
  SIDEBAR_COLOR_PRESETS,
  BANNER_PRESETS,
  DEFAULT_PRIMARY_HEX,
  DEFAULT_SIDEBAR_HEX,
  normalizeHexColor,
  isLightHexColor,
  applyAppearanceCssVariables,
  mapHexToDashboardColorTheme
} from '../lib/appearancePresets';
import { compressImageFile } from '../utils/imageCompressor';
import { INITIAL_SCHOOL_SETTINGS } from '../data/mockData';

interface PengaturanTampilanSectionProps {
  formData: SchoolSettings;
  setFormData: React.Dispatch<React.SetStateAction<SchoolSettings>>;
  schoolSettings: SchoolSettings;
  setSchoolSettings: React.Dispatch<React.SetStateAction<SchoolSettings>>;
  setColorTheme?: (theme: string) => void;
  onSaved?: () => void;
}

export const PengaturanTampilanSection: React.FC<PengaturanTampilanSectionProps> = ({
  formData,
  setFormData,
  schoolSettings,
  setSchoolSettings,
  setColorTheme,
  onSaved
}) => {
  const bannerFileInputRef = useRef<HTMLInputElement>(null);
  const [uploadInfo, setUploadInfo] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'login' | 'workspace'>('login');

  const currentPrimaryHex = normalizeHexColor(formData.warnaUtama, DEFAULT_PRIMARY_HEX);
  const currentSidebarHex = normalizeHexColor(formData.warnaSidebar, DEFAULT_SIDEBAR_HEX);
  const sidebarIsLight = isLightHexColor(currentSidebarHex);
  const bannerMode = formData.loginBannerMode || (formData.loginBannerUrl ? 'split_card' : 'ambient');
  const overlayOpacity = typeof formData.loginBannerOverlayOpacity === 'number'
    ? formData.loginBannerOverlayOpacity
    : 58;

  // Live preview CSS variables on root while editing, revert to saved settings on unmount
  useEffect(() => {
    applyAppearanceCssVariables(formData);
    return () => {
      applyAppearanceCssVariables(schoolSettings);
    };
  }, [
    formData.warnaUtama,
    formData.warnaSidebar,
    formData.loginBannerOverlayOpacity,
    schoolSettings
  ]);

  const updateField = <K extends keyof SchoolSettings>(field: K, value: SchoolSettings[K]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploadInfo(null);

    if (!file.type.startsWith('image/')) {
      setUploadError('Mohon pilih file gambar yang valid (PNG, JPG, WEBP, atau SVG).');
      if (e.target) e.target.value = '';
      return;
    }

    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 1280,
        maxHeight: 720,
        quality: 0.78,
        mimeType: 'image/jpeg',
        targetMaxKB: 140
      });
      setFormData(prev => ({
        ...prev,
        loginBannerUrl: compressed.dataUrl,
        loginBannerMode: prev.loginBannerMode === 'ambient' || !prev.loginBannerMode ? 'split_card' : prev.loginBannerMode
      }));
      setUploadInfo(
        `Banner berhasil dikompresi (${compressed.formattedOriginal} → ${compressed.formattedCompressed}). Klik Simpan untuk menerapkan.`
      );
    } catch {
      setUploadError('Gagal memproses file gambar banner. Coba gunakan gambar lain.');
    }
    if (e.target) e.target.value = '';
  };

  const handleSaveAppearance = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPrimary = normalizeHexColor(formData.warnaUtama, DEFAULT_PRIMARY_HEX);
    const cleanedSidebar = normalizeHexColor(formData.warnaSidebar, DEFAULT_SIDEBAR_HEX);
    const nextSettings: SchoolSettings = {
      ...schoolSettings,
      ...formData,
      namaAplikasi: (formData.namaAplikasi || '').trim() || INITIAL_SCHOOL_SETTINGS.namaAplikasi,
      namaYayasan: (formData.namaYayasan || '').trim(),
      warnaUtama: cleanedPrimary,
      warnaSidebar: cleanedSidebar,
      loginTitle: (formData.loginTitle || '').trim(),
      loginSubtitle: (formData.loginSubtitle || '').trim() || 'Masuk untuk mengakses sistem sekolah',
      loginKicker: (formData.loginKicker || '').trim() || 'Portal Akademik',
      loginShowYayasan: formData.loginShowYayasan !== false,
      loginShowLogo: formData.loginShowLogo !== false,
      loginFooterText: (formData.loginFooterText || '').trim() || 'Gie Technologi',
      loginBannerUrl: (formData.loginBannerUrl || '').trim(),
      loginBannerMode: formData.loginBannerMode || (formData.loginBannerUrl ? 'split_card' : 'ambient'),
      loginBannerTitle: (formData.loginBannerTitle || '').trim(),
      loginBannerSubtitle: (formData.loginBannerSubtitle || '').trim(),
      loginBannerOverlayOpacity: Math.max(20, Math.min(85, Number(overlayOpacity) || 58)),
      adminPasswordHash: schoolSettings.adminPasswordHash,
      adminPasswordUpdatedAt: schoolSettings.adminPasswordUpdatedAt
    };

    setFormData(nextSettings);
    setSchoolSettings(nextSettings);
    applyAppearanceCssVariables(nextSettings);
    if (setColorTheme) {
      setColorTheme(mapHexToDashboardColorTheme(cleanedPrimary));
    }
    setUploadInfo(null);
    if (onSaved) onSaved();
  };

  const handleResetDefaults = () => {
    setFormData(prev => ({
      ...prev,
      namaAplikasi: INITIAL_SCHOOL_SETTINGS.namaAplikasi,
      namaYayasan: INITIAL_SCHOOL_SETTINGS.namaYayasan,
      warnaUtama: INITIAL_SCHOOL_SETTINGS.warnaUtama,
      warnaSidebar: INITIAL_SCHOOL_SETTINGS.warnaSidebar,
      loginTitle: INITIAL_SCHOOL_SETTINGS.loginTitle,
      loginSubtitle: INITIAL_SCHOOL_SETTINGS.loginSubtitle,
      loginKicker: INITIAL_SCHOOL_SETTINGS.loginKicker,
      loginShowYayasan: INITIAL_SCHOOL_SETTINGS.loginShowYayasan,
      loginShowLogo: INITIAL_SCHOOL_SETTINGS.loginShowLogo,
      loginFooterText: INITIAL_SCHOOL_SETTINGS.loginFooterText,
      loginBannerUrl: INITIAL_SCHOOL_SETTINGS.loginBannerUrl,
      loginBannerMode: INITIAL_SCHOOL_SETTINGS.loginBannerMode,
      loginBannerTitle: INITIAL_SCHOOL_SETTINGS.loginBannerTitle,
      loginBannerSubtitle: INITIAL_SCHOOL_SETTINGS.loginBannerSubtitle,
      loginBannerOverlayOpacity: INITIAL_SCHOOL_SETTINGS.loginBannerOverlayOpacity
    }));
    setUploadInfo('Pengaturan tampilan dikembalikan ke bawaan. Klik Simpan untuk menerapkan secara permanen.');
    setUploadError(null);
  };

  const previewAppName = (formData.namaAplikasi || '').trim() || 'Sisma Pro Integrated';
  const previewYayasan = (formData.namaYayasan || '').trim();
  const previewLoginKicker = (formData.loginKicker || '').trim() || 'Portal Akademik';
  const previewLoginTitle = (formData.loginTitle || '').trim() || formData.namaSekolah || 'Nama Sekolah';
  const previewLoginSubtitle = (formData.loginSubtitle || '').trim() || 'Masuk untuk mengakses sistem sekolah';
  const previewLoginFooter = (formData.loginFooterText || '').trim() || 'Gie Technologi';
  const previewBannerTitle = (formData.loginBannerTitle || '').trim() || 'Selamat Datang di Portal Akademik Terpadu';
  const previewBannerSubtitle =
    (formData.loginBannerSubtitle || '').trim() ||
    'Akses layanan absensi, ujian CBT, rapor digital, dan administrasi sekolah dalam satu platform.';
  const showYayasanOnLogin = formData.loginShowYayasan !== false && Boolean(previewYayasan);
  const showLogoOnLogin = formData.loginShowLogo !== false;

  return (
    <form onSubmit={handleSaveAppearance} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 7 Columns: Appearance & Branding Controls */}
      <div className="xl:col-span-7 space-y-6">
        {/* Card 1: Identitas Aplikasi & Yayasan */}
        <section className="bg-[#121212] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 app-accent-text" />
              Identitas Aplikasi &amp; Yayasan
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Sesuaikan nama platform aplikasi dan nama yayasan penyelenggara yang tampil di header, halaman login, dan footer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Nama Aplikasi
              </label>
              <input
                type="text"
                value={formData.namaAplikasi || ''}
                onChange={(e) => updateField('namaAplikasi', e.target.value)}
                placeholder="Sisma Pro Integrated"
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Tampil pada judul tab browser, header, dan footer aplikasi.
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Nama Yayasan
              </label>
              <input
                type="text"
                value={formData.namaYayasan || ''}
                onChange={(e) => updateField('namaYayasan', e.target.value)}
                placeholder="Yayasan Pendidikan Islam Al Fakhir"
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Tampil di bawah identitas sekolah pada header, login, dan footer.
              </span>
            </div>
          </div>
        </section>

        {/* Card 2: Warna Utama & Warna Sidebar */}
        <section className="bg-[#121212] border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Palette className="w-4 h-4 app-accent-text" />
              Tema Warna Aplikasi &amp; Sidebar
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Pilih palet warna utama untuk tombol aksi/sorotan menu dan warna latar belakang sidebar navigasi.
            </p>
          </div>

          {/* Primary Color */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 app-accent-text" />
                Warna Utama Aplikasi
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {currentPrimaryHex.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PRIMARY_COLOR_PRESETS.map((preset) => {
                const isSelected = currentPrimaryHex === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateField('warnaUtama', preset.hex)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-white/50 text-white shadow-sm'
                        : 'bg-[#181818] border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-lg shrink-0 flex items-center justify-center border border-white/25 ${preset.swatchClass}`}>
                      {isSelected && <Check className="w-3 h-3 text-white drop-shadow" />}
                    </span>
                    <span className="text-[11px] font-semibold truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="text-[11px] text-slate-400 font-semibold">Warna Kustom:</label>
              <div className="flex items-center gap-2 bg-[#181818] border border-slate-700 rounded-xl px-2.5 py-1.5">
                <input
                  type="color"
                  aria-label="Pilih warna utama kustom"
                  value={currentPrimaryHex}
                  onChange={(e) => updateField('warnaUtama', e.target.value)}
                  className="w-7 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <input
                  type="text"
                  value={formData.warnaUtama || currentPrimaryHex}
                  onChange={(e) => updateField('warnaUtama', e.target.value)}
                  placeholder="#0284c7"
                  maxLength={7}
                  className="w-20 bg-transparent text-xs font-mono uppercase text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Sidebar Color */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <PanelLeft className="w-3.5 h-3.5 app-accent-text" />
                Warna Latar Sidebar
              </label>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>{sidebarIsLight ? 'Mode Teks Gelap Otomatis' : 'Mode Teks Terang Otomatis'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{currentSidebarHex.toUpperCase()}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SIDEBAR_COLOR_PRESETS.map((preset) => {
                const isSelected = currentSidebarHex === preset.hex.toLowerCase();
                const presetLight = isLightHexColor(preset.hex);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateField('warnaSidebar', preset.hex)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-white/50 text-white shadow-sm'
                        : 'bg-[#181818] border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-lg shrink-0 flex items-center justify-center border border-slate-500/40 ${preset.swatchClass}`}>
                      {isSelected && <Check className={`w-3 h-3 ${presetLight ? 'text-slate-900' : 'text-white'}`} />}
                    </span>
                    <span className="text-[11px] font-semibold truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="text-[11px] text-slate-400 font-semibold">Warna Sidebar Kustom:</label>
              <div className="flex items-center gap-2 bg-[#181818] border border-slate-700 rounded-xl px-2.5 py-1.5">
                <input
                  type="color"
                  aria-label="Pilih warna sidebar kustom"
                  value={currentSidebarHex}
                  onChange={(e) => updateField('warnaSidebar', e.target.value)}
                  className="w-7 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                />
                <input
                  type="text"
                  value={formData.warnaSidebar || currentSidebarHex}
                  onChange={(e) => updateField('warnaSidebar', e.target.value)}
                  placeholder="#09152b"
                  maxLength={7}
                  className="w-20 bg-transparent text-xs font-mono uppercase text-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Card 3: Identitas pada Halaman Login */}
        <section className="bg-[#121212] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Type className="w-4 h-4 app-accent-text" />
              Identitas pada Halaman Login
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Atur judul portal, deskripsi, tampilan logo/yayasan, dan teks footer yang terlihat sebelum pengguna masuk.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Label Atas / Kicker Portal
              </label>
              <input
                type="text"
                value={formData.loginKicker || ''}
                onChange={(e) => updateField('loginKicker', e.target.value)}
                placeholder="Portal Akademik"
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Judul Utama Halaman Login
              </label>
              <input
                type="text"
                value={formData.loginTitle || ''}
                onChange={(e) => updateField('loginTitle', e.target.value)}
                placeholder={formData.namaSekolah || 'Gunakan Nama Sekolah'}
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Kosongkan untuk otomatis menampilkan Nama Sekolah.
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Subjudul / Ajakan Masuk
              </label>
              <input
                type="text"
                value={formData.loginSubtitle || ''}
                onChange={(e) => updateField('loginSubtitle', e.target.value)}
                placeholder="Masuk untuk mengakses sistem sekolah"
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Teks Footer Halaman Login
              </label>
              <input
                type="text"
                value={formData.loginFooterText || ''}
                onChange={(e) => updateField('loginFooterText', e.target.value)}
                placeholder="Gie Technologi"
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center gap-3 p-3 rounded-xl bg-[#181818] border border-slate-800 cursor-pointer hover:border-slate-600 transition-colors">
              <input
                type="checkbox"
                checked={formData.loginShowLogo !== false}
                onChange={(e) => updateField('loginShowLogo', e.target.checked)}
                className="w-4 h-4 rounded accent-sky-500 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-white block">Tampilkan Logo Sekolah</span>
                <span className="text-[11px] text-slate-400 block">Menampilkan emblem logo pada kartu login.</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl bg-[#181818] border border-slate-800 cursor-pointer hover:border-slate-600 transition-colors">
              <input
                type="checkbox"
                checked={formData.loginShowYayasan !== false}
                onChange={(e) => updateField('loginShowYayasan', e.target.checked)}
                className="w-4 h-4 rounded accent-sky-500 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-white block">Tampilkan Nama Yayasan</span>
                <span className="text-[11px] text-slate-400 block">Menampilkan nama yayasan di halaman login.</span>
              </div>
            </label>
          </div>
        </section>

        {/* Card 4: Atur Banner Login */}
        <section className="bg-[#121212] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ImageIcon className="w-4 h-4 app-accent-text" />
              Atur Banner Halaman Login
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Unggah foto sekolah, pilih preset visual, atur posisi tata letak banner, serta teks sambutan pada halaman login.
            </p>
          </div>

          {/* Banner Layout Mode */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">Tata Letak Banner Login</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                {
                  id: 'split_card' as const,
                  title: 'Banner Samping',
                  desc: 'Kartu 2 kolom: foto di kiri & form di kanan.'
                },
                {
                  id: 'background' as const,
                  title: 'Latar Penuh',
                  desc: 'Banner memenuhi layar belakang login.'
                },
                {
                  id: 'ambient' as const,
                  title: 'Kartu Ringkas',
                  desc: 'Banner di atas kartu atau efek cahaya kaca.'
                }
              ].map((opt) => {
                const active = bannerMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('loginBannerMode', opt.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'app-accent-soft text-white border-sky-400/60'
                        : 'bg-[#181818] border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{opt.title}</span>
                      {active && <Check className="w-3.5 h-3.5 app-accent-text shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preset Banner Gallery */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-300 block">Pilih Preset Banner Bawaan</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BANNER_PRESETS.map((preset) => {
                const isSelected = (formData.loginBannerUrl || '') === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setUploadError(null);
                      setFormData(prev => ({
                        ...prev,
                        loginBannerUrl: preset.url,
                        loginBannerMode:
                          preset.url && (!prev.loginBannerMode || prev.loginBannerMode === 'ambient')
                            ? 'split_card'
                            : prev.loginBannerMode || 'ambient'
                      }));
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      isSelected
                        ? 'app-accent-soft border-sky-400/70 text-white'
                        : 'bg-[#181818] border-slate-800 hover:border-slate-600 text-slate-300'
                    }`}
                  >
                    <div className="w-16 h-11 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-slate-900 flex items-center justify-center">
                      {preset.url ? (
                        <img
                          src={preset.url}
                          alt={preset.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Sparkles className="w-5 h-5 app-accent-text" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate flex items-center justify-between gap-1">
                        <span className="truncate">{preset.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 app-accent-text shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">{preset.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upload & Custom URL */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <input
              ref={bannerFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleBannerUpload}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => bannerFileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5 app-accent-text" />
                Unggah Foto Banner Sendiri
              </button>
              {formData.loginBannerUrl && (
                <button
                  type="button"
                  onClick={() => {
                    updateField('loginBannerUrl', '');
                    setUploadInfo(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 border border-rose-500/30 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Hapus Gambar Banner
                </button>
              )}
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 block mb-1">
                Atau URL Gambar Banner Eksternal
              </label>
              <input
                type="text"
                value={formData.loginBannerUrl || ''}
                onChange={(e) => updateField('loginBannerUrl', e.target.value)}
                placeholder="https://sekolah.sch.id/banner-kampus.jpg"
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            {uploadInfo && (
              <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/35 text-emerald-200 text-xs flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{uploadInfo}</span>
              </div>
            )}
            {uploadError && (
              <div className="p-3 rounded-xl bg-rose-950/35 border border-rose-500/35 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}
          </div>

          {/* Banner Copy & Scrim Slider */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Judul Sambutan Banner
              </label>
              <input
                type="text"
                value={formData.loginBannerTitle || ''}
                onChange={(e) => updateField('loginBannerTitle', e.target.value)}
                placeholder="Selamat Datang di Portal Akademik Terpadu"
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 app-accent-text" />
                  Kegelapan Overlay Banner
                </span>
                <span className="font-mono tabular-nums text-slate-400">{overlayOpacity}%</span>
              </label>
              <input
                type="range"
                min={20}
                max={85}
                step={2}
                value={overlayOpacity}
                onChange={(e) => updateField('loginBannerOverlayOpacity', Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer mt-2"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-xs font-bold text-slate-300 block mb-1.5">
                Teks Keterangan Banner
              </label>
              <textarea
                rows={2}
                value={formData.loginBannerSubtitle || ''}
                onChange={(e) => updateField('loginBannerSubtitle', e.target.value)}
                placeholder="Akses layanan absensi, ujian CBT, rapor digital, dan administrasi sekolah dalam satu platform."
                className="w-full p-2.5 bg-[#181818] border border-slate-700 rounded-xl text-xs font-semibold text-white focus:border-sky-500 focus:outline-none resize-none"
              />
            </div>
          </div>
        </section>

        {/* Form Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#121212] border border-slate-800 rounded-2xl">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset ke Bawaan
          </button>

          <button
            type="submit"
            className="app-accent-btn px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all"
          >
            <Save className="w-4 h-4" />
            Simpan Pengaturan Tampilan
          </button>
        </div>
      </div>

      {/* Right 5 Columns: Sticky Live Preview */}
      <div className="xl:col-span-5 xl:sticky xl:top-24 space-y-4">
        <div className="bg-[#121212] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Eye className="w-4 h-4 app-accent-text" />
              Pratinjau Langsung
            </h3>
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewTab('login')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  previewTab === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Halaman Login
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab('workspace')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  previewTab === 'workspace' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Header &amp; Sidebar
              </button>
            </div>
          </div>

          {previewTab === 'login' ? (
            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-gradient-to-br from-[#050b18] via-[#09152b] to-[#040812] relative min-h-[340px] flex items-center justify-center p-4">
              {/* Background banner when mode === 'background' */}
              {formData.loginBannerUrl && bannerMode === 'background' && (
                <>
                  <img
                    src={formData.loginBannerUrl}
                    alt="Preview Banner Background"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 app-login-scrim" />
                </>
              )}

              <div className={`relative z-10 w-full ${bannerMode === 'split_card' && formData.loginBannerUrl ? 'grid grid-cols-12 rounded-2xl overflow-hidden border border-white/20 bg-slate-950/75 backdrop-blur-xl shadow-2xl' : 'max-w-xs rounded-2xl overflow-hidden border border-white/20 bg-slate-900/80 backdrop-blur-xl shadow-2xl'}`}>
                {/* Left split banner column */}
                {bannerMode === 'split_card' && formData.loginBannerUrl && (
                  <div className="col-span-5 relative min-h-[260px] flex flex-col justify-end p-3.5 text-white">
                    <img
                      src={formData.loginBannerUrl}
                      alt="Preview Split Banner"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 app-login-scrim" />
                    <div className="relative z-10 space-y-1">
                      {showYayasanOnLogin && (
                        <div className="text-[9px] font-semibold app-accent-text truncate">
                          {previewYayasan}
                        </div>
                      )}
                      <div className="text-xs font-bold leading-snug line-clamp-2">
                        {previewBannerTitle}
                      </div>
                      <p className="text-[9px] text-slate-200/85 line-clamp-3 leading-relaxed">
                        {previewBannerSubtitle}
                      </p>
                    </div>
                  </div>
                )}

                {/* Right or single card */}
                <div className={`${bannerMode === 'split_card' && formData.loginBannerUrl ? 'col-span-7' : ''} flex flex-col`}>
                  {/* Ambient top banner strip when mode === 'ambient' and banner image set */}
                  {bannerMode === 'ambient' && formData.loginBannerUrl && (
                    <div className="relative h-24 w-full overflow-hidden">
                      <img
                        src={formData.loginBannerUrl}
                        alt="Preview Card Banner"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 app-login-scrim" />
                      <div className="absolute inset-x-3 bottom-2 z-10 text-white">
                        <div className="text-[10px] font-bold leading-tight truncate">{previewBannerTitle}</div>
                      </div>
                    </div>
                  )}

                  <div className="p-4 space-y-3.5">
                    <div className="flex items-center gap-2.5 pb-2.5 border-b border-white/15">
                      {showLogoOnLogin && (
                        <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/25 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                          {formData.logoUrl ? (
                            <img src={formData.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="w-full h-full object-contain" />
                          ) : (
                            <Building2 className="w-4 h-4 text-white" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold app-accent-text truncate">
                          {previewLoginKicker}
                          {showYayasanOnLogin && !(bannerMode === 'split_card' && formData.loginBannerUrl) && (
                            <> · {previewYayasan}</>
                          )}
                        </div>
                        <div className="text-xs font-bold text-white truncate">{previewLoginTitle}</div>
                        <div className="text-[9px] text-slate-300/80 truncate">{previewLoginSubtitle}</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="h-7 rounded-lg bg-slate-950/60 border border-white/15 px-2.5 flex items-center text-[10px] text-slate-400">
                        Username atau Email
                      </div>
                      <div className="h-7 rounded-lg bg-slate-950/60 border border-white/15 px-2.5 flex items-center text-[10px] text-slate-400">
                        ••••••••••
                      </div>
                      <div className="app-accent-btn h-8 rounded-lg flex items-center justify-center text-[11px] font-bold">
                        Masuk ke Dashboard
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[9px] text-slate-400">
                      <span className="truncate">{previewLoginFooter}</span>
                      <span className="shrink-0 truncate max-w-[110px]">{previewAppName}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 p-3 space-y-3">
              {/* Mini Header Preview */}
              <div className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/20 p-1 shrink-0 flex items-center justify-center">
                    {formData.logoUrl ? (
                      <img src={formData.logoUrl} alt="Logo" referrerPolicy="no-referrer" className="w-full h-full object-contain" />
                    ) : (
                      <Monitor className="w-3.5 h-3.5 text-white" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-white truncate flex items-center gap-1.5">
                      <span className="truncate">{formData.namaSekolah || 'Nama Sekolah'}</span>
                      <span className="text-[9px] font-semibold app-accent-soft px-1.5 py-0.5 rounded border shrink-0">
                        {previewAppName}
                      </span>
                    </div>
                    <div className="text-[9px] app-accent-text truncate">
                      {previewYayasan ? `${previewYayasan} · Akreditasi ${formData.akreditasi || 'A'}` : `Akreditasi ${formData.akreditasi || 'A'}`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mini Sidebar + Content Preview */}
              <div className="grid grid-cols-12 gap-2.5">
                <div className={`col-span-5 rounded-xl border p-2.5 space-y-1.5 app-sidebar-surface ${sidebarIsLight ? 'text-slate-800' : 'text-slate-200'}`}>
                  <div className={`text-[9px] font-bold uppercase px-1 ${sidebarIsLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Sidebar Menu
                  </div>
                  <div className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border app-sidebar-active-item ${sidebarIsLight ? 'text-slate-900' : 'text-white'}`}>
                    Dashboard Overview
                  </div>
                  <div className={`px-2.5 py-1.5 rounded-lg text-[10px] font-medium ${sidebarIsLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Database Sekolah
                  </div>
                  <div className={`px-2.5 py-1.5 rounded-lg text-[10px] font-medium ${sidebarIsLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    Pengaturan Sekolah
                  </div>
                </div>
                <div className="col-span-7 rounded-xl border border-white/10 bg-slate-900/60 p-3 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-white">Konten Workspace</div>
                    <p className="text-[10px] text-slate-400 leading-snug">
                      Tombol utama, tab aktif, dan indikator mengikuti warna utama pilihan Anda.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="app-accent-btn px-3 py-1.5 rounded-lg text-[10px] font-bold">
                      Tombol Aksi
                    </span>
                    <span className="app-accent-soft px-2.5 py-1 rounded-lg text-[10px] font-semibold border app-accent-text">
                      Sorotan
                    </span>
                  </div>
                </div>
              </div>

              {/* Mini Footer Preview */}
              <div className="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-center text-[9px] text-slate-400 uppercase tracking-wider">
                © 2026 {previewAppName} {previewYayasan ? `· ${previewYayasan}` : ''}
              </div>
            </div>
          )}
        </div>
      </div>
    </form>
  );
};
