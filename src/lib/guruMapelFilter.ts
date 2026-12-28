import { BankSoal, Guru, Role, SchoolSettings, Siswa, Staf } from '../types/school';
import { TEACHER_MAPPINGS } from '../types/scheduleData';

const PERSON_TITLE_TOKENS = new Set([
  's', 'pd', 'spd', 'ssi', 'si', 'sos', 'ssos', 'se', 'sh', 'skm', 'kom', 'skom',
  'mpd', 'msi', 'mm', 'mh', 'mt', 'ma', 'med', 'mkom', 'msos', 'mba',
  'dr', 'drs', 'dra', 'prof', 'ir', 'h', 'hj', 'kh', 'ust', 'ustadz', 'ustadzah',
  'phd', 'sag', 'spdi', 'mpdi', 'st', 'hum', 'mhum', 'psi', 'spsi', 'mpsi',
  'gr', 'amd', 'apt', 'ns', 'kep', 'skep', 'ners', 'lc'
]);

const GENERIC_PERSON_TOKENS = new Set([
  'guru', 'admin', 'administrator', 'staf', 'siswa', 'kepsek', 'petugas',
  'muhammad', 'ahmad', 'abdul', 'nur', 'siti', 'bapak', 'ibu', 'pak', 'bu'
]);

export const isProtectedAdminOwner = (raw?: string | null): boolean => {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return false;
  return (
    val === 'admin' ||
    val === 'giarh0410' ||
    val === 'giarh0410@gmail.com' ||
    val.startsWith('giarh0410@')
  );
};

export const normalizePersonIdentifier = (raw?: string | null): string => {
  const str = String(raw || '').trim();
  if (!str) return '';
  const beforeAt = str.includes('@') ? str.split('@')[0] : str;
  const beforeComma = beforeAt.split(',')[0] || beforeAt;
  const ascii = beforeComma
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();

  if (!ascii) return '';

  const rawTokens = ascii.split(/\s+/).filter(Boolean);
  const withoutTitles = rawTokens.filter(t => !PERSON_TITLE_TOKENS.has(t));
  const effective = withoutTitles.length > 0 ? withoutTitles : rawTokens;

  return effective
    .map(token => {
      if (/^(muham+ad|moham+ad|mucham+ad|mocham+ad|muh|moh)$/.test(token)) {
        return 'muhammad';
      }
      if (/^(achmad|akhmad)$/.test(token)) {
        return 'ahmad';
      }
      if (/^(rachmat|rakhmat)$/.test(token)) {
        return 'rahmat';
      }
      return token;
    })
    .join(' ')
    .trim();
};

export const isMuhamadFaisalIdentifier = (raw?: string | null): boolean => {
  const rawLower = String(raw || '').trim().toLowerCase();
  if (!rawLower || isProtectedAdminOwner(rawLower)) return false;

  const localPart = rawLower.includes('@') ? rawLower.split('@')[0] : rawLower;
  const compact = localPart.replace(/[^a-z0-9]/g, '');
  if (
    compact === 'muhamadfaisal' ||
    compact === 'muhammadfaisal' ||
    compact === 'mfaisal' ||
    compact === 'faisal'
  ) {
    return true;
  }

  const normalized = normalizePersonIdentifier(localPart);
  if (!normalized) return false;
  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (tokens.includes('faisal') && (tokens.length === 1 || tokens.includes('muhammad') || tokens.includes('m'))) {
    return true;
  }
  return false;
};

export const matchesPersonNameOrHandle = (personName?: string | null, rawInput?: string | null): boolean => {
  const normName = normalizePersonIdentifier(personName);
  const normInput = normalizePersonIdentifier(rawInput);
  if (!normName || !normInput) return false;

  const compactName = normName.replace(/\s+/g, '');
  const compactInput = normInput.replace(/\s+/g, '');
  const compactInputNoDigits = compactInput.replace(/\d+$/, '');

  if (normName === normInput) return true;
  if (compactName === compactInput) return true;
  if (compactInputNoDigits.length >= 5 && compactName === compactInputNoDigits) return true;

  const nameTokens = normName.split(/\s+/).filter(Boolean);
  const inputTokens = normInput.split(/\s+/).filter(Boolean);
  if (inputTokens.length === 0) return false;

  const matchesTokenSet = (tokens: string[]): boolean => {
    if (tokens.length === 0) return false;
    const allInputMatch = tokens.every(t => nameTokens.includes(t));
    if (!allInputMatch) return false;
    if (tokens.length >= 2) return true;
    const single = tokens[0];
    return single.length >= 4 && !GENERIC_PERSON_TOKENS.has(single);
  };

  if (matchesTokenSet(inputTokens)) return true;

  // Handle Google Workspace / belajar.id numeric suffixes (e.g. giar.hermawan4 -> giar hermawan)
  const strippedTokens = inputTokens
    .map(t => t.replace(/\d+$/, ''))
    .filter(Boolean);
  if (strippedTokens.join(' ') !== inputTokens.join(' ')) {
    return matchesTokenSet(strippedTokens);
  }

  return false;
};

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

export const findMappedTeacherByIdentifier = (rawIdentifier?: string | null): Guru | undefined => {
  const idLower = (rawIdentifier || '').toLowerCase().trim();
  if (!idLower) return undefined;
  const idPrefix = idLower.includes('@') ? idLower.split('@')[0] : idLower;
  const mapped = TEACHER_MAPPINGS.find(
    tm =>
      matchesPersonNameOrHandle(tm.name, idLower) ||
      matchesPersonNameOrHandle(tm.name, idPrefix) ||
      (isMuhamadFaisalIdentifier(idLower) && isMuhamadFaisalIdentifier(tm.name))
  );
  if (!mapped) return undefined;
  const slug = normalizePersonIdentifier(mapped.name).replace(/\s+/g, '.') || `guru.${mapped.code}`;
  return {
    id: `mapped-${mapped.code}`,
    nip: '',
    nama: mapped.name,
    mataPelajaran: mapped.subject,
    jabatan: 'Guru Mata Pelajaran',
    email: `${slug}@guru.sch.id`,
    username: slug,
    telepon: '',
    status: 'GTY',
  };
};

export const resolveGuruRole = (
  guru?: Partial<Guru> | null,
  rawIdentifier?: string | null
): Role => {
  const effectiveGuru =
    guru ||
    findMappedTeacherByIdentifier(rawIdentifier) ||
    (isMuhamadFaisalIdentifier(rawIdentifier)
      ? findMappedTeacherByIdentifier('Muhammad Faisal, S.Sos')
      : undefined);

  if (isBkGuruRecord(effectiveGuru)) return 'guru_bk';
  if (isQuranGuruRecord(effectiveGuru)) return 'guru_quran';
  if (
    rawIdentifier &&
    /(qur'?an|quran|tahfidz|tahfizh|tahsin|tilawah|btq)/i.test(rawIdentifier)
  ) {
    return 'guru_quran';
  }
  if (isMuhamadFaisalIdentifier(rawIdentifier) || isMuhamadFaisalIdentifier(effectiveGuru?.nama)) {
    return 'guru_quran';
  }
  return 'guru';
};

export const sanitizeAdminEmails = (
  adminEmails: unknown,
  guruList: Guru[] = [],
  stafList: Staf[] = [],
  siswaList: Siswa[] = []
): string[] => {
  const rawList = Array.isArray(adminEmails) ? adminEmails : [];
  const cleaned = rawList
    .map(item => String(item || '').trim().toLowerCase())
    .filter(email => {
      if (!email) return false;
      if (isProtectedAdminOwner(email)) return true;
      if (isMuhamadFaisalIdentifier(email)) return false;

      const belongsToGuru = guruList.some(g => {
        const ge = (g.email || '').trim().toLowerCase();
        const gu = (g.username || '').trim().toLowerCase();
        return (ge && ge === email) || (gu && gu === email) || matchesPersonNameOrHandle(g.nama, email);
      });
      if (belongsToGuru) return false;

      const belongsToStaf = stafList.some(st => {
        const se = (st.email || '').trim().toLowerCase();
        const su = (st.username || '').trim().toLowerCase();
        return (se && se === email) || (su && su === email);
      });
      if (belongsToStaf) return false;

      const belongsToSiswa = siswaList.some(s => {
        const se = (s.email || '').trim().toLowerCase();
        const su = (s.username || '').trim().toLowerCase();
        return (se && se === email) || (su && su === email);
      });
      if (belongsToSiswa) return false;

      return true;
    });

  const normalized = cleaned.map(e =>
    e.includes('belajar.id') || e.includes('giar.hermawan4') ? 'giarh0410@gmail.com' : e
  );
  if (!normalized.includes('giarh0410@gmail.com')) {
    normalized.unshift('giarh0410@gmail.com');
  }
  return Array.from(new Set(normalized));
};

export const findStrictMatchingGuru = (
  guruList: Guru[] = [],
  userEmail?: string,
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

  // 3. Partial substring or normalized name match (handles e.g. "muhamad faisal" -> "Muhammad Faisal, S.Sos")
  const byPartialOrName = guruList.find(g => {
    const gEmail = g.email?.toLowerCase().trim() || '';
    const gUsername = g.username?.toLowerCase().trim() || '';
    return (
      (emailLower.length >= 3 &&
        ((gUsername.length >= 3 && emailLower.includes(gUsername)) ||
          (gEmail.length >= 3 && emailLower.includes(gEmail)))) ||
      (usernameLower.length >= 3 &&
        gUsername.length >= 3 &&
        usernameLower.includes(gUsername)) ||
      (usernameLower && matchesPersonNameOrHandle(g.nama, usernameLower)) ||
      (emailPrefix && matchesPersonNameOrHandle(g.nama, emailPrefix)) ||
      (isMuhamadFaisalIdentifier(usernameLower || emailLower) && isMuhamadFaisalIdentifier(g.nama))
    );
  });
  if (byPartialOrName) return byPartialOrName;

  // 4. Fallback to TEACHER_MAPPINGS (e.g. Muhammad Faisal, S.Sos before remote guruList sync completes)
  return (
    findMappedTeacherByIdentifier(loginUsername) ||
    findMappedTeacherByIdentifier(userEmail)
  );
};

export const findActiveGuruByEmail = (
  guruList: Guru[] = [],
  userEmail?: string,
  currentRole?: Role,
  loginUsername?: string
): Guru | undefined => {
  const strictMatch = findStrictMatchingGuru(guruList, userEmail, loginUsername);
  if (strictMatch) return strictMatch;

  // 5. Role-aware fallback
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
          .split(/[._\s-]+/)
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
