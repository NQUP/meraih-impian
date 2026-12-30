import type {QuestionType} from "../../lib/question-types";
// Original questions; grade/difficulty are suggested placements, not official curriculum alignment.
export type MixedQuestion={content:string;questionType:QuestionType;correctAnswer:string;options:string[];explanation:string;difficulty:number};
const single=(content:string,options:string[],correctAnswer:string,explanation:string,difficulty=1):MixedQuestion=>({content,options,correctAnswer,explanation,difficulty,questionType:"SINGLE_CHOICE"});
const multi=(content:string,options:string[],correctAnswer:string,explanation:string,difficulty=2):MixedQuestion=>({content,options,correctAnswer,explanation,difficulty,questionType:"MULTIPLE_CHOICE"});
const tf=(content:string,answer:boolean,explanation:string):MixedQuestion=>({content,options:[],correctAnswer:answer?"A":"B",explanation,difficulty:1,questionType:"TRUE_FALSE"});
const short=(content:string,correctAnswer:string,explanation:string,difficulty=2):MixedQuestion=>({content,options:[],correctAnswer,explanation,difficulty,questionType:"SHORT_ANSWER"});
type Unit={key:string;level:"SD"|"SMP"|"SMA"|"SMK";grade:number;subject:string;topic:string;questions:MixedQuestion[]};
export const mixedBank:Unit[]=[
 {key:"SD1-ANG",level:"SD",grade:1,subject:"Matematika",topic:"Mengenal bilangan dan penjumlahan",questions:[
 single("Ada 9 pensil. Dita menambah 4 pensil. Berapa jumlahnya?",["10","11","12","13","14"],"D","9 + 4 = 13."),
 multi("Pilih semua bilangan yang lebih kecil dari 7.",["5","7","2","9"],"A,C","5 dan 2 berada sebelum 7 pada garis bilangan."),
 tf("Bilangan 15 lebih besar daripada bilangan 12.",true,"15 berada sesudah 12."),
 short("Surya punya 8 bola dan menemukan 6 bola lagi. Berapa total bola?","14 | empat belas","8 + 6 = 14 bola.",1)]},
 {key:"SD2-BAH",level:"SD",grade:2,subject:"Bahasa Indonesia",topic:"Memahami informasi kalimat",questions:[
 single("Doni menyiram bunga setiap pagi. Kapan Doni menyiram bunga?",["Siang","Sore","Pagi","Malam","Tengah malam"],"C","Keterangan waktu pada kalimat itu adalah setiap pagi."),
 multi("Pilih dua kalimat yang merupakan pertanyaan.",["Di mana buku itu?","Buku itu merah.","Siapa yang datang?","Ibu membaca."],"A,C","Kalimat tanya meminta informasi dan kedua kalimat itu diakhiri tanda tanya."),
 tf("Kalimat 'Tolong tutup pintu.' merupakan kalimat permintaan.",true,"Kata tolong menandakan permintaan yang sopan."),
 short("Lengkapi kata tanya: ... nama teman barumu?","Siapa","Siapa digunakan untuk menanyakan orang atau nama orang.",1)]},
 {key:"SD3-IPA",level:"SD",grade:3,subject:"IPAS",topic:"Kebutuhan makhluk hidup",questions:[
 single("Apa yang diperlukan ikan di akuarium untuk bernapas?",["Pasir kering","Oksigen terlarut","Kertas","Batu","Minyak"],"B","Insang mengambil oksigen yang terlarut dalam air."),
 multi("Pilih kebutuhan dasar tanaman hijau untuk tumbuh.",["Air","Cahaya matahari","Cat","Udara","Plastik"],"A,B,D","Air, cahaya, dan udara mendukung pertumbuhan dan fotosintesis."),
 tf("Semua tanaman dapat tumbuh baik tanpa air sama sekali.",false,"Tanaman memerlukan air untuk proses kehidupannya."),
 short("Bagian tanaman yang umumnya menyerap air dari tanah disebut apa?","akar","Akar menyerap air dan mineral dari tanah.",1)]},
 {key:"SD4-MEAS",level:"SD",grade:4,subject:"Matematika",topic:"Satuan panjang",questions:[
 single("Pita sepanjang 3 meter dipotong 75 cm. Berapa cm pita tersisa?",["25","225","275","300","375"],"B","3 m = 300 cm; 300 − 75 = 225 cm."),
 multi("Pilih ukuran yang sama dengan 2 meter.",["20 cm","200 cm","2.000 mm","200 mm"],"B,C","1 m = 100 cm = 1.000 mm; maka 2 m = 200 cm = 2.000 mm."),
 tf("1 kilometer sama dengan 100 meter.",false,"1 kilometer sama dengan 1.000 meter."),
 short("Berapa sentimeter panjang tali 4 meter 25 sentimeter?","425 | 425 cm","4 m = 400 cm, ditambah 25 cm menjadi 425 cm.")]},
 {key:"SD5-ECO",level:"SD",grade:5,subject:"IPAS",topic:"Rantai makanan",questions:[
 single("Dalam rantai padi → belalang → katak, organisme produsen adalah ...",["Katak","Belalang","Padi","Semua hewan","Batu"],"C","Padi membuat makanan sendiri melalui fotosintesis."),
 multi("Pilih organisme yang berperan sebagai konsumen pada rantai rumput → kelinci → elang.",["Rumput","Kelinci","Elang","Matahari"],"B,C","Kelinci memakan rumput, sedangkan elang dapat memakan kelinci."),
 tf("Energi pada rantai makanan umumnya mengalir dari produsen ke konsumen.",true,"Produsen menyimpan energi melalui fotosintesis; konsumen memperolehnya dari makanan."),
 short("Sebutkan peran jamur yang menguraikan daun mati dalam ekosistem.","pengurai | dekomposer","Pengurai memecah sisa makhluk hidup menjadi zat yang lebih sederhana.")]},
 {key:"SD6-DATA",level:"SD",grade:6,subject:"Matematika",topic:"Membaca data",questions:[
 single("Empat hari penjualan buku berturut-turut 12, 18, 9, dan 21. Berapa total buku terjual?",["50","54","60","62","72"],"C","12 + 18 + 9 + 21 = 60."),
 multi("Data nilai: 65, 75, 80, 90, 70. Pilih semua nilai di atas 75.",["65","75","80","90","70"],"C,D","80 dan 90 lebih besar dari 75. Nilai 75 tidak termasuk."),
 tf("Median data 2, 5, 8 adalah 5.",true,"Data sudah berurutan dan nilai tengahnya 5."),
 short("Hitung rata-rata data 4, 6, 8, dan 10.","7 | tujuh","Jumlah 28 dibagi 4 = 7.")]},
 {key:"SMP7-RATIO",level:"SMP",grade:7,subject:"Matematika",topic:"Perbandingan dan skala",questions:[
 single("Pada peta berskala 1:200.000, jarak 3 cm mewakili jarak sebenarnya berapa kilometer?",["0,6","3","6","60","600"],"C","3 × 200.000 cm = 600.000 cm = 6 km."),
 multi("Pilih rasio yang setara dengan 3:4.",["6:8","9:16","12:16","15:24","21:28"],"A,C,E","Kedua bagian dikalikan bilangan yang sama: 2, 4 dan 7."),
 tf("Jika 4 buku seharga Rp20.000, maka 8 buku dengan harga satuan sama seharga Rp40.000.",true,"Jumlah buku dua kali lipat, sehingga harga total juga dua kali lipat."),
 short("Resep untuk 4 orang memerlukan 300 g tepung. Berapa gram tepung untuk 10 orang dengan porsi sama?","750 | 750 g | 750 gram","300 ÷ 4 × 10 = 750 g.")]},
 {key:"SMP8-FIS",level:"SMP",grade:8,subject:"IPA",topic:"Kecepatan dan gerak",questions:[
 single("Sepeda menempuh 120 meter dalam 20 detik. Berapa kelajuan rata-ratanya (m/s)?",["4","5","6","8","12"],"C","Kelajuan = jarak/waktu = 120/20 = 6 m/s."),
 multi("Pilih pasangan jarak dan waktu yang menghasilkan kelajuan 5 m/s.",["25 m dalam 5 s","40 m dalam 5 s","100 m dalam 20 s","5 m dalam 10 s"],"A,C","25/5 dan 100/20 sama-sama menghasilkan 5 m/s."),
 tf("Kelajuan rata-rata dihitung dari jarak total dibagi waktu total.",true,"Kelajuan menggunakan panjang lintasan, bukan perpindahan."),
 short("Pelari menempuh 1.000 meter dalam 200 detik. Berapa kelajuan rata-rata dalam m/s?","5 | 5 m/s","1.000 ÷ 200 = 5 m/s.")]},
 {key:"SMP9-ENG",level:"SMP",grade:9,subject:"Bahasa Inggris",topic:"Simple past tense",questions:[
 single("Choose the correct sentence about yesterday.",["She go to school yesterday.","She went to school yesterday.","She going yesterday.","She goes yesterday.","She gone yesterday."],"B","Went is the simple past form of go."),
 multi("Select all sentences in the simple past tense.",["We visited the museum.","I play chess every day.","They finished the project.","She is reading.","He bought a pencil."],"A,C,E","Visited, finished, and bought are simple past verb forms."),
 tf("In 'Did you watch the film?', the verb watch is in the base form.",true,"After did, use the base form of the main verb."),
 short("Complete the sentence: Last night, I ... (eat) rice.","ate","Ate is the simple past form of eat.")]},
 {key:"SMA10-ALG",level:"SMA",grade:10,subject:"Matematika",topic:"Sistem persamaan linear",questions:[
 single("Jika x + y = 9 dan x − y = 3, berapakah nilai x?",["3","4","5","6","12"],"D","Jumlahkan kedua persamaan: 2x = 12, sehingga x = 6."),
 multi("Pilih semua pasangan (x, y) yang memenuhi 2x + y = 8.",["(1, 6)","(2, 4)","(3, 3)","(4, 0)","(0, 4)"],"A,B,D","2(1)+6=8, 2(2)+4=8, dan 2(4)+0=8."),
 tf("Dua persamaan x + y = 4 dan 2x + 2y = 8 mempunyai tak hingga banyak solusi real.",true,"Persamaan kedua adalah dua kali persamaan pertama, sehingga keduanya merepresentasikan garis sama."),
 short("Tentukan y jika x + y = 11 dan 2x + y = 17.","5","Kurangkan persamaan pertama dari kedua: x=6. Maka y=11−6=5.",3)]},
 {key:"SMA11-STAT",level:"SMA",grade:11,subject:"Matematika",topic:"Peluang sederhana",questions:[
 single("Sebuah dadu enam sisi adil dilempar sekali. Peluang muncul angka lebih dari 4 adalah ...",["1/6","1/3","1/2","2/3","5/6"],"B","Kejadian yang memenuhi adalah 5 dan 6, sehingga peluang 2/6 = 1/3."),
 multi("Pada pelemparan satu dadu adil, pilih semua kejadian yang mempunyai peluang 1/2.",["Muncul bilangan genap","Muncul angka 6","Muncul angka kurang dari 4","Muncul angka lebih dari 5"],"A,C","Bilangan genap: 2,4,6; kurang dari 4: 1,2,3. Masing-masing 3 dari 6 hasil."),
 tf("Peluang kejadian mustahil bernilai 0.",true,"Tidak ada hasil yang memenuhi kejadian mustahil."),
 short("Kotak berisi 3 bola merah dan 7 bola biru. Peluang mengambil satu bola merah secara acak dalam persen adalah ...","30 | 30% | 30 persen","3 dari 10 bola adalah merah; 3/10 × 100% = 30%.")]},
 {key:"SMA12-BIO",level:"SMA",grade:12,subject:"Biologi",topic:"Pewarisan sifat sederhana",questions:[
 single("Pada persilangan Aa × Aa dengan dominansi penuh, peluang keturunan bergenotipe aa adalah ...",["0%","25%","50%","75%","100%"],"B","Kemungkinan genotipe AA, Aa, Aa, aa. Satu dari empat adalah aa."),
 multi("Dalam model satu gen dengan alel A dominan penuh atas a, pilih genotipe yang menampilkan sifat dominan.",["Homozigot dominan (AA)","Heterozigot (Aa)","Homozigot resesif (aa)","Tidak memiliki alel A"],"A,B","AA dan Aa memiliki alel dominan A; aa tidak memiliki alel A."),
 tf("Dalam model dominansi penuh, individu heterozigot Aa selalu mempunyai fenotipe resesif.",false,"Alel dominan A menutupi fenotipe alel resesif a."),
 short("Pada persilangan AA × aa, berapa persen keturunan pertama yang heterozigot?","100 | 100% | 100 persen","Induk AA hanya memberi A, induk aa hanya memberi a, sehingga 100% keturunan Aa.")]},
 {key:"SMK10-INF",level:"SMK",grade:10,subject:"Informatika",topic:"Logika dan algoritma",questions:[
 single("Algoritma membaca dua angka a=4 dan b=7, lalu menampilkan a+b. Apa hasilnya?",["3","4","7","11","47"],"D","Penjumlahan bilangan 4 dan 7 menghasilkan 11."),
 multi("Pilih struktur dasar yang umum digunakan dalam algoritma.",["Urutan instruksi","Percabangan","Perulangan","Resolusi layar","Kecepatan internet"],"A,B,C","Urutan, percabangan, dan perulangan mengatur alur logika."),
 tf("Percabangan memungkinkan instruksi berbeda dijalankan tergantung kondisi.",true,"Kondisi menentukan jalur instruksi yang digunakan."),
 short("Jika variabel n=5 lalu diperbarui menjadi n=n+3, berapa nilai n?","8 | delapan","Nilai lama 5 ditambah 3 menjadi 8.")]},
 {key:"SMK11-DATA",level:"SMK",grade:11,subject:"Informatika",topic:"Dasar pengolahan data",questions:[
 single("Kolom yang paling sesuai sebagai pengenal unik pada tabel produk adalah ...",["Nama kategori","Warna","ID produk","Jumlah stok","Harga"],"C","ID produk dirancang unik sehingga membedakan baris produk."),
 multi("Pilih tindakan yang membantu menjaga kualitas data.",["Memvalidasi format input","Menetapkan ID unik","Menghapus salinan cadangan","Menangani duplikasi","Mengisi semua nilai acak"],"A,B,D","Validasi, pengenal unik, dan penanganan duplikasi membantu mencegah data salah."),
 tf("Mengurutkan baris tabel berdasarkan harga tidak mengubah nilai harga yang tersimpan.",true,"Pengurutan mengubah urutan tampilan, bukan nilai data."),
 short("Hitung jumlah stok dari tiga produk: 14, 8 dan 23 unit.","45 | 45 unit","14 + 8 + 23 = 45 unit.")]},
 {key:"SMK12-ENT",level:"SMK",grade:12,subject:"Produk Kreatif dan Kewirausahaan",topic:"Pendapatan dan biaya usaha",questions:[
 single("Sebanyak 40 unit dijual Rp15.000 per unit. Berapa pendapatan total dalam rupiah?",["40.000","150.000","400.000","600.000","750.000"],"D","40 × 15.000 = Rp600.000."),
 multi("Dalam usaha produksi roti, pilih contoh biaya yang umumnya berubah mengikuti jumlah roti yang dibuat.",["Tepung","Sewa toko bulanan tetap","Kemasan per unit","Bahan isian"],"A,C,D","Bahan baku, kemasan per unit, dan bahan isian meningkat saat produksi meningkat."),
 tf("Jika pendapatan Rp500.000 dan total biaya Rp650.000, usaha mengalami laba.",false,"Pendapatan dikurangi biaya = −Rp150.000, yaitu rugi."),
 short("Pendapatan Rp900.000 dan biaya Rp650.000. Berapa laba dalam rupiah?","250000 | 250.000 | Rp250.000 | Rp 250.000","900.000 − 650.000 = Rp250.000.")]},
];
