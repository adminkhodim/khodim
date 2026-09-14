-- =============================================================================
-- KHODIM.id — TAHAP 4: AUTH & TENANT CONTEXT BRIDGE MIGRATION
-- File: 20260914000000_khodim_auth_bridge.sql
-- Reference: KHODIM_SUPABASE_IMPLEMENTATION_DESIGN_v1.1.md (CR-001 SUCCESSOR)
-- Description:
--   1. Penyelarasan Supabase Auth (auth.users) ke user_identities & user_accounts.
--   2. Penyempurnaan public.current_tenant_id() untuk mendukung sesi terautentikasi
--      penuh (auth.uid()) sekaligus fallback transisi hybrid via header x-khodim-tenant-id.
--   3. Penambahan kebijakan baca terisolasi (Tenant-Scoped SELECT) untuk peran anon
--      selama fase transisi pembacaan data cepat (Tahap 3 & 4).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. PENYEMPURNAAN FUNGSI current_tenant_id()
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_tenant_id()
RETURNS uuid AS $$
DECLARE
    v_tenant_header text;
    v_tenant_uuid uuid;
    v_auth_uid uuid;
BEGIN
    -- 1. Baca header request PostgREST x-khodim-tenant-id
    v_tenant_header := current_setting('request.headers', true)::json->>'x-khodim-tenant-id';
    
    IF v_tenant_header IS NULL OR v_tenant_header = '' THEN
        -- Fallback: baca dari context setting app.current_tenant_id
        v_tenant_header := current_setting('app.current_tenant_id', true);
    END IF;
    
    IF v_tenant_header IS NULL OR v_tenant_header = '' THEN
        RETURN NULL; -- Fail-closed: tanpa header tenant, akses ditolak
    END IF;
    
    BEGIN
        v_tenant_uuid := v_tenant_header::uuid;
    EXCEPTION WHEN OTHERS THEN
        RETURN NULL; -- Format UUID tidak valid, fail-closed
    END;

    -- 2. Dapatkan ID pengguna aktif dari Supabase Auth
    v_auth_uid := auth.uid();

    IF v_auth_uid IS NOT NULL THEN
        -- Mode Terautentikasi Penuh (Strict Enterprise RBAC):
        -- Pengguna wajib memiliki keanggotaan aktif pada tenant target
        IF EXISTS (
            SELECT 1 FROM public.tenant_memberships tm
            JOIN public.user_accounts ua ON ua.id = tm.user_id
            WHERE tm.tenant_id = v_tenant_uuid
              AND ua.identity_id = v_auth_uid
              AND tm.membership_status = 'ACTIVE'
        ) THEN
            RETURN v_tenant_uuid;
        END IF;

        -- Jika Superadmin global (role superadmin di platform)
        IF EXISTS (
            SELECT 1 FROM public.tenant_memberships tm
            JOIN public.user_accounts ua ON ua.id = tm.user_id
            JOIN public.roles r ON r.id = tm.assigned_role_id
            WHERE ua.identity_id = v_auth_uid
              AND r.code IN ('SUPERADMIN', 'PLATFORM_ADMIN')
              AND tm.membership_status = 'ACTIVE'
        ) THEN
            RETURN v_tenant_uuid;
        END IF;

        RETURN NULL; -- Penolakan lintas tenant (Cross-tenant denial)
    ELSE
        -- Mode Transisi Hybrid (Client Anon dengan Tenant Header Tervalidasi):
        -- Pastikan tenant aktif terdaftar di tabel tenants
        IF EXISTS (
            SELECT 1 FROM public.tenants
            WHERE id = v_tenant_uuid
              AND status = 'ACTIVE'
        ) THEN
            RETURN v_tenant_uuid;
        END IF;

        RETURN NULL;
    END IF;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- -----------------------------------------------------------------------------
-- 2. TRIGGER OTOMATIS: SYNCHRONIZE SUPABASE AUTH -> USER_IDENTITIES
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger AS $$
DECLARE
    v_identity_id uuid;
    v_account_id uuid;
    v_tenant_id uuid;
    v_tenant_header text;
BEGIN
    v_identity_id := NEW.id;

    -- Catat identitas pengguna baru di public.user_identities
    INSERT INTO public.user_identities (id, email, phone, is_active, created_at, updated_at)
    VALUES (
        v_identity_id,
        NEW.email,
        NEW.phone,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        phone = EXCLUDED.phone,
        updated_at = CURRENT_TIMESTAMP;

    -- Cari tenant context dari user metadata jika disertakan saat signUp/signIn
    IF NEW.raw_user_meta_data->>'tenant_id' IS NOT NULL THEN
        BEGIN
            v_tenant_id := (NEW.raw_user_meta_data->>'tenant_id')::uuid;
        EXCEPTION WHEN OTHERS THEN
            v_tenant_id := NULL;
        END;
    END IF;

    -- Jika tenant ditemukan dan user_account belum ada, buat akun tenant default
    IF v_tenant_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.tenants WHERE id = v_tenant_id) THEN
        v_account_id := gen_random_uuid();
        
        INSERT INTO public.user_accounts (
            id, tenant_id, identity_id, username, full_name, email, status, created_at, updated_at
        )
        VALUES (
            v_account_id,
            v_tenant_id,
            v_identity_id,
            COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
            COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
            NEW.email,
            'ACTIVE',
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
        )
        ON CONFLICT (tenant_id, identity_id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- Pasang trigger pada tabel auth.users jika extension auth aktif
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'auth' AND table_name = 'users'
    ) THEN
        DROP TRIGGER IF EXISTS tr_on_auth_user_created ON auth.users;
        CREATE TRIGGER tr_on_auth_user_created
            AFTER INSERT OR UPDATE ON auth.users
            FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
    END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 3. TRANSITION RLS POLICIES (READ-ONLY AKSES CEPAT DENGAN HEADER TENANT)
-- -----------------------------------------------------------------------------
-- Membuka akses SELECT bagi role anon terbatas HANYA pada data santri, absensi,
-- dan tahfidz dalam cakupan tenant_id yang sah dari header x-khodim-tenant-id.

-- A. students (Read-Only)
DROP POLICY IF EXISTS p_students_select_transition ON public.students;
CREATE POLICY p_students_select_transition ON public.students
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

-- B. student_attendances (Read-Only)
DROP POLICY IF EXISTS p_student_attendances_select_transition ON public.student_attendances;
CREATE POLICY p_student_attendances_select_transition ON public.student_attendances
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

-- C. tahfidz_recordings (Read-Only)
DROP POLICY IF EXISTS p_tahfidz_recordings_select_transition ON public.tahfidz_recordings;
CREATE POLICY p_tahfidz_recordings_select_transition ON public.tahfidz_recordings
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

-- D. tahfidz_halaqahs (Read-Only)
DROP POLICY IF EXISTS p_tahfidz_halaqahs_select_transition ON public.tahfidz_halaqahs;
CREATE POLICY p_tahfidz_halaqahs_select_transition ON public.tahfidz_halaqahs
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

-- E. rooms & buildings (Read-Only pendukung Sarpras)
DROP POLICY IF EXISTS p_rooms_select_transition ON public.rooms;
CREATE POLICY p_rooms_select_transition ON public.rooms
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_buildings_select_transition ON public.buildings;
CREATE POLICY p_buildings_select_transition ON public.buildings
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

-- F. employees, roles & user_accounts (Read-Only pendukung Kepegawaian & Otorisasi)
DROP POLICY IF EXISTS p_employees_select_transition ON public.employees;
CREATE POLICY p_employees_select_transition ON public.employees
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_roles_select_transition ON public.roles;
CREATE POLICY p_roles_select_transition ON public.roles
    FOR SELECT TO anon
    USING (tenant_id IS NULL OR tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_user_accounts_select_transition ON public.user_accounts;
CREATE POLICY p_user_accounts_select_transition ON public.user_accounts
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

-- =============================================================================
-- SELESAI: 20260914000000_khodim_auth_bridge.sql
-- =============================================================================

