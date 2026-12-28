import { jsPDF } from 'jspdf';
import type { SchoolSettings } from '../../types/school';

export interface KalenderPdfEvent {
  id: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  namaAcara: string;
  tipeAcara: string;
}

export type KalenderPrintMode = 'bulan' | 'tahun_ajaran' | 'tahun_kalender';

export interface DownloadKalenderPdfOptions {
  events: KalenderPdfEvent[];
  mode: KalenderPrintMode;
  viewYear: number;
  viewMonth: number; // 0-indexed
  tahunAjaran: string;
  includeKop: boolean;
  includeAgendaDanTtd: boolean;
  schoolSettings?: SchoolSettings;
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const DAY_HEADERS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAY_HEADERS_SHORT = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];

type Rgb = [number, number, number];

const EVENT_COLORS: Record<string, { fill: Rgb; text: Rgb; border: Rgb; dot: Rgb }> = {
  Libur: {
    fill: [255, 228, 230],
    text: [159, 18, 57],
    border: [253, 164, 175],
    dot: [225, 29, 72]
  },
  Ujian: {
    fill: [254, 243, 199],
    text: [146, 64, 14],
    border: [252, 211, 77],
    dot: [217, 119, 6]
  },
  'Kegiatan Khusus': {
    fill: [243, 232, 255],
    text: [107, 33, 168],
    border: [216, 180, 254],
    dot: [126, 34, 206]
  },
  Lainnya: {
    fill: [224, 242, 254],
    text: [7, 89, 133],
    border: [125, 211, 252],
    dot: [2, 132, 199]
  }
};

export function parseKalenderLocalDate(dateStr: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr || '').trim());
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  const fallback = new Date(dateStr);
  if (Number.isNaN(fallback.getTime())) return new Date();
  return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
}

function formatDateId(dateStr: string): string {
  return parseKalenderLocalDate(dateStr).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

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
        if (!ctx) {
          finish(null);
          return;
        }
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

function getEventsForDate(events: KalenderPdfEvent[], d: Date): KalenderPdfEvent[] {
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return events.filter((e) => {
    const start = parseKalenderLocalDate(e.tanggalMulai).getTime();
    const end = parseKalenderLocalDate(e.tanggalSelesai || e.tanggalMulai).getTime();
    return target >= start && target <= end;
  });
}

function getTargetMonths(
  mode: KalenderPrintMode,
  viewYear: number,
  viewMonth: number,
  tahunAjaran: string
): Array<{ y: number; m: number }> {
  if (mode === 'bulan') return [{ y: viewYear, m: viewMonth }];
  if (mode === 'tahun_kalender') {
    return Array.from({ length: 12 }, (_, idx) => ({ y: viewYear, m: idx }));
  }
  const match = String(tahunAjaran || '').match(/(\d{4})/);
  const startYear = match ? Number(match[1]) : viewMonth >= 6 ? viewYear : viewYear - 1;
  return Array.from({ length: 12 }, (_, idx) => {
    const m = (6 + idx) % 12;
    const y = m >= 6 ? startYear : startYear + 1;
    return { y, m };
  });
}

function drawLegend(doc: jsPDF, marginX: number, pageW: number, y: number): number {
  const barH = 6.8;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, y, pageW - marginX * 2, barH, 1.5, 1.5, 'FD');

  const items: Array<{ label: string; color: Rgb; border?: Rgb }> = [
    { label: 'Libur', color: EVENT_COLORS.Libur.dot },
    { label: 'Ujian (PTS/PAS)', color: EVENT_COLORS.Ujian.dot },
    { label: 'Kegiatan Khusus', color: EVENT_COLORS['Kegiatan Khusus'].dot },
    { label: 'Lainnya', color: EVENT_COLORS.Lainnya.dot },
    { label: 'Hari Minggu', color: [255, 241, 242], border: [244, 63, 94] }
  ];

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const labelW = doc.getTextWidth('Keterangan:');
  doc.setFont('helvetica', 'normal');
  const totalItemsW = items.reduce((acc, it) => acc + 3.8 + doc.getTextWidth(it.label) + 5.5, 0);
  let curX = pageW / 2 - (labelW + 4 + totalItemsW) / 2;
  const textY = y + 4.55;

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('Keterangan:', curX, textY);
  curX += labelW + 4;

  doc.setFont('helvetica', 'normal');
  for (const it of items) {
    doc.setFillColor(it.color[0], it.color[1], it.color[2]);
    if (it.border) {
      doc.setDrawColor(it.border[0], it.border[1], it.border[2]);
      doc.setLineWidth(0.25);
      doc.circle(curX + 1.2, y + barH / 2, 1.2, 'FD');
    } else {
      doc.circle(curX + 1.2, y + barH / 2, 1.2, 'F');
    }
    doc.setTextColor(30, 41, 59);
    doc.text(it.label, curX + 3.4, textY);
    curX += 3.8 + doc.getTextWidth(it.label) + 5.5;
  }

  return y + barH + 3.5;
}

export async function downloadKalenderPendidikanPdf(
  options: DownloadKalenderPdfOptions
): Promise<string> {
  const {
    events,
    mode,
    viewYear,
    viewMonth,
    tahunAjaran,
    includeKop,
    includeAgendaDanTtd,
    schoolSettings
  } = options;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageW = doc.internal.pageSize.getWidth(); // 297
  const pageH = doc.internal.pageSize.getHeight(); // 210
  const marginX = 12;
  const contentW = pageW - marginX * 2;
  const bottomLimit = pageH - 12;

  const targetMonths = getTargetMonths(mode, viewYear, viewMonth, tahunAjaran);
  const periodTitle =
    mode === 'bulan'
      ? `${MONTH_NAMES[viewMonth].toUpperCase()} ${viewYear}`
      : mode === 'tahun_kalender'
      ? `TAHUN ${viewYear}`
      : `TAHUN AJARAN ${(tahunAjaran || `${targetMonths[0].y}/${targetMonths[11].y}`).toUpperCase()}`;

  const rangeStart = new Date(targetMonths[0].y, targetMonths[0].m, 1).getTime();
  const lastM = targetMonths[targetMonths.length - 1];
  const rangeEnd = new Date(lastM.y, lastM.m + 1, 0).getTime();
  const filteredEvents = events
    .filter((e) => {
      const s = parseKalenderLocalDate(e.tanggalMulai).getTime();
      const end = parseKalenderLocalDate(e.tanggalSelesai || e.tanggalMulai).getTime();
      return end >= rangeStart && s <= rangeEnd;
    })
    .sort((a, b) => a.tanggalMulai.localeCompare(b.tanggalMulai));

  let curY = 10;

  // Kop Surat
  if (includeKop) {
    const logoData = await loadLogoPngDataUrl(schoolSettings?.logoUrl);
    if (logoData) {
      try {
        doc.addImage(logoData, 'PNG', marginX + 2, curY, 15, 15);
      } catch {
        // ignore logo render errors
      }
    }

    const centerX = pageW / 2;
    let kopTextY = curY + 3.5;
    if (schoolSettings?.namaYayasan) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(schoolSettings.namaYayasan.toUpperCase(), centerX, kopTextY, { align: 'center' });
      kopTextY += 4.2;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(15, 23, 42);
    doc.text((schoolSettings?.namaSekolah || 'SEKOLAH').toUpperCase(), centerX, kopTextY, {
      align: 'center'
    });
    kopTextY += 4;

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
      doc.text(clipText(doc, addr, contentW - 44), centerX, kopTextY, { align: 'center' });
      kopTextY += 3.3;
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
      doc.text(contact, centerX, kopTextY, { align: 'center' });
      kopTextY += 3.3;
    }

    curY = Math.max(curY + 16.5, kopTextY + 1);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.7);
    doc.line(marginX, curY, pageW - marginX, curY);
    doc.setLineWidth(0.2);
    doc.line(marginX, curY + 0.9, pageW - marginX, curY + 0.9);
    curY += 5.5;
  }

  // Document Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`KALENDER PENDIDIKAN ${periodTitle}`, pageW / 2, curY, { align: 'center' });
  curY += 4.2;
  if (mode !== 'tahun_kalender' && tahunAjaran) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Tahun Ajaran ${tahunAjaran}`, pageW / 2, curY, { align: 'center' });
    curY += 4.5;
  } else {
    curY += 1.5;
  }

  // Legend
  curY = drawLegend(doc, marginX, pageW, curY);

  // Calendar Content
  if (mode === 'bulan') {
    const colW = contentW / 7;
    const headerH = 7.5;

    // Build rows for viewed month
    const firstDayIdx = new Date(viewYear, viewMonth, 1).getDay();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();
    const daysInCur = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ date: Date; inMonth: boolean }> = [];

    for (let i = firstDayIdx - 1; i >= 0; i--) {
      cells.push({ date: new Date(viewYear, viewMonth - 1, daysInPrev - i), inMonth: false });
    }
    for (let d = 1; d <= daysInCur; d++) {
      cells.push({ date: new Date(viewYear, viewMonth, d), inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - (firstDayIdx + daysInCur) + 1;
      cells.push({ date: new Date(viewYear, viewMonth + 1, nextDay), inMonth: false });
    }

    const rowCount = cells.length / 7;
    const availH = includeAgendaDanTtd ? Math.min(118, bottomLimit - curY - 10) : bottomLimit - curY;
    const rowH = Math.max(17, Math.min(25, (availH - headerH) / rowCount));

    // Header row
    for (let c = 0; c < 7; c++) {
      const x = marginX + c * colW;
      if (c === 0) {
        doc.setFillColor(190, 18, 60);
        doc.setDrawColor(190, 18, 60);
      } else {
        doc.setFillColor(15, 23, 42);
        doc.setDrawColor(15, 23, 42);
      }
      doc.rect(x, curY, colW, headerH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text(DAY_HEADERS_FULL[c].toUpperCase(), x + colW / 2, curY + 5, { align: 'center' });
    }
    curY += headerH;

    // Day cells
    for (let r = 0; r < rowCount; r++) {
      for (let c = 0; c < 7; c++) {
        const cell = cells[r * 7 + c];
        const x = marginX + c * colW;
        const y = curY + r * rowH;
        const isSun = c === 0;

        if (!cell.inMonth) {
          doc.setFillColor(248, 250, 252);
        } else if (isSun) {
          doc.setFillColor(255, 241, 242);
        } else {
          doc.setFillColor(255, 255, 255);
        }
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.25);
        doc.rect(x, y, colW, rowH, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        if (!cell.inMonth) {
          doc.setTextColor(148, 163, 184);
        } else if (isSun) {
          doc.setTextColor(190, 18, 60);
        } else {
          doc.setTextColor(15, 23, 42);
        }
        doc.text(String(cell.date.getDate()), x + 2.2, y + 4.5);

        const dayEvts = getEventsForDate(events, cell.date);
        const maxPills = rowH >= 22 ? 3 : 2;
        let pillY = y + 6.4;
        for (const ev of dayEvts.slice(0, maxPills)) {
          const style = EVENT_COLORS[ev.tipeAcara] || EVENT_COLORS.Lainnya;
          doc.setFillColor(style.fill[0], style.fill[1], style.fill[2]);
          doc.setDrawColor(style.border[0], style.border[1], style.border[2]);
          doc.setLineWidth(0.18);
          doc.roundedRect(x + 1.5, pillY, colW - 3, 4.1, 0.8, 0.8, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(6.2);
          doc.setTextColor(style.text[0], style.text[1], style.text[2]);
          doc.text(clipText(doc, ev.namaAcara, colW - 5), x + 2.4, pillY + 2.9);
          pillY += 4.6;
        }
        if (dayEvts.length > maxPills) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(5.8);
          doc.setTextColor(71, 85, 105);
          doc.text(`+${dayEvts.length - maxPills} agenda lainnya`, x + 2, pillY + 2.2);
        }
      }
    }
    curY += rowCount * rowH + 6;
  } else {
    // 12-month grid (4 columns x 3 rows)
    const gapX = 4;
    const gapY = 3.6;
    const cols = 4;
    const rows = 3;
    const cardW = (contentW - gapX * (cols - 1)) / cols;
    const availH = bottomLimit - curY;
    const cardH = Math.min(46, (availH - gapY * (rows - 1)) / rows);
    const titleH = 5.4;
    const dayHeadH = 4.2;
    const cellW = cardW / 7;
    const cellH = (cardH - titleH - dayHeadH) / 6;

    targetMonths.forEach((tm, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x0 = marginX + col * (cardW + gapX);
      const y0 = curY + row * (cardH + gapY);

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.setFillColor(255, 255, 255);
      doc.rect(x0, y0, cardW, cardH, 'FD');

      // Title bar
      doc.setFillColor(15, 23, 42);
      doc.rect(x0, y0, cardW, titleH, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text(`${MONTH_NAMES[tm.m].toUpperCase()} ${tm.y}`, x0 + cardW / 2, y0 + 3.8, {
        align: 'center'
      });

      // Short weekday headers
      doc.setFillColor(241, 245, 249);
      doc.rect(x0, y0 + titleH, cardW, dayHeadH, 'F');
      for (let d = 0; d < 7; d++) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6);
        doc.setTextColor(d === 0 ? 190 : 51, d === 0 ? 18 : 65, d === 0 ? 60 : 85);
        doc.text(DAY_HEADERS_SHORT[d], x0 + d * cellW + cellW / 2, y0 + titleH + 2.9, {
          align: 'center'
        });
      }

      // Days
      const firstDay = new Date(tm.y, tm.m, 1).getDay();
      const totalDays = new Date(tm.y, tm.m + 1, 0).getDate();
      for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
        const slot = firstDay + dayNum - 1;
        const rIdx = Math.floor(slot / 7);
        const cIdx = slot % 7;
        const cx = x0 + cIdx * cellW;
        const cy = y0 + titleH + dayHeadH + rIdx * cellH;
        const dt = new Date(tm.y, tm.m, dayNum);
        const dayEvts = getEventsForDate(events, dt);
        const primary = dayEvts[0];
        const isSun = cIdx === 0;

        if (primary) {
          const st = EVENT_COLORS[primary.tipeAcara] || EVENT_COLORS.Lainnya;
          doc.setFillColor(st.fill[0], st.fill[1], st.fill[2]);
          doc.setDrawColor(st.border[0], st.border[1], st.border[2]);
          doc.setLineWidth(0.15);
          doc.rect(cx, cy, cellW, cellH, 'FD');
          doc.setTextColor(st.text[0], st.text[1], st.text[2]);
          doc.setFont('helvetica', 'bold');
        } else if (isSun) {
          doc.setFillColor(255, 241, 242);
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.12);
          doc.rect(cx, cy, cellW, cellH, 'FD');
          doc.setTextColor(190, 18, 60);
          doc.setFont('helvetica', 'bold');
        } else {
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.12);
          doc.rect(cx, cy, cellW, cellH, 'D');
          doc.setTextColor(30, 41, 59);
          doc.setFont('helvetica', 'normal');
        }

        doc.setFontSize(6.5);
        doc.text(String(dayNum), cx + cellW / 2, cy + cellH / 2 + 1.1, { align: 'center' });
      }
    });
  }

  // Agenda Table + Signature
  if (includeAgendaDanTtd) {
    const startAgendaOnNewPage = mode !== 'bulan' || curY + 34 > bottomLimit;
    if (startAgendaOnNewPage) {
      doc.addPage('a4', 'landscape');
      curY = 14;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `DAFTAR AGENDA KALENDER PENDIDIKAN (${periodTitle}) — ${filteredEvents.length} AGENDA`,
      marginX,
      curY
    );
    curY += 3.5;

    const colNoW = 12;
    const colDateW = 54;
    const colTypeW = 40;
    const colNameW = contentW - colNoW - colDateW - colTypeW;
    const tableHeaderH = 6.8;

    const drawAgendaHeader = () => {
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.rect(marginX, curY, contentW, tableHeaderH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(51, 65, 85);
      doc.text('NO', marginX + colNoW / 2, curY + 4.5, { align: 'center' });
      doc.text('TANGGAL', marginX + colNoW + 2.5, curY + 4.5);
      doc.text('NAMA ACARA / KEGIATAN', marginX + colNoW + colDateW + 2.5, curY + 4.5);
      doc.text('TIPE KEGIATAN', marginX + colNoW + colDateW + colNameW + 2.5, curY + 4.5);
      curY += tableHeaderH;
    };

    drawAgendaHeader();

    if (filteredEvents.length === 0) {
      doc.setDrawColor(203, 213, 225);
      doc.rect(marginX, curY, contentW, 8, 'D');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Belum ada agenda terdaftar pada periode ini.', pageW / 2, curY + 5.2, {
        align: 'center'
      });
      curY += 12;
    } else {
      filteredEvents.forEach((ev, idx) => {
        const sStr = formatDateId(ev.tanggalMulai);
        const eStr = formatDateId(ev.tanggalSelesai || ev.tanggalMulai);
        const dateLabel = sStr === eStr ? sStr : `${sStr} – ${eStr}`;
        const rowH = 6.5;
        if (curY + rowH > bottomLimit - 6) {
          doc.addPage('a4', 'landscape');
          curY = 14;
          drawAgendaHeader();
        }
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.2);
        doc.rect(marginX, curY, colNoW, rowH, 'D');
        doc.rect(marginX + colNoW, curY, colDateW, rowH, 'D');
        doc.rect(marginX + colNoW + colDateW, curY, colNameW, rowH, 'D');
        doc.rect(marginX + colNoW + colDateW + colNameW, curY, colTypeW, rowH, 'D');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);
        doc.text(String(idx + 1), marginX + colNoW / 2, curY + 4.3, { align: 'center' });
        doc.text(clipText(doc, dateLabel, colDateW - 4), marginX + colNoW + 2.5, curY + 4.3);
        doc.setFont('helvetica', 'bold');
        doc.text(clipText(doc, ev.namaAcara, colNameW - 5), marginX + colNoW + colDateW + 2.5, curY + 4.3);

        const st = EVENT_COLORS[ev.tipeAcara] || EVENT_COLORS.Lainnya;
        const badgeX = marginX + colNoW + colDateW + colNameW + 2;
        doc.setFillColor(st.fill[0], st.fill[1], st.fill[2]);
        doc.setDrawColor(st.border[0], st.border[1], st.border[2]);
        doc.roundedRect(badgeX, curY + 1.1, colTypeW - 4, 4.3, 0.8, 0.8, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(st.text[0], st.text[1], st.text[2]);
        doc.text(clipText(doc, ev.tipeAcara.toUpperCase(), colTypeW - 6), badgeX + (colTypeW - 4) / 2, curY + 4.05, {
          align: 'center'
        });

        curY += rowH;
      });
      curY += 6;
    }

    // Signature block
    if (curY + 30 > bottomLimit) {
      doc.addPage('a4', 'landscape');
      curY = 18;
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
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(`${kota ? `${kota}, ` : ''}${todayStr}`, sigCenterX, curY + 4, { align: 'center' });
    doc.text('Mengetahui, Kepala Sekolah', sigCenterX, curY + 8.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.text(schoolSettings?.kepalaSekolah || '______________________', sigCenterX, curY + 25.5, {
      align: 'center'
    });
    if (schoolSettings?.kepalaSekolah) {
      const nameW = doc.getTextWidth(schoolSettings.kepalaSekolah);
      doc.setLineWidth(0.25);
      doc.setDrawColor(15, 23, 42);
      doc.line(sigCenterX - nameW / 2, curY + 26.2, sigCenterX + nameW / 2, curY + 26.2);
    }
    if (schoolSettings?.nipKepalaSekolah) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`NIP. ${schoolSettings.nipKepalaSekolah}`, sigCenterX, curY + 30, {
        align: 'center'
      });
    }
  }

  // Page footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Kalender Pendidikan • ${schoolSettings?.namaSekolah || 'Sekolah'} • Halaman ${p} dari ${totalPages}`,
      pageW / 2,
      pageH - 5,
      { align: 'center' }
    );
  }

  const slug = periodTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const fileName = `kalender-pendidikan-${slug}.pdf`;
  doc.save(fileName);
  return fileName;
}
