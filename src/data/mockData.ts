import {
  Siswa,
  Guru,
  Staf,
  RombelKelas,
  MataPelajaranItem,
  ScheduleSlot,
  AbsensiSiswaHarian,
  AbsensiSiswaKelas,
  AbsensiGuru,
  BankSoal,
  UjianCBT,
  HasilUjian,
  AdministrasiGuru,
  TagihanKeuangan,
  TransaksiKeuangan,
  JadwalUjianItem,
  FonnteConfig,
  SchoolSettings,
  TarifBiaya,
  EkstrakurikulerItem,
  GajiPembayaran,
  RaporSiswa,
  RaporTahfidzSiswa,
  TujuanPembelajaranRapor,
  KokurikulerItem
} from '../types/school';
import { DEFAULT_SAS_BANK_SOAL } from './defaultBankSoal';

export const INITIAL_ROMBEL: RombelKelas[] = [
  { id: 'rom-7is', namaRombel: 'VII - Ibnu Sina', tingkatKelas: 'Kelas 7', jurusanPeminatan: 'Umum', waliKelasNama: 'Siti Aminah, S.Pd', ruangan: 'R. 101', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 32 },
  { id: 'rom-7ik', namaRombel: 'VII - Ibnu Khaldun', tingkatKelas: 'Kelas 7', jurusanPeminatan: 'Umum', waliKelasNama: 'Dedi Kurniawan', ruangan: 'R. 102', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 32 },
  { id: 'rom-7ih', namaRombel: 'VII - Ibnu Al Haytam', tingkatKelas: 'Kelas 7', jurusanPeminatan: 'Umum', waliKelasNama: 'Sri Lestari', ruangan: 'R. 103', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 32 },
  { id: 'rom-8k', namaRombel: 'VIII - Al Kindi', tingkatKelas: 'Kelas 8', jurusanPeminatan: 'Umum', waliKelasNama: 'Budi Santoso, S.Pd', ruangan: 'R. 201', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 32 },
  { id: 'rom-8kh', namaRombel: 'VIII - Al Khawarizmi', tingkatKelas: 'Kelas 8', jurusanPeminatan: 'Umum', waliKelasNama: 'Drs. H. Bambang Sutrisno', ruangan: 'R. 202', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 32 },
  { id: 'rom-8f', namaRombel: 'VIII - Al Farabi', tingkatKelas: 'Kelas 8', jurusanPeminatan: 'Umum', waliKelasNama: 'Siti Aminah, S.Pd', ruangan: 'R. 203', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 32 },
  { id: 'rom-8b', namaRombel: 'VIII - Al Biruni', tingkatKelas: 'Kelas 8', jurusanPeminatan: 'Umum', waliKelasNama: 'Siti Aminah, S.Pd', ruangan: 'R. 204', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 32 },
  { id: 'rom-9u', namaRombel: 'IX - Umar bin Khattab', tingkatKelas: 'Kelas 9', jurusanPeminatan: 'Umum', waliKelasNama: 'Nurhidayati, S.Pd', ruangan: 'R. 301', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 30 },
  { id: 'rom-9ut', namaRombel: 'IX - Utsman bin Affan', tingkatKelas: 'Kelas 9', jurusanPeminatan: 'Umum', waliKelasNama: 'Giar Hermawan, S.Kom', ruangan: 'R. 302', kurikulum: 'Kurikulum Merdeka', tahunAjaran: '2026/2027', semester: 'Ganjil', kapasitas: 30 }
];

export const INITIAL_SISWA: Siswa[] = [
  {
    id: 'sis-kanza-01',
    nisn: '0125269826',
    nis: '25260045',
    nik: '3276036310120001',
    nama: 'KANZA ZAHIRA HUMAIRAH',
    kelas: 'VII - Ibnu Khaldun',
    tingkatKelas: 'Kelas 7',
    jenisKelamin: 'P',
    tempatLahir: 'JAKARTA',
    tanggalLahir: '2012-10-23',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: 1,
    alamat: 'Jl. Raya Pasir Putih Perum Bumi Agung Residence Blok B No. 2, Sawangan, Depok',
    alamatLengkap: 'Jl. Raya Pasir Putih Perum Bumi Agung Residence Blok B No. 2, Sawangan, Kota Depok, Jawa Barat',
    rtRw: '003/006',
    kelurahan: 'Pasir Putih',
    kecamatan: 'Sawangan',
    kota: 'Kota Depok',
    provinsi: 'Jawa Barat',
    kodePos: '16519',
    teleponRumah: '082129152188',
    teleponWali: '082129152188',
    asalSekolah: 'SD INSAN NURUL FIKRI',
    diterimaDiKelas: 'VII',
    diterimaTanggal: '01 Juli 2025',
    namaAyah: 'HADI MULYONO',
    pekerjaanAyah: 'Karyawan Swasta',
    namaIbu: 'USWATUN KHASANAH',
    pekerjaanIbu: 'Wiraswasta',
    namaWali: 'HADI MULYONO',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-0125269826',
    email: 'kanza.zahira@gmail.com',
    username: 'kanza.zahira',
    password: 'password123'
  },
  {
    id: 'sis-zhifani-01',
    nisn: '3117517009',
    nis: '24250034',
    nik: '3276035405110002',
    nama: 'Zhifani Lhatisya',
    kelas: 'VIII (delapan)',
    tingkatKelas: 'Kelas 8',
    jenisKelamin: 'P',
    tempatLahir: 'Depok',
    tanggalLahir: '2011-05-14',
    agama: 'Islam',
    statusKeluarga: 'Anak Kandung',
    anakKe: 1,
    alamat: 'Jl. Kemang RT.03 RW.06 Kel. Pasir Putih Kec. Sawangan, Depok',
    alamatLengkap: 'Jl. Kemang RT.03 RW.06 Kel. Pasir Putih Kec. Sawangan, Kota Depok, Jawa Barat',
    rtRw: '003/006',
    kelurahan: 'Pasir Putih',
    kecamatan: 'Sawangan',
    kota: 'Kota Depok',
    provinsi: 'Jawa Barat',
    kodePos: '16519',
    teleponRumah: '085281752123',
    teleponWali: '085281752123',
    asalSekolah: 'SD ISLAM TERPADU AL FAKHIR',
    diterimaDiKelas: 'VII',
    diterimaTanggal: '15 Juli 2024',
    namaAyah: 'LUKMAN HAKIM',
    pekerjaanAyah: 'Wiraswasta',
    namaIbu: 'SITI NURJANAH',
    pekerjaanIbu: 'Ibu Rumah Tangga',
    namaWali: 'LUKMAN HAKIM',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3117517009',
    email: 'zhifani.lhatisya@gmail.com',
    username: 'zhifani.lhatisya',
    password: 'password123'
  },
  {
    id: 'sis-001',
    nisn: '117899483',
    nis: '10200',
    nik: '3276031101120000',
    nama: 'ALIA DINA SYAHIRA',
    kelas: 'IX - Utsman bin Affan',
    jenisKelamin: 'P',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2013-01-10',
    agama: 'Islam',
    alamat: 'Kp. Kekupu RT. 03 RW. 08 Kel. Pasir Putih, Kec. Sawangan, Kota Depok',
    alamatLengkap: 'Kp. Kekupu RT. 03 RW. 08 Kel. Pasir Putih, Kec. Sawangan, Kota Depok, Jawa Barat',
    rtRw: '03/08',
    kelurahan: 'Pasir Putih',
    kecamatan: 'Sawangan',
    kota: 'Kota Depok',
    provinsi: 'Jawa Barat',
    kodePos: '16519',
    namaAyah: 'Muhammad',
    namaIbu: 'Siti Rahmah',
    namaWali: 'Muhammad',
    teleponWali: '081280020182',
    asalSekolah: 'SDIT Nurul Fikri',
    anakKe: 1,
    jumlahSaudara: 2,
    beratBadan: 42,
    tinggiBadan: 150,
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-117899483',
    email: 'aliadina.syahira@gmail.com',
    username: 'alia.syahira',
    password: 'password123'
  },
  {
    id: 'sis-002',
    nisn: '122600683',
    nis: '10209',
    nik: '3276031101120009',
    nama: 'Alya Salsabila Amani',
    kelas: 'IX - Utsman bin Affan',
    jenisKelamin: 'P',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2013-03-15',
    agama: 'Islam',
    alamat: 'Aryatama Regency 3 Blok C1 No.3',
    alamatLengkap: 'Aryatama Regency 3 Blok C1 No.3 RT. 02/05 Kel. Gandaria Utara, Kec. Kebayoran Baru, Kota Jakarta Selatan, DKI Jakarta',
    rtRw: '02/05',
    kelurahan: 'Gandaria Utara',
    kecamatan: 'Kebayoran Baru',
    kota: 'Kota Jakarta Selatan',
    provinsi: 'DKI Jakarta',
    kodePos: '12140',
    namaAyah: 'Amani Hidayat',
    namaIbu: 'Nurul Hidayah',
    namaWali: 'Amani Hidayat',
    teleponWali: '081398765432',
    asalSekolah: 'SMP Negeri 1',
    anakKe: 2,
    jumlahSaudara: 1,
    beratBadan: 40,
    tinggiBadan: 148,
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-122600683',
    email: 'alyasalsabila.amani@gmail.com',
    username: 'alya.salsabila',
    password: 'password123'
  },
  {
    id: 'sis-000',
    nisn: '123901126',
    nis: '10210',
    nik: '3276032808100109',
    nama: 'Azahra Habibatul Kamilah',
    kelas: 'IX - Umar bin Khattab',
    jenisKelamin: 'P',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2011-05-15',
    agama: 'Islam',
    alamat: 'Jl. Raya Pasir Putih RT. 04 RW. 04 Kel. Pasir Putih, Kec. Sawangan, Kota Depok',
    alamatLengkap: 'Jl. Raya Pasir Putih RT. 04 RW. 04 Kel. Pasir Putih, Kec. Sawangan, Kota Depok, Jawa Barat',
    rtRw: '04/04',
    kelurahan: 'Pasir Putih',
    kecamatan: 'Sawangan',
    kota: 'Kota Depok',
    provinsi: 'Jawa Barat',
    kodePos: '16519',
    namaAyah: 'Ahmad Kamil',
    namaIbu: 'Fatimah',
    namaWali: 'Ahmad Kamil',
    teleponWali: '081299998888',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-123901126',
    email: 'azahra.habibatul@gmail.com',
    username: 'giarhermawan.gh',
    password: 'password123'
  },
  {
    id: 'sis-101',
    nisn: '3109281001',
    nis: '10201',
    nik: '3276031101120001',
    nama: 'Ahmad Fauzan Al-Fikri',
    kelas: 'IX - Utsman bin Affan',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta Selatan',
    tanggalLahir: '2013-05-12',
    agama: 'Islam',
    alamat: 'Jl. Senopati No. 45',
    namaWali: 'H. Abdullah',
    teleponWali: '081234567890',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3109281001',
    email: 'ahmad.fauzan.fikri@gmail.com',
    username: 'ahmad.fauzan',
    password: 'password123'
  },
  {
    id: 'sis-102',
    nisn: '3109281002',
    nis: '10202',
    nik: '3276031202120002',
    nama: 'Nabila Zahra Maharani',
    kelas: 'IX - Utsman bin Affan',
    jenisKelamin: 'P',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2013-08-20',
    agama: 'Islam',
    alamat: 'Jl. Radio Dalam Raya No. 12',
    namaWali: 'Dedi Kurniawan',
    teleponWali: '081345678901',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3109281002',
    email: 'nabila.zahra.maharani@gmail.com',
    username: 'nabila.zahra',
    password: 'password123'
  },
  {
    id: 'sis-103',
    nisn: '3109281003',
    nis: '10203',
    nik: '3276031503120003',
    nama: 'Rizky Ramadhan Putra',
    kelas: 'VII - Utsman bin Affan',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2013-07-15',
    agama: 'Islam',
    alamat: 'Jl. Panglima Polim V No. 8',
    namaWali: 'Budi Santoso',
    teleponWali: '081456789012',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3109281003',
    email: 'rizky.ramadhan.putra@gmail.com',
    username: 'rizky.ramadhan',
    password: 'password123'
  },
  {
    id: 'sis-104',
    nisn: '3109281004',
    nis: '10204',
    nik: '3276031804110004',
    nama: 'Salsabila Putri Amalia',
    kelas: 'VII - Utsman bin Affan',
    jenisKelamin: 'P',
    tempatLahir: 'Depok',
    tanggalLahir: '2012-11-03',
    agama: 'Islam',
    alamat: 'Jl. Fatmawati Raya No. 99',
    namaWali: 'Joko Widodo',
    teleponWali: '081567890123',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3109281004',
    email: 'salsabila.putri.amalia@gmail.com',
    username: 'salsabila.putri',
    password: 'password123'
  },
  {
    id: 'sis-105',
    nisn: '3109281005',
    nis: '9201',
    nik: '3276032005110005',
    nama: 'Dimas Anggara Pratama',
    kelas: 'VIII - Al Khawarizmi',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2012-02-14',
    agama: 'Islam',
    alamat: 'Jl. Cipete Raya No. 44',
    namaWali: 'Pratama Surya',
    teleponWali: '081678901234',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3109281005',
    email: 'dimas.anggara.pratama@gmail.com',
    username: 'dimas.anggara',
    password: 'password123'
  },
  {
    id: 'sis-106',
    nisn: '3109281006',
    nis: '9202',
    nik: '3276032206110006',
    nama: 'Aulia Rahmawati',
    kelas: 'VIII - Al Khawarizmi',
    jenisKelamin: 'P',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2012-09-09',
    agama: 'Islam',
    alamat: 'Jl. Darmawangsa III No. 10',
    namaWali: 'Herman',
    teleponWali: '081789012345',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3109281006',
    email: 'aulia.rahmawati@gmail.com',
    username: 'aulia.rahma',
    password: 'password123'
  },
  {
    id: 'sis-107',
    nisn: '3109281007',
    nis: '8201',
    nik: '3276032507100007',
    nama: 'Kevin Pratama Santoso',
    kelas: 'IX - Utsman bin Affan',
    jenisKelamin: 'L',
    tempatLahir: 'Bandung',
    tanggalLahir: '2011-04-05',
    agama: 'Islam',
    alamat: 'Jl. Kemang Selatan VIII No. 3',
    namaWali: 'Santoso Wijaya',
    teleponWali: '081890123456',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3109281007',
    email: 'kevin.pratama.santoso@gmail.com',
    username: 'kevin.pratama',
    password: 'password123'
  },
  {
    id: 'sis-108',
    nisn: '3109281008',
    nis: '8202',
    nik: '3276032808100008',
    nama: 'Zahra Aulia Salsabila',
    kelas: 'IX - Utsman bin Affan',
    jenisKelamin: 'P',
    tempatLahir: 'Jakarta',
    tanggalLahir: '2011-12-11',
    agama: 'Islam',
    alamat: 'Jl. Antasari No. 88',
    namaWali: 'M. Fikri',
    teleponWali: '081901234567',
    status: 'Aktif',
    fotoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    kodeBarcode: 'SIS-3109281008',
    email: 'zahra.aulia.salsabila@gmail.com',
    username: 'zahra.aulia',
    password: 'password123'
  }
];

export const INITIAL_GURU: Guru[] = [
  {
    id: 'gur-1',
    nip: '198205122005011002',
    nik: '3276015212820001',
    nama: 'Budi Santoso, S.Pd',
    mataPelajaran: 'Matematika Tingkat Lanjut',
    jabatan: 'Guru Madya / Wali Kelas VII-A',
    status: 'PNS',
    jenisKelamin: 'L',
    tempatLahir: 'Solo',
    tanggalLahir: '1982-12-05',
    email: 'budi.santoso@guru.sch.id',
    username: 'budi.santoso',
    password: 'password123',
    telepon: '081122334455',
    fotoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Pendidikan Permai No. 5'
  },
  {
    id: 'gur-2',
    nip: '198503202009032001',
    nik: '3276026003850002',
    nama: 'Siti Aminah, S.Pd',
    mataPelajaran: 'Bahasa Indonesia',
    jabatan: 'Guru Muda / Wali Kelas VII-B',
    status: 'PNS',
    jenisKelamin: 'P',
    tempatLahir: 'Yogyakarta',
    tanggalLahir: '1985-03-20',
    email: 'siti.aminah@guru.sch.id',
    username: 'siti.aminah',
    password: 'password123',
    telepon: '081133445566',
    fotoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Mawar Indah No. 18'
  },
  {
    id: 'gur-3',
    nip: '196812101994031003',
    nik: '3276041012680003',
    nama: 'Drs. H. Bambang Sutrisno',
    mataPelajaran: 'Ilmu Pengetahuan Alam (IPA)',
    jabatan: 'Guru Senior / Wali Kelas VIII-A',
    status: 'PNS',
    jenisKelamin: 'L',
    tempatLahir: 'Semarang',
    tanggalLahir: '1968-12-10',
    email: 'bambang.sutrisno@guru.sch.id',
    username: 'bambang.sutrisno',
    password: 'password123',
    telepon: '081144556677',
    fotoUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Cempaka Putih No. 22'
  },
  {
    id: 'gur-4',
    nip: '198305122008011003',
    nik: '3276031205830003',
    nama: 'Ustadz H. Abdullah, Lc., M.Ag',
    mataPelajaran: "Al-Qur'an & Tahfidz",
    jabatan: 'Guru Pembina Tahfidz / Guru Al-Qur\'an',
    status: 'PNS',
    jenisKelamin: 'L',
    tempatLahir: 'Yogyakarta',
    tanggalLahir: '1983-05-12',
    email: 'abdullah@guru.sch.id',
    username: 'abdullah',
    password: 'password123',
    telepon: '081333445577',
    fotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Pesantren No. 10'
  },
  {
    id: 'gur-5',
    nip: '199004152014022002',
    nik: '3276055504900004',
    nama: 'Rina Marlina, M.Pd',
    mataPelajaran: 'Bahasa Inggris',
    jabatan: 'Guru Ahli Pertama',
    status: 'GTY',
    jenisKelamin: 'P',
    tempatLahir: 'Bogor',
    tanggalLahir: '1990-04-15',
    email: 'rina.marlina@guru.sch.id',
    username: 'rina.marlina',
    password: 'password123',
    telepon: '081155667788',
    fotoUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Bogor Raya No. 40'
  },
  {
    id: 'gur-6',
    nip: '198808222011011001',
    nik: '3276062208880005',
    nama: 'Eko Prasetyo, S.Pd',
    mataPelajaran: 'PJOK',
    jabatan: 'Guru Pembina Olahraga',
    status: 'PNS',
    jenisKelamin: 'L',
    tempatLahir: 'Malang',
    tanggalLahir: '1988-08-22',
    email: 'eko.prasetyo@guru.sch.id',
    username: 'eko.prasetyo',
    password: 'password123',
    telepon: '081166778899',
    fotoUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Olahraga No. 7'
  },
  {
    id: 'gur-7',
    nip: '198204102010011010',
    nik: '3276010410820010',
    nama: 'Giar Hermawan, S.Kom',
    mataPelajaran: 'Informatika',
    jabatan: 'Guru TIK / Wali Kelas IX - Utsman bin Affan',
    status: 'GTY',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '1982-04-10',
    email: 'giar.hermawan@guru.sch.id',
    username: 'giar.hermawan',
    password: 'password123',
    telepon: '081298765432',
    fotoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Merdeka No. 10'
  },
  {
    id: 'gur-8',
    nip: '198708252011011010',
    nik: '3276102508870010',
    nama: 'Agus Setiawan, S.Pd',
    mataPelajaran: 'Sejarah & IPS',
    jabatan: 'Guru Mata Pelajaran',
    status: 'PNS',
    jenisKelamin: 'L',
    tempatLahir: 'Cirebon',
    tanggalLahir: '1987-08-25',
    email: 'agus.setiawan@guru.sch.id',
    username: 'agus.setiawan',
    password: 'password123',
    telepon: '081000112244',
    fotoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Pahlawan No. 12'
  },
  {
    id: 'gur-9',
    nip: '199406302019022011',
    nik: '3276113006940011',
    nama: 'Putri Melati, S.Sn',
    mataPelajaran: 'Seni Budaya & Prakarya',
    jabatan: 'Guru Seni',
    status: 'PNS',
    jenisKelamin: 'P',
    tempatLahir: 'Bali',
    tanggalLahir: '1994-06-30',
    email: 'putri.melati@guru.sch.id',
    username: 'putri.melati',
    password: 'password123',
    telepon: '081111223355',
    fotoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Seniman No. 8'
  },
  {
    id: 'gur-10',
    nip: '198403192009011012',
    nik: '3276121903840012',
    nama: 'Dr. H. M. Fauzi, M.Pd.I',
    mataPelajaran: 'Pendidikan Agama Islam (PAI)',
    jabatan: 'Guru PAI',
    status: 'PNS',
    jenisKelamin: 'L',
    tempatLahir: 'Padang',
    tanggalLahir: '1984-03-19',
    email: 'm.fauzi@guru.sch.id',
    username: 'm.fauzi',
    password: 'password123',
    telepon: '081222334466',
    fotoUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Baiturrahman No. 3'
  },
  {
    id: 'gur-11',
    nip: '199510122020021013',
    nik: '3276131210950013',
    nama: 'Rian Hidayat, S.Pd',
    mataPelajaran: 'PKn',
    jabatan: 'Guru PKn',
    status: 'PNS',
    jenisKelamin: 'L',
    tempatLahir: 'Palembang',
    tanggalLahir: '1995-10-12',
    email: 'rian.hidayat@guru.sch.id',
    username: 'rian.hidayat',
    password: 'password123',
    telepon: '081333445578',
    fotoUrl: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Merdeka No. 45'
  },
  {
    id: 'gur-12',
    nip: '198804152011012014',
    nik: '3276141504880014',
    nama: 'Dr. Retno Wulandari, M.Si',
    mataPelajaran: 'Kimia Tingkat Lanjut',
    jabatan: 'Guru Kimia',
    status: 'PNS',
    jenisKelamin: 'P',
    tempatLahir: 'Yogyakarta',
    tanggalLahir: '1988-04-15',
    email: 'retno.wulandari@guru.sch.id',
    username: 'retno.wulandari',
    password: 'password123',
    telepon: '081444556689',
    fotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Sains No. 19'
  },
  {
    id: 'gur-13',
    nip: '199211082017021015',
    nik: '3276150811920015',
    nama: 'Fajar Nugraha, S.Pd',
    mataPelajaran: 'Ekonomi & IPS',
    jabatan: 'Guru Ekonomi',
    status: 'PNS',
    jenisKelamin: 'L',
    tempatLahir: 'Malang',
    tanggalLahir: '1992-11-08',
    email: 'fajar.nugraha@guru.sch.id',
    username: 'fajar.nugraha',
    password: 'password123',
    telepon: '081555667790',
    fotoUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Ekonomi No. 21'
  },
  {
    id: 'gur-14',
    nip: '199302142018022009',
    nik: '3276091402930009',
    nama: 'Nurul Hidayah, S.Psi',
    mataPelajaran: 'Bimbingan Konseling (BK)',
    jabatan: 'Guru BK',
    status: 'PNS',
    jenisKelamin: 'P',
    tempatLahir: 'Bogor',
    tanggalLahir: '1993-02-14',
    email: 'nurul.hidayah@guru.sch.id',
    username: 'nurul.hidayah',
    password: 'password123',
    telepon: '081999001133',
    fotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Melati No. 9'
  },
  {
    id: 'gur-15',
    nip: '199004052014022007',
    nik: '3276070504900007',
    nama: 'Rina Marlina, S.Pd',
    mataPelajaran: 'Biologi & IPA',
    jabatan: 'Guru Mata Pelajaran',
    status: 'PNS',
    jenisKelamin: 'P',
    tempatLahir: 'Bandung',
    tanggalLahir: '1990-04-05',
    email: 'rina.marlina2@guru.sch.id',
    username: 'rina.marlina2',
    password: 'password123',
    telepon: '081777889911',
    fotoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    alamatLengkap: 'Jl. Biologi No. 14'
  }
];

export const INITIAL_STAF: Staf[] = [
  {
    id: 'staf-keuangan',
    nik: '3276034211900999',
    nama: 'Tim Keuangan & Tata Usaha',
    bagian: 'Bendahara / Keuangan',
    email: 'keuangan@smpislammodernalfakhir.sch.id',
    username: 'keuangan',
    password: 'keuangan123',
    telepon: '081382083749',
    jenisKelamin: 'P',
    tempatLahir: 'Jakarta',
    tanggalLahir: '1992-05-10',
    status: 'Tetap',
    alamatLengkap: 'Jl. Pendidikan No. 123',
    fotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'staf-1',
    nik: '3276034211900002',
    nama: 'Nurhidayati, S.Pd',
    bagian: 'Bendahara / Keuangan',
    email: 'nurhidayati.s106@admin.smp.belajar.id',
    username: 'nurhidayati',
    password: 'password',
    telepon: '081382083748',
    jenisKelamin: 'P',
    tempatLahir: 'Jakarta',
    tanggalLahir: '1990-11-02',
    status: 'Tetap',
    alamatLengkap: 'Jl. Kebayoran Lama No. 15',
    fotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'staf-2',
    nik: '3276031205880001',
    nama: 'Dedi Kurniawan',
    bagian: 'Tata Usaha',
    email: 'dedi.kurniawan@staf.sch.id',
    username: 'dedi.kurniawan',
    password: 'password123',
    telepon: '081312345678',
    jenisKelamin: 'L',
    tempatLahir: 'Jakarta',
    tanggalLahir: '1988-05-12',
    status: 'Tetap',
    alamatLengkap: 'Jl. Mangga Besar No. 8',
    fotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'staf-3',
    nik: '3276045009920003',
    nama: 'Sri Lestari',
    bagian: 'Perpustakaan',
    email: 'sri.lestari@staf.sch.id',
    username: 'sri.lestari',
    password: 'password123',
    telepon: '081398765432',
    jenisKelamin: 'P',
    tempatLahir: 'Surakarta',
    tanggalLahir: '1992-09-10',
    status: 'Tetap',
    alamatLengkap: 'Jl. Pustaka Indah No. 4',
    fotoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'staf-4',
    nik: '3276011102850004',
    nama: 'Joko Widodo',
    bagian: 'Sarana & Prasarana (TUK)',
    email: 'joko.widodo@staf.sch.id',
    username: 'joko.widodo',
    password: 'password123',
    telepon: '081355557788',
    jenisKelamin: 'L',
    tempatLahir: 'Solo',
    tanggalLahir: '1985-02-11',
    status: 'Tetap',
    alamatLengkap: 'Jl. Pembangunan No. 9',
    fotoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'
  }
];

export const INITIAL_ABSENSI_GURU: AbsensiGuru[] = [
  {
    id: 'abg-iz-001',
    guruId: 'gur-2',
    guruNama: 'Siti Aminah, S.Pd',
    tanggal: '2026-09-02',
    status: 'Izin',
    kategoriIzin: 'Cuti Tahunan',
    keteranganIzin: 'Menghadiri wisuda putri sulung di Universitas Indonesia.',
    statusIzin: 'Pending',
    disetujuiOleh: '',
    tanggalPersetujuan: '',
    metodeIn: 'Manual'
  },
  {
    id: 'abg-iz-002',
    guruId: 'gur-4',
    guruNama: 'Ahmad Fauzi, S.Pd.I',
    tanggal: '2026-09-01',
    status: 'Sakit',
    kategoriIzin: 'Sakit',
    keteranganIzin: 'Demam tinggi dan flu, istirahat dokter selama 2 hari.',
    statusIzin: 'Pending',
    disetujuiOleh: '',
    tanggalPersetujuan: '',
    metodeIn: 'Manual'
  },
  {
    id: 'abg-iz-003',
    guruId: 'gur-5',
    guruNama: 'Eko Prasetyo, S.Pd',
    tanggal: '2026-08-30',
    status: 'Hadir',
    kategoriIzin: 'Dinas Luar',
    keteranganIzin: 'Mendampingi kontingen O2SN Tingkat Provinsi DKI Jakarta.',
    statusIzin: 'Disetujui',
    disetujuiOleh: 'Dr. H. Ahmad Dahlan, M.Pd.',
    tanggalPersetujuan: '2026-08-29',
    lokasiIn: 'Dinas Luar',
    metodeIn: 'Manual'
  },
  {
    id: 'abg-iz-004',
    guruId: 'staf-2',
    guruNama: 'Dedi Kurniawan',
    tanggal: '2026-09-03',
    status: 'Izin',
    kategoriIzin: 'Izin Keperluan Mendesak',
    keteranganIzin: 'Pengurusan berkas kependudukan dan sertifikasi tanah keluarga di luar kota.',
    statusIzin: 'Pending',
    disetujuiOleh: '',
    tanggalPersetujuan: '',
    metodeIn: 'Manual'
  }
];

export const INITIAL_ABSENSI_SISWA_HARIAN: AbsensiSiswaHarian[] = [
  {
    id: 'abh-iz-001',
    siswaId: 'sis-102',
    tanggal: '2026-09-01',
    status: 'Sakit',
    kategoriIzin: 'Sakit',
    keterangan: 'Sakit tifus, surat dokter terlampir rawat inap di RS Fatmawati.',
    statusIzin: 'Pending',
    disetujuiOleh: '',
    tanggalPersetujuan: '',
    tipeScan: 'Masuk',
    metodeScan: 'Manual'
  },
  {
    id: 'abh-iz-002',
    siswaId: 'sis-105',
    tanggal: '2026-09-02',
    status: 'Izin',
    kategoriIzin: 'Dispensasi Lomba',
    keterangan: 'Mewakili sekolah dalam Olimpiade Sains Nasional (OSN) Matematika Tingkat Kota.',
    statusIzin: 'Pending',
    disetujuiOleh: '',
    tanggalPersetujuan: '',
    tipeScan: 'Masuk',
    metodeScan: 'Manual'
  },
  {
    id: 'abh-iz-003',
    siswaId: 'sis-107',
    tanggal: '2026-08-31',
    status: 'Izin',
    kategoriIzin: 'Izin Pribadi',
    keterangan: 'Menghadiri pemakaman kakek di Bandung Jawa Barat.',
    statusIzin: 'Disetujui',
    disetujuiOleh: 'Dr. H. Ahmad Dahlan, M.Pd.',
    tanggalPersetujuan: '2026-08-30',
    tipeScan: 'Masuk',
    metodeScan: 'Manual'
  }
];

export const INITIAL_ABSENSI_SISWA_KELAS: AbsensiSiswaKelas[] = [];

export const INITIAL_BANK_SOAL: BankSoal[] = [...DEFAULT_SAS_BANK_SOAL];

export const INITIAL_UJIAN: UjianCBT[] = [
  {
    id: 'uj-sas-info-01',
    bankSoalId: 'bs-sas-informatika-01',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Informatika — Semua Kelas',
    mataPelajaran: 'Informatika',
    kelasTarget: 'Semua Kelas',
    waktuMulai: '2026-11-30T07:30:00',
    waktuSelesai: '2026-11-30T14:00:00',
    durasiMenit: 90,
    acakSoal: true,
    modeAntiCheat: true,
    status: 'Aktif'
  },
  {
    id: 'uj-sas-pabp-01',
    bankSoalId: 'bs-sas-pabp-01',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil PABP — Semua Kelas',
    mataPelajaran: 'Pendidikan Agama Islam & Budi Pekerti',
    kelasTarget: 'Semua Kelas',
    waktuMulai: '2026-11-30T07:30:00',
    waktuSelesai: '2026-11-30T14:00:00',
    durasiMenit: 90,
    acakSoal: true,
    modeAntiCheat: true,
    status: 'Aktif'
  },
  {
    id: 'uj-sas-mat-01',
    bankSoalId: 'bs-sas-matematika-01',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Matematika — Semua Kelas',
    mataPelajaran: 'Matematika',
    kelasTarget: 'Semua Kelas',
    waktuMulai: '2026-12-01T07:30:00',
    waktuSelesai: '2026-12-01T14:00:00',
    durasiMenit: 90,
    acakSoal: true,
    modeAntiCheat: true,
    status: 'Aktif'
  },
  {
    id: 'uj-ai-info-01',
    bankSoalId: 'bs-1795060599871',
    judulUjian: 'AI Bank Soal: Informatika - Strutur Data',
    mataPelajaran: 'Informatika',
    kelasTarget: 'Semua Kelas',
    waktuMulai: '2026-11-29T07:30:00',
    waktuSelesai: '2026-11-30T16:00:00',
    durasiMenit: 60,
    acakSoal: true,
    modeAntiCheat: true,
    status: 'Aktif'
  },
  {
    id: 'uj-ai-info-02',
    bankSoalId: 'bs-1795613726857',
    judulUjian: 'AI Bank Soal: Informatika - struktur data',
    mataPelajaran: 'Informatika',
    kelasTarget: 'Semua Kelas',
    waktuMulai: '2026-11-29T07:30:00',
    waktuSelesai: '2026-11-30T16:00:00',
    durasiMenit: 60,
    acakSoal: true,
    modeAntiCheat: true,
    status: 'Aktif'
  },
  {
    id: 'uj-mat-lanjut-01',
    bankSoalId: 'bs-matematika-tingkat-lanjut-01',
    judulUjian: 'SAS: Matematika Tingkat Lanjut - Aljabar & Geometri',
    mataPelajaran: 'Matematika Tingkat Lanjut',
    kelasTarget: 'Semua Kelas',
    waktuMulai: '2026-12-01T07:30:00',
    waktuSelesai: '2026-12-01T14:00:00',
    durasiMenit: 60,
    acakSoal: true,
    modeAntiCheat: true,
    status: 'Aktif'
  }
];

export const INITIAL_JADWAL_UJIAN: JadwalUjianItem[] = [
  // Hari 1: Senin, 30 November 2026
  {
    id: 'jdw-sas-01',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil PABP — Semua Kelas',
    mataPelajaran: 'PABP',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-11-30',
    jamMulai: '07:30',
    jamSelesai: '09:00',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Aktif'
  },
  {
    id: 'jdw-sas-02',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Bahasa Jepang — Semua Kelas',
    mataPelajaran: 'Bahasa Jepang',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-11-30',
    jamMulai: '09:15',
    jamSelesai: '10:45',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Aktif'
  },
  {
    id: 'jdw-sas-03',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Seni Budaya — Semua Kelas',
    mataPelajaran: 'Seni Budaya',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-11-30',
    jamMulai: '10:45',
    jamSelesai: '12:15',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Aktif'
  },
  // Hari 2: Selasa, 01 Desember 2026
  {
    id: 'jdw-sas-04',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Matematika — Semua Kelas',
    mataPelajaran: 'Matematika',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-01',
    jamMulai: '07:30',
    jamSelesai: '09:30',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  {
    id: 'jdw-sas-05',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Bahasa Korea — Semua Kelas',
    mataPelajaran: 'Bahasa Korea',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-01',
    jamMulai: '09:45',
    jamSelesai: '11:15',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  {
    id: 'jdw-sas-06',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Pendidikan Pancasila — Semua Kelas',
    mataPelajaran: 'Pendidikan Pancasila',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-01',
    jamMulai: '11:15',
    jamSelesai: '12:45',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  // Hari 3: Rabu, 02 Desember 2026
  {
    id: 'jdw-sas-07',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil IPA — Semua Kelas',
    mataPelajaran: 'IPA',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-02',
    jamMulai: '07:30',
    jamSelesai: '09:30',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  {
    id: 'jdw-sas-08',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Bahasa Arab — Semua Kelas',
    mataPelajaran: 'Bahasa Arab',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-02',
    jamMulai: '09:50',
    jamSelesai: '11:20',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  // Hari 4: Kamis, 03 Desember 2026
  {
    id: 'jdw-sas-09',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Bahasa Indonesia — Semua Kelas',
    mataPelajaran: 'Bahasa Indonesia',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-03',
    jamMulai: '07:30',
    jamSelesai: '09:30',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  {
    id: 'jdw-sas-10',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil TIK — Semua Kelas',
    mataPelajaran: 'TIK',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-03',
    jamMulai: '09:50',
    jamSelesai: '11:20',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  // Hari 5: Jum'at, 04 Desember 2026
  {
    id: 'jdw-sas-11',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil IPS — Semua Kelas',
    mataPelajaran: 'IPS',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-04',
    jamMulai: '07:30',
    jamSelesai: '09:30',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  {
    id: 'jdw-sas-12',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Fiqih — Semua Kelas',
    mataPelajaran: 'Fiqih',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-04',
    jamMulai: '09:50',
    jamSelesai: '11:20',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  // Hari 6: Senin, 07 Desember 2026
  {
    id: 'jdw-sas-13',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Bahasa Inggris — Semua Kelas',
    mataPelajaran: 'Bahasa Inggris',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-07',
    jamMulai: '07:30',
    jamSelesai: '09:30',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  {
    id: 'jdw-sas-14',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Bahasa Sunda — Semua Kelas',
    mataPelajaran: 'Bahasa Sunda',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-07',
    jamMulai: '09:45',
    jamSelesai: '11:15',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  },
  {
    id: 'jdw-sas-15',
    ujianId: '',
    judulUjian: 'Sumatif Akhir Semester (SAS) Ganjil Kewirausahaan — Semua Kelas',
    mataPelajaran: 'Kewirausahaan',
    tingkatKelas: 'Semua Tingkat',
    rombel: 'Semua Rombel',
    kelasTarget: 'Semua Kelas',
    tanggal: '2026-12-07',
    jamMulai: '11:15',
    jamSelesai: '12:45',
    ruang: 'Ruang 1 - 12',
    pengawas: '-',
    status: 'Mendatang'
  }
];

export const INITIAL_ADMINISTRASI: AdministrasiGuru[] = [];

export const INITIAL_TAGIHAN: TagihanKeuangan[] = [];

export const INITIAL_TRANSAKSI: TransaksiKeuangan[] = [];

export const INITIAL_FONNTE_CONFIG: FonnteConfig = {
  apiKey: 'FONNTE_EDU_TOKEN_2026_SMP_MODERN_AL_FAKHIR',
  senderName: 'SMP Modern Al Fakhir',
  enabled: true,
  autoSendAbsensi: true,
  autoSendKeuangan: true,
  autoSendPerizinan: true,
  templateAbsensiMasuk: `*PRESENSI SEKOLAH - NOTIFIKASI MASUK*

Yth. Bapak/Ibu Wali dari *{NAMA_SISWA}* (*Kelas {KELAS}*),

Kami menginformasikan bahwa siswa/i atas nama *{NAMA_SISWA}* telah *HADIR & MELAKUKAN PRESENSI MASUK* di sekolah pada:
🗓 Tanggal: *{TANGGAL}*
⏰ Jam Scan: *{JAM_SCAN} WIB*
📍 Status: *Hadir Tepat Waktu*

Terima kasih atas perhatian dan kerja sama Bapak/Ibu Wali Murid.

_{NAMA_SEKOLAH}_`,
  templateAbsensiPulang: `*PRESENSI SEKOLAH - NOTIFIKASI PULANG*

Yth. Bapak/Ibu Wali dari *{NAMA_SISWA}* (*Kelas {KELAS}*),

Kami menginformasikan bahwa siswa/i atas nama *{NAMA_SISWA}* telah *SELESAI KBM & PRESENSI PULANG* dari sekolah pada:
🗓 Tanggal: *{TANGGAL}*
⏰ Jam Scan: *{JAM_SCAN} WIB*
📍 Status: *Sudah Pulang*

Terima kasih dan selamat beristirahat.

_{NAMA_SEKOLAH}_`,
  templateReminder: `Yth. Bapak/Ibu Wali dari {NAMA_SISWA} ({KELAS}),

Menginformasikan tagihan :
- No. Invoice   : {NO_INVOICE}
- {TAGIHAN} : Rp {NOMINAL}
- Jatuh tempo   : {JATUH_TEMPO}
- Status saat ini : {STATUS}.

Mohon dapat melakukan pembayaran melalui Rekening Kasir Sekolah / QRIS / Transfer Bank :
- {BANK_VA_NAME}
- No. Rek/VA : {BANK_VA_NUMBER}
- a.n {BANK_VA_OWNER}

Terima kasih atas perhatian Bapak/Ibu.
- Bendahara {NAMA_SEKOLAH}`,
  templateReceipt: `Yth. Bapak/Ibu Wali dari {NAMA_SISWA} ({KELAS}),

Terima kasih, pembayaran {TAGIHAN} sebesar Rp {NOMINAL} telah KAMI TERIMA dengan baik pada {TANGGAL_BAYAR}.
No. Bukti / Transaksi: {NO_TRANSAKSI}
Metode: {METODE_BAYAR}

Status Tagihan: LUNAS.
- Bendahara {NAMA_SEKOLAH}`
};

export const INITIAL_SCHOOL_SETTINGS: SchoolSettings = {
  namaSekolah: 'SMP ISLAM MODERN AL FAKHIR',
  npsn: '70048660',
  bentukPendidikan: 'SMP',
  statusSekolah: 'Swasta',
  akreditasi: 'A (Unggul)',
  alamat: 'Kp. Kekupu RT. 003 RW. 006',
  rtRw: '003 / 006',
  kelurahan: 'Pasir Putih',
  kecamatan: 'Kec. Sawangan',
  kotaKabupaten: 'Kota Depok',
  provinsi: 'Prov. Jawa Barat',
  kodePos: '16519',
  telepon: '082129152188',
  email: 'smpialfakhir@gmail.com',
  website: 'http://www.smpialfakhir.sch.id/',
  kepalaSekolah: 'Nurhidayati',
  nipKepalaSekolah: '-',
  teleponKepsek: '082129152188',
  tahunAjaran: '2025/2026',
  semesterAktif: 'Genap',
  logoUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><g transform="translate(100,100)"><polygon points="0,-88 25.7,-62 62,-62 62,-25.7 88,0 62,25.7 62,62 25.7,62 0,88 -25.7,62 -62,62 -62,25.7 -88,0 -62,-25.7 -62,-62 -25.7,-62" fill="%23ffffff" stroke="%230d9488" stroke-width="5" stroke-linejoin="round"/><circle cx="0" cy="0" r="58" fill="%230f766e" stroke="%23fbbf24" stroke-width="2.5"/><circle cx="0" cy="-26" r="3.5" fill="%23fbbf24"/><path d="M-24 -2 Q0 -26 24 -2 L15 5 Q0 -12 -15 5 Z" fill="%23fbbf24"/><path d="M-28 5 Q0 15 28 5 L28 11 Q0 21 -28 11 Z" fill="%23ffffff"/><text x="0" y="27" font-size="6.5" font-family="Arial, sans-serif" font-weight="bold" fill="%23ffffff" text-anchor="middle" letter-spacing="0.4">SMP ISLAM MODERN</text><text x="0" y="40" font-size="10.5" font-family="Arial, sans-serif" font-weight="900" fill="%23fbbf24" text-anchor="middle" letter-spacing="0.6">AL FAKHIR</text></g></svg>',
  fonnteToken: 'FONNTE_EDU_TOKEN_2026_SMP_ISLAM_MODERN_AL_FAKHIR',
  fonnteConfig: INITIAL_FONNTE_CONFIG,
  jadwalPresensi: {
    jamMasuk: '07:00',
    jamToleransi: '07:15',
    jamPulang: '14:30',
    jamMasukGuru: '06:45',
    jamToleransiGuru: '07:00',
    jamPulangGuru: '15:00',
    hariKerja: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
    autoSwitchScanMode: true
  },
  googleSyncEmail: 'giarh0410@gmail.com',
  adminEmails: ['giarh0410@gmail.com'],
  googleSyncEnabled: false,
  googleSyncSpreadsheetId: '',
  googleSyncSpreadsheetUrl: '',
  googleSyncLastTime: '',
  googleSyncStatus: 'idle',
  bankVaName: 'Bank BRI',
  bankVaNumber: '1234-5678-9012-3456',
  bankVaOwner: 'SMP Islam Modern Al Fakhír',
  qrisUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg',
  namaAplikasi: 'Sisma Pro Integrated',
  namaYayasan: 'Yayasan Pendidikan Islam Al Fakhir',
  warnaUtama: '#0284c7',
  warnaSidebar: '#09152b',
  loginTitle: '',
  loginSubtitle: 'Masuk untuk mengakses sistem sekolah',
  loginKicker: 'Portal Akademik',
  loginShowYayasan: true,
  loginShowLogo: true,
  loginFooterText: 'Gie Technologi',
  loginBannerUrl: '',
  loginBannerMode: 'ambient',
  loginBannerTitle: 'Selamat Datang di Portal Akademik Terpadu',
  loginBannerSubtitle: 'Akses layanan absensi, ujian CBT, rapor digital, dan administrasi sekolah dalam satu platform.',
  loginBannerOverlayOpacity: 58
};

export const INITIAL_MAPEL: MataPelajaranItem[] = [
  { id: 'mapel-1', kodeMapel: 'MP-MAT-01', namaMapel: 'Matematika', kategori: 'Wajib Umum', tingkatKelas: 'Semua Tingkat', guruPengampuNama: 'Budi Santoso, S.Pd', alokasiJamPerMinggu: 4, kkm: 75, kurikulum: 'Kurikulum Merdeka', jadwalMengajar: [] },
  { id: 'mapel-2', kodeMapel: 'MP-BIN-02', namaMapel: 'Bahasa Indonesia', kategori: 'Wajib Umum', tingkatKelas: 'Semua Tingkat', guruPengampuNama: 'Siti Aminah, S.Pd', alokasiJamPerMinggu: 4, kkm: 75, kurikulum: 'Kurikulum Merdeka', jadwalMengajar: [] },
  { id: 'mapel-3', kodeMapel: 'MP-IPA-03', namaMapel: 'Ilmu Pengetahuan Alam (IPA)', kategori: 'Wajib Umum', tingkatKelas: 'Semua Tingkat', guruPengampuNama: 'Drs. H. Bambang Sutrisno', alokasiJamPerMinggu: 5, kkm: 75, kurikulum: 'Kurikulum Merdeka', jadwalMengajar: [] },
  { id: 'mapel-4', kodeMapel: 'MP-IPS-04', namaMapel: 'Ilmu Pengetahuan Sosial (IPS)', kategori: 'Wajib Umum', tingkatKelas: 'Semua Tingkat', guruPengampuNama: 'Rina Marlina, M.Pd', alokasiJamPerMinggu: 4, kkm: 70, kurikulum: 'Kurikulum Merdeka', jadwalMengajar: [] },
  { id: 'mapel-5', kodeMapel: 'MP-ENG-05', namaMapel: 'Bahasa Inggris', kategori: 'Wajib Umum', tingkatKelas: 'Semua Tingkat', guruPengampuNama: 'Rina Marlina, M.Pd', alokasiJamPerMinggu: 4, kkm: 75, kurikulum: 'Kurikulum Merdeka', jadwalMengajar: [] },
  { id: 'mapel-6', kodeMapel: 'MP-INF-06', namaMapel: 'Informatika', kategori: 'Wajib Umum', tingkatKelas: 'Semua Tingkat', guruPengampuNama: 'Giar Hermawan, S.Kom', alokasiJamPerMinggu: 2, kkm: 75, kurikulum: 'Kurikulum Merdeka', jadwalMengajar: [] }
];

export const INITIAL_TARIF_BIAYA: TarifBiaya[] = [
  { id: 'trf-1', namaBiaya: 'SPP Bulanan Kelas 7', tipe: 'spp', tingkatKelas: 'Kelas 7', nominal: 350000, periode: 'Bulanan', status: 'Aktif' },
  { id: 'trf-2', namaBiaya: 'SPP Bulanan Kelas 8 & 9', tipe: 'spp', tingkatKelas: 'Kelas 8', nominal: 375000, periode: 'Bulanan', status: 'Aktif' },
  { id: 'trf-3', namaBiaya: 'Uang Gedung & Pembangunan', tipe: 'ukt', tingkatKelas: 'Kelas 7', nominal: 2500000, periode: 'Sekali Bayar (Uang Masuk / UKT)', status: 'Aktif' },
  { id: 'trf-4', namaBiaya: 'Kegiatan Ekstrakurikuler', tipe: 'ekskul', tingkatKelas: 'Semua Tingkat', nominal: 100000, periode: 'Per Semester', status: 'Aktif' }
];

export const INITIAL_EKSKUL: EkstrakurikulerItem[] = [
  {
    id: 'eks-1',
    kodeEkskul: 'EKS-PRA-01',
    namaEkskul: 'Praja Muda Karana (Pramuka)',
    kategori: 'Kepanduan & Bela Negara',
    pembinaNama: 'Drs. H. Bambang Sutrisno',
    nipPembina: '197103251998021001',
    kontakPembina: '081234567803',
    hariLatihan: 'Jumat',
    jamMulai: '14:30',
    jamSelesai: '16:30',
    tempat: 'Lapangan Utama & Sanggar Pramuka',
    tingkatTarget: 'Semua Tingkat',
    kuotaMaksimal: 50,
    anggotaSiswaIds: ['sis-001', 'sis-002', 'sis-003'],
    status: 'Aktif',
    biayaIuran: 0,
    deskripsi: 'Kegiatan kepanduan, pembentukan karakter kepemimpinan, kemandirian, dan keterampilan survival outdoor.'
  },
  {
    id: 'eks-2',
    kodeEkskul: 'EKS-FUT-02',
    namaEkskul: 'Futsal & Sepak Bola',
    kategori: 'Olahraga',
    pembinaNama: 'Budi Santoso, S.Pd',
    nipPembina: '198005122005011002',
    kontakPembina: '081234567801',
    hariLatihan: 'Rabu',
    jamMulai: '15:30',
    jamSelesai: '17:30',
    tempat: 'Lapangan Futsal Al Fakhír',
    tingkatTarget: 'Semua Tingkat',
    kuotaMaksimal: 30,
    anggotaSiswaIds: ['sis-001', 'sis-004', 'sis-005'],
    status: 'Aktif',
    biayaIuran: 50000,
    deskripsi: 'Pelatihan teknik sepak bola & futsal modern, fisik, taktik tim, dan persiapan turnamen antarsekolah.'
  },
  {
    id: 'eks-3',
    kodeEkskul: 'EKS-ROB-03',
    namaEkskul: 'Robotik & Coding Club',
    kategori: 'Sains & Teknologi',
    pembinaNama: 'Rina Marlina, M.Pd',
    nipPembina: '198807192012012004',
    kontakPembina: '081234567804',
    hariLatihan: 'Kamis',
    jamMulai: '15:00',
    jamSelesai: '17:00',
    tempat: 'Laboratorium Komputer & STEM',
    tingkatTarget: 'Semua Tingkat',
    kuotaMaksimal: 25,
    anggotaSiswaIds: ['sis-002', 'sis-006'],
    status: 'Aktif',
    biayaIuran: 100000,
    deskripsi: 'Eksplorasi mikrokontroler Arduino, sensor IoT, robotika dasar, dan pengantar algoritma pemrograman.'
  },
  {
    id: 'eks-4',
    kodeEkskul: 'EKS-PMR-04',
    namaEkskul: 'Palang Merah Remaja (PMR)',
    kategori: 'Kepanduan & Bela Negara',
    pembinaNama: 'Siti Aminah, S.Pd',
    nipPembina: '198502102008012003',
    kontakPembina: '081234567802',
    hariLatihan: 'Sabtu',
    jamMulai: '08:00',
    jamSelesai: '10:00',
    tempat: 'Ruang UKS & Aula Serbaguna',
    tingkatTarget: 'Semua Tingkat',
    kuotaMaksimal: 35,
    anggotaSiswaIds: ['sis-003', 'sis-005'],
    status: 'Aktif',
    biayaIuran: 25000,
    deskripsi: 'Pelatihan pertolongan pertama pada kecelakaan (P3K), kesiapsiagaan bencana, dan penyuluhan kesehatan remaja.'
  },
  {
    id: 'eks-5',
    kodeEkskul: 'EKS-THF-05',
    namaEkskul: 'Tahfidz & Tilawah Al-Qur\'an',
    kategori: 'Keagamaan',
    pembinaNama: 'Mochamad Asroru Pahala, S.Pd.I',
    nipPembina: '199208152018011005',
    kontakPembina: '089539376516',
    hariLatihan: 'Senin',
    jamMulai: '15:00',
    jamSelesai: '16:30',
    tempat: 'Masjid Utama Al Fakhír',
    tingkatTarget: 'Semua Tingkat',
    kuotaMaksimal: 40,
    anggotaSiswaIds: ['sis-001', 'sis-002', 'sis-004', 'sis-006'],
    status: 'Aktif',
    biayaIuran: 0,
    deskripsi: 'Bimbingan hafalan Al-Qur\'an tartil metode mutqin, tajwid aplikatif, dan seni tilawah bersuara merdu.'
  },
  {
    id: 'eks-6',
    kodeEkskul: 'EKS-MSK-06',
    namaEkskul: 'Seni Musik & Saman / Hadroh',
    kategori: 'Seni & Budaya',
    pembinaNama: 'Aulia Safitri, S.Pd',
    nipPembina: '199504122020012007',
    kontakPembina: '081298765432',
    hariLatihan: 'Selasa',
    jamMulai: '15:00',
    jamSelesai: '16:45',
    tempat: 'Ruang Seni & Budaya Lt. 2',
    tingkatTarget: 'Semua Tingkat',
    kuotaMaksimal: 30,
    anggotaSiswaIds: ['sis-003', 'sis-004'],
    status: 'Aktif',
    biayaIuran: 35000,
    deskripsi: 'Pengembangan talenta vokal, instrumen musik akustik, rebana hadroh Islami, dan koreografi tarian Nusantara.'
  }
];

export const INITIAL_GAJI: GajiPembayaran[] = [
  {
    id: 'gaji-001',
    penerimaId: 'staf-101',
    penerimaNama: 'ALYA NABIYLA',
    penerimaTipe: 'staf',
    penerimaNipNik: '327601002010001',
    jabatan: 'ADMINISTRATION',
    bulan: 'Juli',
    tahun: '2026',
    gajiPokok: 2000000,
    tunjangan: 50000, // Tunjangan Fungsional
    tunjanganWalas: 70000, // TJ Walas
    tunjanganKetepatanWaktu: 50000, // Ketetapan Waktu
    tunjanganKehadiran: 50000, // TJ Kehadiran
    tunjanganPiket: 0, // Piket
    tunjanganExcessTime: 1000, // Exces Time
    potongan: 0,
    potonganDendaTerlambat: 10000, // Denda Terlambat < 30 Min
    potonganDendaTerlambatLebih: 1000, // Denda Terlambat > 30 Min
    potonganDendaLupaFinger: 1000, // Denda Lupa Finger
    potonganKoperasi: 26000, // Pot. Koperasi
    potonganKasBon: 20000, // Gaji Diambil Dimuka
    totalDiterima: 2163000, // Gaji Bersih
    tanggalBayar: '2026-07-28',
    metodePembayaran: 'Transfer Bank',
    status: 'Paid',
    penerimaRekening: 'BCA 8291029381'
  },
  {
    id: 'gaji-002',
    penerimaId: 'staf-102',
    penerimaNama: 'NOUFAL ZAINUDIN ZIDANE',
    penerimaTipe: 'staf',
    penerimaNipNik: '327601002010002',
    jabatan: 'IT ENGINEERING',
    bulan: 'Juli',
    tahun: '2026',
    gajiPokok: 4500000,
    tunjangan: 1000000, // Tunjangan Fungsional
    tunjanganWalas: 0,
    tunjanganKetepatanWaktu: 1170000, // Ketetapan Waktu
    tunjanganKehadiran: 910000, // TJ Kehadiran
    tunjanganPiket: 100000, // Piket
    tunjanganExcessTime: 0,
    potongan: 0,
    potonganDendaTerlambat: 0,
    potonganDendaTerlambatLebih: 0,
    potonganDendaLupaFinger: 0,
    potonganKoperasi: 0,
    potonganKasBon: 5233000, // Gaji Diambil Dimuka
    totalDiterima: 2447000, // Gaji Bersih
    tanggalBayar: '2026-07-28',
    metodePembayaran: 'Transfer Bank',
    status: 'Paid',
    penerimaRekening: 'Mandiri 137001928371'
  },
  {
    id: 'gaji-003',
    penerimaId: 'staf-103',
    penerimaNama: 'MUHAMMAD LUTHFI HAKIM',
    penerimaTipe: 'staf',
    penerimaNipNik: '327601002010003',
    jabatan: 'OPERATOR',
    bulan: 'Juli',
    tahun: '2026',
    gajiPokok: 2000000,
    tunjangan: 50000,
    tunjanganWalas: 50000,
    tunjanganKetepatanWaktu: 50000,
    tunjanganKehadiran: 50000,
    tunjanganPiket: 0,
    tunjanganExcessTime: 0,
    potongan: 0,
    potonganDendaTerlambat: 10000,
    potonganDendaTerlambatLebih: 0,
    potonganDendaLupaFinger: 0,
    potonganKoperasi: 26000,
    potonganKasBon: 20000,
    totalDiterima: 2144000,
    tanggalBayar: '2026-07-28',
    metodePembayaran: 'Transfer Bank',
    status: 'Paid',
    penerimaRekening: 'BRI 092819281726'
  },
  {
    id: 'gaji-004',
    penerimaId: 'gur-1',
    penerimaNama: 'MOCHAMAD ASRORU PAHALA, S.PD.I',
    penerimaTipe: 'guru',
    penerimaNipNik: '327601002010009',
    jabatan: 'GURU MATA PELAJARAN',
    bulan: 'Juli',
    tahun: '2026',
    gajiPokok: 1500000,
    tunjangan: 300000,
    tunjanganWalas: 200000,
    tunjanganKetepatanWaktu: 100000,
    tunjanganKehadiran: 100000,
    tunjanganPiket: 100000,
    tunjanganExcessTime: 0,
    potongan: 0,
    potonganDendaTerlambat: 20000,
    potonganDendaTerlambatLebih: 0,
    potonganDendaLupaFinger: 10000,
    potonganKoperasi: 20000,
    potonganKasBon: 0,
    totalDiterima: 2250000,
    tanggalBayar: '2026-07-28',
    metodePembayaran: 'Transfer Bank',
    status: 'Paid',
    penerimaRekening: 'BSI 7123984712'
  },
  {
    id: 'gaji-005',
    penerimaId: 'gur-2',
    penerimaNama: 'GIAR HERMAWAN, S.KOM',
    penerimaTipe: 'guru',
    penerimaNipNik: '3276010410820010',
    jabatan: 'GURU INFORMATIKA',
    bulan: 'Juli',
    tahun: '2026',
    gajiPokok: 3500000,
    tunjangan: 500000,
    tunjanganWalas: 200000,
    tunjanganKetepatanWaktu: 100000,
    tunjanganKehadiran: 100000,
    tunjanganPiket: 0,
    tunjanganExcessTime: 22000,
    potongan: 0,
    potonganDendaTerlambat: 0,
    potonganDendaTerlambatLebih: 0,
    potonganDendaLupaFinger: 0,
    potonganKoperasi: 0,
    potonganKasBon: 0,
    totalDiterima: 4422000,
    tanggalBayar: '2026-07-28',
    metodePembayaran: 'Transfer Bank',
    status: 'Paid',
    penerimaRekening: 'BCA 7712349182'
  },
  {
    id: 'gaji-006',
    penerimaId: 'gur-3',
    penerimaNama: 'AULIA SAFITRI, S.PD',
    penerimaTipe: 'guru',
    penerimaNipNik: '3276016103820011',
    jabatan: 'GURU SENI & BUDAYA',
    bulan: 'Juli',
    tahun: '2026',
    gajiPokok: 3500000,
    tunjangan: 400000,
    tunjanganWalas: 200000,
    tunjanganKetepatanWaktu: 100000,
    tunjanganKehadiran: 100000,
    tunjanganPiket: 0,
    tunjanganExcessTime: 0,
    potongan: 0,
    potonganDendaTerlambat: 0,
    potonganDendaTerlambatLebih: 0,
    potonganDendaLupaFinger: 0,
    potonganKoperasi: 0,
    potonganKasBon: 0,
    totalDiterima: 4300000,
    tanggalBayar: '2026-07-28',
    metodePembayaran: 'Transfer Bank',
    status: 'Paid',
    penerimaRekening: 'BRI 58291039182'
  }
];

export const INITIAL_RAPOR: RaporSiswa[] = [
  {
    id: 'rap-kanza-2025',
    siswaId: 'sis-kanza-01',
    siswaNama: 'KANZA ZAHIRA HUMAIRAH',
    nisn: '0125269826',
    nis: '25260045',
    kelas: 'VII - Ibnu Khaldun',
    tingkatKelas: 'Kelas 7',
    fase: 'Fase D',
    semester: 'Genap',
    tahunAjaran: '2025/2026',
    kurikulum: 'Kurikulum Merdeka',
    tanggalRapor: '2026-06-20',
    tempatPenerbitan: 'Kota Depok',
    nilaiMapel: [
      {
        mapelId: 'mapel-pai',
        namaMapel: 'Pendidikan Agama Islam & Budi Pekerti',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 94,
        nilaiSumatif: 96,
        nilaiAkhir: 95,
        capaianKompetensi: 'Menunjukkan penguasaan sangat baik dalam pemahaman rukun iman, adab Islami, dan tilawah tartil Al-Qur\'an.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-pp',
        namaMapel: 'Pendidikan Pancasila',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 90,
        nilaiSumatif: 92,
        nilaiAkhir: 91,
        capaianKompetensi: 'Sangat baik dalam mengamalkan nilai-nilai luhur Pancasila dan norma bermasyarakat di lingkungan sekolah.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-2',
        namaMapel: 'Bahasa Indonesia',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 91,
        nilaiSumatif: 93,
        nilaiAkhir: 92,
        capaianKompetensi: 'Sangat cakap dalam menganalisis ide pokok teks deskripsi dan menyusun teks prosedur terstruktur.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-1',
        namaMapel: 'Matematika',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 88,
        nilaiSumatif: 92,
        nilaiAkhir: 90,
        capaianKompetensi: 'Sangat terampil dalam operasi hitung bilangan bulat, aljabar linear, dan penalaran logika numerik.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-3',
        namaMapel: 'Ilmu Pengetahuan Alam (IPA)',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 89,
        nilaiSumatif: 91,
        nilaiAkhir: 90,
        capaianKompetensi: 'Sangat baik dalam memahami sistem organisasi kehidupan, metode ilmiah laboratorium, dan ekosistem.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-4',
        namaMapel: 'Ilmu Pengetahuan Sosial (IPS)',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 70,
        nilaiFormatif: 87,
        nilaiSumatif: 89,
        nilaiAkhir: 88,
        capaianKompetensi: 'Memahami konsep ruang, interaksi sosial kependudukan, dan aktivitas ekonomi masyarakat perkotaan.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-5',
        namaMapel: 'Bahasa Inggris',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 92,
        nilaiSumatif: 94,
        nilaiAkhir: 93,
        capaianKompetensi: 'Excellent comprehension in transactional conversations, greeting expressions, and descriptive writing.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-6',
        namaMapel: 'Informatika',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 95,
        nilaiSumatif: 97,
        nilaiAkhir: 96,
        capaianKompetensi: 'Sangat unggul dalam computational thinking, logika pemrograman blok, dan pemanfaatan TIK modern.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-pjok',
        namaMapel: 'Pendidikan Jasmani, Olahraga & Kesehatan',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 88,
        nilaiSumatif: 90,
        nilaiAkhir: 89,
        capaianKompetensi: 'Aktif dan disiplin dalam mempraktikkan keterampilan gerak dasar atletik dan senam kebugaran.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-sbk',
        namaMapel: 'Seni Budaya & Prakarya',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 90,
        nilaiSumatif: 92,
        nilaiAkhir: 91,
        capaianKompetensi: 'Kreatif dalam membuat karya rupa dua dimensi dan mengekspresikan seni musik islami.',
        predikat: 'A'
      }
    ],
    nilaiEkskul: [
      {
        ekskulId: 'eks-1',
        namaEkskul: 'Praja Muda Karana (Pramuka)',
        predikat: 'Sangat Baik',
        keterangan: 'Aktif, disiplin, dan menunjukkan semangat kerja sama regu yang tinggi.'
      },
      {
        ekskulId: 'eks-tahfidz',
        namaEkskul: 'Tahfidz Al-Qur\'an',
        predikat: 'Sangat Baik',
        keterangan: 'Hafalan tartil bertambah lancar dengan makharijul huruf yang fasih.'
      }
    ],
    presensi: {
      sakit: 0,
      izin: 0,
      tanpaKeterangan: 0
    },
    catatanWaliKelas: 'Ananda Kanza memiliki motivasi belajar yang istimewa, sopan santun yang mulia, dan kecerdasan akademis yang sangat memuaskan. Pertahankan semangat dan teruslah menjadi teladan bagi rekan-rekanmu.',
    projekPancasila: 'Berkembang Sangat Baik pada dimensi Beriman, Bertakwa kepada Tuhan YME, Berakhlak Mulia, dan Bernalar Kritis.',
    statusKenaikan: 'Naik ke Kelas Berikutnya',
    kelasTujuan: 'VIII',
    waliKelasNama: 'Dedi Kurniawan, S.Pd',
    waliKelasNip: '198409122011011004',
    kepalaSekolahNama: 'Nurhidayati',
    kepalaSekolahNip: '-',
    status: 'Diterbitkan',
    updatedAt: '2026-06-20T10:00:00Z'
  },
  {
    id: 'rap-sis-001-2026',
    siswaId: 'sis-001',
    siswaNama: 'ALIA DINA SYAHIRA',
    nisn: '117899483',
    nis: '10200',
    kelas: 'IX - Utsman bin Affan',
    tingkatKelas: 'Kelas 9',
    fase: 'Fase D',
    semester: 'Genap',
    tahunAjaran: '2026/2027',
    kurikulum: 'Kurikulum Merdeka',
    tanggalRapor: '2026-06-20',
    tempatPenerbitan: 'Jakarta Selatan',
    nilaiMapel: [
      {
        mapelId: 'mapel-pai',
        namaMapel: 'Pendidikan Agama Islam & Budi Pekerti',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 92,
        nilaiSumatif: 90,
        nilaiAkhir: 91,
        capaianKompetensi: 'Menunjukkan penguasaan sangat baik dalam pemahaman ayat-ayat toleransi dan konsisten beradab santun kepada sesama.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-pp',
        namaMapel: 'Pendidikan Pancasila',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 88,
        nilaiSumatif: 90,
        nilaiAkhir: 89,
        capaianKompetensi: 'Sangat baik dalam menganalisis konstitusi, norma hukum, serta menjaga persatuan bangsa dalam kebinekaan.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-2',
        namaMapel: 'Bahasa Indonesia',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 87,
        nilaiSumatif: 89,
        nilaiAkhir: 88,
        capaianKompetensi: 'Mahir menyusun teks tanggapan kritis dan laporan observasi ilmiah dengan tata bahasa baku yang rapi.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-1',
        namaMapel: 'Matematika',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 94,
        nilaiSumatif: 96,
        nilaiAkhir: 95,
        capaianKompetensi: 'Sangat istimewa dalam menguasai aljabar linier dua variabel, teorema Pythagoras, dan analisis data statistika.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-3',
        namaMapel: 'Ilmu Pengetahuan Alam (IPA)',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 88,
        nilaiSumatif: 90,
        nilaiAkhir: 89,
        capaianKompetensi: 'Memahami prinsip pewarisan sifat makhluk hidup, bioteknologi terapan, dan konsep listrik statis/dinamis.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-4',
        namaMapel: 'Ilmu Pengetahuan Sosial (IPS)',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 70,
        nilaiFormatif: 86,
        nilaiSumatif: 88,
        nilaiAkhir: 87,
        capaianKompetensi: 'Memahami perubahan sosial budaya di era modernisasi serta aktivitas perdagangan ekonomi internasional.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-5',
        namaMapel: 'Bahasa Inggris',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 91,
        nilaiSumatif: 93,
        nilaiAkhir: 92,
        capaianKompetensi: 'Demonstrates outstanding fluency in expressing analytical opinions and comprehending narrative texts.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-6',
        namaMapel: 'Informatika',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 96,
        nilaiSumatif: 98,
        nilaiAkhir: 97,
        capaianKompetensi: 'Sangat terampil dalam berpikir komputasional, algoritma logika visual, pemrograman web, dan literasi privasi data.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-pjok',
        namaMapel: 'Pendidikan Jasmani, Olahraga & Kesehatan',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 86,
        nilaiSumatif: 88,
        nilaiAkhir: 87,
        capaianKompetensi: 'Memiliki kebugaran jasmani prima dan menunjukkan sportivitas aktif dalam senam kebugaran dan atletik.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-sbk',
        namaMapel: 'Seni Budaya & Prakarya',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 90,
        nilaiSumatif: 92,
        nilaiAkhir: 91,
        capaianKompetensi: 'Sangat kreatif dalam eksplorasi seni kriya nusantara dan perancangan desain media visual.',
        predikat: 'A'
      }
    ],
    nilaiEkskul: [
      {
        ekskulId: 'eks-1',
        namaEkskul: 'Praja Muda Karana (Pramuka)',
        predikat: 'Sangat Baik',
        keterangan: 'Aktif dalam kepemimpinan dewan penggalang, disiplin tinggi, dan terampil dalam navigasi survival.'
      },
      {
        ekskulId: 'eks-2',
        namaEkskul: 'Robotik & Coding',
        predikat: 'Sangat Baik',
        keterangan: 'Mampu merakit sensor mikrokontroler mandiri dan menunjukkan kerja tim solid dalam kompetisi sains.'
      }
    ],
    presensi: {
      sakit: 1,
      izin: 1,
      tanpaKeterangan: 0
    },
    catatanWaliKelas: 'Alhamdulillah, ananda Alia menunjukkan etos belajar yang tinggi dan kepribadian terpuji. Pertahankan prestasi cemerlang ini dan terus kembangkan bakat kepemimpinan ananda ke jenjang pendidikan selanjutnya.',
    projekPancasila: 'Berkembang Sangat Baik pada dimensi Mandiri, Bernalar Kritis, dan Gotong Royong dalam projek P5 Gaya Hidup Berkelanjutan dan Kewirausahaan Islami.',
    statusKenaikan: 'Lulus',
    waliKelasNama: 'Giar Hermawan, S.Kom',
    waliKelasNip: '198204102010011010',
    kepalaSekolahNama: 'Dr. H. Ahmad Dahlan, M.Pd.',
    kepalaSekolahNip: '197508151999031002',
    status: 'Diterbitkan',
    updatedAt: '2026-06-20T10:00:00Z'
  },
  {
    id: 'rap-sis-002-2026',
    siswaId: 'sis-002',
    siswaNama: 'Alya Salsabila Amani',
    nisn: '122600683',
    nis: '10209',
    kelas: 'IX - Utsman bin Affan',
    tingkatKelas: 'Kelas 9',
    fase: 'Fase D',
    semester: 'Genap',
    tahunAjaran: '2026/2027',
    kurikulum: 'Kurikulum Merdeka',
    tanggalRapor: '2026-06-20',
    tempatPenerbitan: 'Jakarta Selatan',
    nilaiMapel: [
      {
        mapelId: 'mapel-pai',
        namaMapel: 'Pendidikan Agama Islam & Budi Pekerti',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 90,
        nilaiSumatif: 92,
        nilaiAkhir: 91,
        capaianKompetensi: 'Sangat baik dalam hafalan juz amma dan santun dalam interaksi harian.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-pp',
        namaMapel: 'Pendidikan Pancasila',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 85,
        nilaiSumatif: 87,
        nilaiAkhir: 86,
        capaianKompetensi: 'Memahami substansi demokrasi musyawarah mufakat dan hak asasi manusia.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-2',
        namaMapel: 'Bahasa Indonesia',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 88,
        nilaiSumatif: 90,
        nilaiAkhir: 89,
        capaianKompetensi: 'Terampil berpidato persuasif dan menganalisis unsur intrinsik cerpen karya sastra.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-1',
        namaMapel: 'Matematika',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 89,
        nilaiSumatif: 91,
        nilaiAkhir: 90,
        capaianKompetensi: 'Mampu menyelesaikan perbandingan trigonometri sederhana dan bangun ruang gabungan.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-3',
        namaMapel: 'Ilmu Pengetahuan Alam (IPA)',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 87,
        nilaiSumatif: 89,
        nilaiAkhir: 88,
        capaianKompetensi: 'Memahami prinsip induksi elektromagnetik dan sistem ekskresi manusia.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-4',
        namaMapel: 'Ilmu Pengetahuan Sosial (IPS)',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 70,
        nilaiFormatif: 84,
        nilaiSumatif: 86,
        nilaiAkhir: 85,
        capaianKompetensi: 'Mampu mengidentifikasi potensi sumber daya alam maritim dan kerjasama regional ASEAN.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-5',
        namaMapel: 'Bahasa Inggris',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 88,
        nilaiSumatif: 90,
        nilaiAkhir: 89,
        capaianKompetensi: 'Good comprehension in writing analytical essays and spoken presentations.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-6',
        namaMapel: 'Informatika',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 92,
        nilaiSumatif: 94,
        nilaiAkhir: 93,
        capaianKompetensi: 'Sangat baik dalam pengolahan lembar kerja data analitik dan etika interaksi digital.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-pjok',
        namaMapel: 'Pendidikan Jasmani, Olahraga & Kesehatan',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 85,
        nilaiSumatif: 85,
        nilaiAkhir: 85,
        capaianKompetensi: 'Aktif berpartisipasi dan menjaga ketertiban dalam kegiatan senam ritmik dan atletik.',
        predikat: 'A'
      },
      {
        mapelId: 'mapel-sbk',
        namaMapel: 'Seni Budaya & Prakarya',
        kelompok: 'Kelompok A (Umum / Wajib)',
        kkm: 75,
        nilaiFormatif: 90,
        nilaiSumatif: 91,
        nilaiAkhir: 91,
        capaianKompetensi: 'Kreatif dalam membuat kreasi batik jumputan dan vokal grup religi.',
        predikat: 'A'
      }
    ],
    nilaiEkskul: [
      {
        ekskulId: 'eks-1',
        namaEkskul: 'Praja Muda Karana (Pramuka)',
        predikat: 'Baik',
        keterangan: 'Menunjukkan kehadiran rutin dan kepatuhan kode kehormatan Dasa Darma.'
      },
      {
        ekskulId: 'eks-pmr',
        namaEkskul: 'Palang Merah Remaja (PMR)',
        predikat: 'Sangat Baik',
        keterangan: 'Tanggap dan teliti dalam simulasi pertolongan pertama pada kecelakaan (PPGD).'
      }
    ],
    presensi: {
      sakit: 0,
      izin: 2,
      tanpaKeterangan: 0
    },
    catatanWaliKelas: 'Alya adalah siswi yang santun, tekun, dan bertanggung jawab. Terus tingkatkan kemampuan eksplorasi literasi dan berpikir kritis.',
    projekPancasila: 'Berkembang Sangat Baik pada dimensi Kreatif dan Kebinekaan Global.',
    statusKenaikan: 'Lulus',
    waliKelasNama: 'Giar Hermawan, S.Kom',
    waliKelasNip: '198204102010011010',
    kepalaSekolahNama: 'Dr. H. Ahmad Dahlan, M.Pd.',
    kepalaSekolahNip: '197508151999031002',
    status: 'Diterbitkan',
    updatedAt: '2026-06-20T10:00:00Z'
  },
  {
    id: 'rap-sis-107-2026',
    siswaId: 'sis-107',
    siswaNama: 'Kevin Pratama Santoso',
    nisn: '3109281007',
    nis: '8201',
    kelas: 'IX - Utsman bin Affan',
    tingkatKelas: 'Kelas 9',
    fase: 'Fase D',
    semester: 'Genap',
    tahunAjaran: '2026/2027',
    kurikulum: 'Kurikulum Merdeka',
    tanggalRapor: '2026-06-20',
    tempatPenerbitan: 'Jakarta Selatan',
    nilaiMapel: [
      { mapelId: 'mapel-pai', namaMapel: 'Pendidikan Agama Islam & Budi Pekerti', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 85, nilaiSumatif: 87, nilaiAkhir: 86, capaianKompetensi: 'Memahami nilai-nilai kejujuran dan amanah dalam kehidupan sehari-hari.', predikat: 'A' },
      { mapelId: 'mapel-pp', namaMapel: 'Pendidikan Pancasila', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 84, nilaiSumatif: 85, nilaiAkhir: 85, capaianKompetensi: 'Baik dalam mengkaji peranan pemuda dalam kebangkitan nasional.', predikat: 'A' },
      { mapelId: 'mapel-2', namaMapel: 'Bahasa Indonesia', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 82, nilaiSumatif: 84, nilaiAkhir: 83, capaianKompetensi: 'Mampu menyusun naskah pidato dan teks eksposisi dengan baik.', predikat: 'B' },
      { mapelId: 'mapel-1', namaMapel: 'Matematika', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 88, nilaiSumatif: 90, nilaiAkhir: 89, capaianKompetensi: 'Cakap dalam menghitung luas permukaan bangun ruang dan peluang statistik.', predikat: 'A' },
      { mapelId: 'mapel-3', namaMapel: 'Ilmu Pengetahuan Alam (IPA)', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 86, nilaiSumatif: 88, nilaiAkhir: 87, capaianKompetensi: 'Memahami konsep pewarisan sifat dan magnetisme secara komprehensif.', predikat: 'A' },
      { mapelId: 'mapel-4', namaMapel: 'Ilmu Pengetahuan Sosial (IPS)', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 70, nilaiFormatif: 83, nilaiSumatif: 85, nilaiAkhir: 84, capaianKompetensi: 'Baik dalam menganalisis peta wilayah benua dan potensi maritim.', predikat: 'B' },
      { mapelId: 'mapel-5', namaMapel: 'Bahasa Inggris', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 86, nilaiSumatif: 88, nilaiAkhir: 87, capaianKompetensi: 'Good active vocabulary in daily dialogues and procedural texts.', predikat: 'A' },
      { mapelId: 'mapel-6', namaMapel: 'Informatika', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 92, nilaiSumatif: 94, nilaiAkhir: 93, capaianKompetensi: 'Sangat baik dalam computational thinking dan simulasi jaringan komputer.', predikat: 'A' },
      { mapelId: 'mapel-pjok', namaMapel: 'Pendidikan Jasmani, Olahraga & Kesehatan', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 92, nilaiSumatif: 94, nilaiAkhir: 93, capaianKompetensi: 'Sangat unggul dalam keterampilan permainan futsal, bola basket, dan kepemimpinan tim.', predikat: 'A' },
      { mapelId: 'mapel-sbk', namaMapel: 'Seni Budaya & Prakarya', kelompok: 'Kelompok A (Umum / Wajib)', kkm: 75, nilaiFormatif: 84, nilaiSumatif: 86, nilaiAkhir: 85, capaianKompetensi: 'Mampu berkarya seni grafis dan mengapresiasi musik daerah.', predikat: 'B' }
    ],
    nilaiEkskul: [
      { ekskulId: 'eks-2', namaEkskul: 'Futsal & Sepak Bola', predikat: 'Sangat Baik', keterangan: 'Kapten tim futsal sekolah, memiliki jiwa kepemimpinan dan teknik luar biasa.' },
      { ekskulId: 'eks-1', namaEkskul: 'Praja Muda Karana (Pramuka)', predikat: 'Baik', keterangan: 'Tertib dan aktif mengikuti apel pramuka.' }
    ],
    presensi: { sakit: 1, izin: 0, tanpaKeterangan: 0 },
    catatanWaliKelas: 'Kevin memiliki potensi besar di bidang olahraga dan kepemimpinan. Terus tingkatkan fokus belajar akademik dan pertahankan sportivitas.',
    projekPancasila: 'Berkembang Sesuai Harapan pada dimensi Gotong Royong dan Bernalar Kritis.',
    statusKenaikan: 'Lulus',
    waliKelasNama: 'Giar Hermawan, S.Kom',
    waliKelasNip: '198204102010011010',
    kepalaSekolahNama: 'Dr. H. Ahmad Dahlan, M.Pd.',
    kepalaSekolahNip: '197508151999031002',
    status: 'Diterbitkan',
    updatedAt: '2026-06-20T10:00:00Z'
  }
];

export const INITIAL_RAPOR_TAHFIDZ: RaporTahfidzSiswa[] = [
  {
    id: 'tahfidz-zhifani-2025',
    siswaId: 'sis-zhifani-01',
    siswaNama: 'Zhifani Lhatisya',
    nisn: '3117517009',
    nis: '24250034',
    namaSekolah: 'SMP ISLAM MODERN AL FAKHIR',
    kelas: 'VIII (delapan)',
    semester: 'Ganjil',
    tahunAjaran: '2026/2027',
    halaqah: 'Tahfidz',
    pembimbingNama: 'Ust. Dedi Setiadi',
    pembimbingNip: '-',
    kepalaSekolahNama: 'Deny Rahmat, S.Sos.I',
    kepalaSekolahNip: '-',
    tempatPenerbitan: 'Depok',
    tanggalPenerbitan: '22 November 2026',
    pembelajaranQuran: [
      {
        id: 'pg-1',
        nomor: 1,
        kategori: 'Pra Tahsin',
        items: [
          { id: 'pi-1', mataPelajaran: 'Utsmani 1', capaianAkhir: 'Hal. 21', kkm: 75, nilai: 80 },
          { id: 'pi-2', mataPelajaran: 'Utsmani 2', capaianAkhir: 'Hal. 16', kkm: 75, nilai: 86 },
          { id: 'pi-3', mataPelajaran: 'Utsmani 3', capaianAkhir: 'Hal. 28', kkm: 75, nilai: 91 }
        ]
      },
      {
        id: 'pg-2',
        nomor: 2,
        kategori: 'Tahfizh',
        items: [
          { id: 'pi-4', mataPelajaran: 'Pra Tahfizh', capaianAkhir: 'QS. An Nas : 6', kkm: 75, nilai: 90 },
          { id: 'pi-5', mataPelajaran: 'Juz 30', capaianAkhir: 'QS. At Takwir : 29', kkm: 75, nilai: 88 },
          { id: 'pi-6', mataPelajaran: 'Juz 29', capaianAkhir: 'QS. Al Mulk : 12', kkm: 75, nilai: 87 }
        ]
      },
      {
        id: 'pg-3',
        nomor: 3,
        kategori: 'Lanjutan',
        items: [
          { id: 'pi-7', mataPelajaran: 'Tahsin Tilawah', capaianAkhir: 'QS. Al Baqarah : 30', kkm: 75, nilai: 85 },
          { id: 'pi-8', mataPelajaran: 'Tahfizh', capaianAkhir: "QS. Al Jumu'ah : 6", kkm: 75, nilai: 85 }
        ]
      },
      {
        id: 'pg-4',
        nomor: 4,
        kategori: 'Teori Tajwid',
        items: [
          { id: 'pi-9', mataPelajaran: 'Materi', capaianAkhir: 'Hukum Nun Mati/ Tanwin', kkm: 80, nilai: 95 }
        ]
      }
    ],
    kegiatanQuran: [
      {
        id: 'kg-1',
        nomor: 1,
        namaKegiatan: 'Ujian Kenaikan Jilid',
        items: [{ id: 'ki-1', subKegiatan: 'Utsmani', keterangan: '1', kkm: 75, nilai: 80 }]
      },
      {
        id: 'kg-2',
        nomor: 2,
        namaKegiatan: "Ujian Tasmi' (Sekali Duduk)",
        items: [{ id: 'ki-2', subKegiatan: 'Juz', keterangan: '30', kkm: 70, nilai: 80 }]
      },
      {
        id: 'kg-3',
        nomor: 3,
        namaKegiatan: "Sahabat Muroja'ah",
        items: [{ id: 'ki-3', subKegiatan: 'Juz', keterangan: '30', kkm: '', nilai: 'A' }]
      },
      {
        id: 'kg-4',
        nomor: 4,
        namaKegiatan: 'Ujian Tahfizh (KEMENAG)',
        items: [{ id: 'ki-4', subKegiatan: 'Juz', keterangan: '30', kkm: 70, nilai: 90 }]
      }
    ],
    capaianHafalan: [
      { id: 'haf-1', nomor: 1, namaSurat: 'AL MULK', juz: 'JUZ 29', nilai: 85, predikat: 'جيد جدا' },
      { id: 'haf-2', nomor: 2, namaSurat: 'AL QALAM', juz: 'JUZ 29', nilai: 82, predikat: 'جيد جدا' },
      { id: 'haf-3', nomor: 3, namaSurat: 'AL HAQQAH', juz: 'JUZ 29', nilai: null, predikat: '-' },
      { id: 'haf-4', nomor: 4, namaSurat: "AL MA'ARIJ", juz: 'JUZ 29', nilai: null, predikat: '-' },
      { id: 'haf-5', nomor: 5, namaSurat: 'NUH', juz: 'JUZ 29', nilai: null, predikat: '-' },
      { id: 'haf-6', nomor: 6, namaSurat: 'AL JINN', juz: 'JUZ 29', nilai: null, predikat: '-' },
      { id: 'haf-7', nomor: 7, namaSurat: "AL WAQ'IAH", juz: 'JUZ 29', nilai: 85, predikat: 'جيد جدا' },
      { id: 'haf-8', nomor: 8, namaSurat: 'YASIN', juz: 'JUZ 29', nilai: null, predikat: '-' }
    ],
    aspekPenilaian: {
      adabHalaqah: 86,
      adabPredikat: 'جيد جدا',
      tajwid: 85,
      tajwidPredikat: 'جيد جدا',
      makharijulHuruf: 84,
      makharijPredikat: 'جيد جدا',
      nilaiUjianAlQuran: 86,
      ujianPredikat: 'جيد جدا'
    },
    catatan: 'Ananda perlu berlatih cara membaca huruf ص - ض - ط - ظ, karena masih sering tertukar saat penyebutannya',
    status: 'Diterbitkan',
    updatedAt: '2026-11-22T08:30:00Z'
  },
  {
    id: 'tahfidz-kanza-2025',
    siswaId: 'sis-kanza-01',
    siswaNama: 'KANZA ZAHIRA HUMAIRAH',
    nisn: '0125269826',
    nis: '25260045',
    namaSekolah: 'SMP ISLAM MODERN AL FAKHIR',
    kelas: 'VII - Ibnu Khaldun',
    semester: 'Ganjil',
    tahunAjaran: '2026/2027',
    halaqah: 'Tahfidz',
    pembimbingNama: 'Ust. Dedi Setiadi',
    pembimbingNip: '-',
    kepalaSekolahNama: 'Deny Rahmat, S.Sos.I',
    kepalaSekolahNip: '-',
    tempatPenerbitan: 'Depok',
    tanggalPenerbitan: '22 November 2026',
    pembelajaranQuran: [
      {
        id: 'pg-k1',
        nomor: 1,
        kategori: 'Pra Tahsin',
        items: [
          { id: 'pi-k1', mataPelajaran: 'Utsmani 1', capaianAkhir: 'Hal. 25', kkm: 75, nilai: 88 },
          { id: 'pi-k2', mataPelajaran: 'Utsmani 2', capaianAkhir: 'Hal. 20', kkm: 75, nilai: 89 }
        ]
      },
      {
        id: 'pg-k2',
        nomor: 2,
        kategori: 'Tahfizh',
        items: [
          { id: 'pi-k3', mataPelajaran: 'Pra Tahfizh', capaianAkhir: 'QS. An Nas : 6', kkm: 75, nilai: 92 },
          { id: 'pi-k4', mataPelajaran: 'Juz 30', capaianAkhir: 'QS. Al Mutaffifin : 36', kkm: 75, nilai: 88 }
        ]
      },
      {
        id: 'pg-k3',
        nomor: 3,
        kategori: 'Lanjutan',
        items: [
          { id: 'pi-k5', mataPelajaran: 'Tahsin Tilawah', capaianAkhir: 'QS. Al Baqarah : 30', kkm: 75, nilai: 86 },
          { id: 'pi-k6', mataPelajaran: 'Tahfizh', capaianAkhir: "QS. Al Jumu'ah : 6", kkm: 75, nilai: 87 }
        ]
      },
      {
        id: 'pg-k4',
        nomor: 4,
        kategori: 'Teori Tajwid',
        items: [
          { id: 'pi-k7', mataPelajaran: 'Materi', capaianAkhir: 'Hukum Nun Mati/ Tanwin', kkm: 80, nilai: 92 }
        ]
      }
    ],
    kegiatanQuran: [
      {
        id: 'kg-k1',
        nomor: 1,
        namaKegiatan: 'Ujian Kenaikan Jilid',
        items: [{ id: 'ki-k1', subKegiatan: 'Utsmani', keterangan: '2', kkm: 75, nilai: 88 }]
      },
      {
        id: 'kg-k2',
        nomor: 2,
        namaKegiatan: "Ujian Tasmi' (Sekali Duduk)",
        items: [{ id: 'ki-k2', subKegiatan: 'Juz', keterangan: '30', kkm: 70, nilai: 85 }]
      },
      {
        id: 'kg-k3',
        nomor: 3,
        namaKegiatan: "Sahabat Muroja'ah",
        items: [{ id: 'ki-k3', subKegiatan: 'Juz', keterangan: '30', kkm: '', nilai: 'A' }]
      },
      {
        id: 'kg-k4',
        nomor: 4,
        namaKegiatan: 'Ujian Tahfizh (KEMENAG)',
        items: [{ id: 'ki-k4', subKegiatan: 'Juz', keterangan: '30', kkm: 70, nilai: 90 }]
      }
    ],
    capaianHafalan: [
      { id: 'haf-k1', nomor: 1, namaSurat: "AN-NABA'", juz: 'JUZ 30', nilai: 88, predikat: 'جيد جدا' },
      { id: 'haf-k2', nomor: 2, namaSurat: "AN-NAZI'AT", juz: 'JUZ 30', nilai: 85, predikat: 'جيد جدا' },
      { id: 'haf-k3', nomor: 3, namaSurat: "'ABASA", juz: 'JUZ 30', nilai: 84, predikat: 'جيد جدا' },
      { id: 'haf-k4', nomor: 4, namaSurat: 'AT-TAKWIR', juz: 'JUZ 30', nilai: 90, predikat: 'ممتاز' },
      { id: 'haf-k5', nomor: 5, namaSurat: 'AL-INFITHAR', juz: 'JUZ 30', nilai: 86, predikat: 'جيد جدا' },
      { id: 'haf-k6', nomor: 6, namaSurat: 'AL-MUTHAFFIFIN', juz: 'JUZ 30', nilai: 82, predikat: 'جيد جدا' },
      { id: 'haf-k7', nomor: 7, namaSurat: 'AL-INSYIQAQ', juz: 'JUZ 30', nilai: null, predikat: '-' },
      { id: 'haf-k8', nomor: 8, namaSurat: 'AL-BURUJ', juz: 'JUZ 30', nilai: null, predikat: '-' }
    ],
    aspekPenilaian: {
      adabHalaqah: 92,
      adabPredikat: 'ممتاز',
      tajwid: 88,
      tajwidPredikat: 'جيد جدا',
      makharijulHuruf: 87,
      makharijPredikat: 'جيد جدا',
      nilaiUjianAlQuran: 89,
      ujianPredikat: 'جيد جدا'
    },
    catatan: "Alhamdulillah Ananda Kanza Zahira Humairah memiliki semangat muroja'ah yang sangat tinggi dan makharijul huruf yang fasih. Semoga selalu istiqomah menjaga hafalan Al-Qur'an.",
    status: 'Diterbitkan',
    updatedAt: '2026-11-22T08:30:00Z'
  }
];

export const INITIAL_TUJUAN_PEMBELAJARAN: TujuanPembelajaranRapor[] = [
  {
    id: 'tp-pai-7-1',
    kodeTp: 'TP-PAI-7.1',
    mataPelajaran: 'Pendidikan Agama Islam & Budi Pekerti',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 7',
    semester: 'Ganjil',
    tujuanPembelajaran: 'Peserta didik mampu membaca Al-Qur’an dengan tartil sesuai kaidah tajwid serta meneladani makna iman kepada Allah SWT dalam perilaku sehari-hari.',
    tujuanPembelajaranEn: 'Students are able to recite the Holy Qur’an with proper tajweed rules and practice faith in Allah SWT in daily character.',
    updatedAt: '2026-07-15T08:00:00Z'
  },
  {
    id: 'tp-bind-7-2',
    kodeTp: 'TP-IND-7.2',
    mataPelajaran: 'Bahasa Indonesia',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 7',
    semester: 'Genap',
    tujuanPembelajaran: 'Peserta didik mampu menganalisis struktur, kaidah kebahasaan, dan pesan utama teks deskripsi, teks prosedur, serta teks berita secara kritis dan komunikatif.',
    tujuanPembelajaranEn: 'Students are able to analyze the structure, language features, and main ideas of descriptive, procedural, and news texts critically.',
    updatedAt: '2026-07-15T08:00:00Z'
  },
  {
    id: 'tp-mtk-7-1',
    kodeTp: 'TP-MTK-7.1',
    mataPelajaran: 'Matematika',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 7',
    semester: 'Ganjil',
    tujuanPembelajaran: 'Peserta didik mampu menyelesaikan operasi hitung bilangan bulat, pecahan, rasio, dan bentuk aljabar sederhana dalam konteks pemecahan masalah nyata.',
    tujuanPembelajaranEn: 'Students are able to solve arithmetic operations involving integers, fractions, ratios, and simple algebraic expressions in real-world problem solving.',
    updatedAt: '2026-07-15T08:00:00Z'
  },
  {
    id: 'tp-mtk-8-2',
    kodeTp: 'TP-MTK-8.2',
    mataPelajaran: 'Matematika',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 8',
    semester: 'Genap',
    tujuanPembelajaran: 'Peserta didik mampu menerapkan teorema Pythagoras, persamaan garis lurus, dan sistem persamaan linear dua variabel secara tepat.',
    tujuanPembelajaranEn: 'Students are able to accurately apply the Pythagorean theorem, linear equations, and systems of two-variable linear equations.',
    updatedAt: '2026-07-15T08:00:00Z'
  },
  {
    id: 'tp-ipa-8-1',
    kodeTp: 'TP-IPA-8.1',
    mataPelajaran: 'Ilmu Pengetahuan Alam (IPA)',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 8',
    semester: 'Ganjil',
    tujuanPembelajaran: 'Peserta didik mampu menyelidiki struktur fungsi sistem organ manusia, konsep usaha dan pesawat sederhana, serta menyajikan laporan pengamatan ilmiah.',
    tujuanPembelajaranEn: 'Students are able to investigate human organ system functions, work and simple machines, and present structured scientific observation reports.',
    updatedAt: '2026-07-15T08:00:00Z'
  },
  {
    id: 'tp-bing-9-2',
    kodeTp: 'TP-ENG-9.2',
    mataPelajaran: 'Bahasa Inggris',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 9',
    semester: 'Genap',
    tujuanPembelajaran: 'Peserta didik mampu memahami gagasan utama dan menyusun teks naratif serta laporan informasional sederhana dalam bahasa Inggris lisan maupun tulisan.',
    tujuanPembelajaranEn: 'Students are able to comprehend main ideas and compose simple narrative and information report texts in spoken and written English.',
    updatedAt: '2026-07-15T08:00:00Z'
  },
  {
    id: 'tp-inf-9-1',
    kodeTp: 'TP-INF-9.1',
    mataPelajaran: 'Informatika',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 9',
    semester: 'Ganjil',
    tujuanPembelajaran: 'Peserta didik mampu menerapkan berpikir komputasional, struktur data dasar, algoritma pemrograman, dan etika keamanan digital secara mandiri.',
    tujuanPembelajaranEn: 'Students are able to apply computational thinking, foundational data structures, programming algorithms, and digital safety ethics independently.',
    updatedAt: '2026-07-15T08:00:00Z'
  }
];

export const INITIAL_KOKURIKULER: KokurikulerItem[] = [
  {
    id: 'kokur-p5-1',
    namaProjek: 'Kewirausahaan Kreatif & Pengolahan Sampah Organik (Eco-preneurship)',
    namaProjekEn: 'Creative Entrepreneurship & Organic Waste Management (Eco-preneurship)',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 8',
    semester: 'Ganjil',
    tahunAjaran: '2026/2027',
    deskripsi: 'Projek Penguatan Profil Pelajar Pancasila (P5) bertema Kewirausahaan, melatih peserta didik merancang produk inovatif ramah lingkungan dari daur ulang sampah organik dan botol plastik serta memasarkannya secara kolaboratif.',
    deskripsiEn: 'Project Strengthening Pancasila Student Profile (P5) with an Entrepreneurship theme, training students to design innovative eco-friendly products from recycled organic waste and plastic bottles collaboratively.',
    dimensi: ['Beriman & Bertakwa kepada Tuhan YME', 'Gotong Royong', 'Kreatif', 'Mandiri'],
    updatedAt: '2026-07-15T08:00:00Z'
  },
  {
    id: 'kokur-p5-2',
    namaProjek: 'Kearifan Lokal dan Kesenian Tradisional Nusantara',
    namaProjekEn: 'Local Wisdom and Archipelago Traditional Arts',
    fase: 'Fase D',
    tingkatKelas: 'Kelas 7',
    semester: 'Ganjil',
    tahunAjaran: '2026/2027',
    deskripsi: 'Mengeksplorasi nilai-nilai luhur kearifan lokal budaya Nusantara melalui pertunjukan seni tari tradisional, pameran kuliner daerah, dan pelestarian bahasa ibu.',
    deskripsiEn: 'Exploring noble values of local wisdom of Nusantara culture through traditional dance performances, regional culinary exhibitions, and mother tongue preservation.',
    dimensi: ['Berkebhinekaan Global', 'Gotong Royong', 'Bernalar Kritis'],
    updatedAt: '2026-07-15T08:00:00Z'
  }
];

