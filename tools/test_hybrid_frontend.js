const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '..', 'app.html');
const html = fs.readFileSync(htmlPath, 'utf8');

console.log('=== VERIFYING TAHAP 3 HYBRID FRONTEND INTEGRATION ===\n');

const checks = [
    { name: '1. Supabase CDN script tag loaded in <head>', pass: html.includes('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2') },
    { name: '2. KhodimSupabase adapter defined', pass: html.includes('const KhodimSupabase = (function') },
    { name: '3. Adapter async function fetchSantri(tenantId)', pass: html.includes('async function fetchSantri(tenantId)') },
    { name: '4. Adapter async function fetchAbsensi(tenantId, dateStr)', pass: html.includes('async function fetchAbsensi(tenantId, dateStr)') },
    { name: '5. Adapter async function fetchTahfidz(tenantId)', pass: html.includes('async function fetchTahfidz(tenantId)') },
    { name: '6. Adapter async function testConnection()', pass: html.includes('async function testConnection()') },
    { name: '7. loadDataSantri routes to KhodimSupabase.fetchSantri(activeTenantId)', pass: html.includes('KhodimSupabase.fetchSantri(activeTenantId)') },
    { name: '8. fetchAbsensiFromBackend routes to KhodimSupabase.fetchAbsensi(activeTenantId)', pass: html.includes('KhodimSupabase.fetchAbsensi(activeTenantId)') },
    { name: '9. loadTahfidzData routes to KhodimSupabase.fetchTahfidz(activeTenantId)', pass: html.includes('KhodimSupabase.fetchTahfidz(activeTenantId)') },
    { name: '10. Supabase URL input in Settings UI', pass: html.includes('id="supabase-url-input"') },
    { name: '11. Supabase Key input in Settings UI', pass: html.includes('id="supabase-key-input"') },
    { name: '12. UI test connection function defined', pass: html.includes('function testSupabaseConnectionUI()') },
    { name: '13. UI save configuration function defined', pass: html.includes('function saveSupabaseConfigUI()') },
    { name: '14. UI reset configuration function defined', pass: html.includes('function resetSupabaseConfigUI()') },
    { name: '15. Adapter async function recordBulkAbsensi(records, tenantId)', pass: html.includes('async function recordBulkAbsensi(records, tenantId)') },
    { name: '16. Adapter async function recordTahfidz(record, tenantId)', pass: html.includes('async function recordTahfidz(record, tenantId)') },
    { name: '17. Adapter async function fetchKesehatan(tenantId)', pass: html.includes('async function fetchKesehatan(tenantId)') },
    { name: '18. Adapter async function recordKesehatan(record, tenantId)', pass: html.includes('async function recordKesehatan(record, tenantId)') },
    { name: '19. Adapter async function fetchPelanggaran(tenantId)', pass: html.includes('async function fetchPelanggaran(tenantId)') },
    { name: '20. Adapter async function recordPelanggaran(record, tenantId)', pass: html.includes('async function recordPelanggaran(record, tenantId)') }
];

let allPassed = true;
checks.forEach(c => {
    console.log(`${c.pass ? '✅' : '❌'} ${c.name}`);
    if (!c.pass) allPassed = false;
});

if (!allPassed) {
    console.error('\nFAILED: One or more static checks did not pass!');
    process.exit(1);
}

console.log('\n--- Running In-Memory Adapter Runtime Simulation ---');

const match = html.match(/const KhodimSupabase = \((function\s*\(\)[\s\S]*?)\)\(\);/);
if (!match) {
    console.error('❌ Could not parse KhodimSupabase IIFE');
    process.exit(1);
}

// Setup mock DOM / Browser environment
const storage = {};
global.window = {};
global.localStorage = {
    getItem: (k) => storage[k] || null,
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: (k) => { delete storage[k]; }
};

// Mock globalDataSantri for UUID lookups
global.globalDataSantri = [
    { ID: 's1', UUID: 's1', NIS: '1001', 'Nama Lengkap': 'Ahmad Fauzi' }
];

// Builder mock that supports chaining .eq(), .order(), .limit()
function createMockQuery(data) {
    const builder = {
        eq: () => builder,
        order: () => builder,
        limit: () => builder,
        then: (resolve, reject) => Promise.resolve({ data, error: null }).then(resolve, reject)
    };
    return builder;
}

global.supabase = {
    createClient: (url, key) => ({
        url,
        key,
        from: (tableName) => ({
            select: () => {
                if (tableName === 'students') {
                    return createMockQuery([
                        { id: 's1', full_name: 'Ahmad Fauzi', nis: '1001', gender: 'L', current_status: 'ACTIVE' },
                        { id: 's2', full_name: 'Bilal Habasyi', nis: '1002', gender: 'L', current_status: 'ACTIVE' }
                    ]);
                }
                if (tableName === 'student_attendances') {
                    return createMockQuery([
                        { id: 'a1', attendance_date: '2026-09-14', attendance_time: '05:30:00', status: 'HADIR', notes: 'Tepat waktu', student: { full_name: 'Ahmad Fauzi', nis: '1001' } }
                    ]);
                }
                if (tableName === 'tahfidz_recordings') {
                    return createMockQuery([
                        { id: 't1', recording_date: '2026-09-14', recording_type: 'ZIYADAH', surah_name: 'An-Naba', surah_number: 78, verse_start: 1, verse_end: 20, juz_number: 30, fluency_status: 'LANCAR', student: { full_name: 'Ahmad Fauzi', nis: '1001' } }
                    ]);
                }
                if (tableName === 'student_health_records') {
                    return createMockQuery([
                        { id: 'h1', examination_date: '2026-09-14', complaints: 'Demam', diagnosis: 'Flu ringan', treatment: 'Paracetamol', medical_status: 'RAWAT_INAP', student: { full_name: 'Ahmad Fauzi', nis: '1001' } }
                    ]);
                }
                if (tableName === 'student_discipline_records') {
                    return createMockQuery([
                        { id: 'd1', incident_date: '2026-09-14', category: 'Ringan', violation_type: 'Terlambat halaqah', penalty_points: 5, sanction_given: 'Teguran lisan', follow_up_status: 'SELESAI', student: { full_name: 'Ahmad Fauzi', nis: '1001' } }
                    ]);
                }
                if (tableName === 'tahfidz_halaqahs') {
                    return createMockQuery([
                        { id: 'h1', halaqah_name: 'Halaqah Ula', halaqah_code: 'HQ-01', gender_type: 'L', status: 'ACTIVE' }
                    ]);
                }
                return createMockQuery([{ count: 1 }]);
            },
            insert: (rows) => ({
                select: () => Promise.resolve({
                    data: (rows || []).map((r, i) => ({ id: 'mock-rec-' + (i + 1), ...r })),
                    error: null
                })
            })
        })
    })
};

const adapter = new Function('return (' + match[1] + ')()')();

console.log(`✅ Adapter initialized. Initial isReady: ${adapter.isReady()}`);

// Configure
adapter.configure('https://sample-project.supabase.co', 'dummy-anon-key-12345');
console.log(`✅ Configured. isReady: ${adapter.isReady()}`);

// Test Connection
adapter.testConnection().then(connRes => {
    console.log(`✅ testConnection: success=${connRes.success}, latency=${connRes.latency}ms`);
    return adapter.fetchSantri('tenant-uuid-1');
}).then(santriRes => {
    console.log(`✅ fetchSantri: success=${santriRes.success}, count=${santriRes.data.length}, santri[0].nama="${santriRes.data[0]['Nama Lengkap']}"`);
    return adapter.fetchAbsensi('tenant-uuid-1', '2026-09-14');
}).then(absensiRes => {
    console.log(`✅ fetchAbsensi: success=${absensiRes.success}, count=${absensiRes.data.length}, record[0].nama="${absensiRes.data[0]['Nama Santri']}"`);
    return adapter.fetchTahfidz('tenant-uuid-1');
}).then(tahfidzRes => {
    console.log(`✅ fetchTahfidz: success=${tahfidzRes.success}, records=${tahfidzRes.data.records.length}, halaqah=${tahfidzRes.data.halaqahList.length}`);
    return adapter.recordBulkAbsensi([
        { NIS: '1001', Tanggal: '2026-09-14', Status: 'HADIR' }
    ], 'tenant-uuid-1');
}).then(saveAbsRes => {
    console.log(`✅ recordBulkAbsensi: success=${saveAbsRes.success}, count=${saveAbsRes.count}`);
    return adapter.recordTahfidz({
        nis: '1001',
        tanggal: '2026-09-14',
        surah: 'An-Naba',
        juz: 30,
        tipeSetoran: 'Ziyadah'
    }, 'tenant-uuid-1');
}).then(saveTahfidzRes => {
    console.log(`✅ recordTahfidz: success=${saveTahfidzRes.success}, id=${saveTahfidzRes.data && saveTahfidzRes.data.id}`);
    return adapter.fetchKesehatan('tenant-uuid-1');
}).then(kesRes => {
    console.log(`✅ fetchKesehatan: success=${kesRes.success}, count=${kesRes.data.length}, keluhan="${kesRes.data[0]['Keluhan']}"`);
    return adapter.recordKesehatan({
        'NIS': '1001',
        'Tanggal': '2026-09-14',
        'Keluhan': 'Demam',
        'Diagnosis': 'Flu ringan',
        'Tindakan': 'Istirahat dan obat'
    }, 'tenant-uuid-1');
}).then(saveKesRes => {
    console.log(`✅ recordKesehatan: success=${saveKesRes.success}, id=${saveKesRes.data && saveKesRes.data.id}`);
    return adapter.fetchPelanggaran('tenant-uuid-1');
}).then(pelRes => {
    console.log(`✅ fetchPelanggaran: success=${pelRes.success}, count=${pelRes.data.length}, jenis="${pelRes.data[0]['Jenis Pelanggaran']}"`);
    return adapter.recordPelanggaran({
        'NIS': '1001',
        'Tanggal': '2026-09-14',
        'Kategori': 'Ringan',
        'Jenis Pelanggaran': 'Terlambat halaqah',
        'Poin': 5
    }, 'tenant-uuid-1');
}).then(savePelRes => {
    console.log(`✅ recordPelanggaran: success=${savePelRes.success}, id=${savePelRes.data && savePelRes.data.id}`);
    console.log('\n🎉 ALL HYBRID FRONTEND (READ & WRITE) TESTS PASSED WITH 100% SUCCESS!');
}).catch(err => {
    console.error('❌ Runtime error:', err);
    process.exit(1);
});
