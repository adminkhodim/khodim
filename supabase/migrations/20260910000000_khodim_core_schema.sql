-- ============================================================================
-- KHODIM.id — POSTGRESQL PRODUCTION DDL v1.1
-- ============================================================================
-- Document Reference: KHODIM-ARCH-DDL-v1.1
-- Target Engine: PostgreSQL 13+ (Native gen_random_uuid()) / Supabase Compatible
-- Authoritative Precedence Chain:
--   1. KHODIM.id ARCHITECTURE BASELINE v1.0.1 (LOCKED & APPROVED)
--   2. KHODIM.id IMPLEMENTATION PLAN v1.0.1 (LOCKED & APPROVED)
--   3. KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1 (LOCKED & APPROVED)
--   4. KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.2 (CR-001)
--   5. KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.5 (CR-001)
-- Mode: STRICT FAITHFUL TRANSLATION — ZERO SCHEMA MUTATION — ZERO DRIFT
-- Total Production Tables: Strictly 45 Canonical Physical Tables (CR-001 successor)
-- Date of Issuance: September 2026
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SECTION 0: EXTENSION & PREREQUISITES SETUP
-- ----------------------------------------------------------------------------

-- Ensure cryptographic extension for UUID generation if PostgreSQL < 13
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- External Authentication Authority (Supabase Managed auth.users)
-- NOTE: The standalone compatibility stub for schema auth and table auth.users
-- has been excluded for Supabase deployment per Section 6 of Implementation Design v1.1.
-- In a Supabase environment, the "auth" schema and "auth.users" table are natively
-- provisioned and managed by the Supabase Auth Engine (GoTrue).
-- Table public.user_identities references auth.users(id) directly via fk_user_identities_auth_user.


-- Common helper trigger function for updated_at timestamp maintenance (PDD-20)
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- DOMAIN 1: PLATFORM & CORE GOVERNANCE (Tables 1 - 4)
-- ============================================================================

-- Table 1: tenants
-- Root tenant entity for multi-tenant isolation (ADR-001)
CREATE TABLE tenants (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name varchar(150) NOT NULL,
    code varchar(50) NOT NULL,
    custom_domain varchar(100) NULL,
    status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    subscription_tier varchar(30) NOT NULL DEFAULT 'COMMUNITY',
    config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_tenants PRIMARY KEY (id),
    CONSTRAINT uq_tenants_code UNIQUE (code),
    CONSTRAINT chk_tenants_status CHECK (status IN ('ACTIVE', 'SUSPENDED', 'PROVISIONING', 'ARCHIVED'))
);

CREATE UNIQUE INDEX uq_tenants_custom_domain ON tenants (custom_domain) WHERE custom_domain IS NOT NULL;

CREATE TRIGGER trg_tenants_updated_at
    BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();


-- Table 2: tenant_profiles
-- 1:1 organizational extension profile for tenants (ADR-005)
CREATE TABLE tenant_profiles (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    address text NULL,
    city varchar(100) NULL,
    province varchar(100) NULL,
    postal_code varchar(10) NULL,
    phone varchar(30) NULL,
    email varchar(150) NULL,
    website varchar(150) NULL,
    nspp varchar(30) NULL,
    leader_name varchar(150) NULL,
    leader_title varchar(50) NULL,
    treasurer_name varchar(150) NULL,
    secretary_name varchar(150) NULL,
    logo_media_ref text NULL,
    header_letterhead_media_ref text NULL,
    timezone varchar(50) NOT NULL DEFAULT 'Asia/Jakarta',
    currency varchar(5) NOT NULL DEFAULT 'IDR',
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_tenant_profiles PRIMARY KEY (id),
    CONSTRAINT uq_tenant_profiles_tenant_id UNIQUE (tenant_id),
    CONSTRAINT fk_tenant_profiles_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE TRIGGER trg_tenant_profiles_updated_at
    BEFORE UPDATE ON tenant_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();


-- Table 3: user_identities
-- Global identity bridge linking application accounts to Supabase Auth UID (DEC-11)
CREATE TABLE user_identities (
    id uuid NOT NULL,
    email varchar(150) NOT NULL,
    phone varchar(30) NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_user_identities PRIMARY KEY (id),
    CONSTRAINT uq_user_identities_email UNIQUE (email),
    CONSTRAINT fk_user_identities_auth_user FOREIGN KEY (id)
        REFERENCES auth.users (id) ON DELETE CASCADE ON UPDATE NO ACTION
);


-- Table 4: user_accounts
-- Operational user profile scoped to a specific tenant pesantren
CREATE TABLE user_accounts (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    identity_id uuid NULL,
    username varchar(50) NOT NULL,
    full_name varchar(150) NOT NULL,
    email varchar(150) NULL,
    phone_wa varchar(30) NULL,
    status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    last_login_at timestamptz NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_user_accounts PRIMARY KEY (id),
    CONSTRAINT uq_user_accounts_tenant_username UNIQUE (tenant_id, username),
    CONSTRAINT uq_user_accounts_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_user_accounts_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'BLOCKED')),
    CONSTRAINT fk_user_accounts_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_user_accounts_identity FOREIGN KEY (identity_id)
        REFERENCES user_identities (id) ON DELETE SET NULL ON UPDATE NO ACTION
);

CREATE TRIGGER trg_user_accounts_updated_at
    BEFORE UPDATE ON user_accounts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();


-- Table 5: audit_logs
-- Append-only immutable physical audit trail (PDD-07)
CREATE TABLE audit_logs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    actor_user_id uuid NULL,
    action varchar(50) NOT NULL,
    target_entity varchar(60) NOT NULL,
    target_id varchar(64) NOT NULL,
    payload_before jsonb NULL,
    payload_after jsonb NULL,
    client_ip varchar(45) NULL,
    user_agent text NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_audit_logs PRIMARY KEY (id),
    CONSTRAINT fk_audit_logs_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_user_id, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_audit_logs_tenant_created ON audit_logs (tenant_id, created_at DESC);


-- Table 6: security_alerts
-- Mutable incident lifecycle record (OPEN / RESOLVED / IGNORED) (PDD-14)
CREATE TABLE security_alerts (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    severity varchar(20) NOT NULL,
    event_type varchar(50) NOT NULL,
    details jsonb NOT NULL DEFAULT '{}'::jsonb,
    status varchar(20) NOT NULL DEFAULT 'OPEN',
    resolved_by uuid NULL,
    resolved_at timestamptz NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_security_alerts PRIMARY KEY (id),
    CONSTRAINT chk_security_alerts_severity CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    CONSTRAINT chk_security_alerts_status CHECK (status IN ('OPEN', 'RESOLVED', 'IGNORED')),
    CONSTRAINT fk_security_alerts_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_security_alerts_resolver FOREIGN KEY (resolved_by, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- ============================================================================
-- DOMAIN 2: IDENTITY & ACCESS CONTROL (RBAC) (Tables 7 - 11)
-- ============================================================================

-- Table 7: roles
-- Hybrid Role entity: tenant_id IS NULL = System Global; tenant_id NOT NULL = Custom Tenant (ADR-004)
CREATE TABLE roles (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NULL,
    code varchar(50) NOT NULL,
    name varchar(100) NOT NULL,
    description text NULL,
    is_system boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_roles PRIMARY KEY (id),
    CONSTRAINT uq_roles_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT fk_roles_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE UNIQUE INDEX uq_roles_code_global ON roles (code) WHERE tenant_id IS NULL;
CREATE UNIQUE INDEX uq_roles_tenant_code ON roles (tenant_id, code) WHERE tenant_id IS NOT NULL;


-- Table 8: permissions
-- System global declarative permission dictionary
CREATE TABLE permissions (
    code varchar(64) NOT NULL,
    module varchar(50) NOT NULL,
    description text NOT NULL,
    CONSTRAINT pk_permissions PRIMARY KEY (code)
);


-- Table 9: role_permissions
-- Normalized M:N junction between roles and permissions (ADR-004)
CREATE TABLE role_permissions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    role_id uuid NOT NULL,
    permission_code varchar(64) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_role_permissions PRIMARY KEY (id),
    CONSTRAINT uq_role_permissions_role_perm UNIQUE (role_id, permission_code),
    CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id)
        REFERENCES roles (id) ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT fk_role_permissions_perm FOREIGN KEY (permission_code)
        REFERENCES permissions (code) ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 10: tenant_memberships
-- User membership in a tenant with a primary assigned role (DEC-03)
-- Implements Canonical Option E (C02 Hybrid Role Referential Integrity):
--   1. Single-column FK ensures role exists physically in roles(id).
--   2. Composite FK MATCH SIMPLE ensures tenant scope consistency when assigned_role_tenant_id NOT NULL.
--   3. CHECK ensures membership cannot specify another tenant's scope.
--   4. Global role verification (when assigned_role_tenant_id IS NULL) is enforced by Controlled Application Boundary.
CREATE TABLE tenant_memberships (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    user_id uuid NOT NULL,
    assigned_role_id uuid NOT NULL,
    assigned_role_tenant_id uuid NULL,
    membership_status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    joined_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_tenant_memberships PRIMARY KEY (id),
    CONSTRAINT uq_tenant_memberships_tenant_user UNIQUE (tenant_id, user_id),
    CONSTRAINT chk_tenant_memberships_status CHECK (membership_status IN ('ACTIVE', 'REVOKED', 'INVITED')),
    CONSTRAINT chk_tenant_memberships_role_scope CHECK (assigned_role_tenant_id IS NULL OR assigned_role_tenant_id = tenant_id),
    CONSTRAINT fk_tenant_memberships_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tenant_memberships_user FOREIGN KEY (user_id, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tenant_memberships_role_exist FOREIGN KEY (assigned_role_id)
        REFERENCES roles (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tenant_memberships_role_scope FOREIGN KEY (assigned_role_id, assigned_role_tenant_id)
        REFERENCES roles (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 11: session_boundaries
-- Ephemeral user login sessions and token tracking
CREATE TABLE session_boundaries (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    user_id uuid NOT NULL,
    session_token_hash varchar(128) NOT NULL,
    ip_address varchar(45) NULL,
    user_agent text NULL,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_session_boundaries PRIMARY KEY (id),
    CONSTRAINT uq_session_boundaries_token UNIQUE (session_token_hash),
    CONSTRAINT fk_session_boundaries_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_session_boundaries_user FOREIGN KEY (user_id, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE CASCADE ON UPDATE NO ACTION
);


-- ============================================================================
-- DOMAIN 3: KESANTRIAN CORE & SARPRAS (Tables 12 - 23)
-- ============================================================================

-- Table 12: academic_periods
-- Master academic year and semester operational calendar (placed before child assignments)
CREATE TABLE academic_periods (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    name varchar(100) NOT NULL,
    period_code varchar(30) NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    is_active boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_academic_periods PRIMARY KEY (id),
    CONSTRAINT uq_academic_periods_tenant_code UNIQUE (tenant_id, period_code),
    CONSTRAINT uq_academic_periods_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT fk_academic_periods_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 13: students
-- Master student entity (Santri) with tenant-scoped unique NIS (ADR-002, ADR-003)
CREATE TABLE students (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    nis varchar(30) NOT NULL,
    nik varchar(20) NULL,
    nisn varchar(20) NULL,
    full_name varchar(150) NOT NULL,
    nickname varchar(50) NULL,
    gender varchar(1) NOT NULL,
    pob varchar(100) NULL,
    dob date NULL,
    entry_year integer NOT NULL,
    student_category varchar(30) NOT NULL DEFAULT 'REGULER',
    address_street text NULL,
    address_rt_rw varchar(20) NULL,
    address_village varchar(100) NULL,
    address_district varchar(100) NULL,
    address_city varchar(100) NULL,
    address_province varchar(100) NULL,
    avatar_media_ref text NULL,
    current_status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_students PRIMARY KEY (id),
    CONSTRAINT uq_students_tenant_nis UNIQUE (tenant_id, nis),
    CONSTRAINT uq_students_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_students_gender CHECK (gender IN ('L', 'P')),
    CONSTRAINT chk_students_category CHECK (student_category IN ('REGULER', 'BEASISWA', 'YATIM')),
    CONSTRAINT chk_students_status CHECK (current_status IN ('ACTIVE', 'GRADUATED', 'MUTATED', 'DROPOUT', 'SUSPENDED')),
    CONSTRAINT fk_students_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_students_tenant_status_name ON students (tenant_id, current_status, full_name);

CREATE TRIGGER trg_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();


-- Table 14: guardians
-- Master student guardian entity (Wali Santri) (ADR-009)
-- Note: phone_wa is indexed non-unique to accommodate siblings sharing contact (PDD-13)
CREATE TABLE guardians (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    full_name varchar(150) NOT NULL,
    nik varchar(20) NULL,
    phone_wa varchar(30) NOT NULL,
    email varchar(150) NULL,
    occupation varchar(100) NULL,
    address text NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_guardians PRIMARY KEY (id),
    CONSTRAINT uq_guardians_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT fk_guardians_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_guardians_tenant_phone ON guardians (tenant_id, phone_wa);

CREATE TRIGGER trg_guardians_updated_at
    BEFORE UPDATE ON guardians
    FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();


-- Table 15: student_guardians
-- Normalized M:N junction between students and guardians (ADR-009)
CREATE TABLE student_guardians (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    guardian_id uuid NOT NULL,
    relationship_type varchar(30) NOT NULL,
    is_primary_contact boolean NOT NULL DEFAULT false,
    is_financial_guarantor boolean NOT NULL DEFAULT false,
    emergency_priority integer NOT NULL DEFAULT 1,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_student_guardians PRIMARY KEY (id),
    CONSTRAINT uq_student_guardians_student_guardian UNIQUE (student_id, guardian_id),
    CONSTRAINT chk_student_guardians_rel_type CHECK (relationship_type IN ('AYAH', 'IBU', 'WALI', 'KERABAT')),
    CONSTRAINT fk_student_guardians_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_guardians_guardian FOREIGN KEY (guardian_id, tenant_id)
        REFERENCES guardians (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_student_guardians_student ON student_guardians (student_id);
CREATE INDEX idx_student_guardians_guardian ON student_guardians (guardian_id);


-- Table 16: buildings
-- Master dormitory / facility building entity
CREATE TABLE buildings (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    name varchar(100) NOT NULL,
    building_code varchar(30) NOT NULL,
    building_type varchar(30) NOT NULL DEFAULT 'ASRAMA',
    floors_count integer NOT NULL DEFAULT 1,
    status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_buildings PRIMARY KEY (id),
    CONSTRAINT uq_buildings_tenant_code UNIQUE (tenant_id, building_code),
    CONSTRAINT uq_buildings_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_buildings_type CHECK (building_type IN ('ASRAMA', 'KELAS', 'KANTOR')),
    CONSTRAINT chk_buildings_status CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'INACTIVE')),
    CONSTRAINT fk_buildings_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 17: rooms
-- Master dormitory room entity located within buildings
CREATE TABLE rooms (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    building_id uuid NOT NULL,
    name varchar(100) NOT NULL,
    room_code varchar(30) NOT NULL,
    floor_number integer NOT NULL DEFAULT 1,
    gender_type varchar(1) NOT NULL DEFAULT 'L',
    capacity integer NOT NULL DEFAULT 10,
    status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_rooms PRIMARY KEY (id),
    CONSTRAINT uq_rooms_tenant_code UNIQUE (tenant_id, room_code),
    CONSTRAINT uq_rooms_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_rooms_gender CHECK (gender_type IN ('L', 'P')),
    CONSTRAINT chk_rooms_status CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'INACTIVE')),
    CONSTRAINT fk_rooms_building FOREIGN KEY (building_id, tenant_id)
        REFERENCES buildings (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_rooms_building ON rooms (building_id);


-- Table 18: student_room_assignments
-- History and active dormitory room placements for students (DEC-04)
CREATE TABLE student_room_assignments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    room_id uuid NOT NULL,
    academic_period_id uuid NULL,
    assigned_from date NOT NULL,
    assigned_to date NULL,
    is_current boolean NOT NULL DEFAULT true,
    reason text NULL,
    assigned_by uuid NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_student_room_assignments PRIMARY KEY (id),
    CONSTRAINT fk_room_assign_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_room_assign_room FOREIGN KEY (room_id, tenant_id)
        REFERENCES rooms (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_room_assign_period FOREIGN KEY (academic_period_id, tenant_id)
        REFERENCES academic_periods (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_room_assign_by FOREIGN KEY (assigned_by, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_student_room_assignments_student ON student_room_assignments (student_id, is_current);
CREATE INDEX idx_student_room_assignments_room ON student_room_assignments (room_id, is_current);


-- Table 19: student_mutations
-- Vital mutation and status transition history of students
CREATE TABLE student_mutations (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    mutation_number varchar(50) NOT NULL,
    mutation_date date NOT NULL,
    mutation_type varchar(30) NOT NULL,
    from_state varchar(50) NOT NULL,
    to_state varchar(50) NOT NULL,
    reason text NOT NULL,
    authorized_by uuid NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_student_mutations PRIMARY KEY (id),
    CONSTRAINT chk_student_mutations_type CHECK (mutation_type IN ('LULUS', 'BERHENTI', 'PINDAH_ASRAMA', 'DROPOUT')),
    CONSTRAINT fk_student_mutations_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_mutations_auth_by FOREIGN KEY (authorized_by, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 20: admission_waves
-- New student registration intake waves (PSB)
CREATE TABLE admission_waves (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    name varchar(100) NOT NULL,
    wave_code varchar(30) NOT NULL,
    category varchar(50) NOT NULL DEFAULT 'REGULER',
    start_date date NOT NULL,
    end_date date NOT NULL,
    quota_target integer NOT NULL DEFAULT 0,
    status varchar(20) NOT NULL DEFAULT 'OPEN',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_admission_waves PRIMARY KEY (id),
    CONSTRAINT uq_admission_waves_tenant_code UNIQUE (tenant_id, wave_code),
    CONSTRAINT uq_admission_waves_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_admission_waves_status CHECK (status IN ('DRAFT', 'OPEN', 'CLOSED')),
    CONSTRAINT fk_admission_waves_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 21: admission_applicants
-- Prospective student applicants with optional lineage link to enrolled students (ADR-003)
CREATE TABLE admission_applicants (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    wave_id uuid NOT NULL,
    registration_number varchar(50) NOT NULL,
    enrolled_student_id uuid NULL,
    full_name varchar(150) NOT NULL,
    gender varchar(1) NOT NULL,
    nisn varchar(20) NULL,
    nik varchar(20) NULL,
    pob varchar(100) NULL,
    dob date NULL,
    address text NULL,
    previous_school varchar(150) NULL,
    father_name varchar(150) NULL,
    mother_name varchar(150) NULL,
    contact_phone varchar(30) NOT NULL,
    test_score_quran numeric(5,2) NULL,
    test_score_academic numeric(5,2) NULL,
    verification_status varchar(20) NOT NULL DEFAULT 'PENDING',
    pass_status varchar(20) NOT NULL DEFAULT 'WAITING',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_admission_applicants PRIMARY KEY (id),
    CONSTRAINT uq_admission_applicants_tenant_reg UNIQUE (tenant_id, registration_number),
    CONSTRAINT uq_admission_applicants_enrolled UNIQUE (enrolled_student_id),
    CONSTRAINT chk_admission_applicants_gender CHECK (gender IN ('L', 'P')),
    CONSTRAINT chk_admission_applicants_vstatus CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    CONSTRAINT chk_admission_applicants_pstatus CHECK (pass_status IN ('WAITING', 'PASSED', 'FAILED')),
    CONSTRAINT fk_admission_applicants_wave FOREIGN KEY (wave_id, tenant_id)
        REFERENCES admission_waves (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_admission_applicants_student FOREIGN KEY (enrolled_student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_admission_applicants_wave_status ON admission_applicants (wave_id, verification_status);


-- Table 22: alumni_profiles
-- 1:1 Lifecycle extension for graduated students (ADR-007)
CREATE TABLE alumni_profiles (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    graduation_year integer NOT NULL,
    batch_name varchar(100) NULL,
    activity_status varchar(50) NULL,
    campus_or_workplace varchar(150) NULL,
    current_address text NULL,
    phone_wa varchar(30) NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_alumni_profiles PRIMARY KEY (id),
    CONSTRAINT uq_alumni_profiles_student UNIQUE (student_id),
    CONSTRAINT uq_alumni_profiles_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_alumni_profiles_activity CHECK (activity_status IS NULL OR activity_status IN ('KULIAH', 'KERJA', 'PENGABDIAN', 'WIRAUSAHA')),
    CONSTRAINT fk_alumni_profiles_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 23: alumni_legalizations
-- Formal document legalization requests submitted by alumni
CREATE TABLE alumni_legalizations (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    alumni_profile_id uuid NOT NULL,
    request_number varchar(50) NOT NULL,
    document_name varchar(150) NOT NULL,
    sheet_count integer NOT NULL DEFAULT 1,
    request_date date NOT NULL,
    completion_date date NULL,
    status varchar(20) NOT NULL DEFAULT 'SUBMITTED',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_alumni_legalizations PRIMARY KEY (id),
    CONSTRAINT chk_alumni_legalizations_status CHECK (status IN ('SUBMITTED', 'IN_PROGRESS', 'READY', 'TAKEN')),
    CONSTRAINT fk_alumni_legalizations_profile FOREIGN KEY (alumni_profile_id, tenant_id)
        REFERENCES alumni_profiles (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- ============================================================================
-- DOMAIN 4: KEPEGAWAIAN, KEDISIPLINAN, KESEHATAN & KEGIATAN (Tables 24 - 33)
-- ============================================================================

-- Table 24: employees
-- Master employee, asatidz, and staff entity (placed before dependent disciplinary/medical records)
CREATE TABLE employees (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    nip varchar(30) NULL,
    nik varchar(20) NULL,
    full_name varchar(150) NOT NULL,
    front_title varchar(50) NULL,
    back_title varchar(50) NULL,
    gender varchar(1) NOT NULL,
    employment_status varchar(30) NOT NULL DEFAULT 'TETAP',
    primary_position varchar(100) NOT NULL,
    primary_unit varchar(100) NOT NULL,
    last_education varchar(50) NULL,
    phone_wa varchar(30) NULL,
    email varchar(150) NULL,
    address text NULL,
    joined_date date NULL,
    avatar_media_ref text NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_employees PRIMARY KEY (id),
    CONSTRAINT uq_employees_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_employees_gender CHECK (gender IN ('L', 'P')),
    CONSTRAINT chk_employees_status CHECK (employment_status IN ('TETAP', 'KONTRAK', 'HONORER', 'PENGABDIAN')),
    CONSTRAINT fk_employees_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE UNIQUE INDEX uq_employees_tenant_nip ON employees (tenant_id, nip) WHERE nip IS NOT NULL;

CREATE TRIGGER trg_employees_updated_at
    BEFORE UPDATE ON employees
    FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();


-- Table 25: employee_user_links
-- 0..1:1 link connecting staff to application login account (DEC-11)
CREATE TABLE employee_user_links (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    employee_id uuid NOT NULL,
    user_account_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_employee_user_links PRIMARY KEY (id),
    CONSTRAINT uq_employee_user_links_employee UNIQUE (employee_id),
    CONSTRAINT uq_employee_user_links_user UNIQUE (user_account_id),
    CONSTRAINT fk_employee_user_links_employee FOREIGN KEY (employee_id, tenant_id)
        REFERENCES employees (id, tenant_id) MATCH SIMPLE ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT fk_employee_user_links_user FOREIGN KEY (user_account_id, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE CASCADE ON UPDATE NO ACTION
);


-- Table 26: regulations
-- Disciplinary articles and code of conduct
CREATE TABLE regulations (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    article_code varchar(30) NOT NULL,
    description text NOT NULL,
    category varchar(50) NOT NULL DEFAULT 'RINGAN',
    default_points integer NOT NULL DEFAULT 5,
    default_sanction text NULL,
    status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_regulations PRIMARY KEY (id),
    CONSTRAINT uq_regulations_tenant_code UNIQUE (tenant_id, article_code),
    CONSTRAINT uq_regulations_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_regulations_category CHECK (category IN ('RINGAN', 'SEDANG', 'BERAT')),
    CONSTRAINT chk_regulations_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT fk_regulations_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 27: sanction_thresholds
-- Progressive disciplinary thresholds triggering formal sanction warnings (SP)
CREATE TABLE sanction_thresholds (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    threshold_level varchar(30) NOT NULL,
    min_points integer NOT NULL,
    max_points integer NOT NULL,
    default_action text NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_sanction_thresholds PRIMARY KEY (id),
    CONSTRAINT uq_sanction_thresholds_tenant_level UNIQUE (tenant_id, threshold_level),
    CONSTRAINT uq_sanction_thresholds_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_sanction_thresholds_level CHECK (threshold_level IN ('SP_1', 'SP_2', 'SP_3', 'DROPOUT')),
    CONSTRAINT chk_sanction_thresholds_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT fk_sanction_thresholds_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 28: student_violations
-- Formal infraction ledger recording disciplinary violations committed by students
CREATE TABLE student_violations (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    regulation_id uuid NOT NULL,
    evaluated_threshold_id uuid NULL,
    violation_number varchar(50) NOT NULL,
    incident_date date NOT NULL,
    points_awarded integer NOT NULL,
    sanction_notes text NULL,
    sanction_status varchar(20) NOT NULL DEFAULT 'PENDING',
    reported_by uuid NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_student_violations PRIMARY KEY (id),
    CONSTRAINT chk_student_violations_status CHECK (sanction_status IN ('PENDING', 'IN_PROGRESS', 'RESOLVED')),
    CONSTRAINT fk_student_violations_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_violations_regulation FOREIGN KEY (regulation_id, tenant_id)
        REFERENCES regulations (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_violations_threshold FOREIGN KEY (evaluated_threshold_id, tenant_id)
        REFERENCES sanction_thresholds (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_violations_reporter FOREIGN KEY (reported_by, tenant_id)
        REFERENCES employees (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_student_violations_student_date ON student_violations (student_id, incident_date DESC);


-- Table 29: student_permissions
-- Gatekeeper records for student leave, medical visits, and travel permissions
CREATE TABLE student_permissions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    permission_number varchar(50) NOT NULL,
    reason_category varchar(50) NOT NULL,
    departure_planned timestamptz NOT NULL,
    arrival_planned timestamptz NOT NULL,
    departure_actual timestamptz NULL,
    arrival_actual timestamptz NULL,
    approval_status varchar(20) NOT NULL DEFAULT 'PENDING',
    travel_status varchar(20) NOT NULL DEFAULT 'IN_DORM',
    approved_by uuid NULL,
    notes text NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_student_permissions PRIMARY KEY (id),
    CONSTRAINT chk_student_permissions_reason CHECK (reason_category IN ('PULANG_RUMAH', 'DOKTER', 'HAJATAN', 'LOMBA')),
    CONSTRAINT chk_student_permissions_app_status CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED')),
    CONSTRAINT chk_student_permissions_travel_status CHECK (travel_status IN ('IN_DORM', 'OUT_OF_DORM', 'LATE_RETURN')),
    CONSTRAINT fk_student_permissions_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_permissions_approver FOREIGN KEY (approved_by, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_student_permissions_student_travel ON student_permissions (student_id, travel_status);
CREATE INDEX idx_student_permissions_tenant_travel ON student_permissions (tenant_id, travel_status);


-- Table 30: student_health_records
-- Confidential health clinic checkup and treatment records (Poskestren)
CREATE TABLE student_health_records (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    record_number varchar(50) NOT NULL,
    checkup_date date NOT NULL,
    complaint text NOT NULL,
    diagnosis text NULL,
    treatment text NULL,
    prescription text NULL,
    medical_officer_employee_id uuid NULL,
    external_medical_officer_name varchar(150) NULL,
    patient_status varchar(20) NOT NULL DEFAULT 'RAWAT_JALAN',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_student_health_records PRIMARY KEY (id),
    CONSTRAINT chk_student_health_records_status CHECK (patient_status IN ('RAWAT_JALAN', 'ISOLASI_ASRAMA', 'RUJUK_RS')),
    CONSTRAINT fk_student_health_records_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_health_records_medic FOREIGN KEY (medical_officer_employee_id, tenant_id)
        REFERENCES employees (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_student_health_records_student_date ON student_health_records (student_id, checkup_date DESC);


-- Table 31: activity_schedules
-- Operational daily, weekly, and incidental activity agenda schedules
CREATE TABLE activity_schedules (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    name varchar(150) NOT NULL,
    schedule_code varchar(30) NOT NULL,
    category varchar(50) NOT NULL DEFAULT 'AKADEMIK',
    day_of_week integer NULL,
    specific_date date NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    location varchar(100) NULL,
    pic_employee_id uuid NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_activity_schedules PRIMARY KEY (id),
    CONSTRAINT uq_activity_schedules_tenant_code UNIQUE (tenant_id, schedule_code),
    CONSTRAINT uq_activity_schedules_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_activity_schedules_category CHECK (category IN ('IBADAH', 'AKADEMIK', 'ASRAMA')),
    CONSTRAINT fk_activity_schedules_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_activity_schedules_pic FOREIGN KEY (pic_employee_id, tenant_id)
        REFERENCES employees (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 32: attendance_policies
-- Policy rules and scanning time thresholds for routine attendance sessions
CREATE TABLE attendance_policies (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    policy_name varchar(100) NOT NULL,
    policy_code varchar(30) NOT NULL,
    category varchar(50) NOT NULL DEFAULT 'IBADAH',
    start_time time NOT NULL,
    late_threshold time NOT NULL,
    end_time time NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_attendance_policies PRIMARY KEY (id),
    CONSTRAINT uq_attendance_policies_tenant_code UNIQUE (tenant_id, policy_code),
    CONSTRAINT uq_attendance_policies_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_attendance_policies_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT fk_attendance_policies_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 33: student_attendances
-- High-frequency roll-call and barcode/QR attendance logs
CREATE TABLE student_attendances (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    policy_id uuid NOT NULL,
    schedule_id uuid NULL,
    attendance_date date NOT NULL,
    attendance_time time NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'HADIR',
    notes text NULL,
    scanned_by uuid NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_student_attendances PRIMARY KEY (id),
    CONSTRAINT chk_student_attendances_status CHECK (status IN ('HADIR', 'TERLAMBAT', 'IZIN', 'SAKIT', 'GHAIB')),
    CONSTRAINT fk_student_attendances_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_attendances_policy FOREIGN KEY (policy_id, tenant_id)
        REFERENCES attendance_policies (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_attendances_schedule FOREIGN KEY (schedule_id, tenant_id)
        REFERENCES activity_schedules (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_student_attendances_scanner FOREIGN KEY (scanned_by, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_student_attendances_tenant_date_policy ON student_attendances (tenant_id, attendance_date, policy_id);
CREATE INDEX idx_student_attendances_student_date ON student_attendances (student_id, attendance_date DESC);


-- ============================================================================
-- DOMAIN 5: AKADEMIK CORE & TAHFIDZ (Tables 34 - 38)
-- ============================================================================

-- Table 34: tahfidz_session_configs
-- Configuration of Quran recitation/memorization timing sessions
CREATE TABLE tahfidz_session_configs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    name varchar(100) NOT NULL,
    session_code varchar(30) NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_tahfidz_session_configs PRIMARY KEY (id),
    CONSTRAINT uq_tahfidz_session_configs_tenant_code UNIQUE (tenant_id, session_code),
    CONSTRAINT uq_tahfidz_session_configs_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT fk_tahfidz_session_configs_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 35: tahfidz_halaqahs
-- Study circles and learning cohorts for Quran memorization (ADR-008)
CREATE TABLE tahfidz_halaqahs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    name varchar(100) NOT NULL,
    halaqah_code varchar(30) NOT NULL,
    muhafiz_employee_id uuid NOT NULL,
    gender_type varchar(1) NOT NULL DEFAULT 'L',
    target_program varchar(100) NULL,
    status varchar(20) NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_tahfidz_halaqahs PRIMARY KEY (id),
    CONSTRAINT uq_tahfidz_halaqahs_tenant_code UNIQUE (tenant_id, halaqah_code),
    CONSTRAINT uq_tahfidz_halaqahs_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_tahfidz_halaqahs_gender CHECK (gender_type IN ('L', 'P')),
    CONSTRAINT chk_tahfidz_halaqahs_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT fk_tahfidz_halaqahs_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tahfidz_halaqahs_muhafiz FOREIGN KEY (muhafiz_employee_id, tenant_id)
        REFERENCES employees (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 36: tahfidz_halaqah_members
-- Normalized M:N membership linking students into halaqah groups (ADR-004)
CREATE TABLE tahfidz_halaqah_members (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    halaqah_id uuid NOT NULL,
    student_id uuid NOT NULL,
    joined_date date NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_tahfidz_halaqah_members PRIMARY KEY (id),
    CONSTRAINT uq_tahfidz_halaqah_members_halaqah_student UNIQUE (halaqah_id, student_id),
    CONSTRAINT fk_tahfidz_halaqah_members_halaqah FOREIGN KEY (halaqah_id, tenant_id)
        REFERENCES tahfidz_halaqahs (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tahfidz_halaqah_members_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_tahfidz_halaqah_members_student_active ON tahfidz_halaqah_members (student_id, is_active);


-- Table 37: tahfidz_targets
-- Periodic semester Quran memorization milestones assigned to individual students
CREATE TABLE tahfidz_targets (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    academic_period_id uuid NOT NULL,
    target_juz integer NOT NULL,
    target_surah varchar(100) NULL,
    deadline_date date NOT NULL,
    is_achieved boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_tahfidz_targets PRIMARY KEY (id),
    CONSTRAINT uq_tahfidz_targets_student_period UNIQUE (student_id, academic_period_id),
    CONSTRAINT fk_tahfidz_targets_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tahfidz_targets_period FOREIGN KEY (academic_period_id, tenant_id)
        REFERENCES academic_periods (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 38: tahfidz_recordings
-- Daily mutabaah setoran transactions recording Quranic memorization progress
CREATE TABLE tahfidz_recordings (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    session_config_id uuid NOT NULL,
    halaqah_id uuid NULL,
    muhafiz_employee_id uuid NOT NULL,
    recording_date date NOT NULL,
    recording_type varchar(30) NOT NULL DEFAULT 'ZIYADAH',
    juz integer NOT NULL,
    surah_name varchar(100) NOT NULL,
    verse_start integer NOT NULL,
    verse_end integer NOT NULL,
    page_number integer NULL,
    fluency_status varchar(20) NOT NULL DEFAULT 'LANCAR',
    tajweed_score numeric(4,1) NULL,
    notes text NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_tahfidz_recordings PRIMARY KEY (id),
    CONSTRAINT chk_tahfidz_recordings_type CHECK (recording_type IN ('ZIYADAH', 'MUROJAAH', 'UJIAN')),
    CONSTRAINT chk_tahfidz_recordings_fluency CHECK (fluency_status IN ('LANCAR', 'CUKUP', 'KURANG_LANCAR', 'ULANG')),
    CONSTRAINT fk_tahfidz_recordings_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tahfidz_recordings_session FOREIGN KEY (session_config_id, tenant_id)
        REFERENCES tahfidz_session_configs (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tahfidz_recordings_halaqah FOREIGN KEY (halaqah_id, tenant_id)
        REFERENCES tahfidz_halaqahs (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_tahfidz_recordings_muhafiz FOREIGN KEY (muhafiz_employee_id, tenant_id)
        REFERENCES employees (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_tahfidz_recordings_student_date ON tahfidz_recordings (student_id, recording_date DESC);
CREATE INDEX idx_tahfidz_recordings_halaqah_date ON tahfidz_recordings (halaqah_id, recording_date DESC);


-- ============================================================================
-- DOMAIN 6: FINANCE CORE (INITIAL SCOPE ONLY) (Tables 39 - 41)
-- ============================================================================

-- Table 39: billing_invoices
-- Student tuition and operational payment invoices (ADR-006)
CREATE TABLE billing_invoices (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    student_id uuid NOT NULL,
    academic_period_id uuid NULL,
    invoice_number varchar(50) NOT NULL,
    title varchar(150) NOT NULL,
    billing_period varchar(20) NOT NULL,
    amount_billed numeric(14,2) NOT NULL,
    amount_paid numeric(14,2) NOT NULL DEFAULT 0.00,
    due_date date NOT NULL,
    payment_status varchar(20) NOT NULL DEFAULT 'UNPAID',
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_billing_invoices PRIMARY KEY (id),
    CONSTRAINT uq_billing_invoices_tenant_number UNIQUE (tenant_id, invoice_number),
    CONSTRAINT uq_billing_invoices_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_billing_invoices_status CHECK (payment_status IN ('UNPAID', 'PARTIAL', 'PAID', 'CANCELLED')),
    CONSTRAINT fk_billing_invoices_student FOREIGN KEY (student_id, tenant_id)
        REFERENCES students (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_billing_invoices_period FOREIGN KEY (academic_period_id, tenant_id)
        REFERENCES academic_periods (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_billing_invoices_student_status ON billing_invoices (student_id, payment_status);
CREATE INDEX idx_billing_invoices_tenant_period_status ON billing_invoices (tenant_id, billing_period, payment_status);

CREATE TRIGGER trg_billing_invoices_updated_at
    BEFORE UPDATE ON billing_invoices
    FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();


-- Table 40: billing_payments
-- Payment receipts recording full or partial settlement against billing invoices
CREATE TABLE billing_payments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    invoice_id uuid NOT NULL,
    receipt_number varchar(50) NOT NULL,
    payment_date date NOT NULL,
    amount numeric(14,2) NOT NULL,
    payment_method varchar(30) NOT NULL DEFAULT 'TUNAI',
    cashier_user_id uuid NULL,
    notes text NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_billing_payments PRIMARY KEY (id),
    CONSTRAINT uq_billing_payments_tenant_receipt UNIQUE (tenant_id, receipt_number),
    CONSTRAINT uq_billing_payments_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_billing_payments_method CHECK (payment_method IN ('TUNAI', 'TRANSFER_BANK', 'QRIS')),
    CONSTRAINT fk_billing_payments_invoice FOREIGN KEY (invoice_id, tenant_id)
        REFERENCES billing_invoices (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_billing_payments_cashier FOREIGN KEY (cashier_user_id, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_billing_payments_invoice ON billing_payments (invoice_id);


-- Table 41: cash_transactions
-- General operational cash journal book (Buku Kas Umum) with optional link to payment receipt (ADR-006, DEC-08)
CREATE TABLE cash_transactions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    transaction_number varchar(50) NOT NULL,
    related_payment_id uuid NULL,
    transaction_date date NOT NULL,
    transaction_type varchar(20) NOT NULL,
    category varchar(100) NOT NULL,
    amount numeric(14,2) NOT NULL,
    payment_method varchar(30) NOT NULL DEFAULT 'TUNAI',
    description text NOT NULL,
    recorded_by uuid NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_cash_transactions PRIMARY KEY (id),
    CONSTRAINT uq_cash_transactions_tenant_number UNIQUE (tenant_id, transaction_number),
    CONSTRAINT chk_cash_transactions_type CHECK (transaction_type IN ('INCOME', 'EXPENSE')),
    CONSTRAINT chk_cash_transactions_method CHECK (payment_method IN ('TUNAI', 'REKENING_BANK')),
    CONSTRAINT fk_cash_transactions_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_cash_transactions_payment FOREIGN KEY (related_payment_id, tenant_id)
        REFERENCES billing_payments (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_cash_transactions_recorder FOREIGN KEY (recorded_by, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_cash_transactions_tenant_date ON cash_transactions (tenant_id, transaction_date DESC);


-- ============================================================================
-- DOMAIN 7: COMMUNICATION (Tables 42 - 44)
-- ============================================================================

-- Table 42: announcements
-- Official broadcast notices and institutional announcements
CREATE TABLE announcements (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    announcement_code varchar(50) NOT NULL,
    title varchar(200) NOT NULL,
    content text NOT NULL,
    target_audience varchar(30) NOT NULL DEFAULT 'ALL',
    is_published boolean NOT NULL DEFAULT false,
    published_at timestamptz NULL,
    author_user_id uuid NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_announcements PRIMARY KEY (id),
    CONSTRAINT chk_announcements_audience CHECK (target_audience IN ('ALL', 'WALI', 'SANTRI', 'PEGAWAI')),
    CONSTRAINT fk_announcements_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_announcements_author FOREIGN KEY (author_user_id, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);


-- Table 43: notification_templates
-- Hybrid template formats: tenant_id IS NULL = Platform System; tenant_id NOT NULL = Custom Tenant
CREATE TABLE notification_templates (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NULL,
    template_code varchar(50) NOT NULL,
    channel varchar(20) NOT NULL DEFAULT 'WHATSAPP',
    title varchar(150) NOT NULL,
    body_template text NOT NULL,
    variables_schema jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_notification_templates PRIMARY KEY (id),
    CONSTRAINT uq_notification_templates_id_tenant UNIQUE (id, tenant_id),
    CONSTRAINT chk_notification_templates_channel CHECK (channel IN ('WHATSAPP', 'EMAIL', 'PUSH')),
    CONSTRAINT fk_notification_templates_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE UNIQUE INDEX uq_notification_templates_code_global ON notification_templates (template_code) WHERE tenant_id IS NULL;
CREATE UNIQUE INDEX uq_notification_templates_tenant_code ON notification_templates (tenant_id, template_code) WHERE tenant_id IS NOT NULL;


-- Table 44: notification_messages
-- Transmitted message delivery queue and outbound broadcast log
-- Implements Canonical Option E (C03 Hybrid Notification Template Integrity):
--   1. Single-column FK ensures template exists physically when template_id IS NOT NULL.
--   2. Composite FK MATCH SIMPLE ensures tenant scope consistency when template_tenant_id NOT NULL.
--   3. CHECK ensures message cannot reference another tenant's template scope.
--   4. CHECK ensures template_tenant_id cannot be set without template_id (ad-hoc messages are both NULL).
--   5. Global template scope verification (when template_id NOT NULL and template_tenant_id IS NULL)
--      is strictly enforced by the Controlled Application Boundary.
CREATE TABLE notification_messages (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    template_id uuid NULL,
    template_tenant_id uuid NULL,
    channel varchar(20) NOT NULL DEFAULT 'WHATSAPP',
    recipient_address varchar(150) NOT NULL,
    message_payload text NOT NULL,
    delivery_status varchar(20) NOT NULL DEFAULT 'PENDING',
    error_message text NULL,
    sent_at timestamptz NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_notification_messages PRIMARY KEY (id),
    CONSTRAINT chk_notification_messages_channel CHECK (channel IN ('WHATSAPP', 'EMAIL', 'PUSH')),
    CONSTRAINT chk_notification_messages_status CHECK (delivery_status IN ('PENDING', 'SENT', 'DELIVERED', 'FAILED')),
    CONSTRAINT chk_notification_messages_scope CHECK (template_tenant_id IS NULL OR template_tenant_id = tenant_id),
    CONSTRAINT chk_notification_messages_consistency CHECK ((template_id IS NULL AND template_tenant_id IS NULL) OR template_id IS NOT NULL),
    CONSTRAINT fk_notification_messages_tenant FOREIGN KEY (tenant_id)
        REFERENCES tenants (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_notification_messages_tpl_exist FOREIGN KEY (template_id)
        REFERENCES notification_templates (id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    CONSTRAINT fk_notification_messages_tpl_scope FOREIGN KEY (template_id, template_tenant_id)
        REFERENCES notification_templates (id, tenant_id) MATCH SIMPLE ON DELETE RESTRICT ON UPDATE NO ACTION
);

CREATE INDEX idx_notification_messages_tenant_status_created ON notification_messages (tenant_id, delivery_status, created_at);


-- Table 45: guardian_user_links
-- Normalized junction linking guardian domain entity to user authentication account
-- Pattern: Mirrors employee_user_links (DEC-11 extension for guardian persona per CR-001)
CREATE TABLE guardian_user_links (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    tenant_id uuid NOT NULL,
    guardian_id uuid NOT NULL,
    user_account_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_guardian_user_links PRIMARY KEY (id),
    CONSTRAINT uq_guardian_user_links_guardian UNIQUE (guardian_id),
    CONSTRAINT uq_guardian_user_links_user UNIQUE (user_account_id),
    CONSTRAINT fk_guardian_user_links_guardian FOREIGN KEY (guardian_id, tenant_id)
        REFERENCES guardians (id, tenant_id) MATCH SIMPLE
        ON DELETE CASCADE ON UPDATE NO ACTION,
    CONSTRAINT fk_guardian_user_links_user FOREIGN KEY (user_account_id, tenant_id)
        REFERENCES user_accounts (id, tenant_id) MATCH SIMPLE
        ON DELETE CASCADE ON UPDATE NO ACTION
);

CREATE INDEX idx_guardian_user_links_user ON guardian_user_links (user_account_id);

-- ============================================================================
-- END OF PRODUCTION DDL v1.1 (45 CANONICAL PRODUCTION TABLES)
-- ============================================================================
