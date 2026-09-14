-- =============================================================================
-- MIGRATION SCRIPT: STUDENT HEALTH RECORDS (IDEMPOTENT)
-- Generated: 2026-09-14T13:20:13.029Z
-- Tenant ID: 00000000-0000-0000-0000-000000000001
-- =============================================================================

DO $$
BEGIN

IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_student_health_records_tenant_record'
) THEN
    ALTER TABLE public.student_health_records
        ADD CONSTRAINT uq_student_health_records_tenant_record UNIQUE (tenant_id, record_number);
END IF;

INSERT INTO public.student_health_records (
    id, tenant_id, student_id, record_number, checkup_date,
    complaint, diagnosis, treatment, prescription,
    medical_officer_employee_id, external_medical_officer_name, patient_status, created_at
) VALUES (
    gen_random_uuid(), '00000000-0000-0000-0000-000000000001', '62508563-0790-4dc0-a79f-086e299d7e1d', 'MED-26-0001', '2026-08-29'::date,
    'Demam', 'Gejala Tipes', 'Diberi Obat (Kembali ke Asrama) (Catatan: Pantau Suhu setiap 4 jam)', 'Paracetamol 500gr 3x1',
    NULL, 'Siti Aminah, AM', 'RAWAT_JALAN', CURRENT_TIMESTAMP
)
ON CONFLICT (tenant_id, record_number) DO UPDATE SET
    student_id = EXCLUDED.student_id,
    checkup_date = EXCLUDED.checkup_date,
    complaint = EXCLUDED.complaint,
    diagnosis = EXCLUDED.diagnosis,
    treatment = EXCLUDED.treatment,
    prescription = EXCLUDED.prescription,
    external_medical_officer_name = EXCLUDED.external_medical_officer_name,
    patient_status = EXCLUDED.patient_status;

-- -----------------------------------------------------------------------------
-- TRANSITION RLS POLICIES (Read-Only Anon)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS p_student_health_records_select_transition ON public.student_health_records;
CREATE POLICY p_student_health_records_select_transition ON public.student_health_records
    FOR SELECT TO anon
    USING (tenant_id = public.current_tenant_id());

END $$;
