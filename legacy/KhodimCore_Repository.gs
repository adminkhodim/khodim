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

        // Sanitasi default values
        var record = {
            'NIS': nis,
            'Nama Lengkap': String(santriDto['Nama Lengkap']).trim(),
            'Jenis(L/P)': santriDto['Jenis(L/P)'] || santriDto['Jenis Kelamin'] || 'L',
            'Foto Profil': santriDto['Foto Profil'] || santriDto.fotoUrl || santriDto.foto || '',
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

        return this.update(tenantContext, nis, santriDto);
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
                roleId: 'SUPERADMIN',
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
        } catch (e) {}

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

        return {
            success: true,
            message: "Peran '" + cleanId + "' berhasil dihapus."
        };
    };

    return {
        BaseRepository: BaseRepository,
        SantriRepository: SantriRepository,
        UserRepository: UserRepository,
        RoleRepository: RoleRepository
    };
})();
