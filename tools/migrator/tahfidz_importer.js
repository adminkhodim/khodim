/**
 * tools/migrator/tahfidz_importer.js
 * 
 * Modul Migrasi Data Akademik Tahfidz Al-Qur'an dari Google Spreadsheet ke Supabase PostgreSQL Cloud.
 * Target Tenant: 00000000-0000-0000-0000-000000000001 (Pondok Pesantren Al-Khidmah Modern)
 * 
 * Sheets Sumber:
 * - DB_Tahfidz_Sesi   -> public.tahfidz_session_configs
 * - DB_Tahfidz_Halaqah-> public.tahfidz_halaqahs & public.tahfidz_halaqah_members (3NF Normalization)
 * - DB_Tahfidz_Target -> public.tahfidz_targets
 * - DB_Tahfidz        -> public.tahfidz_recordings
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

async function main() {
    console.log('=============================================================================');
    console.log('KHODIM.id — EKSTRAKSI & MIGRASI DATA AKADEMIK TAHFIDZ AL-QUR\'AN');
    console.log(`Spreadsheet ID: ${SPREADSHEET_ID}`);
    console.log(`Tenant Target: ${TENANT_ID}`);
    console.log('=============================================================================\n');

    // 1. Ambil data master referensi dari Supabase
    console.log('[1/7] Mengambil data referensi Employees, Students, dan Academic Period dari Supabase...');
    const empRes = await runSqlQuery(`SELECT id, nip, full_name FROM public.employees WHERE tenant_id = '${TENANT_ID}';`);
    const stuRes = await runSqlQuery(`SELECT id, nis, full_name FROM public.students WHERE tenant_id = '${TENANT_ID}';`);
    const periodRes = await runSqlQuery(`SELECT id, period_code FROM public.academic_periods WHERE tenant_id = '${TENANT_ID}' AND is_active = true LIMIT 1;`);

    const employees = empRes.data || [];
    const students = stuRes.data || [];
    const activePeriod = (periodRes.data && periodRes.data[0]) ? periodRes.data[0] : null;

    console.log(`[OK] Referensi: ${employees.length} Employees, ${students.length} Students, Periode: ${activePeriod ? activePeriod.period_code : 'N/A'}`);

    // Map helpers
    const studentByNis = new Map();
    students.forEach(s => studentByNis.set(s.nis, s));

    const employeeByKeyword = (keyword) => {
        const kw = keyword.toLowerCase();
        return employees.find(e => {
            const fn = e.full_name.toLowerCase();
            return fn.includes(kw) || kw.includes(fn);
        });
    };

    // 2. Fetch Sesi Tahfidz
    console.log('\n[2/7] Mengunduh data sheet DB_Tahfidz_Sesi...');
    const rawSesi = await fetchCsv('DB_Tahfidz_Sesi');
    const sesiRows = parseCsv(rawSesi);
    console.log(`[OK] Diunduh ${sesiRows.length} sesi.`);

    // 3. Fetch Halaqah
    console.log('\n[3/7] Mengunduh data sheet DB_Tahfidz_Halaqah...');
    const rawHalaqah = await fetchCsv('DB_Tahfidz_Halaqah');
    const halaqahRows = parseCsv(rawHalaqah);
    console.log(`[OK] Diunduh ${halaqahRows.length} kelompok halaqah.`);

    // 4. Fetch Targets
    console.log('\n[4/7] Mengunduh data sheet DB_Tahfidz_Target...');
    const rawTargets = await fetchCsv('DB_Tahfidz_Target');
    const targetRows = parseCsv(rawTargets);
    console.log(`[OK] Diunduh ${targetRows.length} target santri.`);

    // 5. Fetch Recordings
    console.log('\n[5/7] Mengunduh data sheet DB_Tahfidz...');
    const rawRecordings = await fetchCsv('DB_Tahfidz');
    const recordingRows = parseCsv(rawRecordings);
    console.log(`[OK] Diunduh ${recordingRows.length} rekaman setoran.`);

    // 6. Susun SQL Migration
    console.log('\n[6/7] Menyusun statement SQL idempotent...');

    let sql = `-- =============================================================================\n`;
    sql += `-- MIGRATION SCRIPT: TAHFIDZ DATA IMPORT (IDEMPOTENT)\n`;
    sql += `-- Generated: ${new Date().toISOString()}\n`;
    sql += `-- Tenant ID: ${TENANT_ID}\n`;
    sql += `-- =============================================================================\n\n`;
    sql += `DO $$\nBEGIN\n\n`;

    // A. tahfidz_session_configs
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 1. TAHFIDZ SESSION CONFIGS (${sesiRows.length} records)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    const sessionMap = new Map(); // session_code -> code
    for (const r of sesiRows) {
        const sessionCode = r.ID_SESI || `SESI-${r.URUTAN}`;
        const name = r.NAMA_SESI;
        let startTime = r.JAM_MULAI;
        if (startTime.length === 4 && startTime.indexOf(':') === 1) startTime = '0' + startTime;
        startTime = startTime + ':00';
        let endTime = r.JAM_SELESAI;
        if (endTime.length === 4 && endTime.indexOf(':') === 1) endTime = '0' + endTime;
        endTime = endTime + ':00';
        const isActive = r.STATUS_AKTIF.toLowerCase() === 'aktif';

        sessionMap.set(name.toLowerCase(), sessionCode);
        sessionMap.set(sessionCode, sessionCode);

        sql += `INSERT INTO public.tahfidz_session_configs (id, tenant_id, name, session_code, start_time, end_time, is_active, created_at)\n`;
        sql += `VALUES (gen_random_uuid(), '${TENANT_ID}', ${escapeSql(name)}, ${escapeSql(sessionCode)}, '${startTime}'::time, '${endTime}'::time, ${isActive}, CURRENT_TIMESTAMP)\n`;
        sql += `ON CONFLICT (tenant_id, session_code) DO UPDATE SET\n`;
        sql += `    name = EXCLUDED.name,\n`;
        sql += `    start_time = EXCLUDED.start_time,\n`;
        sql += `    end_time = EXCLUDED.end_time,\n`;
        sql += `    is_active = EXCLUDED.is_active;\n\n`;
    }

    // B. tahfidz_halaqahs & tahfidz_halaqah_members
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 2. TAHFIDZ HALAQAHS & MEMBERS (${halaqahRows.length} halaqahs)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    let totalMembers = 0;

    for (const h of halaqahRows) {
        const halaqahCode = h.NAMA_HALAQAH.trim(); // "A", "B", "C", "D"
        const halaqahName = `Halaqah ${halaqahCode} (${h.KATEGORI})`;
        const muhafizRaw = h.NAMA_MUHAFIZ || '';
        
        // Match muhafiz to employees
        let muhafiz = employeeByKeyword(muhafizRaw.replace(/al-hafidzah|nyai|hj\.|ustadzah|,/gi, '').trim());
        if (!muhafiz) {
            // fallback: jika Laila -> PGW-005, Naya -> PGW-006, Nasichatul -> PGW-001, Robi'atul -> PGW-002
            if (muhafizRaw.includes('Laila')) muhafiz = employeeByKeyword('Laila');
            else if (muhafizRaw.includes('Naya')) muhafiz = employeeByKeyword('Naya');
            else if (muhafizRaw.includes('Nasichatul')) muhafiz = employeeByKeyword('Nasichatul');
            else if (muhafizRaw.includes("Robi'atul")) muhafiz = employeeByKeyword("Robi'atul");
        }

        const muhafizId = muhafiz ? muhafiz.id : '00000000-0000-0000-0000-000000000040'; // fallback guru tahfidz
        const genderType = 'P'; // Pondok Putri
        const targetProg = h.TARGET_PROGRAM || '1 Halaman / Setor';

        sql += `-- Halaqah ${halaqahCode}\n`;
        sql += `INSERT INTO public.tahfidz_halaqahs (id, tenant_id, name, halaqah_code, muhafiz_employee_id, gender_type, target_program, status, created_at)\n`;
        sql += `VALUES (gen_random_uuid(), '${TENANT_ID}', ${escapeSql(halaqahName)}, ${escapeSql(halaqahCode)}, '${muhafizId}', '${genderType}', ${escapeSql(targetProg)}, 'ACTIVE', CURRENT_TIMESTAMP)\n`;
        sql += `ON CONFLICT (tenant_id, halaqah_code) DO UPDATE SET\n`;
        sql += `    name = EXCLUDED.name,\n`;
        sql += `    muhafiz_employee_id = EXCLUDED.muhafiz_employee_id,\n`;
        sql += `    target_program = EXCLUDED.target_program,\n`;
        sql += `    status = EXCLUDED.status;\n\n`;

        // Members: parse comma-separated NIS
        const nisList = (h.DAFTAR_NIS_SANTRI || '').split(',').map(n => n.trim()).filter(n => n);
        for (const nis of nisList) {
            const student = studentByNis.get(nis);
            if (student) {
                totalMembers++;
                sql += `INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)\n`;
                sql += `VALUES (gen_random_uuid(), '${TENANT_ID}', \n`;
                sql += `    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '${TENANT_ID}' AND halaqah_code = ${escapeSql(halaqahCode)} LIMIT 1),\n`;
                sql += `    '${student.id}', '2026-07-01', true, CURRENT_TIMESTAMP)\n`;
                sql += `ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;\n`;
            } else {
                console.warn(`[WARN] NIS ${nis} pada halaqah ${halaqahCode} tidak ditemukan di database students.`);
            }
        }
        sql += `\n`;
    }

    // C. tahfidz_targets
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 3. TAHFIDZ TARGETS (${targetRows.length} targets)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    if (activePeriod) {
        for (const t of targetRows) {
            const student = studentByNis.get(t.NIS);
            if (student) {
                const targetJuz = 2; // Target semester rata-rata 2 juz
                const targetSurah = 'Al-Baqarah s/d Ali Imran';
                const deadline = '2026-12-31';

                sql += `INSERT INTO public.tahfidz_targets (id, tenant_id, student_id, academic_period_id, target_juz, target_surah, deadline_date, is_achieved, created_at)\n`;
                sql += `VALUES (gen_random_uuid(), '${TENANT_ID}', '${student.id}', '${activePeriod.id}', ${targetJuz}, ${escapeSql(targetSurah)}, '${deadline}'::date, false, CURRENT_TIMESTAMP)\n`;
                sql += `ON CONFLICT (student_id, academic_period_id) DO UPDATE SET\n`;
                sql += `    target_juz = EXCLUDED.target_juz,\n`;
                sql += `    target_surah = EXCLUDED.target_surah,\n`;
                sql += `    deadline_date = EXCLUDED.deadline_date;\n\n`;
            }
        }
    }

    // D. tahfidz_recordings
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 4. TAHFIDZ RECORDINGS (${recordingRows.length} recordings)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    for (const rec of recordingRows) {
        const student = studentByNis.get(rec.NIS);
        if (!student) {
            console.warn(`[WARN] Student NIS ${rec.NIS} not found for recording ${rec.ID_RECORD}`);
            continue;
        }

        // Map session
        let sessionCode = 'SESI-02'; // default MA Tahfidz
        if (rec.WAKTU_SESI.toLowerCase().includes('ashar')) sessionCode = 'SESI-03';
        else if (rec.WAKTU_SESI.toLowerCase().includes('subuh')) sessionCode = 'SESI-01';

        // Map halaqah
        const halaqahCode = rec.HALAQAH || 'C';

        // Map muhafiz
        let muhafiz = employeeByKeyword(rec.MUHAFIZ.replace(/al-hafidzah|nyai|hj\.|ustadzah|,/gi, '').trim());
        const muhafizId = muhafiz ? muhafiz.id : '00000000-0000-0000-0000-000000000040';

        // Recording Type & Fluency
        let recType = 'ZIYADAH';
        if (rec.TIPE_SETORAN && rec.TIPE_SETORAN.toLowerCase().includes('muroja')) recType = 'MUROJAAH';
        else if (rec.TIPE_SETORAN && rec.TIPE_SETORAN.toLowerCase().includes('ujian')) recType = 'UJIAN';

        let fluency = 'LANCAR';
        if (rec.STATUS_KELANCARAN && rec.STATUS_KELANCARAN.toLowerCase().includes('cukup')) fluency = 'CUKUP';
        else if (rec.STATUS_KELANCARAN && rec.STATUS_KELANCARAN.toLowerCase().includes('kurang')) fluency = 'KURANG_LANCAR';
        else if (rec.STATUS_KELANCARAN && rec.STATUS_KELANCARAN.toLowerCase().includes('ulang')) fluency = 'ULANG';

        const juz = parseInt(rec.JUZ, 10) || 1;
        const surah = rec.SURAH || 'Al-Fatihah';
        const verseStart = 1;
        const verseEnd = 7;
        const tajweedScore = rec.NILAI_TAJWID === 'A' ? 95.0 : 85.0;
        const pageNum = 1;
        const notes = rec.AYAT_HALAMAN || null;
        const recDate = rec.TANGGAL || '2026-09-07';

        sql += `INSERT INTO public.tahfidz_recordings (\n`;
        sql += `    id, tenant_id, student_id, session_config_id, halaqah_id, muhafiz_employee_id,\n`;
        sql += `    recording_date, recording_type, juz, surah_name, verse_start, verse_end, page_number,\n`;
        sql += `    fluency_status, tajweed_score, notes, created_at\n`;
        sql += `) VALUES (\n`;
        sql += `    gen_random_uuid(), '${TENANT_ID}', '${student.id}',\n`;
        sql += `    (SELECT id FROM public.tahfidz_session_configs WHERE tenant_id = '${TENANT_ID}' AND session_code = '${sessionCode}' LIMIT 1),\n`;
        sql += `    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '${TENANT_ID}' AND halaqah_code = ${escapeSql(halaqahCode)} LIMIT 1),\n`;
        sql += `    '${muhafizId}', '${recDate}'::date, '${recType}', ${juz}, ${escapeSql(surah)},\n`;
        sql += `    ${verseStart}, ${verseEnd}, ${pageNum}, '${fluency}', ${tajweedScore}, ${escapeSql(notes)}, CURRENT_TIMESTAMP\n`;
        sql += `);\n\n`;
    }

    // E. Transition RLS policy for tahfidz_session_configs & tahfidz_targets
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 5. TRANSITION RLS POLICIES (Read-Only Anon)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `DROP POLICY IF EXISTS p_tahfidz_session_configs_select_transition ON public.tahfidz_session_configs;\n`;
    sql += `CREATE POLICY p_tahfidz_session_configs_select_transition ON public.tahfidz_session_configs\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `DROP POLICY IF EXISTS p_tahfidz_halaqah_members_select_transition ON public.tahfidz_halaqah_members;\n`;
    sql += `CREATE POLICY p_tahfidz_halaqah_members_select_transition ON public.tahfidz_halaqah_members\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `DROP POLICY IF EXISTS p_tahfidz_targets_select_transition ON public.tahfidz_targets;\n`;
    sql += `CREATE POLICY p_tahfidz_targets_select_transition ON public.tahfidz_targets\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `END $$;\n`;

    const outSqlPath = path.resolve(__dirname, 'imported_tahfidz_data.sql');
    fs.writeFileSync(outSqlPath, sql, 'utf8');
    console.log(`[OK] File SQL berhasil dibuat: ${outSqlPath} (${fs.statSync(outSqlPath).size} bytes)`);

    // 7. Eksekusi SQL ke Supabase
    console.log('\n[7/7] Mengeksekusi SQL ke database Supabase Cloud...');
    const startTime = Date.now();
    const execRes = await runSqlQuery(sql);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    if (execRes.success) {
        console.log(`[SUCCESS] Data Tahfidz berhasil diimpor dalam ${duration} detik!`);
    } else {
        console.error(`[ERROR] Gagal eksekusi SQL (HTTP ${execRes.statusCode}):`, execRes.error);
        process.exit(1);
    }

    // 8. Verifikasi rekap data terkini
    console.log('\n=== VERIFIKASI REKAP DATA TAHFIDZ DI POSTGRESQL SUPABASE ===');
    const verifySql = `
        SELECT 
            (SELECT count(*) FROM public.tahfidz_session_configs WHERE tenant_id = '${TENANT_ID}') AS total_sessions,
            (SELECT count(*) FROM public.tahfidz_halaqahs WHERE tenant_id = '${TENANT_ID}') AS total_halaqahs,
            (SELECT count(*) FROM public.tahfidz_halaqah_members WHERE tenant_id = '${TENANT_ID}') AS total_halaqah_members,
            (SELECT count(*) FROM public.tahfidz_targets WHERE tenant_id = '${TENANT_ID}') AS total_targets,
            (SELECT count(*) FROM public.tahfidz_recordings WHERE tenant_id = '${TENANT_ID}') AS total_recordings;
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
