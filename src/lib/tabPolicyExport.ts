import { BrowserQRCodeSvgWriter } from '@zxing/library';
import type {
  AplikasiPolicyTab,
  KategoriAplikasiTab,
  KebijakanAplikasiTab,
  PengaturanPolicyTab,
  PerangkatTabSiswa,
  LogPelanggaranTab,
  SchoolSettings
} from '../types/school';

export const DEFAULT_TAB_POLICY_SETTINGS: PengaturanPolicyTab = {
  id: 'current',
  domainWajib: 'belajar.id',
  strictBelajarId: true,
  blokirPlayStorePribadi: true,
  blokirUnknownSources: true,
  blokirTambahAkunPribadi: true,
  modeKioskSaatUjian: true,
  jamBelajarMulai: '07:00',
  jamBelajarSelesai: '14:30',
  intervalCheckInHari: 3,
  ouPathGoogleAdmin: '/Siswa/Tablet-Sekolah',
  adminWorkspaceEmail: 'giarh0410@gmail.com',
  pesanLayarKunci: 'Tablet ini milik sekolah dan hanya boleh digunakan dengan akun belajar.id resmi. Hubungi Admin IT/Wali Kelas untuk membuka kunci.',
  updatedAt: new Date().toISOString()
};

export interface AppPolicyTemplate {
  namaAplikasi: string;
  packageName: string;
  kategori: KategoriAplikasiTab;
  kebijakan: KebijakanAplikasiTab;
  alasan: string;
  managedGooglePlay: boolean;
}

export const RECOMMENDED_APP_POLICY_TEMPLATES: AppPolicyTemplate[] = [
  {
    namaAplikasi: 'Google Classroom',
    packageName: 'com.google.android.apps.classroom',
    kategori: 'Pendidikan',
    kebijakan: 'Diizinkan (Whitelist)',
    alasan: 'Platform resmi tugas dan materi kelas akun belajar.id.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'Google Docs',
    packageName: 'com.google.android.apps.docs.editors.docs',
    kategori: 'Produktivitas',
    kebijakan: 'Diizinkan (Whitelist)',
    alasan: 'Pengerjaan tugas dokumen dan kolaborasi siswa.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'Google Drive',
    packageName: 'com.google.android.apps.docs',
    kategori: 'Produktivitas',
    kebijakan: 'Diizinkan (Whitelist)',
    alasan: 'Penyimpanan cloud resmi terhubung akun belajar.id.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'Google Chrome (Managed)',
    packageName: 'com.android.chrome',
    kategori: 'Ujian / CBT',
    kebijakan: 'Diizinkan (Whitelist)',
    alasan: 'Browser utama untuk portal sekolah dan ujian CBT.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'Google Meet',
    packageName: 'com.google.android.apps.meetings',
    kategori: 'Pendidikan',
    kebijakan: 'Dibatasi Jam Belajar',
    alasan: 'Pembelajaran daring sesuai jadwal guru.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'TikTok',
    packageName: 'com.zhiliaoapp.musically',
    kategori: 'Media Sosial',
    kebijakan: 'Diblokir (Blacklist)',
    alasan: 'Tidak sesuai peruntukan tablet belajar sekolah.',
    managedGooglePlay: false
  },
  {
    namaAplikasi: 'Instagram',
    packageName: 'com.instagram.android',
    kategori: 'Media Sosial',
    kebijakan: 'Diblokir (Blacklist)',
    alasan: 'Berpotensi mengganggu fokus belajar siswa.',
    managedGooglePlay: false
  },
  {
    namaAplikasi: 'Roblox',
    packageName: 'com.roblox.client',
    kategori: 'Game',
    kebijakan: 'Diblokir (Blacklist)',
    alasan: 'Aplikasi game dilarang di perangkat belajar.',
    managedGooglePlay: false
  },
  {
    namaAplikasi: 'Free Fire',
    packageName: 'com.dts.freefireth',
    kategori: 'Game',
    kebijakan: 'Diblokir (Blacklist)',
    alasan: 'Aplikasi game dilarang di perangkat belajar.',
    managedGooglePlay: false
  },
  {
    namaAplikasi: 'Mobile Legends',
    packageName: 'com.mobile.legends',
    kategori: 'Game',
    kebijakan: 'Diblokir (Blacklist)',
    alasan: 'Aplikasi game dilarang di perangkat belajar.',
    managedGooglePlay: false
  }
];

export const EXTRA_QUICK_APP_TEMPLATES: AppPolicyTemplate[] = [
  {
    namaAplikasi: 'Canva',
    packageName: 'com.canva.editor',
    kategori: 'Produktivitas',
    kebijakan: 'Diizinkan (Whitelist)',
    alasan: 'Membuat poster, presentasi, dan tugas proyek siswa.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'Quizizz',
    packageName: 'com.quizizz_mobile',
    kategori: 'Ujian / CBT',
    kebijakan: 'Diizinkan (Whitelist)',
    alasan: 'Media latihan soal dan kuis interaktif kelas.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'Duolingo',
    packageName: 'com.duolingo',
    kategori: 'Pendidikan',
    kebijakan: 'Diizinkan (Whitelist)',
    alasan: 'Latihan bahasa asing pendukung mata pelajaran.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'Al-Qur\'an Indonesia',
    packageName: 'com.andi.alquran.id',
    kategori: "Al-Qur'an & Ibadah",
    kebijakan: 'Diizinkan (Whitelist)',
    alasan: 'Pendukung kegiatan tahfidz dan ibadah harian.',
    managedGooglePlay: true
  },
  {
    namaAplikasi: 'YouTube',
    packageName: 'com.google.android.youtube',
    kategori: 'Media Sosial',
    kebijakan: 'Dibatasi Jam Belajar',
    alasan: 'Akses dibatasi agar hanya untuk video pembelajaran.',
    managedGooglePlay: false
  },
  {
    namaAplikasi: 'WhatsApp',
    packageName: 'com.whatsapp',
    kategori: 'Media Sosial',
    kebijakan: 'Diblokir (Blacklist)',
    alasan: 'Aplikasi pesan pribadi tidak dipakai di tablet kelas.',
    managedGooglePlay: false
  },
  {
    namaAplikasi: 'CapCut',
    packageName: 'com.lemon.lvoverseas',
    kategori: 'Media Sosial',
    kebijakan: 'Diblokir (Blacklist)',
    alasan: 'Aplikasi hiburan/media sosial di luar kebutuhan standar.',
    managedGooglePlay: false
  },
  {
    namaAplikasi: 'PUBG Mobile',
    packageName: 'com.tencent.ig',
    kategori: 'Game',
    kebijakan: 'Diblokir (Blacklist)',
    alasan: 'Aplikasi game dilarang di perangkat belajar.',
    managedGooglePlay: false
  }
];

export interface PolicyPresetItem {
  id: 'ketat' | 'sedang' | 'pantau';
  nama: string;
  badge: string;
  deskripsi: string;
  settings: Pick<
    PengaturanPolicyTab,
    | 'strictBelajarId'
    | 'blokirPlayStorePribadi'
    | 'blokirUnknownSources'
    | 'blokirTambahAkunPribadi'
    | 'modeKioskSaatUjian'
    | 'intervalCheckInHari'
  >;
}

export const POLICY_PRESETS: PolicyPresetItem[] = [
  {
    id: 'ketat',
    nama: 'Mode Ketat',
    badge: 'Direkomendasikan',
    deskripsi: 'Wajib akun belajar.id, blokir Play Store bebas & APK, larang akun pribadi, serta kunci layar saat ujian CBT.',
    settings: {
      strictBelajarId: true,
      blokirPlayStorePribadi: true,
      blokirUnknownSources: true,
      blokirTambahAkunPribadi: true,
      modeKioskSaatUjian: true,
      intervalCheckInHari: 3
    }
  },
  {
    id: 'sedang',
    nama: 'Mode Sedang',
    badge: 'Fleksibel',
    deskripsi: 'Wajib akun belajar.id dan blokir unduh bebas/APK, tetapi tetap fleksibel tanpa mode kiosk ujian ketat.',
    settings: {
      strictBelajarId: true,
      blokirPlayStorePribadi: true,
      blokirUnknownSources: true,
      blokirTambahAkunPribadi: false,
      modeKioskSaatUjian: false,
      intervalCheckInHari: 7
    }
  },
  {
    id: 'pantau',
    nama: 'Mode Pantau Saja',
    badge: 'Ringan',
    deskripsi: 'Hanya mencatat check-in siswa dan memantau laporan aplikasi tanpa mengunci fitur perangkat.',
    settings: {
      strictBelajarId: true,
      blokirPlayStorePribadi: false,
      blokirUnknownSources: false,
      blokirTambahAkunPribadi: false,
      modeKioskSaatUjian: false,
      intervalCheckInHari: 7
    }
  }
];

export function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function normalizeDomain(raw: string): string {
  return String(raw || 'belajar.id')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '');
}

export function isValidBelajarIdEmail(email: string, domainWajib = 'belajar.id'): boolean {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const domain = normalizeDomain(domainWajib);
  if (!cleanEmail || !cleanEmail.includes('@')) return false;
  const emailDomain = cleanEmail.split('@')[1] || '';
  return emailDomain === domain || emailDomain.endsWith(`.${domain}`);
}

export function buildAndroidManagementPolicyJson(
  settings: PengaturanPolicyTab,
  appPolicies: AplikasiPolicyTab[]
): Record<string, unknown> {
  const activeApps = appPolicies.filter((a) => a.statusPermohonan === 'Aktif');
  const allowedApps = activeApps.filter((a) => a.kebijakan === 'Diizinkan (Whitelist)' || a.kebijakan === 'Dibatasi Jam Belajar');
  const blockedApps = activeApps.filter((a) => a.kebijakan === 'Diblokir (Blacklist)');
  const domain = normalizeDomain(settings.domainWajib);

  const applications = [
    ...allowedApps.map((app) => ({
      packageName: app.packageName.trim(),
      installType: app.managedGooglePlay ? 'FORCE_INSTALLED' : 'AVAILABLE',
      defaultPermissionPolicy: 'PROMPT',
      ...(app.versiMinimum ? { minimumVersionCode: Number(app.versiMinimum) || undefined } : {})
    })),
    ...blockedApps.map((app) => ({
      packageName: app.packageName.trim(),
      installType: 'BLOCKED',
      disabled: true
    }))
  ];

  return {
    _note: 'Template Kebijakan Android Management API / Managed Google Play. Impor melalui konsol MDM sekolah atau skrip Google Workspace Admin Anda.',
    _ouPathGoogleAdmin: settings.ouPathGoogleAdmin || '/Siswa/Tablet-Sekolah',
    _adminWorkspaceEmail: settings.adminWorkspaceEmail || 'giarh0410@gmail.com',
    _allowedAccountDomain: domain,
    _studyHours: {
      start: settings.jamBelajarMulai,
      end: settings.jamBelajarSelesai
    },
    playStoreMode: settings.blokirPlayStorePribadi ? 'WHITELIST' : 'BLACKLIST',
    installAppsDisabled: settings.blokirPlayStorePribadi,
    uninstallAppsDisabled: true,
    installUnknownSourcesAllowed: !settings.blokirUnknownSources,
    modifyAccountsDisabled: settings.blokirTambahAkunPribadi,
    factoryResetDisabled: true,
    safeBootDisabled: true,
    usbFileTransferDisabled: true,
    debuggingFeaturesAllowed: false,
    accountTypesWithManagementDisabled: settings.strictBelajarId ? [] : undefined,
    statusBarDisabled: settings.modeKioskSaatUjian,
    applications,
    complianceRules: [
      {
        nonComplianceDetailCondition: {
          settingName: 'applications'
        },
        packageNamesToDisable: blockedApps.map((a) => a.packageName.trim()),
        blockAction: {
          blockAfterDays: 0,
          blockScope: 'BLOCK_SCOPE_WORK_PROFILE'
        }
      }
    ],
    deviceOwnerLockScreenInfo: {
      defaultMessage: settings.pesanLayarKunci || DEFAULT_TAB_POLICY_SETTINGS.pesanLayarKunci
    }
  };
}

export function printHtmlViaIframe(title: string, bodyHtml: string): void {
  const existing = document.getElementById('tab-monitoring-print-iframe');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'tab-monitoring-print-iframe';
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
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 24px; font-size: 12px; line-height: 1.45; }
    h1 { font-size: 17px; margin: 0 0 4px; }
    h2 { font-size: 14px; margin: 16px 0 6px; }
    p.sub { margin: 0 0 12px; color: #475569; font-size: 11px; }
    .header { border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: bold; background: #e2e8f0; }
    .sig-row { display: flex; justify-content: space-between; margin-top: 32px; gap: 24px; }
    .sig-box { width: 45%; text-align: center; }
    .sig-space { height: 56px; }
    @media print { body { margin: 12px; } }
  </style>
</head>
<body>${bodyHtml}</body>
</html>`);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
}

export function buildPaktaIntegritasHtml(
  settings: PengaturanPolicyTab,
  appPolicies: AplikasiPolicyTab[],
  schoolSettings?: SchoolSettings,
  device?: PerangkatTabSiswa
): string {
  const schoolName = escapeHtml(schoolSettings?.namaSekolah || 'Sekolah');
  const kepala = escapeHtml(schoolSettings?.kepalaSekolah || 'Kepala Sekolah');
  const allowedList = appPolicies.filter((a) => a.statusPermohonan === 'Aktif' && a.kebijakan !== 'Diblokir (Blacklist)');
  const blockedList = appPolicies.filter((a) => a.statusPermohonan === 'Aktif' && a.kebijakan === 'Diblokir (Blacklist)');

  return `
    <div class="header">
      <h1>PAKTA INTEGRITAS PENGGUNAAN TABLET BELAJAR &amp; AKUN belajar.id</h1>
      <p class="sub">${schoolName} &bull; Domain Resmi: ${escapeHtml(settings.domainWajib)} &bull; Jam Belajar: ${escapeHtml(settings.jamBelajarMulai)}–${escapeHtml(settings.jamBelajarSelesai)} WIB</p>
    </div>
    ${
      device
        ? `<table>
            <tr><th style="width:28%">Nama Siswa</th><td>${escapeHtml(device.siswaNama)} (${escapeHtml(device.kelas)})</td></tr>
            <tr><th>Kode / Serial Tablet</th><td>${escapeHtml(device.kodePerangkat)} ${device.serialNumber ? `/ ${escapeHtml(device.serialNumber)}` : ''}</td></tr>
            <tr><th>Akun belajar.id</th><td>${escapeHtml(device.emailBelajarId)}</td></tr>
            <tr><th>Model Perangkat</th><td>${escapeHtml(device.merekModel || '-')}</td></tr>
          </table>`
        : ''
    }
    <h2>Ketentuan Penggunaan</h2>
    <ol>
      <li>Tablet hanya boleh digunakan untuk kegiatan pembelajaran dengan akun resmi berdomain <strong>@${escapeHtml(normalizeDomain(settings.domainWajib))}</strong>.</li>
      <li>Siswa dilarang menambahkan akun Google pribadi, mengunduh aplikasi di luar daftar resmi sekolah (Whitelist), atau memasang file APK secara mandiri (sideload).</li>
      <li>Siswa wajib melakukan pelaporan/check-in status perangkat minimal setiap <strong>${settings.intervalCheckInHari} hari</strong> sekali melalui portal sekolah.</li>
      <li>Pelanggaran kebijakan akan tercatat dalam sistem sekolah dan dapat dikenai pembatasan perangkat hingga pemanggilan wali murid.</li>
    </ol>
    <h2>Ringkasan Kebijakan Aplikasi</h2>
    <table>
      <tr><th style="width:50%">Aplikasi Diizinkan (${allowedList.length})</th><th>Aplikasi Diblokir (${blockedList.length})</th></tr>
      <tr>
        <td>${allowedList.length ? allowedList.map((a) => escapeHtml(a.namaAplikasi)).join(', ') : '-'}</td>
        <td>${blockedList.length ? blockedList.map((a) => escapeHtml(a.namaAplikasi)).join(', ') : '-'}</td>
      </tr>
    </table>
    <div class="sig-row">
      <div class="sig-box">
        <div>Orang Tua / Wali Murid,</div>
        <div class="sig-space"></div>
        <div>( __________________________ )</div>
      </div>
      <div class="sig-box">
        <div>Mengetahui, Kepala Sekolah</div>
        <div class="sig-space"></div>
        <div><strong>${kepala}</strong></div>
      </div>
    </div>
  `;
}

export function buildViolationReportHtml(
  logs: LogPelanggaranTab[],
  schoolSettings?: SchoolSettings
): string {
  const schoolName = escapeHtml(schoolSettings?.namaSekolah || 'Sekolah');
  const rows = logs
    .map(
      (log, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(new Date(log.waktuKejadian).toLocaleString('id-ID'))}</td>
        <td><strong>${escapeHtml(log.siswaNama)}</strong><br/><span style="color:#475569">${escapeHtml(log.kelas)}</span></td>
        <td>${escapeHtml(log.emailBelajarId || '-')}</td>
        <td>${escapeHtml(log.jenisPelanggaran)}${log.aplikasiTerkait ? `<br/><span style="color:#b91c1c">App: ${escapeHtml(log.aplikasiTerkait)}</span>` : ''}</td>
        <td><span class="badge">${escapeHtml(log.tingkat)}</span></td>
        <td>${escapeHtml(log.status)}</td>
        <td>${escapeHtml(log.tindakan || log.deskripsi)}</td>
      </tr>`
    )
    .join('');

  return `
    <div class="header">
      <h1>LAPORAN MONITORING &amp; PELANGGARAN TABLET SISWA</h1>
      <p class="sub">${schoolName} &bull; Dicetak: ${escapeHtml(new Date().toLocaleString('id-ID'))} &bull; Total: ${logs.length} Catatan</p>
    </div>
    <table>
      <thead>
        <tr>
          <th>No</th>
          <th>Waktu</th>
          <th>Siswa / Kelas</th>
          <th>Akun belajar.id</th>
          <th>Jenis Pelanggaran</th>
          <th>Tingkat</th>
          <th>Status</th>
          <th>Deskripsi / Tindakan</th>
        </tr>
      </thead>
      <tbody>${rows || '<tr><td colspan="8" style="text-align:center;">Tidak ada data pelanggaran.</td></tr>'}</tbody>
    </table>
  `;
}

export function buildQrSvgString(value: string, size = 200): string {
  if (typeof document === 'undefined' || !value) return '';
  try {
    const writer = new BrowserQRCodeSvgWriter();
    const svg = writer.write(value, size, size);
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('style', 'display:block;max-width:100%;height:auto;background:#ffffff;border-radius:8px;');
    return svg.outerHTML;
  } catch {
    return '';
  }
}

export function buildTabletPortalUrl(device?: PerangkatTabSiswa): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('menu', 'monitoring_tab');
  if (device) {
    url.searchParams.set('kode_tab', device.kodePerangkat);
    if (device.emailBelajarId) {
      url.searchParams.set('email_tab', device.emailBelajarId);
    }
  }
  return url.toString();
}

export function buildPlainAppListText(
  appPolicies: AplikasiPolicyTab[],
  type: 'whitelist' | 'blacklist'
): string {
  const filtered = appPolicies.filter((a) => {
    if (a.statusPermohonan !== 'Aktif') return false;
    return type === 'blacklist'
      ? a.kebijakan === 'Diblokir (Blacklist)'
      : a.kebijakan !== 'Diblokir (Blacklist)';
  });
  if (filtered.length === 0) return '-';
  return filtered
    .map((a, idx) => `${idx + 1}. ${a.namaAplikasi} (${a.packageName})`)
    .join('\n');
}

export function buildWhatsappGuideText(
  settings: PengaturanPolicyTab,
  appPolicies: AplikasiPolicyTab[],
  schoolSettings?: SchoolSettings,
  device?: PerangkatTabSiswa
): string {
  const schoolName = schoolSettings?.namaSekolah || 'Sekolah';
  const domain = normalizeDomain(settings.domainWajib || 'belajar.id');
  const portalUrl = buildTabletPortalUrl(device);
  const allowedNames = appPolicies
    .filter((a) => a.statusPermohonan === 'Aktif' && a.kebijakan !== 'Diblokir (Blacklist)')
    .map((a) => a.namaAplikasi);
  const blockedNames = appPolicies
    .filter((a) => a.statusPermohonan === 'Aktif' && a.kebijakan === 'Diblokir (Blacklist)')
    .map((a) => a.namaAplikasi);

  const lines = [
    `*PANDUAN PENGATURAN TABLET BELAJAR - ${schoolName.toUpperCase()}*`,
    '',
    device
      ? `Halo Ananda/Wali Murid *${device.siswaNama}* (${device.kelas}):`
      : 'Assalamualaikum Wr. Wb. / Salam sejahtera Bapak/Ibu Wali Murid & Siswa,',
    device
      ? `Berikut panduan singkat untuk tablet *${device.kodePerangkat}* dengan akun resmi: *${device.emailBelajarId}*`
      : `Mohon bantuannya untuk mengatur tablet belajar agar hanya menggunakan akun resmi *@${domain}*.`,
    '',
    '*Langkah Mudah (Cukup 3 Menit):*',
    `1. Pastikan akun Google di tablet hanya memakai akun *@${domain}* (keluarkan akun Gmail pribadi).`,
    '2. Buka *Pengaturan > Keamanan*, lalu matikan *Instal aplikasi tidak dikenal (APK)*.',
    '3. Di Play Store, gunakan hanya aplikasi belajar resmi yang diizinkan sekolah.',
    `4. Buka tautan check-in berikut di tablet untuk verifikasi otomatis (setiap ${settings.intervalCheckInHari} hari):`,
    portalUrl,
    '',
    allowedNames.length ? `*Aplikasi Diizinkan:* ${allowedNames.slice(0, 10).join(', ')}` : '',
    blockedNames.length ? `*Aplikasi Dilarang:* ${blockedNames.slice(0, 10).join(', ')}` : '',
    '',
    `Jam belajar efektif: ${settings.jamBelajarMulai} - ${settings.jamBelajarSelesai} WIB.`,
    'Terima kasih atas kerja samanya.'
  ];

  return lines.filter((line, i, arr) => !(line === '' && arr[i - 1] === '')).join('\n');
}

export function buildQrPanduanHtml(
  settings: PengaturanPolicyTab,
  appPolicies: AplikasiPolicyTab[],
  schoolSettings?: SchoolSettings,
  portalUrl?: string,
  device?: PerangkatTabSiswa
): string {
  const schoolName = escapeHtml(schoolSettings?.namaSekolah || 'Sekolah');
  const domain = normalizeDomain(settings.domainWajib || 'belajar.id');
  const targetUrl = portalUrl || buildTabletPortalUrl(device);
  const qrSvg = buildQrSvgString(targetUrl, 220);
  const allowedList = appPolicies.filter((a) => a.statusPermohonan === 'Aktif' && a.kebijakan !== 'Diblokir (Blacklist)');
  const blockedList = appPolicies.filter((a) => a.statusPermohonan === 'Aktif' && a.kebijakan === 'Diblokir (Blacklist)');

  return `
    <div class="header" style="text-align:center;">
      <h1>${device ? `KARTU SETUP TABLET - ${escapeHtml(device.siswaNama)}` : 'KARTU QR &amp; PANDUAN SETUP TABLET SISWA'}</h1>
      <p class="sub">${schoolName} &bull; Akun Resmi: @${escapeHtml(domain)} &bull; Jam Belajar: ${escapeHtml(settings.jamBelajarMulai)}–${escapeHtml(settings.jamBelajarSelesai)} WIB</p>
    </div>
    <div style="display:flex;gap:24px;align-items:center;border:1px solid #cbd5e1;border-radius:12px;padding:18px;margin-bottom:16px;">
      <div style="flex-shrink:0;text-align:center;">
        <div style="padding:10px;border:2px solid #0f172a;border-radius:12px;display:inline-block;background:#fff;">${qrSvg}</div>
        <div style="font-size:10px;color:#475569;margin-top:6px;">Scan dari kamera tablet</div>
      </div>
      <div style="flex:1;">
        ${
          device
            ? `<div style="margin-bottom:10px;padding:8px 10px;background:#f1f5f9;border-radius:8px;font-size:12px;">
                <div><strong>Siswa:</strong> ${escapeHtml(device.siswaNama)} (${escapeHtml(device.kelas)})</div>
                <div><strong>Kode Tablet:</strong> ${escapeHtml(device.kodePerangkat)}</div>
                <div><strong>Akun belajar.id:</strong> ${escapeHtml(device.emailBelajarId)}</div>
              </div>`
            : ''
        }
        <h2 style="margin-top:0;">4 Langkah Cepat di Tablet Siswa</h2>
        <ol style="margin:6px 0 0;padding-left:18px;font-size:12px;line-height:1.6;">
          <li>Hapus akun Gmail pribadi, sisakan hanya akun <strong>@${escapeHtml(domain)}</strong>.</li>
          <li>Buka <strong>Pengaturan &rarr; Keamanan</strong>, matikan <strong>Instal aplikasi tidak dikenal</strong>.</li>
          <li>Pastikan hanya memasang aplikasi belajar resmi sekolah.</li>
          <li><strong>Scan QR di samping</strong> untuk membuka halaman check-in &amp; verifikasi status <strong>Patuh</strong>.</li>
        </ol>
      </div>
    </div>
    <table>
      <tr>
        <th style="width:50%;">Aplikasi Diizinkan (${allowedList.length})</th>
        <th style="width:50%;">Aplikasi Dilarang (${blockedList.length})</th>
      </tr>
      <tr>
        <td>${allowedList.length ? allowedList.map((a) => escapeHtml(a.namaAplikasi)).join(', ') : '-'}</td>
        <td>${blockedList.length ? blockedList.map((a) => escapeHtml(a.namaAplikasi)).join(', ') : '-'}</td>
      </tr>
    </table>
    <p class="sub" style="margin-top:12px;text-align:center;">Tautan Check-in: ${escapeHtml(targetUrl)}</p>
  `;
}

export function buildBatchQrCardsHtml(
  devices: PerangkatTabSiswa[],
  settings: PengaturanPolicyTab,
  schoolSettings?: SchoolSettings
): string {
  const schoolName = escapeHtml(schoolSettings?.namaSekolah || 'Sekolah');
  const domain = escapeHtml(normalizeDomain(settings.domainWajib || 'belajar.id'));

  const cards = devices
    .map((d) => {
      const url = buildTabletPortalUrl(d);
      const qrSvg = buildQrSvgString(url, 128);
      return `
        <div style="border:1.5px solid #334155;border-radius:10px;padding:10px;display:flex;gap:10px;align-items:center;break-inside:avoid;page-break-inside:avoid;">
          <div style="flex-shrink:0;padding:4px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;">${qrSvg}</div>
          <div style="min-width:0;flex:1;font-size:10.5px;line-height:1.35;">
            <div style="font-size:9px;color:#0284c7;font-weight:bold;text-transform:uppercase;">${schoolName}</div>
            <div style="font-size:12px;font-weight:bold;margin:2px 0;">${escapeHtml(d.siswaNama)}</div>
            <div><strong>Kelas:</strong> ${escapeHtml(d.kelas)} &bull; <strong>Kode:</strong> ${escapeHtml(d.kodePerangkat)}</div>
            <div style="word-break:break-all;"><strong>Akun:</strong> ${escapeHtml(d.emailBelajarId)}</div>
            <div style="margin-top:4px;color:#475569;font-size:9.5px;">Scan QR untuk verifikasi tablet (@${domain})</div>
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="header" style="margin-bottom:12px;">
      <h1>KARTU QR CHECK-IN TABLET SISWA (${devices.length} SISWA)</h1>
      <p class="sub">${schoolName} &bull; Potong dan tempelkan pada tablet atau bagikan ke siswa untuk scan check-in.</p>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      ${cards || '<p>Belum ada data perangkat siswa.</p>'}
    </div>
  `;
}

