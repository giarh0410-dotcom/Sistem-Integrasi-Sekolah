export type NormalizedKelasSmp = 'VII' | 'VIII' | 'IX';
export type NormalizedSemester = 'Ganjil' | 'Genap';

export interface KemendikdasmenTopicResult {
  topics: string[];
  allYearTopics: string[];
  sumberLabel: string;
  kelasNormalized: NormalizedKelasSmp;
  semesterNormalized: NormalizedSemester;
  matchedSubjectLabel: string;
}

interface SemesterTopicMap {
  Ganjil: string[];
  Genap: string[];
}

interface SubjectCurriculumEntry {
  label: string;
  matcher: RegExp;
  kelas: Record<NormalizedKelasSmp, SemesterTopicMap>;
}

const KURIKULUM_NASIONAL_SMP: SubjectCurriculumEntry[] = [
  {
    label: "Al-Qur'an / Tahfidz & Tahsin",
    matcher: /(qur'?an|quran|tahfidz|tahfizh|tahsin|tilawah|btq)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Makharijul Huruf dan Sifatul Huruf Hijaiyah',
          'Hukum Bacaan Nun Sukun dan Tanwin (Izhar, Idgham, Iqlab, Ikhfa)',
          'Hukum Bacaan Mim Sukun (Ikhfa Syafawi, Idgham Mimi, Izhar Syafawi)',
          'Adab Membaca dan Menghafal Al-Qur\'an serta Tilawah Surah Pilihan Juz 30',
          'Hukum Bacaan Ghunnah dan Alif Lam (Syamsiyah & Qamariyah)',
        ],
        Genap: [
          'Hukum Bacaan Qalqalah (Sugra dan Kubra) serta Praktik Tilawah',
          'Hukum Bacaan Madd Thabi\'i dan Madd Far\'i Dasar',
          'Hukum Bacaan Ra\' (Tafkhim, Tarqiq, dan Jawazul Wajhain)',
          'Hukum Bacaan Lam Jalalah dan Tanda-Tanda Waqaf Dasar',
          'Hafalan dan Tadabbur Surah-Surah Pilihan Juz 30 (An-Naba s.d. Al-Buruj)',
        ],
      },
      VIII: {
        Ganjil: [
          'Pendalaman Madd Far\'i (Madd Wajib Muttasil, Jaiz Munfasil, Arid Lissukun, Iwad)',
          'Hukum Bacaan Idgham Mutamatsilain, Mutajanisain, dan Mutaqaribain',
          'Tanda Waqaf, Wasal, dan Teknik Ibtida\' yang Tepat',
          'Tahsin Tilawah Berirama (Nagham Dasar) dan Fashahah',
          'Hafalan dan Tadabbur Surah Pilihan Juz 30 (At-Tariq s.d. Al-Balad)',
        ],
        Genap: [
          'Bacaan Gharib dalam Al-Qur\'an (Imalah, Isymam, Tashil, Naql, Saktah)',
          'Pendalaman Madd Lazim (Kilmi dan Harfi) serta Fawatihus Suwar',
          'Teknik Muraja\'ah Efektif dan Pemeliharaan Hafalan Al-Qur\'an',
          'Tadabbur Ayat-Ayat Kauniyah dan Akhlak Mulia dalam Al-Qur\'an',
          'Hafalan dan Setoran Surah Pilihan Juz 30 (Asy-Syams s.d. An-Nas)',
        ],
      },
      IX: {
        Ganjil: [
          'Uji Fashahah, Kelancaran Tajwid, dan Talaqqi Surah Pilihan Juz 29',
          'Analisis Kritis Hukum Tajwid dalam Surah Al-Mulk dan Al-Qalam',
          'Waqaf dan Ibtida\' Lanjutan dalam Ayat-Ayat Panjang',
          'Tadabbur Ayat Al-Qur\'an tentang Ilmu Pengetahuan, Amanah, dan Kepemimpinan',
          'Pemantapan Hafalan Juz 30 (Tasmi\' Bil Ghaib)',
        ],
        Genap: [
          'Pemantapan Tahsin dan Penguasaan Seluruh Kaidah Ilmu Tajwid',
          'Analisis Hukum Bacaan pada Surah Al-Haqqah s.d. Al-Mursalat',
          'Khatam Muraja\'ah dan Persiapan Ujian Praktik Tilawah & Tahfidz',
          'Tadabbur Ayat Al-Qur\'an tentang Masa Depan, Kerja Keras, dan Moderasi',
          'Penerapan Nilai-Nilai Al-Qur\'an dalam Kehidupan Remaja Muslim',
        ],
      },
    },
  },
  {
    label: 'PAI dan Budi Pekerti',
    matcher: /(\bpai\b|pendidikan agama|agama islam|budi pekerti|fiqih|aqidah|akidah|akhlak|ski)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Al-Qur\'an dan Sunah sebagai Pedoman Hidup (QS. An-Nisa: 59 & An-Nahl: 64)',
          'Meneladan Nama dan Sifat Allah untuk Kebaikan Hidup (Asmaulhusna)',
          'Menghadirkan Salat dan Zikir dalam Kehidupan Sehari-hari',
          'Mengagungkan Allah SWT dengan Tunduk pada Perintah-Nya (Sujud Syukur, Sahwi, Tilawah)',
          'Damaskus: Pusat Peradaban Timur Islam (Masa Bani Umayyah)',
        ],
        Genap: [
          'Alam Semesta sebagai Tanda Kekuasaan Allah SWT (QS. Al-Anbiya: 30 & Al-A\'raf: 54)',
          'Mawas Diri dan Introspeksi dalam Menjalani Kehidupan (Iman kepada Malaikat)',
          'Menghindari Ghibah dan Melaksanakan Tabayyun',
          'Rukhsah: Kemudahan dari Allah SWT dalam Beribadah kepada-Nya',
          'Andalusia: Kota Peradaban Islam di Barat (Bani Umayyah di Spanyol)',
        ],
      },
      VIII: {
        Ganjil: [
          'Inspirasi Al-Qur\'an: Melestarikan Alam, Menjaga Kehidupan (QS. Ar-Rum: 41)',
          'Meyakini Kitab-Kitab Allah: Menjadi Generasi Pecinta Al-Qur\'an',
          'Menjadi Pribadi Berintegritas dengan Sifat Amanah dan Jujur',
          'Ibadah dengan Disiplin dan Penuh Harap kepada Allah (Salat Gerhana, Istisqa, Jenazah)',
          'Meneladani Produktivitas dalam Berkarya dan Semangat Literasi (Masa Abbasiyah)',
        ],
        Genap: [
          'Inspirasi Al-Qur\'an: Indahnya Beragama secara Moderat (QS. Al-Baqarah: 143)',
          'Meyakini Nabi dan Rasul Allah: Menjadi Generasi Digital Berkarakter',
          'Menjadi Generasi Toleran Membangun Harmoni Intern dan Antar Umat Beragama',
          'Menjadi Pribadi yang Dapat Dipercaya serta Terhindar dari Riba (Jual Beli, Hutang Piutang)',
          'Meneladani Inspirasi dan Kontribusi Ilmuwan Muslim Masa Abbasiyah',
        ],
      },
      IX: {
        Ganjil: [
          'Al-Qur\'an Menginspirasi: Meraih Kesuksesan dengan Semangat Mencari Ilmu',
          'Meyakini Hari Akhir dengan Mawas Diri',
          'Indahnya Etika Pergaulan dan Komunikasi Islami',
          'Bersyukur dengan Akikah, Peduli Sesama dengan Berkurban',
          'Mengapresiasi Peradaban Daulah Usmani',
        ],
        Genap: [
          'Al-Qur\'an Menginspirasi: Menjadi Khalifatullah Fil Ard yang Menebar Kasih Sayang',
          'Meraih Ketenangan Jiwa dengan Meyakini Qada dan Qadar',
          'Dengan Seni Islami, Kehidupan Semakin Harmoni',
          'Mengenal Imam Mazhab Ibadah yang Kokoh dalam Pendirian',
          'Mengapresiasi Peradaban Islam pada Masa Daulah Syafawi dan Mughal',
        ],
      },
    },
  },
  {
    label: 'Pendidikan Pancasila (PPKn)',
    matcher: /(pancasila|ppkn|\bpkn\b|kewarganegaraan)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Sejarah Kelahiran Pancasila',
          'Penerapan Nilai-Nilai Pancasila dalam Kehidupan Bermasyarakat',
          'Patuh terhadap Norma dalam Kehidupan Bermasyarakat',
          'Keberagaman Bangsa Indonesia dalam Bingkai Bhinneka Tunggal Ika',
        ],
        Genap: [
          'Keberagaman Suku, Agama, Ras, dan Antargolongan (SARA)',
          'Wilayah Negara Kesatuan Republik Indonesia (NKRI)',
          'Kerja Sama dan Gotong Royong dalam Kehidupan Sehari-hari',
          'Menjaga Keutuhan Wilayah dan Bela Negara',
        ],
      },
      VIII: {
        Ganjil: [
          'Pancasila dalam Kehidupan Bangsaku (Kedudukan & Fungsi Pancasila)',
          'Peduli Lingkungan Sekitar (Pancasila sebagai Pandangan Hidup)',
          'Peraturan di Negaraku (Tata Urutan Peraturan Perundang-undangan)',
          'Undang-Undang Dasar Negara Republik Indonesia Tahun 1945',
        ],
        Genap: [
          'Melestarikan Budaya Bangsaku (Pemajuan Kebudayaan Nasional)',
          'Wawasan Nusantara dalam Kehidupan Berbangsa dan Bernegara',
          'Merawat Keutuhan Bangsa dan Negaraku',
          'Literasi Digital dan Etika Kewargaan di Ruang Maya',
        ],
      },
      IX: {
        Ganjil: [
          'Hubungan Pancasila dengan UUD NRI Tahun 1945, Bhinneka Tunggal Ika, dan NKRI',
          'Hak dan Kewajiban Warga Negara dalam Kehidupan Sehari-hari',
          'Kemerdekaan Berpendapat Warga Negara pada Era Keterbukaan Informasi',
          'Menjaga dan Melestarikan Tradisi, Kearifan Lokal, serta Budaya',
        ],
        Genap: [
          'Menjaga Keutuhan Wilayah Negara Kesatuan Republik Indonesia',
          'Komitmen Menjaga Persatuan di Tengah Tantangan Global',
          'Sistem Pemerintahan dan Demokrasi Pancasila',
          'Peran Indonesia dalam Perdamaian Dunia',
        ],
      },
    },
  },
  {
    label: 'Bahasa Indonesia',
    matcher: /(bahasa indonesia|\bb\.?\s*indonesia\b|\bbindo\b)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Jelajah Nusantara (Teks Deskripsi)',
          'Berkelana di Dunia Imajinasi (Puisi Rakyat dan Cerita Fantasi)',
          'Hal yang Baik bagi Tubuh (Teks Prosedur)',
          'Menulis Teks Deskripsi dan Prosedur Kontekstual',
        ],
        Genap: [
          'Aksi Nyata Para Pelindung Bumi (Teks Berita)',
          'Membuka Gerbang Dunia (Buku Fiksi dan Nonfiksi)',
          'Sampaikan Melalui Surat (Surat Pribadi dan Surat Resmi)',
          'Menulis Teks Tanggapan Kritis terhadap Bacaan',
        ],
      },
      VIII: {
        Ganjil: [
          'Menulis Teks Laporan Hasil Observasi (LHO)',
          'Membuat Iklan, Slogan, dan Poster',
          'Menulis Artikel Ilmiah Populer',
          'Kebahasaan dan Penyuntingan Teks Nonfiksi',
        ],
        Genap: [
          'Mengulas Karya Fiksi (Unsur Intrinsik dan Resensi)',
          'Menciptakan Puisi (Majas, Rima, dan Deklamasi)',
          'Menulis Teks Pidato Persuasif',
          'Membawakan Pidato dengan Intonasi dan Ekspresi Tepat',
        ],
      },
      IX: {
        Ganjil: [
          'Demi Keluarga (Teks Deskripsi dan Kohesi/Koherensi)',
          'Buku-Buku Berbicara (Teks Prosedur dan Infografis)',
          'Komunikasi Ujung Jari (Teks Rekon Pribadi dan Faktual)',
          'Menulis Teks Laporan Percobaan Sederhana',
        ],
        Genap: [
          'Dari Hobi Menjadi Pundi-Pundi (Teks Eksplanasi)',
          'Menuju Laut (Teks Laporan dan Presentasi Ilmiah)',
          'Merencanakan Masa Depan (Teks Argumentasi dan Diskusi)',
          'Apresiasi Cerpen dan Teks Tanggapan Inspiratif',
        ],
      },
    },
  },
  {
    label: 'Matematika',
    matcher: /(matematika|\bmtk\b|\bmath\b)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Bilangan Bulat dan Operasinya',
          'Bilangan Rasional (Pecahan dan Desimal)',
          'Rasio, Proporsi, dan Aritmetika Sosial',
          'Bentuk Aljabar dan Operasi Aljabar',
        ],
        Genap: [
          'Persamaan dan Pertidaksamaan Linear Satu Variabel',
          'Kesebangunan dan Hubungan Antar Sudut',
          'Data dan Diagram (Penyajian & Interpretasi Data)',
          'Geometri Dasar: Segitiga dan Segiempat',
        ],
      },
      VIII: {
        Ganjil: [
          'Bilangan Berpangkat, Bentuk Akar, dan Notasi Ilmiah',
          'Teorema Pythagoras dan Penerapannya',
          'Persamaan Linear dan Pertidaksamaan Linear Satu Variabel',
          'Relasi dan Fungsi (Korespondensi Satu-Satu)',
        ],
        Genap: [
          'Persamaan Garis Lurus dan Gradien',
          'Statistika (Ukuran Pemusatan dan Penyebaran Data)',
          'Sistem Persamaan Linear Dua Variabel (SPLDV) Dasar',
          'Peluang Empiris dan Teoretis Dasar',
        ],
      },
      IX: {
        Ganjil: [
          'Sistem Persamaan Linear Dua Variabel (SPLDV)',
          'Bangun Ruang (Prisma, Limas, Tabung, Kerucut, dan Bola)',
          'Transformasi Geometri (Translasi, Refleksi, Rotasi, Dilatasi)',
          'Penerapan Luas Permukaan dan Volume Bangun Ruang',
        ],
        Genap: [
          'Kekongruenan dan Kesebangunan Bangun Datar',
          'Peluang dan Pemilihan Sampel (Statistika Inferensial Dasar)',
          'Pemecahan Masalah Kontekstual Matematika Terpadu',
          'Pengayaan Literasi Numerasi Persiapan Jenjang Lanjut',
        ],
      },
    },
  },
  {
    label: 'Ilmu Pengetahuan Alam (IPA)',
    matcher: /(\bipa\b|ilmu pengetahuan alam|sains|biologi|fisika|kimia)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Hakikat Ilmu Sains dan Metode Ilmiah',
          'Zat dan Perubahannya (Perubahan Fisika dan Kimia)',
          'Suhu, Kalor, dan Pemuaian',
          'Gerak dan Gaya (Hukum Newton dalam Kehidupan)',
        ],
        Genap: [
          'Klasifikasi Makhluk Hidup (Kunci Dikotomi & Taksonomi)',
          'Ekologi dan Keanekaragaman Hayati Indonesia',
          'Bumi dan Tata Surya',
          'Interaksi Antar Komponen Ekosistem dan Pelestarian Alam',
        ],
      },
      VIII: {
        Ganjil: [
          'Pengenalan Sel (Sel Hewan, Sel Tumbuhan, dan Mikroskop)',
          'Struktur dan Fungsi Tubuh Makhluk Hidup (Pencernaan, Pernapasan, Peredaran Darah)',
          'Usaha, Energi, dan Pesawat Sederhana',
          'Sistem Ekskresi dan Pemeliharaan Kesehatan Tubuh',
        ],
        Genap: [
          'Getaran, Gelombang, Bunyi, dan Cahaya',
          'Unsur, Senyawa, dan Campuran (Pemisahan Campuran)',
          'Struktur Bumi dan Perkembangannya (Lempeng Tektonik & Mitigasi Bencana)',
          'Alat Optik dalam Kehidupan Sehari-hari',
        ],
      },
      IX: {
        Ganjil: [
          'Pertumbuhan dan Perkembangan Makhluk Hidup',
          'Sistem Koordinasi, Reproduksi, dan Homeostasis Manusia',
          'Tekanan (Zat Padat, Cair, Gas, dan Hukum Pascal/Archimedes)',
          'Listrik, Magnet, dan Sumber Energi Alternatif',
        ],
        Genap: [
          'Reaksi-Reaksi Kimia dan Dinamikanya (Asam-Basa & pH)',
          'Pewarisan Sifat dan Bioteknologi',
          'Isu-Isu Lingkungan (Pemanasan Global & Ketahanan Pangan)',
          'Teknologi Ramah Lingkungan untuk Masa Depan Berkelanjutan',
        ],
      },
    },
  },
  {
    label: 'Ilmu Pengetahuan Sosial (IPS)',
    matcher: /(\bips\b|ilmu pengetahuan sosial|sejarah|geografi|ekonomi|sosiologi)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Keluarga Awal Kehidupan (Sejarah, Lokasi, dan Sosialisasi)',
          'Keberagaman Lingkungan Sekitar (Geografi & Dinamika Sosial)',
          'Interaksi Sosial dan Lembaga Sosial dalam Masyarakat',
          'Aktivitas Memenuhi Kebutuhan dan Kelangkaan',
        ],
        Genap: [
          'Potensi Ekonomi Lingkungan (SDA & Kegiatan Ekonomi)',
          'Pemberdayaan Masyarakat dan Literasi Keuangan',
          'Perubahan Potensi Sumber Daya Alam dan Pemanfaatan Lingkungan',
          'Keragaman Sosial Budaya dan Kewirausahaan Pemuda',
        ],
      },
      VIII: {
        Ganjil: [
          'Kondisi Geografis dan Pelestarian Sumber Daya Alam',
          'Kemajemukan Masyarakat Indonesia (Mobilitas & Integrasi Sosial)',
          'Keragaman Aktivitas Ekonomi dan Perdagangan Antar Pulau',
          'Dinamika Kependudukan Indonesia',
        ],
        Genap: [
          'Nasionalisme dan Jati Diri Bangsa (Penjelajahan Samudra hingga Kebangkitan Nasional)',
          'Pembangunan Perekonomian Indonesia (Orde Lama, Orde Baru, Reformasi)',
          'Lembaga Keuangan dan Ekonomi Kreatif',
          'Pemerataan Pembangunan dan Integrasi Nasional',
        ],
      },
      IX: {
        Ganjil: [
          'Manusia dan Perubahan (Perubahan Sosial & Modernisasi)',
          'Perkembangan Ekonomi Digital (Uang, E-Commerce, dan Literasi Finansial)',
          'Globalisasi dan Dampaknya bagi Kearifan Lokal',
          'Dinamika Sosial Masyarakat di Era Digital',
        ],
        Genap: [
          'Tantangan Pembangunan Indonesia (Bonus Demografi & Ekonomi Hijau)',
          'Kerja Sama Dunia dan Peran Indonesia di ASEAN/PBB',
          'Isu-Isu Global dan Pembangunan Berkelanjutan (SDGs)',
          'Peluang Karier dan Kewirausahaan Abad ke-21',
        ],
      },
    },
  },
  {
    label: 'Bahasa Inggris',
    matcher: /(bahasa inggris|\bb\.?\s*inggris\b|english|\bbig\b)/i,
    kelas: {
      VII: {
        Ganjil: [
          'About Me (Introducing Oneself, Hobbies, and Daily Routines)',
          'Culinary and Me (Describing Food, Tastes, and Recipes)',
          'Home Sweet Home (Rooms, Furniture, and Cleaning Instructions)',
          'Descriptive Text: People, Animals, and Everyday Objects',
        ],
        Genap: [
          'My School Activities (Class Schedules and Online Class Tips)',
          'This is My School (School Buildings and Extracurricular Activities)',
          'Asking and Giving Directions in School Environment',
          'Procedure Text: Simple How-To Instructions',
        ],
      },
      VIII: {
        Ganjil: [
          'Celebrating Independence Day (Recount Text: Past Events)',
          'Kindness Begins with Me (Narrative Text: Fables & Feelings)',
          'Love Our World (Procedure Text: Saving Water and Environment)',
          'Simple Past Tense and Time Connectors in Stories',
        ],
        Genap: [
          'No Littering (Recount Text: Environmental Actions)',
          'Embrace Yourself (Self-Confidence and Expressing Opinions)',
          'Comparing People, Things, and Places (Degrees of Comparison)',
          'Short Functional Texts: Posters, Notices, and Announcements',
        ],
      },
      IX: {
        Ganjil: [
          'Exploring Fauna of Indonesia (Report Text)',
          'Taking Trips (Recount Text: Holiday Experiences)',
          'Journey to the Fantasy Worlds (Narrative Text)',
          'Passive Voice in Descriptive and Report Texts',
        ],
        Genap: [
          'Upcycling Used Materials (Descriptive & Procedure Text)',
          'Digital Life (Social Media Literacy and Safety Tips)',
          'Expressing Agreement, Disagreement, and Giving Advice',
          'Reading Comprehension & Functional Texts Integration',
        ],
      },
    },
  },
  {
    label: 'Informatika',
    matcher: /(informatika|komputer|\btik\b|koding|coding)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Informatika dan Keterampilan Generik (Kolaborasi & Presentasi)',
          'Berpikir Komputasional (Dekomposisi, Pola, Abstraksi, Algoritma)',
          'Teknologi Informasi dan Komunikasi (Aplikasi Perkantoran & Surel)',
          'Sistem Komputer (Hardware, Software, dan Bilangan Biner)',
        ],
        Genap: [
          'Jaringan Komputer dan Internet (LAN, Wi-Fi, Proteksi Data)',
          'Analisis Data (Pengolahan Data & Visualisasi Spreadsheet)',
          'Algoritma dan Pemrograman Dasar (Scratch / Blockly)',
          'Dampak Sosial Informatika (Etika Digital & Tabayyun)',
        ],
      },
      VIII: {
        Ganjil: [
          'Informatika dan Pembelajarannya (Refleksi & Perencanaan Proyek)',
          'Berpikir Komputasional (Fungsi, Himpunan, dan Sistem Bilangan)',
          'Teknologi Informasi dan Komunikasi (Integrasi Konten Dokumen)',
          'Sistem Komputer (Komponen CPU, Pengalamatan Memori, Gerbang Logika)',
        ],
        Genap: [
          'Jaringan Komputer dan Internet (Topologi, Routing, & Keamanan Siber)',
          'Analisis Data (Pencarian Data, Lookup, & Visualisasi Interaktif)',
          'Algoritma dan Pemrograman (Kontrol Percabangan & Perulangan)',
          'Dampak Sosial Informatika (Media Sosial, Anti-Hoaks, & PLB)',
        ],
      },
      IX: {
        Ganjil: [
          'Berpikir Komputasional Lanjutan (Struktur Data Tree & Graph)',
          'Teknologi Informasi dan Komunikasi (Blog, Vlog, & Publikasi Digital)',
          'Sistem Komputer dan Otomasi Sederhana',
          'Analisis Data dan Pengantar Kecerdasan Artifisial (AI)',
        ],
        Genap: [
          'Jaringan Komputer, Internet Aman, dan Keamanan Informasi',
          'Algoritma dan Pemrograman Teks / Proyek Aplikasi Mini',
          'Dampak Sosial Informatika (Etika AI, Privasi, dan Kewargaan Digital)',
          'Praktik Lintas Bidang (PLB): Gelar Karya Artefak Komputasional',
        ],
      },
    },
  },
  {
    label: 'PJOK',
    matcher: /(\bpjok\b|penjas|jasmani|olahraga)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Permainan Invasi (Sepak Bola / Bola Basket / Bola Tangan)',
          'Permainan Net (Bola Voli / Bulu Tangkis)',
          'Permainan Lapangan (Kasti / Rounders)',
          'Aktivitas Bela Diri (Pencak Silat Dasar)',
        ],
        Genap: [
          'Aktivitas Atletik (Jalan Cepat, Lari Jarak Pendek, Lompat Jauh)',
          'Aktivitas Senam Lantai (Guling Depan & Belakang)',
          'Aktivitas Gerak Berirama (Senam Irama)',
          'Kebugaran Jasmani dan Pola Makan Sehat Bergizi',
        ],
      },
      VIII: {
        Ganjil: [
          'Variasi dan Kombinasi Permainan Invasi (Bola Basket / Sepak Bola)',
          'Variasi dan Kombinasi Permainan Net (Bola Voli / Bulu Tangkis)',
          'Permainan Lapangan (Softball / Kasti Lanjutan)',
          'Aktivitas Bela Diri (Tendangan dan Elakan Pencak Silat)',
        ],
        Genap: [
          'Aktivitas Atletik (Lari Estafet, Tolak Peluru, Lompat Jauh)',
          'Senam Lantai (Meroda & Keseimbangan)',
          'Aktivitas Gerak Berirama Berkelompok',
          'Kebugaran Jasmani Terkait Kesehatan & Pencegahan Pergaulan Bebas',
        ],
      },
      IX: {
        Ganjil: [
          'Strategi dan Taktik Permainan Invasi & Net',
          'Permainan Lapangan dan Modifikasi Olahraga Tradisional',
          'Rangkaian Jurus Bela Diri Pencak Silat',
          'Atletik Lanjutan (Lari Jarak Menengah & Lempar Lembing/Cakram Modifikasi)',
        ],
        Genap: [
          'Rangkaian Senam Lantai dan Aktivitas Gerak Berirama Kreatif',
          'Pengukuran Tingkat Kebugaran Jasmani Peserta Didik',
          'Pertolongan Pertama pada Kecelakaan (P3K)',
          'Peran Aktivitas Fisik dalam Pencegahan Penyakit Tidak Menular',
        ],
      },
    },
  },
  {
    label: 'Seni Budaya / Prakarya',
    matcher: /(seni|prakarya|kewirausahaan|sbk|rupa|musik|tari|teater)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Menggambar Flora, Fauna, Alam Benda, dan Perspektif',
          'Mendesain Ragam Hias Geometris dan Ornamen Nusantara',
          'Bernyanyi Solo dan Mengenal Teknik Vokal Dasar',
          'Kerajinan Bahan Alam Lunak dan Desain Produk Sederhana',
        ],
        Genap: [
          'Tipografi dan Desain Logo Sederhana',
          'Bermain Alat Musik Tradisional dan Ansambel Sederhana',
          'Berkarya Seni Berbasis Daur Ulang dan Bahan Serat',
          'Pengolahan Bahan Pangan Buah dan Sayur Segar',
        ],
      },
      VIII: {
        Ganjil: [
          'Menggambar Perspektif dan Ilustrasi Komik/Poster',
          'Apresiasi dan Kreasi Musik Tradisional Nusantara',
          'Kerajinan Limbah Keras Organik dan Anorganik',
          'Pengolahan Bahan Serealia, Umbi, dan Kacang-kacangan',
        ],
        Genap: [
          'Membuat Ragam Hias dan Karya Seni Grafis Sederhana',
          'Kolaborasi Gerak Tari / Musik Ansambel Kreasi',
          'Teknologi Tepat Guna dan Rekayasa Penjernihan Air',
          'Pengemasan dan Presentasi Produk Kerajinan Lokal',
        ],
      },
      IX: {
        Ganjil: [
          'Seni Lukis, Seni Patung, dan Apresiasi Seni Rupa Kontemporer',
          'Aransemen Lagu Populer dan Vokal Grup',
          'Kerajinan Berbasis Media Campuran',
          'Rekayasa Kelistrikan Sederhana dan Otomasi Mini',
        ],
        Genap: [
          'Desain Poster, Karya Seni Grafis, dan Pameran Kelas',
          'Pertunjukan Musik / Tari Kreasi Nusantara',
          'Pengolahan Hasil Peternakan dan Perikanan menjadi Pangan Siap Saji',
          'Gelar Karya Seni dan Kewirausahaan Pelajar',
        ],
      },
    },
  },
  {
    label: 'Bahasa Arab',
    matcher: /(bahasa arab|\bb\.?\s*arab\b|arabic)/i,
    kelas: {
      VII: {
        Ganjil: [
          'At-Ta\'aruf (Perkenalan dan Sapaan Sehari-hari)',
          'Al-Marafiq Al-Madrasiyyah (Fasilitas Sekolah)',
          'Al-Adawat Al-Madrasiyyah (Peralatan Sekolah dan Warna)',
          'Tarkib Dasar: Mubtada\', Khabar, dan Isim Isyarah',
        ],
        Genap: [
          'Al-\'Unwan (Alamat, Nomor Telepon, dan Bilangan)',
          'Al-Bait (Ruangan di Rumah dan Kegiatan Keluarga)',
          'Min Yaumiyyat Al-Usrah (Aktivitas Keseharian Keluarga)',
          'Hiwar dan Qira\'ah Pendek tentang Kehidupan Sekolah & Rumah',
        ],
      },
      VIII: {
        Ganjil: [
          'As-Sa\'ah (Jam, Waktu, dan Jadwal Kegiatan)',
          'Yaumiyyatuna (Kegiatan Sehari-hari Pelajar Muslim)',
          'Al-Hiwayah (Hobi, Bakat, dan Minat Remaja)',
          'Tarkib: Jumlah Fi\'liyyah dan Fi\'il Mudhari\'',
        ],
        Genap: [
          'Ar-Riyadhah (Olahraga dan Gaya Hidup Sehat)',
          'Al-Mihnah (Profesi dan Cita-Cita Masa Depan)',
          '\'Iyadatul Maridh (Menjenguk Orang Sakit dan Doa Kesembuhan)',
          'Hiwar dan Kitabah Kontekstual Berbasis Kosakata Tematik',
        ],
      },
      IX: {
        Ganjil: [
          'Ra\'sus Sanah Al-Hijriyyah (Tahun Baru Hijriyah & Kisah Hijrah)',
          'Al-Hafl bi Dzikra Maulidir Rasul (Keteladanan Rasulullah SAW)',
          'Nuzulul Qur\'an wal \'Idain (Hari Besar Islam)',
          'Tarkib: Fi\'il Madhi, Tashrif, dan Kana wa Akhawatuha',
        ],
        Genap: [
          'Jamalut Thabi\'ah (Keindahan Alam dan Syukur Nikmat)',
          'Khaliqul \'Alam (Penciptaan Alam Semesta)',
          'Al-Hifazh \'alal Bi\'ah (Menjaga Kelestarian Lingkungan)',
          'Keterampilan Istima\', Kalam, Qira\'ah, dan Kitabah Terpadu',
        ],
      },
    },
  },
  {
    label: 'Bahasa Daerah (Sunda / Jawa)',
    matcher: /(sunda|jawa|daerah|muatan lokal|mulok)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Paguneman / Percakapan Sehari-hari dengan Tata Krama Bahasa',
          'Kaulinan Barudak / Permainan Tradisional dan Nilai Kebersamaan',
          'Pupujian / Teks Sastra Lisan Keagamaan',
          'Teks Deskripsi Pangalaman Pribadi',
        ],
        Genap: [
          'Dongeng / Cerita Rakyat Daerah dan Amanat Moral',
          'Sajak / Geguritan (Puisi Daerah Modern)',
          'Aksara Daerah Dasar (Membaca dan Menulis Kata Sederhana)',
          'Iklan Layanan Masyarakat Berbahasa Daerah',
        ],
      },
      VIII: {
        Ganjil: [
          'Kawih / Tembang Daerah dan Makna Liriknya',
          'Warta / Berita Daerah dan Unsur 5W+1H',
          'Sisindiran / Parikan (Pantun Tradisional Daerah)',
          'Artikel Budaya dan Kearifan Lokal',
        ],
        Genap: [
          'Guguritan / Tembang Macapat dan Nilai Budi Pekerti',
          'Carita Pondok / Cerkak (Cerpen Berbahasa Daerah)',
          'Aksara Daerah Lanjutan (Kalimat Pendek)',
          'Laporan Kegiatan / Acara Adat Sekolah',
        ],
      },
      IX: {
        Ganjil: [
          'Biantara / Sesorah (Pidato Resmi Berbahasa Daerah)',
          'Deskripsi Kampung Adat dan Tradisi Lokal',
          'Novel / Karya Sastra Daerah Remaja',
          'Pakeman Basa / Paribasa (Peribahasa Daerah)',
        ],
        Genap: [
          'Drama / Sandiwara Berbahasa Daerah',
          'Resensi Karya Sastra dan Budaya Daerah',
          'Aksara Daerah dalam Penulisan Teks Informasi',
          'Apresiasi Seni Pertunjukan Tradisional Daerah',
        ],
      },
    },
  },
  {
    label: 'Bimbingan Konseling (BK)',
    matcher: /(\bbk\b|bimbingan konseling|konseling)/i,
    kelas: {
      VII: {
        Ganjil: [
          'Adaptasi Lingkungan Sekolah Baru dan Pertemanan Sehat',
          'Mengenal Gaya Belajar dan Manajemen Waktu Efektif',
          'Etika Berkomunikasi dan Pencegahan Perundungan (Anti-Bullying)',
          'Pengenalan Potensi Diri, Minat, dan Bakat',
        ],
        Genap: [
          'Regulasi Emosi dan Pengelolaan Stres Remaja',
          'Bijak Menggunakan Media Sosial dan Literasi Digital',
          'Tanggung Jawab Pribadi dan Nilai Akhlak Mulia',
          'Merancang Kebiasaan Belajar Positif',
        ],
      },
      VIII: {
        Ganjil: [
          'Membangun Kepercayaan Diri dan Konsep Diri Positif',
          'Keterampilan Kolaborasi dan Pemecahan Konflik Teman Sebaya',
          'Kesadaran Kesehatan Mental dan Dukungan Sebaya',
          'Strategi Meningkatkan Konsentrasi dan Motivasi Belajar',
        ],
        Genap: [
          'Eksplorasi Minat Karier dan Profesi Masa Depan',
          'Pengambilan Keputusan yang Bertanggung Jawab',
          'Pencegahan Perilaku Berisiko pada Remaja',
          'Komunikasi Asertif dengan Orang Tua dan Guru',
        ],
      },
      IX: {
        Ganjil: [
          'Perencanaan Studi Lanjut (SMA / SMK / MA / Pesantren)',
          'Persiapan Akademik dan Mental Menghadapi Asesmen Akhir',
          'Mengenali Kekuatan Diri dan Rencana Pengembangan Karier',
          'Manajemen Kecemasan dan Teknik Relaksasi',
        ],
        Genap: [
          'Pemantapan Pilihan Sekolah Lanjutan sesuai Minat dan Bakat',
          'Literasi Keuangan Dasar bagi Remaja',
          'Etika Remaja dan Kepemimpinan Pemuda',
          'Refleksi Perjalanan Belajar di SMP dan Target Masa Depan',
        ],
      },
    },
  },
];

export function normalizeKelasSmp(kelas?: string): NormalizedKelasSmp {
  const k = String(kelas || '').toUpperCase().trim();
  if (k.includes('IX') || k.includes('9')) return 'IX';
  if (k.includes('VIII') || k.includes('8')) return 'VIII';
  return 'VII';
}

export function normalizeSemesterLabel(semester?: string): NormalizedSemester {
  return String(semester || '').toLowerCase().includes('genap') ? 'Genap' : 'Ganjil';
}

export function getKemendikdasmenTopics(
  mataPelajaran?: string,
  kelas?: string,
  semester?: string
): KemendikdasmenTopicResult {
  const kelasNormalized = normalizeKelasSmp(kelas);
  const semesterNormalized = normalizeSemesterLabel(semester);
  const rawMapel = String(mataPelajaran || '').trim();

  const matched = KURIKULUM_NASIONAL_SMP.find((entry) => entry.matcher.test(rawMapel));
  if (matched) {
    const semData = matched.kelas[kelasNormalized];
    const topics = semData[semesterNormalized];
    const allYearTopics = [...semData.Ganjil, ...semData.Genap];
    return {
      topics,
      allYearTopics,
      sumberLabel: `Kurikulum Nasional • BSKAP Kemendikdasmen (Kelas ${kelasNormalized} Sem. ${semesterNormalized})`,
      kelasNormalized,
      semesterNormalized,
      matchedSubjectLabel: matched.label,
    };
  }

  const label = rawMapel || 'Mata Pelajaran';
  const fallbackGanjil = [
    `Konsep Dasar dan Ruang Lingkup ${label} Kelas ${kelasNormalized}`,
    `Penerapan Materi Esensial ${label} dalam Kehidupan Sehari-hari`,
    `Analisis Kasus dan Proyek Kolaboratif ${label} Semester Ganjil`,
  ];
  const fallbackGenap = [
    `Pendalaman Kompetensi dan Aplikasi ${label} Kelas ${kelasNormalized}`,
    `Pemecahan Masalah Kontekstual ${label} Semester Genap`,
    `Proyek Terpadu dan Refleksi Pembelajaran ${label}`,
  ];
  return {
    topics: semesterNormalized === 'Genap' ? fallbackGenap : fallbackGanjil,
    allYearTopics: [...fallbackGanjil, ...fallbackGenap],
    sumberLabel: `Standar Kurikulum Nasional (Kelas ${kelasNormalized} Sem. ${semesterNormalized})`,
    kelasNormalized,
    semesterNormalized,
    matchedSubjectLabel: label,
  };
}

export function getDefaultTopicForDocType(
  tipe: string,
  mataPelajaran?: string,
  kelas?: string,
  semester?: string
): string {
  const res = getKemendikdasmenTopics(mataPelajaran, kelas, semester);
  if (tipe === 'atp' || tipe === 'prota') {
    const picks = res.allYearTopics.slice(0, 4);
    return picks.join('; ');
  }
  if (tipe === 'prosem') {
    return res.topics.slice(0, 3).join('; ');
  }
  return res.topics[0] || '';
}
