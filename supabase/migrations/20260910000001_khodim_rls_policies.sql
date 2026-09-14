-- =============================================================================
-- KHODIM.id — ROW LEVEL SECURITY & HELPER FUNCTIONS MIGRATION
-- File: 20260910000001_khodim_rls_policies.sql
-- Reference: KHODIM_SUPABASE_IMPLEMENTATION_DESIGN_v1.1.md (CR-001 SUCCESSOR)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. SECURITY DEFINER HELPER FUNCTIONS
-- -----------------------------------------------------------------------------

-- Helper 1: Resolve current active tenant from request headers with active membership check
CREATE OR REPLACE FUNCTION public.current_tenant_id()
RETURNS uuid AS $$
DECLARE
    v_tenant_id text;
    v_tenant_uuid uuid;
BEGIN
    -- Read from PostgREST custom request headers
    v_tenant_id := current_setting('request.headers', true)::json->>'x-khodim-tenant-id';
    
    IF v_tenant_id IS NULL OR v_tenant_id = '' THEN
        -- Fallback: read from app context setting if set
        v_tenant_id := current_setting('app.current_tenant_id', true);
    END IF;
    
    IF v_tenant_id IS NULL OR v_tenant_id = '' THEN
        RETURN NULL; -- Fail-closed
    END IF;
    
    BEGIN
        v_tenant_uuid := v_tenant_id::uuid;
    EXCEPTION WHEN OTHERS THEN
        RETURN NULL; -- Prevent cast blowout, fail-closed
    END;
    
    -- Real-time validation: user MUST hold an ACTIVE membership in this tenant
    IF NOT EXISTS (
        SELECT 1 FROM public.tenant_memberships tm
        JOIN public.user_accounts ua ON ua.id = tm.user_id
        WHERE tm.tenant_id = v_tenant_uuid
          AND ua.identity_id = auth.uid()
          AND tm.membership_status = 'ACTIVE'
    ) THEN
        RETURN NULL; -- Cross-tenant denial
    END IF;

    RETURN v_tenant_uuid;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- Helper 2: Check whether authenticated user holds permission in active tenant
CREATE OR REPLACE FUNCTION public.has_permission(p_permission_code varchar)
RETURNS boolean AS $$
DECLARE
    v_tenant_id uuid;
BEGIN
    v_tenant_id := public.current_tenant_id();
    IF v_tenant_id IS NULL THEN
        RETURN false;
    END IF;

    RETURN EXISTS (
        SELECT 1 
        FROM public.tenant_memberships tm
        JOIN public.user_accounts ua ON ua.id = tm.user_id
        JOIN public.role_permissions rp ON rp.role_id = tm.assigned_role_id
        WHERE tm.tenant_id = v_tenant_id
          AND ua.identity_id = auth.uid()
          AND tm.membership_status = 'ACTIVE'
          AND rp.permission_code = p_permission_code
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- -----------------------------------------------------------------------------
-- 2. ENABLE ROW LEVEL SECURITY ON ALL 45 CANONICAL TABLES
-- -----------------------------------------------------------------------------
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_boundaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_guardians ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guardian_user_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_room_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_mutations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_waves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_applicants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni_legalizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_user_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sanction_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_health_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahfidz_session_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahfidz_halaqahs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahfidz_halaqah_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahfidz_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahfidz_recordings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_messages ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3. DECLARATIVE RLS POLICIES
-- -----------------------------------------------------------------------------

-- Global catalog: permissions
CREATE POLICY p_permissions_select ON public.permissions
    FOR SELECT TO authenticated USING (true);

-- Global & local hybrid catalog: roles
CREATE POLICY p_roles_select ON public.roles
    FOR SELECT TO authenticated
    USING (tenant_id IS NULL OR tenant_id = public.current_tenant_id());

CREATE POLICY p_roles_manage ON public.roles
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('role:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('role:manage'));

-- role_permissions
CREATE POLICY p_role_permissions_select ON public.role_permissions
    FOR SELECT TO authenticated
    USING (role_id IN (
        SELECT r.id FROM public.roles r 
        WHERE r.tenant_id IS NULL OR r.tenant_id = public.current_tenant_id()
    ));

-- user_identities
CREATE POLICY p_user_identities_select ON public.user_identities
    FOR SELECT TO authenticated USING (id = auth.uid());

-- tenant_profiles
CREATE POLICY p_tenant_profiles_select ON public.tenant_profiles
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id());

CREATE POLICY p_tenant_profiles_update ON public.tenant_profiles
    FOR UPDATE TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('tenant:profile:update'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('tenant:profile:update'));

-- user_accounts
CREATE POLICY p_user_accounts_select ON public.user_accounts
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (identity_id = auth.uid() OR public.has_permission('user:account:read')));

CREATE POLICY p_user_accounts_update ON public.user_accounts
    FOR UPDATE TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (identity_id = auth.uid() OR public.has_permission('user:account:update')))
    WITH CHECK (tenant_id = public.current_tenant_id());

-- tenant_memberships
CREATE POLICY p_tenant_memberships_select ON public.tenant_memberships
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (
        user_id IN (SELECT ua.id FROM public.user_accounts ua WHERE ua.identity_id = auth.uid())
        OR public.has_permission('tenant:membership:read')
    ));

CREATE POLICY p_tenant_memberships_manage ON public.tenant_memberships
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('tenant:membership:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('tenant:membership:manage'));

-- students (CR-001 Guardian Self-Access via guardian_user_links)
CREATE POLICY p_students_select ON public.students
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (
        public.has_permission('student:read_all')
        OR id IN (
            SELECT sg.student_id FROM public.student_guardians sg
            JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
            JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
            JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
            WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
        )
    ));

CREATE POLICY p_students_manage ON public.students
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('student:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('student:manage'));

-- guardians (CR-001 Guardian Self-Access via guardian_user_links)
CREATE POLICY p_guardians_select ON public.guardians
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (
        public.has_permission('student:guardian:read')
        OR id IN (
            SELECT gul.guardian_id FROM public.guardian_user_links gul
            JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
            WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
        )
    ));

CREATE POLICY p_guardians_manage ON public.guardians
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('student:guardian:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('student:guardian:manage'));

-- student_guardians (CR-001 Guardian Self-Access via guardian_user_links)
CREATE POLICY p_student_guardians_select ON public.student_guardians
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (
        public.has_permission('student:guardian:read')
        OR guardian_id IN (
            SELECT gul.guardian_id FROM public.guardian_user_links gul
            JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
            WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
        )
    ));

CREATE POLICY p_student_guardians_manage ON public.student_guardians
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('student:guardian:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('student:guardian:manage'));

-- guardian_user_links (CR-001 Canonical Table #45)
CREATE POLICY p_guardian_user_links_select ON public.guardian_user_links
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (
        public.has_permission('student:guardian:read')
        OR user_account_id IN (
            SELECT ua.id FROM public.user_accounts ua
            WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
        )
    ));

CREATE POLICY p_guardian_user_links_manage ON public.guardian_user_links
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('student:guardian:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('student:guardian:manage'));

-- buildings, rooms, assignments (CR-001 Guardian Self-Access via guardian_user_links)
CREATE POLICY p_buildings_select ON public.buildings
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id());

CREATE POLICY p_rooms_select ON public.rooms
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id());

CREATE POLICY p_student_room_assignments_select ON public.student_room_assignments
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (
        public.has_permission('facility:room:read')
        OR student_id IN (
            SELECT sg.student_id FROM public.student_guardians sg
            JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
            JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
            JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
            WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
        )
    ));

CREATE POLICY p_student_room_assignments_manage ON public.student_room_assignments
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('facility:room:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('facility:room:manage'));

-- academic & tahfidz (CR-001 Guardian Self-Access via guardian_user_links)
CREATE POLICY p_academic_periods_select ON public.academic_periods
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id());

CREATE POLICY p_tahfidz_recordings_select ON public.tahfidz_recordings
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (
        public.has_permission('tahfidz:record:read')
        OR student_id IN (
            SELECT sg.student_id FROM public.student_guardians sg
            JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
            JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
            JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
            WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
        )
    ));

CREATE POLICY p_tahfidz_recordings_insert ON public.tahfidz_recordings
    FOR INSERT TO authenticated
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('tahfidz:record:create'));

-- finance (CR-001 Guardian Self-Access via guardian_user_links)
CREATE POLICY p_billing_invoices_select ON public.billing_invoices
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id() AND (
        public.has_permission('finance:invoice:read')
        OR student_id IN (
            SELECT sg.student_id FROM public.student_guardians sg
            JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
            JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
            JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
            WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
        )
    ));

CREATE POLICY p_billing_invoices_manage ON public.billing_invoices
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('finance:invoice:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('finance:invoice:manage'));

CREATE POLICY p_billing_payments_select ON public.billing_payments
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id() AND public.has_permission('finance:payment:read'));

CREATE POLICY p_cash_transactions_select ON public.cash_transactions
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id() AND public.has_permission('finance:cash:read'));

-- notifications
CREATE POLICY p_notification_templates_select ON public.notification_templates
    FOR SELECT TO authenticated
    USING (tenant_id IS NULL OR tenant_id = public.current_tenant_id());

CREATE POLICY p_notification_messages_select ON public.notification_messages
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id());

-- audit
CREATE POLICY p_audit_logs_select ON public.audit_logs
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id() AND public.has_permission('audit:read'));

CREATE POLICY p_security_alerts_select ON public.security_alerts
    FOR SELECT TO authenticated USING (tenant_id = public.current_tenant_id() AND public.has_permission('security:alert:read'));
