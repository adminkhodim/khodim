# KHODIM.id — SUPABASE IMPLEMENTATION DESIGN v1.1
## PRODUCTION IMPLEMENTATION BLUEPRINT — DESIGN ONLY / STRICT NO EXECUTION

**Document Reference:** KHODIM-SUPABASE-IMP-v1.0  
**Status:** 🔒 LOCKED & APPROVED (FOUNDER / CEO APPROVAL)  
**Approval Date:** September 2026  
**Security Classification:** Highly Confidential / Internal Architecture Specification  
**Author:** Senior Supabase Platform Architect, PostgreSQL Security Architect, Application Security Architect, and Production Deployment Architect  
**Date of Issuance:** September 2026  

---

## 1. Executive Summary

Dokumen ini merupakan **Blueprint Desain Implementasi Teknis (Technical Implementation Blueprint)** untuk platform **KHODIM.id** pada lingkungan Supabase + PostgreSQL. Dokumen ini menerjemahkan secara komprehensif seluruh spesifikasi arsitektur yang telah **LOCKED & APPROVED** pada dokumen pondasi terdahulu menjadi panduan rekayasa implementasi (*implementation engineering blueprint*) yang siap-eksekusi (*implementation-ready*).

Sesuai dengan tata kelola proyek KHODIM.id, workstream ini beroperasi pada tahap **Perancangan Implementasi (Implementation Design Gate)** dan **BUKAN TAHAP EKSEKUSI (NO EXECUTION)**. Tidak ada proyek Supabase live yang diinisiasi, tidak ada perintah DDL/SQL yang dieksekusi ke server, tidak ada migrasi data yang dijalankan, dan tidak ada baris kode aplikasi maupun skrip legacy yang diubah pada fase ini.

### Pilar Teknis Implementasi Utama:
1. **Penerjemahan DDL Bersih (*Zero Semantic Alteration*):** Penempatan 45 tabel fisik kanonikal ke dalam skema `public` Supabase (termasuk `guardian_user_links` per CR-001) dengan mengisolasi dan mengecualikan stub kompatibilitas `auth.users` kompilasi mandiri tanpa mengubah semantik konstrain kunci asing, CHECK, maupun UNIQUE.
2. **Pertahanan Berlapis Multi-Tenancy (*Three-Tier Isolation*):** Integrasi struktural antara denormalisasi fisik `tenant_id uuid NOT NULL`, konstrain kunci asing komposit intra-tenant (`MATCH SIMPLE`), fungsi konteks sesi terpercaya (*trusted session context helpers*), dan kebijakan Row-Level Security (RLS) deklaratif granular.
3. **Penegakan Hybrid Scope C02/C03 (Option E):** Pengawalan ketat terhadap relasi peran (`roles`) dan template notifikasi (`notification_templates`) melalui kombinasi integritas struktural basis data untuk tenant scope dan *Controlled Application Boundary* pra-komit untuk global scope.
4. **Pengendalian Hak Istimewa Mutlak (*Privileged Access Invariant*):** Pembatasan penggunaan kredensial berhak istimewa (`service_role`) hanya untuk kelas pekerja sah (*Authorized Privileged Worker Class*), dengan jaminan bahwa:
   $$\textbf{RLS BYPASS} \neq \textbf{FK BYPASS} \neq \textbf{CHECK BYPASS} \neq \textbf{APPLICATION INVARIANT BYPASS}$$
5. **Kesiapan Migrasi Non-Destruktif (*Deterministic Migration Readiness*):** Penataan batas integrasi koeksistensi dengan sistem legacy (Google Apps Script + Spreadsheets) berdasarkan *Zero Guessing Rule*.

---

## 2. Authority & Governance

### 2.1. Hirarki Otoritas Baseline
Desain implementasi ini tunduk secara mutlak pada 9 (sembilan) artefak otoritas arsitektur yang telah terkunci sebelumnya:

```text
+---------------------------------------------------------------------------------------+
|                       1. ARCHITECTURE BASELINE v1.0.1 (LOCKED)                        |
|                                ADR-001 s.d. ADR-007                                   |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                      2. IMPLEMENTATION PLAN v1.0.1 (LOCKED)                           |
|                      3. LOGICAL DATA MODEL v1.0.1 (LOCKED)                            |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                  4. POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.4 (LOCKED)               |
|                           Otoritas Primer Fisik Basis Data                            |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                     5. POSTGRESQL PRODUCTION DDL v1.0 (LOCKED)                        |
|                     6. DDL VALIDATION REPORT v1.0.1 (LOCKED)                          |
|                     7. DDL FINAL AUTHORIZATION AUDIT v1.0.2 (LOCKED)                  |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                  8. SUPABASE FOUNDATION DESIGN v1.0.1 (LOCKED & APPROVED)             |
|                  9. FINAL FORENSIC CONFORMANCE AUDIT v1.0 (PASS)                      |
+---------------------------------------------------------------------------------------+
                                           |
                                           v
+=======================================================================================+
|                KHODIM_SUPABASE_IMPLEMENTATION_DESIGN_v1.0.md (THIS DOCUMENT)           |
|                Blueprint Teknis Implementasi — Cara Eksekusi (HOW ONLY)               |
+=======================================================================================+
```

### 2.2. Prinsip Pemisahan Trias Tata Kelola
Sistem KHODIM.id menegakkan pemisahan tegas antara tiga domain tata kelola:
- **Architecture (WHAT):** Mendefinisikan apa yang disetujui, batasan sistem, invarian keamanan, dan keputusan relasional fisik. *(Status: LOCKED & APPROVED).*
- **Implementation Design (HOW):** Mendefinisikan bagaimana arsitektur yang terkunci akan diimplementasikan secara teknis (topologi proyek, skrip RLS, fungsi helper, sekuens deployment, skenario pengujian). *(Status: DOKUMEN INI).*
- **Execution (ACTION):** Aktivitas riil memodifikasi infrastruktur, menjalankan migrasi basis data, atau mendeploy kode ke cloud. *(Status: STRICTLY BLOCKED).*

### 2.3. Taksonomi Status Keputusan Implementasi
Setiap keputusan dalam dokumen ini diklasifikasikan menggunakan tag formal:
- 🔒 **LOCKED ARCHITECTURE:** Keputusan fondasi yang terikat langsung pada baseline yang telah disahkan. Dilarang diubah tanpa Change Request formal.
- 🔵 **IMPLEMENTATION DESIGN DECISION:** Keputusan rekayasa teknis yang ditetapkan pada dokumen ini untuk merealisasikan arsitektur.
- 🟡 **PROVISIONAL:** Keputusan transisi operasional yang memiliki jalur evolusi terkontrol di masa depan.
- ⚪ **OPEN / IMPLEMENTATION VALIDATION REQUIRED:** Parameter teknis tingkat rendah yang memerlukan pengujian empiris pada lingkungan staging sebelum deployment produksi.
- ⛔ **ARCHITECTURE CHANGE REQUIRED:** Eskalasi kritis jika ditemukan kebutuhan teknis yang bertentangan dengan baseline terkunci (saat ini: 0 item).

---

## 3. Supabase Project Topology

### 3.1. Topologi Pemisahan Lingkungan (Three-Tier Environment Separation)
Arsitektur runtime KHODIM.id menerapkan isolasi mutlak antara tiga tingkatan lingkungan (*Three-Tier Environment Lifecycle*):

```text
[ Tier 1: Local Development ]
  - Engine: Supabase CLI via local Docker Engine
  - Database: PostgreSQL vanilla container (isolated port 54322)
  - Auth Engine: Local GoTrue emulator
  - Data: Synthetic dummy data / Seeder test cases
  - Secret: Local-only pseudo-secrets (.env.local)
         |
         | (Git PR / CI Pipeline Promotion)
         v
[ Tier 2: Staging / Preview Environment ]
  - Engine: Dedicated Supabase Cloud Project (Staging Organization)
  - Database: Isolated Managed PostgreSQL Instance
  - Auth Engine: Dedicated Staging Supabase Auth
  - Data: Sanitized anonymized pesantren data / Stress testing records
  - Secret: Dedicated Staging Vault / Environment Secrets
         |
         | (Signed Founder Release Gate)
         v
[ Tier 3: Production Environment ]
  - Engine: Enterprise/Production Supabase Project
  - Database: Highly Available Managed PostgreSQL Instance with PITR
  - Auth Engine: Production Supabase Auth Engine
  - Data: Live operational pesantren data (Real-world assets)
  - Secret: Encrypted Production Secret Manager / Isolated CI/CD Runner
```

### 3.2. Matriks Parameter Pemisahan Lingkungan
| Dimensi Topologi | 1. Local Development | 2. Staging / Preview | 3. Production | Klasifikasi |
|---|---|---|---|:---:|
| **Isolasi Proyek** | Container Docker Lokal per Pengembang | Proyek Cloud Terpisah (Staging) | Proyek Cloud Terpisah (Production) | 🔒 LOCKED |
| **Pemisahan Basis Data** | Volume Docker lokal terisolasi | Instance basis data terpisah | Instance basis data terpisah, terenkripsi | 🔒 LOCKED |
| **Otoritas Otentikasi** | GoTrue lokal (mock SMTP / auto-confirm) | Supabase Auth Staging (isolated users) | Supabase Auth Production (live users) | 🔒 LOCKED |
| **Koneksi Pooling** | Supavisor lokal (pooler port 54329) | Supavisor Staging (Transaction Mode) | Supavisor Production (Session & Transaction) | 🔵 IMPL DECISION |
| **Manajemen Rahasia** | `.env.local` (tidak dikomit ke Git) | GitHub Actions Secrets (Staging env) | Production Secrets Vault / IAM Protected | 🔵 IMPL DECISION |
| **Karakteristik Data** | Data dummy seeder (`seed.sql`) | Data anonim tersanitasi pengujian | Data operasional riil pesantren | 🔒 LOCKED |
| **Tingkat Komputasi** | Komputasi lokal workstation | Sesuai kebutuhan beban staging | Sizing kapasitas terukur produksi | ⚪ IMPL VALIDATION REQ |

---

## 4. Database Deployment Design

### 4.1. Pra-Syarat Validasi Pra-Terbang (Preflight Validation)
Sebelum berkas DDL diterapkan ke lingkungan target apa pun, sekuens preflight otomatis wajib dijalankan:
1. **Engine Version Check:** Memastikan mesin basis data target adalah PostgreSQL 15.x atau 16.x yang kompatibel penuh dengan ANSI SQL dan ekstensi `pgcrypto`.
2. **Clean State Verification:** Memastikan skema `public` bersih dari tabel bentukan non-standar, atau menjalankan skrip verifikasi dependensi pada basis data yang telah terpasang.
3. **Extension Prerequisite Check:** Memastikan pengguna instalasi (`postgres` atau role berhak superuser) memiliki izin untuk mengaktifkan ekstensi `pgcrypto`.
4. **Auth Schema Pre-existence Check:** Memastikan bahwa skema `auth` dan tabel `auth.users` telah disediakan oleh Supabase Auth Engine sebelum tabel internal skema `public` dibuat.

### 4.2. Urutan Dependensi Objek Fisik Basis Data
Penerapan DDL produksi wajib mengikuti grafik asiklik terarah (*Directed Acyclic Graph* - DAG) 14 tingkat dependensi:

```text
Level 0:  [Extensions: pgcrypto]
            |
Level 1:  [External Managed Authority: auth.users] (Existing in Supabase)
            |
Level 2:  [Helper Functions: set_updated_at_timestamp()]
            |
Level 3:  [Tenancy Root: tenants]
            |
Level 4:  [Identity Bridge & Profiles: user_identities, tenant_profiles]
            |
Level 5:  [Core Identity & Catalog: user_accounts, permissions, roles, academic_periods]
            |
Level 6:  [RBAC Junction & Memberships: role_permissions, tenant_memberships, session_boundaries]
            |
Level 7:  [Master Data Pesantren: students, guardians, buildings, admission_waves, regulations, employees]
            |
Level 8:  [Relasi & Pemetaan: student_guardians, guardian_user_links, rooms, employee_user_links, sanction_thresholds, notification_templates]
            |
Level 9:  [Penugasan & Penerimaan: student_room_assignments, admission_applicants, activity_schedules, attendance_policies]
            |
Level 10: [Operasional Harian: student_mutations, student_violations, student_permissions, student_health_records, tahfidz_session_configs, tahfidz_halaqahs, announcements]
            |
Level 11: [Pencatatan Spesifik: student_attendances, tahfidz_halaqah_members, tahfidz_targets, billing_invoices]
            |
Level 12: [Transaksi Keuangan & Setoran: tahfidz_recordings, billing_payments, cash_transactions, notification_messages]
            |
Level 13: [Alumni & Audit System: alumni_profiles, alumni_legalizations, audit_logs, security_alerts]
```

### 4.3. Penanganan Kegagalan & Batas Rollback (Rollback Boundaries)
- **Deployment Transaction Wrapper:** Seluruh pernyataan DDL kanonikal dibungkus dalam blok transaksi tunggal (`BEGIN ... COMMIT`).
- **Atomic Failure:** Jika salah satu konstrain FK, CHECK, UNIQUE, atau indeks gagal dikompilasi, transaksi otomatis di-rollback secara utuh (`ROLLBACK`), mengembalikan basis data ke kondisi awal tanpa meninggalkan skema setengah jadi.
- **Post-Deployment Graph Audit:** Setelah komit berhasil, query verifikasi integritas dijalankan untuk memastikan tepat 45 tabel kanonikal, 81 foreign key, 49 check constraint, 50 unique constraint, dan 30 indeks terpasang 100%.

---

## 5. DDL Packaging Boundary

### 5.1. Pemisahan Tiga Lapisan Naskah DDL
Untuk menjamin tidak ada perubahan semantik terhadap DDL kanonikal yang telah disahkan, proses rekayasa membedakan secara tegas:
- **Lapisan A: Approved Standalone DDL (`KHODIM_POSTGRESQL_PRODUCTION_DDL_v1.0.sql`)**  
  Naskah master tidak boleh dimodifikasi satu karakter pun. Naskah ini berfungsi sebagai baseline referensi dan pengujian pada vanilla PostgreSQL CI.
- **Lapisan B: Supabase Deployment Packaging (`supabase/migrations/20260910000000_khodim_core_schema.sql`)**  
  Berkas migrasi resmi yang dipaketkan untuk Supabase CLI. Berisi naskah DDL Kanonikal setelah menerapkan *Exclusion Boundary* terhadap stub kompatibilitas mandiri.
- **Lapisan C: Environment-Specific Transformations**  
  Pemberian hak akses grant ke role Supabase (`anon`, `authenticated`, `service_role`) yang dikelola pada berkas migrasi terpisah (`20260910000001_khodim_grants.sql`).

### 5.2. Pembuktian Ketiadaan Perubahan Semantik (*Proof of Zero Semantic Change*)
| Elemen Skema | DDL Mandiri (v1.0) | Paket Migrasi Supabase | Evaluasi Semantik |
|---|---|---|:---:|
| **Jumlah Tabel Kanonikal** | 45 Tabel Skema `public` | 45 Tabel Skema `public` | Identik 100% (termasuk `guardian_user_links`) |
| **Kolom & Tipe Data** | Tipe data standar ANSI / PostgreSQL | Tipe data standar ANSI / PostgreSQL | Identik 100% |
| **Foreign Keys** | 81 Konstrain Kunci Asing | 81 Konstrain Kunci Asing | Identik 100% (+2 FK komposit pada `guardian_user_links`) |
| **CHECK Constraints** | 49 Konstrain CHECK | 49 Konstrain CHECK | Identik 100% |
| **UNIQUE Constraints** | 50 Konstrain UNIQUE | 50 Konstrain UNIQUE | Identik 100% (+2 UNIQUE pada `guardian_user_links`) |
| **Explicit Indexes** | 29 Indeks (23 btree + 6 partial) | 29 Indeks (23 btree + 6 partial) | Identik 100% |
| **Trigger Maintenance** | 7 Trigger `updated_at` | 7 Trigger `updated_at` | Identik 100% |
| **auth.users Stub** | 1 Tabel Stub Skema `auth` | Dikecualikan (Merujuk auth riil) | Terisolasi Sesuai Desain |

---

## 6. auth.users Boundary

### 6.1. Mekanisme Pengecualian Stub Kompatibilitas
Pada naskah DDL mandiri, baris 28–32 mendefinisikan stub:
```sql
-- [STANDALONE STUB TO BE EXCLUDED IN SUPABASE PACKAGING]
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth.users (
    id uuid NOT NULL PRIMARY KEY
);
```
Pada saat packaging migrasi Supabase:
1. **Aturan Pengecualian:** Blok pernyataan di atas **DIHAPUS SECARA TOTAL** dari berkas migrasi Supabase CLI.
2. **Koneksi Foreign Key Asli:** Pernyataan pembuatan tabel `user_identities` tetap dipertahankan persis seperti aslinya:
```sql
CREATE TABLE user_identities (
    id uuid NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT pk_user_identities PRIMARY KEY (id),
    CONSTRAINT fk_user_identities_auth_user FOREIGN KEY (id)
        REFERENCES auth.users (id) ON DELETE CASCADE
);
```
3. **Resolusi Mesin Supabase:** Mesin PostgreSQL Supabase secara otomatis mengarahkan konstrain kunci asing `fk_user_identities_auth_user` ke tabel fisik `auth.users` yang dikelola oleh GoTrue / Supabase Auth Engine.

---

## 7. Extensions / Functions / Triggers

### 7.1. Ekstensi: `pgcrypto`
- **Tujuan:** Menyediakan fungsi generasi UUID sintetis kriptografis (`gen_random_uuid()`) untuk primary key seluruh entitas operasional.
- **Sintaks Deployment:**
```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;
```
*Catatan Supabase:* Pada Supabase, ekstensi dianjurkan diinstal pada skema `extensions`. Search path skema `public` secara default menyertakan `extensions`. [🔵 IMPL DECISION]

### 7.2. Fungsi Trigger: `set_updated_at_timestamp()`
- **Tujuan:** Memelihara stempel waktu `updated_at` secara otomatis dan andal pada mesin database saat operasi `UPDATE` terjadi (PDD-20).
- **Sintaks DDL Terotorisasi:**
```sql
CREATE OR REPLACE FUNCTION public.set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### 7.3. Tujuh Trigger `updated_at` Kanonikal
Tepat 7 (tujuh) trigger kanonikal dipasang sesuai DDL v1.0 yang terkunci:
1. `trg_tenants_updated_at` ON `tenants`
2. `trg_tenant_profiles_updated_at` ON `tenant_profiles`
3. `trg_user_accounts_updated_at` ON `user_accounts`
4. `trg_students_updated_at` ON `students`
5. `trg_guardians_updated_at` ON `guardians`
6. `trg_employees_updated_at` ON `employees`
7. `trg_billing_invoices_updated_at` ON `billing_invoices`

*Rollback Implication:* Jika migrasi diulang, `DROP TRIGGER IF EXISTS ...` dan `DROP FUNCTION IF EXISTS ...` dijalankan secara asiklik. Tidak ada fungsi atau trigger baru yang ditambahkan di luar daftar terotorisasi ini.

---

## 8. Authentication Implementation

### 8.1. Alur Relasional Subjek Lengkap
Otentikasi dan resolusi keanggotaan pengguna mengalir melalui 5 tingkatan entitas terisolasi:

```text
[ 1. Supabase Auth ]
      auth.users (id: UUID, email, encrypted_password, raw_app_meta_data)
           |
           | (1:1 ON DELETE CASCADE)
           v
[ 2. Global Identity Bridge ]
      public.user_identities (id: UUID == auth.users.id)
           |
           | (1:N via identity_id ON DELETE SET NULL)
           v
[ 3. Local Tenant Account ]
      public.user_accounts (id: UUID, tenant_id: UUID, identity_id: UUID, full_name, phone)
           |
           | (1:N intra-tenant)
           v
[ 4. Tenant Membership ]
      public.tenant_memberships (tenant_id: UUID, user_id: UUID, assigned_role_id: UUID, membership_status)
           |
           | (C02 Option E Resolution)
           v
[ 5. Authorization / RBAC ]
      public.roles -> public.role_permissions -> public.permissions (code)
```

### 8.2. Siklus Hidup Akun & Status Penonaktifan
- **Onboarding Pengguna Baru:**
  1. Pengguna mendaftar melalui alur undangan (*invitation flow*) atau registrasi terverifikasi.
  2. Akun dibuat pada `auth.users`.
  3. Baris jembatan pada `public.user_identities` disisipkan secara atomik (via trigger Auth Hook atau Server Action terkontrol).
  4. Akun profil `public.user_accounts` ditautkan dengan `identity_id`.
  5. Keanggotaan `public.tenant_memberships` diterbitkan dengan status `ACTIVE`.
- **Penonaktifan / Pemblokiran Pengguna:**
  1. **Tingkat Tenant (Soft Revocation):** Memperbarui `tenant_memberships.membership_status = 'REVOKED'`. Pengguna seketika kehilangan visibilitas kueri terhadap data tenant tersebut tanpa menghapus akun personal.
  2. **Tingkat Global (Hard Block):** Memperbarui status `banned_until` pada `auth.users` melalui Supabase Admin API. Token sesi ditolak di gerbang gateway.
- **Koeksistensi Kredensial Lama (*Legacy Credential Cutover*):**
  - Akun santri/wali hasil impor Google Sheets dibuat di `user_accounts` dengan `identity_id = NULL`.
  - Saat santri/wali melakukan login perdana, mereka melalui alur **Claim Account** via verifikasi nomor WhatsApp/Email operasional yang terdaftar.
  - Setelah verifikasi berhasil, akun `auth.users` diterbitkan dan `user_accounts.identity_id` diperbarui mengait ke `user_identities.id` baru.
  - Prinsip **Zero Guessing Rule** dipatuhi: tidak ada pembuatan kata sandi tebakan massal. [🔒 LOCKED]

---

## 9. Session / JWT Design

### 9.1. Pemisahan Informasi Sesi: Identitas vs Keanggotaan vs Otorisasi
Sistem KHODIM.id menegaskan bahwa payload JSON Web Token (JWT) Supabase Auth **BUKAN MERUPAKAN OTORITAS TUNGGAL BISNIS KHODIM**.
Otoritas kebenaran keanggotaan dan izin tetap berada pada skema basis data relasional.

```text
+---------------------------------------------------------------------------------------+
|                                    JWT PAYLOAD CLAIMS                                 |
|  - sub: auth.users.id (Identity Authority)                                            |
|  - email: user email                                                                  |
|  - app_metadata: { provider: 'email', ... }                                           |
|  - user_metadata: { ... }                                                             |
+---------------------------------------------------------------------------------------+
                                           |
                    (Bukan penentu mutlak hak akses bisnis!)
                                           |
                                           v
+---------------------------------------------------------------------------------------+
|                           DATABASE MEMBERSHIP & RBAC RESOLUTION                       |
|  - active_tenant_id: Di-resolve melalui header/session context terpercaya            |
|  - tenant_memberships: Divalidasi via status 'ACTIVE'                                  |
|  - assigned_role_id: Menentukan peran aktif di tenant tersebut                       |
|  - permissions: Di-query secara deklaratif atau di-cache pada sesi server             |
+---------------------------------------------------------------------------------------+
```

### 9.2. Strategi Penanganan Perubahan Peran & Keanggotaan
1. **Pencabutan Keanggotaan (*Membership Revocation*):**
   - Saat admin mengubah `tenant_memberships.membership_status = 'REVOKED'`, kueri RLS pengguna pada tenant tersebut **SEKETIKA GAGAL** (menghasilkan 0 baris), meskipun JWT pengguna masih belum kedaluwarsa (*immediate fail-closed*).
2. **Perubahan Peran (*Role Reassignment*):**
   - Perubahan `assigned_role_id` langsung terbaca pada kueri berikutnya karena evaluasi izin memeriksa tabel relasional `tenant_memberships` atau sesi server terkelola.
3. **Session Refresh & Invalidation:**
   - Client mengelola refresh token standar GoTrue (biasanya rotasi setiap 1 jam).
   - Penonaktifan akun global dilakukan via pembatalan sesi Supabase Auth (`auth.admin.signOut(userId, 'global')`).

---

## 10. Tenant Context

### 10.1. Prinsip Invariant Konteks Tenant
$$\text{INVARIANT:} \quad \textbf{NO VALID TENANT CONTEXT} \implies \textbf{NO ORDINARY TENANT DATA ACCESS}$$

Setiap kueri pengguna biasa ke tabel operasional pesantren yang memiliki kolom `tenant_id` wajib dievaluasi terhadap konteks tenant aktif yang sah. Kueri tanpa konteks tenant menghasilkan himpunan data kosong (*empty resultset*).

### 10.2. Perbandingan Pendekatan Pembentukan Konteks Tenant
| Dimensi Evaluasi | Opsi A: Pure JWT Custom Claims | Opsi B: Database Session Parameter (`set_config`) | Opsi C: Database Helper via Active Membership Lookup (Rekomendasi) |
|---|---|---|---|
| **Mekanisme** | Menyuntikkan `tenant_id` ke dalam JWT claim via Supabase Auth Hook | Mengatur `current_setting('app.current_tenant_id')` pada setiap koneksi | Mengambil `tenant_id` dari parameter request/header yang divalidasi silang terhadap `tenant_memberships` |
| **Keandalan Saat Status Berubah** | Rentan (*stale token* hingga token di-refresh) | Aman selama transaction-scoped, namun rentan pada pooler mode transaction | **Sangat Andal (Real-time DB consistency)** |
| **Kesesuaian Pooling** | Sangat Cocok | Memerlukan `SET LOCAL` per transaksi | **Sangat Cocok (Stateless)** |
| **Overhead Kueri** | Rendah (hanya membaca klaim JSON) | Sangat Rendah | Sedang (dapat dioptimalkan via CTE/Index Lookup) |
| **Keputusan Implementasi** | 🔵 Didukung sebagai petunjuk client | ⚪ Ditolak untuk koneksi pooler umum | 🔒 **RECOMMENDED PRIMARY MECHANISM** |

### 10.3. Alur Pergantian Tenant (*Tenant Switching Flow*)
Bagi pengguna multi-tenant (misal: orang tua dengan santri di dua pesantren berbeda):
1. Pengguna memilih tenant aktif pada antarmuka aplikasi.
2. Server Next.js memvalidasi bahwa `auth.users.id` -> `user_identities.id` -> `user_accounts` memiliki baris pada `tenant_memberships` dengan `tenant_id = target_tenant_id` dan status `ACTIVE`.
3. Jika valid, Server menetapkan cookie sesi/header `x-khodim-tenant-id`.
4. Setiap panggilan API menyertakan header ini dan divalidasi ulang oleh fungsi pembantu RLS sebelum kueri dieksekusi.

---

## 11. RLS Implementation Design

### 11.1. Blueprint Kebijakan RLS Granular
Seluruh 45 tabel fisik kanonikal dilindungi oleh Row-Level Security (termasuk `guardian_user_links` per CR-001). RLS **TIDAK MENGGUNAKAN SATU KEBIJAKAN GLOBAL PUKUL RATA**, melainkan disesuaikan dengan karakteristik semantik domain data:

#### Kluster 1: Tenancy & Profil Institusi (`tenants`, `tenant_profiles`)
```sql
-- Tabel: tenant_profiles
ALTER TABLE public.tenant_profiles ENABLE ROW LEVEL SECURITY;

-- SELECT: Anggota aktif tenant dapat membaca profil institusinya
CREATE POLICY p_tenant_profiles_select ON public.tenant_profiles
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id());

-- UPDATE: Hanya admin tenant yang berhak mengubah profil institusi
CREATE POLICY p_tenant_profiles_update ON public.tenant_profiles
    FOR UPDATE TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('tenant:profile:update')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('tenant:profile:update')
    );

-- INSERT & DELETE: Ditolak mutlak untuk koneksi pengguna biasa
```

#### Kluster 2: Identitas & Akun Pengguna (`user_identities`, `user_accounts`, `tenant_memberships`)
```sql
-- Tabel: user_identities
ALTER TABLE public.user_identities ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_user_identities_select ON public.user_identities
    FOR SELECT TO authenticated
    USING (id = auth.uid());

-- Tabel: user_accounts
ALTER TABLE public.user_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_user_accounts_select ON public.user_accounts
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            identity_id = auth.uid() 
            OR public.has_permission('user:account:read')
        )
    );

CREATE POLICY p_user_accounts_update ON public.user_accounts
    FOR UPDATE TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            identity_id = auth.uid() 
            OR public.has_permission('user:account:update')
        )
    )
    WITH CHECK (tenant_id = public.current_tenant_id());

-- Tabel: tenant_memberships (C02 Boundary)
ALTER TABLE public.tenant_memberships ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_tenant_memberships_select ON public.tenant_memberships
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            user_id IN (SELECT ua.id FROM public.user_accounts ua WHERE ua.identity_id = auth.uid())
            OR public.has_permission('tenant:membership:read')
        )
    );

CREATE POLICY p_tenant_memberships_admin_manage ON public.tenant_memberships
    FOR ALL TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('tenant:membership:manage')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('tenant:membership:manage')
    );
```

#### Kluster 3: Katalog Peran & Izin Hibrida (`roles`, `permissions`, `role_permissions`)
```sql
-- Tabel: permissions (Kamus Global, read-only untuk pengguna)
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_permissions_read_all ON public.permissions
    FOR SELECT TO authenticated USING (true);

-- Tabel: roles (Hibrida: Global tenant_id IS NULL, Lokal tenant_id NOT NULL)
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_roles_select ON public.roles
    FOR SELECT TO authenticated
    USING (
        tenant_id IS NULL 
        OR tenant_id = public.current_tenant_id()
    );

CREATE POLICY p_roles_custom_insert ON public.roles
    FOR INSERT TO authenticated
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('role:manage')
    );

CREATE POLICY p_roles_custom_update ON public.roles
    FOR UPDATE TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('role:manage')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('role:manage')
    );

-- Tabel: role_permissions
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_role_permissions_select ON public.role_permissions
    FOR SELECT TO authenticated
    USING (
        role_id IN (
            SELECT r.id FROM public.roles r 
            WHERE r.tenant_id IS NULL OR r.tenant_id = public.current_tenant_id()
        )
    );
```

#### Kluster 4: Kesantrian, Wali, & Asrama (`students`, `guardians`, `student_guardians`, `guardian_user_links`, `buildings`, `rooms`, `student_room_assignments`)
```sql
-- Tabel: students
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_students_select ON public.students
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('student:read_all')
            OR id IN (
                SELECT sg.student_id FROM public.student_guardians sg
                JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
                JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
                JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

CREATE POLICY p_students_insert_update ON public.students
    FOR ALL TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('student:manage')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('student:manage')
    );

-- Tabel: guardians
ALTER TABLE public.guardians ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_guardians_select ON public.guardians
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('student:guardian:read')
            OR id IN (
                SELECT gul.guardian_id FROM public.guardian_user_links gul
                JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

CREATE POLICY p_guardians_manage ON public.guardians
    FOR ALL TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('student:guardian:manage')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('student:guardian:manage')
    );

-- Tabel: student_guardians
ALTER TABLE public.student_guardians ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_student_guardians_select ON public.student_guardians
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('student:guardian:read')
            OR guardian_id IN (
                SELECT gul.guardian_id FROM public.guardian_user_links gul
                JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

CREATE POLICY p_student_guardians_manage ON public.student_guardians
    FOR ALL TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('student:guardian:manage')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('student:guardian:manage')
    );

-- Tabel: guardian_user_links (CR-001 Canonical Table #45)
ALTER TABLE public.guardian_user_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_guardian_user_links_select ON public.guardian_user_links
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('student:guardian:read')
            OR user_account_id IN (
                SELECT ua.id FROM public.user_accounts ua
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

CREATE POLICY p_guardian_user_links_manage ON public.guardian_user_links
    FOR ALL TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('student:guardian:manage')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('student:guardian:manage')
    );

-- Tabel: student_room_assignments
ALTER TABLE public.student_room_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_student_room_assignments_select ON public.student_room_assignments
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('facility:room:read')
            OR student_id IN (
                SELECT sg.student_id FROM public.student_guardians sg
                JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
                JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
                JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

CREATE POLICY p_student_room_assignments_manage ON public.student_room_assignments
    FOR ALL TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('facility:room:manage')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('facility:room:manage')
    );
```

#### Kluster 5: Kedisiplinan, Kesehatan, & Akademik (`student_violations`, `student_permissions`, `student_health_records`, `tahfidz_recordings`)
```sql
-- Tabel: student_violations
ALTER TABLE public.student_violations ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_violations_select ON public.student_violations
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('discipline:violation:read')
            OR student_id IN (
                SELECT sg.student_id FROM public.student_guardians sg
                JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
                JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
                JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

-- Tabel: student_health_records
ALTER TABLE public.student_health_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_health_records_select ON public.student_health_records
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('health:record:read')
            OR student_id IN (
                SELECT sg.student_id FROM public.student_guardians sg
                JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
                JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
                JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

-- Tabel: tahfidz_recordings (Append-Only Mutabaah)
ALTER TABLE public.tahfidz_recordings ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_tahfidz_select ON public.tahfidz_recordings
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('tahfidz:record:read')
            OR student_id IN (
                SELECT sg.student_id FROM public.student_guardians sg
                JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
                JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
                JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

CREATE POLICY p_tahfidz_insert ON public.tahfidz_recordings
    FOR INSERT TO authenticated
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('tahfidz:record:create')
    );
```

#### Kluster 6: Keuangan SPP & Kas (`billing_invoices`, `billing_payments`, `cash_transactions`)
```sql
-- Tabel: billing_invoices
ALTER TABLE public.billing_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_invoices_select ON public.billing_invoices
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.has_permission('finance:invoice:read')
            OR student_id IN (
                SELECT sg.student_id FROM public.student_guardians sg
                JOIN public.guardians g ON g.id = sg.guardian_id AND g.tenant_id = sg.tenant_id
                JOIN public.guardian_user_links gul ON gul.guardian_id = g.id AND gul.tenant_id = g.tenant_id
                JOIN public.user_accounts ua ON ua.id = gul.user_account_id AND ua.tenant_id = gul.tenant_id
                WHERE ua.identity_id = auth.uid() AND ua.tenant_id = public.current_tenant_id()
            )
        )
    );

-- Transaksi Keuangan: Penulisan mutlak melalui Controlled Server Actions / Financial Worker
CREATE POLICY p_invoices_manage ON public.billing_invoices
    FOR ALL TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('finance:invoice:manage')
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('finance:invoice:manage')
    );
```

#### Kluster 7: Komunikasi & Notifikasi Hibrida (`notification_templates`, `notification_messages`)
```sql
-- Tabel: notification_templates (C03 Boundary)
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_notification_templates_select ON public.notification_templates
    FOR SELECT TO authenticated
    USING (
        tenant_id IS NULL 
        OR tenant_id = public.current_tenant_id()
    );

-- Tabel: notification_messages
ALTER TABLE public.notification_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_notification_messages_select ON public.notification_messages
    FOR SELECT TO authenticated
    USING (tenant_id = public.current_tenant_id());
```

#### Kluster 8: Audit & Security Telemetry (`audit_logs`, `security_alerts`)
```sql
-- Tabel: audit_logs (Append-Only Mutlak)
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_audit_logs_select ON public.audit_logs
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('audit:read')
    );

-- Tidak ada policy INSERT/UPDATE/DELETE untuk role authenticated.
-- Penulisan audit_logs murni melalui fungsi trigger atau service_role berwenang.

-- Tabel: security_alerts
ALTER TABLE public.security_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY p_security_alerts_select ON public.security_alerts
    FOR SELECT TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('security:alert:read')
    );

CREATE POLICY p_security_alerts_update ON public.security_alerts
    FOR UPDATE TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND public.has_permission('security:alert:manage')
    )
    WITH CHECK (tenant_id = public.current_tenant_id());
```

---

## 12. RLS Context Mechanism

### 12.1. Desain Fungsi Pembantu RLS (`Helper Functions`)
Untuk menjaga performa dan keamanan kueri, RLS mengandalkan fungsi pembantu dengan atribut `SECURITY DEFINER` yang berjalan pada skema `public` dengan `search_path = public, pg_temp`:

```sql
-- Fungsi 1: Resolusi Tenant Aktif dari Header / Sesi Aplikasi
CREATE OR REPLACE FUNCTION public.current_tenant_id()
RETURNS uuid AS $$
DECLARE
    v_tenant_id text;
    v_tenant_uuid uuid;
BEGIN
    -- 1. Baca dari custom request header (PostgREST request.headers)
    v_tenant_id := current_setting('request.headers', true)::json->>'x-khodim-tenant-id';
    
    IF v_tenant_id IS NULL OR v_tenant_id = '' THEN
        -- Fallback: baca dari app context terisolasi jika diset
        v_tenant_id := current_setting('app.current_tenant_id', true);
    END IF;
    
    IF v_tenant_id IS NULL OR v_tenant_id = '' THEN
        RETURN NULL; -- Fail-closed: kueri otomatis menghasilkan 0 baris
    END IF;
    
    BEGIN
        v_tenant_uuid := v_tenant_id::uuid;
    EXCEPTION WHEN OTHERS THEN
        RETURN NULL; -- Mencegah error casting dan memicu fail-closed
    END;
    
    -- Validasi apakah user terotentikasi memiliki keanggotaan ACTIVE pada tenant ini
    IF NOT EXISTS (
        SELECT 1 FROM public.tenant_memberships tm
        JOIN public.user_accounts ua ON ua.id = tm.user_id
        WHERE tm.tenant_id = v_tenant_uuid
          AND ua.identity_id = auth.uid()
          AND tm.membership_status = 'ACTIVE'
    ) THEN
        RETURN NULL; -- Tolak akses lintas-tenant tanpa keanggotaan aktif
    END IF;

    RETURN v_tenant_uuid;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- Fungsi 2: Pengecekan Izin Pengguna pada Tenant Aktif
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
```

---

## 13. RBAC Implementation

### 13.1. Model Resolusi Peran & Izin Terverifikasi
Resolusi otorisasi mengikuti jalur relasional normal:
$$\text{auth.uid()} \xrightarrow{\text{1:1}} \text{user_identities} \xrightarrow{\text{1:N}} \text{user_accounts} \xrightarrow{\text{Intra-Tenant}} \text{tenant_memberships} \xrightarrow{\text{C02}} \text{roles} \xrightarrow{\text{M:N}} \text{role_permissions} \xrightarrow{} \text{permissions}$$

### 13.2. Preservasi Baseline: Single Active Role
- Dokumen mempertahankan **Single Active Role** (`assigned_role_id`) per keanggotaan institusi sebagai model baseline resmi yang terverifikasi.
- Skenario multi-role simultan tetap berada pada status 🟡 **PROVISIONAL** dan tidak diterapkan pada rilis v1.0 guna mencegah kompleksitas eskalasi hak akses (*privilege creep*).

### 13.3. Strategi Caching & Invalidation
- **Client/Presentation Cache:** Next.js Server Session menyimpan array izin (`permissions: string[]`) yang di-query saat awal otentikasi.
- **Cache TTL & Invalidation:**
  - TTL Sesi Maksimal: 15 menit.
  - Invalidation Triggers: Saat `tenant_memberships` diperbarui via Server Action, cookie sesi ditandai kedaluwarsa (`revalidatePath('/')`).
  - Fail-Closed Check: Pada mutasi kritis (keuangan, mutasi santri, perubahan status izin), lapisan domain service melakukan evaluasi ulang langsung ke basis data tanpa mempercayai cache sesi client.

---

## 14. C02 Role Implementation (Option E Audit)

### 14.1. Audit Spesifikasi Kolom C02 pada `tenant_memberships`
- `assigned_role_id uuid NOT NULL`
- `assigned_role_tenant_id uuid` (Bisa NULL untuk Global Role, atau NOT NULL untuk Tenant Custom Role)

### 14.2. Matriks Pertahanan 5 Lapis C02
| Lapis | Komponen / Mekanisme | Status Evaluasi Basis Data | Yang Terjadi Saat Scope NULL | Yang Terjadi Saat Scope NOT NULL |
|:---:|---|---|---|---|
| **1** | `fk_tenant_memberships_role_exist` | Single-column FK ke `roles(id)` | **Wajib Valid (Role ada)** | **Wajib Valid (Role ada)** |
| **2** | `fk_tenant_memberships_role_scope` | Composite FK (`MATCH SIMPLE`) | Diabaikan mesin Postgres | Wajib cocok persis dengan `roles(id, tenant_id)` |
| **3** | `chk_tenant_memberships_role_scope`| CHECK (`assigned_role_tenant_id IS NULL OR assigned_role_tenant_id = tenant_id`) | Lolos (`NULL IS NULL`) | Wajib sama persis dengan `tenant_id` keanggotaan |
| **4** | Target UNIQUE Constraints | `uq_roles_id_tenant` | Dijamin unik secara global | Dijamin unik per tenant |
| **5** | **Controlled Application Boundary** | Validasi Pra-Komit Server | **WAJIB MEMVALIDASI: `roles.tenant_id IS NULL`** | Memvalidasi `roles.tenant_id = tenant_id` |

### 14.3. Logika Kode Penegakan Pra-Komit C02 (Write-Path Audit)
Pada lapisan layanan aplikasi (Server Action / Controlled Service Module):
```typescript
async function validateAndAssignRole(tenantId: string, roleId: string, client: SupabaseClient) {
    // 1. Ambil metadata peran target
    const { data: role, error } = await client
        .from('roles')
        .select('id, tenant_id')
        .eq('id', roleId)
        .single();
        
    if (error || !role) {
        throw new Error('SECURITY_VIOLATION: Target role does not exist');
    }
    
    // 2. Evaluasi Scope Hybrid
    let assignedRoleTenantId: string | null = null;
    
    if (role.tenant_id === null) {
        // PERAN GLOBAL: Tetapkan scope NULL (Dikawal oleh Application Boundary)
        assignedRoleTenantId = null;
    } else if (role.tenant_id === tenantId) {
        // PERAN TENANT LOKAL: Tetapkan scope sesuai tenant_id
        assignedRoleTenantId = tenantId;
    } else {
        // PELANGGARAN KERAS: Mencoba menetapkan peran dari tenant lain!
        throw new Error('CROSS_TENANT_VIOLATION: Attempted to assign role from foreign tenant');
    }
    
    return { assignedRoleId: role.id, assignedRoleTenantId };
}
```

---

## 15. C03 Template Implementation (Option E Audit)

### 15.1. Audit Spesifikasi Kolom C03 pada `notification_messages`
- `template_id uuid` (Bisa NULL untuk pesan ad-hoc bebas template)
- `template_tenant_id uuid` (Bisa NULL untuk Global Template atau Ad-hoc)

### 15.2. Matriks Pertahanan 6 Lapis C03
| Lapis | Komponen / Mekanisme | Skenario Ad-Hoc | Skenario Global Template | Skenario Tenant Template |
|:---:|---|---|---|---|
| **1** | `fk_notification_messages_tpl_exist` | Lolos (karena `template_id` NULL) | Wajib Valid (Template ada) | Wajib Valid (Template ada) |
| **2** | `fk_notification_messages_tpl_scope` | Diabaikan mesin Postgres | Diabaikan mesin Postgres | Wajib cocok dengan `templates(id, tenant_id)` |
| **3** | `chk_notification_messages_scope` | Lolos | Lolos (`NULL IS NULL`) | Wajib `template_tenant_id = tenant_id` |
| **4** | `chk_notification_messages_consistency` | Lolos (`NULL AND NULL`) | Lolos (`template_id NOT NULL`) | Lolos (`template_id NOT NULL`) |
| **5** | Target UNIQUE Constraints | N/A | Unik secara global | Unik per tenant |
| **6** | **Controlled Application Boundary** | Lolos (Bebas template) | **WAJIB MEMVALIDASI: `templates.tenant_id IS NULL`** | Memvalidasi `templates.tenant_id = tenant_id` |

### 15.3. Logika Kode Penegakan Pra-Komit C03 (Write-Path Audit)
```typescript
async function validateAndPrepareNotificationMessage(tenantId: string, templateId: string | null, client: SupabaseClient) {
    if (templateId === null) {
        return { templateId: null, templateTenantId: null }; // Pesan ad-hoc
    }
    
    const { data: tpl, error } = await client
        .from('notification_templates')
        .select('id, tenant_id')
        .eq('id', templateId)
        .single();
        
    if (error || !tpl) {
        throw new Error('SECURITY_VIOLATION: Referenced notification template does not exist');
    }
    
    if (tpl.tenant_id === null) {
        // GLOBAL TEMPLATE: Scope wajib NULL
        return { templateId: tpl.id, templateTenantId: null };
    } else if (tpl.tenant_id === tenantId) {
        // TENANT TEMPLATE: Scope wajib sama dengan tenant_id pesan
        return { templateId: tpl.id, templateTenantId: tenantId };
    } else {
        // PELANGGARAN KERAS: Template milik tenant lain
        throw new Error('CROSS_TENANT_VIOLATION: Attempted to use template belonging to another tenant');
    }
}
```

---

## 16. Controlled Application Boundary

### 16.1. Taksonomi Akses Operasi: Direct RLS vs Server Action vs Privileged Worker
Sistem KHODIM.id menerapkan prinsip DEC-13 (Controlled Application Boundary) secara pragmatis dan seimbang, menolak dogma ekstrem "semua baca langsung" ataupun "semua tulis via API":

```text
+---------------------------------------------------------------------------------------------------+
|  1. DIRECT RLS ACCESS (Client PostgREST API)                                                      |
|  - Karakteristik: Kueri baca mandiri (Self-service Read) yang telah sepenuhnya aman via RLS.     |
|  - Contoh: Santri membaca profil kamar miliknya, wali melihat mutabaah hafalan anaknya,          |
|    staf membaca jadwal pelajaran.                                                                 |
+---------------------------------------------------------------------------------------------------+
                                                 |
                                                 v
+---------------------------------------------------------------------------------------------------+
|  2. CONTROLLED SERVER ACTIONS / DOMAIN SERVICES (Next.js Server Side)                             |
|  - Karakteristik: Mutasi transaksional multi-tabel, evaluasi integritas hybrid C02/C03,          |
|    perubahan status akun, dan penerbitan transaksi keuangan.                                      |
|  - Menjalankan kueri atas nama pengguna terotentikasi di bawah konteks scoped client.             |
|  - Menegakkan validasi bisnis pra-komit sebelum data menyentuh lapisan basis data.                |
+---------------------------------------------------------------------------------------------------+
                                                 |
                                                 v
+---------------------------------------------------------------------------------------------------+
|  3. AUTHORIZED PRIVILEGED WORKER TIER (Asynchronous Background Jobs)                              |
|  - Karakteristik: Pekerja terjadwal, pengiriman antrean pesan WhatsApp masif lintas-tenant,       |
|    agregasi statistik harian, dan pipeline impor data deterministik.                              |
|  - Menggunakan kredensial service_role secara terenkripsi; Menulis log audit secara mandatoris.   |
+---------------------------------------------------------------------------------------------------+
```

### 16.2. Matriks Penempatan Operasi Sistem
| Modul / Operasi Bisnis | Jalur Akses Terpilih | Justifikasi Arsitektur |
|---|:---:|---|
| **Pembacaan Data Siswa/Tahfidz** | Direct RLS / Server Component | Cepat, efisien, terproteksi mutlak oleh RLS filtering. |
| **Penetapan Peran Keanggotaan** | Controlled Server Action | **Wajib C02 Application Boundary (Lapis 5).** |
| **Penerbitan Pesan Notifikasi** | Controlled Server Action | **Wajib C03 Application Boundary (Lapis 6).** |
| **Penerbitan Invoice & Pembayaran** | Controlled Server Action | Wajib transaksi atomik (`invoices` + `cash_transactions`). |
| **Mutasi Santri & Perubahan Kamar** | Controlled Server Action | Validasi kapasitas ruangan & konsistensi penugasan aktif. |
| **Dispatching Antrean Pesan Keluar**| Privileged Worker Tier | Membaca antrean lintas tenant untuk dikirim ke gateway eksternal. |
| **Pencatatan Audit Trail Log** | Database Trigger / Worker | Mencegah manipulasi payload audit oleh sisi klien. |

---

## 17. Transaction Design

### 17.1. Batas-Batas Transaksi Atomik Kritis (*Atomic Boundaries*)
1. **Penerbitan Tagihan & Pembayaran SPP:**
   - Menyisipkan entri `billing_invoices`.
   - Mengubah status penagihan.
   - Menyisipkan mutasi kas pada `cash_transactions`.
   - *Syarat:* Seluruh operasi terjadi dalam satu blok `BEGIN ... COMMIT`. Kegagalan pada mutasi kas otomatis membatalkan pembuatan pembayaran.
2. **Mutasi Santri (Keluar / Pindah Pondok):**
   - Memperbarui status `students.status = 'MUTATED'`.
   - Menyisipkan riwayat mutasi pada `student_mutations`.
   - Menutup penugasan kamar aktif pada `student_room_assignments` (`is_current = false`).
   - Menutup keanggotaan halaqah pada `tahfidz_halaqah_members` (`is_active = false`).
3. **Pemberian Sanksi Pelanggaran Disiplin:**
   - Menyisipkan catatan `student_violations`.
   - Memeriksa akumulasi poin terhadap `sanction_thresholds`.
   - Jika ambang terlampaui, menyisipkan tiket tindak lanjut pada `security_alerts`.

### 17.2. Penanganan Efek Samping Eksternal (*External Side-Effect Decoupling*)
- Operasi yang melibatkan layanan pihak ketiga (pengiriman WhatsApp via Gateway, pembuatan QRIS pembayaran) **DILARANG BERADA DI DALAM BLOK TRANSAKSI BASIS DATA**.
- Sistem menerapkan pola **Transactional Outbox Pattern**: transaksi basis data mencatat baris `PENDING` pada `notification_messages`. Worker asinkron kemudian membaca status pesan dan mengeksekusi panggilan API eksternal secara terpisah.

---

## 18. Privileged Access Implementation

### 18.1. Diktum Pengendalian Hak Akses Istimewa
$$\textbf{RLS BYPASS} \neq \textbf{FK BYPASS} \neq \textbf{CHECK BYPASS} \neq \textbf{APPLICATION INVARIANT BYPASS}$$

Penggunaan kunci `service_role` memberikan bypass terhadap evaluasi visibilitas baris Row-Level Security, namun:
1. **Integritas Struktural Tetap Berlaku:** Mesin PostgreSQL tetap menolak operasi yang melanggar Foreign Key eksistensi, FK komposit intra-tenant, CHECK constraints, dan UNIQUE indexes.
2. **Kewajiban Audit Khusus:** Setiap sesi worker yang memanfaatkan `service_role` wajib menginisialisasi konteks audit (`SET LOCAL app.worker_identity = '...' `) dan mencatat entri pada `audit_logs`.
3. **Batas Aplikasi C02/C03 Mengikat Worker:** Pekerja latar belakang atau skrip batch dilarang menyuntikkan peran atau template global dengan nilai scope sembarangan tanpa melalui fungsi validasi scope.

### 18.2. Kasus Penggunaan Sah (*Authorized Privileged Worker Class*)
- **Worker Kelas 1: Outbound Dispatcher Worker**  
  Membaca pesan berstatus `PENDING` dari `public.notification_messages` lintas-tenant, memanggil gateway eksternal, dan memperbarui status menjadi `SENT` atau `FAILED`.
- **Worker Kelas 2: Nightly Reconciliation Worker**  
  Menghitung penutupan buku harian kas, mencocokkan saldo `cash_transactions` terhadap `billing_payments`.
- **Worker Kelas 3: Historical Migration Pipeline**  
  Menjalankan pemindahan data terverifikasi dari Google Sheets ke KHODIM PostgreSQL sesuai jadwal cutover bertahap.

---

## 19. Audit & Security Logging

### 19.1. Tiga Tingkatan Observabilitas Terisolasi
```text
+---------------------------------------------------------------------------------------+
|  Tier 1: Business Audit Trail (public.audit_logs)                                     |
|  - Entitas target bisnis: student, billing, room_assignment, tenant_membership.       |
|  - Kolom: id, tenant_id, table_name, record_id, action, old_data, new_data,           |
|           changed_by, created_at.                                                     |
|  - Atribut: Append-Only mutlak via trigger; Dilarang UPDATE atau DELETE.              |
+---------------------------------------------------------------------------------------+
|  Tier 2: Security Incident Alerts (public.security_alerts)                            |
|  - Indikasi anomali: Percobaan akses lintas-tenant, lonjakan login gagal,            |
|    pelanggaran threshold sanksi berat santri.                                         |
|  - Memiliki alur penanganan: status OPEN -> ACKNOWLEDGED -> RESOLVED.                |
+---------------------------------------------------------------------------------------+
|  Tier 3: Platform & Engine Telemetry (PostgreSQL & Supavisor Logs)                   |
|  - Log koneksi pooler, durasi eksekusi kueri, metrik CPU/Memori instance.             |
|  - Dikelola melalui dasbor telemetri infrastruktur platform Supabase.                |
+---------------------------------------------------------------------------------------+
```

### 19.2. Format Payload Audit Bisnis
```json
{
  "request_id": "c1f7b8a0-7b6c-4c7b-8b9a-1e2f3a4b5c6d",
  "actor_id": "a9b8c7d6-e5f4-4a3b-8c1d-2e3f4a5b6c7d",
  "actor_type": "USER_SESSION",
  "tenant_id": "11111111-2222-3333-4444-555555555555",
  "action": "UPDATE",
  "target_table": "student_room_assignments",
  "target_id": "88888888-9999-aaaa-bbbb-cccccccccccc",
  "diff": {
    "is_current": { "old": true, "new": false },
    "closed_at": { "old": null, "new": "2026-09-10T12:00:00Z" }
  },
  "timestamp": "2026-09-10T12:00:00.123Z"
}
```

---

## 20. Secrets & Configuration

### 20.1. Matriks Pengelolaan Kredensial Sistem
| Kategori Kredensial | Variabel Lingkungan | Lokasi Penyimpanan | Visibilitas Klien | Prosedur Rotasi |
|---|---|---|:---:|---|
| **Public Supabase URL** | `NEXT_PUBLIC_SUPABASE_URL` | Client Bundle / `.env` | ✅ Ya (Publik) | Static per lingkungan |
| **Public Anonymous Key** | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client Bundle / `.env` | ✅ Ya (Publik) | Rotasi via Supabase Settings |
| **Private Service Key** | `SUPABASE_SERVICE_ROLE_KEY` | Server Environment Vault | ❌ **DILARANG MUTLAK** | Rotasi berkala / Emergency |
| **Database Direct URL** | `DATABASE_URL` (Port 5432) | CI/CD Runner Secret | ❌ **DILARANG MUTLAK** | Manajemen password db |
| **Database Pooler URL** | `DATABASE_POOLER_URL` (Port 6543) | Server Environment Vault | ❌ **DILARANG MUTLAK** | Manajemen password db |
| **Tenant Session Secret** | `KHODIM_SESSION_ENCRYPTION_KEY` | Server Environment Vault | ❌ **DILARANG MUTLAK** | Rotasi terkelola app |

---

## 21. Environment & Deployment Pipeline

### 21.1. Alur Promosi Migrasi Antar-Lingkungan
```text
[ 1. Local Workspace ]
  - Pengembang membuat/menguji perubahan pada container Supabase lokal.
  - Verifikasi: Pengujian regresi lokal (100% lulus).
        |
        | Git Push -> Pull Request
        v
[ 2. CI/CD Automated Verification Gate ]
  - GitHub Actions memutar ephemeral PostgreSQL container.
  - Menjalankan migrasi DDL dari awal hingga akhir.
  - Menjalankan suite pengujian integritas struktural (pgTAP / Jest DB Suite).
        |
        | Merge to main branch
        v
[ 3. Staging Promotion Gate ]
  - Supabase CLI menerapkan migrasi ke Proyek Staging Cloud.
  - Pengujian simulasi multi-tenant dan pengujian beban sanitasi.
        |
        | Founder / CEO Release Authorization Sign-off
        v
[ 4. Production Release Gate ]
  - Scheduled Maintenance Window.
  - Full automated pre-deployment snapshot / backup verification.
  - Eksekusi migrasi DDL via Supabase CLI dengan zero-error mandate.
  - Post-deployment smoke test & RLS audit verification.
```

---

## 22. Verification & Security Testing Strategy

Sebelum rilis produksi, suite pengujian keamanan wajib dijalankan dengan mencakup 8 domain pengujian komprehensif:

### 22.1. Domain Pengujian Keamanan:
1. **Otentikasi:**
   - TC-AUTH-01: Permintaan tanpa token otentikasi -> Ditolak (HTTP 401).
   - TC-AUTH-02: Token kedaluwarsa -> Ditolak.
   - TC-AUTH-03: Keanggotaan berstatus `REVOKED` -> Kueri menghasilkan 0 baris (*immediate fail-closed*).
2. **Isolasi Multi-Tenant (Cross-Tenant Denial):**
   - TC-TEN-01: Tenant A mencoba kueri santri Tenant B -> Menghasilkan himpunan kosong (0 baris).
   - TC-TEN-02: Tenant A mencoba menyisipkan data dengan `tenant_id` Tenant B -> Digagalkan oleh RLS / FK mismatch.
   - TC-TEN-03: Kueri tanpa header konteks tenant -> Menghasilkan himpunan kosong.
3. **C02 Hybrid Role Integrity:**
   - TC-C02-01: Penugasan peran global (`tenant_id IS NULL`) dengan scope NULL -> Berhasil.
   - TC-C02-02: Penugasan peran lokal tenant dengan scope sesuai -> Berhasil.
   - TC-C02-03: Penugasan peran tenant lain dengan scope NULL -> Digagalkan oleh Controlled Application Boundary!
   - TC-C02-04: Penugasan peran tenant lain dengan scope salah -> Digagalkan oleh Engine FK `MATCH SIMPLE`!
4. **C03 Hybrid Notification Template Integrity:**
   - TC-C03-01: Pesan ad-hoc (keduanya NULL) -> Berhasil.
   - TC-C03-02: Pesan dengan template global (scope NULL) -> Berhasil.
   - TC-C03-03: Pesan dengan template tenant lain -> Digagalkan oleh Controlled Application Boundary & FK!
5. **Privileged Access Invariants:**
   - TC-PRV-01: Eksekusi `service_role` melakukan mutasi data -> Wajib tercatat pada `audit_logs`.
   - TC-PRV-02: Eksekusi `service_role` memasukkan FK yang tidak ada -> Digagalkan oleh PostgreSQL Engine!

---

## 23. Deployment Sequence

Sekuens implementasi konkret terdiri dari 16 langkah berurutan:

```text
Langkah 01: Verifikasi kesiapan platform Supabase (Cloud Project / Local CLI).
Langkah 02: Pemeriksaan skema terkelola "auth" dan tabel "auth.users" aktif.
Langkah 03: Aktivasi ekstensi "pgcrypto" pada skema "extensions".
Langkah 04: Pembuatan fungsi trigger "public.set_updated_at_timestamp()".
Langkah 05: Pembuatan tabel-tabel pondasi tenancy & identitas (tenants, user_identities, user_accounts).
Langkah 06: Pembuatan tabel katalog izin & peran (permissions, roles, role_permissions).
Langkah 07: Pembuatan tabel keanggotaan institusi (tenant_memberships, session_boundaries).
Langkah 08: Pembuatan tabel-tabel master data operasional pesantren (students, guardians, dsb).
Langkah 09: Pembuatan tabel-tabel transaksi akademik, kedisiplinan, kesehatan, dan keuangan.
Langkah 10: Pemasangan 7 trigger kanonikal "set_updated_at_timestamp".
Langkah 11: Pembuatan fungsi pembantu RLS (current_tenant_id, has_permission).
Langkah 12: Pengaktifan RLS pada seluruh 45 tabel kanonikal skema "public" (termasuk guardian_user_links).
Langkah 13: Penerapan kebijakan RLS (SELECT, INSERT, UPDATE, DELETE) per kluster tabel.
Langkah 14: Pengisian data referensi sistem (Reference Seeds: permissions, global roles).
Langkah 15: Eksekusi suite verifikasi otomatis integritas struktural dan isolasi RLS.
Langkah 16: Pengesahan operasional dan serah terima ke tahap integrasi aplikasi.
```

---

## 24. Rollback Design

### 24.1. Strategi Pemulihan per Kategori Kegagalan
Sistem KHODIM.id menolak pendekatan destruktif membabi-buta (*blind down-migrations*) di lingkungan produksi. Prosedur rollback dibedakan berdasarkan domain kegagalan:

| Kategori Kegagalan | Indikator Kegagalan | Strategi Rollback Terpilih | Dampak terhadap Data |
|---|---|---|:---:|
| **A. Kegagalan Skema DDL** | Error sintaks, konflik konstrain saat migrasi | **Automatic Transaction Rollback** (Transaksional `BEGIN...ROLLBACK`) | Nol (Data tidak tersentuh) |
| **B. Kegagalan Kebijakan RLS** | Kueri pengguna sah terblokir atau query plan lambat | **Revert Script RLS** (Menonaktifkan sementara / rollback policy versi sebelumnya) | Nol |
| **C. Kegagalan Konfigurasi Auth** | Token tidak dapat diverifikasi, webhook gagal | **Revert Auth Settings** ke konfigurasi stabil sebelumnya via API | Nol |
| **D. Kegagalan Rilis Aplikasi** | Bug pada Next.js Server Actions | **Instant Code Rollback** (Vercel / Container image redeployment versi sebelumnya) | Nol |
| **E. Kegagalan Impor Data ETL** | Inkonsistensi data saat migrasi batch | **Tenant-Scoped Batch Purge** (Menghapus batch berdasarkan `batch_id` migrasi) | Terisolasi per batch |

---

## 25. Legacy Coexistence

### 25.1. Batas Integrasi dengan Google Apps Script & Spreadsheets
1. **Fase Pra-Cutover (Sebelum Transisi Domain):**
   - Google Spreadsheet tetap berstatus **Operational Source of Truth**.
   - Sistem Supabase Foundation beroperasi dalam mode pasif/persiapan.
2. **Fase Pasca-Cutover (Setelah Pengalihan Domain):**
   - Supabase PostgreSQL menjadi **Single Source of Truth** mutlak untuk domain tersebut.
   - Hak akses tulis pada Google Spreadsheet dinonaktifkan permanen (*Locked/Read-Only*).
   - Pengurus pesantren beralih 100% menggunakan antarmuka aplikasi KHODIM.id.
3. **Larangan Dual-Write Permanen:**
   - Arsitektur dilarang menerapkan sinkronisasi dua arah permanen (*bi-directional sync*) yang berpotensi memicu kondisi balapan (*race conditions*) dan konflik kebenaran data.

---

## 26. Migration Readiness

### 26.1. Penerapan Aturan Nol Tebakan (*Zero Guessing Rule*)
Dalam mempersiapkan pipeline migrasi data historis:
- **Pencocokan Identitas:** Penautan akun santri dan wali wajib didasarkan pada data faktual deterministik (Nomor Induk Santri / NIK / Nomor WhatsApp yang terverifikasi).
- **Penanganan Rekor Ambigus:** Jika data spreadsheet tidak memiliki identitas unik atau memiliki duplikasi nomor, sistem **DILARANG MEREKAYASA TEBAKAN IDENTITAS**. Rekor tersebut dialihkan ke tabel penampungan sementara (*Exception Staging Area*) untuk ditinjau secara manual oleh staf tata usaha pesantren.

---

## 27. Performance & Scalability

### 27.1. Pertimbangan Performa Kueri & Skalabilitas
1. **Pemanfaatan Connection Pooler (Supavisor):**
   - Menggunakan mode *Transaction Pooling* untuk operasi kueri aplikasi umum guna mendukung ribuan koneksi konkuren santri/wali dengan footprint memori minimal.
   - Menggunakan *Session Pooling* khusus untuk operasi yang membutuhkan prepared statements atau fitur sesi tertentu.
2. **Optimasi Indeks Gabungan Multi-Tenant:**
   - 29 indeks eksplisit pada DDL v1.0 telah menempatkan `tenant_id` sebagai kolom awalan (*leading column*) pada mayoritas indeks komposit operasional, menjamin kueri ber-filter RLS mengeksekusi *Index Scan* secara instan.
3. **Strategi Skalabilitas Tabel Audit:**
   - Tabel `audit_logs` dan `security_alerts` dirancang untuk pertumbuhan data tinggi. Pada rilis mendatang, tabel ini siap dipartisi berdasarkan rentang waktu (*declarative range partitioning by created_at*).

---

## 28. Implementation Design Register

Rekapitulasi keputusan teknis implementasi pada blueprint ini:

| ID Register | Keputusan Implementasi | Rekomendasi Solusi Teknis | Status Tata Kelola | Bukti / Referensi |
|---|---|---|:---:|---|
| **IDR-01** | Topologi Multi-Lingkungan | 3-Tier terisolasi: Local (Docker CLI), Staging (Cloud), Production (Enterprise). | 🔒 LOCKED ARCHITECTURE | Bagian 3; PDD Bab 3 |
| **IDR-02** | DDL Packaging Boundary | Pengecualian mutlak stub mandiri `auth.users` pada berkas migrasi Supabase CLI. | 🔵 IMPL DESIGN DECISION | Bagian 5 & 6; DDL L28-32 |
| **IDR-03** | Konteks Tenant RLS | Fungsi helper `public.current_tenant_id()` membaca header divalidasi keanggotaan. | 🔵 IMPL DESIGN DECISION | Bagian 10 & 12 |
| **IDR-04** | Preservasi Single Active Role | Satu peran aktif per keanggotaan tenant; multi-role simultan ditahan. | 🟡 PROVISIONAL | Bagian 13; ADR-004 |
| **IDR-05** | Penegakan C02 Option E | Kombinasi FK `MATCH SIMPLE` + CHECK + Controlled Application Boundary. | 🔒 LOCKED ARCHITECTURE | Bagian 14; PDD Bab 8 |
| **IDR-06** | Penegakan C03 Option E | Kombinasi FK `MATCH SIMPLE` + Consistency CHECK + App Boundary. | 🔒 LOCKED ARCHITECTURE | Bagian 15; PDD Bab 8 |
| **IDR-07** | Demarkasi Hak Istimewa | Pembatasan `service_role` hanya untuk Authorized Privileged Worker Class + Audit. | 🔒 LOCKED ARCHITECTURE | Bagian 18; HUKUM 6 |
| **IDR-08** | Secret & Credential Vault | Server-only secrets; zero client exposure untuk `service_role` key. | 🔒 LOCKED ARCHITECTURE | Bagian 20; ADR-002 |
| **IDR-09** | Sekuens Deployment 16-Step | Urutan dependensi DAG 14 tingkat dibungkus transaksi tunggal atomic rollback. | 🔵 IMPL DESIGN DECISION | Bagian 4 & 23 |
| **IDR-10** | Migrasi Zero Guessing | Pengecualian rekor ambigus ke area review manual; zero fake accounts. | 🔒 LOCKED ARCHITECTURE | Bagian 26; Impl Plan |

---

## 29. Traceability Matrix

Matriks ketertelusuran antara Arsitektur yang Disahkan dan Mekanisme Implementasi Teknis:

| Kebutuhan Arsitektur | Spesifikasi Fondasi | Mekanisme Implementasi Teknis | Metode Verifikasi Pengujian |
|---|---|---|---|
| **Multi-Tenancy shared-schema** | ADR-002; PDD Bab 3 | `tenant_id uuid NOT NULL` + Composite FKs + RLS Policies | TC-TEN-01 s.d. TC-TEN-03 |
| **Otoritas Otentikasi** | ADR-003; Section 5 | Supabase Auth (`auth.users`) -> `user_identities` (1:1 FK) | TC-AUTH-01 s.d. TC-AUTH-03 |
| **Integritas Hybrid Peran (C02)**| Option E; PDD Bab 8 | Composite FK `MATCH SIMPLE` + CHECK + App Boundary | TC-C02-01 s.d. TC-C02-04 |
| **Integritas Template (C03)** | Option E; PDD Bab 8 | Composite FK `MATCH SIMPLE` + Consistency CHECK + App Boundary | TC-C03-01 s.d. TC-C03-03 |
| **Pengendalian Hak Istimewa** | Foundation Section 11 | Authorized Privileged Worker Class + Mandatory Audit Logging | TC-PRV-01 s.d. TC-PRV-02 |
| **Audit Trail Mutlak** | ADR-003; Section 16 | `public.audit_logs` Append-only via trigger & service actions | TC-PRV-01; Test Audit Immutability |
| **Koeksistensi Sistem Lama** | Impl Plan v1.0.1 | Phased domain cutover; Google Sheets read-only post-cutover | Migration Smoke Testing |

---

## 30. Security Threat Model

| Vektor Ancaman (Threat) | Mekanisme Pertahanan (Control) | Deteksi (Detection) | Tindakan Pemulihan (Recovery) |
|---|---|---|---|
| **1. Pemalsuan Header Tenant ID** | `current_tenant_id()` memverifikasi keanggotaan pengguna aktif (`membership_status = 'ACTIVE'`). | Pencatatan peringatan pada log aplikasi saat ID tidak cocok. | Fail-closed instan (Kueri menghasilkan 0 baris). |
| **2. Kebocoran Service Role Key** | Disimpan murni di vault server-side; dilarang keras diakses kode browser. | Pemindaian secret scanning Git & audit API gateway. | Rotasi kunci seketika melalui dasbor Supabase Settings. |
| **3. Eksploitasi Scope NULL C02** | Controlled Application Boundary memvalidasi kepemilikan peran global pra-komit. | Security Alert trigger jika penulisan ilegal dicoba via SQL langsung. | Penolakan transaksi oleh layer domain service. |
| **4. Akses Pengguna Non-Aktif** | Status `REVOKED` pada keanggotaan langsung memblokir evaluasi RLS. | Audit log saat user revoked mencoba mengakses data. | Akun tetap ada, namun seluruh kueri menghasilkan 0 baris. |
| **5. SQL Injection via RLS Helper** | Parameter fungsi helper menggunakan strongly-typed UUID dan casting aman. | Static analysis security tooling & PostgreSQL parser. | Fungsi helper fail-closed mengembalikan NULL. |

---

## 31. Open Questions (Non-Blocking Design Decisions)

1. **Penyedia Gateway WhatsApp Produksi:**  
   Pemilihan resmi penyedia WhatsApp Business API (Fonnte, Twilio, Meta Cloud API) dialokasikan untuk diputuskan pada saat pembangunan modul worker notifikasi. *(Status: ⚪ OPEN / NON-BLOCKING)*.
2. **Kapasitas Penyimpanan Berkas Lampiran:**  
   Penetapan bucket Supabase Storage untuk berkas dokumen legalisasi alumni dan rekam medis santri. *(Status: ⚪ OPEN / NON-BLOCKING)*.
3. **Jadwal Pembersihan Log Telemetri:**  
   Penetapan kebijakan retensi otomatis untuk data log audit di atas 3 tahun (arsip cold storage). *(Status: ⚪ OPEN / NON-BLOCKING)*.

---

## 32. Final Implementation Gate & Sign-Off

### Evaluasi Kesiapan Implementasi:
- [x] Seluruh mekanisme implementasi mematuhi dan mempertahankan arsitektur terkunci 100%.
- [x] Spesifikasi penegakan hybrid C02 dan C03 telah dijabarkan secara operasional hingga level kode pra-komit.
- [x] RLS dirancang secara granular untuk seluruh 45 tabel fisik tanpa kebijakan pukul rata (termasuk guardian_user_links per CR-001).
- [x] Fungsi pembantu konteks tenant beroperasi dengan prinsip *fail-closed*.
- [x] Diktum pemisahan hak istimewa (`service_role`) terdefinisi dengan audit wajib.
- [x] Pengecualian stub kompatibilitas `auth.users` terdokumentasi tanpa merusak relasi DDL.
- [x] Sekuens deployment 16 langkah dan strategi rollback terstruktur telah ditetapkan.
- [x] Suite pengujian keamanan dan model ancaman telah diverifikasi lengkap.
- [x] Nol kontradiksi terhadap Architecture Baseline, LDM, PDD, dan DDL.

Berdasarkan pemenuhan seluruh kriteria kelayakan teknis:

# 🔒 LOCKED & APPROVED BY FOUNDER / CEO

Spesifikasi perancangan implementasi **`KHODIM_SUPABASE_IMPLEMENTATION_DESIGN_v1.0.md`** secara resmi telah disahkan oleh **FOUNDER / CEO KHODIM.id** sebagai spesifikasi otoritatif (*Authoritative HOW Specification*) implementasi platform Supabase KHODIM.id.

#### Basis Pengesahan (Approval Basis):
- **Forensic Conformance Audit v1.0:** 🟡 **PASS WITH NON-BLOCKING NOTES** (\`0 BLOCKER\`, \`0 MAJOR\`, \`1 MINOR\`, \`1 IMPL GAP\`).
- **Catatan Terakui:** F-01 (Threat Model Consolidation) dan F-02 (Automated Test Harness Scripts) diakui sebagai penyempurnaan non-blocking pada fase eksekusi.
- **Konsistensi Baseline:** Menjaga 100% arsitektur terkunci (Architecture Baseline v1.0.1, LDM v1.0.1, PDD v1.0.4, DDL v1.0, dan Supabase Foundation Design v1.0.1).


---

### 🛑 CRITICAL DISTINCTION & ABSOLUTE HARD STOP

> [!CAUTION]
> **PERINGATAN TATA KELOLA MUTLAK:**  
> Status **READY FOR IMPLEMENTATION** adalah penetapan gerbang kesiapan perancangan (*Design Readiness Gate*), dan **BUKAN BERARTI SISTEM TELAH DIIMPLEMENTASIKAN (NOT IMPLEMENTED)**.  
> 
> Dokumen ini **TIDAK MENGIZINKAN TINDAKAN EKSEKUSI APAPUN SECARA OTOMATIS**.  
> **DILARANG MELAKUKAN IMPLEMENTASI SUPABASE, MENJALANKAN DDL/MIGRASI, MEMBUAT PROYEK, ATAUPUN MENGUBAH KODE APLIKASI**  
> sebelum adanya mandat resmi dan instruksi tertulis (*Written Execution Mandate*) dari **FOUNDER / CEO KHODIM.id**.

---

## 10. Register Perubahan Implementation Design v1.0 → v1.1 (CR-001)

| No | Komponen / Area | Deskripsi Perubahan (v1.1) | Dasar Otoritas |
|:---:|---|---|---|
| **01** | **Inventaris Tabel Kanonikal** | Penambahan `guardian_user_links` sebagai Tabel Kanonikal #45 pada Level 8 Topological Sort. Total tabel kanonikal menjadi 45. | PDD v1.0.5 / CR-001 |
| **02** | **Koreksi RLS Guardian Self-Access** | Memperbarui seluruh 6 kebijakan RLS Guardian Self-Access agar merujuk relasi sah `guardians → guardian_user_links → user_accounts` (menghilangkan referensi kolom fiktif `g.user_account_id`). | CR-001 Founder Approval |
| **03** | **RLS `guardian_user_links`** | Menambahkan rancangan RLS untuk `guardian_user_links` (`p_guardian_user_links_select` dan `p_guardian_user_links_manage`). | CR-001 §6.4 |
| **04** | **RLS `guardians` & `student_guardians`** | Melengkapi rancangan RLS formal untuk `guardians` dan `student_guardians` pada Kluster 4. | PDD v1.0.5 §15 |
| **05** | **Multi-Role Persona Compliance** | Menegaskan bahwa evaluasi RLS mendukung satu `user_account` memiliki tautan persona sebagai pegawai maupun wali santri. | CR-001 Founder Decision |
| **06** | **Zero Execution / Implementation Scope** | RLS tetap berada pada status desain implementasi (belum dieksekusi ke live DB). Tidak ada penguncian prematur terhadap provider JWT/Session. | CR-001 Governance Rule |
