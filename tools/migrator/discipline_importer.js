/**
 * tools/migrator/discipline_importer.js
 * 
 * Modul Migrasi Data Kedisiplinan & Tata Tertib Pesantren dari Google Spreadsheet ke Supabase PostgreSQL Cloud.
 * Target Tenant: 00000000-0000-0000-0000-000000000001 (Pondok Pesantren Al-Khidmah Modern)
 * 
 * Sheets Sumber:
 * - Master_Peraturan       -> public.regulations (11 pasal)
 * - Master_Ambang_SP       -> public.sanction_thresholds (4 ambang SP: SP_1, SP_2, SP_3, DROPOUT)
 * - DB_Pelanggaran_Santri  -> public.student_violations (2 insiden pelanggaran riil)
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
    console.log('KHODIM.id — EKSTRAKSI & MIGRASI MODUL KEDISIPLINAN & TATA TERTIB');
    console.log(`Spreadsheet ID: ${SPREADSHEET_ID}`);
    console.log(`Tenant Target: ${TENANT_ID}`);
    console.log('=============================================================================\n');

    // 1. Ambil data master referensi dari Supabase (Students, Employees)
    console.log('[1/6] Mengambil data referensi Students dan Employees dari Supabase...');
    const stuRes = await runSqlQuery(`SELECT id, nis, full_name FROM public.students WHERE tenant_id = '${TENANT_ID}';`);
    const empRes = await runSqlQuery(`SELECT id, nip, full_name FROM public.employees WHERE tenant_id = '${TENANT_ID}';`);

    const students = stuRes.data || [];
    const employees = empRes.data || [];
    console.log(`[OK] Referensi: ${students.length} Students, ${employees.length} Employees`);

    const studentByNis = new Map();
    students.forEach(s => studentByNis.set(s.nis, s));

    // Default pembina / reporter
    // Kepala kepesantrenan / pengasuh
    const defaultReporter = employees.find(e => e.full_name.includes('Nazirul') || e.full_name.includes('Ahmad Fauzi')) || employees[0];
    const defaultReporterId = defaultReporter ? defaultReporter.id : '00000000-0000-0000-0000-000000000040';

    // 2. Fetch Master_Peraturan
    console.log('\n[2/6] Mengunduh data sheet Master_Peraturan...');
    const rawPeraturan = await fetchCsv('Master_Peraturan');
    const peraturanRows = parseCsv(rawPeraturan);
    console.log(`[OK] Diunduh ${peraturanRows.length} pasal peraturan.`);

    // 3. Fetch Master_Ambang_SP
    console.log('\n[3/6] Mengunduh data sheet Master_Ambang_SP...');
    const rawAmbang = await fetchCsv('Master_Ambang_SP');
    const ambangRows = parseCsv(rawAmbang);
    console.log(`[OK] Diunduh ${ambangRows.length} level ambang SP.`);

    // 4. Fetch DB_Pelanggaran_Santri
    console.log('\n[4/6] Mengunduh data sheet DB_Pelanggaran_Santri...');
    const rawPelanggaran = await fetchCsv('DB_Pelanggaran_Santri');
    const pelanggaranRows = parseCsv(rawPelanggaran);
    console.log(`[OK] Diunduh ${pelanggaranRows.length} rekaman insiden pelanggaran.`);

    // 5. Susun SQL Script
    console.log('\n[5/6] Menyusun statement SQL idempotent untuk Kedisiplinan...');
    let sql = `-- =============================================================================\n`;
    sql += `-- MIGRATION SCRIPT: DISCIPLINE & REGULATIONS IMPORT (IDEMPOTENT)\n`;
    sql += `-- Generated: ${new Date().toISOString()}\n`;
    sql += `-- Tenant ID: ${TENANT_ID}\n`;
    sql += `-- =============================================================================\n\n`;
    sql += `DO $$\nBEGIN\n\n`;

    // A. Master Peraturan (public.regulations)
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 1. REGULATIONS (${peraturanRows.length} pasal)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    for (const r of peraturanRows) {
        const articleCode = r['Kode Pasal'] || '';
        const rawCategory = (r['Kategori'] || 'Ringan').toUpperCase();
        let category = 'RINGAN';
        if (rawCategory.includes('SEDANG')) category = 'SEDANG';
        else if (rawCategory.includes('BERAT')) category = 'BERAT';

        const description = r['Nama Pelanggaran / Aturan'] || '';
        const defaultPoints = parseInt(r['Poin'], 10) || 5;
        const defaultSanction = r["Sanksi / Ta'zir Standar"] || null;
        const status = (r['Status Aktif'] || 'Aktif').toLowerCase() === 'aktif' ? 'ACTIVE' : 'INACTIVE';

        sql += `INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)\n`;
        sql += `VALUES (gen_random_uuid(), '${TENANT_ID}', ${escapeSql(articleCode)}, ${escapeSql(description)}, '${category}', ${defaultPoints}, ${escapeSql(defaultSanction)}, '${status}', CURRENT_TIMESTAMP)\n`;
        sql += `ON CONFLICT (tenant_id, article_code) DO UPDATE SET\n`;
        sql += `    description = EXCLUDED.description,\n`;
        sql += `    category = EXCLUDED.category,\n`;
        sql += `    default_points = EXCLUDED.default_points,\n`;
        sql += `    default_sanction = EXCLUDED.default_sanction,\n`;
        sql += `    status = EXCLUDED.status;\n\n`;
    }

    // B. Master Ambang SP (public.sanction_thresholds)
    // Map sheet level to CHECK constraint: ('SP_1', 'SP_2', 'SP_3', 'DROPOUT')
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 2. SANCTION THRESHOLDS (${ambangRows.length} ambang SP)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    for (const a of ambangRows) {
        const rawLevel = a['Level SP'] || '';
        let thresholdLevel = null;
        if (rawLevel.includes('SP 1') || rawLevel.includes('Peringatan Lisan')) {
            // Peringatan lisan / SP 1
            thresholdLevel = rawLevel.includes('Peringatan Lisan') ? 'SP_1' : 'SP_1';
        }
        if (rawLevel.includes('SP 1')) thresholdLevel = 'SP_1';
        else if (rawLevel.includes('SP 2')) thresholdLevel = 'SP_2';
        else if (rawLevel.includes('SP 3') || rawLevel.includes('Drop Out')) thresholdLevel = 'SP_3';

        if (!thresholdLevel) {
            // Check if DROPOUT
            if (rawLevel.toLowerCase().includes('drop out') || rawLevel.toLowerCase().includes('dikeluarkan')) {
                thresholdLevel = 'DROPOUT';
            } else {
                continue; // skip unmapped
            }
        }

        const minPoints = parseInt(a['Batas Poin Min'], 10) || 0;
        const maxPoints = parseInt(a['Batas Poin Max'], 10) || 999;
        const defaultAction = `${a['Tindakan / Konsekuensi'] || ''} (Kewenangan: ${a['Kewenangan Eksekusi'] || ''}, Panggilan Wali: ${a['Panggilan Wali'] || ''})`.trim();

        sql += `INSERT INTO public.sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, default_action, status, created_at)\n`;
        sql += `VALUES (gen_random_uuid(), '${TENANT_ID}', '${thresholdLevel}', ${minPoints}, ${maxPoints}, ${escapeSql(defaultAction)}, 'ACTIVE', CURRENT_TIMESTAMP)\n`;
        sql += `ON CONFLICT (tenant_id, threshold_level) DO UPDATE SET\n`;
        sql += `    min_points = EXCLUDED.min_points,\n`;
        sql += `    max_points = EXCLUDED.max_points,\n`;
        sql += `    default_action = EXCLUDED.default_action,\n`;
        sql += `    status = EXCLUDED.status;\n\n`;
    }

    // Tambahkan DROPOUT jika belum terdaftar
    sql += `INSERT INTO public.sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, default_action, status, created_at)\n`;
    sql += `VALUES (gen_random_uuid(), '${TENANT_ID}', 'DROPOUT', 200, 999, 'Dikembalikan ke Orang Tua / Dikeluarkan dari Pondok Pesantren (Kewenangan: Pengasuh)', 'ACTIVE', CURRENT_TIMESTAMP)\n`;
    sql += `ON CONFLICT (tenant_id, threshold_level) DO NOTHING;\n\n`;

    // C. Student Violations (public.student_violations)
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 3. STUDENT VIOLATIONS (${pelanggaranRows.length} insiden)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    for (const v of pelanggaranRows) {
        const student = studentByNis.get(v.NIS);
        if (!student) {
            console.warn(`[WARN] Santri NIS ${v.NIS} tidak ditemukan.`);
            continue;
        }

        const violationNumber = v['ID Pelanggaran'];
        const incidentDate = v['Tanggal'] || '2026-08-29';
        const points = parseInt(v['Poin'], 10) || 5;
        const sanctionNotes = `${v['Tindakan / Sanksi'] || ''} | ${v['Catatan Khusus'] || ''}`.replace(/^ \| | \| $/g, '').trim();
        
        let sanctionStatus = 'PENDING';
        const rawStatus = (v['Status'] || '').toLowerCase();
        if (rawStatus.includes('selesai')) sanctionStatus = 'RESOLVED';
        else if (rawStatus.includes('tindak') || rawStatus.includes('proses')) sanctionStatus = 'IN_PROGRESS';

        const jenisPelanggaran = v['Jenis Pelanggaran'] || '';

        sql += `INSERT INTO public.student_violations (\n`;
        sql += `    id, tenant_id, student_id, regulation_id, evaluated_threshold_id,\n`;
        sql += `    violation_number, incident_date, points_awarded, sanction_notes, sanction_status, reported_by, created_at\n`;
        sql += `) VALUES (\n`;
        sql += `    gen_random_uuid(), '${TENANT_ID}', '${student.id}',\n`;
        sql += `    (SELECT id FROM public.regulations WHERE tenant_id = '${TENANT_ID}' AND (description ILIKE ${escapeSql('%' + jenisPelanggaran + '%')} OR article_code = 'PASAL-01') LIMIT 1),\n`;
        sql += `    (SELECT id FROM public.sanction_thresholds WHERE tenant_id = '${TENANT_ID}' AND min_points <= ${points} AND max_points >= ${points} LIMIT 1),\n`;
        sql += `    ${escapeSql(violationNumber)}, '${incidentDate}'::date, ${points}, ${escapeSql(sanctionNotes)}, '${sanctionStatus}', '${defaultReporterId}', CURRENT_TIMESTAMP\n`;
        sql += `);\n\n`;
    }

    // D. Transition RLS Policies (Read-Only Anon)
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- 4. TRANSITION RLS POLICIES (Read-Only Anon)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `DROP POLICY IF EXISTS p_regulations_select_transition ON public.regulations;\n`;
    sql += `CREATE POLICY p_regulations_select_transition ON public.regulations\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `DROP POLICY IF EXISTS p_sanction_thresholds_select_transition ON public.sanction_thresholds;\n`;
    sql += `CREATE POLICY p_sanction_thresholds_select_transition ON public.sanction_thresholds\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `DROP POLICY IF EXISTS p_student_violations_select_transition ON public.student_violations;\n`;
    sql += `CREATE POLICY p_student_violations_select_transition ON public.student_violations\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `END $$;\n`;

    const outSqlPath = path.resolve(__dirname, 'imported_discipline_data.sql');
    fs.writeFileSync(outSqlPath, sql, 'utf8');
    console.log(`[OK] File SQL berhasil dibuat: ${outSqlPath} (${fs.statSync(outSqlPath).size} bytes)`);

    // 6. Eksekusi ke database Supabase
    console.log('\n[6/6] Mengeksekusi SQL ke database Supabase Cloud...');
    const startTime = Date.now();
    const execRes = await runSqlQuery(sql);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    if (execRes.success) {
        console.log(`[SUCCESS] Data Kedisiplinan berhasil diimpor dalam ${duration} detik!`);
    } else {
        console.error(`[ERROR] Gagal eksekusi SQL (HTTP ${execRes.statusCode}):`, execRes.error);
        process.exit(1);
    }

    // 7. Verifikasi rekap data terkini
    console.log('\n=== VERIFIKASI REKAP DATA KEDISIPLINAN DI POSTGRESQL SUPABASE ===');
    const verifySql = `
        SELECT 
            (SELECT count(*) FROM public.regulations WHERE tenant_id = '${TENANT_ID}') AS total_regulations,
            (SELECT count(*) FROM public.sanction_thresholds WHERE tenant_id = '${TENANT_ID}') AS total_thresholds,
            (SELECT count(*) FROM public.student_violations WHERE tenant_id = '${TENANT_ID}') AS total_violations;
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
