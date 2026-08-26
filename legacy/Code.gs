/**
 * KHODIM.id - Google Apps Script Backend
 * File: Code.gs
 */

// 1. Fungsi doGet() dieksekusi saat URL Web App diakses
function doGet(e) {
  // Jika ada parameter action, bertindak sebagai REST API (untuk Vercel/Next.js)
  if (e && e.parameter && e.parameter.action) {
    let result = { success: false, message: "Aksi tidak ditemukan" };
    
    if (e.parameter.action === 'getDataSantri') {
      result = getDataSantri();
    }
    
    // Kembalikan JSON (Mendukung CORS secara otomatis dari Apps Script)
    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Default: Kembalikan tampilan HTML
  var template = HtmlService.createTemplateFromFile('Index');
  
  return template.evaluate()
    .setTitle('Khodim - Dashboard')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// 2. Fungsi untuk mengambil file HTML eksternal (jika suatu saat ingin memisah CSS/JS)
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// 3. Fungsi Utama untuk mengambil data dari Google Spreadsheet
// Fungsi ini akan dipanggil oleh Frontend (Index.html)
function getDashboardData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // CONTOH BACA DARI SPREADSHEET:
    // Pastikan Anda memiliki sheet bernama "Data_Dashboard"
    // const sheet = ss.getSheetByName("Data_Dashboard");
    // const totalSantri = sheet.getRange("B1").getValue();
    
    // --- DATA DUMMY UNTUK PROTOTYPE ---
    // (Ganti bagian ini dengan logika pembacaan Spreadsheet Anda nantinya)
    const data = {
      stats: {
        totalSantri: 342,
        kehadiranSubuh: 93,
        tagihanLunas: 87,
        izinPending: 3
      },
      approval: {
        id: "REQ-001",
        nama: "Ahmad Fauzi",
        kelas: "Kelas 11 IPA - Asrama Umar",
        alasan: "Menghadiri acara pernikahan kakak kandung di luar kota."
      },
      activities: [
        {
          type: "person_add",
          title: "Pendaftaran Baru",
          desc: "Muhammad Yusuf",
          time: "10 menit yang lalu",
          bgClass: "bg-[#adedd3]",
          textClass: "text-[#306d58]"
        },
        {
          type: "check_circle",
          title: "Pembayaran SPP",
          desc: "Siti Aminah Kelas 10",
          time: "45 menit yang lalu",
          bgClass: "bg-[#006948]/10", // primary/10
          textClass: "text-[#006948]" // primary
        },
        {
          type: "edit_document",
          title: "Pembaruan Data",
          desc: "Kurikulum Semester Genap",
          time: "2 jam yang lalu",
          bgClass: "bg-[#e9efe9]", // surface-container
          textClass: "text-[#3d4a42]" // on-surface-variant
        }
      ]
    };
    
    return data;
  } catch (error) {
    return { error: error.toString() };
  }
}

// 4. Fungsi untuk menangani aksi dari frontend (misal: Setujui/Tolak Izin)
function handleApprovalAction(id, isApproved) {
  // Tambahkan logika untuk update status di Google Spreadsheet di sini
  // const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Data_Izin");
  // ... update cell status menjadi "Disetujui" atau "Ditolak"
  
  if (isApproved) {
    return "Izin " + id + " berhasil disetujui dan dicatat di Spreadsheet.";
  } else {
    return "Izin " + id + " ditolak.";
  }
}

/**
 * TAHAP 3: Menyimpan data Tenant Setup dari Software ke Google Sheets
 * Menyesuaikan kolom DB_LEMBAGA dan DB_USERS sisi Software
 */
function saveTenantSetup(setupData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheetUsers = ss.getSheetByName("DB_USERS");
    
    if (!sheetUsers) {
      return { success: false, message: "Tab 'DB_USERS' tidak ditemukan." };
    }

    const dataUsers = sheetUsers.getDataRange().getValues();
    let emailColIdx = 3; // Kolom D (EMAIL)
    let userRowIdx = -1;
    
    // Cari letak baris user berdasarkan emailnya
    for (let i = 1; i < dataUsers.length; i++) {
      if (dataUsers[i][emailColIdx].toString().toLowerCase() === setupData.email.toLowerCase()) {
        userRowIdx = i + 1; // Mendapatkan nomor baris riil di Spreadsheet (1-based)
        break;
      }
    }

    if (userRowIdx === -1) {
      return { success: false, message: "Email pengelola tidak ditemukan di DB_USERS." };
    }

    // Buat ID Lembaga otomatis baru
    const idLembaga = "KH-" + Math.floor(1000 + Math.random() * 9000);
    // Bikin otomatis subdomain slug sederhana dari nama lembaga (huruf kecil tanpa spasi/karakter spesial)
    const slugSubdomain = setupData.nama_lembaga.toLowerCase().replace(/[^a-z0-9]/g, '');

    // Tembak data profil langsung ke kolom J, K, L, M di baris user tersebut
    sheetUsers.getRange(userRowIdx, 10).setValue(idLembaga); // Kolom J: LEMBAGA_ID
    sheetUsers.getRange(userRowIdx, 11).setValue(setupData.nama_lembaga); // Kolom K: NAMA_LEMBAGA
    sheetUsers.getRange(userRowIdx, 12).setValue(slugSubdomain); // Kolom L: SUBDOMAIN_SLUGA
    sheetUsers.getRange(userRowIdx, 13).setValue(setupData.alamat_lengkap); // Kolom M: ALAMAT_PONDOK

    return { 
      success: true, 
      id_lembaga: idLembaga,
      message: "Data instansi berhasil digabungkan ke dalam profil akun Anda."
    };

  } catch (error) {
    return { success: false, message: error.toString() };
  }
}

/**
 * Memeriksa status session email saat page di-refresh (F5)
 * Membaca kecocokan data dari DB_USERS
 */
function checkUserSession(email) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheetUsers = ss.getSheetByName("DB_USERS");
    
    if (!sheetUsers) {
      return { is_logged_in: false, message: "Tab DB_USERS tidak ditemukan." };
    }

    const dataUsers = sheetUsers.getDataRange().getValues();
    let emailColIdx = 3;       // Kolom D (EMAIL)
    let idLembagaColIdx = 9;   // Kolom J (LEMBAGA_ID)
    let namaLembagaColIdx = 10; // Kolom K (NAMA_LEMBAGA)
    
    let idLembagaFound = "";
    let hasLembaga = false;
    let isUserExists = false;
    let namaLembaga = "";

    // Cari record user berdasarkan email
    for (let i = 1; i < dataUsers.length; i++) {
      if (dataUsers[i][emailColIdx].toString().toLowerCase() === email.toLowerCase()) {
        isUserExists = true;
        idLembagaFound = dataUsers[i][idLembagaColIdx].toString().trim();
        if (idLembagaFound !== "") {
          hasLembaga = true;
          namaLembaga = dataUsers[i][namaLembagaColIdx].toString();
        }
        break;
      }
    }

    if (!isUserExists) {
      return { is_logged_in: false };
    }

    return {
      is_logged_in: true,
      has_lembaga: hasLembaga,
      id_lembaga: idLembagaFound,
      nama_lembaga: namaLembaga
    };

  } catch (error) {
    return { is_logged_in: false, error: error.toString() };
  }
}

/**
 * TAHAP 2 & 3: Memverifikasi kombinasi email dan password rill dari form login
 * Mencocokkan data pada Tab DB_USERS (Skema Ramping)
 */
function verifyLogin(email, password) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheetUsers = ss.getSheetByName("DB_USERS");
    
    if (!sheetUsers) {
      return { success: false, message: "Database utama (DB_USERS) tidak ditemukan." };
    }

    const dataUsers = sheetUsers.getDataRange().getValues();
    let emailColIdx = 3;       // Kolom D (EMAIL)
    let passwordColIdx = 5;    // Kolom F (PASSWORD)
    let idLembagaColIdx = 9;   // Kolom J (LEMBAGA_ID)
    let namaLembagaColIdx = 10; // Kolom K (NAMA_LEMBAGA)
    
    // Looping periksa baris di database (mulai dari baris ke-2 / indeks 1)
    for (let i = 1; i < dataUsers.length; i++) {
      let dbEmail = dataUsers[i][emailColIdx].toString().toLowerCase().trim();
      let dbPassword = dataUsers[i][passwordColIdx].toString().trim();
      
      // 1. Jika Email Cocok
      if (dbEmail === email.toLowerCase().trim()) {
        // 2. Cek apakah Password juga Cocok
        if (dbPassword === password.trim()) {
          let idLembaga = dataUsers[i][idLembagaColIdx].toString().trim();
          let namaLembaga = dataUsers[i][namaLembagaColIdx].toString().trim();
          
          return {
            success: true,
            has_lembaga: idLembaga !== "",
            id_lembaga: idLembaga,
            nama_lembaga: namaLembaga,
            message: "Autentikasi berhasil."
          };
        } else {
          return { success: false, message: "Kata sandi yang Anda masukkan salah." };
        }
      }
    }

    // 3. Jika sampai looping selesai tidak ada email yang cocok
    return { success: false, message: "Email tidak terdaftar di sistem Khodim." };

  } catch (error) {
    return { success: false, message: "Error Server: " + error.toString() };
  }
}

/**
 * Fungsi untuk melakukan Setup (Pembuatan Kolom) otomatis untuk Sheet Data Santri.
 * Bisa dijalankan langsung dari editor Apps Script atau dipanggil via frontend.
 */
function setupDataSantriSheet() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Data_Santri');
    
    // Jika tab sheet belum ada, buat sheet baru bernama "Data_Santri"
    if (!sheet) {
      sheet = ss.insertSheet('Data_Santri');
    }
    
    // Header Kolom Data Santri sesuai urutan UI
    const headers = [
      'NIS', 'Nama Lengkap', 'Jenis(L/P)', 'Foto Profil', 'Kategori', 'Asrama/Kamar', 
      'Tingkatan Al-Qur\'an', 'Tingkatan Diniyah', 'Tingkatan Formal', 'Tahun Masuk', 'Tempat Lahir', 
      'Tanggal Lahir', 'Jalan RT/RW', 'Desa/Kelurahan', 'Kecamatan', 'Kab/Kota', 'Provinsi', 'Nama Wali', 'Nomor WA Wali', 'Status'
    ];
    
    // Set text Header di baris ke-1
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    
    // Mempercantik Format Header (Tebal & Background warna UI Khodim)
    sheet.getRange(1, 1, 1, headers.length)
         .setFontWeight('bold')
         .setBackground('#e9efe9')
         .setFontColor('#006948');
         
    // Bekukan (freeze) baris pertama agar header selalu terlihat saat di-scroll ke bawah
    sheet.setFrozenRows(1);
    
    // Sesuaikan kelebaran kolom otomatis agar muat
    sheet.autoResizeColumns(1, headers.length);
    
    Logger.log('Tab Data_Santri dan struktur kolom berhasil dibuat/disinkronkan!');
    return { success: true, message: 'Berhasil' };
  } catch (error) {
    Logger.log('Error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}

/**
 * TAHAP 4: Mengambil data Santri dari Tab Data_Santri
 */
function getDataSantri() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Data_Santri');
    
    if (!sheet) {
      return { success: false, message: 'Tab Data_Santri tidak ditemukan.' };
    }
    
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) {
      return { success: true, data: [] }; // Kosong
    }
    
    // Header di baris 1 (index 0)
    const headers = data[0];
    const rows = [];
    
    // Looping dari baris ke-2 (index 1)
    for (let i = 1; i < data.length; i++) {
      let row = data[i];
      // Jika NIS kosong, anggap baris kosong
      if (!row[0] || row[0].toString().trim() === '') continue;
      
      let santri = {};
      for (let j = 0; j < headers.length; j++) {
        santri[headers[j]] = row[j];
      }
      rows.push(santri);
    }
    
    return { success: true, data: rows };
  } catch (error) {
    return { success: false, message: error.toString() };
  }
}

/**
 * TAHAP 5: Menambahkan data Santri baru ke Tab Data_Santri
 */
function addDataSantri(santriData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Data_Santri');
    
    if (!sheet) {
      return { success: false, message: 'Tab Data_Santri tidak ditemukan. Silakan Setup Database dulu.' };
    }
    
    // Ambil header untuk mapping
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    
    // Handle Upload Foto jika ada base64
    if (santriData.fotoBase64) {
      try {
        const folderId = '1hmYZafYjvZUbZGaC-281A96rlLdO5nTR';
        const folder = DriveApp.getFolderById(folderId);
        
        // Memisahkan metadata data:image/png;base64,...
        const data = santriData.fotoBase64;
        const contentType = data.split(';')[0].split(':')[1];
        const base64Data = data.split(',')[1];
        
        const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), contentType, (santriData['NIS'] || 'Foto') + '_Profil');
        const file = folder.createFile(blob);
        
        // Ubah akses menjadi Anyone with link
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        
        // Simpan link-nya
        santriData['Foto Profil'] = file.getUrl();
      } catch (err) {
        Logger.log('Error upload foto: ' + err.toString());
      }
    }

    
    let newRow = [];
    for (let i = 0; i < headers.length; i++) {
      let val = santriData[headers[i]];
      // Jika kolom Kosong atau undefined
      if (val === undefined || val === null) {
        val = '';
      }
      newRow.push(val);
    }
    
    sheet.appendRow(newRow);
    
    return { success: true, message: 'Data santri berhasil ditambahkan.' };
  } catch (error) {
    return { success: false, message: error.toString() };
  }
}

/**
 * Menyimpan chunk foto sementara di CacheService
 * Dipanggil oleh frontend secara berurutan untuk setiap potongan base64
 */
function uploadFotoChunk(nis, chunk, chunkIndex, totalChunks) {
  try {
    var cache = CacheService.getScriptCache();
    var cacheKey = 'foto_chunk_' + nis + '_' + chunkIndex;
    // Cache berlaku 10 menit (600 detik)
    cache.put(cacheKey, chunk, 600);
    // Simpan juga info total chunks
    cache.put('foto_total_' + nis, totalChunks.toString(), 600);
    return { success: true };
  } catch (error) {
    return { success: false, message: error.toString() };
  }
}

/**
 * Menggabungkan semua chunk foto dari cache, upload ke Drive, dan update Data_Santri
 */
function finalizeFotoUpload(nis) {
  try {
    var cache = CacheService.getScriptCache();
    var totalChunks = parseInt(cache.get('foto_total_' + nis) || '0');
    
    if (totalChunks === 0) {
      return { success: false, message: 'Tidak ada data foto yang ditemukan di cache.' };
    }
    
    // Gabungkan semua chunk
    var fullBase64 = '';
    for (var i = 0; i < totalChunks; i++) {
      var cacheKey = 'foto_chunk_' + nis + '_' + i;
      var chunk = cache.get(cacheKey);
      if (!chunk) {
        return { success: false, message: 'Chunk foto ke-' + i + ' hilang dari cache.' };
      }
      fullBase64 += chunk;
      // Hapus chunk setelah diambil
      cache.remove(cacheKey);
    }
    cache.remove('foto_total_' + nis);
    
    // Upload ke Google Drive
    var folderId = '1hmYZafYjvZUbZGaC-281A96rlLdO5nTR';
    var folder = DriveApp.getFolderById(folderId);
    
    var contentType = fullBase64.split(';')[0].split(':')[1];
    var base64Data = fullBase64.split(',')[1];
    
    var blob = Utilities.newBlob(Utilities.base64Decode(base64Data), contentType, (nis || 'Foto') + '_Profil');
    var file = folder.createFile(blob);
    
    // Ubah akses menjadi Anyone with link
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    var fotoUrl = file.getUrl();
    
    // Update kolom Foto Profil di Data_Santri
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Data_Santri');
    
    if (sheet) {
      var data = sheet.getDataRange().getValues();
      var headers = data[0];
      var nisColIdx = headers.indexOf('NIS');
      var fotoColIdx = headers.indexOf('Foto Profil');
      
      if (nisColIdx !== -1 && fotoColIdx !== -1) {
        for (var i = 1; i < data.length; i++) {
          if (data[i][nisColIdx].toString().trim() === nis.toString().trim()) {
            sheet.getRange(i + 1, fotoColIdx + 1).setValue(fotoUrl);
            break;
          }
        }
      }
    }
    
    return { success: true, message: 'Data santri dan foto berhasil disimpan.' };
  } catch (error) {
    return { success: false, message: error.toString() };
  }
}
