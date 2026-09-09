/**
 * KHODIM.id - Multi-Tenant Repository Layer & Santri Pilot Repository
 * File: KhodimCore_Repository.gs
 * Version: 1.3.0
 * 
 * Bertanggung jawab atas:
 * 1. BaseRepository: Abstraksi dasar CRUD berbasis TenantDatabaseAdapter.
 * 2. SantriRepository: Pilot Repository untuk Modul Santri (Tabel: Data_Santri).
 */

var KhodimRepository = (function () {
    'use strict';

    /**
     * 1. BaseRepository
     * Abstraksi generic repository
     */
    function BaseRepository(tableName, idColumnName) {
        this.tableName = tableName;
        this.idColumnName = idColumnName || 'ID';
    }

    BaseRepository.prototype.getAdapter = function (tenantContext) {
        return new KhodimAdapter.GoogleSpreadsheetAdapter(tenantContext);
    };

    BaseRepository.prototype.findAll = function (tenantContext, filterFn) {
        var adapter = this.getAdapter(tenantContext);
        return adapter.findAll(this.tableName, filterFn);
    };

    BaseRepository.prototype.findById = function (tenantContext, idValue) {
        var adapter = this.getAdapter(tenantContext);
        return adapter.findById(this.tableName, this.idColumnName, idValue);
    };

    BaseRepository.prototype.create = function (tenantContext, dataObj) {
        var adapter = this.getAdapter(tenantContext);
        var created = adapter.insert(this.tableName, dataObj);
        KhodimAdapter.StructuredLogger.logAudit(tenantContext, 'CREATE_' + this.tableName, dataObj[this.idColumnName] || '', dataObj);
        return created;
    };

    BaseRepository.prototype.update = function (tenantContext, idValue, updateObj) {
        var adapter = this.getAdapter(tenantContext);
        var updated = adapter.update(this.tableName, this.idColumnName, idValue, updateObj);
        KhodimAdapter.StructuredLogger.logAudit(tenantContext, 'UPDATE_' + this.tableName, idValue, updateObj);
        return updated;
    };

    BaseRepository.prototype.delete = function (tenantContext, idValue) {
        var adapter = this.getAdapter(tenantContext);
        var deleted = adapter.delete(this.tableName, this.idColumnName, idValue);
        if (deleted) {
            KhodimAdapter.StructuredLogger.logAudit(tenantContext, 'DELETE_' + this.tableName, idValue, { deleted: true });
        }
        return deleted;
    };

    BaseRepository.prototype.batchInsert = function (tenantContext, rowsArray) {
        var adapter = this.getAdapter(tenantContext);
        var res = adapter.batchInsert(this.tableName, rowsArray);
        KhodimAdapter.StructuredLogger.logAudit(tenantContext, 'BATCH_INSERT_' + this.tableName, rowsArray.length + '_records', { count: rowsArray.length });
        return res;
    };

    /**
     * 2. SantriRepository (Pilot Migration Modul Santri)
     * Mengelola tabel: Data_Santri dengan primary key: NIS
     */
    function SantriRepository() {
        BaseRepository.call(this, 'Data_Santri', 'NIS');
    }

    // Pewarisan BaseRepository
    SantriRepository.prototype = Object.create(BaseRepository.prototype);
    SantriRepository.prototype.constructor = SantriRepository;

    /**
     * Membaca daftar santri dengan filter opsional
     */
    SantriRepository.prototype.findAllSantri = function (tenantContext, filterOptions) {
        var filter = filterOptions || {};
        var search = filter.search ? String(filter.search).trim().toLowerCase() : '';
        var statusFilter = filter.status ? String(filter.status).trim().toLowerCase() : '';
        var kategoriFilter = filter.kategori ? String(filter.kategori).trim().toLowerCase() : '';

        return this.findAll(tenantContext, function (row) {
            // Filter Status
            if (statusFilter && statusFilter !== 'semua') {
                var rowStatus = String(row['Status'] || row['STATUS'] || 'Aktif').trim().toLowerCase();
                if (rowStatus !== statusFilter) return false;
            }

            // Filter Kategori
            if (kategoriFilter && kategoriFilter !== 'semua') {
                var rowKategori = String(row['Kategori'] || row['KATEGORI'] || '').trim().toLowerCase();
                if (rowKategori !== kategoriFilter) return false;
            }

            // Filter Search (Nama / NIS / Asrama / Wali)
            if (search) {
                var nama = String(row['Nama Lengkap'] || row['NAMA_LENGKAP'] || row['Nama'] || '').toLowerCase();
                var nis = String(row['NIS'] || row['nis'] || '').toLowerCase();
                var asrama = String(row['Asrama/Kamar'] || row['Asrama'] || '').toLowerCase();
                var wali = String(row['Nama Wali'] || row['Wali'] || '').toLowerCase();

                var match = (nama.indexOf(search) >= 0) ||
                            (nis.indexOf(search) >= 0) ||
                            (asrama.indexOf(search) >= 0) ||
                            (wali.indexOf(search) >= 0);
                if (!match) return false;
            }

            return true;
        });
    };

    /**
     * Mengambil detail santri berdasarkan NIS
     */
    SantriRepository.prototype.findByNis = function (tenantContext, nis) {
        return this.findById(tenantContext, nis);
    };

    /**
     * Menambahkan santri baru dengan validasi keunikan NIS
     */
    SantriRepository.prototype.createSantri = function (tenantContext, santriDto) {
        if (!santriDto || !santriDto.NIS || !santriDto['Nama Lengkap']) {
            throw new Error("VALIDATION_ERROR: NIS and Nama Lengkap are required.");
        }

        var nis = String(santriDto.NIS).trim();

        // Validasi keunikan NIS pada database tenant
        var existing = this.findByNis(tenantContext, nis);
        if (existing) {
            throw new Error("DUPLICATE_NIS_ERROR: Santri with NIS '" + nis + "' already exists in this tenant database.");
        }

        // Upload foto profil jika dikirim fotoBase64
        var fotoUrl = santriDto['Foto Profil'] || santriDto.fotoUrl || santriDto.foto || '';
        if (santriDto.fotoBase64) {
            try {
                if (typeof uploadFotoToDriveInternal === 'function') {
                    var uploadRes = uploadFotoToDriveInternal(nis, santriDto.fotoBase64, tenantContext);
                    if (uploadRes && uploadRes.success && uploadRes.url) {
                        fotoUrl = uploadRes.url;
                    }
                }
            } catch (eUpload) {
                Logger.log("[WARN SantriRepository.createSantri upload]: " + eUpload.toString());
            }
        }

        // Sanitasi default values
        var record = {
            'NIS': nis,
            'NIK': santriDto['NIK'] || santriDto['nik'] || '',
            'Nama Lengkap': String(santriDto['Nama Lengkap']).trim(),
            'Jenis(L/P)': santriDto['Jenis(L/P)'] || santriDto['Jenis Kelamin'] || 'L',
            'Foto Profil': fotoUrl,
            'Kategori': santriDto['Kategori'] || 'Tahfidz Anak',
            'Asrama/Kamar': santriDto['Asrama/Kamar'] || '',
            'Tingkatan Al-Qur\'an': santriDto['Tingkatan Al-Qur\'an'] || santriDto['Tingkatan Al-Quran'] || '',
            'Tingkatan Diniyah': santriDto['Tingkatan Diniyah'] || '',
            'Tingkatan Formal': santriDto['Tingkatan Formal'] || '',
            'Tahun Masuk': santriDto['Tahun Masuk'] || String(new Date().getFullYear()),
            'Tempat Lahir': santriDto['Tempat Lahir'] || '',
            'Tanggal Lahir': santriDto['Tanggal Lahir'] || '',
            'Jalan RT/RW': santriDto['Jalan RT/RW'] || '',
            'Desa/Kelurahan': santriDto['Desa/Kelurahan'] || '',
            'Kecamatan': santriDto['Kecamatan'] || '',
            'Kab/Kota': santriDto['Kab/Kota'] || '',
            'Provinsi': santriDto['Provinsi'] || '',
            'Nama Wali': santriDto['Nama Wali'] || '',
            'Nomor WA Wali': santriDto['Nomor WA Wali'] || santriDto['No WA Wali'] || '',
            'Status': santriDto['Status'] || 'Aktif'
        };

        return this.create(tenantContext, record);
    };

    /**
     * Memperbarui data santri berdasarkan NIS
     */
    SantriRepository.prototype.updateSantri = function (tenantContext, nis, santriDto) {
        if (!nis) {
            throw new Error("VALIDATION_ERROR: Target NIS is required for update.");
        }

        var updatePayload = {};
        for (var k in santriDto) {
            if (santriDto.hasOwnProperty(k) && k !== 'fotoBase64') {
                updatePayload[k] = santriDto[k];
            }
        }

        if (santriDto.fotoBase64) {
            try {
                if (typeof uploadFotoToDriveInternal === 'function') {
                    var uploadRes = uploadFotoToDriveInternal(nis, santriDto.fotoBase64, tenantContext);
                    if (uploadRes && uploadRes.success && uploadRes.url) {
                        updatePayload['Foto Profil'] = uploadRes.url;
                    }
                }
            } catch (eUpload) {
                Logger.log("[WARN SantriRepository.updateSantri upload]: " + eUpload.toString());
            }
        }

        return this.update(tenantContext, nis, updatePayload);
    };

    /**
     * Menghapus santri berdasarkan NIS
     */
    SantriRepository.prototype.deleteSantri = function (tenantContext, nis) {
        if (!nis) {
            throw new Error("VALIDATION_ERROR: Target NIS is required for deletion.");
        }

        return this.delete(tenantContext, nis);
    };

    /**
     * Import Bulk Santri dengan Pre-validation + Single-call Batch Append
     */
    SantriRepository.prototype.importBulkSantri = function (tenantContext, santriArray) {
        if (!santriArray || !Array.isArray(santriArray) || santriArray.length === 0) {
            throw new Error("VALIDATION_ERROR: Data import santri cannot be empty.");
        }

        // 1. Pre-validation: Ambil semua NIS eksisting di database tenant
        var existingRecords = this.findAll(tenantContext);
        var existingNisSet = {};
        for (var i = 0; i < existingRecords.length; i++) {
            var exNis = String(existingRecords[i]['NIS'] || '').trim().toLowerCase();
            if (exNis) existingNisSet[exNis] = true;
        }

        var seenNisPayload = {};
        var validRows = [];
        var errors = [];

        // 2. Validasi per baris
        for (var j = 0; j < santriArray.length; j++) {
            var item = santriArray[j];
            var rowNum = j + 2;
            var nis = item['NIS'] || item['nis'] || '';
            var nama = item['Nama Lengkap'] || item['NAMA_LENGKAP'] || item['Nama'] || item['nama'] || '';

            if (!nis || !nama) {
                errors.push({ row: rowNum, nis: nis || 'N/A', error: "NIS and Nama Lengkap are required." });
                continue;
            }

            var cleanNis = String(nis).trim().toLowerCase();

            if (existingNisSet[cleanNis]) {
                errors.push({ row: rowNum, nis: nis, error: "NIS '" + nis + "' already exists in database." });
                continue;
            }

            if (seenNisPayload[cleanNis]) {
                errors.push({ row: rowNum, nis: nis, error: "Duplicate NIS '" + nis + "' within import file." });
                continue;
            }

            seenNisPayload[cleanNis] = true;

            validRows.push({
                'NIS': nis,
                'Nama Lengkap': nama,
                'Jenis(L/P)': item['Jenis(L/P)'] || item['Jenis Kelamin'] || 'L',
                'Foto Profil': item['Foto Profil'] || item.fotoUrl || '',
                'Kategori': item['Kategori'] || 'Tahfidz Anak',
                'Asrama/Kamar': item['Asrama/Kamar'] || '',
                'Tingkatan Al-Qur\'an': item['Tingkatan Al-Qur\'an'] || item['Tingkatan Al-Quran'] || '',
                'Tingkatan Diniyah': item['Tingkatan Diniyah'] || '',
                'Tingkatan Formal': item['Tingkatan Formal'] || '',
                'Tahun Masuk': item['Tahun Masuk'] || String(new Date().getFullYear()),
                'Tempat Lahir': item['Tempat Lahir'] || '',
                'Tanggal Lahir': item['Tanggal Lahir'] || '',
                'Jalan RT/RW': item['Jalan RT/RW'] || '',
                'Desa/Kelurahan': item['Desa/Kelurahan'] || '',
                'Kecamatan': item['Kecamatan'] || '',
                'Kab/Kota': item['Kab/Kota'] || '',
                'Provinsi': item['Provinsi'] || '',
                'Nama Wali': item['Nama Wali'] || '',
                'Nomor WA Wali': item['Nomor WA Wali'] || item['No WA Wali'] || '',
                'Status': item['Status'] || 'Aktif'
            });
        }

        // 3. Batch Append jika ada baris valid
        var insertResult = { inserted: 0 };
        if (validRows.length > 0) {
            insertResult = this.batchInsert(tenantContext, validRows);
        }

        return {
            success: true,
            totalRows: santriArray.length,
            totalInserted: validRows.length,
            totalSkipped: errors.length,
            errors: errors
        };
    };

    /**
     * 3. UserRepository (Manajemen Pengguna)
     * Mengelola tabel: DB_USERS
     */
    function UserRepository() {
        BaseRepository.call(this, 'DB_USERS', 'USER_ID');
    }
    UserRepository.prototype = Object.create(BaseRepository.prototype);
    UserRepository.prototype.constructor = UserRepository;

    UserRepository.prototype.findAllUsers = function (tenantContext, filterOptions) {
        var filter = filterOptions || {};
        var search = filter.search ? String(filter.search).trim().toLowerCase() : '';
        var roleFilter = filter.role ? String(filter.role).trim().toUpperCase() : '';
        var statusFilter = filter.status ? String(filter.status).trim().toUpperCase() : '';

        return this.findAll(tenantContext, function (row) {
            if (statusFilter && statusFilter !== 'ALL') {
                var rowStatus = String(row['STATUS'] || row['STATUS_AKUN'] || 'ACTIVE').trim().toUpperCase();
                if (rowStatus !== statusFilter) return false;
            }

            if (roleFilter && roleFilter !== 'ALL') {
                var rowRole = String(row['ROLE'] || '').trim().toUpperCase();
                if (rowRole !== roleFilter) return false;
            }

            if (search) {
                var name = String(row['NAMA_LENGKAP'] || row['NAMA_PENGGUNA'] || row['NAMA'] || '').toLowerCase();
                var email = String(row['EMAIL'] || '').toLowerCase();
                var username = String(row['USERNAME'] || '').toLowerCase();
                var id = String(row['USER_ID'] || row['ID'] || '').toLowerCase();

                var match = (name.indexOf(search) >= 0) || (email.indexOf(search) >= 0) || (username.indexOf(search) >= 0) || (id.indexOf(search) >= 0);
                if (!match) return false;
            }

            return true;
        }).map(function (u) {
            // Mask password in output
            var safe = {};
            for (var k in u) {
                if (u.hasOwnProperty(k) && k !== 'PASSWORD' && k !== 'KATA_SANDI' && k !== 'PASS') {
                    safe[k] = u[k];
                }
            }
            safe.userId = String(safe.USER_ID || safe.ID || safe.userId || safe.id || '').trim();
            safe.email = String(safe.EMAIL || safe.email || '').trim();
            safe.namaLengkap = String(safe.NAMA_LENGKAP || safe.NAMA_PENGGUNA || safe.nama || safe.NAMA || '').trim();
            safe.role = String(safe.ROLE || safe.role || 'USTADZ').trim();
            safe.status = String(safe.STATUS || safe.STATUS_AKUN || safe.status || 'ACTIVE').trim();
            safe.jabatan = String(safe.JABATAN || safe.jabatan || '').trim();
            safe.noWa = String(safe.NO_WA || safe.NO_HP || safe.noWa || '').trim();
            return safe;
        });
    };

    UserRepository.prototype.saveUser = function (tenantContext, userData) {
        if (!userData) {
            throw new Error("VALIDATION_ERROR: User payload is required.");
        }

        var userId = String(userData.userId || userData.id || '').trim();
        var existingUser = userId ? this.findById(tenantContext, userId) : null;

        // Fallback: Jika tidak ditemukan via userId, cari berdasarkan email
        if (!existingUser && userData.email) {
            var cleanTargetEmail = String(userData.email).trim().toLowerCase();
            var allUsers = this.findAll(tenantContext);
            for (var u = 0; u < allUsers.length; u++) {
                if (String(allUsers[u]['EMAIL'] || '').trim().toLowerCase() === cleanTargetEmail) {
                    existingUser = allUsers[u];
                    userId = existingUser['USER_ID'] || existingUser['ID'] || cleanTargetEmail;
                    break;
                }
            }
        }

        if (!existingUser && !userData.email) {
            throw new Error("VALIDATION_ERROR: User email is required.");
        }

        var email = userData.email ? String(userData.email).trim().toLowerCase() : (existingUser ? String(existingUser['EMAIL'] || '').trim().toLowerCase() : '');
        if (!userId) {
            userId = 'USR-' + Math.floor(100000 + Math.random() * 900000);
        }

        var rawPass = String(userData.password || userData.kataSandi || '');
        var passHash = '';

        if (rawPass) {
            try {
                passHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, rawPass)
                    .map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); })
                    .join('');
            } catch (e) {
                passHash = rawPass;
            }
        }

        if (!existingUser) {
            // Cek apakah email sudah terdaftar
            var all = this.findAll(tenantContext);
            for (var i = 0; i < all.length; i++) {
                if (String(all[i]['EMAIL'] || '').trim().toLowerCase() === email) {
                    throw new Error("DUPLICATE_EMAIL_ERROR: User with email '" + email + "' already exists.");
                }
            }

            var userStatus = String(userData.status || 'ACTIVE').toUpperCase();
            var newRecord = {
                'USER_ID': userId,
                'NAMA_LENGKAP': userData.namaLengkap || userData.namaPengguna || 'Staf Pesantren',
                'EMAIL': email,
                'USERNAME': userData.username || email.split('@')[0],
                'PASSWORD': passHash || '123456',
                'ROLE': String(userData.role || 'ADMIN_KESANTRIAN').toUpperCase(),
                'JABATAN': userData.jabatan || 'Pengurus',
                'NO_WA': userData.noWa || userData.noHp || '',
                'STATUS': userStatus,
                'STATUS_AKUN': userStatus,
                'LEMBAGA_ID': tenantContext.tenantId,
                'NAMA_LEMBAGA': tenantContext.tenantName,
                'TERAKHIR_LOGIN': ''
            };

            return this.create(tenantContext, newRecord);
        } else {
            var updateStatus = userData.status ? String(userData.status).toUpperCase() : (existingUser['STATUS'] || existingUser['STATUS_AKUN'] || 'ACTIVE');
            var updateObj = {
                'NAMA_LENGKAP': userData.namaLengkap || userData.namaPengguna || existingUser['NAMA_LENGKAP'],
                'ROLE': userData.role ? String(userData.role).toUpperCase() : existingUser['ROLE'],
                'JABATAN': userData.jabatan !== undefined ? userData.jabatan : existingUser['JABATAN'],
                'NO_WA': (userData.noWa || userData.noHp) !== undefined ? (userData.noWa || userData.noHp) : existingUser['NO_WA'],
                'STATUS': updateStatus,
                'STATUS_AKUN': updateStatus
            };

            if (passHash) {
                updateObj['PASSWORD'] = passHash;
            }
            if (userData.username) {
                updateObj['USERNAME'] = userData.username;
            }

            return this.update(tenantContext, userId, updateObj);
        }
    };

    UserRepository.prototype.deleteUser = function (tenantContext, userIdentifier) {
        var userId = '';
        var email = '';
        var rowIndex = 0;

        if (typeof userIdentifier === 'object' && userIdentifier !== null) {
            userId = String(userIdentifier.userId || userIdentifier.id || userIdentifier.rawId || '').trim();
            email = String(userIdentifier.email || '').trim().toLowerCase();
            rowIndex = parseInt(userIdentifier.rowIndex, 10) || 0;
        } else {
            userId = String(userIdentifier || '').trim();
        }

        if (!userId && !email && !rowIndex) {
            throw new Error("VALIDATION_ERROR: userId is required.");
        }

        var adapter = this.getAdapter(tenantContext);
        var self = this;

        return KhodimAdapter.ConcurrencyLockService.withLock(function () {
            var sheet = adapter.getSheet('DB_USERS');
            if (!sheet) throw new Error("TABLE_NOT_FOUND: Sheet 'DB_USERS' does not exist.");
            var values = sheet.getDataRange().getValues();
            if (values.length <= 1) throw new Error("RECORD_NOT_FOUND: Table is empty.");

            var headers = values[0].map(function (h) { return String(h).trim(); });
            var emailColIdx = -1;
            var idColIdx = -1;

            for (var c = 0; c < headers.length; c++) {
                var hUp = headers[c].toUpperCase();
                if (hUp === 'EMAIL') emailColIdx = c;
                if (hUp === 'USER_ID' || hUp === 'ID') idColIdx = c;
            }

            var targetRow = -1;
            // 1. Cari baris berdasarkan userId
            if (userId && idColIdx >= 0) {
                for (var r = 1; r < values.length; r++) {
                    if (String(values[r][idColIdx] || '').trim().toLowerCase() === userId.toLowerCase()) {
                        targetRow = r + 1;
                        break;
                    }
                }
            }

            // 2. Cari baris berdasarkan email jika belum ketemu
            if (targetRow < 0 && email && emailColIdx >= 0) {
                for (var r2 = 1; r2 < values.length; r2++) {
                    if (String(values[r2][emailColIdx] || '').trim().toLowerCase() === email) {
                        targetRow = r2 + 1;
                        break;
                    }
                }
            }

            // 3. Fallback ke rowIndex jika valid
            if (targetRow < 0 && rowIndex > 1 && rowIndex <= values.length) {
                targetRow = rowIndex;
            }

            if (targetRow < 0) {
                throw new Error("RECORD_NOT_FOUND: User '" + (userId || email) + "' not found.");
            }

            // Hapus baris data pengguna secara permanen
            sheet.deleteRow(targetRow);

            KhodimAdapter.StructuredLogger.logAudit(tenantContext, 'DELETE_DB_USERS', userId || email || String(targetRow), { deleted: true });
            return { success: true, message: 'User berhasil dihapus secara permanen.' };
        });
    };

    /**
     * 4. RoleRepository (Manajemen Role & Permission Dinamis)
     * Mengelola konfigurasi peran dan hak otorisasi RBAC
     */
    function RoleRepository() {
        BaseRepository.call(this, 'DB_ROLES', 'ROLE_ID');
    }
    RoleRepository.prototype = Object.create(BaseRepository.prototype);
    RoleRepository.prototype.constructor = RoleRepository;

    RoleRepository.prototype.getDefaultRoles = function () {
        return [
            {
                roleId: 'SUPER_ADMIN',
                roleName: 'Super Admin',
                badge: 'Akses Penuh',
                category: 'AKSES_PENUH',
                description: 'Kendali penuh atas sistem, database, dan pengaturan global Khodim.',
                icon: 'shield_person',
                permissions: ['*'],
                isSystem: true
            },
            {
                roleId: 'ADMIN_KESANTRIAN',
                roleName: 'Admin Unit',
                badge: 'Operasional',
                category: 'OPERASIONAL',
                description: 'Mengelola data harian, pendaftaran, dan administrasi umum tanpa akses ke inti sistem.',
                icon: 'person_outline',
                permissions: KhodimSecurity.RBACGuard.rolePermissions['ADMIN_KESANTRIAN'] || [],
                isSystem: true
            },
            {
                roleId: 'ADMIN_KEUANGAN',
                roleName: 'Bendahara',
                badge: 'Finansial',
                category: 'FINANSIAL',
                description: 'Fokus pada pengelolaan SPP, donasi, laporan keuangan pesantren, dan pengeluaran.',
                icon: 'payments',
                permissions: KhodimSecurity.RBACGuard.rolePermissions['ADMIN_KEUANGAN'] || [],
                isSystem: true
            },
            {
                roleId: 'USTADZ',
                roleName: 'Ustadz / Pengajar',
                badge: 'Akademik',
                category: 'AKADEMIK',
                description: 'Akses input nilai rapor, hafalan tahfidz, sorogan, dan absensi kelas santri.',
                icon: 'menu_book',
                permissions: KhodimSecurity.RBACGuard.rolePermissions['USTADZ'] || [],
                isSystem: true
            },
            {
                roleId: 'PIMPINAN',
                roleName: 'Pimpinan / Pengasuh',
                badge: 'Eksekutif',
                category: 'EKSEKUTIF',
                description: 'Akses dasbor eksekutif, laporan global, dan perizinan kepulangan santri.',
                icon: 'local_police',
                permissions: KhodimSecurity.RBACGuard.rolePermissions['PIMPINAN'] || [],
                isSystem: true
            },
            {
                roleId: 'WALI_SANTRI',
                roleName: 'Wali Santri',
                badge: 'Eksternal',
                category: 'EKSTERNAL',
                description: 'Akses terbatas aplikasi mobile untuk melihat tagihan, nilai, dan rekam jejak anak.',
                icon: 'family_restroom',
                permissions: KhodimSecurity.RBACGuard.rolePermissions['WALI_SANTRI'] || [],
                isSystem: true
            }
        ];
    };

    RoleRepository.prototype.getRolesList = function (tenantContext) {
        var defaultRoles = this.getDefaultRoles();
        var adapter = this.getAdapter(tenantContext);
        var customRoles = [];

        try {
            var sheet = adapter.getSheet('DB_ROLES');
            if (!sheet || sheet.getLastRow() <= 1) {
                // Inisialisasi otomatis sheet DB_ROLES jika belum ada atau kosong
                var ss = adapter.getSpreadsheet();
                if (ss) {
                    if (!sheet) sheet = ss.insertSheet('DB_ROLES');
                    var headers = ['ROLE_ID', 'ROLE_NAME', 'DESCRIPTION', 'BADGE', 'CATEGORY', 'ICON', 'PERMISSIONS_JSON', 'IS_SYSTEM', 'CREATED_AT'];
                    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
                    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                    sheet.setFrozenRows(1);

                    var rows = [];
                    var nowIso = new Date().toISOString();
                    for (var d = 0; d < defaultRoles.length; d++) {
                        var def = defaultRoles[d];
                        rows.push([
                            def.roleId,
                            def.roleName,
                            def.description,
                            def.badge,
                            def.category,
                            def.icon,
                            JSON.stringify(def.permissions || []),
                            def.isSystem,
                            nowIso
                        ]);
                    }
                    if (rows.length > 0) {
                        sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
                    }
                }
            }

            if (sheet) {
                var values = sheet.getDataRange().getValues();
                if (values.length > 1) {
                    var headers = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
                    var idIdx = headers.indexOf('ROLE_ID');
                    var nameIdx = headers.indexOf('ROLE_NAME');
                    var descIdx = headers.indexOf('DESCRIPTION');
                    var badgeIdx = headers.indexOf('BADGE');
                    var catIdx = headers.indexOf('CATEGORY');
                    var iconIdx = headers.indexOf('ICON');
                    var permIdx = headers.indexOf('PERMISSIONS_JSON');
                    var isSysIdx = headers.indexOf('IS_SYSTEM');

                    for (var i = 1; i < values.length; i++) {
                        var row = values[i];
                        var rId = idIdx >= 0 ? String(row[idIdx] || '').trim().toUpperCase() : '';
                        if (!rId) continue;
                        if (rId === 'SUPERADMIN') rId = 'SUPER_ADMIN';

                        var perms = [];
                        if (permIdx >= 0 && row[permIdx]) {
                            try {
                                perms = JSON.parse(row[permIdx]);
                            } catch (e) {
                                perms = String(row[permIdx]).split(',').map(function (s) { return s.trim(); });
                            }
                        }

                        // Register into RBACGuard runtime memory
                        KhodimSecurity.RBACGuard.rolePermissions[rId] = perms;

                        customRoles.push({
                            roleId: rId,
                            roleName: nameIdx >= 0 ? (row[nameIdx] || rId) : rId,
                            description: descIdx >= 0 ? (row[descIdx] || '') : '',
                            badge: badgeIdx >= 0 ? (row[badgeIdx] || 'Kustom') : 'Kustom',
                            category: catIdx >= 0 ? (row[catIdx] || 'KUSTOM') : 'KUSTOM',
                            icon: iconIdx >= 0 ? (row[iconIdx] || 'admin_panel_settings') : 'admin_panel_settings',
                            permissions: perms,
                            isSystem: isSysIdx >= 0 ? (row[isSysIdx] === true || String(row[isSysIdx]).toUpperCase() === 'TRUE') : false
                        });
                    }
                }
            }
        } catch (e) {
            Logger.log("[RoleRepository getRolesList error]: " + e);
        }

        // Merge default roles with custom sheet roles
        var map = {};
        for (var d = 0; d < defaultRoles.length; d++) {
            var def = defaultRoles[d];
            map[def.roleId] = def;
            if (KhodimSecurity.RBACGuard.rolePermissions[def.roleId]) {
                def.permissions = KhodimSecurity.RBACGuard.rolePermissions[def.roleId];
            }
        }

        for (var c = 0; c < customRoles.length; c++) {
            var cr = customRoles[c];
            if (cr.roleId === 'SUPERADMIN') cr.roleId = 'SUPER_ADMIN';
            map[cr.roleId] = cr;
        }

        var result = [];
        for (var key in map) {
            if (map.hasOwnProperty(key)) {
                result.push(map[key]);
            }
        }
        return result;
    };

    RoleRepository.prototype.saveRolePermissions = function (tenantContext, roleName, permissionsArray) {
        if (!roleName || !Array.isArray(permissionsArray)) {
            throw new Error("VALIDATION_ERROR: roleName and permissions array are required.");
        }

        var cleanRole = String(roleName).trim().toUpperCase();
        KhodimSecurity.RBACGuard.rolePermissions[cleanRole] = permissionsArray;

        // Persist to DB_ROLES sheet if available
        var adapter = this.getAdapter(tenantContext);
        KhodimAdapter.ConcurrencyLockService.withLock(function () {
            try {
                var sheet = adapter.getSheet('DB_ROLES');
                if (!sheet) {
                    var ss = adapter.getSpreadsheet();
                    sheet = ss.insertSheet('DB_ROLES');
                    sheet.appendRow(['ROLE_ID', 'ROLE_NAME', 'DESCRIPTION', 'BADGE', 'CATEGORY', 'ICON', 'PERMISSIONS_JSON', 'IS_SYSTEM']);
                }
                var values = sheet.getDataRange().getValues();
                var headers = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
                var idIdx = headers.indexOf('ROLE_ID');
                var permIdx = headers.indexOf('PERMISSIONS_JSON');

                var targetRow = -1;
                for (var r = 1; r < values.length; r++) {
                    if (String(values[r][idIdx]).trim().toUpperCase() === cleanRole) {
                        targetRow = r + 1;
                        break;
                    }
                }

                if (targetRow > 0 && permIdx >= 0) {
                    sheet.getRange(targetRow, permIdx + 1).setValue(JSON.stringify(permissionsArray));
                } else if (targetRow < 0) {
                    sheet.appendRow([cleanRole, cleanRole, 'Peran ' + cleanRole, 'Kustom', 'KUSTOM', 'admin_panel_settings', JSON.stringify(permissionsArray), false]);
                }
            } catch (e) {}
        });

        KhodimAdapter.StructuredLogger.logAudit(tenantContext, 'SAVE_ROLE_PERMISSIONS', cleanRole, { permissions: permissionsArray });

        if (typeof KhodimSecurity !== 'undefined' && KhodimSecurity.RBACGuard && typeof KhodimSecurity.RBACGuard.invalidateRoleCache === 'function') {
            var tId = (tenantContext && tenantContext.tenantId) ? tenantContext.tenantId : 'default';
            KhodimSecurity.RBACGuard.invalidateRoleCache(tId, cleanRole);
        }

        return {
            success: true,
            roleName: cleanRole,
            permissions: permissionsArray,
            message: "Hak akses role " + cleanRole + " berhasil diperbarui."
        };
    };

    RoleRepository.prototype.saveRole = function (tenantContext, roleData) {
        if (!roleData || !roleData.roleName) {
            throw new Error("VALIDATION_ERROR: roleName is required.");
        }

        var roleName = String(roleData.roleName).trim();
        var roleId = String(roleData.roleId || roleName.replace(/[\s\W]+/g, '_')).trim().toUpperCase();
        var description = roleData.description || ('Peran ' + roleName);
        var badge = roleData.badge || 'Kustom';
        var category = roleData.category || 'KUSTOM';
        var icon = roleData.icon || 'admin_panel_settings';
        var permissions = Array.isArray(roleData.permissions) ? roleData.permissions : ['getSantriList', 'getDataSantri'];

        KhodimSecurity.RBACGuard.rolePermissions[roleId] = permissions;

        var adapter = this.getAdapter(tenantContext);
        KhodimAdapter.ConcurrencyLockService.withLock(function () {
            var sheet = adapter.getSheet('DB_ROLES');
            if (!sheet) {
                var ss = adapter.getSpreadsheet();
                sheet = ss.insertSheet('DB_ROLES');
                sheet.appendRow(['ROLE_ID', 'ROLE_NAME', 'DESCRIPTION', 'BADGE', 'CATEGORY', 'ICON', 'PERMISSIONS_JSON', 'IS_SYSTEM']);
            }
            var values = sheet.getDataRange().getValues();
            var headers = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
            var idIdx = headers.indexOf('ROLE_ID');

            var targetRow = -1;
            for (var r = 1; r < values.length; r++) {
                if (String(values[r][idIdx]).trim().toUpperCase() === roleId) {
                    targetRow = r + 1;
                    break;
                }
            }

            var rowData = [roleId, roleName, description, badge, category, icon, JSON.stringify(permissions), false];
            if (targetRow > 0) {
                sheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
            } else {
                sheet.appendRow(rowData);
            }
        });

        KhodimAdapter.StructuredLogger.logAudit(tenantContext, 'CREATE_CUSTOM_ROLE', roleId, roleData);

        if (typeof KhodimSecurity !== 'undefined' && KhodimSecurity.RBACGuard && typeof KhodimSecurity.RBACGuard.invalidateRoleCache === 'function') {
            var tId = (tenantContext && tenantContext.tenantId) ? tenantContext.tenantId : 'default';
            KhodimSecurity.RBACGuard.invalidateRoleCache(tId, roleId);
        }

        return {
            success: true,
            role: {
                roleId: roleId,
                roleName: roleName,
                description: description,
                badge: badge,
                category: category,
                icon: icon,
                permissions: permissions,
                isSystem: false
            },
            message: "Peran '" + roleName + "' berhasil disimpan."
        };
    };

    RoleRepository.prototype.deleteRole = function (tenantContext, roleId) {
        if (!roleId) {
            throw new Error("VALIDATION_ERROR: roleId is required.");
        }

        var cleanId = String(roleId).trim().toUpperCase();
        var sysRoles = ['SUPERADMIN', 'SUPER_ADMIN', 'ADMIN_KESANTRIAN', 'ADMIN_KEUANGAN', 'USTADZ', 'PIMPINAN', 'WALI_SANTRI'];
        if (sysRoles.indexOf(cleanId) >= 0) {
            throw new Error("VALIDATION_ERROR: Peran bawaan sistem ('" + cleanId + "') tidak dapat dihapus.");
        }

        var adapter = this.getAdapter(tenantContext);
        KhodimAdapter.ConcurrencyLockService.withLock(function () {
            var sheet = adapter.getSheet('DB_ROLES');
            if (!sheet) return;
            var values = sheet.getDataRange().getValues();
            var headers = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
            var idIdx = headers.indexOf('ROLE_ID');
            if (idIdx < 0) return;

            for (var r = 1; r < values.length; r++) {
                if (String(values[r][idIdx]).trim().toUpperCase() === cleanId) {
                    sheet.deleteRow(r + 1);
                    break;
                }
            }
        });

        delete KhodimSecurity.RBACGuard.rolePermissions[cleanId];
        KhodimAdapter.StructuredLogger.logAudit(tenantContext, 'DELETE_CUSTOM_ROLE', cleanId, { deleted: true });

        if (typeof KhodimSecurity !== 'undefined' && KhodimSecurity.RBACGuard && typeof KhodimSecurity.RBACGuard.invalidateRoleCache === 'function') {
            var tId = (tenantContext && tenantContext.tenantId) ? tenantContext.tenantId : 'default';
            KhodimSecurity.RBACGuard.invalidateRoleCache(tId, cleanId);
        }

        return {
            success: true,
            message: "Peran '" + cleanId + "' berhasil dihapus."
        };
    };

    /**
     * 5. TahfidzRepository (Manajemen Tahfidz, Mutaba'ah & Halaqah)
     * Mengelola tabel: DB_Tahfidz dan DB_Tahfidz_Halaqah
     */
    function TahfidzRepository() {
        BaseRepository.call(this, 'DB_Tahfidz', 'ID');
    }
    TahfidzRepository.prototype = Object.create(BaseRepository.prototype);
    TahfidzRepository.prototype.constructor = TahfidzRepository;

    TahfidzRepository.prototype.getTahfidzRecords = function (tenantContext, filterOptions) {
        var filter = filterOptions || {};
        var nisFilter = filter.nis ? String(filter.nis).trim() : '';
        var halaqahFilter = filter.halaqah ? String(filter.halaqah).trim().toLowerCase() : '';
        var search = filter.search ? String(filter.search).trim().toLowerCase() : '';

        return this.findAll(tenantContext, function (row) {
            if (nisFilter) {
                var rowNis = String(row['NIS'] || row['nis'] || '').trim();
                if (rowNis !== nisFilter) return false;
            }
            if (halaqahFilter) {
                var rowHalaqah = String(row['Halaqah'] || row['HALAQAH'] || row['Nama Halaqah'] || '').trim().toLowerCase();
                if (rowHalaqah !== halaqahFilter) return false;
            }
            if (search) {
                var nama = String(row['Nama Santri'] || row['Nama Lengkap'] || row['NAMA'] || '').toLowerCase();
                var surat = String(row['Surat'] || row['SURAT'] || '').toLowerCase();
                var juz = String(row['Juz'] || row['JUZ'] || '').toLowerCase();
                var match = (nama.indexOf(search) >= 0) || (surat.indexOf(search) >= 0) || (juz.indexOf(search) >= 0);
                if (!match) return false;
            }
            return true;
        });
    };

    TahfidzRepository.prototype.saveTahfidzRecord = function (tenantContext, recordData) {
        if (!recordData) throw new Error("VALIDATION_ERROR: Data tahfidz is required.");
        var id = recordData.ID_RECORD || recordData.ID || recordData.id || ('TF-' + Date.now() + '-' + Math.floor(Math.random() * 1000));
        var nis = String(recordData.NIS || recordData.nis || '').trim();
        var nama = recordData.NAMA_SANTRI || recordData['Nama Santri'] || recordData.namaSantri || recordData['Nama Lengkap'] || '';
        
        var record = {
            'ID_RECORD': id,
            'TANGGAL': recordData.TANGGAL || recordData.Tanggal || recordData.tanggal || new Date().toISOString().split('T')[0],
            'WAKTU_SESI': recordData.WAKTU_SESI || recordData.waktuSesi || recordData.sesi || 'Pagi (Subuh)',
            'NIS': nis,
            'NAMA_SANTRI': nama,
            'KELAS': recordData.KELAS || recordData.kelas || '',
            'HALAQAH': recordData.HALAQAH || recordData.Halaqah || recordData.halaqah || 'Halaqah Utama',
            'JUZ': recordData.JUZ || recordData.Juz || recordData.juz || '1',
            'SURAH': recordData.SURAH || recordData.Surat || recordData.surah || '',
            'AYAT_HALAMAN': recordData.AYAT_HALAMAN || recordData.ayatHalaman || recordData['Ayat/Halaman'] || '',
            'TIPE_SETORAN': recordData.TIPE_SETORAN || recordData['Jenis Setoran'] || recordData.tipeSetoran || 'Ziyadah',
            'STATUS_KELANCARAN': recordData.STATUS_KELANCARAN || recordData['Nilai/Kelancaran'] || recordData.statusKelancaran || 'Lancar (Mumtaz)',
            'NILAI_TAJWID': recordData.NILAI_TAJWID || recordData.nilaiTajwid || 'A',
            'MUHAFIZ': recordData.MUHAFIZ || recordData['Ustadz Pembimbing'] || recordData.muhafiz || '',
            'CATATAN': recordData.CATATAN || recordData.Catatan || recordData.catatan || ''
        };

        var existing = this.findById(tenantContext, id);
        if (existing) {
            return this.update(tenantContext, id, record);
        } else {
            return this.create(tenantContext, record);
        }
    };

    TahfidzRepository.prototype.deleteTahfidzRecord = function (tenantContext, id) {
        if (!id) throw new Error("VALIDATION_ERROR: ID record tahfidz is required.");
        return this.delete(tenantContext, id);
    };

    TahfidzRepository.prototype.getHalaqahList = function (tenantContext) {
        var adapter = this.getAdapter(tenantContext);
        return adapter.findAll('DB_Tahfidz_Halaqah');
    };

    TahfidzRepository.prototype.saveHalaqah = function (tenantContext, halaqahData) {
        if (!halaqahData || !halaqahData.namaHalaqah) {
            throw new Error("VALIDATION_ERROR: Nama halaqah is required.");
        }
        var adapter = this.getAdapter(tenantContext);
        var id = halaqahData.ID || halaqahData.id || ('HLQ-' + Date.now());
        var record = {
            'ID': id,
            'Nama Halaqah': halaqahData.namaHalaqah || halaqahData['Nama Halaqah'],
            'Ustadz Pembimbing': halaqahData.ustadz || halaqahData['Ustadz Pembimbing'] || '',
            'Kategori': halaqahData.kategori || halaqahData['Kategori'] || 'Tahfidz',
            'Kapasitas': halaqahData.kapasitas || halaqahData['Kapasitas'] || '15',
            'Keterangan': halaqahData.keterangan || halaqahData['Keterangan'] || ''
        };
        var existing = adapter.findById('DB_Tahfidz_Halaqah', 'ID', id);
        if (existing) {
            return adapter.update('DB_Tahfidz_Halaqah', 'ID', id, record);
        } else {
            return adapter.insert('DB_Tahfidz_Halaqah', record);
        }
    };

    /**
     * 6. PegawaiRepository (Manajemen Kepegawaian & Ustadz)
     * Mengelola tabel: DB_Pegawai
     */
    function PegawaiRepository() {
        BaseRepository.call(this, 'DB_Pegawai', 'NIP');
    }
    PegawaiRepository.prototype = Object.create(BaseRepository.prototype);
    PegawaiRepository.prototype.constructor = PegawaiRepository;

    PegawaiRepository.prototype.getPegawaiList = function (tenantContext, filterOptions) {
        var filter = filterOptions || {};
        var statusFilter = filter.status ? String(filter.status).trim().toLowerCase() : '';
        var search = filter.search ? String(filter.search).trim().toLowerCase() : '';
        var unitFilter = filter.unit ? String(filter.unit).trim().toLowerCase() : '';

        return this.findAll(tenantContext, function (row) {
            if (statusFilter && statusFilter !== 'semua') {
                var rowStatus = String(row['STATUS_AKTIF'] || row['Status'] || row['STATUS'] || 'Aktif').trim().toLowerCase();
                if (rowStatus !== statusFilter) return false;
            }
            if (unitFilter && unitFilter !== 'semua') {
                var rowUnit = String(row['UNIT_KERJA'] || row['Unit Kerja'] || row['UNIT'] || '').trim().toLowerCase();
                if (rowUnit.indexOf(unitFilter) === -1) return false;
            }
            if (search) {
                var nama = String(row['NAMA_LENGKAP'] || row['Nama Lengkap'] || row['NAMA'] || '').toLowerCase();
                var nip = String(row['NIP'] || row['nip'] || '').toLowerCase();
                var jabatan = String(row['JABATAN'] || row['Jabatan'] || '').toLowerCase();
                var unit = String(row['UNIT_KERJA'] || row['Unit Kerja'] || '').toLowerCase();
                var noHp = String(row['NO_HP_WA'] || row['No HP / WA'] || row['NO_HP'] || '').toLowerCase();
                var match = (nama.indexOf(search) >= 0) || (nip.indexOf(search) >= 0) || (jabatan.indexOf(search) >= 0) || (unit.indexOf(search) >= 0) || (noHp.indexOf(search) >= 0);
                if (!match) return false;
            }
            return true;
        });
    };

    PegawaiRepository.prototype.savePegawai = function (tenantContext, pegawaiData) {
        if (!pegawaiData || (!pegawaiData['NAMA_LENGKAP'] && !pegawaiData['Nama Lengkap'] && !pegawaiData.namaLengkap)) {
            throw new Error("VALIDATION_ERROR: Nama lengkap pegawai is required.");
        }
        var nip = String(pegawaiData.NIP || pegawaiData.nip || ('PEG-' + Date.now())).trim();
        var idPegawai = pegawaiData.ID_PEGAWAI || pegawaiData.id || ('PGW-' + Date.now().toString().slice(-4));

        // Upload foto profil pegawai jika dikirim fotoBase64
        var fotoUrl = pegawaiData.FOTO || pegawaiData['Foto'] || pegawaiData.foto || '';
        var rawBase64 = pegawaiData.fotoBase64 || pegawaiData['fotoBase64'] || '';
        if (rawBase64) {
            try {
                if (typeof uploadFotoToDriveInternal === 'function') {
                    var uploadRes = uploadFotoToDriveInternal(nip || idPegawai, rawBase64, tenantContext, 'pegawai');
                    if (uploadRes && uploadRes.success && uploadRes.url) {
                        fotoUrl = uploadRes.url;
                    }
                }
            } catch (eUploadPeg) {
                Logger.log("[WARN PegawaiRepository.savePegawai upload]: " + eUploadPeg.toString());
            }
        }

        var record = {
            'ID_PEGAWAI': idPegawai,
            'NIP': nip,
            'NAMA_LENGKAP': pegawaiData.NAMA_LENGKAP || pegawaiData['Nama Lengkap'] || pegawaiData.namaLengkap,
            'GELAR_DEPAN': pegawaiData.GELAR_DEPAN || pegawaiData['Gelar Depan'] || '',
            'GELAR_BELAKANG': pegawaiData.GELAR_BELAKANG || pegawaiData['Gelar Belakang'] || '',
            'JENIS_KELAMIN': pegawaiData.JENIS_KELAMIN || pegawaiData['Jenis Kelamin'] || pegawaiData.jenisKelamin || 'Laki-laki',
            'STATUS_KEPEGAWAIAN': pegawaiData.STATUS_KEPEGAWAIAN || pegawaiData['Status Kepegawaian'] || 'Pegawai Tetap',
            'JABATAN': pegawaiData.JABATAN || pegawaiData['Jabatan'] || pegawaiData.jabatan || 'Guru Pengajar',
            'UNIT_KERJA': pegawaiData.UNIT_KERJA || pegawaiData['Unit Kerja'] || pegawaiData.unitKerja || 'Kepengasuhan / Tarbiyah',
            'PENDIDIKAN_TERAKHIR': pegawaiData.PENDIDIKAN_TERAKHIR || pegawaiData['Pendidikan Terakhir'] || 'S1',
            'NO_HP_WA': pegawaiData.NO_HP_WA || pegawaiData['No HP / WA'] || pegawaiData.noWa || pegawaiData.noHp || '',
            'EMAIL': pegawaiData.EMAIL || pegawaiData['Email'] || pegawaiData.email || '',
            'STATUS_AKTIF': pegawaiData.STATUS_AKTIF || pegawaiData['Status'] || pegawaiData.status || 'Aktif',
            'TANGGAL_MASUK': pegawaiData.TANGGAL_MASUK || pegawaiData['Tanggal Masuk'] || pegawaiData.tanggalMasuk || Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Jakarta', 'yyyy-MM-dd'),
            'ESTIMASI_GAJI': pegawaiData.ESTIMASI_GAJI || pegawaiData['Estimasi Gaji'] || pegawaiData.estimasiGaji || 4500000,
            'KEHADIRAN_PCT': pegawaiData.KEHADIRAN_PCT || pegawaiData['Kehadiran'] || pegawaiData.kehadiranPct || 96,
            'ALAMAT': pegawaiData.ALAMAT || pegawaiData['Alamat'] || pegawaiData.alamat || '',
            'CATATAN': pegawaiData.CATATAN || pegawaiData['Catatan'] || pegawaiData.catatan || '',
            'FOTO': fotoUrl
        };

        var existing = this.findById(tenantContext, nip);
        if (existing) {
            return this.update(tenantContext, nip, record);
        } else {
            return this.create(tenantContext, record);
        }
    };

    PegawaiRepository.prototype.deletePegawai = function (tenantContext, nip) {
        if (!nip) throw new Error("VALIDATION_ERROR: NIP pegawai is required.");
        return this.delete(tenantContext, nip);
    };

    /**
     * 7. AbsensiRepository (Absensi Kegiatan & Pelanggaran Kedisiplinan)
     * Mengelola tabel: Absensi & Pelanggaran_Santri
     */
    function AbsensiRepository() {
        BaseRepository.call(this, 'Absensi', 'ID');
    }
    AbsensiRepository.prototype = Object.create(BaseRepository.prototype);
    AbsensiRepository.prototype.constructor = AbsensiRepository;

    AbsensiRepository.prototype.getAbsensiData = function (tenantContext, filterOptions) {
        var filter = filterOptions || {};
        var tanggal = filter.tanggal ? String(filter.tanggal).trim() : '';
        var sesi = filter.sesi ? String(filter.sesi).trim().toLowerCase() : '';

        return this.findAll(tenantContext, function (row) {
            if (tanggal) {
                var rowTgl = String(row['Tanggal'] || row['TANGGAL'] || '').trim();
                if (rowTgl.indexOf(tanggal) < 0) return false;
            }
            if (sesi) {
                var rowSesi = String(row['Sesi'] || row['Kegiatan'] || '').trim().toLowerCase();
                if (rowSesi !== sesi) return false;
            }
            return true;
        });
    };

    AbsensiRepository.prototype.saveBulkAbsensi = function (tenantContext, absensiList) {
        if (!absensiList || !Array.isArray(absensiList) || absensiList.length === 0) {
            throw new Error("VALIDATION_ERROR: Data absensi array is required.");
        }
        var mappedRows = absensiList.map(function (item) {
            return {
                'ID': item.ID || item.id || ('ABS-' + Date.now() + '-' + Math.floor(Math.random() * 10000)),
                'Tanggal': item.Tanggal || item.tanggal || new Date().toISOString().split('T')[0],
                'Sesi': item.Sesi || item.sesi || item.Kegiatan || 'Shalat Berjamaah',
                'NIS': item.NIS || item.nis || '',
                'Nama Santri': item['Nama Santri'] || item.namaSantri || '',
                'Status Kehadiran': item['Status Kehadiran'] || item.status || 'Hadir',
                'Keterangan': item.Keterangan || item.keterangan || '',
                'Petugas': item.Petugas || item.petugas || tenantContext.username || ''
            };
        });

        return this.batchInsert(tenantContext, mappedRows);
    };

    AbsensiRepository.prototype.getPelanggaranList = function (tenantContext, filterOptions) {
        var adapter = this.getAdapter(tenantContext);
        var filter = filterOptions || {};
        var nisFilter = filter.nis ? String(filter.nis).trim() : '';

        return adapter.findAll('Pelanggaran_Santri', function (row) {
            if (nisFilter) {
                var rowNis = String(row['NIS'] || row['nis'] || '').trim();
                if (rowNis !== nisFilter) return false;
            }
            return true;
        });
    };

    AbsensiRepository.prototype.savePelanggaran = function (tenantContext, pelanggaranData) {
        if (!pelanggaranData || !pelanggaranData.NIS) {
            throw new Error("VALIDATION_ERROR: NIS santri is required.");
        }
        var adapter = this.getAdapter(tenantContext);
        var id = pelanggaranData.ID || pelanggaranData.id || ('PLG-' + Date.now());
        var record = {
            'ID': id,
            'Tanggal': pelanggaranData.Tanggal || pelanggaranData.tanggal || new Date().toISOString().split('T')[0],
            'NIS': pelanggaranData.NIS || pelanggaranData.nis,
            'Nama Santri': pelanggaranData['Nama Santri'] || pelanggaranData.namaSantri || '',
            'Jenis Pelanggaran': pelanggaranData['Jenis Pelanggaran'] || pelanggaranData.jenisPelanggaran || 'Ringan',
            'Pasal / Aturan': pelanggaranData['Pasal / Aturan'] || pelanggaranData.pasal || '',
            'Poin': pelanggaranData.Poin || pelanggaranData.poin || '5',
            'Tindakan / Sanksi': pelanggaranData['Tindakan / Sanksi'] || pelanggaranData.sanksi || '',
            'Status': pelanggaranData.Status || pelanggaranData.status || 'Aktif',
            'Pencatat': pelanggaranData.Pencatat || pelanggaranData.pencatat || tenantContext.username || ''
        };

        var existing = adapter.findById('Pelanggaran_Santri', 'ID', id);
        if (existing) {
            return adapter.update('Pelanggaran_Santri', 'ID', id, record);
        } else {
            return adapter.insert('Pelanggaran_Santri', record);
        }
    };

    /**
     * 8. KeuanganRepository (Kas, Pemasukan/Pengeluaran & SPP Santri)
     * Mengelola tabel: DB_Transaksi_Kas & DB_Tagihan_Santri
     */
    function KeuanganRepository() {
        BaseRepository.call(this, 'DB_Transaksi_Kas', 'ID');
    }
    KeuanganRepository.prototype = Object.create(BaseRepository.prototype);
    KeuanganRepository.prototype.constructor = KeuanganRepository;

    KeuanganRepository.prototype.getTransaksiList = function (tenantContext, filterOptions) {
        var filter = filterOptions || {};
        var jenis = filter.jenis ? String(filter.jenis).trim().toLowerCase() : '';
        var search = filter.search ? String(filter.search).trim().toLowerCase() : '';

        return this.findAll(tenantContext, function (row) {
            if (jenis && jenis !== 'semua') {
                var rowJenis = String(row['Jenis'] || row['JENIS'] || '').trim().toLowerCase();
                if (rowJenis !== jenis) return false;
            }
            if (search) {
                var deskripsi = String(row['Deskripsi'] || row['Keterangan'] || '').toLowerCase();
                var kategori = String(row['Kategori'] || '').toLowerCase();
                var match = (deskripsi.indexOf(search) >= 0) || (kategori.indexOf(search) >= 0);
                if (!match) return false;
            }
            return true;
        });
    };

    KeuanganRepository.prototype.saveTransaksi = function (tenantContext, transaksiData) {
        if (!transaksiData || !transaksiData.nominal) {
            throw new Error("VALIDATION_ERROR: Nominal transaksi is required.");
        }
        var id = transaksiData.ID || transaksiData.id || ('TRX-' + Date.now());
        var record = {
            'ID': id,
            'Tanggal': transaksiData.Tanggal || transaksiData.tanggal || new Date().toISOString().split('T')[0],
            'Jenis': transaksiData.Jenis || transaksiData.jenis || 'Pemasukan',
            'Kategori': transaksiData.Kategori || transaksiData.kategori || 'Operasional',
            'Deskripsi': transaksiData.Deskripsi || transaksiData.deskripsi || transaksiData.keterangan || '',
            'Nominal': Number(transaksiData.Nominal || transaksiData.nominal || 0),
            'Metode Pembayaran': transaksiData['Metode Pembayaran'] || transaksiData.metode || 'Tunai',
            'Petugas': transaksiData.Petugas || transaksiData.petugas || tenantContext.username || ''
        };

        var existing = this.findById(tenantContext, id);
        if (existing) {
            return this.update(tenantContext, id, record);
        } else {
            return this.create(tenantContext, record);
        }
    };

    KeuanganRepository.prototype.getTagihanSantri = function (tenantContext, filterOptions) {
        var adapter = this.getAdapter(tenantContext);
        var filter = filterOptions || {};
        var nisFilter = filter.nis ? String(filter.nis).trim() : '';

        return adapter.findAll('DB_Tagihan_Santri', function (row) {
            if (nisFilter) {
                var rowNis = String(row['NIS'] || row['nis'] || '').trim();
                if (rowNis !== nisFilter) return false;
            }
            return true;
        });
    };

    KeuanganRepository.prototype.bayarTagihan = function (tenantContext, bayarData) {
        if (!bayarData || !bayarData.idTagihan) {
            throw new Error("VALIDATION_ERROR: idTagihan is required.");
        }
        var adapter = this.getAdapter(tenantContext);
        var id = String(bayarData.idTagihan).trim();
        var updateObj = {
            'Status': 'Lunas',
            'Tanggal Pembayaran': new Date().toISOString().split('T')[0],
            'Metode Pembayaran': bayarData.metode || 'Tunai',
            'Petugas Penerima': tenantContext.username || 'Kasir'
        };
        return adapter.update('DB_Tagihan_Santri', 'ID', id, updateObj);
    };

    /**
     * 9. PerizinanRepository (Izin Keluar/Pulang Santri & Poskestren)
     * Mengelola tabel: DB_Izin_Santri & DB_Kesehatan
     */
    function PerizinanRepository() {
        BaseRepository.call(this, 'DB_Izin_Santri', 'ID');
    }
    PerizinanRepository.prototype = Object.create(BaseRepository.prototype);
    PerizinanRepository.prototype.constructor = PerizinanRepository;

    PerizinanRepository.prototype.getIzinList = function (tenantContext, filterOptions) {
        var filter = filterOptions || {};
        var statusFilter = filter.status ? String(filter.status).trim().toLowerCase() : '';
        var nisFilter = filter.nis ? String(filter.nis).trim() : '';

        return this.findAll(tenantContext, function (row) {
            if (statusFilter && statusFilter !== 'semua') {
                var rowStatus = String(row['Status'] || row['STATUS'] || '').trim().toLowerCase();
                if (rowStatus !== statusFilter) return false;
            }
            if (nisFilter) {
                var rowNis = String(row['NIS'] || row['nis'] || '').trim();
                if (rowNis !== nisFilter) return false;
            }
            return true;
        });
    };

    PerizinanRepository.prototype.saveIzin = function (tenantContext, izinData) {
        if (!izinData || !izinData.NIS) {
            throw new Error("VALIDATION_ERROR: NIS santri is required.");
        }
        var id = izinData.ID || izinData.id || ('IZN-' + Date.now());
        var record = {
            'ID': id,
            'Tanggal Pengajuan': izinData['Tanggal Pengajuan'] || izinData.tanggal || new Date().toISOString().split('T')[0],
            'NIS': izinData.NIS || izinData.nis,
            'Nama Santri': izinData['Nama Santri'] || izinData.namaSantri || '',
            'Keperluan': izinData.Keperluan || izinData.keperluan || '',
            'Tanggal Keluar': izinData['Tanggal Keluar'] || izinData.tglKeluar || '',
            'Rencana Kembali': izinData['Rencana Kembali'] || izinData.tglKembali || '',
            'Status': izinData.Status || izinData.status || 'Menunggu Persetujuan',
            'Penjemput': izinData.Penjemput || izinData.penjemput || '',
            'Catatan': izinData.Catatan || izinData.catatan || ''
        };

        var existing = this.findById(tenantContext, id);
        if (existing) {
            return this.update(tenantContext, id, record);
        } else {
            return this.create(tenantContext, record);
        }
    };

    PerizinanRepository.prototype.updateStatusIzin = function (tenantContext, izinId, status, catatan, approver) {
        if (!izinId) throw new Error("VALIDATION_ERROR: izinId is required.");
        var updateObj = {
            'Status': status || 'Disetujui',
            'Disetujui Oleh': approver || tenantContext.username || 'Pengasuh',
            'Catatan Otorisasi': catatan || '',
            'Tanggal Otorisasi': new Date().toISOString().split('T')[0]
        };
        return this.update(tenantContext, izinId, updateObj);
    };

    PerizinanRepository.prototype.getKesehatanList = function (tenantContext, filterOptions) {
        var adapter = this.getAdapter(tenantContext);
        var filter = filterOptions || {};
        var nisFilter = filter.nis ? String(filter.nis).trim() : '';

        return adapter.findAll('DB_Kesehatan', function (row) {
            if (nisFilter) {
                var rowNis = String(row['NIS'] || row['nis'] || '').trim();
                if (rowNis !== nisFilter) return false;
            }
            return true;
        });
    };

    PerizinanRepository.prototype.saveKesehatan = function (tenantContext, data) {
        if (!data || !data.NIS) throw new Error("VALIDATION_ERROR: NIS is required.");
        var adapter = this.getAdapter(tenantContext);
        var id = data.ID || data.id || ('MED-' + Date.now());
        var record = {
            'ID': id,
            'Tanggal': data.Tanggal || data.tanggal || new Date().toISOString().split('T')[0],
            'NIS': data.NIS || data.nis,
            'Nama Santri': data['Nama Santri'] || data.namaSantri || '',
            'Keluhan': data.Keluhan || data.keluhan || '',
            'Diagnosa': data.Diagnosa || data.diagnosa || '',
            'Tindakan / Obat': data['Tindakan / Obat'] || data.tindakan || '',
            'Status': data.Status || data.status || 'Rawat Jalan',
            'Petugas': data.Petugas || data.petugas || tenantContext.username || ''
        };
        var existing = adapter.findById('DB_Kesehatan', 'ID', id);
        if (existing) {
            return adapter.update('DB_Kesehatan', 'ID', id, record);
        } else {
            return adapter.insert('DB_Kesehatan', record);
        }
    };

    return {
        BaseRepository: BaseRepository,
        SantriRepository: SantriRepository,
        UserRepository: UserRepository,
        RoleRepository: RoleRepository,
        TahfidzRepository: TahfidzRepository,
        PegawaiRepository: PegawaiRepository,
        AbsensiRepository: AbsensiRepository,
        KeuanganRepository: KeuanganRepository,
        PerizinanRepository: PerizinanRepository
    };
})();
