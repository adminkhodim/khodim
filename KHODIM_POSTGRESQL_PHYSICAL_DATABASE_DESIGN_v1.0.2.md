# KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.2

**Document Reference:** `KHODIM-ARCH-PDD-v1.0.2`  
**Status:** OFFICIAL PHYSICAL DATABASE DESIGN FINAL CORRECTION PASS DELIVERABLE  
**Mode:** STRICT READ-ONLY CORRECTION PASS — NO DDL / NO SQL EXECUTION  
**Authority:** Founder / CEO  
**Precedence Chain:** `ARCHITECTURE BASELINE v1.0.1` → `IMPLEMENTATION PLAN v1.0.1` → `POSTGRESQL LOGICAL DATA MODEL v1.0.1` → `KHODIM_POSTGRESQL_PHYSICAL_DATABASE_DESIGN_v1.0.1` → Forensic Evidence Repository → `[INFERENCE]`  
**Date of Issuance:** September 2026  
**Repository State:** Strict Read-Only Preserved (`working tree clean`, Zero Code / Zero DDL / Zero SQL)

---

## 1. Executive Summary & Final Correction Pass Scope

Dokumen ini merupakan hasil resmi **Final Correction Pass v1.0.2** terhadap `KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.1`. Dokumen ini menyempurnakan dan mengunci seluruh detail teknis relasional pada cetak biru basis data fisik relasional PostgreSQL untuk ekosistem SaaS Multi-Tenant **KHODIM.id**, dengan menyelesaikan lima koreksi arsitektur penentu (**C01 s/d C05**):

1. **C01 — Resolusi Ambigu Composite FK + SET NULL:** Menjamin bahwa kolom `tenant_id` tidak dapat ter-nullkan akibat penghapusan entitas induk opsional, dengan menetapkan aksi `RESTRICT`/`NO ACTION` atau deklarasi spesifik kolom (*column-level nulling*).
2. **C02 — Penegakan Struktural Integritas Hybrid Role:** Mencegah keterikatan peran silang antar-tenant (*cross-tenant role referencing*) melalui pola konstrain struktural komposit `(assigned_role_id, assigned_role_tenant_id)` dan validasi CHECK scope global vs tenant.
3. **C03 — Penegakan Struktural Integritas Hybrid Notification Template:** Mencegah penggunaan template kustom milik tenant lain melalui pola konstrain komposit template dan validasi tenant scope.
4. **C04 — Audit Menyeluruh ON DELETE CASCADE:** Mengeliminasi seluruh aksi destructive cascade pada entitas non-junction, menegaskan prinsip bahwa penghapusan tenant induk bukanlah operasi rutin dan data historis/kelembagaan wajib terlindungi oleh `RESTRICT`/`NO ACTION`.
5. **C05 — Eliminasi Penebakan Nilai Migrasi (*Zero Guessing Rule*):** Menghapus seluruh aturan default bisnis asumtif (misal: pemberian default poin pelanggaran) dan mengarahkannya ke status peninjauan `REVIEW_REQUIRED`.

### 1.1. Parameter Kunci Desain Fisik v1.0.2
- **Total Tabel Fisik Kanonikal Produksi (Initial Scope v1.0):** **Tepat 44 Tabel Fisik** (Tidak bertambah dan tidak berkurang).
- **Entitas Provisional (Placeholder Arsitektural):** **4 Entitas** (`EmployeePlacement`, `SoroganRecording`, `DiniyahClass`, `TPQGuidanceRecord`) — berada di luar DDL v1.0.
- **Entitas Candidate (Commercial SaaS & Dompet Digital):** **4 Entitas** (`SubscriptionPlan`, `TenantSubscription`, `DigitalWallet`, `WalletTransaction`) — berada di luar DDL v1.0.
- **Entitas Deferred (Modul Akuntansi / General Ledger):** **1 Entitas** (`GeneralLedger`) — dilarang masuk ke skema fisik v1.0 (ADR-006).
- **Artifak Migrasi:** `migration_exceptions` dideklarasikan secara tegas sebagai **Artifak Eksternal Runner ETL**, bukan tabel produksi basis data.
- **Kepatuhan Guardrail:** **ZERO DDL / ZERO SQL EXECUTION / ZERO CODE MODIFICATION / ZERO REPOSITORY MUTATION**.

---

## 2. Scope

### 2.1. Cakupan In-Scope (44 Canonical Production Tables)
1. **Platform & Governance (4 Tabel):** `tenants`, `tenant_profiles`, `audit_logs`, `security_alerts`.
2. **Identity & Access Control (7 Tabel):** `user_identities`, `user_accounts`, `tenant_memberships`, `roles`, `permissions`, `role_permissions`, `session_boundaries`.
3. **Kesantrian Core & Sarpras (19 Tabel):** `students`, `guardians`, `student_guardians`, `admission_waves`, `admission_applicants`, `buildings`, `rooms`, `student_room_assignments`, `student_mutations`, `alumni_profiles`, `alumni_legalizations`, `regulations`, `sanction_thresholds`, `student_violations`, `student_permissions`, `student_health_records`, `activity_schedules`, `attendance_policies`, `student_attendances`.
4. **Kepegawaian (2 Tabel):** `employees`, `employee_user_links`.
5. **Akademik Core & Tahfidz (6 Tabel):** `academic_periods`, `tahfidz_session_configs`, `tahfidz_halaqahs`, `tahfidz_halaqah_members`, `tahfidz_targets`, `tahfidz_recordings`.
6. **Finance Initial Scope (3 Tabel):** `billing_invoices`, `billing_payments`, `cash_transactions`.
7. **Communication (3 Tabel):** `announcements`, `notification_messages`, `notification_templates`.

---

## 3. Authority & Precedence

Hierarki otoritas teknis:
1. **KHODIM.id ARCHITECTURE BASELINE v1.0.1**
2. **KHODIM.id IMPLEMENTATION PLAN v1.0.1**
3. **KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1**
4. **KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.1**
5. **Forensic Evidence Repository / Legacy Source**
6. **`[INFERENCE]`** (Diberi label eksplisit dan dilarang mengklaim hasil numerik tanpa bukti uji benchmark).

---

## 4. Physical Modeling Principles

1. **Integritas Batas Tenant Struktural (*Defense-in-Depth Tenant Boundary*):**
   - Denormalisasi kolom fisik `tenant_id uuid NOT NULL` pada seluruh tabel anak operasional.
   - Foreign Key Komposit `(parent_id, tenant_id) REFERENCES parent(id, tenant_id)` untuk seluruh relasi intra-tenant.
   - Pola perlindungan hybrid role & hybrid template untuk mencegah kebocoran referensi antar-tenant.
2. **Pemisahan Identitas Teknis vs Pengenal Bisnis:**
   - Synthetic Technical Identifier berbasis `uuid` (`gen_random_uuid()`) adalah pilihan bawaan untuk tabel operasional, namun bukan keharusan universal untuk seluruh kamus statis (misal: `permissions` menggunakan kode natural).
   - Pengenal bisnis (seperti `NIS`, `NIP`, `Kode Invoice`) divalidasi melalui konstrain keunikan komposit `(tenant_id, business_identifier)`.
   - `NIS` tetap berstatus tenant-scoped business identifier; pasangan `(tenant_id, nis)` adalah invarian keunikan kanonikal (ADR-003).
3. **Ketepatan Tipe Moneter & Temporal:**
   - Moneter wajib `numeric(14, 2)`.
   - Temporal wajib `timestamptz` (disimpan dalam UTC).
4. **Aksi Pembaharuan & Penghapusan Konservatif:**
   - `ON UPDATE NO ACTION` sebagai standar mutlak untuk seluruh foreign key berinduk UUID sintetis.
   - `ON DELETE RESTRICT` / `NO ACTION` sebagai standar mutlak pencegah penghapusan tak disengaja. Penghapusan tenant bukanlah operasi rutin.
5. **Pembedaan Sifat Log Audit vs Siklus Hidup Insiden:**
   - `audit_logs`: Append-only immutable historical record.
   - `security_alerts`: Mutable incident lifecycle record (`OPEN` → `RESOLVED` / `IGNORED`), dengan setiap transisi status wajib diaudit ke `audit_logs`.

---

## 5. Logical → Physical Mapping

### PHYSICAL ENTITY MAPPING MATRIX

| # | Logical Entity | Physical Table Name | Physical Disposition | Tenant Scope | PK Physical Strategy | Cardinality & Scope Mapping Notes |
|---|---|---|---|---|---|---|
| 1 | `Tenant` | `tenants` | 1:1 Table | Platform | `uuid` (v4/random) | Master lembaga/pesantren penyewa platform (ADR-001). |
| 2 | `TenantProfile` | `tenant_profiles` | 1:1 Table | Direct | `uuid` (v4/random) | Relasi fisik 1:1 ke `tenants` via `tenant_id UNIQUE` (ADR-005). |
| 3 | `SubscriptionPlan` | `subscription_plans` | Deferred / Candidate | Platform | N/A | CANDIDATE (Di luar cakupan v1.0). |
| 4 | `TenantSubscription` | `tenant_subscriptions` | Deferred / Candidate | Direct | N/A | CANDIDATE (Di luar cakupan v1.0). |
| 5 | `AuditLog` | `audit_logs` | 1:1 Table | Direct | `uuid` (v4/random) | Append-only immutable physical audit trail. |
| 6 | `SecurityAlert` | `security_alerts` | 1:1 Table | Direct | `uuid` (v4/random) | Mutable incident lifecycle record (`OPEN`/`RESOLVED`/`IGNORED`). |
| 7 | `UserIdentity` | `user_identities` | 1:1 Table | Platform | `uuid` (`auth_uid`) | Menghubungkan akun aplikasi ke Supabase `auth.users` (DEC-11). |
| 8 | `UserAccount` | `user_accounts` | 1:1 Table | Direct | `uuid` (v4/random) | Profil pengguna operasional pesantren. |
| 9 | `TenantMembership` | `tenant_memberships` | 1:1 Table | Direct | `uuid` (v4/random) | Keanggotaan tenant dengan 1 peran aktif utama (DEC-03). |
| 10 | `Role` | `roles` | 1:1 Table | Hybrid | `uuid` (v4/random) | Peran sistem (`tenant_id IS NULL`) & custom (`tenant_id NOT NULL`). |
| 11 | `Permission` | `permissions` | 1:1 Table | Platform | `varchar(64)` | Kamus wewenang baku platform. PK berupa kode string izin. |
| 12 | `RolePermission` | `role_permissions` | 1:1 Junction | Hybrid | `uuid` (v4/random) | Normalisasi M:N Role ke Permission (ADR-004). |
| 13 | `SessionBoundary` | `session_boundaries` | 1:1 Table | Direct | `uuid` (v4/random) | Metadata sesi login & pelacakan token. |
| 14 | `Student` | `students` | 1:1 Table | Direct | `uuid` (v4/random) | Master santri. Invarian unik `(tenant_id, nis)` (ADR-002, ADR-003). |
| 15 | `Guardian` | `guardians` | 1:1 Table | Direct | `uuid` (v4/random) | Master wali santri independen (ADR-009). |
| 16 | `StudentGuardian` | `student_guardians` | 1:1 Junction | Direct (Denorm)| `uuid` (v4/random) | Normalisasi M:N Santri ke Wali (ADR-009). |
| 17 | `AdmissionWave` | `admission_waves` | 1:1 Table | Direct | `uuid` (v4/random) | Gelombang pendaftaran PSB. |
| 18 | `AdmissionApplicant`| `admission_applicants` | 1:1 Table | Direct | `uuid` (v4/random) | Calon santri baru, relasi lineage opsional ke `students`. |
| 19 | `Building` | `buildings` | 1:1 Table | Direct | `uuid` (v4/random) | Master gedung/sarpras asrama. |
| 20 | `Room` | `rooms` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Master kamar asrama berelasi ke `buildings`. |
| 21 | `StudentRoomAssignment`| `student_room_assignments`| 1:1 Junction/Hist | Direct (Denorm)| `uuid` (v4/random) | Riwayat penempatan kamar santri (DEC-04). |
| 22 | `StudentMutation` | `student_mutations` | 1:1 Table/Hist | Direct (Denorm)| `uuid` (v4/random) | Riwayat mutasi status vital santri. |
| 23 | `AlumniProfile` | `alumni_profiles` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Ekstensi 1:1 dari santri (`student_id UNIQUE`) (ADR-007). |
| 24 | `AlumniLegalization`| `alumni_legalizations` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Permohonan legalisir dokumen alumni. |
| 25 | `Regulation` | `regulations` | 1:1 Table | Direct | `uuid` (v4/random) | Master pasal tata tertib santri. |
| 26 | `SanctionThreshold`| `sanction_thresholds` | 1:1 Table | Direct | `uuid` (v4/random) | Ambang batas sanksi / surat peringatan. |
| 27 | `StudentViolation` | `student_violations` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Catatan pelanggaran disiplin santri. |
| 28 | `StudentPermission`| `student_permissions` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Catatan perizinan keluar/pulang santri. |
| 29 | `StudentHealthRecord`| `student_health_records`| 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Rekam medis kesehatan poskestren santri. |
| 30 | `ActivitySchedule` | `activity_schedules` | 1:1 Table | Direct | `uuid` (v4/random) | Master jadwal kegiatan santri. |
| 31 | `AttendancePolicy` | `attendance_policies` | 1:1 Table | Direct | `uuid` (v4/random) | Kebijakan & sesi waktu presensi kegiatan. |
| 32 | `StudentAttendance`| `student_attendances` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Log transaksi presensi santri. |
| 33 | `Employee` | `employees` | 1:1 Table | Direct | `uuid` (v4/random) | Master asatidz dan staf pesantren. |
| 34 | `EmployeePlacement`| `employee_placements` | Provisional / Deferred| Direct | N/A | PROVISIONAL (Di luar cakupan v1.0). |
| 35 | `EmployeeUserLink` | `employee_user_links` | 1:1 Junction | Direct (Denorm)| `uuid` (v4/random) | Tautan akun login pegawai (0..1:1 unik) (DEC-11). |
| 36 | `AcademicPeriod` | `academic_periods` | 1:1 Table | Direct | `uuid` (v4/random) | Master tahun ajaran & semester operasional. |
| 37 | `TahfidzSessionConfig`| `tahfidz_session_configs`| 1:1 Table | Direct | `uuid` (v4/random) | Konfigurasi sesi waktu halaqah/setoran. |
| 38 | `TahfidzHalaqah` | `tahfidz_halaqahs` | 1:1 Table | Direct | `uuid` (v4/random) | Kelompok belajar Al-Qur'an (ADR-008). |
| 39 | `TahfidzHalaqahMember`| `tahfidz_halaqah_members`| 1:1 Junction | Direct (Denorm)| `uuid` (v4/random) | Normalisasi M:N Halaqah ke Santri (ADR-004). |
| 40 | `TahfidzTarget` | `tahfidz_targets` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Target hafalan berkala santri. |
| 41 | `TahfidzRecording` | `tahfidz_recordings` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Transaksi harian setoran tahfidz santri. |
| 42 | `SoroganRecording` | `sorogan_recordings` | Provisional / Deferred| Direct | N/A | PROVISIONAL (DEC-07). |
| 43 | `DiniyahClass` | `diniyah_classes` | Provisional / Deferred| Direct | N/A | PROVISIONAL (DEC-07). |
| 44 | `TPQGuidanceRecord`| `tpq_guidance_records` | Provisional / Deferred| Direct | N/A | PROVISIONAL (DEC-07). |
| 45 | `BillingInvoice` | `billing_invoices` | 1:1 Table | Direct | `uuid` (v4/random) | Tagihan pembayaran santri (ADR-006). |
| 46 | `BillingPayment` | `billing_payments` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Kwitansi pembayaran tagihan santri. |
| 47 | `CashTransaction` | `cash_transactions` | 1:1 Table | Direct | `uuid` (v4/random) | Buku kas umum masuk & keluar (ADR-006). |
| 48 | `DigitalWallet` | `digital_wallets` | Deferred / Candidate | Direct | N/A | CANDIDATE (DEC-08). |
| 49 | `WalletTransaction`| `wallet_transactions` | Deferred / Candidate | Direct | N/A | CANDIDATE (DEC-08). |
| 50 | `GeneralLedger` | `general_ledger` | DEFERRED | N/A | N/A | DEFERRED (ADR-006). |
| 51 | `Announcement` | `announcements` | 1:1 Table | Direct | `uuid` (v4/random) | Siaran pengumuman resmi pesantren. |
| 52 | `NotificationMessage`| `notification_messages` | 1:1 Table | Direct | `uuid` (v4/random) | Log pesan keluar (WhatsApp/Push/Email). |
| 53 | `NotificationTemplate`| `notification_templates`| 1:1 Table | Hybrid | `uuid` (v4/random) | Format baku template pesan sistem. |

---

## 6. PostgreSQL Schema Organization

1. **Target Schema:** `public`.
2. **Naming Convention:** Plural snake_case standar PostgreSQL.
3. **Database Extension Requirements:** Native `gen_random_uuid()` (PostgreSQL 13+) atau `pgcrypto`.

---

## 7. Table Inventory (Strictly 44 Production Tables)

Katalog 44 tabel fisik kanonikal produksi v1.0:
- **Platform & Governance (4):** `tenants`, `tenant_profiles`, `audit_logs`, `security_alerts`.
- **Identity & RBAC (7):** `user_identities`, `user_accounts`, `tenant_memberships`, `roles`, `permissions`, `role_permissions`, `session_boundaries`.
- **Kesantrian Master & Lifecycle (11):** `students`, `guardians`, `student_guardians`, `admission_waves`, `admission_applicants`, `buildings`, `rooms`, `student_room_assignments`, `student_mutations`, `alumni_profiles`, `alumni_legalizations`.
- **Kedisiplinan, Kesehatan, & Kegiatan (8):** `regulations`, `sanction_thresholds`, `student_violations`, `student_permissions`, `student_health_records`, `activity_schedules`, `attendance_policies`, `student_attendances`.
- **Kepegawaian (2):** `employees`, `employee_user_links`.
- **Akademik Core & Tahfidz (6):** `academic_periods`, `tahfidz_session_configs`, `tahfidz_halaqahs`, `tahfidz_halaqah_members`, `tahfidz_targets`, `tahfidz_recordings`.
- **Finance Core (3):** `billing_invoices`, `billing_payments`, `cash_transactions`.
- **Communication (3):** `announcements`, `notification_messages`, `notification_templates`.

*(Catatan: Artifak pengecualian migrasi `migration_exceptions` didefinisikan sebagai artifak eksternal runner ETL, bukan tabel produksi).*

---

## 8. Column-Level Physical Specifications

*(Penetapan kolom fisik selaras v1.0.1 dengan penambahan kolom penjamin integritas hybrid C02 & C03).*

### Modifikasi Khusus pada Entitas Hybrid & Audit:
1. `tenant_memberships`:
   - `assigned_role_id uuid NOT NULL` (FK ke `roles(id)`).
   - `assigned_role_tenant_id uuid NULL` (Kolom struktural untuk composite FK ke `roles(id, tenant_id)`).
   - `CHECK (assigned_role_tenant_id IS NULL OR assigned_role_tenant_id = tenant_id)`.
2. `notification_messages`:
   - `template_id uuid NULL` (FK ke `notification_templates(id)`).
   - `template_tenant_id uuid NULL` (Kolom struktural untuk composite FK ke `notification_templates(id, tenant_id)`).
   - `CHECK (template_tenant_id IS NULL OR template_tenant_id = tenant_id)`.
3. `guardians`:
   - `phone_wa varchar(30) NOT NULL` (Diindeks B-Tree non-unique, tidak ada unique constraint per PDD-C03).
4. `student_guardians`:
   - `emergency_priority integer NOT NULL DEFAULT 1` (Murni atribut urutan prioritas panggilan darurat, tanpa batas atas kaku per PDD-C12).
5. `audit_logs`:
   - `created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP` (Append-only immutable).
6. `security_alerts`:
   - `status varchar(20) NOT NULL DEFAULT 'OPEN'` (Mutable: `OPEN`, `RESOLVED`, `IGNORED`). Setiap pemutakhiran status dicatat di `audit_logs`.

---

## 9. Primary Key Strategy

### PRIMARY KEY MATRIX

| Classification | Tables Applied | PK Physical Type | Generation Strategy | Collision Risk | Rationale |
|---|---|---|---|---|---|
| **Synthetic Technical UUID** | 42 Tabel Operasional | `uuid` | `gen_random_uuid()` (v4) | $< 10^{-15}$ | Menghilangkan enumeration attack, mempermudah pembuatan ID di sisi worker/klien sebelum komit. |
| **Federated External Identity** | `user_identities` | `uuid` | Diambil dari `auth.users(id)` Supabase Auth | 0 (Dikelola Auth Engine) | Menjamin konsistensi referensial 1:1 mutlak antara Auth Engine dan Application Core (DEC-11). |
| **Natural Code String** | `permissions` | `varchar(64)` | Kode string deklaratif sistem (misal: `tahfidz:record`) | 0 (Kamus baku) | Kamus izin baku bersifat statis dan deklaratif; menghindari join lookup yang tidak perlu. |

---

## 10. Foreign Key Strategy & Deletion Safety

### 10.1. Audit Composite FK + ON DELETE SET NULL (Correction C01)

Audit terhadap seluruh foreign key komposit yang bersifat opsional/nullable memastikan bahwa **`tenant_id` TIDAK PERNAH DI-NULL-KAN** saat referenced parent opsional dihapus:

| FK Reference | Source Table | Source Columns | Target Table | Target Columns | Reference Nullable? | tenant_id Nullable? | Safe Delete Action | Rationale & Resolution |
|---|---|---|---|---|---|---|---|---|
| `FK_audit_actor` | `audit_logs` | `(actor_user_id, tenant_id)` | `user_accounts` | `(id, tenant_id)` | YES (`actor_user_id`) | **NO** | `RESTRICT` | User account tidak boleh di-hard-delete jika terdapat jejak audit; histori terlindungi. |
| `FK_alert_resolver` | `security_alerts` | `(resolved_by, tenant_id)` | `user_accounts` | `(id, tenant_id)` | YES (`resolved_by`) | **NO** | `RESTRICT` | User resolver tidak boleh di-hard-delete jika pernah menangani alert keamanan. |
| `FK_assign_period` | `student_room_assignments`| `(academic_period_id, tenant_id)`| `academic_periods`| `(id, tenant_id)` | YES (`academic_period_id`)| **NO** | `RESTRICT` | Tahun ajaran tidak boleh dihapus jika terdapat riwayat penempatan kamar santri. |
| `FK_app_enrolled` | `admission_applicants`| `(enrolled_student_id, tenant_id)`| `students` | `(id, tenant_id)` | YES (`enrolled_student_id`)| **NO** | `RESTRICT` | Santri yang telah mendaftar ulang dilarang dihapus dari berkas PSB. |
| `FK_violation_thresh`| `student_violations`| `(evaluated_threshold_id, tenant_id)`| `sanction_thresholds`| `(id, tenant_id)`| YES (`threshold_id`) | **NO** | `RESTRICT` | Ambang SP dilarang dihapus jika pernah dievaluasi pada kasus pelanggaran. |
| `FK_violation_rep` | `student_violations`| `(reported_by, tenant_id)` | `employees` | `(id, tenant_id)` | YES (`reported_by`) | **NO** | `RESTRICT` | Pegawai pelapor dilarang di-hard-delete jika terdapat catatan pelanggaran terkait. |
| `FK_health_medic` | `student_health_records`| `(medical_officer_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| YES (`medical_officer`)| **NO** | `RESTRICT` | Petugas medis dilarang di-hard-delete jika tercatat pada rekam medis santri. |
| `FK_att_schedule` | `student_attendances`| `(schedule_id, tenant_id)` | `activity_schedules`| `(id, tenant_id)`| YES (`schedule_id`) | **NO** | `RESTRICT` | Jadwal kegiatan dilarang dihapus jika terdapat transaksi presensi terkait. |
| `FK_tahfidz_group` | `tahfidz_recordings` | `(halaqah_id, tenant_id)` | `tahfidz_halaqahs` | `(id, tenant_id)` | YES (`halaqah_id`) | **NO** | `RESTRICT` | Kelompok halaqah dilarang dihapus jika telah memiliki mutabaah setoran. |
| `FK_invoice_period`| `billing_invoices` | `(academic_period_id, tenant_id)`| `academic_periods`| `(id, tenant_id)` | YES (`academic_period_id`)| **NO** | `RESTRICT` | Tahun ajaran dilarang dihapus jika terdapat invoice penagihan tertaut. |
| `FK_cash_payment` | `cash_transactions` | `(related_payment_id, tenant_id)`| `billing_payments`| `(id, tenant_id)` | YES (`related_payment_id`)| **NO** | `RESTRICT` | Kwitansi pembayaran dilarang dihapus jika telah dicatat pada buku kas umum. |

*(Hasil Resolusi C01: Seluruh aksi composite delete diubah menjadi `RESTRICT`/`NO ACTION`. Tidak ada risiko `tenant_id` ter-null-kan secara tidak sengaja).*

---

### 10.2. Audit Menyeluruh ON DELETE CASCADE (Correction C04)

Audit komprehensif terhadap seluruh foreign key memastikan prinsip **Penghapusan Konservatif** diterapkan secara seragam:

| Child Table | Parent Table | Relationship Nature | Pre-C04 Action | Required Action | Business Rationale & Safety Justification |
|---|---|---|---|---|---|
| `roles` | `tenants` | Master Tenant Child | `CASCADE` | `RESTRICT` | Tenant deletion bukan operasi rutin; role sistem/kustom terlindungi. |
| `announcements` | `tenants` | Master Tenant Child | `CASCADE` | `RESTRICT` | Maklumat resmi pesantren bernilai historis kelembagaan. |
| `notification_templates`| `tenants` | Master Tenant Child | `CASCADE` | `RESTRICT` | Format template kustom terlindungi dari penghapusan massal. |
| `tenant_memberships`| `tenants` | Master Tenant Child | `RESTRICT` | `RESTRICT` | Keanggotaan tenant dilindungi. |
| `session_boundaries`| `tenants` | Ephemeral Session | `CASCADE` | `RESTRICT` | Penghapusan tenant wajib melalui prosedur deprovisioning formal. |
| `session_boundaries`| `user_accounts` | User Session Token | `CASCADE` | `CASCADE` | **DIIZINKAN (Junction/Ephemeral):** Jika akun user dihapus, token sesi wajib musnah. |
| `user_identities` | `auth.users` | Auth Engine Link | `CASCADE` | `CASCADE` | **DIIZINKAN (1:1 Identity Link):** Jika user dihapus di Auth Engine, jembatan identitas ikut musnah. |
| `tenant_memberships`| `user_accounts` | User Context Link | `CASCADE` | `RESTRICT` | Akun pengguna memiliki riwayat keanggotaan; hapus akun dicegah jika masih member. |
| `role_permissions` | `roles` | Pure Junction | `CASCADE` | `CASCADE` | **DIIZINKAN (Pure Junction):** Jika custom role dihapus, relasi hak aksesnya ikut musnah. |
| `student_guardians` | `students` | Familial Junction | `CASCADE` | `RESTRICT` | Santri dilarang di-hard-delete jika memiliki hubungan perwalian aktif. |
| `student_guardians` | `guardians` | Familial Junction | `RESTRICT` | `RESTRICT` | Wali dilarang di-hard-delete jika memiliki santri asuh. |
| `tahfidz_halaqah_members`| `tahfidz_halaqahs`| Group Junction | `CASCADE` | `RESTRICT` | Halaqah dilarang dihapus jika masih memiliki santri anggota aktif. |
| `tahfidz_halaqah_members`| `students` | Group Junction | `RESTRICT` | `RESTRICT` | Santri dilarang di-hard-delete jika terdaftar di kelompok halaqah. |
| `employee_user_links`| `employees` | Staff Linkage | `CASCADE` | `CASCADE` | **DIIZINKAN (Pure Link):** Tautan login terhapus jika staf dihapus, tanpa menghapus user. |
| `employee_user_links`| `user_accounts` | Staff Linkage | `CASCADE` | `CASCADE` | **DIIZINKAN (Pure Link):** Tautan login terhapus jika akun dihapus, tanpa menghapus staf. |
| `alumni_legalizations`| `alumni_profiles`| Historical Request | `CASCADE` | `RESTRICT` | Permohonan legalisir dokumen memiliki nilai legal dan dilarang hilang. |

*(Hasil Resolusi C04: Penghapusan tenant induk tidak diasumsikan sebagai destructive cascade. Seluruh data domain dan historis dilindungi oleh `RESTRICT`/`NO ACTION`).*

---

### 10.3. Master Foreign Key Matrix (v1.0.2)

*(Seluruh aksi UPDATE disetel ke `NO ACTION` per PDD-C02).*

| Source Table | Source Column(s) | Target Table | Target Column(s) | Structural Scope | Mand / Opt | Delete Action | Update Action |
|---|---|---|---|---|---|---|---|
| `tenant_profiles` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `audit_logs` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `audit_logs` | `(actor_user_id, tenant_id)` | `user_accounts` | `(id, tenant_id)` | Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `security_alerts` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `security_alerts` | `(resolved_by, tenant_id)` | `user_accounts` | `(id, tenant_id)` | Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `user_identities` | `id` | `auth.users` | `id` | Single-Column | Mandatory | `CASCADE` | `NO ACTION` |
| `user_accounts` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `user_accounts` | `identity_id` | `user_identities` | `id` | Single-Column | Optional | `SET NULL` | `NO ACTION` |
| `roles` | `tenant_id` | `tenants` | `id` | Single-Column | Optional | `RESTRICT` | `NO ACTION` |
| `role_permissions`| `role_id` | `roles` | `id` | Single-Column | Mandatory | `CASCADE` | `NO ACTION` |
| `role_permissions`| `permission_code`| `permissions` | `code` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `tenant_memberships`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `tenant_memberships`| `(user_id, tenant_id)`| `user_accounts`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `tenant_memberships`| `(assigned_role_id, assigned_role_tenant_id)`| `roles`| `(id, tenant_id)`| **Hybrid Composite (C02)** | Mandatory | `RESTRICT` | `NO ACTION` |
| `session_boundaries`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `session_boundaries`| `(user_id, tenant_id)`| `user_accounts`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `CASCADE` | `NO ACTION` |
| `students` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `guardians` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_guardians`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_guardians`| `(guardian_id, tenant_id)`| `guardians`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `buildings` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `rooms` | `(building_id, tenant_id)`| `buildings`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_room_assignments`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_room_assignments`| `(room_id, tenant_id)`| `rooms`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_room_assignments`| `(academic_period_id, tenant_id)`| `academic_periods`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `student_mutations`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `admission_waves` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `admission_applicants`| `(wave_id, tenant_id)`| `admission_waves`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `admission_applicants`| `(enrolled_student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `alumni_profiles` | `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `alumni_legalizations`| `(alumni_profile_id, tenant_id)`| `alumni_profiles`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `regulations` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `sanction_thresholds`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_violations`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_violations`| `(regulation_id, tenant_id)`| `regulations`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_violations`| `(evaluated_threshold_id, tenant_id)`| `sanction_thresholds`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `student_violations`| `(reported_by, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `student_permissions`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_health_records`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_health_records`| `(medical_officer_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `activity_schedules`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `activity_schedules`| `(pic_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `attendance_policies`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_attendances`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_attendances`| `(policy_id, tenant_id)`| `attendance_policies`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `student_attendances`| `(schedule_id, tenant_id)`| `activity_schedules`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `employees` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `employee_user_links`| `(employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `CASCADE` | `NO ACTION` |
| `employee_user_links`| `(user_account_id, tenant_id)`| `user_accounts`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `CASCADE` | `NO ACTION` |
| `academic_periods`| `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_session_configs`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_halaqahs`| `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_halaqahs`| `(muhafiz_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_halaqah_members`| `(halaqah_id, tenant_id)`| `tahfidz_halaqahs`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_halaqah_members`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_targets` | `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_targets` | `(academic_period_id, tenant_id)`| `academic_periods`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_recordings`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_recordings`| `(session_config_id, tenant_id)`| `tahfidz_session_configs`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `tahfidz_recordings`| `(halaqah_id, tenant_id)`| `tahfidz_halaqahs`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `tahfidz_recordings`| `(muhafiz_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `billing_invoices`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `billing_invoices`| `(academic_period_id, tenant_id)`| `academic_periods`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `billing_payments`| `(invoice_id, tenant_id)`| `billing_invoices`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` |
| `cash_transactions`| `(related_payment_id, tenant_id)`| `billing_payments`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` |
| `announcements` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `notification_templates`| `tenant_id`| `tenants` | `id` | Single-Column | Optional | `RESTRICT` | `NO ACTION` |
| `notification_messages`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` |
| `notification_messages`| `(template_id, template_tenant_id)`| `notification_templates`| `(id, tenant_id)`| **Hybrid Composite (C03)** | Optional | `RESTRICT` | `NO ACTION` |

---

## 11. Unique Constraints

### UNIQUE CONSTRAINT MATRIX

| Table Name | Column(s) / Intent | Scope Intent | Business Rule / Architecture Invariant | Authority |
|---|---|---|---|---|
| `tenants` | `(code)` | Global Platform | Slug unik global institusi (misal: `al-ikhlas`). | ADR-001 |
| `tenants` | `(custom_domain) WHERE custom_domain IS NOT NULL` | Global Platform | Domain kustom unik di seluruh platform. | Platform Invariant |
| `tenant_profiles`| `(tenant_id)` | Tenant 1:1 | Tepat satu profil kelembagaan per tenant. | ADR-005 |
| `user_identities`| `(email)` | Global Platform | Email login otentikasi unik global Supabase Auth. | DEC-11 |
| `user_accounts` | `(tenant_id, username)` | Tenant Scope | Username unik di dalam satu pesantren. | Baseline v1.0.1 |
| `tenant_memberships`| `(tenant_id, user_id)` | Tenant Scope | Keanggotaan tunggal aktif per user di 1 tenant. | Baseline v1.0.1 |
| `roles` (Global) | `(code) WHERE tenant_id IS NULL` | Global System Scope | Kode peran bawaan sistem unik di tingkat global. | PDD-C11 / RBAC |
| `roles` (Tenant) | `(tenant_id, code) WHERE tenant_id IS NOT NULL` | Tenant Custom Scope | Kode peran kustom unik dalam tenant terkait. | PDD-C11 / RBAC |
| `role_permissions`| `(role_id, permission_code)` | Role Scope | Izin unik per peran. | ADR-004 |
| `students` | `(tenant_id, nis)` | Tenant Scope | NIS wajib unik dalam satu tenant. | ADR-002, ADR-003 |
| `student_guardians`| `(student_id, guardian_id)` | Relationship Scope | Hubungan unik santri dengan wali tertentu. | ADR-009 |
| `buildings` | `(tenant_id, building_code)` | Tenant Scope | Kode gedung unik per tenant. | Sarpras Invariant |
| `rooms` | `(tenant_id, room_code)` | Tenant Scope | Kode kamar unik per tenant. | Sarpras Invariant |
| `admission_waves`| `(tenant_id, wave_code)` | Tenant Scope | Kode gelombang PSB unik per tenant. | PSB Invariant |
| `admission_applicants`| `(tenant_id, registration_number)` | Tenant Scope | Nomor pendaftaran calon santri unik per tenant. | PSB Invariant |
| `alumni_profiles`| `(student_id)` | Tenant 1:1 | Profil alumni berelasi 1:1 mutlak ke santri. | ADR-007 |
| `regulations` | `(tenant_id, article_code)` | Tenant Scope | Kode pasal peraturan unik per tenant. | Disiplin Invariant |
| `sanction_thresholds`| `(tenant_id, threshold_level)` | Tenant Scope | Jenjang SP unik per tenant. | Disiplin Invariant |
| `employees` | `(tenant_id, nip) WHERE nip IS NOT NULL` | Tenant Scope | NIP unik per tenant bagi yang memiliki. | Baseline v1.0.1 |
| `employee_user_links`| `(employee_id)` | Tenant 1:1 Link | Satu pegawai maksimal terhubung ke 1 akun user. | DEC-11 |
| `employee_user_links`| `(user_account_id)` | Tenant 1:1 Link | Satu akun user maksimal terhubung ke 1 pegawai. | DEC-11 |
| `academic_periods`| `(tenant_id, period_code)` | Tenant Scope | Kode tahun ajaran unik per tenant. | Core Academic |
| `tahfidz_session_configs`| `(tenant_id, session_code)` | Tenant Scope | Kode sesi tahfidz unik per tenant. | ADR-008 |
| `tahfidz_halaqahs`| `(tenant_id, halaqah_code)` | Tenant Scope | Kode kelompok halaqah unik per tenant. | ADR-008 |
| `tahfidz_halaqah_members`| `(halaqah_id, student_id)` | Group Scope | Santri unik dalam satu kelompok halaqah. | ADR-004 |
| `tahfidz_targets`| `(student_id, academic_period_id)` | Student Term Scope| Satu target semester per santri. | ADR-008 |
| `billing_invoices`| `(tenant_id, invoice_number)` | Tenant Scope | Nomor invoice penagihan unik per tenant. | ADR-006 |
| `billing_payments`| `(tenant_id, receipt_number)` | Tenant Scope | Nomor kwitansi pelunasan unik per tenant. | ADR-006 |
| `cash_transactions`| `(tenant_id, transaction_number)`| Tenant Scope | Nomor voucher kas masuk/keluar unik per tenant. | ADR-006 |
| `notification_templates` (Global)| `(template_code) WHERE tenant_id IS NULL` | Global System Scope | Kode template bawaan unik secara global. | PDD-C11 / Notif |
| `notification_templates` (Tenant)| `(tenant_id, template_code) WHERE tenant_id IS NOT NULL`| Tenant Custom Scope | Kode template kustom unik dalam tenant terkait. | PDD-C11 / Notif |

---

## 12. Referential Integrity & Structural Tenant Boundary Defense

### 12.1. Penegakan Kunci Asing Komposit Intra-Tenant
Seluruh relasi antar-entitas operasional anak (*child operational tables*) yang berada dalam cakupan tenant yang sama menerapkan **Foreign Key Komposit**:
$$\text{FOREIGN KEY } (\text{parent\_id}, \text{tenant\_id}) \text{ REFERENCES } \text{parent\_table}(id, \text{tenant\_id})$$
Dengan mewajibkan pasangan `UNIQUE (id, tenant_id)` pada tabel induk, mesin basis data PostgreSQL menjamin penolakan fisik (*hard relational rejection*) jika terjadi upaya penautan data anak milik Tenant A ke data induk milik Tenant B.

---

### 12.2. Pola Penegakan Integritas Hybrid Role (Correction C02)
Tabel `roles` bersifat hybrid: `tenant_id IS NULL` untuk peran global sistem, dan `tenant_id NOT NULL` untuk peran kustom tenant.

Untuk menjamin bahwa keanggotaan pada Tenant A **HANYA DAPAT MENGGUNAKAN GLOBAL ROLE ATAU ROLE MILIK TENANT A** (dan dilarang keras mereferensikan custom role Tenant B), physical database design menetapkan pola struktural berikut:

1. **Struktur Kolom di `tenant_memberships`:**
   - `assigned_role_id uuid NOT NULL`
   - `assigned_role_tenant_id uuid NULL`
2. **Konstrain Validasi Tenant Scope:**
   $$\text{CHECK } (\text{assigned\_role\_tenant\_id IS NULL OR assigned\_role\_tenant\_id} = \text{tenant\_id})$$
3. **Foreign Key Komposit Struktural:**
   $$\text{FOREIGN KEY } (\text{assigned\_role\_id}, \text{assigned\_role\_tenant\_id}) \text{ REFERENCES } \text{roles}(id, \text{tenant\_id})$$
4. **Analisis Integritas Engine:**
   - **Kasus 1: Menggunakan Global System Role:** `roles.tenant_id` bernilai `NULL`. Pada `tenant_memberships`, kolom `assigned_role_tenant_id` disetel `NULL`. Konstrain CHECK lolos (karena `IS NULL`), dan composite FK cocok dengan baris global role.
   - **Kasus 2: Menggunakan Custom Role Milik Tenant Sendiri:** `roles.tenant_id = Tenant_A`. Pada `tenant_memberships`, `assigned_role_tenant_id` disetel `Tenant_A`. Konstrain CHECK lolos (karena `assigned_role_tenant_id = tenant_id`), dan composite FK cocok dengan baris custom role Tenant A.
   - **Kasus 3: Percobaan Merujuk Custom Role Tenant Lain (Tenant B):**
     - Jika mencoba mengisi `assigned_role_tenant_id = Tenant_A`: FK komposit ditolak oleh PostgreSQL karena pada `roles`, ID role tersebut terikat pada `tenant_id = Tenant_B`, bukan `Tenant_A`.
     - Jika mencoba mengisi `assigned_role_tenant_id = Tenant_B`: Konstrain CHECK langsung menolak karena `assigned_role_tenant_id != tenant_id`.
     - Jika mencoba mengisi `assigned_role_tenant_id = NULL`: FK komposit ditolak karena role Tenant B memiliki `tenant_id NOT NULL`.
5. **Residual Boundary:** Penyaringan tampilan dropdown peran pada antarmuka pengguna (*UI dropdown population*) tetap berstatus `[IMPLEMENTATION DESIGN REQUIRED]`.

---

### 12.3. Pola Penegakan Integritas Hybrid Notification Template (Correction C03)
Tabel `notification_templates` bersifat hybrid: `tenant_id IS NULL` untuk template global, dan `tenant_id NOT NULL` untuk template kustom lembaga.

Menerapkan pola perlindungan yang identik dengan Hybrid Role:
1. **Struktur Kolom di `notification_messages`:**
   - `template_id uuid NULL`
   - `template_tenant_id uuid NULL`
2. **Konstrain Validasi Tenant Scope:**
   $$\text{CHECK } (\text{template\_tenant\_id IS NULL OR template\_tenant\_id} = \text{tenant\_id})$$
3. **Foreign Key Komposit Struktural:**
   $$\text{FOREIGN KEY } (\text{template\_id}, \text{template\_tenant\_id}) \text{ REFERENCES } \text{notification\_templates}(id, \text{tenant\_id})$$
4. **Hasil Integritas Engine:** Pesan notifikasi milik Tenant A mustahil secara struktural mereferensikan template kustom milik Tenant B.
5. **Residual Boundary:** Logika worker dalam melakukan resolusi fallback (*tenant custom template fallback to system global template*) berstatus `[IMPLEMENTATION DESIGN REQUIRED]`.

---

## 13. Index Design

### INDEX DESIGN MATRIX

| Table Name | Column(s) | Index Type | Index Purpose | Query Pattern | Priority | Rationale |
|---|---|---|---|---|---|---|
| `tenants` | `(code)` | B-Tree (Unique) | Global Resolution | Hostname / Subdomain resolve per request | **REQUIRED** | Akses awal kritis setiap permintaan HTTP. |
| `user_accounts` | `(tenant_id, username)` | B-Tree (Unique) | Auth Persona Lookup | Login lokal per tenant | **REQUIRED** | Akses otentikasi login pengguna. |
| `tenant_memberships`| `(user_id, tenant_id)` | B-Tree (Unique) | Context Resolution | Validasi membership saat token dicek | **REQUIRED** | Mengambil hak akses dan peran aktif pengguna. |
| `students` | `(tenant_id, nis)` | B-Tree (Unique) | Identity Lookup | Pencarian profil santri via NIS | **REQUIRED** | Kueri frekuensi tertinggi di kesantrian. |
| `students` | `(tenant_id, current_status, full_name)`| B-Tree | Filter & Pagination | Halaman tabel daftar santri aktif | **REQUIRED** | Menghilangkan table scan dan in-memory sort. |
| `guardians` | `(tenant_id, phone_wa)` | B-Tree (Non-Unique)| Contact Lookup | Pencarian wali & webhook WhatsApp gateway | **REQUIRED** | Resolusi kontak darurat tanpa mengunci 1 no WA ke 1 wali (PDD-C03). |
| `student_guardians`| `(student_id)` | B-Tree | Familial Traversal | Membaca daftar wali pada profil santri | **REQUIRED** | Kartu profil santri & biodata PSB. |
| `student_guardians`| `(guardian_id)` | B-Tree | Reverse Traversal | Membaca anak asuh dari seorang wali | **RECOMMENDED** | Portal wali santri. |
| `rooms` | `(building_id)` | B-Tree | Sarpras Hierarchy | Daftar kamar per gedung | **RECOMMENDED** | Manajemen sarpras asrama. |
| `student_room_assignments`| `(student_id, is_current)`| B-Tree | Room Resolution | Kamar aktif santri saat ini | **REQUIRED** | Presensi malam asrama & perizinan. |
| `student_room_assignments`| `(room_id, is_current)` | B-Tree | Occupancy Lookup | Kapasitas terisi & sisa kamar | **REQUIRED** | Monitoring kuota hunian asrama. |
| `admission_applicants`| `(wave_id, verification_status)`| B-Tree | PSB Screening | Dashboard verifikasi berkas PSB | **RECOMMENDED** | Filter pendaftar baru. |
| `student_violations`| `(student_id, incident_date DESC)`| B-Tree | Infraction Ledger | Riwayat kedisiplinan santri | **REQUIRED** | Buku sanksi & evaluasi SP. |
| `student_permissions`| `(student_id, travel_status)`| B-Tree | Gatekeeper Traversal| Cek santri di luar asrama | **REQUIRED** | Pos satpam gerbang asrama. |
| `student_permissions`| `(tenant_id, travel_status)`| B-Tree | Security Dashboard | Monitoring santri terlambat kembali | **REQUIRED** | Deteksi kepulangan santri. |
| `student_health_records`| `(student_id, checkup_date DESC)`| B-Tree | Medical History | Rekam medis individual santri | **REQUIRED** | Poskestren santri berobat. |
| `student_attendances`| `(tenant_id, attendance_date, policy_id)`| B-Tree | Daily Roll Call | Rekap presensi shalat/kegiatan | **REQUIRED** | Kueri rekap massal harian. |
| `tahfidz_recordings`| `(student_id, recording_date DESC)`| B-Tree | Mutabaah Ledger | Buku setoran hafalan santri | **REQUIRED** | Riwayat setoran saat menghadap muhafiz. |
| `tahfidz_halaqah_members`| `(student_id, is_active)`| B-Tree | Active Group Lookup| Halaqah aktif seorang santri | **REQUIRED** | Validasi kelompok setoran. |
| `billing_invoices`| `(student_id, payment_status)`| B-Tree | Billing Resolution | Cek tagihan tertunggak | **REQUIRED** | Loket bendahara & portal wali. |
| `billing_invoices`| `(tenant_id, billing_period, payment_status)`| B-Tree | Financial Monthly | Rekap penagihan bulanan | **RECOMMENDED** | Laporan piutang SPP bendahara. |
| `billing_payments`| `(invoice_id)` | B-Tree | Settlement Ledger | Riwayat kwitansi per invoice | **REQUIRED** | Validasi akumulasi pelunasan. |
| `cash_transactions`| `(tenant_id, transaction_date DESC)`| B-Tree | Cash Book | Buku kas umum harian operasional | **REQUIRED** | Dashboard bendahara pesantren. |
| `audit_logs` | `(tenant_id, created_at DESC)`| B-Tree | Security Audit | Paginasi log audit forensik | **REQUIRED** | Investigasi perubahan data krusial. |
| `notification_messages`| `(tenant_id, delivery_status, created_at)`| B-Tree | Queue Worker | Antrean pesan belum terkirim | **REQUIRED** | Polling background worker gateway pesan. |

---

## 14. Tenant Ownership Design

### TENANT OWNERSHIP MATRIX

- **PLATFORM_SCOPED (3 Tabel):** `tenants`, `user_identities`, `permissions`.
- **HYBRID (2 Tabel):** `roles`, `notification_templates` (NULL = Sistem Global, NOT NULL = Custom Tenant).
- **DIRECT_TENANT_SCOPED (39 Tabel):** Seluruh 39 tabel operasional lainnya memiliki kolom fisik `tenant_id uuid NOT NULL` dengan Foreign Key langsung ke `tenants(id)`.

---

## 15. RLS Design

### RLS POLICY INTENT & BOUNDARY (DECOUPLED IMPLEMENTATION)

*(Mendefinisikan maksud isolasi baris tanpa mengunci sintaks fungsi runtime atau variabel sesi platform).*

- **Mandatory Tenant Isolation:** Seluruh tabel operasional tenant-scoped wajib membatasi operasi baca dan tulis murni pada data milik tenant aktif yang terotentikasi.
- **Least Privilege Principle:** Akses tulis (*write boundary*) dibatasi pada pemegang izin spesifik domain (misal: `student:write`, `finance:cashier`).
- **Audit Logging Enforcement:** Seluruh mutasi data operasional kritis wajib menghasilkan jejak audit di `audit_logs`.
- **Decoupled Architecture:** Mekanisme ekstraksi tenant dari token JWT, variabel sesi PostgreSQL, atau wrapper PostgREST/Supabase ditandai sebagai `[IMPLEMENTATION DESIGN REQUIRED]`.

---

## 16. Authentication / Identity Physical Design

- **Auth Engine Decoupling (DEC-11):** Supabase Auth (`auth.users`) mengelola otentikasi dan kredensial. Tabel `user_accounts` tidak menyimpan password.
- **Jembatan Identitas Global (`user_identities`):** Menghubungkan akun aplikasi ke UID Supabase Auth.
- **Migrasi Bertahap:** Pengguna lama dimigrasikan dengan `identity_id = NULL` dan melakukan aktivasi via alur *identity claim*.

---

## 17. Authorization Physical Design

- **RBAC Ternormalisasi (ADR-004):** Menggunakan tabel `roles`, `permissions`, `role_permissions`, dan `tenant_memberships`.
- **Single Active Role (DEC-03):** Keanggotaan tenant menetapkan satu peran aktif utama. Multi-role simultan berstatus PROVISIONAL.

---

## 18. Privileged Access Design

Pemisahan tanggung jawab isolasi tenant secara tegas:
1. **Normal Application Access:** Ditegakkan langsung oleh mesin basis data melalui RLS dan Foreign Key komposit.
2. **Controlled Privileged Worker Access:** Memiliki bypass RLS untuk tugas antrean sistem, namun **TANGGUNG JAWAB ISOLASI BERADA PADA KONTRAK LOGIKA WORKER** yang wajib menyertakan filter `tenant_id` dan mencatat mutasi ke `audit_logs`.
3. **Migration / ETL Access:** Bekerja per tenant secara atomik dalam jendela pemeliharaan dengan rekapitulasi anomali ke artifak eksternal `migration_exceptions`.
4. **Platform Support Access:** Melalui mekanisme peniruan identitas terkendali (*controlled impersonation*) yang dibatasi waktu dan memicu alert keamanan.

---

## 19. Audit & Incident Lifecycle Design

- **`audit_logs` — Append-Only Immutable:** Hak akses `UPDATE` dan `DELETE` dicabut pada peran aplikasi. Retensi permanen untuk jejak forensik.
- **`security_alerts` — Mutable Incident Lifecycle:** Memiliki siklus hidup resmi (`OPEN` → `RESOLVED` / `IGNORED`). Setiap pemutakhiran kolom status wajib mencatat entri baru ke `audit_logs`.

---

## 20. Timestamp Strategy

- Tipe kolom waktu: `timestamptz` (UTC).
- Nilai awal: `created_at` dan `updated_at` bertipe `NOT NULL DEFAULT CURRENT_TIMESTAMP`.
- Pemutakhiran: `updated_at` diperbarui otomatis via trigger saat tahap DDL diimplementasikan.

---

## 21. Status / Enum Strategy

- Menggunakan `varchar(30)` dengan konstrain eksplisit `CHECK (column_name IN (...))`.
- Ketersediaan deployment untuk pemutakhiran status baru bergantung pada strategi migrasi DDL (misal: `NOT VALID` disusul `VALIDATE CONSTRAINT`).

---

## 22. M:N / Junction Design

5 tabel junction relasional murni:
1. `student_guardians`: Relasi santri-wali dengan `emergency_priority` sebagai penanda urutan prioritas panggilan (DEC-02 tetap open).
2. `student_room_assignments`: Riwayat kamar santri (DEC-04 kamar tunggal aktif tidak dikunci kaku di unique constraint).
3. `tahfidz_halaqah_members`: Eliminasi CSV `DAFTAR_NIS_SANTRI` (ADR-004).
4. `role_permissions`: Eliminasi JSON array `PERMISSIONS_JSON` (ADR-004).
5. `employee_user_links`: Tautan login pegawai 0..1:1 (DEC-11).

---

## 23. Lifecycle & Historical Data

- Lineage calon santri ke santri aktif dijaga via `admission_applicants.enrolled_student_id = students.id`.
- Profil kelulusan dicatat pada `alumni_profiles` berelasi 1:1 ke `students` (ADR-007).
- Riwayat kamar, mutasi, dan setoran hafalan disimpan permanen sebagai baris historis independen.

---

## 24. Finance Physical Scope

- Terbatas murni pada `billing_invoices`, `billing_payments`, dan `cash_transactions` (ADR-006).
- Kardinalitas kwitansi pembayaran ke kas umum dimodelkan fleksibel:
  $$\text{billing\_payments } (0..1) \longleftrightarrow (0..N) \text{ cash\_transactions}$$
  (Satu kwitansi pembayaran dapat secara opsional dirujuk oleh nol, satu, atau lebih transaksi kas umum, sesuai DEC-08).

---

## 25. Academic Physical Scope

- **Kanonikal Terkunci (Tahfidz):** 5 tabel tahfidz + `academic_periods`.
- **Provisional (DEC-07):** Sorogan, Diniyah, dan TPQ berada di luar skema DDL v1.0.

---

## 26. Delete / Archival Strategy

- Master data lembaga, profil, akun user, santri, pegawai, dan log audit dilarang dihapus secara fisik (`RESTRICT`).
- Penghapusan tenant induk bukan operasi rutin; cascading delete pada entitas domain ditiadakan.

---

## 27. Migration Physical Readiness (Zero Guessing Rule)

*(Koreksi C05: Penghapusan seluruh nilai default asumtif).*

1. **Prinsip Pencocokan Identitas Mutlak:**
   Hanya pencocokan deterministik tepat (*Exact Deterministic Match Only*) yang diizinkan. Dilarang keras menggunakan fuzzy matching atau tebakan probabilistik.
2. **Disposisi Baris Data:**
   - `CONFIRMED`: Data lolos validasi referensial penuh.
   - `REVIEW_REQUIRED`: Data memiliki anomali/ambiguitas dan wajib ditinjau manual.
   - `UNRESOLVED`: Data tidak ditemukan pasangannya; kolom lineage disetel `NULL` tanpa fabrikasi identitas palsu.
3. **Pembersihan Tanpa Penebakan Bisnis (Contoh Master Peraturan):**
   Pada sheet `Master_Peraturan`, jika ditemukan baris dengan poin pelanggaran yang cacat, tidak valid, atau kosong, **DILARANG MENGISI DEFAULT ASUMTIF (SEPERTI DEFAULT 5 POIN)**. Baris tersebut wajib dialihkan ke status `REVIEW_REQUIRED` untuk diputuskan oleh komite pesantren.
4. **Artifak Eksternal:** Seluruh penolakan data dicatat pada berkas eksternal `migration_exceptions`, bukan pada tabel produksi basis data.

---

## 28. Legacy Discrepancy Impact

Disparitas nama sheet (`DB_Kesehatan` vs `DB_Kesehatan_Santri`), penomoran header (`ID` vs `ID_RECORD`), dan sheet keuangan unprovisioned ditangani sepenuhnya oleh runner ETL. Skema fisik target tetap menggunakan konvensi nama terstandarisasi.

---

## 29. Performance Design

1. Indeks B-Tree unik pada `tenants(code)` dan `students(tenant_id, nis)` menjamin kueri pencarian instan.
2. Indeks B-Tree komposit pada `students(tenant_id, current_status, full_name)` mengoptimasi paginasi daftar santri.
3. `[INFERENCE]` Denormalisasi kolom fisik `tenant_id` pada seluruh tabel anak diperkirakan mengeliminasi overhead join bertingkat pada evaluasi kueri RLS; kinerja kuantitatif riil wajib divalidasi via pengujian benchmark terukur.

---

## 30. Physical ERDs

### 30.1. Platform & Identity Physical ERD
*(Identik v1.0.1 dengan penegakan audit log append-only & security alert mutable).*

### 30.2. Kesantrian & Sarpras Physical ERD
*(Identik v1.0.1 dengan nomor HP wali non-unique).*

### 30.3. Akademik & Tahfidz Physical ERD
*(Identik v1.0.1).*

### 30.4. Finance Core Physical ERD
```mermaid
erDiagram
    tenants ||--o{ billing_invoices : "issues"
    tenants ||--o{ cash_transactions : "records"
    students ||--o{ billing_invoices : "billed to"

    billing_invoices ||--o{ billing_payments : "settled by"
    billing_payments ||--o{ cash_transactions : "mirrors to (0..1 to 0..N optional FK)"

    billing_invoices {
        uuid id PK
        uuid tenant_id FK
        uuid student_id FK
        varchar invoice_number
        numeric amount_billed
        numeric amount_paid
        varchar payment_status
    }
    billing_payments {
        uuid id PK
        uuid tenant_id FK
        uuid invoice_id FK
        varchar receipt_number
        date payment_date
        numeric amount
        varchar payment_method
    }
    cash_transactions {
        uuid id PK
        uuid tenant_id FK
        uuid related_payment_id FK
        varchar transaction_number
        date transaction_date
        varchar transaction_type
        numeric amount
    }
```

---

## 31. Physical Design Decision Register

| ID | Decision Item | Technical Choice Made | Rationale | Status |
|---|---|---|---|---|
| `PDD-01` | Primary Key Strategy | Synthetic `uuid` (`gen_random_uuid()`) untuk tabel operasional. | Keamanan dari enumeration attack, keselarasan Supabase. | **LOCKED** |
| `PDD-02` | RLS Denormalization | Denormalisasi fisik `tenant_id` pada seluruh tabel anak. | Menghilangkan kebutuhan evaluasi JOIN berulang pada RLS. | **LOCKED** |
| `PDD-03` | Status Representation | `varchar(30)` dengan explicit `CHECK` constraint. | Mencegah komplikasi migrasi enum native. | **LOCKED** |
| `PDD-04` | Monetary Data Types | `numeric(14, 2)` mutlak untuk seluruh kolom nominal keuangan. | Mencegah pembulatan presisi fatal pada finansial. | **LOCKED** |
| `PDD-05` | Timestamp Standard | `timestamptz` (UTC) untuk seluruh penanda waktu. | Konsistensi waktu server global. | **LOCKED** |
| `PDD-06` | Foreign Key Actions | `ON DELETE RESTRICT` sebagai standar mutlak, `CASCADE` dieliminasi dari entitas non-junction. | Mencegah terhapusnya data transaksional dan master santri secara tidak sengaja (C04). | **LOCKED** |
| `PDD-07` | Append-Only Enforcement| Hak `UPDATE` dan `DELETE` dicabut pada role aplikasi untuk `audit_logs`. | Menjamin integritas bukti audit sistem (*non-repudiation*). | **LOCKED** |
| `PDD-08` | DEC-02 Safety Guard | `student_guardians` tidak memasang batasan kuota maksimum wali. | Melindungi keputusan bisnis Founder yang masih open (DEC-02). | **RECOMMENDED** |
| `PDD-09` | DEC-04 Safety Guard | `student_room_assignments` tidak memasang unique constraint kaku `is_current = true`. | Melindungi keputusan bisnis Founder yang masih open (DEC-04). | **RECOMMENDED** |
| `PDD-10` | DEC-08 Finance Safety | Kolom `cash_transactions.related_payment_id` bersifat opsional (0..1 ke 0..N). | Melindungi independensi kas umum dari pembayaran SPP santri. | **LOCKED** |
| `PDD-11` | Composite FK Boundary | Penegakan Foreign Key Komposit `(parent_id, tenant_id)` pada relasi intra-tenant. | Memberikan hard engine rejection terhadap kebocoran data antar-tenant. | **LOCKED** |
| `PDD-12` | ON UPDATE Baseline | Menetapkan `ON UPDATE NO ACTION` sebagai standar mutlak seluruh FK UUID sintetis. | UUID sintetis bersifat immutable; cascade update tidak relevan. | **LOCKED** |
| `PDD-13` | Guardian Phone Rule | Menghapus asumsi `UNIQUE (tenant_id, phone_wa)` pada master wali. | Mengakomodasi santri bersaudara yang berbagi nomor HP wali. | **LOCKED** |
| `PDD-14` | Security Alert Mutability| Menetapkan `security_alerts` sebagai rekam siklus hidup insiden mutable yang diaudit. | Menyelesaikan kontradiksi status mutable vs append-only immutable. | **LOCKED** |
| `PDD-15` | Hybrid Uniqueness Rule | Mendefinisikan partial unique constraint terpisah (Global vs Tenant scope). | Menangani sematika nilai NULL pada standar PostgreSQL secara presisi. | **LOCKED** |
| `PDD-16` | Composite SET NULL Fix | Mengubah aksi composite delete opsional menjadi `RESTRICT` (C01). | Menjamin `tenant_id` tidak pernah ter-null-kan saat referenced row dihapus. | **LOCKED** |
| `PDD-17` | Hybrid Role Tenant Defense | Menambahkan kolom `assigned_role_tenant_id` dan konstrain CHECK di memberships (C02). | Menjamin keanggotaan tenant tidak dapat merujuk custom role tenant lain. | **LOCKED** |
| `PDD-18` | Hybrid Template Defense| Menambahkan kolom `template_tenant_id` dan konstrain CHECK di messages (C03). | Menjamin pesan notifikasi tidak dapat merujuk template kustom tenant lain. | **LOCKED** |
| `PDD-19` | Zero Guessing Recovery | Menghapus seluruh nilai default bisnis asumtif pada migrasi (C05). | Menegakkan integritas data produksi murni tanpa fabrikasi tebakan. | **LOCKED** |

---

## 32. Architecture Change Requests

- **Jumlah Architecture Change Request (ACR):** **0 (NOL)**. Seluruh mandat arsitektur dipatuhi 100%.

---

## 33. Risk Register

| Risk ID | Risk Description | Severity | Likelihood | Physical Mitigation Strategy |
|---|---|---|---|---|
| `RSK-P01` | Kebocoran data antar-tenant (*Cross-tenant data leak*) pada level kueri kompleks. | **CRITICAL** | LOW | Menerapkan *Defense-in-Depth*: Denormalisasi `tenant_id` + konstrain komposit foreign key `(id, tenant_id)` pada seluruh relasi intra-tenant. |
| `RSK-P02` | Penugasan custom role lintas tenant akibat relasi hybrid. | **HIGH** | LOW | Diterapkannya pola konstrain struktural komposit `(assigned_role_id, assigned_role_tenant_id)` dan konstrain CHECK scope tenant (C02). |
| `RSK-P03` | Penebakan data palsu pada saat migrasi legacy data. | **MEDIUM** | LOW | Ditegakkannya prinsip Zero Guessing: data invalid dialihkan ke `REVIEW_REQUIRED` (C05). |
| `RSK-P04` | Ketidaksesuaian nomor HP wali pada santri bersaudara kandung. | **LOW** | LOW | Nomor HP wali diindeks non-unique; validasi identitas didasarkan pada NIK atau nama santri asuh (PDD-C03). |

---

## 34. Correction Pass v1.0.2

| Issue ID | Area Terdampak | Masalah Teridentifikasi | Koreksi Resmi pada v1.0.2 | Rationale & Residual Dependency |
|---|---|---|---|---|
| **C01** | Foreign Key Matrix & Table Specifications | Penggunaan `ON DELETE SET NULL` pada composite FK berisiko men-null-kan kolom `tenant_id` yang berstatus `NOT NULL`. | Seluruh aksi foreign key komposit opsional diubah menjadi `ON DELETE RESTRICT` / `NO ACTION`. | Menjamin bahwa `tenant_id` tidak pernah menjadi NULL akibat penghapusan entitas induk opsional. Tidak ada residual dependency. |
| **C02** | Identity & Access Control (`tenant_memberships` & `roles`) | Single-column FK ke `roles.id` secara struktural memungkinkan Tenant A mereferensikan custom role milik Tenant B. | Menambahkan kolom `assigned_role_tenant_id` di `tenant_memberships`, konstrain `CHECK (assigned_role_tenant_id IS NULL OR assigned_role_tenant_id = tenant_id)`, dan composite FK ke `roles(id, tenant_id)`. | Menjamin di level engine basis data bahwa hanya global role (`NULL`) atau role milik tenant yang sama yang dapat ditugaskan. Residual dependency: penyaringan UI dropdown peran berstatus `[IMPLEMENTATION DESIGN REQUIRED]`. |
| **C03** | Communication Context (`notification_messages` & `templates`)| Single-column FK ke `notification_templates.id` memungkinkan pesan Tenant A menggunakan template kustom Tenant B. | Menambahkan kolom `template_tenant_id` di `notification_messages`, konstrain `CHECK (template_tenant_id IS NULL OR template_tenant_id = tenant_id)`, dan composite FK ke `templates(id, tenant_id)`. | Menjamin di level engine basis data bahwa pesan hanya dapat merujuk global template atau template tenant terkait. Residual dependency: logika worker dispatch fallback berstatus `[IMPLEMENTATION DESIGN REQUIRED]`. |
| **C04** | Referential Integrity & Deletion Policies | Terdapat aksi `ON DELETE CASCADE` pada entitas non-junction (seperti roles ke tenants, announcements ke tenants). | Seluruh aksi delete pada entitas non-junction diubah menjadi `ON DELETE RESTRICT`. Aksi `CASCADE` dibatasi murni pada junction murni/ephemeral (seperti role permissions, session tokens). | Menghilangkan asumsi destructive cascade pada tenant deletion yang bukan operasi rutin. Residual dependency: prosedur deprovisioning tenant administratif berstatus `[IMPLEMENTATION DESIGN REQUIRED]`. |
| **C05** | Migration Physical Readiness | Terdapat aturan default asumtif bisnis pada data migrasi (misal: pemberian default 5 poin pada pelanggaran yang poinnya cacat di `Master_Peraturan`). | Seluruh default bisnis asumtif dihapus. Seluruh data cacat/hilang wajib dialihkan ke disposisi `REVIEW_REQUIRED`. | Menegakkan prinsip No Guessing; data produksi tidak boleh diciptakan berdasarkan tebakan. Residual dependency: script peninjauan anomali ETL runner berstatus `[IMPLEMENTATION DESIGN REQUIRED]`. |

---

## 35. Final Physical Design Consistency Audit

Checklist hasil audit komprehensif v1.0.2:
- [x] **C01 composite FK + SET NULL resolved:** Seluruh composite FK nullable menggunakan `RESTRICT`; tidak ada risiko `tenant_id` ter-null-kan.
- [x] **C02 hybrid role tenant integrity resolved:** Pola struktural komposit role + CHECK tenant scope menjamin ketiadaan cross-tenant role referencing.
- [x] **C03 hybrid notification template tenant integrity resolved:** Pola struktural komposit template + CHECK tenant scope menjamin ketiadaan cross-tenant template referencing.
- [x] **C04 all CASCADE reviewed and consistent with PDD-06:** Destructive cascade pada non-junction dieliminasi total; default adalah `RESTRICT`.
- [x] **C05 no guessing/default business recovery rule:** Default bisnis asumtif pada migrasi dihapus 100%; dialihkan ke `REVIEW_REQUIRED`.
- [x] **No UUID universalization:** Synthetic UUID adalah default operasional, namun kamus statis (`permissions`) tetap menggunakan kode natural string.
- [x] **NIS business identifier preserved:** NIS tetap pengenal bisnis terpisah dari technical PK; invarian `(tenant_id, nis)` unik terjaga.
- [x] **No cross-tenant FK ambiguity:** 100% relasi intra-tenant dilindungi oleh Foreign Key komposit `(parent_id, tenant_id)`.
- [x] **No logical/physical contradiction:** 44 entitas kanonikal logis terpetakan 1:1 ke 44 tabel fisik tanpa selisih.
- [x] **No implementation leakage:** Mekanisme runtime dan session context diberi label `[IMPLEMENTATION DESIGN REQUIRED]`.
- [x] **No new business rules:** Keputusan DEC-01 s/d DEC-13 tetap terlindungi dan tidak dikunci sepihak.
- [x] **Privileged access bounded:** Tanggung jawab isolasi dibedakan tegas antara RLS normal, worker logic, dan batch ETL runner.
- [x] **Audit/security lifecycle consistent:** `audit_logs` append-only immutable; `security_alerts` mutable lifecycle yang diaudit.
- [x] **Migration remains deterministic/no-guessing:** Silsilah calon santri ke santri murni exact deterministic match (`CONFIRMED`, `REVIEW_REQUIRED`, `UNRESOLVED`).
- [x] **No DDL/SQL/code generated:** Zero DDL statement, zero SQL migration, zero application code modification.
- [x] **Repository source untouched:** Repositori 100% read-only; working tree terverifikasi bersih (`working tree clean`).

---

## 36. DDL Readiness Assessment

Berdasarkan hasil audit komprehensif terhadap seluruh spesifikasi teknis, integritas referensial, konstrain keunikan, dan isolasi tenant:

### 🟢 READY FOR DDL

**Justifikasi Penilaian Klasifikasi 🟢:**
1. **Zero Physical Design Blockers:** Seluruh 44 tabel kanonikal produksi telah memiliki spesifikasi tipe data konkret PostgreSQL, nullability, default, dan peran kunci tanpa ambiguitas.
2. **Zero Cross-Tenant Integrity Ambiguity:** Batas tenant ditegakkan secara struktural di level engine basis data melalui Foreign Key komposit dan pola perlindungan entitas hybrid (Role & Template).
3. **Zero FK / Delete Contradictions:** Seluruh relasi referensial telah diselaraskan ke prinsip konservatif `ON UPDATE NO ACTION` dan `ON DELETE RESTRICT` (bebas dari destructive cascade sembrono).
4. **Zero Logical / Physical Contradictions:** Seluruh entitas kanonikal, provisional, candidate, dan deferred berada tepat pada batas arsitekturnya masing-masing.
5. **Zero Business Rule Inventions:** Tidak ada aturan bisnis yang dikunci sepihak tanpa mandat Founder; keputusan terbuka (DEC-01 s/d DEC-13) tetap aman.
6. **Decoupled Implementation:** Seluruh hal yang belum terselesaikan murni berada pada lapisan desain implementasi runtime (*application/service boundary*) dan tidak menghalangi penulisan statement DDL PostgreSQL produksi.

---

## 37. Founder Review Gate & Stop Condition

Dokumen **`KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.2`** ini merupakan cetak biru final yang telah menyelesaikan seluruh koreksi arsitektur penentu.

### 🟡 WAITING FOR FOUNDER APPROVAL BEFORE PROCEEDING TO DDL EXECUTION

**Instruksi Gerbang Keputusan & Hard Stop:**  
Tim teknis **BERHENTI SEPENUHNYA DI SINI (*ABSOLUTE HARD STOP*)**.  
Dilarang membuat statement DDL (`CREATE TABLE`), menulis berkas SQL migration, membuat skema Supabase, atau memodifikasi kode repositori sebelum **Founder / CEO** memberikan persetujuan formal atas deliverable v1.0.2 ini.

---
*Dokumen Cetak Biru Final Resmi Diserahkan kepada Founder / CEO.*
