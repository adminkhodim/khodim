-- =============================================================================
-- MIGRATION SCRIPT: DISCIPLINE & REGULATIONS IMPORT (IDEMPOTENT)
-- Generated: 2026-09-14T13:13:41.544Z
-- Tenant ID: 00000000-0000-0000-0000-000000000001
-- =============================================================================

DO $$
BEGIN

-- -----------------------------------------------------------------------------
-- 1. REGULATIONS (11 pasal)
-- -----------------------------------------------------------------------------
INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-01', 'Terlambat Sholat Jamaah / Ngaji', 'RINGAN', 5, 'Teguran lisan & dzikir 100x', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-02', 'Pakaian / Seragam Tidak Sesuai', 'RINGAN', 5, 'Teguran lisan & ganti seragam', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-03', 'Tidur Saat Halaqoh / Kelas Diniyah', 'RINGAN', 10, 'Membaca Al-Qur''an sambil berdiri', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-04', 'Piket Asrama / Kamar Tidak Tuntas', 'RINGAN', 10, 'Membersihkan area lorong asrama', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-05', 'Keluar Area Pondok Tanpa Izin', 'SEDANG', 20, 'Hafalan 1 Juz Al-Qur''an & pembinaan', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-06', 'Memakai Barang Orang Lain Tanpa Izin', 'SEDANG', 25, 'Minta maaf terbuka & kerja bakti', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-07', 'Merokok / Menggunakan Vape', 'SEDANG', 35, 'Hafalan Surat Yasin & teguran keras', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-08', 'Membawa HP / Elektronik Tanpa Izin', 'BERAT', 50, 'Penyitaan perangkat & surat panggilan orang tua', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-09', 'Perkelahian / Kekerasan Fisik', 'BERAT', 50, 'Surat Peringatan 1 (SP 1) & pemanggilan wali', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-10', 'Kabur / Keluar Malam Tanpa Izin', 'BERAT', 75, 'Surat Peringatan 2 (SP 2) & skorsing 3 hari', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

INSERT INTO public.regulations (id, tenant_id, article_code, description, category, default_points, default_sanction, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'PASAL-11', 'Tindakan Asusila / Pencurian', 'BERAT', 100, 'Sidang Mahkamah Pengasuhan & Rekomendasi SP 3 / DO', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, article_code) DO UPDATE SET
    description = EXCLUDED.description,
    category = EXCLUDED.category,
    default_points = EXCLUDED.default_points,
    default_sanction = EXCLUDED.default_sanction,
    status = EXCLUDED.status;

-- -----------------------------------------------------------------------------
-- 2. SANCTION THRESHOLDS (4 ambang SP)
-- -----------------------------------------------------------------------------
INSERT INTO public.sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, default_action, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'SP_1', 30, 74, 'Pembinaan oleh Wali Kelas / Asrama (Kewenangan: Wali Asrama / Kelas, Panggilan Wali: Tidak)', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, threshold_level) DO UPDATE SET
    min_points = EXCLUDED.min_points,
    max_points = EXCLUDED.max_points,
    default_action = EXCLUDED.default_action,
    status = EXCLUDED.status;

INSERT INTO public.sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, default_action, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'SP_1', 75, 149, 'Surat Panggilan Orang Tua & Perjanjian Tertulis (Kewenangan: Kepala Biro Pengasuhan, Panggilan Wali: Ya)', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, threshold_level) DO UPDATE SET
    min_points = EXCLUDED.min_points,
    max_points = EXCLUDED.max_points,
    default_action = EXCLUDED.default_action,
    status = EXCLUDED.status;

INSERT INTO public.sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, default_action, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'SP_2', 150, 199, 'Skorsing Edukatif (3 - 7 Hari) (Kewenangan: Dewan Pengurus Pondok, Panggilan Wali: Ya)', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, threshold_level) DO UPDATE SET
    min_points = EXCLUDED.min_points,
    max_points = EXCLUDED.max_points,
    default_action = EXCLUDED.default_action,
    status = EXCLUDED.status;

INSERT INTO public.sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, default_action, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'SP_3', 200, 999, 'Dikembalikan ke Orang Tua / Dikeluarkan (Kewenangan: Pengasuh Pesantren, Panggilan Wali: Ya)', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, threshold_level) DO UPDATE SET
    min_points = EXCLUDED.min_points,
    max_points = EXCLUDED.max_points,
    default_action = EXCLUDED.default_action,
    status = EXCLUDED.status;

INSERT INTO public.sanction_thresholds (id, tenant_id, threshold_level, min_points, max_points, default_action, status, created_at)
VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'DROPOUT', 200, 999, 'Dikembalikan ke Orang Tua / Dikeluarkan dari Pondok Pesantren (Kewenangan: Pengasuh)', 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (tenant_id, threshold_level) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. STUDENT VIOLATIONS (2 insiden)
-- -----------------------------------------------------------------------------
INSERT INTO public.student_violations (
    id, tenant_id, student_id, regulation_id, evaluated_threshold_id,
    violation_number, incident_date, points_awarded, sanction_notes, sanction_status, reported_by, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '62508563-0790-4dc0-a79f-086e299d7e1d',
    (SELECT id FROM public.regulations WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND (description ILIKE '%Terlambat Sholat Jamaah / Ngaji%' OR article_code = 'PASAL-01') LIMIT 1),
    (SELECT id FROM public.sanction_thresholds WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND min_points <= 5 AND max_points >= 5 LIMIT 1),
    'PLG-26-0001', '2026-08-29'::date, 5, 'Teguran lisan & dzikir 100x | Ta''zir telah dilaksanakan tuntas | Ta''zir telah dilaksanakan tuntas', 'RESOLVED', '00000000-0000-0000-0000-000000000040', CURRENT_TIMESTAMP
);

INSERT INTO public.student_violations (
    id, tenant_id, student_id, regulation_id, evaluated_threshold_id,
    violation_number, incident_date, points_awarded, sanction_notes, sanction_status, reported_by, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '62508563-0790-4dc0-a79f-086e299d7e1d',
    (SELECT id FROM public.regulations WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND (description ILIKE '%Piket Asrama / Kamar Tidak Tuntas%' OR article_code = 'PASAL-01') LIMIT 1),
    (SELECT id FROM public.sanction_thresholds WHERE tenant_id = '00000000-0000-0000-0000-000000000001' AND min_points <= 10 AND max_points >= 10 LIMIT 1),
    'PLG-26-0002', '2026-08-29'::date, 10, 'Membersihkan area lorong asrama', 'IN_PROGRESS', '00000000-0000-0000-0000-000000000040', CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 4. TRANSITION RLS POLICIES (Read-Only Anon)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS p_regulations_select_transition ON public.regulations;
CREATE POLICY p_regulations_select_transition ON public.regulations
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_sanction_thresholds_select_transition ON public.sanction_thresholds;
CREATE POLICY p_sanction_thresholds_select_transition ON public.sanction_thresholds
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS p_student_violations_select_transition ON public.student_violations;
CREATE POLICY p_student_violations_select_transition ON public.student_violations
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

END $$;
