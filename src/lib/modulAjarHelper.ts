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

function formatSemesterDisplay(semester: string): string {
  const s = (semester || '').toLowerCase();
  if (s.includes('genap') || s.includes('ii')) return 'II (Genap)';
  return 'I (Ganjil)';
}

function getDefaultElemenByMapel(mataPelajaran: string): string {
  const norm = (mataPelajaran || '').toLowerCase();
  if (norm.includes('seni')) return 'Mengalami, Merefleksikan, Berpikir dan Bekerja Artistik, Menciptakan, Berdampak';
  if (norm.includes('matematika')) return 'Bilangan, Aljabar, Pengukuran, Geometri, Analisis Data dan Peluang';
  if (norm.includes('indonesia')) return 'Menyimak, Membaca dan Memirsa, Berbicara dan Mempresentasikan, Menulis';
  if (norm.includes('inggris')) return 'Menyimak-Berbicara, Membaca-Memirsa, Menulis-Mempresentasikan';
  if (norm.includes('ipa') || norm.includes('alam')) return 'Pemahaman IPA & Keterampilan Proses';
  if (norm.includes('ips') || norm.includes('sosial')) return 'Pemahaman Konsep & Keterampilan Proses';
  if (norm.includes('informatika')) return 'Berpikir Komputasional, Literasi Digital, Sistem Komputer & Analisis Data';
  if (norm.includes('pancasila') || norm.includes('ppkn')) return 'Pancasila, UUD NRI 1945, Bhinneka Tunggal Ika, NKRI';
  if (norm.includes('pjok') || norm.includes('jasmani')) return 'Terampil Bergerak, Belajar Melalui Gerak, Bergaya Hidup Aktif';
  if (norm.includes('arab')) return 'Menyimak, Berbicara, Membaca-Memirsa, Menulis-Mempresentasikan';
  if (norm.includes('tahfidz') || norm.includes('qur')) return "Al-Qur'an, Tajwid, Tilawah, dan Tahfidz";
  if (norm.includes('pai') || norm.includes('agama')) return "Al-Qur'an dan Hadis, Akidah, Akhlak, Fikih, Sejarah Peradaban Islam";
  if (norm.includes('prakarya')) return 'Observasi dan Eksplorasi, Desain/Perencanaan, Produksi, Refleksi dan Evaluasi';
  return `Pemahaman Konsep dan Keterampilan Proses ${mataPelajaran || 'Umum'}`;
}

function getDefaultDimensiDeskripsi(dimensi: string, materi: string): string {
  const d = dimensi.toLowerCase();
  if (d.includes('keimanan') || d.includes('ketakwaan')) {
    return `mensyukuri kebesaran dan ciptaan Allah SWT melalui proses mempelajari serta mengamalkan hikmah materi ${materi}.`;
  }
  if (d.includes('kewargaan')) {
    return `menunjukkan kepedulian terhadap lingkungan sekitar serta tanggung jawab sosial dalam penerapan ${materi}.`;
  }
  if (d.includes('penalaran') || d.includes('bernalar')) {
    return `mengamati, membandingkan, dan menganalisis konsep, informasi, serta pemecahan masalah pada materi ${materi}.`;
  }
  if (d.includes('kreativ') || d.includes('kreatif')) {
    return `menuangkan ide, gagasan, dan solusi orisinal secara produktif terkait materi ${materi}.`;
  }
  if (d.includes('kolaborasi') || d.includes('gotong')) {
    return `berdiskusi, berbagi peran, memberikan tanggapan konstruktif, dan mengapresiasi kontribusi teman dalam kelompok.`;
  }
  if (d.includes('kemandirian') || d.includes('mandiri')) {
    return `mempersiapkan alat/sumber belajar, mengikuti tahapan kerja, menyelesaikan tugas tepat waktu, dan bertanggung jawab atas hasilnya.`;
  }
  if (d.includes('kesehatan')) {
    return `menjaga kebiasaan belajar yang sehat, seimbang, aman, dan berkesadaran (mindful) selama proses pembelajaran.`;
  }
  if (d.includes('komunikasi')) {
    return `menjelaskan proses, ide, temuan, dan hasil karya materi ${materi} secara jelas baik lisan maupun tertulis.`;
  }
  return `menerapkan nilai ${dimensi} secara konsisten selama mempelajari dan mempraktikkan materi ${materi}.`;
}

const DEFAULT_HADITS_ILMU = {
  sumber: 'HR. Muslim',
  teksArab: 'وَمَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',
  terjemahan:
    'Barang siapa menempuh suatu jalan untuk mencari ilmu, maka Allah akan memudahkan baginya jalan menuju surga.',
};

const DEFAULT_AL_ASR = {
  sumber: "QS. Al-'Asr (103): 1–3",
  teksArab: 'وَالْعَصْرِ ۝١ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝٢ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ۝٣',
  terjemahan:
    'Demi masa. Sungguh, manusia berada dalam kerugian, kecuali orang-orang yang beriman dan mengerjakan kebajikan serta saling menasihati untuk kebenaran dan saling menasihati untuk kesabaran.',
};

const DEFAULT_AL_ALAQ = {
  sumber: "QS. Al-'Alaq (96): 1–5",
  teksArab: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ ۝١ خَلَقَ الْإِنسَانَ مِنْ عَلَقٍ ۝٢ اقْرَأْ وَرَبُّكَ الْأَكْرَمُ ۝٣ الَّذِي عَلَّمَ بِالْقَلَمِ ۝٤ عَلَّمَ الْإِنسَانَ مَا لَمْ يَعْلَمْ ۝٥',
  terjemahan:
    'Bacalah dengan (menyebut) nama Tuhanmu yang menciptakan. Dia telah menciptakan manusia dari segumpal darah. Bacalah, dan Tuhanmulah Yang Mahamulia. Yang mengajar (manusia) dengan pena. Dia mengajarkan manusia apa yang tidak diketahuinya.',
};

const BLANK_INKLUSI_ROWS = [
  { nama: '', jenisKebutuhanKhusus: '', karakteristikBelajar: '', akomodasi: '', pendamping: '' },
  { nama: '', jenisKebutuhanKhusus: '', karakteristikBelajar: '', akomodasi: '', pendamping: '' },
  { nama: '', jenisKebutuhanKhusus: '', karakteristikBelajar: '', akomodasi: '', pendamping: '' },
];

const BLANK_KKTP_INKLUSI_ROWS = [
  { namaKebutuhan: '', kktpDisesuaikan: '', targetSolo: '' },
  { namaKebutuhan: '', kktpDisesuaikan: '', targetSolo: '' },
  { namaKebutuhan: '', kktpDisesuaikan: '', targetSolo: '' },
];

const DEFAULT_PENYESUAIAN_ASESMEN_INKLUSI = [
  'Soal disederhanakan – kalimat lebih pendek dan langsung, tanpa mengurangi inti materi.',
  'Jumlah soal dikurangi – misalnya dari 10 soal menjadi 5 soal inti.',
  'Jawaban disampaikan secara lisan – bagi peserta didik dengan kesulitan menulis/membaca.',
  'Jawaban berupa gambar – menunjuk atau menempel gambar yang sesuai dengan pertanyaan.',
  'Penilaian praktik – menunjukkan pemahaman melalui tindakan langsung sesuai kemampuan peserta didik.',
  'Penilaian observasi – guru mencatat partisipasi dan respons selama kegiatan berlangsung.',
  'Tambahan waktu – diberikan 10–15 menit tambahan untuk menyelesaikan asesmen.',
];

function buildDefaultPengalamanPerPertemuan(
  mataPelajaran: string,
  materi: string,
  ayatRef: string,
  pertanyaanPemantik: string[]
): NonNullable<ModulAjarContent['pengalamanPerPertemuan']> {
  const pemantik1 = pertanyaanPemantik[0] || `Mengapa konsep ${materi} penting dalam kehidupan sehari-hari?`;
  const pemantik2 = pertanyaanPemantik[1] || `Bagaimana nilai ${ayatRef} menginspirasi cara kita menerapkan ${materi}?`;
  return [
    {
      labelPertemuan: 'Pertemuan 1 — Memahami & Eksplorasi Konsep',
      pendahuluan: [
        'Salam dan berdoa (dipimpin murid secara bergantian).',
        `Apersepsi dan motivasi: mengaitkan materi ${materi} dengan kebesaran ciptaan Allah SWT dan pengalaman sehari-hari peserta didik.`,
        'Presensi dan pemeriksaan kesiapan belajar peserta didik (termasuk akomodasi peserta didik inklusi).',
        `Menyampaikan pertanyaan pemantik: "${pemantik1}"`,
        'Guru menyampaikan tujuan pembelajaran dan alur kegiatan hari ini.',
      ],
      kegiatanAwalMemahami: [
        `Guru menayangkan pengantar visual/video singkat yang relevan dengan ${materi} pada mata pelajaran ${mataPelajaran}.`,
        `Guru dan murid melakukan tanya jawab lisan berdasarkan tayangan dan pengalaman awal murid.`,
        `Murid diberikan LKPD untuk mengidentifikasi konsep-konsep dasar ${materi}.`,
        `Guru menjelaskan konsep inti ${materi} menggunakan buku paket dan bahan ajar ${mataPelajaran}.`,
        `Guru mengaitkan materi dengan nilai Islami (${ayatRef}): bersungguh-sungguh dalam belajar, jujur, serta saling menghargai.`,
      ],
      proyekJudul: `Eksplorasi & Pemetaan Konsep "${materi}"`,
      pertanyaanMendasar: [
        `Guru menampilkan contoh nyata penerapan ${materi} melalui proyektor/LCD.`,
        `Murid mengamati unsur penting dan mencatat temuan utama pada LKPD.`,
        `Murid merangkum kembali pengertian serta prinsip dasar ${materi} dengan bahasanya sendiri.`,
      ],
      mendesainProyek: [
        'Murid dibagi menjadi kelompok kecil kolaboratif yang inklusif.',
        `Murid merancang peta konsep/skema sederhana tentang ${materi}.`,
        'Murid membagi peran anggota kelompok secara adil.',
      ],
      menyusunJadwal: [
        'Guru membimbing murid membagi waktu pengerjaan diskusi, penyusunan peta konsep, dan presentasi singkat.',
      ],
      memantauProyek: [
        'Guru berkeliling memantau diskusi dan memberikan pendampingan (scaffolding) sesuai kebutuhan murid.',
        'Murid berkonsultasi apabila mengalami kendala memahami konsep.',
      ],
      menilaiHasilProyek: [
        'Setiap kelompok menampilkan hasil peta konsep di depan kelas.',
        'Guru memberikan umpan balik penguatan konsep dan apresiasi.',
      ],
      penutupRefleksi: [
        `Refleksi Bersama (lisan/Padlet): "Bagian mana dari ${materi} yang paling mudah dan paling menantang untuk dipahami?"`,
      ],
      tindakLanjut: `Guru memberi penguatan konsep dan mengarahkan peserta didik menyiapkan bahan untuk praktik/proyek ${materi} pada pertemuan berikutnya.`,
    },
    {
      labelPertemuan: 'Pertemuan 2 — Mengaplikasi (Proyek Bermakna)',
      pendahuluan: [
        'Salam dan berdoa bersama dipimpin salah satu peserta didik.',
        `Apersepsi: mengulas singkat konsep inti ${materi} dari pertemuan sebelumnya.`,
        'Presensi peserta didik.',
        `Menyampaikan pertanyaan pemantik: "${pemantik2}"`,
        'Guru menyampaikan tujuan proyek kolaboratif yang akan diselesaikan.',
      ],
      kegiatanAwalMemahami: [
        `Guru memperlihatkan contoh produk/solusi terbaik terkait ${materi}.`,
        `Guru mendemonstrasikan langkah kerja dan kriteria penilaian proyek ${materi}.`,
        `Murid berdiskusi singkat menyelaraskan rencana kerja kelompok dengan nilai ${ayatRef}.`,
      ],
      proyekJudul: `Proyek Kontekstual "${materi}"`,
      pertanyaanMendasar: [
        `Murid mengkaji studi kasus nyata terkait ${materi} yang perlu diselesaikan bersama.`,
        'Murid menentukan produk akhir sesuai minat dan gaya belajar (diferensiasi produk).',
      ],
      mendesainProyek: [
        `Murid merancang tahapan penyelesaian proyek ${materi} secara sistematis.`,
        'Murid menyiapkan alat, bahan, dan referensi pendukung.',
        'Murid mulai mengerjakan produk/solusi secara kolaboratif.',
      ],
      menyusunJadwal: [
        'Guru membimbing murid menyusun lini masa penyelesaian draf, penyempurnaan, dan presentasi karya.',
      ],
      memantauProyek: [
        'Guru berkeliling melakukan observasi proses, penalaran kritis, dan kerja sama tim.',
        'Guru memberikan bimbingan tambahan kepada kelompok atau peserta didik inklusi yang memerlukan bantuan.',
      ],
      menilaiHasilProyek: [
        'Kelompok mempresentasikan hasil karya/solusi proyek kepada guru dan teman sebaya.',
        'Guru memberikan umpan balik konstruktif mengacu pada rubrik penilaian.',
        'Peserta didik saling memberikan apresiasi terhadap karya kelompok lain.',
      ],
      penutupRefleksi: [
        `Refleksi Bersama (lisan/Padlet): "Apa pelajaran paling bermakna yang kamu dapatkan saat mengerjakan proyek ${materi}?"`,
      ],
      tindakLanjut: `Guru mengingatkan peserta didik merapikan hasil karya dan bersiap untuk asesmen sumatif/evaluasi ${materi}.`,
    },
    {
      labelPertemuan: 'Pertemuan 3 — Evaluasi, Asesmen Sumatif & Refleksi',
      pendahuluan: [
        'Salam, doa bersama, dan pengkondisian kelas yang tenang dan fokus.',
        `Apersepsi: merangkum poin penting seluruh rangkaian pembelajaran ${materi}.`,
        'Presensi dan pemeriksaan kelengkapan belajar.',
        'Guru menyampaikan tata tertib pelaksanaan evaluasi/asesmen sumatif.',
      ],
      kegiatanAwalMemahami: [
        `Guru memberikan waktu 10–15 menit bagi murid untuk meninjau kembali catatan dan LKPD ${materi}.`,
        'Tanya jawab singkat meluruskan konsep yang masih diragukan peserta didik.',
      ],
      proyekJudul: `Evaluasi Akhir Bab "${materi}"`,
      pertanyaanMendasar: [
        `Guru menjelaskan indikator ketercapaian (KKTP) pada asesmen sumatif materi ${materi}.`,
      ],
      mendesainProyek: [
        'Guru membagikan lembar asesmen/soal terstruktur (serta versi teradaptasi bagi peserta didik inklusi).',
      ],
      menyusunJadwal: [
        'Murid mengerjakan soal pilihan ganda/uraian kontekstual atau unjuk kerja secara mandiri sesuai alokasi waktu.',
      ],
      memantauProyek: [
        'Guru mengawasi jalannya asesmen dengan tertib, jujur, dan memberikan tambahan waktu bila diperlukan peserta didik inklusi.',
      ],
      menilaiHasilProyek: [
        'Guru memeriksa dan menilai hasil asesmen berdasarkan pedoman penskoran dan rubrik.',
        'Guru memetakan peserta didik yang tuntas, perlu remedial, dan siap pengayaan.',
      ],
      penutupRefleksi: [
        `Refleksi Bersama: "Bagaimana perasaanmu setelah menuntaskan pembelajaran ${materi}?" dan "Bagian mana yang masih ingin kamu perdalam?"`,
      ],
      tindakLanjut: `Guru memberikan penguatan/remedial bagi murid yang belum mencapai KKTP dan tantangan pengayaan bagi murid yang telah melampaui KKTP.`,
    },
  ];
}

function buildDefaultTabelAsesmen(
  mataPelajaran: string,
  materi: string
): NonNullable<ModulAjarContent['tabelAsesmen']> {
  return [
    {
      jenisAsesmen: 'Asesmen Awal (Formative - awal)',
      teknik: 'Tanya jawab & kuis singkat',
      bentuk: 'Lisan & kuis pilihan ganda',
      contohInstrumen: `Pertanyaan pemantik seputar pengalaman awal peserta didik terhadap materi ${materi} pada mata pelajaran ${mataPelajaran}.`,
      rubrik: 'Jawaban dinilai dari kelancaran, ketepatan konsep awal & relevansi (skor 1–4).',
      pedomanPenskoran: 'Skor kuis + tanya jawab dikonversi ke skala 0–100 sebagai peta kesiapan belajar.',
    },
    {
      jenisAsesmen: 'Asesmen Formatif (Proses)',
      teknik: 'Observasi diskusi kelompok & LKPD',
      bentuk: 'Lembar Kerja Peserta Didik (LKPD) & ceklis observasi',
      contohInstrumen: `Diskusikan studi kasus kontekstual tentang ${materi}, lengkapi LKPD, dan presentasikan temuan kelompok.`,
      rubrik: '4 = Sangat aktif, kontribusi merata & jawaban tepat; 3 = Aktif & sebagian besar tepat; 2 = Kurang aktif; 1 = Perlu bimbingan.',
      pedomanPenskoran: 'Total skor per kelompok/individu dikonversi ke skala 0–100.',
    },
    {
      jenisAsesmen: 'Asesmen Sumatif (Akhir)',
      teknik: 'Tes tertulis & penilaian produk/proyek',
      bentuk: `Proyek / unjuk kerja "${materi}" + soal uraian kontekstual`,
      contohInstrumen: `Selesaikan tugas proyek/evaluasi akhir untuk menerapkan konsep ${materi} secara sistematis serta kaitkan dengan nilai Islami.`,
      rubrik: 'Rubrik per aspek (skor 1–4): Pemahaman Konsep, Ketepatan Penerapan, Kreativitas/Kualitas Hasil, Integrasi Nilai Islami, Presentasi & Kerja Sama.',
      pedomanPenskoran: 'Rentang nilai: 85–100 = Sangat Baik (A), 75–84 = Baik (B), 65–74 = Cukup (C), <65 = Perlu Bimbingan (D).',
    },
  ];
}

function buildDefaultRubrikSkorList(
  mataPelajaran: string,
  materi: string
): NonNullable<ModulAjarContent['rubrikSkorList']> {
  return [
    {
      aspek: `Pemahaman Konsep ${materi}`,
      skor4: `Menjelaskan seluruh konsep ${materi} dengan sangat tepat, runtut, dan mendalam.`,
      skor3: `Menjelaskan sebagian besar konsep ${materi} dengan tepat meski ada sedikit kekurangan.`,
      skor2: `Menjelaskan sebagian konsep dasar ${materi} namun masih kurang lengkap.`,
      skor1: `Belum mampu menjelaskan konsep dasar ${materi} tanpa bimbingan intensif.`,
    },
    {
      aspek: `Penerapan & Keterampilan ${mataPelajaran}`,
      skor4: `Menerapkan langkah kerja/teknik ${materi} secara sangat akurat, mandiri, dan efektif.`,
      skor3: `Menerapkan langkah kerja/teknik ${materi} dengan tepat dan sedikit arahan.`,
      skor2: `Menerapkan sebagian langkah namun masih terdapat kekeliruan yang perlu diperbaiki.`,
      skor1: `Belum dapat menerapkan langkah kerja dengan benar.`,
    },
    {
      aspek: 'Kreativitas & Kualitas Hasil',
      skor4: 'Karya/jawaban sangat orisinal, rapi, sistematis, dan melebihi ekspektasi.',
      skor3: 'Karya/jawaban baik, cukup kreatif, dan tersusun rapi.',
      skor2: 'Karya/jawaban cukup sederhana dan masih kurang rapi.',
      skor1: 'Karya/jawaban belum selesai atau kurang relevan.',
    },
    {
      aspek: 'Integrasi Nilai Islami & Sikap',
      skor4: 'Menunjukkan sikap jujur, amanah, syukur, dan mampu mengaitkan nilai Islami dengan sangat baik.',
      skor3: 'Menunjukkan sikap positif dan mengaitkan nilai Islami dengan cukup baik.',
      skor2: 'Sikap positif sudah terlihat namun kaitan nilai Islami masih minim.',
      skor1: 'Memerlukan pembinaan sikap tanggung jawab dan kesungguhan belajar.',
    },
    {
      aspek: 'Presentasi & Kerja Sama',
      skor4: 'Presentasi sangat jelas, komunikatif, dan seluruh anggota kelompok terlibat aktif.',
      skor3: 'Presentasi cukup jelas dan sebagian besar anggota kelompok terlibat aktif.',
      skor2: 'Presentasi kurang terstruktur atau hanya didominasi sebagian kecil anggota.',
      skor1: 'Presentasi tidak terstruktur dan kerja sama kelompok minim.',
    },
  ];
}

function buildDefaultRemedialPengayaan(
  materi: string,
  remedialText: string,
  pengayaanText: string
): NonNullable<ModulAjarContent['rencanaRemedialPengayaan']> {
  return [
    {
      komponen: 'Tujuan',
      remedial: `Membantu peserta didik yang belum mencapai KKTP dalam menguasai konsep dasar ${materi}.`,
      pengayaan: `Mengembangkan kemampuan peserta didik yang telah melampaui KKTP untuk mengeksplorasi ${materi} secara lebih mendalam.`,
    },
    {
      komponen: 'Kriteria Peserta',
      remedial: 'Peserta didik dengan nilai < KKTP (misalnya < 70).',
      pengayaan: 'Peserta didik dengan nilai ≥ 85.',
    },
    {
      komponen: 'Materi Fokus',
      remedial: `Pengulangan konsep inti dan keterampilan dasar ${materi} dengan bimbingan bertahap.`,
      pengayaan: `Studi kasus lanjutan dan proyek lintas disiplin terkait ${materi} pada konteks yang lebih kompleks.`,
    },
    {
      komponen: 'Metode/Strategi',
      remedial: remedialText || 'Scaffolding, pembelajaran ulang berpasangan (pair work), dan latihan terpandu dengan media visual.',
      pengayaan: pengayaanText || 'Project Based Learning lanjutan, eksplorasi mandiri, atau peran sebagai tutor sebaya.',
    },
    {
      komponen: 'Instrument',
      remedial: `LKPD Remedial ${materi} dengan panduan langkah bertahap.`,
      pengayaan: `LKPD Pengayaan ${materi} dengan tantangan studi kasus lebih kompleks.`,
    },
    {
      komponen: 'Waktu',
      remedial: '1–2 pertemuan tambahan setelah asesmen sumatif.',
      pengayaan: 'Dilaksanakan paralel/setelah asesmen sumatif sebagai tantangan tambahan.',
    },
    {
      komponen: 'Penilaian',
      remedial: 'Skor remedial minimal 70 jika mampu menyelesaikan soal/tugas dasar dengan benar.',
      pengayaan: 'Penilaian berbasis proyek/portofolio; skor pengayaan ≥ 85 dianggap tuntas.',
    },
  ];
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => toCleanString(item)).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/\n/)
      .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
      .filter(Boolean);
  }
  return [];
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
      'Kemandirian',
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

  const tujuanPembelajaran = toStringArray(obj.tujuanPembelajaran, [
    `Menjelaskan konsep esensial ${rawMateri} secara mendalam dan mengaitkannya dengan pesan ${ayatAlQuran.surahAyat}.`,
    `Menganalisis dan mengaplikasikan ${rawMateri} untuk menyelesaikan studi kasus nyata secara kolaboratif.`,
    `Merefleksikan kebermanfaatan ${rawMateri} dengan menunjukkan penalaran kritis, kreativitas, dan akhlak mulia.`,
  ]);

  const pertanyaanPemantik = toStringArray(obj.pertanyaanPemantik, [
    `Bagaimana peran ${rawMateri} dalam aktivitas kita sehari-hari, dan apa dampaknya jika tidak dipahami dengan baik?`,
    `Apa hikmah yang dapat kita ambil dari ${ayatAlQuran.surahAyat} untuk diterapkan saat mempelajari dan mempraktikkan ${rawMateri}?`,
  ]);

  const remedialText = toCleanString(
    obj.remedial,
    `Scaffolding, bimbingan kelompok kecil dengan media visual konkret, dan latihan terpandu untuk menguatkan konsep dasar ${rawMateri}.`
  );
  const pengayaanText = toCleanString(
    obj.pengayaan,
    `Project Based Learning lanjutan berupa eksplorasi studi kasus lintas disiplin terkait ${rawMateri} dan penugasan sebagai mentor sebaya.`
  );

  // --- Official Al Fakhir template fields ---
  const dataPesertaDidikInklusi =
    Array.isArray(obj.dataPesertaDidikInklusi) && obj.dataPesertaDidikInklusi.length > 0
      ? obj.dataPesertaDidikInklusi.map((r: any) => ({
          nama: toCleanString(r?.nama, ''),
          jenisKebutuhanKhusus: toCleanString(r?.jenisKebutuhanKhusus, ''),
          karakteristikBelajar: toCleanString(r?.karakteristikBelajar, ''),
          akomodasi: toCleanString(r?.akomodasi, ''),
          pendamping: toCleanString(r?.pendamping, ''),
        }))
      : BLANK_INKLUSI_ROWS.map((r) => ({ ...r }));

  const dimensiProfilDetail =
    Array.isArray(obj.dimensiProfilDetail) && obj.dimensiProfilDetail.length > 0
      ? obj.dimensiProfilDetail
          .map((item: any) => ({
            dimensi: toCleanString(item?.dimensi),
            deskripsi: toCleanString(item?.deskripsi),
          }))
          .filter((item) => item.dimensi && item.deskripsi)
      : dimensiProfilLulusan.map((dimensi) => ({
          dimensi,
          deskripsi: getDefaultDimensiDeskripsi(dimensi, rawMateri),
        }));

  const kktpRegular =
    Array.isArray(obj.kktpRegular) && obj.kktpRegular.length > 0
      ? obj.kktpRegular
          .map((item: any, idx: number) => ({
            nomor: Number(item?.nomor) || idx + 1,
            deskripsi: toCleanString(item?.deskripsi),
            levelSolo: toCleanString(item?.levelSolo, 'Multi Structural'),
          }))
          .filter((item) => item.deskripsi)
      : [
          {
            nomor: 1,
            deskripsi: `Mengidentifikasi pengertian, unsur dasar, dan konsep kunci dalam materi ${rawMateri}.`,
            levelSolo: 'Unistructural',
          },
          {
            nomor: 2,
            deskripsi: `Mengaplikasikan berbagai langkah, alat, atau teknik pada materi ${rawMateri} sesuai fungsinya.`,
            levelSolo: 'Multi Structural',
          },
          {
            nomor: 3,
            deskripsi: `Menganalisis dan mengekspresikan gagasan untuk menghasilkan karya/solusi kontekstual pada materi ${rawMateri}.`,
            levelSolo: 'Relasional',
          },
        ];

  const kktpInklusi =
    Array.isArray(obj.kktpInklusi) && obj.kktpInklusi.length > 0
      ? obj.kktpInklusi.map((r: any) => ({
          namaKebutuhan: toCleanString(r?.namaKebutuhan, ''),
          kktpDisesuaikan: toCleanString(r?.kktpDisesuaikan, ''),
          targetSolo: toCleanString(r?.targetSolo, ''),
        }))
      : BLANK_KKTP_INKLUSI_ROWS.map((r) => ({ ...r }));

  const defaultIntegrasiList = (() => {
    const items: Array<{ sumber: string; teksArab: string; terjemahan: string }> = [
      {
        sumber: ayatAlQuran.surahAyat,
        teksArab: ayatAlQuran.teksArab,
        terjemahan: ayatAlQuran.terjemahan,
      },
    ];
    const used = new Set([ayatAlQuran.surahAyat.toLowerCase()]);
    if (!used.has(DEFAULT_AL_ASR.sumber.toLowerCase()) && !ayatAlQuran.surahAyat.includes('103')) {
      items.push({ ...DEFAULT_AL_ASR });
    }
    if (!used.has(DEFAULT_AL_ALAQ.sumber.toLowerCase()) && !ayatAlQuran.surahAyat.includes('96')) {
      items.push({ ...DEFAULT_AL_ALAQ });
    }
    items.push({ ...DEFAULT_HADITS_ILMU });
    return items.slice(0, 4);
  })();

  const integrasiIslamiList =
    Array.isArray(obj.integrasiIslamiList) && obj.integrasiIslamiList.length > 0
      ? obj.integrasiIslamiList
          .map((item: any) => ({
            sumber: toCleanString(item?.sumber),
            teksArab: toCleanString(item?.teksArab),
            terjemahan: toCleanString(item?.terjemahan),
          }))
          .filter((item) => item.sumber && (item.teksArab || item.terjemahan))
      : defaultIntegrasiList;

  const pengalamanPerPertemuan =
    Array.isArray(obj.pengalamanPerPertemuan) && obj.pengalamanPerPertemuan.length > 0
      ? obj.pengalamanPerPertemuan
          .map((p: any, idx: number) => ({
            labelPertemuan: toCleanString(p?.labelPertemuan, `Pertemuan ${idx + 1}`),
            pendahuluan: toStringList(p?.pendahuluan),
            kegiatanAwalMemahami: toStringList(p?.kegiatanAwalMemahami),
            proyekJudul: toCleanString(p?.proyekJudul),
            pertanyaanMendasar: toStringList(p?.pertanyaanMendasar),
            mendesainProyek: toStringList(p?.mendesainProyek),
            menyusunJadwal: toStringList(p?.menyusunJadwal),
            memantauProyek: toStringList(p?.memantauProyek),
            menilaiHasilProyek: toStringList(p?.menilaiHasilProyek),
            penutupRefleksi: toStringList(p?.penutupRefleksi),
            tindakLanjut: toCleanString(p?.tindakLanjut),
          }))
          .filter((p) => p.labelPertemuan)
      : buildDefaultPengalamanPerPertemuan(mataPelajaran, rawMateri, ayatAlQuran.surahAyat, pertanyaanPemantik);

  const tabelAsesmen =
    Array.isArray(obj.tabelAsesmen) && obj.tabelAsesmen.length > 0
      ? obj.tabelAsesmen
          .map((row: any) => ({
            jenisAsesmen: toCleanString(row?.jenisAsesmen),
            teknik: toCleanString(row?.teknik),
            bentuk: toCleanString(row?.bentuk),
            contohInstrumen: toCleanString(row?.contohInstrumen),
            rubrik: toCleanString(row?.rubrik),
            pedomanPenskoran: toCleanString(row?.pedomanPenskoran),
          }))
          .filter((row) => row.jenisAsesmen)
      : buildDefaultTabelAsesmen(mataPelajaran, rawMateri);

  const rubrikSkorList =
    Array.isArray(obj.rubrikSkorList) && obj.rubrikSkorList.length > 0
      ? obj.rubrikSkorList
          .map((row: any) => ({
            aspek: toCleanString(row?.aspek),
            skor4: toCleanString(row?.skor4),
            skor3: toCleanString(row?.skor3),
            skor2: toCleanString(row?.skor2),
            skor1: toCleanString(row?.skor1),
          }))
          .filter((row) => row.aspek)
      : buildDefaultRubrikSkorList(mataPelajaran, rawMateri);

  const rencanaRemedialPengayaan =
    Array.isArray(obj.rencanaRemedialPengayaan) && obj.rencanaRemedialPengayaan.length > 0
      ? obj.rencanaRemedialPengayaan
          .map((row: any) => ({
            komponen: toCleanString(row?.komponen),
            remedial: toCleanString(row?.remedial),
            pengayaan: toCleanString(row?.pengayaan),
          }))
          .filter((row) => row.komponen)
      : buildDefaultRemedialPengayaan(rawMateri, remedialText, pengayaanText);

  const penyesuaianAsesmenInklusi = toStringArray(
    obj.penyesuaianAsesmenInklusi,
    DEFAULT_PENYESUAIAN_ASESMEN_INKLUSI
  );

  const refleksiGuruList = toStringArray(obj.refleksiGuruList, [
    `Apakah peserta didik mampu memahami konsep inti ${rawMateri} dengan baik?`,
    `Apakah peserta didik mampu menerapkan konsep/teknik ${rawMateri} secara tepat dalam kegiatan belajar?`,
    `Apakah integrasi nilai Islami (${ayatAlQuran.surahAyat}) berhasil dihayati oleh peserta didik?`,
    `Sejauh mana diferensiasi dan akomodasi membantu peserta didik inklusi berpartisipasi aktif?`,
    'Bagian materi atau kegiatan apa yang masih perlu diperbaiki dan diperkuat pada pembelajaran berikutnya?',
  ]);

  const refleksiSiswaRegulerList = toStringArray(obj.refleksiSiswaRegulerList, [
    `Saya memahami pengertian dan konsep utama materi ${rawMateri}.`,
    `Saya dapat menerapkan langkah/teknik yang dipelajari pada materi ${rawMateri}.`,
    `Saya dapat berdiskusi dan bekerja sama dengan baik bersama teman kelompok.`,
    `Saya dapat memetik hikmah Islami dari pembelajaran ${rawMateri} untuk kehidupan sehari-hari.`,
    `Saya merasa lebih percaya diri dan termotivasi mempelajari ${mataPelajaran}.`,
  ]);

  const refleksiSiswaInklusi = toCleanString(
    obj.refleksiSiswaInklusi,
    'Peserta didik menyampaikan perasaan dan satu hal yang paling disukai hari ini melalui lisan, menunjuk kartu emosi/gambar, atau pendampingan Guru Pendamping Khusus.'
  );

  const kemitraanPembelajaran = toCleanString(
    obj.kemitraanPembelajaran || rawKerangka.kemitraanPembelajaran,
    'Guru Pendidikan Agama Islam, guru mata pelajaran serumpun, dan orang tua dalam pendampingan refleksi belajar di rumah.'
  );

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
      `Peserta didik kelas ${kelas} berada pada tahap perkembangan remaja yang mulai mampu mengembangkan kemampuan berpikir kritis, kreatif, mandiri, dan menghubungkan pembelajaran dengan pengalaman sehari-hari. Dalam pembelajaran ${mataPelajaran}, peserta didik memiliki pengalaman awal beragam sehingga pembelajaran dirancang agar mereka tidak hanya memahami konsep ${rawMateri}, tetapi juga mampu mengaplikasikan, mempresentasikan, serta merefleksikan proses dan hasil belajar.`
    ),
    dimensiProfilLulusan,
    profilPelajarPancasila,
    capaianPembelajaran: toCleanString(
      obj.capaianPembelajaran,
      `Peserta didik mampu memahami konsep esensial, menganalisis permasalahan nyata, serta mengaplikasikan materi ${rawMateri} dalam mata pelajaran ${mataPelajaran} secara kritis, kreatif, dan bertanggung jawab.`
    ),
    lintasDisiplinIlmu: toCleanString(
      obj.lintasDisiplinIlmu,
      `Bahasa Indonesia melalui kegiatan mendeskripsikan konsep, menjelaskan gagasan, dan mempresentasikan hasil; Pendidikan Agama Islam melalui tadabbur ${ayatAlQuran.surahAyat} serta pengamalan akhlak mulia; serta mata pelajaran serumpun terkait penerapan ${rawMateri} dalam kehidupan sehari-hari.`
    ),
    kerangkaPembelajaran: {
      praktikPedagogis: toCleanString(
        rawKerangka.praktikPedagogis,
        'Project Based Learning (PJBL) terintegrasi Pembelajaran Mendalam (Memahami, Mengaplikasi, Merefleksi)'
      ),
      kemitraanPembelajaran,
      lingkunganPembelajaran: toCleanString(
        rawKerangka.lingkunganPembelajaran,
        'Ruang kelas, laboratorium/area praktik, dan lingkungan sekolah yang aman, inklusif, serta kolaboratif.'
      ),
      pemanfaatanDigital: toCleanString(
        rawKerangka.pemanfaatanDigital,
        'LCD proyektor, presentasi/desain interaktif (Canva/Quizizz/Padlet), Google Classroom, Al-Qur\'an digital, dan tablet/laptop.'
      ),
    },
    saranaPrasarana: toStringArray(obj.saranaPrasarana, [
      'Laptop/Chromebook',
      'Koneksi Internet',
      'Proyektor LCD',
      "Al-Qur'an / Aplikasi Qur'an Digital",
      'LKPD Pembelajaran Mendalam',
    ]),
    targetPesertaDidik: normalizeTargetPesertaDidik(obj.targetPesertaDidik),
    modelPembelajaran: toCleanString(obj.modelPembelajaran, 'Project Based Learning (PJBL)'),
    tujuanPembelajaran,
    pemahamanBermakna: toCleanString(
      obj.pemahamanBermakna,
      `Penguasaan materi ${rawMateri} membekali peserta didik untuk berpikir sistematis, memecahkan masalah nyata secara bijak, serta mengamalkan nilai ${ayatAlQuran.surahAyat} demi kemaslahatan bersama.`
    ),
    pertanyaanPemantik,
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
        `Bermakna & Menggembirakan: Peserta didik berkolaborasi dalam kelompok inklusif untuk mempraktikkan/merancang proyek nyata berbasis ${rawMateri} dan menyajikan karyanya.`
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
          `1. Salam, doa bersama, dan pengkondisian suasana kelas yang nyaman serta berkesadaran.\n2. Apersepsi kontekstual & tadabbur ${ayatAlQuran.surahAyat}.\n3. Presensi, pertanyaan pemantik, dan penyampaian tujuan pembelajaran.`
        ),
      },
      inti: {
        durasi: toCleanString(rawInti.durasi, '50 Menit'),
        deskripsi: toCleanString(
          rawInti.deskripsi ?? (typeof rawKegiatan.inti === 'string' ? rawKegiatan.inti : ''),
          `A. Memahami: Peserta didik mengeksplorasi konsep esensial ${rawMateri}.\nB. Mengaplikasi (PJBL): Peserta didik merancang dan menyelesaikan proyek kolaboratif.\nC. Merefleksi: Presentasi, umpan balik konstruktif, dan evaluasi pengalaman belajar.`
        ),
      },
      penutup: {
        durasi: toCleanString(rawPenutup.durasi, '15 Menit'),
        deskripsi: toCleanString(
          rawPenutup.deskripsi ?? (typeof rawKegiatan.penutup === 'string' ? rawKegiatan.penutup : ''),
          `1. Refleksi bersama terkait materi ${rawMateri}.\n2. Tindak lanjut (remedial/pengayaan) dan doa penutup.`
        ),
      },
    },
    asesmen: {
      diagnostik: toCleanString(
        rawAsesmen.diagnostik,
        `Asesmen Awal: Tanya jawab dan kuis singkat mengenai pengetahuan awal ${rawMateri}.`
      ),
      formatif: toCleanString(
        rawAsesmen.formatif,
        'Asesmen Proses: Observasi diskusi kelompok, keaktifan kolaborasi, dan penilaian LKPD.'
      ),
      sumatif: toCleanString(
        rawAsesmen.sumatif,
        `Asesmen Akhir: Penilaian produk/proyek dan evaluasi tertulis kontekstual materi ${rawMateri}.`
      ),
      teknik: toCleanString(rawAsesmen.teknik, 'Tanya jawab, Observasi diskusi kelompok, Tes tertulis & Proyek'),
      instrumen: toCleanString(rawAsesmen.instrumen, 'Kuis awal, LKPD, Proyek/Unjuk Kerja, dan Rubrik Skor 1–4'),
      rubrik: toCleanString(
        rawAsesmen.rubrik,
        'Skor 4 (Sangat Baik), Skor 3 (Baik), Skor 2 (Cukup), Skor 1 (Kurang).'
      ),
      kriteriaPenilaian: toCleanString(
        rawAsesmen.kriteriaPenilaian,
        'Rentang nilai: 85–100 = A, 75–84 = B, 65–74 = C, <65 = D (tuntas minimal mencapai KKTP).'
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
    remedial: remedialText,
    pengayaan: pengayaanText,
    refleksiGuru: refleksiGuruList.map((q, i) => `${i + 1}. ${q}`).join('\n'),
    refleksiPesertaDidik: refleksiSiswaRegulerList.map((q, i) => `${i + 1}. ${q}`).join('\n'),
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
        'Rubrik Nilai Asesmen (Skor 1–4) dan daftar penyesuaian asesmen untuk peserta didik inklusi.'
      ),
      instrumenAsesmen: toCleanString(
        rawLampiran.instrumenAsesmen,
        `Soal studi kasus HOTS dan tugas proyek kolaboratif tentang ${rawMateri}.`
      ),
      daftarPustaka: toCleanString(
        rawLampiran.daftarPustaka,
        `Buku Panduan Guru & Siswa ${mataPelajaran} Kemendikdasmen, Panduan Pembelajaran Mendalam Kemendikdasmen 2025, serta Al-Qur'an dan Terjemahannya Kemenag RI.`
      ),
    },
    // --- Official Al Fakhir template fields ---
    dataPesertaDidikInklusi,
    materiDetail: toCleanString(
      obj.materiDetail,
      `${rawMateri} (Pengenalan konsep dasar, eksplorasi terapan, proyek kolaboratif, serta evaluasi dan refleksi).`
    ),
    dimensiProfilDetail,
    elemenCp: toCleanString(obj.elemenCp, getDefaultElemenByMapel(mataPelajaran)),
    tujuanPembelajaranInklusi: toCleanString(
      obj.tujuanPembelajaranInklusi,
      `Tujuan pembelajaran bagi peserta didik inklusi disesuaikan dengan karakteristik dan akomodasi masing-masing sebagaimana telah didata pada bagian Murid, tanpa mengurangi esensi capaian pembelajaran ${mataPelajaran}. Rincian target dan level SOLO yang disesuaikan dijabarkan pada KKTP Terdiferensiasi berikut.`
    ),
    kktpRegular,
    kktpInklusi,
    kemitraanPembelajaran,
    integrasiIslamiList,
    pengalamanPerPertemuan,
    tabelAsesmen,
    rubrikSkorList,
    rencanaRemedialPengayaan,
    penyesuaianAsesmenInklusi,
    refleksiGuruList,
    refleksiSiswaRegulerList,
    refleksiSiswaInklusi,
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
  const semesterDisp = formatSemesterDisplay(m.informasiUmum.semester);
  const dimensiList =
    m.dimensiProfilDetail && m.dimensiProfilDetail.length > 0
      ? m.dimensiProfilDetail
      : (m.dimensiProfilLulusan || m.profilPelajarPancasila || []).map((d) => ({
          dimensi: d,
          deskripsi: getDefaultDimensiDeskripsi(d, m.informasiUmum.materi),
        }));
  const integrasi =
    m.integrasiIslamiList && m.integrasiIslamiList.length > 0
      ? m.integrasiIslamiList
      : [
          {
            sumber: m.ayatAlQuran?.surahAyat || '',
            teksArab: m.ayatAlQuran?.teksArab || '',
            terjemahan: m.ayatAlQuran?.terjemahan || '',
          },
        ];
  const meetings = m.pengalamanPerPertemuan || [];
  const kktpReg = m.kktpRegular || [];
  const tabelAsesmen = m.tabelAsesmen || [];
  const rubrikList = m.rubrikSkorList || [];
  const remedialList = m.rencanaRemedialPengayaan || [];
  const penyesuaian = m.penyesuaianAsesmenInklusi || DEFAULT_PENYESUAIAN_ASESMEN_INKLUSI;
  const refGuru = m.refleksiGuruList || [];
  const refSiswa = m.refleksiSiswaRegulerList || [];

  const letters = 'abcdefghij';

  return `
MODUL AJAR
${m.informasiUmum.namaSekolah.toUpperCase()}
TAHUN AJARAN ${m.informasiUmum.tahunAjaran.replace('/', ' / ')}

A. IDENTITAS
- Nama Penyusun   : ${m.informasiUmum.namaPenyusun}
- Nama Sekolah    : ${m.informasiUmum.namaSekolah}
- Mata Pelajaran  : ${m.informasiUmum.mataPelajaran}
- Fase/Kelas      : ${m.informasiUmum.fase}/${m.informasiUmum.kelas}
- Semester        : ${semesterDisp}
- Materi Pokok    : ${m.informasiUmum.materi}
- Alokasi Waktu   : ${m.informasiUmum.alokasiWaktu}
- Tahun Pelajaran : ${m.informasiUmum.tahunAjaran.replace('/', '-')}

B. IDENTIFIKASI
1. Murid
${m.kompetensiAwal}
(Termasuk tabel Data Peserta Didik Inklusi untuk akomodasi pembelajaran berdiferensiasi.)

2. Materi
Materi: ${m.materiDetail || m.informasiUmum.materi}

3. Dimensi Profil Lulusan
${dimensiList.map((d, i) => `${letters[i] || '-'}. ${d.dimensi}: ${d.deskripsi}`).join('\n')}

C. DESAIN PEMBELAJARAN
1. Capaian Pembelajaran:
   a. Elemen: ${m.elemenCp || getDefaultElemenByMapel(m.informasiUmum.mataPelajaran)}
      ${m.capaianPembelajaran || '-'}
   b. Lintas Disiplin Ilmu: ${m.lintasDisiplinIlmu || '-'}
   c. Tujuan Pembelajaran: ${m.tujuanPembelajaran.join('; ')}
      Terdiferensiasi (Peserta Didik Inklusi): ${m.tujuanPembelajaranInklusi || '-'}
   d. KKTP:
      Regular:
${kktpReg.map((k, i) => `      ${i + 1}) ${k.deskripsi} (${k.levelSolo})`).join('\n')}
e. Topik Pembelajaran: ${m.informasiUmum.materi}
f. Praktik Pedagogis: ${m.kerangkaPembelajaran?.praktikPedagogis || m.modelPembelajaran}
   Kemitraan Pembelajaran: ${m.kemitraanPembelajaran || m.kerangkaPembelajaran?.kemitraanPembelajaran || '-'}
g. Lingkungan Pembelajaran: ${m.kerangkaPembelajaran?.lingkunganPembelajaran || '-'}
h. Pemanfaatan Digital: ${m.kerangkaPembelajaran?.pemanfaatanDigital || '-'}
i. Integrasi Nilai Islami dalam Pembelajaran:
${integrasi.map((it) => `   ${it.sumber}\n   ${it.teksArab}\n   Artinya (ringkas): ${it.terjemahan}`).join('\n\n')}

D. PENGALAMAN BELAJAR
${meetings
  .map((p) => {
    const parts: string[] = [
      `[${p.labelPertemuan}]`,
      `1. Pendahuluan:\n${p.pendahuluan.map((s, i) => `   ${i + 1}. ${s}`).join('\n')}`,
      `2. Kegiatan Awal — Memahami:\n${p.kegiatanAwalMemahami.map((s, i) => `   ${i + 1}. ${s}`).join('\n')}`,
      `3. Kegiatan Inti — Mengaplikasi (bermakna):`,
    ];
    if (p.proyekJudul) parts.push(`   Proyek: "${p.proyekJudul}"`);
    if (p.pertanyaanMendasar?.length) parts.push(`   Pertanyaan Mendasar:\n${p.pertanyaanMendasar.map((s, i) => `   ${i + 1}. ${s}`).join('\n')}`);
    if (p.mendesainProyek?.length) parts.push(`   Mendesain Proyek:\n${p.mendesainProyek.map((s, i) => `   ${i + 1}. ${s}`).join('\n')}`);
    if (p.menyusunJadwal?.length) parts.push(`   Menyusun Jadwal:\n${p.menyusunJadwal.map((s, i) => `   ${i + 1}. ${s}`).join('\n')}`);
    if (p.memantauProyek?.length) parts.push(`   Memantau Kemajuan Proyek:\n${p.memantauProyek.map((s, i) => `   ${i + 1}. ${s}`).join('\n')}`);
    if (p.menilaiHasilProyek?.length) parts.push(`   Menilai Hasil Proyek:\n${p.menilaiHasilProyek.map((s, i) => `   ${i + 1}. ${s}`).join('\n')}`);
    parts.push(`4. Penutup — Merefleksi:\n${(p.penutupRefleksi || []).map((s) => `   - ${s}`).join('\n')}`);
    if (p.tindakLanjut) parts.push(`   Tindak Lanjut: ${p.tindakLanjut}`);
    return parts.join('\n');
  })
  .join('\n\n')}

E. ASESMEN
1. Tabel Jenis Asesmen:
${tabelAsesmen.map((r) => `- ${r.jenisAsesmen} | Teknik: ${r.teknik} | Bentuk: ${r.bentuk} | Contoh: ${r.contohInstrumen} | Skor: ${r.pedomanPenskoran}`).join('\n')}

2. Rubrik Nilai Asesmen:
${rubrikList.map((r) => `- ${r.aspek} | 4: ${r.skor4} | 3: ${r.skor3} | 2: ${r.skor2} | 1: ${r.skor1}`).join('\n')}

3. Rencana Remedial dan Pengayaan:
${remedialList.map((r) => `- ${r.komponen} => Remedial: ${r.remedial} | Pengayaan: ${r.pengayaan}`).join('\n')}

4. Penyesuaian Asesmen untuk Peserta Didik Inklusi:
${penyesuaian.map((s, i) => `${letters[i] || '-'}. ${s}`).join('\n')}

F. REFLEKSI
Refleksi Guru:
${refGuru.map((q, i) => `${i + 1}. ${q}`).join('\n')}

Refleksi Peserta Didik – Reguler:
${refSiswa.map((q, i) => `${i + 1}. ${q}`).join('\n')}

Refleksi Peserta Didik – Inklusi:
${m.refleksiSiswaInklusi || '-'}
`.trim();
}

export interface OfficialModulAjarHtmlOptions {
  logoUrl?: string;
  schoolName?: string;
  city?: string;
  dateLabel?: string;
  principalName?: string;
  principalNip?: string;
  teacherName?: string;
  teacherNip?: string;
  isWord?: boolean;
}

export function buildOfficialModulAjarHtml(
  m: ModulAjarContent,
  opts: OfficialModulAjarHtmlOptions = {}
): string {
  const schoolName = (opts.schoolName || m.informasiUmum.namaSekolah || 'SMP Islam Modern Al Fakhir').trim();
  const tahunLabel = (m.informasiUmum.tahunAjaran || '2026/2027').replace(/\s*\/\s*/, ' / ');
  const tahunPelajaranDash = (m.informasiUmum.tahunAjaran || '2026/2027').replace(/\s*\/\s*/, '-');
  const semesterDisplay = formatSemesterDisplay(m.informasiUmum.semester);
  const teacherName = opts.teacherName || m.informasiUmum.namaPenyusun || 'Guru Mata Pelajaran';
  const principalName = opts.principalName || 'Deni Rahmat, S.Sos.I';
  const city = opts.city || 'Sawangan';
  const dateLabel = opts.dateLabel || new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
  const logoHtml = opts.logoUrl
    ? `<img src="${escapeHtml(opts.logoUrl)}" alt="Logo" style="height: 62px; width: auto; object-fit: contain;" />`
    : '';

  const inklusiRows = (m.dataPesertaDidikInklusi && m.dataPesertaDidikInklusi.length > 0
    ? m.dataPesertaDidikInklusi
    : BLANK_INKLUSI_ROWS
  );
  const dimensiDetail = (m.dimensiProfilDetail && m.dimensiProfilDetail.length > 0
    ? m.dimensiProfilDetail
    : (m.dimensiProfilLulusan || []).map((d) => ({
        dimensi: d,
        deskripsi: getDefaultDimensiDeskripsi(d, m.informasiUmum.materi),
      }))
  );
  const kktpReg = m.kktpRegular || [];
  const kktpInklusi = (m.kktpInklusi && m.kktpInklusi.length > 0
    ? m.kktpInklusi
    : BLANK_KKTP_INKLUSI_ROWS
  );
  const integrasiList = (m.integrasiIslamiList && m.integrasiIslamiList.length > 0
    ? m.integrasiIslamiList
    : [
        {
          sumber: m.ayatAlQuran?.surahAyat || '',
          teksArab: m.ayatAlQuran?.teksArab || '',
          terjemahan: m.ayatAlQuran?.terjemahan || '',
        },
      ]
  );
  const meetings = m.pengalamanPerPertemuan || [];
  const tabelAsesmen = m.tabelAsesmen || [];
  const rubrikList = m.rubrikSkorList || [];
  const remedialList = m.rencanaRemedialPengayaan || [];
  const penyesuaianList = m.penyesuaianAsesmenInklusi || DEFAULT_PENYESUAIAN_ASESMEN_INKLUSI;
  const refGuru = m.refleksiGuruList || [];
  const refSiswa = m.refleksiSiswaRegulerList || [];
  const letters = 'abcdefghijklm';

  const borderStyle = '1px solid #000000';
  const greenBannerStyle =
    'background-color: #70AD47; color: #000000; font-weight: bold; font-size: 10pt; padding: 3.5px 8px; border: 1px solid #000000; text-transform: uppercase; margin-top: 10px; page-break-after: avoid; break-after: avoid;';
  const yellowCellStyle =
    'background-color: #FFFF00; font-weight: bold; width: 32%; border: 1px solid #000000; padding: 3px 7px; font-size: 9pt; line-height: 1.3;';
  const valCellStyle =
    'background-color: #FFFFFF; width: 68%; border: 1px solid #000000; padding: 3px 7px; font-size: 9pt; line-height: 1.3;';
  const blueHeaderStyle =
    'background-color: #B4C6E7; font-weight: bold; text-align: center; border: 1px solid #000000; padding: 3px 5px; font-size: 8.3pt; color: #000000; line-height: 1.25;';
  const bodyCellStyle =
    'border: 1px solid #000000; padding: 3px 5px; font-size: 8.3pt; vertical-align: top; color: #000000; line-height: 1.3;';
  const sectionBodyStyle =
    'padding: 6px 2px 4px 2px; font-size: 9pt; line-height: 1.35; color: #000000;';
  const headingKeepStyle = 'page-break-after: avoid; break-after: avoid;';

  const renderList = (
    items: string[] | undefined,
    optsList: { ordered?: boolean; indentPt?: number; fontPt?: number; marker?: (i: number) => string } = {}
  ) => {
    if (!items || items.length === 0) return '';
    const ordered = optsList.ordered !== false;
    const indentPt = optsList.indentPt ?? 12;
    const fontPt = optsList.fontPt ?? 8.9;
    const markerFn = optsList.marker || ((i: number) => (ordered ? `${i + 1}.` : '&bull;'));
    const hasIndent = indentPt > 0;
    const indentPx = Math.round(indentPt * 1.33);
    const colgroup = hasIndent
      ? `<colgroup><col style="width: ${indentPt}pt;" /><col style="width: 18pt;" /><col /></colgroup>`
      : `<colgroup><col style="width: 18pt;" /><col /></colgroup>`;
    return `<table border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; border: none; table-layout: fixed; margin: 1pt 0 3pt 0; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">${colgroup}${items
      .map(
        (s, i) =>
          `<tr style="page-break-inside: avoid; break-inside: avoid;">` +
          (hasIndent
            ? `<td width="${indentPx}" style="width: ${indentPt}pt; border: none; padding: 0; font-size: ${fontPt}pt;">&nbsp;</td>`
            : '') +
          `<td width="24" style="width: 18pt; border: none; padding: 0.75pt 3pt 0.75pt 0; vertical-align: top; text-align: left; font-size: ${fontPt}pt; line-height: 1.33; white-space: nowrap;">${markerFn(i)}</td>` +
          `<td style="border: none; padding: 0.75pt 0; vertical-align: top; font-size: ${fontPt}pt; line-height: 1.33; text-align: justify;">${escapeHtml(s)}</td>` +
          `</tr>`
      )
      .join('')}</table>`;
  };

  const renderRawList = <T,>(
    items: T[],
    optsList: { indentPt?: number; fontPt?: number; marker: (i: number) => string; renderItem: (item: T, i: number) => string }
  ) => {
    if (!items || items.length === 0) return '';
    const indentPt = optsList.indentPt ?? 12;
    const fontPt = optsList.fontPt ?? 9;
    const hasIndent = indentPt > 0;
    const indentPx = Math.round(indentPt * 1.33);
    const colgroup = hasIndent
      ? `<colgroup><col style="width: ${indentPt}pt;" /><col style="width: 18pt;" /><col /></colgroup>`
      : `<colgroup><col style="width: 18pt;" /><col /></colgroup>`;
    return `<table border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; border: none; table-layout: fixed; margin: 1pt 0 4pt 0; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">${colgroup}${items
      .map(
        (item, i) =>
          `<tr style="page-break-inside: avoid; break-inside: avoid;">` +
          (hasIndent
            ? `<td width="${indentPx}" style="width: ${indentPt}pt; border: none; padding: 0; font-size: ${fontPt}pt;">&nbsp;</td>`
            : '') +
          `<td width="24" style="width: 18pt; border: none; padding: 0.75pt 3pt 0.75pt 0; vertical-align: top; text-align: left; font-size: ${fontPt}pt; line-height: 1.33; white-space: nowrap;">${optsList.marker(i)}</td>` +
          `<td style="border: none; padding: 0.75pt 0; vertical-align: top; font-size: ${fontPt}pt; line-height: 1.33; text-align: justify;">${optsList.renderItem(item, i)}</td>` +
          `</tr>`
      )
      .join('')}</table>`;
  };

  return `
    <!-- KOP RESMI MODUL AJAR -->
    <table style="width: 100%; border-collapse: collapse; border: none; margin-bottom: 4px;">
      <tr>
        <td style="width: 20%; border: none; vertical-align: middle; text-align: left; padding: 0 8px 4px 0;">
          ${logoHtml}
        </td>
        <td style="width: 65%; border: none; vertical-align: middle; text-align: center; padding: 0 0 4px 0;">
          <div style="font-size: 12.5pt; font-weight: bold; color: #000; margin-bottom: 1px;">MODUL AJAR</div>
          <div style="font-size: 12pt; font-weight: bold; color: #000; margin-bottom: 1px;">${escapeHtml(schoolName.toUpperCase())}</div>
          <div style="font-size: 10.5pt; font-weight: bold; color: #000;">TAHUN AJARAN ${escapeHtml(tahunLabel)}</div>
        </td>
        <td style="width: 15%; border: none;"></td>
      </tr>
    </table>
    <div style="border-bottom: 2.5px solid #000000; margin-bottom: 8px;"></div>

    <!-- A. IDENTITAS -->
    <table style="width: 100%; border-collapse: collapse; border: ${borderStyle}; margin-bottom: 0;">
      <tr>
        <td colspan="2" style="${greenBannerStyle} border: ${borderStyle};">A. IDENTITAS</td>
      </tr>
      <tr>
        <td style="${yellowCellStyle}">Nama Penyusun</td>
        <td style="${valCellStyle}">${escapeHtml(teacherName)}</td>
      </tr>
      <tr>
        <td style="${yellowCellStyle}">Nama Sekolah</td>
        <td style="${valCellStyle}">${escapeHtml(schoolName)}</td>
      </tr>
      <tr>
        <td style="${yellowCellStyle}">Mata Pelajaran</td>
        <td style="${valCellStyle}">${escapeHtml(m.informasiUmum.mataPelajaran)}</td>
      </tr>
      <tr>
        <td style="${yellowCellStyle}">Fase/Kelas</td>
        <td style="${valCellStyle}">${escapeHtml(m.informasiUmum.fase)}/${escapeHtml(m.informasiUmum.kelas)}</td>
      </tr>
      <tr>
        <td style="${yellowCellStyle}">Semester</td>
        <td style="${valCellStyle}">${escapeHtml(semesterDisplay)}</td>
      </tr>
      <tr>
        <td style="${yellowCellStyle}">Materi Pokok</td>
        <td style="${valCellStyle}">${escapeHtml(m.informasiUmum.materi)}</td>
      </tr>
      <tr>
        <td style="${yellowCellStyle}">Alokasi Waktu</td>
        <td style="${valCellStyle}">${escapeHtml(m.informasiUmum.alokasiWaktu)}</td>
      </tr>
      <tr>
        <td style="${yellowCellStyle}">Tahun Pelajaran</td>
        <td style="${valCellStyle}">${escapeHtml(tahunPelajaranDash)}</td>
      </tr>
    </table>

    <!-- B. IDENTIFIKASI -->
    <div>
      <div style="${greenBannerStyle}">B. IDENTIFIKASI</div>
      <div style="${sectionBodyStyle}">
        <div style="font-weight: bold; margin-bottom: 2px; ${headingKeepStyle}">1. Murid</div>
        <p style="margin: 0 0 6px 12px; text-align: justify;">${escapeHtml(m.kompetensiAwal).replace(/\n/g, '<br/>')}</p>

        <div style="font-weight: bold; font-style: italic; margin: 6px 0 2px 12px; ${headingKeepStyle}">Data Peserta Didik Inklusi</div>
        <p style="margin: 0 0 4px 12px; text-align: justify;">Berikut data rinci peserta didik berkebutuhan khusus di kelas ${escapeHtml(m.informasiUmum.kelas)} beserta bentuk akomodasi pembelajaran (<i>differentiated instruction</i>) yang diterapkan pada modul ini, mengacu pada prinsip pendidikan inklusif.</p>

        <table style="width: 98%; margin: 3px auto 8px auto; border-collapse: collapse; border: ${borderStyle};">
          <thead style="display: table-header-group;">
            <tr>
              <th style="${blueHeaderStyle} width: 5%;">No</th>
              <th style="${blueHeaderStyle} width: 19%;">Nama</th>
              <th style="${blueHeaderStyle} width: 18%;">Jenis Kebutuhan Khusus</th>
              <th style="${blueHeaderStyle} width: 20%;">Karakteristik Belajar</th>
              <th style="${blueHeaderStyle} width: 23%;">Akomodasi / Modifikasi Pembelajaran</th>
              <th style="${blueHeaderStyle} width: 15%;">Pendamping</th>
            </tr>
          </thead>
          <tbody>
            ${inklusiRows
              .map(
                (row, idx) => `
              <tr style="page-break-inside: avoid; break-inside: avoid;">
                <td style="${bodyCellStyle} text-align: center; height: 20px;">${idx + 1}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.nama || '')}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.jenisKebutuhanKhusus || '')}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.karakteristikBelajar || '')}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.akomodasi || '')}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.pendamping || '')}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>

        <div style="font-weight: bold; margin: 6px 0 2px 0; ${headingKeepStyle}">2. Materi</div>
        <p style="margin: 0 0 6px 12px; text-align: justify;"><b>Materi:</b> ${escapeHtml(m.materiDetail || m.informasiUmum.materi)}</p>

        <div style="font-weight: bold; margin: 6px 0 2px 0; ${headingKeepStyle}">3. Dimensi Profil Lulusan</div>
        <div style="margin: 0 0 2px 12px; ${headingKeepStyle}">Delapan Dimensi Profil Lulusan</div>
        <table border="0" cellspacing="0" cellpadding="0" style="width: 100%; margin: 1pt 0 2pt 0; border-collapse: collapse; border: none; table-layout: fixed; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">
          <colgroup><col style="width: 12pt;" /><col style="width: 18pt;" /><col /></colgroup>
          ${dimensiDetail
            .map(
              (item, idx) => `
            <tr style="page-break-inside: avoid; break-inside: avoid;">
              <td width="16" style="width: 12pt; border: none; padding: 0; font-size: 9pt;">&nbsp;</td>
              <td width="24" style="width: 18pt; border: none; padding: 0.75pt 3pt 0.75pt 0; vertical-align: top; text-align: left; font-size: 9pt; line-height: 1.32; white-space: nowrap;">${letters[idx] || '-'}.</td>
              <td style="border: none; padding: 0.75pt 0; vertical-align: top; font-size: 9pt; line-height: 1.32; text-align: justify;"><b>${escapeHtml(item.dimensi)}:</b> ${escapeHtml(item.deskripsi)}</td>
            </tr>`
            )
            .join('')}
        </table>
      </div>
    </div>

    <!-- C. DESAIN PEMBELAJARAN -->
    <div>
      <div style="${greenBannerStyle}">C. DESAIN PEMBELAJARAN</div>
      <div style="${sectionBodyStyle}">
        <div style="font-weight: bold; margin-bottom: 2px; ${headingKeepStyle}">1. Capaian Pembelajaran:</div>
        <div style="margin-left: 14px;">
          <p style="margin: 1px 0 4px 0; text-align: justify;"><b>a. Elemen: ${escapeHtml(m.elemenCp || getDefaultElemenByMapel(m.informasiUmum.mataPelajaran))}</b><br/>${escapeHtml(m.capaianPembelajaran || '-').replace(/\n/g, '<br/>')}</p>
          <p style="margin: 3px 0; text-align: justify;"><b>b. Lintas Disiplin Ilmu:</b> ${escapeHtml(m.lintasDisiplinIlmu || '-').replace(/\n/g, '<br/>')}</p>
          <p style="margin: 3px 0; text-align: justify;"><b>c. Tujuan Pembelajaran:</b> ${escapeHtml((m.tujuanPembelajaran || []).join('; '))}</p>

          <div style="margin: 4px 0 4px 12px;">
            <div style="font-weight: bold; font-style: italic; margin-bottom: 1px; ${headingKeepStyle}">Terdiferensiasi (Peserta Didik Inklusi)</div>
            <p style="margin: 0; text-align: justify;">${escapeHtml(m.tujuanPembelajaranInklusi || '-')}</p>
          </div>

          <div style="margin: 4px 0 2px 0; ${headingKeepStyle}"><b>d. KKTP:</b></div>
          <div style="margin-left: 12px;">
            <div style="font-weight: bold; margin-bottom: 1px; ${headingKeepStyle}">Regular :</div>
            ${renderRawList(kktpReg, {
              indentPt: 0,
              fontPt: 9,
              marker: (i) => `${i + 1})`,
              renderItem: (item) => `${escapeHtml(item.deskripsi)} (<b>${escapeHtml(item.levelSolo)}</b>)`,
            })}

            <div style="font-weight: bold; font-style: italic; margin: 4px 0 2px 0; ${headingKeepStyle}">Terdiferensiasi (Peserta Didik Inklusi)</div>
            <table style="width: 100%; border-collapse: collapse; border: ${borderStyle}; margin-bottom: 3px;">
              <thead style="display: table-header-group;">
                <tr>
                  <th style="${blueHeaderStyle} width: 32%;">Nama / Kebutuhan Khusus</th>
                  <th style="${blueHeaderStyle} width: 46%;">KKTP yang Disesuaikan</th>
                  <th style="${blueHeaderStyle} width: 22%;">Target Level SOLO</th>
                </tr>
              </thead>
              <tbody>
                ${kktpInklusi
                  .map(
                    (r) => `
                  <tr style="page-break-inside: avoid; break-inside: avoid;">
                    <td style="${bodyCellStyle} height: 20px;">${escapeHtml(r.namaKebutuhan || '')}</td>
                    <td style="${bodyCellStyle}">${escapeHtml(r.kktpDisesuaikan || '')}</td>
                    <td style="${bodyCellStyle}">${escapeHtml(r.targetSolo || '')}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
            <p style="margin: 1px 0 5px 0; font-style: italic; font-size: 8.3pt;">Catatan: KKTP terdiferensiasi bersifat individual dan dapat disesuaikan kembali oleh guru berdasarkan perkembangan peserta didik serta rekomendasi Guru Pendamping.</p>
          </div>

          <p style="margin: 2px 0;"><b>e. Topik Pembelajaran :</b> ${escapeHtml(m.informasiUmum.materi)}</p>
          <p style="margin: 2px 0;"><b>f. Praktik Pedagogis :</b> ${escapeHtml(m.kerangkaPembelajaran?.praktikPedagogis || m.modelPembelajaran)}</p>
          <p style="margin: 1px 0 2px 14px;"><i>Kemitraan Pembelajaran:</i> ${escapeHtml(m.kemitraanPembelajaran || m.kerangkaPembelajaran?.kemitraanPembelajaran || '-')}</p>
          <p style="margin: 2px 0;"><b>g. Lingkungan Pembelajaran :</b> ${escapeHtml(m.kerangkaPembelajaran?.lingkunganPembelajaran || '-')}</p>
          <p style="margin: 2px 0;"><b>h. Pemanfaatan Digital :</b> ${escapeHtml(m.kerangkaPembelajaran?.pemanfaatanDigital || '-')}</p>
          <div style="margin: 4px 0 2px 0; ${headingKeepStyle}"><b>i. Integrasi Nilai Islami dalam Pembelajaran</b></div>
          <div style="margin-left: 12px;">
            ${integrasiList
              .map(
                (it) => `
              <div style="margin-bottom: 6px; page-break-inside: avoid; break-inside: avoid;">
                <div style="font-weight: bold; font-style: italic; font-size: 8.8pt; margin-bottom: 1px;">${escapeHtml(it.sumber)}</div>
                <div dir="rtl" style="font-family: 'Traditional Arabic', 'Amiri', 'Times New Roman', serif; font-size: 13.5pt; line-height: 1.75; text-align: right; color: #000; margin-bottom: 2px;">${escapeHtml(it.teksArab)}</div>
                <div style="font-size: 8.8pt; text-align: justify; line-height: 1.32;">Artinya (ringkas): ${escapeHtml(it.terjemahan)}</div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>

    <!-- D. PENGALAMAN BELAJAR -->
    <div>
      <div style="${greenBannerStyle}">D. PENGALAMAN BELAJAR</div>
      ${meetings
        .map(
          (p, idx) => `
        <div style="${sectionBodyStyle} ${idx > 0 ? 'margin-top: 6px; padding-top: 8px;' : ''}">
          <div style="font-weight: bold; margin: 0 0 3pt 0; text-decoration: underline; ${headingKeepStyle}">${escapeHtml(p.labelPertemuan)}</div>

          <div style="font-weight: bold; margin: 2pt 0 1pt 0; ${headingKeepStyle}">1. Pendahuluan</div>
          ${renderList(p.pendahuluan, { ordered: true, indentPt: 12 })}

          <div style="font-weight: bold; margin: 4pt 0 1pt 0; ${headingKeepStyle}">2. Kegiatan Awal</div>
          <div style="font-weight: bold; font-style: italic; margin: 0 0 1pt 12pt; ${headingKeepStyle}">Memahami</div>
          ${renderList(p.kegiatanAwalMemahami, { ordered: true, indentPt: 12 })}

          <div style="font-weight: bold; margin: 4pt 0 1pt 0; ${headingKeepStyle}">3. Kegiatan Inti</div>
          <div style="font-weight: bold; font-style: italic; margin: 0 0 1pt 12pt; ${headingKeepStyle}">Mengaplikasi (bermakna)</div>
          ${p.proyekJudul ? `<div style="margin: 1pt 0 1pt 12pt; ${headingKeepStyle}"><b>Proyek:</b> &ldquo;${escapeHtml(p.proyekJudul)}&rdquo;</div>` : ''}
          ${p.pertanyaanMendasar?.length ? `<div style="font-weight: bold; font-style: italic; margin: 2pt 0 1pt 12pt; ${headingKeepStyle}">Pertanyaan Mendasar (Proyek apa yang akan dibuat)</div>${renderList(p.pertanyaanMendasar, { ordered: true, indentPt: 12 })}` : ''}
          ${p.mendesainProyek?.length ? `<div style="font-weight: bold; font-style: italic; margin: 2pt 0 1pt 12pt; ${headingKeepStyle}">Mendesain Proyek</div>${renderList(p.mendesainProyek, { ordered: true, indentPt: 12 })}` : ''}
          ${p.menyusunJadwal?.length ? `<div style="font-weight: bold; font-style: italic; margin: 2pt 0 1pt 12pt; ${headingKeepStyle}">Menyusun Jadwal</div>${renderList(p.menyusunJadwal, { ordered: true, indentPt: 12 })}` : ''}
          ${p.memantauProyek?.length ? `<div style="font-weight: bold; font-style: italic; margin: 2pt 0 1pt 12pt; ${headingKeepStyle}">Memantau Kemajuan Proyek</div>${renderList(p.memantauProyek, { ordered: true, indentPt: 12 })}` : ''}
          ${p.menilaiHasilProyek?.length ? `<div style="font-weight: bold; font-style: italic; margin: 2pt 0 1pt 12pt; ${headingKeepStyle}">Menilai Hasil Proyek</div>${renderList(p.menilaiHasilProyek, { ordered: true, indentPt: 12 })}` : ''}

          <div style="font-weight: bold; margin: 4pt 0 1pt 0; ${headingKeepStyle}">4. Penutup</div>
          <div style="font-weight: bold; font-style: italic; margin: 0 0 1pt 12pt; ${headingKeepStyle}">Merefleksi — Evaluasi Pengalaman Belajar</div>
          ${renderList(p.penutupRefleksi, { ordered: true, indentPt: 12 })}
          ${p.tindakLanjut ? `<p style="margin: 1pt 0 0 12pt; text-align: justify;"><b>Tindak Lanjut:</b> ${escapeHtml(p.tindakLanjut)}</p>` : ''}
        </div>`
        )
        .join('')}
    </div>

    <!-- E. ASESMEN -->
    <div>
      <div style="${greenBannerStyle}">E. ASESMEN</div>
      <div style="${sectionBodyStyle}">
        <table style="width: 100%; border-collapse: collapse; border: ${borderStyle}; margin-bottom: 8px;">
          <thead style="display: table-header-group;">
            <tr>
              <th style="${blueHeaderStyle} width: 14%;">Jenis Asesmen</th>
              <th style="${blueHeaderStyle} width: 12%;">Teknik</th>
              <th style="${blueHeaderStyle} width: 13%;">Bentuk</th>
              <th style="${blueHeaderStyle} width: 22%;">Contoh Instrumen</th>
              <th style="${blueHeaderStyle} width: 22%;">Rubrik</th>
              <th style="${blueHeaderStyle} width: 17%;">Pedoman Penskoran</th>
            </tr>
          </thead>
          <tbody>
            ${tabelAsesmen
              .map(
                (row) => `
              <tr style="page-break-inside: avoid; break-inside: avoid;">
                <td style="${bodyCellStyle} font-weight: bold;">${escapeHtml(row.jenisAsesmen)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.teknik)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.bentuk)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.contohInstrumen)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.rubrik)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.pedomanPenskoran)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>

        <div style="font-weight: bold; text-transform: uppercase; margin: 8px 0 3px 0; font-size: 9.2pt; ${headingKeepStyle}">RUBRIK NILAI ASESMEN</div>
        <table style="width: 100%; border-collapse: collapse; border: ${borderStyle}; margin-bottom: 8px;">
          <thead style="display: table-header-group;">
            <tr>
              <th style="${blueHeaderStyle} width: 20%;">Aspek yang Dinilai</th>
              <th style="${blueHeaderStyle} width: 20%;">Skor 4 (Sangat Baik)</th>
              <th style="${blueHeaderStyle} width: 20%;">Skor 3 (Baik)</th>
              <th style="${blueHeaderStyle} width: 20%;">Skor 2 (Cukup)</th>
              <th style="${blueHeaderStyle} width: 20%;">Skor 1 (Kurang)</th>
            </tr>
          </thead>
          <tbody>
            ${rubrikList
              .map(
                (row) => `
              <tr style="page-break-inside: avoid; break-inside: avoid;">
                <td style="${bodyCellStyle} font-weight: bold;">${escapeHtml(row.aspek)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.skor4)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.skor3)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.skor2)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.skor1)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>

        <div style="font-weight: bold; margin: 8px 0 3px 0; font-size: 9.2pt; ${headingKeepStyle}">Rencana Remedial dan Pengayaan</div>
        <table style="width: 100%; border-collapse: collapse; border: ${borderStyle}; margin-bottom: 8px;">
          <thead style="display: table-header-group;">
            <tr>
              <th style="${blueHeaderStyle} width: 18%;">Komponen</th>
              <th style="${blueHeaderStyle} width: 41%;">Remedial</th>
              <th style="${blueHeaderStyle} width: 41%;">Pengayaan</th>
            </tr>
          </thead>
          <tbody>
            ${remedialList
              .map(
                (row) => `
              <tr style="page-break-inside: avoid; break-inside: avoid;">
                <td style="${bodyCellStyle} font-weight: bold;">${escapeHtml(row.komponen)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.remedial)}</td>
                <td style="${bodyCellStyle}">${escapeHtml(row.pengayaan)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>

        <div style="font-weight: bold; margin: 6px 0 3px 0; font-size: 9.2pt; ${headingKeepStyle}">Penyesuaian Asesmen untuk Peserta Didik Inklusi</div>
        <table border="0" cellspacing="0" cellpadding="0" style="width: 100%; margin: 0 0 2pt 0; border-collapse: collapse; border: none; table-layout: fixed; mso-table-lspace: 0pt; mso-table-rspace: 0pt;">
          <colgroup><col style="width: 8pt;" /><col style="width: 16pt;" /><col /></colgroup>
          ${penyesuaianList
            .map(
              (item, idx) => `
            <tr style="page-break-inside: avoid; break-inside: avoid;">
              <td width="11" style="width: 8pt; border: none; padding: 0; font-size: 8.8pt;">&nbsp;</td>
              <td width="21" style="width: 16pt; border: none; padding: 0.75pt 3pt 0.75pt 0; vertical-align: top; text-align: left; font-size: 8.8pt; line-height: 1.32; white-space: nowrap;">${letters[idx] || '-'}.</td>
              <td style="border: none; padding: 0.75pt 0; vertical-align: top; font-size: 8.8pt; line-height: 1.32; text-align: justify;">${escapeHtml(item)}</td>
            </tr>`
            )
            .join('')}
        </table>
        <p style="margin: 2pt 0 0 24pt; font-style: italic; font-size: 8.5pt;">Penggunaan media visual – kartu bergambar atau simbol untuk membantu memahami soal.</p>
      </div>
    </div>

    <!-- F. REFLEKSI -->
    <div>
      <div style="${greenBannerStyle}">F. Refleksi</div>
      <div style="${sectionBodyStyle}">
        <div style="font-weight: bold; margin: 0 0 1pt 0; ${headingKeepStyle}">Refleksi Guru</div>
        ${renderList(refGuru, { ordered: true, indentPt: 12 })}

        <div style="font-weight: bold; margin: 6pt 0 1pt 0; ${headingKeepStyle}">Refleksi Peserta Didik – Reguler</div>
        ${renderList(refSiswa, { ordered: true, indentPt: 12 })}

        <div style="font-weight: bold; margin: 6px 0 2px 0; ${headingKeepStyle}">Refleksi Peserta Didik – Inklusi</div>
        <div style="height: 28px;"></div>

        <!-- SIGNATURE BLOCK -->
        <table border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; border: none; margin-top: 18px; page-break-inside: avoid; break-inside: avoid;">
          <tr>
            <td style="width: 50%; border: none; padding: 0 10px; vertical-align: top; font-size: 9.2pt;">
              <div>&nbsp;</div>
              <div>Mengetahui,</div>
              <div style="font-weight: bold;">Kepala Sekolah</div>
              <div style="height: 52px;"></div>
              <div style="font-weight: bold; text-decoration: underline;">${escapeHtml(principalName)}</div>
            </td>
            <td style="width: 50%; border: none; padding: 0 10px; vertical-align: top; font-size: 9.2pt;">
              <div>${escapeHtml(city)}, ${escapeHtml(dateLabel)}</div>
              <div>&nbsp;</div>
              <div style="font-weight: bold;">Guru Mata Pelajaran</div>
              <div style="height: 52px;"></div>
              <div style="font-weight: bold; text-decoration: underline;">${escapeHtml(teacherName)}</div>
            </td>
          </tr>
        </table>
      </div>
    </div>
  `;
}
