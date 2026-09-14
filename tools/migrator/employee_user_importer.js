const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

const SPREADSHEET_ID = '1k16KlEIL0Rl8RctzJl9IEWbe5rjs1SBUddPlyoiT2yY';
const TENANT_ID = '00000000-0000-0000-0000-000000000001'; // Canonical Primary Tenant

// Helper deterministic UUID
function deterministicUuid(seedStr) {
    const hash = crypto.createHash('sha1').update('khodim-salt-' + seedStr).digest('hex');
    return [
        hash.substring(0, 8),
        hash.substring(8, 12),
        '4' + hash.substring(13, 16),
        'a' + hash.substring(17, 20),
        hash.substring(20, 32)
    ].join('-');
}

function fetchGoogleSheet(sheetName) {
    return new Promise((resolve, reject) => {
        const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}`;
        https.get(url, res => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                const match = data.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);/);
                if (!match) return reject(new Error('Gagal mem-parsing respon Google Sheets: ' + sheetName));
                try {
                    const json = JSON.parse(match[1]);
                    resolve(json.table);
                } catch (e) {
                    reject(e);
                }
            });
        }).on('error', reject);
    });
}

function parseDateIndo(dateStr) {
    if (!dateStr) return null;
    const s = String(dateStr).trim();
    const parts = s.split('/');
    if (parts.length === 3) {
        const day = parts[0].padStart(2, '0');
        const month = parts[1].padStart(2, '0');
        const year = parts[2];
        return `${year}-${month}-${day}`;
    }
    const matchDate = s.match(/Date\((\d+),(\d+),(\d+)\)/);
    if (matchDate) {
        const y = matchDate[1];
        const m = String(parseInt(matchDate[2]) + 1).padStart(2, '0');
        const d = matchDate[3].padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    if (s.match(/^\d{4}-\d{2}-\d{2}$/)) return s;
    return null;
}

function cleanPhone(phoneStr) {
    if (!phoneStr) return null;
    let digits = String(phoneStr).replace(/\D/g, '');
    if (digits.startsWith('0')) digits = '62' + digits.substring(1);
    if (digits.startsWith('8')) digits = '62' + digits;
    return digits;
}

function escapeSql(str) {
    if (str === null || str === undefined) return 'NULL';
    const s = String(str).trim();
    if (s === '') return 'NULL';
    return "'" + s.replace(/'/g, "''") + "'";
}

let managementToken = '';
function getManagementToken() {
    if (!managementToken) {
        managementToken = execSync('powershell -ExecutionPolicy Bypass -File tools/get_token.ps1', { encoding: 'utf8' }).trim();
    }
    return managementToken;
}

function runSqlQuery(queryStr) {
    return new Promise((resolve, reject) => {
        const token = getManagementToken();
        const payload = JSON.stringify({ query: queryStr });
        const req = https.request({
            hostname: 'api.supabase.com',
            path: '/v1/projects/kdrfolnhbpnlptrrcpki/database/query',
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        }, res => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        resolve({ success: true, data: JSON.parse(body) });
                    } catch {
                        resolve({ success: true, data: body });
                    }
                } else {
                    resolve({ success: false, statusCode: res.statusCode, error: body });
                }
            });
        });
        req.on('error', reject);
        req.write(payload);
        req.end();
    });
}

async function main() {
    console.log('=============================================================================');
    console.log('KHODIM.id — EKSTRAKSI & MIGRASI DATA PEGAWAI, PERAN, & PENGGUNA');
    console.log(`Spreadsheet ID: ${SPREADSHEET_ID}`);
    console.log(`Tenant Target: ${TENANT_ID}`);
    console.log('=============================================================================\n');

    // 1. Ambil data existing dari Supabase untuk referensi foreign key
    console.log('[1/6] Memeriksa data referensi di Supabase (Guardians, Roles, Existing Accounts)...');
    
    // Guardians
    const guardiansRes = await runSqlQuery(`SELECT id, full_name, phone_wa FROM public.guardians WHERE tenant_id = '${TENANT_ID}';`);
    const guardianMapByName = new Map();
    if (guardiansRes.success && Array.isArray(guardiansRes.data)) {
        guardiansRes.data.forEach(g => {
            guardianMapByName.set(String(g.full_name).trim().toLowerCase(), g.id);
        });
        console.log(`[OK] Ditemukan ${guardiansRes.data.length} wali santri di Supabase.`);
    }

    // Existing Roles
    const rolesRes = await runSqlQuery(`SELECT id, code, name FROM public.roles WHERE tenant_id = '${TENANT_ID}' OR tenant_id IS NULL;`);
    const roleMapByCode = new Map();
    if (rolesRes.success && Array.isArray(rolesRes.data)) {
        rolesRes.data.forEach(r => {
            roleMapByCode.set(String(r.code).trim().toUpperCase(), r.id);
        });
        console.log(`[OK] Ditemukan ${rolesRes.data.length} role di Supabase.`);
    }

    // 2. Fetch sheet DB_ROLES
    console.log('\n[2/6] Mengunduh data sheet DB_ROLES...');
    const rolesTable = await fetchGoogleSheet('DB_ROLES');
    const roleCols = rolesTable.cols.map(c => c.label);
    const rawRoles = rolesTable.rows;
    console.log(`[OK] Diunduh ${rawRoles.length} baris peran dari spreadsheet.`);

    const rolesToInsert = [];
    rawRoles.forEach(r => {
        const row = {};
        r.c.forEach((cell, idx) => {
            row[roleCols[idx]] = cell ? (cell.f || cell.v) : null;
        });
        const code = String(row['ROLE_ID'] || '').trim().toUpperCase();
        if (!code) return;

        let roleId = roleMapByCode.get(code);
        if (!roleId) {
            roleId = deterministicUuid(`role-${TENANT_ID}-${code}`);
            roleMapByCode.set(code, roleId);
        }

        rolesToInsert.push({
            id: roleId,
            code: code,
            name: String(row['ROLE_NAME'] || code).trim(),
            description: row['DESCRIPTION'] ? String(row['DESCRIPTION']).trim() : null,
            isSystem: true
        });
    });

    // 3. Fetch sheet DB_Pegawai
    console.log('\n[3/6] Mengunduh data sheet DB_Pegawai...');
    const pegawaiTable = await fetchGoogleSheet('DB_Pegawai');
    const pegawaiCols = pegawaiTable.cols.map(c => c.label);
    const rawPegawai = pegawaiTable.rows;
    console.log(`[OK] Diunduh ${rawPegawai.length} baris pegawai.`);

    const employees = [];
    const employeeMapById = new Map(); // key: ID_PEGAWAI -> employee object

    rawPegawai.forEach(r => {
        const row = {};
        r.c.forEach((cell, idx) => {
            row[pegawaiCols[idx]] = cell ? (cell.f || cell.v) : null;
        });

        const idPegawai = String(row['ID_PEGAWAI'] || '').trim();
        if (!idPegawai) return;

        const nip = row['NIP'] ? String(row['NIP']).trim() : null;
        const fullName = String(row['NAMA_LENGKAP'] || '').trim();
        const frontTitle = row['GELAR_DEPAN'] ? String(row['GELAR_DEPAN']).trim() : null;
        const backTitle = row['GELAR_BELAKANG'] ? String(row['GELAR_BELAKANG']).trim() : null;
        
        const rawGender = String(row['JENIS_KELAMIN'] || 'L').trim().toLowerCase();
        const gender = rawGender.includes('perempuan') ? 'P' : 'L';

        const rawEmpStatus = String(row['STATUS_KEPEGAWAIAN'] || 'Tetap').trim().toUpperCase();
        let empStatus = 'TETAP';
        if (rawEmpStatus.includes('PENGABDIAN')) empStatus = 'PENGABDIAN';
        else if (rawEmpStatus.includes('KONTRAK')) empStatus = 'KONTRAK';
        else if (rawEmpStatus.includes('HONORER')) empStatus = 'HONORER';

        const position = String(row['JABATAN'] || 'Staff Pengajar').trim();
        const unit = String(row['UNIT_KERJA'] || 'Pesantren').trim();
        const lastEdu = row['PENDIDIKAN_TERAKHIR'] ? String(row['PENDIDIKAN_TERAKHIR']).trim() : null;
        const phone = cleanPhone(row['NO_HP_WA']);
        let email = row['EMAIL'] ? String(row['EMAIL']).trim().toLowerCase() : null;
        if (!email || email === '') {
            // Fallback generated format jika kosong
            const slug = idPegawai.toLowerCase().replace(/[^a-z0-9]/g, '');
            email = `ustadz.${slug}@khodim.com`;
        }

        const address = row['ALAMAT'] ? String(row['ALAMAT']).trim() : null;
        const joinedDate = parseDateIndo(row['TANGGAL_MASUK']);
        const isActive = String(row['STATUS_AKTIF'] || 'Aktif').toLowerCase() === 'aktif';

        const employeeId = deterministicUuid(`employee-${TENANT_ID}-${idPegawai}`);

        const empObj = {
            id: employeeId,
            idPegawai: idPegawai,
            nip: nip,
            fullName: fullName,
            frontTitle: frontTitle,
            backTitle: backTitle,
            gender: gender,
            employmentStatus: empStatus,
            primaryPosition: position,
            primaryUnit: unit,
            lastEducation: lastEdu,
            phone: phone,
            email: email,
            address: address,
            joinedDate: joinedDate,
            isActive: isActive
        };

        employees.push(empObj);
        employeeMapById.set(idPegawai, empObj);
    });

    // 4. Fetch sheet DB_USERS
    console.log('\n[4/6] Mengunduh data sheet DB_USERS...');
    const usersTable = await fetchGoogleSheet('DB_USERS');
    const userCols = usersTable.cols.map(c => c.label);
    const rawUsers = usersTable.rows;
    console.log(`[OK] Diunduh ${rawUsers.length} baris akun pengguna.`);

    const userAccounts = [];
    const tenantMemberships = [];
    const employeeUserLinks = [];
    const guardianUserLinks = [];

    const seenUsernames = new Set();
    const seenEmails = new Set();

    rawUsers.forEach(r => {
        const row = {};
        r.c.forEach((cell, idx) => {
            row[userCols[idx]] = cell ? (cell.f || cell.v) : null;
        });

        let userId = String(row['USER_ID'] || '').trim();
        if (!userId) return;

        let fullName = String(row['NAMA_LENGKAP'] || '').trim();
        let email = String(row['EMAIL'] || '').trim().toLowerCase();
        const phone = cleanPhone(row['NO_WA']);
        let roleCode = String(row['ROLE'] || 'USTADZ').trim().toUpperCase();

        // Resolusi anomali duplikasi baris USR-WALI-2023006
        if (userId === 'USR-WALI-2023006' && fullName.includes('Eko Purnomo')) {
            console.log(' -> [RESOLVED ANOMALY] Merapikan ID Bpk. Eko Purnomo menjadi USR-WALI-2024006 (sesuai NIS 2024006)');
            userId = 'USR-WALI-2024006';
            email = 'wali.2024006@khodim.com';
        }

        if (seenUsernames.has(userId)) {
            console.warn(`[WARN] Menemukan duplikasi username: ${userId}, dilewati.`);
            return;
        }
        seenUsernames.add(userId);

        if (seenEmails.has(email)) {
            console.warn(`[WARN] Menemukan duplikasi email: ${email}, menyesuaikan suffix...`);
            email = email.replace('@', `.${userId.toLowerCase()}@`);
        }
        seenEmails.add(email);

        const accountId = deterministicUuid(`useraccount-${TENANT_ID}-${userId}`);
        const status = 'ACTIVE';

        // Role ID matching
        let targetRoleId = roleMapByCode.get(roleCode);
        if (!targetRoleId) {
            // Fallback jika belum ada
            targetRoleId = roleMapByCode.get('USTADZ') || roleMapByCode.get('SUPERADMIN');
        }

        userAccounts.push({
            id: accountId,
            username: userId,
            fullName: fullName,
            email: email,
            phone: phone,
            status: status
        });

        // Tenant Membership
        const membershipId = deterministicUuid(`membership-${TENANT_ID}-${accountId}`);
        tenantMemberships.push({
            id: membershipId,
            userId: accountId,
            assignedRoleId: targetRoleId
        });

        // Tautkan Employee User Link jika ini akun staf / pegawai
        // Pola ID akun staf: USR-PGW-001 -> PGW-001
        if (userId.startsWith('USR-PGW-')) {
            const idPegawai = userId.replace('USR-', '');
            const emp = employeeMapById.get(idPegawai);
            if (emp) {
                const linkId = deterministicUuid(`emplink-${emp.id}-${accountId}`);
                employeeUserLinks.push({
                    id: linkId,
                    employeeId: emp.id,
                    userAccountId: accountId
                });
            }
        }

        // Tautkan Guardian User Link jika ini akun wali santri
        if (roleCode === 'WALI_SANTRI') {
            const cleanName = fullName.toLowerCase();
            let matchedGuardianId = guardianMapByName.get(cleanName);
            if (!matchedGuardianId) {
                // Cari fuzzy match dari nama guardian
                for (const [gName, gId] of guardianMapByName.entries()) {
                    if (gName.includes(cleanName) || cleanName.includes(gName)) {
                        matchedGuardianId = gId;
                        break;
                    }
                }
            }

            if (matchedGuardianId) {
                const gLinkId = deterministicUuid(`glink-${matchedGuardianId}-${accountId}`);
                guardianUserLinks.push({
                    id: gLinkId,
                    guardianId: matchedGuardianId,
                    userAccountId: accountId
                });
            }
        }
    });

    console.log(`\n[5/6] Hasil Normalisasi:`);
    console.log(` - Total Peran (Roles): ${rolesToInsert.length}`);
    console.log(` - Total Pegawai (Employees): ${employees.length}`);
    console.log(` - Total Akun Pengguna (User Accounts): ${userAccounts.length}`);
    console.log(` - Total Keanggotaan (Tenant Memberships): ${tenantMemberships.length}`);
    console.log(` - Total Tautan Staf (Employee User Links): ${employeeUserLinks.length}`);
    console.log(` - Total Tautan Wali (Guardian User Links): ${guardianUserLinks.length}`);

    // 5. Menyusun script SQL Idempotent
    console.log('\n[6/6] Menyusun script SQL idempotent...');
    const sqlStatements = [];

    sqlStatements.push(`-- =============================================================================`);
    sqlStatements.push(`-- KHODIM.id — REAL DATA SPREADSHEET MIGRATION (DB_Pegawai, DB_ROLES, DB_USERS)`);
    sqlStatements.push(`-- Source Spreadsheet: ${SPREADSHEET_ID}`);
    sqlStatements.push(`-- Target Tenant: ${TENANT_ID}`);
    sqlStatements.push(`-- Total Pegawai: ${employees.length}, Total Akun: ${userAccounts.length}`);
    sqlStatements.push(`-- =============================================================================\n`);

    // A. Insert Roles
    sqlStatements.push(`-- 1. Master Roles (Peran Akses Tenant)`);
    for (const r of rolesToInsert) {
        sqlStatements.push(`INSERT INTO public.roles (id, tenant_id, code, name, description, is_system, created_at)
VALUES ('${r.id}', '${TENANT_ID}', ${escapeSql(r.code)}, ${escapeSql(r.name)}, ${escapeSql(r.description)}, ${r.isSystem}, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;\n`);
    }

    // B. Insert Employees
    sqlStatements.push(`-- 2. Master Employees (Data Pegawai & Asatidz)`);
    for (const e of employees) {
        sqlStatements.push(`INSERT INTO public.employees (
    id, tenant_id, nip, full_name, front_title, back_title, gender, 
    employment_status, primary_position, primary_unit, last_education, 
    phone_wa, email, address, joined_date, is_active, created_at, updated_at
) VALUES (
    '${e.id}', '${TENANT_ID}', ${escapeSql(e.nip)}, ${escapeSql(e.fullName)}, ${escapeSql(e.frontTitle)}, ${escapeSql(e.backTitle)}, '${e.gender}',
    '${e.employmentStatus}', ${escapeSql(e.primaryPosition)}, ${escapeSql(e.primaryUnit)}, ${escapeSql(e.lastEducation)},
    ${escapeSql(e.phone)}, ${escapeSql(e.email)}, ${escapeSql(e.address)}, ${e.joinedDate ? `'${e.joinedDate}'` : 'NULL'}, ${e.isActive}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    nip = EXCLUDED.nip,
    full_name = EXCLUDED.full_name,
    front_title = EXCLUDED.front_title,
    back_title = EXCLUDED.back_title,
    gender = EXCLUDED.gender,
    employment_status = EXCLUDED.employment_status,
    primary_position = EXCLUDED.primary_position,
    primary_unit = EXCLUDED.primary_unit,
    phone_wa = EXCLUDED.phone_wa,
    email = EXCLUDED.email,
    address = EXCLUDED.address,
    joined_date = EXCLUDED.joined_date,
    is_active = EXCLUDED.is_active,
    updated_at = CURRENT_TIMESTAMP;\n`);
    }

    // C. Insert User Accounts
    sqlStatements.push(`-- 3. Operational User Accounts`);
    for (const u of userAccounts) {
        sqlStatements.push(`INSERT INTO public.user_accounts (
    id, tenant_id, username, full_name, email, phone_wa, status, created_at, updated_at
) VALUES (
    '${u.id}', '${TENANT_ID}', ${escapeSql(u.username)}, ${escapeSql(u.fullName)}, ${escapeSql(u.email)}, ${escapeSql(u.phone)}, '${u.status}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    phone_wa = EXCLUDED.phone_wa,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;\n`);
    }

    // D. Insert Tenant Memberships
    sqlStatements.push(`-- 4. Tenant Memberships & Assigned Roles`);
    for (const m of tenantMemberships) {
        sqlStatements.push(`INSERT INTO public.tenant_memberships (
    id, tenant_id, user_id, assigned_role_id, assigned_role_tenant_id, membership_status, joined_at
) VALUES (
    '${m.id}', '${TENANT_ID}', '${m.userId}', '${m.assignedRoleId}', '${TENANT_ID}', 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, user_id) DO UPDATE SET
    assigned_role_id = EXCLUDED.assigned_role_id,
    assigned_role_tenant_id = EXCLUDED.assigned_role_tenant_id,
    membership_status = 'ACTIVE';\n`);
    }

    // E. Insert Employee User Links
    sqlStatements.push(`-- 5. Employee User Links (1:1 Staff to Account)`);
    for (const l of employeeUserLinks) {
        sqlStatements.push(`INSERT INTO public.employee_user_links (
    id, tenant_id, employee_id, user_account_id, created_at
) VALUES (
    '${l.id}', '${TENANT_ID}', '${l.employeeId}', '${l.userAccountId}', CURRENT_TIMESTAMP
)
ON CONFLICT (employee_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;\n`);
    }

    // F. Insert Guardian User Links
    sqlStatements.push(`-- 6. Guardian User Links (1:1 Wali Santri to Account)`);
    for (const g of guardianUserLinks) {
        sqlStatements.push(`INSERT INTO public.guardian_user_links (
    id, tenant_id, guardian_id, user_account_id, created_at
) VALUES (
    '${g.id}', '${TENANT_ID}', '${g.guardianId}', '${g.userAccountId}', CURRENT_TIMESTAMP
)
ON CONFLICT (guardian_id) DO UPDATE SET user_account_id = EXCLUDED.user_account_id;\n`);
    }

    const outputFilePath = path.join(__dirname, 'imported_employee_user_data.sql');
    fs.writeFileSync(outputFilePath, sqlStatements.join('\n'), 'utf8');
    console.log(`[OK] File SQL berhasil dibuat: ${outputFilePath} (${fs.statSync(outputFilePath).size} bytes)`);

    console.log('\n[RUN] Mengeksekusi SQL ke database Supabase Cloud...');
    const fullSql = fs.readFileSync(outputFilePath, 'utf8');
    const startTime = Date.now();
    const result = await runSqlQuery(fullSql);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    if (!result.success) {
        console.error(`[ERROR] Gagal eksekusi ke Supabase (HTTP ${result.statusCode}):`, result.error);
        process.exit(1);
    }

    console.log(`[SUCCESS] Data Pegawai, Peran, & Pengguna berhasil diimpor dalam ${duration} detik!\n`);

    // Verifikasi data di Supabase
    const verifySql = `
        SELECT 
            (SELECT count(*) FROM public.roles WHERE tenant_id = '${TENANT_ID}' OR tenant_id IS NULL) AS total_roles,
            (SELECT count(*) FROM public.employees WHERE tenant_id = '${TENANT_ID}') AS total_employees,
            (SELECT count(*) FROM public.user_accounts WHERE tenant_id = '${TENANT_ID}') AS total_user_accounts,
            (SELECT count(*) FROM public.tenant_memberships WHERE tenant_id = '${TENANT_ID}') AS total_tenant_memberships,
            (SELECT count(*) FROM public.employee_user_links WHERE tenant_id = '${TENANT_ID}') AS total_employee_user_links,
            (SELECT count(*) FROM public.guardian_user_links WHERE tenant_id = '${TENANT_ID}') AS total_guardian_user_links;
    `;
    const verifyRes = await runSqlQuery(verifySql);
    if (verifyRes.success) {
        console.log('=== VERIFIKASI REKAP DATA TERKINI DI POSTGRESQL SUPABASE ===');
        try {
            console.table(verifyRes.data);
        } catch {
            console.log(verifyRes.data);
        }
    }
}

main().catch(err => {
    console.error('[FATAL]', err);
    process.exit(1);
});
