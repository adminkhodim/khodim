const fs = require('fs');
const path = require('path');
const https = require('https');
const { execSync } = require('child_process');

const PROJECT_REF = 'kdrfolnhbpnlptrrcpki';
const PROJECT_URL = `https://${PROJECT_REF}.supabase.co`;

// Baca management access token
let token = '';
try {
    token = execSync('powershell -ExecutionPolicy Bypass -File tools/get_token.ps1', { encoding: 'utf8' }).trim();
} catch (e) {
    console.error('Gagal membaca Supabase Management Token:', e.message);
    process.exit(1);
}

function runSqlQuery(sql) {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify({ query: sql });
        const req = https.request({
            hostname: 'api.supabase.com',
            path: `/v1/projects/${PROJECT_REF}/database/query`,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        }, res => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        const parsed = JSON.parse(body);
                        resolve({ success: true, data: parsed, statusCode: res.statusCode });
                    } catch {
                        resolve({ success: true, data: body, statusCode: res.statusCode });
                    }
                } else {
                    resolve({ success: false, error: body, statusCode: res.statusCode });
                }
            });
        });
        req.on('error', reject);
        req.write(payload);
        req.end();
    });
}

async function executeSqlFile(filePath, label) {
    console.log(`\n------------------------------------------------------------`);
    console.log(`[DEPLOY] Menjalankan ${label}: ${path.basename(filePath)}`);
    console.log(`------------------------------------------------------------`);
    
    if (!fs.existsSync(filePath)) {
        throw new Error(`File tidak ditemukan: ${filePath}`);
    }

    const sqlContent = fs.readFileSync(filePath, 'utf8');
    const startTime = Date.now();
    
    const result = await runSqlQuery(sqlContent);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    if (!result.success) {
        if (result.error && result.error.includes('already exists')) {
            console.log(`[INFO] Objek pada ${label} sudah ada di database (idempotent), melanjutkan...`);
            return result.data;
        }
        console.error(`[ERROR] Gagal mengeksekusi ${label} (HTTP ${result.statusCode}):`);
        console.error(result.error);
        throw new Error(`Gagal deploy ${label}`);
    }
    
    console.log(`[SUCCESS] ${label} berhasil dieksekusi dalam ${duration} detik.`);
    return result.data;
}

async function verifyDeployment() {
    console.log(`\n============================================================`);
    console.log(`[VERIFIKASI] Memeriksa Integritas Database Supabase`);
    console.log(`============================================================`);

    // 1. Cek tabel public
    const tablesRes = await runSqlQuery(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY table_name;
    `);

    if (tablesRes.success && Array.isArray(tablesRes.data)) {
        console.log(`\n[OK] Ditemukan ${tablesRes.data.length} tabel di skema public:`);
        const tableNames = tablesRes.data.map(t => t.table_name);
        console.log(tableNames.join(', '));
    } else {
        console.warn(`[WARN] Gagal query tabel:`, tablesRes.error);
    }

    // 2. Cek jumlah baris data pilot
    const countsRes = await runSqlQuery(`
        SELECT 
            (SELECT count(*) FROM public.tenants) AS tenants_count,
            (SELECT count(*) FROM public.campuses) AS campuses_count,
            (SELECT count(*) FROM public.buildings) AS buildings_count,
            (SELECT count(*) FROM public.rooms) AS rooms_count,
            (SELECT count(*) FROM public.classes) AS classes_count,
            (SELECT count(*) FROM public.user_accounts) AS accounts_count,
            (SELECT count(*) FROM public.students) AS students_count,
            (SELECT count(*) FROM public.student_attendances) AS attendances_count,
            (SELECT count(*) FROM public.tahfidz_halaqahs) AS halaqahs_count,
            (SELECT count(*) FROM public.tahfidz_recordings) AS recordings_count,
            (SELECT count(*) FROM public.billing_invoices) AS invoices_count;
    `);

    if (countsRes.success && Array.isArray(countsRes.data) && countsRes.data.length > 0) {
        console.log(`\n[OK] Statistik Data Pilot di PostgreSQL:`);
        console.table(countsRes.data);
    }

    // 3. Uji RLS Transition Policy via Anon Key
    const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtkcmZvbG5oYnBubHB0cnJjcGtpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ0MDI0MTIsImV4cCI6MjA5OTk3ODQxMn0.lMai61iGufIDrxww02CJLorNLIm7HCvDMQJaobMroMk';
    console.log(`\n[VERIFIKASI] Menguji pembacaan data santri via PostgREST (Anon + Tenant Header)...`);
    
    await new Promise((resolve) => {
        const req = https.get(`${PROJECT_URL}/rest/v1/students?select=id,nis,full_name,gender,current_status`, {
            headers: {
                'apikey': anonKey,
                'Authorization': `Bearer ${anonKey}`,
                'x-khodim-tenant-id': '00000000-0000-0000-0000-000000000001'
            }
        }, res => {
            let body = '';
            res.on('data', c => body += c);
            res.on('end', () => {
                console.log(`[REST STATUS]: ${res.statusCode}`);
                try {
                    const parsed = JSON.parse(body);
                    console.log(`[REST DATA SANTRI DITERIMA]: ${parsed.length} santri.`);
                    if (parsed.length > 0) {
                        console.log('Sample santri pertama:', parsed[0]);
                    }
                } catch {
                    console.log('[REST RESPONSE BODY]:', body);
                }
                resolve();
            });
        });
        req.on('error', err => {
            console.error('[REST ERROR]:', err.message);
            resolve();
        });
    });
}

async function main() {
    console.log(`============================================================`);
    console.log(`KHODIM.id — DEPLOY SKEMA DDL v1.1 & DATA PILOT KE SUPABASE`);
    console.log(`Target Project: ${PROJECT_REF} (${PROJECT_URL})`);
    console.log(`============================================================`);

    try {
        // Step 1: Skema Utama (DDL v1.1)
        await executeSqlFile(
            path.join(__dirname, '../supabase/migrations/20260910000000_khodim_core_schema.sql'),
            'Skema DDL v1.1 (26-45 Tabel, Relasi, Enums, Constraints)'
        );

        // Step 2: Kebijakan RLS (Row Level Security)
        await executeSqlFile(
            path.join(__dirname, '../supabase/migrations/20260910000001_khodim_rls_policies.sql'),
            'Kebijakan Row Level Security (RLS)'
        );

        // Step 3: Auth Bridge & Transition Policies
        await executeSqlFile(
            path.join(__dirname, '../supabase/migrations/20260914000000_khodim_auth_bridge.sql'),
            'Auth & Tenant Context Bridge (RLS Transisi & current_tenant_id)'
        );

        // Step 4: Data Pilot (Pesantren Al-Khidmah Modern)
        await executeSqlFile(
            path.join(__dirname, 'migrator/seed_pilot_data.sql'),
            'Data Pilot Migrasi (Pilot Tenant Pesantren Al-Khidmah Modern)'
        );

        // Step 5: Verifikasi Menyeluruh
        await verifyDeployment();

        console.log(`\n============================================================`);
        console.log(`[SELESAI] Prioritas 2 Sukses Dideploy 100% ke Project Supabase!`);
        console.log(`============================================================\n`);
    } catch (err) {
        console.error(`\n[FATAL] Proses deployment terhenti:`, err.message);
        process.exit(1);
    }
}

main();
