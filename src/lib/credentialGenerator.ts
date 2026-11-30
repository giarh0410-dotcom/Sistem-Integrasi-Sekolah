import { Siswa } from '../types/school';

export type UsernamePattern =
  | 'nama_titik'
  | 'nama_nisn4'
  | 'nisn'
  | 'nis'
  | 'prefix_nis';

export type PasswordPattern =
  | 'acak_aman'
  | 'angka_6'
  | 'tanggal_lahir'
  | 'nisn_6'
  | 'kustom';

export interface GenerateCredentialsOptions {
  usernamePattern: UsernamePattern;
  passwordPattern: PasswordPattern;
  customPrefix?: string;
  customPassword?: string;
  passwordLength?: number;
  overwriteUsername: boolean;
  overwritePassword: boolean;
  saltSeed?: number;
}

export interface CredentialPreviewItem {
  siswaId: string;
  nama: string;
  kelas: string;
  nisn: string;
  nis: string;
  oldUsername: string;
  oldPassword: string;
  newUsername: string;
  newPassword: string;
  usernameChanged: boolean;
  passwordChanged: boolean;
}

export interface GenerateBatchResult {
  updatedList: Siswa[];
  previewItems: CredentialPreviewItem[];
  updatedCount: number;
  usernameUpdatedCount: number;
  passwordUpdatedCount: number;
}

const SAFE_UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const SAFE_LOWER = 'abcdefghjkmnpqrstuvwxyz';
const SAFE_DIGITS = '23456789';
const SAFE_ALL = SAFE_UPPER + SAFE_LOWER + SAFE_DIGITS;

function normalizeAsciiLetters(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
}

function getNameTokens(nama: string): string[] {
  const cleaned = normalizeAsciiLetters(nama);
  const stopWords = new Set(['muhammad', 'mohammad', 'moh', 'muh', 'm', 'abdul', 'nur', 'siti']);
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length <= 2) return tokens;
  const filtered = tokens.filter((t, idx) => idx === 0 || !stopWords.has(t) || tokens.length <= 2);
  return filtered.length >= 2 ? filtered : tokens;
}

function digitsOnly(val?: string): string {
  return (val || '').replace(/\D/g, '');
}

function formatTanggalLahirDDMMYYYY(raw?: string): string {
  if (!raw) return '';
  const str = String(raw).trim();
  if (!str) return '';

  // Excel serial date
  if (/^\d{4,6}$/.test(str)) {
    const serial = parseInt(str, 10);
    const date = new Date(Math.round((serial - 25569) * 86400 * 1000));
    if (!isNaN(date.getTime())) {
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const yyyy = String(date.getFullYear());
      return `${dd}${mm}${yyyy}`;
    }
  }

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[3].padStart(2, '0')}${isoMatch[2].padStart(2, '0')}${isoMatch[1]}`;
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[1].padStart(2, '0')}${dmyMatch[2].padStart(2, '0')}${dmyMatch[3]}`;
  }

  return '';
}

function buildRandomReadablePassword(length = 6): string {
  const targetLen = Math.max(6, Math.min(12, length));
  const chars: string[] = [
    SAFE_UPPER[Math.floor(Math.random() * SAFE_UPPER.length)],
    SAFE_LOWER[Math.floor(Math.random() * SAFE_LOWER.length)],
    SAFE_DIGITS[Math.floor(Math.random() * SAFE_DIGITS.length)],
  ];
  while (chars.length < targetLen) {
    chars.push(SAFE_ALL[Math.floor(Math.random() * SAFE_ALL.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function buildRandomNumericPin(length = 6): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String(Math.floor(Math.random() * 10));
  }
  return out;
}

function buildBaseUsername(
  s: Pick<Siswa, 'nama' | 'nisn' | 'nis'>,
  pattern: UsernamePattern,
  customPrefix: string,
  fallbackIndex: number
): string {
  const tokens = getNameTokens(s.nama || '');
  const first = tokens[0] || 'siswa';
  const second = tokens[1] || '';
  const cleanNisn = digitsOnly(s.nisn) || (s.nisn || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanNis = digitsOnly(s.nis) || (s.nis || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const prefix = (customPrefix || 'siswa')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '') || 'siswa';

  switch (pattern) {
    case 'nama_titik': {
      const joined = second ? `${first}.${second}` : first;
      return joined.slice(0, 28) || `siswa${fallbackIndex + 1}`;
    }
    case 'nama_nisn4': {
      const suffix = (cleanNisn || cleanNis || String(1000 + fallbackIndex)).slice(-4);
      return `${first.slice(0, 16)}${suffix}`;
    }
    case 'nisn': {
      return cleanNisn || cleanNis || `${first}.${fallbackIndex + 1}`;
    }
    case 'nis': {
      return cleanNis || cleanNisn || `${first}.${fallbackIndex + 1}`;
    }
    case 'prefix_nis': {
      const idPart = cleanNis || cleanNisn || String(fallbackIndex + 1).padStart(3, '0');
      return `${prefix}.${idPart}`;
    }
    default:
      return second ? `${first}.${second}` : first;
  }
}

function ensureUniqueUsername(base: string, usedLowerSet: Set<string>): string {
  const cleanBase = base.toLowerCase().replace(/\s+/g, '') || 'siswa';
  if (!usedLowerSet.has(cleanBase)) {
    usedLowerSet.add(cleanBase);
    return cleanBase;
  }
  let counter = 2;
  while (usedLowerSet.has(`${cleanBase}${counter}`)) {
    counter += 1;
  }
  const unique = `${cleanBase}${counter}`;
  usedLowerSet.add(unique);
  return unique;
}

function buildPasswordForStudent(
  s: Pick<Siswa, 'nisn' | 'nis' | 'tanggalLahir'>,
  options: GenerateCredentialsOptions
): string {
  const len = options.passwordLength || 6;
  const cleanNisn = digitsOnly(s.nisn);
  const cleanNis = digitsOnly(s.nis);

  switch (options.passwordPattern) {
    case 'acak_aman':
      return buildRandomReadablePassword(len);
    case 'angka_6':
      return buildRandomNumericPin(6);
    case 'tanggal_lahir': {
      const dob = formatTanggalLahirDDMMYYYY(s.tanggalLahir);
      if (dob) return dob;
      const fallbackDigits = (cleanNisn || cleanNis).slice(-6);
      return fallbackDigits.length >= 4 ? fallbackDigits : buildRandomReadablePassword(6);
    }
    case 'nisn_6': {
      const last6 = (cleanNisn || cleanNis).slice(-6);
      return last6.length >= 4 ? last6 : buildRandomNumericPin(6);
    }
    case 'kustom': {
      const custom = (options.customPassword || '').trim();
      return custom || 'alfakhir2026';
    }
    default:
      return buildRandomReadablePassword(6);
  }
}

export function generateSingleSiswaCredential(
  student: Pick<Siswa, 'id' | 'nama' | 'nisn' | 'nis' | 'tanggalLahir'>,
  allSiswa: Siswa[],
  options?: Partial<GenerateCredentialsOptions>
): { username: string; password: string } {
  const used = new Set<string>();
  allSiswa.forEach(s => {
    if (s.id !== student.id && s.username?.trim()) {
      used.add(s.username.trim().toLowerCase());
    }
  });

  const resolvedOptions: GenerateCredentialsOptions = {
    usernamePattern: options?.usernamePattern || 'nama_titik',
    passwordPattern: options?.passwordPattern || 'acak_aman',
    customPrefix: options?.customPrefix || 'siswa',
    customPassword: options?.customPassword || '',
    passwordLength: options?.passwordLength || 6,
    overwriteUsername: true,
    overwritePassword: true,
  };

  const base = buildBaseUsername(student, resolvedOptions.usernamePattern, resolvedOptions.customPrefix || 'siswa', 0);
  const username = ensureUniqueUsername(base, used);
  const password = buildPasswordForStudent(student, resolvedOptions);
  return { username, password };
}

export function generateSiswaCredentialsBatch(
  allSiswa: Siswa[],
  targetIds: Set<string>,
  options: GenerateCredentialsOptions
): GenerateBatchResult {
  // First reserve all usernames of students that will NOT have their username replaced
  const usedUsernames = new Set<string>();
  allSiswa.forEach(s => {
    const isTarget = targetIds.has(s.id);
    const hasExistingUser = Boolean(s.username && s.username.trim());
    const willKeepExistingUsername = !isTarget || (hasExistingUser && !options.overwriteUsername);
    if (willKeepExistingUsername && hasExistingUser) {
      usedUsernames.add(s.username!.trim().toLowerCase());
    }
  });

  const previewItems: CredentialPreviewItem[] = [];
  let updatedCount = 0;
  let usernameUpdatedCount = 0;
  let passwordUpdatedCount = 0;

  const updatedList = allSiswa.map((s, index) => {
    if (!targetIds.has(s.id)) return s;

    const oldUsername = (s.username || '').trim();
    const oldPassword = (s.password || '').trim();

    let newUsername = oldUsername;
    let newPassword = oldPassword;

    if (!oldUsername || options.overwriteUsername) {
      const base = buildBaseUsername(
        s,
        options.usernamePattern,
        options.customPrefix || 'siswa',
        index
      );
      newUsername = ensureUniqueUsername(base, usedUsernames);
    }

    if (!oldPassword || options.overwritePassword) {
      newPassword = buildPasswordForStudent(s, options);
    }

    const usernameChanged = newUsername !== oldUsername;
    const passwordChanged = newPassword !== oldPassword;

    if (usernameChanged) usernameUpdatedCount += 1;
    if (passwordChanged) passwordUpdatedCount += 1;
    if (usernameChanged || passwordChanged) updatedCount += 1;

    previewItems.push({
      siswaId: s.id,
      nama: s.nama,
      kelas: s.kelas,
      nisn: s.nisn,
      nis: s.nis,
      oldUsername,
      oldPassword,
      newUsername,
      newPassword,
      usernameChanged,
      passwordChanged,
    });

    if (!usernameChanged && !passwordChanged) return s;

    return {
      ...s,
      username: newUsername,
      password: newPassword,
    };
  });

  return {
    updatedList,
    previewItems,
    updatedCount,
    usernameUpdatedCount,
    passwordUpdatedCount,
  };
}
