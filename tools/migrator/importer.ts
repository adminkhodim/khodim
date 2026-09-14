/**
 * KHODIM.id - Migration Importer Engine (Topological Loader)
 * File: tools/migrator/importer.ts
 */

import { TenantDataSnapshot, MigrationSummaryReport } from './types';
import { DataNormalizer } from './normalizer';
import { MigrationIdRegistry } from './registry';

export class MigrationImporter {
    private snapshot: TenantDataSnapshot;
    private registry: MigrationIdRegistry;
    private dryRun: boolean;
    private report: MigrationSummaryReport;
    private sqlStatements: string[];

    constructor(snapshot: TenantDataSnapshot, options: { dryRun?: boolean } = {}) {
        this.snapshot = snapshot;
        this.registry = new MigrationIdRegistry(snapshot.tenantId);
        this.dryRun = options.dryRun !== false; // Default true (dry-run)
        this.sqlStatements = [];
        this.report = {
            timestamp: new Date().toISOString(),
            tenantId: snapshot.tenantId,
            dryRun: this.dryRun,
            durationMs: 0,
            tiers: {
                Tier0: [],
                Tier1: [],
                Tier2: [],
                Tier3: [],
                Tier4: [],
                Tier5: []
            },
            idRegistryCounts: {},
            totalTransformed: 0,
            totalInserted: 0,
            totalErrors: 0,
            status: 'SUCCESS'
        };
    }

    /**
     * Eksekusi seluruh tahapan migrasi topologis
     */
    async execute(): Promise<MigrationSummaryReport> {
        const startTime = Date.now();
        try {
            this.emitSql(`-- =========================================================================`);
            this.emitSql(`-- KHODIM.ID AUTOMATED DATA MIGRATION BATCH`);
            this.emitSql(`-- TENANT: ${this.snapshot.tenantName} (${this.snapshot.tenantId})`);
            this.emitSql(`-- EXPORTED AT: ${this.snapshot.exportedAt}`);
            this.emitSql(`-- =========================================================================\n`);

            // Tier 0: Root Platform Entity
            await this.processTier0();

            // Tier 1: Master Core Entities
            await this.processTier1();

            // Tier 2: Identity, Facilities & Schedules
            await this.processTier2();

            // Tier 3: Core Subjects (People & Links)
            await this.processTier3();

            // Tier 4: Relations & Student Dependent Transactions
            await this.processTier4();

            // Tier 5: Grandchild Records, Details & Audit Logs
            await this.processTier5();

            this.report.durationMs = Date.now() - startTime;
            this.report.idRegistryCounts = this.registry.getStats();
            this.report.status = this.report.totalErrors === 0 ? 'SUCCESS' : 'FAILED';
            return this.report;
        } catch (err: any) {
            this.report.durationMs = Date.now() - startTime;
            this.report.status = 'FAILED';
            this.report.totalErrors++;
            console.error('Fatal Migration Error:', err);
            return this.report;
        }
    }

    private emitSql(stmt: string) {
        this.sqlStatements.push(stmt);
    }

    public getGeneratedSql(): string {
        return this.sqlStatements.join('\n');
    }

    // =========================================================================
    // TIER 0: Root Platform Entity (tenants)
    // =========================================================================
    private async processTier0() {
        const tenantId = this.snapshot.tenantId;
        const tenantName = this.snapshot.tenantName;
        const slug = tenantName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

        this.emitSql(`-- [Tier 0] Table: tenants`);
        this.emitSql(`INSERT INTO tenants (id, slug, name, status, created_at, updated_at)`);
        this.emitSql(`VALUES ('${tenantId}', '${slug}', '${tenantName.replace(/'/g, "''")}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
        this.emitSql(`ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, updated_at = CURRENT_TIMESTAMP;\n`);

        this.recordTierResult('Tier0', 'tenants', 1, 1);
    }

    // =========================================================================
    // TIER 1: Master Core Entities
    // =========================================================================
    private async processTier1() {
        const tenantId = this.snapshot.tenantId;
        const meta = this.snapshot.metadata;

        // 1. tenant_profiles
        this.emitSql(`-- [Tier 1] Table: tenant_profiles`);
        this.emitSql(`INSERT INTO tenant_profiles (tenant_id, nspp, legal_name, address, phone_number, email_address, created_at, updated_at)`);
        this.emitSql(`VALUES ('${tenantId}', '${meta.NSPP || ''}', '${(meta.NAMA_PESANTREN || '').replace(/'/g, "''")}', '${(meta.ALAMAT || '').replace(/'/g, "''")}', '${meta.TELEPON || ''}', '${meta.EMAIL || ''}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
        this.emitSql(`ON CONFLICT (tenant_id) DO UPDATE SET nspp = EXCLUDED.nspp, address = EXCLUDED.address, updated_at = CURRENT_TIMESTAMP;\n`);
        this.recordTierResult('Tier1', 'tenant_profiles', 1, 1);

        // 2. roles
        const roles = this.snapshot.sheets.roles || [];
        let roleCount = 0;
        if (roles.length > 0) {
            this.emitSql(`-- [Tier 1] Table: roles`);
            for (const r of roles) {
                const roleId = this.registry.resolveOrRegister('ROLE', r.ROLE_ID);
                const isSys = DataNormalizer.normalizeBoolean(r.IS_SYSTEM, true);
                this.emitSql(`INSERT INTO roles (id, tenant_id, code, name, description, is_system, created_at, updated_at)`);
                this.emitSql(`VALUES ('${roleId}', '${tenantId}', '${r.ROLE_ID}', '${(r.ROLE_NAME || '').replace(/'/g, "''")}', '${(r.DESCRIPTION || '').replace(/'/g, "''")}', ${isSys}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, code) DO NOTHING;`);
                roleCount++;
            }
            this.emitSql('');
        }
        this.recordTierResult('Tier1', 'roles', roles.length, roleCount);

        // 3. buildings
        const buildings = this.snapshot.sheets.gedung || [];
        let bldCount = 0;
        if (buildings.length > 0) {
            this.emitSql(`-- [Tier 1] Table: buildings`);
            for (const b of buildings) {
                const bldId = this.registry.resolveOrRegister('BUILDING', b.ID_GEDUNG);
                const floors = DataNormalizer.normalizeInteger(b.JUMLAH_LANTAI, 1);
                this.emitSql(`INSERT INTO buildings (id, tenant_id, building_code, name, total_floors, created_at, updated_at)`);
                this.emitSql(`VALUES ('${bldId}', '${tenantId}', '${b.ID_GEDUNG}', '${(b.NAMA_GEDUNG || '').replace(/'/g, "''")}', ${floors}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, building_code) DO NOTHING;`);
                bldCount++;
            }
            this.emitSql('');
        }
        this.recordTierResult('Tier1', 'buildings', buildings.length, bldCount);

        // 4. admission_waves
        const waves = this.snapshot.sheets.psbGelombang || [];
        let waveCount = 0;
        if (waves.length > 0) {
            this.emitSql(`-- [Tier 1] Table: admission_waves`);
            for (const w of waves) {
                const waveCode = w['ID Gelombang'] || 'GEL-01';
                const waveId = this.registry.resolveOrRegister('ADMISSION_WAVE', waveCode);
                const sDate = DataNormalizer.normalizeDate(w['Tanggal Buka']) || '2026-01-01';
                const eDate = DataNormalizer.normalizeDate(w['Tanggal Tutup']) || '2026-06-30';
                const quota = DataNormalizer.normalizeInteger(w['Target Kuota'], 0);
                this.emitSql(`INSERT INTO admission_waves (id, tenant_id, wave_code, name, start_date, end_date, target_quota, created_at, updated_at)`);
                this.emitSql(`VALUES ('${waveId}', '${tenantId}', '${waveCode}', '${(w['Nama Gelombang'] || '').replace(/'/g, "''")}', '${sDate}', '${eDate}', ${quota}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, wave_code) DO NOTHING;`);
                waveCount++;
            }
            this.emitSql('');
        }
        this.recordTierResult('Tier1', 'admission_waves', waves.length, waveCount);

        // 5. regulations & sanction_thresholds
        const regulations = this.snapshot.sheets.peraturan || [];
        for (const reg of regulations) {
            const regId = this.registry.resolveOrRegister('REGULATION', reg.ID_PERATURAN);
            const pts = DataNormalizer.normalizeInteger(reg.POIN_PELANGGARAN, 0);
            this.emitSql(`INSERT INTO regulations (id, tenant_id, article_code, description, default_points, created_at, updated_at)`);
            this.emitSql(`VALUES ('${regId}', '${tenantId}', '${reg.ID_PERATURAN}', '${(reg.DESKRIPSI_PELANGGARAN || '').replace(/'/g, "''")}', ${pts}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, article_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'regulations', regulations.length, regulations.length);

        const ambang = this.snapshot.sheets.ambangSP || [];
        for (const a of ambang) {
            const ambId = this.registry.resolveOrRegister('SANCTION_THRESHOLD', a.TINGKAT_SP);
            const minP = DataNormalizer.normalizeInteger(a.AMBANG_POIN_MIN, 0);
            const maxP = DataNormalizer.normalizeInteger(a.AMBANG_POIN_MAX, 0);
            this.emitSql(`INSERT INTO sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, created_at, updated_at)`);
            this.emitSql(`VALUES ('${ambId}', '${tenantId}', '${a.TINGKAT_SP}', ${minP}, ${maxP}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, threshold_level) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'sanction_thresholds', ambang.length, ambang.length);

        // 6. tahfidz_session_configs
        const sesi = this.snapshot.sheets.tahfidzSesi || [];
        for (const s of sesi) {
            const sId = this.registry.resolveOrRegister('TAHFIDZ_SESI', s.ID_SESI);
            this.emitSql(`INSERT INTO tahfidz_session_configs (id, tenant_id, session_code, name, session_type, start_time, end_time, created_at, updated_at)`);
            this.emitSql(`VALUES ('${sId}', '${tenantId}', '${s.ID_SESI}', '${DataNormalizer.escapeSql(s.NAMA_SESI || '')}', '${DataNormalizer.escapeSql(s.JENIS_SESI || 'Setoran')}', '${s.JAM_MULAI || '05:00'}', '${s.JAM_SELESAI || '06:30'}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, session_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'tahfidz_session_configs', sesi.length, sesi.length);

        // 7. attendance_policies
        const policies = this.snapshot.sheets.masterAbsensi || [];
        for (const p of policies) {
            const pId = this.registry.resolveOrRegister('ATTENDANCE_POLICY', p.ID_MASTER_ABSENSI);
            this.emitSql(`INSERT INTO attendance_policies (id, tenant_id, policy_code, name, category, created_at, updated_at)`);
            this.emitSql(`VALUES ('${pId}', '${tenantId}', '${p.KODE_KEGIATAN}', '${(p.NAMA_KEGIATAN || '').replace(/'/g, "''")}', '${p.KATEGORI || 'Umum'}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, policy_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier1', 'attendance_policies', policies.length, policies.length);
    }

    // =========================================================================
    // TIER 2: Identity, Facilities & Schedules
    // =========================================================================
    private async processTier2() {
        const tenantId = this.snapshot.tenantId;

        // 1. user_accounts & tenant_memberships
        const users = this.snapshot.sheets.users || [];
        let userCount = 0;
        if (users.length > 0) {
            this.emitSql(`-- [Tier 2] Tables: user_accounts, user_identities, tenant_memberships`);
            for (const u of users) {
                const userId = this.registry.resolveOrRegister('USER', u.USER_ID);
                const phone = DataNormalizer.normalizePhoneNumber(u.NO_WA) || '';
                const roleId = this.registry.resolve('ROLE', u.ROLE) || this.registry.resolveOrRegister('ROLE', 'SUPERADMIN');
                const pHash = DataNormalizer.normalizePasswordHash(u.PASSWORD);

                this.emitSql(`INSERT INTO user_accounts (id, tenant_id, username, display_name, email_address, phone_number, status, created_at, updated_at)`);
                this.emitSql(`VALUES ('${userId}', '${tenantId}', '${u.USERNAME}', '${(u.NAMA_LENGKAP || '').replace(/'/g, "''")}', '${u.EMAIL || ''}', '${phone}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, username) DO NOTHING;`);

                this.emitSql(`INSERT INTO user_identities (id, user_account_id, auth_provider, identifier, credential_hash, created_at, updated_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${userId}', 'LOCAL', '${u.EMAIL || u.USERNAME}', '${pHash}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (user_account_id, auth_provider) DO NOTHING;`);

                this.emitSql(`INSERT INTO tenant_memberships (id, tenant_id, user_account_id, assigned_role_id, membership_status, created_at, updated_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${userId}', '${roleId}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, user_account_id) DO NOTHING;\n`);
                userCount++;
            }
        }
        this.recordTierResult('Tier2', 'user_accounts', users.length, userCount);

        // 2. employees
        const employees = this.snapshot.sheets.pegawai || [];
        let empCount = 0;
        if (employees.length > 0) {
            this.emitSql(`-- [Tier 2] Table: employees`);
            for (const emp of employees) {
                const empId = this.registry.resolveOrRegister('EMPLOYEE', emp.NIP || emp.ID_PEGAWAI);
                const gender = DataNormalizer.normalizeGender(emp.JENIS_KELAMIN);
                const phone = DataNormalizer.normalizePhoneNumber(emp.NO_HP_WA) || '';
                const joinDate = DataNormalizer.normalizeDate(emp.TANGGAL_MASUK) || '2020-01-01';

                this.emitSql(`INSERT INTO employees (id, tenant_id, nip, full_name, front_title, back_title, gender, phone_number, email_address, employment_status, position, join_date, status, created_at, updated_at)`);
                this.emitSql(`VALUES ('${empId}', '${tenantId}', '${emp.NIP || ''}', '${(emp.NAMA_LENGKAP || '').replace(/'/g, "''")}', '${emp.GELAR_DEPAN || ''}', '${emp.GELAR_BELAKANG || ''}', '${gender}', '${phone}', '${emp.EMAIL || ''}', '${emp.STATUS_KEPEGAWAIAN || 'Tetap'}', '${emp.JABATAN || ''}', '${joinDate}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, nip) DO NOTHING;`);
                empCount++;
            }
            this.emitSql('');
        }
        this.recordTierResult('Tier2', 'employees', employees.length, empCount);

        // 3. rooms
        const rooms = this.snapshot.sheets.kamar || [];
        let roomCount = 0;
        if (rooms.length > 0) {
            this.emitSql(`-- [Tier 2] Table: rooms`);
            for (const rm of rooms) {
                const rmId = this.registry.resolveOrRegister('ROOM', rm.ID_KAMAR);
                // Daftarkan juga nama kamar untuk mapping santri
                this.registry.register('ROOM_BY_NAME', rm.NAMA_KAMAR, rmId);

                const bldId = this.registry.resolve('BUILDING', rm.ID_GEDUNG) || this.registry.resolveOrRegister('BUILDING', 'GDG-01');
                const floor = DataNormalizer.normalizeInteger(rm.LANTAI, 1);
                const cap = DataNormalizer.normalizeInteger(rm.KAPASITAS, 4);

                this.emitSql(`INSERT INTO rooms (id, tenant_id, building_id, room_code, name, floor_number, capacity, status, created_at, updated_at)`);
                this.emitSql(`VALUES ('${rmId}', '${tenantId}', '${bldId}', '${rm.ID_KAMAR}', '${(rm.NAMA_KAMAR || '').replace(/'/g, "''")}', ${floor}, ${cap}, 'AVAILABLE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, room_code) DO NOTHING;`);
                roomCount++;
            }
            this.emitSql('');
        }
        this.recordTierResult('Tier2', 'rooms', rooms.length, roomCount);

        // 4. admission_applicants
        const applicants = this.snapshot.sheets.psbPendaftar || [];
        for (const a of applicants) {
            const appId = this.registry.resolveOrRegister('APPLICANT', a.No_Pendaftaran);
            const waveId = this.registry.resolve('ADMISSION_WAVE', a.Gelombang) || this.registry.resolve('ADMISSION_WAVE', 'PSB-2026-G1');
            const gender = DataNormalizer.normalizeGender(a.Jenis_Kelamin);
            const bDate = DataNormalizer.normalizeDate(a.Tanggal_Lahir) || '2012-01-01';

            this.emitSql(`INSERT INTO admission_applicants (id, tenant_id, admission_wave_id, registration_number, full_name, gender, birth_place, birth_date, nik, nisn, status, created_at, updated_at)`);
            this.emitSql(`VALUES ('${appId}', '${tenantId}', '${waveId}', '${a.No_Pendaftaran}', '${(a.Nama_Lengkap || '').replace(/'/g, "''")}', '${gender}', '${a.Tempat_Lahir || ''}', '${bDate}', '${a.NIK || ''}', '${a.NISN || ''}', 'PASSED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, registration_number) DO NOTHING;`);
        }
        this.recordTierResult('Tier2', 'admission_applicants', applicants.length, applicants.length);

        // 5. activity_schedules
        const schedules = this.snapshot.sheets.jadwalKegiatan || [];
        for (const sch of schedules) {
            const schId = this.registry.resolveOrRegister('SCHEDULE', sch.ID_JADWAL);
            this.emitSql(`INSERT INTO activity_schedules (id, tenant_id, schedule_code, name, activity_type, day_of_week, start_time, end_time, location, created_at, updated_at)`);
            this.emitSql(`VALUES ('${schId}', '${tenantId}', '${sch.ID_JADWAL}', '${(sch.NAMA_KEGIATAN || '').replace(/'/g, "''")}', '${sch.TIPE || 'Ibadah'}', '${sch.HARI || 'Setiap Hari'}', '${sch.WAKTU_MULAI || '04:30'}', '${sch.WAKTU_SELESAI || '05:15'}', '${sch.LOKASI || ''}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, schedule_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier2', 'activity_schedules', schedules.length, schedules.length);
    }

    // =========================================================================
    // TIER 3: Core Subjects (People & Links)
    // =========================================================================
    private async processTier3() {
        const tenantId = this.snapshot.tenantId;

        // 1. employee_user_links
        const employees = this.snapshot.sheets.pegawai || [];
        let linkCount = 0;
        for (const emp of employees) {
            const empId = this.registry.resolve('EMPLOYEE', emp.NIP || emp.ID_PEGAWAI);
            // Cari kecocokan user via email atau username
            for (const u of (this.snapshot.sheets.users || [])) {
                if (emp.EMAIL && u.EMAIL && emp.EMAIL.toLowerCase() === u.EMAIL.toLowerCase()) {
                    const uId = this.registry.resolve('USER', u.USER_ID);
                    if (empId && uId) {
                        this.emitSql(`-- [Tier 3] Table: employee_user_links`);
                        this.emitSql(`INSERT INTO employee_user_links (id, tenant_id, employee_id, user_account_id, created_at)`);
                        this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${empId}', '${uId}', CURRENT_TIMESTAMP)`);
                        this.emitSql(`ON CONFLICT (employee_id) DO NOTHING;`);
                        linkCount++;
                    }
                }
            }
        }
        this.recordTierResult('Tier3', 'employee_user_links', employees.length, linkCount);

        // 2. guardians (Dideduksi unik dari Data_Santri)
        const santriRows = this.snapshot.sheets.santri || [];
        const seenGuardians = new Set<string>();
        let guardianCount = 0;

        this.emitSql(`-- [Tier 3] Table: guardians`);
        for (const s of santriRows) {
            const gName = DataNormalizer.cleanString(s['Nama Wali']);
            const gWa = DataNormalizer.normalizePhoneNumber(s['Nomor WA Wali']);
            if (!gName) continue;

            const gKey = gWa || gName.toLowerCase();
            if (!seenGuardians.has(gKey)) {
                seenGuardians.add(gKey);
                const gId = this.registry.resolveOrRegister('GUARDIAN', gKey);

                this.emitSql(`INSERT INTO guardians (id, tenant_id, full_name, phone_number, created_at, updated_at)`);
                this.emitSql(`VALUES ('${gId}', '${tenantId}', '${gName.replace(/'/g, "''")}', '${gWa || ''}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, phone_number) DO NOTHING;`);
                guardianCount++;
            }
        }
        this.emitSql('');
        this.recordTierResult('Tier3', 'guardians', seenGuardians.size, guardianCount);

        // 3. students
        let studentCount = 0;
        this.emitSql(`-- [Tier 3] Table: students`);
        for (const s of santriRows) {
            const nis = String(s.NIS).trim();
            const sId = this.registry.resolveOrRegister('STUDENT', nis);
            const gender = DataNormalizer.normalizeGender(s['Jenis(L/P)']);
            const bDate = DataNormalizer.normalizeDate(s['Tanggal Lahir']) || '2012-01-01';
            const year = DataNormalizer.normalizeInteger(s['Tahun Masuk'], 2024);

            this.emitSql(`INSERT INTO students (id, tenant_id, nis, full_name, gender, birth_place, birth_date, nik, entry_year, status, created_at, updated_at)`);
            this.emitSql(`VALUES ('${sId}', '${tenantId}', '${nis}', '${(s['Nama Lengkap'] || '').replace(/'/g, "''")}', '${gender}', '${s['Tempat Lahir'] || ''}', '${bDate}', '${s.NIK || ''}', ${year}, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, nis) DO NOTHING;`);
            studentCount++;
        }
        this.emitSql('');
        this.recordTierResult('Tier3', 'students', santriRows.length, studentCount);
    }

    // =========================================================================
    // TIER 4: Relations & Student Dependent Transactions
    // =========================================================================
    private async processTier4() {
        const tenantId = this.snapshot.tenantId;
        const santriRows = this.snapshot.sheets.santri || [];

        // 1. student_guardians & student_room_assignments
        this.emitSql(`-- [Tier 4] Tables: student_guardians, student_room_assignments`);
        for (const s of santriRows) {
            const nis = String(s.NIS).trim();
            const sId = this.registry.resolve('STUDENT', nis);
            if (!sId) continue;

            // Student Guardian Link
            const gName = DataNormalizer.cleanString(s['Nama Wali']);
            const gWa = DataNormalizer.normalizePhoneNumber(s['Nomor WA Wali']);
            if (gName) {
                const gKey = gWa || gName.toLowerCase();
                const gId = this.registry.resolve('GUARDIAN', gKey);
                if (gId) {
                    this.emitSql(`INSERT INTO student_guardians (id, tenant_id, student_id, guardian_id, relationship_type, is_primary_contact, created_at)`);
                    this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${gId}', 'PARENT', true, CURRENT_TIMESTAMP)`);
                    this.emitSql(`ON CONFLICT (student_id, guardian_id) DO NOTHING;`);
                }
            }

            // Student Room Assignment
            const kamarName = DataNormalizer.cleanString(s['Asrama/Kamar']);
            if (kamarName) {
                const rId = this.registry.resolve('ROOM_BY_NAME', kamarName) || this.registry.resolve('ROOM', kamarName);
                if (rId) {
                    this.emitSql(`INSERT INTO student_room_assignments (id, tenant_id, student_id, room_id, assignment_status, start_date, created_at, updated_at)`);
                    this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${rId}', 'ACTIVE', CURRENT_DATE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                    this.emitSql(`ON CONFLICT DO NOTHING;`);
                }
            }
        }
        this.emitSql('');
        this.recordTierResult('Tier4', 'student_guardians', santriRows.length, santriRows.length);
        this.recordTierResult('Tier4', 'student_room_assignments', santriRows.length, santriRows.length);

        // 2. student_mutations
        const mutasiRows = this.snapshot.sheets.mutasi || [];
        for (const m of mutasiRows) {
            const sId = this.registry.resolve('STUDENT', m.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO student_mutations (id, tenant_id, student_id, mutation_number, mutation_type, reason, created_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${m.ID_MUTASI}', '${m.JENIS_MUTASI || 'Mutasi'}', '${(m.ALASAN || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, mutation_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_mutations', mutasiRows.length, mutasiRows.length);

        // 3. alumni_profiles
        const alumniRows = this.snapshot.sheets.alumni || [];
        for (const a of alumniRows) {
            const sId = this.registry.resolve('STUDENT', a.NIS) || this.registry.resolveOrRegister('STUDENT', a.NIS);
            const aId = this.registry.resolveOrRegister('ALUMNI', a.ID_ALUMNI);
            this.emitSql(`INSERT INTO alumni_profiles (id, tenant_id, student_id, graduation_year, current_activity, created_at, updated_at)`);
            this.emitSql(`VALUES ('${aId}', '${tenantId}', '${sId}', ${a.TAHUN_LULUS || 2024}, '${(a.STATUS_ALUMNI || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, student_id) DO NOTHING;`);
        }
        this.recordTierResult('Tier4', 'alumni_profiles', alumniRows.length, alumniRows.length);

        // 4. student_violations
        const pelRows = this.snapshot.sheets.pelanggaran || [];
        for (const pel of pelRows) {
            const sId = this.registry.resolve('STUDENT', pel.NIS);
            if (sId) {
                const pts = DataNormalizer.normalizeInteger(pel.POIN, 5);
                this.emitSql(`INSERT INTO student_violations (id, tenant_id, student_id, violation_number, incident_date, penalty_points, notes, created_at, updated_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${pel.ID_PELANGGARAN}', '${pel.TANGGAL || '2026-09-10'}', ${pts}, '${(pel.CATATAN || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, violation_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_violations', pelRows.length, pelRows.length);

        // 5. student_permissions
        const iznRows = this.snapshot.sheets.perizinan || [];
        for (const izn of iznRows) {
            const sId = this.registry.resolve('STUDENT', izn.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO student_permissions (id, tenant_id, student_id, permission_number, purpose, status, created_at, updated_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${izn.ID_IZIN}', '${(izn.KEPERLUAN || '').replace(/'/g, "''")}', 'APPROVED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, permission_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_permissions', iznRows.length, iznRows.length);

        // 6. student_health_records
        const medRows = this.snapshot.sheets.kesehatan || [];
        for (const med of medRows) {
            const sId = this.registry.resolve('STUDENT', med.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO student_health_records (id, tenant_id, student_id, record_number, checkup_date, complaints, diagnosis, action_taken, created_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${med.ID_PEMERIKSAAN}', '${med.TANGGAL || '2026-09-11'}', '${(med.KELUHAN || '').replace(/'/g, "''")}', '${(med.DIAGNOSA || '').replace(/'/g, "''")}', '${(med.TINDAKAN || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, record_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_health_records', medRows.length, medRows.length);

        // 7. student_attendances
        const absRows = this.snapshot.sheets.absensiSantri || [];
        for (const abs of absRows) {
            const sId = this.registry.resolve('STUDENT', abs.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO student_attendances (id, tenant_id, student_id, attendance_date, status, remarks, created_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', '${abs.Tanggal || '2026-09-14'}', 'PRESENT', '${(abs.Keterangan || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'student_attendances', absRows.length, absRows.length);

        // 8. tahfidz_halaqahs & targets
        const hlqRows = this.snapshot.sheets.tahfidzHalaqah || [];
        for (const h of hlqRows) {
            const hId = this.registry.resolveOrRegister('HALAQAH', h.ID_HALAQAH);
            const mId = this.registry.resolve('EMPLOYEE', h.ID_MUHAFIZ);
            this.emitSql(`INSERT INTO tahfidz_halaqahs (id, tenant_id, muhafiz_id, halaqah_code, name, target_description, created_at, updated_at)`);
            this.emitSql(`VALUES ('${hId}', '${tenantId}', ${mId ? `'${mId}'` : 'NULL'}, '${h.ID_HALAQAH}', '${(h.NAMA_HALAQAH || '').replace(/'/g, "''")}', '${(h.TARGET_PROGRAM || '').replace(/'/g, "''")}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, halaqah_code) DO NOTHING;`);
        }
        this.recordTierResult('Tier4', 'tahfidz_halaqahs', hlqRows.length, hlqRows.length);

        const tgtRows = this.snapshot.sheets.tahfidzTarget || [];
        for (const t of tgtRows) {
            const sId = this.registry.resolve('STUDENT', t.NIS);
            if (sId) {
                this.emitSql(`INSERT INTO tahfidz_targets (id, tenant_id, student_id, target_juz, deadline_date, created_at, updated_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', 30, '${t.DEADLINE_TARGET || '2026-12-31'}', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier4', 'tahfidz_targets', tgtRows.length, tgtRows.length);

        // 9. cash_transactions
        const kasRows = this.snapshot.sheets.transaksiKas || [];
        for (const k of kasRows) {
            const amt = DataNormalizer.normalizeCurrency(k.Nominal);
            this.emitSql(`INSERT INTO cash_transactions (id, tenant_id, transaction_number, transaction_type, amount, description, payment_method, created_at)`);
            this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${k.ID}', 'INCOME', ${amt}, '${(k.Keterangan || '').replace(/'/g, "''")}', '${k.Metode || 'CASH'}', CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT (tenant_id, transaction_number) DO NOTHING;`);
        }
        this.recordTierResult('Tier4', 'cash_transactions', kasRows.length, kasRows.length);
    }

    // =========================================================================
    // TIER 5: Grandchild Records, Details & Audit Logs
    // =========================================================================
    private async processTier5() {
        const tenantId = this.snapshot.tenantId;

        // 1. alumni_legalizations
        const legRows = this.snapshot.sheets.legalisirAlumni || [];
        for (const leg of legRows) {
            const aId = this.registry.resolve('ALUMNI', leg.ID_ALUMNI);
            if (aId) {
                this.emitSql(`INSERT INTO alumni_legalizations (id, tenant_id, alumni_profile_id, request_number, document_type, total_sheets, status, created_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${aId}', '${leg.ID_LEGALISIR}', '${(leg.DOKUMEN || '').replace(/'/g, "''")}', ${leg.JUMLAH_LEMBAR || 1}, 'COMPLETED', CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT (tenant_id, request_number) DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier5', 'alumni_legalizations', legRows.length, legRows.length);

        // 2. tahfidz_halaqah_members
        const hlqRows = this.snapshot.sheets.tahfidzHalaqah || [];
        let memberCount = 0;
        for (const h of hlqRows) {
            const hId = this.registry.resolve('HALAQAH', h.ID_HALAQAH);
            const nisList = String(h.DAFTAR_NIS_SANTRI || '').split(',');
            for (const nis of nisList) {
                const sId = this.registry.resolve('STUDENT', nis.trim());
                if (hId && sId) {
                    this.emitSql(`INSERT INTO tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, created_at)`);
                    this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${hId}', '${sId}', CURRENT_DATE, CURRENT_TIMESTAMP)`);
                    this.emitSql(`ON CONFLICT (halaqah_id, student_id) DO NOTHING;`);
                    memberCount++;
                }
            }
        }
        this.recordTierResult('Tier5', 'tahfidz_halaqah_members', hlqRows.length, memberCount);

        // 3. tahfidz_recordings
        const recRows = this.snapshot.sheets.tahfidzRecords || [];
        for (const r of recRows) {
            const sId = this.registry.resolve('STUDENT', r.NIS);
            const hId = this.registry.resolve('HALAQAH', r.HALAQAH);
            if (sId) {
                this.emitSql(`INSERT INTO tahfidz_recordings (id, tenant_id, student_id, halaqah_id, juz_number, surah_name, verses, recording_type, grade, notes, recorded_at, created_at)`);
                this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${sId}', ${hId ? `'${hId}'` : 'NULL'}, 30, '${r.SURAH || 'An-Naba'}', '${r.AYAT_HALAMAN || ''}', 'ZIYADAH', '${r.NILAI_TAJWID || 'A'}', '${(r.CATATAN || '').replace(/'/g, "''")}', '${r.TANGGAL || '2026-09-12'}', CURRENT_TIMESTAMP)`);
                this.emitSql(`ON CONFLICT DO NOTHING;`);
            }
        }
        this.recordTierResult('Tier5', 'tahfidz_recordings', recRows.length, recRows.length);

        // 4. audit_logs
        const auditRows = this.snapshot.sheets.auditLogs || [];
        for (const aud of auditRows) {
            this.emitSql(`INSERT INTO audit_logs (id, tenant_id, action, target_id, ip_address, created_at)`);
            this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${aud.ACTION}', '${aud.TARGET_ID || ''}', '${aud.IP_ADDRESS || '127.0.0.1'}', CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT DO NOTHING;`);
        }
        this.recordTierResult('Tier5', 'audit_logs', auditRows.length, auditRows.length);

        // 5. security_alerts
        const alertRows = this.snapshot.sheets.securityAlerts || [];
        for (const al of alertRows) {
            this.emitSql(`INSERT INTO security_alerts (id, tenant_id, severity, event_type, status, created_at)`);
            this.emitSql(`VALUES ('${this.registry.generateUuid()}', '${tenantId}', '${al.SEVERITY || 'LOW'}', '${al.EVENT_TYPE}', '${al.STATUS || 'RESOLVED'}', CURRENT_TIMESTAMP)`);
            this.emitSql(`ON CONFLICT DO NOTHING;`);
        }
        this.recordTierResult('Tier5', 'security_alerts', alertRows.length, alertRows.length);
    }

    private recordTierResult(tier: 'Tier0' | 'Tier1' | 'Tier2' | 'Tier3' | 'Tier4' | 'Tier5', table: string, extracted: number, inserted: number) {
        this.report.tiers[tier].push({
            table,
            extractedCount: extracted,
            transformedCount: inserted,
            insertedCount: this.dryRun ? 0 : inserted,
            skippedCount: Math.max(0, extracted - inserted),
            errors: []
        });
        this.report.totalTransformed += inserted;
        if (!this.dryRun) {
            this.report.totalInserted += inserted;
        }
    }
}
