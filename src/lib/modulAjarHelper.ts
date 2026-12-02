import { AdministrasiGuru, ModulAjarContent } from '../types/school';
import {
  DIMENSI_PROFIL_LULUSAN,
  PRINSIP_PEMBELAJARAN_MENDALAM,
  suggestAyatForMateri,
} from './quranAyatPresets';
import { normalizeFaseFromKelas } from './capaianPembelajaranHelper';

export interface ModulAjarNormalizeContext {
  mataPelajaran?: string;
  kelas?: string;
  semester?: string;
  tahunAjaran?: string;
  topik?: string;
  guruNama?: string;
  namaSekolah?: string;
}

const DEFAULT_MATERI_BY_MAPEL: Array<[string, string]> = [
  ['informatika', 'Berpikir Komputasional & Literasi Digital'],
  ['matematika', 'Aritmetika Sosial'],
  ['indonesia', 'Teks Deskripsi'],
  ['inggris', 'Describing People and Objects'],
  ['ipa', 'Struktur Sel dan Sistem Kehidupan'],
  ['ips', 'Interaksi Sosial dan Dinamika Masyarakat'],
  ['agama', 'Adab Bergaul dan Akhlak Mulia'],
  ['pai', 'Adab Bergaul dan Akhlak Mulia'],
  ['pancasila', 'Penerapan Nilai-Nilai Pancasila'],
  ['ppkn', 'Penerapan Nilai-Nilai Pancasila'],
  ['seni', 'Ragam Hias Geometris dan Kreativitas Karya'],
  ['pjok', 'Kebugaran Jasmani dan Pola Hidup Sehat'],
  ['jasmani', 'Kebugaran Jasmani dan Pola Hidup Sehat'],
  ['arab', 'Mufradat dan Hiwar Kontekstual'],
  ['tahfidz', 'Adab Membaca dan Menghafal Al-Qur\'an'],
];

export function getDefaultMateriByMapel(mataPelajaran?: string): string {
  const norm = (mataPelajaran || '').toLowerCase().trim();
  for (const [key, label] of DEFAULT_MATERI_BY_MAPEL) {
    if (norm.includes(key)) return label;
  }
  return mataPelajaran?.trim() ? `Materi Esensial ${mataPelajaran.trim()}` : 'Materi Pokok Kurikulum Nasional';
}

export function stripMarkdownCodeFence(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

export function looksLikeRawJsonText(text?: string | null): boolean {
  if (!text || typeof text !== 'string') return false;
  const cleaned = stripMarkdownCodeFence(text);
  if (!cleaned.startsWith('{') && !cleaned.startsWith('[')) return false;
  return (
    cleaned.includes('"ayatAlQuran"') ||
    cleaned.includes('"informasiUmum"') ||
    cleaned.includes('"dimensiProfilLulusan"') ||
    cleaned.includes('"profilPelajarPancasila"') ||
    cleaned.includes('"tujuanPembelajaran"') ||
    cleaned.includes('"kegiatanPembelajaran"') ||
    cleaned.includes('"pengalamanBelajarMendalam"')
  );
}

export function parseMaybeModulJsonObject(raw: unknown): Record<string, any> | null {
  if (!raw) return null;

  let candidate: any = raw;
  if (typeof candidate === 'string') {
    const cleaned = stripMarkdownCodeFence(candidate);
    if (!cleaned.startsWith('{') && !cleaned.startsWith('[')) {
      return null;
    }
    try {
      candidate = JSON.parse(cleaned);
    } catch {
      return null;
    }
  }

  if (Array.isArray(candidate)) {
    candidate = candidate.find((item) => item && typeof item === 'object') || null;
  }

  if (!candidate || typeof candidate !== 'object') return null;

  const obj = candidate as Record<string, any>;
  if (
    !obj.informasiUmum &&
    !obj.ayatAlQuran &&
    !obj.dimensiProfilLulusan &&
    !obj.tujuanPembelajaran
  ) {
    const wrapped = obj.modulAjar || obj.modul_ajar || obj.modul || obj.data;
    if (wrapped && typeof wrapped === 'object' && !Array.isArray(wrapped)) {
      return wrapped as Record<string, any>;
    }
  }

  return obj;
}

function toCleanString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || /^\[nama penyusun guru\]$/i.test(trimmed)) return fallback;
    return trimmed;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return fallback;
}

function toStringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value)) {
    const cleaned = value
      .map((item) => toCleanString(item))
      .filter((s) => s.length > 0);
    return cleaned.length > 0 ? cleaned : fallback;
  }
  if (typeof value === 'string' && value.trim()) {
    const split = value
      .split(/\n|;/)
      .map((item) => item.replace(/^[-*\d.)\s]+/, '').trim())
      .filter(Boolean);
    return split.length > 0 ? split : fallback;
  }
  return fallback;
}

function normalizeTargetPesertaDidik(
  value: unknown
): ModulAjarContent['targetPesertaDidik'] {
  const str = toCleanString(value, 'Reguler').toLowerCase();
  if (str.includes('dukungan')) return 'Dukungan tambahan';
  if (str.includes('pengayaan')) return 'Pengayaan';
  return 'Reguler';
}

export function extractMateriFromModulJudul(
  judul?: string,
  mataPelajaran?: string
): string {
  let cleaned = (judul || '')
    .replace(/^MODUL\s+AJAR(?:\s+MENDALAM)?\s*:?\s*/i, '')
    .trim();

  if (mataPelajaran?.trim()) {
    const escapedMapel = mataPelajaran.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`^${escapedMapel}\\s*(?:-|—|:)?\\s*`, 'i'), '').trim();
  }

  cleaned = cleaned.replace(/^[-—:\s]+/, '').replace(/[-—:\s]+$/, '').trim();
  if (!cleaned) return '';
  if (mataPelajaran && cleaned.toLowerCase() === mataPelajaran.trim().toLowerCase()) {
    return '';
  }
  return cleaned;
}

export function formatModulJudul(
  mataPelajaran: string,
  materi?: string
): string {
  const mapelClean = (mataPelajaran || 'Umum').trim();
  const materiClean = (materi || '').replace(/^[-—:\s]+|[-—:\s]+$/g, '').trim();
  if (!materiClean) {
    return `MODUL AJAR MENDALAM: ${mapelClean}`;
  }
  if (materiClean.toLowerCase().includes(mapelClean.toLowerCase())) {
    return `MODUL AJAR MENDALAM: ${materiClean}`;
  }
  return `MODUL AJAR MENDALAM: ${mapelClean} — ${materiClean}`;
}

export function sanitizeModulDisplayTitle(
  judul?: string,
  mataPelajaran?: string,
  materi?: string
): string {
  const raw = (judul || '').trim();
  const extracted = extractMateriFromModulJudul(raw, mataPelajaran);
  const resolvedMateri = (materi || '').trim() || extracted;

  if (!raw || /[-—:]\s*$/.test(raw)) {
    return formatModulJudul(mataPelajaran || 'Mata Pelajaran', resolvedMateri);
  }
  return raw;
}

export function normalizeModulAjarContent(
  rawInput: unknown,
  ctx: ModulAjarNormalizeContext = {}
): ModulAjarContent {
  const obj = parseMaybeModulJsonObject(rawInput) || {};
  const rawInfo = (obj.informasiUmum && typeof obj.informasiUmum === 'object'
    ? obj.informasiUmum
    : {}) as Record<string, any>;

  const mataPelajaran =
    toCleanString(rawInfo.mataPelajaran) ||
    toCleanString(ctx.mataPelajaran) ||
    'Umum';
  const kelas =
    toCleanString(rawInfo.kelas) ||
    toCleanString(ctx.kelas) ||
    'VII';
  const fase =
    toCleanString(rawInfo.fase) ||
    normalizeFaseFromKelas(kelas) ||
    'D';
  const semester =
    toCleanString(rawInfo.semester) ||
    toCleanString(ctx.semester) ||
    'Ganjil';
  const tahunAjaran =
    toCleanString(rawInfo.tahunAjaran) ||
    toCleanString(ctx.tahunAjaran) ||
    '2026/2027';
  const alokasiWaktu =
    toCleanString(rawInfo.alokasiWaktu) ||
    '2 JP (2 x 40 Menit)';
  const namaSekolah =
    toCleanString(rawInfo.namaSekolah) ||
    toCleanString(ctx.namaSekolah) ||
    'SMP Islam Modern Al Fakhir';
  const namaPenyusun =
    toCleanString(rawInfo.namaPenyusun) ||
    toCleanString(ctx.guruNama) ||
    'Guru Pengampu Mapel';

  const rawMateri =
    toCleanString(rawInfo.materi) ||
    toCleanString(obj.materi) ||
    toCleanString(obj.topik) ||
    toCleanString(ctx.topik) ||
    getDefaultMateriByMapel(mataPelajaran);

  const fallbackAyat = suggestAyatForMateri(mataPelajaran, rawMateri);
  const rawAyat = (obj.ayatAlQuran && typeof obj.ayatAlQuran === 'object'
    ? obj.ayatAlQuran
    : {}) as Record<string, any>;

  const ayatAlQuran = {
    surahAyat: toCleanString(rawAyat.surahAyat, fallbackAyat.surahAyat),
    teksArab: toCleanString(rawAyat.teksArab, fallbackAyat.teksArab),
    terjemahan: toCleanString(rawAyat.terjemahan, fallbackAyat.terjemahan),
    kaitanMateri: toCleanString(rawAyat.kaitanMateri, fallbackAyat.kaitanMateri),
  };

  const validDimensiSet = new Set(DIMENSI_PROFIL_LULUSAN);
  const rawDimensi = toStringArray(
    obj.dimensiProfilLulusan ?? obj.profilPelajarPancasila,
    [
      'Keimanan dan Ketakwaan terhadap Tuhan YME',
      'Penalaran Kritis',
      'Kreativitas',
      'Kolaborasi',
      'Komunikasi',
    ]
  );
  const dimensiProfilLulusan = rawDimensi.filter((item) => item.trim().length > 0);
  const profilPelajarPancasila = toStringArray(
    obj.profilPelajarPancasila,
    dimensiProfilLulusan.filter((d) => validDimensiSet.has(d)).length > 0
      ? dimensiProfilLulusan
      : rawDimensi
  );

  const rawKerangka = (obj.kerangkaPembelajaran && typeof obj.kerangkaPembelajaran === 'object'
    ? obj.kerangkaPembelajaran
    : {}) as Record<string, any>;

  const rawPengalaman = (obj.pengalamanBelajarMendalam &&
  typeof obj.pengalamanBelajarMendalam === 'object'
    ? obj.pengalamanBelajarMendalam
    : {}) as Record<string, any>;

  const rawKegiatan = (obj.kegiatanPembelajaran && typeof obj.kegiatanPembelajaran === 'object'
    ? obj.kegiatanPembelajaran
    : {}) as Record<string, any>;

  const rawPendahuluan = (rawKegiatan.pendahuluan && typeof rawKegiatan.pendahuluan === 'object'
    ? rawKegiatan.pendahuluan
    : {}) as Record<string, any>;
  const rawInti = (rawKegiatan.inti && typeof rawKegiatan.inti === 'object'
    ? rawKegiatan.inti
    : {}) as Record<string, any>;
  const rawPenutup = (rawKegiatan.penutup && typeof rawKegiatan.penutup === 'object'
    ? rawKegiatan.penutup
    : {}) as Record<string, any>;

  const rawAsesmen = (obj.asesmen && typeof obj.asesmen === 'object'
    ? obj.asesmen
    : {}) as Record<string, any>;
  const rawDiferensiasi = (obj.diferensiasi && typeof obj.diferensiasi === 'object'
    ? obj.diferensiasi
    : {}) as Record<string, any>;
  const rawLampiran = (obj.lampiran && typeof obj.lampiran === 'object'
    ? obj.lampiran
    : {}) as Record<string, any>;

  return {
    informasiUmum: {
      namaPenyusun,
      namaSekolah,
      mataPelajaran,
      fase,
      kelas,
      semester,
      tahunAjaran,
      alokasiWaktu,
      materi: rawMateri,
    },
    ayatAlQuran,
    kompetensiAwal: toCleanString(
      obj.kompetensiAwal,
      `Peserta didik telah memiliki pengetahuan awal terkait dasar-dasar ${mataPelajaran} dan kesiapan belajar untuk mendalami materi ${rawMateri} secara kontekstual serta inklusif.`
    ),
    dimensiProfilLulusan,
    profilPelajarPancasila,
    capaianPembelajaran: toCleanString(
      obj.capaianPembelajaran,
      `Peserta didik mampu memahami konsep esensial, menganalisis permasalahan nyata, serta mengaplikasikan materi ${rawMateri} dalam mata pelajaran ${mataPelajaran} secara kritis, kreatif, dan bertanggung jawab.`
    ),
    lintasDisiplinIlmu: toCleanString(
      obj.lintasDisiplinIlmu,
      `Terintegrasi dengan Pendidikan Agama Islam (tadabbur ${ayatAlQuran.surahAyat}), Bahasa Indonesia (komunikasi presentasi), serta literasi digital dalam kehidupan sehari-hari.`
    ),
    kerangkaPembelajaran: {
      praktikPedagogis: toCleanString(
        rawKerangka.praktikPedagogis,
        `Problem-Based Learning & Inquiry terintegrasi Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi) untuk materi ${rawMateri}.`
      ),
      kemitraanPembelajaran: toCleanString(
        rawKerangka.kemitraanPembelajaran,
        'Kolaborasi antar-peserta didik (tutor sebaya), guru mata pelajaran serumpun, dan dukungan orang tua dalam refleksi di rumah.'
      ),
      lingkunganPembelajaran: toCleanString(
        rawKerangka.lingkunganPembelajaran,
        'Ruang kelas/laboratorium yang kondusif, inklusif, aman untuk berpendapat, serta mendukung interaksi kolaboratif dan budaya tadabbur.'
      ),
      pemanfaatanDigital: toCleanString(
        rawKerangka.pemanfaatanDigital,
        'Penggunaan presentasi interaktif, simulasi/video pembelajaran, Al-Qur\'an digital, serta LKPD digital untuk mendokumentasikan karya.'
      ),
    },
    saranaPrasarana: toStringArray(obj.saranaPrasarana, [
      'Laptop/Chromebook',
      'Koneksi Internet',
      'Proyektor LCD',
      'Al-Qur\'an / Aplikasi Qur\'an Digital',
      'LKPD Pembelajaran Mendalam',
    ]),
    targetPesertaDidik: normalizeTargetPesertaDidik(obj.targetPesertaDidik),
    modelPembelajaran: toCleanString(
      obj.modelPembelajaran,
      'Problem Based Learning (Pembelajaran Mendalam)'
    ),
    tujuanPembelajaran: toStringArray(obj.tujuanPembelajaran, [
      `Menjelaskan konsep esensial ${rawMateri} secara mendalam dan mengaitkannya dengan pesan ${ayatAlQuran.surahAyat}.`,
      `Menganalisis dan mengaplikasikan ${rawMateri} untuk menyelesaikan studi kasus nyata secara kolaboratif.`,
      `Merefleksikan kebermanfaatan ${rawMateri} dengan menunjukkan penalaran kritis, kreativitas, dan akhlak mulia.`,
    ]),
    pemahamanBermakna: toCleanString(
      obj.pemahamanBermakna,
      `Penguasaan materi ${rawMateri} membekali peserta didik untuk berpikir sistematis, memecahkan masalah nyata secara bijak, serta mengamalkan nilai ${ayatAlQuran.surahAyat} demi kemaslahatan bersama.`
    ),
    pertanyaanPemantik: toStringArray(obj.pertanyaanPemantik, [
      `Bagaimana peran ${rawMateri} dalam aktivitas kita sehari-hari, dan apa dampaknya jika tidak dipahami dengan baik?`,
      `Apa hikmah yang dapat kita ambil dari ${ayatAlQuran.surahAyat} untuk diterapkan saat mempelajari dan mempraktikkan ${rawMateri}?`,
    ]),
    pengalamanBelajarMendalam: {
      prinsipPembelajaran: toStringArray(rawPengalaman.prinsipPembelajaran, [
        ...PRINSIP_PEMBELAJARAN_MENDALAM,
      ]),
      memahami: toCleanString(
        rawPengalaman.memahami,
        `Berkesadaran & Bermakna: Peserta didik mengkaji konsep inti ${rawMateri} melalui studi fenomena nyata, pembacaan serta tadabbur ${ayatAlQuran.surahAyat}, dan tanya jawab konseptual.`
      ),
      mengaplikasi: toCleanString(
        rawPengalaman.mengaplikasi,
        `Bermakna & Menggembirakan: Peserta didik berkolaborasi dalam kelompok inklusif untuk mempraktikkan/merancang solusi kasus nyata berbasis ${rawMateri} dan menyajikan karyanya.`
      ),
      merefleksi: toCleanString(
        rawPengalaman.merefleksi,
        `Berkesadaran & Bermakna: Peserta didik mengevaluasi proses belajar, menuliskan pemahaman kunci serta hikmah ${ayatAlQuran.surahAyat}, dan merumuskan aksi nyata penerapan materi.`
      ),
    },
    kegiatanPembelajaran: {
      pendahuluan: {
        durasi: toCleanString(rawPendahuluan.durasi, '15 Menit'),
        deskripsi: toCleanString(
          rawPendahuluan.deskripsi ?? (typeof rawKegiatan.pendahuluan === 'string' ? rawKegiatan.pendahuluan : ''),
          `1. Guru membuka kelas dengan salam, doa, dan latihan fokus singkat agar siswa belajar secara berkesadaran (Mindful).\n2. Tadabbur Ayat Al-Qur'an: Membaca dan mengaitkan pesan ${ayatAlQuran.surahAyat} dengan materi ${rawMateri}.\n3. Apersepsi kontekstual, asesmen awal kesiapan belajar, dan penyampaian tujuan pembelajaran mendalam.`
        ),
      },
      inti: {
        durasi: toCleanString(rawInti.durasi, '50 Menit'),
        deskripsi: toCleanString(
          rawInti.deskripsi ?? (typeof rawKegiatan.inti === 'string' ? rawKegiatan.inti : ''),
          `A. TAHAP MEMAHAMI (Berkesadaran & Bermakna)\n1. Peserta didik mengamati studi kasus nyata tentang ${rawMateri} dan mengidentifikasi konsep kuncinya.\n2. Diskusi terpimpin untuk menghubungkan konsep materi dengan pengalaman sehari-hari dan nilai ${ayatAlQuran.surahAyat}.\n\nB. TAHAP MENGAPLIKASI (Bermakna & Menggembirakan)\n3. Dalam kelompok kolaboratif inklusif, peserta didik menyelesaikan tantangan/proyek nyata berbasis ${rawMateri} dengan diferensiasi proses & produk.\n4. Presentasi karya kelompok dan saling memberi umpan balik konstruktif.\n\nC. TAHAP MEREFLEKSI (Berkesadaran)\n5. Peserta didik mengonfirmasi pemahaman baru, mengevaluasi strategi pemecahan masalah, dan menyimpulkan makna pembelajaran.`
        ),
      },
      penutup: {
        durasi: toCleanString(rawPenutup.durasi, '15 Menit'),
        deskripsi: toCleanString(
          rawPenutup.deskripsi ?? (typeof rawKegiatan.penutup === 'string' ? rawKegiatan.penutup : ''),
          `1. Guru dan peserta didik menyimpulkan konsep inti ${rawMateri} beserta hikmah ${ayatAlQuran.surahAyat}.\n2. Refleksi pribadi peserta didik mengenai hal paling bermakna dan menggembirakan hari ini.\n3. Penyampaian umpan balik, tindak lanjut (remedial/pengayaan), doa penutup, dan salam.`
        ),
      },
    },
    asesmen: {
      diagnostik: toCleanString(
        rawAsesmen.diagnostik,
        'Asesmen Awal: Pertanyaan pemantik lisan dan kuis singkat untuk memetakan pengetahuan prasyarat serta gaya belajar siswa.'
      ),
      formatif: toCleanString(
        rawAsesmen.formatif,
        'Asesmen Proses: Observasi penalaran kritis, kolaborasi kelompok, keaktifan diskusi, dan umpan balik pada LKPD.'
      ),
      sumatif: toCleanString(
        rawAsesmen.sumatif,
        `Asesmen Akhir: Penilaian produk/unjuk karya penyelesaian kasus nyata dan tes uraian HOTS materi ${rawMateri}.`
      ),
      teknik: toCleanString(
        rawAsesmen.teknik,
        'Observasi Kinerja, Penilaian Produk, dan Tes Uraian Kontekstual'
      ),
      instrumen: toCleanString(
        rawAsesmen.instrumen,
        'LKPD Pembelajaran Mendalam, Lembar Observasi Profil Lulusan, dan Rubrik Analitik'
      ),
      rubrik: toCleanString(
        rawAsesmen.rubrik,
        "Mahir (Skor 4): Memahami konsep mendalam, mampu mengaplikasikan pada kasus baru, dan mengaitkan nilai Al-Qur'an.\nCakap (Skor 3): Memahami konsep inti dengan tepat dan menerapkannya dalam kelompok.\nLayak (Skor 2): Memahami sebagian konsep dasar dengan bantuan.\nBaru Berkembang (Skor 1): Memerlukan bimbingan intensif."
      ),
      kriteriaPenilaian: toCleanString(
        rawAsesmen.kriteriaPenilaian,
        'Peserta didik dinyatakan tuntas jika mencapai minimal predikat Cakap (Skor 3) pada tahap Memahami, Mengaplikasi, dan Merefleksi.'
      ),
    },
    diferensiasi: {
      konten: toCleanString(
        rawDiferensiasi.konten,
        'Menyediakan bahan bacaan berjenjang, infografis visual, serta video/simulasi interaktif sesuai kesiapan belajar.'
      ),
      proses: toCleanString(
        rawDiferensiasi.proses,
        'Pendampingan bertahap (scaffolding) bagi peserta didik inklusi/butuh bimbingan dan eksplorasi mandiri bagi peserta didik mahir.'
      ),
      produk: toCleanString(
        rawDiferensiasi.produk,
        'Peserta didik memilih format sajian hasil karya berupa poster infografis, presentasi digital, diagram konsep, atau laporan tertulis.'
      ),
    },
    remedial: toCleanString(
      obj.remedial,
      `Bimbingan kelompok kecil dengan media visual konkret dan latihan terpandu untuk menguatkan konsep dasar ${rawMateri}.`
    ),
    pengayaan: toCleanString(
      obj.pengayaan,
      `Eksplorasi studi kasus lanjutan lintas disiplin terkait ${rawMateri} dan penugasan sebagai mentor sebaya.`
    ),
    refleksiGuru: toCleanString(
      obj.refleksiGuru,
      '1. Sejauh mana prinsip Berkesadaran, Bermakna, dan Menggembirakan terwujud?\n2. Apakah integrasi tadabbur Ayat Al-Qur\'an membantu siswa memaknai materi lebih dalam?\n3. Penyesuaian apa yang dibutuhkan peserta didik inklusi pada pertemuan berikutnya?'
    ),
    refleksiPesertaDidik: toCleanString(
      obj.refleksiPesertaDidik,
      `1. Apa pemahaman baru paling bermakna tentang ${rawMateri} hari ini?\n2. Hikmah apa yang kamu petik dari ${ayatAlQuran.surahAyat}?\n3. Bagaimana kamu menerapkan ilmu ini dalam kehidupan sehari-hari?`
    ),
    lampiran: {
      lkpd: toCleanString(
        rawLampiran.lkpd,
        `LKPD Pembelajaran Mendalam (Tahap Memahami, Mengaplikasi, Merefleksi) dan lembar tadabbur ${ayatAlQuran.surahAyat} untuk materi ${rawMateri}.`
      ),
      bahanBacaan: toCleanString(
        rawLampiran.bahanBacaan,
        `Ringkasan materi esensial ${rawMateri}, glosarium istilah kunci, dan catatan tadabbur ${ayatAlQuran.surahAyat}.`
      ),
      rubrik: toCleanString(
        rawLampiran.rubrik,
        'Rubrik Analitik Pembelajaran Mendalam (Baru Berkembang, Layak, Cakap, Mahir) dan lembar observasi 8 Dimensi Profil Lulusan.'
      ),
      instrumenAsesmen: toCleanString(
        rawLampiran.instrumenAsesmen,
        `3 soal studi kasus HOTS dan 1 tugas proyek kolaboratif tentang ${rawMateri}.`
      ),
      daftarPustaka: toCleanString(
        rawLampiran.daftarPustaka,
        `Buku Panduan Guru & Siswa ${mataPelajaran} Kemendikdasmen, Panduan Pembelajaran Mendalam Kemendikdasmen 2025, serta Al-Qur'an dan Terjemahannya Kemenag RI.`
      ),
    },
  };
}

export function isCompleteModulJsonData(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, any>;
  return Boolean(
    obj.informasiUmum &&
      typeof obj.informasiUmum === 'object' &&
      obj.informasiUmum.materi &&
      obj.ayatAlQuran &&
      obj.kegiatanPembelajaran &&
      obj.kegiatanPembelajaran.pendahuluan &&
      obj.kegiatanPembelajaran.inti &&
      obj.kegiatanPembelajaran.penutup &&
      obj.asesmen &&
      obj.diferensiasi &&
      obj.lampiran
  );
}

export function shouldRenderStructuredModul(doc: AdministrasiGuru): boolean {
  if (doc.tipe !== 'modul_ajar') return false;
  if (doc.kontenJson && typeof doc.kontenJson === 'object' && Object.keys(doc.kontenJson).length > 0) {
    return true;
  }
  if (looksLikeRawJsonText(doc.content) || looksLikeRawJsonText(doc.deskripsi)) {
    return true;
  }
  return false;
}

export function resolveModulData(
  doc: AdministrasiGuru,
  namaSekolah?: string
): ModulAjarContent {
  const fromContent = parseMaybeModulJsonObject(doc.content);
  const fromJson = parseMaybeModulJsonObject(doc.kontenJson);
  const mergedRaw = {
    ...(fromContent || {}),
    ...(fromJson || {}),
  };

  return normalizeModulAjarContent(mergedRaw, {
    mataPelajaran: doc.mataPelajaran,
    kelas: doc.kelas,
    semester: doc.semester,
    tahunAjaran: doc.tahunAjaran,
    topik: extractMateriFromModulJudul(doc.judul, doc.mataPelajaran),
    guruNama: doc.guruNama,
    namaSekolah,
  });
}

export function formatModulAjarToPlainText(m: ModulAjarContent): string {
  const ayat = m.ayatAlQuran || suggestAyatForMateri(m.informasiUmum.mataPelajaran, m.informasiUmum.materi);
  const dimensiList =
    m.dimensiProfilLulusan && m.dimensiProfilLulusan.length > 0
      ? m.dimensiProfilLulusan
      : m.profilPelajarPancasila || [];
  const prinsipList =
    m.pengalamanBelajarMendalam?.prinsipPembelajaran?.length
      ? m.pengalamanBelajarMendalam.prinsipPembelajaran
      : PRINSIP_PEMBELAJARAN_MENDALAM;

  return `
MODUL AJAR PEMBELAJARAN MENDALAM: ${m.informasiUmum.materi}

A. INFORMASI UMUM
- Nama Penyusun   : ${m.informasiUmum.namaPenyusun}
- Satuan Pendidikan: ${m.informasiUmum.namaSekolah}
- Mata Pelajaran  : ${m.informasiUmum.mataPelajaran}
- Fase / Kelas    : Fase ${m.informasiUmum.fase} / Kelas ${m.informasiUmum.kelas}
- Semester        : ${m.informasiUmum.semester}
- Tahun Ajaran    : ${m.informasiUmum.tahunAjaran}
- Alokasi Waktu   : ${m.informasiUmum.alokasiWaktu}
- Materi Pokok    : ${m.informasiUmum.materi}

INTEGRASI AYAT AL-QUR'AN (${ayat.surahAyat})
${ayat.teksArab}
Artinya: "${ayat.terjemahan}"
Tadabbur & Relevansi Materi: ${ayat.kaitanMateri}

B. IDENTIFIKASI KESIAPAN & KOMPETENSI AWAL
${m.kompetensiAwal}

C. 8 DIMENSI PROFIL LULUSAN (PEMBELAJARAN MENDALAM)
${dimensiList.map((d, i) => `${i + 1}. ${d}`).join('\n')}

D. SARANA DAN PRASARANA
${m.saranaPrasarana.map((s) => `- ${s}`).join('\n')}

E. TARGET PESERTA DIDIK
Target: ${m.targetPesertaDidik}

F. DESAIN & KERANGKA PEMBELAJARAN MENDALAM
- Model Pembelajaran     : ${m.modelPembelajaran}
- Capaian Pembelajaran   : ${m.capaianPembelajaran || '-'}
- Lintas Disiplin Ilmu   : ${m.lintasDisiplinIlmu || '-'}
- Praktik Pedagogis      : ${m.kerangkaPembelajaran?.praktikPedagogis || '-'}
- Kemitraan Pembelajaran : ${m.kerangkaPembelajaran?.kemitraanPembelajaran || '-'}
- Lingkungan Pembelajaran: ${m.kerangkaPembelajaran?.lingkunganPembelajaran || '-'}
- Pemanfaatan Digital    : ${m.kerangkaPembelajaran?.pemanfaatanDigital || '-'}

G. TUJUAN PEMBELAJARAN
${m.tujuanPembelajaran.map((tp, i) => `${i + 1}. ${tp}`).join('\n')}

H. PEMAHAMAN BERMAKNA
${m.pemahamanBermakna}

I. PERTANYAAN PEMANTIK
${m.pertanyaanPemantik.map((pp) => `- ${pp}`).join('\n')}

J. PENGALAMAN BELAJAR MENDALAM & KEGIATAN PEMBELAJARAN
Prinsip: ${prinsipList.join(' • ')}
- Memahami   : ${m.pengalamanBelajarMendalam?.memahami || '-'}
- Mengaplikasi: ${m.pengalamanBelajarMendalam?.mengaplikasi || '-'}
- Merefleksi : ${m.pengalamanBelajarMendalam?.merefleksi || '-'}

1. Pendahuluan (${m.kegiatanPembelajaran.pendahuluan.durasi})
${m.kegiatanPembelajaran.pendahuluan.deskripsi}

2. Kegiatan Inti (${m.kegiatanPembelajaran.inti.durasi})
${m.kegiatanPembelajaran.inti.deskripsi}

3. Penutup (${m.kegiatanPembelajaran.penutup.durasi})
${m.kegiatanPembelajaran.penutup.deskripsi}

K. ASESMEN PEMBELAJARAN
- Asesmen Awal (Diagnostik): ${m.asesmen.diagnostik}
- Asesmen Proses (Formatif): ${m.asesmen.formatif}
- Asesmen Akhir (Sumatif)  : ${m.asesmen.sumatif}
- Teknik                   : ${m.asesmen.teknik}
- Instrumen                : ${m.asesmen.instrumen}
- Rubrik                   : ${m.asesmen.rubrik}
- Kriteria Penilaian       : ${m.asesmen.kriteriaPenilaian}

L. DIFERENSIASI & INKLUSI PEMBELAJARAN
- Konten: ${m.diferensiasi.konten}
- Proses: ${m.diferensiasi.proses}
- Produk: ${m.diferensiasi.produk}

M. REMEDIAL
${m.remedial}

N. PENGAYAAN
${m.pengayaan}

O. REFLEKSI GURU
${m.refleksiGuru}

P. REFLEKSI PESERTA DIDIK
${m.refleksiPesertaDidik}

Q. LAMPIRAN
- LKPD              : ${m.lampiran.lkpd}
- Bahan Bacaan      : ${m.lampiran.bahanBacaan}
- Rubrik            : ${m.lampiran.rubrik}
- Instrumen Asesmen : ${m.lampiran.instrumenAsesmen}
- Daftar Pustaka    : ${m.lampiran.daftarPustaka}
`.trim();
}
