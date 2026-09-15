-- =============================================================================
-- KHODIM.id — P0 SECURITY REMEDIATION & PII SCHEMA ALIGNMENT (DRAFT)
-- File: 20260914000001_khodim_security_remediation_p0.sql
-- 
-- GOVERNANCE & SAFETY NOTICE:
-- - Authority: FOUNDER DECISION RECORD GATE 2A (FDR-G2A-04, FDR-G2A-05).
-- - Status: DRAFT FOR OFFLINE / LOCAL STAGING VALIDATION ONLY.
-- - EXECUTION RESTRICTION: DO NOT EXECUTE AGAINST SUPABASE CLOUD WITHOUT EXPLICIT MANDATE.
--
-- Remediation Items:
--   1. current_tenant_id(): Fail-closed for anonymous requests (removes unsafe ELSE branch).
--   2. Transition Policies: DROP all 9 anonymous read policies created in migration 20260914000000.
--   3. Authenticated Policies: Add missing tenant-isolated policies for employees,
--      student_attendances, and tahfidz_halaqahs.
--   4. PII Alignment: ALTER TABLE guardians ALTER COLUMN phone_wa DROP NOT NULL (FDR-G2A-04).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. HARDEN FUNCTION: current_tenant_id() (STRICT FAIL-CLOSED)
-- -----------------------------------------------------------------------------
-- Replaces the hybrid transition function with a strictly fail-closed implementation:
-- Anonymous requests (auth.uid() IS NULL) ALWAYS return NULL.
-- Authenticated requests MUST have an ACTIVE membership in the requested tenant.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_tenant_id()
RETURNS uuid AS $$
DECLARE
    v_tenant_header text;
    v_tenant_uuid uuid;
    v_auth_uid uuid;
BEGIN
    -- 1. Check authenticated user context
    v_auth_uid := auth.uid();
    IF v_auth_uid IS NULL THEN
        -- FAIL-CLOSED: Anonymous callers can NEVER resolve a tenant context
        RETURN NULL;
    END IF;

    -- 2. Read requested tenant from PostgREST header
    v_tenant_header := current_setting('request.headers', true)::json->>'x-khodim-tenant-id';
    
    IF v_tenant_header IS NULL OR v_tenant_header = '' THEN
        -- Fallback: context setting app.current_tenant_id
        v_tenant_header := current_setting('app.current_tenant_id', true);
    END IF;
    
    IF v_tenant_header IS NULL OR v_tenant_header = '' THEN
        RETURN NULL; -- Missing tenant parameter, fail-closed
    END IF;
    
    BEGIN
        v_tenant_uuid := v_tenant_header::uuid;
    EXCEPTION WHEN OTHERS THEN
        RETURN NULL; -- Malformed UUID, fail-closed
    END;

    -- 3. Strict RBAC Membership Verification
    -- User MUST hold an ACTIVE membership in the target tenant
    IF EXISTS (
        SELECT 1 FROM public.tenant_memberships tm
        JOIN public.user_accounts ua ON ua.id = tm.user_id
        WHERE tm.tenant_id = v_tenant_uuid
          AND ua.identity_id = v_auth_uid
          AND tm.membership_status = 'ACTIVE'
    ) THEN
        RETURN v_tenant_uuid;
    END IF;

    -- 4. Global Platform Administrator Bypass (Superadmin only)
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

    -- Cross-tenant boundary denial
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- -----------------------------------------------------------------------------
-- 2. REVOKE 9 ANONYMOUS TRANSITION POLICIES
-- -----------------------------------------------------------------------------
-- Closes data exfiltration vectors opened during temporary transition phase.
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS p_students_select_transition ON public.students;
DROP POLICY IF EXISTS p_student_attendances_select_transition ON public.student_attendances;
DROP POLICY IF EXISTS p_tahfidz_recordings_select_transition ON public.tahfidz_recordings;
DROP POLICY IF EXISTS p_tahfidz_halaqahs_select_transition ON public.tahfidz_halaqahs;
DROP POLICY IF EXISTS p_rooms_select_transition ON public.rooms;
DROP POLICY IF EXISTS p_buildings_select_transition ON public.buildings;
DROP POLICY IF EXISTS p_employees_select_transition ON public.employees;
DROP POLICY IF EXISTS p_roles_select_transition ON public.roles;
DROP POLICY IF EXISTS p_user_accounts_select_transition ON public.user_accounts;

-- -----------------------------------------------------------------------------
-- 3. ADD MISSING AUTHENTICATED RLS POLICIES
-- -----------------------------------------------------------------------------

-- A. employees
DROP POLICY IF EXISTS p_employees_select ON public.employees;
CREATE POLICY p_employees_select ON public.employees
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_employees_manage ON public.employees;
CREATE POLICY p_employees_manage ON public.employees
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('employee:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('employee:manage'));

-- B. student_attendances
DROP POLICY IF EXISTS p_student_attendances_select ON public.student_attendances;
CREATE POLICY p_student_attendances_select ON public.student_attendances
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_student_attendances_manage ON public.student_attendances;
CREATE POLICY p_student_attendances_manage ON public.student_attendances
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('attendance:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('attendance:manage'));

-- C. tahfidz_halaqahs
DROP POLICY IF EXISTS p_tahfidz_halaqahs_select ON public.tahfidz_halaqahs;
CREATE POLICY p_tahfidz_halaqahs_select ON public.tahfidz_halaqahs
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_tahfidz_halaqahs_manage ON public.tahfidz_halaqahs;
CREATE POLICY p_tahfidz_halaqahs_manage ON public.tahfidz_halaqahs
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('tahfidz:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('tahfidz:manage'));

-- -----------------------------------------------------------------------------
-- 4. PII CONSTRAINT ALIGNMENT (FDR-G2A-04)
-- -----------------------------------------------------------------------------
-- Relaxes NOT NULL constraint on guardians.phone_wa to support real-world data
-- where guardian phone number is not available in source sheets, preventing
-- synthetic fallback phone numbers.
-- -----------------------------------------------------------------------------
ALTER TABLE public.guardians ALTER COLUMN phone_wa DROP NOT NULL;

-- =============================================================================
-- END OF MIGRATION DRAFT: 20260914000001_khodim_security_remediation_p0.sql
-- =============================================================================
