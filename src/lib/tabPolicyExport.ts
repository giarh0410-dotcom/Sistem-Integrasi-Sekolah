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
  adminWorkspaceEmail: '',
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
