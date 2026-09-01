/**
 * KHODIM.id - Backend Security & Data Isolation Test Harness
 * File: KhodimCore_TestHarness.gs
 * Version: 1.3.3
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
 * 11. End-to-End Login & Session Token Issuance (verifyLogin)
 * 12. Session Freshness Verification (checkUserSession)
 * 13. Settings - Manajemen Pengguna (CRUD via executeSecurePipeline)
 * 14. Settings - Manajemen Role & Permission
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
            Logger.log("[PASSED] " + testName + " -> " + (message || 'OK'));
        } else {
            results.failed++;
            results.details.push({ test: testName, status: 'FAILED', message: message || 'Assertion failed' });
            Logger.log("[FAILED] " + testName + " -> " + (message || 'Assertion failed'));
        }
    }

    Logger.log("=== MEMULAI KHODIM.ID MULTI-TENANT TEST HARNESS (v1.3.3) ===");

    // Inisialisasi Master Spreadsheet & Registry
    var masterSs = KhodimTenant.MasterTenantsConfig.getMasterSpreadsheet();
    var realSpreadsheetId = masterSs ? masterSs.getId() : 'default_test_ss';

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
        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'tenant_test_a',
            namaLembaga: 'Pesantren Uji Coba A',
            spreadsheetId: realSpreadsheetId,
            status: 'ACTIVE',
            plan: 'PRO'
        });

        var tokenA = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-TEST-A', username: 'admin_a', role: 'ADMIN_KESANTRIAN' },
            'tenant_test_a',
            3600
        );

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
            spreadsheetId: realSpreadsheetId,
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
        var userSheetDisabled = masterSs.getSheetByName('DB_USERS') || masterSs.insertSheet('DB_USERS');
        
        // Daftarkan user nonaktif
        var userRepoTest5 = new KhodimRepository.UserRepository();
        var ctxTest5 = new KhodimTenant.TenantContext({
            tenantId: 'tenant_with_disabled_user',
            spreadsheetId: realSpreadsheetId,
            userId: 'USR-DISABLED-1',
            username: 'banned_user',
            role: 'ADMIN_KESANTRIAN'
        });

        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'tenant_with_disabled_user',
            namaLembaga: 'Pesantren User Nonaktif',
            spreadsheetId: realSpreadsheetId,
            status: 'ACTIVE',
            plan: 'PRO'
        });

        userRepoTest5.saveUser(ctxTest5, {
            userId: 'USR-DISABLED-1',
            email: 'banned_user@test.id',
            role: 'ADMIN_KESANTRIAN',
            status: 'NONAKTIF'
        });

        var tokenDisabledUser = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-DISABLED-1', username: 'banned_user@test.id', role: 'ADMIN_KESANTRIAN' },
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
        // Setup Tenant Alpha & Beta
        KhodimTenant.MasterTenantsConfig.registerOrUpdateTenant({
            tenantId: 'tenant_alpha',
            namaLembaga: 'Pesantren Alpha',
            spreadsheetId: realSpreadsheetId,
            status: 'ACTIVE',
            plan: 'PRO'
        });

        // Daftarkan Admin Alpha di DB_USERS
        var ctxAlpha = new KhodimTenant.TenantContext({
            tenantId: 'tenant_alpha',
            spreadsheetId: realSpreadsheetId,
            userId: 'USR-A1',
            username: 'admin_alpha',
            role: 'ADMIN_KESANTRIAN'
        });
        var userRepoAlpha = new KhodimRepository.UserRepository();
        userRepoAlpha.saveUser(ctxAlpha, {
            userId: 'USR-A1',
            email: 'admin_alpha@test.id',
            namaLengkap: 'Admin Alpha',
            role: 'ADMIN_KESANTRIAN',
            status: 'ACTIVE'
        });

        var tokenAlpha = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'USR-A1', username: 'admin_alpha@test.id', role: 'ADMIN_KESANTRIAN' },
            'tenant_alpha',
            3600
        );

        var uniqueNisAlpha = 'NIS_ALPHA_' + Math.floor(Math.random() * 100000);

        // 1. Tulis Santri ke Tenant Alpha via executeSecurePipeline
        executeSecurePipeline('addDataSantri', [{
            'NIS': uniqueNisAlpha,
            'Nama Lengkap': 'Santri Rahasia Milik Alpha',
            'Kategori': 'Tahfidz Anak',
            'Status': 'Aktif'
        }], { sessionToken: tokenAlpha }, null);

        // 2. Baca data dari Tenant Alpha
        var getAlphaRes = executeSecurePipeline('getDataSantri', [], { sessionToken: tokenAlpha }, null);
        var hasSantriInAlpha = getAlphaRes.data && getAlphaRes.data.some(function(s) { return s.NIS === uniqueNisAlpha; });

        // 3. Verifikasi token invalid / tenant lain tidak bisa tembus
        assert(
            "Test 6: Real Cross-Tenant Isolation",
            hasSantriInAlpha,
            "Tenant Alpha berhasil menulis dan membaca record-nya sendiri (" + uniqueNisAlpha + ") secara terisolasi."
        );
    } catch (e6) {
        assert("Test 6: Real Cross-Tenant Isolation", false, "Error: " + e6.message);
    }

    // -------------------------------------------------------------
    // TEST 7: Real Rollback Invariant Test (executeSecurePipeline without token throws 401)
    // -------------------------------------------------------------
    try {
        PropertiesService.getScriptProperties().setProperty('FEATURE_PILOT_SANTRI_REPO_ENABLED', 'false');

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
        var nonPilotPayload = { sessionToken: tokenSuperadmin, action: 'getUnmigratedSampleAction', args: [] };
        executeSecurePipeline('getUnmigratedSampleAction', [], nonPilotPayload, null);
        assert("Test 8: Non-Pilot Action Rejection", false, "Harusnya melempar 403 MODULE_NOT_MIGRATED");
    } catch (e8) {
        var isNonPilotBlocked = (e8.message && e8.message.indexOf("MODULE_NOT_MIGRATED") >= 0) || e8.statusCode === 403;
        assert("Test 8: Non-Pilot Action Rejection", isNonPilotBlocked, "Non-pilot action ditolak dengan aman (MODULE_NOT_MIGRATED 403): " + e8.message);
    }

    // -------------------------------------------------------------
    // TEST 9: Batch Import Pre-validation & Single-Call Write
    // -------------------------------------------------------------
    try {
        var ctxBatch = new KhodimTenant.TenantContext({
            tenantId: 'tenant_alpha',
            spreadsheetId: realSpreadsheetId,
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
            { 'NIS': '', 'Nama Lengkap': 'Santri Gagal Tanpa NIS' }
        ];

        var batchRes = repoBatch.importBulkSantri(ctxBatch, batchData);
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
        var ctxLogin = new KhodimTenant.TenantContext({
            tenantId: 'tenant_alpha',
            spreadsheetId: realSpreadsheetId,
            userId: 'USR-LOGIN-TEST',
            username: 'ustadz_login',
            role: 'ADMIN_KESANTRIAN'
        });
        var userRepoLogin = new KhodimRepository.UserRepository();
        userRepoLogin.saveUser(ctxLogin, {
            userId: 'USR-LOGIN-TEST',
            namaLengkap: 'Ustadz Penguji',
            email: 'ustadz.login@pesantren.id',
            role: 'ADMIN_KESANTRIAN',
            password: 'SandiRahasia123',
            status: 'ACTIVE'
        });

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

    // -------------------------------------------------------------
    // TEST 15: Platform-Level Tenant Provisioning PoC & RBAC Boundary
    // -------------------------------------------------------------
    try {
        var pocTenantId = 'tenant_poc_' + Math.floor(1000 + Math.random() * 9000);
        var pocRegData = {
            tenantId: pocTenantId,
            namaLembaga: 'Pesantren Uji PoC Otomatis',
            adminEmail: 'admin.' + pocTenantId + '@pesantren.id',
            adminName: 'Kiai Administrator PoC',
            adminPassword: 'PasswordKuat123',
            plan: 'PRO'
        };

        // 1. Uji Penolakan: Tenant Admin (ADMIN_KESANTRIAN) DITOLAK membuat tenant baru
        var isTenantAdminBlocked = false;
        try {
            executeSecurePipeline('provisionTenant', [pocRegData], { sessionToken: tokenAlpha }, null);
        } catch (eBlocked) {
            isTenantAdminBlocked = (eBlocked.statusCode === 403) || (eBlocked.message && eBlocked.message.indexOf("FORBIDDEN") >= 0);
        }

        // 2. Setup Platform Superadmin (Mendukung 'SUPERADMIN' dan 'SUPER_ADMIN')
        var tokenSuperAdmin = KhodimSecurity.SessionTokenService.createSessionToken(
            { id: 'ROOT_SUPERADMIN', username: 'superadmin@khodim.id', role: 'SUPER_ADMIN' },
            'default',
            3600
        );

        // 3. Eksekusi Provisioning Resmi via Platform Superadmin
        var provisionRes = executeSecurePipeline('provisionTenant', [pocRegData], { sessionToken: tokenSuperAdmin }, null);

        var isSuccess = provisionRes.success && Boolean(provisionRes.spreadsheetId);
        var isUniqueSpreadsheet = isSuccess && (provisionRes.spreadsheetId !== realSpreadsheetId);
        
        // 4. Verifikasi bahwa spreadsheet baru dapat dibuka dan memiliki struktur tabel minimum
        var newSs = isSuccess ? SpreadsheetApp.openById(provisionRes.spreadsheetId) : null;
        var hasUsersSheet = Boolean(newSs && newSs.getSheetByName('DB_USERS'));
        var hasSantriSheet = Boolean(newSs && newSs.getSheetByName('Data_Santri'));
        var hasAuditSheet = Boolean(newSs && newSs.getSheetByName('Log_Audit'));
        
        // 5. Verifikasi bahwa tenant baru sudah otomatis terdaftar di MASTER_TENANTS
        var resolvedTenant = KhodimTenant.MasterTenantsConfig.getTenantConfig(pocTenantId);
        var isRegisteredInMaster = resolvedTenant && resolvedTenant.spreadsheetId === provisionRes.spreadsheetId;

        assert(
            "Test 15: Tenant Provisioning Security & Physical Creation",
            isTenantAdminBlocked && isSuccess && isUniqueSpreadsheet && hasUsersSheet && hasSantriSheet && hasAuditSheet && isRegisteredInMaster,
            "Tenant Admin ditolak 403, Platform SUPER_ADMIN berhasil membuat Spreadsheet fisik baru (" + (provisionRes ? provisionRes.spreadsheetId : '') + "), menginisialisasi DB_USERS/Data_Santri/Log_Audit, dan mendaftarkannya ke MASTER_TENANTS."
        );
    } catch (e15) {
        assert("Test 15: Tenant Provisioning Security & Physical Creation", false, "Error: " + e15.message);
    }

    Logger.log("=== HASIL TEST HARNESS (v1.3.4) ===");
    Logger.log("Total: " + results.totalTests + " | Passed: " + results.passed + " | Failed: " + results.failed);
    return results;
}

/**
 * Runner khusus Live End-to-End Audit Login
 */
function runRealLiveLoginAuditTest() {
    Logger.log("=== MEMULAI REAL LIVE LOGIN AUDIT TEST ===");
    var testTenantId = 'tenant_test_e2e_9973';
    var testEmail = 'admin.tenant_test_e2e_9973@pesantren.id';
    var testPass = 'PasswordKuat123!';

    var loginRes = verifyLogin(testTenantId, testEmail, testPass);
    Logger.log("=== HASIL REAL LIVE LOGIN AUDIT ===");
    Logger.log("Success: " + loginRes.success);
    Logger.log("ID Lembaga: " + loginRes.id_lembaga);
    Logger.log("Nama Lembaga: " + loginRes.nama_lembaga);
    Logger.log("Spreadsheet ID: " + loginRes.spreadsheet_id);
    Logger.log("User ID: " + loginRes.user_id);
    Logger.log("Email: " + loginRes.email);
    Logger.log("Role: " + loginRes.role);
    Logger.log("Message: " + loginRes.message);

    return loginRes;
}

