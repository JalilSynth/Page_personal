/**
 * Inmuebles dinámicos, Inkeleon y Lever en indonesio (id). Traducción asistida (2026-12-27); pendiente de lectura nativa.
 * Los otros cinco idiomas viven en src/i18n/{inmuebles,inkeleon,lever}.ts.
 */
import type { FeatureTexts } from './index';

export const id: FeatureTexts = {
  "inmuebles": {
    "meta": {
      "title": "Inmuebles dinámicos: tur 3D dari denah DXF",
      "description": "Saya mengubah denah AutoCAD (DXF) menjadi tur 3D yang bisa dijelajahi di peramban, dengan model yang dibuat di Blender dan penampil berbasis Three.js. Untuk arsitek, desainer interior, dan profesional properti.",
      "ogAlt": "Render ruang tamu sekaligus ruang makan apartemen demo, dengan teks “Inmuebles dinámicos”"
    },
    "page": {
      "eyebrow": "Layanan · Tur 3D",
      "title": "Inmuebles dinámicos",
      "lead": "Saya mengubah denah AutoCAD (DXF) menjadi tur 3D yang bisa dijelajahi di peramban, di komputer maupun ponsel, tanpa menginstal apa pun.",
      "openDemo": "Buka tur demo",
      "contact": "Ceritakan proyek Anda",
      "posterAlt": "Render ruang tamu sekaligus ruang makan apartemen demo: TV di atas kabinet rendah, meja tamu, sofa, dan meja makan kayu di dekat jendela.",
      "posterCaption": "Ruang tamu sekaligus ruang makan apartemen demo, dirender di Blender berdasarkan denah.",
      "demoNewTab": "Demo terbuka dalam layar penuh. Ukuran unduhannya sekitar 3 MB."
    },
    "what": {
      "title": "Apa ini",
      "body": [
        "Tur virtual untuk properti yang masih berupa gambar di atas kertas. Blender membangun geometrinya dari denah: dinding, bukaan, dan ukuran berasal dari gambar, tidak ada yang dikarang.",
        "Hasilnya berupa halaman web: siapa pun yang membukanya bisa berjalan dari ruang ke ruang, menyalakan dan mematikan lampu, membuka pintu, serta beralih antara siang dan malam. Cukup dibagikan lewat tautan."
      ]
    },
    "who": {
      "title": "Untuk siapa",
      "items": [
        {
          "t": "Arsitek",
          "d": "Untuk mempresentasikan proyek sebelum dibangun: klien menjelajahi ruang sesuai skala, bukan membayangkannya dari denah."
        },
        {
          "t": "Desainer interior",
          "d": "Untuk menunjukkan usulan furnitur dan pencahayaan ruang demi ruang, siang dan malam."
        },
        {
          "t": "Profesional properti",
          "d": "Agar calon pembeli bisa menjelajahi apartemen yang masih prapenjualan atau berlokasi jauh lewat sebuah tautan."
        }
      ]
    },
    "how": {
      "title": "Cara kerjanya",
      "steps": [
        {
          "t": "Denah DXF",
          "d": "Denah AutoCAD satu lantai dalam format DXF (DWG yang dikonversi ke DXF juga bisa), dengan dinding, pintu, jendela, dan nama ruangan."
        },
        {
          "t": "Model Blender",
          "d": "Dinding dengan ketebalan, bukaan pintu dan jendela, lantai per ruangan, pintu yang bisa dibuka, furnitur, dan pencahayaan yang di-bake."
        },
        {
          "t": "Tur di peramban",
          "d": "Penampil yang dibuat dengan Three.js: berjalan dengan keyboard dan mouse, atau dengan jari di ponsel."
        }
      ]
    },
    "demo": {
      "title": "Isi demo",
      "intro": "Apartemen nyata seluas 75 m² dengan dua kamar tidur, diambil dari dataset publik. Bukan milik klien.",
      "items": [
        "Furnitur di setiap ruangan.",
        "Mode Siang dan Malam.",
        "Lampu per ruangan dari menu samping: nyala, mati, intensitas, dan “Ke sini”.",
        "Tombol E untuk memakai sakelar, lampu, layar TV, dan pintu (pintu yang tertutup menghalangi jalan).",
        "Shift mengganti kecepatan secara bergilir: x1, x2, x4 (bisa juga tombol 1, 2, dan 3).",
        "Di ponsel: joystick untuk berjalan, seret dengan jari lain untuk melihat sekeliling, tombol aksi untuk lampu, pintu, dan TV, serta tombol kecepatan dan Siang/Malam.",
        "Tampilan maket dari atas."
      ]
    },
    "limits": {
      "title": "Batasan versi 1",
      "items": [
        "Hanya denah satu lantai. Rumah bertingkat belum didukung.",
        "Masukan dalam DXF. File DWG harus dikonversi dulu ke DXF (AutoCAD atau konverter gratis dari ODA bisa melakukannya).",
        "Dinding yang digambar sebagai dua garis sejajar terpisah belum terbaca; dinding yang digambar pada sumbunya atau sebagai kontur tertutup sudah terbaca.",
        "Furnitur ditempatkan otomatis: sebagian berupa model bertekstur dan sebagian lain (tempat tidur, sofa, kloset) berupa volume sederhana.",
        "Untuk saat ini belum ada unggah denah atau pembayaran online: setiap proyek dibicarakan lewat formulir kontak."
      ]
    },
    "credits": {
      "title": "Kredit denah dan furnitur",
      "planLabel": "Denah",
      "plan": "Apartemen faf4f871 dari dataset “Swiss Dwellings” oleh Archilyse AG (Zenodo, DOI 10.5281/zenodo.7070952), berlisensi CC BY 4.0. Dimodifikasi: dikonversi menjadi model 3D (dinding dipotong pada bukaan, koordinat digeser) dan diberi furnitur.",
      "furnitureLabel": "Furnitur",
      "furniture": "Model dari Poly Haven dengan lisensi CC0 (domain publik): kursi makan, meja kayu, meja tamu, meja samping, tanaman pot, dan lampu plafon. Lantai dan furnitur lainnya dibuat khusus untuk prototipe ini."
    },
    "cta": {
      "title": "Punya denah untuk dijelajahi?",
      "body": "Ceritakan properti mana yang ingin Anda tampilkan dan apa format denahnya. Saya akan memberi tahu apakah cocok dengan versi 1 dan apa saja yang diperlukan.",
      "button": "Tulis pesan"
    },
    "card": {
      "badge": "Baru · dengan demo",
      "body": "Denah DXF yang diubah menjadi tur 3D yang bisa dijelajahi di peramban.",
      "try": "Coba demo",
      "more": "Lihat layanan"
    },
    "schema": {
      "serviceType": "Tur virtual 3D dari denah",
      "audience": [
        "Arsitek",
        "Desainer interior",
        "Profesional properti"
      ]
    },
    "viewer": {
      "title": "Tur virtual",
      "metaTitle": "Demo Inmuebles dinámicos: tur 3D",
      "metaDescription": "Tur 3D apartemen 75 m² yang dihasilkan dari denahnya: furnitur, Siang dan Malam, lampu per ruangan, pintu, TV, dan area luar dengan taman. Bisa dengan keyboard atau jari.",
      "back": "Kembali",
      "backLabel": "Kembali ke Inmuebles dinámicos",
      "menu": "Menu",
      "walk": "Jalan",
      "walkDesktop": "Jalan",
      "clickIntro": "Klik dua kali di lantai untuk berjalan ke sana, atau pada lampu, layar, atau pintu untuk memakainya. Seret untuk melihat sekeliling.",
      "model": "Maket dari atas",
      "exterior": "Luar",
      "outside": "Jalan di luar (dari gerbang)",
      "orbitHouse": "Putari rumah",
      "views_": {
        "Fachada": "Fasad",
        "Vista aérea": "Tampak udara"
      },
      "speed": "Kecepatan",
      "speedKey": "Shift",
      "lighting": "Pencahayaan",
      "day": "Siang",
      "night": "Malam",
      "allOn": "Nyalakan semua",
      "allOff": "Matikan semua",
      "rooms": "Ruangan",
      "goHere": "Ke sini",
      "intensity": "Intensitas",
      "ceiling": "Lampu plafon",
      "pendant": "Lampu gantung",
      "tableLamp": "Lampu meja {n}",
      "helpDesktop": [
        "Klik dua kali di lantai: berjalan ke sana. Klik dua kali pada lampu, layar, atau pintu: memakainya.",
        "Seret dengan mouse: melihat sekeliling. Semua yang bisa dipakai tampak berpendar saat kursor berada di atasnya.",
        "Bisa juga dengan keyboard: W A S D atau tombol panah untuk berjalan, E di depan suatu objek.",
        "Kecepatan: Shift berganti x1 → x2 → x4 (atau tombol 1, 2, 3).",
        "Dalam tampilan maket: seret untuk memutar, scroll untuk zoom.",
        "Di luar: berjalan mengelilingi rumah dan masuk lewat pintu depan. Dalam “Putari rumah”, seret untuk memutar."
      ],
      "helpTouch": [
        "Joystick (kiri bawah): berjalan.",
        "Seret di bagian lain mana pun: melihat sekeliling. Kedua jari bisa dipakai bersamaan.",
        "Saat lampu, layar, atau pintu ada di depan Anda, ketuk tombol aksi.",
        "Dalam tampilan maket: seret untuk memutar dan cubit untuk zoom.",
        "Di luar: berjalan mengelilingi rumah dan masuk lewat pintu depan. Dalam “Putari rumah”, seret untuk memutar."
      ],
      "act": {
        "lightOn": "Nyalakan lampu · {room}",
        "lightOff": "Matikan lampu · {room}",
        "lampOn": "Nyalakan {lamp} · {room}",
        "lampOff": "Matikan {lamp} · {room}",
        "doorOpen": "Buka pintu",
        "doorClose": "Tutup pintu",
        "tvOn": "Nyalakan layar",
        "tvOff": "Matikan layar"
      },
      "action": "Aksi",
      "control": "Kontrol",
      "controlTap": "Ketuk dua kali",
      "controlStick": "Joystick",
      "tapIntro": "Ketuk dua kali di lantai untuk berjalan ke sana, atau pada lampu, layar, atau pintu untuk memakainya. Seret untuk melihat sekeliling.",
      "stickIntro": "Joystick di kiri bawah untuk berjalan; seret di bagian lain untuk melihat sekeliling.",
      "helpTap": [
        "Ketuk dua kali di lantai: berjalan ke sana.",
        "Ketuk dua kali pada lampu, layar, atau pintu: menyalakan atau mematikan, membuka atau menutupnya.",
        "Seret dengan satu jari: melihat sekeliling.",
        "Tombol “Ketuk dua kali” di kanan atas beralih ke joystick.",
        "Di luar: berjalan mengelilingi rumah dan masuk lewat pintu depan. Dalam “Putari rumah”, seret untuk memutar."
      ],
      "joystick": "Joystick untuk berjalan",
      "loading": "Memuat tur…",
      "loadingBytes": "{a} dari {b} MB",
      "errorTitle": "Tur tidak dapat dibuka",
      "errorWebgl": "WebGL, yang menggambar tampilan 3D, tidak aktif di peramban atau perangkat Anda. Coba peramban lain atau aktifkan di pengaturannya.",
      "errorNet": "File model tidak terunduh. Periksa koneksi Anda, lalu coba lagi.",
      "errorGeneric": "Terjadi kesalahan saat menyiapkan adegan.",
      "retry": "Coba lagi",
      "noscript": "Tur ini digambar di peramban Anda dengan JavaScript dan WebGL. Aktifkan keduanya untuk menjelajahi apartemen.",
      "credit": "Denah: Swiss Dwellings (Archilyse AG), CC BY 4.0, dimodifikasi · Furnitur dan langit: Poly Haven, CC0",
      "rooms_": {
        "Sala comedor": "Ruang tamu-makan",
        "Recámara": "Kamar tidur",
        "Cocina": "Dapur",
        "Baño": "Kamar mandi"
      }
    }
  },
  "inkeleon": {
    "videoTitle": "Tonton videonya",
    "videoPlay": "Tonton video",
    "videoFrame": "Video Inkeleon di YouTube",
    "videoNote": "Videonya ada di YouTube dan baru dimuat jika Anda menekannya.",
    "metaTitle": "Inkeleon: editor dokumen untuk tim",
    "metaDescription": "Coba Inkeleon di peramban Anda: dua orang menulis di dokumen yang sama dan tidak ada yang kehilangan teksnya. Dengan persamaan LaTeX, komentar, dan riwayat versi.",
    "eyebrow": "Proyek · Coba di sini",
    "lead": "Editor dokumen untuk tim kecil. Jika dua orang mengubah teks yang sama secara bersamaan, tidak ada yang kehilangan tulisannya: editor memberi tahu mereka dan menawarkan untuk menggabungkan kedua perubahan.",
    "both": "Buat keduanya menulis bersamaan",
    "reset": "Mulai dari awal",
    "tab": "Buka layar penuh",
    "hint": "Ana dan Ben membuka dokumen yang sama. Tulislah di kedua panel, atau biarkan tombol yang memicu bentrokannya.",
    "running": "Ana dan Ben sedang menulis…",
    "conflict": "Ana menyimpan lebih dulu dan Ben menerima pemberitahuan. Di panel Ben, tekan “Combine both” untuk melihat kedua perubahan sekaligus.",
    "solve": "Ada pemberitahuan yang menunggu di salah satu panel. Selesaikan di sana, atau mulai dari awal.",
    "failed": "Bentrokan tidak dapat dipicu di dokumen ini. Tekan “Mulai dari awal”, lalu coba lagi.",
    "restarted": "Selesai, demo kembali ke awal.",
    "noStore": "Peramban ini tidak mengizinkan demo menyimpan datanya. Coba di luar mode privat.",
    "panel": "Panel",
    "frame": "Inkeleon dibuka sebagai",
    "people": "Pilih panel",
    "lineAna": " Ana menambahkan kalimat ini.",
    "lineBen": "Ben menambahkan yang ini pada saat yang sama.",
    "noscript": "Demo ini memerlukan JavaScript.",
    "insideTitle": "Yang berjalan di sini",
    "inside": [
      "Editornya sama persis dengan yang ada di repositori, tanpa perubahan, dan antarmukanya berbahasa Inggris.",
      "Server aslinya memakai Python, FastAPI, dan basis data SQLite atau Postgres. Untuk halaman ini saya menulis ulang aturannya dalam TypeScript, dan semuanya berjalan di dalam peramban Anda.",
      "Yang Anda tulis tetap berada di perangkat ini dan tidak dikirim ke server mana pun. Ana, Ben, dan Chloe adalah tokoh rekaan."
    ],
    "tryTitle": "Hal lain yang bisa dicoba",
    "tries": [
      "Insert, Equation: persamaan dalam LaTeX.",
      "Review: komentar pada teks yang dipilih. Pengguna yang satu lagi melihatnya dalam beberapa detik.",
      "File, Version history: kembali ke versi sebelumnya.",
      "File, Import file: membuka file .docx, .md, atau .txt.",
      "Share, di panel Ana: membuat Ben hanya bisa membaca."
    ],
    "code": "Lihat kode",
    "projects": "Semua proyek",
    "badge": "Baru · dengan demo",
    "cardBody": "Editor dokumen tim yang tidak pernah menimpa teks orang lain secara diam-diam. Di sini Anda bisa memakainya sebagai Ana dan sebagai Ben, berdampingan.",
    "cardTry": "Coba Inkeleon",
    "ogAlt": "Inkeleon dengan dua orang di dokumen yang sama dan pemberitahuan untuk menggabungkan perubahan mereka"
  },
  "lever": {
    "eyebrow": "Jelajahi · Lever",
    "title": "Variabel mana yang harus dikontrol?",
    "lead": "Lever menentukan kolom mana yang dipakai sebagai variabel kontrol sebelum menaksir suatu efek. Cobalah sendiri di dunia sintetis ini, tempat efek kupon yang sebenarnya terhadap belanja adalah 0,50.",
    "legend": "Variabel kontrol",
    "nodes": {
      "C": "Riwayat pembelian",
      "T": "Kupon",
      "Y": "Belanja",
      "M": "Kunjungan susulan",
      "K": "Memberi ulasan"
    },
    "roles": {
      "C": "perancu: penyebab bersama kupon dan belanja",
      "M": "mediator: sebagian efek mengalir melaluinya",
      "K": "collider: akibat bersama kupon dan belanja"
    },
    "est": "Taksiran efek",
    "truth": "Sebenarnya",
    "err": "Galat",
    "verdict": {
      "ok": "Benar: mengontrol perancu saja sudah memulihkan efeknya.",
      "none": "Bias: tanpa kontrol, perancu membuat efek tampak lebih besar.",
      "mediator": "Bias: mengontrol mediator menghapus bagian efek yang mengalir melaluinya.",
      "collider": "Bias: mengontrol collider membuka jalur semu antara kupon dan belanja."
    },
    "dag": "Diagram kausal: riwayat pembelian menyebabkan kupon dan belanja; kupon menyebabkan kunjungan susulan, belanja, dan ulasan; kunjungan susulan menyebabkan belanja; belanja menyebabkan ulasan.",
    "note": "Simulasi ilustratif: 20.000 pelanggan sintetis dan regresi linear. Ini bukan hasil LeverBench.",
    "bench": "Diukur di LeverBench (14 skenario × 8.000 pelanggan): planner Lever meleset 0,099 dari efek sebenarnya, dibanding 0,862 jika mengontrol semua kolom.",
    "repo": "Lihat repositori"
  }
};
