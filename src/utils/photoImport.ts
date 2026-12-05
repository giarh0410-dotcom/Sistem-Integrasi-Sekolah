import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Siswa } from '../types/school';
import { getStudentPhotoFilename } from './photoDownload';

export type PhotoMatchMethod =
  | 'nisn'
  | 'nis'
  | 'zip_export_name'
  | 'excel_mapping'
  | 'nama'
  | 'manual'
  | 'unmatched';

export interface PhotoMappingRow {
  nisn?: string;
  nis?: string;
  nama?: string;
  filename?: string;
  url?: string;
}

export interface ImportedPhotoPreviewItem {
  id: string;
  sourceName: string;
  previewDataUrl: string;
  matchedSiswaId: string | null;
  matchMethod: PhotoMatchMethod;
}

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|bmp)$/i;

function sanitizeSlug(val: string): string {
  return (val || '')
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

function stripExtension(filename: string): string {
  const base = filename.split('/').pop()?.split('\\').pop() || filename;
  return base.replace(/\.[^.]+$/, '').trim();
}

function getBaseFilename(pathOrName: string): string {
  return (pathOrName.split('/').pop()?.split('\\').pop() || pathOrName).trim().toLowerCase();
}

function cleanIdToken(val: string | undefined | null): string {
  return String(val || '').trim().replace(/\s+/g, '');
}

export function normalizeDirectImageUrl(rawUrl: string): string {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (url.startsWith('data:image/')) return url;

  // Convert standard Google Drive share links into direct image URLs
  const driveFileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveFileMatch?.[1]) {
    return `https://drive.google.com/uc?export=view&id=${driveFileMatch[1]}`;
  }
  const driveOpenMatch = url.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i);
  if (driveOpenMatch?.[1]) {
    return `https://drive.google.com/uc?export=view&id=${driveOpenMatch[1]}`;
  }

  return url;
}

import { compressImageFile } from './imageCompressor';

export async function compressImageBlobToDataUrl(
  blob: Blob,
  maxWidth = 320,
  maxHeight = 360,
  quality = 0.7
): Promise<string> {
  try {
    const res = await compressImageFile(blob, {
      maxWidth,
      maxHeight,
      quality,
      targetMaxKB: 30,
    });
    return res.dataUrl;
  } catch {
    // Fallback to canvas
  }
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(blob);
  });

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let width = img.naturalWidth || img.width || maxWidth;
        let height = img.naturalHeight || img.height || maxHeight;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

async function buildPhotoTemplateWorkbook(students: Siswa[]): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SIM Sekolah';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Mapping_Foto_Siswa', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  const headers = [
    { header: 'No', key: 'no', width: 6 },
    { header: 'NISN', key: 'nisn', width: 16 },
    { header: 'NIS', key: 'nis', width: 14 },
    { header: 'Nama Siswa', key: 'nama', width: 32 },
    { header: 'Kelas / Rombel', key: 'kelas', width: 22 },
    { header: 'Nama File Foto (ZIP / Upload)', key: 'filename', width: 30 },
    { header: 'URL Foto Langsung (Opsional)', key: 'url', width: 38 },
    { header: 'Status Foto Saat Ini', key: 'statusFoto', width: 20 },
  ];

  sheet.columns = headers.map((h) => ({ key: h.key, width: h.width }));

  sheet.mergeCells('A1:H1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'TEMPLATE IMPORT PASFOTO SISWA';
  titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF065F46' } };
  sheet.getRow(1).height = 28;

  sheet.mergeCells('A2:H2');
  const subCell = sheet.getCell('A2');
  subCell.value =
    'Isi kolom "Nama File Foto" (misal: 0123456789.jpg) jika mengunggah file/ZIP, atau isi "URL Foto Langsung" (link gambar / Google Drive).';
  subCell.font = { italic: true, size: 10, color: { argb: 'FFCBD5E1' } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  sheet.getRow(2).height = 20;

  sheet.getRow(3).height = 8;

  const headerRow = sheet.getRow(4);
  headers.forEach((h, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = h.header;
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'thin', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
  });
  headerRow.height = 24;

  const sortedStudents = [...students].sort((a, b) => {
    const kCmp = (a.kelas || '').localeCompare(b.kelas || '');
    return kCmp !== 0 ? kCmp : (a.nama || '').localeCompare(b.nama || '');
  });

  sortedStudents.forEach((s, index) => {
    const recommendedFilename = `${cleanIdToken(s.nisn) || cleanIdToken(s.nis) || sanitizeSlug(s.nama)}.jpg`;
    const hasCustomPhoto = Boolean(s.fotoUrl && s.fotoUrl.trim());
    const row = sheet.addRow({
      no: index + 1,
      nisn: cleanIdToken(s.nisn),
      nis: cleanIdToken(s.nis),
      nama: s.nama || '',
      kelas: s.kelas || '',
      filename: recommendedFilename,
      url: hasCustomPhoto && s.fotoUrl?.startsWith('http') ? s.fotoUrl : '',
      statusFoto: hasCustomPhoto ? 'Sudah Ada Foto' : 'Belum Ada Foto',
    });

    row.eachCell((cell, colNumber) => {
      if (colNumber === 2 || colNumber === 3 || colNumber === 6 || colNumber === 7) {
        cell.numFmt = '@';
      }
      cell.alignment = {
        horizontal: colNumber === 1 || colNumber === 2 || colNumber === 3 || colNumber === 8 ? 'center' : 'left',
        vertical: 'middle',
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  const guideSheet = workbook.addWorksheet('Petunjuk_Pengisian');
  guideSheet.columns = [{ width: 92 }];
  const guideLines = [
    'PETUNJUK TEMPLATE IMPORT FOTO DATA SISWA',
    '',
    'METODE 1 — IMPORT MASSAL VIA FILE FOTO / ARSIP ZIP (PALING PRAKTIS):',
    '1. Siapkan file foto siswa format .jpg, .jpeg, .png, atau .webp.',
    '2. Beri nama masing-masing file foto sesuai salah satu format berikut:',
    '   • Berdasarkan NISN  -> contoh: 0125269826.jpg  (Paling direkomendasikan)',
    '   • Berdasarkan NIS   -> contoh: 24250001.jpg',
    '   • Format Ekspor ZIP -> contoh: VIII_-_Al_Biruni_24250001_Nama_Siswa.jpg',
    '   • Nama Lengkap      -> contoh: Kanza_Zahira_Humairah.jpg',
    '3. Anda dapat memilih langsung semua file foto sekaligus, atau mengompresnya menjadi file .zip (boleh dipisah per folder kelas).',
    '4. Unggah melalui menu Data Siswa -> Import Foto.',
    '',
    'METODE 2 — IMPORT VIA EXCEL / CSV MAPPING:',
    '1. Buka sheet "Mapping_Foto_Siswa".',
    '2. Isi kolom "Nama File Foto" sesuai nama file foto Anda (jika nama file berbeda dari NISN/NIS), ATAU isi kolom "URL Foto Langsung" dengan link gambar / link Google Drive.',
    '3. Simpan file Excel (.xlsx) atau CSV, lalu unggah pada modal Import Foto Siswa.',
  ];
  guideLines.forEach((line, idx) => {
    const r = guideSheet.addRow([line]);
    if (idx === 0 || line.startsWith('METODE')) {
      r.font = { bold: true, size: idx === 0 ? 13 : 11, color: { argb: 'FF065F46' } };
    }
  });

  return workbook;
}

export async function downloadSiswaPhotoTemplateExcel(students: Siswa[]): Promise<string> {
  const workbook = await buildPhotoTemplateWorkbook(students);
  const buffer = await workbook.xlsx.writeBuffer();
  const stamp = new Date().toISOString().split('T')[0];
  const fileName = `Template_Import_Foto_Siswa_${stamp}.xlsx`;
  saveAs(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    fileName
  );
  return fileName;
}

export async function downloadSiswaPhotoZipTemplate(students: Siswa[]): Promise<string> {
  const zip = new JSZip();
  const stamp = new Date().toISOString().split('T')[0];

  const readme = [
    'PANDUAN TEMPLATE PAKET IMPORT FOTO SISWA',
    '=======================================',
    '',
    'Cara Mengisi & Mengimpor Foto Secara Massal:',
    '1. Siapkan pasfoto siswa berformat .jpg, .jpeg, .png, atau .webp.',
    '2. Namai file foto sesuai NISN atau NIS siswa (lihat daftar pada file Template_Import_Foto_Siswa.xlsx atau Daftar_Penamaan_Foto.csv).',
    '   Contoh penamaan otomatis yang didukung:',
    '   - 0125269826.jpg (NISN)',
    '   - 24250001.jpg (NIS)',
    '   - VII_-_Ibnu_Sina_24250001_Abidzar.jpg (Format export ZIP aplikasi)',
    '   - Nama_Lengkap_Siswa.jpg',
    '3. Masukkan file foto ke dalam folder "FOTO_SISWA" (boleh dikelompokkan per subfolder kelas).',
    '4. Zip kembali folder tersebut (atau langsung pilih semua file foto saat upload), lalu unggah lewat tombol "Import Foto" di menu Data Siswa.',
    '',
  ].join('\n');

  zip.file('README_PETUNJUK.txt', readme);

  const workbook = await buildPhotoTemplateWorkbook(students);
  const xlsxBuffer = await workbook.xlsx.writeBuffer();
  zip.file('Template_Import_Foto_Siswa.xlsx', xlsxBuffer);

  const csvLines = ['No,NISN,NIS,Nama Siswa,Kelas,Contoh Nama File (NISN),Contoh Nama File (NIS)'];
  const sortedStudents = [...students].sort((a, b) => {
    const kCmp = (a.kelas || '').localeCompare(b.kelas || '');
    return kCmp !== 0 ? kCmp : (a.nama || '').localeCompare(b.nama || '');
  });

  const photoFolder = zip.folder('FOTO_SISWA');
  const classGroups = new Map<string, Siswa[]>();

  sortedStudents.forEach((s, idx) => {
    const nisn = cleanIdToken(s.nisn);
    const nis = cleanIdToken(s.nis);
    const recommendedNisn = nisn ? `${nisn}.jpg` : '-';
    const recommendedNis = nis ? `${nis}.jpg` : '-';
    csvLines.push(
      `${idx + 1},"${nisn}","${nis}","${(s.nama || '').replace(/"/g, '""')}","${(s.kelas || '').replace(/"/g, '""')}","${recommendedNisn}","${recommendedNis}"`
    );

    const kelasFolderName = (s.kelas || 'Tanpa_Kelas').replace(/[^a-zA-Z0-9_-]/g, '_');
    const existing = classGroups.get(kelasFolderName) || [];
    existing.push(s);
    classGroups.set(kelasFolderName, existing);
  });

  zip.file('Daftar_Penamaan_Foto.csv', '\uFEFF' + csvLines.join('\n'));

  classGroups.forEach((groupStudents, kelasFolderName) => {
    const subFolder = photoFolder?.folder(kelasFolderName);
    if (!subFolder) return;
    const checklist = [
      `DAFTAR PENAMAAN FILE FOTO KELAS: ${kelasFolderName}`,
      'Simpan file foto (.jpg/.png) siswa di folder ini menggunakan salah satu nama di bawah:',
      '',
      ...groupStudents.map(
        (s, i) =>
          `${i + 1}. ${s.nama} | NISN: ${s.nisn || '-'} | NIS: ${s.nis || '-'} -> ${cleanIdToken(s.nisn) || cleanIdToken(s.nis) || sanitizeSlug(s.nama)}.jpg`
      ),
    ].join('\n');
    subFolder.file('_DAFTAR_NAMA_FILE.txt', checklist);
  });

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const fileName = `Template_Paket_Foto_Siswa_${stamp}.zip`;
  saveAs(zipBlob, fileName);
  return fileName;
}

export async function parsePhotoMappingSpreadsheet(file: File): Promise<PhotoMappingRow[]> {
  const lower = file.name.toLowerCase();
  const rows: PhotoMappingRow[] = [];

  if (lower.endsWith('.xlsx')) {
    const buffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) return rows;

    let headerRowIdx = 1;
    let colIndices: Record<string, number> = {};

    sheet.eachRow((row, rowNumber) => {
      if (Object.keys(colIndices).length > 0) return;
      const values = (row.values as any[]) || [];
      const joined = values.map((v) => String(v || '').toLowerCase()).join('|');
      if (joined.includes('nisn') || joined.includes('nis') || joined.includes('nama')) {
        headerRowIdx = rowNumber;
        values.forEach((v, colIdx) => {
          const h = String(v || '').trim().toLowerCase();
          if (!h) return;
          if (h === 'nisn') colIndices.nisn = colIdx;
          else if (h === 'nis') colIndices.nis = colIdx;
          else if (h.includes('nama siswa') || h === 'nama') colIndices.nama = colIdx;
          else if (h.includes('nama file') || h === 'file' || h === 'filename') colIndices.filename = colIdx;
          else if (h.includes('url') || h.includes('link') || h === 'foto' || h === 'fotourl') colIndices.url = colIdx;
        });
      }
    });

    if (Object.keys(colIndices).length === 0) return rows;

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber <= headerRowIdx) return;
      const getVal = (idx?: number) => (idx ? String(row.getCell(idx).text || row.getCell(idx).value || '').trim() : '');
      const nisn = getVal(colIndices.nisn);
      const nis = getVal(colIndices.nis);
      const nama = getVal(colIndices.nama);
      const filename = getVal(colIndices.filename);
      const url = getVal(colIndices.url);
      if (nisn || nis || nama) {
        rows.push({ nisn, nis, nama, filename, url });
      }
    });

    return rows;
  }

  // CSV / TSV / TXT
  const text = (await file.text()).replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) return rows;
  const firstLine = lines[0];
  const delimiter = firstLine.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : ',';
  const headers = firstLine.split(delimiter).map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase());

  const findCol = (preds: ((h: string) => boolean)[]) =>
    headers.findIndex((h) => preds.some((fn) => fn(h)));

  const nisnIdx = findCol([(h) => h === 'nisn']);
  const nisIdx = findCol([(h) => h === 'nis']);
  const namaIdx = findCol([(h) => h.includes('nama siswa') || h === 'nama']);
  const fileIdx = findCol([(h) => h.includes('nama file') || h === 'file' || h === 'filename']);
  const urlIdx = findCol([(h) => h.includes('url') || h.includes('link') || h === 'foto' || h === 'fotourl']);

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    const nisn = nisnIdx >= 0 ? cols[nisnIdx] || '' : '';
    const nis = nisIdx >= 0 ? cols[nisIdx] || '' : '';
    const nama = namaIdx >= 0 ? cols[namaIdx] || '' : '';
    const filename = fileIdx >= 0 ? cols[fileIdx] || '' : '';
    const url = urlIdx >= 0 ? cols[urlIdx] || '' : '';
    if (nisn || nis || nama) {
      rows.push({ nisn, nis, nama, filename, url });
    }
  }

  return rows;
}

export function matchFilenameToStudent(
  sourceFilename: string,
  students: Siswa[],
  mappingRows: PhotoMappingRow[] = []
): { siswa: Siswa | null; method: PhotoMatchMethod } {
  const baseLower = getBaseFilename(sourceFilename);
  const stemRaw = stripExtension(sourceFilename);
  const stemSlug = sanitizeSlug(stemRaw);

  // 1. Check explicit Excel/CSV mapping first
  if (mappingRows.length > 0) {
    const mapped = mappingRows.find((r) => {
      if (!r.filename) return false;
      const mappedBase = getBaseFilename(r.filename);
      const mappedSlug = sanitizeSlug(r.filename);
      return mappedBase === baseLower || (mappedSlug && mappedSlug === stemSlug);
    });
    if (mapped) {
      const target = students.find(
        (s) =>
          (mapped.nisn && cleanIdToken(s.nisn) === cleanIdToken(mapped.nisn)) ||
          (mapped.nis && cleanIdToken(s.nis) === cleanIdToken(mapped.nis)) ||
          (mapped.nama && sanitizeSlug(s.nama) === sanitizeSlug(mapped.nama))
      );
      if (target) return { siswa: target, method: 'excel_mapping' };
    }
  }

  // 2. Exact NISN match
  if (stemRaw) {
    const byNisn = students.find((s) => cleanIdToken(s.nisn) !== '' && cleanIdToken(s.nisn) === stemRaw);
    if (byNisn) return { siswa: byNisn, method: 'nisn' };
  }

  // 3. Exact NIS match
  if (stemRaw) {
    const byNis = students.find((s) => cleanIdToken(s.nis) !== '' && cleanIdToken(s.nis) === stemRaw);
    if (byNis) return { siswa: byNis, method: 'nis' };
  }

  // 4. Exact match with Unduh Pasfoto (.zip) filename convention: [Kelas]_[NIS]_[Nama]
  const byZipExportName = students.find(
    (s) => sanitizeSlug(getStudentPhotoFilename(s)) === stemSlug
  );
  if (byZipExportName) return { siswa: byZipExportName, method: 'zip_export_name' };

  // 5. Token match on filename separated by _, -, or space (e.g., "0125269826_Kanza.jpg" or "VII_24250001_Abidzar.jpg")
  const tokens = stemRaw.split(/[_\-\s]+/).map((t) => t.trim()).filter(Boolean);
  for (const tok of tokens) {
    if (tok.length >= 4 && /^\d+$/.test(tok)) {
      const byTokNisn = students.find((s) => cleanIdToken(s.nisn) === tok);
      if (byTokNisn) return { siswa: byTokNisn, method: 'nisn' };
      const byTokNis = students.find((s) => cleanIdToken(s.nis) === tok);
      if (byTokNis) return { siswa: byTokNis, method: 'nis' };
    }
  }

  // 6. Normalized full student name match
  if (stemSlug.length >= 4) {
    const byName = students.find((s) => sanitizeSlug(s.nama) === stemSlug);
    if (byName) return { siswa: byName, method: 'nama' };
  }

  return { siswa: null, method: 'unmatched' };
}

export async function extractImagesFromZipFile(
  zipFile: File,
  onProgress?: (current: number, total: number, name: string) => void
): Promise<Array<{ name: string; blob: Blob }>> {
  const zip = await JSZip.loadAsync(zipFile);
  const entries: Array<{ name: string; entry: JSZip.JSZipObject }> = [];

  zip.forEach((relativePath, entry) => {
    if (entry.dir) return;
    if (relativePath.startsWith('__MACOSX/') || relativePath.split('/').pop()?.startsWith('._')) return;
    if (IMAGE_EXT_REGEX.test(relativePath)) {
      entries.push({ name: relativePath.split('/').pop() || relativePath, entry });
    }
  });

  const result: Array<{ name: string; blob: Blob }> = [];
  for (let i = 0; i < entries.length; i++) {
    const item = entries[i];
    if (onProgress) onProgress(i + 1, entries.length, item.name);
    const blob = await item.entry.async('blob');
    result.push({ name: item.name, blob });
  }
  return result;
}
