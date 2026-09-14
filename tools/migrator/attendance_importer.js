/**
 * tools/migrator/attendance_importer.js
 * 
 * Modul Migrasi Data Presensi Harian dari Google Spreadsheet ke Supabase PostgreSQL Cloud.
 * Target Tenant: 00000000-0000-0000-0000-000000000001 (Pondok Pesantren Al-Khidmah Modern)
 * 
 * Sheets Sumber:
 * - Master_Absensi -> public.attendance_policies (6 sesi kebijakan presensi)
 * - ABSENSI        -> public.student_attendances (6 catatan presensi riil santri)
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SPREADSHEET_ID = '1k16KlEIL0Rl8RctzJl9IEWbe5rjs1SBUddPlyoiT2yY';
const TENANT_ID = '00000000-0000-0000-0000-000000000001';

let managementToken = '';
function getManagementToken() {
    if (!managementToken) {
        managementToken = execSync('powershell -ExecutionPolicy Bypass -File tools/get_token.ps1', { encoding: 'utf8' }).trim();
    }
    return managementToken;
}

function fetchCsv(sheetName) {
    return new Promise((resolve, reject) => {
        const url = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
        https.get(url, res => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(data));
        }).on('error', reject);
    });
}

function parseCsv(csvText) {
    const lines = [];
    let currentLine = [];
    let currentField = '';
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
        const char = csvText[i];
        const nextChar = csvText[i + 1];

        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                currentField += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === ',' && !inQuotes) {
            currentLine.push(currentField.trim());
            currentField = '';
        } else if ((char === '\r' || char === '\n') && !inQuotes) {
            if (char === '\r' && nextChar === '\n') i++;
            currentLine.push(currentField.trim());
            if (currentLine.some(f => f.length > 0)) {
                lines.push(currentLine);
            }
            currentLine = [];
            currentField = '';
        } else {
            currentField += char;
        }
    }
    if (currentField.length > 0 || currentLine.length > 0) {
        currentLine.push(currentField.trim());
        if (currentLine.some(f => f.length > 0)) {
            lines.push(currentLine);
        }
    }

    if (lines.length === 0) return [];
    const headers = lines[0].map(h => h.replace(/^["']|["']$/g, ''));
    return lines.slice(1).map(row => {
        const obj = {};
        headers.forEach((h, idx) => {
            obj[h] = row[idx] !== undefined ? row[idx] : '';
        });
        return obj;
    });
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

function escapeSql(val) {
    if (val === null || val === undefined || val === '') return 'NULL';
    return `'${String(val).replace(/'/g, "''")}'`;
}

// Convert "4:30" or "15:15" to "HH:MM:SS"
function formatTime(str, defaultVal = '07:00:00') {
    if (!str) return defaultVal;
    const clean = str.replace('.', ':').trim();
    const parts = clean.split(':');
    if (parts.length >= 2) {
        const h = parts[0].padStart(2, '0');
        const m = parts[1].padStart(2, '0');
        const s = parts[2] ? parts[2].padStart(2, '0') : '00';
        return `${h}:${m}:${s}`;
    }
    return defaultVal;
}

// Add minutes to "HH:MM:SS"
function addMinutes(timeStr, mins) {
    const [h, m, s] = timeStr.split(':').map(Number);
    const date = new Date(2000, 0, 1, h, m + mins, s || 0);
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
}

async function main() {
    console.log('=============================================================================');
    console.log('KHODIM.id — EKSTRAKSI & MIGRASI MODUL PRESENSI HARIAN PESANTREN');
    console.log(`Spreadsheet ID: ${SPREADSHEET_ID}`);
    console.log(`Tenant Target: ${TENANT_ID}`);
    console.log('=============================================================================\n');

    // 1. Ambil data referensi Students dan User Accounts dari Supabase
    console.log('[1/5] Mengambil data referensi Students dan User Accounts dari Supabase...');
    const stuRes = await runSqlQuery(`SELECT id, nis, full_name FROM public.students WHERE tenant_id = '${TENANT_ID}';`);
    const usrRes = await runSqlQuery(`SELECT id, username FROM public.user_accounts WHERE tenant_id = '${TENANT_ID}';`);

    const students = stuRes.data || [];
    const userAccounts = usrRes.data || [];
    console.log(`[OK] Referensi: ${students.length} Students, ${userAccounts.length} User Accounts`);

    const studentByNis = new Map();
    students.forEach(s => studentByNis.set(s.nis, s));

    const defaultAdminUser = userAccounts.find(u => u.username === 'USR-PGW-004' || u.username === 'admin') || userAccounts[0];
    const defaultScannerId = defaultAdminUser ? defaultAdminUser.id : null;

    // 2. Fetch Master_Absensi
    console.log('\n[2/5] Mengunduh data sheet Master_Absensi...');
    const rawMaster = await fetchCsv('Master_Absensi');
    const masterRows = parseCsv(rawMaster);
    console.log(`[OK] Diunduh ${masterRows.length} sesi kebijakan presensi.`);

    // 3. Fetch ABSENSI
    console.log('\n[3/5] Mengunduh data sheet ABSENSI...');
    const rawAbsensi = await fetchCsv('ABSENSI');
    const absensiRows = parseCsv(rawAbsensi);
    console.log(`[OK] Diunduh ${absensiRows.length} catatan log presensi.`);

    // 4. Susun SQL Script
    console.log('\n[4/5] Menyusun statement SQL idempotent untuk Presensi Harian...');
    let sql = `-- =============================================================================\n`;
    sql += `-- MIGRATION SCRIPT: ATTENDANCE POLICIES & STUDENT ATTENDANCES (IDEMPOTENT)\n`;
    sql += `-- Generated: ${new Date().toISOString()}\n`;
    sql += `-- Tenant ID: ${TENANT_ID}\n`;
    sql += `-- =============================================================================\n\n`;
    sql += `DO $$\nBEGIN\n\n`;

    // A. Attendance Policies (public.attendance_policies)
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 1. ATTENDANCE POLICIES (${masterRows.length} sesi)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    for (const m of masterRows) {
        const policyCode = m['Kode Sesi'] || '';
        const policyName = m['Nama Sesi / Kegiatan'] || '';
        const rawCategory = m['Kategori'] || 'Sholat Jamaah';
        let category = 'IBADAH';
        if (rawCategory.includes('Diniyah') || rawCategory.includes('Sekolah') || rawCategory.includes('Akademik')) {
            category = 'AKADEMIK';
        } else if (rawCategory.includes('Asrama') || rawCategory.includes('Pengajian')) {
            category = 'ASRAMA';
        }

        const startTime = formatTime(m['Waktu Mulai'], '05:00:00');
        const toleransiMenit = parseInt(m['Batas Toleransi (Menit)'], 10) || 15;
        const lateThreshold = addMinutes(startTime, toleransiMenit);
        const endTime = addMinutes(startTime, 60); // default durasi sesi 60 menit
        const status = (m['Status Aktif'] || 'Aktif').toLowerCase() === 'aktif' ? 'ACTIVE' : 'INACTIVE';

        sql += `INSERT INTO public.attendance_policies (\n`;
        sql += `    id, tenant_id, policy_name, policy_code, category, start_time, late_threshold, end_time, status, created_at\n`;
        sql += `) VALUES (\n`;
        sql += `    gen_random_uuid(), '${TENANT_ID}', ${escapeSql(policyName)}, ${escapeSql(policyCode)}, '${category}',\n`;
        sql += `    '${startTime}'::time, '${lateThreshold}'::time, '${endTime}'::time, '${status}', CURRENT_TIMESTAMP\n`;
        sql += `)\n`;
        sql += `ON CONFLICT (tenant_id, policy_code) DO UPDATE SET\n`;
        sql += `    policy_name = EXCLUDED.policy_name,\n`;
        sql += `    category = EXCLUDED.category,\n`;
        sql += `    start_time = EXCLUDED.start_time,\n`;
        sql += `    late_threshold = EXCLUDED.late_threshold,\n`;
        sql += `    end_time = EXCLUDED.end_time,\n`;
        sql += `    status = EXCLUDED.status;\n\n`;
    }

    // B. Student Attendances (public.student_attendances)
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 2. STUDENT ATTENDANCES (${absensiRows.length} catatan log)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    for (const a of absensiRows) {
        const student = studentByNis.get(a.NIS);
        if (!student) {
            console.warn(`[WARN] Santri NIS ${a.NIS} (${a.Nama}) tidak ditemukan dalam database.`);
            continue;
        }

        const attDate = a['Tanggal'] || '2026-08-29';
        const attTime = formatTime(a['Waktu'], '19:46:00');
        const rawStatus = (a['Status'] || 'Hadir').toUpperCase();
        
        let status = 'HADIR';
        if (rawStatus.includes('TERLAMBAT')) status = 'TERLAMBAT';
        else if (rawStatus.includes('IZIN')) status = 'IZIN';
        else if (rawStatus.includes('SAKIT')) status = 'SAKIT';
        else if (rawStatus.includes('ALPA') || rawStatus.includes('ALFA') || rawStatus.includes('GHAIB')) status = 'GHAIB';

        const kegiatan = a['Kegiatan'] || 'KBM Madrasah Diniyah / Formal';
        const notes = a['Keterangan'] ? a['Keterangan'] : null;

        sql += `INSERT INTO public.student_attendances (\n`;
        sql += `    id, tenant_id, student_id, policy_id, attendance_date, attendance_time, status, notes, scanned_by, created_at\n`;
        sql += `) VALUES (\n`;
        sql += `    gen_random_uuid(), '${TENANT_ID}', '${student.id}',\n`;
        sql += `    (SELECT id FROM public.attendance_policies WHERE tenant_id = '${TENANT_ID}' AND (policy_name ILIKE ${escapeSql('%' + kegiatan + '%')} OR policy_code = 'SESI-03') LIMIT 1),\n`;
        sql += `    '${attDate}'::date, '${attTime}'::time, '${status}', ${escapeSql(notes)}, ${escapeSql(defaultScannerId)}, CURRENT_TIMESTAMP\n`;
        sql += `);\n\n`;
    }

    // C. Transition RLS Policies (Read-Only Anon)
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 3. TRANSITION RLS POLICIES (Read-Only Anon)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `DROP POLICY IF EXISTS p_attendance_policies_select_transition ON public.attendance_policies;\n`;
    sql += `CREATE POLICY p_attendance_policies_select_transition ON public.attendance_policies\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `DROP POLICY IF EXISTS p_student_attendances_select_transition ON public.student_attendances;\n`;
    sql += `CREATE POLICY p_student_attendances_select_transition ON public.student_attendances\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `END $$;\n`;

    const outSqlPath = path.resolve(__dirname, 'imported_attendance_data.sql');
    fs.writeFileSync(outSqlPath, sql, 'utf8');
    console.log(`[OK] File SQL berhasil dibuat: ${outSqlPath} (${fs.statSync(outSqlPath).size} bytes)`);

    // 5. Eksekusi ke database Supabase Cloud
    console.log('\n[5/5] Mengeksekusi SQL ke database Supabase Cloud...');
    const startTime = Date.now();
    const execRes = await runSqlQuery(sql);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    if (execRes.success) {
        console.log(`[SUCCESS] Data Presensi Harian berhasil diimpor dalam ${duration} detik!`);
    } else {
        console.error(`[ERROR] Gagal eksekusi SQL (HTTP ${execRes.statusCode}):`, execRes.error);
        process.exit(1);
    }

    // 6. Verifikasi rekap data terkini
    console.log('\n=== VERIFIKASI REKAP DATA PRESENSI DI POSTGRESQL SUPABASE ===');
    const verifySql = `
        SELECT 
            (SELECT count(*) FROM public.attendance_policies WHERE tenant_id = '${TENANT_ID}') AS total_policies,
            (SELECT count(*) FROM public.student_attendances WHERE tenant_id = '${TENANT_ID}') AS total_attendances;
    `;
    const verifyRes = await runSqlQuery(verifySql);
    if (verifyRes.success) {
        console.table(verifyRes.data);
    }
}

main().catch(err => {
    console.error('Fatal Error:', err);
    process.exit(1);
});
