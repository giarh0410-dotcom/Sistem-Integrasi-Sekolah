import { jsPDF } from 'jspdf';
import type { BukuTamuItem, SchoolSettings } from '../types/school';

function clipText(doc: jsPDF, text: string, maxWidth: number): string {
  const raw = String(text || '').trim();
  if (!raw) return '';
  if (doc.getTextWidth(raw) <= maxWidth) return raw;
  const ell = '...';
  const ellW = doc.getTextWidth(ell);
  let out = raw;
  while (out.length > 1 && doc.getTextWidth(out) + ellW > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + ell;
}

function parseLocalDate(dateStr: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || '').trim());
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatDateId(dateStr: string): string {
  return parseLocalDate(dateStr).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

async function loadLogoPngDataUrl(url?: string): Promise<string | null> {
  if (!url || !url.trim()) return null;
  if (url.startsWith('data:image/png') || url.startsWith('data:image/jpeg')) return url;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: string | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), 2500);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 160;
        canvas.height = img.naturalHeight || img.height || 160;
        const ctx = canvas.getContext('2d');
        if (!ctx) return finish(null);
        ctx.drawImage(img, 0, 0);
        finish(canvas.toDataURL('image/png'));
      } catch {
        finish(null);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(null);
    };
    img.src = url;
  });
}

export interface DownloadBukuTamuPdfOptions {
  items: BukuTamuItem[];
  periodLabel: string;
  schoolSettings?: SchoolSettings;
}

export async function downloadBukuTamuReportPdf(
  options: DownloadBukuTamuPdfOptions
): Promise<string> {
  const { items, periodLabel, schoolSettings } = options;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageW = doc.internal.pageSize.getWidth(); // 297
  const pageH = doc.internal.pageSize.getHeight(); // 210
  const marginX = 11;
  const contentW = pageW - marginX * 2;
  const bottomLimit = pageH - 13;

  let curY = 10;

  // Kop Surat
  const logoData = await loadLogoPngDataUrl(schoolSettings?.logoUrl);
  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', marginX + 2, curY, 14.5, 14.5);
    } catch {
      // ignore invalid logo
    }
  }

  const centerX = pageW / 2;
  let kopY = curY + 3.5;
  if (schoolSettings?.namaYayasan) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(schoolSettings.namaYayasan.toUpperCase(), centerX, kopY, { align: 'center' });
    kopY += 4;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  doc.text((schoolSettings?.namaSekolah || 'SEKOLAH').toUpperCase(), centerX, kopY, {
    align: 'center'
  });
  kopY += 3.8;

  const addr = [
    schoolSettings?.alamat,
    schoolSettings?.kelurahan || schoolSettings?.desaKelurahan,
    schoolSettings?.kecamatan,
    schoolSettings?.kotaKabupaten,
    schoolSettings?.provinsi
  ]
    .filter(Boolean)
    .join(', ');
  if (addr) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(clipText(doc, addr, contentW - 42), centerX, kopY, { align: 'center' });
    kopY += 3.2;
  }

  const contact = [
    schoolSettings?.telepon ? `Telp: ${schoolSettings.telepon}` : '',
    schoolSettings?.email ? `Email: ${schoolSettings.email}` : '',
    schoolSettings?.npsn ? `NPSN: ${schoolSettings.npsn}` : ''
  ]
    .filter(Boolean)
    .join('  •  ');
  if (contact) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(contact, centerX, kopY, { align: 'center' });
    kopY += 3.2;
  }

  curY = Math.max(curY + 16, kopY + 1);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.7);
  doc.line(marginX, curY, pageW - marginX, curY);
  doc.setLineWidth(0.2);
  doc.line(marginX, curY + 0.9, pageW - marginX, curY + 0.9);
  curY += 5.5;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text('BUKU TAMU DIGITAL SEKOLAH', centerX, curY, { align: 'center' });
  curY += 4.2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Periode: ${periodLabel}`, centerX, curY, { align: 'center' });
  curY += 5;

  // Summary bar
  const totalRombongan = items.reduce((sum, i) => sum + (Number(i.jumlahRombongan) || 1), 0);
  const sedangBerkunjung = items.filter((i) => i.status === 'Sedang Berkunjung').length;
  const selesai = items.filter((i) => i.status === 'Selesai').length;
  const summaryH = 7;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, curY, contentW, summaryH, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);
  const summaryText = `Total Kunjungan: ${items.length}   •   Total Orang/Rombongan: ${totalRombongan}   •   Sedang Berkunjung: ${sedangBerkunjung}   •   Selesai: ${selesai}`;
  doc.text(summaryText, centerX, curY + 4.6, { align: 'center' });
  curY += summaryH + 3.5;

  // Table columns (total = 275mm)
  const cols = [
    { key: 'no', label: 'NO', w: 9 },
    { key: 'kode', label: 'KODE', w: 24 },
    { key: 'waktu', label: 'TANGGAL / JAM', w: 30 },
    { key: 'nama', label: 'NAMA TAMU & INSTANSI', w: 48 },
    { key: 'hp', label: 'NO. HP', w: 26 },
    { key: 'kategori', label: 'KATEGORI', w: 28 },
    { key: 'tujuan', label: 'BERTEMU DENGAN', w: 32 },
    { key: 'keperluan', label: 'KEPERLUAN', w: 42 },
    { key: 'status', label: 'STATUS', w: 18 },
    { key: 'ttd', label: 'PARAF', w: 18 }
  ];

  const headerH = 7;
  const drawTableHeader = () => {
    let x = marginX;
    doc.setFillColor(15, 23, 42);
    doc.setDrawColor(15, 23, 42);
    doc.rect(marginX, curY, contentW, headerH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(255, 255, 255);
    for (const col of cols) {
      doc.text(col.label, x + col.w / 2, curY + 4.6, { align: 'center' });
      x += col.w;
    }
    curY += headerH;
  };

  drawTableHeader();

  if (items.length === 0) {
    doc.setDrawColor(203, 213, 225);
    doc.rect(marginX, curY, contentW, 10, 'D');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Belum ada data kunjungan tamu pada periode ini.', centerX, curY + 6.2, {
      align: 'center'
    });
    curY += 14;
  } else {
    items.forEach((item, idx) => {
      const rowH = 12.5;
      if (curY + rowH > bottomLimit) {
        doc.addPage('a4', 'landscape');
        curY = 12;
        drawTableHeader();
      }

      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, curY, contentW, rowH, 'F');
      }

      let x = marginX;
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      for (const col of cols) {
        doc.rect(x, curY, col.w, rowH, 'D');
        x += col.w;
      }

      x = marginX;
      doc.setTextColor(30, 41, 59);
      // No
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.text(String(idx + 1), x + cols[0].w / 2, curY + 7, { align: 'center' });
      x += cols[0].w;

      // Kode
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.text(clipText(doc, item.kodeKunjungan, cols[1].w - 2.5), x + 1.4, curY + 6.2);
      if (item.noKartuTamu) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.5);
        doc.setTextColor(100, 116, 139);
        doc.text(clipText(doc, `Kartu: ${item.noKartuTamu}`, cols[1].w - 2.5), x + 1.4, curY + 9.5);
        doc.setTextColor(30, 41, 59);
      }
      x += cols[1].w;

      // Waktu
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.text(formatDateId(item.tanggal), x + 1.4, curY + 5.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(71, 85, 105);
      const jamText = item.jamKeluar ? `${item.jamMasuk} - ${item.jamKeluar}` : `${item.jamMasuk} - Aktif`;
      doc.text(jamText, x + 1.4, curY + 8.8);
      doc.setTextColor(30, 41, 59);
      x += cols[2].w;

      // Nama & Instansi
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.text(clipText(doc, item.namaTamu, cols[3].w - 3), x + 1.5, curY + 5.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.9);
      doc.setTextColor(71, 85, 105);
      const inst = item.jumlahRombongan > 1 ? `${item.instansiAsal} (${item.jumlahRombongan} org)` : item.instansiAsal;
      doc.text(clipText(doc, inst, cols[3].w - 3), x + 1.5, curY + 8.9);
      doc.setTextColor(30, 41, 59);
      x += cols[3].w;

      // No HP
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.3);
      doc.text(clipText(doc, item.noHp || '-', cols[4].w - 2.5), x + 1.4, curY + 6.8);
      x += cols[4].w;

      // Kategori
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      const katLines = doc.splitTextToSize(item.kategoriTamu, cols[5].w - 2.5).slice(0, 2);
      doc.text(katLines, x + 1.4, curY + 5.2);
      x += cols[5].w;

      // Bertemu Dengan
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      const hostLines = doc.splitTextToSize(item.bertamuDengan || '-', cols[6].w - 2.5).slice(0, 2);
      doc.text(hostLines, x + 1.4, curY + 5.2);
      x += cols[6].w;

      // Keperluan
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      const kepLines = doc.splitTextToSize(item.keperluan || '-', cols[7].w - 2.5).slice(0, 3);
      doc.text(kepLines, x + 1.4, curY + 4.4);
      x += cols[7].w;

      // Status
      const statusLabel = item.status === 'Sedang Berkunjung' ? 'Aktif' : item.status;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      if (item.status === 'Sedang Berkunjung') doc.setTextColor(180, 83, 9);
      else if (item.status === 'Selesai') doc.setTextColor(4, 120, 87);
      else doc.setTextColor(159, 18, 57);
      doc.text(statusLabel, x + cols[8].w / 2, curY + 6.8, { align: 'center' });
      doc.setTextColor(30, 41, 59);
      x += cols[8].w;

      // Paraf / TTD
      if (item.tandaTanganDataUrl && item.tandaTanganDataUrl.startsWith('data:image/')) {
        try {
          doc.addImage(item.tandaTanganDataUrl, 'PNG', x + 1.2, curY + 1.2, cols[9].w - 2.4, rowH - 2.4);
        } catch {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(5.5);
          doc.setTextColor(148, 163, 184);
          doc.text('-', x + cols[9].w / 2, curY + 6.8, { align: 'center' });
        }
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6);
        doc.setTextColor(148, 163, 184);
        doc.text('-', x + cols[9].w / 2, curY + 6.8, { align: 'center' });
      }

      curY += rowH;
    });
    curY += 6;
  }

  // Signature block
  if (curY + 31 > bottomLimit) {
    doc.addPage('a4', 'landscape');
    curY = 16;
  }
  const sigW = 68;
  const sigCenterX = pageW - marginX - sigW / 2;
  const kota = schoolSettings?.kotaKabupaten || '';
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(30, 41, 59);
  doc.text(`${kota ? `${kota}, ` : ''}${todayStr}`, sigCenterX, curY + 4, { align: 'center' });
  doc.text('Mengetahui, Kepala Sekolah', sigCenterX, curY + 8.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text(schoolSettings?.kepalaSekolah || '______________________', sigCenterX, curY + 25.5, {
    align: 'center'
  });
  if (schoolSettings?.kepalaSekolah) {
    const nw = doc.getTextWidth(schoolSettings.kepalaSekolah);
    doc.setLineWidth(0.25);
    doc.setDrawColor(15, 23, 42);
    doc.line(sigCenterX - nw / 2, curY + 26.2, sigCenterX + nw / 2, curY + 26.2);
  }
  if (schoolSettings?.nipKepalaSekolah) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`NIP. ${schoolSettings.nipKepalaSekolah}`, sigCenterX, curY + 30, {
      align: 'center'
    });
  }

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Buku Tamu Digital • ${schoolSettings?.namaSekolah || 'Sekolah'} • Halaman ${p} dari ${totalPages}`,
      centerX,
      pageH - 5,
      { align: 'center' }
    );
  }

  const slug = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const fileName = `buku-tamu-${slug || 'sekolah'}.pdf`;
  doc.save(fileName);
  return fileName;
}

export async function downloadKartuTamuPdf(
  item: BukuTamuItem,
  schoolSettings?: SchoolSettings
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a5' // 210 x 148
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 10;

  // Outer card frame
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.roundedRect(margin, margin, pageW - margin * 2, pageH - margin * 2, 3, 3, 'D');

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, margin, pageW - margin * 2, 24, 3, 3, 'F');
  doc.rect(margin, margin + 12, pageW - margin * 2, 12, 'F');

  const logoData = await loadLogoPngDataUrl(schoolSettings?.logoUrl);
  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', margin + 5, margin + 4, 16, 16);
    } catch {
      // ignore
    }
  }

  const textStartX = logoData ? margin + 25 : margin + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('TANDA TERIMA & KARTU KUNJUNGAN TAMU', textStartX, margin + 8.5);
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(clipText(doc, (schoolSettings?.namaSekolah || 'SEKOLAH').toUpperCase(), pageW - textStartX - 48), textStartX, margin + 15.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Kode: ${item.kodeKunjungan}${item.noKartuTamu ? `  •  No. Kartu: ${item.noKartuTamu}` : ''}`, textStartX, margin + 20.5);

  // Status badge top right
  const badgeColor: [number, number, number] =
    item.status === 'Sedang Berkunjung'
      ? [245, 158, 11]
      : item.status === 'Selesai'
      ? [16, 185, 129]
      : [244, 63, 94];
  doc.setFillColor(badgeColor[0], badgeColor[1], badgeColor[2]);
  doc.roundedRect(pageW - margin - 42, margin + 7, 36, 9, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(255, 255, 255);
  doc.text(item.status === 'Sedang Berkunjung' ? 'AKTIF' : item.status.toUpperCase(), pageW - margin - 24, margin + 12.7, {
    align: 'center'
  });

  // Body
  let y = margin + 33;
  const labelX = margin + 7;
  const valX = margin + 52;
  const photoReserveW = item.fotoTamuDataUrl ? 34 : 0;
  const maxValW = pageW - margin - valX - 8 - photoReserveW;

  if (item.fotoTamuDataUrl && item.fotoTamuDataUrl.startsWith('data:image/')) {
    try {
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.rect(pageW - margin - 35, y - 2, 28, 34, 'D');
      doc.addImage(item.fotoTamuDataUrl, 'JPEG', pageW - margin - 34.5, y - 1.5, 27, 33);
    } catch {
      // ignore
    }
  }

  const rows: Array<[string, string]> = [
    ['Nama Tamu', item.namaTamu],
    ['Instansi / Asal', item.instansiAsal],
    ['Kategori', item.kategoriTamu],
    ['No. Telepon / WA', item.noHp || '-'],
    ['Bertemu Dengan', item.bertamuDengan],
    ['Jumlah Rombongan', `${item.jumlahRombongan || 1} orang`],
    ['Tanggal Kunjungan', formatDateId(item.tanggal)],
    ['Jam Masuk / Keluar', `${item.jamMasuk}  /  ${item.jamKeluar || 'Belum check-out'}`],
    ['Keperluan', item.keperluan]
  ];

  for (const [label, value] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(100, 116, 139);
    doc.text(label, labelX, y);
    doc.text(':', valX - 3, y);
    doc.setFont('helvetica', label === 'Nama Tamu' ? 'bold' : 'normal');
    doc.setFontSize(label === 'Nama Tamu' ? 10 : 8.5);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(value, maxValW).slice(0, 2);
    doc.text(lines, valX, y);
    y += Math.max(7.2, lines.length * 4.5 + 2.5);
  }

  // Bottom signatures
  const sigY = pageH - margin - 26;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin + 6, sigY - 3, pageW - margin - 6, sigY - 3);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Tanda Tangan Tamu', margin + 35, sigY + 1.5, { align: 'center' });
  doc.text('Petugas Penerima', pageW - margin - 35, sigY + 1.5, { align: 'center' });

  if (item.tandaTanganDataUrl && item.tandaTanganDataUrl.startsWith('data:image/')) {
    try {
      doc.addImage(item.tandaTanganDataUrl, 'PNG', margin + 17, sigY + 3, 36, 14);
    } catch {
      // ignore
    }
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(clipText(doc, item.namaTamu, 50), margin + 35, sigY + 20.5, { align: 'center' });
  doc.text(clipText(doc, item.dicatatOleh || 'Petugas Sekolah', 50), pageW - margin - 35, sigY + 20.5, {
    align: 'center'
  });

  const fileName = `kartu-tamu-${item.kodeKunjungan.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
  doc.save(fileName);
  return fileName;
}

async function renderQrPngDataUrl(text: string, sizePx = 560): Promise<string | null> {
  try {
    const { BrowserQRCodeSvgWriter } = await import('@zxing/library');
    const writer = new BrowserQRCodeSvgWriter();
    const svg = writer.write(text, sizePx, sizePx);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', String(sizePx));
    svg.setAttribute('height', String(sizePx));
    const svgXml = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(svgBlob);

    return await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = sizePx;
          canvas.height = sizePx;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            return resolve(null);
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, sizePx, sizePx);
          ctx.drawImage(img, 0, 0, sizePx, sizePx);
          URL.revokeObjectURL(objectUrl);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          URL.revokeObjectURL(objectUrl);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      img.src = objectUrl;
    });
  } catch {
    return null;
  }
}

export async function downloadPosterQrBukuTamuPdf(
  publicUrl: string,
  schoolSettings?: SchoolSettings
): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4' // 210 x 297
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const centerX = pageW / 2;

  // Outer card frame
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 74, 'F');
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 74, pageW, 5, 'F');

  // Logo
  const logoData = await loadLogoPngDataUrl(schoolSettings?.logoUrl);
  let headerY = 20;
  if (logoData) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(centerX - 13, 12, 26, 26, 4, 4, 'F');
      doc.addImage(logoData, 'PNG', centerX - 10.5, 14.5, 21, 21);
      headerY = 48;
    } catch {
      headerY = 24;
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(94, 234, 212);
  doc.text('SELAMAT DATANG • BUKU TAMU DIGITAL', centerX, headerY, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  const schoolNameLines = doc
    .splitTextToSize((schoolSettings?.namaSekolah || 'SEKOLAH').toUpperCase(), pageW - 30)
    .slice(0, 2);
  doc.text(schoolNameLines, centerX, headerY + 10, { align: 'center' });

  // Scan instruction
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text('SCAN QR UNTUK MENGISI BUKU TAMU', centerX, 98, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Tanpa perlu login atau memasang aplikasi tambahan', centerX, 106, { align: 'center' });

  // QR Frame
  const qrSize = 102;
  const qrX = centerX - qrSize / 2;
  const qrY = 116;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(13, 148, 136);
  doc.setLineWidth(1.2);
  doc.roundedRect(qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 6, 6, 'FD');

  const qrPng = await renderQrPngDataUrl(publicUrl, 600);
  if (qrPng) {
    doc.addImage(qrPng, 'PNG', qrX, qrY, qrSize, qrSize);
  }

  // Steps box
  const stepY = 236;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(24, stepY, pageW - 48, 30, 4, 4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Cara Mengisi:', 31, stepY + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text('1. Arahkan kamera HP Anda ke kode QR di atas, lalu buka tautan yang muncul.', 31, stepY + 14.5);
  doc.text('2. Isi data kunjungan, tujuan bertemu, dan tanda tangan digital lalu kirim.', 31, stepY + 20);
  doc.text('3. Simpan Kode Kunjungan Anda untuk melakukan check-out mandiri saat pulang.', 31, stepY + 25.5);

  // URL footer
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(13, 148, 136);
  doc.text('Atau buka tautan langsung:', centerX, pageH - 20, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const urlLines = doc.splitTextToSize(publicUrl, pageW - 32).slice(0, 2);
  doc.text(urlLines, centerX, pageH - 14.5, { align: 'center' });

  const fileName = 'poster-qr-buku-tamu.pdf';
  doc.save(fileName);
  return fileName;
}

