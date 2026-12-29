export interface RombelKelas {
  id: string;
  namaRombel: string;
  tingkatKelas: string; // e.g. "Kelas 10", "Kelas 11", "Kelas 12", "Kelas 7", etc.
  jurusanPeminatan?: string; // e.g. "MIPA", "IPS", "Bahasa", "Umum (Kurikulum Merdeka)"
  waliKelasNama: string;
  ruangan: string;
  kurikulum: 'Kurikulum Merdeka' | 'Kurikulum 2013' | 'KTSP';
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  ketuaKelasNama?: string;
  kapasitas: number;
  catatan?: string;
}

export type Role = 'admin' | 'guru' | 'siswa' | 'staf' | 'kepsek' | 'petugas_absensi' | 'guru_bk' | 'guru_quran';
export type SubTab = 'siswa' | 'guru' | 'staf' | 'rombel' | 'mapel' | 'ekskul';
export type AbsensiSubTab = 'scan_barcode' | 'harian_siswa' | 'absensi_guru' | 'rekap_absensi' | 'redaksi' | 'perizinan' | 'jurnal_guru';
export type CbtSubTab = 'bank_soal' | 'kisi_kisi' | 'jadwal_kartu' | 'denah_ruang' | 'daftar_peserta' | 'daftar_pengawas' | 'berita_acara' | 'ai_generator' | 'simulasi_ujian' | 'monitoring_ujian' | 'koreksi_soal' | 'input_nilai' | 'rekap_nilai' | 'analisis_nilai' | 'hasil_ujian' | 'pengaturan_cbt';
export type KeuanganSubTab = 'pembayaran' | 'pengaturan_biaya' | 'rekap' | 'redaksi' | 'gaji';
export type AdministrasiSubTab = 'modul_ajar' | 'cp' | 'atp' | 'kktp' | 'prota' | 'prosem' | 'jadwal' | 'kalender' | 'jurnal_guru' | 'database_engine';
export type PengaturanSubTab = 'identitas' | 'logo' | 'tampilan' | 'fonnte' | 'jadwal' | 'keamanan' | 'database_sheets' | 'sistem';
export type RaporSubTab = 'cetak_rapor' | 'rapor_bilingual' | 'rapor_tahfidz' | 'tujuan_pembelajaran' | 'data_kokurikuler' | 'input_nilai' | 'nilai_ekskul' | 'leger_nilai' | 'pengolahan_semester' | 'pengaturan_rapor';
export type PerpustakaanSubTab = 'katalog' | 'sirkulasi' | 'anggota' | 'statistik';
export type ArsipSubTab = 'daftar_arsip' | 'surat_masuk_keluar' | 'kategori_rak' | 'statistik';
export type MonitoringTabSubTab = 'perangkat' | 'aplikasi' | 'pelanggaran' | 'konfigurasi';
export type BukuTamuSubTab = 'daftar_tamu' | 'formulir_checkin' | 'kunjungan_aktif' | 'statistik';

export interface TarifBiaya {
  id: string;
  namaBiaya: string;
  tipe: TipeKeuangan;
  tingkatKelas: string;
  nominal: number;
  periode: 'Bulanan' | 'Sekali Bayar (Uang Masuk / UKT)' | 'Per Semester';
  keterangan?: string;
  status: 'Aktif' | 'Nonaktif';
  ekskulId?: string;
}

export interface Siswa {
  id: string;
  nisn: string;
  nis: string;
  nik?: string;
  nama: string;
  kelas: string;
  tingkatKelas?: string;
  rombel?: string;
  jenisKelamin: 'L' | 'P';
  tempatLahir: string;
  tanggalLahir: string;
  agama?: string;
  alamat: string;
  alamatLengkap?: string;
  rtRw?: string;
  rt?: string;
  rw?: string;
  kelurahan?: string;
  kecamatan?: string;
  kota?: string;
  provinsi?: string;
  kodePos?: string;
  namaWali: string;
  teleponWali: string;
  status: 'Aktif' | 'Alumni' | 'Pindah';
  fotoUrl?: string;
  kodeBarcode?: string; // e.g. SIS-0081234561
  golonganDarah?: string;
  email?: string;
  username?: string;
  password?: string;
  asalSekolah?: string;
  anakKe?: number;
  jumlahSaudara?: number;
  beratBadan?: number;
  tinggiBadan?: number;
  namaAyah?: string;
  nikAyah?: string;
  tempatLahirAyah?: string;
  tanggalLahirAyah?: string;
  pendidikanAyah?: string;
  pekerjaanAyah?: string;
  penghasilanAyah?: string;
  teleponAyah?: string;

  namaIbu?: string;
  nikIbu?: string;
  tempatLahirIbu?: string;
  tanggalLahirIbu?: string;
  pendidikanIbu?: string;
  pekerjaanIbu?: string;
  penghasilanIbu?: string;
  teleponIbu?: string;

  tempatLahirOrtu?: string;
  tanggalLahirOrtu?: string;
  pendidikanOrtu?: string;
  pekerjaanOrtu?: string;
  nikOrtu?: string;

  statusKeluarga?: string;
  diterimaDiKelas?: string;
  diterimaTanggal?: string;
  pekerjaanWali?: string;
  alamatWali?: string;
  teleponRumah?: string;
}

export interface Guru {
  id: string;
  nip: string;
  nuptk?: string;
  nik?: string;
  nama: string;
  gelarDepan?: string;
  gelarBelakang?: string;
  mataPelajaran: string;
  jabatan: string;
  email: string;
  username?: string;
  password?: string;
  telepon: string;
  jenisKelamin?: 'L' | 'P';
  tempatLahir?: string;
  tanggalLahir?: string;
  agama?: string;
  alamatLengkap?: string;
  pendidikanTerakhir?: string;
  sertifikasiGuru?: boolean;
  status: 'GTY' | 'GTT' | 'PNS';
  fotoUrl?: string;
  kodeBarcode?: string; // e.g. GUR-198501152010011002
}

export interface Staf {
  id: string;
  nik: string;
  nip?: string;
  nama: string;
  bagian: string; // TUK, Perpus, Keuangan, Kebersihan, IT
  email: string;
  username?: string;
  password?: string;
  telepon: string;
  jenisKelamin?: 'L' | 'P';
  tempatLahir?: string;
  tanggalLahir?: string;
  agama?: string;
  alamatLengkap?: string;
  pendidikanTerakhir?: string;
  status: 'Tetap' | 'Kontrak';
  fotoUrl?: string;
  kodeBarcode?: string; // e.g. STF-3201123456780001
}

export interface ScheduleSlot {
  id: string;
  hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | string;
  jamMulai: string; // e.g. "07:30"
  jamSelesai: string; // e.g. "09:00"
  kelasTarget: string; // e.g. "X-IPA-1"
  ruangan?: string; // e.g. "Ruang R.101"
}

export interface MataPelajaranItem {
  id: string;
  kodeMapel: string; // e.g. "MP-MAT-01"
  namaMapel: string; // e.g. "Matematika Tingkat Lanjut"
  kategori:
    | 'Wajib Umum'
    | 'Peminatan MIPA'
    | 'Peminatan IPS'
    | 'Peminatan'
    | 'Muatan Lokal'
    | 'Informatika & Teknologi'
    | 'Pilihan'
    | 'Vokasional'
    | string;
  tingkatKelas: string; // e.g. "Kelas 7", "Kelas 8", "Kelas 9", "Semua Tingkat"
  guruPengampuNama: string; // e.g. "Drs. Hendra Kusuma, M.Pd."
  nipGuru?: string;
  alokasiJamPerMinggu: number; // e.g. 4 (JP/Minggu)
  kkm: number; // e.g. 75
  kurikulum: 'Kurikulum Merdeka' | 'Kurikulum 2013' | 'KTSP 2006' | string;
  jadwalMengajar: ScheduleSlot[];
  catatan?: string;
}

export interface EkstrakurikulerItem {
  id: string;
  kodeEkskul: string; // e.g. "EKS-PRA-01"
  namaEkskul: string; // e.g. "Pramuka"
  kategori: 'Olahraga' | 'Seni & Budaya' | 'Keagamaan' | 'Sains & Teknologi' | 'Kepanduan & Bela Negara' | 'Bahasa & Komunikasi';
  pembinaNama: string; // e.g. "Drs. H. Bambang Sutrisno"
  nipPembina?: string;
  kontakPembina?: string;
  hariLatihan: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Minggu';
  jamMulai: string; // e.g. "15:00"
  jamSelesai: string; // e.g. "16:30"
  tempat: string; // e.g. "Lapangan Utama"
  tingkatTarget: string; // e.g. "Semua Tingkat", "Kelas 7", "Kelas 8", "Kelas 9"
  kuotaMaksimal: number;
  anggotaSiswaIds: string[];
  status: 'Aktif' | 'Nonaktif';
  biayaIuran: number;
  deskripsi?: string;
}

export type StatusAbsensi = 'Hadir' | 'Sakit' | 'Izin' | 'Alpha';

export interface AbsensiSiswaHarian {
  id: string;
  siswaId: string;
  tanggal: string; // YYYY-MM-DD
  status: StatusAbsensi | 'Terlambat';
  keterangan?: string;
  jamScan?: string;
  jamMasuk?: string;
  jamPulang?: string;
  tipeScan?: 'Masuk' | 'Pulang';
  metodeScan?: 'Manual' | 'Barcode / QR';
  lokasiScan?: string;
  statusIzin?: 'Disetujui' | 'Pending' | 'Ditolak';
  disetujuiOleh?: string;
  tanggalPersetujuan?: string;
  alasanPenolakan?: string;
  buktiUrl?: string;
  kategoriIzin?: 'Sakit' | 'Izin Pribadi' | 'Cuti' | 'Dispensasi Lomba' | 'Lainnya' | string;
  sampaiTanggal?: string;
}

export interface AbsensiSiswaKelas {
  id: string;
  kelas: string;
  mataPelajaran: string;
  guruNama: string;
  tanggal: string;
  jamKe: string; // e.g., "1-2" or "3-4"
  materi: string;
  kehadiranMap: Record<string, StatusAbsensi>; // siswaId -> status
  catatan?: string;
  tujuanPembelajaran?: string;
  metodePembelajaran?: string;
  mediaPembelajaran?: string;
  refleksi?: string;
  tindakLanjut?: string;
}

export interface AbsensiGuru {
  id: string;
  guruId: string;
  guruNama: string;
  tanggal: string;
  jamMasuk?: string;
  jamKeluar?: string;
  status: 'Hadir' | 'Izin' | 'Sakit' | 'Dinas Outer';
  keteranganIzin?: string;
  statusIzin: 'Disetujui' | 'Pending' | 'Ditolak';
  disetujuiOleh?: string;
  tanggalPersetujuan?: string;
  alasanPenolakan?: string;
  buktiUrl?: string;
  kategoriIzin?: 'Sakit' | 'Cuti Tahunan' | 'Cuti Melahirkan' | 'Dinas Luar' | 'Izin Keperluan Mendesak' | 'Lainnya' | string;
  sampaiTanggal?: string;
  lokasiIn?: string;
  lokasiOut?: string;
  metodeIn?: 'Manual' | 'Barcode / QR';
  metodeOut?: 'Manual' | 'Barcode / QR';
  koordinatGps?: string;
}

export type TipeSoal = 'pg' | 'multiple_choice' | 'isian' | 'esai';

export interface OpsiSoal {
  id: string;
  teks: string;
}

export interface SoalCBT {
  id: string;
  tipe: TipeSoal;
  pertanyaan: string;
  opsi?: OpsiSoal[]; // Untuk PG & Multiple Choice
  kunciJawaban: string | string[]; // Single string untuk PG/Isian, array untuk Multiple Choice / Esai keyword
  pembahasan?: string;
  bobot: number;
  imageUrl?: string;
  videoUrl?: string;
}

export interface BankSoal {
  id: string;
  judul: string;
  kode: string;
  mataPelajaran: string;
  mapel?: string;
  kelas: string;
  durasiMenit: number;
  jumlahSoal: number;
  daftarSoal: SoalCBT[];
  dibuatOleh: string;
  tanggalDibuat: string;
}

export interface JadwalUjianItem {
  id: string;
  ujianId: string;
  judulUjian: string;
  mataPelajaran: string;
  tingkatKelas?: string;
  rombel?: string;
  kelasTarget: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
  ruang: string;
  pengawas: string;
  status: 'Aktif' | 'Selesai' | 'Mendatang';
}

export interface CbtExamSettings {
  id: string;
  namaUjian: string;
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  kepalaSekolahNama: string;
  kepalaSekolahNip?: string;
  kotaPenetapan?: string;
  tanggalPenetapan?: string;
  ttdKepalaSekolahUrl?: string;
  updatedAt?: string;
}

export interface PengawasUjianItem {
  id: string;
  kodePengawas?: string;
  tanggal: string; // YYYY-MM-DD
  sesi: string; // e.g. "Sesi 1", "Sesi 2"
  jamMulai: string; // HH:mm
  jamSelesai: string; // HH:mm
  mataPelajaran: string;
  ruang: string; // e.g. "Ruang 1"
  pengawas1Id?: string;
  pengawas1Nama: string;
  pengawas1Nip?: string;
  pengawas2Id?: string;
  pengawas2Nama?: string;
  pengawas2Nip?: string;
  status: 'Terjadwal' | 'Hadir' | 'Digantikan' | 'Selesai';
  penggantiNama?: string;
  catatan?: string;
  updatedAt?: string;
}

export interface BeritaAcaraAbsenSiswa {
  nomorKursi?: number;
  nomorPeserta?: string;
  namaSiswa: string;
  kelas?: string;
  alasan: 'Sakit' | 'Izin' | 'Alpha';
}

export interface BeritaAcaraUjianItem {
  id: string;
  nomorBeritaAcara?: string;
  tanggal: string; // YYYY-MM-DD
  sesi: string; // e.g. "Sesi 1"
  jamMulai: string; // HH:mm
  jamSelesai: string; // HH:mm
  mataPelajaran: string;
  ruang: string; // e.g. "Ruang 1"
  pengawasNama: string;
  pengawasNip?: string;
  jumlahTerdaftar: number;
  jumlahHadir: number;
  jumlahTidakHadir: number;
  pesertaTidakHadir: BeritaAcaraAbsenSiswa[];
  catatanKejadian: string;
  kondisiPelaksanaan: 'Tertib & Lancar' | 'Ada Kendala Teknis' | 'Ada Pelanggaran / Khusus';
  status: 'Draft' | 'Final';
  updatedAt?: string;
}

export type LevelKognitifKisi = 'L1 (C1-C2)' | 'L2 (C3)' | 'L3 (C4-C6)';
export type BentukSoalKisi = 'PG' | 'PG Kompleks' | 'Isian Singkat' | 'Uraian / Esai';

export interface KisiKisiButirItem {
  id: string;
  nomorSoal: number;
  capaianPembelajaran: string;
  materi: string;
  indikatorSoal: string;
  levelKognitif: LevelKognitifKisi;
  bentukSoal: BentukSoalKisi;
  bobot?: number;
  kunciJawaban?: string;
}

export interface KisiKisiSoalDoc {
  id: string;
  bankSoalId?: string;
  judul: string;
  mataPelajaran: string;
  kelas: string;
  fase?: string;
  kurikulum: 'Kurikulum Merdeka' | 'Kurikulum 2013';
  semester: 'Ganjil' | 'Genap';
  tahunAjaran: string;
  alokasiWaktu: string;
  penyusunNama: string;
  penyusunNip?: string;
  tanggalPenyusunan?: string;
  status: 'Draft' | 'Final';
  butirKisi: KisiKisiButirItem[];
  updatedAt?: string;
}

export interface UjianCBT {
  id: string;
  bankSoalId: string;
  judulUjian: string;
  mataPelajaran: string;
  kelasTarget: string;
  waktuMulai: string;
  waktuSelesai: string;
  durasiMenit: number;
  acakSoal: boolean;
  modeAntiCheat?: boolean;
  status: 'Aktif' | 'Draft' | 'Selesai';
}

export interface KartuPesertaUjian {
  siswaId: string;
  nomorPeserta: string;
  ruang: string;
  nomorMeja: string;
  lokasiGedung: string;
  sesi: string;
}

export interface JawabanSiswa {
  soalId: string;
  jawaban: string | string[]; // String atau array of IDs
  raguRagu?: boolean;
  nilai?: number; // Skor per butir soal (0 .. bobot)
  catatanGuru?: string; // Catatan/umpan balik korektor per soal
  sudahDikoreksi?: boolean; // Status koreksi butir soal
}

export interface HasilUjian {
  id: string;
  ujianId: string;
  mataPelajaran?: string;
  judulUjian?: string;
  siswaId: string;
  siswaNama: string;
  nis: string;
  kelas: string;
  jawaban: Record<string, JawabanSiswa>;
  nilaiTotal: number;
  statusPenilaian: 'Selesai' | 'Perlu Koreksi Manual';
  waktuSubmit: string;
  pelanggaranCount?: number;
  logKecurangan?: string[];
  dikoreksiOleh?: string;
  waktuKoreksi?: string;
  catatanKorektor?: string;
}

export type StatusSesiCbt =
  | 'Login / Siap Ujian'
  | 'Mengerjakan'
  | 'Peringatan Pelanggaran'
  | 'Dikunci Pengawas'
  | 'Selesai';

export interface CbtSesiAktif {
  id: string;
  ujianId: string;
  judulUjian: string;
  mataPelajaran: string;
  siswaId: string;
  siswaNama: string;
  nis: string;
  kelas: string;
  ruang?: string;
  status: StatusSesiCbt;
  soalAktifNo: number;
  totalSoal: number;
  terjawabCount: number;
  raguCount: number;
  pelanggaranCount: number;
  logKecurangan?: string[];
  sisaDetik: number;
  durasiMenit: number;
  waktuMulai: string;
  lastHeartbeat: string;
  waktuSelesai?: string;
  nilaiSementara?: number;
  instruksiPengawas?: 'lanjut' | 'paksa_submit' | 'reset_pelanggaran' | 'kunci';
  pesanPengawas?: string;
  updatedAt: string;
}

export interface AyatAlQuranIntegrasi {
  surahAyat: string;
  teksArab: string;
  terjemahan: string;
  kaitanMateri: string;
}

export interface KerangkaPembelajaranMendalam {
  praktikPedagogis: string;
  kemitraanPembelajaran: string;
  lingkunganPembelajaran: string;
  pemanfaatanDigital: string;
}

export interface PengalamanBelajarMendalam {
  prinsipPembelajaran: string[]; // Berkesadaran (Mindful), Bermakna (Meaningful), Menggembirakan (Joyful)
  memahami: string;
  mengaplikasi: string;
  merefleksi: string;
}

export interface ModulAjarContent {
  // A. INFORMASI UMUM
  informasiUmum: {
    namaPenyusun: string;
    namaSekolah: string;
    mataPelajaran: string;
    fase: string;
    kelas: string;
    semester: string;
    tahunAjaran: string;
    alokasiWaktu: string;
    materi: string;
  };
  // INTEGRASI AYAT AL-QUR'AN SESUAI MATERI
  ayatAlQuran?: AyatAlQuranIntegrasi;
  // B. IDENTIFIKASI / KOMPETENSI AWAL
  kompetensiAwal: string;
  // C. 8 DIMENSI PROFIL LULUSAN (PEMBELAJARAN MENDALAM) & PROFIL PELAJAR
  dimensiProfilLulusan?: string[];
  profilPelajarPancasila: string[];
  // DESAIN PEMBELAJARAN MENDALAM
  capaianPembelajaran?: string;
  lintasDisiplinIlmu?: string;
  kerangkaPembelajaran?: KerangkaPembelajaranMendalam;
  // D. SARANA DAN PRASARANA
  saranaPrasarana: string[]; // Laptop, Internet, etc.
  // E. TARGET PESERTA DIDIK
  targetPesertaDidik: 'Reguler' | 'Dukungan tambahan' | 'Pengayaan';
  // F. MODEL PEMBELAJARAN
  modelPembelajaran: string;
  // G. TUJUAN PEMBELAJARAN
  tujuanPembelajaran: string[];
  // H. PEMAHAMAN BERMAKNA
  pemahamanBermakna: string;
  // I. PERTANYAAN PEMANTIK
  pertanyaanPemantik: string[];
  // PENGALAMAN BELAJAR MENDALAM (MEMAHAMI, MENGAPLIKASI, MEREFLEKSI)
  pengalamanBelajarMendalam?: PengalamanBelajarMendalam;
  // J. KEGIATAN PEMBELAJARAN
  kegiatanPembelajaran: {
    pendahuluan: { deskripsi: string; durasi: string };
    inti: { deskripsi: string; durasi: string };
    penutup: { deskripsi: string; durasi: string };
  };
  // K. ASESMEN
  asesmen: {
    diagnostik: string;
    formatif: string;
    sumatif: string;
    teknik: string;
    instrumen: string;
    rubrik: string;
    kriteriaPenilaian: string;
  };
  // L. DIFERENSIASI PEMBELAJARAN
  diferensiasi: {
    konten: string;
    proses: string;
    produk: string;
  };
  // M. REMEDIAL
  remedial: string;
  // N. PENGAYAAN
  pengayaan: string;
  // O. REFLEKSI GURU
  refleksiGuru: string;
  // P. REFLEKSI PESERTA DIDIK
  refleksiPesertaDidik: string;
  // Q. LAMPIRAN
  lampiran: {
    lkpd: string;
    bahanBacaan: string;
    rubrik: string;
    instrumenAsesmen: string;
    daftarPustaka: string;
  };
  // --- FORMAT RESMI MODUL AJAR (A. IDENTITAS s.d. F. REFLEKSI) ---
  dataPesertaDidikInklusi?: Array<{
    nama: string;
    jenisKebutuhanKhusus: string;
    karakteristikBelajar: string;
    akomodasi: string;
    pendamping: string;
  }>;
  materiDetail?: string;
  dimensiProfilDetail?: Array<{
    dimensi: string;
    deskripsi: string;
  }>;
  elemenCp?: string;
  tujuanPembelajaranInklusi?: string;
  kktpRegular?: Array<{
    nomor?: number;
    deskripsi: string;
    levelSolo: string;
  }>;
  kktpInklusi?: Array<{
    namaKebutuhan: string;
    kktpDisesuaikan: string;
    targetSolo: string;
  }>;
  kemitraanPembelajaran?: string;
  integrasiIslamiList?: Array<{
    sumber: string;
    teksArab: string;
    terjemahan: string;
  }>;
  pengalamanPerPertemuan?: Array<{
    labelPertemuan: string;
    pendahuluan: string[];
    kegiatanAwalMemahami: string[];
    proyekJudul?: string;
    pertanyaanMendasar?: string[];
    mendesainProyek?: string[];
    menyusunJadwal?: string[];
    memantauProyek?: string[];
    menilaiHasilProyek?: string[];
    penutupRefleksi?: string[];
    tindakLanjut?: string;
  }>;
  tabelAsesmen?: Array<{
    jenisAsesmen: string;
    teknik: string;
    bentuk: string;
    contohInstrumen: string;
    rubrik: string;
    pedomanPenskoran: string;
  }>;
  rubrikSkorList?: Array<{
    aspek: string;
    skor4: string;
    skor3: string;
    skor2: string;
    skor1: string;
  }>;
  rencanaRemedialPengayaan?: Array<{
    komponen: string;
    remedial: string;
    pengayaan: string;
  }>;
  penyesuaianAsesmenInklusi?: string[];
  refleksiGuruList?: string[];
  refleksiSiswaRegulerList?: string[];
  refleksiSiswaInklusi?: string;
}

export type TipeAdministrasi = 
  | 'modul_ajar'
  | 'atp'
  | 'cp'
  | 'jurnal'
  | 'prota'
  | 'prosem'
  | 'kktp'
  | 'kaldik'
  | 'jadwal';

export interface AdministrasiGuru {
  id: string;
  tipe: TipeAdministrasi;
  guruNama: string;
  mataPelajaran: string;
  kelas: string;
  tahunAjaran: string;
  semester: 'Ganjil' | 'Genap';
  judul: string;
  deskripsi: string;
  content?: string;
  tanggalInput: string;
  status: 'Draft' | 'Final' | 'Disetujui Kepala Sekolah';
  kontenJson?: Record<string, any>;
  fileUrl?: string;
  fileName?: string;
  fileType?: 'template_kemendikdasmen' | 'custom_excel' | 'custom_word' | 'custom_pdf';
}

export type TipeKeuangan = 'spp' | 'ukt' | 'ekskul' | 'other' | string;

export interface TagihanKeuangan {
  id: string;
  siswaId: string;
  siswaNama: string;
  kelas: string;
  noWaOrangTua?: string;
  tipe: TipeKeuangan;
  namaTagihan: string; // e.g., "SPP Agustus 2026", "UKT Semester Ganjil", "Ekskul Pramuka"
  bulanTahun: string;
  nominal: number;
  terbayar: number;
  status: 'Lunas' | 'Belum Lunas' | 'Dicicil';
  jatuhTempo: string;
  tanggalTagihan?: string;
  tanggalBayar?: string; // Tanggal pembayaran dilakukan (e.g. "2026-08-09" / "09/08/2026")
  waWaliSentAt?: string;
  isDeleted?: boolean;
}

export interface TransaksiKeuangan {
  id: string;
  tagihanId: string;
  siswaNama: string;
  pembayaran?: string;
  tipe: TipeKeuangan;
  nominal: number;
  tanggal: string;
  metodePembayaran: 'Cash / Kasir' | 'Transfer Bank' | 'QRIS';
  penerima: string;
  catatan?: string;
  waReceiptSentAt?: string;
}

export interface FonnteConfig {
  apiKey: string;
  senderName: string;
  templateReminder: string;
  templateReceipt: string;
  templateAbsensiMasuk?: string;
  templateAbsensiPulang?: string;
  enabled: boolean;
  autoSendAbsensi?: boolean;
  autoSendKeuangan?: boolean;
  autoSendPerizinan?: boolean;
}

export interface GoogleDriveExportResult {
  success: boolean;
  spreadsheetUrl?: string;
  spreadsheetId?: string;
  message?: string;
}

export interface JadwalPresensi {
  // Jadwal Siswa
  jamMasuk: string; // HH:mm format, e.g. "07:00"
  jamToleransi: string; // HH:mm format, e.g. "07:15"
  jamPulang: string; // HH:mm format, e.g. "14:30"
  
  // Jadwal Guru & Staf
  jamMasukGuru?: string;
  jamToleransiGuru?: string;
  jamPulangGuru?: string;

  hariKerja: string[]; // e.g. ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
  autoSwitchScanMode?: boolean; // Otomatis berpindah mode Masuk/Pulang berdasarkan jam realtime
}

export interface SchoolSettings {
  namaSekolah: string;
  npsn: string;
  bentukPendidikan: string;
  statusSekolah: string;
  akreditasi: string;
  alamat: string;
  rtRw: string;
  kelurahan: string;
  desaKelurahan?: string;
  kecamatan: string;
  kotaKabupaten: string;
  provinsi: string;
  kodePos: string;
  telepon: string;
  email: string;
  website: string;
  kepalaSekolah: string;
  nipKepalaSekolah: string;
  teleponKepsek: string;
  tahunAjaran: string;
  semester?: string;
  semesterAktif: string;
  logoUrl: string;
  namaKasir?: string;
  fonnteToken?: string;
  fonnteConfig?: FonnteConfig;
  jadwalPresensi?: JadwalPresensi;
  googleSyncEmail?: string;
  adminEmails?: string[];
  googleSyncEnabled?: boolean;
  googleSyncSpreadsheetId?: string;
  googleSyncSpreadsheetUrl?: string;
  googleSyncLastTime?: string;
  googleSyncStatus?: 'idle' | 'syncing' | 'success' | 'failed';
  databaseMode?: 'server' | 'google_sheets' | 'firestore';
  serverApiUrl?: string;
  sheetsAppsScriptUrl?: string;
  sheetsAutoSyncConfirmed?: boolean;
  bankVaName?: string;
  bankVaNumber?: string;
  bankVaOwner?: string;
  qrisUrl?: string;
  hideQuickDemoLogin?: boolean;
  adminPasswordHash?: string;
  adminPasswordUpdatedAt?: string;

  // Pengaturan Tampilan, Branding & Halaman Login
  namaAplikasi?: string;
  namaYayasan?: string;
  warnaUtama?: string;
  warnaSidebar?: string;
  loginTitle?: string;
  loginSubtitle?: string;
  loginKicker?: string;
  loginShowYayasan?: boolean;
  loginShowLogo?: boolean;
  loginFooterText?: string;
  loginBannerUrl?: string;
  loginBannerMode?: 'ambient' | 'split_card' | 'background';
  loginBannerTitle?: string;
  loginBannerSubtitle?: string;
  loginBannerOverlayOpacity?: number;
}

export interface GajiPembayaran {
  id: string;
  penerimaId: string;
  penerimaNama: string;
  penerimaTipe: 'guru' | 'staf';
  penerimaNipNik: string;
  jabatan: string;
  bulan: string; // e.g. "Juli", "Agustus"
  tahun: string; // e.g. "2026"
  gajiPokok: number;
  tunjangan: number;
  // Detailed Tunjangan
  tunjanganWalas?: number;
  tunjanganKetepatanWaktu?: number;
  tunjanganKehadiran?: number;
  tunjanganPiket?: number;
  tunjanganExcessTime?: number;
  
  potongan: number;
  // Detailed Potongan
  potonganDendaTerlambat?: number; // Denda Terlambat < 30 Min
  potonganDendaTerlambatLebih?: number; // Denda Terlambat > 30 Min
  potonganDendaLupaFinger?: number; // Denda Lupa Finger
  potonganKoperasi?: number; // Pot. Koperasi
  potonganKasBon?: number; // Gaji Diambil Dimuka (Kasbon / Pinjaman)

  totalDiterima: number;
  tanggalBayar: string; // YYYY-MM-DD
  metodePembayaran: 'Cash' | 'Transfer Bank' | 'E-Wallet';
  status: 'Draft' | 'Paid';
  catatan?: string;
  penerimaRekening?: string;
}

export interface NilaiMapelRapor {
  mapelId: string;
  namaMapel: string;
  namaMapelEn?: string;
  kelompok: 'Kelompok A (Umum / Wajib)' | 'Kelompok B (Pilihan / Kejuruan)' | 'Muatan Lokal';
  kkm: number;
  nilaiFormatif: number; // 0 - 100
  nilaiSumatif: number; // 0 - 100
  nilaiAkhir: number; // 0 - 100
  capaianKompetensi: string;
  capaianKompetensiEn?: string;
  predikat: 'A' | 'B' | 'C' | 'D';
  formatifMateri1?: number | null;
  formatifMateri2?: number | null;
  formatifMateri3?: number | null;
  sumatifBab1?: number | null;
  sumatifBab2?: number | null;
  sumatifBab3?: number | null;
  ujianPraktik?: number | null;
  nilaiSts?: number | null;
  nilaiSas?: number | null;
  guruPengampuNama?: string;
}

export interface NilaiEkskulRapor {
  ekskulId?: string;
  namaEkskul: string;
  namaEkskulEn?: string;
  predikat: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
  keterangan: string;
  keteranganEn?: string;
}

export interface PresensiRapor {
  sakit: number;
  izin: number;
  tanpaKeterangan: number;
}

export interface RaporSiswa {
  id: string;
  siswaId: string;
  siswaNama: string;
  nisn: string;
  nis: string;
  kelas: string;
  tingkatKelas?: string;
  fase: string; // e.g. "Fase D"
  semester: 'Ganjil' | 'Genap';
  tahunAjaran: string; // e.g. "2026/2027"
  kurikulum: 'Kurikulum Merdeka' | 'Kurikulum 2013';
  tanggalRapor: string; // YYYY-MM-DD
  tempatPenerbitan: string;

  // Nilai & Penilaian
  nilaiMapel: NilaiMapelRapor[];
  nilaiEkskul: NilaiEkskulRapor[];
  presensi: PresensiRapor;

  // Catatan & Perkembangan
  catatanWaliKelas: string;
  catatanWaliKelasEn?: string;
  projekPancasila?: string;
  projekPancasilaEn?: string;
  statusKenaikan?: 'Naik ke Kelas Berikutnya' | 'Tinggal di Kelas' | 'Lulus' | 'Sedang Berjalan' | '-';
  kelasTujuan?: string;

  // Penandatangan
  waliKelasNama: string;
  waliKelasNip: string;
  kepalaSekolahNama: string;
  kepalaSekolahNip: string;

  // Status
  status: 'Draft' | 'Divalidasi' | 'Diterbitkan';
  updatedAt?: string;
}

export interface TujuanPembelajaranRapor {
  id: string;
  kodeTp?: string;
  mataPelajaran: string;
  fase: string;
  tingkatKelas: string;
  semester: 'Ganjil' | 'Genap';
  tujuanPembelajaran: string;
  tujuanPembelajaranEn?: string;
  updatedAt?: string;
}

export interface KokurikulerItem {
  id: string;
  namaProjek: string;
  namaProjekEn?: string;
  fase: string; // e.g. "Fase D"
  tingkatKelas: string; // e.g. "Kelas 7", "Kelas 8", "Kelas 9", "Semua Kelas"
  semester: 'Ganjil' | 'Genap';
  tahunAjaran: string; // e.g. "2026/2027"
  deskripsi: string;
  deskripsiEn?: string;
  dimensi: string[]; // e.g. ['Beriman & Bertakwa kepada Tuhan YME', 'Gotong Royong', 'Kreatif']
  catatanSiswa?: Record<string, { predikat: 'Sangat Berkembang' | 'Berkembang Sesuai Harapan' | 'Mulai Berkembang' | 'Belum Berkembang'; catatan: string }>;
  updatedAt?: string;
}

export interface NilaiMapelSemesterItem {
  mapelId: string;
  namaMapel: string;
  kelompok?: 'Kelompok A (Umum / Wajib)' | 'Kelompok B (Pilihan / Mulok)';
  kkm: number;
  s1?: number | null; // Kelas VII Semester Ganjil
  s2?: number | null; // Kelas VII Semester Genap
  s3?: number | null; // Kelas VIII Semester Ganjil
  s4?: number | null; // Kelas VIII Semester Genap
  s5?: number | null; // Kelas IX Semester Ganjil
  s6?: number | null; // Kelas IX Semester Genap
  ujianTulis?: number | null; // Nilai Ujian Sekolah Tulis / CBT
  ujianPraktik?: number | null; // Nilai Ujian Sekolah Praktik / Portofolio
  ujianSekolah?: number | null; // Nilai Ujian Sekolah / Akhir Jenjang (gabungan atau langsung)
  catatan?: string;
}

export interface RekapNilaiSemesterSiswa {
  id: string; // matches siswaId
  siswaId: string;
  siswaNama: string;
  nisn: string;
  nis: string;
  kelasAktif: string;
  tahunAjaranS1S2?: string; // Kelas VII
  tahunAjaranS3S4?: string; // Kelas VIII
  tahunAjaranS5S6?: string; // Kelas IX
  tahunAjaranLulus?: string;
  bobotRaporPersen?: number; // Default 70 (% rata-rata rapor S1-S6)
  bobotUjianPersen?: number; // Default 30 (% ujian sekolah)
  bobotUsTulisPersen?: number; // Default 60 (% US Tulis dalam US)
  bobotUsPraktikPersen?: number; // Default 40 (% US Praktik dalam US)
  standarKelulusanMinimal?: number; // Default 70
  statusKelulusan?: 'Lulus' | 'Lulus Bersyarat' | 'Belum Lulus' | 'Proses' | 'Belum Ditentukan';
  nomorSuratSkl?: string;
  tanggalTerbitSkl?: string;
  waliKelasNama?: string;
  waliKelasNip?: string;
  catatanKelulusan?: string;
  nilaiMapel: NilaiMapelSemesterItem[];
  updatedAt?: string;
}

// ==========================================
// RAPOR TAHFIDZ (AL-QUR'AN)
// ==========================================

export interface HafalanSuratItem {
  id: string;
  nomor: number;
  namaSurat: string; // e.g. "AL MULK", "AL QALAM", "AL WAQ'IAH"
  juz?: string; // e.g. "JUZ 29"
  nilai?: number | null; // e.g. 85 or null
  predikat?: string; // e.g. 'ممتاز' | 'جيد جدا' | 'جيد' | 'مقبول' | 'ضعيف' | '-'
}

export interface AspekPenilaianTahfidz {
  adabHalaqah: number; // e.g. 86
  adabPredikat?: string;
  tajwid: number; // e.g. 80
  tajwidPredikat?: string;
  makharijulHuruf: number; // e.g. 81
  makharijPredikat?: string;
  nilaiUjianAlQuran: number; // e.g. 82
  ujianPredikat?: string;
}

export interface PembelajaranQuranItem {
  id: string;
  mataPelajaran: string; // e.g. "Utsmani 1", "Pra Tahfizh", "Juz 30", "Tahsin Tilawah", "Materi"
  capaianAkhir: string; // e.g. "Hal. 21", "QS. An Nas : 6", "Hukum Nun Mati/ Tanwin"
  kkm: string | number; // e.g. 75, 80
  nilai: string | number | null; // e.g. 80, 95, '-'
}

export interface PembelajaranQuranGroup {
  id: string;
  nomor: number; // e.g. 1, 2, 3, 4
  kategori: string; // e.g. "Pra Tahsin", "Tahfizh", "Lanjutan", "Teori Tajwid"
  items: PembelajaranQuranItem[];
}

export interface KegiatanQuranItem {
  id: string;
  subKegiatan: string; // e.g. "Utsmani", "Juz"
  keterangan: string; // e.g. "1", "30"
  kkm?: string | number | null; // e.g. 75, 70, or '' when merged grade
  nilai: string | number | null; // e.g. 80, 90, or 'A'
}

export interface KegiatanQuranGroup {
  id: string;
  nomor: number; // e.g. 1, 2, 3, 4
  namaKegiatan: string; // e.g. "Ujian Kenaikan Jilid", "Ujian Tasmi' (Sekali Duduk)", "Sahabat Muroja'ah", "Ujian Tahfizh (KEMENAG)"
  items: KegiatanQuranItem[];
}

export interface RaporTahfidzSiswa {
  id: string;
  siswaId: string;
  siswaNama: string;
  nisn: string;
  nis: string;
  namaSekolah: string;
  kelas: string; // e.g. "IX (Umar Bin Khattab)"
  semester: string; // e.g. "Ganjil" or "Genap" or "1"
  tahunAjaran: string; // e.g. "2026/2027"
  halaqah: string; // e.g. "Tahfidz"
  pembimbingNama: string; // e.g. "Ust. Dedi Setiadi"
  pembimbingNip?: string;
  kepalaSekolahNama: string; // e.g. "Deny Rahmat, S.Sos.I"
  kepalaSekolahNip?: string;
  tempatPenerbitan: string; // e.g. "Depok"
  tanggalPenerbitan: string; // e.g. "22 November 2026"

  // Format Baru (Rapor Al-Qur'an: Bagian A, B, C)
  pembelajaranQuran?: PembelajaranQuranGroup[];
  kegiatanQuran?: KegiatanQuranGroup[];

  // Legacy Capaian Hafalan & Aspek Penilaian (tetap dipertahankan untuk kompatibilitas)
  capaianHafalan: HafalanSuratItem[];
  aspekPenilaian: AspekPenilaianTahfidz;

  // C. Catatan Guru Al-Qur'an
  catatan: string;

  // Status
  status: 'Draft' | 'Divalidasi' | 'Diterbitkan';
  updatedAt?: string;
}

export function getArabicPredikat(nilai?: number | null): string {
  if (nilai === null || nilai === undefined || isNaN(nilai) || nilai <= 0) return '-';
  if (nilai >= 90) return 'ممتاز';
  if (nilai >= 80) return 'جيد جدا';
  if (nilai >= 70) return 'جيد';
  if (nilai >= 60) return 'مقبول';
  return 'ضعيف';
}

export function getPredikatKeterangan(predikat: string): string {
  switch (predikat) {
    case 'ممتاز': return 'Sempurna';
    case 'جيد جدا': return 'Sangat Baik';
    case 'جيد': return 'Baik';
    case 'مقبول': return 'Cukup';
    case 'ضعيف': return 'Kurang';
    default: return '-';
  }
}

// ==========================================
// PERPUSTAKAAN DIGITAL
// ==========================================

export type KategoriBukuPerpustakaan =
  | 'Buku Pelajaran'
  | "Al-Qur'an & Tafsir"
  | 'Fiksi & Sastra'
  | 'Referensi & Ensiklopedia'
  | 'Sains & Teknologi'
  | 'Karya Guru & Modul'
  | 'Majalah & Jurnal';

export type FormatBukuPerpustakaan = 'Digital (E-Book)' | 'Cetak & Digital' | 'Cetak Fisik';

export interface BukuPerpustakaan {
  id: string;
  kodeBuku: string;
  isbn?: string;
  judul: string;
  penulis: string;
  penerbit: string;
  tahunTerbit: string;
  kategori: KategoriBukuPerpustakaan;
  tingkatKelas: string;
  bahasa: string;
  halaman?: number;
  lokasiRak: string;
  stokTotal: number;
  stokTersedia: number;
  format: FormatBukuPerpustakaan;
  coverUrl?: string;
  fileUrl?: string;
  fileName?: string;
  kontenBacaan?: string;
  deskripsi: string;
  jumlahDibaca?: number;
  jumlahDipinjam?: number;
  dibuatOleh?: string;
  updatedAt?: string;
}

export type StatusPeminjamanBuku =
  | 'Menunggu Persetujuan'
  | 'Dipinjam'
  | 'Dikembalikan'
  | 'Terlambat'
  | 'Ditolak';

export interface PeminjamanBuku {
  id: string;
  kodePeminjaman: string;
  bukuId: string;
  kodeBuku: string;
  judulBuku: string;
  peminjamId: string;
  peminjamNama: string;
  peminjamTipe: 'Siswa' | 'Guru' | 'Staf';
  peminjamKelasOrBagian: string;
  telepon?: string;
  tanggalPinjam: string;
  jatuhTempo: string;
  tanggalKembali?: string;
  status: StatusPeminjamanBuku;
  denda?: number;
  catatan?: string;
  petugasNama?: string;
  updatedAt?: string;
}

// ==========================================
// PENGARSIPAN DOKUMEN DIGITAL
// ==========================================

export type KategoriArsipDokumen =
  | 'Surat Masuk'
  | 'Surat Keluar'
  | 'SK & Surat Tugas'
  | 'Kurikulum & Akademik'
  | 'Keuangan & LPJ'
  | 'Kepegawaian'
  | 'Kesiswaan & Alumni'
  | 'Sarana & Prasarana'
  | 'Notulen & Berita Acara'
  | 'Legalitas & Akreditasi'
  | 'Lainnya';

export type JenisArsipDokumen = 'Masuk' | 'Keluar' | 'Internal';
export type TingkatKerahasiaanArsip = 'Publik' | 'Internal' | 'Rahasia';
export type StatusArsipDokumen = 'Aktif' | 'Arsip Permanen' | 'Perlu Review' | 'Kedaluwarsa';

export interface RiwayatArsipItem {
  waktu: string;
  pengguna: string;
  aksi: string;
}

export interface ArsipDokumenDigital {
  id: string;
  kodeArsip: string;
  nomorDokumen?: string;
  judul: string;
  kategori: KategoriArsipDokumen;
  jenis: JenisArsipDokumen;
  kerahasiaan: TingkatKerahasiaanArsip;
  status: StatusArsipDokumen;
  tanggalDokumen: string;
  tanggalRetensi?: string | null;
  tahunAjaran: string;
  pengirim: string;
  penerima: string;
  unitBagian: string;
  lokasiFisik?: string;
  tags?: string[];
  ringkasan: string;
  fileUrl?: string;
  driveFileId?: string;
  fileName?: string;
  fileMimeType?: string;
  fileSizeBytes?: number;
  previewDataUrl?: string;
  disematkan?: boolean;
  diarsipkanOleh: string;
  diarsipkanOlehRole?: Role;
  riwayat?: RiwayatArsipItem[];
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// MONITORING TAB SISWA (AKUN BELAJAR.ID / MDM)
// ==========================================

export type StatusMdmPerangkat = 'Terdaftar MDM' | 'Menunggu Enroll' | 'Belum Terdaftar';
export type StatusKepatuhanTab = 'Patuh' | 'Perlu Review' | 'Terindikasi Pelanggaran' | 'Dikunci Admin';

export interface PerangkatTabSiswa {
  id: string;
  kodePerangkat: string;
  siswaId: string;
  siswaNama: string;
  nisn?: string;
  kelas: string;
  emailBelajarId: string;
  merekModel?: string;
  serialNumber?: string;
  versiAndroid?: string;
  statusMdm: StatusMdmPerangkat;
  statusKepatuhan: StatusKepatuhanTab;
  lastCheckInAt?: string;
  lastCheckInEmail?: string;
  lastUserAgent?: string;
  installedAppsReported?: string[];
  jumlahPeringatan: number;
  catatanAdmin?: string;
  createdAt: string;
  updatedAt: string;
}

export type KategoriAplikasiTab =
  | 'Pendidikan'
  | 'Ujian / CBT'
  | "Al-Qur'an & Ibadah"
  | 'Produktivitas'
  | 'Game'
  | 'Media Sosial'
  | 'Browser Bebas'
  | 'Toko Aplikasi'
  | 'Utilitas';

export type KebijakanAplikasiTab = 'Diizinkan (Whitelist)' | 'Dibatasi Jam Belajar' | 'Diblokir (Blacklist)';
export type SumberKebijakanApp = 'Admin' | 'Permohonan Siswa' | 'Permohonan Guru';
export type StatusPermohonanApp = 'Aktif' | 'Menunggu Persetujuan' | 'Ditolak';

export interface AplikasiPolicyTab {
  id: string;
  namaAplikasi: string;
  packageName: string;
  kategori: KategoriAplikasiTab;
  kebijakan: KebijakanAplikasiTab;
  sumber: SumberKebijakanApp;
  statusPermohonan: StatusPermohonanApp;
  dimohonOleh?: string;
  alasan: string;
  versiMinimum?: string;
  managedGooglePlay: boolean;
  catatanReviewer?: string;
  createdAt: string;
  updatedAt: string;
}

export type JenisPelanggaranTab =
  | 'Percobaan Unduh Aplikasi Terlarang'
  | 'Akun Bukan belajar.id'
  | 'Akun belajar.id Tidak Cocok'
  | 'Instalasi APK / Sideload'
  | 'Penggunaan di Luar Jam Belajar'
  | 'Melewati Batas Check-in'
  | 'Keluar Mode Kiosk / CBT'
  | 'Lainnya';

export type TingkatPelanggaranTab = 'Rendah' | 'Sedang' | 'Tinggi';
export type StatusPelanggaranTab = 'Baru' | 'Ditinjau' | 'Selesai';

export interface LogPelanggaranTab {
  id: string;
  perangkatId?: string;
  kodePerangkat?: string;
  siswaId?: string;
  siswaNama: string;
  kelas: string;
  emailBelajarId?: string;
  jenisPelanggaran: JenisPelanggaranTab;
  aplikasiTerkait?: string;
  tingkat: TingkatPelanggaranTab;
  status: StatusPelanggaranTab;
  deskripsi: string;
  tindakan?: string;
  dilaporkanOleh: string;
  waktuKejadian: string;
  updatedAt: string;
}

export interface PengaturanPolicyTab {
  id: string;
  domainWajib: string;
  strictBelajarId: boolean;
  blokirPlayStorePribadi: boolean;
  blokirUnknownSources: boolean;
  blokirTambahAkunPribadi: boolean;
  modeKioskSaatUjian: boolean;
  jamBelajarMulai: string;
  jamBelajarSelesai: string;
  intervalCheckInHari: number;
  ouPathGoogleAdmin?: string;
  adminWorkspaceEmail?: string;
  pesanLayarKunci?: string;
  updatedAt: string;
}

// ==========================================
// BUKU TAMU DIGITAL SEKOLAH
// ==========================================

export type KategoriTamu =
  | 'Wali Murid / Orang Tua'
  | 'Tamu Dinas / Pengawas'
  | 'Tamu Umum / Masyarakat'
  | 'Vendor / Rekanan'
  | 'Alumni'
  | 'Jurnalis / Media'
  | 'Lainnya';

export type StatusKunjunganTamu = 'Sedang Berkunjung' | 'Selesai' | 'Dibatalkan';

export interface BukuTamuItem {
  id: string;
  kodeKunjungan: string;
  namaTamu: string;
  instansiAsal: string;
  kategoriTamu: KategoriTamu;
  noHp: string;
  nik?: string;
  alamat?: string;
  bertamuDengan: string;
  keperluan: string;
  tanggal: string; // YYYY-MM-DD (local)
  jamMasuk: string; // HH:mm
  jamKeluar?: string; // HH:mm
  jumlahRombongan: number;
  noKartuTamu?: string;
  status: StatusKunjunganTamu;
  tandaTanganDataUrl?: string;
  fotoTamuDataUrl?: string;
  catatanPetugas?: string;
  dicatatOleh: string;
  dicatatOlehRole?: Role;
  createdAt: string;
  updatedAt: string;
}

