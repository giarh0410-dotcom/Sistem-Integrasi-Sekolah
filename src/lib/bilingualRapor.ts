// Bilingual Translation & Formatting Helpers for Rapor Sekolah (Indonesian / English)

export type RaporLanguageMode = 'id' | 'bilingual' | 'en';

const SUBJECT_TRANSLATIONS: Array<[RegExp, string]> = [
  [/pendidikan agama islam|pai/i, 'Islamic Religious Education & Character'],
  [/pendidikan agama kristen/i, 'Christian Religious Education & Character'],
  [/pendidikan agama katolik/i, 'Catholic Religious Education & Character'],
  [/pendidikan agama hindu/i, 'Hindu Religious Education & Character'],
  [/pendidikan agama buddha/i, 'Buddhist Religious Education & Character'],
  [/pendidikan pancasila|ppkn|pkn/i, 'Pancasila & Civic Education'],
  [/bahasa indonesia/i, 'Indonesian Language'],
  [/matematika tingkat lanjut/i, 'Advanced Mathematics'],
  [/matematika/i, 'Mathematics'],
  [/ilmu pengetahuan alam|\bipa\b|fisika|biologi|kimia/i, 'Natural Sciences'],
  [/ilmu pengetahuan sosial|\bips\b|ekonomi|sejarah|geografi|sosiologi/i, 'Social Sciences'],
  [/bahasa inggris|english/i, 'English Language'],
  [/informatika|\btik\b|komputer/i, 'Informatics / Computer Science'],
  [/pendidikan jasmani|\bpjok\b|olahraga|penjas/i, 'Physical Education, Sports & Health'],
  [/seni budaya|seni rupa|seni musik|prakarya|sbk/i, 'Arts, Culture & Crafts'],
  [/bahasa arab/i, 'Arabic Language'],
  [/bahasa jepang/i, 'Japanese Language'],
  [/bahasa sunda/i, 'Sundanese Language (Local Content)'],
  [/bahasa jawa/i, 'Javanese Language (Local Content)'],
  [/tahfidz|tahfiz|al-?qur'?an/i, "Al-Qur'an Memorization (Tahfidz)"],
  [/bimbingan konseling|\bbk\b/i, 'Guidance & Counseling'],
  [/muatan lokal/i, 'Local Content'],
  [/projek penguatan|\bp5\b/i, 'Pancasila Student Profile Project (P5)'],
  [/aqidah|akhlak/i, 'Islamic Creed & Ethics'],
  [/fiqih|fikih/i, 'Islamic Jurisprudence (Fiqh)'],
];

export function translateSubjectName(namaMapel: string, customEn?: string): string {
  if (customEn && customEn.trim()) return customEn.trim();
  const clean = namaMapel.trim();
  for (const [pattern, en] of SUBJECT_TRANSLATIONS) {
    if (pattern.test(clean)) return en;
  }
  return clean;
}

export function translatePredicate(predikat: 'A' | 'B' | 'C' | 'D' | string): {
  id: string;
  en: string;
} {
  switch (predikat) {
    case 'A':
      return { id: 'Sangat Baik', en: 'Excellent' };
    case 'B':
      return { id: 'Baik', en: 'Good' };
    case 'C':
      return { id: 'Cukup', en: 'Satisfactory' };
    default:
      return { id: 'Perlu Bimbingan', en: 'Needs Guidance' };
  }
}

export function getOverallPredicateFromAvg(avg: number): {
  grade: 'A' | 'B' | 'C' | 'D';
  id: string;
  en: string;
} {
  if (avg >= 88) return { grade: 'A', id: 'Sangat Baik', en: 'Excellent' };
  if (avg >= 78) return { grade: 'B', id: 'Baik', en: 'Good' };
  if (avg >= 68) return { grade: 'C', id: 'Cukup', en: 'Satisfactory' };
  return { grade: 'D', id: 'Perlu Bimbingan', en: 'Needs Guidance' };
}

const EKSKUL_TRANSLATIONS: Array<[RegExp, string]> = [
  [/pramuka|praja muda karana/i, 'Scouting (Pramuka)'],
  [/robotik|literasi digital|coding/i, 'Robotics & Digital Literacy'],
  [/futsal/i, 'Futsal'],
  [/sepak bola|football|soccer/i, 'Football / Soccer'],
  [/basket/i, 'Basketball'],
  [/panahan|archery/i, 'Archery'],
  [/paskibra/i, 'Flag Hoisting Troop (Paskibra)'],
  [/\bpmr\b|palang merah/i, 'Youth Red Cross (PMR)'],
  [/\bkir\b|karya ilmiah/i, 'Youth Scientific Research'],
  [/marawis|hadroh|nasyid/i, 'Islamic Percussion & Vocal Ensemble'],
  [/english|bahasa inggris/i, 'English Club'],
  [/tahfidz|tilawah|qiroah/i, "Al-Qur'an Recitation & Tahfidz Club"],
  [/taekwondo|karate|silat|pencak/i, 'Martial Arts'],
  [/badminton|bulu tangkis/i, 'Badminton'],
  [/renang|swimming/i, 'Swimming'],
  [/kaligrafi|desain|fotografi/i, 'Calligraphy & Visual Arts'],
];

export function translateEkskulName(nama: string, customEn?: string): string {
  if (customEn && customEn.trim()) return customEn.trim();
  const clean = nama.trim();
  for (const [pattern, en] of EKSKUL_TRANSLATIONS) {
    if (pattern.test(clean)) return en;
  }
  return clean;
}

export function translateEkskulPredicate(predikat: string): { id: string; en: string } {
  switch (predikat) {
    case 'Sangat Baik':
      return { id: 'Sangat Baik', en: 'Excellent' };
    case 'Baik':
      return { id: 'Baik', en: 'Good' };
    case 'Cukup':
      return { id: 'Cukup', en: 'Satisfactory' };
    default:
      return { id: predikat || 'Kurang', en: 'Needs Improvement' };
  }
}

export function generateEnglishEkskulDesc(
  namaEkskul: string,
  predikat: string,
  customEn?: string
): string {
  if (customEn && customEn.trim()) return customEn.trim();
  const enName = translateEkskulName(namaEkskul);
  if (predikat === 'Sangat Baik') {
    return `Actively participates with high discipline, leadership, and strong commitment in ${enName} activities.`;
  }
  if (predikat === 'Baik') {
    return `Demonstrates consistent participation, creativity, and good teamwork in ${enName} sessions.`;
  }
  if (predikat === 'Cukup') {
    return `Participates adequately in ${enName} activities and continues to build consistency.`;
  }
  return `Encouraged to improve attendance and active involvement in ${enName} activities.`;
}

export function generateEnglishCompetency(
  namaMapel: string,
  predikat: 'A' | 'B' | 'C' | 'D',
  _nilaiAkhir: number,
  customEn?: string
): string {
  if (customEn && customEn.trim()) return customEn.trim();
  const enSubject = translateSubjectName(namaMapel);
  if (predikat === 'A') {
    return `Demonstrates outstanding mastery of learning outcomes in ${enSubject} and actively excels in formative and summative assessments.`;
  }
  if (predikat === 'B') {
    return `Demonstrates strong understanding of core competencies in ${enSubject} and participates consistently in class assessments.`;
  }
  if (predikat === 'C') {
    return `Demonstrates sufficient understanding of fundamental concepts in ${enSubject}; continued practice is encouraged to strengthen analytical skills.`;
  }
  return `Requires additional academic guidance to strengthen foundational competencies and learning outcomes in ${enSubject}.`;
}

export function generateEnglishHomeroomNote(
  siswaNama: string,
  avgScore: number,
  customEn?: string
): string {
  if (customEn && customEn.trim()) return customEn.trim();
  if (avgScore >= 88) {
    return `${siswaNama} has demonstrated exceptional academic progress, commendable character, and consistent diligence throughout the semester. Keep striving for excellence at the next level.`;
  }
  if (avgScore >= 78) {
    return `${siswaNama} shows positive learning development, good moral conduct, and steady effort in class. Maintain high motivation and continue building upon these achievements.`;
  }
  return `${siswaNama} shows steady progress and good character. With stronger study routines and active classroom engagement, even greater results can be achieved next term.`;
}

export function generateEnglishProjekP5(customEn?: string): string {
  if (customEn && customEn.trim()) return customEn.trim();
  return 'Developed Very Well in the dimensions of Faith and Piety to Almighty God, Independence, and Critical Reasoning through the Sustainable Lifestyle P5 Project.';
}

export function translatePromotionStatus(status?: string): { id: string; en: string } {
  switch (status) {
    case '-':
      return { id: '-', en: '-' };
    case 'Lulus':
      return { id: 'Lulus', en: 'Graduated' };
    case 'Tinggal di Kelas':
      return { id: 'Tinggal di Kelas', en: 'Retained in Current Grade' };
    case 'Sedang Berjalan':
      return { id: 'Sedang Berjalan', en: 'In Progress' };
    case 'Naik ke Kelas Berikutnya':
    default:
      return {
        id: 'Naik ke Kelas Berikutnya',
        en: 'Promoted to the Next Grade',
      };
  }
}

export function translateGender(jk?: 'L' | 'P'): { id: string; en: string } {
  return jk === 'L'
    ? { id: 'Laki-laki', en: 'Male' }
    : { id: 'Perempuan', en: 'Female' };
}

export function translateFamilyStatus(status?: string): string {
  if (!status) return 'Biological Child';
  const lower = status.toLowerCase();
  if (lower.includes('kandung')) return 'Biological Child';
  if (lower.includes('angkat')) return 'Adopted Child';
  if (lower.includes('tiri')) return 'Stepchild';
  return status;
}

export function translateOccupation(job?: string): string {
  if (!job || job === '-') return '-';
  const lower = job.toLowerCase();
  if (lower.includes('swasta')) return 'Private Sector Employee';
  if (lower.includes('wiraswasta') || lower.includes('usaha')) return 'Entrepreneur / Self-Employed';
  if (lower.includes('pns') || lower.includes('asn') || lower.includes('negeri')) return 'Civil Servant';
  if (lower.includes('guru') || lower.includes('dosen')) return 'Educator / Lecturer';
  if (lower.includes('ibu rumah')) return 'Homemaker';
  if (lower.includes('dokter')) return 'Physician';
  if (lower.includes('pedagang')) return 'Merchant';
  if (lower.includes('tni') || lower.includes('polri')) return 'Military / Police Officer';
  if (lower.includes('buruh')) return 'Worker';
  return job;
}

export function translateSemester(sem?: 'Ganjil' | 'Genap' | string): { id: string; en: string } {
  if (sem === 'Ganjil' || sem === '1') {
    return { id: 'Ganjil (1)', en: 'Odd / 1st Semester' };
  }
  return { id: 'Genap (2)', en: 'Even / 2nd Semester' };
}

export function translateReligion(agama?: string): string {
  if (!agama) return 'Islam';
  const lower = agama.toLowerCase();
  if (lower.includes('islam')) return 'Islam';
  if (lower.includes('kristen')) return 'Christian (Protestant)';
  if (lower.includes('katolik')) return 'Catholic';
  if (lower.includes('hindu')) return 'Hindu';
  if (lower.includes('buddha') || lower.includes('budha')) return 'Buddhist';
  if (lower.includes('konghucu')) return 'Confucian';
  return agama;
}

const ID_MONTHS: Record<string, number> = {
  januari: 0,
  februari: 1,
  maret: 2,
  april: 3,
  mei: 4,
  juni: 5,
  juli: 6,
  agustus: 7,
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
};

function parseFlexibleDate(tglStr?: string): Date | null {
  if (!tglStr) return null;
  const trimmed = tglStr.trim();
  const iso = new Date(trimmed);
  if (!isNaN(iso.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return iso;
  }
  const match = trimmed.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/);
  if (match) {
    const day = Number(match[1]);
    const monthIdx = ID_MONTHS[match[2].toLowerCase()];
    const year = Number(match[3]);
    if (monthIdx !== undefined) {
      return new Date(year, monthIdx, day);
    }
  }
  if (!isNaN(iso.getTime())) return iso;
  return null;
}

export function formatTanggalBilingual(tglStr?: string): {
  id: string;
  en: string;
} {
  if (!tglStr) return { id: '-', en: '-' };
  const parsed = parseFlexibleDate(tglStr);
  if (!parsed) return { id: tglStr, en: tglStr };
  return {
    id: parsed.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    en: parsed.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}
