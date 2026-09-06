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
        this.fotoFolderId = String(params.fotoFolderId || '');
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
            'FOTO_FOLDER_ID',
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
                    '13aB6bcifdQiec5304Rd5dOGaKYJHHM1Q',
                    '1hmYZafYjvZUbZGaC-281A96rlLdO5nTR',
                    'app.khodim.com',
                    'ENTERPRISE',
                    'ACTIVE',
                    'admin@khodim.id',
                    '1.3.0',
                    new Date().toISOString(),
                    JSON.stringify({ maxSantri: 1000, features: ['all'] })
                ]);
            } else {
                // Auto-healer: Cek jika header baris ke-1 belum memiliki FOTO_FOLDER_ID atau SCHEMA_VERSION
                var currentHeaders = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
                var needsMigration = currentHeaders.indexOf('FOTO_FOLDER_ID') === -1 || 
                                     currentHeaders.indexOf('SCHEMA_VERSION') === -1 || 
                                     currentHeaders.length < this.HEADERS.length ||
                                     currentHeaders[4] !== 'FOTO_FOLDER_ID';

                if (needsMigration) {
                    var remappedRows = [this.HEADERS];
                    var hasFotoCol = currentHeaders.indexOf('FOTO_FOLDER_ID') !== -1;

                    for (var r = 1; r < values.length; r++) {
                        var oldRow = values[r];
                        var tenantId = String(oldRow[0] || '').trim().toLowerCase();
                        if (!tenantId) continue;

                        var namaLembaga = oldRow[1] || tenantId;
                        var spreadsheetId = oldRow[2] || '';
                        var driveFolderId = oldRow[3] || '';
                        var fotoFolderId = '';
                        var domainCustom = '';
                        var plan = 'PRO';
                        var status = 'ACTIVE';
                        var adminEmail = '';
                        var schemaVersion = '1.3.0';
                        var createdAt = new Date().toISOString();
                        var configJson = '{}';

                        if (hasFotoCol) {
                            var fIdx = currentHeaders.indexOf('FOTO_FOLDER_ID');
                            var domIdx = currentHeaders.indexOf('DOMAIN_CUSTOM');
                            var pIdx = currentHeaders.indexOf('PLAN');
                            var stIdx = currentHeaders.indexOf('STATUS');
                            var emIdx = currentHeaders.indexOf('ADMIN_EMAIL');
                            var scIdx = currentHeaders.indexOf('SCHEMA_VERSION');
                            var crIdx = currentHeaders.indexOf('CREATED_AT');
                            var cfgIdx = currentHeaders.indexOf('CONFIG_JSON');

                            fotoFolderId = fIdx >= 0 ? oldRow[fIdx] : '';
                            domainCustom = domIdx >= 0 ? oldRow[domIdx] : '';
                            plan = pIdx >= 0 ? oldRow[pIdx] : 'PRO';
                            status = stIdx >= 0 ? oldRow[stIdx] : 'ACTIVE';
                            adminEmail = emIdx >= 0 ? oldRow[emIdx] : '';
                            schemaVersion = scIdx >= 0 ? oldRow[scIdx] : '1.3.0';
                            createdAt = crIdx >= 0 ? oldRow[crIdx] : createdAt;
                            configJson = cfgIdx >= 0 ? oldRow[cfgIdx] : '{}';
                        } else {
                            // Format lama 11 kolom tanpa FOTO_FOLDER_ID
                            // [0:TENANT_ID, 1:NAMA_LEMBAGA, 2:SPREADSHEET_ID, 3:DRIVE_FOLDER_ID, 4:DOMAIN_CUSTOM, 5:PLAN, 6:STATUS, 7:ADMIN_EMAIL, 8:SCHEMA_VERSION, 9:CREATED_AT, 10:CONFIG_JSON]
                            domainCustom = oldRow[4] || '';
                            plan = oldRow[5] || 'PRO';
                            status = oldRow[6] || 'ACTIVE';
                            adminEmail = oldRow[7] || '';
                            if (String(oldRow[8]).startsWith('1.') || String(oldRow[8]) === '1.0.0' || String(oldRow[8]) === '1.3.0') {
                                schemaVersion = oldRow[8];
                                createdAt = oldRow[9] || createdAt;
                                configJson = oldRow[10] || oldRow[9] || '{}';
                            } else {
                                createdAt = oldRow[8] || createdAt;
                                configJson = oldRow[9] || '{}';
                            }
                        }

                        // Auto-healer khusus tenant default & asnawiyyah
                        if (tenantId === 'default') {
                            if (!driveFolderId) driveFolderId = '13aB6bcifdQiec5304Rd5dOGaKYJHHM1Q';
                            if (!fotoFolderId) fotoFolderId = '1hmYZafYjvZUbZGaC-281A96rlLdO5nTR';
                        } else if (tenantId === 'asnawiyyah') {
                            if (!driveFolderId) driveFolderId = '18bHiIDNCg3b04v7fQ7-ulvCSLCued4UY';
                            if (!fotoFolderId) fotoFolderId = '18bHiIDNCg3b04v7fQ7-ulvCSLCued4UY';
                        }

                        remappedRows.push([
                            tenantId,
                            namaLembaga,
                            spreadsheetId,
                            driveFolderId,
                            fotoFolderId,
                            this.formatTenantDomain(tenantId, domainCustom),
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
            var fotoCol = headers.indexOf('FOTO_FOLDER_ID');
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
                        driveFolderId: (row[driveCol] || (rowTenantId === 'default' ? '13aB6bcifdQiec5304Rd5dOGaKYJHHM1Q' : (rowTenantId === 'asnawiyyah' || cleanId === 'asnawiyyah' ? '18bHiIDNCg3b04v7fQ7-ulvCSLCued4UY' : ''))),
                        fotoFolderId: (fotoCol >= 0 && row[fotoCol] ? row[fotoCol] : (rowTenantId === 'default' ? '1hmYZafYjvZUbZGaC-281A96rlLdO5nTR' : (rowTenantId === 'asnawiyyah' || cleanId === 'asnawiyyah' ? '18bHiIDNCg3b04v7fQ7-ulvCSLCued4UY' : ''))),
                        domainCustom: this.formatTenantDomain(rowTenantId, rowDomain),
                        plan: row[planCol] || 'PRO',
                        status: String(row[statusCol] || 'ACTIVE').toUpperCase(),
                        adminEmail: row[emailCol] || '',
                        schemaVersion: (schemaCol >= 0 && row[schemaCol]) ? String(row[schemaCol]) : '1.3.0',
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
                tenantData.driveFolderId || (cleanId === 'default' ? '13aB6bcifdQiec5304Rd5dOGaKYJHHM1Q' : ''),
                tenantData.fotoFolderId || (cleanId === 'default' ? '1hmYZafYjvZUbZGaC-281A96rlLdO5nTR' : ''),
                computedDomain,
                tenantData.plan || 'PRO',
                String(tenantData.status || 'ACTIVE').toUpperCase(),
                tenantData.adminEmail || '',
                tenantData.schemaVersion || '1.3.0',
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
         * Update fotoFolderId tenant di MASTER_TENANTS
         */
        updateTenantFotoFolderId: function (tenantId, fotoFolderId) {
            if (!tenantId || !fotoFolderId) return false;
            var cleanId = String(tenantId).trim().toLowerCase();
            var sheet = this.ensureMasterTenantsSheet();
            if (!sheet) return false;

            var values = sheet.getDataRange().getValues();
            if (values.length <= 1) return false;

            var headers = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
            var tenantIdCol = headers.indexOf('TENANT_ID');
            var fotoCol = headers.indexOf('FOTO_FOLDER_ID');
            if (tenantIdCol < 0 || fotoCol < 0) return false;

            for (var i = 1; i < values.length; i++) {
                if (String(values[i][tenantIdCol] || '').trim().toLowerCase() === cleanId) {
                    sheet.getRange(i + 1, fotoCol + 1).setValue(fotoFolderId);
                    try {
                        CacheService.getScriptCache().remove('khodim:t:master_registry:' + cleanId);
                    } catch (eRem) {}
                    return true;
                }
            }
            return false;
        },

        /**
         * Mengambil atau membuat subfolder "Foto Profil Santri" atau "Foto Profil Pegawai" untuk tenant
         * @param {Object} tenantContext
         * @param {string} [category] 'santri' | 'pegawai'
         */
        getTenantFotoFolder: function (tenantContext, category) {
            var cat = String(category || 'santri').trim().toLowerCase();
            var isPegawai = (cat === 'pegawai' || cat === 'foto profil pegawai');
            var targetFolderName = isPegawai ? 'Foto Profil Pegawai' : 'Foto Profil Santri';

            var tenantId = 'default';
            if (tenantContext && tenantContext.tenantId) {
                tenantId = String(tenantContext.tenantId).trim().toLowerCase();
            }

            // 1. Cek config tenant
            var cfg = this.getTenantConfig(tenantId);

            // Khusus santri, jika ada fotoFolderId langsung di context / config
            if (!isPegawai) {
                if (tenantContext && tenantContext.fotoFolderId) {
                    try {
                        return DriveApp.getFolderById(tenantContext.fotoFolderId);
                    } catch (e1) {}
                }
                if (cfg && cfg.fotoFolderId) {
                    try {
                        return DriveApp.getFolderById(cfg.fotoFolderId);
                    } catch (e2) {}
                }
            } else {
                if (tenantContext && tenantContext.pegawaiFotoFolderId) {
                    try {
                        return DriveApp.getFolderById(tenantContext.pegawaiFotoFolderId);
                    } catch (e1p) {}
                }
                if (cfg && cfg.pegawaiFotoFolderId) {
                    try {
                        return DriveApp.getFolderById(cfg.pegawaiFotoFolderId);
                    } catch (e2p) {}
                }
            }

            // 2. Ambil dari root driveFolderId tenant, cari atau buat subfolder targetFolderName
            var rootDriveId = (cfg && cfg.driveFolderId) || (tenantContext && tenantContext.driveFolderId);
            if (!rootDriveId) {
                // Fallback ke master folder Khodim.com
                rootDriveId = '13aB6bcifdQiec5304Rd5dOGaKYJHHM1Q';
            }

            if (rootDriveId) {
                try {
                    var rootFolder = DriveApp.getFolderById(rootDriveId);
                    var subIter = rootFolder.getFoldersByName(targetFolderName);
                    var subFolder = null;
                    if (subIter.hasNext()) {
                        subFolder = subIter.next();
                    } else {
                        subFolder = rootFolder.createFolder(targetFolderName);
                        try {
                            subFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
                        } catch (eShare) {}
                    }
                    if (subFolder) {
                        if (!isPegawai) {
                            try {
                                this.updateTenantFotoFolderId(tenantId, subFolder.getId());
                            } catch (eUpd) {}
                        }
                        return subFolder;
                    }
                } catch (e3) {}
            }

            // 3. Fallback jika masih belum didapat
            try {
                var mainRoot = DriveApp.getFolderById('13aB6bcifdQiec5304Rd5dOGaKYJHHM1Q');
                var fIter = mainRoot.getFoldersByName(targetFolderName);
                if (fIter.hasNext()) return fIter.next();
                var fallbackSub = mainRoot.createFolder(targetFolderName);
                try {
                    fallbackSub.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
                } catch (eSh) {}
                return fallbackSub;
            } catch (eLast) {
                if (!isPegawai) {
                    try {
                        return DriveApp.getFolderById('1hmYZafYjvZUbZGaC-281A96rlLdO5nTR');
                    } catch (eDef) {}
                }
            }

            return null;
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
                fotoFolderId: tenantConfig.fotoFolderId,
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
                'NIS', 'NIK', 'Nama Lengkap', 'Jenis(L/P)', 'Foto Profil', 'Kategori', 'Asrama/Kamar', 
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

            var sesiSheet = newSpreadsheet.getSheetByName('DB_Tahfidz_Sesi') || newSpreadsheet.insertSheet('DB_Tahfidz_Sesi');
            headerStyle(sesiSheet, ['ID_SESI', 'NAMA_SESI', 'JENIS_SESI', 'JAM_MULAI', 'JAM_SELESAI', 'HARI_AKTIF', 'STATUS_AKTIF', 'URUTAN']);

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
            } catch (eLock) {}            var journal = {
                tenantId: null,
                tenantFolderId: null,
                fotoFolderId: null,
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
                                    driveFolderId: existingCfg.driveFolderId,
                                    fotoFolderId: existingCfg.fotoFolderId,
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
                    fotoFolderId: '',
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

                // 4. Resolusi Root Folder Drive & Pembuatan Folder Tenant & Subfolder Foto Profil Santri & Pegawai
                var rootDrive = this.resolveTenantsRootFolder();
                var tenantFolder = rootDrive.tenantsFolder.createFolder(generatedTenantId);
                journal.tenantFolderId = tenantFolder.getId();

                var fotoFolder = tenantFolder.createFolder('Foto Profil Santri');
                try {
                    fotoFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
                } catch (eShSantri) {}
                journal.fotoFolderId = fotoFolder.getId();

                var fotoPegawaiFolder = tenantFolder.createFolder('Foto Profil Pegawai');
                try {
                    fotoPegawaiFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
                } catch (eShPeg) {}
                journal.fotoPegawaiFolderId = fotoPegawaiFolder.getId();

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
                    fotoFolderId: journal.fotoFolderId,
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
                    fotoFolderId: journal.fotoFolderId,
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

                if (journal.fotoFolderId) {
                    try {
                        DriveApp.getFolderById(journal.fotoFolderId).setTrashed(true);
                    } catch (eTrashFoto) {}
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

            if (!namaLembaga || !adminEmail) {
                return { success: false, message: "Nama lembaga dan email administrator wajib diisi." };
            }

            var rootDrive = this.resolveTenantsRootFolder();
            var generatedTenantId = requestedId || this.generateTenantId({ namaLembaga: namaLembaga });
            var domainCustom = MasterTenantsConfig.formatTenantDomain(generatedTenantId, params.subdomain);

            // Daftarkan dengan status PENDING_APPROVAL
            var registered = MasterTenantsConfig.registerOrUpdateTenant({
                tenantId: generatedTenantId,
                namaLembaga: namaLembaga,
                spreadsheetId: '',
                driveFolderId: '',
                fotoFolderId: '',
                domainCustom: domainCustom,
                plan: params.plan || 'PRO',
                status: 'PENDING_APPROVAL',
                adminEmail: adminEmail,
                schemaVersion: this.SCHEMA_VERSION,
                createdAt: new Date().toISOString(),
                config: {
                    adminName: adminName,
                    adminPhone: adminPhone,
                    passwordHash: KhodimSecurity.SessionTokenService.hashPassword(password || '123456'),
                    city: city,
                    province: province,
                    submittedAt: new Date().toISOString()
                }
            });

            return {
                success: true,
                status: 'PENDING_APPROVAL',
                tenantId: generatedTenantId,
                namaLembaga: namaLembaga,
                domainCustom: domainCustom,
                message: "Pendaftaran lembaga '" + namaLembaga + "' berhasil dikirim. Menunggu persetujuan Super Admin."
            };
        },

        /**
         * Super Admin Onboarding Approval & Automatic Provisioning Pipeline
         */
        approveTenantRegistration: function (tenantId) {
            if (!tenantId) throw new Error("tenantId is required.");
            var cleanId = String(tenantId).trim().toLowerCase();

            var tenantCfg = MasterTenantsConfig.getTenantConfig(cleanId);
            if (!tenantCfg) throw new Error("Tenant '" + cleanId + "' tidak ditemukan.");
            if (tenantCfg.status !== 'PENDING_APPROVAL') {
                return { success: false, message: "Tenant status is '" + tenantCfg.status + "', expected PENDING_APPROVAL." };
            }

            var cfg = tenantCfg.config || {};
            var provResult = this.provisionTenant({
                tenantId: cleanId,
                institution: {
                    name: tenantCfg.namaLembaga,
                    city: cfg.city || '',
                    province: cfg.province || '',
                    address: cfg.address || '',
                    phone: cfg.adminPhone || ''
                },
                account: {
                    name: cfg.adminName || ('Admin ' + tenantCfg.namaLembaga),
                    email: tenantCfg.adminEmail,
                    phone: cfg.adminPhone || '',
                    password: cfg.passwordHash || '123456'
                },
                plan: tenantCfg.plan,
                domainCustom: tenantCfg.domainCustom
            });

            return provResult;
        },

        /**
         * Setup & Seed Dedicated Demo Database Spreadsheet
         */
        setupDedicatedDemoDatabase: setupDedicatedDemoDatabase,

        /**
         * Setup & Provision Super Admin Master Tenant Database
         */
        setupMasterTenantDatabase: setupMasterTenantDatabase,

        /**
         * KHODIM HQ Control Plane APIs
         */
        getMasterControlPlaneData: getMasterControlPlaneData,
        setTenantStatus: setTenantStatus,
        setTenantPlan: setTenantPlan,
        generateImpersonationToken: generateImpersonationToken
    };

    /**
     * SchemaMigrationService
     * Mengelola sinkronisasi dan migrasi skema tabel/kolom kanonikal multi-tenant.
     * Mencegah ketidaksinkronan kolom (seperti NIK, FOTO_PROFIL) antar database tenant.
     */
    var SchemaMigrationService = {
        /**
         * 25 Tabel Kanonikal & Header Standar KHODIM SaaS
         */
        CANONICAL_TABLES: {
            'DB_Data_Pesantren': ['ID', 'NAMA_PESANTREN', 'ALAMAT', 'KOTA', 'PROVINSI', 'NO_TELP', 'EMAIL', 'WEBSITE', 'NSPP', 'LOGO_URL', 'KOP_SURAT_URL', 'PIMPINAN_NAMA', 'PIMPINAN_GELAR', 'BENDAHARA_NAMA', 'SEKRETARIS_NAMA', 'ZONA_WAKTU', 'MATA_UANG', 'UPDATED_AT'],
            'DB_USERS': ['ID_PENGGUNA', 'NAMA_LENGKAP', 'USERNAME', 'PASSWORD_HASH', 'ROLE', 'EMAIL', 'NO_HP', 'STATUS', 'TERAKHIR_LOGIN', 'DIBUAT_PADA'],
            'DB_ROLES': ['ID_ROLE', 'NAMA_ROLE', 'DESKRIPSI', 'DAFTAR_IZIN', 'STATUS', 'DIBUAT_PADA'],
            'Data_Santri': ['NIS', 'NIK', 'Nama Lengkap', 'Jenis(L/P)', 'Foto Profil', 'Kategori', 'Asrama/Kamar', 'Tingkatan Al-Qur\'an', 'Tingkatan Diniyah', 'Tingkatan Formal', 'Tahun Masuk', 'Tempat Lahir', 'Tanggal Lahir', 'Jalan RT/RW', 'Desa/Kelurahan', 'Kecamatan', 'Kab/Kota', 'Provinsi', 'Nama Wali', 'Nomor WA Wali', 'Status'],
            'DB_Tahfidz': ['ID_RECORD', 'TANGGAL', 'WAKTU_SESI', 'NIS', 'NAMA_SANTRI', 'KELAS', 'HALAQAH', 'JUZ', 'SURAH', 'AYAT_HALAMAN', 'TIPE_SETORAN', 'STATUS_KELANCARAN', 'NILAI_TAJWID', 'MUHAFIZ', 'CATATAN'],
            'DB_Tahfidz_Halaqah': ['ID_HALAQAH', 'NAMA_HALAQAH', 'KATEGORI', 'ID_MUHAFIZ', 'NAMA_MUHAFIZ', 'TARGET_PROGRAM', 'DAFTAR_NIS_SANTRI'],
            'DB_Tahfidz_Target': ['NIS', 'NAMA_SANTRI', 'TARGET_CAPAIAN', 'DEADLINE_TARGET'],
            'DB_Tahfidz_Sesi': ['ID_SESI', 'NAMA_SESI', 'JENIS_SESI', 'JAM_MULAI', 'JAM_SELESAI', 'HARI_AKTIF', 'STATUS_AKTIF', 'URUTAN'],
            'DB_Gedung': ['ID_GEDUNG', 'NAMA_GEDUNG', 'TIPE', 'JUMLAH_LANTAI', 'STATUS'],
            'DB_Kamar': ['ID_KAMAR', 'ID_GEDUNG', 'NAMA_KAMAR', 'LANTAI', 'TIPE_KAMAR', 'KAPASITAS', 'STATUS'],
            'DB_Pegawai': ['ID_PEGAWAI', 'NIP', 'NIK', 'NAMA_LENGKAP', 'JENIS_KELAMIN', 'JABATAN', 'STATUS_KEPEGAWAIAN', 'PENDIDIKAN_TERAKHIR', 'NO_HP', 'EMAIL', 'ALAMAT', 'TANGGAL_MASUK', 'STATUS_AKTIF', 'FOTO_PROFIL'],
            'Absensi': ['ID', 'Tanggal', 'Waktu', 'NIS', 'Nama', 'Kelas/Kamar', 'Kategori', 'Kegiatan', 'Status', 'Keterangan'],
            'DB_PSB_Gelombang': ['ID Gelombang', 'Nama Gelombang', 'Kategori', 'Tanggal Buka', 'Tanggal Tutup', 'Target Kuota', 'Status'],
            'DB_PSB_Pendaftar': ['NO_PENDAFTARAN', 'GELOMBANG', 'KATEGORI_PENDAFTARAN', 'JALUR', 'NISN', 'NIK', 'NAMA_LENGKAP', 'JENIS_KELAMIN', 'TEMPAT_LAHIR', 'TANGGAL_LAHIR', 'ALAMAT', 'NAMA_WALI', 'NO_HP_WALI', 'STATUS_PENDAFTARAN', 'STATUS_BERKAS', 'NILAI_TES', 'STATUS_KELULUSAN', 'TANGGAL_DAFTAR'],
            'DB_Izin_Santri': ['ID_IZIN', 'NIS', 'NAMA_SANTRI', 'KAMAR', 'ALASAN_IZIN', 'TANGGAL_MULAI', 'TANGGAL_SELESAI', 'STATUS_PERSETUJUAN', 'STATUS_KEPULANGAN', 'PENYETUJU', 'CATATAN_PENOLAKAN', 'TANGGAL_KEMBALI_REAL', 'CATATAN_KEMBALI'],
            'DB_Pelanggaran_Santri': ['ID_PELANGGARAN', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'KAMAR', 'KODE_PASAL', 'JENIS_PELANGGARAN', 'POIN', 'SANKSI_TAZIR', 'STATUS_HUKUMAN', 'PETUGAS_PENCATAT', 'CATATAN'],
            'DB_Kesehatan_Santri': ['ID_REKAM_MEDIS', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'KAMAR', 'KELUHAN', 'DIAGNOSIS', 'TINDAKAN_OBAT', 'STATUS_RAWAT', 'TENAGA_MEDIS', 'CATATAN'],
            'Master_Peraturan': ['KODE_PASAL', 'KATEGORI', 'NAMA_PELANGGARAN', 'POIN', 'SANKSI_STANDAR', 'TINGKAT_PEMBINA', 'STATUS_AKTIF'],
            'Master_Absensi': ['ID_KEBIJAKAN', 'NAMA_SESI', 'WAKTU_MULAI', 'WAKTU_SELESAI', 'TOLERANSI_MENIT', 'HARI_AKTIF', 'STATUS'],
            'Master_Ambang_SP': ['TINGKAT_SP', 'AMBANG_POIN_MIN', 'AMBANG_POIN_MAX', 'KONSEKUENSI', 'PEJABAT_PENANDATANGAN'],
            'DB_Alumni': ['ID_ALUMNI', 'NIS', 'NAMA_LENGKAP', 'JENIS_KELAMIN', 'TAHUN_MASUK', 'ANGKATAN_LULUS', 'STATUS_AKTIVITAS', 'LEMBAGA_KAMPUS_KANTOR', 'JURUSAN_POSISI', 'ALAMAT_SEKARANG', 'NO_WA', 'EMAIL', 'CATATAN'],
            'DB_Legalisir_Alumni': ['ID_PERMOHONAN', 'ID_ALUMNI', 'NAMA_ALUMNI', 'JUMLAH_LEMBAR', 'STATUS_PERMOHONAN', 'TANGGAL_PENGAJUAN', 'TANGGAL_SELESAI', 'NOMOR_RESI', 'CATATAN'],
            'DB_Riwayat_Mutasi': ['ID_MUTASI', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'TIPE_MUTASI', 'DARI', 'MENJADI', 'ALASAN', 'PETUGAS_EKSEKUTOR'],
            'DB_Jadwal': ['ID_JADWAL', 'TIPE', 'NAMA_KEGIATAN', 'KATEGORI', 'HARI', 'TANGGAL', 'WAKTU_MULAI', 'WAKTU_SELESAI', 'LOKASI', 'PJ', 'DESKRIPSI']
        },

        /**
         * Menyelaraskan skema pada satu spreadsheet tenant secara aman.
         * Menambahkan sheet yang belum ada & menyisipkan kolom yang kurang pada baris header.
         */
        syncTenantSpreadsheet: function (spreadsheetOrId) {
            var ss = typeof spreadsheetOrId === 'string' ? SpreadsheetApp.openById(spreadsheetOrId) : spreadsheetOrId;
            if (!ss) throw new Error("Spreadsheet tidak ditemukan.");

            var changes = {
                sheetsCreated: [],
                columnsAdded: []
            };

            var tables = SchemaMigrationService.CANONICAL_TABLES;
            for (var sheetName in tables) {
                if (!tables.hasOwnProperty(sheetName)) continue;
                var canonicalHeaders = tables[sheetName];
                var sheet = ss.getSheetByName(sheetName);

                if (!sheet) {
                    sheet = ss.insertSheet(sheetName);
                    sheet.getRange(1, 1, 1, canonicalHeaders.length).setValues([canonicalHeaders]);
                    sheet.getRange(1, 1, 1, canonicalHeaders.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                    sheet.setFrozenRows(1);
                    changes.sheetsCreated.push(sheetName);
                } else {
                    var lastCol = sheet.getLastColumn();
                    if (lastCol === 0) {
                        sheet.getRange(1, 1, 1, canonicalHeaders.length).setValues([canonicalHeaders]);
                        sheet.getRange(1, 1, 1, canonicalHeaders.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                        sheet.setFrozenRows(1);
                        changes.columnsAdded.push(sheetName + ' (All Headers Initialized)');
                    } else {
                        var existingHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
                            return String(h || '').trim();
                        });
                        var existingHeadersUpper = existingHeaders.map(function (h) {
                            return h.toUpperCase();
                        });

                        var missingHeaders = [];
                        for (var c = 0; c < canonicalHeaders.length; c++) {
                            var canonicalCol = canonicalHeaders[c];
                            if (existingHeadersUpper.indexOf(canonicalCol.toUpperCase()) === -1) {
                                missingHeaders.push(canonicalCol);
                            }
                        }

                        if (missingHeaders.length > 0) {
                            var startInsertCol = lastCol + 1;
                            sheet.getRange(1, startInsertCol, 1, missingHeaders.length).setValues([missingHeaders]);
                            sheet.getRange(1, startInsertCol, 1, missingHeaders.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                            changes.columnsAdded.push(sheetName + ' (+' + missingHeaders.join(', ') + ')');
                        }
                    }
                }
            }

            return {
                success: true,
                spreadsheetId: ss.getId(),
                spreadsheetName: ss.getName(),
                changes: changes
            };
        },

        /**
         * Sinkronisasi skema untuk tenant sesi aktif
         */
        syncCurrentTenant: function (sessionToken) {
            try {
                var ctx = sessionToken ? TenantResolver.resolve({ sessionToken: sessionToken }) : null;
                var ssId = ctx ? ctx.spreadsheetId : null;
                if (!ssId) {
                    var defaultCfg = MasterTenantsConfig.getTenantConfig('default');
                    ssId = defaultCfg ? defaultCfg.spreadsheetId : null;
                }
                if (!ssId) throw new Error("Tenant spreadsheet tidak dapat di-resolve.");
                return SchemaMigrationService.syncTenantSpreadsheet(ssId);
            } catch (err) {
                return { success: false, message: err.toString() };
            }
        },

        /**
         * Sinkronisasi skema ke SELURUH tenant aktif di MASTER_TENANTS
         */
        syncAllTenants: function () {
            try {
                var masterSs = MasterTenantsConfig.getMasterSpreadsheet();
                var tenantSheet = masterSs.getSheetByName('MASTER_TENANTS');
                if (!tenantSheet) throw new Error("Sheet MASTER_TENANTS tidak ditemukan.");

                var values = tenantSheet.getDataRange().getValues();
                var headers = values[0].map(function (h) { return String(h).trim().toUpperCase(); });
                var idCol = headers.indexOf('TENANT_ID');
                var ssCol = headers.indexOf('SPREADSHEET_ID');
                var statusCol = headers.indexOf('STATUS');

                var results = [];
                for (var r = 1; r < values.length; r++) {
                    var tId = String(values[r][idCol] || '').trim();
                    var ssId = String(values[r][ssCol] || '').trim();
                    var status = String(values[r][statusCol] || '').trim().toUpperCase();

                    if (!tId || !ssId || status !== 'ACTIVE') continue;

                    try {
                        var syncRes = SchemaMigrationService.syncTenantSpreadsheet(ssId);
                        results.push({
                            tenantId: tId,
                            success: true,
                            changes: syncRes.changes
                        });
                    } catch (eSync) {
                        results.push({
                            tenantId: tId,
                            success: false,
                            error: eSync.message
                        });
                    }
                }

                return {
                    success: true,
                    totalTenantsSynced: results.length,
                    details: results,
                    timestamp: new Date().toISOString()
                };
            } catch (err) {
                return { success: false, message: err.toString() };
            }
        },

        /**
         * Sinkronisasi Akun Pengguna Wali Santri dari Sheet Data_Santri ke Sheet DB_USERS
         * @param {string} targetTenantId (opsional, default: tenant konteks atau 'default')
         * @returns {Object} Hasil sinkronisasi dan daftar akun yang dibuat/diperbarui
         */
        syncWaliAccountsFromDataSantri: function (targetTenantId) {
            try {
                var cleanId = String(targetTenantId || 'default').trim().toLowerCase();
                var ss = null;
                var namaLembaga = 'Pondok Pesantren';

                if (cleanId === 'default' || cleanId === 'master') {
                    ss = MasterTenantsConfig.getMasterSpreadsheet();
                    namaLembaga = 'Pondok Pesantren Demo Utama';
                } else {
                    var tenantConfig = MasterTenantsConfig.getTenantConfig(cleanId);
                    if (!tenantConfig || !tenantConfig.spreadsheetId) {
                        return { success: false, message: "Konfigurasi tenant '" + cleanId + "' tidak ditemukan." };
                    }
                    ss = SpreadsheetApp.openById(tenantConfig.spreadsheetId);
                    namaLembaga = tenantConfig.namaLembaga || cleanId;
                }

                if (!ss) {
                    return { success: false, message: "Tidak dapat membuka spreadsheet untuk tenant: " + cleanId };
                }

                var santriSheet = ss.getSheetByName('Data_Santri');
                if (!santriSheet) {
                    return { success: false, message: "Sheet 'Data_Santri' tidak ditemukan pada database " + cleanId };
                }

                var userSheet = ss.getSheetByName('DB_USERS');
                if (!userSheet) {
                    userSheet = ss.insertSheet('DB_USERS');
                }

                var userHeaders = [
                    'USER_ID', 'NAMA_LENGKAP', 'JABATAN', 'EMAIL', 'NO_WA',
                    'PASSWORD', 'ROLE', 'PAKET_PILIHAN', 'STATUS_AKUN',
                    'LEMBAGA_ID', 'NAMA_LEMBAGA', 'SUBDOMAIN_SLUG',
                    'ALAMAT_PONDOK', 'KOTA_KABUPATEN', 'ESTIMASI_SANTRI'
                ];

                var userRange = userSheet.getDataRange();
                var userValues = userRange.getValues();
                var userH = (userValues.length > 0 && userValues[0]) ? userValues[0].map(function(h){ return String(h).trim().toUpperCase(); }) : [];

                if (userValues.length === 0 || userH.length === 0 || !userH[0]) {
                    userSheet.getRange(1, 1, 1, userHeaders.length).setValues([userHeaders]);
                    userSheet.getRange(1, 1, 1, userHeaders.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                    userSheet.setFrozenRows(1);
                    userValues = [userHeaders];
                    userH = userHeaders;
                }

                // Helper cari index kolom
                var getColIdx = function(aliases) {
                    for (var a = 0; a < aliases.length; a++) {
                        var idx = userH.indexOf(aliases[a]);
                        if (idx >= 0) return idx;
                    }
                    return -1;
                };

                var uIdCol = getColIdx(['USER_ID', 'ID_PENGGUNA', 'ID']);
                var uNamaCol = getColIdx(['NAMA_LENGKAP', 'NAMA_PENGGUNA', 'NAMA']);
                var uJabatanCol = getColIdx(['JABATAN', 'TITLE']);
                var uEmailCol = getColIdx(['EMAIL']);
                var uWaCol = getColIdx(['NO_WA', 'NO_HP', 'NOMOR_WA']);
                var uPassCol = getColIdx(['PASSWORD', 'KATA_SANDI', 'PASSWORD_HASH']);
                var uRoleCol = getColIdx(['ROLE']);
                var uPaketCol = getColIdx(['PAKET_PILIHAN', 'PAKET']);
                var uStatusCol = getColIdx(['STATUS_AKUN', 'STATUS']);
                var uLembagaIdCol = getColIdx(['LEMBAGA_ID', 'TENANT_ID']);
                var uNamaLembagaCol = getColIdx(['NAMA_LEMBAGA', 'LEMBAGA']);
                var uSlugCol = getColIdx(['SUBDOMAIN_SLUG', 'SLUG']);

                // Bersihkan baris USR-WALI yang sebelumnya salah kolom jika ada
                if (userValues.length > 1 && uIdCol >= 0) {
                    for (var delIdx = userValues.length - 1; delIdx >= 1; delIdx--) {
                        var rowId = String(userValues[delIdx][uIdCol] || '');
                        if (rowId.indexOf('USR-WALI-') === 0) {
                            userSheet.deleteRow(delIdx + 1);
                        }
                    }
                    // Refresh data user setelah pembersihan
                    userValues = userSheet.getDataRange().getValues();
                }

                var santriValues = santriSheet.getDataRange().getValues();
                if (santriValues.length <= 1) {
                    return { success: false, message: "Data_Santri masih kosong. Tambahkan data santri terlebih dahulu." };
                }

                var santriH = santriValues[0].map(function(h){ return String(h).trim().toUpperCase(); });
                var sNisCol = santriH.indexOf('NIS');
                var sNamaCol = santriH.indexOf('NAMA LENGKAP') >= 0 ? santriH.indexOf('NAMA LENGKAP') : santriH.indexOf('NAMA_LENGKAP');
                var sWaliCol = santriH.indexOf('NAMA WALI') >= 0 ? santriH.indexOf('NAMA WALI') : santriH.indexOf('NAMA_WALI');
                var sWaWaliCol = santriH.indexOf('NOMOR WA WALI') >= 0 ? santriH.indexOf('NOMOR WA WALI') : (santriH.indexOf('NO_HP_WALI') >= 0 ? santriH.indexOf('NO_HP_WALI') : santriH.indexOf('NO WA WALI'));
                var sStatusCol = santriH.indexOf('STATUS') >= 0 ? santriH.indexOf('STATUS') : santriH.indexOf('STATUS_SANTRI');

                var createdAccounts = [];
                var rowsToAppend = [];
                var defaultPassword = 'wali123';

                for (var i = 1; i < santriValues.length; i++) {
                    var sRow = santriValues[i];
                    var nis = String(sNisCol >= 0 ? sRow[sNisCol] : '').trim();
                    if (!nis) continue;

                    var namaSantri = String(sNamaCol >= 0 ? sRow[sNamaCol] : '').trim();
                    var namaWali = String(sWaliCol >= 0 ? sRow[sWaliCol] : '').trim();
                    var waWali = String(sWaWaliCol >= 0 ? sRow[sWaWaliCol] : '').replace(/[^0-9]/g, '').trim();

                    if (!namaWali && !waWali) {
                        namaWali = 'Wali dari ' + (namaSantri || ('NIS ' + nis));
                    }

                    var cleanWa = waWali || ('0812' + (nis.length < 8 ? (nis + '0000').slice(0, 8) : nis.slice(-8)));
                    var emailWali = 'wali.' + nis.toLowerCase() + '@khodim.com';
                    var userIdWali = 'USR-WALI-' + nis;
                    var jabatanStr = 'Wali Santri (' + (namaSantri || ('NIS ' + nis)) + ')';

                    // Bangun baris baru secara dinamis sesuai panjang kolom userH
                    var newRow = new Array(userH.length);
                    for (var c = 0; c < userH.length; c++) {
                        newRow[c] = '';
                    }

                    if (uIdCol >= 0) newRow[uIdCol] = userIdWali;
                    if (uNamaCol >= 0) newRow[uNamaCol] = namaWali;
                    if (uJabatanCol >= 0) newRow[uJabatanCol] = jabatanStr;
                    if (uEmailCol >= 0) newRow[uEmailCol] = emailWali;
                    if (uWaCol >= 0) newRow[uWaCol] = cleanWa;
                    if (uPassCol >= 0) newRow[uPassCol] = defaultPassword;
                    if (uRoleCol >= 0) newRow[uRoleCol] = 'WALI_SANTRI';
                    if (uPaketCol >= 0) newRow[uPaketCol] = 'Coba Demo';
                    if (uStatusCol >= 0) newRow[uStatusCol] = 'ACTIVE';
                    if (uLembagaIdCol >= 0) newRow[uLembagaIdCol] = cleanId;
                    if (uNamaLembagaCol >= 0) newRow[uNamaLembagaCol] = namaLembaga;
                    if (uSlugCol >= 0) newRow[uSlugCol] = cleanId;

                    rowsToAppend.push(newRow);
                    createdAccounts.push({
                        nis: nis,
                        namaSantri: namaSantri,
                        namaWali: namaWali,
                        userId: userIdWali,
                        email: emailWali,
                        username: cleanWa || ('wali.' + nis.toLowerCase()),
                        noWa: cleanWa,
                        password: defaultPassword,
                        role: 'WALI_SANTRI',
                        jabatan: jabatanStr,
                        status: 'ACTIVE',
                        action: 'CREATED'
                    });
                }

                if (rowsToAppend.length > 0) {
                    userSheet.getRange(userSheet.getLastRow() + 1, 1, rowsToAppend.length, userH.length).setValues(rowsToAppend);
                }

                return {
                    success: true,
                    message: "Berhasil menyinkronkan " + createdAccounts.length + " akun Wali Santri ke sheet DB_USERS!",
                    tenantId: cleanId,
                    totalAccounts: createdAccounts.length,
                    accounts: createdAccounts
                };
            } catch (err) {
                Logger.log("[syncWaliAccountsFromDataSantri ERROR]: " + err.toString());
                return { success: false, message: err.toString() };
            }
        },

        /**
         * Inisialisasi Otomatis Sheet DB_ROLES dengan 6 Role Standar
         */
        seedStandardRoles: function (targetTenantId) {
            try {
                var cleanId = String(targetTenantId || 'default').trim().toLowerCase();
                var ss = null;
                if (cleanId === 'default' || cleanId === 'master') {
                    ss = MasterTenantsConfig.getMasterSpreadsheet();
                } else {
                    var tenantConfig = MasterTenantsConfig.getTenantConfig(cleanId);
                    if (!tenantConfig || !tenantConfig.spreadsheetId) return { success: false, message: "Tenant config not found." };
                    ss = SpreadsheetApp.openById(tenantConfig.spreadsheetId);
                }
                if (!ss) return { success: false, message: "Spreadsheet not found." };

                var roleSheet = ss.getSheetByName('DB_ROLES') || ss.insertSheet('DB_ROLES');
                var roleHeaders = ['ROLE_ID', 'ROLE_NAME', 'DESCRIPTION', 'BADGE', 'CATEGORY', 'ICON', 'PERMISSIONS_JSON', 'IS_SYSTEM', 'CREATED_AT'];
                
                var rValues = roleSheet.getDataRange().getValues();
                if (rValues.length === 0 || !rValues[0] || !rValues[0][0]) {
                    roleSheet.getRange(1, 1, 1, roleHeaders.length).setValues([roleHeaders]);
                    roleSheet.getRange(1, 1, 1, roleHeaders.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                    roleSheet.setFrozenRows(1);
                    rValues = [roleHeaders];
                }

                var defaultRoles = [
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
                        permissions: (typeof KhodimSecurity !== 'undefined' && KhodimSecurity.RBACGuard) ? KhodimSecurity.RBACGuard.rolePermissions['ADMIN_KESANTRIAN'] : [],
                        isSystem: true
                    },
                    {
                        roleId: 'ADMIN_KEUANGAN',
                        roleName: 'Bendahara',
                        badge: 'Finansial',
                        category: 'FINANSIAL',
                        description: 'Fokus pada pengelolaan SPP, donasi, laporan keuangan pesantren, dan pengeluaran.',
                        icon: 'payments',
                        permissions: (typeof KhodimSecurity !== 'undefined' && KhodimSecurity.RBACGuard) ? KhodimSecurity.RBACGuard.rolePermissions['ADMIN_KEUANGAN'] : [],
                        isSystem: true
                    },
                    {
                        roleId: 'USTADZ',
                        roleName: 'Ustadz / Pengajar',
                        badge: 'Akademik',
                        category: 'AKADEMIK',
                        description: 'Akses input nilai rapor, hafalan tahfidz, sorogan, dan absensi kelas santri.',
                        icon: 'menu_book',
                        permissions: (typeof KhodimSecurity !== 'undefined' && KhodimSecurity.RBACGuard) ? KhodimSecurity.RBACGuard.rolePermissions['USTADZ'] : [],
                        isSystem: true
                    },
                    {
                        roleId: 'PIMPINAN',
                        roleName: 'Pimpinan / Pengasuh',
                        badge: 'Eksekutif',
                        category: 'EKSEKUTIF',
                        description: 'Akses dasbor eksekutif, laporan global, dan perizinan kepulangan santri.',
                        icon: 'local_police',
                        permissions: (typeof KhodimSecurity !== 'undefined' && KhodimSecurity.RBACGuard) ? KhodimSecurity.RBACGuard.rolePermissions['PIMPINAN'] : [],
                        isSystem: true
                    },
                    {
                        roleId: 'WALI_SANTRI',
                        roleName: 'Wali Santri',
                        badge: 'Eksternal',
                        category: 'EKSTERNAL',
                        description: 'Akses terbatas aplikasi mobile untuk melihat tagihan, nilai, dan rekam jejak anak.',
                        icon: 'family_restroom',
                        permissions: (typeof KhodimSecurity !== 'undefined' && KhodimSecurity.RBACGuard) ? KhodimSecurity.RBACGuard.rolePermissions['WALI_SANTRI'] : [],
                        isSystem: true
                    }
                ];

                var existingRoleIds = {};
                var roleH = rValues[0].map(function(h){ return String(h).trim().toUpperCase(); });
                var idCol = roleH.indexOf('ROLE_ID');
                for (var r = 1; r < rValues.length; r++) {
                    var rid = String(rValues[r][idCol >= 0 ? idCol : 0] || '').trim().toUpperCase();
                    if (rid) existingRoleIds[rid] = true;
                }

                var rolesToAppend = [];
                var nowIso = new Date().toISOString();
                for (var d = 0; d < defaultRoles.length; d++) {
                    var def = defaultRoles[d];
                    if (!existingRoleIds[def.roleId]) {
                        rolesToAppend.push([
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
                }

                if (rolesToAppend.length > 0) {
                    roleSheet.getRange(roleSheet.getLastRow() + 1, 1, rolesToAppend.length, roleHeaders.length).setValues(rolesToAppend);
                }

                return { success: true, message: "Sheet DB_ROLES berhasil diinisialisasi dengan 6 Role Standar.", totalRoles: defaultRoles.length };
            } catch (err) {
                Logger.log("[seedStandardRoles error]: " + err);
                return { success: false, message: err.toString() };
            }
        },

        /**
         * Sinkronisasi Akun Ustadz & Pegawai dari DB_Pegawai ke DB_USERS
         */
        syncPegawaiAccountsFromDBPegawai: function (targetTenantId) {
            try {
                var cleanId = String(targetTenantId || 'default').trim().toLowerCase();
                var ss = null;
                var namaLembaga = 'Pondok Pesantren';

                if (cleanId === 'default' || cleanId === 'master') {
                    ss = MasterTenantsConfig.getMasterSpreadsheet();
                    namaLembaga = 'Pondok Pesantren Demo Utama';
                } else {
                    var tenantConfig = MasterTenantsConfig.getTenantConfig(cleanId);
                    if (!tenantConfig || !tenantConfig.spreadsheetId) {
                        return { success: false, message: "Konfigurasi tenant '" + cleanId + "' tidak ditemukan." };
                    }
                    ss = SpreadsheetApp.openById(tenantConfig.spreadsheetId);
                    namaLembaga = tenantConfig.namaLembaga || cleanId;
                }

                if (!ss) return { success: false, message: "Spreadsheet tidak ditemukan." };

                var pegawaiSheet = ss.getSheetByName('DB_Pegawai');
                if (!pegawaiSheet || pegawaiSheet.getLastRow() <= 1) {
                    return { success: true, message: "DB_Pegawai belum memiliki data atau masih kosong.", accounts: [] };
                }

                var userSheet = ss.getSheetByName('DB_USERS') || ss.insertSheet('DB_USERS');
                var userHeaders = [
                    'USER_ID', 'NAMA_LENGKAP', 'JABATAN', 'EMAIL', 'NO_WA',
                    'PASSWORD', 'ROLE', 'PAKET_PILIHAN', 'STATUS_AKUN',
                    'LEMBAGA_ID', 'NAMA_LEMBAGA', 'SUBDOMAIN_SLUG',
                    'ALAMAT_PONDOK', 'KOTA_KABUPATEN', 'ESTIMASI_SANTRI'
                ];

                var userRange = userSheet.getDataRange();
                var userValues = userRange.getValues();
                var userH = (userValues.length > 0 && userValues[0]) ? userValues[0].map(function(h){ return String(h).trim().toUpperCase(); }) : [];

                if (userValues.length === 0 || userH.length === 0 || !userH[0]) {
                    userSheet.getRange(1, 1, 1, userHeaders.length).setValues([userHeaders]);
                    userSheet.getRange(1, 1, 1, userHeaders.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                    userSheet.setFrozenRows(1);
                    userValues = [userHeaders];
                    userH = userHeaders;
                }

                var getColIdx = function(aliases) {
                    for (var a = 0; a < aliases.length; a++) {
                        var idx = userH.indexOf(aliases[a]);
                        if (idx >= 0) return idx;
                    }
                    return -1;
                };

                var uIdCol = getColIdx(['USER_ID', 'ID_PENGGUNA', 'ID']);
                var uNamaCol = getColIdx(['NAMA_LENGKAP', 'NAMA_PENGGUNA', 'NAMA']);
                var uJabatanCol = getColIdx(['JABATAN', 'TITLE']);
                var uEmailCol = getColIdx(['EMAIL']);
                var uWaCol = getColIdx(['NO_WA', 'NO_HP', 'NOMOR_WA']);
                var uPassCol = getColIdx(['PASSWORD', 'KATA_SANDI', 'PASSWORD_HASH']);
                var uRoleCol = getColIdx(['ROLE']);
                var uPaketCol = getColIdx(['PAKET_PILIHAN', 'PAKET']);
                var uStatusCol = getColIdx(['STATUS_AKUN', 'STATUS']);
                var uLembagaIdCol = getColIdx(['LEMBAGA_ID', 'TENANT_ID']);
                var uNamaLembagaCol = getColIdx(['NAMA_LEMBAGA', 'LEMBAGA']);
                var uSlugCol = getColIdx(['SUBDOMAIN_SLUG', 'SLUG']);

                var existingUserIds = {};
                for (var u = 1; u < userValues.length; u++) {
                    var uid = String(userValues[u][uIdCol >= 0 ? uIdCol : 0] || '').trim().toUpperCase();
                    var uEmail = String(userValues[u][uEmailCol >= 0 ? uEmailCol : 3] || '').trim().toLowerCase();
                    if (uid) existingUserIds[uid] = true;
                    if (uEmail) existingUserIds[uEmail] = true;
                }

                var pValues = pegawaiSheet.getDataRange().getValues();
                var pH = pValues[0].map(function(h){ return String(h).trim().toUpperCase(); });
                var pIdCol = pH.indexOf('ID_PEGAWAI') >= 0 ? pH.indexOf('ID_PEGAWAI') : (pH.indexOf('ID') >= 0 ? pH.indexOf('ID') : 0);
                var pNipCol = pH.indexOf('NIP') >= 0 ? pH.indexOf('NIP') : 1;
                var pNamaCol = pH.indexOf('NAMA_LENGKAP') >= 0 ? pH.indexOf('NAMA_LENGKAP') : (pH.indexOf('NAMA') >= 0 ? pH.indexOf('NAMA') : 2);
                var pJabatanCol = pH.indexOf('JABATAN') >= 0 ? pH.indexOf('JABATAN') : 7;
                var pNoHpCol = pH.indexOf('NO_HP') >= 0 ? pH.indexOf('NO_HP') : (pH.indexOf('NO_WA') >= 0 ? pH.indexOf('NO_WA') : 10);
                var pEmailCol = pH.indexOf('EMAIL') >= 0 ? pH.indexOf('EMAIL') : 11;
                var pStatusCol = pH.indexOf('STATUS_AKTIF') >= 0 ? pH.indexOf('STATUS_AKTIF') : (pH.indexOf('STATUS') >= 0 ? pH.indexOf('STATUS') : 12);

                var createdPegawaiAccounts = [];
                var rowsToAppend = [];
                var defaultPassword = 'khodim123';

                for (var p = 1; p < pValues.length; p++) {
                    var pRow = pValues[p];
                    var rawId = String(pRow[pIdCol] || '').trim();
                    var nip = String(pNipCol >= 0 ? pRow[pNipCol] : '').trim();
                    var nama = String(pNamaCol >= 0 ? pRow[pNamaCol] : '').trim();
                    if (!nama && !rawId) continue;

                    var stAktif = String(pStatusCol >= 0 ? pRow[pStatusCol] : 'Aktif').trim().toLowerCase();
                    if (stAktif === 'nonaktif' || stAktif === 'keluar') continue;

                    var userId = 'USR-PGW-' + (rawId.replace(/^PGW-?/i, '') || nip || p);
                    var email = String(pEmailCol >= 0 ? pRow[pEmailCol] : '').trim().toLowerCase();
                    if (!email) {
                        email = 'ustadz.' + (rawId.toLowerCase().replace(/[^a-z0-9]/g, '') || (nip || p)) + '@khodim.com';
                    }

                    if (existingUserIds[userId.toUpperCase()] || existingUserIds[email]) {
                        continue; // Sudah ada
                    }

                    var jabatan = String(pJabatanCol >= 0 ? pRow[pJabatanCol] : 'Ustadz / Pengajar').trim() || 'Ustadz / Pengajar';
                    var noWa = String(pNoHpCol >= 0 ? pRow[pNoHpCol] : '').replace(/[^0-9]/g, '').trim() || ('0812' + String(p + 1000).padStart(8, '0'));

                    // Tentukan Role berdasarkan Jabatan
                    var jabUpper = jabatan.toUpperCase();
                    var targetRole = 'USTADZ';
                    if (jabUpper.indexOf('PENGASUH') >= 0 || jabUpper.indexOf('PIMPINAN') >= 0 || jabUpper.indexOf('KYAI') >= 0 || jabUpper.indexOf('NYAI') >= 0) {
                        targetRole = 'PIMPINAN';
                    } else if (jabUpper.indexOf('BENDAHARA') >= 0 || jabUpper.indexOf('KEUANGAN') >= 0) {
                        targetRole = 'ADMIN_KEUANGAN';
                    } else if (jabUpper.indexOf('ADMIN') >= 0 || jabUpper.indexOf('TATA USAHA') >= 0 || jabUpper.indexOf('OPERASIONAL') >= 0) {
                        targetRole = 'ADMIN_KESANTRIAN';
                    }

                    var newRow = new Array(userH.length);
                    for (var c = 0; c < userH.length; c++) newRow[c] = '';

                    if (uIdCol >= 0) newRow[uIdCol] = userId;
                    if (uNamaCol >= 0) newRow[uNamaCol] = nama;
                    if (uJabatanCol >= 0) newRow[uJabatanCol] = jabatan;
                    if (uEmailCol >= 0) newRow[uEmailCol] = email;
                    if (uWaCol >= 0) newRow[uWaCol] = noWa;
                    if (uPassCol >= 0) newRow[uPassCol] = defaultPassword;
                    if (uRoleCol >= 0) newRow[uRoleCol] = targetRole;
                    if (uPaketCol >= 0) newRow[uPaketCol] = 'Coba Demo';
                    if (uStatusCol >= 0) newRow[uStatusCol] = 'ACTIVE';
                    if (uLembagaIdCol >= 0) newRow[uLembagaIdCol] = cleanId;
                    if (uNamaLembagaCol >= 0) newRow[uNamaLembagaCol] = namaLembaga;
                    if (uSlugCol >= 0) newRow[uSlugCol] = cleanId;

                    rowsToAppend.push(newRow);
                    createdPegawaiAccounts.push({
                        userId: userId,
                        namaLengkap: nama,
                        email: email,
                        noWa: noWa,
                        role: targetRole,
                        jabatan: jabatan,
                        status: 'ACTIVE'
                    });
                }

                if (rowsToAppend.length > 0) {
                    userSheet.getRange(userSheet.getLastRow() + 1, 1, rowsToAppend.length, userH.length).setValues(rowsToAppend);
                }

                return {
                    success: true,
                    message: "Berhasil menyinkronkan " + createdPegawaiAccounts.length + " akun Asatidz/Pegawai ke DB_USERS!",
                    totalAccounts: createdPegawaiAccounts.length,
                    accounts: createdPegawaiAccounts
                };
            } catch (err) {
                Logger.log("[syncPegawaiAccountsFromDBPegawai error]: " + err);
                return { success: false, message: err.toString() };
            }
        },

        /**
         * Seeding 6 Akun Standar Percontohan & Memastikan Sheet DB_ROLES Aktif
         */
        seedStandardBenchmarkUsers: function (targetTenantId) {
            try {
                var cleanId = String(targetTenantId || 'default').trim().toLowerCase();
                var ss = null;
                var namaLembaga = 'Pondok Pesantren Demo Utama';

                if (cleanId === 'default' || cleanId === 'master') {
                    ss = MasterTenantsConfig.getMasterSpreadsheet();
                } else {
                    var tenantConfig = MasterTenantsConfig.getTenantConfig(cleanId);
                    if (!tenantConfig || !tenantConfig.spreadsheetId) return { success: false, message: "Tenant not found" };
                    ss = SpreadsheetApp.openById(tenantConfig.spreadsheetId);
                    namaLembaga = tenantConfig.namaLembaga || cleanId;
                }

                if (!ss) return { success: false, message: "Spreadsheet not found" };

                // 1. Pastikan DB_ROLES siap
                this.seedStandardRoles(cleanId);

                // 2. Pastikan DB_USERS siap
                var userSheet = ss.getSheetByName('DB_USERS') || ss.insertSheet('DB_USERS');
                var userHeaders = [
                    'USER_ID', 'NAMA_LENGKAP', 'JABATAN', 'EMAIL', 'NO_WA',
                    'PASSWORD', 'ROLE', 'PAKET_PILIHAN', 'STATUS_AKUN',
                    'LEMBAGA_ID', 'NAMA_LEMBAGA', 'SUBDOMAIN_SLUG',
                    'ALAMAT_PONDOK', 'KOTA_KABUPATEN', 'ESTIMASI_SANTRI'
                ];

                var userValues = userSheet.getDataRange().getValues();
                var userH = (userValues.length > 0 && userValues[0]) ? userValues[0].map(function(h){ return String(h).trim().toUpperCase(); }) : [];

                if (userValues.length === 0 || userH.length === 0 || !userH[0]) {
                    userSheet.getRange(1, 1, 1, userHeaders.length).setValues([userHeaders]);
                    userSheet.getRange(1, 1, 1, userHeaders.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
                    userSheet.setFrozenRows(1);
                    userValues = [userHeaders];
                    userH = userHeaders;
                }

                var getColIdx = function(aliases) {
                    for (var a = 0; a < aliases.length; a++) {
                        var idx = userH.indexOf(aliases[a]);
                        if (idx >= 0) return idx;
                    }
                    return -1;
                };

                var uIdCol = getColIdx(['USER_ID', 'ID_PENGGUNA', 'ID']);
                var uNamaCol = getColIdx(['NAMA_LENGKAP', 'NAMA_PENGGUNA', 'NAMA']);
                var uJabatanCol = getColIdx(['JABATAN', 'TITLE']);
                var uEmailCol = getColIdx(['EMAIL']);
                var uWaCol = getColIdx(['NO_WA', 'NO_HP', 'NOMOR_WA']);
                var uPassCol = getColIdx(['PASSWORD', 'KATA_SANDI', 'PASSWORD_HASH']);
                var uRoleCol = getColIdx(['ROLE']);
                var uPaketCol = getColIdx(['PAKET_PILIHAN', 'PAKET']);
                var uStatusCol = getColIdx(['STATUS_AKUN', 'STATUS']);
                var uLembagaIdCol = getColIdx(['LEMBAGA_ID', 'TENANT_ID']);
                var uNamaLembagaCol = getColIdx(['NAMA_LEMBAGA', 'LEMBAGA']);
                var uSlugCol = getColIdx(['SUBDOMAIN_SLUG', 'SLUG']);

                var existingUsers = {};
                for (var u = 1; u < userValues.length; u++) {
                    var uid = String(userValues[u][uIdCol >= 0 ? uIdCol : 0] || '').trim().toUpperCase();
                    var uEmail = String(userValues[u][uEmailCol >= 0 ? uEmailCol : 3] || '').trim().toLowerCase();
                    if (uid) existingUsers[uid] = true;
                    if (uEmail) existingUsers[uEmail] = true;
                }

                var benchmarkUsers = [
                    {
                        userId: 'USR-SUPERADMIN-01',
                        nama: 'Platform Super Admin',
                        jabatan: 'Super Administrator Platform',
                        email: 'admin@khodim.com',
                        noWa: '08110000001',
                        password: 'admin123',
                        role: 'SUPER_ADMIN'
                    },
                    {
                        userId: 'USR-ADMINUNIT-01',
                        nama: 'Ust. H. Fauzi (Admin Kesantrian)',
                        jabatan: 'Kepala Unit Kesantrian & PSB',
                        email: 'admin.unit@khodim.com',
                        noWa: '08110000002',
                        password: 'admin123',
                        role: 'ADMIN_KESANTRIAN'
                    },
                    {
                        userId: 'USR-BENDAHARA-01',
                        nama: 'Hj. Siti Aisyah, S.E.',
                        jabatan: 'Bendahara Utama Pondok',
                        email: 'bendahara@khodim.com',
                        noWa: '08110000003',
                        password: 'bendahara123',
                        role: 'ADMIN_KEUANGAN'
                    },
                    {
                        userId: 'USR-PIMPINAN-01',
                        nama: 'KH. Abdullah Pengasuh',
                        jabatan: 'Pengasuh & Dewan Masyayikh',
                        email: 'pengasuh@khodim.com',
                        noWa: '08110000004',
                        password: 'pengasuh123',
                        role: 'PIMPINAN'
                    },
                    {
                        userId: 'USR-USTADZ-01',
                        nama: 'Ustadz Ahmad Al-Hafidz',
                        jabatan: 'Ustadz & Muhafiz Al-Qur\'an',
                        email: 'ustadz@khodim.com',
                        noWa: '08110000005',
                        password: 'ustadz123',
                        role: 'USTADZ'
                    }
                ];

                var rowsToAppend = [];
                for (var b = 0; b < benchmarkUsers.length; b++) {
                    var bu = benchmarkUsers[b];
                    if (existingUsers[bu.userId.toUpperCase()] || existingUsers[bu.email.toLowerCase()]) {
                        continue;
                    }

                    var newRow = new Array(userH.length);
                    for (var c = 0; c < userH.length; c++) newRow[c] = '';

                    if (uIdCol >= 0) newRow[uIdCol] = bu.userId;
                    if (uNamaCol >= 0) newRow[uNamaCol] = bu.nama;
                    if (uJabatanCol >= 0) newRow[uJabatanCol] = bu.jabatan;
                    if (uEmailCol >= 0) newRow[uEmailCol] = bu.email;
                    if (uWaCol >= 0) newRow[uWaCol] = bu.noWa;
                    if (uPassCol >= 0) newRow[uPassCol] = bu.password;
                    if (uRoleCol >= 0) newRow[uRoleCol] = bu.role;
                    if (uPaketCol >= 0) newRow[uPaketCol] = 'Coba Demo';
                    if (uStatusCol >= 0) newRow[uStatusCol] = 'ACTIVE';
                    if (uLembagaIdCol >= 0) newRow[uLembagaIdCol] = cleanId;
                    if (uNamaLembagaCol >= 0) newRow[uNamaLembagaCol] = namaLembaga;
                    if (uSlugCol >= 0) newRow[uSlugCol] = cleanId;

                    rowsToAppend.push(newRow);
                }

                if (rowsToAppend.length > 0) {
                    userSheet.getRange(userSheet.getLastRow() + 1, 1, rowsToAppend.length, userH.length).setValues(rowsToAppend);
                }

                // 3. Sinkronkan juga ustadz dari DB_Pegawai
                var pegSync = this.syncPegawaiAccountsFromDBPegawai(cleanId);

                return {
                    success: true,
                    message: "Berhasil menyiapkan Sheet DB_ROLES dan seeding akun 6 Role di DB_USERS!",
                    seededBenchmarkUsers: rowsToAppend.length,
                    syncedPegawai: pegSync.totalAccounts || 0
                };
            } catch (err) {
                Logger.log("[seedStandardBenchmarkUsers error]: " + err);
                return { success: false, message: err.toString() };
            }
        }
    };

    return {
        TenantContext: TenantContext,
        MasterTenantsConfig: MasterTenantsConfig,
        TenantResolver: TenantResolver,
        ITenantProvisioner: TenantProvisioningService, // Backward-compatibility alias
        TenantProvisioningService: TenantProvisioningService,
        SchemaMigrationService: SchemaMigrationService,
        syncWaliAccountsFromDataSantri: function(targetTenantId) { return SchemaMigrationService.syncWaliAccountsFromDataSantri(targetTenantId); },
        syncPegawaiAccountsFromDBPegawai: function(targetTenantId) { return SchemaMigrationService.syncPegawaiAccountsFromDBPegawai(targetTenantId); },
        seedStandardRoles: function(targetTenantId) { return SchemaMigrationService.seedStandardRoles(targetTenantId); },
        seedStandardBenchmarkUsers: function(targetTenantId) { return SchemaMigrationService.seedStandardBenchmarkUsers(targetTenantId); },
        getTenantFotoFolder: function(ctx, category) { return MasterTenantsConfig.getTenantFotoFolder(ctx, category); },
        setupDedicatedDemoDatabase: setupDedicatedDemoDatabase,
        setupMasterTenantDatabase: setupMasterTenantDatabase,
        getMasterControlPlaneData: getMasterControlPlaneData,
        setTenantStatus: setTenantStatus,
        setTenantPlan: setTenantPlan,
        generateImpersonationToken: generateImpersonationToken
    };
})();

/**
 * ============================================================================
 * KHODIM.COM - DEDICATED DEMO SPREADSHEET PROVISIONER & SEEDER (Top-Level)
 * ============================================================================
 * Menyiapkan database Google Spreadsheet khusus Akun Demo (Tenant ID: demo)
 * dengan 25 tabel lengkap, format kanonikal, serta dataset simulasi komprehensif.
 */
function setupDedicatedDemoDatabase() {
    try {
        Logger.log("=== MEMULAI PENYIAPAN DATABASE AKUN DEMO KHODIM ===");
        var tenantId = 'demo';
        var namaLembaga = 'Pondok Pesantren Khodim Demo';
        var adminEmail = 'demo@khodim.com';
        var domainCustom = 'demo.khodim.com';

        // 1. Folder Drive Tenant Demo & Subfolder Foto Profil Santri & Pegawai
        var rootDrive = KhodimTenant.TenantProvisioningService.resolveTenantsRootFolder();
        var folderName = 'demo';
        var folders = rootDrive.tenantsFolder.getFoldersByName(folderName);
        var demoFolder = folders.hasNext() ? folders.next() : rootDrive.tenantsFolder.createFolder(folderName);
        var demoFolderId = demoFolder.getId();

        var demoFotoFolders = demoFolder.getFoldersByName('Foto Profil Santri');
        var demoFotoFolder = demoFotoFolders.hasNext() ? demoFotoFolders.next() : demoFolder.createFolder('Foto Profil Santri');
        try {
            demoFotoFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        } catch (eShD1) {}
        var demoFotoFolderId = demoFotoFolder.getId();

        var demoFotoPegFolders = demoFolder.getFoldersByName('Foto Profil Pegawai');
        var demoFotoPegFolder = demoFotoPegFolders.hasNext() ? demoFotoPegFolders.next() : demoFolder.createFolder('Foto Profil Pegawai');
        try {
            demoFotoPegFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        } catch (eShD2) {}
        var demoFotoPegFolderId = demoFotoPegFolder.getId();

        // 2. Buat Spreadsheet Baru
        var ssTitle = "KHODIM Database — " + namaLembaga;
        var newSs = SpreadsheetApp.create(ssTitle);
        var newSsId = newSs.getId();
        
        // Pindahkan file ke dalam folder tenant demo
        var driveFile = DriveApp.getFileById(newSsId);
        driveFile.moveTo(demoFolder);
        try {
            driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        } catch (eShare) {}

        var headerStyle = function (sheet, headers) {
            sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
            sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#006948').setFontColor('#ffffff');
            sheet.setFrozenRows(1);
        };

        var hashPass = function (raw) {
            try {
                return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(raw))
                    .map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); })
                    .join('');
            } catch (e) {
                return String(raw);
            }
        };

        // -------------------------------------------------------------
        // 1. DB_USERS
        // -------------------------------------------------------------
        var userSheet = newSs.getSheetByName('DB_USERS') || newSs.insertSheet('DB_USERS');
        var userHeaders = [
            'USER_ID', 'NAMA_LENGKAP', 'EMAIL', 'USERNAME', 'PASSWORD',
            'ROLE', 'JABATAN', 'NO_WA', 'STATUS', 'STATUS_AKUN',
            'LEMBAGA_ID', 'NAMA_LEMBAGA', 'TERAKHIR_LOGIN'
        ];
        headerStyle(userSheet, userHeaders);

        var demoUsers = [
            ['USR-DEMO-001', 'Administrator Demo Utama', 'demo@khodim.com', 'demo', hashPass('demo'), 'SUPERADMIN', 'Super Administrator Platform', '081234567890', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, new Date().toISOString()],
            ['USR-DEMO-002', 'Ustadz H. Ahmad Fauzi, Lc.', 'kesantrian@khodim.com', 'kesantrian', hashPass('demo123'), 'ADMIN_KESANTRIAN', 'Kepala Bidang Kesantrian', '081234567891', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-DEMO-003', 'Ustadzah Siti Maryam, S.E.', 'bendahara@khodim.com', 'bendahara', hashPass('demo123'), 'BENDAHARA', 'Bendahara Utama & Keuangan', '081234567892', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-DEMO-004', 'Ustadz M. Ridwan, Al-Hafizh', 'tahfidz@khodim.com', 'asatidz_tahfidz', hashPass('demo123'), 'GURU_TAHFIDZ', 'Koordinator Asatidz Tahfidz', '081234567893', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-DEMO-005', 'KH. Abdullah Syukri', 'pengasuh@khodim.com', 'pengasuh', hashPass('demo123'), 'PENGASUH', 'Majelis Pengasuh Pesantren', '081234567894', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            // Wali Santri Demo Accounts (Digenerasi dari demoSantri)
            ['USR-WALI-2026001', 'H. Bambang Sulistyo', 'wali.2026001@khodim.com', '081234567801', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Muhammad Rayhan Al-Fatih - 2026001)', '081234567801', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026002', 'Drs. H. Mulyadi', 'wali.2026002@khodim.com', '081234567802', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Fathimah Azzahra - 2026002)', '081234567802', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026003', 'Ir. H. Gunawan', 'wali.2026003@khodim.com', '081234567803', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Ahmad Zaki Mubarak - 2026003)', '081234567803', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026004', 'H. Abdul Rasyid', 'wali.2026004@khodim.com', '081234567804', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Aisyah Nur Ramadhani - 2026004)', '081234567804', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026005', 'Drs. H. Syarifuddin', 'wali.2026005@khodim.com', '081234567805', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Bilal Ibnu Rabah - 2026005)', '081234567805', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026006', 'H. Mansyur Hidayat', 'wali.2026006@khodim.com', '081234567806', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Khadijah Al-Kubro - 2026006)', '081234567806', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026007', 'Habib Husein Assegaf', 'wali.2026007@khodim.com', '081234567807', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Umar Farouq Al-Habsyi - 2026007)', '081234567807', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026008', 'H. Subagio', 'wali.2026008@khodim.com', '081234567808', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Zainab Binti Ali - 2026008)', '081234567808', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026009', 'H. Slamet Riyadi', 'wali.2026009@khodim.com', '081234567809', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Ali Zainal Abidin - 2026009)', '081234567809', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, ''],
            ['USR-WALI-2026010', 'H. Munawir', 'wali.2026010@khodim.com', '081234567810', hashPass('wali123'), 'WALI_SANTRI', 'Wali Santri (Maryam Qonitah - 2026010)', '081234567810', 'ACTIVE', 'ACTIVE', tenantId, namaLembaga, '']
        ];
        userSheet.getRange(2, 1, demoUsers.length, userHeaders.length).setValues(demoUsers);

        // -------------------------------------------------------------
        // 2. Data_Santri (21 Kolom Standar Kanonikal dengan NIK)
        // -------------------------------------------------------------
        var santriSheet = newSs.getSheetByName('Data_Santri') || newSs.insertSheet('Data_Santri');
        var santriHeaders = [
            'NIS', 'NIK', 'Nama Lengkap', 'Jenis(L/P)', 'Foto Profil', 'Kategori', 'Asrama/Kamar', 
            'Tingkatan Al-Qur\'an', 'Tingkatan Diniyah', 'Tingkatan Formal', 'Tahun Masuk', 'Tempat Lahir', 
            'Tanggal Lahir', 'Jalan RT/RW', 'Desa/Kelurahan', 'Kecamatan', 'Kab/Kota', 'Provinsi', 'Nama Wali', 'Nomor WA Wali', 'Status'
        ];
        headerStyle(santriSheet, santriHeaders);

        var demoSantri = [
            ['2026001', '3578010101080001', 'Muhammad Rayhan Al-Fatih', 'L', 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80', 'Tahfidz Intensif', 'Gedung Abu Bakar - Kamar 101', 'Juz 15', 'Wustho 2', 'Madrasah Aliyah', '2024', 'Surabaya', '2008-04-12', 'Jl. Ahmad Yani No. 15 RT 02/03', 'Gayungan', 'Gayungan', 'Kota Surabaya', 'Jawa Timur', 'H. Bambang Sulistyo', '081234567801', 'Aktif'],
            ['2026002', '3573020202090002', 'Fathimah Azzahra', 'P', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80', 'Reguler Diniyah', 'Gedung Khadijah - Kamar 201', 'Juz 8', 'Ula 3', 'Madrasah Tsanawiyah', '2025', 'Malang', '2009-08-25', 'Jl. Ijen No. 44 RT 01/05', 'Oro-oro Dowo', 'Klojen', 'Kota Malang', 'Jawa Timur', 'Drs. H. Mulyadi', '081234567802', 'Aktif'],
            ['2026003', '3515030303070003', 'Ahmad Zaki Mubarak', 'L', 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=200&auto=format&fit=crop&q=80', 'Tahfidz Intensif', 'Gedung Abu Bakar - Kamar 102', 'Juz 22', 'Wustho 3', 'Madrasah Aliyah', '2023', 'Sidoarjo', '2007-11-03', 'Jl. Pahlawan No. 8 RT 04/02', 'Sidokumpul', 'Sidoarjo', 'Kab. Sidoarjo', 'Jawa Timur', 'Ir. H. Gunawan', '081234567803', 'Aktif'],
            ['2026004', '3517040404090004', 'Aisyah Nur Ramadhani', 'P', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&auto=format&fit=crop&q=80', 'Tahfidz Intensif', 'Gedung Khadijah - Kamar 202', 'Juz 12', 'Wustho 1', 'Madrasah Tsanawiyah', '2024', 'Jombang', '2009-02-17', 'Jl. Gus Dur No. 102 RT 03/01', 'Candi Mulyo', 'Jombang', 'Kab. Jombang', 'Jawa Timur', 'H. Abdul Rasyid', '081234567804', 'Aktif'],
            ['2026005', '3525050505100005', 'Bilal Ibnu Rabah', 'L', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80', 'Reguler Diniyah', 'Gedung Abu Bakar - Kamar 101', 'Juz 5', 'Ula 2', 'Madrasah Tsanawiyah', '2025', 'Gresik', '2010-06-19', 'Jl. Veteran No. 23 RT 02/04', 'Sidomoro', 'Kebomas', 'Kab. Gresik', 'Jawa Timur', 'Drs. H. Syarifuddin', '081234567805', 'Aktif'],
            ['2026006', '3571060606080006', 'Khadijah Al-Kubro', 'P', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&auto=format&fit=crop&q=80', 'Tahfidz Intensif', 'Gedung Khadijah - Kamar 201', 'Juz 18', 'Wustho 2', 'Madrasah Aliyah', '2024', 'Kediri', '2008-09-09', 'Jl. Dhoho No. 77 RT 05/02', 'Pakelan', 'Kota', 'Kota Kediri', 'Jawa Timur', 'H. Mansyur Hidayat', '081234567806', 'Aktif'],
            ['2026007', '3575070707070007', 'Umar Farouq Al-Habsyi', 'L', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80', 'Tahfidz Intensif', 'Gedung Abu Bakar - Kamar 102', 'Juz 28', 'Ulya 1', 'Madrasah Aliyah', '2023', 'Pasuruan', '2007-03-30', 'Jl. Balaikota No. 12 RT 01/01', 'Kandangsapi', 'Panggungrejo', 'Kota Pasuruan', 'Jawa Timur', 'Habib Husein Assegaf', '081234567807', 'Aktif'],
            ['2026008', '3576080808090008', 'Zainab Binti Ali', 'P', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80', 'Reguler Diniyah', 'Gedung Khadijah - Kamar 202', 'Juz 6', 'Ula 3', 'Madrasah Tsanawiyah', '2025', 'Mojokerto', '2009-12-14', 'Jl. Majapahit No. 89 RT 03/06', 'Kranggan', 'Prajurit Kulon', 'Kota Mojokerto', 'Jawa Timur', 'H. Subagio', '081234567808', 'Aktif'],
            ['2026009', '3510090909080009', 'Ali Zainal Abidin', 'L', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80', 'Tahfidz Intensif', 'Gedung Umar - Kamar 103', 'Juz 14', 'Wustho 1', 'Madrasah Tsanawiyah', '2024', 'Banyuwangi', '2008-07-21', 'Jl. S. Parman No. 5 RT 02/01', 'Pakis', 'Banyuwangi', 'Kab. Banyuwangi', 'Jawa Timur', 'H. Slamet Riyadi', '081234567809', 'Aktif'],
            ['2026010', '3523101010070010', 'Maryam Qonitah', 'P', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80', 'Tahfidz Intensif', 'Gedung Khadijah - Kamar 201', 'Juz 20', 'Wustho 3', 'Madrasah Aliyah', '2023', 'Tuban', '2007-05-16', 'Jl. Basuki Rahmat No. 33 RT 01/02', 'Kebonsari', 'Tuban', 'Kab. Tuban', 'Jawa Timur', 'H. Munawir', '081234567810', 'Aktif']
        ];
        santriSheet.getRange(2, 1, demoSantri.length, santriHeaders.length).setValues(demoSantri);

        // -------------------------------------------------------------
        // 3. DB_Pegawai (19 Kolom Standar Kanonikal)
        // -------------------------------------------------------------
        var pegawaiSheet = newSs.getSheetByName('DB_Pegawai') || newSs.insertSheet('DB_Pegawai');
        var pegawaiHeaders = [
            'ID_PEGAWAI', 'NIP', 'NAMA_LENGKAP', 'GELAR_DEPAN', 'GELAR_BELAKANG',
            'JENIS_KELAMIN', 'STATUS_KEPEGAWAIAN', 'JABATAN', 'UNIT_KERJA', 'PENDIDIKAN_TERAKHIR',
            'NO_HP_WA', 'EMAIL', 'STATUS_AKTIF', 'TANGGAL_MASUK', 'ESTIMASI_GAJI',
            'KEHADIRAN_PCT', 'ALAMAT', 'CATATAN', 'FOTO'
        ];
        headerStyle(pegawaiSheet, pegawaiHeaders);

        var demoPegawai = [
            ['PGW-001', '198507152010011001', 'Ahmad Fauzi', 'Ustadz H.', 'Lc., M.Pd.I.', 'Laki-laki', 'Pegawai Tetap', 'Kepala Bidang Kesantrian', 'Madrasah Aliyah', 'S2', '081234567891', 'fauzi@khodim.com', 'Aktif', '2018-07-01', 4500000, 98, 'Kompleks Pesantren Blok A-1', 'Pengasuh Halaqah An-Nur', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'],
            ['PGW-002', '198803202012012002', 'Siti Maryam', 'Ustadzah Hj.', 'S.E., M.Ak.', 'Perempuan', 'Pegawai Tetap', 'Kepala Tata Usaha & Bendahara', 'Sekretariat & Keuangan', 'S2', '081234567892', 'maryam@khodim.com', 'Aktif', '2019-01-15', 4200000, 100, 'Kompleks Pesantren Blok B-3', 'Koordinator Dana & Wakaf', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80'],
            ['PGW-003', '199201102015011003', 'M. Ridwan Al-Hafizh', 'Ustadz', 'S.Pd.I., S.Q.', 'Laki-laki', 'Pegawai Tetap', 'Koordinator Tahfidz Al-Qur\'an', 'Tahfidz Center', 'S1', '081234567893', 'ridwan@khodim.com', 'Aktif', '2020-08-01', 3800000, 96, 'Kompleks Asrama Putra Lt. 2', 'Pemegang Sanad Riwayah Hafs', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80'],
            ['PGW-004', '199011052016012004', 'Aisyah Rahmawati', 'Ustadzah', 'S.Pd.', 'Perempuan', 'Pegawai Tetap', 'Guru Bahasa Arab & Diniyah', 'Madrasah Tsanawiyah', 'S1', '081234567895', 'aisyah@khodim.com', 'Aktif', '2021-03-01', 3500000, 95, 'Jl. Pesantren No. 12', 'Pembina Asrama Khadijah', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80'],
            ['PGW-005', '199406182018011005', 'Syamsul Hadi', 'Ustadz', 'S.Ag.', 'Laki-laki', 'Pegawai Kontrak', 'Guru Fiqih & Ushul Fiqih', 'Madrasah Aliyah', 'S1', '081234567896', 'syamsul@khodim.com', 'Aktif', '2022-07-15', 3200000, 92, 'Jl. Mawar No. 4', 'Koordinator Bahtsul Masail', ''],
            ['PGW-006', '199602282020011006', 'Dedi Kurniawan', '', 'A.Md.Kom.', 'Laki-laki', 'Pegawai Tetap', 'Staff IT & Operator Database', 'Sekretariat & IT', 'D3', '081234567897', 'dedi@khodim.com', 'Aktif', '2023-01-02', 3000000, 99, 'Jl. Kenanga No. 8', 'Admin Sistem & Jaringan', '']
        ];
        pegawaiSheet.getRange(2, 1, demoPegawai.length, pegawaiHeaders.length).setValues(demoPegawai);

        // -------------------------------------------------------------
        // 4. DB_Gedung & DB_Kamar
        // -------------------------------------------------------------
        var gedungSheet = newSs.getSheetByName('DB_Gedung') || newSs.insertSheet('DB_Gedung');
        headerStyle(gedungSheet, ['ID_GEDUNG', 'NAMA_GEDUNG', 'TIPE', 'JUMLAH_LANTAI', 'STATUS']);
        var demoGedung = [
            ['GDG-01', 'Gedung Abu Bakar', 'Putra', 2, 'Aktif'],
            ['GDG-02', 'Gedung Khadijah', 'Putri', 2, 'Aktif'],
            ['GDG-03', 'Gedung Umar Bin Khattab', 'Putra', 1, 'Aktif']
        ];
        gedungSheet.getRange(2, 1, demoGedung.length, 5).setValues(demoGedung);

        var kamarSheet = newSs.getSheetByName('DB_Kamar') || newSs.insertSheet('DB_Kamar');
        headerStyle(kamarSheet, ['ID_KAMAR', 'ID_GEDUNG', 'NAMA_KAMAR', 'LANTAI', 'TIPE_KAMAR', 'KAPASITAS', 'STATUS']);
        var demoKamar = [
            ['KMR-101', 'GDG-01', 'Kamar Abu Bakar 101', 1, 'Standard', 12, 'Tersedia'],
            ['KMR-102', 'GDG-01', 'Kamar Abu Bakar 102', 1, 'Standard', 12, 'Tersedia'],
            ['KMR-201', 'GDG-02', 'Kamar Khadijah 201', 2, 'Standard', 15, 'Tersedia'],
            ['KMR-202', 'GDG-02', 'Kamar Khadijah 202', 2, 'Standard', 15, 'Tersedia'],
            ['KMR-103', 'GDG-03', 'Kamar Umar 103', 1, 'Standard', 10, 'Tersedia']
        ];
        kamarSheet.getRange(2, 1, demoKamar.length, 7).setValues(demoKamar);

        // -------------------------------------------------------------
        // 5. DB_Tahfidz_Halaqah, DB_Tahfidz, DB_Tahfidz_Target
        // -------------------------------------------------------------
        var halaqahSheet = newSs.getSheetByName('DB_Tahfidz_Halaqah') || newSs.insertSheet('DB_Tahfidz_Halaqah');
        headerStyle(halaqahSheet, ['ID_HALAQAH', 'NAMA_HALAQAH', 'KATEGORI', 'ID_MUHAFIZ', 'NAMA_MUHAFIZ', 'TARGET_PROGRAM', 'DAFTAR_NIS_SANTRI']);
        var demoHalaqah = [
            ['HLQ-01', 'Halaqah Al-Fatih', 'Tahfidz Intensif Putra', 'PGW-003', 'Ustadz M. Ridwan Al-Hafizh', 'Target 30 Juz', '2026001, 2026003, 2026007'],
            ['HLQ-02', 'Halaqah An-Nur', 'Tahfidz Intensif Putri', 'PGW-004', 'Ustadzah Aisyah Rahmawati', 'Target 30 Juz', '2026002, 2026004, 2026006, 2026010'],
            ['HLQ-03', 'Halaqah Al-Barakah', 'Reguler Diniyah', 'PGW-001', 'Ustadz H. Ahmad Fauzi, Lc.', 'Target 5 Juz', '2026005, 2026008, 2026009']
        ];
        halaqahSheet.getRange(2, 1, demoHalaqah.length, 7).setValues(demoHalaqah);

        var tahfidzSheet = newSs.getSheetByName('DB_Tahfidz') || newSs.insertSheet('DB_Tahfidz');
        headerStyle(tahfidzSheet, [
            'ID_RECORD', 'TANGGAL', 'WAKTU_SESI', 'NIS', 'NAMA_SANTRI',
            'KELAS', 'HALAQAH', 'JUZ', 'SURAH', 'AYAT_HALAMAN',
            'TIPE_SETORAN', 'STATUS_KELANCARAN', 'NILAI_TAJWID', 'MUHAFIZ', 'CATATAN'
        ]);
        var demoTahfidz = [
            ['ST-001', '2026-09-01', 'Subuh', '2026001', 'Muhammad Rayhan Al-Fatih', 'Madrasah Aliyah', 'Halaqah Al-Fatih', 15, 'Al-Isra', '1-25', 'Ziyadah', 'Lancar', 'A (Mumtaz)', 'Ustadz M. Ridwan Al-Hafizh', 'Makhraj huruf & mad thobi\'i sangat baik'],
            ['ST-002', '2026-09-01', 'Subuh', '2026002', 'Fathimah Azzahra', 'Madrasah Tsanawiyah', 'Halaqah An-Nur', 8, 'Al-An\'am', '50-80', 'Ziyadah', 'Lancar', 'A (Mumtaz)', 'Ustadzah Aisyah Rahmawati', 'Perhatikan hukum ikhfa haqiqi'],
            ['ST-003', '2026-09-02', 'Ashar', '2026003', 'Ahmad Zaki Mubarak', 'Madrasah Aliyah', 'Halaqah Al-Fatih', 22, 'Al-Ahzab', '1-30', 'Muraja\'ah', 'Lancar', 'A (Mumtaz)', 'Ustadz M. Ridwan Al-Hafizh', 'Hafalan sangat kokoh'],
            ['ST-004', '2026-09-02', 'Subuh', '2026004', 'Aisyah Nur Ramadhani', 'Madrasah Tsanawiyah', 'Halaqah An-Nur', 12, 'Yusuf', '1-40', 'Ziyadah', 'Cukup Lancar', 'B+ (Jayyid Jiddan)', 'Ustadzah Aisyah Rahmawati', 'Tingkatkan pengulangan ayat mutasyabihat'],
            ['ST-005', '2026-09-03', 'Subuh', '2026007', 'Umar Farouq Al-Habsyi', 'Madrasah Aliyah', 'Halaqah Al-Fatih', 28, 'Al-Mujadilah', '1-22', 'Ziyadah', 'Lancar', 'A (Mumtaz)', 'Ustadz M. Ridwan Al-Hafizh', 'Sangat baik, siap tasmi\' 1 juz']
        ];
        tahfidzSheet.getRange(2, 1, demoTahfidz.length, 15).setValues(demoTahfidz);

        var targetSheet = newSs.getSheetByName('DB_Tahfidz_Target') || newSs.insertSheet('DB_Tahfidz_Target');
        headerStyle(targetSheet, ['NIS', 'NAMA_SANTRI', 'TARGET_CAPAIAN', 'DEADLINE_TARGET']);
        var demoTarget = [
            ['2026001', 'Muhammad Rayhan Al-Fatih', '20 Juz', '2026-12-31'],
            ['2026002', 'Fathimah Azzahra', '10 Juz', '2026-12-31'],
            ['2026003', 'Ahmad Zaki Mubarak', '30 Juz (Mutqin)', '2026-12-31'],
            ['2026004', 'Aisyah Nur Ramadhani', '15 Juz', '2026-12-31'],
            ['2026007', 'Umar Farouq Al-Habsyi', '30 Juz (Khatam)', '2026-10-30']
        ];
        targetSheet.getRange(2, 1, demoTarget.length, 4).setValues(demoTarget);

        // -------------------------------------------------------------
        // 6. DB_Jadwal & Absensi
        // -------------------------------------------------------------
        var jadwalSheet = newSs.getSheetByName('DB_Jadwal') || newSs.insertSheet('DB_Jadwal');
        headerStyle(jadwalSheet, ['ID_JADWAL', 'TIPE', 'NAMA_KEGIATAN', 'KATEGORI', 'HARI', 'TANGGAL', 'WAKTU_MULAI', 'WAKTU_SELESAI', 'LOKASI', 'PJ', 'DESKRIPSI']);
        var demoJadwal = [
            ['JDW-01', 'Rutin', 'Sholat Subuh Berjamaah & Zikir', 'Ibadah', 'Setiap Hari', '', '04:15', '05:00', 'Masjid Utama', 'Ustadz Ahmad Fauzi', 'Wajib seluruh santri dan asatidz'],
            ['JDW-02', 'Rutin', 'Halaqah Tahfidz Pagi (Ziyadah)', 'Tahfidz', 'Senin - Sabtu', '', '05:15', '06:30', 'Halaqah Area', 'Ustadz M. Ridwan', 'Setoran hafalan baru'],
            ['JDW-03', 'Rutin', 'Madrasah Diniyah & Formal', 'Akademik', 'Senin - Kamis', '', '07:30', '12:00', 'Ruang Kelas', 'Ustadzah Aisyah', 'KBM Diniyah dan Kurikulum Nasional'],
            ['JDW-04', 'Rutin', 'Halaqah Muraja\'ah Sore', 'Tahfidz', 'Senin - Jumat', '', '16:00', '17:15', 'Serambi Masjid', 'Ustadz M. Ridwan', 'Pengulangan hafalan mutqin'],
            ['JDW-05', 'Rutin', 'Kajian Kitab Kuning Malam (Fathul Qorib)', 'Diniyah', 'Senin & Rabu', '', '19:30', '20:45', 'Masjid Utama', 'KH. Abdullah Syukri', 'Kajian Fiqih bersama Dewan Pengasuh']
        ];
        jadwalSheet.getRange(2, 1, demoJadwal.length, 11).setValues(demoJadwal);

        var absensiSheet = newSs.getSheetByName('Absensi') || newSs.insertSheet('Absensi');
        headerStyle(absensiSheet, ['ID', 'Tanggal', 'Waktu', 'NIS', 'Nama', 'Kelas/Kamar', 'Kategori', 'Kegiatan', 'Status', 'Keterangan']);
        var demoAbsensi = [
            ['ABS-001', '2026-09-04', '04:20', '2026001', 'Muhammad Rayhan Al-Fatih', 'Kamar Abu Bakar 101', 'Ibadah', 'Sholat Subuh', 'Hadir', 'Tepat waktu di shaf pertama'],
            ['ABS-002', '2026-09-04', '04:20', '2026002', 'Fathimah Azzahra', 'Kamar Khadijah 201', 'Ibadah', 'Sholat Subuh', 'Hadir', 'Hadir'],
            ['ABS-003', '2026-09-04', '04:20', '2026003', 'Ahmad Zaki Mubarak', 'Kamar Abu Bakar 102', 'Ibadah', 'Sholat Subuh', 'Hadir', 'Muadzin Subuh'],
            ['ABS-004', '2026-09-04', '04:20', '2026005', 'Bilal Ibnu Rabah', 'Kamar Abu Bakar 101', 'Ibadah', 'Sholat Subuh', 'Izin', 'Sedang demam di UKS']
        ];
        absensiSheet.getRange(2, 1, demoAbsensi.length, 10).setValues(demoAbsensi);

        // -------------------------------------------------------------
        // 7. DB_PSB_Gelombang & DB_PSB_Pendaftar
        // -------------------------------------------------------------
        var psbGelSheet = newSs.getSheetByName('DB_PSB_Gelombang') || newSs.insertSheet('DB_PSB_Gelombang');
        headerStyle(psbGelSheet, ['ID Gelombang', 'Nama Gelombang', 'Kategori', 'Tanggal Buka', 'Tanggal Tutup', 'Target Kuota', 'Status']);
        var demoGel = [
            ['GEL-2026-1', 'Gelombang 1 — Inden Unggulan', 'Tahfidz & Diniyah', '2026-08-01', '2026-12-31', 100, 'Buka'],
            ['GEL-2026-2', 'Gelombang 2 — Reguler', 'Reguler', '2027-01-01', '2027-04-30', 80, 'Belum Buka']
        ];
        psbGelSheet.getRange(2, 1, demoGel.length, 7).setValues(demoGel);

        var psbPenSheet = newSs.getSheetByName('DB_PSB_Pendaftar') || newSs.insertSheet('DB_PSB_Pendaftar');
        headerStyle(psbPenSheet, [
            'No_Pendaftaran', 'Gelombang', 'Kategori_Pendaftaran', 'Jalur', 'NISN', 'NIK', 'Nama_Lengkap',
            'Jenis_Kelamin', 'Tempat_Lahir', 'Tanggal_Lahir', 'Alamat', 'Asal_Sekolah', 'Nama_Ayah',
            'Pekerjaan_Ayah', 'Nama_Ibu', 'Pekerjaan_Ibu', 'No_WA', 'Nilai_Tes_Alquran', 'Nilai_Tes_Akademik',
            'Status_Kelulusan', 'Status_Verifikasi', 'Status_Berkas', 'Catatan_Admin', 'Foto_Pendaftar'
        ]);
        var demoPen = [
            ['PSB-26-001', 'Gelombang 1 — Inden Unggulan', 'Tahfidz Intensif', 'Prestasi', '0081234567', '3578012345670001', 'Abdullah Faqih', 'L', 'Surabaya', '2011-05-10', 'Jl. Barata Jaya No. 12', 'SDIT Al-Uswah Surabaya', 'H. Mochammad Taufiq', 'Wiraswasta', 'Hj. Nurul Hidayati', 'Guru', '081234567888', 92, 88, 'Lulus', 'Terverifikasi', 'Lengkap', 'Rekomendasi Halaqah A', ''],
            ['PSB-26-002', 'Gelombang 1 — Inden Unggulan', 'Tahfidz Intensif', 'Reguler', '0092345678', '3578012345670002', 'Salma Salsabila', 'P', 'Malang', '2012-01-18', 'Jl. Candi Mendut No. 5', 'MI Miftahul Huda Malang', 'H. Arif Rahman', 'PNS', 'Siti Fatimah', 'Ibu Rumah Tangga', '081234567889', 89, 90, 'Lulus', 'Terverifikasi', 'Lengkap', 'Berkas fisik sudah diterima', '']
        ];
        psbPenSheet.getRange(2, 1, demoPen.length, 24).setValues(demoPen);

        // -------------------------------------------------------------
        // 8. DB_Izin_Santri, DB_Pelanggaran_Santri, DB_Kesehatan_Santri
        // -------------------------------------------------------------
        var izinSheet = newSs.getSheetByName('DB_Izin_Santri') || newSs.insertSheet('DB_Izin_Santri');
        headerStyle(izinSheet, ['ID_IZIN', 'NIS', 'NAMA_SANTRI', 'KAMAR_ASRAMA', 'KEPERLUAN', 'TANGGAL_KELUAR', 'TANGGAL_KEMBALI', 'STATUS_APPROVAL', 'STATUS_PERJALANAN', 'APPROVER', 'WAKTU_CHECKOUT', 'WAKTU_CHECKIN', 'CATATAN']);
        var demoIzin = [
            ['IZN-001', '2026001', 'Muhammad Rayhan Al-Fatih', 'Kamar Abu Bakar 101', 'Menghadiri Pernikahan Saudara Kandung', '2026-09-05', '2026-09-07', 'Approved', 'Belum Berangkat', 'Ustadz H. Ahmad Fauzi, Lc.', '', '', 'Wajib lapor kembali sebelum maghrib']
        ];
        izinSheet.getRange(2, 1, demoIzin.length, 13).setValues(demoIzin);

        var pelSheet = newSs.getSheetByName('DB_Pelanggaran_Santri') || newSs.insertSheet('DB_Pelanggaran_Santri');
        headerStyle(pelSheet, ['ID_PELANGGARAN', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'KAMAR_ASRAMA', 'JENIS_PELANGGARAN', 'KATEGORI', 'POIN', 'SANKSI', 'STATUS_SANKSI', 'PETUGAS', 'CATATAN']);
        var demoPel = [
            ['PLG-001', '2026-08-28', '2026005', 'Bilal Ibnu Rabah', 'Kamar Abu Bakar 101', 'Terlambat Masuk Halaqah Subuh >15 Menit', 'Kedisiplinan Ringan', 5, 'Membaca Al-Qur\'an 1 Juz di Serambi', 'Selesai', 'Ustadz M. Ridwan', 'Sudah menyelesaikan sanksi']
        ];
        pelSheet.getRange(2, 1, demoPel.length, 12).setValues(demoPel);

        var kesSheet = newSs.getSheetByName('DB_Kesehatan_Santri') || newSs.insertSheet('DB_Kesehatan_Santri');
        headerStyle(kesSheet, ['ID_PEMERIKSAAN', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'KELUHAN', 'DIAGNOSA', 'TINDAKAN', 'OBAT', 'TENAGA_MEDIS', 'STATUS', 'CATATAN']);
        var demoKes = [
            ['KSH-001', '2026-09-04', '2026005', 'Bilal Ibnu Rabah', 'Demam dan Pusing', 'Febris / Gejala Flu', 'Istirahat di UKS & kompres', 'Paracetamol 500mg, Vitamin C', 'dr. H. Hendra (Dokter Pesantren)', 'Dalam Perawatan', 'Istirahat 1 hari']
        ];
        kesSheet.getRange(2, 1, demoKes.length, 11).setValues(demoKes);

        // -------------------------------------------------------------
        // 9. Master_Peraturan, Master_Absensi, Master_Ambang_SP
        // -------------------------------------------------------------
        var perSheet = newSs.getSheetByName('Master_Peraturan') || newSs.insertSheet('Master_Peraturan');
        headerStyle(perSheet, ['ID_PERATURAN', 'PASAL', 'DESKRIPSI_PELANGGARAN', 'KATEGORI', 'POIN_PELANGGARAN', 'SANKSI_DEFAULT', 'STATUS']);
        var demoPer = [
            ['REG-01', 'Pasal 1 Ayat 1', 'Terlambat kegiatan wajib / sholat berjamaah', 'Ringan', 5, 'Teguran lisan & tadarus 1 juz', 'Aktif'],
            ['REG-02', 'Pasal 2 Ayat 3', 'Keluar area pesantren tanpa surat izin resmi', 'Sedang', 25, 'Peringatan tertulis & khidmah asrama 3 hari', 'Aktif'],
            ['REG-03', 'Pasal 3 Ayat 1', 'Membawa / menggunakan HP/gadget ilegal tanpa izin', 'Sedang', 30, 'Penyitaan barang & pemanggilan wali santri', 'Aktif'],
            ['REG-04', 'Pasal 4 Ayat 1', 'Perkelahian / tindak kekerasan fisik', 'Berat', 75, 'Surat Peringatan 2 (SP2) & skorsing 1 pekan', 'Aktif']
        ];
        perSheet.getRange(2, 1, demoPer.length, 7).setValues(demoPer);

        var mAbsSheet = newSs.getSheetByName('Master_Absensi') || newSs.insertSheet('Master_Absensi');
        headerStyle(mAbsSheet, ['ID_MASTER_ABSENSI', 'KODE_KEGIATAN', 'NAMA_KEGIATAN', 'KATEGORI', 'HARI', 'WAKTU_MULAI', 'WAKTU_SELESAI', 'STATUS']);
        var demoMAbs = [
            ['M-ABS-01', 'SHOLAT_SUBUH', 'Sholat Subuh Berjamaah', 'Ibadah', 'Setiap Hari', '04:15', '05:00', 'Aktif'],
            ['M-ABS-02', 'TAHFIDZ_PAGI', 'Halaqah Tahfidz Pagi', 'Tahfidz', 'Senin - Sabtu', '05:15', '06:30', 'Aktif'],
            ['M-ABS-03', 'KBM_DINIYAH', 'KBM Madrasah Diniyah', 'Akademik', 'Senin - Kamis', '07:30', '12:00', 'Aktif']
        ];
        mAbsSheet.getRange(2, 1, demoMAbs.length, 8).setValues(demoMAbs);

        var spSheet = newSs.getSheetByName('Master_Ambang_SP') || newSs.insertSheet('Master_Ambang_SP');
        headerStyle(spSheet, ['TINGKAT_SP', 'AMBANG_POIN_MIN', 'AMBANG_POIN_MAX', 'TINDAKAN_DEFAULT', 'STATUS']);
        var demoSP = [
            ['Peringatan Lisan', 1, 20, 'Nasihat oleh Wali Asrama / Wali Kamar', 'Aktif'],
            ['SP-1 (Peringatan 1)', 21, 50, 'Surat Peringatan I & Notifikasi WhatsApp ke Wali', 'Aktif'],
            ['SP-2 (Peringatan 2)', 51, 80, 'Surat Peringatan II & Pemanggilan Orang Tua ke Pesantren', 'Aktif'],
            ['SP-3 (Peringatan 3)', 81, 100, 'Sidang Dewan Pengasuh & Rekomendasi Pengembalian ke Orang Tua', 'Aktif']
        ];
        spSheet.getRange(2, 1, demoSP.length, 5).setValues(demoSP);

        // -------------------------------------------------------------
        // 10. DB_Alumni, DB_Legalisir_Alumni, DB_Riwayat_Mutasi
        // -------------------------------------------------------------
        var alSheet = newSs.getSheetByName('DB_Alumni') || newSs.insertSheet('DB_Alumni');
        headerStyle(alSheet, ['ID_ALUMNI', 'NIS', 'NAMA_LENGKAP', 'JENIS_KELAMIN', 'TAHUN_LULUS', 'ANGKATAN', 'STATUS_ALUMNI', 'KAMPUS_INSTANSI', 'NO_WA', 'EMAIL', 'ALAMAT']);
        var demoAl = [
            ['ALM-001', '2020001', 'Muhammad Ihsan Kamil, Lc.', 'Laki-laki', '2024', 'Angkatan 10', 'Kuliah', 'Universitas Al-Azhar Kairo Mesir', '081234567870', 'ihsan.kamil@alumni.khodim.com', 'Kairo, Mesir'],
            ['ALM-002', '2020002', 'Nurul Annisa, S.H.', 'Perempuan', '2024', 'Angkatan 10', 'Kuliah & Bekerja', 'UIN Sunan Ampel Surabaya', '081234567871', 'nurul.annisa@alumni.khodim.com', 'Surabaya, Jawa Timur']
        ];
        alSheet.getRange(2, 1, demoAl.length, 11).setValues(demoAl);

        var legSheet = newSs.getSheetByName('DB_Legalisir_Alumni') || newSs.insertSheet('DB_Legalisir_Alumni');
        headerStyle(legSheet, ['ID_LEGALISIR', 'ID_ALUMNI', 'NAMA_ALUMNI', 'DOKUMEN', 'JUMLAH_LEMBAR', 'STATUS', 'TANGGAL_AJUAN', 'TANGGAL_SELESAI']);
        var demoLeg = [
            ['LEG-001', 'ALM-001', 'Muhammad Ihsan Kamil, Lc.', 'Ijazah Pesantren & Syahadah Tahfidz 30 Juz', 5, 'Selesai', '2026-08-15', '2026-08-17']
        ];
        legSheet.getRange(2, 1, demoLeg.length, 8).setValues(demoLeg);

        var mutSheet = newSs.getSheetByName('DB_Riwayat_Mutasi') || newSs.insertSheet('DB_Riwayat_Mutasi');
        headerStyle(mutSheet, ['ID_MUTASI', 'TANGGAL', 'NIS', 'NAMA_SANTRI', 'JENIS_MUTASI', 'DARI_KELAS', 'KE_KELAS', 'ALASAN', 'STATUS', 'OPERATOR']);

        // -------------------------------------------------------------
        // 11. DB_ROLES, Log_Audit, Log_Security_Alerts
        // -------------------------------------------------------------
        var roleSheet = newSs.getSheetByName('DB_ROLES') || newSs.insertSheet('DB_ROLES');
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

        var auditSheet = newSs.getSheetByName('Log_Audit') || newSs.insertSheet('Log_Audit');
        headerStyle(auditSheet, ['LOG_ID', 'TIMESTAMP', 'TENANT_ID', 'USER_ID', 'ACTION', 'TARGET_ID', 'DETAILS_JSON', 'IP_ADDRESS']);
        auditSheet.appendRow(['LOG-DEMO-INIT', new Date().toISOString(), tenantId, 'USR-DEMO-001', 'SETUP_DEMO_DATABASE_SUCCESS', newSsId, JSON.stringify({ namaLembaga: namaLembaga }), '127.0.0.1']);

        var secSheet = newSs.getSheetByName('Log_Security_Alerts') || newSs.insertSheet('Log_Security_Alerts');
        headerStyle(secSheet, ['ALERT_ID', 'TIMESTAMP', 'TENANT_ID', 'USER_ID', 'SEVERITY', 'EVENT_TYPE', 'DETAILS_JSON', 'STATUS']);

        // -------------------------------------------------------------
        // 12. DB_Data_Pesantren
        // -------------------------------------------------------------
        var dataPesantrenSheet = newSs.getSheetByName('DB_Data_Pesantren') || newSs.insertSheet('DB_Data_Pesantren');
        headerStyle(dataPesantrenSheet, ['Kunci', 'Nilai']);
        dataPesantrenSheet.appendRow(['NAMA_PESANTREN', namaLembaga]);
        dataPesantrenSheet.appendRow(['ID_LEMBAGA', tenantId]);
        dataPesantrenSheet.appendRow(['ALAMAT', 'Jl. Pesantren Percontohan No. 01, Kompleks Pendidikan Terpadu']);
        dataPesantrenSheet.appendRow(['KOTA', 'Surabaya']);
        dataPesantrenSheet.appendRow(['PROVINSI', 'Jawa Timur']);
        dataPesantrenSheet.appendRow(['TELEPON', '0812-3456-7890']);
        dataPesantrenSheet.appendRow(['EMAIL', 'demo@khodim.com']);
        dataPesantrenSheet.appendRow(['WEBSITE', 'demo.khodim.com']);
        dataPesantrenSheet.appendRow(['NOMOR_STATISTIK_PESANTREN', '510035780001']);
        dataPesantrenSheet.appendRow(['SK_KEMENAG', 'Kd.13.35/PP.00.7/1420/2020']);

        // Hapus 'Sheet1' bawaan Google Sheets jika ada
        var allSheets = newSs.getSheets();
        for (var s = 0; s < allSheets.length; s++) {
            var sName = allSheets[s].getName();
            if ((sName === 'Sheet1' || sName === 'Sheet 1') && allSheets.length > 1) {
                try {
                    newSs.deleteSheet(allSheets[s]);
                } catch (eDel) {}
            }
        }

        // -------------------------------------------------------------
        // 13. Daftarkan di MasterTenantsConfig
        // -------------------------------------------------------------
        var tenantPayload = {
            tenantId: tenantId,
            namaLembaga: namaLembaga,
            spreadsheetId: newSsId,
            driveFolderId: demoFolderId,
            fotoFolderId: demoFotoFolderId,
            domainCustom: domainCustom,
            plan: 'ENTERPRISE',
            status: 'ACTIVE',
            adminEmail: adminEmail,
            schemaVersion: '1.3.0',
            createdAt: new Date().toISOString(),
            config: {
                shortName: 'Demo Khodim',
                city: 'Surabaya',
                province: 'Jawa Timur',
                address: 'Jl. Pesantren Percontohan No. 01',
                instPhone: '081234567890',
                isDemoAccount: true
            }
        };
        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant(tenantPayload);

        // Alias tenant demo_pesantren juga kita daftarkan ke spreadsheet yang sama
        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'demo_pesantren',
            namaLembaga: namaLembaga,
            spreadsheetId: newSsId,
            driveFolderId: demoFolderId,
            fotoFolderId: demoFotoFolderId,
            domainCustom: domainCustom,
            plan: 'ENTERPRISE',
            status: 'ACTIVE',
            adminEmail: adminEmail,
            schemaVersion: '1.3.0',
            createdAt: new Date().toISOString(),
            config: { isDemoAccount: true }
        });

        var result = {
            success: true,
            message: "Database Spreadsheet Akun Demo berhasil disiapkan dengan 25 tabel dan data simulasi lengkap!",
            tenantId: tenantId,
            namaLembaga: namaLembaga,
            spreadsheetId: newSsId,
            spreadsheetUrl: newSs.getUrl(),
            driveFolderId: demoFolderId,
            fotoFolderId: demoFotoFolderId,
            adminEmail: adminEmail,
            loginCredentials: [
                { role: 'SUPERADMIN', username: 'demo', email: 'demo@khodim.com', password: 'demo' },
                { role: 'ADMIN_KESANTRIAN', username: 'kesantrian', email: 'kesantrian@khodim.com', password: 'demo123' },
                { role: 'BENDAHARA', username: 'bendahara', email: 'bendahara@khodim.com', password: 'demo123' },
                { role: 'GURU_TAHFIDZ', username: 'asatidz_tahfidz', email: 'tahfidz@khodim.com', password: 'demo123' },
                { role: 'PENGASUH', username: 'pengasuh', email: 'pengasuh@khodim.com', password: 'demo123' }
            ]
        };

        Logger.log("=== SETUP DEMO DATABASE SUKSES ===");
        Logger.log(JSON.stringify(result, null, 2));
        return result;
    } catch (error) {
        Logger.log("[ERROR setupDedicatedDemoDatabase]: " + error.toString());
        return { success: false, message: error.toString() };
    }
}

/**
 * ============================================================================
 * KHODIM.COM - SUPER ADMIN MASTER TENANT DATABASE PROVISIONER & SEEDER
 * ============================================================================
 * Mengonfigurasi Spreadsheet Induk (Container-Bound) sebagai Super Admin KHODIM MASTER TENANT
 * dengan 7 tabel utama: MASTER_TENANTS, MASTER_USERS, MASTER_PLANS,
 * MASTER_SUBSCRIPTIONS, MASTER_AUDIT_LOGS, MASTER_SECURITY_ALERTS, MASTER_SYSTEM_CONFIG.
 * (Tidak membuat spreadsheet baru / Zero Duplication).
 */
function setupMasterTenantDatabase() {
    try {
        Logger.log("=== MEMULAI PENYIAPAN MASTER TENANT DATABASE PADA SPREADSHEET INDUK ===");

        // 1. Gunakan Spreadsheet Induk Aktif (Container-Bound)
        var masterSs = SpreadsheetApp.getActiveSpreadsheet();
        if (!masterSs) {
            throw new Error("Tidak dapat mengakses Spreadsheet Induk aktif.");
        }
        var masterSsId = masterSs.getId();

        // Update judul Spreadsheet Induk agar resmi
        try {
            masterSs.rename("KHODIM Master Registry & Super Admin Control Plane");
        } catch (eRename) {}

        var headerStyle = function (sheet, headers) {
            sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
            sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#005137').setFontColor('#ffffff');
            sheet.setFrozenRows(1);
        };

        var hashPass = function (raw) {
            try {
                return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(raw))
                    .map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); })
                    .join('');
            } catch (e) {
                return String(raw);
            }
        };

        // -------------------------------------------------------------
        // 1. MASTER_TENANTS (12 Kolom Standar Kanonikal)
        // -------------------------------------------------------------
        var tenantsSheet = masterSs.getSheetByName('MASTER_TENANTS') || masterSs.insertSheet('MASTER_TENANTS');
        var tenantHeaders = [
            'TENANT_ID', 'NAMA_LEMBAGA', 'SPREADSHEET_ID', 'DRIVE_FOLDER_ID', 'FOTO_FOLDER_ID',
            'DOMAIN_CUSTOM', 'PLAN', 'STATUS', 'ADMIN_EMAIL',
            'SCHEMA_VERSION', 'CREATED_AT', 'CONFIG_JSON'
        ];
        headerStyle(tenantsSheet, tenantHeaders);

        var initialTenants = [
            ['default', 'Pondok Pesantren Demo Utama', masterSsId, '13aB6bcifdQiec5304Rd5dOGaKYJHHM1Q', '1hmYZafYjvZUbZGaC-281A96rlLdO5nTR', 'app.khodim.com', 'ENTERPRISE', 'ACTIVE', 'admin@khodim.id', '1.3.0', new Date().toISOString(), JSON.stringify({ maxSantri: 1000, features: ['all'] })],
            ['asnawiyyah', 'Pondok Pesantren As-Sanawiyyah', '1s_SVlbGwOAD0pC3BNad_1HZgIDekpDsoufSrcD93RUE', '18bHiIDNCg3b04v7fQ7-ulvCSLCued4UY', '18bHiIDNCg3b04v7fQ7-ulvCSLCued4UY', 'asnawiyyah.khodim.com', 'ENTERPRISE', 'ACTIVE', 'asnawiyyah@pesantren.id', '1.3.0', '2026-08-01T00:00:00.000Z', JSON.stringify({ maxSantri: 2000, features: ['all'] })],
            ['demo', 'Pondok Pesantren Khodim Demo', '', '', '', 'demo.khodim.com', 'ENTERPRISE', 'ACTIVE', 'demo@khodim.com', '1.3.0', new Date().toISOString(), JSON.stringify({ isDemoAccount: true, maxSantri: 500 })]
        ];
        tenantsSheet.getRange(2, 1, initialTenants.length, tenantHeaders.length).setValues(initialTenants);

        // -------------------------------------------------------------
        // 2. MASTER_USERS (Super Admin & Platform Staff)
        // -------------------------------------------------------------
        var usersSheet = masterSs.getSheetByName('MASTER_USERS') || masterSs.insertSheet('MASTER_USERS');
        var userHeaders = [
            'USER_ID', 'NAMA_LENGKAP', 'EMAIL', 'USERNAME', 'PASSWORD',
            'ROLE', 'JABATAN', 'NO_WA', 'STATUS', 'TERAKHIR_LOGIN'
        ];
        headerStyle(usersSheet, userHeaders);

        var masterUsers = [
            ['ROOT-001', 'Chief Executive & Platform Super Admin', 'superadmin@khodim.com', 'superadmin', hashPass('khodim.superadmin.2026!'), 'PLATFORM_SUPERADMIN', 'Root Super Administrator', '081122334455', 'ACTIVE', new Date().toISOString()],
            ['ROOT-002', 'Head of Technical Architecture', 'tech@khodim.com', 'admin_khodim', hashPass('superadmin123'), 'PLATFORM_SUPERADMIN', 'System Architect & SecOps', '081122334456', 'ACTIVE', ''],
            ['ROOT-003', 'Customer Success & Support Lead', 'support@khodim.com', 'support_khodim', hashPass('support123'), 'SUPPORT_ADMIN', 'Pesantren Onboarding Specialist', '081122334457', 'ACTIVE', '']
        ];
        usersSheet.getRange(2, 1, masterUsers.length, userHeaders.length).setValues(masterUsers);

        // -------------------------------------------------------------
        // 3. MASTER_PLANS (Katalog Paket SaaS Pesantren)
        // -------------------------------------------------------------
        var plansSheet = masterSs.getSheetByName('MASTER_PLANS') || masterSs.insertSheet('MASTER_PLANS');
        var planHeaders = [
            'PLAN_ID', 'PLAN_NAME', 'MAX_SANTRI', 'MAX_USTADZ', 'STORAGE_LIMIT_GB',
            'PRICE_PER_MONTH', 'FEATURES_JSON', 'STATUS'
        ];
        headerStyle(plansSheet, planHeaders);

        var masterPlans = [
            ['FREE_TRIAL', 'Free Starter Trial (14 Hari)', 50, 10, 2, 0, JSON.stringify(['kesantrian', 'tahfidz_basic', 'presensi']), 'ACTIVE'],
            ['STARTER', 'Paket Starter Pesantren', 150, 25, 10, 150000, JSON.stringify(['kesantrian', 'tahfidz_full', 'presensi', 'kepegawaian']), 'ACTIVE'],
            ['PRO', 'Paket Pro Unggulan', 500, 75, 50, 350000, JSON.stringify(['kesantrian', 'tahfidz_full', 'presensi', 'kepegawaian', 'keuangan', 'psb_online', 'mutabaah_cetak']), 'ACTIVE'],
            ['ENTERPRISE', 'Paket Enterprise Mandiri', 5000, 500, 500, 1000000, JSON.stringify(['all_features', 'custom_subdomain', 'sla_priority', 'dedicated_storage', 'multi_campus']), 'ACTIVE']
        ];
        plansSheet.getRange(2, 1, masterPlans.length, planHeaders.length).setValues(masterPlans);

        // -------------------------------------------------------------
        // 4. MASTER_SUBSCRIPTIONS (Billing & Langganan Tenant)
        // -------------------------------------------------------------
        var subsSheet = masterSs.getSheetByName('MASTER_SUBSCRIPTIONS') || masterSs.insertSheet('MASTER_SUBSCRIPTIONS');
        var subHeaders = [
            'SUB_ID', 'TENANT_ID', 'PLAN_ID', 'TANGGAL_MULAI', 'TANGGAL_BERAKHIR',
            'STATUS_PEMBAYARAN', 'METODE_PEMBAYARAN', 'NOMINAL', 'INVOICE_URL'
        ];
        headerStyle(subsSheet, subHeaders);

        var masterSubs = [
            ['SUB-2026-001', 'asnawiyyah', 'ENTERPRISE', '2026-01-01', '2027-01-01', 'PAID', 'Transfer Bank Syariah Mandiri', 12000000, 'INV-2026-001.pdf'],
            ['SUB-2026-002', 'default', 'ENTERPRISE', '2026-01-01', '2030-01-01', 'PAID', 'Sponsorship KHODIM Foundation', 0, 'INV-PLATFORM-001.pdf'],
            ['SUB-2026-003', 'demo', 'ENTERPRISE', '2026-01-01', '2030-01-01', 'FREE_TRIAL', 'Internal Demo License', 0, 'INV-DEMO-001.pdf']
        ];
        subsSheet.getRange(2, 1, masterSubs.length, subHeaders.length).setValues(masterSubs);

        // -------------------------------------------------------------
        // 5. MASTER_AUDIT_LOGS (Log Aktivitas Global Platform)
        // -------------------------------------------------------------
        var auditSheet = masterSs.getSheetByName('MASTER_AUDIT_LOGS') || masterSs.insertSheet('MASTER_AUDIT_LOGS');
        var auditHeaders = [
            'LOG_ID', 'TIMESTAMP', 'TENANT_ID', 'USER_ID', 'ACTION', 'TARGET_ID', 'DETAILS_JSON', 'IP_ADDRESS'
        ];
        headerStyle(auditSheet, auditHeaders);

        auditSheet.appendRow([
            'LOG-MASTER-INIT',
            new Date().toISOString(),
            'platform_master',
            'ROOT-001',
            'INITIALIZE_MASTER_CONTROL_PLANE',
            masterSsId,
            JSON.stringify({ status: 'SUCCESS', version: '1.3.0', totalTenants: 3 }),
            '127.0.0.1'
        ]);

        // -------------------------------------------------------------
        // 6. MASTER_SECURITY_ALERTS (Monitoring Keamanan Global)
        // -------------------------------------------------------------
        var secSheet = masterSs.getSheetByName('MASTER_SECURITY_ALERTS') || masterSs.insertSheet('MASTER_SECURITY_ALERTS');
        var secHeaders = [
            'ALERT_ID', 'TIMESTAMP', 'TENANT_ID', 'USER_ID', 'SEVERITY', 'EVENT_TYPE', 'DETAILS_JSON', 'STATUS'
        ];
        headerStyle(secSheet, secHeaders);

        secSheet.appendRow([
            'SEC-INIT-001',
            new Date().toISOString(),
            'platform_master',
            'SYSTEM',
            'INFO',
            'SYSTEM_STARTUP',
            JSON.stringify({ message: 'Master Security Guard is active & fail-closed.' }),
            'RESOLVED'
        ]);

        // -------------------------------------------------------------
        // 7. MASTER_SYSTEM_CONFIG (Key-Value Konfigurasi Global)
        // -------------------------------------------------------------
        var configSheet = masterSs.getSheetByName('MASTER_SYSTEM_CONFIG') || masterSs.insertSheet('MASTER_SYSTEM_CONFIG');
        headerStyle(configSheet, ['KUNCI_KONFIGURASI', 'NILAI_KONFIGURASI', 'DESKRIPSI']);
        
        var masterConfigs = [
            ['APP_NAME', 'KHODIM.COM - Sistem Manajemen Pesantren Terpadu', 'Nama platform resmi'],
            ['APP_VERSION', '1.3.0', 'Versi kernel Multi-Tenant SaaS'],
            ['MAINTENANCE_MODE', 'FALSE', 'Flag status pemeliharaan sistem global'],
            ['DEFAULT_PLAN_NEW_TENANT', 'PRO', 'Paket default saat pesantren mendaftar mandiri'],
            ['DEFAULT_STORAGE_LIMIT_GB', '15', 'Kapasitas awal Google Drive per tenant'],
            ['SUPPORT_HOTLINE_WA', '6281122334455', 'Nomor resmi Customer Support KHODIM.COM'],
            ['PLATFORM_DOMAIN', 'khodim.com', 'Domain utama platform']
        ];
        configSheet.getRange(2, 1, masterConfigs.length, 3).setValues(masterConfigs);

        // Hapus default 'Sheet1' jika ada dan sudah ada tab lain
        var allSheets = masterSs.getSheets();
        for (var s = 0; s < allSheets.length; s++) {
            var sName = allSheets[s].getName();
            if ((sName === 'Sheet1' || sName === 'Sheet 1') && allSheets.length > 1) {
                try {
                    masterSs.deleteSheet(allSheets[s]);
                } catch (eDel) {}
            }
        }

        // -------------------------------------------------------------
        // 8. Daftarkan Master Spreadsheet ID ke ScriptProperties
        // -------------------------------------------------------------
        var props = PropertiesService.getScriptProperties();
        if (props) {
            props.setProperty('MASTER_REGISTRY_SPREADSHEET_ID', masterSsId);
        }

        // Sinkronkan akun Wali Santri dari Data_Santri jika ada
        var waliSyncResult = null;
        try {
            waliSyncResult = KhodimTenant.syncWaliAccountsFromDataSantri('default');
        } catch (eWaliSync) {
            Logger.log("Wali auto-sync note: " + eWaliSync);
        }

        var result = {
            success: true,
            message: "Spreadsheet Induk berhasil dikonfigurasi sebagai KHODIM MASTER TENANT (Control Plane) tanpa duplikasi file!",
            spreadsheetId: masterSsId,
            spreadsheetUrl: masterSs.getUrl(),
            totalTables: masterSs.getSheets().length,
            registeredProperties: 'MASTER_REGISTRY_SPREADSHEET_ID = ' + masterSsId,
            superAdminCredentials: {
                role: 'PLATFORM_SUPERADMIN',
                username: 'superadmin',
                email: 'superadmin@khodim.com',
                password: 'khodim.superadmin.2026!'
            }
        };

        Logger.log("=== SETUP MASTER TENANT DATABASE SUKSES ===");
        Logger.log(JSON.stringify(result, null, 2));
        return result;
    } catch (error) {
        Logger.log("[ERROR setupMasterTenantDatabase]: " + error.toString());
        return { success: false, message: error.toString() };
    }
}

/**
 * ============================================================================
 * KHODIM HQ — MULTI-TENANT CONTROL PLANE API HANDLERS
 * ============================================================================
 */

function getMasterControlPlaneData() {
    try {
        var masterSs = KhodimTenant.MasterTenantsConfig.getMasterSpreadsheet();
        if (!masterSs) throw new Error("Master Spreadsheet is unavailable.");

        // 1. Ambil Data MASTER_TENANTS
        var tenantSheet = masterSs.getSheetByName('MASTER_TENANTS');
        var tenants = [];
        if (tenantSheet) {
            var tValues = tenantSheet.getDataRange().getValues();
            if (tValues.length > 1) {
                var headers = tValues[0].map(function(h) { return String(h).trim().toUpperCase(); });
                var idCol = headers.indexOf('TENANT_ID');
                var nameCol = headers.indexOf('NAMA_LEMBAGA');
                var ssCol = headers.indexOf('SPREADSHEET_ID');
                var driveCol = headers.indexOf('DRIVE_FOLDER_ID');
                var domainCol = headers.indexOf('DOMAIN_CUSTOM');
                var planCol = headers.indexOf('PLAN');
                var statusCol = headers.indexOf('STATUS');
                var emailCol = headers.indexOf('ADMIN_EMAIL');
                var dateCol = headers.indexOf('CREATED_AT');
                var cfgCol = headers.indexOf('CONFIG_JSON');

                for (var r = 1; r < tValues.length; r++) {
                    var row = tValues[r];
                    var tId = String(row[idCol] || '').trim();
                    if (!tId) continue;
                    var cfg = {};
                    if (cfgCol >= 0 && row[cfgCol]) {
                        try { cfg = JSON.parse(row[cfgCol]); } catch(e) {}
                    }
                    tenants.push({
                        tenantId: tId,
                        namaLembaga: row[nameCol] || tId,
                        spreadsheetId: row[ssCol] || '',
                        driveFolderId: row[driveCol] || '',
                        domainCustom: row[domainCol] || (tId + '.khodim.com'),
                        plan: row[planCol] || 'PRO',
                        status: String(row[statusCol] || 'ACTIVE').toUpperCase(),
                        adminEmail: row[emailCol] || '',
                        createdAt: row[dateCol] || '',
                        config: cfg
                    });
                }
            }
        }

        // 2. Ambil Data MASTER_PLANS
        var planSheet = masterSs.getSheetByName('MASTER_PLANS');
        var plans = [];
        if (planSheet) {
            var pValues = planSheet.getDataRange().getValues();
            if (pValues.length > 1) {
                for (var p = 1; p < pValues.length; p++) {
                    var pRow = pValues[p];
                    if (!pRow[0]) continue;
                    plans.push({
                        planId: pRow[0],
                        name: pRow[1],
                        maxSantri: pRow[2] || 0,
                        maxUstadz: pRow[3] || 0,
                        storageLimitGb: pRow[4] || 0,
                        price: pRow[5] || 0,
                        features: pRow[6] ? (function(){ try { return JSON.parse(pRow[6]); } catch(e){ return []; }})() : [],
                        status: pRow[7] || 'ACTIVE'
                    });
                }
            }
        }

        // 3. Ambil Data MASTER_SUBSCRIPTIONS
        var subSheet = masterSs.getSheetByName('MASTER_SUBSCRIPTIONS');
        var subscriptions = [];
        var totalMrr = 0;
        if (subSheet) {
            var sValues = subSheet.getDataRange().getValues();
            if (sValues.length > 1) {
                for (var s = 1; s < sValues.length; s++) {
                    var sRow = sValues[s];
                    if (!sRow[0]) continue;
                    var nominal = parseFloat(sRow[7]) || 0;
                    if (sRow[5] === 'PAID') {
                        totalMrr += Math.round(nominal / 12);
                    }
                    subscriptions.push({
                        subId: sRow[0],
                        tenantId: sRow[1],
                        planId: sRow[2],
                        startDate: sRow[3],
                        endDate: sRow[4],
                        status: sRow[5],
                        paymentMethod: sRow[6],
                        amount: nominal,
                        invoiceUrl: sRow[8]
                    });
                }
            }
        }

        // 4. Ambil Data MASTER_AUDIT_LOGS
        var auditSheet = masterSs.getSheetByName('MASTER_AUDIT_LOGS');
        var auditLogs = [];
        if (auditSheet) {
            var aValues = auditSheet.getDataRange().getValues();
            if (aValues.length > 1) {
                var startA = Math.max(1, aValues.length - 20);
                for (var a = aValues.length - 1; a >= startA; a--) {
                    var aRow = aValues[a];
                    if (!aRow[0]) continue;
                    auditLogs.push({
                        logId: aRow[0],
                        timestamp: aRow[1],
                        tenantId: aRow[2],
                        userId: aRow[3],
                        action: aRow[4],
                        targetId: aRow[5],
                        details: aRow[6],
                        ipAddress: aRow[7]
                    });
                }
            }
        }

        // 5. Ambil Data MASTER_SECURITY_ALERTS
        var secSheet = masterSs.getSheetByName('MASTER_SECURITY_ALERTS');
        var securityAlerts = [];
        if (secSheet) {
            var secValues = secSheet.getDataRange().getValues();
            if (secValues.length > 1) {
                var startSec = Math.max(1, secValues.length - 15);
                for (var sc = secValues.length - 1; sc >= startSec; sc--) {
                    var scRow = secValues[sc];
                    if (!scRow[0]) continue;
                    securityAlerts.push({
                        alertId: scRow[0],
                        timestamp: scRow[1],
                        tenantId: scRow[2],
                        userId: scRow[3],
                        severity: scRow[4],
                        eventType: scRow[5],
                        details: scRow[6],
                        status: scRow[7]
                    });
                }
            }
        }

        // 6. Hitung Fleet Metrics Ringkasan
        var activeCount = 0;
        var pendingCount = 0;
        var suspendedCount = 0;
        var totalSantriEst = 0;

        tenants.forEach(function(t) {
            if (t.status === 'ACTIVE') activeCount++;
            else if (t.status === 'PENDING_APPROVAL' || t.status === 'PROVISIONING') pendingCount++;
            else if (t.status === 'SUSPENDED') suspendedCount++;

            var santriMax = (t.config && t.config.maxSantri) ? parseInt(t.config.maxSantri) : (t.plan === 'ENTERPRISE' ? 1000 : (t.plan === 'PRO' ? 350 : 100));
            totalSantriEst += santriMax;
        });

        var metrics = {
            totalTenants: tenants.length,
            activeTenants: activeCount,
            pendingApprovals: pendingCount,
            suspendedTenants: suspendedCount,
            estimatedTotalSantri: totalSantriEst,
            totalMrr: totalMrr,
            masterSpreadsheetId: masterSs.getId(),
            masterSpreadsheetUrl: masterSs.getUrl()
        };

        return {
            success: true,
            metrics: metrics,
            tenants: tenants,
            plans: plans,
            subscriptions: subscriptions,
            auditLogs: auditLogs,
            securityAlerts: securityAlerts,
            timestamp: new Date().toISOString()
        };
    } catch (err) {
        Logger.log("[ERROR getMasterControlPlaneData]: " + err.toString());
        return { success: false, message: err.toString() };
    }
}

function setTenantStatus(tenantId, newStatus) {
    try {
        if (!tenantId || !newStatus) throw new Error("tenantId and newStatus are required.");
        var cleanId = String(tenantId).trim().toLowerCase();
        var cleanStatus = String(newStatus).trim().toUpperCase();

        var masterSs = KhodimTenant.MasterTenantsConfig.getMasterSpreadsheet();
        var sheet = masterSs.getSheetByName('MASTER_TENANTS');
        if (!sheet) throw new Error("Sheet MASTER_TENANTS not found.");

        var values = sheet.getDataRange().getValues();
        var headers = values[0].map(function(h) { return String(h).trim().toUpperCase(); });
        var idCol = headers.indexOf('TENANT_ID');
        var statusCol = headers.indexOf('STATUS');

        var foundRow = -1;
        for (var r = 1; r < values.length; r++) {
            if (String(values[r][idCol] || '').trim().toLowerCase() === cleanId) {
                foundRow = r + 1;
                break;
            }
        }

        if (foundRow === -1) throw new Error("Tenant '" + cleanId + "' not found in MASTER_TENANTS.");

        sheet.getRange(foundRow, statusCol + 1).setValue(cleanStatus);

        try {
            CacheService.getScriptCache().remove('khodim:t:master_registry:' + cleanId);
        } catch(e) {}

        return { success: true, message: "Status tenant '" + cleanId + "' berhasil diubah menjadi " + cleanStatus + "." };
    } catch(err) {
        return { success: false, message: err.toString() };
    }
}

function setTenantPlan(tenantId, newPlan) {
    try {
        if (!tenantId || !newPlan) throw new Error("tenantId and newPlan are required.");
        var cleanId = String(tenantId).trim().toLowerCase();
        var cleanPlan = String(newPlan).trim().toUpperCase();

        var masterSs = KhodimTenant.MasterTenantsConfig.getMasterSpreadsheet();
        var sheet = masterSs.getSheetByName('MASTER_TENANTS');
        if (!sheet) throw new Error("Sheet MASTER_TENANTS not found.");

        var values = sheet.getDataRange().getValues();
        var headers = values[0].map(function(h) { return String(h).trim().toUpperCase(); });
        var idCol = headers.indexOf('TENANT_ID');
        var planCol = headers.indexOf('PLAN');

        var foundRow = -1;
        for (var r = 1; r < values.length; r++) {
            if (String(values[r][idCol] || '').trim().toLowerCase() === cleanId) {
                foundRow = r + 1;
                break;
            }
        }

        if (foundRow === -1) throw new Error("Tenant '" + cleanId + "' not found.");

        sheet.getRange(foundRow, planCol + 1).setValue(cleanPlan);
        try {
            CacheService.getScriptCache().remove('khodim:t:master_registry:' + cleanId);
        } catch(e) {}

        return { success: true, message: "Paket tenant '" + cleanId + "' berhasil diubah menjadi " + cleanPlan + "." };
    } catch(err) {
        return { success: false, message: err.toString() };
    }
}

function generateImpersonationToken(targetTenantId) {
    try {
        if (!targetTenantId) throw new Error("targetTenantId is required.");
        var cleanTarget = String(targetTenantId).trim().toLowerCase();
        var tenantCfg = KhodimTenant.MasterTenantsConfig.getTenantConfig(cleanTarget);
        if (!tenantCfg) throw new Error("Tenant '" + cleanTarget + "' tidak terdaftar.");

        var token = KhodimSecurity.SessionTokenService.createSessionToken({
            id: 'USR-HQ-IMPERSONATE',
            username: 'superadmin_impersonate',
            role: 'SUPERADMIN',
            isImpersonated: true
        }, cleanTarget, 7200);

        return {
            success: true,
            impersonationToken: token,
            targetTenantId: cleanTarget,
            targetNamaLembaga: tenantCfg.namaLembaga,
            spreadsheetId: tenantCfg.spreadsheetId,
            message: "Berhasil membuat sesi impersonasi untuk " + tenantCfg.namaLembaga
        };
    } catch(err) {
        return { success: false, message: err.toString() };
    }
}

function fixMasterTenantsFotoFolderColumn() {
    try {
        Logger.log("=== MENJALANKAN AUTO-HEALER TAB MASTER_TENANTS UNTUK KOLOM FOTO_FOLDER_ID ===");
        var sheet = KhodimTenant.MasterTenantsConfig.ensureMasterTenantsSheet();
        if (!sheet) {
            throw new Error("Gagal mengakses atau memuat tab MASTER_TENANTS.");
        }
        
        // Bersihkan cache registry
        try {
            CacheService.getScriptCache().removeAll(['khodim:t:master_registry:default', 'khodim:t:master_registry:asnawiyyah', 'khodim:t:master_registry:demo']);
        } catch (eCache) {}

        var configDefault = KhodimTenant.MasterTenantsConfig.getTenantConfig('default');
        Logger.log("Config Default Terkini: " + JSON.stringify(configDefault));

        return {
            success: true,
            message: "Tab MASTER_TENANTS berhasil diperbarui dengan kolom FOTO_FOLDER_ID dan data default terkonfigurasi.",
            tenantDefault: configDefault
        };
    } catch (err) {
        Logger.log("[ERROR fixMasterTenantsFotoFolderColumn]: " + err.toString());
        return { success: false, message: err.toString() };
    }
}



