import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Plus, Trash2, ChevronLeft, ChevronRight, Info, Printer, X, FileText, CheckCircle2, Download, Loader2, AlertCircle } from 'lucide-react';
import { safeSetStorageJson } from '../../utils/safeStorage';
import type { SchoolSettings } from '../../types/school';
import {
  downloadKalenderPendidikanPdf,
  parseKalenderLocalDate,
  type KalenderPrintMode
} from './kalenderPendidikanPdf';

interface KalenderEventItem {
  id: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  namaAcara: string;
  tipeAcara: string;
}

interface KalenderPendidikanProps {
  schoolSettings?: SchoolSettings;
}

type PrintMode = KalenderPrintMode;

const escapeHtml = (raw?: string | null): string =>
  String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const parseLocalDate = parseKalenderLocalDate;

const safeLogoUrl = (raw?: string | null): string => {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,)/i.test(val)) {
    return escapeHtml(val);
  }
  return '';
};

export const KalenderPendidikan: React.FC<KalenderPendidikanProps> = ({ schoolSettings }) => {
  const [events, setEvents] = useState<KalenderEventItem[]>(() => {
    try {
      const saved = localStorage.getItem('edu_kalenderList');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Current viewed month & year
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    // Default to August 2026 based on metadata
    return new Date(2026, 7, 31);
  });

  // Highlighted/Selected date
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    return new Date(2026, 7, 31);
  });

  const [form, setForm] = useState<Omit<KalenderEventItem, 'id'>>({
    tanggalMulai: '2026-08-31',
    tanggalSelesai: '2026-08-31',
    namaAcara: '',
    tipeAcara: 'Libur'
  });

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printMode, setPrintMode] = useState<PrintMode>('bulan');
  const [includeKop, setIncludeKop] = useState(true);
  const [includeAgendaDanTtd, setIncludeAgendaDanTtd] = useState(true);
  const [printTahunAjaran, setPrintTahunAjaran] = useState<string>(() => schoolSettings?.tahunAjaran || '2026/2027');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfToast, setPdfToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showPdfToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setPdfToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setPdfToast(null);
      toastTimerRef.current = null;
    }, 4500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (schoolSettings?.tahunAjaran) {
      setPrintTahunAjaran(schoolSettings.tahunAjaran);
    }
  }, [schoolSettings?.tahunAjaran]);

  useEffect(() => {
    safeSetStorageJson('edu_kalenderList', events);
  }, [events]);

  const toLocalISOString = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Pre-fill form dates when selectedDate changes
  useEffect(() => {
    const formatted = toLocalISOString(selectedDate);
    setForm(f => ({
      ...f,
      tanggalMulai: formatted,
      tanggalSelesai: formatted
    }));
  }, [selectedDate]);

  const handleAddEvent = () => {
    if (!form.tanggalMulai || !form.namaAcara) return;
    
    const end = form.tanggalSelesai || form.tanggalMulai;
    
    const newEvent: KalenderEventItem = {
      ...form,
      tanggalSelesai: end,
      id: Date.now().toString()
    };
    
    setEvents([...events, newEvent]);
    setForm({
      ...form,
      namaAcara: '',
      tanggalMulai: toLocalISOString(selectedDate),
      tanggalSelesai: toLocalISOString(selectedDate)
    });
  };

  const handleDelete = (id: string) => {
    setEvents(events.filter(e => e.id !== id));
  };

  // Color mappings for UI badges and event indicators
  const tipeColors: Record<string, { bg: string, text: string, border: string, dot: string, light: string }> = {
    'Libur': { 
      bg: 'bg-rose-500/15 text-rose-300 border-rose-500/30', 
      text: 'text-rose-300',
      border: 'border-rose-500/30',
      dot: 'bg-rose-500', 
      light: 'bg-rose-500/10' 
    },
    'Ujian': { 
      bg: 'bg-amber-500/15 text-amber-300 border-amber-500/30', 
      text: 'text-amber-300',
      border: 'border-amber-500/30',
      dot: 'bg-amber-500', 
      light: 'bg-amber-500/10' 
    },
    'Kegiatan Khusus': { 
      bg: 'bg-purple-500/15 text-purple-300 border-purple-500/30', 
      text: 'text-purple-300',
      border: 'border-purple-500/30',
      dot: 'bg-purple-500', 
      light: 'bg-purple-500/10' 
    },
    'Lainnya': { 
      bg: 'bg-sky-500/15 text-sky-300 border-sky-500/30', 
      text: 'text-sky-300',
      border: 'border-sky-500/30',
      dot: 'bg-sky-500', 
      light: 'bg-sky-500/10' 
    }
  };

  // Generate calendar days
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const getDaysInMonth = (y: number, m: number) => {
    const date = new Date(y, m, 1);
    const days = [];
    
    // Find previous month padding
    const firstDayIndex = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const prevMonthDate = new Date(y, m, 0);
    const prevMonthDaysCount = prevMonthDate.getDate();
    
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      days.push({
        date: new Date(y, m - 1, prevMonthDaysCount - i),
        isCurrentMonth: false,
      });
    }
    
    // Current month days
    const currentMonthDaysCount = new Date(y, m + 1, 0).getDate();
    for (let i = 1; i <= currentMonthDaysCount; i++) {
      days.push({
        date: new Date(y, m, i),
        isCurrentMonth: true,
      });
    }
    
    // Next month padding to complete 42 days (6 rows of 7 days)
    const totalSlots = 42;
    const remainingSlots = totalSlots - days.length;
    for (let i = 1; i <= remainingSlots; i++) {
      days.push({
        date: new Date(y, m + 1, i),
        isCurrentMonth: false,
      });
    }
    
    return days;
  };

  const calendarDays = getDaysInMonth(year, month);

  // Helper to find events falling on a given day (local date parsing avoids UTC off-by-one shift)
  const getEventsForDate = (d: Date) => {
    const targetTime = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return events.filter(e => {
      const startTime = parseLocalDate(e.tanggalMulai).getTime();
      const endTime = parseLocalDate(e.tanggalSelesai || e.tanggalMulai).getTime();
      return targetTime >= startTime && targetTime <= endTime;
    });
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const selectedDayEvents = getEventsForDate(selectedDate);

  const printEventColors: Record<string, { bg: string; text: string; border: string; cellBg: string }> = {
    'Libur': { bg: '#ffe4e6', text: '#9f1239', border: '#fda4af', cellBg: '#fecdd3' },
    'Ujian': { bg: '#fef3c7', text: '#92400e', border: '#fcd34d', cellBg: '#fde68a' },
    'Kegiatan Khusus': { bg: '#f3e8ff', text: '#6b21a8', border: '#d8b4fe', cellBg: '#e9d5ff' },
    'Lainnya': { bg: '#e0f2fe', text: '#075985', border: '#7dd3fc', cellBg: '#bae6fd' }
  };

  const getEventsForDateSafe = (d: Date): KalenderEventItem[] => {
    const targetTime = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return events.filter((e) => {
      const s = parseLocalDate(e.tanggalMulai).getTime();
      const end = parseLocalDate(e.tanggalSelesai || e.tanggalMulai).getTime();
      return targetTime >= s && targetTime <= end;
    });
  };

  const getMonthsForPrint = (): Array<{ y: number; m: number }> => {
    if (printMode === 'bulan') {
      return [{ y: year, m: month }];
    }
    if (printMode === 'tahun_kalender') {
      return Array.from({ length: 12 }, (_, idx) => ({ y: year, m: idx }));
    }
    // Tahun ajaran Juli - Juni
    const startYearMatch = String(printTahunAjaran || '').match(/(\d{4})/);
    const startYear = startYearMatch ? Number(startYearMatch[1]) : (month >= 6 ? year : year - 1);
    return Array.from({ length: 12 }, (_, idx) => {
      const m = (6 + idx) % 12;
      const y = m >= 6 ? startYear : startYear + 1;
      return { y, m };
    });
  };

  const handlePrintPdf = () => {
    const targetMonths = getMonthsForPrint();
    const schoolName = escapeHtml(schoolSettings?.namaSekolah || 'SEKOLAH');
    const yayasan = escapeHtml(schoolSettings?.namaYayasan || '');
    const addressParts = [
      schoolSettings?.alamat,
      schoolSettings?.kelurahan || schoolSettings?.desaKelurahan,
      schoolSettings?.kecamatan,
      schoolSettings?.kotaKabupaten,
      schoolSettings?.provinsi
    ].filter(Boolean);
    const fullAddress = escapeHtml(addressParts.join(', '));
    const contactParts = [
      schoolSettings?.telepon ? `Telp: ${schoolSettings.telepon}` : '',
      schoolSettings?.email ? `Email: ${schoolSettings.email}` : '',
      schoolSettings?.npsn ? `NPSN: ${schoolSettings.npsn}` : ''
    ].filter(Boolean);
    const contactLine = escapeHtml(contactParts.join(' • '));
    const logo = safeLogoUrl(schoolSettings?.logoUrl);
    const kepalaNama = escapeHtml(schoolSettings?.kepalaSekolah || '_________________________');
    const kepalaNip = escapeHtml(schoolSettings?.nipKepalaSekolah || '');
    const kota = escapeHtml(schoolSettings?.kotaKabupaten || '');
    const todayStr = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const periodTitle =
      printMode === 'bulan'
        ? `${monthNames[month].toUpperCase()} ${year}`
        : printMode === 'tahun_kalender'
        ? `TAHUN ${year}`
        : `TAHUN AJARAN ${escapeHtml(printTahunAjaran || `${targetMonths[0].y}/${targetMonths[11].y}`)}`;

    const rangeStart = new Date(targetMonths[0].y, targetMonths[0].m, 1).getTime();
    const lastM = targetMonths[targetMonths.length - 1];
    const rangeEnd = new Date(lastM.y, lastM.m + 1, 0).getTime();

    const filteredEvents = events
      .filter((e) => {
        const s = parseLocalDate(e.tanggalMulai).getTime();
        const end = parseLocalDate(e.tanggalSelesai || e.tanggalMulai).getTime();
        return end >= rangeStart && s <= rangeEnd;
      })
      .sort((a, b) => a.tanggalMulai.localeCompare(b.tanggalMulai));

    const kopHtml = includeKop
      ? `
        <div class="kop">
          ${logo ? `<img src="${logo}" class="kop-logo" alt="Logo" />` : ''}
          <div class="kop-text">
            ${yayasan ? `<div class="kop-yayasan">${yayasan}</div>` : ''}
            <div class="kop-school">${schoolName}</div>
            ${fullAddress ? `<div class="kop-meta">${fullAddress}</div>` : ''}
            ${contactLine ? `<div class="kop-meta">${contactLine}</div>` : ''}
          </div>
        </div>
      `
      : '';

    const legendHtml = `
      <div class="legend">
        <span class="legend-label">Keterangan:</span>
        <span class="legend-item"><span class="dot" style="background:#e11d48"></span>Libur</span>
        <span class="legend-item"><span class="dot" style="background:#d97706"></span>Ujian (PTS/PAS)</span>
        <span class="legend-item"><span class="dot" style="background:#7e22ce"></span>Kegiatan Khusus</span>
        <span class="legend-item"><span class="dot" style="background:#0284c7"></span>Lainnya</span>
        <span class="legend-item"><span class="dot" style="background:#f1f5f9;border:1px solid #cbd5e1"></span>Hari Minggu / Akhir Pekan</span>
      </div>
    `;

    const buildMiniMonthHtml = (y: number, m: number) => {
      const firstDay = new Date(y, m, 1).getDay();
      const totalDays = new Date(y, m + 1, 0).getDate();
      const cells: string[] = [];
      for (let i = 0; i < firstDay; i++) {
        cells.push('<td class="mini-empty"></td>');
      }
      for (let d = 1; d <= totalDays; d++) {
        const dt = new Date(y, m, d);
        const dayEvts = getEventsForDateSafe(dt);
        const isSun = dt.getDay() === 0;
        const primaryEvt = dayEvts[0];
        const styleColor = primaryEvt
          ? printEventColors[primaryEvt.tipeAcara] || printEventColors['Lainnya']
          : null;
        const cellStyle = styleColor
          ? `background:${styleColor.cellBg};color:${styleColor.text};font-weight:700;`
          : isSun
          ? 'background:#fff1f2;color:#be123c;font-weight:700;'
          : '';
        const titleAttr = dayEvts.length
          ? ` title="${escapeHtml(dayEvts.map((x) => x.namaAcara).join(', '))}"`
          : '';
        cells.push(`<td class="mini-day" style="${cellStyle}"${titleAttr}>${d}</td>`);
      }
      while (cells.length % 7 !== 0) {
        cells.push('<td class="mini-empty"></td>');
      }
      const rows: string[] = [];
      for (let i = 0; i < cells.length; i += 7) {
        rows.push(`<tr>${cells.slice(i, i + 7).join('')}</tr>`);
      }
      return `
        <div class="mini-month">
          <div class="mini-title">${monthNames[m]} ${y}</div>
          <table class="mini-table">
            <thead>
              <tr>
                <th class="sun">M</th><th>S</th><th>S</th><th>R</th><th>K</th><th>J</th><th>S</th>
              </tr>
            </thead>
            <tbody>${rows.join('')}</tbody>
          </table>
        </div>
      `;
    };

    const buildFullMonthHtml = (y: number, m: number) => {
      const cellsData = getDaysInMonth(y, m);
      const rows: string[] = [];
      for (let r = 0; r < 6; r++) {
        const slice = cellsData.slice(r * 7, r * 7 + 7);
        const hasCurrent = slice.some((c) => c.isCurrentMonth);
        if (!hasCurrent) continue;
        const tds = slice
          .map((cell) => {
            const dayEvts = getEventsForDateSafe(cell.date);
            const isSun = cell.date.getDay() === 0;
            const outCls = cell.isCurrentMonth ? '' : 'out-month';
            const sunCls = isSun ? 'sun-cell' : '';
            const pills = dayEvts
              .slice(0, 3)
              .map((ev) => {
                const c = printEventColors[ev.tipeAcara] || printEventColors['Lainnya'];
                return `<div class="evt-pill" style="background:${c.bg};color:${c.text};border-color:${c.border};">${escapeHtml(ev.namaAcara)}</div>`;
              })
              .join('');
            const more =
              dayEvts.length > 3
                ? `<div class="evt-more">+${dayEvts.length - 3} agenda lainnya</div>`
                : '';
            return `
              <td class="full-cell ${outCls} ${sunCls}">
                <div class="cell-num ${isSun ? 'sun-num' : ''}">${cell.date.getDate()}</div>
                <div class="cell-evts">${pills}${more}</div>
              </td>
            `;
          })
          .join('');
        rows.push(`<tr>${tds}</tr>`);
      }

      return `
        <table class="full-cal">
          <thead>
            <tr>
              <th class="sun">Minggu</th>
              <th>Senin</th>
              <th>Selasa</th>
              <th>Rabu</th>
              <th>Kamis</th>
              <th>Jumat</th>
              <th>Sabtu</th>
            </tr>
          </thead>
          <tbody>${rows.join('')}</tbody>
        </table>
      `;
    };

    const formatTanggalIndo = (iso: string) =>
      parseLocalDate(iso).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });

    const agendaTableHtml = includeAgendaDanTtd
      ? `
        <div class="${printMode === 'bulan' ? 'agenda-section' : 'page-break agenda-section'}">
          <div class="sub-title">Daftar Agenda Kalender Pendidikan (${periodTitle}) — Total: ${filteredEvents.length} Agenda</div>
          <table class="agenda-table">
            <thead>
              <tr>
                <th style="width:40px;text-align:center;">No</th>
                <th style="width:190px;">Tanggal</th>
                <th>Nama Acara / Kegiatan</th>
                <th style="width:140px;">Tipe Kegiatan</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredEvents.length === 0
                  ? '<tr><td colspan="4" style="text-align:center;color:#64748b;font-style:italic;padding:12px;">Belum ada agenda terdaftar pada periode ini.</td></tr>'
                  : filteredEvents
                      .map((ev, idx) => {
                        const sStr = formatTanggalIndo(ev.tanggalMulai);
                        const eStr = formatTanggalIndo(ev.tanggalSelesai || ev.tanggalMulai);
                        const rangeLabel = sStr === eStr ? sStr : `${sStr} – ${eStr}`;
                        const c = printEventColors[ev.tipeAcara] || printEventColors['Lainnya'];
                        return `
                          <tr>
                            <td style="text-align:center;">${idx + 1}</td>
                            <td>${escapeHtml(rangeLabel)}</td>
                            <td><strong>${escapeHtml(ev.namaAcara)}</strong></td>
                            <td>
                              <span class="type-badge" style="background:${c.bg};color:${c.text};border-color:${c.border};">
                                ${escapeHtml(ev.tipeAcara)}
                              </span>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>

          <div class="sig-wrap">
            <div class="sig-box">
              <div>${kota ? `${kota}, ` : ''}${escapeHtml(todayStr)}</div>
              <div>Mengetahui, Kepala Sekolah</div>
              <div class="sig-space"></div>
              <div class="sig-name">${kepalaNama}</div>
              ${kepalaNip ? `<div class="sig-nip">NIP. ${kepalaNip}</div>` : ''}
            </div>
          </div>
        </div>
      `
      : '';

    const calendarContentHtml =
      printMode === 'bulan'
        ? buildFullMonthHtml(year, month)
        : `<div class="year-grid">${targetMonths.map((tm) => buildMiniMonthHtml(tm.y, tm.m)).join('')}</div>`;

    const existingIframe = document.getElementById('kalender-pendidikan-print-iframe');
    if (existingIframe) existingIframe.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'kalender-pendidikan-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;

    doc.open();
    doc.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Kalender Pendidikan - ${periodTitle}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 11px; line-height: 1.35; background: #fff; }
    .kop { display: flex; align-items: center; gap: 14px; border-bottom: 2.5px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px; }
    .kop-logo { width: 54px; height: 54px; object-fit: contain; }
    .kop-text { flex: 1; text-align: center; }
    .kop-yayasan { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #334155; }
    .kop-school { font-size: 17px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.03em; margin: 1px 0; }
    .kop-meta { font-size: 9.5px; color: #475569; }
    .doc-title { text-align: center; margin: 6px 0 8px; }
    .doc-title h1 { font-size: 14px; margin: 0; font-weight: 900; letter-spacing: 0.04em; text-transform: uppercase; }
    .doc-title p { font-size: 10px; margin: 2px 0 0; color: #475569; font-weight: 700; }
    .legend { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; font-size: 9.5px; margin-bottom: 8px; padding: 5px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; }
    .legend-label { font-weight: 700; color: #334155; }
    .legend-item { display: inline-flex; align-items: center; gap: 4px; font-weight: 600; color: #1e293b; }
    .dot { width: 9px; height: 9px; border-radius: 99px; display: inline-block; }
    .full-cal { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .full-cal th { background: #0f172a; color: #fff; padding: 6px 4px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; border: 1px solid #0f172a; }
    .full-cal th.sun { background: #be123c; border-color: #be123c; }
    .full-cell { border: 1px solid #cbd5e1; height: 68px; vertical-align: top; padding: 4px; background: #fff; }
    .sun-cell { background: #fff1f2; }
    .out-month { opacity: 0.4; background: #f8fafc; }
    .cell-num { font-weight: 800; font-size: 11px; margin-bottom: 3px; }
    .sun-num { color: #be123c; }
    .cell-evts { display: flex; flex-direction: column; gap: 2px; }
    .evt-pill { font-size: 8.5px; font-weight: 700; padding: 2px 4px; border-radius: 4px; border: 1px solid transparent; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .evt-more { font-size: 8px; color: #475569; font-weight: 700; }
    .year-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .mini-month { border: 1px solid #cbd5e1; border-radius: 6px; overflow: hidden; break-inside: avoid; }
    .mini-title { background: #0f172a; color: #fff; font-size: 9.5px; font-weight: 800; text-transform: uppercase; text-align: center; padding: 3px 4px; letter-spacing: 0.04em; }
    .mini-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .mini-table th { font-size: 7.5px; padding: 2px 1px; background: #f1f5f9; border-bottom: 1px solid #cbd5e1; color: #334155; }
    .mini-table th.sun { color: #be123c; }
    .mini-day, .mini-empty { text-align: center; font-size: 8px; padding: 3px 1px; border: 0.5px solid #e2e8f0; height: 18px; }
    .page-break { page-break-before: always; break-before: page; }
    .agenda-section { margin-top: 12px; }
    .sub-title { font-size: 11px; font-weight: 800; text-transform: uppercase; margin-bottom: 6px; color: #0f172a; }
    .agenda-table { width: 100%; border-collapse: collapse; font-size: 10px; }
    .agenda-table th { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; text-transform: uppercase; font-size: 9px; letter-spacing: 0.03em; }
    .agenda-table td { border: 1px solid #cbd5e1; padding: 5px 7px; vertical-align: top; }
    .type-badge { display: inline-block; padding: 1px 6px; border-radius: 4px; border: 1px solid transparent; font-size: 8.5px; font-weight: 700; text-transform: uppercase; }
    .sig-wrap { display: flex; justify-content: flex-end; margin-top: 20px; break-inside: avoid; }
    .sig-box { width: 240px; text-align: center; font-size: 10.5px; }
    .sig-space { height: 50px; }
    .sig-name { font-weight: 800; text-decoration: underline; }
    .sig-nip { font-size: 9.5px; color: #475569; margin-top: 2px; }
  </style>
</head>
<body>
  ${kopHtml}
  <div class="doc-title">
    <h1>KALENDER PENDIDIKAN ${periodTitle}</h1>
    ${printMode !== 'tahun_kalender' && printTahunAjaran ? `<p>Tahun Ajaran ${escapeHtml(printTahunAjaran)}</p>` : ''}
  </div>
  ${legendHtml}
  ${calendarContentHtml}
  ${agendaTableHtml}
</body>
</html>`);
    doc.close();

    setShowPrintModal(false);
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 280);
  };

  const handleDownloadPdf = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const fileName = await downloadKalenderPendidikanPdf({
        events,
        mode: printMode,
        viewYear: year,
        viewMonth: month,
        tahunAjaran: printTahunAjaran,
        includeKop,
        includeAgendaDanTtd,
        schoolSettings
      });
      setShowPrintModal(false);
      showPdfToast(`PDF berhasil diunduh: ${fileName}`, 'success');
    } catch (err) {
      console.error('Gagal membuat PDF Kalender Pendidikan:', err);
      showPdfToast('Gagal membuat file PDF. Silakan coba lagi atau gunakan Print Langsung.', 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="bg-slate-950 p-4 sm:p-6 rounded-3xl shadow-lg border border-slate-800 max-w-7xl mx-auto space-y-6 text-slate-100">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-500/15 text-emerald-400 rounded-2xl border border-emerald-500/30">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">Kalender Pendidikan</h3>
            <p className="text-xs text-slate-400 font-bold">Kelola agenda akademik, hari libur, jadwal ujian, dan kegiatan khusus sekolah.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowPrintModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black tracking-wide transition-all shadow-lg shadow-sky-600/20 border border-sky-400/30 cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          Cetak PDF
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Left column: Add Event & Selected Day Events */}
        <div className="lg:col-span-4 space-y-6">
          {/* Form Tambah Agenda */}
          <div className="bg-slate-900/75 p-5 sm:p-6 rounded-3xl border border-slate-800 space-y-4">
            <h4 className="font-black text-slate-100 text-sm tracking-wide uppercase flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              Tambah Agenda Pendidikan
            </h4>
            
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">Nama Acara / Kegiatan</label>
                <input 
                  type="text" 
                  placeholder="Misal: Ujian Semester, Libur Lebaran..."
                  value={form.namaAcara}
                  onChange={e => setForm({...form, namaAcara: e.target.value})}
                  className="w-full text-xs p-3 bg-slate-950 border border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 font-bold text-slate-100 transition-all placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">Tipe Kegiatan</label>
                <select
                  value={form.tipeAcara}
                  onChange={e => setForm({...form, tipeAcara: e.target.value})}
                  className="w-full text-xs p-3 bg-slate-950 border border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 font-bold text-slate-100 transition-all"
                >
                  <option value="Libur">Libur</option>
                  <option value="Ujian">Ujian (PTS/PAS)</option>
                  <option value="Kegiatan Khusus">Kegiatan Khusus (Porseni dll)</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">Tgl Mulai</label>
                  <input 
                    type="date" 
                    value={form.tanggalMulai}
                    onChange={e => setForm({...form, tanggalMulai: e.target.value})}
                    className="w-full text-[11px] p-2.5 bg-slate-950 border border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 font-bold text-slate-100 transition-all"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">Tgl Selesai</label>
                  <input 
                    type="date" 
                    value={form.tanggalSelesai}
                    onChange={e => setForm({...form, tanggalSelesai: e.target.value})}
                    className="w-full text-[11px] p-2.5 bg-slate-950 border border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 font-bold text-slate-100 transition-all"
                  />
                </div>
              </div>

              <button 
                onClick={handleAddEvent}
                disabled={!form.namaAcara || !form.tanggalMulai}
                className="w-full mt-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all text-xs shadow-lg shadow-emerald-600/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Simpan Agenda
              </button>
            </div>
          </div>

          {/* Selected Date Detail */}
          <div className="bg-slate-900/75 p-5 rounded-3xl border border-slate-800 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Detail Agenda Terpilih</span>
              <span className="text-xs font-black text-slate-200 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-700">
                {selectedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>

            <div className="space-y-3">
              {selectedDayEvents.length === 0 ? (
                <div className="text-center py-6 px-3 text-slate-400 text-xs font-medium italic bg-slate-950/60 rounded-2xl border border-dashed border-slate-800">
                  Tidak ada agenda pada tanggal ini. Ketuk tanggal pada kalender untuk merencanakan agenda baru.
                </div>
              ) : (
                selectedDayEvents.map(e => {
                  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
                  const sDisp = parseLocalDate(e.tanggalMulai).toLocaleDateString('id-ID', opts);
                  const eDisp = parseLocalDate(e.tanggalSelesai || e.tanggalMulai).toLocaleDateString('id-ID', opts);
                  const isSingle = sDisp === eDisp;
                  const colors = tipeColors[e.tipeAcara] || tipeColors['Lainnya'];

                  return (
                    <div key={e.id} className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 group">
                      <div className="space-y-1 min-w-0">
                        <p className="font-bold text-slate-100 text-xs truncate">{e.namaAcara}</p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] text-slate-400 font-bold">📅 {isSingle ? sDisp : `${sDisp} - ${eDisp}`}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-black uppercase tracking-wider border ${colors.bg}`}>
                            {e.tipeAcara}
                          </span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDelete(e.id)} 
                        className="p-1.5 hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right column: The interactive monthly calendar grid */}
        <div className="lg:col-span-8 space-y-4">
          {/* Month Navigation Header */}
          <div className="flex items-center justify-between p-4 bg-slate-900 text-white rounded-3xl border border-slate-800 shadow-xl">
            <button
              onClick={handlePrevMonth}
              className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-center">
              <h4 className="font-black text-sm uppercase tracking-widest">{monthNames[month]} {year}</h4>
              <p className="text-[10px] text-slate-400 font-bold mt-0.5">Sistem Manajemen Kalender Akademik</p>
            </div>
            <button
              onClick={handleNextMonth}
              className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Calendar Grid Boxed */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-lg">
            {/* Days of week header */}
            <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-900 text-center text-[10px] font-black uppercase tracking-wider text-slate-400 py-3">
              <div className="text-rose-400">Min</div>
              <div>Sen</div>
              <div>Sel</div>
              <div>Rab</div>
              <div>Kam</div>
              <div>Jum</div>
              <div>Sab</div>
            </div>

            {/* Date cells grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-800 bg-slate-800/40">
              {calendarDays.map((cell, index) => {
                const dayEvents = getEventsForDate(cell.date);
                const isSelected = selectedDate.toDateString() === cell.date.toDateString();
                const isToday = new Date().toDateString() === cell.date.toDateString();
                const isSunday = cell.date.getDay() === 0;

                return (
                  <div
                    key={index}
                    onClick={() => setSelectedDate(cell.date)}
                    className={`min-h-[82px] sm:min-h-[96px] bg-slate-950 p-1.5 sm:p-2 flex flex-col justify-between cursor-pointer transition-all hover:bg-slate-900/90 relative group ${
                      !cell.isCurrentMonth ? 'opacity-35' : ''
                    } ${isSelected ? 'ring-2 ring-emerald-500 ring-inset bg-emerald-950/35' : ''}`}
                  >
                    {/* Day number & Today badge */}
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-black px-2 py-1 rounded-lg ${
                        isToday ? 'bg-emerald-600 text-white' : 
                        isSunday ? 'text-rose-400' : 'text-slate-200'
                      }`}>
                        {cell.date.getDate()}
                      </span>
                      {isToday && (
                        <span className="text-[8px] font-black text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 px-1.5 py-0.5 rounded-md uppercase tracking-wider hidden sm:inline">Hari Ini</span>
                      )}
                    </div>

                    {/* Day events visual indicators */}
                    <div className="space-y-1 mt-2 flex-1 flex flex-col justify-end">
                      {dayEvents.slice(0, 2).map((e) => {
                        const colors = tipeColors[e.tipeAcara] || tipeColors['Lainnya'];
                        return (
                          <div 
                            key={e.id}
                            title={`${e.namaAcara} (${e.tipeAcara})`}
                            className={`px-1.5 py-0.5 rounded text-[8px] font-bold truncate max-w-full border ${colors.bg} ${colors.text}`}
                          >
                            {e.namaAcara}
                          </div>
                        );
                      })}
                      {dayEvents.length > 2 && (
                        <div className="text-[8px] font-black text-slate-400 pl-1">
                          +{dayEvents.length - 2} Lainnya
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Color Legend & Info */}
          <div className="p-4 bg-slate-900/75 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-bold">
              <Info className="w-4 h-4 text-slate-400" />
              <span>Petunjuk Tipe Kegiatan:</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[10px] font-black uppercase tracking-wider">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="text-rose-300">Libur</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="text-amber-300">Ujian</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                <span className="text-purple-300">Kegiatan Khusus</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                <span className="text-sky-300">Lainnya</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Cetak PDF Kalender Pendidikan */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white">Cetak PDF Kalender Pendidikan</h4>
                  <p className="text-[11px] text-slate-400 font-medium">Format A4 Landscape siap cetak &amp; simpan PDF</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Pilih Periode Cetak
                </label>
                {(
                  [
                    {
                      id: 'bulan' as PrintMode,
                      title: `Bulan Aktif (${monthNames[month]} ${year})`,
                      desc: 'Tampilan kalender 1 bulan penuh beserta nama kegiatan & tabel agenda.'
                    },
                    {
                      id: 'tahun_ajaran' as PrintMode,
                      title: '1 Tahun Ajaran (Juli – Juni)',
                      desc: 'Kalender Pendidikan 12 bulan (4×3) lengkap dengan rekap agenda tahunan.'
                    },
                    {
                      id: 'tahun_kalender' as PrintMode,
                      title: `1 Tahun Kalender (Jan – Des ${year})`,
                      desc: `Seluruh 12 bulan pada tahun ${year} dalam satu lembar rapi + daftar agenda.`
                    }
                  ]
                ).map((opt) => {
                  const active = printMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPrintMode(opt.id)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                        active
                          ? 'bg-sky-500/15 border-sky-400 ring-1 ring-sky-400/40'
                          : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/50'
                      }`}
                    >
                      <div>
                        <div className={`text-xs font-black ${active ? 'text-sky-300' : 'text-slate-100'}`}>
                          {opt.title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {opt.desc}
                        </div>
                      </div>
                      {active && <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>

              {printMode !== 'tahun_kalender' && (
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Label Tahun Ajaran
                  </label>
                  <input
                    type="text"
                    value={printTahunAjaran}
                    onChange={(e) => setPrintTahunAjaran(e.target.value)}
                    placeholder="2026/2027"
                    className="w-full text-xs p-2.5 bg-slate-950 border border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 font-bold text-slate-100"
                  />
                </div>
              )}

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeKop}
                    onChange={(e) => setIncludeKop(e.target.checked)}
                    className="w-4 h-4 accent-sky-500 rounded"
                  />
                  <span>Sertakan Kop Surat &amp; Logo Sekolah</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAgendaDanTtd}
                    onChange={(e) => setIncludeAgendaDanTtd(e.target.checked)}
                    className="w-4 h-4 accent-sky-500 rounded"
                  />
                  <span>Sertakan Tabel Daftar Agenda &amp; Tanda Tangan Kepsek</span>
                </label>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                disabled={isGeneratingPdf}
                className="px-3.5 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 disabled:opacity-50 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  disabled={isGeneratingPdf}
                  title="Buka dialog cetak browser (direkomendasikan di luar iframe preview)"
                  className="px-3.5 py-2 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Langsung
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isGeneratingPdf}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-sky-600/20 transition-all cursor-pointer"
                >
                  {isGeneratingPdf ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Menyiapkan PDF...
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Unduh PDF
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifikasi Unduh PDF */}
      {pdfToast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-2xl text-xs font-bold max-w-sm ${
            pdfToast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/95 border-rose-500/40 text-rose-200'
          }`}
        >
          {pdfToast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="leading-snug break-words">{pdfToast.message}</span>
        </div>
      )}
    </div>
  );
};

