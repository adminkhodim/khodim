-- =============================================================================
-- MIGRATION SCRIPT: ATTENDANCE POLICIES & STUDENT ATTENDANCES (IDEMPOTENT)
-- Generated: 2026-09-14T13:17:42.878Z
-- Tenant ID: 00000000-0000-0000-0000-000000000001
-- =============================================================================

DO $$
BEGIN

-- -----------------------------------------------------------------------------
-- 1. ATTENDANCE POLICIES (6 sesi)
-- -----------------------------------------------------------------------------
INSERT INTO public.attendance_policies (
    id, tenant_id, policy_name, policy_code, category, start_time, late_threshold, end_time, status, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Sholat Shubuh Berjamaah', 'SESI-01', 'IBADAH',
    '04:30:00'::time, '04:40:00'::time, '05:30:00'::time, 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, policy_code) DO UPDATE SET
    policy_name = EXCLUDED.policy_name,
    category = EXCLUDED.category,
    start_time = EXCLUDED.start_time,
    late_threshold = EXCLUDED.late_threshold,
    end_time = EXCLUDED.end_time,
    status = EXCLUDED.status;

INSERT INTO public.attendance_policies (
    id, tenant_id, policy_name, policy_code, category, start_time, late_threshold, end_time, status, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Halaqoh Tahfidz / Qur''an Pagi', 'SESI-02', 'IBADAH',
    '05:45:00'::time, '06:00:00'::time, '06:45:00'::time, 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, policy_code) DO UPDATE SET
    policy_name = EXCLUDED.policy_name,
    category = EXCLUDED.category,
    start_time = EXCLUDED.start_time,
    late_threshold = EXCLUDED.late_threshold,
    end_time = EXCLUDED.end_time,
    status = EXCLUDED.status;

INSERT INTO public.attendance_policies (
    id, tenant_id, policy_name, policy_code, category, start_time, late_threshold, end_time, status, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'KBM Madrasah Diniyah / Formal', 'SESI-03', 'AKADEMIK',
    '07:30:00'::time, '07:45:00'::time, '08:30:00'::time, 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, policy_code) DO UPDATE SET
    policy_name = EXCLUDED.policy_name,
    category = EXCLUDED.category,
    start_time = EXCLUDED.start_time,
    late_threshold = EXCLUDED.late_threshold,
    end_time = EXCLUDED.end_time,
    status = EXCLUDED.status;

INSERT INTO public.attendance_policies (
    id, tenant_id, policy_name, policy_code, category, start_time, late_threshold, end_time, status, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Sholat Ashar Berjamaah', 'SESI-04', 'IBADAH',
    '15:15:00'::time, '15:25:00'::time, '16:15:00'::time, 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, policy_code) DO UPDATE SET
    policy_name = EXCLUDED.policy_name,
    category = EXCLUDED.category,
    start_time = EXCLUDED.start_time,
    late_threshold = EXCLUDED.late_threshold,
    end_time = EXCLUDED.end_time,
    status = EXCLUDED.status;

INSERT INTO public.attendance_policies (
    id, tenant_id, policy_name, policy_code, category, start_time, late_threshold, end_time, status, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Sholat Maghrib & Isya Berjamaah', 'SESI-05', 'IBADAH',
    '18:00:00'::time, '18:10:00'::time, '19:00:00'::time, 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, policy_code) DO UPDATE SET
    policy_name = EXCLUDED.policy_name,
    category = EXCLUDED.category,
    start_time = EXCLUDED.start_time,
    late_threshold = EXCLUDED.late_threshold,
    end_time = EXCLUDED.end_time,
    status = EXCLUDED.status;

INSERT INTO public.attendance_policies (
    id, tenant_id, policy_name, policy_code, category, start_time, late_threshold, end_time, status, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Kajian Kitab Kuning Malam', 'SESI-06', 'ASRAMA',
    '20:00:00'::time, '20:15:00'::time, '21:00:00'::time, 'ACTIVE', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, policy_code) DO UPDATE SET
    policy_name = EXCLUDED.policy_name,
    category = EXCLUDED.category,
    start_time = EXCLUDED.start_time,
    late_threshold = EXCLUDED.late_threshold,
    end_time = EXCLUDED.end_time,
    status = EXCLUDED.status;

-- -----------------------------------------------------------------------------
-- 2. STUDENT ATTENDANCES (6 catatan log)
-- -----------------------------------------------------------------------------
INSERT INTO public.student_attendances (
    id, tenant_id, student_id, policy_id, attendance_date, attendance_time, status, notes, scanned_by, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'df0c0f08-0346-481d-a325-86fccbb6207b',
    (SELECT id FROM public.attendance_policies WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND (policy_name ILIKE '%KBM Madrasah Diniyah / Formal%' OR policy_code = 'SESI-03') LIMIT 1),
    '2026-08-29'::date, '19:46:00'::time, 'GHAIB', NULL, '883720e3-e026-4278-a9f5-5e28f36cf077', CURRENT_TIMESTAMP
);

INSERT INTO public.student_attendances (
    id, tenant_id, student_id, policy_id, attendance_date, attendance_time, status, notes, scanned_by, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '550d6269-c40f-4459-a667-0663c516c441',
    (SELECT id FROM public.attendance_policies WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND (policy_name ILIKE '%KBM Madrasah Diniyah / Formal%' OR policy_code = 'SESI-03') LIMIT 1),
    '2026-08-29'::date, '19:46:00'::time, 'SAKIT', NULL, '883720e3-e026-4278-a9f5-5e28f36cf077', CURRENT_TIMESTAMP
);

INSERT INTO public.student_attendances (
    id, tenant_id, student_id, policy_id, attendance_date, attendance_time, status, notes, scanned_by, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'f9203c32-829d-4f9d-aa2c-44f558908c7b',
    (SELECT id FROM public.attendance_policies WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND (policy_name ILIKE '%KBM Madrasah Diniyah / Formal%' OR policy_code = 'SESI-03') LIMIT 1),
    '2026-08-29'::date, '19:46:00'::time, 'IZIN', NULL, '883720e3-e026-4278-a9f5-5e28f36cf077', CURRENT_TIMESTAMP
);

INSERT INTO public.student_attendances (
    id, tenant_id, student_id, policy_id, attendance_date, attendance_time, status, notes, scanned_by, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'c75532c3-7e7c-400d-a05b-74a432518cc0',
    (SELECT id FROM public.attendance_policies WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND (policy_name ILIKE '%KBM Madrasah Diniyah / Formal%' OR policy_code = 'SESI-03') LIMIT 1),
    '2026-08-29'::date, '19:46:00'::time, 'HADIR', NULL, '883720e3-e026-4278-a9f5-5e28f36cf077', CURRENT_TIMESTAMP
);

INSERT INTO public.student_attendances (
    id, tenant_id, student_id, policy_id, attendance_date, attendance_time, status, notes, scanned_by, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '5aec9439-149b-415d-af46-bfd682d6e569',
    (SELECT id FROM public.attendance_policies WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND (policy_name ILIKE '%KBM Madrasah Diniyah / Formal%' OR policy_code = 'SESI-03') LIMIT 1),
    '2026-08-29'::date, '19:46:00'::time, 'HADIR', NULL, '883720e3-e026-4278-a9f5-5e28f36cf077', CURRENT_TIMESTAMP
);

INSERT INTO public.student_attendances (
    id, tenant_id, student_id, policy_id, attendance_date, attendance_time, status, notes, scanned_by, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000063',
    (SELECT id FROM public.attendance_policies WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND (policy_name ILIKE '%KBM Madrasah Diniyah / Formal%' OR policy_code = 'SESI-03') LIMIT 1),
    '2026-08-29'::date, '19:46:00'::time, 'HADIR', NULL, '883720e3-e026-4278-a9f5-5e28f36cf077', CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 3. TRANSITION RLS POLICIES (Read-Only Anon)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS p_attendance_policies_select_transition ON public.attendance_policies;
CREATE POLICY p_attendance_policies_select_transition ON public.attendance_policies
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_student_attendances_select_transition ON public.student_attendances;
CREATE POLICY p_student_attendances_select_transition ON public.student_attendances
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

END $$;
