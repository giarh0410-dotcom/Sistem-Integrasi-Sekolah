import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import { Guru } from '../types/school';

export interface ExportGuruOptions {
  filterLabel?: string;
  fileNamePrefix?: string;
  schoolName?: string;
}

const DEFAULT_SCHOOL_NAME = 'SMP ISLAM MODERN AL FAKHIR';

function formatDateId(date: Date): string {
  const bulan = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${date.getDate()} ${bulan[date.getMonth()]} ${date.getFullYear()}`;
}

function formatSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getTodayStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function safeStr(val: string | number | boolean | undefined | null): string {
  if (val === undefined || val === null) return '';
  return String(val).trim();
}

function getFullDisplayName(g: Guru): string {
  const depan = safeStr(g.gelarDepan);
  const nama = safeStr(g.nama);
  const belakang = safeStr(g.gelarBelakang);
  let full = nama;
  if (depan && !full.toLowerCase().startsWith(depan.toLowerCase())) {
    full = `${depan} ${full}`.trim();
  }
  if (belakang && !full.toLowerCase().includes(belakang.toLowerCase())) {
    full = `${full}, ${belakang}`.trim();
  }
  return full || '-';
}

function buildFileName(ext: 'xlsx' | 'csv' | 'pdf', options?: ExportGuruOptions): string {
  const base = options?.fileNamePrefix ? formatSlug(options.fileNamePrefix) : 'data_guru';
  return `${base}_${getTodayStamp()}.${ext}`;
}

export async function exportGuruToExcel(
  teachers: Guru[],
  options?: ExportGuruOptions
): Promise<string> {
  const schoolName = (options?.schoolName || DEFAULT_SCHOOL_NAME).toUpperCase();
  const filterLabel = options?.filterLabel || 'Semua Data Guru';
  const todayText = formatDateId(new Date());

  const totalPns = teachers.filter((g) => g.status === 'PNS').length;
  const totalGty = teachers.filter((g) => g.status === 'GTY').length;
  const totalGtt = teachers.filter((g) => g.status === 'GTT').length;
  const totalSertifikasi = teachers.filter((g) => Boolean(g.sertifikasiGuru)).length;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = schoolName;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Data Guru', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  const columns: Array<{
    header: string;
    key: string;
    width: number;
    isText?: boolean;
    align?: 'left' | 'center' | 'right';
  }> = [
    { header: 'No', key: 'no', width: 6, align: 'center' },
    { header: 'Nama Lengkap (Gelar)', key: 'namaLengkap', width: 32 },
    { header: 'Nama Tanpa Gelar', key: 'nama', width: 28 },
    { header: 'Gelar Depan', key: 'gelarDepan', width: 13, align: 'center' },
    { header: 'Gelar Belakang', key: 'gelarBelakang', width: 15, align: 'center' },
    { header: 'L/P', key: 'jk', width: 6, align: 'center' },
    { header: 'NIP / NUPTK', key: 'nip', width: 22, isText: true, align: 'center' },
    { header: 'NIK', key: 'nik', width: 20, isText: true, align: 'center' },
    { header: 'Mata Pelajaran', key: 'mataPelajaran', width: 28 },
    { header: 'Jabatan', key: 'jabatan', width: 22 },
    { header: 'Status Pegawai', key: 'status', width: 15, align: 'center' },
    { header: 'Sertifikasi', key: 'sertifikasi', width: 15, align: 'center' },
    { header: 'Pendidikan Terakhir', key: 'pendidikan', width: 20 },
    { header: 'Tempat Lahir', key: 'tempatLahir', width: 16 },
    { header: 'Tanggal Lahir', key: 'tanggalLahir', width: 14, isText: true, align: 'center' },
    { header: 'Agama', key: 'agama', width: 12, align: 'center' },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Telepon / HP', key: 'telepon', width: 18, isText: true, align: 'center' },
    { header: 'Alamat Lengkap', key: 'alamat', width: 34 },
    { header: 'Kode Barcode', key: 'kodeBarcode', width: 20, isText: true, align: 'center' },
  ];

  sheet.columns = columns.map((c) => ({ key: c.key, width: c.width }));
  const lastColLetter = sheet.getColumn(columns.length).letter;

  sheet.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = sheet.getCell('A1');
  titleCell.value = `DATABASE TENAGA PENDIDIK (GURU) — ${schoolName}`;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF311068' } };
  titleCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  sheet.getRow(1).height = 28;

  sheet.mergeCells(`A2:${lastColLetter}2`);
  const subCell = sheet.getCell('A2');
  subCell.value = `Cakupan: ${filterLabel}  |  Diunduh: ${todayText}  |  Total: ${teachers.length} Guru (PNS: ${totalPns}, GTY: ${totalGty}, GTT: ${totalGtt}, Tersertifikasi: ${totalSertifikasi})`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF1E293B' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } };
  subCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  sheet.getRow(2).height = 20;

  sheet.getRow(3).height = 8;

  const headerRow = sheet.getRow(4);
  headerRow.height = 26;
  columns.forEach((c, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = c.header;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5B21B6' } };
    cell.alignment = { horizontal: c.align || 'left', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF1E1B4B' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };
  });

  const sortedTeachers = [...teachers].sort((a, b) =>
    safeStr(a.nama).localeCompare(safeStr(b.nama), 'id')
  );

  sortedTeachers.forEach((g, idx) => {
    const row = sheet.getRow(5 + idx);
    row.height = 21;
    const vals = [
      idx + 1,
      getFullDisplayName(g),
      safeStr(g.nama) || '-',
      safeStr(g.gelarDepan) || '-',
      safeStr(g.gelarBelakang) || '-',
      safeStr(g.jenisKelamin) || '-',
      safeStr(g.nip || g.nuptk) || '-',
      safeStr(g.nik) || '-',
      safeStr(g.mataPelajaran) || '-',
      safeStr(g.jabatan) || '-',
      safeStr(g.status) || '-',
      g.sertifikasiGuru ? 'Sudah Sertifikasi' : 'Belum',
      safeStr(g.pendidikanTerakhir) || '-',
      safeStr(g.tempatLahir) || '-',
      safeStr(g.tanggalLahir) || '-',
      safeStr(g.agama) || '-',
      safeStr(g.email) || '-',
      safeStr(g.telepon) || '-',
      safeStr(g.alamatLengkap) || '-',
      safeStr(g.kodeBarcode) || '-',
    ];

    vals.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      if (columns[colIdx].isText) cell.numFmt = '@';
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: colIdx === 1,
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF' },
      };
      cell.alignment = { horizontal: columns[colIdx].align || 'left', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
  });

  // Sheet 2: Rekap Status Pegawai
  const rekapSheet = workbook.addWorksheet('Rekap Status Guru');
  rekapSheet.columns = [
    { width: 28 },
    { width: 16 },
    { width: 18 },
  ];
  rekapSheet.mergeCells('A1:C1');
  const rTitle = rekapSheet.getCell('A1');
  rTitle.value = `REKAPITULASI DATA GURU — ${schoolName}`;
  rTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  rTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF311068' } };
  rTitle.alignment = { horizontal: 'center', vertical: 'middle' };
  rekapSheet.getRow(1).height = 26;

  const rHeader = rekapSheet.getRow(3);
  ['Kategori Status / Kualifikasi', 'Jumlah Guru', 'Keterangan'].forEach((h, i) => {
    const c = rHeader.getCell(i + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5B21B6' } };
    c.alignment = { horizontal: i === 1 ? 'center' : 'left', vertical: 'middle' };
  });
  rHeader.height = 22;

  const summaryRows: Array<[string, number, string]> = [
    ['Status Kepegawaian: PNS', totalPns, 'Pegawai Negeri Sipil'],
    ['Status Kepegawaian: GTY', totalGty, 'Guru Tetap Yayasan'],
    ['Status Kepegawaian: GTT', totalGtt, 'Guru Tidak Tetap'],
    ['Sudah Sertifikasi Pendidik', totalSertifikasi, 'Terdata bersertifikat pendidik'],
    [
      'Laki-laki',
      teachers.filter((g) => g.jenisKelamin === 'L').length,
      'Tenaga pendidik laki-laki',
    ],
    [
      'Perempuan',
      teachers.filter((g) => g.jenisKelamin === 'P').length,
      'Tenaga pendidik perempuan',
    ],
    ['Total Keseluruhan Guru', teachers.length, filterLabel],
  ];

  summaryRows.forEach(([label, count, note], idx) => {
    const r = rekapSheet.getRow(4 + idx);
    r.height = 20;
    const isTotal = idx === summaryRows.length - 1;
    [label, count, note].forEach((val, colIdx) => {
      const c = r.getCell(colIdx + 1);
      c.value = val;
      c.font = { name: 'Calibri', size: 10, bold: isTotal || colIdx === 0 };
      c.alignment = { horizontal: colIdx === 1 ? 'center' : 'left', vertical: 'middle' };
      c.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const fileName = buildFileName('xlsx', options);
  saveAs(blob, fileName);
  return fileName;
}

export function exportGuruToCsv(
  teachers: Guru[],
  options?: ExportGuruOptions
): string {
  const headers = [
    'No',
    'NIP',
    'NUPTK',
    'NIK',
    'Nama',
    'GelarDepan',
    'GelarBelakang',
    'MataPelajaran',
    'Jabatan',
    'Email',
    'Telepon',
    'JenisKelamin',
    'TempatLahir',
    'TanggalLahir',
    'Agama',
    'AlamatLengkap',
    'PendidikanTerakhir',
    'SertifikasiGuru',
    'Status',
    'KodeBarcode',
  ];

  const escapeCsv = (val: unknown) => {
    const clean = safeStr(val as any);
    if (/[",\n\r]/.test(clean)) return `"${clean.replace(/"/g, '""')}"`;
    return clean;
  };

  const sortedTeachers = [...teachers].sort((a, b) =>
    safeStr(a.nama).localeCompare(safeStr(b.nama), 'id')
  );

  const lines = [
    headers.join(','),
    ...sortedTeachers.map((g, idx) =>
      [
        idx + 1,
        g.nip,
        g.nuptk,
        g.nik,
        g.nama,
        g.gelarDepan,
        g.gelarBelakang,
        g.mataPelajaran,
        g.jabatan,
        g.email,
        g.telepon,
        g.jenisKelamin,
        g.tempatLahir,
        g.tanggalLahir,
        g.agama,
        g.alamatLengkap,
        g.pendidikanTerakhir,
        g.sertifikasiGuru ? 'Ya' : 'Tidak',
        g.status,
        g.kodeBarcode,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const fileName = buildFileName('csv', options);
  saveAs(blob, fileName);
  return fileName;
}

export function exportGuruToPdf(
  teachers: Guru[],
  options?: ExportGuruOptions
): string {
  const schoolName = (options?.schoolName || DEFAULT_SCHOOL_NAME).toUpperCase();
  const filterLabel = options?.filterLabel || 'Semua Data Guru';
  const todayText = formatDateId(new Date());

  const totalPns = teachers.filter((g) => g.status === 'PNS').length;
  const totalGty = teachers.filter((g) => g.status === 'GTY').length;
  const totalGtt = teachers.filter((g) => g.status === 'GTT').length;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth(); // 297mm
  const pageH = doc.internal.pageSize.getHeight(); // 210mm
  const marginX = 8;
  const tableW = pageW - marginX * 2; // 281mm

  const cols = [
    { label: 'NO', width: 10, align: 'center' as const },
    { label: 'NAMA LENGKAP GURU', width: 52, align: 'left' as const },
    { label: 'L/P', width: 10, align: 'center' as const },
    { label: 'NIP / NIK', width: 34, align: 'center' as const },
    { label: 'MATA PELAJARAN', width: 46, align: 'left' as const },
    { label: 'JABATAN', width: 32, align: 'left' as const },
    { label: 'PENDIDIKAN', width: 26, align: 'left' as const },
    { label: 'EMAIL & TELEPON', width: 55, align: 'left' as const },
    { label: 'STATUS', width: 16, align: 'center' as const },
  ];

  const drawPageHeader = (isFirstPage: boolean): number => {
    let y = 9;
    if (isFirstPage) {
      doc.setFillColor(49, 16, 104);
      doc.roundedRect(marginX, y, tableW, 18, 2, 2, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(`DAFTAR DATA TENAGA PENDIDIK (GURU) — ${schoolName}`, marginX + 5, y + 7.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(237, 233, 254);
      doc.text(
        `Cakupan: ${filterLabel}   |   Tanggal Unduh: ${todayText}   |   Total: ${teachers.length} Guru (PNS: ${totalPns}, GTY: ${totalGty}, GTT: ${totalGtt})`,
        marginX + 5,
        y + 13.8
      );
      y += 22;
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`DAFTAR DATA GURU — ${schoolName} (${filterLabel})`, marginX, y + 3);
      y += 7;
    }

    const headerH = 7.5;
    doc.setFillColor(91, 33, 182);
    doc.rect(marginX, y, tableW, headerH, 'F');
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    doc.rect(marginX, y, tableW, headerH, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);

    let cx = marginX;
    cols.forEach((col, i) => {
      if (i > 0) {
        doc.setDrawColor(196, 181, 253);
        doc.line(cx, y, cx, y + headerH);
      }
      const tx = col.align === 'center' ? cx + col.width / 2 : cx + 2;
      doc.text(col.label, tx, y + 4.9, { align: col.align });
      cx += col.width;
    });

    return y + headerH;
  };

  let curY = drawPageHeader(true);
  const rowH = 6.8;
  const maxY = pageH - 13;

  const fitText = (text: string, maxWidthMm: number): string => {
    const clean = safeStr(text) || '-';
    if (doc.getTextWidth(clean) <= maxWidthMm) return clean;
    let trimmed = clean;
    while (trimmed.length > 1 && doc.getTextWidth(`${trimmed}...`) > maxWidthMm) {
      trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed}...`;
  };

  const sortedTeachers = [...teachers].sort((a, b) =>
    safeStr(a.nama).localeCompare(safeStr(b.nama), 'id')
  );

  sortedTeachers.forEach((g, idx) => {
    if (curY + rowH > maxY) {
      doc.addPage('a4', 'landscape');
      curY = drawPageHeader(false);
    }

    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, curY, tableW, rowH, 'F');
    }

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.18);
    doc.rect(marginX, curY, tableW, rowH, 'S');

    const contactStr = [safeStr(g.email), safeStr(g.telepon)].filter(Boolean).join(' / ') || '-';
    const nipNikStr = safeStr(g.nip) || safeStr(g.nuptk) || safeStr(g.nik) || '-';

    const rowValues = [
      String(idx + 1),
      getFullDisplayName(g),
      safeStr(g.jenisKelamin) || '-',
      nipNikStr,
      safeStr(g.mataPelajaran) || '-',
      safeStr(g.jabatan) || '-',
      safeStr(g.pendidikanTerakhir) || '-',
      contactStr,
      safeStr(g.status) || '-',
    ];

    doc.setFontSize(7.5);
    let cx = marginX;
    cols.forEach((col, cIdx) => {
      if (cIdx > 0) {
        doc.setDrawColor(226, 232, 240);
        doc.line(cx, curY, cx, curY + rowH);
      }
      doc.setFont('helvetica', cIdx === 1 ? 'bold' : 'normal');
      doc.setTextColor(15, 23, 42);
      const cellText = fitText(rowValues[cIdx], col.width - 3.2);
      const tx = col.align === 'center' ? cx + col.width / 2 : cx + 1.8;
      doc.text(cellText, tx, curY + 4.5, { align: col.align });
      cx += col.width;
    });

    curY += rowH;
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Sistem Informasi Sekolah — ${schoolName} · Diunduh ${todayText}`,
      marginX,
      pageH - 5.5
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageW - marginX, pageH - 5.5, { align: 'right' });
  }

  const fileName = buildFileName('pdf', options);
  doc.save(fileName);
  return fileName;
}

export async function exportGuruCredentialsToExcel(
  teachers: Guru[],
  options?: ExportGuruOptions
): Promise<string> {
  const schoolName = (options?.schoolName || DEFAULT_SCHOOL_NAME).toUpperCase();
  const filterLabel = options?.filterLabel || 'Daftar Akun Login Guru';
  const todayText = formatDateId(new Date());

  const workbook = new ExcelJS.Workbook();
  workbook.creator = schoolName;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Akun Login Guru', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  const cols = [
    { header: 'No', key: 'no', width: 6, align: 'center' as const },
    { header: 'Nama Lengkap Guru', key: 'nama', width: 32, align: 'left' as const },
    { header: 'Mata Pelajaran', key: 'mapel', width: 26, align: 'left' as const },
    { header: 'NIP / NIK', key: 'nip', width: 22, align: 'center' as const, isText: true },
    { header: 'Email Login', key: 'email', width: 28, align: 'left' as const },
    { header: 'Username Akun', key: 'username', width: 24, align: 'left' as const, isText: true },
    { header: 'Password Akun', key: 'password', width: 20, align: 'left' as const, isText: true },
    { header: 'Status', key: 'status', width: 12, align: 'center' as const },
  ];

  sheet.columns = cols.map((c) => ({ key: c.key, width: c.width }));
  const lastColLetter = sheet.getColumn(cols.length).letter;

  sheet.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = sheet.getCell('A1');
  titleCell.value = `DAFTAR AKUN LOGIN GURU & PENDIDIK — ${schoolName}`;
  titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF311068' } };
  titleCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  sheet.getRow(1).height = 28;

  sheet.mergeCells(`A2:${lastColLetter}2`);
  const subCell = sheet.getCell('A2');
  subCell.value = `${filterLabel}  |  Diunduh: ${todayText}  |  Total: ${teachers.length} Guru`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF1E293B' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9FE' } };
  subCell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  sheet.getRow(2).height = 20;

  sheet.getRow(3).height = 8;

  const headerRow = sheet.getRow(4);
  headerRow.height = 24;
  cols.forEach((c, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = c.header;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5B21B6' } };
    cell.alignment = { horizontal: c.align || 'left', vertical: 'middle' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF1E1B4B' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };
  });

  const sortedTeachers = [...teachers].sort((a, b) =>
    safeStr(a.nama).localeCompare(safeStr(b.nama), 'id')
  );

  sortedTeachers.forEach((g, idx) => {
    const row = sheet.getRow(5 + idx);
    row.height = 20;
    const vals = [
      idx + 1,
      getFullDisplayName(g),
      safeStr(g.mataPelajaran) || '-',
      safeStr(g.nip || g.nik) || '-',
      safeStr(g.email) || '-',
      safeStr(g.username || g.email || g.nip) || '-',
      safeStr(g.password) || '-',
      safeStr(g.status) || '-',
    ];

    vals.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      if (cols[colIdx].isText) cell.numFmt = '@';
      cell.font = {
        name: colIdx === 5 || colIdx === 6 ? 'Consolas' : 'Calibri',
        size: 10,
        bold: colIdx === 1 || colIdx === 5,
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF' },
      };
      cell.alignment = { horizontal: cols[colIdx].align || 'left', vertical: 'middle' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const fileName = buildFileName('xlsx', {
    ...options,
    fileNamePrefix: options?.fileNamePrefix || 'akun_login_guru',
  });
  saveAs(blob, fileName);
  return fileName;
}

export function exportGuruCredentialsToCsv(
  teachers: Guru[],
  options?: ExportGuruOptions
): string {
  const headers = [
    'No',
    'Nama Lengkap Guru',
    'Mata Pelajaran',
    'NIP / NIK',
    'Email Login',
    'Username',
    'Password',
    'Status',
  ];
  const escapeCsv = (val: string) => {
    const clean = safeStr(val);
    if (/[",\n\r]/.test(clean)) return `"${clean.replace(/"/g, '""')}"`;
    return clean;
  };

  const sortedTeachers = [...teachers].sort((a, b) =>
    safeStr(a.nama).localeCompare(safeStr(b.nama), 'id')
  );

  const lines = [headers.join(',')];
  sortedTeachers.forEach((g, idx) => {
    lines.push(
      [
        String(idx + 1),
        escapeCsv(getFullDisplayName(g)),
        escapeCsv(g.mataPelajaran || '-'),
        escapeCsv(g.nip || g.nik || '-'),
        escapeCsv(g.email || '-'),
        escapeCsv(g.username || ''),
        escapeCsv(g.password || ''),
        escapeCsv(g.status || 'GTY'),
      ].join(',')
    );
  });

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const fileName = buildFileName('csv', {
    ...options,
    fileNamePrefix: options?.fileNamePrefix || 'akun_login_guru',
  });
  saveAs(blob, fileName);
  return fileName;
}

