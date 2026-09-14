const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execSync } = require('child_process');

const SPREADSHEET_ID = '1k16KlEIL0Rl8RctzJl9IEWbe5rjs1SBUddPlyoiT2yY';
const TENANT_ID = '00000000-0000-0000-0000-000000000001'; // Canonical Primary Tenant
const ACADEMIC_PERIOD_ID = '00000000-0000-0000-0000-000000000003'; // TA-2026-GANJIL

// Helper generate deterministic UUID from string key (UUID v5 style)
function deterministicUuid(seedStr) {
    const hash = crypto.createHash('sha1').update('khodim-salt-' + seedStr).digest('hex');
    return [
        hash.substring(0, 8),
        hash.substring(8, 12),
        '4' + hash.substring(13, 16), // version 4
        'a' + hash.substring(17, 20), // variant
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
                if (!match) return reject(new Error('Gagal mem-parsing respon Google Sheets'));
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
    console.log('============================================================');
    console.log('KHODIM.id — EKSTRAKSI & NORMALISASI DATA SANTRI GOOGLE SHEETS');
    console.log(`Spreadsheet ID: ${SPREADSHEET_ID}`);
    console.log(`Tenant Target: ${TENANT_ID}`);
    console.log('============================================================\n');

    console.log('[1/5] Memeriksa data existing di Supabase...');
    const existingStudentsRes = await runSqlQuery(`SELECT id, nis FROM public.students WHERE tenant_id = '${TENANT_ID}';`);
    const existingNisMap = new Map();
    if (existingStudentsRes.success && Array.isArray(existingStudentsRes.data)) {
        existingStudentsRes.data.forEach(s => existingNisMap.set(String(s.nis).trim(), s.id));
        console.log(`[OK] Ditemukan ${existingNisMap.size} santri existing di database.`);
    }

    const existingBuildingsRes = await runSqlQuery(`SELECT id, building_code FROM public.buildings WHERE tenant_id = '${TENANT_ID}';`);
    const existingBldMap = new Map();
    if (existingBuildingsRes.success && Array.isArray(existingBuildingsRes.data)) {
        existingBuildingsRes.data.forEach(b => existingBldMap.set(String(b.building_code).trim(), b.id));
    }

    const existingRoomsRes = await runSqlQuery(`SELECT id, room_code FROM public.rooms WHERE tenant_id = '${TENANT_ID}';`);
    const existingRoomMap = new Map();
    if (existingRoomsRes.success && Array.isArray(existingRoomsRes.data)) {
        existingRoomsRes.data.forEach(r => existingRoomMap.set(String(r.room_code).trim(), r.id));
    }

    console.log('\n[2/5] Mengunduh data sheet DATA_SANTRI dari Google Spreadsheet...');
    const table = await fetchGoogleSheet('DATA_SANTRI');
    const cols = table.cols.map(c => c.label);
    const rawRows = table.rows;
    console.log(`[OK] Berhasil mengunduh ${rawRows.length} baris dengan ${cols.length} kolom.\n`);

    const students = [];
    const buildingsMap = new Map();
    const roomsMap = new Map();
    const guardiansMap = new Map(); // key: guardianName -> obj

    console.log('[3/5] Melakukan sanitasi dan normalisasi 3NF...');

    rawRows.forEach((r, idx) => {
        const row = {};
        r.c.forEach((cell, cIdx) => {
            row[cols[cIdx]] = cell ? (cell.f || cell.v) : null;
        });

        const nis = String(row['NIS'] || '').trim();
        if (!nis) return;

        const nik = row['NIK'] ? String(row['NIK']).replace(/\D/g, '') : null;
        const fullName = String(row['Nama Lengkap'] || '').trim();
        const rawGender = String(row['Jenis(L/P)'] || 'L').trim().toUpperCase();
        const gender = rawGender.startsWith('P') ? 'P' : 'L';
        const photoUrl = row['Foto Profil'] ? String(row['Foto Profil']).trim() : null;
        const entryYear = parseInt(row['Tahun Masuk']) || 2024;
        const pob = row['Tempat Lahir'] ? String(row['Tempat Lahir']).trim() : null;
        const dob = parseDateIndo(row['Tanggal Lahir']);
        const street = row['Jalan RT/RW'] ? String(row['Jalan RT/RW']).trim() : null;
        const village = row['Desa/Kelurahan'] ? String(row['Desa/Kelurahan']).trim() : null;
        const district = row['Kecamatan'] ? String(row['Kecamatan']).trim() : null;
        const city = row['Kab/Kota'] ? String(row['Kab/Kota']).trim() : null;
        const province = row['Provinsi'] ? String(row['Provinsi']).trim() : 'Jawa Tengah';
        const rawStatus = String(row['Status'] || 'Aktif').trim();
        const status = (rawStatus.toLowerCase() === 'aktif') ? 'ACTIVE' : 'ACTIVE';

        // 1. Asrama & Kamar
        const rawAsramaKamar = String(row['Asrama/Kamar'] || 'Asrama Utama - A-001').trim();
        const asramaParts = rawAsramaKamar.split('-');
        const buildingName = asramaParts[0].trim();
        const roomCode = (asramaParts[1] || 'A-001').trim();
        const buildingSlug = buildingName.toUpperCase().replace(/[^A-Z0-9]/g, '_');
        const buildingCode = `GDG_${buildingSlug}`.substring(0, 30);

        if (!buildingsMap.has(buildingName)) {
            const bId = existingBldMap.get(buildingCode) || deterministicUuid(`building-${buildingCode}`);
            buildingsMap.set(buildingName, {
                id: bId,
                name: `Gedung ${buildingName}`,
                code: buildingCode,
                type: 'ASRAMA'
            });
        }
        const bld = buildingsMap.get(buildingName);

        const roomCodeCanonical = `KMR_${roomCode}_${buildingSlug}`.substring(0, 30);
        const roomKey = `${buildingName}:${roomCode}`;
        if (!roomsMap.has(roomKey)) {
            const rId = existingRoomMap.get(roomCodeCanonical) || deterministicUuid(`room-${bld.code}-${roomCode}`);
            roomsMap.set(roomKey, {
                id: rId,
                buildingId: bld.id,
                name: `Kamar ${roomCode} (${buildingName})`,
                code: roomCodeCanonical,
                gender: gender
            });
        }
        const rm = roomsMap.get(roomKey);

        // 2. Wali Santri (Berdasarkan nama wali untuk membedakan tiap wali)
        const guardianName = row['Nama Wali'] ? String(row['Nama Wali']).trim() : `Wali dari ${fullName}`;
        const guardianPhone = cleanPhone(row['Nomor WA Wali']) || '6289602807020';
        const guardianKey = `${guardianName}:${guardianPhone}`;

        if (!guardiansMap.has(guardianKey)) {
            guardiansMap.set(guardianKey, {
                id: deterministicUuid(`guardian-${TENANT_ID}-${guardianName}`),
                name: guardianName,
                phone: guardianPhone
            });
        }
        const guardianId = guardiansMap.get(guardianKey).id;

        // 3. ID Santri (Re-use existing jika NIS sudah ada, cegah duplicate key)
        const studentId = existingNisMap.get(nis) || deterministicUuid(`student-${TENANT_ID}-${nis}`);

        students.push({
            id: studentId,
            nis,
            nik,
            fullName,
            gender,
            photoUrl,
            entryYear,
            pob,
            dob,
            street,
            village,
            district,
            city,
            province,
            status,
            roomId: rm.id,
            guardianId: guardianId
        });
    });

    console.log(`[OK] Hasil Normalisasi:`);
    console.log(` - Total Gedung Asrama: ${buildingsMap.size}`);
    console.log(` - Total Kamar: ${roomsMap.size}`);
    console.log(` - Total Wali Santri Unik: ${guardiansMap.size}`);
    console.log(` - Total Santri Siap Impor: ${students.length}\n`);

    console.log('[4/5] Menyusun script SQL Idempotent...');
    const sqlStatements = [];

    sqlStatements.push(`-- =============================================================================`);
    sqlStatements.push(`-- KHODIM.id — REAL DATA SPREADSHEET MIGRATION (DATA_SANTRI)`);
    sqlStatements.push(`-- Source Spreadsheet: ${SPREADSHEET_ID}`);
    sqlStatements.push(`-- Target Tenant: ${TENANT_ID}`);
    sqlStatements.push(`-- Total Santri: ${students.length}`);
    sqlStatements.push(`-- =============================================================================\n`);

    // 1. Insert Buildings
    sqlStatements.push(`-- 1. Master Gedung Asrama`);
    for (const b of buildingsMap.values()) {
        sqlStatements.push(`INSERT INTO public.buildings (id, tenant_id, name, building_code, building_type, floors_count, status, created_at)
VALUES ('${b.id}', '${TENANT_ID}', ${escapeSql(b.name)}, ${escapeSql(b.code)}, '${b.type}', 1, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, building_code = EXCLUDED.building_code;\n`);
    }

    // 2. Insert Rooms
    sqlStatements.push(`-- 2. Master Kamar Asrama`);
    for (const r of roomsMap.values()) {
        sqlStatements.push(`INSERT INTO public.rooms (id, tenant_id, building_id, name, room_code, floor_number, gender_type, capacity, status, created_at)
VALUES ('${r.id}', '${TENANT_ID}', '${r.buildingId}', ${escapeSql(r.name)}, ${escapeSql(r.code)}, 1, '${r.gender}', 10, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, room_code = EXCLUDED.room_code;\n`);
    }

    // 3. Insert Guardians
    sqlStatements.push(`-- 3. Master Wali Santri`);
    for (const g of guardiansMap.values()) {
        sqlStatements.push(`INSERT INTO public.guardians (id, tenant_id, full_name, phone_wa, created_at, updated_at)
VALUES ('${g.id}', '${TENANT_ID}', ${escapeSql(g.name)}, ${escapeSql(g.phone)}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, phone_wa = EXCLUDED.phone_wa, updated_at = CURRENT_TIMESTAMP;\n`);
    }

    // 4. Insert Students (ON CONFLICT (id) DO UPDATE)
    sqlStatements.push(`-- 4. Master Data Santri`);
    for (const s of students) {
        sqlStatements.push(`INSERT INTO public.students (id, tenant_id, nis, nik, full_name, gender, pob, dob, entry_year, student_category, address_street, address_village, address_district, address_city, address_province, avatar_media_ref, current_status, created_at, updated_at)
VALUES (
    '${s.id}',
    '${TENANT_ID}',
    ${escapeSql(s.nis)},
    ${escapeSql(s.nik)},
    ${escapeSql(s.fullName)},
    '${s.gender}',
    ${escapeSql(s.pob)},
    ${s.dob ? `'${s.dob}'` : 'NULL'},
    ${s.entryYear},
    'REGULER',
    ${escapeSql(s.street)},
    ${escapeSql(s.village)},
    ${escapeSql(s.district)},
    ${escapeSql(s.city)},
    ${escapeSql(s.province)},
    ${escapeSql(s.photoUrl)},
    '${s.status}',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO UPDATE
SET nis = EXCLUDED.nis,
    full_name = EXCLUDED.full_name,
    nik = EXCLUDED.nik,
    gender = EXCLUDED.gender,
    pob = EXCLUDED.pob,
    dob = EXCLUDED.dob,
    address_street = EXCLUDED.address_street,
    address_city = EXCLUDED.address_city,
    avatar_media_ref = EXCLUDED.avatar_media_ref,
    current_status = EXCLUDED.current_status,
    updated_at = CURRENT_TIMESTAMP;\n`);
    }

    // 5. Insert Student Room Assignments
    sqlStatements.push(`-- 5. Penugasan Kamar Santri`);
    for (const s of students) {
        const assignmentId = deterministicUuid(`room-assign-${s.id}`);
        sqlStatements.push(`INSERT INTO public.student_room_assignments (id, tenant_id, student_id, room_id, academic_period_id, assigned_from, is_current, created_at)
VALUES ('${assignmentId}', '${TENANT_ID}', '${s.id}', '${s.roomId}', '${ACADEMIC_PERIOD_ID}', CURRENT_DATE, true, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO UPDATE SET room_id = EXCLUDED.room_id, is_current = true;\n`);
    }

    // 6. Insert Student Guardians Links
    sqlStatements.push(`-- 6. Relasi Santri & Wali`);
    for (const s of students) {
        if (!s.guardianId) continue;
        const linkId = deterministicUuid(`guardian-link-${s.id}-${s.guardianId}`);
        sqlStatements.push(`INSERT INTO public.student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, is_financial_guarantor, emergency_priority, created_at)
VALUES ('${linkId}', '${TENANT_ID}', '${s.id}', '${s.guardianId}', 'WALI', true, true, 1, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;\n`);
    }

    const outputFilePath = path.join(__dirname, 'imported_spreadsheet_data.sql');
    fs.writeFileSync(outputFilePath, sqlStatements.join('\n'), 'utf8');
    console.log(`[OK] Script SQL berhasil dibuat: ${outputFilePath} (${fs.statSync(outputFilePath).size} bytes)\n`);

    console.log('[5/5] Mengeksekusi SQL ke database Supabase Cloud via Management API...');
    const fullSql = fs.readFileSync(outputFilePath, 'utf8');

    const startTime = Date.now();
    const result = await runSqlQuery(fullSql);
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    if (!result.success) {
        console.error(`[ERROR] Gagal eksekusi ke Supabase (HTTP ${result.statusCode}):`, result.error);
        process.exit(1);
    }

    console.log(`[SUCCESS] Data 43 Santri & Relasi berhasil diimpor ke Supabase dalam ${duration} detik!\n`);

    // Verifikasi data
    const verifySql = `
        SELECT 
            (SELECT count(*) FROM public.students WHERE tenant_id = '${TENANT_ID}') AS total_students,
            (SELECT count(*) FROM public.guardians WHERE tenant_id = '${TENANT_ID}') AS total_guardians,
            (SELECT count(*) FROM public.buildings WHERE tenant_id = '${TENANT_ID}') AS total_buildings,
            (SELECT count(*) FROM public.rooms WHERE tenant_id = '${TENANT_ID}') AS total_rooms,
            (SELECT count(*) FROM public.student_room_assignments WHERE tenant_id = '${TENANT_ID}') AS total_room_assignments,
            (SELECT count(*) FROM public.student_guardians WHERE tenant_id = '${TENANT_ID}') AS total_guardian_links;
    `;
    const verifyRes = await runSqlQuery(verifySql);
    if (verifyRes.success) {
        console.log('=== VERIFIKASI JUMLAH DATA TERKINI DI POSTGRESQL SUPABASE ===');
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
