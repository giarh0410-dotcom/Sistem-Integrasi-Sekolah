import React, { useState, useEffect } from 'react';
import { 
  LogOut, 
  CheckCircle2,
  AlertCircle,
  Database,
  RefreshCw,
  Check,
  FileSpreadsheet,
  Menu,
  X,
  ArrowLeft
} from 'lucide-react';
import { Role, SchoolSettings } from '../types/school';
import {
  FIREBASE_AUTHORIZED_DOMAINS_URL,
  GOOGLE_OAUTH_AUDIENCE_URL,
  googleSignIn,
  googleSignOut,
  isOAuthAccessBlockedError,
  isUnauthorizedDomainError
} from '../lib/firebase';
import {
  getSheetsDbConfig,
  hasSheetsAppsScriptBridge,
  hasSheetsOAuthToken,
  SheetsDatabaseConfig
} from '../lib/sheetsDatabase';
import {
  fetchServerDbStatus,
  getServerDbOverride,
  SERVER_OWNER_EMAIL
} from '../lib/serverDatabase';
import { GoogleSignInButton } from './GoogleSignInButton';

interface HeaderProps {
  currentRole: Role;
  setCurrentRole: (role: Role) => void;
  userGoogleToken: string;
  setUserGoogleToken: (token: string) => void;
  userEmail: string;
  setUserEmail: (email: string) => void;
  schoolSettings?: SchoolSettings;
  onLogout?: () => void;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  firebaseSyncStatus?: 'idle' | 'saving' | 'saved' | 'local' | 'error';
  colorTheme?: string;
  setColorTheme?: (theme: string) => void;
  onToggleMobileMenu?: () => void;
  isMobileMenuOpen?: boolean;
  mobileTitle?: string;
  onMobileBack?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  userGoogleToken,
  setUserGoogleToken,
  setUserEmail,
  schoolSettings,
  onLogout,
  theme,
  firebaseSyncStatus = 'idle',
  onToggleMobileMenu,
  isMobileMenuOpen = false,
  mobileTitle,
  onMobileBack
}) => {
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [authBanner, setAuthBanner] = useState<{
    type: 'success' | 'error';
    text: string;
    unauthorizedDomain?: boolean;
    oauthTestingBlocked?: boolean;
  } | null>(null);
  const [dbMode, setDbMode] = useState<'server-disk' | 'mongodb' | 'rtdb' | 'firestore'>('server-disk');
  const [sheetsConfig, setSheetsConfig] = useState<SheetsDatabaseConfig>(() => getSheetsDbConfig());
  const [sheetsAuthNeeded, setSheetsAuthNeeded] = useState(false);

  useEffect(() => {
    const syncSheetsState = () => {
      setSheetsConfig(getSheetsDbConfig());
    };
    const handleAuthRequired = () => {
      setSheetsAuthNeeded(true);
    };
    const handleAuthUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<{ accessToken?: string }>).detail;
      if (detail?.accessToken) {
        setSheetsAuthNeeded(false);
      }
    };
    window.addEventListener('edu-sheets-config-updated', syncSheetsState);
    window.addEventListener('edu-sheets-auth-required', handleAuthRequired);
    window.addEventListener('edu-sheets-auth-updated', handleAuthUpdated);
    return () => {
      window.removeEventListener('edu-sheets-config-updated', syncSheetsState);
      window.removeEventListener('edu-sheets-auth-required', handleAuthRequired);
      window.removeEventListener('edu-sheets-auth-updated', handleAuthUpdated);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const checkDbMode = async () => {
      const override = getServerDbOverride();
      if (override === 'firestore') {
        if (active) setDbMode('firestore');
        return;
      }
      try {
        const data = await fetchServerDbStatus();
        if (!active) return;
        const isEmptyEphemeralDisk =
          data.mode === 'server-disk' &&
          data.ephemeral === true &&
          (data.totalRecords ?? 0) === 0;
        if (override === 'auto' && isEmptyEphemeralDisk) {
          setDbMode('firestore');
          return;
        }
        if (data.connected && data.mode === 'firestore-mongodb') {
          setDbMode('mongodb');
        } else if (data.connected && data.mode === 'firebase-rtdb') {
          setDbMode('rtdb');
        } else if (data.connected && data.mode === 'server-disk') {
          setDbMode('server-disk');
        } else {
          setDbMode('firestore');
        }
      } catch {
        if (active) setDbMode('firestore');
      }
    };
    void checkDbMode();
    const handleEngineChanged = () => {
      void checkDbMode();
    };
    window.addEventListener('edu-server-engine-changed', handleEngineChanged);
    window.addEventListener('edu-server-url-changed', handleEngineChanged);
    const interval = setInterval(checkDbMode, 15000);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('edu-server-engine-changed', handleEngineChanged);
      window.removeEventListener('edu-server-url-changed', handleEngineChanged);
    };
  }, [firebaseSyncStatus, schoolSettings?.databaseMode, schoolSettings?.serverApiUrl]);

  const isSheetsEnabled = sheetsConfig.enabled || schoolSettings?.databaseMode === 'google_sheets';
  const hasOAuthToken = hasSheetsOAuthToken(userGoogleToken);
  const hasBridge = hasSheetsAppsScriptBridge();
  const sheetsConnected = isSheetsEnabled && (hasOAuthToken || hasBridge);
  const needsGoogleSignInForSheets = isSheetsEnabled && !hasOAuthToken && !hasBridge;

  const handleGoogleAuth = async () => {
    setLoadingAuth(true);
    setAuthBanner(null);
    try {
      if (hasOAuthToken) {
        await googleSignOut();
        setUserGoogleToken('');
        setAuthBanner({ type: 'success', text: 'Koneksi Google Sheets/Drive telah diputuskan.' });
      } else {
        const res = await googleSignIn();
        if (res?.accessToken) {
          setUserGoogleToken(res.accessToken);
          if (res.user?.email) {
            setUserEmail(res.user.email);
          }
          setSheetsAuthNeeded(false);
          setAuthBanner({
            type: 'success',
            text: `Terhubung ke Google Sheets & Drive sebagai ${res.user?.email || 'Akun Google'}.`
          });
        } else {
          setAuthBanner({
            type: 'error',
            text: 'Login Google dibatalkan atau diblokir mode Testing (Error 403). Tambahkan email ke Test users di Google Cloud Console atau pakai Server Terpusat / Apps Script.',
            oauthTestingBlocked: true,
          });
        }
      }
    } catch (err: any) {
      const unauthorized = isUnauthorizedDomainError(err);
      const oauthBlocked = isOAuthAccessBlockedError(err);
      setAuthBanner({
        type: 'error',
        text: err?.message || 'Gagal menghubungkan akun Google. Pastikan pop-up browser tidak diblokir.',
        unauthorizedDomain: unauthorized,
        oauthTestingBlocked: oauthBlocked,
      });
    } finally {
      setLoadingAuth(false);
      setTimeout(() => setAuthBanner(null), 10000);
    }
  };

  return (
    <header className={`${theme === 'light' ? 'bg-white text-slate-900 border-slate-200 shadow-sm' : 'bg-slate-950/60 backdrop-blur-2xl backdrop-saturate-150 text-white border-white/15 shadow-[0_14px_38px_-12px_rgba(2,6,23,0.88),inset_0_-1px_0_rgba(255,255,255,0.08)]'} border-b sticky top-0 z-40 relative transition-all duration-300`}>
      {theme === 'dark' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[1.5px] app-accent-line"
        />
      )}
      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-8 h-12 sm:h-16 flex items-center justify-between gap-2">
        
        {/* Brand & Mobile App Bar Left */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          {onMobileBack && mobileTitle ? (
            <button
              type="button"
              onClick={onMobileBack}
              aria-label="Kembali ke Beranda"
              className={`md:hidden shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                  : 'bg-white/[0.08] hover:bg-white/[0.14] text-slate-100 border-white/20'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : onToggleMobileMenu ? (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              aria-label={isMobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={isMobileMenuOpen}
              className={`hidden shrink-0 w-9 h-9 rounded-xl border items-center justify-center transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                  : 'bg-white/[0.08] hover:bg-white/[0.14] text-slate-100 border-white/20'
              }`}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          ) : null}

          {!(onMobileBack && mobileTitle) ? (
            schoolSettings?.logoUrl ? (
              <div className={`relative w-8 h-8 sm:w-10 sm:h-10 rounded-xl p-1 sm:p-1.5 border flex items-center justify-center shrink-0 overflow-hidden ${theme === 'light' ? 'bg-slate-100 border-slate-300 shadow-md' : 'bg-gradient-to-b from-white/25 via-white/10 to-white/[0.04] border-white/30 shadow-[0_8px_20px_rgba(2,6,23,0.55),inset_0_1.5px_1px_rgba(255,255,255,0.65)]'}`}>
                {theme === 'dark' && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent" />
                )}
                <img 
                  src={schoolSettings.logoUrl} 
                  alt="Logo Sekolah" 
                  referrerPolicy="no-referrer"
                  className="relative z-10 w-full h-full object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)]" 
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="%232563eb"/><text x="50" y="58" font-size="45" fill="white" text-anchor="middle" font-weight="bold">S</text></svg>';
                  }}
                />
              </div>
            ) : (
              <div className="glossy-icon-well app-accent-btn w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-bold text-white border shrink-0">
                {(schoolSettings?.namaAplikasi || schoolSettings?.namaSekolah || 'S').charAt(0).toUpperCase()}
              </div>
            )
          ) : (
            schoolSettings?.logoUrl && (
              <div className={`hidden md:flex relative w-10 h-10 rounded-xl p-1.5 border items-center justify-center shrink-0 overflow-hidden ${theme === 'light' ? 'bg-slate-100 border-slate-300 shadow-md' : 'bg-gradient-to-b from-white/25 via-white/10 to-white/[0.04] border-white/30 shadow-[0_8px_20px_rgba(2,6,23,0.55),inset_0_1.5px_1px_rgba(255,255,255,0.65)]'}`}>
                <img 
                  src={schoolSettings.logoUrl} 
                  alt="Logo Sekolah" 
                  referrerPolicy="no-referrer"
                  className="relative z-10 w-full h-full object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)]" 
                />
              </div>
            )
          )}

          <div className="min-w-0 flex-1">
            {onMobileBack && mobileTitle ? (
              <>
                <div className={`md:hidden font-bold text-sm tracking-tight truncate ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                  {mobileTitle}
                </div>
                <h1 className={`hidden md:flex font-semibold text-base tracking-tight uppercase items-center gap-2 leading-tight ${theme === 'light' ? 'text-slate-900' : 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'}`}>
                  <span className="truncate">{schoolSettings?.namaSekolah || 'EduPortal Pro'}</span>
                  <span className={`inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${theme === 'light' ? 'bg-blue-500/10 text-blue-700 border-blue-500/20' : 'app-accent-soft app-accent-text shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'}`}>
                    {schoolSettings?.namaAplikasi?.trim() || 'v2026'}
                  </span>
                </h1>
              </>
            ) : (
              <>
                <h1 className={`font-semibold text-[13px] sm:text-base tracking-tight uppercase flex items-center gap-2 leading-tight ${theme === 'light' ? 'text-slate-900' : 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'}`}>
                  <span className="truncate">{schoolSettings?.namaSekolah || 'EduPortal Pro'}</span>
                  <span className={`hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${theme === 'light' ? 'bg-blue-500/10 text-blue-700 border-blue-500/20' : 'app-accent-soft app-accent-text shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'}`}>
                    {schoolSettings?.namaAplikasi?.trim() || 'v2026'}
                  </span>
                </h1>
                <p className={`text-[10px] font-semibold flex sm:hidden items-center gap-1 tracking-wide truncate mt-0.5 ${theme === 'light' ? 'text-blue-600' : 'app-accent-text'}`}>
                  <span className="truncate">{schoolSettings?.namaAplikasi?.trim() || 'v2026'}</span>
                  {schoolSettings?.akreditasi && (
                    <>
                      <span aria-hidden="true" className="opacity-50 shrink-0">·</span>
                      <span className="shrink-0">Akreditasi {schoolSettings.akreditasi}</span>
                    </>
                  )}
                </p>
              </>
            )}
            <p className={`text-[12px] font-semibold hidden sm:flex items-center gap-1.5 tracking-wide truncate ${theme === 'light' ? 'text-blue-600' : 'app-accent-text'}`}>
              {schoolSettings?.namaYayasan?.trim() && (
                <>
                  <span className="truncate">{schoolSettings.namaYayasan.trim()}</span>
                  <span aria-hidden="true" className="opacity-50">·</span>
                </>
              )}
              <span className="shrink-0">
                {schoolSettings ? `Akreditasi ${schoolSettings.akreditasi}` : 'Sistem Informasi Manajemen Terpadu'}
              </span>
            </p>
          </div>
        </div>

        {/* Center/Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">

          {currentRole !== 'siswa' && (needsGoogleSignInForSheets || sheetsAuthNeeded) && (
            <div className="hidden sm:block">
              <GoogleSignInButton
                onClick={handleGoogleAuth}
                loading={loadingAuth}
                label="Sign in with Google"
              />
            </div>
          )}

          {/* Database Status Indicator */}
          <div 
            className={`px-2 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all backdrop-blur-md ${
              firebaseSyncStatus === 'saving'
                ? 'bg-gradient-to-b from-amber-500/20 to-amber-950/40 text-amber-300 border-amber-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                : firebaseSyncStatus === 'saved'
                ? 'bg-gradient-to-b from-emerald-500/20 to-emerald-950/40 text-emerald-300 border-emerald-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                : firebaseSyncStatus === 'local'
                ? 'bg-gradient-to-b from-cyan-500/20 to-slate-900/60 text-cyan-200 border-cyan-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                : firebaseSyncStatus === 'error'
                ? 'bg-gradient-to-b from-rose-500/20 to-rose-950/40 text-rose-300 border-rose-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                : isSheetsEnabled
                ? sheetsConnected
                  ? 'bg-gradient-to-b from-emerald-500/20 to-teal-950/50 text-emerald-300 border-emerald-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                  : 'bg-gradient-to-b from-amber-500/20 to-amber-950/40 text-amber-300 border-amber-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                : theme === 'light'
                ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-sm'
                : 'bg-gradient-to-b from-white/[0.11] via-sky-500/[0.10] to-slate-900/60 text-sky-300 border-white/20 shadow-[0_6px_18px_-6px_rgba(2,6,23,0.7),inset_0_1px_0_rgba(255,255,255,0.3)]'
            }`}
            title={
              isSheetsEnabled
                ? sheetsConnected
                  ? 'Mode Database Google Spreadsheet Aktif (Tanpa Batas Kuota Harian)'
                  : currentRole === 'siswa'
                  ? 'Sistem Ujian & Database Sekolah Aktif'
                  : 'Mode Database Spreadsheet aktif — klik Sign in with Google untuk menghubungkan Drive'
                : firebaseSyncStatus === 'local'
                ? 'Kuota tulis harian Firestore sedang penuh. Data disimpan di penyimpanan lokal.'
                : dbMode === 'mongodb'
                ? `Database Server Terpusat (${SERVER_OWNER_EMAIL} / MongoDB) aktif — semua perangkat dapat mengakses data dimanapun berada`
                : dbMode === 'rtdb'
                ? `Database Server Terpusat (${SERVER_OWNER_EMAIL} / Realtime DB) aktif — sinkronisasi lintas perangkat`
                : dbMode === 'server-disk'
                ? `Database Server Terpusat (${SERVER_OWNER_EMAIL}) aktif — semua data tersimpan di server & dapat diakses lintas perangkat`
                : 'Sistem Sinkronisasi Otomatis Cloud Firebase'
            }
          >
            {firebaseSyncStatus === 'saving' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span className="hidden md:inline">Menyimpan...</span>
              </>
            ) : firebaseSyncStatus === 'saved' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden md:inline">Tersimpan</span>
              </>
            ) : firebaseSyncStatus === 'local' ? (
              <>
                <Database className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden md:inline">Tersimpan Lokal</span>
              </>
            ) : firebaseSyncStatus === 'error' ? (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                <span className="hidden md:inline">Perlu Koneksi</span>
              </>
            ) : isSheetsEnabled ? (
              <>
                <FileSpreadsheet className={`w-3.5 h-3.5 ${sheetsConnected || currentRole === 'siswa' ? 'text-emerald-400' : 'text-amber-400'}`} />
                <span className="hidden md:inline">
                  {sheetsConnected
                    ? 'Spreadsheet Aktif'
                    : currentRole === 'siswa'
                    ? 'Portal CBT Aktif'
                    : 'Perlu Login Google'}
                </span>
              </>
            ) : (
              <>
                <Database className="w-3.5 h-3.5 text-sky-400" />
                <span className="hidden md:inline">
                  {dbMode === 'mongodb'
                    ? 'MongoDB Aktif'
                    : dbMode === 'rtdb'
                    ? 'RTDB Aktif'
                    : dbMode === 'server-disk'
                    ? 'Server Aktif'
                    : 'Firebase Aktif'}
                </span>
              </>
            )}
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                firebaseSyncStatus === 'saving' || (isSheetsEnabled && !sheetsConnected)
                  ? 'bg-amber-400'
                  : firebaseSyncStatus === 'saved'
                  ? 'bg-emerald-400'
                  : firebaseSyncStatus === 'local'
                  ? 'bg-cyan-400'
                  : firebaseSyncStatus === 'error'
                  ? 'bg-rose-400'
                  : 'bg-emerald-400'
              }`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                firebaseSyncStatus === 'saving' || (isSheetsEnabled && !sheetsConnected)
                  ? 'bg-amber-500'
                  : firebaseSyncStatus === 'saved'
                  ? 'bg-emerald-500'
                  : firebaseSyncStatus === 'local'
                  ? 'bg-cyan-400'
                  : firebaseSyncStatus === 'error'
                  ? 'bg-rose-500'
                  : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
              }`}></span>
            </span>
          </div>

          {/* Logout Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              className="glossy-btn flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 bg-gradient-to-b from-rose-500/30 via-red-800/55 to-red-950/80 hover:from-rose-500/45 hover:via-red-700/70 text-red-100 border border-rose-300/30 rounded-xl text-xs font-bold cursor-pointer"
              title="Keluar dari Akun / Kembali ke Halaman Login"
            >
              <LogOut className="w-3.5 h-3.5 relative z-10" />
              <span className="hidden sm:inline relative z-10">Keluar</span>
            </button>
          )}

        </div>
      </div>

      {/* Auth Status Notification Banner */}
      {authBanner && (
        <div className={`${authBanner.type === 'error' ? 'bg-rose-950/90 text-rose-200 border-rose-800' : 'bg-emerald-950/90 text-emerald-200 border-emerald-800'} text-xs px-4 py-2 border-t flex items-center justify-between max-w-[1400px] mx-auto`}>
          <div className="flex items-center gap-2 flex-wrap">
            {authBanner.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{authBanner.text}</span>
            {authBanner.unauthorizedDomain && (
              <a
                href={FIREBASE_AUTHORIZED_DOMAINS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold text-white hover:text-rose-100 ml-1"
              >
                Buka Authorized Domains Firebase
              </a>
            )}
            {authBanner.oauthTestingBlocked && (
              <a
                href={GOOGLE_OAUTH_AUDIENCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-bold text-white hover:text-rose-100 ml-1"
              >
                Tambah Test Users di Google Cloud
              </a>
            )}
          </div>
          <button onClick={() => setAuthBanner(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}
    </header>
  );
};
