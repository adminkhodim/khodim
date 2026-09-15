# KHODIM.id — P0 CLOUD EXECUTION PROTOCOL v1.1
**Target Phase:** Security Hardening (P0)  
**Document Version:** 1.1.0 (Corrected & Aligned to Canonical SQL `20260914000001`)  
**Classification:** TECHNICAL GOVERNANCE PROTOCOL — STRICT READ-ONLY / DRAFT  
**Execution Status:** READY FOR FOUNDER REVIEW — NOT AUTHORIZED FOR CLOUD EXECUTION  
**Date:** 2026-09-15  

---

## 1. EXECUTIVE SUMMARY & GOVERNANCE CONTEXT

Dokumen ini mendefinisikan protokol eksekusi teknis tingkat pernyataan (*statement-level execution protocol*) untuk menerapkan remediasi keamanan P0 (*P0 Security Remediation*) ke target Supabase Cloud database. Versi v1.1.0 ini merupakan hasil koreksi formal dari audit forensik `KHODIM_P0_EXECUTION_PROTOCOL_FINAL_FORENSIC_REVIEW_v1.0.md` guna memastikan seluruh identifier, nama policy, fungsi, dan permission string 100% identik dengan skrip migrasi kanonikal.

### 1.1 Dasar Keputusan & Audit Trail
Protokol ini disusun berdasarkan rangkaian verifikasi forensik dan keputusan governance yang telah disetujui:
1. **Remediation Plan v1.0.2** (SEC-01 s/d SEC-05).
2. **Gate 2A Cloud Data State Assessment** (FDR-G2A-01 s/d FDR-G2A-05).
3. **Gate 3 Cloud Forensic & Security Assessment** (Identifikasi 9 permissive transition policies & unauthenticated data exposure risk).
4. **FDR-G3-GB-01 Option B** (Private Secure Archive snapshot baseline di `C:\Users\pc\Documents\KHODIM_SECURE_ARCHIVES\snapshots\snapshot_1789443146426\` dan commit `3cf3c5d`).
5. **Gate 1 P0 Execution Readiness Review v1.0** (PASS — Dry-run 7/7 verification tasks passed).
6. **P0 Execution Protocol Forensic Review v1.0** (Revisi BLK-01 s/d BLK-05 diintegrasikan penuh).

---

## 2. TARGET PROJECT & ENVIRONMENT SPECIFICATION

> [!WARNING]
> **PENTING — DESIGNATION STATUS:**
> Lingkungan target Supabase Cloud saat ini **BELUM MEMILIKI DESIGNASI FORMAL FOUNDER** (apakah definitif sebagai *Production*, *Staging*, atau *Sandbox*). Secara teknis, lingkungan ini dikarakterisasi sebagai *staging-like / pre-operational sandbox containing active test data*. Protokol ini **TIDAK MENGASUMSIKAN** status environment di luar mandat Founder.

| Parameter | Spesifikasi Eksak | Status / Catatan |
|---|---|---|
| **Supabase Project Ref** | `kdrfolnhbpnlptrrcpki` | Terkonfirmasi via `.env` dan forensic inventory |
| **Supabase Project URL** | `https://kdrfolnhbpnlptrrcpki.supabase.co` | Target Cloud REST / Management API |
| **PostgreSQL Target Schema** | `public` | Supabase default public schema |
| **Cloud Environment Characterization** | *Pre-operational Sandbox / Staging-like* | Formal designation **PENDING FOUNDER** |
| **Target Database Engine** | PostgreSQL 15+ (Supabase Managed Postgres) | Engine standar Supabase |
| **Connection Mechanism** | Supabase SQL Editor / Admin Direct Runner | Menghindari automated CI/CD push liar |

---

## 3. EXACT MIGRATION ARTIFACT & OBJECT BREAKDOWN

### 3.1 Migration File Identity
- **Path:** `supabase/migrations/20260914000001_khodim_security_remediation_p0.sql`
- **Total Lines:** 153 lines
- **Total Executable SQL Statements:** 23 statements (1 Function Replace, 15 Drop Policies, 6 Create Policies, 1 Alter Table)
- **Destructive DML Statements:** **0 (ZERO)** (Tidak ada `DROP TABLE`, `TRUNCATE`, `DELETE`, `INSERT`, atau `UPDATE`)

### 3.2 Exact Objects Changed

```mermaid
graph TD
    subgraph P0_Remediation_Scope [Exact Objects Changed in P0 v1.1]
        F1["public.current_tenant_id()<br/>(FUNCTION REPLACE)"] -->|SEC-02: Fail-Closed| RLS["RLS Engine"]
        
        P1["9 Anonymous Transition Policies<br/>(p_*_select_transition DROP)"] -->|SEC-01: Remove Anon Access| T1["9 Core Tables"]
        
        P2["6 Canonical Tenant Policies<br/>(p_*_select & p_*_manage CREATE)"] -->|SEC-04: Tenant + Permission Filter| T2["employees, student_attendances, tahfidz_halaqahs"]
        
        C1["guardians.phone_wa<br/>(ALTER COLUMN DROP NOT NULL)"] -->|FDR-G2A-04: Schema Consistency| T3["public.guardians"]
    end
```

#### Object 1: `public.current_tenant_id()` (Function)
- **Action:** `CREATE OR REPLACE FUNCTION public.current_tenant_id() RETURNS uuid`
- **Security Context:** `SECURITY DEFINER`, `STABLE`, `SET search_path = public, pg_temp`
- **Behavior Change:** 
  - **Sebelumnya (pada `20260914000000`):** Fallback mengembalikan UUID tenant aktif jika header `x-khodim-tenant-id` ada meskipun pemanggil berstatus *anonymous* (`auth.uid() IS NULL`).
  - **Sesudahnya (pada `20260914000001`):** *Strict Fail-Closed*. Mengembalikan `NULL` secara instan jika pemanggil *unauthenticated* (`auth.uid() IS NULL`). Untuk *authenticated user*, wajib memverifikasi keanggotaan aktif di `public.tenant_memberships` (atau role `SUPERADMIN`/`PLATFORM_ADMIN`).

#### Object 2: 9 Anonymous Transition Policies (Policies)
- **Action:** `DROP POLICY IF EXISTS` (9 tabel)
- **Tabel & Policy Sasaran (Identifier Kanonikal):**
  1. `public.students` $\rightarrow$ `p_students_select_transition`
  2. `public.student_attendances` $\rightarrow$ `p_student_attendances_select_transition`
  3. `public.tahfidz_recordings` $\rightarrow$ `p_tahfidz_recordings_select_transition`
  4. `public.tahfidz_halaqahs` $\rightarrow$ `p_tahfidz_halaqahs_select_transition`
  5. `public.rooms` $\rightarrow$ `p_rooms_select_transition`
  6. `public.buildings` $\rightarrow$ `p_buildings_select_transition`
  7. `public.employees` $\rightarrow$ `p_employees_select_transition`
  8. `public.roles` $\rightarrow$ `p_roles_select_transition`
  9. `public.user_accounts` $\rightarrow$ `p_user_accounts_select_transition`
- **Dampak:** Anonim/publik kehilangan akses SELECT langsung ke 9 tabel inti.

#### Object 3: 6 Standardized Tenant-Filtered RLS Policies (Policies)
- **Action:** `DROP POLICY IF EXISTS` diikuti `CREATE POLICY` (3 tabel × 2 policies)
- **Tabel, Policy, & Permission Sasaran (Identifier Kanonikal):**
  1. `public.employees`:
     - `p_employees_select` (USING `tenant_id = public.current_tenant_id()`)
     - `p_employees_manage` (USING + WITH CHECK `tenant_id = public.current_tenant_id() AND public.has_permission('employee:manage')`)
  2. `public.student_attendances`:
     - `p_student_attendances_select` (USING `tenant_id = public.current_tenant_id()`)
     - `p_student_attendances_manage` (USING + WITH CHECK `tenant_id = public.current_tenant_id() AND public.has_permission('attendance:manage')`)
  3. `public.tahfidz_halaqahs`:
     - `p_tahfidz_halaqahs_select` (USING `tenant_id = public.current_tenant_id()`)
     - `p_tahfidz_halaqahs_manage` (USING + WITH CHECK `tenant_id = public.current_tenant_id() AND public.has_permission('tahfidz:manage')`)

#### Object 4: `public.guardians.phone_wa` (Column Nullability)
- **Action:** `ALTER TABLE public.guardians ALTER COLUMN phone_wa DROP NOT NULL;`
- **Dampak:** Mengizinkan wali santri tanpa nomor WhatsApp (misal: yatim piatu / wali daerah terpencil) tanpa melanggar constraint database (sesuai Canonical DDL v1.1 dan FDR-G2A-04).

---

## 4. STATEMENT-LEVEL EXECUTION SEQUENCE (23 STATEMENTS)

Eksekusi manual wajib dibungkus dalam satu transaksi atomik (`BEGIN ... COMMIT`):

```sql
BEGIN;

-- ============================================================================
-- STEP 1: REMEDIATE TENANT RESOLUTION FUNCTION (STRICT FAIL-CLOSED)
-- ============================================================================
-- Statement 1: Function replacement (Exact matches 20260914000001_khodim_security_remediation_p0.sql lines 25-84)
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

-- ============================================================================
-- STEP 2: DROP 9 ANONYMOUS TRANSITION POLICIES
-- ============================================================================
-- Statement 2:
DROP POLICY IF EXISTS p_students_select_transition ON public.students;
-- Statement 3:
DROP POLICY IF EXISTS p_student_attendances_select_transition ON public.student_attendances;
-- Statement 4:
DROP POLICY IF EXISTS p_tahfidz_recordings_select_transition ON public.tahfidz_recordings;
-- Statement 5:
DROP POLICY IF EXISTS p_tahfidz_halaqahs_select_transition ON public.tahfidz_halaqahs;
-- Statement 6:
DROP POLICY IF EXISTS p_rooms_select_transition ON public.rooms;
-- Statement 7:
DROP POLICY IF EXISTS p_buildings_select_transition ON public.buildings;
-- Statement 8:
DROP POLICY IF EXISTS p_employees_select_transition ON public.employees;
-- Statement 9:
DROP POLICY IF EXISTS p_roles_select_transition ON public.roles;
-- Statement 10:
DROP POLICY IF EXISTS p_user_accounts_select_transition ON public.user_accounts;

-- ============================================================================
-- STEP 3: REPLACE/STANDARDIZE RLS POLICIES ON 3 CORE TABLES
-- ============================================================================
-- Table: employees
-- Statement 11:
DROP POLICY IF EXISTS p_employees_select ON public.employees;
-- Statement 12:
CREATE POLICY p_employees_select ON public.employees
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id());

-- Statement 13:
DROP POLICY IF EXISTS p_employees_manage ON public.employees;
-- Statement 14:
CREATE POLICY p_employees_manage ON public.employees
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('employee:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('employee:manage'));

-- Table: student_attendances
-- Statement 15:
DROP POLICY IF EXISTS p_student_attendances_select ON public.student_attendances;
-- Statement 16:
CREATE POLICY p_student_attendances_select ON public.student_attendances
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id());

-- Statement 17:
DROP POLICY IF EXISTS p_student_attendances_manage ON public.student_attendances;
-- Statement 18:
CREATE POLICY p_student_attendances_manage ON public.student_attendances
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('attendance:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('attendance:manage'));

-- Table: tahfidz_halaqahs
-- Statement 19:
DROP POLICY IF EXISTS p_tahfidz_halaqahs_select ON public.tahfidz_halaqahs;
-- Statement 20:
CREATE POLICY p_tahfidz_halaqahs_select ON public.tahfidz_halaqahs
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id());

-- Statement 21:
DROP POLICY IF EXISTS p_tahfidz_halaqahs_manage ON public.tahfidz_halaqahs;
-- Statement 22:
CREATE POLICY p_tahfidz_halaqahs_manage ON public.tahfidz_halaqahs
    FOR ALL TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.has_permission('tahfidz:manage'))
    WITH CHECK (tenant_id = public.current_tenant_id() AND public.has_permission('tahfidz:manage'));

-- ============================================================================
-- STEP 4: GUARDIANS TABLE SCHEMA CONSISTENCY
-- ============================================================================
-- Statement 23:
ALTER TABLE public.guardians ALTER COLUMN phone_wa DROP NOT NULL;

COMMIT;
```

---

## 5. PRE-EXECUTION READ-ONLY VERIFICATION

Jalankan kueri READ-ONLY berikut sebelum eksekusi Cloud:

```sql
-- PRE-CHECK 1: Verifikasi fungsi has_permission() eksis
SELECT proname, prosecdef, provolatile 
FROM pg_proc 
JOIN pg_namespace ON pg_proc.pronamespace = pg_namespace.oid 
WHERE nspname = 'public' AND proname = 'has_permission';
-- Expected: 1 row returned

-- PRE-CHECK 2: Verifikasi eksistensi 9 policy transisi anonim di Cloud saat ini
SELECT tablename, policyname 
FROM pg_policies 
WHERE policyname IN (
  'p_students_select_transition',
  'p_student_attendances_select_transition',
  'p_tahfidz_recordings_select_transition',
  'p_tahfidz_halaqahs_select_transition',
  'p_rooms_select_transition',
  'p_buildings_select_transition',
  'p_employees_select_transition',
  'p_roles_select_transition',
  'p_user_accounts_select_transition'
)
ORDER BY tablename;
-- Expected: 9 rows returned

-- PRE-CHECK 3: Verifikasi status nullability kolom guardians.phone_wa saat ini
SELECT table_name, column_name, is_nullable 
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'guardians' AND column_name = 'phone_wa';
-- Expected: is_nullable = 'NO' (sebelum P0)
```

---

## 6. POST-EXECUTION VERIFICATION PROTOCOL

Setelah script dieksekusi di Cloud, jalankan verifikasi wajib berikut:

```sql
-- POST-CHECK 1: Verifikasi 9 policy transisi anonim TELAH TERHAPUS
SELECT count(*) AS remaining_anon_policies
FROM pg_policies 
WHERE policyname IN (
  'p_students_select_transition',
  'p_student_attendances_select_transition',
  'p_tahfidz_recordings_select_transition',
  'p_tahfidz_halaqahs_select_transition',
  'p_rooms_select_transition',
  'p_buildings_select_transition',
  'p_employees_select_transition',
  'p_roles_select_transition',
  'p_user_accounts_select_transition'
);
-- Expected: 0 (PASS jika 0, FAIL jika > 0)

-- POST-CHECK 2: Verifikasi current_tenant_id() mengembalikan NULL untuk anonymous
SELECT public.current_tenant_id() AS anon_tenant_result;
-- Expected: NULL (PASS jika NULL)

-- POST-CHECK 3: Verifikasi 6 policy baru terpasang di 3 tabel
SELECT tablename, policyname, roles, cmd
FROM pg_policies 
WHERE tablename IN ('employees', 'student_attendances', 'tahfidz_halaqahs')
  AND policyname IN (
    'p_employees_select', 'p_employees_manage',
    'p_student_attendances_select', 'p_student_attendances_manage',
    'p_tahfidz_halaqahs_select', 'p_tahfidz_halaqahs_manage'
  )
ORDER BY tablename, policyname;
-- Expected: 6 rows returned, all with roles = {authenticated}

-- POST-CHECK 4: Verifikasi nullability phone_wa di public.guardians
SELECT table_name, column_name, is_nullable 
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'guardians' AND column_name = 'phone_wa';
-- Expected: is_nullable = 'YES' (PASS jika YES)
```

---

## 7. FAILURE CONDITIONS & AUTOMATIC STOP CONDITIONS

Jika salah satu kondisi berikut terjadi, **EKSEKUSI WAJIB SEGERA DIHENTIKAN (HARD STOP)**:

1. **Transaction Error:** Eksekusi SQL mengembalikan error Postgres (syntax error, permission error, lock timeout).
2. **Missing `has_permission()`:** Pre-check 1 gagal (fungsi `has_permission()` tidak ditemukan).
3. **Post-Check Failure:** 
   - `remaining_anon_policies > 0`
   - `public.current_tenant_id()` mengembalikan UUID atau nilai non-NULL saat dipanggil tanpa autentikasi.
   - `guardians.phone_wa` tetap `is_nullable = 'NO'`.
4. **Unexpected Schema Drift:** Ditemukan tabel target tidak memiliki kolom `tenant_id` atau struktur relasi berbeda.
5. **No Backup Baseline:** Snapshot baseline off-Git tidak dapat diakses atau diverifikasi integritasnya.

---

## 8. ROLLBACK & RECOVERY STRATEGY

### 8.1 Rollback Method: Canonical Reverse SQL Migration
Jika eksekusi perlu dibatalkan segera setelah dieksekusi, rollback dilakukan menggunakan **Reverse SQL Script** kanonikal yang mengembalikan state ke versi `20260914000000_khodim_auth_bridge.sql`:

```sql
BEGIN;

-- 1. Restore current_tenant_id() to auth_bridge implementation (with anonymous fallback)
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
        v_tenant_header := current_setting('app.current_tenant_id', true);
    END IF;
    
    IF v_tenant_header IS NULL OR v_tenant_header = '' THEN
        RETURN NULL;
    END IF;
    
    BEGIN
        v_tenant_uuid := v_tenant_header::uuid;
    EXCEPTION WHEN OTHERS THEN
        RETURN NULL;
    END;

    -- 2. Dapatkan ID pengguna aktif dari Supabase Auth
    v_auth_uid := auth.uid();

    IF v_auth_uid IS NOT NULL THEN
        IF EXISTS (
            SELECT 1 FROM public.tenant_memberships tm
            JOIN public.user_accounts ua ON ua.id = tm.user_id
            WHERE tm.tenant_id = v_tenant_uuid
              AND ua.identity_id = v_auth_uid
              AND tm.membership_status = 'ACTIVE'
        ) THEN
            RETURN v_tenant_uuid;
        END IF;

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

        RETURN NULL;
    ELSE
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

-- 2. Restore 9 Canonical Transition Policies
CREATE POLICY p_students_select_transition ON public.students FOR SELECT TO anon USING (tenant_id = public.current_tenant_id());
CREATE POLICY p_student_attendances_select_transition ON public.student_attendances FOR SELECT TO anon USING (tenant_id = public.current_tenant_id());
CREATE POLICY p_tahfidz_recordings_select_transition ON public.tahfidz_recordings FOR SELECT TO anon USING (tenant_id = public.current_tenant_id());
CREATE POLICY p_tahfidz_halaqahs_select_transition ON public.tahfidz_halaqahs FOR SELECT TO anon USING (tenant_id = public.current_tenant_id());
CREATE POLICY p_rooms_select_transition ON public.rooms FOR SELECT TO anon USING (tenant_id = public.current_tenant_id());
CREATE POLICY p_buildings_select_transition ON public.buildings FOR SELECT TO anon USING (tenant_id = public.current_tenant_id());
CREATE POLICY p_employees_select_transition ON public.employees FOR SELECT TO anon USING (tenant_id = public.current_tenant_id());
CREATE POLICY p_roles_select_transition ON public.roles FOR SELECT TO anon USING (tenant_id IS NULL OR tenant_id = public.current_tenant_id());
CREATE POLICY p_user_accounts_select_transition ON public.user_accounts FOR SELECT TO anon USING (tenant_id = public.current_tenant_id());

-- 3. Drop New Authenticated Policies on 3 Tables
DROP POLICY IF EXISTS p_employees_select ON public.employees;
DROP POLICY IF EXISTS p_employees_manage ON public.employees;
DROP POLICY IF EXISTS p_student_attendances_select ON public.student_attendances;
DROP POLICY IF EXISTS p_student_attendances_manage ON public.student_attendances;
DROP POLICY IF EXISTS p_tahfidz_halaqahs_select ON public.tahfidz_halaqahs;
DROP POLICY IF EXISTS p_tahfidz_halaqahs_manage ON public.tahfidz_halaqahs;

-- 4. Restore phone_wa NOT NULL (Catatan: Hanya berhasil jika tidak ada data NULL baru yang masuk)
ALTER TABLE public.guardians ALTER COLUMN phone_wa SET NOT NULL;

COMMIT;
```

### 8.2 Disaster Recovery Procedure (Off-Git Archive Baseline)
Jika terjadi anomali tak terduga yang merusak state schema/data:
- Baseline data utuh sebelum P0 tersimpan aman di:
  `C:\Users\pc\Documents\KHODIM_SECURE_ARCHIVES\snapshots\snapshot_1789443146426\`
- Script restore terverifikasi:
  `tools/rebuild/restore_snapshot.js`

---

## 9. SCOPE BOUNDARIES — WHAT IS NOT TOUCHED

1. **Zero Data Mutation:** Tidak melakukan `INSERT`, `UPDATE`, atau `DELETE` pada data apa pun di Cloud.
2. **Zero Table Drop/Truncate:** Tidak ada tabel yang di-drop atau dikosongkan.
3. **No Role/Membership Creation:** Tidak membuat default user/role/membership baru.
4. **No Controlled Rebuild / ETL Execution:** Migration ini murni perbaikan keamanan schema & policy, **BUKAN** data migration atau rebuild data santri/wali/pegawai.
5. **No Migration v2 Merging:** Tidak menggabungkan migration v2 (ETL/Data Pipeline) ke dalam P0.

---

## 10. IMPACT ASSESSMENT

| Domain | Impact | Assessment |
|---|---|---|
| **Data Safety** | **NONE (SAFE)** | Tidak ada data yang diubah atau dihapus. Nullability `phone_wa` dilonggarkan, bukan diperketat. |
| **Tenant Isolation** | **STRENGTHENED** | Tidak ada celah default fallback tenant bagi unauthorized/anonymous caller. Multi-tenancy terisolasi ketat. |
| **Auth & Security** | **CRITICAL FIX (PASS)** | Anonim tidak dapat lagi membaca data PII (santri, pegawai, wali) melalui bypass RLS. |
| **Application Runtime** | **REQUIRES AUTH** | Request dari client-side wajib menyertakan valid JWT token untuk membaca data. Anonim diblokir secara benar. |

---

## 11. PROTOCOL STATUS & SIGN-OFF

- **Drafting Officer:** Lead Governance / DevOps Engineering Subagent
- **Review Status:** COMPLETE (v1.1.0) — READY FOR FOUNDER REVIEW
- **Cloud Execution Status:** **NOT AUTHORIZED (LOCKED)**

---
*End of KHODIM_P0_CLOUD_EXECUTION_PROTOCOL_v1.1.md*
