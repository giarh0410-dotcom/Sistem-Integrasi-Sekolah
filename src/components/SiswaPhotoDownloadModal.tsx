import React, { useState, useMemo } from 'react';
import { 
  X, 
  Camera, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  FolderArchive, 
  Users, 
  Filter, 
  FileCheck,
  Search
} from 'lucide-react';
import { Siswa, RombelKelas } from '../types/school';
import { getStudentPhoto } from '../lib/studentPhoto';
import { downloadSingleStudentPhoto, downloadBatchStudentPhotos } from '../utils/photoDownload';

interface SiswaPhotoDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  siswaList: Siswa[];
  filteredSiswa: Siswa[];
  selectedSiswaIds: string[];
  isFiltered: boolean;
  currentFilterKelas: string;
  rombelList?: RombelKelas[];
  onNotify: (message: string, type?: 'success' | 'error' | 'warning') => void;
}

export const SiswaPhotoDownloadModal: React.FC<SiswaPhotoDownloadModalProps> = ({
  isOpen,
  onClose,
  siswaList,
  filteredSiswa,
  selectedSiswaIds,
  isFiltered,
  currentFilterKelas,
  onNotify
}) => {
  const [downloadScope, setDownloadScope] = useState<'all' | 'filtered' | 'selected' | 'custom_class'>(() => {
    if (selectedSiswaIds.length > 0) return 'selected';
    if (isFiltered) return 'filtered';
    return 'all';
  });
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; currentName: string } | null>(null);

  // Available unique classes from siswaList
  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    siswaList.forEach(s => {
      if (s.kelas && s.kelas.trim()) set.add(s.kelas.trim());
    });
    return Array.from(set).sort();
  }, [siswaList]);

  // Target students to download based on selected scope
  const targetStudents = useMemo(() => {
    let baseList: Siswa[] = [];

    if (downloadScope === 'selected' && selectedSiswaIds.length > 0) {
      baseList = siswaList.filter(s => selectedSiswaIds.includes(s.id));
    } else if (downloadScope === 'filtered' && isFiltered) {
      baseList = filteredSiswa;
    } else if (downloadScope === 'custom_class' && selectedClassFilter !== 'Semua') {
      baseList = siswaList.filter(s => s.kelas === selectedClassFilter);
    } else {
      baseList = siswaList;
    }

    if (!searchQuery.trim()) return baseList;
    const q = searchQuery.toLowerCase().trim();
    return baseList.filter(s => 
      s.nama.toLowerCase().includes(q) ||
      (s.nis || '').includes(q) ||
      (s.nisn || '').includes(q) ||
      (s.kelas || '').toLowerCase().includes(q)
    );
  }, [downloadScope, selectedSiswaIds, isFiltered, filteredSiswa, selectedClassFilter, siswaList, searchQuery]);

  if (!isOpen) return null;

  const handleStartDownload = async () => {
    if (targetStudents.length === 0) {
      onNotify('Tidak ada data foto siswa untuk diunduh.', 'error');
      return;
    }

    setIsProcessing(true);
    setProgress({ current: 0, total: targetStudents.length, currentName: targetStudents[0].nama });

    let zipName = 'Foto_Siswa';
    if (downloadScope === 'selected') {
      zipName = `Foto_${targetStudents.length}_Siswa_Pilihan`;
    } else if (downloadScope === 'custom_class' && selectedClassFilter !== 'Semua') {
      zipName = `Foto_Siswa_Kelas_${selectedClassFilter.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    } else if (downloadScope === 'filtered' && currentFilterKelas !== 'Semua') {
      zipName = `Foto_Siswa_Kelas_${currentFilterKelas.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    } else {
      zipName = `Foto_Seluruh_Siswa_SMP_Al_Fakhir_${targetStudents.length}`;
    }

    try {
      const res = await downloadBatchStudentPhotos(targetStudents, zipName, (curr, tot, name) => {
        setProgress({ current: curr, total: tot, currentName: name });
      });

      if (res.success) {
        onNotify(`Berhasil mengunduh ${res.count} foto siswa dalam format ZIP!`, 'success');
        onClose();
      } else {
        onNotify('Gagal mengunduh foto siswa ke file ZIP.', 'error');
      }
    } catch (err) {
      console.error(err);
      onNotify('Terjadi kesalahan saat memproses unduhan foto.', 'error');
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleSingleDownload = async (siswa: Siswa) => {
    onNotify(`Mengunduh pasfoto ${siswa.nama}...`, 'warning');
    const ok = await downloadSingleStudentPhoto(siswa);
    if (ok) {
      onNotify(`Pasfoto ${siswa.nama} berhasil diunduh.`, 'success');
    } else {
      onNotify(`Gagal mengunduh pasfoto ${siswa.nama}.`, 'error');
    }
  };

  const percent = progress && progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#121212] border border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#161616]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                Unduh Pasfoto Siswa
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                  ZIP & Single JPG
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Download foto resmi siswa untuk kebutuhan buku induk, rapor, dan kartu peserta ujian
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 custom-scrollbar flex-1">
          {/* Scope Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Pilih Cakupan Siswa Yang Diunduh:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {selectedSiswaIds.length > 0 && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setDownloadScope('selected')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    downloadScope === 'selected'
                      ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200 shadow-md shadow-emerald-950/20'
                      : 'bg-[#181818] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Siswa Terpilih
                    </span>
                    <span className="px-1.5 py-0.5 bg-emerald-500/30 text-emerald-300 rounded text-[10px] font-mono font-bold">
                      {selectedSiswaIds.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Hanya siswa yang dicentang di tabel</p>
                </button>
              )}

              {isFiltered && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setDownloadScope('filtered')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    downloadScope === 'filtered'
                      ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200 shadow-md shadow-emerald-950/20'
                      : 'bg-[#181818] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <Filter className="w-3.5 h-3.5 text-cyan-400" /> Sesuai Filter
                    </span>
                    <span className="px-1.5 py-0.5 bg-cyan-500/30 text-cyan-300 rounded text-[10px] font-mono font-bold">
                      {filteredSiswa.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Berdasarkan filter kelas / pencarian aktif</p>
                </button>
              )}

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setDownloadScope('all')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  downloadScope === 'all'
                    ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200 shadow-md shadow-emerald-950/20'
                    : 'bg-[#181818] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-400" /> Seluruh Siswa
                  </span>
                  <span className="px-1.5 py-0.5 bg-blue-500/30 text-blue-300 rounded text-[10px] font-mono font-bold">
                    {siswaList.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Semua siswa terdaftar di database</p>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setDownloadScope('custom_class')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  downloadScope === 'custom_class'
                    ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-200 shadow-md shadow-emerald-950/20'
                    : 'bg-[#181818] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <FolderArchive className="w-3.5 h-3.5 text-purple-400" /> Pilih Kelas
                  </span>
                  <span className="px-1.5 py-0.5 bg-purple-500/30 text-purple-300 rounded text-[10px] font-mono font-bold">
                    {availableClasses.length} Rombel
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">Unduh khusus per rombel kelas</p>
              </button>
            </div>
          </div>

          {/* Custom class selection if chosen */}
          {downloadScope === 'custom_class' && (
            <div className="p-3 bg-[#181818] rounded-xl border border-slate-800 flex items-center gap-3">
              <label className="text-xs font-bold text-slate-300 whitespace-nowrap">
                Pilih Kelas:
              </label>
              <select
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                disabled={isProcessing}
                className="w-full bg-[#121212] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Semua">Semua Kelas ({siswaList.length} Siswa)</option>
                {availableClasses.map(k => {
                  const count = siswaList.filter(s => s.kelas === k).length;
                  return (
                    <option key={k} value={k}>
                      {k} ({count} Siswa)
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {/* Info Card */}
          <div className="p-4 bg-emerald-950/25 border border-emerald-500/30 rounded-xl flex items-start gap-3">
            <FileCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300 space-y-1">
              <p className="font-bold text-emerald-300">
                Akan mengemas {targetStudents.length} pasfoto ke dalam file ZIP
              </p>
              <p className="text-slate-400 text-[11px]">
                Format penamaan foto di dalam ZIP: <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-300 font-mono">[Kelas]_[NIS]_[Nama_Siswa].jpg</code>
              </p>
              <p className="text-slate-400 text-[11px]">
                Tiap foto dapat langsung digunakan untuk pencetakan dokumen, kartu ujian, maupun buku induk.
              </p>
            </div>
          </div>

          {/* Student Preview List with search and single download */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Daftar Foto Siswa ({targetStudents.length}):
              </span>
              <div className="relative w-48 sm:w-60">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari siswa / NIS..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#181818] border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-800 divide-y divide-slate-800/60 bg-[#161616] custom-scrollbar">
              {targetStudents.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Tidak ada data siswa yang cocok dengan filter atau pencarian.
                </div>
              ) : (
                targetStudents.slice(0, 100).map(s => {
                  const photoSrc = getStudentPhoto(s);
                  return (
                    <div key={s.id} className="p-2.5 flex items-center justify-between hover:bg-slate-800/40 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={photoSrc}
                          alt={s.nama}
                          className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0 shadow-sm"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{s.nama}</p>
                          <p className="text-[10px] text-slate-400 truncate">
                            NIS: <span className="font-mono text-slate-300">{s.nis || '-'}</span> • Kelas: <span className="text-emerald-400 font-semibold">{s.kelas || '-'}</span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSingleDownload(s)}
                        title="Unduh Pasfoto Siswa Ini Langsung (JPG)"
                        className="px-2.5 py-1 bg-slate-800 hover:bg-emerald-600/20 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 border border-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
                      >
                        <Download className="w-3 h-3 text-emerald-400" /> Unduh
                      </button>
                    </div>
                  );
                })
              )}
              {targetStudents.length > 100 && (
                <div className="p-2 text-center text-[10px] text-slate-500 bg-[#141414]">
                  Menampilkan 100 dari {targetStudents.length} siswa (seluruh {targetStudents.length} foto akan terunduh dalam file ZIP).
                </div>
              )}
            </div>
          </div>

          {/* Progress bar during batch generation */}
          {isProcessing && progress && (
            <div className="p-4 bg-slate-900 border border-emerald-500/50 rounded-xl space-y-2.5 shadow-lg">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-300 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  Mengemas Foto: {progress.currentName}
                </span>
                <span className="font-mono font-bold text-white">
                  {progress.current} / {progress.total} ({percent}%)
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2.5 rounded-full transition-all duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400 text-center">
                Mohon tunggu beberapa detik, proses kompresi ZIP sedang berjalan di browser Anda...
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-[#161616] flex items-center justify-between">
          <div className="text-xs text-slate-400">
            Total Target: <strong className="text-white">{targetStudents.length}</strong> Foto Siswa
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isProcessing}
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={isProcessing || targetStudents.length === 0}
              onClick={handleStartDownload}
              className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengemas ZIP ({percent}%)...</span>
                </>
              ) : (
                <>
                  <FolderArchive className="w-4 h-4" />
                  <span>Unduh Semua Foto (ZIP)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
