-- =============================================================================
-- MIGRATION SCRIPT: TAHFIDZ DATA IMPORT (IDEMPOTENT)
-- Generated: 2026-09-14T13:07:03.917Z
-- Tenant ID: 00000000-0000-0000-0000-000000000001
-- =============================================================================

DO $$
BEGIN

-- -----------------------------------------------------------------------------
-- 1. TAHFIDZ SESSION CONFIGS (4 records)
-- -----------------------------------------------------------------------------
INSERT INTO public.tahfidz_session_configs (id, tenant_id, name, session_code, start_time, end_time, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Pagi (Ba''da Subuh)', 'SESI-01', '05:00:00'::time, '06:00:00'::time, true, CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, session_code) DO UPDATE SET
    name = EXCLUDED.name,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    is_active = EXCLUDED.is_active;

INSERT INTO public.tahfidz_session_configs (id, tenant_id, name, session_code, start_time, end_time, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Pagi (MA Tahfidz)', 'SESI-02', '08:30:00'::time, '09:30:00'::time, true, CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, session_code) DO UPDATE SET
    name = EXCLUDED.name,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    is_active = EXCLUDED.is_active;

INSERT INTO public.tahfidz_session_configs (id, tenant_id, name, session_code, start_time, end_time, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Sore (Ba''da Ashar)', 'SESI-03', '16:00:00'::time, '17:00:00'::time, true, CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, session_code) DO UPDATE SET
    name = EXCLUDED.name,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    is_active = EXCLUDED.is_active;

INSERT INTO public.tahfidz_session_configs (id, tenant_id, name, session_code, start_time, end_time, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Sore (Ba''da Ashar)', 'SESI-04', '16:00:00'::time, '17:00:00'::time, true, CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, session_code) DO UPDATE SET
    name = EXCLUDED.name,
    start_time = EXCLUDED.start_time,
    end_time = EXCLUDED.end_time,
    is_active = EXCLUDED.is_active;

-- -----------------------------------------------------------------------------
-- 2. TAHFIDZ HALAQAHS & MEMBERS (4 halaqahs)
-- -----------------------------------------------------------------------------
-- Halaqah A
INSERT INTO public.tahfidz_halaqahs (id, tenant_id, name, halaqah_code, muhafiz_employee_id, gender_type, target_program, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Halaqah A (Tahfidz Anak)', 'A', 'e5902b0a-e445-4819-a1e1-2ed3a7698e50', 'P', '1 Halaman / Setor', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, halaqah_code) DO UPDATE SET
    name = EXCLUDED.name,
    muhafiz_employee_id = EXCLUDED.muhafiz_employee_id,
    target_program = EXCLUDED.target_program,
    status = EXCLUDED.status;

INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'A' LIMIT 1),
    'fa3afb46-248b-45f4-ad86-645b0be32b3d', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'A' LIMIT 1),
    '1649fc19-272d-4f5e-a655-6a97e7bec33d', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'A' LIMIT 1),
    'fd22be18-8fbc-4534-a36d-2389e7bf825e', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'A' LIMIT 1),
    '1074135e-bbd0-42ad-ab12-2bc7645054c2', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'A' LIMIT 1),
    '00000000-0000-0000-0000-000000000061', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'A' LIMIT 1),
    '00000000-0000-0000-0000-000000000062', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'A' LIMIT 1),
    'fd2a8a26-432d-4e58-ab9c-c2060d9ed49f', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'A' LIMIT 1),
    'bb04c81f-bac1-476d-ad9d-6ff49d7710d6', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;

-- Halaqah B
INSERT INTO public.tahfidz_halaqahs (id, tenant_id, name, halaqah_code, muhafiz_employee_id, gender_type, target_program, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Halaqah B (Tahfidz Anak)', 'B', 'bfe13d6f-c9ab-4753-a3ec-8e6443e9ad20', 'P', '1 Halaman / Setor', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, halaqah_code) DO UPDATE SET
    name = EXCLUDED.name,
    muhafiz_employee_id = EXCLUDED.muhafiz_employee_id,
    target_program = EXCLUDED.target_program,
    status = EXCLUDED.status;

INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'B' LIMIT 1),
    '62508563-0790-4dc0-a79f-086e299d7e1d', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'B' LIMIT 1),
    '00000000-0000-0000-0000-000000000064', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'B' LIMIT 1),
    '6444d129-ef4e-4c63-a5c7-59612f20a7c4', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'B' LIMIT 1),
    '5c769a7e-a283-4850-aada-7d87286b80c8', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'B' LIMIT 1),
    '722da3e1-3ca5-4754-a607-63c6ff54ec0f', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;

-- Halaqah C
INSERT INTO public.tahfidz_halaqahs (id, tenant_id, name, halaqah_code, muhafiz_employee_id, gender_type, target_program, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Halaqah C (Tahfidz Dewasa)', 'C', '244639e0-591c-48e4-af79-f8097598ec1f', 'P', '1 Halaman / Setor', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, halaqah_code) DO UPDATE SET
    name = EXCLUDED.name,
    muhafiz_employee_id = EXCLUDED.muhafiz_employee_id,
    target_program = EXCLUDED.target_program,
    status = EXCLUDED.status;

INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    '00000000-0000-0000-0000-000000000060', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    '6d31ddfc-67bb-4d8d-abd4-48eb1fc56935', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    'b6bc06f8-7fb4-4853-aa3b-be749ff4cfe9', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    '43ba40f1-58d3-4131-a12c-9b2670361690', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    '09e4c84f-8955-4ec5-ab62-7de71f6f8363', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    '37360d1e-5e4e-41f4-a122-f168a6d2cdb9', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    'b7d04436-1d04-44d4-a8ef-b73421da3ff1', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;

-- Halaqah D
INSERT INTO public.tahfidz_halaqahs (id, tenant_id, name, halaqah_code, muhafiz_employee_id, gender_type, target_program, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Halaqah D (Tahfidz Dewasa)', 'D', 'a8077d50-15a9-483e-ad70-8f543688ee68', 'P', '1 Halaman / Setor', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, halaqah_code) DO UPDATE SET
    name = EXCLUDED.name,
    muhafiz_employee_id = EXCLUDED.muhafiz_employee_id,
    target_program = EXCLUDED.target_program,
    status = EXCLUDED.status;

INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    'df0c0f08-0346-481d-a325-86fccbb6207b', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    'c5b89a4c-187b-45db-ace6-c2d6609776f1', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    '7e9b202a-bf41-4652-af75-72d33bc6ce56', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    '5aec9439-149b-415d-af46-bfd682d6e569', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    '255b20af-4b99-40af-a884-13a9cf2b8ab9', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    'aed831b6-506f-4e22-a027-bfdb98005a8e', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    '115c7465-9b9a-4de8-a730-634007b36ce7', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    'b9fade0d-66dd-413c-a21e-b1ac6628e91c', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;
INSERT INTO public.tahfidz_halaqah_members (id, tenant_id, halaqah_id, student_id, joined_date, is_active, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'D' LIMIT 1),
    '3678299a-ed01-44aa-a196-ce7f72f4e786', '2026-07-01', true, CURRENT_TIMESTAMP)
ON CONFLICT (halaqah_id, student_id) DO UPDATE SET is_active = true;

-- -----------------------------------------------------------------------------
-- 3. TAHFIDZ TARGETS (2 targets)
-- -----------------------------------------------------------------------------
INSERT INTO public.tahfidz_targets (id, tenant_id, student_id, academic_period_id, target_juz, target_surah, deadline_date, is_achieved, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '6d31ddfc-67bb-4d8d-abd4-48eb1fc56935', '00000000-0000-0000-0000-000000000003', 2, 'Al-Baqarah s/d Ali Imran', '2026-12-31'::date, false, CURRENT_TIMESTAMP)
ON CONFLICT (student_id, academic_period_id) DO UPDATE SET
    target_juz = EXCLUDED.target_juz,
    target_surah = EXCLUDED.target_surah,
    deadline_date = EXCLUDED.deadline_date;

INSERT INTO public.tahfidz_targets (id, tenant_id, student_id, academic_period_id, target_juz, target_surah, deadline_date, is_achieved, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '3678299a-ed01-44aa-a196-ce7f72f4e786', '00000000-0000-0000-0000-000000000003', 2, 'Al-Baqarah s/d Ali Imran', '2026-12-31'::date, false, CURRENT_TIMESTAMP)
ON CONFLICT (student_id, academic_period_id) DO UPDATE SET
    target_juz = EXCLUDED.target_juz,
    target_surah = EXCLUDED.target_surah,
    deadline_date = EXCLUDED.deadline_date;

-- -----------------------------------------------------------------------------
-- 4. TAHFIDZ RECORDINGS (2 recordings)
-- -----------------------------------------------------------------------------
INSERT INTO public.tahfidz_recordings (
    id, tenant_id, student_id, session_config_id, halaqah_id, muhafiz_employee_id,
    recording_date, recording_type, juz, surah_name, verse_start, verse_end, page_number,
    fluency_status, tajweed_score, notes, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '6d31ddfc-67bb-4d8d-abd4-48eb1fc56935',
    (SELECT id FROM public.tahfidz_session_configs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND session_code = 'SESI-02' LIMIT 1),
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    '244639e0-591c-48e4-af79-f8097598ec1f', '2026-09-07'::date, 'ZIYADAH', 1, 'Al-Fatihah',
    1, 7, 1, 'LANCAR', 95, 'Halaman 1 (0,5 Halaman / ½ Hal)', CURRENT_TIMESTAMP
);

INSERT INTO public.tahfidz_recordings (
    id, tenant_id, student_id, session_config_id, halaqah_id, muhafiz_employee_id,
    recording_date, recording_type, juz, surah_name, verse_start, verse_end, page_number,
    fluency_status, tajweed_score, notes, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '6d31ddfc-67bb-4d8d-abd4-48eb1fc56935',
    (SELECT id FROM public.tahfidz_session_configs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND session_code = 'SESI-03' LIMIT 1),
    (SELECT id FROM public.tahfidz_halaqahs WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND halaqah_code = 'C' LIMIT 1),
    '244639e0-591c-48e4-af79-f8097598ec1f', '2026-09-07'::date, 'ZIYADAH', 1, 'Al-Fatihah',
    1, 7, 1, 'LANCAR', 95, 'Halaman 1 (0,5 Halaman / ½ Hal)', CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 5. TRANSITION RLS POLICIES (Read-Only Anon)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS p_tahfidz_session_configs_select_transition ON public.tahfidz_session_configs;
CREATE POLICY p_tahfidz_session_configs_select_transition ON public.tahfidz_session_configs
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_tahfidz_halaqah_members_select_transition ON public.tahfidz_halaqah_members;
CREATE POLICY p_tahfidz_halaqah_members_select_transition ON public.tahfidz_halaqah_members
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_tahfidz_targets_select_transition ON public.tahfidz_targets;
CREATE POLICY p_tahfidz_targets_select_transition ON public.tahfidz_targets
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

END $$;
