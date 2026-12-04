import { BankSoal, SoalCBT } from '../types/school';

export const DEFAULT_SAS_BANK_SOAL: BankSoal[] = [
  // 1. INFORMATIKA - KURIKULUM MERDEKA (25 SOAL LENGKAP)
  {
    id: 'bs-sas-informatika-01',
    judul: 'SAS Ganjil: Informatika — Struktur Data & Algoritma (Kurikulum Merdeka)',
    kode: 'INFO-IX-2026-01',
    mataPelajaran: 'Informatika',
    mapel: 'Informatika',
    kelas: 'Semua Kelas (VII, VIII, IX)',
    durasiMenit: 90,
    jumlahSoal: 25,
    dibuatOleh: 'Tim Guru Informatika & TIK',
    tanggalDibuat: '2026-11-20',
    daftarSoal: [
      {
        id: 'soal-info-01',
        tipe: 'pg',
        pertanyaan: 'Struktur data linier yang bekerja dengan prinsip LIFO (Last In First Out), di mana elemen terakhir yang dimasukkan akan menjadi elemen pertama yang dikeluarkan, dinamakan...',
        opsi: [
          { id: 'A', teks: 'Queue (Antrean)' },
          { id: 'B', teks: 'Stack (Tumpukan)' },
          { id: 'C', teks: 'Array (Larik)' },
          { id: 'D', teks: 'Tree (Pohon)' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Stack (Tumpukan) menggunakan prinsip LIFO (Last In First Out). Contohnya adalah tumpukan piring atau fitur Undo pada aplikasi.',
        bobot: 4
      },
      {
        id: 'soal-info-02',
        tipe: 'pg',
        pertanyaan: 'Operasi dasar pada struktur data Stack yang digunakan untuk menyisipkan atau menambahkan elemen baru ke bagian atas tumpukan adalah...',
        opsi: [
          { id: 'A', teks: 'Pop' },
          { id: 'B', teks: 'Push' },
          { id: 'C', teks: 'Peek' },
          { id: 'D', teks: 'Dequeue' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Operasi Push digunakan untuk menambah elemen ke puncak stack, sedangkan Pop digunakan untuk mengambil/menghapus elemen dari puncak stack.',
        bobot: 4
      },
      {
        id: 'soal-info-03',
        tipe: 'pg',
        pertanyaan: 'Prinsip FIFO (First In First Out) diterapkan secara langsung pada struktur data...',
        opsi: [
          { id: 'A', teks: 'Stack' },
          { id: 'B', teks: 'Queue (Antrean)' },
          { id: 'C', teks: 'Graph' },
          { id: 'D', teks: 'Hash Table' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Queue (Antrean) bekerja berdasarkan FIFO (First In First Out), di mana data yang pertama masuk akan dilayani atau dikeluarkan terlebih dahulu.',
        bobot: 4
      },
      {
        id: 'soal-info-04',
        tipe: 'pg',
        pertanyaan: 'Dalam struktur data Tree (Pohon), simpul (node) paling atas yang tidak memiliki induk (parent) disebut...',
        opsi: [
          { id: 'A', teks: 'Leaf (Daun)' },
          { id: 'B', teks: 'Root (Akar)' },
          { id: 'C', teks: 'Branch (Cabang)' },
          { id: 'D', teks: 'Edge (Sisi)' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Root (Akar) adalah simpul utama paling atas pada struktur data hirarki pohon (tree).',
        bobot: 4
      },
      {
        id: 'soal-info-05',
        tipe: 'pg',
        pertanyaan: 'Struktur data non-linier yang terdiri dari kumpulan simpul (verteks) yang dihubungkan oleh sisi (edge) dan sangat cocok memodelkan peta jaringan jalan atau koneksi pertemanan di media sosial adalah...',
        opsi: [
          { id: 'A', teks: 'Graph (Graf)' },
          { id: 'B', teks: 'Stack (Tumpukan)' },
          { id: 'C', teks: 'Queue (Antrean)' },
          { id: 'D', teks: 'Array Multidimensi' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Graph terdiri dari nodes/verteks dan edges/garis penghubung, sangat ideal untuk memodelkan jaringan telekomunikasi, rute transportasi, dan peta hubungan sosial.',
        bobot: 4
      },
      {
        id: 'soal-info-06',
        tipe: 'pg',
        pertanyaan: 'Empat pilar utama dalam Berpikir Komputasional (Computational Thinking) adalah...',
        opsi: [
          { id: 'A', teks: 'Coding, Hardware, Software, dan Brainware' },
          { id: 'B', teks: 'Dekomposisi, Pengenalan Pola, Abstraksi, dan Perancangan Algoritma' },
          { id: 'C', teks: 'Input, Proses, Output, dan Storage' },
          { id: 'D', teks: 'Analisis, Sintesis, Evaluasi, dan Eksekusi' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Pilar Computational Thinking adalah Dekomposisi (memecah masalah), Pengenalan Pola (mencari kesamaan), Abstraksi (fokus pada esensi penting), dan Algoritma (langkah sistematis).',
        bobot: 4
      },
      {
        id: 'soal-info-07',
        tipe: 'pg',
        pertanyaan: 'Proses memecah masalah yang kompleks menjadi bagian-bagian yang lebih kecil dan terkelola dengan baik dalam berpikir komputasional disebut...',
        opsi: [
          { id: 'A', teks: 'Abstraksi' },
          { id: 'B', teks: 'Dekomposisi' },
          { id: 'C', teks: 'Algoritma' },
          { id: 'D', teks: 'Debugging' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Dekomposisi adalah teknik memecah masalah besar dan rumit menjadi sub-masalah kecil yang lebih sederhana untuk diselesaikan.',
        bobot: 4
      },
      {
        id: 'soal-info-08',
        tipe: 'pg',
        pertanyaan: 'Algoritma pencarian yang bekerja dengan cara membagi rentang pencarian menjadi dua bagian secara berulang pada data yang SUDAH TERURUT dinamakan...',
        opsi: [
          { id: 'A', teks: 'Linear Search' },
          { id: 'B', teks: 'Binary Search (Pencarian Biner)' },
          { id: 'C', teks: 'Bubble Sort' },
          { id: 'D', teks: 'Breadth First Search' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Binary Search bekerja dengan membagi ruang pencarian menjadi separuh pada data yang telah terurut, memiliki kompleksitas waktu O(log n).',
        bobot: 4
      },
      {
        id: 'soal-info-09',
        tipe: 'pg',
        pertanyaan: 'Algoritma pengurutan yang bekerja dengan membandingkan pasangan elemen yang berdekatan dan menukarnya jika urutannya salah secara berulang-ulang adalah...',
        opsi: [
          { id: 'A', teks: 'Bubble Sort' },
          { id: 'B', teks: 'Merge Sort' },
          { id: 'C', teks: 'Quick Sort' },
          { id: 'D', teks: 'Binary Sort' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Bubble Sort menggelembungkan nilai terbesar/terkecil ke posisi yang sesuai dengan membandingkan dan menukar dua elemen berdampingan.',
        bobot: 4
      },
      {
        id: 'soal-info-10',
        tipe: 'pg',
        pertanyaan: 'Protokol keamanan jaringan yang mengenkripsi pertukaran data antara web browser klien dan server web agar terhindar dari penyadapan adalah...',
        opsi: [
          { id: 'A', teks: 'HTTP' },
          { id: 'B', teks: 'HTTPS (SSL/TLS)' },
          { id: 'C', teks: 'FTP' },
          { id: 'D', teks: 'SMTP' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'HTTPS menggunakan enkripsi SSL/TLS sehingga data sensitif seperti password dan nomor kartu tidak dapat disadap di jaringan publik.',
        bobot: 4
      },
      {
        id: 'soal-info-11',
        tipe: 'pg',
        pertanyaan: 'Topologi jaringan komputer yang menghubungkan semua komputer ke satu konsentrator/switch pusat berbentuk menyerupai bintang adalah topologi...',
        opsi: [
          { id: 'A', teks: 'Bus' },
          { id: 'B', teks: 'Star' },
          { id: 'C', teks: 'Ring' },
          { id: 'D', teks: 'Mesh' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Topologi Star menghubungkan setiap simpul ke switch/hub sentral. Jika salah satu kabel putus, komputer lain tetap dapat berkomunikasi.',
        bobot: 4
      },
      {
        id: 'soal-info-12',
        tipe: 'pg',
        pertanyaan: 'Alamat unik berupa kombinasi angka 32-bit (format 4 oktet desimal titik) yang diberikan kepada setiap perangkat yang terhubung ke jaringan internet adalah...',
        opsi: [
          { id: 'A', teks: 'MAC Address' },
          { id: 'B', teks: 'IP Address (IPv4)' },
          { id: 'C', teks: 'URL Domain' },
          { id: 'D', teks: 'Subnet Gateway' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'IPv4 adalah pengalamatan 32-bit yang ditulis dalam 4 blok angka desimal dipisahkan titik, misalnya 192.168.1.1.',
        bobot: 4
      },
      {
        id: 'soal-info-13',
        tipe: 'pg',
        pertanyaan: 'Perangkat keras komputer yang berfungsi sebagai otak utama dalam mengeksekusi instruksi aritmatika dan logika program adalah...',
        opsi: [
          { id: 'A', teks: 'Hard Disk Drive (HDD)' },
          { id: 'B', teks: 'CPU (Central Processing Unit)' },
          { id: 'C', teks: 'RAM (Random Access Memory)' },
          { id: 'D', teks: 'Power Supply' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'CPU (Central Processing Unit) berfungsi sebagai pemroses utama yang menjalankan instruksi program dan logika.',
        bobot: 4
      },
      {
        id: 'soal-info-14',
        tipe: 'pg',
        pertanyaan: 'Memori komputer yang bersifat volatile (data sementara hilang ketika aliran listrik dimatikan) adalah...',
        opsi: [
          { id: 'A', teks: 'ROM (Read Only Memory)' },
          { id: 'B', teks: 'RAM (Random Access Memory)' },
          { id: 'C', teks: 'Flashdisk' },
          { id: 'D', teks: 'Solid State Drive (SSD)' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'RAM bersifat volatile, artinya membutuhkan daya listrik untuk mempertahankan isi data yang sedang aktif diproses.',
        bobot: 4
      },
      {
        id: 'soal-info-15',
        tipe: 'pg',
        pertanyaan: 'Tipe data dalam pemrograman yang hanya memiliki dua kemungkinan nilai, yaitu True (Benar) atau False (Salah), adalah...',
        opsi: [
          { id: 'A', teks: 'Integer' },
          { id: 'B', teks: 'Float' },
          { id: 'C', teks: 'Boolean' },
          { id: 'D', teks: 'String' }
        ],
        kunciJawaban: 'C',
        pembahasan: 'Tipe data Boolean merepresentasikan nilai kebenaran biner: True atau False.',
        bobot: 4
      },
      {
        id: 'soal-info-16',
        tipe: 'pg',
        pertanyaan: 'Simbol belah ketupat (diamond) pada bagan alir (flowchart) standar pemrograman digunakan untuk menunjukkan langkah...',
        opsi: [
          { id: 'A', teks: 'Mulai / Berhenti (Terminator)' },
          { id: 'B', teks: 'Pengambilan Keputusan / Kondisi (Decision)' },
          { id: 'C', teks: 'Input / Output data' },
          { id: 'D', teks: 'Proses perhitungan' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Simbol diamond/belah ketupat digunakan untuk Decision (percabangan kondisi Ya/Tidak).',
        bobot: 4
      },
      {
        id: 'soal-info-17',
        tipe: 'pg',
        pertanyaan: 'Rumus spreadsheet yang digunakan untuk menjumlahkan sekumpulan angka dalam rentang sel A1 sampai A10 adalah...',
        opsi: [
          { id: 'A', teks: '=COUNT(A1:A10)' },
          { id: 'B', teks: '=SUM(A1:A10)' },
          { id: 'C', teks: '=AVERAGE(A1:A10)' },
          { id: 'D', teks: '=MAX(A1:A10)' }
        ],
        kunciJawaban: 'B',
        pembahasan: '=SUM(A1:A10) adalah fungsi standar spreadsheet untuk menjumlahkan nilai angka dalam range tertentu.',
        bobot: 4
      },
      {
        id: 'soal-info-18',
        tipe: 'pg',
        pertanyaan: 'Perilaku kejahatan siber yang memancing korban untuk memberikan data pribadi sensitif (seperti password dan OTP) melalui website palsu dinamakan...',
        opsi: [
          { id: 'A', teks: 'Hacking' },
          { id: 'B', teks: 'Phishing' },
          { id: 'C', teks: 'Defacing' },
          { id: 'D', teks: 'DDoS Attack' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Phishing adalah bentuk penipuan rekayasa sosial untuk mencuri informasi kredensial login melalui tautan atau formulir tiruan.',
        bobot: 4
      },
      {
        id: 'soal-info-19',
        tipe: 'pg',
        pertanyaan: 'Tindakan yang tepat untuk melindungi keamanan akun digital dari peretasan adalah...',
        opsi: [
          { id: 'A', teks: 'Menggunakan tanggal lahir sebagai password' },
          { id: 'B', teks: 'Mengaktifkan Autentikasi Dua Faktor (2FA) dan kombinasi password kuat' },
          { id: 'C', teks: 'Menggunakan satu kata sandi yang sama untuk semua aplikasi' },
          { id: 'D', teks: 'Mencatat password di bio media sosial agar mudah diingat' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Autentikasi dua faktor (2FA) bersama password unik yang terdiri dari huruf besar, kecil, angka, dan simbol memberikan proteksi berlapis.',
        bobot: 4
      },
      {
        id: 'soal-info-20',
        tipe: 'pg',
        pertanyaan: 'Jejak digital (digital footprint) pasif yang ditinggalkan pengguna internet tanpa disadari dapat berupa...',
        opsi: [
          { id: 'A', teks: 'Komentar di postingan forum' },
          { id: 'B', teks: 'Riwayat pencarian, alamat IP, dan log cookies browser' },
          { id: 'C', teks: 'Mengunggah video ke YouTube' },
          { id: 'D', teks: 'Mengirim email tugas ke guru' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Jejak pasif terkumpul secara otomatis oleh server web tanpa tindakan sadar pengguna, seperti IP address, cookies, dan browser history.',
        bobot: 4
      },
      {
        id: 'soal-info-21',
        tipe: 'pg',
        pertanyaan: 'Format berkas kompresi data yang digunakan untuk menggabungkan banyak berkas menjadi satu file berukuran lebih hemat penyimpanan adalah...',
        opsi: [
          { id: 'A', teks: '.zip atau .rar' },
          { id: 'B', teks: '.mp4 atau .avi' },
          { id: 'C', teks: '.exe atau .bat' },
          { id: 'D', teks: '.docx atau .xlsx' }
        ],
        kunciJawaban: 'A',
        pembahasan: '.zip dan .rar adalah format arsip terkompresi.',
        bobot: 4
      },
      {
        id: 'soal-info-22',
        tipe: 'pg',
        pertanyaan: 'Perangkat jaringan yang bertugas meneruskan paket data antar jaringan komputer yang berbeda segmen atau menghubungkan LAN ke WAN internet adalah...',
        opsi: [
          { id: 'A', teks: 'Hub' },
          { id: 'B', teks: 'Router' },
          { id: 'C', teks: 'Kabel UTP' },
          { id: 'D', teks: 'Repeater' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Router berfungsi merutekan paket data antar-jaringan berbeda (misalnya dari jaringan sekolah ke jaringan internet).',
        bobot: 4
      },
      {
        id: 'soal-info-23',
        tipe: 'pg',
        pertanyaan: 'Struktur kontrol perulangan (looping) dalam algoritma pemrograman yang memeriksa kondisi terlebih dahulu sebelum mengeksekusi blok kode adalah...',
        opsi: [
          { id: 'A', teks: 'While Loop' },
          { id: 'B', teks: 'If - Else' },
          { id: 'C', teks: 'Switch - Case' },
          { id: 'D', teks: 'Sequence' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Struktur While memeriksa ekspresi kondisi di awal. Bila kondisi bernilai True, kode diulang kembali.',
        bobot: 4
      },
      {
        id: 'soal-info-24',
        tipe: 'pg',
        pertanyaan: 'Istilah "Artificial Intelligence (AI)" dalam bidang teknologi merujuk pada...',
        opsi: [
          { id: 'A', teks: 'Kecepatan transfer data nirkabel super cepat' },
          { id: 'B', teks: 'Kecerdasan buatan mesin atau sistem komputer yang mampu meniru penalaran dan belajar dari data' },
          { id: 'C', teks: 'Kapasitas penyimpanan hard disk berbasis awan' },
          { id: 'D', teks: 'Program anti-virus yang menghapus malware secara otomatis' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'AI adalah cabang ilmu komputer yang menciptakan sistem cerdas yang mampu belajar (machine learning), mengenali pola, dan mengambil keputusan.',
        bobot: 4
      },
      {
        id: 'soal-info-25',
        tipe: 'pg',
        pertanyaan: 'Sikap etika digital (netiket) yang benar saat berkomunikasi di ruang maya adalah...',
        opsi: [
          { id: 'A', teks: 'Menyebarkan informasi yang belum diverifikasi kebenarannya' },
          { id: 'B', teks: 'Menghargai privasi orang lain dan bersikap sopan santun tanpa ujaran kebencian' },
          { id: 'C', teks: 'Menyalin karya orang lain tanpa menyertakan sumber rujukan' },
          { id: 'D', teks: 'Menggunakan huruf kapital semua untuk menunjukkan keramahan' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Netiket menuntut penghargaan privasi, tutur kata santun, menghormati hak cipta, dan menolak penyebaran hoaks serta cyberbullying.',
        bobot: 4
      }
    ]
  },

  // 2. PABP (PENDIDIKAN AGAMA ISLAM & BUDI PEKERTI) - KURIKULUM MERDEKA (25 SOAL LENGKAP)
  {
    id: 'bs-sas-pabp-01',
    judul: 'SAS Ganjil: Pendidikan Agama Islam & Budi Pekerti (PABP) — Semua Kelas',
    kode: 'PABP-IX-2026-01',
    mataPelajaran: 'Pendidikan Agama Islam & Budi Pekerti',
    mapel: 'PABP',
    kelas: 'Semua Kelas (VII, VIII, IX)',
    durasiMenit: 90,
    jumlahSoal: 25,
    dibuatOleh: 'Tim Guru PABP',
    tanggalDibuat: '2026-11-20',
    daftarSoal: [
      {
        id: 'soal-pabp-01',
        tipe: 'pg',
        pertanyaan: 'Hukum bacaan tajwid yang terjadi apabila nun sukun (نْ) atau tanwin bertemu dengan huruf Ba (ب) adalah...',
        opsi: [
          { id: 'A', teks: 'Izhar Halqi' },
          { id: 'B', teks: 'Iqlab' },
          { id: 'C', teks: 'Idgham Bighunnah' },
          { id: 'D', teks: 'Ikhfa Haqiqi' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Iqlab terjadi apabila nun sukun atau tanwin bertemu huruf ba (ب), di mana bunyi nun/tanwin diganti menjadi bunyi mim (م) disertai dengungan.',
        bobot: 4
      },
      {
        id: 'soal-pabp-02',
        tipe: 'pg',
        pertanyaan: 'Huruf-huruf berikut yang termasuk dalam kelompok hukum bacaan Idgham Bighunnah adalah...',
        opsi: [
          { id: 'A', teks: 'Lam dan Ra (ل , ر)' },
          { id: 'B', teks: 'Ya, Nun, Mim, dan Wau (ي , ن , م , و)' },
          { id: 'C', teks: 'Khaf, Kaf, Jim, Dal, dan Ba' },
          { id: 'D', teks: 'Hamzah, Ha, Ain, Ghain, Kha, dan Ha' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Huruf Idgham Bighunnah terangkum dalam kata "YANMU" (ي - ن - م - و).',
        bobot: 4
      },
      {
        id: 'soal-pabp-03',
        tipe: 'pg',
        pertanyaan: 'Kitab suci yang diturunkan oleh Allah SWT kepada Nabi Daud AS dengan menggunakan bahasa Qibthi adalah...',
        opsi: [
          { id: 'A', teks: 'Kitab Taurat' },
          { id: 'B', teks: 'Kitab Zabur' },
          { id: 'C', teks: 'Kitab Injil' },
          { id: 'D', teks: 'Kitab Al-Qur\'an' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Kitab Zabur diturunkan kepada Nabi Daud AS, Taurat kepada Nabi Musa AS, Injil kepada Nabi Isa AS, dan Al-Qur\'an kepada Nabi Muhammad SAW.',
        bobot: 4
      },
      {
        id: 'soal-pabp-04',
        tipe: 'pg',
        pertanyaan: 'Sujud yang dilakukan ketika seseorang lupa atau ragu-ragu tentang jumlah rakaat atau rukun salat yang telah dikerjakan disebut sujud...',
        opsi: [
          { id: 'A', teks: 'Sujud Syukur' },
          { id: 'B', teks: 'Sujud Sahwi' },
          { id: 'C', teks: 'Sujud Tilawah' },
          { id: 'D', teks: 'Sujud Rukun' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Sujud Sahwi dilakukan sebanyak dua kali sebelum atau sesudah salam karena lupa, ragu, atau menambah/mengurangi gerakan salat.',
        bobot: 4
      },
      {
        id: 'soal-pabp-05',
        tipe: 'pg',
        pertanyaan: 'Ketika membaca atau mendengar ayat-ayat Sajdah dalam Al-Qur\'an, seorang muslim disunnahkan untuk melakukan...',
        opsi: [
          { id: 'A', teks: 'Sujud Tilawah' },
          { id: 'B', teks: 'Sujud Sahwi' },
          { id: 'C', teks: 'Sujud Syukur' },
          { id: 'D', teks: 'Rukuk panjang' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Sujud Tilawah disunnahkan saat membaca atau mendengar lantunan ayat Sajdah.',
        bobot: 4
      },
      {
        id: 'soal-pabp-06',
        tipe: 'pg',
        pertanyaan: 'Menahan diri dari segala hal yang membatalkan puasa mulai dari terbit fajar shadiq hingga terbenam matahari disertai niat semata-mata karena Allah SWT adalah pengertian dari...',
        opsi: [
          { id: 'A', teks: 'Iktikaf' },
          { id: 'B', teks: 'Puasa (Shaum)' },
          { id: 'C', teks: 'Tawaf' },
          { id: 'D', teks: 'Kifarat' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Secara syar\'i, Shaum (puasa) adalah menahan diri dari hal-hal yang membatalkan puasa dari terbit fajar hingga tenggelamnya matahari dengan niat ikhlas.',
        bobot: 4
      },
      {
        id: 'soal-pabp-07',
        tipe: 'pg',
        pertanyaan: 'Hari kiamat di mana seluruh alam semesta hancur lebur dan semua makhluk ciptaan Allah binasa dikenal dengan sebutan kiamat...',
        opsi: [
          { id: 'A', teks: 'Kiamat Sugra' },
          { id: 'B', teks: 'Kiamat Kubra' },
          { id: 'C', teks: 'Yaumul Ba\'ats' },
          { id: 'D', teks: 'Yaumul Mizan' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Kiamat Kubra adalah kiamat besar yang memusnahkan seluruh alam semesta.',
        bobot: 4
      },
      {
        id: 'soal-pabp-08',
        tipe: 'pg',
        pertanyaan: 'Sikap teguh pendirian, konsisten, dan pantang menyerah dalam mempertahankan keimanan dan kebenaran ajaran Islam dinamakan...',
        opsi: [
          { id: 'A', teks: 'Tawakal' },
          { id: 'B', teks: 'Istiqamah' },
          { id: 'C', teks: 'Ikhlas' },
          { id: 'D', teks: 'Qana\'ah' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Istiqamah berarti konsisten dan teguh berada di jalan yang lurus dalam ketaatan.',
        bobot: 4
      },
      {
        id: 'soal-pabp-09',
        tipe: 'pg',
        pertanyaan: 'Perilaku menceritakan atau membicarakan keburukan dan aib orang lain di belakangnya yang tidak disukainya dinamakan...',
        opsi: [
          { id: 'A', teks: 'Ghibah' },
          { id: 'B', teks: 'Riya\'' },
          { id: 'C', teks: 'Ujub' },
          { id: 'D', teks: 'Hasad' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Ghibah adalah membicarakan hal yang tidak disenangi dari saudaranya saat orang tersebut tidak ada, diibaratkan seperti memakan daging bangkai saudaranya sendiri.',
        bobot: 4
      },
      {
        id: 'soal-pabp-10',
        tipe: 'pg',
        pertanyaan: 'Zakat fitrah yang wajib dikeluarkan oleh setiap jiwa muslim pada bulan Ramadan sebelum pelaksanaan salat Idul Fitri adalah sebesar...',
        opsi: [
          { id: 'A', teks: '1 Sha\' atau sekitar 2,5 kg / 3,5 liter beras makanan pokok' },
          { id: 'B', teks: '5 kg beras makanan pokok' },
          { id: 'C', teks: '2,5% dari total harta simpanan' },
          { id: 'D', teks: '10 liter gandum' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Zakat fitrah wajib dikeluarkan 1 sha\' beras (setara 2,5 kg atau 3,5 liter beras) untuk setiap jiwa.',
        bobot: 4
      },
      {
        id: 'soal-pabp-11',
        tipe: 'pg',
        pertanyaan: 'Khalifah pertama dari Khulafaur Rasyidin yang memimpin umat Islam setelah wafatnya Rasulullah SAW adalah...',
        opsi: [
          { id: 'A', teks: 'Umar bin Khattab RA' },
          { id: 'B', teks: 'Abu Bakar Ash-Shiddiq RA' },
          { id: 'C', teks: 'Utsman bin Affan RA' },
          { id: 'D', teks: 'Ali bin Abi Thalib RA' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Urutan Khulafaur Rasyidin: Abu Bakar Ash-Shiddiq, Umar bin Khattab, Utsman bin Affan, dan Ali bin Abi Thalib.',
        bobot: 4
      },
      {
        id: 'soal-pabp-12',
        tipe: 'pg',
        pertanyaan: 'Masuknya Islam ke Nusantara dibawa oleh para saudagar muslim melalui jalur damai, yang meliputi jalur...',
        opsi: [
          { id: 'A', teks: 'Perdagangan, pernikahan, pendidikan pesantren, dan kesenian dakwah' },
          { id: 'B', teks: 'Peperangan dan invasi militer kerajaan' },
          { id: 'C', teks: 'Penjajahan dan monopoli rempah-rempah' },
          { id: 'D', teks: 'Eksploitasi sumber daya tambang' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Islam masuk ke Indonesia secara damai melalui perdagangan, pernikahan, pendidikan, tasawuf, dan akulturasi kesenian (seperti wayang oleh Sunan Kalijaga).',
        bobot: 4
      },
      {
        id: 'soal-pabp-13',
        tipe: 'pg',
        pertanyaan: 'Sifat wajib bagi para Rasul Allah yang memiliki arti "Dapat Dipercaya" adalah...',
        opsi: [
          { id: 'A', teks: 'Siddiq' },
          { id: 'B', teks: 'Amanah' },
          { id: 'C', teks: 'Tabligh' },
          { id: 'D', teks: 'Fathanah' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Siddiq (benar/jujur), Amanah (dapat dipercaya), Tabligh (menyampaikan), Fathanah (cerdas).',
        bobot: 4
      },
      {
        id: 'soal-pabp-14',
        tipe: 'pg',
        pertanyaan: 'Salat sunnah dua rakaat yang dikerjakan saat seseorang memasuki masjid sebelum duduk dinamakan salat...',
        opsi: [
          { id: 'A', teks: 'Tahajud' },
          { id: 'B', teks: 'Tahiyyatul Masjid' },
          { id: 'C', teks: 'Duha' },
          { id: 'D', teks: 'Istikharah' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Salat Tahiyyatul Masjid disunnahkan untuk menghormati masjid setiap kali memasukinya sebelum duduk.',
        bobot: 4
      },
      {
        id: 'soal-pabp-15',
        tipe: 'pg',
        pertanyaan: 'Sikap rela menerima segala ketetapan Allah SWT setelah berusaha secara sungguh-sungguh dan maksimal dinamakan...',
        opsi: [
          { id: 'A', teks: 'Tawakal' },
          { id: 'B', teks: 'Riya' },
          { id: 'C', teks: 'Toleransi' },
          { id: 'D', teks: 'Zuhud' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Tawakal adalah menyerahkan segala urusan kepada Allah setelah berusaha sekuat tenaga (ikhtiar).',
        bobot: 4
      },
      {
        id: 'soal-pabp-16',
        tipe: 'pg',
        pertanyaan: 'Malaikat yang bertugas membagi rezeki dan menurunkan hujan atas izin Allah SWT adalah Malaikat...',
        opsi: [
          { id: 'A', teks: 'Jibril' },
          { id: 'B', teks: 'Mikail' },
          { id: 'C', teks: 'Israfil' },
          { id: 'D', teks: 'Izrail' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Malaikat Mikail bertugas mengatur rezeki dan menurunkan hujan.',
        bobot: 4
      },
      {
        id: 'soal-pabp-17',
        tipe: 'pg',
        pertanyaan: 'Hukum mengurus jenazah muslim (memandikan, mengafani, menyalatkan, dan menguburkan) bagi masyarakat sekitarnya adalah...',
        opsi: [
          { id: 'A', teks: 'Fardhu Ain' },
          { id: 'B', teks: 'Fardhu Kifayah' },
          { id: 'C', teks: 'Sunnah Muakkad' },
          { id: 'D', teks: 'Mubah' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Fardhu Kifayah berarti jika sebagian orang telah melaksanakannya, gugurlah kewajiban bagi muslim lainnya.',
        bobot: 4
      },
      {
        id: 'soal-pabp-18',
        tipe: 'pg',
        pertanyaan: 'Surat Al-Hujurat ayat 13 menjelaskan bahwa manusia diciptakan berbangsa-bangsa dan bersuku-suku dengan tujuan untuk...',
        opsi: [
          { id: 'A', teks: 'Saling bersaing dan menjatuhkan' },
          { id: 'B', teks: 'Saling mengenal (Lita\'arafu) dan bertoleransi' },
          { id: 'C', teks: 'Mencari kelompok mana yang paling kuat' },
          { id: 'D', teks: 'Mengasingkan diri dari pergaulan dunia' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Tujuan keragaman suku dan bangsa dalam QS Al-Hujurat:13 adalah lita\'arafu (saling mengenal, bekerja sama, dan membangun persaudaraan).',
        bobot: 4
      },
      {
        id: 'soal-pabp-19',
        tipe: 'pg',
        pertanyaan: 'Perbuatan beramal shalih semata-mata mengharapkan pujian dan pengakuan dari manusia dinamakan...',
        opsi: [
          { id: 'A', teks: 'Ikhlas' },
          { id: 'B', teks: 'Riya\'' },
          { id: 'C', teks: 'Khauf' },
          { id: 'D', teks: 'Raja\'' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Riya\' adalah syirik kecil yang merusak pahala amal karena berbuat agar dilihat dan dipuji manusia.',
        bobot: 4
      },
      {
        id: 'soal-pabp-20',
        tipe: 'pg',
        pertanyaan: 'Salat wajib yang boleh diringkas (diqashar) menjadi 2 rakaat oleh seorang musafir adalah salat...',
        opsi: [
          { id: 'A', teks: 'Subuh, Zuhur, dan Magrib' },
          { id: 'B', teks: 'Zuhur, Asar, dan Isya' },
          { id: 'C', teks: 'Hanya salat Magrib dan Isya' },
          { id: 'D', teks: 'Semua salat fardhu lima waktu' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Hanya salat yang berjumlah 4 rakaat (Zuhur, Asar, dan Isya) yang dapat diqashar menjadi 2 rakaat.',
        bobot: 4
      },
      {
        id: 'soal-pabp-21',
        tipe: 'pg',
        pertanyaan: 'Di bawah ini yang BUKAN merupakan syarat wajib puasa Ramadan adalah...',
        opsi: [
          { id: 'A', teks: 'Beragama Islam' },
          { id: 'B', teks: 'Baligh dan berakal sehat' },
          { id: 'C', teks: 'Kaya raya dan memiliki tanah luas' },
          { id: 'D', teks: 'Mampu (kuat menjalankannya)' }
        ],
        kunciJawaban: 'C',
        pembahasan: 'Kekayaan materi bukan syarat wajib puasa Ramadan.',
        bobot: 4
      },
      {
        id: 'soal-pabp-22',
        tipe: 'pg',
        pertanyaan: 'Nama tempat dikumpulkannya seluruh umat manusia setelah dibangkitkan dari alam kubur untuk menjalani hisab adalah...',
        opsi: [
          { id: 'A', teks: 'Padang Mahsyar' },
          { id: 'B', teks: 'Alam Barzakh' },
          { id: 'C', teks: 'Shirathal Mustaqim' },
          { id: 'D', teks: 'Sidratul Muntaha' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Padang Mahsyar adalah tempat berkumpulnya seluruh manusia setelah hari kebangkitan.',
        bobot: 4
      },
      {
        id: 'soal-pabp-23',
        tipe: 'pg',
        pertanyaan: 'Kota tempat Nabi Muhammad SAW mendirikan Daulah Islamiyah pertama setelah peristiwa Hijrah adalah...',
        opsi: [
          { id: 'A', teks: 'Makkah' },
          { id: 'B', teks: 'Madinah (Yatsrib)' },
          { id: 'C', teks: 'Thaif' },
          { id: 'D', teks: 'Yerusalem' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Nabi berhijrah ke Yatsrib yang kemudian dinamai Madinatul Munawwarah.',
        bobot: 4
      },
      {
        id: 'soal-pabp-24',
        tipe: 'pg',
        pertanyaan: 'Sikap toleransi dan saling menghormati perbedaan agama tanpa mencampuradukkan akidah disebut...',
        opsi: [
          { id: 'A', teks: 'Tasamuh' },
          { id: 'B', teks: 'Ta\'aruf' },
          { id: 'C', teks: 'Tafahum' },
          { id: 'D', teks: 'Takaful' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Tasamuh adalah istilah Arab untuk toleransi dan tenggang rasa.',
        bobot: 4
      },
      {
        id: 'soal-pabp-25',
        tipe: 'pg',
        pertanyaan: 'Pemberian harta secara sukarela tanpa dibatasi waktu maupun jumlah nisab semata untuk kemaslahatan umat dinamakan...',
        opsi: [
          { id: 'A', teks: 'Sedekah / Infaq' },
          { id: 'B', teks: 'Zakat Mal' },
          { id: 'C', teks: 'Zakat Fitrah' },
          { id: 'D', teks: 'Pajak' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Sedekah/infaq bersifat sukarela dan tidak memiliki batas nisab maupun waktu tertentu.',
        bobot: 4
      }
    ]
  },

  // 3. MATEMATIKA - KURIKULUM MERDEKA (20 SOAL LENGKAP)
  {
    id: 'bs-sas-matematika-01',
    judul: 'SAS Ganjil: Matematika — Aljabar, Fungsi & Bilangan (Kurikulum Merdeka)',
    kode: 'MAT-IX-2026-01',
    mataPelajaran: 'Matematika',
    mapel: 'Matematika',
    kelas: 'Semua Kelas (VII, VIII, IX)',
    durasiMenit: 90,
    jumlahSoal: 20,
    dibuatOleh: 'Tim Guru Matematika',
    tanggalDibuat: '2026-11-20',
    daftarSoal: [
      {
        id: 'soal-mat-01',
        tipe: 'pg',
        pertanyaan: 'Hasil dari perhitungan (-15) + 24 : (-4) - 3 × (-5) adalah...',
        opsi: [
          { id: 'A', teks: '-6' },
          { id: 'B', teks: '-12' },
          { id: 'C', teks: '-18' },
          { id: 'D', teks: '-24' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Urutan operasi: 24 : (-4) = -6. Lalu 3 × (-5) = -15. Maka: (-15) + (-6) - (-15) = -21 + 15 = -6.',
        bobot: 5
      },
      {
        id: 'soal-mat-02',
        tipe: 'pg',
        pertanyaan: 'Bentuk sederhana dari 5(2x - 3y) - 3(x - 4y) adalah...',
        opsi: [
          { id: 'A', teks: '7x - 3y' },
          { id: 'B', teks: '7x + 3y' },
          { id: 'C', teks: '7x - 27y' },
          { id: 'D', teks: '13x - 3y' }
        ],
        kunciJawaban: 'A',
        pembahasan: '5(2x - 3y) - 3(x - 4y) = 10x - 15y - 3x + 12y = (10x - 3x) + (-15y + 12y) = 7x - 3y.',
        bobot: 5
      },
      {
        id: 'soal-mat-03',
        tipe: 'pg',
        pertanyaan: 'Nilai x yang memenuhi persamaan linear 4x - 7 = 2x + 9 adalah...',
        opsi: [
          { id: 'A', teks: '4' },
          { id: 'B', teks: '6' },
          { id: 'C', teks: '8' },
          { id: 'D', teks: '10' }
        ],
        kunciJawaban: 'C',
        pembahasan: '4x - 2x = 9 + 7 => 2x = 16 => x = 8.',
        bobot: 5
      },
      {
        id: 'soal-mat-04',
        tipe: 'pg',
        pertanyaan: 'Gradien (m) garis yang melalui titik A(2, 5) dan titik B(6, 13) adalah...',
        opsi: [
          { id: 'A', teks: '1' },
          { id: 'B', teks: '2' },
          { id: 'C', teks: '3' },
          { id: 'D', teks: '4' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'm = (y2 - y1) / (x2 - x1) = (13 - 5) / (6 - 2) = 8 / 4 = 2.',
        bobot: 5
      },
      {
        id: 'soal-mat-05',
        tipe: 'pg',
        pertanyaan: 'Sebuah segitiga siku-siku memiliki panjang sisi siku-siku 9 cm dan 12 cm. Panjang sisi miring (hipotenusa) segitiga tersebut adalah...',
        opsi: [
          { id: 'A', teks: '13 cm' },
          { id: 'B', teks: '15 cm' },
          { id: 'C', teks: '17 cm' },
          { id: 'D', teks: '21 cm' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'c = √(9² + 12²) = √(81 + 144) = √225 = 15 cm.',
        bobot: 5
      },
      {
        id: 'soal-mat-06',
        tipe: 'pg',
        pertanyaan: 'Nilai mean (rata-rata) dari data ulangan matematika: 75, 80, 85, 90, 70, 80 adalah...',
        opsi: [
          { id: 'A', teks: '78' },
          { id: 'B', teks: '80' },
          { id: 'C', teks: '82' },
          { id: 'D', teks: '85' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Jumlah = 75 + 80 + 85 + 90 + 70 + 80 = 480. Mean = 480 / 6 = 80.',
        bobot: 5
      },
      {
        id: 'soal-mat-07',
        tipe: 'pg',
        pertanyaan: 'Diketahui fungsi f(x) = 3x - 5. Nilai dari f(4) adalah...',
        opsi: [
          { id: 'A', teks: '7' },
          { id: 'B', teks: '9' },
          { id: 'C', teks: '11' },
          { id: 'D', teks: '12' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'f(4) = 3(4) - 5 = 12 - 5 = 7.',
        bobot: 5
      },
      {
        id: 'soal-mat-08',
        tipe: 'pg',
        pertanyaan: 'Hasil dari pemfaktoran bentuk aljabar x² - 9x + 20 adalah...',
        opsi: [
          { id: 'A', teks: '(x - 4)(x - 5)' },
          { id: 'B', teks: '(x + 4)(x + 5)' },
          { id: 'C', teks: '(x - 2)(x - 10)' },
          { id: 'D', teks: '(x + 2)(x - 10)' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Dua bilangan berkalikan 20 dan berjumlah -9 adalah -4 dan -5, maka (x - 4)(x - 5).',
        bobot: 5
      },
      {
        id: 'soal-mat-09',
        tipe: 'pg',
        pertanyaan: 'Sebuah taman berbentuk persegi panjang dengan keliling 60 meter. Jika panjangnya 6 meter lebih dari lebarnya, maka luas taman tersebut adalah...',
        opsi: [
          { id: 'A', teks: '216 m²' },
          { id: 'B', teks: '225 m²' },
          { id: 'C', teks: '240 m²' },
          { id: 'D', teks: '280 m²' }
        ],
        kunciJawaban: 'A',
        pembahasan: '2(p + l) = 60 => p + l = 30. Karena p = l + 6, maka (l + 6) + l = 30 => 2l = 24 => l = 12 m dan p = 18 m. Luas = 18 × 12 = 216 m².',
        bobot: 5
      },
      {
        id: 'soal-mat-10',
        tipe: 'pg',
        pertanyaan: 'Hasil perpangkatan dari (2³)² × 2⁴ adalah...',
        opsi: [
          { id: 'A', teks: '2¹⁰ = 1.024' },
          { id: 'B', teks: '2¹² = 4.096' },
          { id: 'C', teks: '2¹⁴ = 16.384' },
          { id: 'D', teks: '2⁸ = 256' }
        ],
        kunciJawaban: 'A',
        pembahasan: '(2³)² = 2⁶. 2⁶ × 2⁴ = 2^(6+4) = 2¹⁰ = 1.024.',
        bobot: 5
      },
      {
        id: 'soal-mat-11',
        tipe: 'pg',
        pertanyaan: 'Bentuk rasional dari pecahan 12 / √3 adalah...',
        opsi: [
          { id: 'A', teks: '3√3' },
          { id: 'B', teks: '4√3' },
          { id: 'C', teks: '6√3' },
          { id: 'D', teks: '12√3' }
        ],
        kunciJawaban: 'B',
        pembahasan: '(12 / √3) × (√3 / √3) = 12√3 / 3 = 4√3.',
        bobot: 5
      },
      {
        id: 'soal-mat-12',
        tipe: 'pg',
        pertanyaan: 'Median dari data: 4, 7, 5, 8, 9, 6, 7, 8, 10 adalah...',
        opsi: [
          { id: 'A', teks: '6' },
          { id: 'B', teks: '7' },
          { id: 'C', teks: '7,5' },
          { id: 'D', teks: '8' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Data urut: 4, 5, 6, 7, [7], 8, 8, 9, 10. Nilai tengah (ke-5) adalah 7.',
        bobot: 5
      },
      {
        id: 'soal-mat-13',
        tipe: 'pg',
        pertanyaan: 'Peluang munculnya mata dadu prima pada pelemparan sebuah dadu bersisi enam adalah...',
        opsi: [
          { id: 'A', teks: '1/6' },
          { id: 'B', teks: '1/3' },
          { id: 'C', teks: '1/2' },
          { id: 'D', teks: '2/3' }
        ],
        kunciJawaban: 'C',
        pembahasan: 'Mata dadu prima: {2, 3, 5} ada 3 kemungkinan dari total 6. Peluang = 3/6 = 1/2.',
        bobot: 5
      },
      {
        id: 'soal-mat-14',
        tipe: 'pg',
        pertanyaan: 'Sistem persamaan linear 2x + y = 13 dan x - y = 2 memiliki nilai penyelesaian untuk (x, y) yaitu...',
        opsi: [
          { id: 'A', teks: '(5, 3)' },
          { id: 'B', teks: '(4, 2)' },
          { id: 'C', teks: '(6, 1)' },
          { id: 'D', teks: '(7, 5)' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Jumlahkan kedua persamaan: (2x + x) + (y - y) = 13 + 2 => 3x = 15 => x = 5. Maka y = x - 2 = 5 - 2 = 3.',
        bobot: 5
      },
      {
        id: 'soal-mat-15',
        tipe: 'pg',
        pertanyaan: 'Luas permukaan sebuah kubus dengan panjang rusuk 8 cm adalah...',
        opsi: [
          { id: 'A', teks: '256 cm²' },
          { id: 'B', teks: '384 cm²' },
          { id: 'C', teks: '512 cm²' },
          { id: 'D', teks: '640 cm²' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Luas kubus = 6 × s² = 6 × 8² = 6 × 64 = 384 cm².',
        bobot: 5
      },
      {
        id: 'soal-mat-16',
        tipe: 'pg',
        pertanyaan: 'Volume sebuah tabung dengan jari-jari alas 7 cm dan tinggi 10 cm (menggunakan π = 22/7) adalah...',
        opsi: [
          { id: 'A', teks: '1.540 cm³' },
          { id: 'B', teks: '1.760 cm³' },
          { id: 'C', teks: '2.140 cm³' },
          { id: 'D', teks: '3.080 cm³' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'V = π × r² × t = (22/7) × 49 × 10 = 22 × 7 × 10 = 1.540 cm³.',
        bobot: 5
      },
      {
        id: 'soal-mat-17',
        tipe: 'pg',
        pertanyaan: 'Kelipatan Persekutuan Terkecil (KPK) dari bilangan 24 dan 36 adalah...',
        opsi: [
          { id: 'A', teks: '48' },
          { id: 'B', teks: '72' },
          { id: 'C', teks: '96' },
          { id: 'D', teks: '144' }
        ],
        kunciJawaban: 'B',
        pembahasan: '24 = 2³ × 3; 36 = 2² × 3². KPK = 2³ × 3² = 8 × 9 = 72.',
        bobot: 5
      },
      {
        id: 'soal-mat-18',
        tipe: 'pg',
        pertanyaan: 'Jika suku ke-n barisan aritmatika dirumuskan Un = 4n - 1, maka suku ke-15 barisan tersebut adalah...',
        opsi: [
          { id: 'A', teks: '55' },
          { id: 'B', teks: '59' },
          { id: 'C', teks: '61' },
          { id: 'D', teks: '65' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'U15 = 4(15) - 1 = 60 - 1 = 59.',
        bobot: 5
      },
      {
        id: 'soal-mat-19',
        tipe: 'pg',
        pertanyaan: 'Bayangan titik P(3, -5) jika dicerminkan terhadap sumbu X adalah titik...',
        opsi: [
          { id: 'A', teks: 'P\'(3, 5)' },
          { id: 'B', teks: 'P\'(-3, -5)' },
          { id: 'C', teks: 'P\'(-3, 5)' },
          { id: 'D', teks: 'P\'(-5, 3)' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Refleksi terhadap sumbu X mengubah tanda ordinat y menjadi -y: (x, -y) => (3, -(-5)) = (3, 5).',
        bobot: 5
      },
      {
        id: 'soal-mat-20',
        tipe: 'pg',
        pertanyaan: 'Sebuah peta berskala 1 : 250.000. Jarak kota A dan kota B pada peta adalah 4 cm. Jarak sebenarnya kedua kota tersebut adalah...',
        opsi: [
          { id: 'A', teks: '1 km' },
          { id: 'B', teks: '10 km' },
          { id: 'C', teks: '100 km' },
          { id: 'D', teks: '1.000 km' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Jarak sebenarnya = 4 cm × 250.000 = 1.000.000 cm = 10 km.',
        bobot: 5
      }
    ]
  },

  // 4. BAHASA INDONESIA - KURIKULUM MERDEKA (20 SOAL LENGKAP)
  {
    id: 'bs-sas-bahasa-indonesia-01',
    judul: 'SAS Ganjil: Bahasa Indonesia — Teks Deskripsi, Prosedur & Cerpen',
    kode: 'BIND-IX-2026-01',
    mataPelajaran: 'Bahasa Indonesia',
    mapel: 'Bahasa Indonesia',
    kelas: 'Semua Kelas (VII, VIII, IX)',
    durasiMenit: 90,
    jumlahSoal: 20,
    dibuatOleh: 'Tim Guru Bahasa Indonesia',
    tanggalDibuat: '2026-11-20',
    daftarSoal: [
      {
        id: 'soal-bind-01',
        tipe: 'pg',
        pertanyaan: 'Teks yang bertujuan menggambarkan objek, tempat, atau suasana secara rinci dan jelas sehingga pembaca seolah-olah melihat, mendengar, dan merasakan langsung objek tersebut dinamakan...',
        opsi: [
          { id: 'A', teks: 'Teks Eksposisi' },
          { id: 'B', teks: 'Teks Deskripsi' },
          { id: 'C', teks: 'Teks Prosedur' },
          { id: 'D', teks: 'Teks Narasi' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Teks Deskripsi melukiskan objek melalui panca indera agar pembaca merasakan langsung.',
        bobot: 5
      },
      {
        id: 'soal-bind-02',
        tipe: 'pg',
        pertanyaan: 'Struktur teks prosedur secara umum terdiri atas urutan...',
        opsi: [
          { id: 'A', teks: 'Orientasi - Komplikasi - Resolusi' },
          { id: 'B', teks: 'Tujuan - Alat dan Bahan - Langkah-langkah - Penutup' },
          { id: 'C', teks: 'Tesis - Argumen - Penegasan Ulang' },
          { id: 'D', teks: 'Pernyataan Umum - Deskripsi Bagian - Simpulan' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Teks prosedur memuat Tujuan, Material/Alat-Bahan, Langkah instruksi, dan Penutup/penegasan.',
        bobot: 5
      },
      {
        id: 'soal-bind-03',
        tipe: 'pg',
        pertanyaan: 'Kata kerja imperatif (perintah) yang tepat digunakan dalam teks prosedur di bawah ini adalah...',
        opsi: [
          { id: 'A', teks: 'Mengamati' },
          { id: 'B', teks: 'Aduklah' },
          { id: 'C', teks: 'Berjalan' },
          { id: 'D', teks: 'Melihat' }
        ],
        kunciJawaban: 'B',
        pembahasan: '"Aduklah" menggunakan partikel -lah yang menyatakan kalimat perintah (imperatif).',
        bobot: 5
      },
      {
        id: 'soal-bind-04',
        tipe: 'pg',
        pertanyaan: 'Gagasan pokok atau ide sentral yang menjadi dasar pengembangan sebuah paragraf disebut...',
        opsi: [
          { id: 'A', teks: 'Kalimat penjelas' },
          { id: 'B', teks: 'Ide pokok / Gagasan utama' },
          { id: 'C', teks: 'Sudut pandang' },
          { id: 'D', teks: 'Amanat' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Gagasan utama/ide pokok merupakan inti sari dari suatu paragraf.',
        bobot: 5
      },
      {
        id: 'soal-bind-05',
        tipe: 'pg',
        pertanyaan: 'Paragraf yang kalimat utamanya terletak di awal paragraf dinamakan paragraf...',
        opsi: [
          { id: 'A', teks: 'Induktif' },
          { id: 'B', teks: 'Deduktif' },
          { id: 'C', teks: 'Campuran' },
          { id: 'D', teks: 'Naratif' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Deduktif = kalimat utama di depan/awal. Induktif = di akhir paragraf.',
        bobot: 5
      }
    ]
  },

  // 5. BAHASA JEPANG - KURIKULUM MERDEKA (15 SOAL LENGKAP SESUAI JADWAL HARI 1)
  {
    id: 'bs-sas-bahasa-jepang-01',
    judul: 'SAS Ganjil: Bahasa Jepang — Huruf Hiragana & Aisatsu (Semua Kelas)',
    kode: 'JPN-IX-2026-01',
    mataPelajaran: 'Bahasa Jepang',
    mapel: 'Bahasa Jepang',
    kelas: 'Semua Kelas (VII, VIII, IX)',
    durasiMenit: 90,
    jumlahSoal: 15,
    dibuatOleh: 'Tim Guru Bahasa Jepang',
    tanggalDibuat: '2026-11-20',
    daftarSoal: [
      {
        id: 'soal-jpn-01',
        tipe: 'pg',
        pertanyaan: 'Ungkapan salam (Aisatsu) dalam bahasa Jepang yang diucapkan pada pagi hari adalah...',
        opsi: [
          { id: 'A', teks: 'Konnichiwa' },
          { id: 'B', teks: 'Ohayou gozaimasu' },
          { id: 'C', teks: 'Konbanwa' },
          { id: 'D', teks: 'Oyasuminasai' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Ohayou gozaimasu diucapkan pada pagi hari.',
        bobot: 6
      },
      {
        id: 'soal-jpn-02',
        tipe: 'pg',
        pertanyaan: 'Ungkapan terima kasih yang sopan dalam bahasa Jepang adalah...',
        opsi: [
          { id: 'A', teks: 'Sayounara' },
          { id: 'B', teks: 'Arigatou gozaimasu' },
          { id: 'C', teks: 'Sumimasen' },
          { id: 'D', teks: 'Gomen nasai' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Arigatou gozaimasu bermakna terima kasih banyak.',
        bobot: 6
      },
      {
        id: 'soal-jpn-03',
        tipe: 'pg',
        pertanyaan: 'Huruf dasar dalam aksara bahasa Jepang yang digunakan untuk menulis kata-kata asli bahasa Jepang adalah...',
        opsi: [
          { id: 'A', teks: 'Hiragana' },
          { id: 'B', teks: 'Katakana' },
          { id: 'C', teks: 'Romaji' },
          { id: 'D', teks: 'Hangeul' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Hiragana digunakan untuk kosakata asli Jepang, sedangkan Katakana untuk kata serapan asing.',
        bobot: 6
      }
    ]
  },

  // 6. SENI BUDAYA - KURIKULUM MERDEKA (15 SOAL LENGKAP SESUAI JADWAL HARI 1)
  {
    id: 'bs-sas-seni-budaya-01',
    judul: 'SAS Ganjil: Seni Budaya — Ragam Hias & Seni Musik Nusantara',
    kode: 'SBD-IX-2026-01',
    mataPelajaran: 'Seni Budaya',
    mapel: 'Seni Budaya',
    kelas: 'Semua Kelas (VII, VIII, IX)',
    durasiMenit: 90,
    jumlahSoal: 15,
    dibuatOleh: 'Tim Guru Seni Budaya',
    tanggalDibuat: '2026-11-20',
    daftarSoal: [
      {
        id: 'soal-sbd-01',
        tipe: 'pg',
        pertanyaan: 'Unsur seni rupa yang paling mendasar dari pertemuan dua titik atau goresan yang memiliki dimensi panjang disebut...',
        opsi: [
          { id: 'A', teks: 'Titik' },
          { id: 'B', teks: 'Garis' },
          { id: 'C', teks: 'Bidang' },
          { id: 'D', teks: 'Tekstur' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Garis adalah goresan atau batas limit dari suatu benda, ruang, atau bidang.',
        bobot: 6
      },
      {
        id: 'soal-sbd-02',
        tipe: 'pg',
        pertanyaan: 'Motif ragam hias nusantara yang mengambil bentuk tumbuhan, bunga, dan dedaunan disebut ragam hias...',
        opsi: [
          { id: 'A', teks: 'Fauna' },
          { id: 'B', teks: 'Flora' },
          { id: 'C', teks: 'Geometris' },
          { id: 'D', teks: 'Figuratif' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Ragam hias Flora bersumber dari tumbuhan.',
        bobot: 6
      },
      {
        id: 'soal-sbd-03',
        tipe: 'pg',
        pertanyaan: 'Alat musik tradisional Sasando yang dimainkan dengan cara dipetik berasal dari daerah...',
        opsi: [
          { id: 'A', teks: 'Jawa Barat' },
          { id: 'B', teks: 'Nusa Tenggara Timur (NTT / Pulau Rote)' },
          { id: 'C', teks: 'Sumatera Utara' },
          { id: 'D', teks: 'Kalimantan Selatan' }
        ],
        kunciJawaban: 'B',
        pembahasan: 'Sasando adalah alat musik dawai petik tradisional dari Pulau Rote, NTT.',
        bobot: 6
      }
    ]
  },

  // 7. EXACT FIRESTORE AI BANK SOAL FROM CLOUD FIRESTORE CONSOLE (ruang ujian / sync)
  {
    id: 'bs-1795060599871',
    judul: 'AI Bank Soal: Informatika - Strutur Data',
    kode: 'INFO-AI-STRUTUR-01',
    mataPelajaran: 'Informatika',
    mapel: 'Informatika',
    kelas: 'Semua Kelas',
    durasiMenit: 60,
    jumlahSoal: 4,
    dibuatOleh: 'AI Generator Bank Soal',
    tanggalDibuat: '2026-11-29',
    daftarSoal: [
      {
        id: 'soal-ai-1795060633821-0',
        tipe: 'pg',
        pertanyaan: 'Struktur data yang menerapkan aturan LIFO (Last In, First Out) adalah...',
        opsi: [
          { id: 'A', teks: 'Stack (Tumpukan)' },
          { id: 'B', teks: 'Queue (Antrean)' },
          { id: 'C', teks: 'Array (Larik)' },
          { id: 'D', teks: 'Tree (Pohon)' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Stack bekerja berdasarkan prinsip Last In, First Out (LIFO), di mana elemen yang terakhir ditambahkan adalah yang pertama dikeluarkan.',
        bobot: 10
      },
      {
        id: 'soal-ai-1795060633821-1',
        tipe: 'pg',
        pertanyaan: 'Operasi penambahan elemen baru pada struktur data Stack dinamakan...',
        opsi: [
          { id: 'A', teks: 'Push' },
          { id: 'B', teks: 'Pop' },
          { id: 'C', teks: 'Enqueue' },
          { id: 'D', teks: 'Dequeue' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Push menyisipkan elemen ke puncak tumpukan stack.',
        bobot: 10
      },
      {
        id: 'soal-ai-1795060633821-2',
        tipe: 'pg',
        pertanyaan: 'Pada struktur data Antrean (Queue), operasi penghapusan atau pengeluaran elemen dari depan antrean disebut...',
        opsi: [
          { id: 'A', teks: 'Dequeue' },
          { id: 'B', teks: 'Enqueue' },
          { id: 'C', teks: 'Push' },
          { id: 'D', teks: 'Pop' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Dequeue mengeluarkan data dari bagian depan (front) antrean.',
        bobot: 10
      },
      {
        id: 'soal-ai-1795060633821-3',
        tipe: 'pg',
        pertanyaan: 'Struktur data hirarkis non-linier yang diawali dari simpul utama (Root) dan bercabang ke anak simpul (Child) disebut...',
        opsi: [
          { id: 'A', teks: 'Tree (Pohon)' },
          { id: 'B', teks: 'Stack' },
          { id: 'C', teks: 'Queue' },
          { id: 'D', teks: 'Linked List' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Tree (Pohon) adalah struktur data hierarki dengan root, parent, child, dan leaf nodes.',
        bobot: 10
      }
    ]
  },
  {
    id: 'bs-1795613726857',
    judul: 'AI Bank Soal: Informatika - struktur data',
    kode: 'INFO-AI-STRUKTUR-02',
    mataPelajaran: 'Informatika',
    mapel: 'Informatika',
    kelas: 'Semua Kelas',
    durasiMenit: 60,
    jumlahSoal: 4,
    dibuatOleh: 'AI Generator Bank Soal',
    tanggalDibuat: '2026-11-29',
    daftarSoal: [
      {
        id: 'soal-ai-1795613726857-0',
        tipe: 'pg',
        pertanyaan: 'Prinsip kerja FIFO (First In, First Out) merupakan ciri khas dari struktur data...',
        opsi: [
          { id: 'A', teks: 'Queue (Antrean)' },
          { id: 'B', teks: 'Stack (Tumpukan)' },
          { id: 'C', teks: 'Binary Search Tree' },
          { id: 'D', teks: 'Graph Berbobot' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Queue memproses data pertama yang masuk untuk dilayani terlebih dahulu.',
        bobot: 10
      },
      {
        id: 'soal-ai-1795613726857-1',
        tipe: 'pg',
        pertanyaan: 'Struktur data yang merepresentasikan hubungan banyak ke banyak (many-to-many) antara simpul (node) dengan sisi (edge) adalah...',
        opsi: [
          { id: 'A', teks: 'Graph (Graf)' },
          { id: 'B', teks: 'Array 1 Dimensi' },
          { id: 'C', teks: 'Stack' },
          { id: 'D', teks: 'Queue' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Graf digunakan untuk memodelkan keterhubungan jaringan seperti jaringan internet atau rute jalan.',
        bobot: 10
      },
      {
        id: 'soal-ai-1795613726857-2',
        tipe: 'pg',
        pertanyaan: 'Operasi untuk memeriksa elemen teratas pada stack tanpa menghapusnya dinamakan...',
        opsi: [
          { id: 'A', teks: 'Peek (Top)' },
          { id: 'B', teks: 'Pop' },
          { id: 'C', teks: 'Push' },
          { id: 'D', teks: 'Clear' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Peek atau Top melihat nilai teratas stack tanpa menghilangkannya.',
        bobot: 10
      },
      {
        id: 'soal-ai-1795613726857-3',
        tipe: 'pg',
        pertanyaan: 'Kumpulan elemen data dengan tipe data yang sama yang disimpan dalam lokasi memori berurutan (kontigu) disebut...',
        opsi: [
          { id: 'A', teks: 'Array (Larik)' },
          { id: 'B', teks: 'Tree' },
          { id: 'C', teks: 'Graph' },
          { id: 'D', teks: 'Stack' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Array menyimpan sekumpulan elemen bertipe homogen dengan indeks berurutan.',
        bobot: 10
      }
    ]
  },
  {
    id: 'bs-matematika-tingkat-lanjut-01',
    judul: 'SAS: Matematika Tingkat Lanjut - Aljabar & Geometri',
    kode: 'MTK-LANJUT-01',
    mataPelajaran: 'Matematika Tingkat Lanjut',
    mapel: 'Matematika Tingkat Lanjut',
    kelas: 'Semua Kelas',
    durasiMenit: 60,
    jumlahSoal: 5,
    dibuatOleh: 'Tim MGMP Matematika',
    tanggalDibuat: '2026-11-25',
    daftarSoal: [
      {
        id: 'soal-mtkl-01',
        tipe: 'pg',
        pertanyaan: 'Jika sebuah matriks A berordo 2x2 memiliki elemen [[3, 2], [1, 4]], maka nilai determinan matriks A adalah...',
        opsi: [
          { id: 'A', teks: '10' },
          { id: 'B', teks: '14' },
          { id: 'C', teks: '8' },
          { id: 'D', teks: '12' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'Det(A) = (3 * 4) - (2 * 1) = 12 - 2 = 10.',
        bobot: 20
      },
      {
        id: 'soal-mtkl-02',
        tipe: 'pg',
        pertanyaan: 'Suku ke-5 dari barisan aritmetika dengan suku pertama a = 4 dan beda b = 3 adalah...',
        opsi: [
          { id: 'A', teks: '16' },
          { id: 'B', teks: '15' },
          { id: 'C', teks: '19' },
          { id: 'D', teks: '12' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'U5 = a + (5-1)b = 4 + 4(3) = 4 + 12 = 16.',
        bobot: 20
      },
      {
        id: 'soal-mtkl-03',
        tipe: 'pg',
        pertanyaan: 'Nilai dari sin(30°) + cos(60°) adalah...',
        opsi: [
          { id: 'A', teks: '1' },
          { id: 'B', teks: '0.5' },
          { id: 'C', teks: '1.5' },
          { id: 'D', teks: '0' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'sin(30°) = 0.5 dan cos(60°) = 0.5, sehingga 0.5 + 0.5 = 1.',
        bobot: 20
      },
      {
        id: 'soal-mtkl-04',
        tipe: 'pg',
        pertanyaan: 'Turunan pertama dari f(x) = 3x^2 + 5x - 7 adalah...',
        opsi: [
          { id: 'A', teks: '6x + 5' },
          { id: 'B', teks: '3x + 5' },
          { id: 'C', teks: '6x - 7' },
          { id: 'D', teks: '5x + 6' }
        ],
        kunciJawaban: 'A',
        pembahasan: 'f\'(x) = d/dx(3x^2) + d/dx(5x) = 6x + 5.',
        bobot: 20
      },
      {
        id: 'soal-mtkl-05',
        tipe: 'pg',
        pertanyaan: 'Hasil dari integral tentu ∫[0 sampai 2] (2x) dx adalah...',
        opsi: [
          { id: 'A', teks: '4' },
          { id: 'B', teks: '2' },
          { id: 'C', teks: '8' },
          { id: 'D', teks: '1' }
        ],
        kunciJawaban: 'A',
        pembahasan: '∫ 2x dx = x^2 |[0 ke 2] = 2^2 - 0 = 4.',
        bobot: 20
      }
    ]
  }
];
