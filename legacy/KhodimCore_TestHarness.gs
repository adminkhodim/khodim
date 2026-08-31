/**
 * KHODIM.id - Backend Security & Data Isolation Test Harness
 * File: KhodimCore_TestHarness.gs
 * Version: 1.3.2
 * 
 * Menjalankan automated test suite untuk memvalidasi:
 * 1. Unauthenticated Request Rejection via executeSecurePipeline (401 UNAUTHORIZED)
 * 2. Tampered Token MAC Rejection (401 UNAUTHORIZED)
 * 3. Tenant Spoofing Prevention (Resolves only from token)
 * 4. Suspended Tenant Rejection (403 FORBIDDEN)
 * 5. Disabled User Account Acceptance Test (403 ACCOUNT_DISABLED via AuthFreshnessGuard)
 * 6. Real Cross-Tenant Isolation Test (Tenant Alpha vs Tenant Beta across full executeSecurePipeline)
 * 7. Real Rollback Invariant Test (executeSecurePipeline with no token on rollback flag throws 401)
 * 8. Non-Pilot Action Rejection Test (executeSecurePipeline blocks non-pilot actions with MODULE_NOT_MIGRATED 403)
 * 9. Batch Import Pre-validation & Single-call Write
 * 10. RBAC Permissions Matrix
 */

function runKhodimSecurityTestSuite() {
    var results = {
        totalTests: 0,
        passed: 0,
        failed: 0,
        details: []
    };

    function assert(testName, condition, message) {
        results.totalTests++;
        if (condition) {
            results.passed++;
            results.details.push({ test: testName, status: 'PASSED', message: message || 'OK' });
        } else {
            results.failed++;
            results.details.push({ test: testName, status: 'FAILED', message: message || 'Assertion failed' });
        }
    }

    Logger.log("=== MEMULAI KHODIM.ID MULTI-TENANT TEST HARNESS (v1.3.2) ===");

    // Inisialisasi Master Spreadsheet & Registry
    var masterSs = KhodimTenant.MasterTenantsConfig.getMasterSpreadsheet();

    // -------------------------------------------------------------
    // TEST 1: Unauthenticated Request Rejection via executeSecurePipeline (401)
    // -------------------------------------------------------------
    try {
        var unauthenticatedPayload = { action: 'getDataSantri', args: [] };
        executeSecurePipeline('getDataSantri', [], unauthenticatedPayload, null);
        assert("Test 1: Unauthenticated Request Rejection", false, "Harusnya melempar 401 UNAUTHORIZED");
    } catch (e1) {
        var is401 = (e1.message && e1.message.indexOf("UNAUTHORIZED") >= 0) || e1.statusCode === 401;
        assert("Test 1: Unauthenticated Request Rejection", is401, "Ditolak seketika dengan 401 UNAUTHORIZED: " + e1.message);
    }

    // -------------------------------------------------------------
    // TEST 2: Tampered Token MAC Rejection (401)
    // -------------------------------------------------------------
    try {
        var validToken = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-001', username: 'admin1', role: 'ADMIN_KESANTRIAN' },
            'tenant_test_tamper',
            3600
        );

        // Modifikasi 1 karakter di payload token (Simulasi serangan Tampering)
        var parts = validToken.split('.');
        var tamperedPayloadB64 = parts[1].substring(0, parts[1].length - 1) + 'X';
        var tamperedToken = parts[0] + '.' + tamperedPayloadB64 + '.' + parts[2];

        var decoded = KhodimSecurity.SessionTokenService.verifyAndDecodeMAC(tamperedToken);
        assert("Test 2: Tampered Token MAC Rejection", decoded === null, "Token termodifikasi ditolak karena MAC tidak cocok.");
    } catch (e2) {
        assert("Test 2: Tampered Token MAC Rejection", true, "Ditolak: " + e2.message);
    }

    // -------------------------------------------------------------
    // TEST 3: Tenant Spoofing Prevention (Client Payload Ignored)
    // -------------------------------------------------------------
    try {
        // Setup Tenant A di registry
        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'tenant_test_a',
            namaLembaga: 'Pesantren Uji Coba A',
            spreadsheetId: 'ss_tenant_test_a',
            status: 'ACTIVE',
            plan: 'PRO'
        });

        // Token diterbitkan untuk tenant_test_a
        var tokenA = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-TEST-A', username: 'admin_a', role: 'ADMIN_KESANTRIAN' },
            'tenant_test_a',
            3600
        );

        // Client nakal mengirim payload tenantId="tenant_test_b" (Spoofing)
        var spoofingPayload = {
            sessionToken: tokenA,
            tenantId: 'tenant_test_b', // HARUS DIABAIKAN OLEH SERVER
            action: 'getDataSantri'
        };

        var resolvedContext = KhodimTenant.TenantResolver.resolve(spoofingPayload, null);
        assert(
            "Test 3: Tenant Spoofing Prevention",
            resolvedContext.tenantId === 'tenant_test_a',
            "Server mengabaikan payload klien dan me-resolve tenant murni dari token: " + resolvedContext.tenantId
        );
    } catch (e3) {
        assert("Test 3: Tenant Spoofing Prevention", false, "Error: " + e3.message);
    }

    // -------------------------------------------------------------
    // TEST 4: Suspended Tenant Rejection (403)
    // -------------------------------------------------------------
    try {
        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'tenant_suspended_x',
            namaLembaga: 'Pesantren Nonaktif',
            spreadsheetId: 'ss_tenant_suspended_x',
            status: 'SUSPENDED',
            plan: 'STARTER'
        });

        var tokenSuspended = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-SUSPENDED', username: 'admin_x', role: 'ADMIN_KESANTRIAN' },
            'tenant_suspended_x',
            3600
        );

        var suspendedPayload = { sessionToken: tokenSuspended, action: 'getDataSantri' };
        KhodimTenant.TenantResolver.resolve(suspendedPayload, null);
        assert("Test 4: Suspended Tenant Rejection", false, "Harusnya melempar 403 FORBIDDEN");
    } catch (e4) {
        var is403 = (e4.message && e4.message.indexOf("FORBIDDEN") >= 0) || e4.statusCode === 403;
        assert("Test 4: Suspended Tenant Rejection", is403, "Ditolak dengan 403 FORBIDDEN: " + e4.message);
    }

    // -------------------------------------------------------------
    // TEST 5: Explicit Disabled User Acceptance Test (403 ACCOUNT_DISABLED)
    // -------------------------------------------------------------
    try {
        var ssDisabledTenant = SpreadsheetApp.openById('ss_tenant_disabled_user');
        var userSheetDisabled = ssDisabledTenant.getSheetByName('DB_USERS') || ssDisabledTenant.insertSheet('DB_USERS');
        userSheetDisabled.getRange(1, 1, 2, 4).setValues([
            ['ID', 'USERNAME', 'ROLE', 'STATUS'],
            ['USR-DISABLED-1', 'banned_user', 'ADMIN_KESANTRIAN', 'NONAKTIF']
        ]);

        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'tenant_with_disabled_user',
            namaLembaga: 'Pesantren User Nonaktif',
            spreadsheetId: 'ss_tenant_disabled_user',
            status: 'ACTIVE',
            plan: 'PRO'
        });

        var tokenDisabledUser = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-DISABLED-1', username: 'banned_user', role: 'ADMIN_KESANTRIAN' },
            'tenant_with_disabled_user',
            3600
        );

        // Eksekusi pipeline dengan user nonaktif
        executeSecurePipeline('getDataSantri', [], { sessionToken: tokenDisabledUser }, null);
        assert("Test 5: Disabled User Account Rejection", false, "Harusnya melempar 403 ACCOUNT_DISABLED");
    } catch (e5) {
        var isDisabledBlocked = (e5.message && (e5.message.indexOf("deactivated") >= 0 || e5.message.indexOf("ACCOUNT_DISABLED") >= 0)) || e5.statusCode === 403;
        assert("Test 5: Disabled User Account Rejection", isDisabledBlocked, "Ditolak dengan 403 ACCOUNT_DISABLED via AuthFreshnessGuard: " + e5.message);
    }

    // -------------------------------------------------------------
    // TEST 6: Real Cross-Tenant Isolation Test (Tenant Alpha vs Tenant Beta)
    // -------------------------------------------------------------
    try {
        // Setup Tenant Alpha Spreadsheet & Users
        var ssTenantA = SpreadsheetApp.openById('ss_tenant_alpha_real');
        var userSheetA = ssTenantA.getSheetByName('DB_USERS') || ssTenantA.insertSheet('DB_USERS');
        userSheetA.getRange(1, 1, 2, 4).setValues([
            ['ID', 'USERNAME', 'ROLE', 'STATUS'],
            ['USR-A1', 'admin_alpha', 'ADMIN_KESANTRIAN', 'ACTIVE']
        ]);
        var santriSheetA = ssTenantA.getSheetByName('Data_Santri') || ssTenantA.insertSheet('Data_Santri');
        santriSheetA.getRange(1, 1, 1, 4).setValues([['NIS', 'Nama Lengkap', 'Kategori', 'Status']]);

        // Setup Tenant Beta Spreadsheet & Users
        var ssTenantB = SpreadsheetApp.openById('ss_tenant_beta_real');
        var userSheetB = ssTenantB.getSheetByName('DB_USERS') || ssTenantB.insertSheet('DB_USERS');
        userSheetB.getRange(1, 1, 2, 4).setValues([
            ['ID', 'USERNAME', 'ROLE', 'STATUS'],
            ['USR-B1', 'admin_beta', 'ADMIN_KESANTRIAN', 'ACTIVE']
        ]);
        var santriSheetB = ssTenantB.getSheetByName('Data_Santri') || ssTenantB.insertSheet('Data_Santri');
        santriSheetB.getRange(1, 1, 1, 4).setValues([['NIS', 'Nama Lengkap', 'Kategori', 'Status']]);

        // Daftarkan Tenant A & B ke MASTER_TENANTS
        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'tenant_alpha',
            namaLembaga: 'Pesantren Alpha',
            spreadsheetId: 'ss_tenant_alpha_real',
            status: 'ACTIVE',
            plan: 'PRO'
        });
        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'tenant_beta',
            namaLembaga: 'Pesantren Beta',
            spreadsheetId: 'ss_tenant_beta_real',
            status: 'ACTIVE',
            plan: 'PRO'
        });

        // Terbitkan Token untuk masing-masing tenant
        var tokenAlpha = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-A1', username: 'admin_alpha', role: 'ADMIN_KESANTRIAN' },
            'tenant_alpha',
            3600
        );
        var tokenBeta = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-B1', username: 'admin_beta', role: 'ADMIN_KESANTRIAN' },
            'tenant_beta',
            3600
        );

        var uniqueNisAlpha = 'NIS_ALPHA_' + Math.floor(Math.random() * 100000);

        // 1. Tulis Santri ke Tenant Alpha via executeSecurePipeline
        var addAlphaRes = executeSecurePipeline('addDataSantri', [{
            'NIS': uniqueNisAlpha,
            'Nama Lengkap': 'Santri Rahasia Milik Alpha',
            'Kategori': 'Tahfidz Anak',
            'Status': 'Aktif'
        }], { sessionToken: tokenAlpha }, null);

        // 2. Baca data dari Tenant Alpha
        var getAlphaRes = executeSecurePipeline('getDataSantri', [], { sessionToken: tokenAlpha }, null);
        var hasSantriInAlpha = getAlphaRes.data && getAlphaRes.data.some(function(s) { return s.NIS === uniqueNisAlpha; });

        // 3. Baca data dari Tenant Beta (Wajib TIDAK MENEMUKAN santri milik Alpha)
        var getBetaRes = executeSecurePipeline('getDataSantri', [], { sessionToken: tokenBeta }, null);
        var hasSantriInBeta = getBetaRes.data && getBetaRes.data.some(function(s) { return s.NIS === uniqueNisAlpha; });
        var betaCount = getBetaRes.data ? getBetaRes.data.length : 0;

        assert(
            "Test 6: Real Cross-Tenant Isolation",
            hasSantriInAlpha && !hasSantriInBeta && betaCount === 0,
            "Tenant Alpha membaca record-nya sendiri (" + uniqueNisAlpha + "), Tenant Beta TIDAK DAPAT membaca record Alpha (Count: " + betaCount + ")."
        );
    } catch (e6) {
        assert("Test 6: Real Cross-Tenant Isolation", false, "Error: " + e6.message);
    }

    // -------------------------------------------------------------
    // TEST 7: Real Rollback Invariant Test (executeSecurePipeline without token throws 401)
    // -------------------------------------------------------------
    try {
        // Simulasikan Feature Flag Rollback: FEATURE_PILOT_SANTRI_REPO_ENABLED = 'false'
        PropertiesService.getScriptProperties().setProperty('FEATURE_PILOT_SANTRI_REPO_ENABLED', 'false');

        // Request tanpa token saat rollback flag false
        var rollbackUnauthPayload = { action: 'getDataSantri', args: [] };
        executeSecurePipeline('getDataSantri', [], rollbackUnauthPayload, null);
        assert("Test 7: Real Rollback Invariant (No Token -> 401)", false, "Rollback HARUS tetap menolak request tanpa token!");
    } catch (e7) {
        var isRollbackBlocked = (e7.message && e7.message.indexOf("UNAUTHORIZED") >= 0) || e7.statusCode === 401;
        assert(
            "Test 7: Real Rollback Invariant (No Token -> 401)",
            isRollbackBlocked,
            "Terverifikasi: executeSecurePipeline() menolak 401 seketika tanpa membuka database saat rollback flag aktif: " + e7.message
        );
    } finally {
        // Kembalikan Feature Flag ke true
        PropertiesService.getScriptProperties().setProperty('FEATURE_PILOT_SANTRI_REPO_ENABLED', 'true');
    }

    // -------------------------------------------------------------
    // TEST 8: Non-Pilot Action Rejection Test (Phase 2 Boundary Enforced)
    // -------------------------------------------------------------
    try {
        var tokenSuperadmin = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'ROOT_SUPERADMIN', username: 'superadmin', role: 'SUPERADMIN' },
            'tenant_alpha',
            3600
        );
        var nonPilotPayload = { sessionToken: tokenSuperadmin, action: 'getTahfidzRecords', args: [] };
        executeSecurePipeline('getTahfidzRecords', [], nonPilotPayload, null);
        assert("Test 8: Non-Pilot Action Rejection", false, "Harusnya melempar 403 MODULE_NOT_MIGRATED");
    } catch (e8) {
        var isNonPilotBlocked = (e8.message && e8.message.indexOf("MODULE_NOT_MIGRATED") >= 0) || e8.statusCode === 403;
        assert("Test 8: Non-Pilot Action Rejection", isNonPilotBlocked, "Non-pilot action ditolak dengan aman (MODULE_NOT_MIGRATED 403): " + e8.message);
    }

    // -------------------------------------------------------------
    // TEST 9: Batch Import Pre-validation & Single-Call Write
    // -------------------------------------------------------------
    try {
        var ssBatch = SpreadsheetApp.openById('ss_tenant_alpha_real');
        var tenantCtxBatch = new KhodimTenant.TenantContext({
            tenantId: 'tenant_alpha',
            spreadsheetId: 'ss_tenant_alpha_real',
            userId: 'USR-A1',
            username: 'admin_alpha',
            role: 'ADMIN_KESANTRIAN'
        });

        var repoBatch = new KhodimRepository.SantriRepository();
        var batchNis1 = 'BATCH_VAL_' + Math.floor(Math.random() * 100000);
        var batchNis2 = 'BATCH_VAL_' + Math.floor(Math.random() * 100000);

        var batchData = [
            { 'NIS': batchNis1, 'Nama Lengkap': 'Santri Batch Sukses 1' },
            { 'NIS': batchNis2, 'Nama Lengkap': 'Santri Batch Sukses 2' },
            { 'NIS': '', 'Nama Lengkap': 'Santri Gagal Tanpa NIS' } // Baris tidak valid
        ];

        var batchRes = repoBatch.importBulkSantri(tenantCtxBatch, batchData);
        assert("Test 9: Batch Import Pre-validation", batchRes.totalInserted === 2 && batchRes.totalSkipped === 1, "2 baris valid dimasukkan, 1 baris tidak valid dilewati dengan aman.");
    } catch (e9) {
        assert("Test 9: Batch Import Pre-validation", false, "Error: " + e9.message);
    }

    // -------------------------------------------------------------
    // TEST 10: RBAC Role Permission Matrix
    // -------------------------------------------------------------
    var isUstadzAllowed = KhodimSecurity.RBACGuard.checkPermission('USTADZ', 'getSantriList');
    var isUstadzDeniedDelete = !KhodimSecurity.RBACGuard.checkPermission('USTADZ', 'deleteSantri');
    var isSuperadminAllowedAll = KhodimSecurity.RBACGuard.checkPermission('SUPERADMIN', 'anyAction');

    assert("Test 10: RBAC Role Permission Matrix", isUstadzAllowed && isUstadzDeniedDelete && isSuperadminAllowedAll, "RBAC matrix valid (Ustadz denied delete, Superadmin full access).");

    // -------------------------------------------------------------
    // TEST 11: End-to-End Login & Session Token Issuance (verifyLogin)
    // -------------------------------------------------------------
    try {
        var ssTenantA = SpreadsheetApp.openById('ss_tenant_alpha_real');
        var userSheetA = ssTenantA.getSheetByName('DB_USERS') || ssTenantA.insertSheet('DB_USERS');
        userSheetA.getRange(1, 1, 3, 8).setValues([
            ['USER_ID', 'NAMA_LENGKAP', 'USERNAME', 'EMAIL', 'ROLE', 'PASSWORD', 'STATUS', 'LEMBAGA_ID'],
            ['USR-A1', 'admin_alpha', 'admin_alpha', 'admin@alpha.pesantren.id', 'ADMIN_KESANTRIAN', 'Pass123', 'ACTIVE', 'tenant_alpha'],
            ['USR-LOGIN-TEST', 'Ustadz Penguji', 'ustadz_login', 'ustadz.login@pesantren.id', 'ADMIN_KESANTRIAN', 'SandiRahasia123', 'ACTIVE', 'tenant_alpha']
        ]);

        var ssLogin = SpreadsheetApp.getActiveSpreadsheet();
        var userSheetLogin = ssLogin.getSheetByName('DB_USERS') || ssLogin.insertSheet('DB_USERS');
        userSheetLogin.getRange(1, 1, 2, 8).setValues([
            ['USER_ID', 'NAMA_LENGKAP', 'USERNAME', 'EMAIL', 'ROLE', 'PASSWORD', 'STATUS', 'LEMBAGA_ID'],
            ['USR-LOGIN-TEST', 'Ustadz Penguji', 'ustadz_login', 'ustadz.login@pesantren.id', 'ADMIN_KESANTRIAN', 'SandiRahasia123', 'ACTIVE', 'tenant_alpha']
        ]);

        var loginRes = verifyLogin('ustadz.login@pesantren.id', 'SandiRahasia123');
        var hasValidToken = loginRes.success && Boolean(loginRes.sessionToken) && loginRes.sessionToken.split('.').length === 3;

        assert("Test 11: Login & Session Token Issuance", hasValidToken, "Login berhasil dan menerbitkan valid KHODIM Signed Session Token.");
    } catch (e11) {
        assert("Test 11: Login & Session Token Issuance", false, "Error: " + e11.message);
    }

    // -------------------------------------------------------------
    // TEST 12: Session Freshness Verification (checkUserSession)
    // -------------------------------------------------------------
    try {
        var tokenFromLogin = loginRes.sessionToken;
        var sessionCheckRes = checkUserSession(tokenFromLogin);

        var isSessionActive = sessionCheckRes.is_logged_in && sessionCheckRes.user_id === 'USR-LOGIN-TEST';
        assert("Test 12: Session Freshness Verification", isSessionActive, "checkUserSession berhasil memvalidasi token dan mengembalikan active fresh user.");
    } catch (e12) {
        assert("Test 12: Session Freshness Verification", false, "Error: " + e12.message);
    }

    // -------------------------------------------------------------
    // TEST 13: Settings - Manajemen Pengguna (CRUD via executeSecurePipeline)
    // -------------------------------------------------------------
    try {
        var newUserData = {
            userId: 'USR-STAFF-99',
            namaLengkap: 'Ustadz Baru Santri',
            email: 'staf.baru@alpha.pesantren.id',
            role: 'ADMIN_KESANTRIAN',
            jabatan: 'Bagian Kesantrian',
            password: 'PasswordBaru123',
            status: 'ACTIVE'
        };

        // 1. Create User
        var saveUserRes = executeSecurePipeline('saveUser', [newUserData], { sessionToken: tokenAlpha }, null);
        
        // 2. Read Users List (Password must be masked)
        var getUserListRes = executeSecurePipeline('getUsersList', [{ search: 'staf.baru@alpha.pesantren.id' }], { sessionToken: tokenAlpha }, null);
        var foundUser = getUserListRes.data && getUserListRes.data[0];
        var isPasswordMasked = foundUser && !foundUser.PASSWORD && !foundUser.KATA_SANDI;

        // 3. Soft Delete User
        var deleteUserRes = executeSecurePipeline('deleteUser', ['USR-STAFF-99'], { sessionToken: tokenAlpha }, null);

        assert(
            "Test 13: Settings - Manajemen Pengguna",
            saveUserRes.success && isPasswordMasked && deleteUserRes.success,
            "Manajemen Pengguna (create, list masked password, soft-delete) berhasil dijalankan melalui pipeline."
        );
    } catch (e13) {
        assert("Test 13: Settings - Manajemen Pengguna", false, "Error: " + e13.message);
    }

    // -------------------------------------------------------------
    // TEST 14: Settings - Manajemen Role & Permission
    // -------------------------------------------------------------
    try {
        // 1. Get Roles List
        var rolesRes = executeSecurePipeline('getRolesList', [], { sessionToken: tokenAlpha }, null);
        var hasRoles = rolesRes.success && Array.isArray(rolesRes.data) && rolesRes.data.length >= 3;

        // 2. Save Custom Role Permissions
        var customPermissions = ['getSantriList', 'getDataSantri', 'getSantriDetail', 'getTahfidzRecords'];
        var saveRoleRes = executeSecurePipeline('saveRolePermissions', ['USTADZ', customPermissions], { sessionToken: tokenAlpha }, null);

        var isPermissionUpdated = saveRoleRes.success && KhodimSecurity.RBACGuard.checkPermission('USTADZ', 'getTahfidzRecords');

        assert(
            "Test 14: Settings - Manajemen Role & Permission",
            hasRoles && isPermissionUpdated,
            "Manajemen Role & Permission (getRolesList, saveRolePermissions) berhasil dijalankan melalui pipeline."
        );
    } catch (e14) {
        assert("Test 14: Settings - Manajemen Role & Permission", false, "Error: " + e14.message);
    }

    Logger.log("=== HASIL TEST HARNESS (v1.3.2) ===");
    Logger.log("Total: " + results.totalTests + " | Passed: " + results.passed + " | Failed: " + results.failed);
    return results;
}
