/**
 * KHODIM.id - Multi-Tenant Security & Authentication Engine
 * File: KhodimCore_Security.gs
 * Version: 1.3.0
 * 
 * Bertanggung jawab atas:
 * 1. SessionTokenService: Pembuatan & verifikasi KHODIM Signed Session Token via HMAC-SHA256 MAC.
 * 2. AuthFreshnessGuard: Read-only server-side authorization state lookup ke DB_USERS tenant.
 * 3. RBACGuard: Role-Based Access Control validator.
 */

var KhodimSecurity = (function () {
    'use strict';

    /**
     * 1. SessionTokenService
     * Menggunakan Symmetric Message Authentication Code (MAC) via HMAC-SHA256.
     */
    var SessionTokenService = {
        /**
         * Mengambil kunci rahasia server dari ScriptProperties
         * Otomatis menginisialisasi jika belum diset.
         */
        getSecretKey: function () {
            var props = PropertiesService.getScriptProperties();
            if (!props) {
                throw new Error("SECURITY_INITIALIZATION_ERROR: ScriptProperties is unavailable (FAIL-CLOSED).");
            }
            var key = props.getProperty('KHODIM_HMAC_SECRET_KEY');
            if (!key) {
                // Generate securely formatted 256-bit random key
                key = Utilities.getUuid() + '-' + Utilities.getUuid() + '-' + Utilities.getUuid();
                props.setProperty('KHODIM_HMAC_SECRET_KEY', key);
            }
            if (!key) {
                throw new Error("SECURITY_INITIALIZATION_ERROR: Server secret key is unavailable (FAIL-CLOSED).");
            }
            return key;
        },

        /**
         * Mengubah objek/string menjadi Base64URL string
         */
        base64UrlEncode: function (input) {
            var str = (typeof input === 'object') ? JSON.stringify(input) : String(input);
            var encoded = Utilities.base64EncodeWebSafe(str);
            return encoded.replace(/=+$/, '');
        },

        /**
         * Mengubah Base64URL string kembali ke objek JSON
         */
        base64UrlDecode: function (str) {
            try {
                var padded = str;
                while (padded.length % 4 !== 0) {
                    padded += '=';
                }
                var decodedBytes = Utilities.base64DecodeWebSafe(padded);
                var decodedStr = Utilities.newBlob(decodedBytes).getDataAsString();
                return JSON.parse(decodedStr);
            } catch (e) {
                return null;
            }
        },

        /**
         * Membuat KHODIM Signed Session Token
         * @param {Object} userObj { id, username, role, ... }
         * @param {string} tenantId ID Tenant yang sah
         * @param {number} expiresInSeconds Masa berlaku token (default 24 jam)
         * @returns {string} Compact Token: Header.Payload.MAC
         */
        createSessionToken: function (userObj, tenantId, expiresInSeconds) {
            if (!userObj || !tenantId) {
                throw new Error("Cannot create session token without user and tenant ID.");
            }

            var ttl = expiresInSeconds || (24 * 60 * 60); // 24 jam
            var nowSec = Math.floor(new Date().getTime() / 1000);

            var header = {
                alg: "HS256",
                typ: "KHODIM_SESSION"
            };

            var payload = {
                sub: String(userObj.id || userObj.userId || userObj.username),
                tenant_id: String(tenantId).trim().toLowerCase(),
                username: String(userObj.username || ''),
                role: String(userObj.role || 'GUEST').toUpperCase(),
                iat: nowSec,
                exp: nowSec + ttl
            };

            var headerB64 = this.base64UrlEncode(header);
            var payloadB64 = this.base64UrlEncode(payload);
            var unsignedData = headerB64 + "." + payloadB64;

            var secretKey = this.getSecretKey();
            var macBytes = Utilities.computeHmacSha256Signature(unsignedData, secretKey);
            var macB64 = Utilities.base64EncodeWebSafe(macBytes).replace(/=+$/, '');

            return unsignedData + "." + macB64;
        },

        /**
         * Memverifikasi Message Authentication Code (MAC) dan masa berlaku token
         * @param {string} tokenString
         * @returns {Object|null} Payload terverifikasi atau null jika tidak sah/rusak/expired
         */
        verifyAndDecodeMAC: function (tokenString) {
            if (!tokenString || typeof tokenString !== 'string') {
                return null;
            }

            var parts = tokenString.split('.');
            if (parts.length !== 3) {
                return null;
            }

            var headerB64 = parts[0];
            var payloadB64 = parts[1];
            var receivedMacB64 = parts[2];
            var unsignedData = headerB64 + "." + payloadB64;

            // 1. Verifikasi MAC secara kriptografis
            var secretKey = this.getSecretKey();
            var expectedMacBytes = Utilities.computeHmacSha256Signature(unsignedData, secretKey);
            var expectedMacB64 = Utilities.base64EncodeWebSafe(expectedMacBytes).replace(/=+$/, '');

            if (receivedMacB64 !== expectedMacB64) {
                // MAC Invalid / Tampered
                return null;
            }

            // 2. Decode payload
            var payload = this.base64UrlDecode(payloadB64);
            if (!payload || !payload.tenant_id || !payload.exp) {
                return null;
            }

            // 3. Verifikasi Expiration Time
            var nowSec = Math.floor(new Date().getTime() / 1000);
            if (payload.exp < nowSec) {
                // Token Expired
                return null;
            }

            return {
                userId: payload.sub,
                tenantId: payload.tenant_id,
                username: payload.username,
                role: payload.role,
                issuedAt: payload.iat,
                expiresAt: payload.exp
            };
        },

        /**
         * Memperbarui token sesi pengguna aktif (Session Auto-Renewal)
         */
        renewSessionToken: function (currentToken) {
            var decoded = SessionTokenService.verifyAndDecodeMAC(currentToken);
            if (!decoded) {
                throw new Error("TOKEN_RENEWAL_ERROR: Session token is invalid or expired.");
            }
            var freshToken = SessionTokenService.createSessionToken({
                id: decoded.userId,
                username: decoded.username,
                role: decoded.role
            }, decoded.tenantId);

            return {
                success: true,
                sessionToken: freshToken,
                tenantId: decoded.tenantId,
                expiresIn: 604800
            };
        }
    };

    /**
     * 2. AuthFreshnessGuard
     * Melakukan read-only authorization state lookup ke DB_USERS tenant
     * guna memastikan status keaktifan user dan kesegaran hak akses (Authorization Freshness).
     */
    var AuthFreshnessGuard = {
        /**
         * Memverifikasi status keaktifan user pada database tenant
         * @param {Object} tenantContext
         * @param {string} userId
         * @param {string} claimedRole
         * @returns {Object} Fresh user authorization state
         */
        verifyUserFreshness: function (tenantContext, userId, claimedRole) {
            if (!tenantContext || !tenantContext.spreadsheetId) {
                var errCtx = new Error("AUTH_FRESHNESS_ERROR: Invalid tenant context.");
                errCtx.statusCode = 401;
                throw errCtx;
            }

            // Superadmin root bypass for MASTER_USERS platform administrators
            var normClaimedRole = String(claimedRole || '').trim().toUpperCase().replace(/[\s\-_]+/g, '');
            if (normClaimedRole === 'PLATFORMSUPERADMIN' || normClaimedRole === 'SUPPORTADMIN' || String(userId).indexOf('ROOT') >= 0 || userId === 'superadmin@khodim.com' || userId === 'tech@khodim.com') {
                return {
                    userId: userId,
                    username: 'Platform Super Admin',
                    role: claimedRole || 'PLATFORM_SUPERADMIN',
                    status: 'ACTIVE',
                    isFresh: true
                };
            }

            // Cek Cache Server (TTL 5 Menit) untuk mengeliminasi pemanggilan SpreadsheetApp pada setiap API call
            var cacheKey = 'khodim:auth_fresh:' + String(tenantContext.tenantId || '').trim().toLowerCase() + ':' + String(userId || '').trim().toLowerCase();
            try {
                var cachedFreshness = CacheService.getScriptCache().get(cacheKey);
                if (cachedFreshness) {
                    var parsedFreshness = JSON.parse(cachedFreshness);
                    if (parsedFreshness && parsedFreshness.status === 'ACTIVE') {
                        return parsedFreshness;
                    }
                }
            } catch (eC) {}

            try {
                // Read-Only Authorization Lookup ke DB_USERS tenant
                var ss = SpreadsheetApp.openById(tenantContext.spreadsheetId);
                var userSheet = ss.getSheetByName('DB_USERS');
                
                if (!userSheet) {
                    var errNoSheet = new Error("AUTH_FORBIDDEN: Table 'DB_USERS' not found in tenant database (FAIL-CLOSED).");
                    errNoSheet.statusCode = 403;
                    throw errNoSheet;
                }

                var data = userSheet.getDataRange().getValues();
                if (data.length <= 1) {
                    var errEmpty = new Error("AUTH_FORBIDDEN: User authorization database is empty (FAIL-CLOSED).");
                    errEmpty.statusCode = 403;
                    throw errEmpty;
                }

                var headers = data[0].map(function (h) { return String(h).trim().toUpperCase(); });
                var idCol = headers.indexOf('USER_ID');
                if (idCol < 0) idCol = headers.indexOf('ID');
                var namaCol = headers.indexOf('NAMA_LENGKAP');
                if (namaCol < 0) namaCol = headers.indexOf('NAMA_PENGGUNA');
                if (namaCol < 0) namaCol = headers.indexOf('NAMA');
                var userCol = headers.indexOf('USERNAME');
                if (userCol < 0) userCol = namaCol;
                var emailCol = headers.indexOf('EMAIL');
                var statusCol = headers.indexOf('STATUS');
                if (statusCol < 0) statusCol = headers.indexOf('STATUS_AKUN');
                var roleCol = headers.indexOf('ROLE');
                var jabatanCol = headers.indexOf('JABATAN');

                var matchedRow = null;
                for (var i = 1; i < data.length; i++) {
                    var row = data[i];
                    var rowId = idCol >= 0 ? String(row[idCol]) : '';
                    var rowUsername = userCol >= 0 ? String(row[userCol]) : '';
                    var rowEmail = emailCol >= 0 ? String(row[emailCol]) : '';

                    if ((rowId && rowId === String(userId)) || 
                        (rowUsername && rowUsername.toLowerCase() === String(userId).toLowerCase()) ||
                        (rowEmail && rowEmail.toLowerCase() === String(userId).toLowerCase())) {
                        matchedRow = row;
                        break;
                    }
                }

                if (!matchedRow) {
                    var errNotFound = new Error("AUTH_FORBIDDEN: User account not found in tenant database (FAIL-CLOSED).");
                    errNotFound.statusCode = 403;
                    throw errNotFound;
                }

                var status = statusCol >= 0 ? String(matchedRow[statusCol] || '').trim().toUpperCase() : 'ACTIVE';
                var freshRole = roleCol >= 0 ? String(matchedRow[roleCol]).trim().toUpperCase() : claimedRole;

                if (status === 'NONAKTIF' || status === 'DISABLED' || status === 'SUSPENDED' || status === 'INACTIVE' || status === 'BLOCKED') {
                    var errDisabled = new Error("AUTH_FORBIDDEN: User account has been deactivated (ACCOUNT_DISABLED).");
                    errDisabled.statusCode = 403;
                    throw errDisabled;
                }

                var namaLengkap = namaCol >= 0 ? String(matchedRow[namaCol] || '').trim() : '';
                var rowJabatan = jabatanCol >= 0 ? String(matchedRow[jabatanCol] || '').trim() : '';
                var rowEmail = emailCol >= 0 ? String(matchedRow[emailCol] || '').trim() : '';
                
                // Ekstraksi NIS Santri jika role atau ID adalah Wali Santri
                var nisSantri = '';
                var rawId = idCol >= 0 ? String(matchedRow[idCol] || '') : String(userId);
                if (rawId.indexOf('USR-WALI-') === 0) {
                    nisSantri = rawId.replace('USR-WALI-', '').trim();
                } else if (rowEmail.indexOf('wali.') === 0) {
                    var eParts = rowEmail.split('@')[0].split('.');
                    if (eParts.length > 1) nisSantri = eParts[1].replace(/[^0-9]/g, '').trim();
                }

                var freshResult = {
                    userId: userId,
                    username: namaLengkap || (userCol >= 0 ? matchedRow[userCol] : userId) || userId,
                    namaLengkap: namaLengkap || userId,
                    email: rowEmail,
                    jabatan: rowJabatan,
                    nisSantri: nisSantri,
                    role: freshRole || claimedRole,
                    status: 'ACTIVE',
                    isFresh: true
                };

                try {
                    CacheService.getScriptCache().put(cacheKey, JSON.stringify(freshResult), 300); // 5 menit
                } catch (eSaveFresh) {}

                return freshResult;
            } catch (err) {
                if (err.statusCode || (err.message && err.message.indexOf("AUTH_FORBIDDEN") >= 0)) {
                    throw err;
                }
                var errIo = new Error("AUTH_FORBIDDEN: Authorization state verification failed (FAIL-CLOSED): " + err.message);
                errIo.statusCode = 403;
                throw errIo;
            }
        }
    };

    /**
     * 3. RBACGuard
     * Memeriksa apakah role pengguna memiliki izin menjalankan target aksi.
     */
    var RBACGuard = {
        // Matriks izin per role
        rolePermissions: {
            'SUPERADMIN': ['*'],
            'SUPER_ADMIN': ['*'],
            'ADMIN_PESANTREN': ['*'],
            'ADMIN_KESANTRIAN': [
                'checkUserSession', 'verifyLogin', 'renewSession', 'getDashboardData',
                // Data Santri
                'getSantriList', 'getDataSantri', 'addSantri', 'addDataSantri', 'updateSantri', 'updateDataSantri', 
                'deleteSantri', 'deleteDataSantri', 'importSantriBulk', 'getSantriDetail', 'uploadFotoSantriDirect', 'fixTenantSpreadsheetSantri', 'setupDataSantriSheet',
                // Users & Roles (Tenant-Level Only)
                'getUsersList', 'getUserList', 'saveUser', 'addUser', 'updateUser', 'deleteUser',
                'getRolesList', 'saveRolePermissions', 'saveRole', 'deleteRole',
                // PSB
                'getPSBFullData', 'getGelombangData', 'getPendaftarData', 'getPSBStats', 'savePendaftar', 'saveGelombang', 'updateStatusPendaftar', 'deletePendaftar', 'saveHasilUjianPSB', 'migrateToDataSantri', 'importPSBBulk',
                // Kamar & Asrama
                'getKamarStats', 'getDataGedung', 'getDataKamar', 'getSantriTanpaKamar', 'addGedung', 'updateGedung', 'deleteGedung', 'addKamar', 'updateKamar', 'deleteKamar', 'assignSantriToRoom', 'unassignSantri',
                // Mutasi & Kenaikan
                'getMutasiData', 'prosesMutasiIndividual', 'submitMutasiIndividual', 'prosesKenaikanKelasMassal', 'batalkanMutasi',
                // Jadwal Kegiatan
                'getJadwalData', 'addJadwal', 'simpanJadwalKegiatan', 'updateJadwal', 'deleteJadwal', 'hapusJadwalKegiatan', 'importJadwalBulk',
                // Absensi
                'getAbsensiData', 'saveBulkAbsensi', 'deleteAbsensi',
                // Kesehatan
                'getKesehatanStats', 'getKesehatanData', 'savePemeriksaanKesehatan', 'updateTindakanKesehatan', 'deletePemeriksaanKesehatan',
                // Izin Keluar / Perpulangan
                'getIzinKeluarStats', 'getIzinKeluarData', 'getIzinSantriList', 'saveIzinKeluar', 'submitIzinSantri', 'approveIzinPengurus', 'approveIzinPengasuh', 'approveIzinSantri', 'rejectIzin', 'rejectIzinSantri', 'checkoutIzin', 'checkinIzin', 'deleteIzinKeluar',
                // Pelanggaran / Kedisiplinan
                'getPelanggaranStats', 'getPelanggaranData', 'getPelanggaranSantri', 'getSantriPoinSummary', 'savePelanggaran', 'savePelanggaranSantri', 'updateStatusPelanggaran', 'deletePelanggaran',
                // UUD & Tata Tertib
                'getUUDPesantrenFull', 'getMasterPeraturanData', 'saveMasterPeraturan', 'deleteMasterPeraturan', 'getMasterAbsensiData', 'saveMasterAbsensi', 'deleteMasterAbsensi', 'importUUDBulk',
                // Kepegawaian
                'getPegawaiData', 'getPegawaiFullData', 'savePegawai', 'addPegawai', 'updatePegawai', 'deletePegawai', 'importPegawaiBulk', 'uploadFotoPegawaiDirect',
                // Alumni
                'getAlumniData', 'addAlumni', 'simpanAlumni', 'updateAlumni', 'deleteAlumni', 'syncAlumniFromDataSantri',
                // Keuangan & Kas
                'getKeuanganData', 'getTransaksiList', 'getTransaksiKeuangan', 'saveTransaksiKeuangan', 'saveTransaksi', 'addTransaksi', 'getTagihanList', 'getTagihanSantri', 'bayarTagihanSantri', 'bayarTagihan',
                // Settings & Profil Lembaga
                'getPengaturan', 'savePengaturan', 'uploadLogoPesantren',
                // Tahfidz & Halaqah
                'getTahfidzFullData', 'getTahfidzData', 'getTahfidzRecords', 'getTahfidzFullSettings', 'getTahfidzSettings', 'saveTahfidzSettings', 'getHalaqahList', 'saveHalaqah', 'assignSantriToHalaqah', 'setSantriTahfidzTarget', 'getSantriTahfidzTargets', 'addTahfidzRecord', 'saveTahfidzRecord', 'deleteTahfidzRecord', 'getTahfidzSesiList', 'saveTahfidzSesi', 'addOrUpdateTahfidzSesi', 'deleteTahfidzSesi',
                // Sorogan Al-Qur'an
                'getSoroganFullData', 'getSoroganData', 'getSoroganRecords', 'getSoroganFullSettings', 'getSoroganSettings', 'saveSoroganSettings', 'saveSoroganKelompok', 'saveSoroganSesi', 'deleteSoroganSesi', 'getSantriSoroganTargets', 'getSoroganTargets', 'setSantriSoroganTarget', 'addSoroganRecord', 'saveSoroganRecord', 'deleteSoroganRecord',
                // TPQ (Taman Pendidikan Al-Qur'an)
                'getTpqFullData', 'getTpqData', 'getTpqRecords', 'saveTpqSettings', 'saveTpqKelompok', 'saveTpqRecord', 'saveTpqPlotting', 'deleteTpqRecord',
                // Madrasah Diniyah
                'getDiniyahFullData', 'getDiniyahJadwal', 'saveDiniyahJadwal', 'deleteDiniyahJadwal', 'getDiniyahPresensi', 'saveDiniyahPresensi', 'deleteDiniyahPresensi', 'getDiniyahNilai', 'saveDiniyahNilai', 'deleteDiniyahNilai', 'getDiniyahFullSettings', 'saveDiniyahSettings', 'saveDiniyahPlotting', 'saveDiniyahKelas', 'deleteDiniyahKelas', 'saveDiniyahMapel', 'deleteDiniyahMapel'
            ],
            'USTADZ': [
                'checkUserSession', 'verifyLogin', 'renewSession', 'getDashboardData',
                'getSantriList', 'getDataSantri', 'getSantriDetail',
                'getTahfidzFullData', 'getTahfidzData', 'getTahfidzRecords', 'getTahfidzFullSettings', 'getTahfidzSettings', 'saveTahfidzSettings', 'getHalaqahList', 'saveHalaqah', 'assignSantriToHalaqah', 'setSantriTahfidzTarget', 'getSantriTahfidzTargets', 'addTahfidzRecord', 'saveTahfidzRecord', 'deleteTahfidzRecord', 'getTahfidzSesiList', 'saveTahfidzSesi', 'addOrUpdateTahfidzSesi', 'deleteTahfidzSesi',
                'getSoroganFullData', 'getSoroganData', 'getSoroganRecords', 'getSoroganFullSettings', 'getSoroganSettings', 'saveSoroganSettings', 'saveSoroganKelompok', 'saveSoroganSesi', 'deleteSoroganSesi', 'getSantriSoroganTargets', 'getSoroganTargets', 'setSantriSoroganTarget', 'addSoroganRecord', 'saveSoroganRecord', 'deleteSoroganRecord',
                // TPQ (Taman Pendidikan Al-Qur'an)
                'getTpqFullData', 'getTpqData', 'getTpqRecords', 'saveTpqSettings', 'saveTpqKelompok', 'saveTpqRecord', 'saveTpqPlotting', 'deleteTpqRecord',
                'getDiniyahFullData', 'getDiniyahJadwal', 'saveDiniyahJadwal', 'deleteDiniyahJadwal', 'getDiniyahPresensi', 'saveDiniyahPresensi', 'getDiniyahNilai', 'saveDiniyahNilai', 'getDiniyahFullSettings', 'saveDiniyahPlotting',
                'getAbsensiData', 'saveBulkAbsensi', 'getJadwalData', 'getPelanggaranData', 'getPelanggaranSantri', 'getPelanggaranList', 'savePelanggaran', 'savePelanggaranSantri', 'getIzinKeluarData', 'getIzinSantriList'
            ],
            'ADMIN_KEUANGAN': [
                'checkUserSession', 'verifyLogin', 'renewSession', 'getDashboardData',
                'getSantriList', 'getDataSantri', 'getSantriDetail',
                'getKeuanganData', 'getTransaksiList', 'getTransaksiKeuangan', 'saveTransaksiKeuangan', 'saveTransaksi', 'addTransaksi', 'getTagihanList', 'getTagihanSantri', 'bayarTagihanSantri', 'bayarTagihan'
            ],
            'PIMPINAN': [
                'checkUserSession', 'verifyLogin', 'renewSession', 'getDashboardData',
                'getSantriList', 'getDataSantri', 'getSantriDetail',
                'getPengaturan', 'savePengaturan', 'uploadLogoPesantren',
                'getTahfidzFullData', 'getTahfidzData', 'getTahfidzRecords', 'getTahfidzFullSettings', 'getTahfidzSettings', 'getSantriTahfidzTargets', 'getHalaqahList', 'getTahfidzSesiList',
                'getSoroganFullData', 'getSoroganData', 'getSoroganRecords', 'getSoroganFullSettings', 'getSoroganSettings', 'getSantriSoroganTargets', 'getSoroganTargets',
                'getDiniyahFullData', 'getDiniyahJadwal', 'getDiniyahPresensi', 'getDiniyahNilai', 'getDiniyahFullSettings',
                'getAbsensiData', 'getIzinKeluarData', 'getIzinKeluarStats', 'getIzinSantriList', 'approveIzinPengasuh', 'approveIzinPengurus', 'approveIzinSantri', 'rejectIzin', 'rejectIzinSantri',
                'getPelanggaranData', 'getPelanggaranStats', 'getPelanggaranSantri', 'getPelanggaranList',
                'getKeuanganData', 'getTransaksiList', 'getTransaksiKeuangan', 'getTagihanList', 'getTagihanSantri',
                'getPegawaiData', 'getPegawaiFullData', 'getPegawaiList',
                'getRolesList', 'getLaporanKesantrianData', 'getMutasiData', 'getPSBStats', 'getPSBFullData', 'getKamarStats', 'getAlumniData', 'getUUDPesantrenFull'
            ],
            'WALI_SANTRI': [
                'checkUserSession', 'verifyLogin', 'renewSession', 'getDashboardData',
                'getSantriList', 'getDataSantri', 'getSantriDetail',
                'getTahfidzFullData', 'getTahfidzData', 'getTahfidzRecords', 'getTahfidzFullSettings', 'getTahfidzSettings', 'getSantriTahfidzTargets',
                'getSoroganFullData', 'getSoroganData', 'getSoroganRecords', 'getSantriSoroganTargets', 'getSoroganTargets',
                'getDiniyahFullData', 'getDiniyahJadwal', 'getDiniyahPresensi', 'getDiniyahNilai',
                'getAbsensiData', 'submitIzinSantri', 'getIzinKeluarData', 'getIzinSantriList', 'getTagihanSantri', 'getTransaksiList', 'getKeuanganData',
                'getPelanggaranSantri', 'getPelanggaranData', 'getJadwalData', 'getPegawaiData', 'getPegawaiList', 'getPublicNotif', 'getPengumumanData'
            ]
        },

        /**
         * Menginvalidasi cache perizinan role tertentu atau seluruh tenant
         * @param {string} tenantId
         * @param {string} [roleId]
         */
        invalidateRoleCache: function (tenantId, roleId) {
            try {
                var cache = CacheService.getScriptCache();
                var cleanTenant = String(tenantId || 'default').trim().toLowerCase();
                if (roleId) {
                    var cleanRole = String(roleId).trim().toUpperCase();
                    cache.remove('khodim:rbac:' + cleanTenant + ':' + cleanRole);
                }
                cache.remove('khodim:rbac:all:' + cleanTenant);
            } catch (e) {}
        },

        /**
         * Validasi hak akses role dengan dukungan dynamic sheet DB_ROLES & Cache
         * @param {string} role
         * @param {string} action
         * @param {Object} [tenantContext]
         * @returns {boolean}
         */
        checkPermission: function (role, action, tenantContext) {
            if (!role || !action) return false;
            var upperRole = String(role).trim().toUpperCase();
            var normRole = upperRole.replace(/[\s\-_]+/g, '');

            // Superadmin memiliki akses ke semua action
            if (normRole === 'SUPERADMIN' || upperRole === 'SUPERADMIN' || upperRole === 'SUPER_ADMIN' || normRole === 'PLATFORMSUPERADMIN' || upperRole === 'PLATFORM_SUPERADMIN') return true;

            var allowedActions = null;
            var tenantId = (tenantContext && tenantContext.tenantId) ? String(tenantContext.tenantId).trim().toLowerCase() : 'default';

            // 1. Cek Cache Server (ScriptCache) untuk role tenant
            var cacheKey = 'khodim:rbac:' + tenantId + ':' + upperRole;
            try {
                var cachedPerms = CacheService.getScriptCache().get(cacheKey);
                if (cachedPerms) {
                    var parsed = JSON.parse(cachedPerms);
                    if (Array.isArray(parsed)) {
                        allowedActions = parsed;
                    }
                }
            } catch (eCache) {}

            // 2. Jika tidak ada di cache dan ada tenantContext spreadsheet, ambil dari DB_ROLES sheet
            if (!allowedActions && tenantContext && tenantContext.spreadsheetId) {
                try {
                    var ss = SpreadsheetApp.openById(tenantContext.spreadsheetId);
                    if (ss) {
                        var roleSheet = ss.getSheetByName('DB_ROLES');
                        if (roleSheet && roleSheet.getLastRow() > 1) {
                            var rData = roleSheet.getDataRange().getValues();
                            var headers = rData[0].map(function (h) { return String(h).trim().toUpperCase(); });
                            var idIdx = headers.indexOf('ROLE_ID');
                            var permIdx = headers.indexOf('PERMISSIONS_JSON');

                            if (idIdx >= 0 && permIdx >= 0) {
                                for (var r = 1; r < rData.length; r++) {
                                    var rowRoleId = String(rData[r][idIdx] || '').trim().toUpperCase();
                                    if (rowRoleId === upperRole || rowRoleId.replace(/[\s\-_]+/g, '') === normRole) {
                                        var rawJson = rData[r][permIdx];
                                        if (rawJson) {
                                            try {
                                                allowedActions = JSON.parse(rawJson);
                                            } catch (eParse) {
                                                allowedActions = String(rawJson).split(',').map(function (s) { return s.trim(); });
                                            }
                                        }
                                        break;
                                    }
                                }
                            }
                        }
                    }

                    // Simpan ke Cache jika ditemukan dari sheet
                    if (allowedActions && Array.isArray(allowedActions)) {
                        try {
                            CacheService.getScriptCache().put(cacheKey, JSON.stringify(allowedActions), 600); // 10 menit
                        } catch (eSaveC) {}
                    }
                } catch (eSheet) {
                    Logger.log("[checkPermission sheet lookup error]: " + eSheet);
                }
            }

            // 3. Fallback ke memori statis bawaan jika belum ada di sheet
            if (!allowedActions) {
                allowedActions = this.rolePermissions[upperRole] || this.rolePermissions[normRole];
                if (!allowedActions) {
                    for (var key in this.rolePermissions) {
                        if (key.replace(/[\s\-_]+/g, '') === normRole) {
                            allowedActions = this.rolePermissions[key];
                            break;
                        }
                    }
                }
            }

            if (!allowedActions) return false;

            if (allowedActions.indexOf('*') >= 0 || allowedActions.indexOf(action) >= 0) {
                return true;
            }

            return false;
        }
    };

    return {
        SessionTokenService: SessionTokenService,
        AuthFreshnessGuard: AuthFreshnessGuard,
        RBACGuard: RBACGuard
    };
})();
