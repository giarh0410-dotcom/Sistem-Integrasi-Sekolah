import { BankSoal, Guru } from '../types/school';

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

export const findActiveGuruByEmail = (
  guruList: Guru[] = [],
  userEmail?: string
): Guru | undefined => {
  const emailLower = (userEmail || '').toLowerCase().trim();
  const emailPrefix = emailLower.split('@')[0];

  const found = guruList.find(g => {
    const gEmail = g.email?.toLowerCase().trim() || '';
    const gUsername = g.username?.toLowerCase().trim() || '';
    return (
      (gEmail && gEmail === emailLower) ||
      (gUsername && gUsername === emailLower) ||
      (emailPrefix && ((gEmail && gEmail === emailPrefix) || (gUsername && gUsername === emailPrefix))) ||
      (emailLower.length > 0 &&
        ((gUsername && emailLower.includes(gUsername)) || (gEmail && emailLower.includes(gEmail))))
    );
  });

  return found || guruList[0];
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
