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
            'CREATED_AT',
            'CONFIG_JSON'
        ],

        /**
         * Mengambil spreadsheet Master Registry.
         * Default menggunakan script active spreadsheet jika master sheet berada di file utama.
         */
        getMasterSpreadsheet: function () {
            try {
                var props = PropertiesService.getScriptProperties();
                var masterId = props.getProperty('MASTER_REGISTRY_SPREADSHEET_ID');
                if (masterId) {
                    return SpreadsheetApp.openById(masterId);
                }
            } catch (e) {}

            return SpreadsheetApp.getActiveSpreadsheet();
        },

        /**
         * Memastikan sheet MASTER_TENANTS sudah dibuat dengan header yang benar
         */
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
                    '',
                    'ENTERPRISE',
                    'ACTIVE',
                    'admin@khodim.id',
                    new Date().toISOString(),
                    JSON.stringify({ maxSantri: 1000, features: ['all'] })
                ]);
            }
            return sheet;
        },

        /**
         * Mengambil konfigurasi tenant berdasarkan tenant_id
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
            var planCol = headers.indexOf('PLAN');
            var statusCol = headers.indexOf('STATUS');
            var emailCol = headers.indexOf('ADMIN_EMAIL');
            var configCol = headers.indexOf('CONFIG_JSON');

            for (var i = 1; i < values.length; i++) {
                var row = values[i];
                var rowTenantId = String(row[tenantIdCol] || '').trim().toLowerCase();

                if (rowTenantId === cleanId) {
                    var configObj = {
                        tenantId: rowTenantId,
                        namaLembaga: row[namaCol] || rowTenantId,
                        spreadsheetId: row[ssIdCol] || '',
                        driveFolderId: row[driveCol] || '',
                        plan: row[planCol] || 'PRO',
                        status: String(row[statusCol] || 'ACTIVE').toUpperCase(),
                        adminEmail: row[emailCol] || '',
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
            if (!tenantData || !tenantData.tenantId || !tenantData.spreadsheetId) {
                throw new Error("REGISTER_TENANT_ERROR: tenantId and spreadsheetId are required.");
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

            var rowData = [
                cleanId,
                tenantData.namaLembaga || cleanId,
                tenantData.spreadsheetId,
                tenantData.driveFolderId || '',
                tenantData.domainCustom || '',
                tenantData.plan || 'PRO',
                String(tenantData.status || 'ACTIVE').toUpperCase(),
                tenantData.adminEmail || '',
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
     * Interface/Kontrak Onboarding Tenant untuk Fase 5 (ITenantProvisioner)
     */
    var ITenantProvisioner = {
        /**
         * @interface
         * @param {Object} registrationData
         * @throws {Error}
         */
        provisionTenant: function (registrationData) {
            throw new Error("NOT_IMPLEMENTED: Full automated tenant provisioning is scoped for Phase 5.");
        }
    };

    return {
        TenantContext: TenantContext,
        MasterTenantsConfig: MasterTenantsConfig,
        TenantResolver: TenantResolver,
        ITenantProvisioner: ITenantProvisioner
    };
})();
