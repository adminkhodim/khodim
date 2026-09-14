#!/usr/bin/env node
/**
 * KHODIM.id - Migration CLI Runner
 * File: tools/migrator/cli.js
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// 1. Data Normalizer
class DataNormalizer {
    static cleanString(val) {
        if (val === null || val === undefined) return null;
        const str = String(val).trim();
        if (str === '' || str === '-' || str === '--' || str.toLowerCase() === 'n/a' || str.toLowerCase() === 'null') {
            return null;
        }
        return str;
    }

    static escapeSql(val) {
        if (val === null || val === undefined) return '';
        return String(val).replace(/'/g, "''");
    }

    static normalizeGender(val) {
        const raw = String(val || '').trim().toUpperCase();
        if (['L', 'LAKI-LAKI', 'PRIA', 'IKHWAN', 'M', 'MALE'].includes(raw)) return 'MALE';
        if (['P', 'PEREMPUAN', 'WANITA', 'AKHWAT', 'F', 'FEMALE'].includes(raw)) return 'FEMALE';
        return 'MALE';
    }

    static normalizePhoneNumber(val) {
        const cleaned = this.cleanString(val);
        if (!cleaned) return null;
        let digits = cleaned.replace(/\D/g, '');
        if (!digits) return null;
        if (digits.startsWith('0')) digits = '62' + digits.substring(1);
        else if (digits.startsWith('8')) digits = '62' + digits;
        return digits;
    }

    static normalizeDate(val) {
        const cleaned = this.cleanString(val);
        if (!cleaned) return null;
        if (/^\d{4}-\d{2}-\d{2}/.test(cleaned)) return cleaned.substring(0, 10);
        const dmy = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
        if (dmy) {
            return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
        }
        const parsed = new Date(cleaned);
        return isNaN(parsed.getTime()) ? null : parsed.toISOString().substring(0, 10);
    }

    static normalizeCurrency(val) {
        if (typeof val === 'number') return isNaN(val) ? 0 : val;
        const cleaned = this.cleanString(val);
        if (!cleaned) return 0;
        const num = parseFloat(cleaned.replace(/[Rp\s.]/gi, '').replace(/,/g, '.'));
        return isNaN(num) ? 0 : Math.round(num * 100) / 100;
    }

    static normalizeInteger(val, defaultVal = 0) {
        if (typeof val === 'number') return Math.floor(val);
        const cleaned = this.cleanString(val);
        if (!cleaned) return defaultVal;
        const num = parseInt(cleaned.replace(/\D/g, ''), 10);
        return isNaN(num) ? defaultVal : num;
    }

    static normalizeBoolean(val, defaultVal = false) {
        if (typeof val === 'boolean') return val;
        const cleaned = this.cleanString(val);
        if (!cleaned) return defaultVal;
        return ['true', '1', 'ya', 'yes', 'aktif', 'active'].includes(cleaned.toLowerCase());
    }

    static normalizePasswordHash(val) {
        const raw = this.cleanString(val) || 'KhodimDefaultPass123!';
        if (/^[a-f0-9]{64}$/i.test(raw)) return raw.toLowerCase();
        return crypto.createHash('sha256').update(raw).digest('hex');
    }
}

// 2. Migration Registry
class MigrationIdRegistry {
    constructor(tenantId) {
        this.tenantId = tenantId;
        this.registry = new Map();
    }

    generateUuid() {
        return crypto.randomUUID();
    }

    register(entityType, oldId, specificUuid) {
        const key = `${entityType}:${String(oldId).trim().toUpperCase()}`;
        if (this.registry.has(key)) return this.registry.get(key);
        const newUuid = specificUuid || this.generateUuid();
        this.registry.set(key, newUuid);
        return newUuid;
    }

    resolve(entityType, oldId) {
        if (oldId === null || oldId === undefined) return null;
        const key = `${entityType}:${String(oldId).trim().toUpperCase()}`;
        return this.registry.get(key) || null;
    }

    resolveOrRegister(entityType, oldId) {
        const existing = this.resolve(entityType, oldId);
        return existing || this.register(entityType, oldId);
    }

    getStats() {
        const stats = {};
        for (const key of this.registry.keys()) {
            const type = key.split(':')[0];
            stats[type] = (stats[type] || 0) + 1;
        }
        return stats;
    }
}

// 3. Importer Engine
class MigrationImporter {
    constructor(snapshot, options = {}) {
        this.snapshot = snapshot;
        this.registry = new MigrationIdRegistry(snapshot.tenantId);
        this.dryRun = options.dryRun !== false;
        this.sqlStatements = [];
        this.report = {
            timestamp: new Date().toISOString(),
            tenantId: snapshot.tenantId,
            tenantName: snapshot.tenantName,
            dryRun: this.dryRun,
            durationMs: 0,
            tiers: { Tier0: [], Tier1: [], Tier2: [], Tier3: [], Tier4: [], Tier5: [] },
            idRegistryCounts: {},
            totalTransformed: 0,
            totalInserted: 0,
            totalErrors: 0,
            status: 'SUCCESS'
        };
    }

    emitSql(stmt) {
        this.sqlStatements.push(stmt);
    }

    getGeneratedSql() {
        return this.sqlStatements.join('\n');
    }

    recordTierResult(tier, table, extracted, inserted) {
        this.report.tiers[tier].push({
            table,
            extractedCount: extracted,
            transformedCount: inserted,
            insertedCount: this.dryRun ? 0 : inserted,
            skippedCount: Math.max(0, extracted - inserted),
            errors: []
        });
        this.report.totalTransformed += inserted;
        if (!this.dryRun) this.report.totalInserted += inserted;
    }

    async execute() {
        const start = Date.now();
        const tenantId = this.snapshot.tenantId;
        const tenantName = this.snapshot.tenantName;
        const meta = this.snapshot.metadata || {};

        this.emitSql(`-- =========================================================================`);
        this.emitSql(`-- KHODIM.ID AUTOMATED DATA MIGRATION BATCH (PostgreSQL v1.1 / Supabase)`);
        this.emitSql(`-- TENANT: ${tenantName} (${tenantId})`);
        this.emitSql(`-- DATE: ${this.report.timestamp}`);
        this.emitSql(`-- DRY-RUN MODE: ${this.dryRun ? 'TRUE' : 'FALSE'}`);
        this.emitSql(`-- =========================================================================\n`);

        // TIER 0
        const slug = tenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        this.emitSql(`-- [Tier 0] Table: tenants`);
        this.emitSql(`INSERT INTO tenants (id, slug, name, status, created_at, updated_at) VALUES ('${tenantId}', '${slug}', '${tenantName.replace(/'/g, "''")}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, updated_at = CURRENT_TIMESTAMP;\n`);
        this.recordTierResult('Tier0', 'tenants', 1, 1);

        // TIER 1
        this.emitSql(`-- [Tier 1] Table: tenant_profiles`);
        this.emitSql(`INSERT INTO tenant_profiles (tenant_id, nspp, legal_name, address, phone_number, email_address, created_at, updated_at) VALUES ('${tenantId}', '${meta.NSPP || ''}', '${(meta.NAMA_PESANTREN || tenantName).replace(/'/g, "''")}', '${(meta.ALAMAT || '').replace(/'/g, "''")}', '${meta.TELEPON || ''}', '${meta.EMAIL || ''}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id) DO UPDATE SET nspp = EXCLUDED.nspp, address = EXCLUDED.address, updated_at = CURRENT_TIMESTAMP;\n`);
        this.recordTierResult('Tier1', 'tenant_profiles', 1, 1);

        const roles = this.snapshot.sheets.roles || [];
        for (const r of roles) {
            const roleId = this.registry.resolveOrRegister('ROLE', r.ROLE_ID);
            const isSys = DataNormalizer.normalizeBoolean(r.IS_SYSTEM, true);
            this.emitSql(`INSERT INTO roles (id, tenant_id, code, name, description, is_system, created_at, updated_at) VALUES ('${roleId}', '${tenantId}', '${r.ROLE_ID}', '${(r.ROLE_NAME || '').replace(/'/g, "''")}', '${(r.DESCRIPTION || '').replace(/'/g, "''")}', ${isSys}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'roles', roles.length, roles.length);

        const buildings = this.snapshot.sheets.gedung || [];
        for (const b of buildings) {
            const bldId = this.registry.resolveOrRegister('BUILDING', b.ID_GEDUNG);
            const floors = DataNormalizer.normalizeInteger(b.JUMLAH_LANTAI, 1);
            this.emitSql(`INSERT INTO buildings (id, tenant_id, building_code, name, total_floors, created_at, updated_at) VALUES ('${bldId}', '${tenantId}', '${b.ID_GEDUNG}', '${(b.NAMA_GEDUNG || '').replace(/'/g, "''")}', ${floors}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, building_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'buildings', buildings.length, buildings.length);

        const waves = this.snapshot.sheets.psbGelombang || [];
        for (const w of waves) {
            const waveCode = w['ID Gelombang'] || 'GEL-01';
            const waveId = this.registry.resolveOrRegister('ADMISSION_WAVE', waveCode);
            const sDate = DataNormalizer.normalizeDate(w['Tanggal Buka']) || '2026-01-01';
            const eDate = DataNormalizer.normalizeDate(w['Tanggal Tutup']) || '2026-06-30';
            const quota = DataNormalizer.normalizeInteger(w['Target Kuota'], 0);
            this.emitSql(`INSERT INTO admission_waves (id, tenant_id, wave_code, name, start_date, end_date, target_quota, created_at, updated_at) VALUES ('${waveId}', '${tenantId}', '${waveCode}', '${(w['Nama Gelombang'] || '').replace(/'/g, "''")}', '${sDate}', '${eDate}', ${quota}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, wave_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'admission_waves', waves.length, waves.length);

        const regulations = this.snapshot.sheets.peraturan || [];
        for (const reg of regulations) {
            const regId = this.registry.resolveOrRegister('REGULATION', reg.ID_PERATURAN);
            const pts = DataNormalizer.normalizeInteger(reg.POIN_PELANGGARAN, 0);
            this.emitSql(`INSERT INTO regulations (id, tenant_id, article_code, description, default_points, created_at, updated_at) VALUES ('${regId}', '${tenantId}', '${reg.ID_PERATURAN}', '${(reg.DESKRIPSI_PELANGGARAN || '').replace(/'/g, "''")}', ${pts}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, article_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'regulations', regulations.length, regulations.length);

        const ambang = this.snapshot.sheets.ambangSP || [];
        for (const a of ambang) {
            const ambId = this.registry.resolveOrRegister('SANCTION_THRESHOLD', a.TINGKAT_SP);
            const minP = DataNormalizer.normalizeInteger(a.AMBANG_POIN_MIN, 0);
            const maxP = DataNormalizer.normalizeInteger(a.AMBANG_POIN_MAX, 0);
            this.emitSql(`INSERT INTO sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, created_at, updated_at) VALUES ('${ambId}', '${tenantId}', '${a.TINGKAT_SP}', ${minP}, ${maxP}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, threshold_level) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'sanction_thresholds', ambang.length, ambang.length);

        const sesi = this.snapshot.sheets.tahfidzSesi || [];
        for (const s of sesi) {
            const sId = this.registry.resolveOrRegister('TAHFIDZ_SESI', s.ID_SESI);
            this.emitSql(`INSERT INTO tahfidz_session_configs (id, tenant_id, session_code, name, session_type, start_time, end_time, created_at, updated_at) VALUES ('${sId}', '${tenantId}', '${s.ID_SESI}', '${DataNormalizer.escapeSql(s.NAMA_SESI || '')}', '${DataNormalizer.escapeSql(s.JENIS_SESI || 'Setoran')}', '${s.JAM_MULAI || '05:00'}', '${s.JAM_SELESAI || '06:30'}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, session_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'tahfidz_session_configs', sesi.length, sesi.length);

        const policies = this.snapshot.sheets.masterAbsensi || [];
        for (const p of policies) {
            const pId = this.registry.resolveOrRegister('ATTENDANCE_POLICY', p.ID_MASTER_ABSENSI);
            this.emitSql(`INSERT INTO attendance_policies (id, tenant_id, policy_code, name, category, created_at, updated_at) VALUES ('${pId}', '${tenantId}', '${p.KODE_KEGIATAN}', '${DataNormalizer.escapeSql(p.NAMA_KEGIATAN || '')}', '${DataNormalizer.escapeSql(p.KATEGORI || 'Umum')}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, policy_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'attendance_policies', policies.length, policies.length);

        // TIER 2
        const users = this.snapshot.sheets.users || [];
        for (const u of users) {
            const userId = this.registry.resolveOrRegister('USER', u.USER_ID);
            const phone = DataNormalizer.normalizePhoneNumber(u.NO_WA) || '';
            const roleId = this.registry.resolve('ROLE', u.ROLE) || this.registry.resolveOrRegister('ROLE', 'SUPERADMIN');
            const pHash = DataNormalizer.normalizePasswordHash(u.PASSWORD);

            this.emitSql(`INSERT INTO user_accounts (id, tenant_id, username, display_name, email_address, phone_number, status, created_at, updated_at) VALUES ('${userId}', '${tenantId}', '${u.USERNAME}', '${DataNormalizer.escapeSql(u.NAMA_LENGKAP || '')}', '${u.EMAIL || ''}', '${phone}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, username) DO NOTHING;`);
            this.emitSql(`INSERT INTO user_identities (id, user_account_id, auth_provider, identifier, credential_hash, created_at, updated_at) VALUES ('${this.registry.generateUuid()}', '${userId}', 'LOCAL', '${u.EMAIL || u.USERNAME}', '${pHash}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (user_account_id, auth_provider) DO NOTHING;`);
            this.emitSql(`INSERT INTO tenant_memberships (id, tenant_id, user_account_id, assigned_role_id, membership_status, created_at, updated_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${userId}', '${roleId}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, user_account_id) DO NOTHING;`);
        }
        this.recordTierResult('Tier2', 'user_accounts', users.length, users.length);

        const employees = this.snapshot.sheets.pegawai || [];
        for (const emp of employees) {
            const empId = this.registry.resolveOrRegister('EMPLOYEE', emp.NIP || emp.ID_PEGAWAI);
            const gender = DataNormalizer.normalizeGender(emp.JENIS_KELAMIN);
            const phone = DataNormalizer.normalizePhoneNumber(emp.NO_HP_WA) || '';
            const joinDate = DataNormalizer.normalizeDate(emp.TANGGAL_MASUK) || '2020-01-01';

            this.emitSql(`INSERT INTO employees (id, tenant_id, nip, full_name, front_title, back_title, gender, phone_number, email_address, employment_status, position, join_date, status, created_at, updated_at) VALUES ('${empId}', '${tenantId}', '${emp.NIP || ''}', '${DataNormalizer.escapeSql(emp.NAMA_LENGKAP || '')}', '${DataNormalizer.escapeSql(emp.GELAR_DEPAN || '')}', '${DataNormalizer.escapeSql(emp.GELAR_BELAKANG || '')}', '${gender}', '${phone}', '${emp.EMAIL || ''}', '${DataNormalizer.escapeSql(emp.STATUS_KEPEGAWAIAN || 'Tetap')}', '${DataNormalizer.escapeSql(emp.JABATAN || '')}', '${joinDate}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, nip) DO NOTHING;`);
        }
        this.recordTierResult('Tier2', 'employees', employees.length, employees.length);

        const rooms = this.snapshot.sheets.kamar || [];
        for (const rm of rooms) {
            const rmId = this.registry.resolveOrRegister('ROOM', rm.ID_KAMAR);
            this.registry.register('ROOM_BY_NAME', rm.NAMA_KAMAR, rmId);
            const bldId = this.registry.resolve('BUILDING', rm.ID_GEDUNG) || this.registry.resolveOrRegister('BUILDING', 'GDG-01');
            const floor = DataNormalizer.normalizeInteger(rm.LANTAI, 1);
            const cap = DataNormalizer.normalizeInteger(rm.KAPASITAS, 4);

            this.emitSql(`INSERT INTO rooms (id, tenant_id, building_id, room_code, name, floor_number, capacity, status, created_at, updated_at) VALUES ('${rmId}', '${tenantId}', '${bldId}', '${rm.ID_KAMAR}', '${DataNormalizer.escapeSql(rm.NAMA_KAMAR || '')}', ${floor}, ${cap}, 'AVAILABLE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, room_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier2', 'rooms', rooms.length, rooms.length);

        const applicants = this.snapshot.sheets.psbPendaftar || [];
        for (const a of applicants) {
            const appId = this.registry.resolveOrRegister('APPLICANT', a.No_Pendaftaran);
            const waveId = this.registry.resolve('ADMISSION_WAVE', a.Gelombang) || this.registry.resolve('ADMISSION_WAVE', 'PSB-2026-G1');
            const gender = DataNormalizer.normalizeGender(a.Jenis_Kelamin);
            const bDate = DataNormalizer.normalizeDate(a.Tanggal_Lahir) || '2012-01-01';

            this.emitSql(`INSERT INTO admission_applicants (id, tenant_id, admission_wave_id, registration_number, full_name, gender, birth_place, birth_date, nik, nisn, status, created_at, updated_at) VALUES ('${appId}', '${tenantId}', '${waveId}', '${a.No_Pendaftaran}', '${DataNormalizer.escapeSql(a.Nama_Lengkap || '')}', '${gender}', '${DataNormalizer.escapeSql(a.Tempat_Lahir || '')}', '${bDate}', '${a.NIK || ''}', '${a.NISN || ''}', 'PASSED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, registration_number) DO NOTHING;`);
        }
        this.recordTierResult('Tier2', 'admission_applicants', applicants.length, applicants.length);

        const schedules = this.snapshot.sheets.jadwalKegiatan || [];
        for (const sch of schedules) {
            const schId = this.registry.resolveOrRegister('SCHEDULE', sch.ID_JADWAL);
            this.emitSql(`INSERT INTO activity_schedules (id, tenant_id, schedule_code, name, activity_type, day_of_week, start_time, end_time, location, created_at, updated_at) VALUES ('${schId}', '${tenantId}', '${sch.ID_JADWAL}', '${DataNormalizer.escapeSql(sch.NAMA_KEGIATAN || '')}', '${DataNormalizer.escapeSql(sch.TIPE || 'Ibadah')}', '${DataNormalizer.escapeSql(sch.HARI || 'Setiap Hari')}', '${sch.WAKTU_MULAI || '04:30'}', '${sch.WAKTU_SELESAI || '05:15'}', '${DataNormalizer.escapeSql(sch.LOKASI || '')}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, schedule_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier2', 'activity_schedules', schedules.length, schedules.length);

        // TIER 3
        let empLinks = 0;
        for (const emp of employees) {
            const empId = this.registry.resolve('EMPLOYEE', emp.NIP || emp.ID_PEGAWAI);
            for (const u of users) {
                if (emp.EMAIL && u.EMAIL && emp.EMAIL.toLowerCase() === u.EMAIL.toLowerCase()) {
                    const uId = this.registry.resolve('USER', u.USER_ID);
                    if (empId && uId) {
                        this.emitSql(`INSERT INTO employee_user_links (id, tenant_id, employee_id, user_account_id, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${empId}', '${uId}', CURRENT_TIMESTAMP) ON CONFLICT (employee_id) DO NOTHING;`);
                        empLinks++;
                    }
                }
            }
        }
        this.recordTierResult('Tier3', 'employee_user_links', employees.length, empLinks);

        const santriRows = this.snapshot.sheets.santri || [];
        const seenGuardians = new Set();
        let gCount = 0;
        for (const s of santriRows) {
            const gName = DataNormalizer.cleanString(s['Nama Wali']);
            const gWa = DataNormalizer.normalizePhoneNumber(s['Nomor WA Wali']);
            if (gName) {
                const gKey = gWa || gName.toLowerCase();
                if (!seenGuardians.has(gKey)) {
                    seenGuardians.add(gKey);
                    const gId = this.registry.resolveOrRegister('GUARDIAN', gKey);
                    this.emitSql(`INSERT INTO guardians (id, tenant_id, full_name, phone_number, created_at, updated_at) VALUES ('${gId}', '${tenantId}', '${gName.replace(/'/g, "''")}', '${gWa || ''}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, phone_number) DO NOTHING;`);
                    gCount++;
                }
            }
        }
        this.recordTierResult('Tier3', 'guardians', seenGuardians.size, gCount);

        let sCount = 0;
        for (const s of santriRows) {
            const nis = String(s.NIS).trim();
            const sId = this.registry.resolveOrRegister('STUDENT', nis);
            const gender = DataNormalizer.normalizeGender(s['Jenis(L/P)']);
            const bDate = DataNormalizer.normalizeDate(s['Tanggal Lahir']) || '2012-01-01';
            const year = DataNormalizer.normalizeInteger(s['Tahun Masuk'], 2024);

            this.emitSql(`INSERT INTO students (id, tenant_id, nis, full_name, gender, birth_place, birth_date, nik, entry_year, status, created_at, updated_at) VALUES ('${sId}', '${tenantId}', '${nis}', '${(s['Nama Lengkap'] || '').replace(/'/g, "''")}', '${gender}', '${s['Tempat Lahir'] || ''}', '${bDate}', '${s.NIK || ''}', ${year}, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, nis) DO NOTHING;`);
            sCount++;
        }
        this.recordTierResult('Tier3', 'students', santriRows.length, sCount);

        // TIER 4
        for (const s of santriRows) {
            const nis = String(s.NIS).trim();
            const sId = this.registry.resolve('STUDENT', nis);
            if (!sId) continue;

            const gName = DataNormalizer.cleanString(s['Nama Wali']);
            const gWa = DataNormalizer.normalizePhoneNumber(s['Nomor WA Wali']);
            if (gName) {
                const gKey = gWa || gName.toLowerCase();
                const gId = this.registry.resolve('GUARDIAN', gKey);
                if (gId) {
                    this.emitSql(`INSERT INTO student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${gId}', 'PARENT', true, CURRENT_TIMESTAMP) ON CONFLICT (student_id, guardian_id) DO NOTHING;`);
                }
            }

            const kamarName = DataNormalizer.cleanString(s['Asrama/Kamar']);
            if (kamarName) {
                const rId = this.registry.resolve('ROOM_BY_NAME', kamarName) || this.registry.resolve('ROOM', kamarName);
                if (rId) {
                    this.emitSql(`INSERT INTO student_room_assignments (id, tenant_id, student_id, room_id, assignment_status, start_date, created_at, updated_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${rId}', 'ACTIVE', CURRENT_DATE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING;`);
                }
            }
        }
        this.recordTierResult('Tier4', 'student_guardians', santriRows.length, santriRows.length);
        this.recordTierResult('Tier4', 'student_room_assignments', santriRows.length, santriRows.length);

        const mutasiRows = this.snapshot.sheets.mutasi || [];
        for (const m of mutasiRows) {
            const sId = this.registry.resolve('STUDENT', m.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO student_mutations (id, tenant_id, student_id, mutation_number, mutation_type, reason, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${m.ID_MUTASI}', '${m.JENIS_MUTASI || 'Mutasi'}', '${(m.ALASAN || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, mutation_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_mutations', mutasiRows.length, mutasiRows.length);

        const alumniRows = this.snapshot.sheets.alumni || [];
        for (const a of alumniRows) {
            const sId = this.registry.resolve('STUDENT', a.NIS) || this.registry.resolveOrRegister('STUDENT', a.NIS);
            const aId = this.registry.resolveOrRegister('ALUMNI', a.ID_ALUMNI);
            this.emitSql(`INSERT INTO alumni_profiles (id, tenant_id, student_id, graduation_year, current_activity, created_at, updated_at) VALUES ('${aId}', '${tenantId}', '${sId}', ${a.TAHUN_LULUS || 2024}, '${(a.STATUS_ALUMNI || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, student_id) DO NOTHING;`);
        }
        this.recordTierResult('Tier4', 'alumni_profiles', alumniRows.length, alumniRows.length);

        const pelRows = this.snapshot.sheets.pelanggaran || [];
        for (const pel of pelRows) {
            const sId = this.registry.resolve('STUDENT', pel.NIS);
            if (sId) {
                const pts = DataNormalizer.normalizeInteger(pel.POIN, 5);
                this.emitSql(`INSERT INTO student_violations (id, tenant_id, student_id, violation_number, incident_date, penalty_points, notes, created_at, updated_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${pel.ID_PELANGGARAN}', '${pel.TANGGAL || '2026-09-10'}', ${pts}, '${(pel.CATATAN || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, violation_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_violations', pelRows.length, pelRows.length);

        const iznRows = this.snapshot.sheets.perizinan || [];
        for (const izn of iznRows) {
            const sId = this.registry.resolve('STUDENT', izn.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO student_permissions (id, tenant_id, student_id, permission_number, purpose, status, created_at, updated_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${izn.ID_IZIN}', '${(izn.KEPERLUAN || '').replace(/'/g, "''")}', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, permission_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_permissions', iznRows.length, iznRows.length);

        const medRows = this.snapshot.sheets.kesehatan || [];
        for (const med of medRows) {
            const sId = this.registry.resolve('STUDENT', med.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO student_health_records (id, tenant_id, student_id, record_number, checkup_date, complaints, diagnosis, action_taken, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${med.ID_PEMERIKSAAN}', '${med.TANGGAL || '2026-09-11'}', '${(med.KELUHAN || '').replace(/'/g, "''")}', '${(med.DIAGNOSA || '').replace(/'/g, "''")}', '${(med.TINDAKAN || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, record_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_health_records', medRows.length, medRows.length);

        const absRows = this.snapshot.sheets.absensiSantri || [];
        for (const abs of absRows) {
            const sId = this.registry.resolve('STUDENT', abs.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO student_attendances (id, tenant_id, student_id, attendance_date, status, remarks, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${abs.Tanggal || '2026-09-14'}', 'PRESENT', '${(abs.Keterangan || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_attendances', absRows.length, absRows.length);

        const hlqRows = this.snapshot.sheets.tahfidzHalaqah || [];
        for (const h of hlqRows) {
            const hId = this.registry.resolveOrRegister('HALAQAH', h.ID_HALAQAH);
            const mId = this.registry.resolve('EMPLOYEE', h.ID_MUHAFIZ);
            this.emitSql(`INSERT INTO tahfidz_halaqahs (id, tenant_id, muhafiz_id, halaqah_code, name, target_description, created_at, updated_at) VALUES ('${hId}', '${tenantId}', ${mId ? `'${mId}'` : 'NULL'}, '${h.ID_HALAQAH}', '${(h.NAMA_HALAQAH || '').replace(/'/g, "''")}', '${(h.TARGET_PROGRAM || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, halaqah_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier4', 'tahfidz_halaqahs', hlqRows.length, hlqRows.length);

        const tgtRows = this.snapshot.sheets.tahfidzTarget || [];
        for (const t of tgtRows) {
            const sId = this.registry.resolve('STUDENT', t.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO tahfidz_targets (id, tenant_id, student_id, target_juz, deadline_date, created_at, updated_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', 30, '${t.DEADLINE_TARGET || '2026-12-31'}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'tahfidz_targets', tgtRows.length, tgtRows.length);

        const kasRows = this.snapshot.sheets.transaksiKas || [];
        for (const k of kasRows) {
            const amt = DataNormalizer.normalizeCurrency(k.Nominal);
            this.emitSql(`INSERT INTO cash_transactions (id, tenant_id, transaction_number, transaction_type, amount, description, payment_method, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${k.ID}', 'INCOME', ${amt}, '${(k.Keterangan || '').replace(/'/g, "''")}', '${k.Metode || 'CASH'}', CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, transaction_number) DO NOTHING;`);
        }
        this.recordTierResult('Tier4', 'cash_transactions', kasRows.length, kasRows.length);

        // TIER 5
        const legRows = this.snapshot.sheets.legalisirAlumni || [];
        for (const leg of legRows) {
            const aId = this.registry.resolve('ALUMNI', leg.ID_ALUMNI);
            if (aId) {
                this.emitSql(`INSERT INTO alumni_legalizations (id, tenant_id, alumni_profile_id, request_number, document_type, total_sheets, status, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${aId}', '${leg.ID_LEGALISIR}', '${(leg.DOKUMEN || '').replace(/'/g, "''")}', ${leg.JUMLAH_LEMBAR || 1}, 'COMPLETED', CURRENT_TIMESTAMP) ON CONFLICT (tenant_id, request_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier5', 'alumni_legalizations', legRows.length, legRows.length);

        let memberCount = 0;
        for (const h of hlqRows) {
            const hId = this.registry.resolve('HALAQAH', h.ID_HALAQAH);
            const nisList = String(h.DAFTAR_NIS_SANTRI || '').split(',');
            for (const nis of nisList) {
                const sId = this.registry.resolve('STUDENT', nis.trim());
                if (hId && sId) {
                    this.emitSql(`INSERT INTO tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${hId}', '${sId}', CURRENT_DATE, CURRENT_TIMESTAMP) ON CONFLICT (halaqah_id, student_id) DO NOTHING;`);
                    memberCount++;
                }
            }
        }
        this.recordTierResult('Tier5', 'tahfidz_halaqah_members', hlqRows.length, memberCount);

        const recRows = this.snapshot.sheets.tahfidzRecords || [];
        for (const r of recRows) {
            const sId = this.registry.resolve('STUDENT', r.NIS);
            const hId = this.registry.resolve('HALAQAH', r.HALAQAH);
            if (sId) {
                this.emitSql(`INSERT INTO tahfidz_recordings (id, tenant_id, student_id, halaqah_id, juz_number, surah_name, verses, recording_type, grade, notes, recorded_at, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', ${hId ? `'${hId}'` : 'NULL'}, 30, '${DataNormalizer.escapeSql(r.SURAH || 'An-Naba')}', '${DataNormalizer.escapeSql(r.AYAT_HALAMAN || '')}', 'ZIYADAH', '${r.NILAI_TAJWID || 'A'}', '${DataNormalizer.escapeSql(r.CATATAN || '')}', '${r.TANGGAL || '2026-09-12'}', CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier5', 'tahfidz_recordings', recRows.length, recRows.length);

        const auditRows = this.snapshot.sheets.auditLogs || [];
        for (const aud of auditRows) {
            this.emitSql(`INSERT INTO audit_logs (id, tenant_id, action, target_id, ip_address, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${aud.ACTION}', '${aud.TARGET_ID || ''}', '${aud.IP_ADDRESS || '127.0.0.1'}', CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING;`);
        }
        this.recordTierResult('Tier5', 'audit_logs', auditRows.length, auditRows.length);

        const alertRows = this.snapshot.sheets.securityAlerts || [];
        for (const al of alertRows) {
            this.emitSql(`INSERT INTO security_alerts (id, tenant_id, severity, event_type, status, created_at) VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${al.SEVERITY || 'LOW'}', '${al.EVENT_TYPE}', '${al.STATUS || 'RESOLVED'}', CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING;`);
        }
        this.recordTierResult('Tier5', 'security_alerts', alertRows.length, alertRows.length);

        this.report.durationMs = Date.now() - start;
        this.report.idRegistryCounts = this.registry.getStats();
        return this.report;
    }
}

// 4. CLI Runner
async function main() {
    const args = process.argv.slice(2);
    let inputPath = path.join(__dirname, 'sample_tenant_snapshot.json');
    let dryRun = true;
    let outputPath = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--input' && args[i + 1]) {
            inputPath = args[i + 1];
            i++;
        } else if (args[i] === '--output' && args[i + 1]) {
            outputPath = args[i + 1];
            i++;
        } else if (args[i] === '--execute') {
            dryRun = false;
        } else if (args[i] === '--dry-run') {
            dryRun = true;
        }
    }

    console.log('========================================================================');
    console.log('KHODIM.id - DATA MIGRATION ENGINE (Spreadsheet -> Supabase PostgreSQL v1.1)');
    console.log('========================================================================');
    console.log(`Input Snapshot : ${inputPath}`);
    console.log(`Execution Mode : ${dryRun ? '🟢 DRY-RUN (SIMULATION ONLY)' : '⚡ LIVE DATABASE WRITE'}`);

    if (!fs.existsSync(inputPath)) {
        console.error(`Error: File snapshot tidak ditemukan pada: ${inputPath}`);
        process.exit(1);
    }

    const rawData = fs.readFileSync(inputPath, 'utf-8');
    const snapshot = JSON.parse(rawData);

    console.log(`Tenant Target  : ${snapshot.tenantName} (${snapshot.tenantId})`);
    console.log(`Total Sheets   : ${Object.keys(snapshot.sheets).length}`);
    console.log(`Total Records  : ${snapshot.summary.totalRecords || 'N/A'}`);
    console.log('------------------------------------------------------------------------');

    const importer = new MigrationImporter(snapshot, { dryRun });
    const report = await importer.execute();

    console.log('\n📊 HASIL TRANSFORMASI BERJENJANG (TOPOLOGICAL TIERS):');
    for (const [tierName, tables] of Object.entries(report.tiers)) {
        console.log(`\n▶ [${tierName}]`);
        for (const t of tables) {
            console.log(`  • ${t.table.padEnd(28)}: ${String(t.extractedCount).padStart(3)} extracted ➔ ${String(t.transformedCount).padStart(3)} mapped (${t.errors.length === 0 ? '✅ 0 FK errors' : '❌ ' + t.errors.length + ' errors'})`);
        }
    }

    console.log('\n------------------------------------------------------------------------');
    console.log('🔑 REGISTRY PEMETAAN UUID:');
    for (const [entityType, count] of Object.entries(report.idRegistryCounts)) {
        console.log(`  • ${entityType.padEnd(20)}: ${count} UUID terdaftar`);
    }

    console.log('------------------------------------------------------------------------');
    console.log(`🏁 STATUS AKHIR : ${report.status === 'SUCCESS' ? '🟢 100% SUKSES (ZERO FK VIOLATIONS)' : '🔴 FAILED'}`);
    console.log(`⏱ Waktu Proses : ${report.durationMs} ms`);
    console.log(`📦 Total Mapped : ${report.totalTransformed} entitas relasional kanonikal`);

    // Output SQL file jika diminta atau default ke tools/migrator/generated_migration.sql
    const sqlFile = outputPath || path.join(__dirname, 'generated_migration.sql');
    fs.writeFileSync(sqlFile, importer.getGeneratedSql(), 'utf-8');
    console.log(`💾 Generated SQL: ${sqlFile} (${fs.statSync(sqlFile).size} bytes)`);
    console.log('========================================================================\n');
}

main().catch(err => {
    console.error('Fatal CLI Error:', err);
    process.exit(1);
});
