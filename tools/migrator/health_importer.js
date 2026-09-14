/**
 * tools/migrator/health_importer.js
 * 
 * Modul Migrasi Data Poskestren / Rekam Medis Santri dari Google Spreadsheet ke Supabase PostgreSQL Cloud.
 * Target Tenant: 00000000-0000-0000-0000-000000000001 (Pondok Pesantren Al-Khidmah Modern)
 * 
 * Sheet Sumber:
 * - DB_Kesehatan_Santri -> public.student_health_records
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

function mapPatientStatus(rawStatus, tindakan) {
    const combined = `${rawStatus || ''} ${tindakan || ''}`.toLowerCase();
    if (combined.includes('rujuk') || combined.includes('rumah sakit') || combined.includes('rs')) {
        return 'RUJUK_RS';
    }
    if (combined.includes('isolasi') || combined.includes('kamar isolasi')) {
        return 'ISOLASI_ASRAMA';
    }
    // Default & umum: Kembali ke asrama / rawat jalan
    return 'RAWAT_JALAN';
}

async function main() {
    console.log('=============================================================================');
    console.log('KHODIM.id — EKSTRAKSI & MIGRASI MODUL POSKESTREN / REKAM MEDIS SANTRI');
    console.log(`Spreadsheet ID: ${SPREADSHEET_ID}`);
    console.log(`Tenant Target: ${TENANT_ID}`);
    console.log('=============================================================================\n');

    // 1. Ambil data referensi Students dan Employees dari Supabase
    console.log('[1/5] Mengambil data referensi Students dan Employees dari Supabase...');
    const stuRes = await runSqlQuery(`SELECT id, nis, full_name FROM public.students WHERE tenant_id = '${TENANT_ID}';`);
    const empRes = await runSqlQuery(`SELECT id, nip, full_name FROM public.employees WHERE tenant_id = '${TENANT_ID}';`);

    const students = stuRes.data || [];
    const employees = empRes.data || [];
    console.log(`[OK] Referensi: ${students.length} Students, ${employees.length} Employees`);

    const studentByNis = new Map();
    students.forEach(s => studentByNis.set(s.nis, s));

    // 2. Fetch DB_Kesehatan_Santri
    console.log('\n[2/5] Mengunduh data sheet DB_Kesehatan_Santri...');
    const rawHealth = await fetchCsv('DB_Kesehatan_Santri');
    const healthRows = parseCsv(rawHealth);
    console.log(`[OK] Diunduh ${healthRows.length} catatan rekam medis kesehatan.`);

    // 3. Susun SQL Script Idempotent
    console.log('\n[3/5] Menyusun statement SQL idempotent untuk Rekam Medis Santri...');
    let sql = `-- =============================================================================\n`;
    sql += `-- MIGRATION SCRIPT: STUDENT HEALTH RECORDS (IDEMPOTENT)\n`;
    sql += `-- Generated: ${new Date().toISOString()}\n`;
    sql += `-- Tenant ID: ${TENANT_ID}\n`;
    sql += `-- =============================================================================\n\n`;
    sql += `DO $$\nBEGIN\n\n`;

    // Pastikan constraint UNIQUE (tenant_id, record_number) tersedia agar idempotent
    sql += `IF NOT EXISTS (\n`;
    sql += `    SELECT 1 FROM pg_constraint WHERE conname = 'uq_student_health_records_tenant_record'\n`;
    sql += `) THEN\n`;
    sql += `    ALTER TABLE public.student_health_records\n`;
    sql += `        ADD CONSTRAINT uq_student_health_records_tenant_record UNIQUE (tenant_id, record_number);\n`;
    sql += `END IF;\n\n`;

    // student_health_records
    for (const h of healthRows) {
        const recordNum = h['ID Periksa'] || `MED-${Date.now()}`;
        const student = studentByNis.get(h.NIS);

        if (!student) {
            console.warn(`[WARN] Santri NIS ${h.NIS} (${h['Nama Santri']}) tidak ditemukan di DB. Dilewati.`);
            continue;
        }

        const checkupDate = h['Tanggal Periksa'] || new Date().toISOString().split('T')[0];
        const complaint = h['Keluhan'] || 'Pemeriksaan Kesehatan Rutin';
        const diagnosis = h['Diagnosa'] || null;
        
        let treatment = h['Tindakan'] || '';
        if (h['Catatan Medis']) {
            treatment = treatment ? `${treatment} (Catatan: ${h['Catatan Medis']})` : h['Catatan Medis'];
        }
        const prescription = h['Obat / Terapi'] || null;
        const externalMedic = h['Petugas / Dokter'] || 'Petugas Poskestren';
        const patientStatus = mapPatientStatus(h['Status Perawatan'], h['Tindakan']);

        sql += `INSERT INTO public.student_health_records (\n`;
        sql += `    id, tenant_id, student_id, record_number, checkup_date,\n`;
        sql += `    complaint, diagnosis, treatment, prescription,\n`;
        sql += `    medical_officer_employee_id, external_medical_officer_name, patient_status, created_at\n`;
        sql += `) VALUES (\n`;
        sql += `    gen_random_uuid(), '${TENANT_ID}', '${student.id}', ${escapeSql(recordNum)}, '${checkupDate}'::date,\n`;
        sql += `    ${escapeSql(complaint)}, ${escapeSql(diagnosis)}, ${escapeSql(treatment)}, ${escapeSql(prescription)},\n`;
        sql += `    NULL, ${escapeSql(externalMedic)}, '${patientStatus}', CURRENT_TIMESTAMP\n`;
        sql += `)\n`;
        sql += `ON CONFLICT (tenant_id, record_number) DO UPDATE SET\n`;
        sql += `    student_id = EXCLUDED.student_id,\n`;
        sql += `    checkup_date = EXCLUDED.checkup_date,\n`;
        sql += `    complaint = EXCLUDED.complaint,\n`;
        sql += `    diagnosis = EXCLUDED.diagnosis,\n`;
        sql += `    treatment = EXCLUDED.treatment,\n`;
        sql += `    prescription = EXCLUDED.prescription,\n`;
        sql += `    external_medical_officer_name = EXCLUDED.external_medical_officer_name,\n`;
        sql += `    patient_status = EXCLUDED.patient_status;\n\n`;
    }

    // Transition RLS Policies (Read-Only Anon)
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `-- TRANSITION RLS POLICIES (Read-Only Anon)\n`;
    sql += `-- -----------------------------------------------------------------------------\n`;
    sql += `DROP POLICY IF EXISTS p_student_health_records_select_transition ON public.student_health_records;\n`;
    sql += `CREATE POLICY p_student_health_records_select_transition ON public.student_health_records\n`;
    sql += `    FOR SELECT TO anon\n`;
    sql += `    USING (tenant_id = public.current_tenant_id());\n\n`;

    sql += `END $$;\n`;

    const outSqlPath = path.resolve(__dirname, 'imported_health_data.sql');
    fs.writeFileSync(outSqlPath, sql, 'utf8');
    console.log(`[OK] File SQL berhasil dibuat: ${outSqlPath} (${fs.statSync(outSqlPath).size} bytes)`);

    // 4. Eksekusi ke database Supabase Cloud
    console.log('\n[4/5] Mengeksekusi SQL ke database Supabase Cloud...');
    const startTime = Date.now();
    const execRes = await runSqlQuery(sql);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    if (execRes.success) {
        console.log(`[SUCCESS] Data Rekam Medis Poskestren berhasil diimpor dalam ${duration} detik!`);
    } else {
        console.error(`[ERROR] Gagal eksekusi SQL (HTTP ${execRes.statusCode}):`, execRes.error);
        process.exit(1);
    }

    // 5. Verifikasi rekap data terkini
    console.log('\n=== VERIFIKASI REKAP DATA REKAM MEDIS DI POSTGRESQL SUPABASE ===');
    const verifySql = `
        SELECT 
            shr.record_number,
            shr.checkup_date,
            s.nis,
            s.full_name AS student_name,
            shr.complaint,
            shr.diagnosis,
            shr.patient_status,
            shr.external_medical_officer_name
        FROM public.student_health_records shr
        JOIN public.students s ON s.id = shr.student_id
        WHERE shr.tenant_id = '${TENANT_ID}';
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
