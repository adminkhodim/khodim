/**
 * Serverless Function: /api/workflow
 * Menghasilkan spesifikasi teknis alur kerja, modul, ERD, 10 langkah sprint,
 * serta estimasi biaya aplikasi berbasis AI (Google Gemini 1.5 Flash).
 */

export default async function handler(req, res) {
  // Izinkan CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Gunakan POST.' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        body = {};
      }
    } else if (!body) {
      body = {};
    }
    const deskripsi = (body.deskripsi || '').trim();

    if (!deskripsi) {
      return res.status(400).json({ error: 'Deskripsi aplikasi tidak boleh kosong.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Jika API Key tersedia, gunakan Google Gemini 1.5 Flash
    if (apiKey) {
      try {
        const aiResult = await generateWithGemini(deskripsi, apiKey);
        if (aiResult) {
          return res.status(200).json({ success: true, source: 'ai-gemini', data: aiResult });
        }
      } catch (aiErr) {
        console.warn('[Workflow AI Error, fallback to Smart Rule Engine]:', aiErr.message);
      }
    }

    // Fallback Cerdas (Heuristic Rule Engine) jika API Key belum dipasang atau AI limit
    const fallbackData = generateSmartFallback(deskripsi);
    return res.status(200).json({ success: true, source: 'smart-engine', data: fallbackData });

  } catch (err) {
    console.error('[Workflow API Error]:', err);
    return res.status(500).json({ error: 'Terjadi kesalahan saat memproses workflow.', details: err.message });
  }
}

/**
 * Panggil Gemini 1.5 Flash dengan JSON mode terstruktur
 */
async function generateWithGemini(deskripsi, apiKey) {
  const prompt = `
Anda adalah Senior Software Architect & Estimator di Khodim Technologies / BikinAplikasi (software house profesional di Indonesia).
Analisis kebutuhan aplikasi berikut dari klien:
"${deskripsi}"

Buatlah analisis teknis lengkap dalam Bahasa Indonesia profesional dengan format JSON valid sesuai skema ini:
{
  "title": "Nama sistem/aplikasi yang menarik, ringkas, dan profesional",
  "platform": "Rekomendasi platform (misal: 'Android + Web', 'Web Responsive (Mobile-First)', 'Mobile Flutter (Android & iOS)', atau 'Web App & Dashboard')",
  "durasi": "Rentang waktu kerja yang realistis (contoh: '⏱ 5 - 12 hari kerja' atau '⏱ 7 - 14 hari kerja')",
  "desc": "Ringkasan penjelasan aplikasi 2-3 kalimat yang padat dan jelas mengenai fungsi utama dan nilai tambahnya bagi klien.",
  "basePrice": Biaya dasar aplikasi sebagai integer dalam Rupiah (rentang Rp 1.800.000 s/d Rp 4.500.000 untuk paket inti tanpa add-on),
  "modules": [
    {
      "name": "Nama Modul 1",
      "items": ["Fitur detail 1a", "Fitur detail 1b", "Fitur detail 1c", "Fitur detail 1d"]
    },
    {
      "name": "Nama Modul 2",
      "items": ["Fitur detail 2a", "Fitur detail 2b", "Fitur detail 2c", "Fitur detail 2d"]
    },
    {
      "name": "Nama Modul 3",
      "items": ["Fitur detail 3a", "Fitur detail 3b", "Fitur detail 3c", "Fitur detail 3d"]
    },
    {
      "name": "Nama Modul 4",
      "items": ["Fitur detail 4a", "Fitur detail 4b", "Fitur detail 4c", "Fitur detail 4d"]
    }
  ],
  "entities": [
    {
      "name": "nama_tabel_1",
      "fields": "kolom_kunci, kolom_1, kolom_2, kolom_3",
      "rel": "Relasi ERD (contoh: 'One to Many -> nama_tabel_2')"
    },
    {
      "name": "nama_tabel_2",
      "fields": "kolom_kunci, relasi_id, kolom_1, kolom_2",
      "rel": "Relasi ERD"
    },
    {
      "name": "nama_tabel_3",
      "fields": "kolom_kunci, status, tanggal, total",
      "rel": "Relasi ERD"
    },
    {
      "name": "nama_tabel_4",
      "fields": "kolom_kunci, log_info, created_at",
      "rel": "Relasi ERD"
    }
  ],
  "timeline": [
    { "num": 1, "title": "Konsultasi & Finalisasi SRS", "dur": "±1 hari", "desc": "Wawancara kebutuhan detail, alur bisnis, dan persetujuan spesifikasi teknis." },
    { "num": 2, "title": "Penyusunan Desain Wireframe & UI/UX", "dur": "±1 hari", "desc": "Pembuatan mockup antarmuka responsif ramah pengguna (Figma/Interactive Prototype)." },
    { "num": 3, "title": "Arsitektur Database & Backend Setup", "dur": "±1 hari", "desc": "Setup database, relasi entitas, dan konfigurasi API server keamanan tinggi." },
    { "num": 4, "title": "Implementasi Modul Autentikasi & Akses", "dur": "±1 hari", "desc": "Sistem login aman, manajemen pengguna, dan proteksi sesi." },
    { "num": 5, "title": "Pengembangan Fitur Utama (Sprint 1)", "dur": "±2 hari", "desc": "Pembangunan fungsi inti bisnis sesuai modul prioritas pertama dan kedua." },
    { "num": 6, "title": "Pengembangan Fitur Lanjutan (Sprint 2)", "dur": "±2 hari", "desc": "Integrasi modul transaksi, data master, dan operasional aplikasi." },
    { "num": 7, "title": "Integrasi Dashboard & Laporan Analitik", "dur": "±1 hari", "desc": "Penyajian rekap data, statistik visual, dan export data ke PDF/Excel." },
    { "num": 8, "title": "Quality Assurance & Uji Keamanan", "dur": "±1 hari", "desc": "Testing end-to-end, pengetesan bug, responsivitas mobile, dan validasi keamanan." },
    { "num": 9, "title": "Deployment & Konfigurasi Cloud Server", "dur": "±1 hari", "desc": "Publishing ke domain resmi, instalasi SSL HTTPS, dan optimasi performa." },
    { "num": 10, "title": "Serah Terima, Training & Garansi", "dur": "±1 hari", "desc": "Panduan penggunaan, penyerahan dokumentasi, dan aktivasi garansi teknis." }
  ],
  "addons": [
    {
      "id": "addon_1",
      "name": "Nama Add-on Spesifik 1 (paling relevan dengan jenis aplikasi ini)",
      "price": 350000,
      "desc": "Penjelasan manfaat add-on 1 bagi pengguna",
      "priority": 1
    },
    {
      "id": "addon_2",
      "name": "Nama Add-on Spesifik 2",
      "price": 400000,
      "desc": "Penjelasan manfaat add-on 2",
      "priority": 2
    },
    {
      "id": "addon_3",
      "name": "Nama Add-on Spesifik 3",
      "price": 500000,
      "desc": "Penjelasan manfaat add-on 3",
      "priority": 3
    },
    {
      "id": "addon_4",
      "name": "Nama Add-on Spesifik 4",
      "price": 600000,
      "desc": "Penjelasan manfaat add-on 4",
      "priority": 4
    },
    {
      "id": "addon_5",
      "name": "Nama Add-on Spesifik 5",
      "price": 450000,
      "desc": "Penjelasan manfaat add-on 5",
      "priority": 5
    },
    {
      "id": "addon_6",
      "name": "Nama Add-on Spesifik 6",
      "price": 300000,
      "desc": "Penjelasan manfaat add-on 6",
      "priority": 6
    },
    {
      "id": "addon_7",
      "name": "Nama Add-on Spesifik 7",
      "price": 550000,
      "desc": "Penjelasan manfaat add-on 7",
      "priority": 7
    },
    {
      "id": "addon_8",
      "name": "Nama Add-on Spesifik 8",
      "price": 400000,
      "desc": "Penjelasan manfaat add-on 8",
      "priority": 8
    },
    {
      "id": "addon_9",
      "name": "Nama Add-on Spesifik 9",
      "price": 750000,
      "desc": "Penjelasan manfaat add-on 9",
      "priority": 9
    }
  ],
  "promoWajib": ["addon_1", "addon_2"]
}

PENTING:
- Add-on WAJIB sangat relevan dengan aplikasi yang diminta (contoh: jika Undangan Digital -> buatkan add-on seperti 'Integrasi Amplop Digital & QRIS', 'Buku Tamu QR Code Check-in', 'Musik Latar & Audio Streaming', 'Blast WhatsApp Undangan Tamu', 'Custom Domain .com', dll. JANGAN menyajikan kartu RFID atau struk kasir).
- Pastikan hanya mengembalikan JSON valid tanpa teks markdown pembuka/penutup.
`;

  const candidateModels = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite', 'gemini-1.5-flash'];
  let lastErr = null;

  for (const model of candidateModels) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3
          }
        })
      });

      if (response.ok) {
        const resJson = await response.json();
        const textContent = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textContent) {
          return JSON.parse(textContent);
        }
      } else {
        const errText = await response.text();
        console.warn(`[Gemini Model ${model} failed]:`, response.status, errText);
        lastErr = new Error(`${model} HTTP ${response.status}: ${errText}`);
      }
    } catch (err) {
      lastErr = err;
    }
  }

  try {
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (listRes.ok) {
      const listData = await listRes.json();
      const available = (listData.models || []).map(m => m.name.replace('models/', ''));
      console.log('[Available Gemini Models]:', available);
      for (const mName of available) {
        if (!mName.includes('embed') && !mName.includes('bison')) {
          try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${mName}:generateContent?key=${apiKey}`;
            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { responseMimeType: 'application/json', temperature: 0.3 }
              })
            });
            if (res.ok) {
              const resJson = await res.json();
              const textContent = resJson.candidates?.[0]?.content?.parts?.[0]?.text;
              if (textContent) return JSON.parse(textContent);
            }
          } catch (e) {}
        }
      }
    }
  } catch (e) {
    console.warn('[ListModels error]:', e);
  }

  throw lastErr || new Error('Gagal menghubungi model Gemini AI.');
}


/**
 * Smart Fallback Engine: Menghasilkan data cerdas jika AI offline
 */
function generateSmartFallback(input) {
  const lower = input.toLowerCase();

  // 1. Kategori: Undangan Digital / Wedding / Event
  if (lower.includes('undangan') || lower.includes('wedding') || lower.includes('nikah') || lower.includes('tamu') || lower.includes('rsvp')) {
    return {
      title: "Website & Aplikasi Undangan Digital Interaktif (RSVP & QR Tamu)",
      platform: "Web Responsive (Mobile-First) + PWA",
      durasi: "⏱ 3 - 7 hari kerja",
      desc: "Platform undangan digital modern elegan dengan fitur RSVP otomatis, buku tamu digital QR code saat kedatangan, integrasi amplop digital (QRIS/Transfer), hitung mundur acara, dan galeri interaktif.",
      basePrice: 1850000,
      modules: [
        {
          name: "Desain & Manajemen Acara",
          items: ["Tema visual elegan & animasi transisi", "Countdown timer & navigasi Google Maps", "Kisah perjalanan & galeri foto/video", "Kutipan doa & teks salam pembuka"]
        },
        {
          name: "Sistem Tamu & Buku Tamu Online",
          items: ["Generasi tautan undangan per nama tamu", "Form RSVP & konfirmasi kehadiran real-time", "Kolom doa & ucapan selamat interaktif", "Buku tamu digital & check-in saat resepsi"]
        },
        {
          name: "Amplop Digital & Pembayaran",
          items: ["Daftar rekening bank & e-wallet penerima", "Scan QRIS statis & dinamis", "Konfirmasi kirim hadiah & tanda kasih", "Pemberitahuan hadiah masuk ke mempelai"]
        },
        {
          name: "Dashboard Pengantin & Kehadiran",
          items: ["Statistik jumlah tamu yang membuka", "Rekap daftar hadir (Hadir / Berhalangan)", "Export data ucapan & kehadiran ke Excel", "Kontrol privasi musik latar & komentar"]
        }
      ],
      entities: [
        { name: "acara_mempelai", fields: "id, judul_acara, tanggal_waktu, lokasi_maps, link_streaming", rel: "One to Many -> tamu_undangan" },
        { name: "tamu_undangan", fields: "id, acara_id, nama_tamu, slug_link, kode_qr_checkin, status_rsvp", rel: "One to Many -> ucapan_tamu" },
        { name: "ucapan_tamu", fields: "id, tamu_id, isi_ucapan, konfirmasi_hadir, created_at", rel: "Many to One -> tamu_undangan" },
        { name: "amplop_digital", fields: "id, acara_id, nama_pengirim, nominal, bukti_transfer, status", rel: "Many to One -> acara_mempelai" }
      ],
      timeline: [
        { num: 1, title: "Konsultasi Tema & Kebutuhan Acara", dur: "±1 hari", desc: "Penentuan konsep desain, palet warna, dan pengumpulan materi foto/teks acara." },
        { num: 2, title: "Penyusunan UI/UX Undangan Mobile", dur: "±1 hari", desc: "Desain antarmuka mobile-first responsif dengan animasi estetik dan tipografi rapi." },
        { num: 3, title: "Setup Database & Generator Link Tamu", dur: "±1 hari", desc: "Konfigurasi sistem slug nama tamu otomatis dan penyimpanan data ucapan." },
        { num: 4, title: "Implementasi Fitur RSVP & Buku Tamu", dur: "±1 hari", desc: "Pengembangan form kehadiran, kolom doa, dan verifikasi check-in QR Code." },
        { num: 5, title: "Integrasi Amplop Digital & QRIS", dur: "±1 hari", desc: "Pemasangan rekening, integrasi QRIS, dan panduan transfer bagi para tamu." },
        { num: 6, title: "Player Musik Latar & Streaming", dur: "±1 hari", desc: "Pemasangan background audio autoplay dengan kontrol play/pause ramah browser." },
        { num: 7, title: "Dashboard Monitoring Pengantin", dur: "±1 hari", desc: "Pembuatan panel admin untuk memantau rekap ucapan dan kehadiran tamu." },
        { num: 8, title: "Testing Lintas Perangkat (iOS & Android)", dur: "±1 hari", desc: "Uji coba kelancaran animasi di berbagai layar smartphone dan browser." },
        { num: 9, title: "Publishing Custom Domain & SSL", dur: "±1 hari", desc: "Pemasangan domain khusus (contoh: mempelai.com) dengan sertifikat SSL aman." },
        { num: 10, title: "Serah Terima & Panduan Sebar Undangan", dur: "±1 hari", desc: "Penyerahan akses dashboard dan template pesan WhatsApp untuk broadcast." }
      ],
      addons: [
        { id: "qr_checkin", name: "Buku Tamu QR Code Check-in Meja Penerima", price: 350000, desc: "Scan QR code tamu di meja resepsi untuk verifikasi kehadiran cepat tanpa antri.", priority: 1 },
        { id: "amplop_qris", name: "Integrasi Amplop Digital QRIS & Bank", price: 250000, desc: "Kemudahan bagi tamu untuk mentransfer kado/amplop dengan QRIS otomatis.", priority: 2 },
        { id: "wa_blast", name: "Template WhatsApp Blast Nama Tamu", price: 300000, desc: "Kirim undangan otomatis personalisasi nama tamu langsung ke nomor WhatsApp.", priority: 3 },
        { id: "custom_domain", name: "Custom Domain Pribadi (.com / .id)", price: 250000, desc: "Gunakan nama domain spesial acara sendiri (misal: andi-siti.com).", priority: 4 },
        { id: "live_streaming", name: "Integrasi Siaran Langsung (YouTube/Zoom)", price: 200000, desc: "Tombol tayangan langsung akad/resepsi bagi tamu yang berhalangan hadir.", priority: 5 },
        { id: "story_timeline", name: "Halaman Kisah Cinta & Love Story", price: 200000, desc: "Bagian interaktif perjalanan cinta dengan foto kenangan bernuansa timeline.", priority: 6 },
        { id: "export_excel", name: "Export Rekap Tamu & Amplop ke Excel", price: 150000, desc: "Unduh seluruh daftar tamu dan ucapan untuk kenang-kenangan arsip keluarga.", priority: 7 },
        { id: "filter_instagram", name: "Filter AR Instagram Khusus Acara", price: 600000, desc: "Filter kamera Instagram bertema acara untuk story tamu yang hadir.", priority: 8 },
        { id: "unlimited_tamu", name: "Kapasitas Tamu Tanpa Batas (Unlimited)", price: 250000, desc: "Sebarkan undangan ke ribuan tamu tanpa batasan kuota klik atau kuota data.", priority: 9 }
      ],
      promoWajib: ["qr_checkin", "amplop_qris"]
    };
  }

  // 2. Kategori: E-Commerce / Toko Online / Dropship
  if (lower.includes('toko') || lower.includes('ecommerce') || lower.includes('shop') || lower.includes('jual') || lower.includes('produk') || lower.includes('marketplace')) {
    return {
      title: "Platform E-Commerce & Toko Online Multi-Channel (Payment & Ongkir Otomatis)",
      platform: "Android APK + Web Responsive",
      durasi: "⏱ 7 - 14 hari kerja",
      desc: "Sistem e-commerce terpadu lengkap dengan katalog produk, keranjang belanja, integrasi ongkos kirim ekspedisi se-Indonesia, dan payment gateway otomatis (Virtual Account & QRIS).",
      basePrice: 3200000,
      modules: [
        { name: "Katalog & Pencarian Produk", items: ["Kategori bertingkat & varian produk (warna/ukuran)", "Pencarian cepat & filter harga/stok", "Review & rating pelanggan terverifikasi", "Badge diskon & flash sale"] },
        { name: "Keranjang & Checkout Pintar", items: ["Keranjang belanja tersimpan otomatis", "Pilihan ekspedisi (JNE, J&T, SiCepat, dll)", "Cek ongkir otomatis ke seluruh kecamatan", "Form alamat pengiriman multi-penerima"] },
        { name: "Pembayaran Otomatis (Payment Gateway)", items: ["Virtual Account (BCA, Mandiri, BRI, BNI)", "QRIS & e-Wallet (GoPay, OVO, ShopeePay)", "Konfirmasi pembayaran instan tanpa upload bukti", "Keamanan transaksi dengan enkripsi SSL"] },
        { name: "Dashboard Penjual & Manajemen Stok", items: ["Pengelolaan stok real-time & peringatan habis", "Cetak label alamat pengiriman & nomor resi", "Laporan penjualan harian/bulanan", "Export data transaksi ke Excel/PDF"] }
      ],
      entities: [
        { name: "produk", fields: "id, nama_produk, kategori, harga, stok, berat, deskripsi", rel: "One to Many -> detail_transaksi" },
        { name: "pelanggan", fields: "id, nama, email, no_wa, alamat_lengkap, kota_id", rel: "One to Many -> transaksi" },
        { name: "transaksi", fields: "id, invoice, pelanggan_id, total_bayar, ongkir, status_bayar, no_resi", rel: "One to Many -> detail_transaksi" },
        { name: "detail_transaksi", fields: "id, transaksi_id, produk_id, qty, subtotal", rel: "Many to One -> transaksi" }
      ],
      timeline: [
        { num: 1, title: "Analisis Alur Bisnis & Master Produk", dur: "±1 hari", desc: "Penyusunan arsitektur katalog, skema varian, dan kategori barang." },
        { num: 2, title: "Desain UI/UX E-Commerce Mobile", dur: "±2 hari", desc: "Mockup antarmuka belanja yang memikat dan mudah digunakan pelanggan." },
        { num: 3, title: "Setup Database & Cloud Hosting", dur: "±1 hari", desc: "Konfigurasi server cepat dan database transaksi yang aman." },
        { num: 4, title: "Pengembangan Modul Belanja & Keranjang", dur: "±2 hari", desc: "Pembuatan fungsi add-to-cart, varian produk, dan manajemen stok." },
        { num: 5, title: "Integrasi API Ongkir Otomatis (RajaOngkir)", dur: "±1 hari", desc: "Perhitungan biaya kirim otomatis hingga tingkat kecamatan." },
        { num: 6, title: "Integrasi Payment Gateway (Midtrans/Xendit)", dur: "±2 hari", desc: "Pemasangan VA, QRIS, dan verifikasi pembayaran otomatis." },
        { num: 7, title: "Dashboard Pengelolaan Pesanan & Resi", dur: "±2 hari", desc: "Panel admin untuk update resi, kirim notifikasi, dan cetak alamat." },
        { num: 8, title: "Testing Transaksi & Keamanan", dur: "±1 hari", desc: "Uji simulasi order nyata dan validasi webhook pembayaran." },
        { num: 9, title: "Deployment Web & Build APK Android", dur: "±1 hari", desc: "Build file APK Android dan rilis web ke domain utama." },
        { num: 10, title: "Training Admin & Serah Terima", dur: "±1 hari", desc: "Pelatihan input produk, cara cek pesanan, dan aktivasi garansi." }
      ],
      addons: [
        { id: "payment_gateway", name: "Integrasi Payment Gateway (VA & QRIS Otomatis)", price: 650000, desc: "Pelanggan membayar via Virtual Account dan pesanan langsung lunas otomatis.", priority: 1 },
        { id: "api_ongkir", name: "Integrasi API Ekspedisi Ongkir Seluruh Indonesia", price: 450000, desc: "Biaya kirim JNE, J&T, SiCepat langsung terhitung otomatis saat checkout.", priority: 2 },
        { id: "notif_wa_order", name: "Notifikasi WhatsApp Status Pesanan & Resi", price: 500000, desc: "Kirim pesan WA otomatis saat pesanan dibuat, dibayar, dan dikirimkan.", priority: 3 },
        { id: "aplikasi_android", name: "Build File Aplikasi Android (APK Siap Install)", price: 750000, desc: "Aplikasi Android yang bisa diunduh pelanggan langsung dari website.", priority: 4 },
        { id: "kupon_diskon", name: "Sistem Kupon Promo & Voucher Diskon", price: 400000, desc: "Fitur kode voucher untuk meningkatkan volume promosi penjualan.", priority: 5 },
        { id: "login_google", name: "One-Click Login dengan Akun Google", price: 350000, desc: "Daftar dan masuk akun dengan satu klik akun Google tanpa ribet.", priority: 6 },
        { id: "laporan_keuangan", name: "Laporan Laba Rugi & Arus Kas Otomatis", price: 550000, desc: "Rekapitulasi otomatis keuntungan kotor, omset, dan biaya operasional.", priority: 7 },
        { id: "cetak_label_resi", name: "Cetak Label Pengiriman Thermal Printer", price: 300000, desc: "Cetak label alamat dan barcode resi ukuran printer thermal pengiriman.", priority: 8 },
        { id: "multi_admin", name: "Manajemen Akses Multi-Admin & Gudang", price: 450000, desc: "Pemisahan hak akses staf packing gudang, admin CS, dan pimpinan toko.", priority: 9 }
      ],
      promoWajib: ["payment_gateway", "api_ongkir"]
    };
  }

  // 3. Kategori Standar (Custom Web App & Software Solusi)
  const appWords = input.split(' ').slice(0, 5).join(' ');
  const capitalizedTitle = appWords.charAt(0).toUpperCase() + appWords.slice(1);

  return {
    title: `Sistem Informasi & Aplikasi ${capitalizedTitle}`,
    platform: "Web App Responsive + Android APK",
    durasi: "⏱ 5 - 12 hari kerja",
    desc: `Solusi perangkat lunak custom yang dirancang khusus untuk memenuhi alur kerja ${input}. Dilengkapi dashboard kontrol interaktif, manajemen data master, pelaporan terperinci, dan sistem keamanan berlapis.`,
    basePrice: 2600000,
    modules: [
      { name: "Sistem Login & Hak Akses", items: ["Otentikasi aman dengan email/username", "Pengaturan peran pengguna (Admin, Operator, User)", "Manajemen profil & ganti password", "Pencatatan log aktivitas sistem"] },
      { name: "Manajemen Data Utama (Core Business)", items: ["Pencatatan data master terstruktur", "Fitur filter, pencarian cepat & pagination", "Validasi data input otomatis", "Upload dokumen & lampiran file pendukung"] },
      { name: "Alur Kerja & Operasional Transaksi", items: ["Pemrosesan alur kerja sesuai SOP kebutuhan", "Status alur bertingkat (Draft, Proses, Selesai)", "Notifikasi status perubahan data", "Riwayat audit trail setiap pembaruan"] },
      { name: "Dashboard Rekap & Laporan Analitik", items: ["Grafik performa & ringkasan indikator utama", "Export rekapitulasi data ke format Excel/PDF", "Filter laporan berdasarkan rentang tanggal", "Pusat informasi dan backup data berkala"] }
    ],
    entities: [
      { name: "users", fields: "id, username, password_hash, role, status", rel: "One to Many -> data_utama" },
      { name: "data_utama", fields: "id, user_id, kode_referensi, judul, status, created_at", rel: "One to Many -> transaksi_log" },
      { name: "transaksi_log", fields: "id, data_id, aktivitas, catatan, timestamp", rel: "Many to One -> data_utama" },
      { name: "pengaturan_sistem", fields: "id, nama_instansi, kontak, setting_json", rel: "Konfigurasi Global" }
    ],
    timeline: [
      { num: 1, title: "Analisis Kebutuhan & Spesifikasi (SRS)", dur: "±1 hari", desc: "Diskusi mendalam mengenai detail alur bisnis dan rancangan fitur yang disepakati." },
      { num: 2, title: "Desain Antarmuka UI/UX Responsif", dur: "±1 hari", desc: "Penyusunan mockup tata letak halaman yang modern, intuitif, dan mudah dipahami." },
      { num: 3, title: "Konfigurasi Database & Backend API", dur: "±1 hari", desc: "Setup skema database, relasi tabel, dan routing API keamanan tinggi." },
      { num: 4, title: "Pengembangan Modul Autentikasi Pengguna", dur: "±1 hari", desc: "Implementasi login, session management, dan pembatasan hak akses menu." },
      { num: 5, title: "Implementasi Fitur Inti Aplikasi (Tahap 1)", dur: "±2 hari", desc: "Pembangunan fungsi pengelolaan data master dan logika bisnis pokok." },
      { num: 6, title: "Implementasi Alur Operasional (Tahap 2)", dur: "±2 hari", desc: "Pengerjaan alur transaksi, validasi formulir, dan penanganan dokumen." },
      { num: 7, title: "Pembuatan Dashboard Statistik & Laporan", dur: "±1 hari", desc: "Penyajian visual statistik data, rekap metrik, dan fitur export laporan." },
      { num: 8, title: "Uji Coba Sistem (QA & Security Testing)", dur: "±1 hari", desc: "Pengujian menyeluruh bebas bug, uji beban respons, dan validasi keamanan." },
      { num: 9, title: "Deployment ke Cloud Server & Domain", dur: "±1 hari", desc: "Instalasi aplikasi ke cloud server produksi dengan domain resmi & SSL aktif." },
      { num: 10, title: "Serah Terima, Panduan & Garansi Penuh", dur: "±1 hari", desc: "Pelatihan operasional, penyerahan manual panduan, dan aktivasi garansi pemeliharaan." }
    ],
    addons: [
      { id: "notif_wa_auto", name: "Integrasi Notifikasi WhatsApp Gateway", price: 450000, desc: "Kirim pesan pemberitahuan otomatis ke nomor WhatsApp klien/pengguna.", priority: 1 },
      { id: "export_excel_pdf", name: "Fitur Export Laporan Lengkap (Excel & PDF)", price: 300000, desc: "Unduh seluruh rekapitulasi data dengan format rapi siap cetak.", priority: 2 },
      { id: "apk_android_siap", name: "Build File Aplikasi Android (APK Siap Pasang)", price: 750000, desc: "Aplikasi dapat diinstal langsung di smartphone Android pengguna.", priority: 3 },
      { id: "backup_otomatis_cloud", name: "Sistem Backup Database Otomatis ke Cloud", price: 350000, desc: "Pencadangan rutin berkala untuk memastikan data operasional selalu terlindungi.", priority: 4 },
      { id: "custom_domain_ssl", name: "Pemasangan Custom Domain & SSL Premium", price: 250000, desc: "Gunakan nama domain resmi pilihan dengan enkripsi sertifikat keamanan.", priority: 5 },
      { id: "role_multi_level", name: "Pengaturan Hak Akses Multi-Level Fleksibel", price: 400000, desc: "Bebas atur wewenang setiap divisi kerja dengan kontrol menu terpisah.", priority: 6 },
      { id: "audit_trail_log", name: "Log Aktivitas Lengkap (Audit Trail)", price: 350000, desc: "Pantau riwayat siapa yang menambah, mengedit, atau menghapus data.", priority: 7 },
      { id: "api_interop", name: "REST API Endpoint Interoperabilitas", price: 600000, desc: "Koneksi data dua arah untuk integrasi dengan sistem luar lainnya.", priority: 8 },
      { id: "garansi_ekstra", name: "Garansi Teknis & Pemeliharaan Ekstra 6 Bulan", price: 500000, desc: "Dukungan bantuan teknis prioritas dan update berkala tanpa biaya tambahan.", priority: 9 }
    ],
    promoWajib: ["notif_wa_auto", "export_excel_pdf"]
  };
}
