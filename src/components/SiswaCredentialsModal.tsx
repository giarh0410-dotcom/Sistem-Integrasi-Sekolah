import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  KeyRound,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X
} from 'lucide-react';
import { Siswa } from '../types/school';
import {
  generateSiswaCredentialsBatch,
  PasswordPattern,
  UsernamePattern
} from '../lib/credentialGenerator';
import {
  exportSiswaCredentialsToCsv,
  exportSiswaCredentialsToExcel
} from '../lib/exportSiswa';

interface SiswaCredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  siswaList: Siswa[];
  filteredSiswa: Siswa[];
  selectedSiswaIds: string[];
  isFiltered: boolean;
  onApplyCredentials: (updatedList: Siswa[], summaryMessage: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

type CredentialScope = 'missing' | 'selected' | 'filtered' | 'all';

const USERNAME_PATTERNS: Array<{
  id: UsernamePattern;
  label: string;
  example: string;
}> = [
  { id: 'nama_titik', label: 'Nama Depan.Belakang', example: 'abidzar.bilal' },
  { id: 'nama_nisn4', label: 'Nama + 4 Digit NISN', example: 'abidzar0112' },
  { id: 'nisn', label: 'NISN Siswa', example: '133300112' },
  { id: 'nis', label: 'NIS Siswa', example: '26270001' },
  { id: 'prefix_nis', label: 'Prefix + NIS', example: 'cbt.26270001' }
];

const PASSWORD_PATTERNS: Array<{
  id: PasswordPattern;
  label: string;
  example: string;
}> = [
  { id: 'acak_aman', label: 'Acak Aman (6 Karakter)', example: 'Ak7mP2' },
  { id: 'angka_6', label: 'PIN Angka (6 Digit)', example: '482915' },
  { id: 'tanggal_lahir', label: 'Tanggal Lahir (DDMMYYYY)', example: '29112013' },
  { id: 'nisn_6', label: '6 Digit Terakhir NISN', example: '300112' },
  { id: 'kustom', label: 'Password Standar Kustom', example: 'alfakhir2026' }
];

export const SiswaCredentialsModal: React.FC<SiswaCredentialsModalProps> = ({
  isOpen,
  onClose,
  siswaList,
  filteredSiswa,
  selectedSiswaIds,
  isFiltered,
  onApplyCredentials,
  onNotify
}) => {
  const missingStudents = useMemo(
    () => siswaList.filter(s => !s.username?.trim() || !s.password?.trim()),
    [siswaList]
  );

  const completeCount = siswaList.length - missingStudents.length;

  const [scope, setScope] = useState<CredentialScope>('missing');
  const [usernamePattern, setUsernamePattern] = useState<UsernamePattern>('nama_titik');
  const [passwordPattern, setPasswordPattern] = useState<PasswordPattern>('acak_aman');
  const [customPrefix, setCustomPrefix] = useState('siswa');
  const [customPassword, setCustomPassword] = useState('alfakhir2026');
  const [overwriteUsername, setOverwriteUsername] = useState(false);
  const [overwritePassword, setOverwritePassword] = useState(false);
  const [seedCounter, setSeedCounter] = useState(1);
  const [previewSearch, setPreviewSearch] = useState('');
  const [showPasswords, setShowPasswords] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [appliedSummary, setAppliedSummary] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);

  // Initialize sensible defaults whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setAppliedSummary('');
    setPreviewSearch('');
    setSeedCounter(prev => prev + 1);
    if (selectedSiswaIds.length > 0) {
      setScope('selected');
      const selectedSet = new Set(selectedSiswaIds);
      const selectedAllHaveCreds = siswaList
        .filter(s => selectedSet.has(s.id))
        .every(s => s.username?.trim() && s.password?.trim());
      setOverwriteUsername(selectedAllHaveCreds);
      setOverwritePassword(selectedAllHaveCreds);
    } else if (missingStudents.length > 0) {
      setScope('missing');
      setOverwriteUsername(false);
      setOverwritePassword(false);
    } else {
      setScope('all');
      setOverwriteUsername(false);
      setOverwritePassword(true);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleScopeChange = (nextScope: CredentialScope) => {
    setScope(nextScope);
    setAppliedSummary('');
    if (nextScope === 'missing') {
      setOverwriteUsername(false);
      setOverwritePassword(false);
    } else if (nextScope === 'selected') {
      const selectedSet = new Set(selectedSiswaIds);
      const allComplete = siswaList
        .filter(s => selectedSet.has(s.id))
        .every(s => s.username?.trim() && s.password?.trim());
      if (allComplete) {
        setOverwriteUsername(true);
        setOverwritePassword(true);
      }
    } else if (nextScope === 'filtered') {
      const allComplete = filteredSiswa.every(s => s.username?.trim() && s.password?.trim());
      if (allComplete) {
        setOverwriteUsername(true);
        setOverwritePassword(true);
      }
    }
  };

  const targetStudents = useMemo(() => {
    if (scope === 'missing') return missingStudents;
    if (scope === 'selected') {
      const selectedSet = new Set(selectedSiswaIds);
      return siswaList.filter(s => selectedSet.has(s.id));
    }
    if (scope === 'filtered') return filteredSiswa;
    return siswaList;
  }, [scope, missingStudents, selectedSiswaIds, siswaList, filteredSiswa]);

  const targetIds = useMemo(
    () => new Set(targetStudents.map(s => s.id)),
    [targetStudents]
  );

  // Compute deterministic-per-seed preview + update payload
  const batchResult = useMemo(() => {
    if (!isOpen) {
      return {
        updatedList: siswaList,
        previewItems: [],
        updatedCount: 0,
        usernameUpdatedCount: 0,
        passwordUpdatedCount: 0
      };
    }
    return generateSiswaCredentialsBatch(siswaList, targetIds, {
      usernamePattern,
      passwordPattern,
      customPrefix,
      customPassword,
      passwordLength: 6,
      overwriteUsername,
      overwritePassword,
      saltSeed: seedCounter
    });
  }, [
    isOpen,
    siswaList,
    targetIds,
    usernamePattern,
    passwordPattern,
    customPrefix,
    customPassword,
    overwriteUsername,
    overwritePassword,
    seedCounter
  ]);

  const filteredPreviewItems = useMemo(() => {
    const q = previewSearch.trim().toLowerCase();
    if (!q) return batchResult.previewItems;
    return batchResult.previewItems.filter(
      item =>
        item.nama.toLowerCase().includes(q) ||
        item.kelas.toLowerCase().includes(q) ||
        item.nisn.toLowerCase().includes(q) ||
        item.newUsername.toLowerCase().includes(q)
    );
  }, [batchResult.previewItems, previewSearch]);

  if (!isOpen) return null;

  const handleCopyRow = async (siswaId: string, username: string, password: string) => {
    const text = `Username: ${username} | Password: ${password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(siswaId);
      setTimeout(() => setCopiedId(prev => (prev === siswaId ? null : prev)), 1800);
    } catch {
      onNotify('Gagal menyalin ke clipboard.', 'warning');
    }
  };

  const handleApply = () => {
    if (batchResult.updatedCount === 0) {
      onNotify(
        'Tidak ada perubahan akun yang perlu diterapkan. Aktifkan opsi timpa akun jika ingin memperbarui akun yang sudah ada.',
        'warning'
      );
      return;
    }
    const msg = `Berhasil generate akun untuk ${batchResult.updatedCount} siswa (${batchResult.usernameUpdatedCount} username, ${batchResult.passwordUpdatedCount} password).`;
    onApplyCredentials(batchResult.updatedList, msg);
    setAppliedSummary(msg);
  };

  const handleExport = async (format: 'xlsx' | 'csv') => {
    const targetExportList = batchResult.updatedList.filter(s => targetIds.has(s.id));
    if (targetExportList.length === 0) {
      onNotify('Tidak ada data siswa pada cakupan yang dipilih untuk diunduh.', 'warning');
      return;
    }
    setIsExporting(true);
    try {
      const scopeLabel =
        scope === 'missing'
          ? 'Siswa Belum Punya Akun'
          : scope === 'selected'
          ? `${selectedSiswaIds.length} Siswa Terpilih`
          : scope === 'filtered'
          ? 'Siswa Sesuai Filter'
          : 'Semua Siswa';
      const fileName =
        format === 'xlsx'
          ? await exportSiswaCredentialsToExcel(targetExportList, {
              filterLabel: `Cakupan: ${scopeLabel}`,
              fileNamePrefix: 'akun_login_siswa'
            })
          : exportSiswaCredentialsToCsv(targetExportList, {
              filterLabel: `Cakupan: ${scopeLabel}`,
              fileNamePrefix: 'akun_login_siswa'
            });
      onNotify(`Daftar akun siswa berhasil diunduh (${fileName}).`, 'success');
    } catch (err) {
      console.error('Gagal export daftar akun siswa:', err);
      onNotify('Gagal mengunduh daftar akun siswa.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#121212] border border-slate-800 rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl text-white overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#161822] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                Generate Username & Password Siswa
              </h3>
              <p className="text-[11px] text-slate-400">
                Buat akun login siswa & kartu ujian CBT secara otomatis dengan jaminan username unik.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            title="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Status Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#181818] border border-slate-800 rounded-xl p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Siswa
                </p>
                <p className="text-lg font-extrabold text-white mt-0.5">{siswaList.length}</p>
              </div>
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div className="bg-[#181818] border border-emerald-500/25 rounded-xl p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Sudah Punya Akun Lengkap
                </p>
                <p className="text-lg font-extrabold text-emerald-300 mt-0.5">{completeCount}</p>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="bg-[#181818] border border-amber-500/30 rounded-xl p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Belum Ada Username / Password
                </p>
                <p className="text-lg font-extrabold text-amber-300 mt-0.5">
                  {missingStudents.length}
                </p>
              </div>
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
          </div>

          {appliedSummary && (
            <div className="p-3.5 bg-emerald-950/50 border border-emerald-500/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-emerald-200 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{appliedSummary}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleExport('xlsx')}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Unduh Daftar Akun (.xlsx)
                </button>
              </div>
            </div>
          )}

          {/* Configuration Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Step 1: Target Scope */}
            <div className="bg-[#161616] border border-slate-800 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                1. Cakupan Siswa
              </p>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleScopeChange('missing')}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold border transition-all flex items-center justify-between ${
                    scope === 'missing'
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                      : 'bg-[#1D1D1D] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span>Belum Lengkap Akun</span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-[11px] font-mono">
                    {missingStudents.length}
                  </span>
                </button>

                {selectedSiswaIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleScopeChange('selected')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold border transition-all flex items-center justify-between ${
                      scope === 'selected'
                        ? 'bg-blue-500/15 border-blue-500/50 text-blue-200'
                        : 'bg-[#1D1D1D] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span>Siswa Terpilih (Checkbox)</span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-[11px] font-mono">
                      {selectedSiswaIds.length}
                    </span>
                  </button>
                )}

                {isFiltered && (
                  <button
                    type="button"
                    onClick={() => handleScopeChange('filtered')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold border transition-all flex items-center justify-between ${
                      scope === 'filtered'
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                        : 'bg-[#1D1D1D] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span>Sesuai Filter Aktif</span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-[11px] font-mono">
                      {filteredSiswa.length}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleScopeChange('all')}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold border transition-all flex items-center justify-between ${
                    scope === 'all'
                      ? 'bg-purple-500/15 border-purple-500/50 text-purple-200'
                      : 'bg-[#1D1D1D] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span>Semua Siswa Terdaftar</span>
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-[11px] font-mono">
                    {siswaList.length}
                  </span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-800/80 space-y-2">
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overwriteUsername}
                    onChange={e => {
                      setAppliedSummary('');
                      setOverwriteUsername(e.target.checked);
                    }}
                    className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-900 accent-amber-500"
                  />
                  <span>Timpa username yang sudah ada</span>
                </label>
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={overwritePassword}
                    onChange={e => {
                      setAppliedSummary('');
                      setOverwritePassword(e.target.checked);
                    }}
                    className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-900 accent-amber-500"
                  />
                  <span>Timpa password yang sudah ada</span>
                </label>
              </div>
            </div>

            {/* Step 2: Username Format */}
            <div className="bg-[#161616] border border-slate-800 rounded-xl p-4 space-y-3">
              <p className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                2. Pola Username
              </p>
              <div className="space-y-1.5">
                {USERNAME_PATTERNS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setAppliedSummary('');
                      setUsernamePattern(p.id);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-all flex items-center justify-between gap-2 ${
                      usernamePattern === p.id
                        ? 'bg-blue-600/20 border-blue-500/60 text-white font-bold'
                        : 'bg-[#1D1D1D] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span>{p.label}</span>
                    <span className="text-[10px] font-mono text-slate-400">{p.example}</span>
                  </button>
                ))}
              </div>
              {usernamePattern === 'prefix_nis' && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Prefix Username
                  </label>
                  <input
                    type="text"
                    value={customPrefix}
                    onChange={e => {
                      setAppliedSummary('');
                      setCustomPrefix(e.target.value);
                    }}
                    placeholder="cth: cbt atau siswa"
                    className="w-full px-3 py-1.5 bg-[#121212] border border-slate-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}
            </div>

            {/* Step 3: Password Format */}
            <div className="bg-[#161616] border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  3. Pola Password
                </p>
                {(passwordPattern === 'acak_aman' || passwordPattern === 'angka_6') && (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedSummary('');
                      setSeedCounter(prev => prev + 1);
                    }}
                    className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                    title="Acak ulang password pratinjau"
                  >
                    <RefreshCw className="w-3 h-3" /> Acak Ulang
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {PASSWORD_PATTERNS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setAppliedSummary('');
                      setPasswordPattern(p.id);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-all flex items-center justify-between gap-2 ${
                      passwordPattern === p.id
                        ? 'bg-emerald-600/20 border-emerald-500/60 text-white font-bold'
                        : 'bg-[#1D1D1D] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span>{p.label}</span>
                    <span className="text-[10px] font-mono text-slate-400">{p.example}</span>
                  </button>
                ))}
              </div>
              {passwordPattern === 'kustom' && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Password Standar
                  </label>
                  <input
                    type="text"
                    value={customPassword}
                    onChange={e => {
                      setAppliedSummary('');
                      setCustomPassword(e.target.value);
                    }}
                    placeholder="cth: alfakhir2026"
                    className="w-full px-3 py-1.5 bg-[#121212] border border-slate-700 rounded-lg text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Preview Table */}
          <div className="bg-[#161616] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#191919]">
              <div>
                <h4 className="text-xs font-bold text-white">
                  Pratinjau Hasil ({targetStudents.length} Siswa Target •{' '}
                  <span className="text-amber-400">{batchResult.updatedCount} akan diperbarui</span>)
                </h4>
                <p className="text-[10px] text-slate-400">
                  Klik &quot;Terapkan &amp; Simpan&quot; untuk memperbarui database siswa dan kartu CBT.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={e => setPreviewSearch(e.target.value)}
                    placeholder="Cari di pratinjau..."
                    className="pl-8 pr-3 py-1.5 bg-[#121212] border border-slate-700 rounded-lg text-xs text-white w-48 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasswords(v => !v)}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-[11px] font-semibold text-slate-200 flex items-center gap-1"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Sembunyikan
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Tampilkan
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-[#141414] border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 sticky top-0">
                  <tr>
                    <th className="px-3.5 py-2.5">Nama Siswa</th>
                    <th className="px-3.5 py-2.5">Kelas</th>
                    <th className="px-3.5 py-2.5">Username</th>
                    <th className="px-3.5 py-2.5">Password</th>
                    <th className="px-3.5 py-2.5">Status</th>
                    <th className="px-3.5 py-2.5 text-right">Salin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredPreviewItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500 text-xs">
                        {targetStudents.length === 0
                          ? 'Semua siswa pada cakupan ini sudah memiliki username dan password. Pilih cakupan lain atau aktifkan opsi timpa.'
                          : 'Tidak ada data pratinjau yang cocok dengan pencarian.'}
                      </td>
                    </tr>
                  ) : (
                    filteredPreviewItems.slice(0, 120).map(item => (
                      <tr key={item.siswaId} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-3.5 py-2 font-semibold text-white whitespace-nowrap">
                          <div>{item.nama}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            NISN: {item.nisn || '-'}
                          </div>
                        </td>
                        <td className="px-3.5 py-2 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20 text-[10px] font-mono">
                            {item.kelas}
                          </span>
                        </td>
                        <td className="px-3.5 py-2 font-mono whitespace-nowrap">
                          <span
                            className={
                              item.usernameChanged
                                ? 'text-amber-300 font-bold'
                                : 'text-slate-300'
                            }
                          >
                            {item.newUsername || '-'}
                          </span>
                        </td>
                        <td className="px-3.5 py-2 font-mono whitespace-nowrap">
                          <span
                            className={
                              item.passwordChanged
                                ? 'text-emerald-300 font-bold'
                                : 'text-slate-300'
                            }
                          >
                            {showPasswords ? item.newPassword || '-' : '••••••'}
                          </span>
                        </td>
                        <td className="px-3.5 py-2 whitespace-nowrap">
                          {item.usernameChanged || item.passwordChanged ? (
                            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                              {!item.oldUsername && !item.oldPassword ? 'Baru' : 'Diperbarui'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px] font-semibold">
                              Tetap
                            </span>
                          )}
                        </td>
                        <td className="px-3.5 py-2 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyRow(item.siswaId, item.newUsername, item.newPassword)
                            }
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
                            title="Salin username & password"
                          >
                            {copiedId === item.siswaId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {filteredPreviewItems.length > 120 && (
                <div className="px-4 py-2 text-center text-[11px] text-slate-400 bg-[#141414] border-t border-slate-800">
                  Menampilkan 120 dari {filteredPreviewItems.length} siswa di pratinjau (semua tetap diproses saat disimpan).
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#161822] border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExporting || targetStudents.length === 0}
              onClick={() => handleExport('xlsx')}
              className="px-3 py-2 bg-emerald-950/80 hover:bg-emerald-900 disabled:opacity-50 text-emerald-300 border border-emerald-700/50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Unduh Akun Excel
            </button>
            <button
              type="button"
              disabled={isExporting || targetStudents.length === 0}
              onClick={() => handleExport('csv')}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-sky-400" /> Unduh CSV
            </button>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={batchResult.updatedCount === 0}
              onClick={handleApply}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-extrabold transition-all shadow-lg shadow-amber-600/20 flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" /> Terapkan &amp; Simpan ({batchResult.updatedCount} Siswa)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
