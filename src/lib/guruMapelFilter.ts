import { BankSoal, Guru, Role, SchoolSettings, Siswa, Staf } from '../types/school';

const normalizeMapelText = (raw?: string): string => {
  return (raw || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[&/()\-.,:;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const MAPEL_ALIAS_GROUPS: string[][] = [
  [
    'pendidikan agama islam',
    'pendidikan agama islam dan budi pekerti',
    'pendidikan agama islam budi pekerti',
    'pai',
    'pabp',
    'agama islam'
  ],
  [
    'pendidikan pancasila',
    'pendidikan pancasila dan kewarganegaraan',
    'pendidikan kewarganegaraan',
    'pkn',
    'ppkn'
  ],
  [
    'ilmu pengetahuan alam',
    'ipa',
    'sains',
    'sains ipa',
    'ilmu pengetahuan alam ipa'
  ],
  [
    'ilmu pengetahuan sosial',
    'ips',
    'ilmu pengetahuan sosial ips'
  ],
  [
    'informatika',
    'tik',
    'teknologi informasi dan komunikasi',
    'informatika tik'
  ],
  [
    'pjok',
    'penjas',
    'penjasorkes',
    'pendidikan jasmani olahraga dan kesehatan',
    'pendidikan jasmani dan olahraga',
    'olahraga'
  ],
  [
    'seni budaya',
    'sbk',
    'sbdp',
    'seni budaya dan prakarya',
    'seni rupa',
    'seni musik',
    'seni tari'
  ],
  [
    'al quran',
    'alquran',
    'tahfidz',
    'tahfizh',
    'tilawah',
    'btq',
    'quran',
    'baca tulis quran'
  ],
  ['matematika', 'mtk', 'matematika tingkat lanjut'],
  ['bahasa indonesia', 'b indonesia', 'bindo'],
  ['bahasa inggris', 'b inggris', 'bing'],
  ['bahasa arab', 'b arab'],
  ['prakarya', 'pkwu', 'prakarya dan kewirausahaan'],
  ['bimbingan konseling', 'bk', 'bimbingan dan konseling']
];

const splitMapelSegments = (raw?: string): string[] => {
  const parts = (raw || '')
    .split(/[/,;\n&]+/)
    .map(p => normalizeMapelText(p))
    .filter(Boolean);
  const full = normalizeMapelText(raw);
  if (full && !parts.includes(full)) {
    parts.unshift(full);
  }
  return parts;
};

const hasPhraseMatch = (haystackNorm: string, phraseNorm: string): boolean => {
  if (!haystackNorm || !phraseNorm) return false;
  if (haystackNorm === phraseNorm) return true;
  const escaped = phraseNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`, 'i').test(haystackNorm);
};

export const matchesGuruMapel = (targetMapel?: string, guruMapel?: string): boolean => {
  const targetNorm = normalizeMapelText(targetMapel);
  const guruNorm = normalizeMapelText(guruMapel);
  if (!targetNorm || !guruNorm) return false;

  if (targetNorm === guruNorm) return true;

  const targetSegments = splitMapelSegments(targetMapel);
  const guruSegments = splitMapelSegments(guruMapel);

  for (const tSeg of targetSegments) {
    for (const gSeg of guruSegments) {
      if (tSeg === gSeg) return true;
      if (tSeg.length >= 4 && gSeg.length >= 4) {
        if (hasPhraseMatch(tSeg, gSeg) || hasPhraseMatch(gSeg, tSeg)) {
          return true;
        }
      }
    }
  }

  for (const group of MAPEL_ALIAS_GROUPS) {
    const targetInGroup = group.some(
      alias => targetSegments.includes(alias) || hasPhraseMatch(targetNorm, alias)
    );
    const guruInGroup = group.some(
      alias => guruSegments.includes(alias) || hasPhraseMatch(guruNorm, alias)
    );
    if (targetInGroup && guruInGroup) return true;
  }

  return false;
};

export const isQuranGuruRecord = (g?: Partial<Guru> | null): boolean =>
  Boolean(
    g &&
      /(qur'?an|quran|tahfidz|tahfizh|tahsin|tilawah|btq)/i.test(
        `${g.mataPelajaran || ''} ${g.jabatan || ''}`
      )
  );

export const isBkGuruRecord = (g?: Partial<Guru> | null): boolean =>
  Boolean(
    g &&
      /(^|\W)(bk|bimbingan|konseling)(\W|$)/i.test(
        `${g.mataPelajaran || ''} ${g.jabatan || ''}`
      )
  );

export const findActiveGuruByEmail = (
  guruList: Guru[] = [],
  userEmail?: string,
  currentRole?: Role,
  loginUsername?: string
): Guru | undefined => {
  const usernameLower = (loginUsername || '').toLowerCase().trim();
  const usernamePrefix = usernameLower.includes('@')
    ? usernameLower.split('@')[0]
    : usernameLower;
  const emailLower = (userEmail || '').toLowerCase().trim();
  const emailPrefix = emailLower.split('@')[0];

  const matchByKey = (key: string): Guru | undefined => {
    if (!key) return undefined;
    return guruList.find(g => {
      const gEmail = g.email?.toLowerCase().trim() || '';
      const gEmailPrefix = gEmail.includes('@') ? gEmail.split('@')[0] : gEmail;
      const gUsername = g.username?.toLowerCase().trim() || '';
      const gNip = g.nip?.toLowerCase().trim() || '';
      const gNik = g.nik?.toLowerCase().trim() || '';
      return (
        (gUsername && gUsername === key) ||
        (gEmail && gEmail === key) ||
        (gEmailPrefix && gEmailPrefix === key) ||
        (gNip && gNip === key) ||
        (gNik && gNik === key)
      );
    });
  };

  // 1. Exact username from login session (highest precision)
  const byLoginUsername = matchByKey(usernameLower) || matchByKey(usernamePrefix);
  if (byLoginUsername) return byLoginUsername;

  // 2. Exact userEmail or emailPrefix
  const byEmail = matchByKey(emailLower) || matchByKey(emailPrefix);
  if (byEmail) return byEmail;

  // 3. Partial substring match (minimum 3 chars to avoid false positives)
  const byPartial = guruList.find(g => {
    const gEmail = g.email?.toLowerCase().trim() || '';
    const gUsername = g.username?.toLowerCase().trim() || '';
    return (
      (emailLower.length >= 3 &&
        ((gUsername.length >= 3 && emailLower.includes(gUsername)) ||
          (gEmail.length >= 3 && emailLower.includes(gEmail)))) ||
      (usernameLower.length >= 3 &&
        gUsername.length >= 3 &&
        usernameLower.includes(gUsername))
    );
  });
  if (byPartial) return byPartial;

  // 4. Role-aware fallback
  if (currentRole === 'guru_quran') {
    return guruList.find(isQuranGuruRecord) || guruList[0];
  }
  if (currentRole === 'guru_bk') {
    return guruList.find(isBkGuruRecord) || guruList[0];
  }

  return guruList[0];
};

export interface ActiveAccountDisplay {
  displayName: string;
  username: string;
}

const formatHandleLabel = (raw?: string): string => {
  const clean = (raw || '').trim();
  if (!clean) return '';
  return clean.includes('@') ? clean.split('@')[0] : clean;
};

export const resolveActiveAccountDisplay = (params: {
  currentRole: Role;
  userEmail?: string;
  loginUsername?: string;
  guruList?: Guru[];
  stafList?: Staf[];
  siswaList?: Siswa[];
  schoolSettings?: SchoolSettings;
}): ActiveAccountDisplay => {
  const {
    currentRole,
    userEmail = '',
    loginUsername = '',
    guruList = [],
    stafList = [],
    siswaList = [],
    schoolSettings
  } = params;

  const emailLower = userEmail.toLowerCase().trim();
  const emailPrefix = emailLower.split('@')[0] || '';
  const usernameLower = loginUsername.toLowerCase().trim();
  const fallbackHandle = formatHandleLabel(loginUsername || userEmail);

  if (currentRole === 'guru' || currentRole === 'guru_quran' || currentRole === 'guru_bk') {
    const matchedGuru = findActiveGuruByEmail(guruList, userEmail, currentRole, loginUsername);
    if (matchedGuru?.nama) {
      return {
        displayName: matchedGuru.nama,
        username: matchedGuru.username?.trim() || fallbackHandle
      };
    }
    const readableFromHandle = fallbackHandle
      ? fallbackHandle
          .split(/[._-]+/)
          .filter(Boolean)
          .map(w => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      : currentRole === 'guru_quran'
      ? "Guru Al-Qur'an"
      : currentRole === 'guru_bk'
      ? 'Guru BK'
      : 'Guru Pengampu';
    return {
      displayName: readableFromHandle,
      username: fallbackHandle
    };
  }

  if (currentRole === 'staf' || currentRole === 'petugas_absensi') {
    const matchedStaf = stafList.find(st => {
      const u = st.username?.toLowerCase().trim() || '';
      const e = st.email?.toLowerCase().trim() || '';
      const ep = e.includes('@') ? e.split('@')[0] : e;
      return (
        (usernameLower && (u === usernameLower || e === usernameLower || ep === usernameLower)) ||
        (emailLower && (e === emailLower || u === emailLower)) ||
        (emailPrefix && (u === emailPrefix || ep === emailPrefix))
      );
    });
    if (matchedStaf?.nama) {
      return {
        displayName: matchedStaf.nama,
        username: matchedStaf.username?.trim() || fallbackHandle
      };
    }
    return {
      displayName: currentRole === 'petugas_absensi' ? 'Petugas Absensi' : 'Staf Tata Usaha',
      username: fallbackHandle || (currentRole === 'petugas_absensi' ? 'petugas' : 'staf')
    };
  }

  if (currentRole === 'siswa') {
    const matchedSiswa = siswaList.find(s => {
      const u = s.username?.toLowerCase().trim() || '';
      const e = s.email?.toLowerCase().trim() || '';
      const ep = e.includes('@') ? e.split('@')[0] : e;
      const nis = s.nis?.toLowerCase().trim() || '';
      const nisn = s.nisn?.toLowerCase().trim() || '';
      return (
        (usernameLower &&
          (u === usernameLower ||
            e === usernameLower ||
            ep === usernameLower ||
            nis === usernameLower ||
            nisn === usernameLower)) ||
        (emailLower && (e === emailLower || u === emailLower)) ||
        (emailPrefix &&
          (u === emailPrefix || ep === emailPrefix || nis === emailPrefix || nisn === emailPrefix))
      );
    });
    if (matchedSiswa?.nama) {
      return {
        displayName: matchedSiswa.nama,
        username: matchedSiswa.username?.trim() || matchedSiswa.nis || fallbackHandle
      };
    }
    return {
      displayName: 'Siswa / Wali Murid',
      username: fallbackHandle
    };
  }

  if (currentRole === 'kepsek') {
    return {
      displayName: schoolSettings?.kepalaSekolah || 'Kepala Sekolah',
      username: fallbackHandle || 'kepsek'
    };
  }

  return {
    displayName: 'Administrator Sekolah',
    username: fallbackHandle || 'admin'
  };
};

export const filterBankSoalForGuru = (
  bankSoalList: BankSoal[],
  activeGuru?: Partial<Guru> | null
): BankSoal[] => {
  const guruMapel = activeGuru?.mataPelajaran?.trim() || '';
  if (!guruMapel) return bankSoalList;

  const guruNamaLower = (activeGuru?.nama || '').trim().toLowerCase();
  return bankSoalList.filter(
    b =>
      matchesGuruMapel(b.mataPelajaran, guruMapel) ||
      (guruNamaLower.length > 0 && (b.dibuatOleh || '').trim().toLowerCase() === guruNamaLower)
  );
};
