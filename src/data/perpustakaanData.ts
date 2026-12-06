import { BukuPerpustakaan, PeminjamanBuku } from '../types/school';

export const INITIAL_BUKU_PERPUSTAKAAN: BukuPerpustakaan[] = [
  {
    id: 'buku-quran-01',
    kodeBuku: 'PUST-QUR-001',
    isbn: '978-602-412-890-1',
    judul: "Panduan Tahsin & Tajwid Praktis Al-Qur'an",
    penulis: 'Tim Pembina Tahfidz Al Fakhir',
    penerbit: 'Pustaka Al Fakhir Press',
    tahunTerbit: '2025',
    kategori: "Al-Qur'an & Tafsir",
    tingkatKelas: 'Semua Tingkat',
    bahasa: 'Indonesia & Arab',
    halaman: 148,
    lokasiRak: 'Rak A-01 (Keagamaan)',
    stokTotal: 18,
    stokTersedia: 16,
    format: 'Cetak & Digital',
    deskripsi:
      'Panduan sistematis makharijul huruf, sifatul huruf, hukum nun sukun, mim sukun, dan mad untuk siswa SMP serta pembina halaqah.',
    jumlahDibaca: 42,
    jumlahDipinjam: 14,
    dibuatOleh: 'Administrator',
    kontenBacaan: `BAB 1 · PENGANTAR ILMU TAJWID DAN ADAB TILAWAH

Membaca Al-Qur'an dengan tartil merupakan perintah langsung dalam QS. Al-Muzzammil ayat 4. Setiap huruf hijaiyah memiliki tempat keluar (makhraj) dan sifat yang membedakannya dari huruf lain agar makna ayat terjaga dengan sempurna.

Adab Sebelum Tilawah:
1. Bersuci (berwudhu) dan memilih tempat yang bersih serta tenang.
2. Menghadap kiblat bila memungkinkan dengan sikap duduk tawadhu.
3. Mengawali bacaan dengan ta'awudz dan basmalah dengan lisan yang fasih.
4. Memperhatikan panjang pendek bacaan (mad) serta tempat berhenti (waqaf) dan memulai kembali (ibtida').

BAB 2 · MAKHARIJUL HURUF (TEMPAT KELUAR HURUF)

Secara garis besar para ulama tajwid membagi makhraj utama menjadi lima kawasan besar:
- Al-Jauf (Rongga Mulut & Tenggorokan): tempat keluar huruf mad yaitu Alif, Wawu sukun setelah dhammah, dan Ya sukun setelah kasrah.
- Al-Halq (Tenggorokan): terbagi menjadi tenggorokan bawah (Hamzah, Ha), tengah ('Ain, Ha), dan atas (Ghain, Kha).
- Al-Lisan (Lidah): mencakup huruf Qaf, Kaf, Jim, Syin, Ya, Dhad, Lam, Nun, Ra, Tha, Dal, Ta, Shad, Zay, Sin, Zha, Dzal, Tsa.
- Asy-Syafatan (Dua Bibir): mencakup Fa, Wawu, Ba, dan Mim.
- Al-Khaisyum (Pangkal Hidung): sumber suara dengung (ghunnah) pada nun dan mim bertasydid serta bacaan ikhfa dan idgham bighunnah.

BAB 3 · HUKUM NUN SUKUN DAN TANWIN

1. Idzhar Halqi: dibaca jelas tanpa dengung apabila bertemu Hamzah, Ha, 'Ain, Ha, Ghain, Kha.
2. Idgham Bighunnah: dilebur disertai dengung 2 harakat apabila bertemu Ya, Nun, Mim, Wawu.
3. Idgham Bilaghunnah: dilebur tanpa dengung apabila bertemu Lam dan Ra.
4. Iqlab: bunyi nun diubah menjadi mim samar disertai dengung apabila bertemu huruf Ba.
5. Ikhfa Haqiqi: dibaca samar antara idzhar dan idgham disertai dengung 2 harakat apabila bertemu 15 huruf sisanya.`
  },
  {
    id: 'buku-pai-02',
    kodeBuku: 'PUST-PAI-002',
    isbn: '978-602-244-712-4',
    judul: 'Pendidikan Agama Islam & Budi Pekerti Kelas VIII',
    penulis: 'Kemendikdasmen & MGMP PAI',
    penerbit: 'Pusat Perbukuan Nasional',
    tahunTerbit: '2025',
    kategori: 'Buku Pelajaran',
    tingkatKelas: 'Kelas 8',
    bahasa: 'Indonesia',
    halaman: 264,
    lokasiRak: 'Rak B-02 (Buku Paket)',
    stokTotal: 32,
    stokTersedia: 29,
    format: 'Cetak & Digital',
    deskripsi:
      'Buku teks utama Kurikulum Merdeka mencakup akidah, fikih ibadah, sejarah peradaban Islam Abbasiyah, dan moderasi beragama.',
    jumlahDibaca: 68,
    jumlahDipinjam: 21,
    dibuatOleh: 'Administrator',
    kontenBacaan: `BAB 1 · MELESTARIKAN ALAM DENGAN MENJAGA KEAMANAN BUMI

Islam memandang manusia sebagai khalifah di muka bumi yang mengemban amanah memakmurkan alam, bukan merusaknya. Dalam QS. Ar-Rum ayat 41 dijelaskan bahwa kerusakan di darat dan di laut muncul akibat ulah tangan manusia agar mereka kembali ke jalan yang benar.

Penerapan di Lingkungan Sekolah:
- Menghemat penggunaan air wudhu dan listrik ruang kelas.
- Memilah sampah organik dan anorganik secara disiplin.
- Menjaga keasrian taman belajar dan fasilitas perpustakaan sekolah.

BAB 2 · KETENTUAN SUJUD SYUKUR, SUJUD SAHWI, DAN SUJUD TILAWAH

1. Sujud Syukur dilakukan satu kali di luar shalat saat memperoleh nikmat besar atau terhindar dari musibah.
2. Sujud Sahwi dilakukan dua kali sebelum atau sesudah salam apabila terjadi keraguan jumlah rakaat atau lupa melaksanakan tasyahud awal.
3. Sujud Tilawah dilakukan satu kali ketika membaca atau mendengar ayat-ayat sajdah di dalam maupun di luar shalat.

BAB 3 · MASA KEEMASAN ILMU PENGETAHUAN PADA ERA ABBASIYAH

Kota Baghdad menjadi pusat riset dunia melalui berdirinya Baitul Hikmah. Para ilmuwan muslim seperti Al-Khawarizmi (aljabar), Ibnu Sina (kedokteran), dan Al-Biruni (astronomi) memadukan nilai iman dengan penelitian empiris yang terukur.`
  },
  {
    id: 'buku-inf-03',
    kodeBuku: 'PUST-TEK-003',
    isbn: '978-623-004-119-8',
    judul: 'Logika Algoritma & Informatika Terapan SMP',
    penulis: 'Giar Hermawan, S.Kom',
    penerbit: 'Lab Informatika Al Fakhir',
    tahunTerbit: '2026',
    kategori: 'Sains & Teknologi',
    tingkatKelas: 'Kelas 7 & 8',
    bahasa: 'Indonesia',
    halaman: 176,
    lokasiRak: 'Rak C-04 (Teknologi)',
    stokTotal: 15,
    stokTersedia: 14,
    format: 'Digital (E-Book)',
    deskripsi:
      'Modul penguatan berpikir komputasional, dekomposisi masalah, algoritma flowchart, keamanan digital, serta literasi kecakapan data siswa.',
    jumlahDibaca: 57,
    jumlahDipinjam: 9,
    dibuatOleh: 'Giar Hermawan, S.Kom',
    kontenBacaan: `MODUL 1 · EMPAT PILAR BERPIKIR KOMPUTASIONAL

Berpikir komputasional (Computational Thinking) bukan berarti berpikir seperti mesin, melainkan cara menyusun solusi masalah secara terstruktur agar mudah dijalankan manusia maupun komputer.

Empat pilar utamanya adalah:
1. Dekomposisi: memecah persoalan kompleks menjadi sub-masalah kecil yang mudah dikelola.
2. Pengenalan Pola: mengamati kemiripan ciri atau perulangan antar masalah yang pernah diselesaikan.
3. Abstraksi: menyaring detail yang tidak relevan dan berfokus pada inti aturan sistem.
4. Algoritma: merumuskan langkah-langkah berurutan, jelas, dan terbatas untuk mencapai hasil.

MODUL 2 · ETIKA & KEAMANAN DIGITAL SISWA

Setiap pengguna internet perlu menjaga jejak digital dengan menerapkan prinsip THINK sebelum mengunggah konten: True, Helpful, Inspiring, Necessary, dan Kind. Gunakan kata sandi unik dengan kombinasi huruf besar, kecil, angka, serta hindari membagikan OTP kepada siapa pun.`
  },
  {
    id: 'buku-mat-04',
    kodeBuku: 'PUST-MAT-004',
    isbn: '978-602-244-510-6',
    judul: 'Eksplorasi Matematika Kontekstual SMP Kelas IX',
    penulis: 'Tim Penyusun Kurikulum Merdeka',
    penerbit: 'Pusat Perbukuan Nasional',
    tahunTerbit: '2025',
    kategori: 'Buku Pelajaran',
    tingkatKelas: 'Kelas 9',
    bahasa: 'Indonesia',
    halaman: 240,
    lokasiRak: 'Rak B-05 (Matematika)',
    stokTotal: 25,
    stokTersedia: 23,
    format: 'Cetak & Digital',
    deskripsi:
      'Pembahasan sistem persamaan linear dua variabel, bangun ruang sisi lengkung, transformasi geometri, dan peluang empirik dengan soal AKM.',
    jumlahDibaca: 51,
    jumlahDipinjam: 17,
    dibuatOleh: 'Administrator',
    kontenBacaan: `UNIT 1 · BANGUN RUANG SISI LENGKUNG DALAM KEHIDUPAN SEHARI-HARI

Bangun ruang sisi lengkung terdiri atas tabung, kerucut, dan bola. Ketiganya sangat dekat dengan arsitektur bangunan ibadah, wadah air, maupun alat olahraga.

Rumus Inti:
- Tabung: Luas Permukaan = 2 * pi * r * (r + t), Volume = pi * r^2 * t
- Kerucut: Luas Permukaan = pi * r * (r + s), Volume = (1/3) * pi * r^2 * t
- Bola: Luas Permukaan = 4 * pi * r^2, Volume = (4/3) * pi * r^3

UNIT 2 · TRANSFORMASI GEOMETRI

Transformasi memetakan setiap titik pada bidang koordinat melalui empat operasi dasar: Translasi (pergeseran), Refleksi (pencerminan), Rotasi (perputaran terhadap titik pusat), dan Dilatasi (perkalian ukuran terhadap pusat skala k).`
  },
  {
    id: 'buku-sas-05',
    kodeBuku: 'PUST-SAS-005',
    isbn: '978-623-719-204-2',
    judul: 'Jejak Pena Santri: Antologi Cerpen & Literasi Remaja',
    penulis: 'Komunitas Literasi SMP Islam Modern Al Fakhir',
    penerbit: 'Pustaka Muda Nusantara',
    tahunTerbit: '2026',
    kategori: 'Fiksi & Sastra',
    tingkatKelas: 'Semua Tingkat',
    bahasa: 'Indonesia',
    halaman: 132,
    lokasiRak: 'Rak D-01 (Sastra)',
    stokTotal: 12,
    stokTersedia: 11,
    format: 'Cetak & Digital',
    deskripsi:
      'Kumpulan 14 cerita pendek inspiratif bertema persahabatan, ketekunan menghafal Al-Qur\'an, dan semangat berkarya di era modern.',
    jumlahDibaca: 84,
    jumlahDipinjam: 22,
    dibuatOleh: 'Administrator',
    kontenBacaan: `CERITA 1 · LAMPU PERPUSTAKAAN YANG TAK PERNAH PADAM

Pukul setengah empat sore, hujan turun tipis di halaman SMP Islam Modern Al Fakhir. Raka masih duduk di sudut rak ensiklopedia, mencatat rujukan proyek sains yang akan dipresentasikan esok pagi.

Di meja sebelah, Aisyah merapikan kartu baca dan buku catatan muroja'ah. Keduanya sepakat bahwa perpustakaan bukan sekadar ruang penyimpanan kertas, melainkan tempat di mana pertanyaan sederhana berubah menjadi gagasan besar.

"Kalau kita berhenti membaca saat merasa sudah tahu banyak, di situlah belajar benar-benar terhenti," ucap Ibu Pustakawan sambil menyerahkan penanda buku bertuliskan jadwal literasi pekan ini.`
  },
  {
    id: 'buku-ens-06',
    kodeBuku: 'PUST-REF-006',
    isbn: '978-602-981-330-9',
    judul: 'Ensiklopedia Ilmuwan Muslim & Penemuan Peradaban',
    penulis: 'Dr. H. Rahmat Hidayat',
    penerbit: 'Cendekia Pustaka',
    tahunTerbit: '2024',
    kategori: 'Referensi & Ensiklopedia',
    tingkatKelas: 'Semua Tingkat',
    bahasa: 'Indonesia',
    halaman: 310,
    lokasiRak: 'Rak E-02 (Referensi)',
    stokTotal: 10,
    stokTersedia: 10,
    format: 'Digital (E-Book)',
    deskripsi:
      'Referensi biografi dan penemuan penting Ibnu Al-Haytham (optik), Al-Jazari (mekanika), Fatimah Al-Fihri (universitas), dan Al-Zahrawi.',
    jumlahDibaca: 46,
    jumlahDipinjam: 8,
    dibuatOleh: 'Administrator',
    kontenBacaan: `ENTRI 1 · IBNU AL-HAYTHAM (BAPAK OPTIK MODERN)

Ibnu Al-Haytham (965–1040 M) menulis kitab monumental Al-Manazir (Kitab Optik). Melalui eksperimen kamera obscura di ruang gelap, beliau membuktikan bahwa penglihatan terjadi ketika cahaya memantul dari objek dan masuk ke mata, bukan sebaliknya.

ENTRI 2 · AL-JAZARI & OTOMATISASI MEKANIK

Ismail Al-Jazari merancang jam air gajah, pompa engkol, dan berbagai mekanisme katup otomatis pada abad ke-12. Konsep poros engkol yang didokumentasikannya menjadi cikal bakal rekayasa mesin modern.

ENTRI 3 · FATIMAH AL-FIHRI

Pendiri Universitas Al-Qarawiyyin di Fez pada tahun 859 M yang diakui UNESCO sebagai institusi pendidikan tinggi tertua di dunia yang terus beroperasi hingga kini.`
  }
];

export const INITIAL_PEMINJAMAN_PERPUSTAKAAN: PeminjamanBuku[] = [
  {
    id: 'pinj-demo-01',
    kodePeminjaman: 'PINJ-2026-001',
    bukuId: 'buku-quran-01',
    kodeBuku: 'PUST-QUR-001',
    judulBuku: "Panduan Tahsin & Tajwid Praktis Al-Qur'an",
    peminjamId: 'sis-kanza-01',
    peminjamNama: 'KANZA ZAHIRA HUMAIRAH',
    peminjamTipe: 'Siswa',
    peminjamKelasOrBagian: 'VII - Ibnu Khaldun',
    tanggalPinjam: '2026-12-02',
    jatuhTempo: '2026-12-09',
    status: 'Dipinjam',
    denda: 0,
    catatan: 'Untuk persiapan setoran hafalan Juz 29',
    petugasNama: 'Administrator Sekolah',
    updatedAt: '2026-12-02T08:30:00.000Z'
  },
  {
    id: 'pinj-demo-02',
    kodePeminjaman: 'PINJ-2026-002',
    bukuId: 'buku-mat-04',
    kodeBuku: 'PUST-MAT-004',
    judulBuku: 'Eksplorasi Matematika Kontekstual SMP Kelas IX',
    peminjamId: 'sis-alia-03',
    peminjamNama: 'ALIA DINA SYAHIRA',
    peminjamTipe: 'Siswa',
    peminjamKelasOrBagian: 'IX - Utsman bin Affan',
    tanggalPinjam: '2026-11-28',
    jatuhTempo: '2026-12-05',
    tanggalKembali: '2026-12-04',
    status: 'Dikembalikan',
    denda: 0,
    catatan: 'Dikembalikan dalam kondisi rapi dan lengkap',
    petugasNama: 'Administrator Sekolah',
    updatedAt: '2026-12-04T13:15:00.000Z'
  }
];
