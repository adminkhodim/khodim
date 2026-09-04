/**
 * KHODIM.id - Multi-Tenant Resolution & Master Registry Engine
 * File: KhodimCore_Tenant.gs
 * Version: 1.3.0
 * 
 * Bertanggung jawab atas:
 * 1. MasterTenantsConfig: Pengelolaan skema dan metadata sheet MASTER_TENANTS.
 * 2. TenantContext: Objek immutable penyimpan konteks eksekusi tenant per request.
 * 3. TenantResolver: Zero-trust resolver yang mengekstrak tenant murni dari session token.
 * 4. ITenantProvisioner: Deklarasi interface kontrak onboarding tenant untuk Fase 5.
 */

var KhodimTenant = (function () {
    'use strict';

    /**
     * Objek Immutable TenantContext
     */
    function TenantContext(params) {
        if (!params || !params.tenantId || !params.spreadsheetId) {
            throw new Error("TENANT_CONTEXT_ERROR: tenantId and spreadsheetId are required.");
        }

        this.tenantId = String(params.tenantId).trim().toLowerCase();
        this.tenantName = String(params.tenantName || params.namaLembaga || this.tenantId);
        this.spreadsheetId = String(params.spreadsheetId).trim();
        this.driveFolderId = String(params.driveFolderId || '');
        this.userId = String(params.userId || '');
        this.username = String(params.username || '');
        this.role = String(params.role || 'GUEST').toUpperCase();
        this.plan = String(params.plan || 'PRO').toUpperCase();
        this.status = String(params.status || 'ACTIVE').toUpperCase();
        this.timestamp = new Date().toISOString();

        // Jadikan immutable (read-only)
        if (Object.freeze) {
            Object.freeze(this);
        }
    }

    /**
     * MasterTenantsConfig
     * Mengelola tabel master seluruh tenant di Google Spreadsheet Master Registry.
     */
    var MasterTenantsConfig = {
        SHEET_NAME: 'MASTER_TENANTS',

        HEADERS: [
            'TENANT_ID',
            'NAMA_LEMBAGA',
            'SPREADSHEET_ID',
            'DRIVE_FOLDER_ID',
            'DOMAIN_CUSTOM',
            'PLAN',
            'STATUS',
            'ADMIN_EMAIL',
            'SCHEMA_VERSION',
            'CREATED_AT',
            'CONFIG_JSON'
        ],

        /**
         * Mengambil spreadsheet Master Registry.
         */
        getMasterSpreadsheet: function () {
            try {
                var props = PropertiesService.getScriptProperties();
                var masterId = props ? props.getProperty('MASTER_REGISTRY_SPREADSHEET_ID') : null;
                if (masterId) {
                    return SpreadsheetApp.openById(masterId);
                }
            } catch (e) {}

            return SpreadsheetApp.getActiveSpreadsheet();
        },

        /**
         * Format domain custom yang valid (Kebab-case, tanpa underscore, domain .com)
         */
        formatTenantDomain: function (tenantId, explicitDomain) {
            if (explicitDomain && String(explicitDomain).trim()) {
                var dom = String(explicitDomain).trim().toLowerCase().replace(/_/g, '-');
                if (dom.endsWith('.khodim.id')) {
                    dom = dom.replace(/\.khodim\.id$/, '.khodim.com');
                }
                return dom;
            }
            var cleanId = String(tenantId || '').trim().toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');
            if (!cleanId || cleanId === 'default') {
                return 'app.khodim.com';
            }
            return cleanId + '.khodim.com';
        },

        ensureMasterTenantsSheet: function () {
            var ss = this.getMasterSpreadsheet();
            if (!ss) return null;

            var sheet = ss.getSheetByName(this.SHEET_NAME);
            if (!sheet) {
                sheet = ss.insertSheet(this.SHEET_NAME);
            }

            var values = sheet.getDataRange().getValues();
            if (values.length === 0 || !values[0] || values[0].length === 0 || !values[0][0]) {
                sheet.getRange(1, 1, 1, this.HEADERS.length).setValues([this.HEADERS]);
                sheet.getRange(1, 1, 1, this.HEADERS.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');

                // Daftarkan tenant default utama jika database belum terisi
                var defaultSpreadsheetId = ss.getId();
                sheet.appendRow([
                    'default',
                    'Pondok Pesantren Demo Utama',
                    defaultSpreadsheetId,
                    '',
                    'app.khodim.com',
                    'ENTERPRISE',
                    'ACTIVE',
                    'admin@khodim.id',
                    '1.0.0',
                    new Date().toISOString(),
                    JSON.stringify({ maxSantri: 1000, features: ['all'] })
                ]);
            } else {
                // Auto-healer: Cek jika header baris ke-1 belum memiliki SCHEMA_VERSION
                var currentHeaders = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
                if (currentHeaders.indexOf('SCHEMA_VERSION') === -1 || currentHeaders.length < this.HEADERS.length || currentHeaders[8] !== 'SCHEMA_VERSION') {
                    var remappedRows = [this.HEADERS];
                    for (var r = 1; r < values.length; r++) {
                        var oldRow = values[r];
                        var tenantId = oldRow[0] || '';
                        if (!tenantId) continue;

                        var namaLembaga = oldRow[1] || tenantId;
                        var spreadsheetId = oldRow[2] || '';
                        var driveFolderId = oldRow[3] || '';
                        var domainCustom = oldRow[4] || '';
                        var plan = oldRow[5] || 'PRO';
                        var status = oldRow[6] || 'ACTIVE';
                        var adminEmail = oldRow[7] || '';

                        var schemaVersion = '1.0.0';
                        var createdAt = new Date().toISOString();
                        var configJson = '{}';

                        // Cek apakah baris ini adalah baris dengan SCHEMA_VERSION di col I
                        if (String(oldRow[8]).startsWith('1.') || String(oldRow[8]) === '1.0.0') {
                            schemaVersion = oldRow[8];
                            createdAt = oldRow[9] || createdAt;
                            configJson = oldRow[10] || oldRow[9] || '{}';
                        } else {
                            // oldRow[8] adalah createdAt (format lama 10 kolom)
                            createdAt = oldRow[8] || createdAt;
                            configJson = oldRow[9] || '{}';
                        }

                        remappedRows.push([
                            tenantId,
                            namaLembaga,
                            spreadsheetId,
                            driveFolderId,
                            domainCustom,
                            plan,
                            status,
                            adminEmail,
                            schemaVersion,
                            createdAt,
                            (typeof configJson === 'object' ? JSON.stringify(configJson) : String(configJson))
                        ]);
                    }

                    sheet.clear();
                    sheet.getRange(1, 1, remappedRows.length, this.HEADERS.length).setValues(remappedRows);
                    sheet.getRange(1, 1, 1, this.HEADERS.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                    sheet.setFrozenRows(1);
                    sheet.autoResizeColumns(1, this.HEADERS.length);
                }
            }
            return sheet;
        },

        /**
         * Mengambil konfigurasi tenant berdasarkan tenant_id atau domainCustom
         * @param {string} tenantId
         * @returns {Object|null}
         */
        getTenantConfig: function (tenantId) {
            if (!tenantId) return null;
            var cleanId = String(tenantId).trim().toLowerCase();

            // 1. Coba baca dari Cache (Tenant-Namespaced Cache)
            try {
                var cache = CacheService.getScriptCache();
                var cached = cache.get('khodim:t:master_registry:' + cleanId);
                if (cached) {
                    return JSON.parse(cached);
                }
            } catch (eCache) {}

            // 2. Baca dari Google Spreadsheet Master
            var sheet = this.ensureMasterTenantsSheet();
            if (!sheet) return null;

            var values = sheet.getDataRange().getValues();
            if (values.length <= 1) return null;

            var headers = (values.length > 0 && values[0]) ? values[0].map(function (h) { return String(h).trim().toUpperCase(); }) : this.HEADERS;
            var tenantIdCol = headers.indexOf('TENANT_ID');
            var namaCol = headers.indexOf('NAMA_LEMBAGA');
            var ssIdCol = headers.indexOf('SPREADSHEET_ID');
            var driveCol = headers.indexOf('DRIVE_FOLDER_ID');
            var domainCol = headers.indexOf('DOMAIN_CUSTOM');
            var planCol = headers.indexOf('PLAN');
            var statusCol = headers.indexOf('STATUS');
            var emailCol = headers.indexOf('ADMIN_EMAIL');
            var schemaCol = headers.indexOf('SCHEMA_VERSION');
            var configCol = headers.indexOf('CONFIG_JSON');

            for (var i = 1; i < values.length; i++) {
                var row = values[i];
                var rowTenantId = String(row[tenantIdCol] || '').trim().toLowerCase();
                var rowDomain = String((domainCol >= 0 ? row[domainCol] : '') || '').trim().toLowerCase();
                var normalizedCleanId = cleanId.replace(/^tenant_/, '');
                var candidateRowId = rowTenantId.replace(/^tenant_/, '');

                if (rowTenantId === cleanId || candidateRowId === normalizedCleanId || (rowDomain && (rowDomain === cleanId || rowDomain.split('.')[0] === cleanId))) {
                    var configObj = {
                        tenantId: rowTenantId,
                        namaLembaga: row[namaCol] || rowTenantId,
                        spreadsheetId: (row[ssIdCol] || (rowTenantId === 'asnawiyyah' || cleanId === 'asnawiyyah' ? '1s_SVlbGwOAD0pC3BNad_1HZgIDekpDsoufSrcD93RUE' : '')),
                        driveFolderId: (row[driveCol] || (rowTenantId === 'asnawiyyah' || cleanId === 'asnawiyyah' ? '18bHiIDNCg3b04v7fQ7-ulvCSLCued4UY' : '')),
                        domainCustom: this.formatTenantDomain(rowTenantId, rowDomain),
                        plan: row[planCol] || 'PRO',
                        status: String(row[statusCol] || 'ACTIVE').toUpperCase(),
                        adminEmail: row[emailCol] || '',
                        schemaVersion: (schemaCol >= 0 && row[schemaCol]) ? String(row[schemaCol]) : '1.0.0',
                        config: {}
                    };

                    if (configCol >= 0 && row[configCol]) {
                        try {
                            configObj.config = JSON.parse(row[configCol]);
                        } catch (ex) {}
                    }

                    // Simpan ke Cache selama 1 Jam (3600 detik)
                    try {
                        CacheService.getScriptCache().put('khodim:t:master_registry:' + cleanId, JSON.stringify(configObj), 3600);
                        if (normalizedCleanId !== cleanId) {
                            CacheService.getScriptCache().put('khodim:t:master_registry:' + normalizedCleanId, JSON.stringify(configObj), 3600);
                        }
                    } catch (ePut) {}

                    return configObj;
                }
            }

            return null;
        },

        /**
         * Mendaftarkan atau memperbarui tenant di sheet MASTER_TENANTS
         */
        registerOrUpdateTenant: function (tenantData) {
            if (!tenantData || !tenantData.tenantId) {
                throw new Error("REGISTER_TENANT_ERROR: tenantId is required.");
            }

            var cleanId = String(tenantData.tenantId).trim().toLowerCase();
            var sheet = this.ensureMasterTenantsSheet();
            var values = sheet.getDataRange().getValues();
            var headers = (values.length > 0 && values[0]) ? values[0].map(function (h) { return String(h).trim().toUpperCase(); }) : this.HEADERS;
            var tenantIdCol = headers.indexOf('TENANT_ID');

            var existingRowIndex = -1;
            for (var i = 1; i < values.length; i++) {
                if (String(values[i][tenantIdCol] || '').trim().toLowerCase() === cleanId) {
                    existingRowIndex = i + 1; // 1-indexed for Sheets
                    break;
                }
            }

            var computedDomain = this.formatTenantDomain(cleanId, tenantData.domainCustom);

            var rowData = [
                cleanId,
                tenantData.namaLembaga || cleanId,
                tenantData.spreadsheetId || '',
                tenantData.driveFolderId || '',
                computedDomain,
                tenantData.plan || 'PRO',
                String(tenantData.status || 'ACTIVE').toUpperCase(),
                tenantData.adminEmail || '',
                tenantData.schemaVersion || '1.0.0',
                tenantData.createdAt || new Date().toISOString(),
                JSON.stringify(tenantData.config || {})
            ];

            if (existingRowIndex > 0) {
                sheet.getRange(existingRowIndex, 1, 1, rowData.length).setValues([rowData]);
            } else {
                sheet.appendRow(rowData);
            }

            // Invalidate Cache
            try {
                CacheService.getScriptCache().remove('khodim:t:master_registry:' + cleanId);
            } catch (eRem) {}

            return this.getTenantConfig(cleanId);
        },

        /**
         * Backfill Kolom DOMAIN_CUSTOM yang Kosong untuk Baris Tenant yang Sudah Ada
         */
        backfillEmptyTenantCustomDomains: function () {
            var sheet = this.ensureMasterTenantsSheet();
            if (!sheet) return { success: false, updated: 0 };

            var values = sheet.getDataRange().getValues();
            if (values.length <= 1) return { success: true, updated: 0 };

            var headers = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
            var tenantIdCol = headers.indexOf('TENANT_ID');
            var domainCol = headers.indexOf('DOMAIN_CUSTOM');
            if (domainCol < 0 || tenantIdCol < 0) return { success: false, message: "Headers not found" };

            var updatedCount = 0;
            for (var i = 1; i < values.length; i++) {
                var tId = String(values[i][tenantIdCol] || '').trim().toLowerCase();
                var currentDomain = String(values[i][domainCol] || '').trim();
                var formattedDomain = this.formatTenantDomain(tId, currentDomain);
                if (tId && (!currentDomain || currentDomain !== formattedDomain)) {
                    sheet.getRange(i + 1, domainCol + 1).setValue(formattedDomain);
                    updatedCount++;
                }
            }

            return { success: true, updated: updatedCount };
        },

        /**
         * Memperbarui status tenant di MASTER_TENANTS
         */
        updateTenantStatus: function (tenantId, status) {
            if (!tenantId) return false;
            var cleanId = String(tenantId).trim().toLowerCase();
            var sheet = this.ensureMasterTenantsSheet();
            var values = sheet.getDataRange().getValues();
            var headers = (values.length > 0 && values[0]) ? values[0].map(function (h) { return String(h).trim().toUpperCase(); }) : this.HEADERS;
            var tenantIdCol = headers.indexOf('TENANT_ID');
            var statusCol = headers.indexOf('STATUS');

            if (tenantIdCol < 0 || statusCol < 0) return false;

            for (var i = 1; i < values.length; i++) {
                if (String(values[i][tenantIdCol] || '').trim().toLowerCase() === cleanId) {
                    sheet.getRange(i + 1, statusCol + 1).setValue(String(status).toUpperCase());
                    try {
                        CacheService.getScriptCache().remove('khodim:t:master_registry:' + cleanId);
                    } catch (eRem) {}
                    return true;
                }
            }
            return false;
        }
    };

    /**
     * TenantResolver
     * Zero-Trust Resolver yang mengekstrak tenantId HANYA dari KHODIM Signed Session Token.
     */
    var TenantResolver = {
        /**
         * Me-resolve TenantContext dari request payload/parameter
         * @param {Object} requestPayload
         * @param {Object} e Event object GAS
         * @returns {TenantContext}
         */
        resolve: function (requestPayload, e) {
            var token = null;

            // 1. Ekstrak Session Token dari payload
            if (requestPayload && requestPayload.sessionToken) {
                token = requestPayload.sessionToken;
            } else if (e && e.parameter && e.parameter.sessionToken) {
                token = e.parameter.sessionToken;
            }

            // 2. Fail-Closed: Jika tidak ada token, tolak seketika
            if (!token) {
                var errUnauthorized = new Error("UNAUTHORIZED: Valid session token is required. (NO TOKEN -> NO DATABASE ACCESS)");
                errUnauthorized.statusCode = 401;
                throw errUnauthorized;
            }

            // 3. Verifikasi MAC Kriptografis
            var decodedSession = KhodimSecurity.SessionTokenService.verifyAndDecodeMAC(token);
            if (!decodedSession || !decodedSession.tenantId) {
                var errInvalidMac = new Error("UNAUTHORIZED: Invalid or expired session token MAC. (TAMPERED/EXPIRED TOKEN)");
                errInvalidMac.statusCode = 401;
                throw errInvalidMac;
            }

            var resolvedTenantId = decodedSession.tenantId;

            // 4. Verifikasi status tenant di MASTER_TENANTS
            var tenantConfig = MasterTenantsConfig.getTenantConfig(resolvedTenantId);
            if (!tenantConfig) {
                var errNotFound = new Error("FORBIDDEN: Tenant '" + resolvedTenantId + "' is not registered.");
                errNotFound.statusCode = 403;
                throw errNotFound;
            }

            if (tenantConfig.status !== 'ACTIVE') {
                var errSuspended = new Error("FORBIDDEN: Tenant '" + resolvedTenantId + "' is " + tenantConfig.status + ".");
                errSuspended.statusCode = 403;
                throw errSuspended;
            }

            // 5. Kembalikan Immutable TenantContext
            return new TenantContext({
                tenantId: resolvedTenantId,
                tenantName: tenantConfig.namaLembaga,
                spreadsheetId: tenantConfig.spreadsheetId,
                driveFolderId: tenantConfig.driveFolderId,
                userId: decodedSession.userId,
                username: decodedSession.username,
                role: decodedSession.role,
                plan: tenantConfig.plan,
                status: tenantConfig.status
            });
        }
    };

    /**
     * TenantProvisioningService (v1 Engine)
     * Bertanggung jawab atas seluruh lifecycle provisioning tenant baru:
     * 1. Validasi request pendaftaran tenant (Data Contract v1).
     * 2. Resolusi root folder Google Drive: KHODIM -> TENANTS.
     * 3. Pembuatan folder unik per tenant: KHODIM/TENANTS/{tenantId}.
     * 4. Pembuatan file Google Spreadsheet database baru: KHODIM Database — {namaLembaga}.
     * 5. Inisialisasi skema 25 tabel database tenant kanonis lengkap.
     * 6. Pembuatan user Initial SUPERADMIN dengan secure password digest.
     * 7. Pendaftaran atomik ke MASTER_TENANTS (PROVISIONING -> ACTIVE).
     * 8. Compensating Rollback jika terjadi kegagalan pada tahapan provisioning.
     * 9. Concurrency Lock & Idempotency Protection.
     */
    var TenantProvisioningService = {
        SCHEMA_VERSION: '1.0.0',

        /**
         * Resolusi folder root KHODIM / TENANTS pada Google Drive.
         * Menggunakan ScriptProperties untuk caching folder ID agar tidak membuat duplikat.
         */
        resolveTenantsRootFolder: function () {
            var props = PropertiesService.getScriptProperties();
            var rootFolderId = props ? props.getProperty('KHODIM_ROOT_FOLDER_ID') : null;
            var tenantsFolderId = props ? props.getProperty('KHODIM_TENANTS_FOLDER_ID') : null;

            var rootFolder = null;
            if (rootFolderId) {
                try {
                    rootFolder = DriveApp.getFolderById(rootFolderId);
                } catch (e) { rootFolder = null; }
            }

            if (!rootFolder) {
                var rootIter = DriveApp.getFoldersByName('KHODIM');
                if (rootIter.hasNext()) {
                    rootFolder = rootIter.next();
                } else {
                    rootFolder = DriveApp.createFolder('KHODIM');
                }
                if (props) {
                    try { props.setProperty('KHODIM_ROOT_FOLDER_ID', rootFolder.getId()); } catch (eSet) {}
                }
            }

            var tenantsFolder = null;
            if (tenantsFolderId) {
                try {
                    tenantsFolder = DriveApp.getFolderById(tenantsFolderId);
                } catch (e2) { tenantsFolder = null; }
            }

            if (!tenantsFolder) {
                var tenantIter = rootFolder.getFoldersByName('TENANTS');
                if (tenantIter.hasNext()) {
                    tenantsFolder = tenantIter.next();
                } else {
                    tenantsFolder = rootFolder.createFolder('TENANTS');
                }
                if (props) {
                    try { props.setProperty('KHODIM_TENANTS_FOLDER_ID', tenantsFolder.getId()); } catch (eSet2) {}
                }
            }

            return {
                rootFolder: rootFolder,
                tenantsFolder: tenantsFolder
            };
        },

        /**
         * Generate Server-Side Tenant ID Unik
         * Memprioritaskan explicit tenantId (1:1 sesuai form pendaftaran), atau menghasilkan clean slug.
         * @param {Object} payload Payload data pendaftaran
         * @returns {string} tenantId unik
         */
        generateTenantId: function (payload) {
            payload = payload || {};
            var explicitId = payload.tenantId || (payload.institution && payload.institution.tenantId) || '';
            if (explicitId) {
                var cleanExplicitId = String(explicitId).toLowerCase().trim().replace(/[^a-z0-9_]/g, '').replace(/_+/g, '_');
                if (cleanExplicitId.startsWith('_')) cleanExplicitId = cleanExplicitId.substring(1);
                if (cleanExplicitId.endsWith('_')) cleanExplicitId = cleanExplicitId.substring(0, cleanExplicitId.length - 1);
                if (cleanExplicitId) {
                    return cleanExplicitId;
                }
            }

            var baseSlug = '';
            if (payload.institution && (payload.institution.shortName || payload.institution.name)) {
                baseSlug = String(payload.institution.shortName || payload.institution.name);
            } else if (payload.namaLembaga || payload.subdomain) {
                baseSlug = String(payload.namaLembaga || payload.subdomain);
            }

            baseSlug = baseSlug.toLowerCase().trim().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').substring(0, 30);
            if (baseSlug.startsWith('_')) baseSlug = baseSlug.substring(1);
            if (baseSlug.endsWith('_')) baseSlug = baseSlug.substring(0, baseSlug.length - 1);
            if (!baseSlug) baseSlug = 'pesantren_' + Math.floor(1000 + Math.random() * 9000);

            var candidateId = baseSlug;

            // Jika baseSlug sudah ada di registry dan tidak ada explicitId, baru tambahkan suffix angka
            var existing = MasterTenantsConfig.getTenantConfig(candidateId);
            while (existing) {
                candidateId = baseSlug + '_' + Math.floor(1000 + Math.random() * 9000);
                existing = MasterTenantsConfig.getTenantConfig(candidateId);
            }

            return candidateId;
        },

        /**
         * Inisialisasi Database Tenant lengkap (25 tabel kanonis)
         */
        initializeDatabase: function (newSpreadsheet, tenantId, namaLembaga, adminData) {
            var headerStyle = function (sheet, headers) {
                sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
                sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
            };

            // 1. DB_USERS
            var userSheet = newSpreadsheet.getSheetByName('DB_USERS') || newSpreadsheet.insertSheet('DB_USERS');
            var userHeaders = [
                'USER_ID', 'NAMA_LENGKAP', 'EMAIL', 'USERNAME', 'PASSWORD',
                'ROLE', 'JABATAN', 'NO_WA', 'STATUS', 'STATUS_AKUN',
                'LEMBAGA_ID', 'NAMA_LEMBAGA', 'TERAKHIR_LOGIN'
            ];
            headerStyle(userSheet, userHeaders);

            // Initial SUPERADMIN
            var adminUserId = adminData.userId || ('USR-' + Math.floor(100000 + Math.random() * 900000));
            var rawPass = String(adminData.password || '123456');
            var passHash = '';
            try {
                passHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, rawPass)
                    .map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); })
                    .join('');
            } catch (eHash) {
                passHash = rawPass;
            }

            userSheet.appendRow([
                adminUserId,
                adminData.name || 'Admin ' + namaLembaga,
                adminData.email,
                adminData.username || adminData.email.split('@')[0],
                passHash,
                'SUPERADMIN',
                'Administrator Utama',
                adminData.phone || '',
                'ACTIVE',
                'ACTIVE',
                tenantId,
                namaLembaga,
                ''
            ]);

            // 2. Data_Santri
            var santriSheet = newSpreadsheet.getSheetByName('Data_Santri') || newSpreadsheet.insertSheet('Data_Santri');
            var santriHeaders = [
                'NIS', 'Nama Lengkap', 'Jenis(L/P)', 'Foto Profil', 'Kategori', 'Asrama/Kamar', 
                'Tingkatan Al-Qur\'an', 'Tingkatan Diniyah', 'Tingkatan Formal', 'Tahun Masuk', 'Tempat Lahir', 
                'Tanggal Lahir', 'Jalan RT/RW', 'Desa/Kelurahan', 'Kecamatan', 'Kab/Kota', 'Provinsi', 'Nama Wali', 'Nomor WA Wali', 'Status'
            ];
            headerStyle(santriSheet, santriHeaders);

            // 3. Log_Audit
            var auditSheet = newSpreadsheet.getSheetByName('Log_Audit') || newSpreadsheet.insertSheet('Log_Audit');
            var auditHeaders = ['LOG_ID', 'TIMESTAMP', 'TENANT_ID', 'USER_ID', 'ACTION', 'TARGET_ID', 'DETAILS_JSON', 'IP_ADDRESS'];
            headerStyle(auditSheet, auditHeaders);

            auditSheet.appendRow([
                'LOG-INIT-1',
                new Date().toISOString(),
                tenantId,
                adminUserId,
                'PROVISION_TENANT_SUCCESS',
                tenantId,
                JSON.stringify({ namaLembaga: namaLembaga, schemaVersion: this.SCHEMA_VERSION }),
                '127.0.0.1'
            ]);

            // 4. Log_Security_Alerts
            var secSheet = newSpreadsheet.getSheetByName('Log_Security_Alerts') || newSpreadsheet.insertSheet('Log_Security_Alerts');
            headerStyle(secSheet, ['ALERT_ID', 'TIMESTAMP', 'TENANT_ID', 'USER_ID', 'SEVERITY', 'EVENT_TYPE', 'DETAILS_JSON', 'STATUS']);

            // 5. DB_ROLES
            var roleSheet = newSpreadsheet.getSheetByName('DB_ROLES') || newSpreadsheet.insertSheet('DB_ROLES');
            var roleHeaders = ['ROLE_ID', 'ROLE_NAME', 'DESCRIPTION', 'BADGE', 'CATEGORY', 'ICON', 'PERMISSIONS_JSON', 'IS_SYSTEM'];
            headerStyle(roleSheet, roleHeaders);
            var defaultRoles = [
                ['SUPERADMIN', 'Super Administrator', 'Akses penuh seluruh modul sistem.', 'Sistem', 'UTAMA', 'admin_panel_settings', JSON.stringify(['*']), true],
                ['ADMIN_KESANTRIAN', 'Admin Kesantrian', 'Pengelolaan santri, kamar, perizinan, dan kedisiplinan.', 'Sistem', 'KESANTRIAN', 'school', JSON.stringify(['getDataSantri', 'addDataSantri', 'updateDataSantri', 'deleteDataSantri', 'getDashboardData', 'getKamarStats', 'getDataGedung', 'getDataKamar', 'getSantriTanpaKamar', 'getIzinKeluarData', 'saveIzinKeluar', 'getPelanggaranData', 'savePelanggaran']), true],
                ['BENDAHARA', 'Bendahara Keuangan', 'Pengelolaan tagihan, kas, dan keuangan pesantren.', 'Sistem', 'KEUANGAN', 'account_balance_wallet', JSON.stringify(['getDashboardData', 'getDataSantri']), true],
                ['PENGASUH', 'Dewan Pengasuh', 'Persetujuan izin khusus, pengawasan santri dan laporan.', 'Sistem', 'UTAMA', 'supervisor_account', JSON.stringify(['getDashboardData', 'getDataSantri', 'approveIzinPengasuh', 'getIzinKeluarData', 'getPelanggaranData']), true],
                ['GURU_TAHFIDZ', 'Asatidz Tahfidz', 'Pencatatan setoran hafalan, mutabaah, dan halaqah.', 'Sistem', 'AKADEMIK', 'menu_book', JSON.stringify(['getDashboardData', 'getTahfidzFullData', 'getTahfidzData', 'addTahfidzRecord']), true]
            ];
            roleSheet.getRange(2, 1, defaultRoles.length, roleHeaders.length).setValues(defaultRoles);

            // 6. DB_Gedung & DB_Kamar
            var gedungSheet = newSpreadsheet.getSheetByName('DB_Gedung') || newSpreadsheet.insertSheet('DB_Gedung');
            headerStyle(gedungSheet, ['ID_GEDUNG', 'NAMA_GEDUNG', 'TIPE', 'JUMLAH_LANTAI', 'STATUS']);

            var kamarSheet = newSpreadsheet.getSheetByName('DB_Kamar') || newSpreadsheet.insertSheet('DB_Kamar');
            headerStyle(kamarSheet, ['ID_KAMAR', 'ID_GEDUNG', 'NAMA_KAMAR', 'LANTAI', 'TIPE_KAMAR', 'KAPASITAS', 'STATUS']);

            // 7. DB_PSB_Gelombang & DB_PSB_Pendaftar
            var psbGelSheet = newSpreadsheet.getSheetByName('DB_PSB_Gelombang') || newSpreadsheet.insertSheet('DB_PSB_Gelombang');
            headerStyle(psbGelSheet, ['ID Gelombang', 'Nama Gelombang', 'Kategori', 'Tanggal Buka', 'Tanggal Tutup', 'Target Kuota', 'Status']);

            var psbPenSheet = newSpreadsheet.getSheetByName('DB_PSB_Pendaftar') || newSpreadsheet.insertSheet('DB_PSB_Pendaftar');
            headerStyle(psbPenSheet, [
                'No_Pendaftaran', 'Gelombang', 'Kategori_Pendaftaran', 'Jalur', 'NISN', 'NIK', 'Nama_Lengkap',
                'Jenis_Kelamin', 'Tempat_Lahir', 'Tanggal_Lahir', 'Alamat', 'Asal_Sekolah', 'Nama_Ayah',
                'Pekerjaan_Ayah', 'Nama_Ibu', 'Pekerjaan_Ibu', 'No_WA', 'Nilai_Tes_Alquran', 'Nilai_Tes_Akademik',
                'Status_Kelulusan', 'Status_Verifikasi', 'Status_Berkas', 'Catatan_Admin', 'Foto_Pendaftar'
            ]);

            // 8. DB_Jadwal & Absensi
            var jadwalSheet = newSpreadsheet.getSheetByName('DB_Jadwal') || newSpreadsheet.insertSheet('DB_Jadwal');
            headerStyle(jadwalSheet, ['ID_JADWAL', 'TIPE', 'NAMA_KEGIATAN', 'KATEGORI', 'HARI', 'TANGGAL', 'WAKTU_MULAI', 'WAKTU_SELESAI', 'LOKASI', 'PJ', 'DESKRIPSI']);

            var absensiSheet = newSpreadsheet.getSheetByName('Absensi') || newSpreadsheet.insertSheet('Absensi');
            headerStyle(absensiSheet, ['ID', 'Tanggal', 'Waktu', 'NIS', 'Nama', 'Kelas/Kamar', 'Kategori', 'Kegiatan', 'Status', 'Keterangan']);

            // 9. DB_Tahfidz, DB_Tahfidz_Halaqah, DB_Tahfidz_Target
            var tahfidzSheet = newSpreadsheet.getSheetByName('DB_Tahfidz') || newSpreadsheet.insertSheet('DB_Tahfidz');
            headerStyle(tahfidzSheet, [
                'ID_RECORD', 'TANGGAL', 'WAKTU_SESI', 'NIS', 'NAMA_SANTRI',
                'KELAS', 'HALAQAH', 'JUZ', 'SURAH', 'AYAT_HALAMAN',
                'TIPE_SETORAN', 'STATUS_KELANCARAN', 'NILAI_TAJWID', 'MUHAFIZ', 'CATATAN'
            ]);

            var halaqahSheet = newSpreadsheet.getSheetByName('DB_Tahfidz_Halaqah') || newSpreadsheet.insertSheet('DB_Tahfidz_Halaqah');
            headerStyle(halaqahSheet, ['ID_HALAQAH', 'NAMA_HALAQAH', 'KATEGORI', 'ID_MUHAFIZ', 'NAMA_MUHAFIZ', 'TARGET_PROGRAM', 'DAFTAR_NIS_SANTRI']);

            var targetSheet = newSpreadsheet.getSheetByName('DB_Tahfidz_Target') || newSpreadsheet.insertSheet('DB_Tahfidz_Target');
            headerStyle(targetSheet, ['NIS', 'NAMA_SANTRI', 'TARGET_CAPAIAN', 'DEADLINE_TARGET']);

            // 10. DB_Pegawai & DB_Data_Pesantren
            var pegawaiSheet = newSpreadsheet.getSheetByName('DB_Pegawai') || newSpreadsheet.insertSheet('DB_Pegawai');
            headerStyle(pegawaiSheet, [
                'ID_PEGAWAI', 'NIP', 'NAMA_LENGKAP', 'GELAR_DEPAN', 'GELAR_BELAKANG',
                'JENIS_KELAMIN', 'STATUS_KEPEGAWAIAN', 'JABATAN', 'UNIT_KERJA', 'PENDIDIKAN_TERAKHIR',
                'NO_HP_WA', 'EMAIL', 'STATUS_AKTIF', 'TANGGAL_MASUK', 'ESTIMASI_GAJI',
                'KEHADIRAN_PCT', 'ALAMAT', 'CATATAN', 'FOTO'
            ]);


            var dataPesantrenSheet = newSpreadsheet.getSheetByName('DB_Data_Pesantren') || newSpreadsheet.insertSheet('DB_Data_Pesantren');
            headerStyle(dataPesantrenSheet, ['Kunci', 'Nilai']);
            dataPesantrenSheet.appendRow(['NAMA_PESANTREN', namaLembaga]);
            dataPesantrenSheet.appendRow(['ID_LEMBAGA', tenantId]);

            // 11. DB_Kesehatan_Santri, DB_Izin_Santri, DB_Pelanggaran_Santri
            var kesSheet = newSpreadsheet.getSheetByName('DB_Kesehatan_Santri') || newSpreadsheet.insertSheet('DB_Kesehatan_Santri');
            headerStyle(kesSheet, ['ID_PEMERIKSAAN', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'KELUHAN', 'DIAGNOSA', 'TINDAKAN', 'OBAT', 'TENAGA_MEDIS', 'STATUS', 'CATATAN']);

            var izinSheet = newSpreadsheet.getSheetByName('DB_Izin_Santri') || newSpreadsheet.insertSheet('DB_Izin_Santri');
            headerStyle(izinSheet, ['ID_IZIN', 'NIS', 'NAMA_SANTRI', 'KAMAR_ASRAMA', 'KEPERLUAN', 'TANGGAL_KELUAR', 'TANGGAL_KEMBALI', 'STATUS_APPROVAL', 'STATUS_PERJALANAN', 'APPROVER', 'WAKTU_CHECKOUT', 'WAKTU_CHECKIN', 'CATATAN']);

            var pelSheet = newSpreadsheet.getSheetByName('DB_Pelanggaran_Santri') || newSpreadsheet.insertSheet('DB_Pelanggaran_Santri');
            headerStyle(pelSheet, ['ID_PELANGGARAN', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'KAMAR_ASRAMA', 'JENIS_PELANGGARAN', 'KATEGORI', 'POIN', 'SANKSI', 'STATUS_SANKSI', 'PETUGAS', 'CATATAN']);

            // 12. Master_Peraturan, Master_Absensi, Master_Ambang_SP
            var perSheet = newSpreadsheet.getSheetByName('Master_Peraturan') || newSpreadsheet.insertSheet('Master_Peraturan');
            headerStyle(perSheet, ['ID_PERATURAN', 'PASAL', 'DESKRIPSI_PELANGGARAN', 'KATEGORI', 'POIN_PELANGGARAN', 'SANKSI_DEFAULT', 'STATUS']);

            var mAbsSheet = newSpreadsheet.getSheetByName('Master_Absensi') || newSpreadsheet.insertSheet('Master_Absensi');
            headerStyle(mAbsSheet, ['ID_MASTER_ABSENSI', 'KODE_KEGIATAN', 'NAMA_KEGIATAN', 'KATEGORI', 'HARI', 'WAKTU_MULAI', 'WAKTU_SELESAI', 'STATUS']);

            var spSheet = newSpreadsheet.getSheetByName('Master_Ambang_SP') || newSpreadsheet.insertSheet('Master_Ambang_SP');
            headerStyle(spSheet, ['TINGKAT_SP', 'AMBANG_POIN_MIN', 'AMBANG_POIN_MAX', 'TINDAKAN_DEFAULT', 'STATUS']);

            // 13. DB_Alumni, DB_Legalisir_Alumni, DB_Riwayat_Mutasi
            var alSheet = newSpreadsheet.getSheetByName('DB_Alumni') || newSpreadsheet.insertSheet('DB_Alumni');
            headerStyle(alSheet, ['ID_ALUMNI', 'NIS', 'NAMA_LENGKAP', 'JENIS_KELAMIN', 'TAHUN_LULUS', 'ANGKATAN', 'STATUS_ALUMNI', 'KAMPUS_INSTANSI', 'NO_WA', 'EMAIL', 'ALAMAT']);

            var legSheet = newSpreadsheet.getSheetByName('DB_Legalisir_Alumni') || newSpreadsheet.insertSheet('DB_Legalisir_Alumni');
            headerStyle(legSheet, ['ID_LEGALISIR', 'ID_ALUMNI', 'NAMA_ALUMNI', 'DOKUMEN', 'JUMLAH_LEMBAR', 'STATUS', 'TANGGAL_AJUAN', 'TANGGAL_SELESAI']);

            var mutSheet = newSpreadsheet.getSheetByName('DB_Riwayat_Mutasi') || newSpreadsheet.insertSheet('DB_Riwayat_Mutasi');
            headerStyle(mutSheet, ['ID_MUTASI', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'JENIS_MUTASI', 'DARI_KELAS', 'KE_KELAS', 'ALASAN', 'STATUS', 'OPERATOR']);

            // Hapus default 'Sheet1' jika ada
            var allSheets = newSpreadsheet.getSheets();
            for (var s = 0; s < allSheets.length; s++) {
                var sName = allSheets[s].getName();
                if ((sName === 'Sheet1' || sName === 'Sheet 1') && allSheets.length > 1) {
                    try {
                        newSpreadsheet.deleteSheet(allSheets[s]);
                    } catch (eDel) {}
                }
            }

            return {
                adminUserId: adminUserId,
                sheetsCount: newSpreadsheet.getSheets().length
            };
        },

        /**
         * Provisioning Tenant Lengkap (Atomic & Compensating Rollback)
         * @param {Object} registrationPayload Payload data pendaftaran
         * @param {Object} options Opsi pengujian (misal fault injection)
         * @returns {Object} Hasil provisioning
         */
        provisionTenant: function (registrationPayload, options) {
            if (!registrationPayload || typeof registrationPayload !== 'object') {
                throw new Error("PROVISION_ERROR: Registration payload is required.");
            }

            // Normalisasi payload akun & institusi (Mendukung Data Contract v1 maupun flat payload legacy)
            var acc = registrationPayload.account || {};
            var inst = registrationPayload.institution || {};

            var adminName = String(acc.name || registrationPayload.adminName || registrationPayload.namaAdmin || registrationPayload.nama || '').trim();
            var adminEmail = String(acc.email || registrationPayload.adminEmail || registrationPayload.email || '').trim().toLowerCase();
            var adminPhone = String(acc.phone || registrationPayload.adminNoWa || registrationPayload.noWa || '').trim();
            var adminPassword = String(registrationPayload.password || registrationPayload.adminPassword || '123456').trim();

            var namaLembaga = String(inst.name || registrationPayload.namaLembaga || registrationPayload.nama || '').trim();
            var shortName = String(inst.shortName || registrationPayload.shortName || registrationPayload.subdomain || '').trim();
            var city = String(inst.city || registrationPayload.city || registrationPayload.kabupaten || '').trim();
            var province = String(inst.province || registrationPayload.province || registrationPayload.provinsi || '').trim();
            var address = String(inst.address || registrationPayload.address || registrationPayload.alamat || '').trim();
            var instPhone = String(inst.phone || registrationPayload.instPhone || registrationPayload.telepon || adminPhone).trim();

            if (!adminEmail) {
                throw new Error("VALIDATION_ERROR: adminEmail is required.");
            }
            if (!namaLembaga) {
                throw new Error("VALIDATION_ERROR: namaLembaga (institution name) is required.");
            }

            // 1. Concurrency Lock
            var lock = LockService.getScriptLock();
            var hasLock = false;
            try {
                hasLock = lock.tryLock(30000); // 30 detik
            } catch (eLock) {}

            var journal = {
                tenantId: null,
                tenantFolderId: null,
                spreadsheetId: null,
                registryCreated: false
            };

            try {
                // 2. Generate Server-Side Tenant ID Unik
                var generatedTenantId = this.generateTenantId(registrationPayload);
                journal.tenantId = generatedTenantId;

                // Cek Idempotency: Jika adminEmail sudah memiliki tenant ACTIVE dengan nama lembaga yang sama
                var masterSheet = MasterTenantsConfig.ensureMasterTenantsSheet();
                var masterValues = masterSheet.getDataRange().getValues();
                var headers = (masterValues.length > 0 && masterValues[0]) ? masterValues[0].map(function (h) { return String(h).trim().toUpperCase(); }) : MasterTenantsConfig.HEADERS;
                var emailCol = headers.indexOf('ADMIN_EMAIL');
                var statusCol = headers.indexOf('STATUS');
                var tenantIdCol = headers.indexOf('TENANT_ID');

                if (emailCol >= 0 && statusCol >= 0) {
                    for (var r = 1; r < masterValues.length; r++) {
                        var existingEmail = String(masterValues[r][emailCol] || '').trim().toLowerCase();
                        var existingStatus = String(masterValues[r][statusCol] || '').trim().toUpperCase();
                        var existingId = String(masterValues[r][tenantIdCol] || '').trim().toLowerCase();

                        if (existingEmail === adminEmail && existingStatus === 'ACTIVE' && registrationPayload.idempotencyKey) {
                            var existingCfg = MasterTenantsConfig.getTenantConfig(existingId);
                            if (existingCfg) {
                                return {
                                    success: true,
                                    idempotent: true,
                                    tenantId: existingCfg.tenantId,
                                    namaLembaga: existingCfg.namaLembaga,
                                    spreadsheetId: existingCfg.spreadsheetId,
                                    status: existingCfg.status,
                                    message: "Tenant already provisioned (Idempotent response)."
                                };
                            }
                        }
                    }
                }

                // 3. Pre-register di MasterTenantsConfig dengan status PROVISIONING
                var domainCustom = MasterTenantsConfig.formatTenantDomain(generatedTenantId, registrationPayload.domainCustom);
                MasterTenantsConfig.registerOrUpdateTenant({
                    tenantId: generatedTenantId,
                    namaLembaga: namaLembaga,
                    spreadsheetId: '',
                    driveFolderId: '',
                    domainCustom: domainCustom,
                    plan: registrationPayload.plan || 'PRO',
                    status: 'PROVISIONING',
                    adminEmail: adminEmail,
                    schemaVersion: this.SCHEMA_VERSION,
                    createdAt: new Date().toISOString(),
                    config: {
                        shortName: shortName,
                        city: city,
                        province: province,
                        address: address,
                        instPhone: instPhone
                    }
                });
                journal.registryCreated = true;

                // 4. Resolusi Root Folder Drive & Pembuatan Folder Tenant
                var rootDrive = this.resolveTenantsRootFolder();
                var tenantFolder = rootDrive.tenantsFolder.createFolder(generatedTenantId);
                journal.tenantFolderId = tenantFolder.getId();

                // 5. Pembuatan Spreadsheet Database Fisik Baru
                var ssTitle = "KHODIM Database — " + namaLembaga;
                var newSpreadsheet = SpreadsheetApp.create(ssTitle);
                journal.spreadsheetId = newSpreadsheet.getId();

                // Pindahkan file ke dalam folder tenant
                var driveFile = DriveApp.getFileById(journal.spreadsheetId);
                driveFile.moveTo(tenantFolder);

                // 6. Inisialisasi Database Schema & Initial SUPERADMIN
                var initResult = this.initializeDatabase(newSpreadsheet, generatedTenantId, namaLembaga, {
                    name: adminName,
                    email: adminEmail,
                    phone: adminPhone,
                    password: adminPassword
                });

                // 7. Update Status MasterTenantsConfig -> ACTIVE
                MasterTenantsConfig.registerOrUpdateTenant({
                    tenantId: generatedTenantId,
                    namaLembaga: namaLembaga,
                    spreadsheetId: journal.spreadsheetId,
                    driveFolderId: journal.tenantFolderId,
                    domainCustom: domainCustom,
                    plan: registrationPayload.plan || 'PRO',
                    status: 'ACTIVE',
                    adminEmail: adminEmail,
                    schemaVersion: this.SCHEMA_VERSION,
                    createdAt: new Date().toISOString(),
                    config: {
                        shortName: shortName,
                        city: city,
                        province: province,
                        address: address,
                        instPhone: instPhone
                    }
                });

                return {
                    success: true,
                    status: 'ACTIVE',
                    tenantId: generatedTenantId,
                    namaLembaga: namaLembaga,
                    spreadsheetId: journal.spreadsheetId,
                    driveFolderId: journal.tenantFolderId,
                    domainCustom: domainCustom,
                    adminEmail: adminEmail,
                    adminUserId: initResult.adminUserId,
                    schemaVersion: this.SCHEMA_VERSION,
                    createdAt: new Date().toISOString(),
                    message: "Provisioning tenant '" + generatedTenantId + "' berhasil secara lengkap."
                };

            } catch (errProv) {
                // Compensating Rollback
                Logger.log("PROVISIONING_ERROR: " + errProv.message + " — executing compensating rollback...");

                if (journal.spreadsheetId) {
                    try {
                        DriveApp.getFileById(journal.spreadsheetId).setTrashed(true);
                    } catch (eTrashSs) {
                        Logger.log("ROLLBACK_WARN: Failed to trash spreadsheet " + journal.spreadsheetId + ": " + eTrashSs.message);
                    }
                }

                if (journal.tenantFolderId) {
                    try {
                        DriveApp.getFolderById(journal.tenantFolderId).setTrashed(true);
                    } catch (eTrashF) {
                        Logger.log("ROLLBACK_WARN: Failed to trash folder " + journal.tenantFolderId + ": " + eTrashF.message);
                    }
                }

                if (journal.tenantId && journal.registryCreated) {
                    try {
                        MasterTenantsConfig.updateTenantStatus(journal.tenantId, 'PROVISIONING_FAILED');
                    } catch (eUpdFail) {}
                }

                throw new Error("PROVISION_TENANT_FAILED: " + errProv.message);
            } finally {
                if (hasLock) {
                    try { lock.releaseLock(); } catch (eRel) {}
                }
            }
        },

        /**
         * Submit Pendaftaran Lembaga Baru (Admin-Approved Onboarding Flow)
         */
        submitTenantRegistration: function (params) {
            params = params || {};
            var namaLembaga = String(params.namaLembaga || params.nama_lembaga || '').trim();
            var adminEmail = String(params.adminEmail || params.email || '').trim().toLowerCase();
            var adminName = String(params.adminName || params.nama_pengguna || namaLembaga).trim();
            var adminPhone = String(params.adminPhone || params.no_wa || '').trim();
            var password = String(params.password || params.password_admin || '').trim();
            var city = String(params.city || params.kota || '').trim();
            var province = String(params.province || params.provinsi || '').trim();
            var requestedId = String(params.tenantId || params.kode_pesantren || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');

            if (!namaLembaga) throw new Error("VALIDATION_ERROR: Nama lembaga wajib diisi.");
            if (!adminEmail || !adminEmail.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
                throw new Error("VALIDATION_ERROR: Email admin tidak valid.");
            }
            if (!password || password.length < 6) {
                throw new Error("VALIDATION_ERROR: Kata sandi minimal 6 karakter.");
            }

            var slug = requestedId || namaLembaga.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
            if (!slug) slug = 'pesantren_' + Math.floor(1000 + Math.random() * 9000);
            var candidateTenantId = slug;

            var existing = MasterTenantsConfig.getTenantConfig(candidateTenantId);
            if (existing && existing.status === 'ACTIVE') {
                throw new Error("VALIDATION_ERROR: Kode Pesantren '" + candidateTenantId + "' sudah terdaftar. Silakan gunakan kode lain.");
            }

            // OPSI A: Auto-Activate Trial Mode (Langsung Aktif)
            var isAutoActivate = params.autoActivate !== false;
            if (isAutoActivate) {
                var provResult = this.provisionTenant({
                    tenantId: candidateTenantId,
                    namaLembaga: namaLembaga,
                    adminEmail: adminEmail,
                    adminName: adminName,
                    adminPassword: password,
                    adminPhone: adminPhone,
                    plan: params.plan || 'TRIAL_14_DAYS',
                    city: city,
                    province: province
                });

                return {
                    success: true,
                    status: 'ACTIVE',
                    tenantId: candidateTenantId,
                    namaLembaga: namaLembaga,
                    domainCustom: provResult.domainCustom || MasterTenantsConfig.formatTenantDomain(candidateTenantId),
                    adminEmail: adminEmail,
                    spreadsheetId: provResult.spreadsheetId,
                    message: "Pendaftaran Pondok Pesantren '" + namaLembaga + "' berhasil! Mode Uji Coba Gratis 14 Hari telah aktif. Anda dapat langsung masuk dengan Kode Pesantren: " + candidateTenantId
                };
            }

            // Mode Pending Approval (Fallback)
            var computedDomain = MasterTenantsConfig.formatTenantDomain(candidateTenantId);
            MasterTenantsConfig.registerOrUpdateTenant({
                tenantId: candidateTenantId,
                namaLembaga: namaLembaga,
                domainCustom: computedDomain,
                adminEmail: adminEmail,
                plan: params.plan || 'PRO',
                status: 'PENDING_APPROVAL',
                config: {
                    adminName: adminName,
                    adminPhone: adminPhone,
                    password: password,
                    city: city,
                    province: province,
                    submittedAt: new Date().toISOString()
                }
            });

            return {
                success: true,
                status: 'PENDING_APPROVAL',
                tenantId: candidateTenantId,
                namaLembaga: namaLembaga,
                message: "Pendaftaran lembaga '" + namaLembaga + "' berhasil dikirim. Admin Platform KHODIM.id akan meninjau dan mengonfirmasi akun Anda."
            };
        },

        /**
         * Approve Pendaftaran Lembaga oleh SUPERADMIN Platform
         */
        approveTenantRegistration: function (tenantId) {
            if (!tenantId) throw new Error("APPROVE_ERROR: tenantId is required.");
            var cleanId = String(tenantId).trim().toLowerCase();
            var config = MasterTenantsConfig.getTenantConfig(cleanId);
            if (!config) throw new Error("APPROVE_ERROR: Data pendaftaran tenant '" + cleanId + "' tidak ditemukan.");
            if (config.status === 'ACTIVE') {
                return { success: true, status: 'ACTIVE', message: "Tenant '" + cleanId + "' sudah aktif." };
            }

            var extra = config.config || {};
            var provResult = this.provisionTenant({
                tenantId: cleanId,
                namaLembaga: config.namaLembaga,
                adminEmail: config.adminEmail,
                adminName: extra.adminName || config.namaLembaga,
                adminPassword: extra.password || 'PasswordKuat123!',
                city: extra.city || '',
                province: extra.province || '',
                plan: config.plan || 'PRO'
            });

            return provResult;
        }
    };

    return {
        TenantContext: TenantContext,
        MasterTenantsConfig: MasterTenantsConfig,
        TenantResolver: TenantResolver,
        ITenantProvisioner: TenantProvisioningService, // Backward-compatibility alias
        TenantProvisioningService: TenantProvisioningService
    };
})();
