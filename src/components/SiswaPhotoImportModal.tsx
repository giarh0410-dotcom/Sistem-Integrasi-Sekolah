import React, { useState, useRef, useMemo } from 'react';
import {
  X,
  Upload,
  Download,
  FolderArchive,
  FileSpreadsheet,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Sparkles,
  Search,
  UserCheck,
} from 'lucide-react';
import { Siswa } from '../types/school';
import { getStudentPhoto } from '../lib/studentPhoto';
import {
  ImportedPhotoPreviewItem,
  PhotoMappingRow,
  PhotoMatchMethod,
  compressImageBlobToDataUrl,
  downloadSiswaPhotoTemplateExcel,
  downloadSiswaPhotoZipTemplate,
  extractImagesFromZipFile,
  matchFilenameToStudent,
  normalizeDirectImageUrl,
  parsePhotoMappingSpreadsheet,
} from '../utils/photoImport';

interface SiswaPhotoImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  siswaList: Siswa[];
  onApplyPhotos: (photoByStudentId: Map<string, string>) => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'warning') => void;
}

const MATCH_BADGE_MAP: Record<PhotoMatchMethod, { label: string; className: string }> = {
  nisn: { label: 'Cocok NISN', className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  nis: { label: 'Cocok NIS', className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  zip_export_name: { label: 'Format ZIP', className: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' },
  excel_mapping: { label: 'Excel/CSV', className: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
  nama: { label: 'Cocok Nama', className: 'bg-teal-500/20 text-teal-300 border-teal-500/40' },
  manual: { label: 'Dipilih Manual', className: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' },
  unmatched: { label: 'Belum Cocok', className: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
};

export const SiswaPhotoImportModal: React.FC<SiswaPhotoImportModalProps> = ({
  isOpen,
  onClose,
  siswaList,
  onApplyPhotos,
  onNotify,
}) => {
  const [items, setItems] = useState<ImportedPhotoPreviewItem[]>([]);
  const [mappingRows, setMappingRows] = useState<PhotoMappingRow[]>([]);
  const [overwriteExisting, setOverwriteExisting] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState<'zip' | 'xlsx' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);

  const zipInputRef = useRef<HTMLInputElement>(null);
  const multiPhotoInputRef = useRef<HTMLInputElement>(null);
  const sheetInputRef = useRef<HTMLInputElement>(null);

  const studentById = useMemo(() => {
    const map = new Map<string, Siswa>();
    siswaList.forEach((s) => map.set(s.id, s));
    return map;
  }, [siswaList]);

  const sortedStudents = useMemo(
    () =>
      [...siswaList].sort((a, b) => {
        const k = (a.kelas || '').localeCompare(b.kelas || '');
        return k !== 0 ? k : (a.nama || '').localeCompare(b.nama || '');
      }),
    [siswaList]
  );

  const stats = useMemo(() => {
    const matchedIds = new Set<string>();
    let unmatched = 0;
    let skippedExisting = 0;

    items.forEach((item) => {
      if (!item.matchedSiswaId) {
        unmatched++;
        return;
      }
      const st = studentById.get(item.matchedSiswaId);
      if (!overwriteExisting && st?.fotoUrl && st.fotoUrl.trim()) {
        skippedExisting++;
      } else {
        matchedIds.add(item.matchedSiswaId);
      }
    });

    return {
      total: items.length,
      readyCount: matchedIds.size,
      unmatched,
      skippedExisting,
    };
  }, [items, studentById, overwriteExisting]);

  const visibleItems = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const st = item.matchedSiswaId ? studentById.get(item.matchedSiswaId) : undefined;
      return (
        item.sourceName.toLowerCase().includes(q) ||
        (st?.nama || '').toLowerCase().includes(q) ||
        (st?.nis || '').toLowerCase().includes(q) ||
        (st?.nisn || '').toLowerCase().includes(q) ||
        (st?.kelas || '').toLowerCase().includes(q)
      );
    });
  }, [items, searchFilter, studentById]);

  if (!isOpen) return null;

  const handleDownloadZipTemplate = async () => {
    if (siswaList.length === 0) {
      onNotify('Data siswa masih kosong. Tambahkan atau impor data siswa terlebih dahulu.', 'warning');
      return;
    }
    setIsDownloadingTemplate('zip');
    try {
      const fileName = await downloadSiswaPhotoZipTemplate(siswaList);
      onNotify(`Template paket foto ZIP berhasil diunduh (${fileName}).`, 'success');
    } catch (err) {
      console.error(err);
      onNotify('Gagal membuat template ZIP foto siswa.', 'error');
    } finally {
      setIsDownloadingTemplate(null);
    }
  };

  const handleDownloadExcelTemplate = async () => {
    if (siswaList.length === 0) {
      onNotify('Data siswa masih kosong. Tambahkan atau impor data siswa terlebih dahulu.', 'warning');
      return;
    }
    setIsDownloadingTemplate('xlsx');
    try {
      const fileName = await downloadSiswaPhotoTemplateExcel(siswaList);
      onNotify(`Template Excel mapping foto berhasil diunduh (${fileName}).`, 'success');
    } catch (err) {
      console.error(err);
      onNotify('Gagal membuat template Excel foto siswa.', 'error');
    } finally {
      setIsDownloadingTemplate(null);
    }
  };

  const ingestImageBlobs = async (
    files: Array<{ name: string; blob: Blob }>,
    activeMappings: PhotoMappingRow[]
  ) => {
    if (files.length === 0) {
      onNotify('Tidak ditemukan file foto (.jpg, .jpeg, .png, .webp) yang valid.', 'warning');
      return;
    }

    setIsProcessing(true);
    const added: ImportedPhotoPreviewItem[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const { name, blob } = files[i];
        setProgress({ current: i + 1, total: files.length, label: `Memproses ${name}` });

        const dataUrl = await compressImageBlobToDataUrl(blob, 320, 360, 0.7);
        const match = matchFilenameToStudent(name, siswaList, activeMappings);
        added.push({
          id: `imp-foto-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          sourceName: name,
          previewDataUrl: dataUrl,
          matchedSiswaId: match.siswa?.id || null,
          matchMethod: match.method,
        });
      }

      setItems((prev) => [...added, ...prev]);
      const matchedCount = added.filter((a) => a.matchedSiswaId !== null).length;
      onNotify(
        `${added.length} foto diproses: ${matchedCount} cocok otomatis, ${added.length - matchedCount} belum cocok.`,
        matchedCount > 0 ? 'success' : 'warning'
      );
    } catch (err) {
      console.error(err);
      onNotify('Terjadi kesalahan saat memproses file foto.', 'error');
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = '';
    if (!file) return;

    setIsProcessing(true);
    setProgress({ current: 0, total: 1, label: `Membuka arsip ${file.name}` });
    try {
      const extracted = await extractImagesFromZipFile(file, (current, total, name) => {
        setProgress({ current, total, label: `Mengekstrak ${name}` });
      });
      await ingestImageBlobs(extracted, mappingRows);
    } catch (err) {
      console.error(err);
      onNotify('Gagal membaca file ZIP. Pastikan file berformat .zip yang valid.', 'error');
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleMultiPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    if (e.target) e.target.value = '';
    if (fileList.length === 0) return;

    const validFiles = fileList
      .filter((f) => /\.(jpe?g|png|webp|bmp)$/i.test(f.name) || f.type.startsWith('image/'))
      .map((f) => ({ name: f.name, blob: f }));

    await ingestImageBlobs(validFiles, mappingRows);
  };

  const handleSpreadsheetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (e.target) e.target.value = '';
    if (!file) return;

    setIsProcessing(true);
    setProgress({ current: 1, total: 1, label: `Membaca template ${file.name}` });
    try {
      const parsedRows = await parsePhotoMappingSpreadsheet(file);
      if (parsedRows.length === 0) {
        onNotify('Template Excel/CSV kosong atau kolom NISN/NIS/Nama tidak ditemukan.', 'warning');
        return;
      }

      setMappingRows(parsedRows);

      // Re-match any existing uploaded items using the newly loaded spreadsheet mapping
      setItems((prev) =>
        prev.map((item) => {
          if (item.matchMethod === 'manual') return item;
          const match = matchFilenameToStudent(item.sourceName, siswaList, parsedRows);
          if (match.siswa) {
            return { ...item, matchedSiswaId: match.siswa.id, matchMethod: match.method };
          }
          return item;
        })
      );

      // Import direct URLs if the spreadsheet provides "URL Foto Langsung"
      const urlItems: ImportedPhotoPreviewItem[] = [];
      parsedRows.forEach((row, idx) => {
        const normalizedUrl = normalizeDirectImageUrl(row.url || '');
        if (!normalizedUrl) return;
        const target = siswaList.find(
          (s) =>
            (row.nisn && s.nisn?.trim() === row.nisn.trim()) ||
            (row.nis && s.nis?.trim() === row.nis.trim()) ||
            (row.nama && s.nama.trim().toLowerCase() === row.nama.trim().toLowerCase())
        );
        if (target) {
          urlItems.push({
            id: `imp-url-${Date.now()}-${idx}`,
            sourceName: row.filename || `URL (${target.nama})`,
            previewDataUrl: normalizedUrl,
            matchedSiswaId: target.id,
            matchMethod: 'excel_mapping',
          });
        }
      });

      if (urlItems.length > 0) {
        setItems((prev) => [...urlItems, ...prev]);
      }

      onNotify(
        `Mapping dimuat (${parsedRows.length} baris${urlItems.length > 0 ? `, ${urlItems.length} URL foto ditemukan` : ''}).`,
        'success'
      );
    } catch (err) {
      console.error(err);
      onNotify('Gagal membaca file mapping Excel/CSV.', 'error');
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleAssignStudent = (itemId: string, siswaId: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              matchedSiswaId: siswaId || null,
              matchMethod: siswaId ? 'manual' : 'unmatched',
            }
          : item
      )
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleApplyAndSave = () => {
    const photoMap = new Map<string, string>();
    items.forEach((item) => {
      if (!item.matchedSiswaId) return;
      const st = studentById.get(item.matchedSiswaId);
      if (!overwriteExisting && st?.fotoUrl && st.fotoUrl.trim()) return;
      photoMap.set(item.matchedSiswaId, item.previewDataUrl);
    });

    if (photoMap.size === 0) {
      onNotify('Tidak ada foto yang siap diterapkan. Cocokkan foto ke siswa terlebih dahulu.', 'warning');
      return;
    }

    onApplyPhotos(photoMap);
    setItems([]);
    setMappingRows([]);
    onClose();
  };

  const percent =
    progress && progress.total > 0 ? Math.min(100, Math.round((progress.current / progress.total) * 100)) : 0;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#121212] border border-slate-800 rounded-2xl max-w-4xl w-full shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#161616]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                Template &amp; Import Foto Siswa
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold">
                  ZIP / Banyak Foto / Excel
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Unduh template penamaan atau unggah pasfoto siswa secara massal dan otomatis dicocokkan ke NISN/NIS/Nama
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 custom-scrollbar flex-1">
          {/* Hidden File Inputs */}
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip,application/zip"
            onChange={handleZipUpload}
            className="hidden"
          />
          <input
            ref={multiPhotoInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            onChange={handleMultiPhotoUpload}
            className="hidden"
          />
          <input
            ref={sheetInputRef}
            type="file"
            accept=".xlsx,.csv,.tsv,.txt"
            onChange={handleSpreadsheetUpload}
            className="hidden"
          />

          {/* Step 1: Download Templates */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                1. Unduh Template Import Foto:
              </span>
              <span className="text-[11px] text-slate-400">
                Total siswa terdaftar: <strong className="text-white">{siswaList.length}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-[#181818] border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 text-emerald-400">
                    <FolderArchive className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white">Template Paket Folder ZIP (.zip)</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Berisi folder per kelas, daftar nama file wajib (NISN/NIS), panduan &amp; Excel mapping.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isDownloadingTemplate !== null || isProcessing}
                  onClick={handleDownloadZipTemplate}
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isDownloadingTemplate === 'zip' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Unduh ZIP
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#181818] border border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center shrink-0 text-blue-400">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white">Template Excel Mapping (.xlsx)</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Daftar seluruh siswa dengan kolom Nama File Foto &amp; URL Foto (mendukung Google Drive).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isDownloadingTemplate !== null || isProcessing}
                  onClick={handleDownloadExcelTemplate}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shrink-0 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isDownloadingTemplate === 'xlsx' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  Unduh Excel
                </button>
              </div>
            </div>
          </div>

          {/* Step 2: Upload Actions */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              2. Unggah Pasfoto atau Template Mapping:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => zipInputRef.current?.click()}
                className="p-4 rounded-xl bg-emerald-950/30 hover:bg-emerald-950/50 border border-emerald-500/40 text-left transition-all cursor-pointer disabled:opacity-50 group"
              >
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs mb-1">
                  <FolderArchive className="w-4 h-4 text-emerald-400" />
                  Upload Arsip ZIP Foto
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Pilih file <code className="text-emerald-300">.zip</code> berisi foto siswa (mendukung subfolder kelas)
                </p>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => multiPhotoInputRef.current?.click()}
                className="p-4 rounded-xl bg-cyan-950/30 hover:bg-cyan-950/50 border border-cyan-500/40 text-left transition-all cursor-pointer disabled:opacity-50 group"
              >
                <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs mb-1">
                  <Upload className="w-4 h-4 text-cyan-400" />
                  Pilih Banyak Foto Sekaligus
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Blok/pilih banyak file <code className="text-cyan-300">.jpg/.png</code> langsung (nama = NISN/NIS/Nama)
                </p>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => sheetInputRef.current?.click()}
                className="p-4 rounded-xl bg-blue-950/30 hover:bg-blue-950/50 border border-blue-500/40 text-left transition-all cursor-pointer disabled:opacity-50 group"
              >
                <div className="flex items-center gap-2 text-blue-300 font-bold text-xs mb-1">
                  <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                  Upload Excel / CSV Mapping
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Muat mapping <code className="text-blue-300">.xlsx/.csv</code> (cocokkan nama file custom atau URL foto)
                </p>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                Sistem otomatis mencocokkan nama file dengan urutan: <strong className="text-slate-200">Mapping Excel</strong> →{' '}
                <strong className="text-slate-200">NISN</strong> (<code className="text-amber-300">0125269826.jpg</code>) →{' '}
                <strong className="text-slate-200">NIS</strong> (<code className="text-amber-300">24250001.jpg</code>) →{' '}
                <strong className="text-slate-200">Format Export ZIP</strong> →{' '}
                <strong className="text-slate-200">Nama Lengkap Siswa</strong>. Foto otomatis dikompresi agar hemat penyimpanan.
              </div>
            </div>
          </div>

          {/* Progress bar */}
          {isProcessing && progress && (
            <div className="p-4 bg-slate-900 border border-cyan-500/40 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-cyan-300 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                  {progress.label}
                </span>
                <span className="font-mono font-bold text-white">
                  {progress.current} / {progress.total} ({percent}%)
                </span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-2 rounded-full transition-all duration-150"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          )}

          {/* Step 3: Preview & Matching Table */}
          {items.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    3. Preview Pencocokan ({items.length}):
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
                    Siap Simpan: {stats.readyCount}
                  </span>
                  {stats.unmatched > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold">
                      Belum Cocok: {stats.unmatched}
                    </span>
                  )}
                  {stats.skippedExisting > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold">
                      Dilewati (Sudah Ada Foto): {stats.skippedExisting}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative w-48">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      placeholder="Filter hasil..."
                      className="w-full bg-[#181818] border border-slate-800 rounded-lg pl-8 pr-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setItems([])}
                    className="px-2.5 py-1 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-500/30 rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    Bersihkan Daftar
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={overwriteExisting}
                  onChange={(e) => setOverwriteExisting(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                />
                <span>Timpa foto siswa yang sudah memiliki pasfoto sebelumnya</span>
              </label>

              <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-800 divide-y divide-slate-800/70 bg-[#161616] custom-scrollbar">
                {visibleItems.map((item) => {
                  const matchedStudent = item.matchedSiswaId ? studentById.get(item.matchedSiswaId) : undefined;
                  const badge = MATCH_BADGE_MAP[item.matchMethod];
                  const isSkipped =
                    !overwriteExisting && Boolean(matchedStudent?.fotoUrl && matchedStudent.fotoUrl.trim());

                  return (
                    <div
                      key={item.id}
                      className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isSkipped ? 'opacity-60 bg-slate-900/40' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.previewDataUrl}
                          alt={item.sourceName}
                          className="w-11 h-12 rounded-lg object-cover border border-slate-700 shrink-0 bg-slate-900"
                          referrerPolicy="no-referrer"
                        />
                        {matchedStudent && (
                          <img
                            src={getStudentPhoto(matchedStudent)}
                            alt={matchedStudent.nama}
                            title="Foto saat ini"
                            className="w-8 h-8 rounded-full object-cover border border-slate-700/80 shrink-0 opacity-75"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xs font-bold text-white truncate max-w-[220px]" title={item.sourceName}>
                              {item.sourceName}
                            </p>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                            {isSkipped && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                                Dilewati
                              </span>
                            )}
                          </div>
                          {matchedStudent ? (
                            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                              <UserCheck className="w-3 h-3 inline text-emerald-400 mr-1" />
                              <strong className="text-emerald-300">{matchedStudent.nama}</strong> •{' '}
                              {matchedStudent.kelas} • NIS: {matchedStudent.nis || '-'}
                            </p>
                          ) : (
                            <p className="text-[11px] text-amber-400 mt-0.5 flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" />
                              Tidak cocok otomatis — pilih siswa di sebelah kanan:
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={item.matchedSiswaId || ''}
                          onChange={(e) => handleAssignStudent(item.id, e.target.value)}
                          className="bg-[#111111] border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 max-w-[210px] focus:outline-none focus:border-cyan-500"
                        >
                          <option value="">-- Pilih Siswa Target --</option>
                          {sortedStudents.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.nama} ({s.kelas} • {s.nis || s.nisn})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          title="Hapus dari daftar import"
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-[#161616] flex items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            {items.length > 0 ? (
              <span>
                Siap diterapkan ke <strong className="text-emerald-400">{stats.readyCount}</strong> siswa
              </span>
            ) : (
              <span>Unggah ZIP, banyak foto, atau file Excel/CSV untuk memulai pencocokan.</span>
            )}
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
              disabled={isProcessing || stats.readyCount === 0}
              onClick={handleApplyAndSave}
              className="px-5 py-2 bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-900/30 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Simpan &amp; Terapkan Foto ({stats.readyCount} Siswa)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
