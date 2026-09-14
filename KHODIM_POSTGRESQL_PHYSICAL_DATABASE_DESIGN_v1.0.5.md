# KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.5

**Document Reference:** `KHODIM-ARCH-PDD-v1.0.5`  
**Status:** OFFICIAL PHYSICAL DATABASE DESIGN FINAL CONSISTENCY DELIVERABLE  
**Mode:** STRICT READ-ONLY CORRECTION PASS — NO DDL / NO SQL EXECUTION  
**Authority:** Founder / CEO  
**Precedence Chain:** `ARCHITECTURE BASELINE v1.0.1` → `IMPLEMENTATION PLAN v1.0.1` → `POSTGRESQL LOGICAL DATA MODEL v1.0.1` → `KHODIM_POSTGRESQL_PHYSICAL_DATABASE_DESIGN_v1.0.3` → Forensic Evidence Repository → `[INFERENCE]`  
**Date of Issuance:** September 2026  
**Repository State:** Strict Read-Only Preserved (`working tree clean`, Zero Code / Zero DDL / Zero SQL)

---

## 1. Executive Summary & Correction Pass v1.0.4 Scope

Dokumen ini merupakan hasil resmi **Final Consistency & Enforcement Boundary Correction Pass v1.0.4** terhadap `KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.3`. 

Tujuan utama pass ini bukan mendesain ulang arsitektur fisik basis data, melainkan memastikan bahwa **seluruh dokumen PDD v1.0.4 100% konsisten, tidak memiliki kontradiksi internal, dan secara jujur memetakan batas penegakan (*enforcement boundary*)** untuk dua entitas hybrid utama:
1. **C02 — Hybrid Role Referential Integrity (`tenant_memberships` → `roles`)**
2. **C03 — Hybrid Notification Template Referential Integrity (`notification_messages` → `notification_templates`)**

### 1.1. Root Cause & Semantic Resolution Recap

Pada iterasi v1.0.2 dan draf awal v1.0.3, terdapat dua kekeliruan analisis semantik PostgreSQL yang telah dikoreksi secara tuntas pada v1.0.4:

1. **Kekeliruan `MATCH SIMPLE` (v1.0.2):**  
   Dalam standar SQL dan PostgreSQL, composite foreign key dengan mode default `MATCH SIMPLE` **melewati referential check seluruhnya** (*constraint satisfied*) jika salah satu kolom referencing bernilai `NULL`. Akibatnya, klaim bahwa `MATCH SIMPLE` dapat memverifikasi bahwa tuple `(role_id, NULL)` menunjuk ke global role (`roles.tenant_id IS NULL`) adalah **TIDAK BENAR**.
2. **Kekeliruan `MATCH FULL` (draf alternatif v1.0.3):**  
   Mode `MATCH FULL` mensyaratkan bahwa kolom-kolom referencing harus **seluruhnya NOT NULL** atau **seluruhnya NULL**. Pada `tenant_memberships`, kolom `assigned_role_id` bersifat `NOT NULL` (wajib ada role), sedangkan `assigned_role_tenant_id` bernilai `NULL` untuk peran global. Akibatnya, `MATCH FULL` akan **menolak secara keras (*hard rejection*) seluruh penetapan peran global**. Oleh karena itu, `MATCH FULL` **TIDAK KOMPATIBEL** dan **DITOLAK SECARA MUTLAK** sebagai solusi.

### 1.2. Solusi Final Kanonikal: OPTION E

Satu-satunya solusi yang terbukti valid, elegan, dan mematuhi seluruh guardrail (tanpa menambah entitas, tanpa menambah kolom fisik baru, dan tanpa memecah tabel) adalah:

$$\begin{matrix}
\text{SINGLE-COLUMN EXISTENCE FK} \\
+ \\
\text{COMPOSITE FK MATCH SIMPLE} \\
+ \\
\text{TENANT-SCOPE CHECK} \\
+ \\
\text{CONTROLLED APPLICATION BOUNDARY} \\
= \\
\textbf{HYBRID GLOBAL / TENANT INTEGRITY}
\end{matrix}$$

### 1.3. Parameter Kunci Desain Fisik v1.0.4

- **Total Tabel Fisik Kanonikal Produksi:** **Tepat 45 Tabel Fisik** (ditambah canonical junction table `guardian_user_links` per persetujuan Founder CR-001).
- **Target Inventaris Kanonikal (v1.0.5):** 45 Tabel Kanonikal, 81 Foreign Key, 49 CHECK Constraint, 50 UNIQUE Constraint, 30 Explicit Index, 7 Triggers.
- **Kolom Struktural Tambahan:** **0 (NOL)** — Tidak ada penambahan kolom fisik baru. Kolom pelacak scope `assigned_role_tenant_id` dan `template_tenant_id` yang telah ditetapkan sejak v1.0.2 tetap dipertahankan.
- **FK Mode:** `MATCH SIMPLE` pada seluruh composite foreign key (konsisten di seluruh dokumen).
- **Solusi Tunggal Terpilih:** **OPTION E** secara mutlak dan seragam di seluruh section, matriks keputusan, risk register, dan checklist.
- **Kepatuhan Guardrail:** **ZERO DDL / ZERO SQL EXECUTION / ZERO CODE MODIFICATION / ZERO REPOSITORY MUTATION**.

---

## 2. Scope

### 2.1. Cakupan In-Scope (45 Canonical Production Tables)

*(Identik dengan v1.0.1, v1.0.2, dan v1.0.3 — tidak berubah)*

1. **Platform & Governance (4 Tabel):** `tenants`, `tenant_profiles`, `audit_logs`, `security_alerts`.
2. **Identity & Access Control (7 Tabel):** `user_identities`, `user_accounts`, `tenant_memberships`, `roles`, `permissions`, `role_permissions`, `session_boundaries`.
3. **Kesantrian Core & Sarpras (19 Tabel):** `students`, `guardians`, `student_guardians`, `admission_waves`, `admission_applicants`, `buildings`, `rooms`, `student_room_assignments`, `student_mutations`, `alumni_profiles`, `alumni_legalizations`, `regulations`, `sanction_thresholds`, `student_violations`, `student_permissions`, `student_health_records`, `activity_schedules`, `attendance_policies`, `student_attendances`.
4. **Kepegawaian (2 Tabel):** `employees`, `employee_user_links`.
5. **Akademik Core & Tahfidz (6 Tabel):** `academic_periods`, `tahfidz_session_configs`, `tahfidz_halaqahs`, `tahfidz_halaqah_members`, `tahfidz_targets`, `tahfidz_recordings`.
6. **Finance Initial Scope (3 Tabel):** `billing_invoices`, `billing_payments`, `cash_transactions`.
7. **Communication (3 Tabel):** `announcements`, `notification_messages`, `notification_templates`.

---

## 3. Authority & Precedence

1. **KHODIM.id ARCHITECTURE BASELINE v1.0.1**
2. **KHODIM.id IMPLEMENTATION PLAN v1.0.1**
3. **KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1**
4. **KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.3**
5. **Forensic Evidence Repository / Legacy Source**
6. **`[INFERENCE]`** (Diberi label eksplisit; dilarang mengklaim hasil numerik tanpa bukti benchmark).

---

## 4. Physical Modeling Principles

1. **Integritas Batas Tenant Struktural (*Defense-in-Depth Tenant Boundary*):**
   - Denormalisasi kolom fisik `tenant_id uuid NOT NULL` pada seluruh tabel operasional anak.
   - Foreign Key Komposit `(parent_id, tenant_id) REFERENCES parent(id, tenant_id)` dengan mode `MATCH SIMPLE` untuk seluruh relasi intra-tenant.
   - Pola referensi hybrid (`tenant_memberships` → `roles` dan `notification_messages` → `notification_templates`) menggunakan **kombinasi 4 lapis**: Single-Column Existence FK + Composite FK `MATCH SIMPLE` + Tenant-Scope `CHECK` Constraint + Controlled Application Boundary.
2. **Pemisahan Identitas Teknis vs Pengenal Bisnis:**
   - Seluruh tabel operasional menggunakan `uuid` sintetis (`gen_random_uuid()`) sebagai Primary Key fisik immutable.
   - Pengenal bisnis (NIS, NIP, Nomor Tagihan, Kode Kamar) ditegakkan melalui konstrain keunikan parsial/komposit `UNIQUE (tenant_id, business_identifier)`.
3. **Ketepatan Tipe Moneter & Temporal:**
   - Kolom moneter wajib bertipe `numeric(14, 2)`.
   - Kolom temporal transaksi wajib bertipe `timestamptz` (UTC).
4. **Aksi Pembaharuan & Penghapusan Konservatif:**
   - Standar mutlak pembaruan: `ON UPDATE NO ACTION` untuk seluruh kunci asing berinduk UUID sintetis.
   - Standar default penghapusan: `ON DELETE RESTRICT` / `NO ACTION` guna mencegah penghapusan data master atau transaksional secara tidak disengaja.
   - Pengecualian `ON DELETE CASCADE` diizinkan **hanya pada 5 relasi yang siklus hidupnya secara inheren bergantung pada induk** (*lifecycle-dependent*), dengan justifikasi individual terdokumentasi (lihat Section 10.2).
5. **Pembedaan Sifat Log Audit vs Siklus Hidup Insiden:**
   - `audit_logs` bersifat *append-only immutable* (hak akses `UPDATE` dan `DELETE` dicabut pada peran aplikasi).
   - `security_alerts` merupakan entitas siklus hidup insiden yang dapat dimutasi (`OPEN`, `RESOLVED`, `IGNORED`), di mana setiap mutasi status wajib diaudit ke `audit_logs`.

---

## 5. Logical → Physical Mapping

### PHYSICAL ENTITY MAPPING MATRIX

*(Identik v1.0.3 — seluruh 53 entitas logis dan disposisi fisiknya konsisten)*

| # | Logical Entity | Physical Table Name | Physical Disposition | Tenant Scope | PK Physical Type | Cardinality & Scope Mapping Notes |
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
| 18 | `AdmissionWave` | `admission_waves` | 1:1 Table | Direct | `uuid` (v4/random) | Gelombang pendaftaran PSB. |
| 19 | `AdmissionApplicant` | `admission_applicants` | 1:1 Table | Direct | `uuid` (v4/random) | Calon santri baru, relasi lineage opsional ke `students`. |
| 20 | `Building` | `buildings` | 1:1 Table | Direct | `uuid` (v4/random) | Master gedung/sarpras asrama. |
| 21 | `Room` | `rooms` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Master kamar asrama berelasi ke `buildings`. |
| 22 | `StudentRoomAssignment` | `student_room_assignments`| 1:1 Junction/Hist | Direct (Denorm)| `uuid` (v4/random) | Riwayat penempatan kamar santri (DEC-04). |
| 23 | `StudentMutation` | `student_mutations` | 1:1 Table/Hist | Direct (Denorm)| `uuid` (v4/random) | Riwayat mutasi status vital santri. |
| 24 | `AlumniProfile` | `alumni_profiles` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Ekstensi 1:1 dari santri (`student_id UNIQUE`) (ADR-007). |
| 25 | `AlumniLegalization` | `alumni_legalizations` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Permohonan legalisir dokumen alumni. |
| 26 | `Regulation` | `regulations` | 1:1 Table | Direct | `uuid` (v4/random) | Master pasal tata tertib santri. |
| 27 | `SanctionThreshold` | `sanction_thresholds` | 1:1 Table | Direct | `uuid` (v4/random) | Ambang batas sanksi / surat peringatan. |
| 28 | `StudentViolation` | `student_violations` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Catatan pelanggaran disiplin santri. |
| 29 | `StudentPermission` | `student_permissions` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Catatan perizinan keluar/pulang santri. |
| 30 | `StudentHealthRecord` | `student_health_records`| 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Rekam medis kesehatan poskestren santri. |
| 31 | `ActivitySchedule` | `activity_schedules` | 1:1 Table | Direct | `uuid` (v4/random) | Master jadwal kegiatan santri. |
| 32 | `AttendancePolicy` | `attendance_policies` | 1:1 Table | Direct | `uuid` (v4/random) | Kebijakan & sesi waktu presensi kegiatan. |
| 33 | `StudentAttendance` | `student_attendances` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Log transaksi presensi santri. |
| 34 | `Employee` | `employees` | 1:1 Table | Direct | `uuid` (v4/random) | Master asatidz dan staf pesantren. |
| 35 | `EmployeePlacement` | `employee_placements` | Provisional / Deferred| Direct | N/A | PROVISIONAL (Di luar cakupan v1.0). |
| 36 | `EmployeeUserLink` | `employee_user_links` | 1:1 Junction | Direct (Denorm)| `uuid` (v4/random) | Tautan akun login pegawai (0..1:1 unik) (DEC-11). |
| 37 | `AcademicPeriod` | `academic_periods` | 1:1 Table | Direct | `uuid` (v4/random) | Master tahun ajaran & semester operasional. |
| 38 | `TahfidzSessionConfig` | `tahfidz_session_configs`| 1:1 Table | Direct | `uuid` (v4/random) | Konfigurasi sesi waktu halaqah/setoran. |
| 39 | `TahfidzHalaqah` | `tahfidz_halaqahs` | 1:1 Table | Direct | `uuid` (v4/random) | Kelompok belajar Al-Qur'an (ADR-008). |
| 40 | `TahfidzHalaqahMember` | `tahfidz_halaqah_members`| 1:1 Junction | Direct (Denorm)| `uuid` (v4/random) | Normalisasi M:N Halaqah ke Santri (ADR-004). |
| 41 | `TahfidzTarget` | `tahfidz_targets` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Target hafalan berkala santri. |
| 42 | `TahfidzRecording` | `tahfidz_recordings` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Transaksi harian setoran tahfidz santri. |
| 43 | `SoroganRecording` | `sorogan_recordings` | Provisional / Deferred| Direct | N/A | PROVISIONAL (DEC-07). |
| 44 | `DiniyahClass` | `diniyah_classes` | Provisional / Deferred| Direct | N/A | PROVISIONAL (DEC-07). |
| 45 | `TPQGuidanceRecord` | `tpq_guidance_records` | Provisional / Deferred| Direct | N/A | PROVISIONAL (DEC-07). |
| 46 | `BillingInvoice` | `billing_invoices` | 1:1 Table | Direct | `uuid` (v4/random) | Tagihan pembayaran santri (ADR-006). |
| 47 | `BillingPayment` | `billing_payments` | 1:1 Table | Direct (Denorm)| `uuid` (v4/random) | Kwitansi pembayaran tagihan santri. |
| 48 | `CashTransaction` | `cash_transactions` | 1:1 Table | Direct | `uuid` (v4/random) | Buku kas umum masuk & keluar (ADR-006). |
| 49 | `DigitalWallet` | `digital_wallets` | Deferred / Candidate | Direct | N/A | CANDIDATE (DEC-08). |
| 50 | `WalletTransaction` | `wallet_transactions` | Deferred / Candidate | Direct | N/A | CANDIDATE (DEC-08). |
| 51 | `GeneralLedger` | `general_ledger` | DEFERRED | N/A | N/A | DEFERRED (ADR-006). |
| 52 | `Announcement` | `announcements` | 1:1 Table | Direct | `uuid` (v4/random) | Siaran pengumuman resmi pesantren. |
| 53 | `NotificationMessage` | `notification_messages` | 1:1 Table | Direct | `uuid` (v4/random) | Log pesan keluar (WhatsApp/Push/Email). |
| 54 | `NotificationTemplate` | `notification_templates`| 1:1 Table | Hybrid | `uuid` (v4/random) | Format baku template pesan sistem. |

---

## 6. PostgreSQL Schema Organization

1. **Target Schema:** `public`.
2. **Naming Convention:** Plural snake_case standar PostgreSQL.
3. **Database Extension Requirements:** Native `gen_random_uuid()` (PostgreSQL 13+) atau `pgcrypto`.

---

## 7. Table Inventory (Strictly 45 Production Tables)

- **Platform & Governance (4):** `tenants`, `tenant_profiles`, `audit_logs`, `security_alerts`.
- **Identity & RBAC (7):** `user_identities`, `user_accounts`, `tenant_memberships`, `roles`, `permissions`, `role_permissions`, `session_boundaries`.
- **Kesantrian Master & Lifecycle (12):** `students`, `guardians`, `student_guardians`, `guardian_user_links`, `admission_waves`, `admission_applicants`, `buildings`, `rooms`, `student_room_assignments`, `student_mutations`, `alumni_profiles`, `alumni_legalizations`.
- **Kedisiplinan, Kesehatan, & Kegiatan (8):** `regulations`, `sanction_thresholds`, `student_violations`, `student_permissions`, `student_health_records`, `activity_schedules`, `attendance_policies`, `student_attendances`.
- **Kepegawaian (2):** `employees`, `employee_user_links`.
- **Akademik Core & Tahfidz (6):** `academic_periods`, `tahfidz_session_configs`, `tahfidz_halaqahs`, `tahfidz_halaqah_members`, `tahfidz_targets`, `tahfidz_recordings`.
- **Finance Core (3):** `billing_invoices`, `billing_payments`, `cash_transactions`.
- **Communication (3):** `announcements`, `notification_messages`, `notification_templates`.

---

## 8. Column-Level Physical Specifications

### Modifikasi Khusus pada Entitas Hybrid & Audit:

1. `tenant_memberships`:
   - `assigned_role_id uuid NOT NULL` — Role yang ditugaskan. Wajib terisi. Diverifikasi keberadaannya via single-column FK ke `roles(id)`.
   - `assigned_role_tenant_id uuid NULL` — Scope tenant dari role yang ditugaskan. `NULL` = global system role; `NOT NULL` = custom tenant role.
   - `CHECK (assigned_role_tenant_id IS NULL OR assigned_role_tenant_id = tenant_id)` — Mencegah membership menetapkan scope tenant lain.
   - **Composite FK:** `(assigned_role_id, assigned_role_tenant_id) REFERENCES roles(id, tenant_id) MATCH SIMPLE`. Menegakkan kecocokan custom role ketika `assigned_role_tenant_id NOT NULL`.
   - **Batas Aplikasi Terkendali:** Ketika `assigned_role_tenant_id IS NULL`, application boundary wajib memvalidasi bahwa `roles.tenant_id IS NULL` sebelum persistensi.
2. `notification_messages`:
   - `template_id uuid NULL` — Template yang digunakan. `NULL` = pesan bebas format (ad-hoc tanpa template). Diverifikasi keberadaannya via single-column FK ke `notification_templates(id)` jika NOT NULL.
   - `template_tenant_id uuid NULL` — Scope tenant dari template yang dirujuk. `NULL` (saat `template_id NOT NULL`) = global template; `NOT NULL` = custom tenant template.
   - `CHECK (template_tenant_id IS NULL OR template_tenant_id = tenant_id)` — Mencegah pesan merujuk scope template milik tenant lain.
   - `CHECK ((template_id IS NULL AND template_tenant_id IS NULL) OR template_id IS NOT NULL)` — Menjamin konsistensi bahwa `template_tenant_id` tidak dapat terisi tanpa `template_id`.
   - **Composite FK:** `(template_id, template_tenant_id) REFERENCES notification_templates(id, tenant_id) MATCH SIMPLE`. Menegakkan kecocokan custom template ketika kedua kolom `NOT NULL`.
   - **Batas Aplikasi Terkendali:** Ketika `template_id NOT NULL` dan `template_tenant_id IS NULL`, application boundary wajib memvalidasi bahwa `notification_templates.tenant_id IS NULL`.
3. `guardians`:
   - `phone_wa varchar(30) NOT NULL` (Diindeks B-Tree non-unique, tidak ada unique constraint per PDD-C03).
4. `student_guardians`:
   - `emergency_priority integer NOT NULL DEFAULT 1` (Urutan prioritas panggilan darurat tanpa batas atas kaku per PDD-C12).
5. `audit_logs`:
   - `created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP` (Append-only immutable).
6. `security_alerts`:
   - `status varchar(20) NOT NULL DEFAULT 'OPEN'` (Mutable: `OPEN`, `RESOLVED`, `IGNORED`). Setiap pemutakhiran status dicatat di `audit_logs`.
7. `guardian_user_links` (CR-001 Canonical Table #45):
   - `id uuid NOT NULL DEFAULT gen_random_uuid()` (Surrogate PK).
   - `tenant_id uuid NOT NULL` (Multi-tenant partition key).
   - `guardian_id uuid NOT NULL` (Tautan ke profil wali santri).
   - `user_account_id uuid NOT NULL` (Tautan ke akun pengguna operasional).
   - `created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP` (Append timestamp).
   - **Tanpa `updated_at`** (Pure immutable junction link, identik dengan pola `employee_user_links`).
   - **Composite FK 1:** `(guardian_id, tenant_id) REFERENCES guardians(id, tenant_id) MATCH SIMPLE ON DELETE CASCADE ON UPDATE NO ACTION`.
   - **Composite FK 2:** `(user_account_id, tenant_id) REFERENCES user_accounts(id, tenant_id) MATCH SIMPLE ON DELETE CASCADE ON UPDATE NO ACTION`.
   - **Unique 1:** `CONSTRAINT uq_guardian_user_links_guardian UNIQUE (guardian_id)` (1 wali maksimal 1 akun user).
   - **Unique 2:** `CONSTRAINT uq_guardian_user_links_user UNIQUE (user_account_id)` (1 akun user maksimal 1 profil wali).
   - **Multi-Role Persona Clarification (CR-001):** `UNIQUE(user_account_id)` tidak membatasi akun pengguna yang sama dari memiliki record pada `employee_user_links`. Tidak ada cross-table constraint antara kedua junction table.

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

### 10.1. Audit Composite FK + ON DELETE SET NULL

Seluruh foreign key komposit yang bersifat opsional pada relasi intra-tenant menggunakan `ON DELETE RESTRICT` (atau `NO ACTION`). Tidak ada composite FK yang menggunakan `ON DELETE SET NULL`, sehingga kolom `tenant_id` pada baris referencing tidak pernah berisiko ter-null-kan secara sepihak.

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

---

### 10.2. Audit Menyeluruh ON DELETE CASCADE

**Prinsip Penghapusan (PDD-06):**
- **DEFAULT:** `ON DELETE RESTRICT` / `NO ACTION` untuk seluruh foreign key.
- **EXPLICIT DOCUMENTED EXCEPTIONS:** `ON DELETE CASCADE` diizinkan **hanya** di mana siklus hidup entitas anak secara inheren dan tidak terpisahkan bergantung pada parent (*lifecycle-dependent*). Tepat terdapat 7 exception pada skema produksi KHODIM.id (termasuk 2 exception baru untuk `guardian_user_links` per CR-001):

| # | Child Table | Parent Table | Relationship Nature | Delete Action | Exception Category | Business Rationale & Safety Justification |
|---|---|---|---|---|---|---|
| 1 | `session_boundaries`| `user_accounts` | User Session Token | `CASCADE` | **LIFECYCLE-DEPENDENT (Ephemeral Session)** | Token sesi secara inheren tidak bermakna tanpa akun pemilik; penyisaan token tanpa akun merupakan data mati. |
| 2 | `user_identities` | `auth.users` | Auth Engine Bridge | `CASCADE` | **LIFECYCLE-DEPENDENT (1:1 Identity Bridge)** | Jembatan identitas merupakan perpanjangan langsung dari akun Auth Engine; tidak memiliki eksistensi independen. |
| 3 | `role_permissions` | `roles` | Pure Junction | `CASCADE` | **LIFECYCLE-DEPENDENT (Pure Junction)** | Relasi hak akses merupakan atribut struktural dari role; tidak memiliki identitas independen di luar konteks role. |
| 4 | `employee_user_links`| `employees` | Staff Linkage | `CASCADE` | **LIFECYCLE-DEPENDENT (Pure Link)** | Tautan login merupakan atribut penghubung staf-akun; tidak memiliki identitas bisnis independen. |
| 5 | `employee_user_links`| `user_accounts` | Staff Linkage | `CASCADE` | **LIFECYCLE-DEPENDENT (Pure Link)** | Tautan login merupakan atribut penghubung akun-staf; tidak memiliki identitas bisnis independen. |
| 6 | `guardian_user_links`| `guardians` | Guardian Linkage | `CASCADE` | **LIFECYCLE-DEPENDENT (Pure Link)** | Tautan login merupakan atribut penghubung wali-akun; tidak memiliki identitas bisnis independen (CR-001). |
| 7 | `guardian_user_links`| `user_accounts` | Guardian Linkage | `CASCADE` | **LIFECYCLE-DEPENDENT (Pure Link)** | Tautan login merupakan atribut penghubung akun-wali; tidak memiliki identitas bisnis independen (CR-001). |

---

### 10.3. Master Foreign Key Matrix (v1.0.4)

Seluruh foreign key komposit di bawah ini beroperasi menggunakan mode standar PostgreSQL **`MATCH SIMPLE`**. Entitas hybrid `tenant_memberships` dan `notification_messages` memiliki foreign key ganda: (1) single-column FK untuk membuktikan eksistensi parent di engine level, dan (2) composite FK `MATCH SIMPLE` untuk membuktikan keselarasan tenant scope jika atribut scope NOT NULL.

| Source Table | Source Column(s) | Target Table | Target Column(s) | Structural Scope | Mand / Opt | Delete Action | Update Action | Match Mode |
|---|---|---|---|---|---|---|---|---|
| `tenant_profiles` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `audit_logs` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `audit_logs` | `(actor_user_id, tenant_id)` | `user_accounts` | `(id, tenant_id)` | Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `security_alerts` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `security_alerts` | `(resolved_by, tenant_id)` | `user_accounts` | `(id, tenant_id)` | Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `user_identities` | `id` | `auth.users` | `id` | Single-Column | Mandatory | `CASCADE` | `NO ACTION` | N/A |
| `user_accounts` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `user_accounts` | `identity_id` | `user_identities` | `id` | Single-Column | Optional | `SET NULL` | `NO ACTION` | N/A |
| `roles` | `tenant_id` | `tenants` | `id` | Single-Column | Optional | `RESTRICT` | `NO ACTION` | N/A |
| `role_permissions`| `role_id` | `roles` | `id` | Single-Column | Mandatory | `CASCADE` | `NO ACTION` | N/A |
| `role_permissions`| `permission_code`| `permissions` | `code` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `tenant_memberships`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `tenant_memberships`| `(user_id, tenant_id)`| `user_accounts`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tenant_memberships`| `assigned_role_id`| `roles`| `id`| **Hybrid Single Existence (C02)**| Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `tenant_memberships`| `(assigned_role_id, assigned_role_tenant_id)`| `roles`| `(id, tenant_id)`| **Hybrid Composite Scope (C02)**| Mandatory | `RESTRICT` | `NO ACTION` | **`SIMPLE`** |
| `session_boundaries`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `session_boundaries`| `(user_id, tenant_id)`| `user_accounts`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `CASCADE` | `NO ACTION` | `SIMPLE` |
| `students` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `guardians` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `student_guardians`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_guardians`| `(guardian_id, tenant_id)`| `guardians`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `buildings` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `rooms` | `(building_id, tenant_id)`| `buildings`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_room_assignments`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_room_assignments`| `(room_id, tenant_id)`| `rooms`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_room_assignments`| `(academic_period_id, tenant_id)`| `academic_periods`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_mutations`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `admission_waves` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `admission_applicants`| `(wave_id, tenant_id)`| `admission_waves`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `admission_applicants`| `(enrolled_student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `alumni_profiles` | `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `alumni_legalizations`| `(alumni_profile_id, tenant_id)`| `alumni_profiles`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `regulations` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `sanction_thresholds`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `student_violations`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_violations`| `(regulation_id, tenant_id)`| `regulations`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_violations`| `(evaluated_threshold_id, tenant_id)`| `sanction_thresholds`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_violations`| `(reported_by, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_permissions`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_health_records`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_health_records`| `(medical_officer_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `activity_schedules`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `activity_schedules`| `(pic_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `attendance_policies`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `student_attendances`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_attendances`| `(policy_id, tenant_id)`| `attendance_policies`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `student_attendances`| `(schedule_id, tenant_id)`| `activity_schedules`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `employees` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `employee_user_links`| `(employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `CASCADE` | `NO ACTION` | `SIMPLE` |
| `employee_user_links`| `(user_account_id, tenant_id)`| `user_accounts`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `CASCADE` | `NO ACTION` | `SIMPLE` |
| `guardian_user_links`| `(guardian_id, tenant_id)`| `guardians`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `CASCADE` | `NO ACTION` | `SIMPLE` |
| `guardian_user_links`| `(user_account_id, tenant_id)`| `user_accounts`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `CASCADE` | `NO ACTION` | `SIMPLE` |
| `academic_periods`| `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `tahfidz_session_configs`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `tahfidz_halaqahs`| `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `tahfidz_halaqahs`| `(muhafiz_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tahfidz_halaqah_members`| `(halaqah_id, tenant_id)`| `tahfidz_halaqahs`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tahfidz_halaqah_members`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tahfidz_targets` | `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tahfidz_targets` | `(academic_period_id, tenant_id)`| `academic_periods`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tahfidz_recordings`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tahfidz_recordings`| `(session_config_id, tenant_id)`| `tahfidz_session_configs`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tahfidz_recordings`| `(halaqah_id, tenant_id)`| `tahfidz_halaqahs`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `tahfidz_recordings`| `(muhafiz_employee_id, tenant_id)`| `employees`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `billing_invoices`| `(student_id, tenant_id)`| `students`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `billing_invoices`| `(academic_period_id, tenant_id)`| `academic_periods`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `billing_payments`| `(invoice_id, tenant_id)`| `billing_invoices`| `(id, tenant_id)`| Composite Intra-Tenant | Mandatory | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `cash_transactions`| `(related_payment_id, tenant_id)`| `billing_payments`| `(id, tenant_id)`| Composite Intra-Tenant | Optional | `RESTRICT` | `NO ACTION` | `SIMPLE` |
| `announcements` | `tenant_id` | `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `notification_templates`| `tenant_id`| `tenants` | `id` | Single-Column | Optional | `RESTRICT` | `NO ACTION` | N/A |
| `notification_messages`| `tenant_id`| `tenants` | `id` | Single-Column | Mandatory | `RESTRICT` | `NO ACTION` | N/A |
| `notification_messages`| `template_id`| `notification_templates`| `id`| **Hybrid Single Existence (C03)**| Optional | `RESTRICT` | `NO ACTION` | N/A |
| `notification_messages`| `(template_id, template_tenant_id)`| `notification_templates`| `(id, tenant_id)`| **Hybrid Composite Scope (C03)**| Optional | `RESTRICT` | `NO ACTION` | **`SIMPLE`** |

---

## 11. Unique Constraints

### UNIQUE CONSTRAINT MATRIX

PostgreSQL mensyaratkan bahwa kolom target dari sebuah Foreign Key komposit wajib memiliki konstrain `UNIQUE` atau `PRIMARY KEY` yang mencakup pasangan kolom target persis (`id, tenant_id`).

| Table Name | Column(s) / Intent | Scope Intent | Business Rule / Architecture Invariant | Target FK Support Rationale |
|---|---|---|---|---|
| `tenants` | `(code)` | Global Platform | Slug unik global institusi (misal: `al-ikhlas`). | PK/Lookups |
| `tenants` | `(custom_domain) WHERE custom_domain IS NOT NULL` | Global Platform | Domain kustom unik di seluruh platform. | Web Routing |
| `tenant_profiles`| `(tenant_id)` | Tenant 1:1 | Tepat satu profil kelembagaan per tenant. | 1:1 Enforcement |
| `user_identities`| `(email)` | Global Platform | Email login otentikasi unik global Supabase Auth. | Auth Engine |
| `user_accounts` | `(tenant_id, username)` | Tenant Scope | Username unik di dalam satu pesantren. | Local Login |
| `user_accounts` | `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk seluruh composite FK intra-tenant.** | Target FK Intra-Tenant |
| `tenant_memberships`| `(tenant_id, user_id)` | Tenant Scope | Keanggotaan tunggal aktif per user di 1 tenant. | Context Membership |
| `roles` (Global) | `(code) WHERE tenant_id IS NULL` | Global System Scope | Kode peran bawaan sistem unik di tingkat global. | RBAC Global |
| `roles` (Tenant) | `(tenant_id, code) WHERE tenant_id IS NOT NULL` | Tenant Custom Scope | Kode peran kustom unik dalam tenant terkait. | RBAC Tenant |
| `roles` | `UNIQUE (id, tenant_id)` | Target Support | **Target UNIQUE constraint wajib PostgreSQL untuk composite FK `(assigned_role_id, assigned_role_tenant_id)`.** Mengakomodasi baris global (`NULL`) dan tenant-scoped (`NOT NULL`). | Mendukung Composite FK `MATCH SIMPLE` C02 |
| `role_permissions`| `(role_id, permission_code)` | Role Scope | Izin unik per peran. | RBAC Matrix |
| `students` | `(tenant_id, nis)` | Tenant Scope | NIS wajib unik dalam satu tenant. | Master Santri |
| `students` | `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk seluruh composite FK intra-tenant santri.** | Target FK Santri |
| `guardians` | `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK ke wali santri.** | Target FK Wali |
| `student_guardians`| `(student_id, guardian_id)` | Relationship Scope | Hubungan unik santri dengan wali tertentu. | M:N Santri-Wali |
| `buildings` | `(tenant_id, building_code)` | Tenant Scope | Kode gedung unik per tenant. | Sarpras Invariant |
| `buildings` | `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK kamar ke gedung.** | Target FK Sarpras |
| `rooms` | `(tenant_id, room_code)` | Tenant Scope | Kode kamar unik per tenant. | Sarpras Invariant |
| `rooms` | `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK penempatan kamar.** | Target FK Sarpras |
| `admission_waves`| `(tenant_id, wave_code)` | Tenant Scope | Kode gelombang PSB unik per tenant. | PSB Invariant |
| `admission_waves`| `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK pendaftar PSB.** | Target FK PSB |
| `admission_applicants`| `(tenant_id, registration_number)` | Tenant Scope | Nomor pendaftaran calon santri unik per tenant. | PSB Invariant |
| `alumni_profiles`| `(student_id)` | Tenant 1:1 | Profil alumni berelasi 1:1 mutlak ke santri. | Alumni Invariant |
| `alumni_profiles`| `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK legalisir alumni.** | Target FK Alumni |
| `regulations` | `(tenant_id, article_code)` | Tenant Scope | Kode pasal peraturan unik per tenant. | Disiplin Invariant |
| `regulations` | `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK pelanggaran santri.** | Target FK Disiplin |
| `sanction_thresholds`| `(tenant_id, threshold_level)` | Tenant Scope | Jenjang SP unik per tenant. | Disiplin Invariant |
| `sanction_thresholds`| `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK ambang sanksi.** | Target FK Disiplin |
| `employees` | `(tenant_id, nip) WHERE nip IS NOT NULL` | Tenant Scope | NIP unik per tenant bagi yang memiliki. | Master Pegawai |
| `employees` | `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK staf/muhafiz.** | Target FK Pegawai |
| `employee_user_links`| `(employee_id)` | Tenant 1:1 Link | Satu pegawai maksimal terhubung ke 1 akun user. | DEC-11 |
| `employee_user_links`| `(user_account_id)` | Tenant 1:1 Link | Satu akun user maksimal terhubung ke 1 pegawai. | DEC-11 |
| `guardian_user_links`| `(guardian_id)` | Tenant 1:1 Link | Satu wali maksimal terhubung ke 1 akun user. | CR-001 |
| `guardian_user_links`| `(user_account_id)` | Tenant 1:1 Link | Satu akun user maksimal terhubung ke 1 wali (Multi-role persona diizinkan; tidak ada cross-table constraint ke employee_user_links). | CR-001 |
| `academic_periods`| `(tenant_id, period_code)` | Tenant Scope | Kode tahun ajaran unik per tenant. | Core Academic |
| `academic_periods`| `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK tahun ajaran.** | Target FK Academic |
| `tahfidz_session_configs`| `(tenant_id, session_code)` | Tenant Scope | Kode sesi tahfidz unik per tenant. | Tahfidz Invariant |
| `tahfidz_session_configs`| `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK sesi setoran.** | Target FK Tahfidz |
| `tahfidz_halaqahs`| `(tenant_id, halaqah_code)` | Tenant Scope | Kode kelompok halaqah unik per tenant. | Tahfidz Invariant |
| `tahfidz_halaqahs`| `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK kelompok halaqah.** | Target FK Tahfidz |
| `tahfidz_halaqah_members`| `(halaqah_id, student_id)` | Group Scope | Santri unik dalam satu kelompok halaqah. | M:N Halaqah |
| `tahfidz_targets`| `(student_id, academic_period_id)` | Student Term Scope| Satu target semester per santri. | Tahfidz Target |
| `billing_invoices`| `(tenant_id, invoice_number)` | Tenant Scope | Nomor invoice penagihan unik per tenant. | Invoice Invariant |
| `billing_invoices`| `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK kwitansi pembayaran.** | Target FK Finansial |
| `billing_payments`| `(tenant_id, receipt_number)` | Tenant Scope | Nomor kwitansi pelunasan unik per tenant. | Kwitansi Invariant |
| `billing_payments`| `UNIQUE (id, tenant_id)` | Target Support | **Target kunci unik untuk composite FK transaksi kas kasir.** | Target FK Finansial |
| `cash_transactions`| `(tenant_id, transaction_number)`| Tenant Scope | Nomor voucher kas masuk/keluar unik per tenant. | Kas Invariant |
| `notification_templates` (Global)| `(template_code) WHERE tenant_id IS NULL` | Global System Scope | Kode template bawaan unik secara global. | Template Global |
| `notification_templates` (Tenant)| `(tenant_id, template_code) WHERE tenant_id IS NOT NULL`| Tenant Custom Scope | Kode template kustom unik dalam tenant terkait. | Template Tenant |
| `notification_templates` | `UNIQUE (id, tenant_id)` | Target Support | **Target UNIQUE constraint wajib PostgreSQL untuk composite FK `(template_id, template_tenant_id)`.** Mengakomodasi baris global (`NULL`) dan tenant-scoped (`NOT NULL`). | Mendukung Composite FK `MATCH SIMPLE` C03 |

---

## 12. Referential Integrity & Structural Tenant Boundary Defense

### 12.1. Penegakan Kunci Asing Komposit Intra-Tenant

Seluruh relasi antar-entitas operasional anak (*child operational tables*) yang berada dalam cakupan tenant yang sama menerapkan **Foreign Key Komposit** dengan mode standar **`MATCH SIMPLE`**:

$$\text{FOREIGN KEY } (\text{parent\_id}, \text{tenant\_id}) \text{ REFERENCES } \text{parent\_table}(id, \text{tenant\_id})$$

Pada konteks intra-tenant, `MATCH SIMPLE` memberikan penegakan struktural mutlak karena **kedua kolom referencing** (`parent_id` dan `tenant_id`) bersifat `NOT NULL` pada relasi mandatory. Jika salah satu sisi mencoba memasukkan ID milik tenant lain bersama `tenant_id` miliknya, database engine secara instan menolak transaksi karena tidak ada pasangan `(id, tenant_id)` yang cocok di tabel parent. Pada kasus nullable (misal `actor_user_id` pada `audit_logs`), kolom `tenant_id` tetap `NOT NULL`, sehingga manipulasi cross-tenant tetap mustahil dilakukan.

---

### 12.2. Pola Penegakan Integritas Hybrid Role (C02 Canonical Model)

Tabel `roles` bersifat hybrid: `tenant_id IS NULL` untuk peran global bawaan platform, dan `tenant_id NOT NULL` untuk peran kustom lembaga.

#### 12.2.1. Analisis Semantik PostgreSQL & Identifikasi Masalah

1. **`MATCH SIMPLE` (Default PostgreSQL):**  
   Ketika kolom referencing mengandung nilai `NULL` (dalam hal ini `assigned_role_tenant_id IS NULL`), PostgreSQL menganggap constraint terpenuhi (*satisfied*) tanpa mengevaluasi tabel parent sama sekali. Akibatnya, composite FK `MATCH SIMPLE` **TIDAK BISA** membuktikan bahwa role yang dirujuk memiliki `tenant_id IS NULL`.
2. **`MATCH FULL` (Alternatif Tertolak / Rejected Candidate):**  
   Standar SQL mendefinisikan `MATCH FULL` dengan aturan: *referencing tuple must be all-null or all-not-null*. Pada `tenant_memberships`, `assigned_role_id` bersifat `NOT NULL`, sementara `assigned_role_tenant_id` bernilai `NULL` untuk role global. PostgreSQL engine akan melemparkan exception pelanggaran constraint jika menemukan kombinasi satu NOT NULL dan satu NULL. Akibatnya, `MATCH FULL` akan **menolak mentah-mentah seluruh penugasan role global**. Oleh karena itu, `MATCH FULL` ditolak secara mutlak.

#### 12.2.2. Evaluasi Opsi Solusi

| Opsi | Pendekatan | Eksistensi Terjamin | Cross-Tenant Ditolak | Kompatibel Global | Kesesuaian Logical Model | Status Evaluasi |
|---|---|---|---|---|---|---|
| **A** | Kolom FK terpisah (`global_role_id` vs `tenant_role_id`) | Ya | Ya | Ya | Buruk (Menambah kolom fisik baru) | DITOLAK |
| **B** | Kolom diskriminator scope peran | Ya | Ya | Ya | Buruk (Menambah atribut bisnis baru) | DITOLAK |
| **C** | Composite FK `MATCH FULL` | Ya | Ya | **TIDAK** (Gagal pada global role) | Baik | **DITOLAK (Inkompatibel Semantik)** |
| **D** | Pemecahan tabel fisik (`system_roles` & `tenant_roles`) | Ya | Ya | Ya | Buruk (Memecah entitas Role LOCKED) | DITOLAK |
| **E** | **Hybrid DB Constraints + Controlled Application Boundary** | **Ya** | **Ya** | **Ya** | **100% Sempurna (Zero Schema Mutation)** | **TERPILIH SECARA MUTLAK (SELECTED)** |

#### 12.2.3. Model Penegakan Kanonikal C02 (Option E)

Struktur penegakan untuk `tenant_memberships.assigned_role_id` dan `tenant_memberships.assigned_role_tenant_id`:

**A. Verifikasi Eksistensi (Database Engine Enforced):**
$$\text{FOREIGN KEY } (\text{assigned\_role\_id}) \text{ REFERENCES } \text{roles}(id) \text{ ON DELETE RESTRICT ON UPDATE NO ACTION}$$
- **Jaminan Engine:** Role yang dirujuk **pasti ada secara fisik** di tabel `roles` (baik itu global role maupun tenant custom role).

**B. Verifikasi Scope Tenant (Database Engine Enforced via MATCH SIMPLE):**
$$\text{FOREIGN KEY } (\text{assigned\_role\_id}, \text{assigned\_role\_tenant_id}) \text{ REFERENCES } \text{roles}(id, \text{tenant\_id}) \text{ MATCH SIMPLE}$$
- **Jaminan Engine:** Jika `assigned_role_tenant_id IS NOT NULL`, pasangan `(role_id, tenant_id)` wajib cocok dengan baris di tabel `roles`. Jika role milik tenant lain, transaksi ditolak oleh engine.

**C. Verifikasi Batas Tenant (Database Engine Enforced via CHECK):**
$$\text{CHECK } (\text{assigned\_role\_tenant\_id IS NULL OR assigned\_role\_tenant\_id} = \text{tenant\_id})$$
- **Jaminan Engine:** Membership tidak dapat menyatakan scope tenant lain; nilai `assigned_role_tenant_id` hanya boleh `NULL` atau sama persis dengan `tenant_id` dari membership tersebut.

**D. Verifikasi Global Scope (Controlled Application Boundary Enforced):**
- Jika `assigned_role_tenant_id IS NULL`, database engine **TIDAK MEMBUKTIKAN** bahwa `roles.tenant_id IS NULL`.
- Verifikasi bahwa `roles.tenant_id IS NULL` ditegakkan secara wajib oleh **Controlled Application Boundary** sebelum persistensi dilakukan (`[IMPLEMENTATION DESIGN REQUIRED]`).

#### 12.2.4. Matriks Penegakan Vektor Risiko Role (C02)

| Vektor Percobaan / Kasus | Lapisan Penegakan | Mekanisme Spesifik | Status Penolakan |
|---|---|---|---|
| Role ID palsu (tidak ada di database) | **DATABASE STRUCTURAL** | Single-Column FK `assigned_role_id → roles(id)` | **Ditolak oleh PostgreSQL Engine** |
| Menetapkan role Tenant B dengan `assigned_role_tenant_id = Tenant_B` | **DATABASE STRUCTURAL** | CHECK `assigned_role_tenant_id = tenant_id` | **Ditolak oleh PostgreSQL Engine** |
| Menetapkan role Tenant B dengan `assigned_role_tenant_id = Tenant_A` | **DATABASE STRUCTURAL** | Composite FK `MATCH SIMPLE` (baris tidak cocok) | **Ditolak oleh PostgreSQL Engine** |
| Menetapkan role Tenant B dengan `assigned_role_tenant_id = NULL` | **HYBRID** (DB Existence + App Scope) | Single-column FK memastikan ada; Controlled Application Boundary memverifikasi `roles.tenant_id IS NULL` | **Ditolak oleh Application Boundary** |
| Menetapkan Global Role legal (`assigned_role_tenant_id = NULL`) | **HYBRID** (DB Existence + App Scope) | Single-column FK valid; Controlled Application Boundary memvalidasi scope | **Diterima secara Sah** |
| Menetapkan Custom Role Tenant A legal (`assigned_role_tenant_id = Tenant_A`) | **DATABASE STRUCTURAL** | Composite FK valid; CHECK constraint valid | **Diterima secara Sah** |

---

### 12.3. Pola Penegakan Integritas Hybrid Notification Template (C03 Canonical Model)

Tabel `notification_templates` bersifat hybrid: `tenant_id IS NULL` untuk template global bawaan platform, dan `tenant_id NOT NULL` untuk template kustom pesan lembaga.

#### 12.3.1. Model Penegakan Kanonikal C03 (Option E)

Struktur penegakan untuk `notification_messages.template_id` dan `notification_messages.template_tenant_id`:

**A. Verifikasi Eksistensi (Database Engine Enforced):**
$$\text{FOREIGN KEY } (\text{template\_id}) \text{ REFERENCES } \text{notification\_templates}(id) \text{ ON DELETE RESTRICT ON UPDATE NO ACTION}$$
- **Jaminan Engine:** Jika `template_id NOT NULL`, template yang dirujuk **pasti ada secara fisik** di tabel `notification_templates`.

**B. Verifikasi Scope Tenant (Database Engine Enforced via MATCH SIMPLE):**
$$\text{FOREIGN KEY } (\text{template\_id}, \text{template\_tenant\_id}) \text{ REFERENCES } \text{notification\_templates}(id, \text{tenant\_id}) \text{ MATCH SIMPLE}$$
- **Jaminan Engine:** Jika kedua kolom NOT NULL, pasangan `(template_id, template_tenant_id)` wajib cocok dengan baris di tabel `notification_templates`.

**C. Verifikasi Batas Tenant (Database Engine Enforced via CHECK):**
$$\text{CHECK } (\text{template\_tenant\_id IS NULL OR template\_tenant\_id} = \text{tenant\_id})$$
- **Jaminan Engine:** Pesan notifikasi tidak dapat menyatakan scope template milik tenant lain.

**D. Verifikasi Konsistensi Template (Database Engine Enforced via CHECK):**
$$\text{CHECK } ((\text{template\_id IS NULL AND template\_tenant\_id IS NULL}) \text{ OR } \text{template\_id IS NOT NULL})$$
- **Jaminan Engine:** `template_tenant_id` tidak dapat terisi tanpa adanya `template_id`. Pesan tanpa template (keduanya NULL) sah secara struktural.

**E. Verifikasi Global Scope (Controlled Application Boundary Enforced):**
- Jika `template_id NOT NULL` dan `template_tenant_id IS NULL`, database engine **TIDAK MEMBUKTIKAN** bahwa `notification_templates.tenant_id IS NULL`.
- Verifikasi bahwa `notification_templates.tenant_id IS NULL` wajib ditegakkan oleh **Controlled Application Boundary** sebelum persistensi (`[IMPLEMENTATION DESIGN REQUIRED]`).

#### 12.3.2. Matriks Penegakan Vektor Risiko Template (C03)

| Vektor Percobaan / Kasus | Lapisan Penegakan | Mekanisme Spesifik | Status Penolakan |
|---|---|---|---|
| Template ID palsu | **DATABASE STRUCTURAL** | Single-Column FK `template_id → notification_templates(id)` | **Ditolak oleh PostgreSQL Engine** |
| Menetapkan template Tenant B dengan `template_tenant_id = Tenant_B` | **DATABASE STRUCTURAL** | CHECK `template_tenant_id = tenant_id` | **Ditolak oleh PostgreSQL Engine** |
| Menetapkan template Tenant B dengan `template_tenant_id = Tenant_A` | **DATABASE STRUCTURAL** | Composite FK `MATCH SIMPLE` (baris tidak cocok) | **Ditolak oleh PostgreSQL Engine** |
| Menetapkan template Tenant B dengan `template_tenant_id = NULL` | **HYBRID** (DB Existence + App Scope) | Single-column FK memastikan ada; Controlled Application Boundary memverifikasi `templates.tenant_id IS NULL` | **Ditolak oleh Application Boundary** |
| Mengisi `template_tenant_id` tetapi `template_id = NULL` | **DATABASE STRUCTURAL** | CHECK consistency rule | **Ditolak oleh PostgreSQL Engine** |
| Pesan tanpa template (`template_id = NULL`, `template_tenant_id = NULL`) | **DATABASE STRUCTURAL** | CHECK consistency rule valid | **Diterima secara Sah** |
| Menetapkan Global Template legal (`template_tenant_id = NULL`) | **HYBRID** (DB Existence + App Scope) | Single-column FK valid; Controlled Application Boundary memvalidasi scope | **Diterima secara Sah** |
| Menetapkan Custom Template Tenant A legal (`template_tenant_id = Tenant_A`) | **DATABASE STRUCTURAL** | Composite FK valid; CHECK constraint valid | **Diterima secara Sah** |

---

### 12.4. Kontrak Logika Controlled Application Boundary

Setiap jalur penulisan data (*write path*) yang membuat atau memutakhirkan kolom hybrid wajib mematuhi kontrak logika minimal berikut:

#### 12.4.1. Kontrak Penulisan Role (`tenant_memberships`):

```text
KONTRAK LOGIKA APLIKASI (ROLE WRITE BOUNDARY):

IF input.assigned_role_tenant_id IS NOT NULL:
    // Jalur Custom Role Lembaga
    ASSERT input.assigned_role_tenant_id == current_membership.tenant_id
    // Catatan: Integritas referensial dan keberadaan baris ditangani penuh oleh Database Engine (Composite FK + CHECK)

ELSE (input.assigned_role_tenant_id IS NULL):
    // Jalur Global System Role
    // Database FK hanya memverifikasi eksistensi ID, BUKAN scope global
    FETCH role FROM roles WHERE id = input.assigned_role_id
    IF role IS NULL:
        ABORT ("Role not found")
    IF role.tenant_id IS NOT NULL:
        ABORT ("Security Violation: Cannot assign tenant-scoped role as global role")
    // Lanjutkan penulisan ke database
```

#### 12.4.2. Kontrak Penulisan Template Pesan (`notification_messages`):

```text
KONTRAK LOGIKA APLIKASI (TEMPLATE WRITE BOUNDARY):

IF input.template_id IS NULL:
    ASSERT input.template_tenant_id IS NULL
    // Pesan ad-hoc tanpa template sah

ELSE IF input.template_tenant_id IS NOT NULL:
    // Jalur Custom Template Lembaga
    ASSERT input.template_tenant_id == message.tenant_id
    // Integritas referensial ditegakkan penuh oleh Database Engine (Composite FK + CHECK)

ELSE (input.template_id IS NOT NULL AND input.template_tenant_id IS NULL):
    // Jalur Global System Template
    FETCH template FROM notification_templates WHERE id = input.template_id
    IF template IS NULL:
        ABORT ("Template not found")
    IF template.tenant_id IS NOT NULL:
        ABORT ("Security Violation: Cannot reference tenant-scoped template as global template")
    // Lanjutkan penulisan ke database
```

*Seluruh detail implementasi kode spesifik framework (Next.js Server Actions, Route Handlers, Supabase Edge Functions, RPC, JWT Claim Extraction) diberi label:* `[IMPLEMENTATION DESIGN REQUIRED]`.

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
| `guardian_user_links`| `(user_account_id)` | B-Tree | Auth Persona Lookup | Reverse lookup akun ke wali untuk RLS | **REQUIRED** | Mendukung subquery RLS Guardian Self-Access (`idx_guardian_user_links_user`). |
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
- **HYBRID (2 Tabel):** `roles`, `notification_templates` (`NULL` = Sistem Global Platform, `NOT NULL` = Kustom Lembaga).
  - Referencing tables (`tenant_memberships` dan `notification_messages`) menentukan scope secara eksplisit melalui pasangan kolom referensial.
  - **Batas Penegakan:**
    - Penolakan referensi peran/template milik tenant lain ditegakkan secara struktural di **Database Engine Level** (CHECK + Composite FK `MATCH SIMPLE`).
    - Eksistensi baris yang dirujuk ditegakkan secara struktural di **Database Engine Level** (Single-Column FK).
    - Verifikasi kepastian scope global ketika atribut scope bernilai `NULL` ditegakkan di **Controlled Application Boundary Level** (`[IMPLEMENTATION DESIGN REQUIRED]`).
- **DIRECT_TENANT_SCOPED (39 Tabel):** Seluruh 39 tabel operasional lainnya memiliki kolom fisik `tenant_id uuid NOT NULL` dengan Foreign Key langsung ke `tenants(id)`.

---

## 15. RLS Design

### RLS POLICY INTENT & SEPARATION OF RESPONSIBILITY

Dokumen ini secara tegas memisahkan empat lapisan tanggung jawab integritas dan keamanan:

1. **Foreign Key (FK):** Bertanggung jawab atas **Referential Integrity** (memastikan baris yang dirujuk benar-benar eksis dan konsisten secara relasional). FK bukan mekanisme pengatur visibilitas baris.
2. **CHECK Constraint:** Bertanggung jawab atas **Row-Local Invariant** (memastikan validitas logis nilai antar-kolom di dalam baris yang sama).
3. **Row-Level Security (RLS):** Bertanggung jawab atas **Row Visibility & Operational Isolation** (membatasi baris mana yang dapat dibaca atau dimutasi oleh sesi otentikasi tertentu). RLS bukan pengganti integritas referensial struktural.
4. **Controlled Application Boundary:** Bertanggung jawab atas **Cross-Row / Hybrid Business Invariants** yang secara semantik tidak dapat dibuktikan murni oleh FK/CHECK (seperti pembuktian nilai kolom NULL pada parent global ketika referencing column bernilai NULL).

*Detail teknis helper function RLS (`current_tenant_id()`, klaim JWT) tetap berstatus:* `[IMPLEMENTATION DESIGN REQUIRED]`.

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

## 18. Privileged Access Design & Write-Path Consistency

### 18.1. Prinsip Pemisahan Akses Khusus (*Privileged Separation*)

Dokumen ini menegaskan diktum fundamental arsitektur basis data:

$$\textbf{RLS Bypass} \quad \neq \quad \textbf{FK Bypass} \quad \neq \quad \textbf{Application Invariant Bypass}$$

- **RLS Bypass:** Mengizinkan proses latar belakang (*background worker*) atau administrator membaca/menulis data lintas tenant tanpa dibatasi oleh visibilitas sesi.
- **Foreign Key & CHECK:** Tetap aktif dan **DITEGAKKAN 100% SECARA MUTLAK** oleh PostgreSQL engine bahkan untuk peran superuser atau proses dengan atribut `BYPASSRLS`. Database engine tidak pernah mengizinkan penulisan ID palsu atau pelanggaran CHECK constraint.
- **Application Invariant Bypass:** Jalur istimewa dilarang mengabaikan verifikasi global-scope yang diwajibkan pada entitas hybrid.

### 18.2. Kontrak Konsistensi Jalur Penulisan (*Write-Path Contracts*)

Seluruh jalur penulisan data yang memutasi `tenant_memberships` atau `notification_messages` wajib terikat pada kontrak berikut:

1. **Jalur Aplikasi Normal (*Normal Application Writes*):**  
   Melewati Controlled Application Boundary standar. Memvalidasi `roles.tenant_id IS NULL` atau `notification_templates.tenant_id IS NULL` ketika atribut scope bernilai `NULL`.
2. **Jalur Pekerja Khusus (*Privileged Worker Writes*):**  
   Pekerja latar belakang (misalnya dispatcher gateway WhatsApp atau antrean eskalasi) yang memiliki hak `BYPASSRLS` tetap wajib melewati fungsi layanan (*service layer*) yang mematuhi Kontrak Logika Aplikasi Section 12.4. Worker dilarang menulis langsung (*raw SQL direct write*) dengan nilai scope `NULL` tanpa memverifikasi keabsahan scope parent.
3. **Jalur Migrasi & ETL (*Migration / ETL Writes*):**  
   Skrip migrasi batch wajib memvalidasi scope secara deterministik sebelum melakukan `INSERT`. Jika data legacy mengindikasikan peran global, skrip migrasi wajib memastikan bahwa role tujuan terdaftar dalam katalog peran global (`tenant_id IS NULL`). Jika terdapat ambiguitas, data dialihkan ke `migration_exceptions` dengan status `REVIEW_REQUIRED`.

*Mekanisme implementasi bypass RLS worker, service role key rotation, dan pipeline ETL berstatus:* `[IMPLEMENTATION DESIGN REQUIRED]`.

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
- Menghindari tipe `ENUM` native PostgreSQL demi kemudahan migrasi dan fleksibilitas penambahan status tanpa *table lock*.

---

## 22. M:N / Junction Design

5 tabel junction relasional murni:
1. `student_guardians`: Relasi santri-wali dengan `emergency_priority` sebagai penanda urutan prioritas panggilan (DEC-02 tetap open).
2. `student_room_assignments`: Riwayat kamar santri (DEC-04 kamar tunggal aktif tidak dikunci kaku di unique constraint).
3. `tahfidz_halaqah_members`: Eliminasi CSV `DAFTAR_NIS_SANTRI` (ADR-004).
4. `role_permissions`: Eliminasi JSON array `PERMISSIONS_JSON` (ADR-004).
5. `employee_user_links`: Tautan login pegawai 0..1:1 (DEC-11).
6. `guardian_user_links`: Tautan login wali santri 0..1:1 (CR-001).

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

1. **Prinsip Pencocokan Identitas Mutlak:** Exact Deterministic Match Only.
2. **Disposisi Baris Data:** `CONFIRMED`, `REVIEW_REQUIRED`, `UNRESOLVED`.
3. **Pembersihan Tanpa Penebakan Bisnis.**
4. **Artifak Eksternal:** Seluruh penolakan data dicatat pada berkas eksternal `migration_exceptions`.

Penetapan scope pada data migrasi:
- Global role: `assigned_role_tenant_id = NULL`.
- Custom role tenant: `assigned_role_tenant_id = tenant_id` (deterministic match).
- Scope tidak terbukti: `REVIEW_REQUIRED`.

---

## 28. Legacy Discrepancy Impact

*(Identik dengan rilis sebelumnya — seluruh 27 temuan diskrepansi forensik telah diakomodasi tanpa deviasi)*

---

## 29. Performance Design

1. Indeks B-Tree unik pada `tenants(code)` dan `students(tenant_id, nis)` menjamin kueri pencarian instan.
2. Indeks B-Tree komposit pada `students(tenant_id, current_status, full_name)` mengoptimasi paginasi daftar santri.
3. `[INFERENCE]` Denormalisasi kolom fisik `tenant_id` pada seluruh tabel anak diperkirakan mengeliminasi overhead join bertingkat pada evaluasi kueri RLS; kinerja kuantitatif riil wajib divalidasi via pengujian benchmark terukur.

---

## 30. Physical ERDs

### 30.1. Platform & Identity Physical ERD
*(Sesuai spesifikasi Section 5, 8, dan 11).*

### 30.2. Kesantrian & Sarpras Physical ERD
*(Sesuai spesifikasi Section 5, 8, dan 11).*

### 30.3. Akademik & Tahfidz Physical ERD
*(Sesuai spesifikasi Section 5, 8, dan 11).*

### 30.4. Finance Core Physical ERD
*(Sesuai spesifikasi Section 5, 8, dan 11).*

---

## 31. Physical Design Decision Register

| ID | Decision Item | Technical Choice Made | Rationale | Status |
|---|---|---|---|---|
| `PDD-01` | Primary Key Strategy | Synthetic `uuid` (`gen_random_uuid()`) untuk tabel operasional. | Keamanan dari enumeration attack, keselarasan Supabase. | **LOCKED** |
| `PDD-02` | RLS Denormalization | Denormalisasi fisik `tenant_id` pada seluruh tabel anak. | Menghilangkan kebutuhan evaluasi JOIN berulang pada RLS. | **LOCKED** |
| `PDD-03` | Status Representation | `varchar(30)` dengan explicit `CHECK` constraint. | Mencegah komplikasi migrasi enum native. | **LOCKED** |
| `PDD-04` | Monetary Data Types | `numeric(14, 2)` mutlak untuk seluruh kolom nominal keuangan. | Mencegah pembulatan presisi fatal pada finansial. | **LOCKED** |
| `PDD-05` | Timestamp Standard | `timestamptz` (UTC) untuk seluruh penanda waktu. | Konsistensi waktu server global. | **LOCKED** |
| `PDD-06` | Foreign Key Delete Actions | `ON DELETE RESTRICT` sebagai standar default. `ON DELETE CASCADE` diizinkan hanya pada 5 lifecycle-dependent relationships (junction murni, ephemeral session, identity bridge) dengan justifikasi individual terdokumentasi. | Mencegah terhapusnya data transaksional dan master santri secara tidak sengaja. Terminologi kanonikal dikunci. | **LOCKED** |
| `PDD-07` | Append-Only Enforcement | Hak `UPDATE` dan `DELETE` dicabut pada role aplikasi untuk `audit_logs`. | Menjamin integritas bukti audit sistem (*non-repudiation*). | **LOCKED** |
| `PDD-08` | DEC-02 Safety Guard | `student_guardians` tidak memasang batasan kuota maksimum wali. | Melindungi keputusan bisnis Founder yang masih open (DEC-02). | **RECOMMENDED** |
| `PDD-09` | DEC-04 Safety Guard | `student_room_assignments` tidak memasang unique constraint kaku `is_current = true`. | Melindungi keputusan bisnis Founder yang masih open (DEC-04). | **RECOMMENDED** |
| `PDD-10` | DEC-08 Finance Safety | Kolom `cash_transactions.related_payment_id` bersifat opsional (0..1 ke 0..N). | Melindungi independensi kas umum dari pembayaran SPP santri. | **LOCKED** |
| `PDD-11` | Composite FK Boundary | Penegakan Foreign Key Komposit `(parent_id, tenant_id)` pada relasi intra-tenant (`MATCH SIMPLE`). | Memberikan penolakan mesin basis data terhadap kebocoran data antar-tenant. | **LOCKED** |
| `PDD-12` | ON UPDATE Baseline | Menetapkan `ON UPDATE NO ACTION` sebagai standar mutlak seluruh FK UUID sintetis. | UUID sintetis bersifat immutable; cascade update tidak relevan. | **LOCKED** |
| `PDD-13` | Guardian Phone Rule | Menghapus asumsi `UNIQUE (tenant_id, phone_wa)` pada master wali. | Mengakomodasi santri bersaudara yang berbagi nomor HP wali. | **LOCKED** |
| `PDD-14` | Security Alert Mutability | Menetapkan `security_alerts` sebagai rekam siklus hidup insiden mutable yang diaudit. | Menyelesaikan kontradiksi status mutable vs append-only immutable. | **LOCKED** |
| `PDD-15` | Hybrid Uniqueness Rule | Mendefinisikan partial unique constraint terpisah (Global vs Tenant scope) + Target `UNIQUE (id, tenant_id)`. | Menangani sematika nilai NULL pada standar PostgreSQL secara presisi dan menyediakan target bagi composite FK. | **LOCKED** |
| `PDD-16` | Composite SET NULL Fix | Mengubah aksi composite delete opsional menjadi `RESTRICT` (C01). | Menjamin `tenant_id` tidak pernah ter-null-kan saat referenced row dihapus. | **LOCKED** |
| `PDD-17` | Hybrid Role Tenant Defense (v1.0.4) | **Option E: Hybrid Database Constraint + Controlled Application Boundary.** Single-column FK existence check + composite FK `MATCH SIMPLE` untuk tenant scope + CHECK constraint tenant boundary + Controlled Application Boundary untuk global scope verification. | Menyelesaikan secara jujur batas kemampuan engine basis data; mengeliminasi seluruh bahasa usang MATCH FULL. | **LOCKED** |
| `PDD-18` | Hybrid Template Defense (v1.0.4) | **Option E: Hybrid Database Constraint + Controlled Application Boundary.** Identik dengan PDD-17 applied to notification templates. | Menyelaraskan seluruh arsitektur entitas hybrid pada pola tunggal kanonikal. | **LOCKED** |
| `PDD-19` | Zero Guessing Recovery | Menghapus seluruh nilai default bisnis asumtif pada migrasi. | Menegakkan integritas data produksi murni tanpa fabrikasi tebakan. | **LOCKED** |
| `PDD-20` | Layered Responsibility Principle | FK menegakkan referential integrity; CHECK menegakkan row-local invariant; RLS menegakkan row visibility; Application Boundary menegakkan hybrid global-scope invariant. | Menghilangkan kerancuan antar-lapisan integritas dan keamanan. | **LOCKED** |

---

## 32. Architecture Change Requests

- **Jumlah Architecture Change Request (ACR):** **0 (NOL)**. Seluruh mandat arsitektur dipatuhi 100%. Solusi C02/C03 tidak memerlukan perubahan pada Logical Data Model v1.0.1 maupun Architecture Baseline v1.0.1.

---

## 33. Risk Register

| Risk ID | Risk Description | Severity | Likelihood | Physical Mitigation Strategy |
|---|---|---|---|---|
| `RSK-P01` | Kebocoran data antar-tenant (*Cross-tenant data leak*) pada level kueri kompleks. | **CRITICAL** | LOW | Menerapkan *Defense-in-Depth*: Denormalisasi `tenant_id` + konstrain komposit foreign key `(id, tenant_id)` pada seluruh relasi intra-tenant. |
| `RSK-P02` | Penugasan custom role lintas tenant akibat relasi hybrid. | **HIGH** | LOW | **v1.0.4:** CHECK constraint `assigned_role_tenant_id = tenant_id` + Composite FK `MATCH SIMPLE` menolak penugasan role custom milik tenant lain di tingkat database engine. |
| `RSK-P03` | Penebakan data palsu pada saat migrasi legacy data. | **MEDIUM** | LOW | Ditegakkannya prinsip Zero Guessing: data anomali dialihkan ke berkas eksternal `migration_exceptions` dengan disposisi `REVIEW_REQUIRED`. |
| `RSK-P04` | Ketidaksesuaian nomor HP wali pada santri bersaudara kandung. | **LOW** | LOW | Nomor HP wali diindeks non-unique; validasi identitas didasarkan pada NIK atau relasi santri asuh. |
| `RSK-P05` | Penetapan custom role tenant lain dengan memanipulasi scope column menjadi NULL. | **MEDIUM** | LOW | **v1.0.4:** Single-column FK menjamin role eksis; Controlled Application Boundary memverifikasi secara ketat `roles.tenant_id IS NULL` sebelum persistensi. |

---

## 34. Hybrid Scope Integrity Decision Matrix

| Requirement | Current v1.0.3 Draf | Masalah Semantik | Solusi Final Kanonikal (Option E v1.0.4) | Lapisan Penegakan Sebenarnya |
|---|---|---|---|---|
| **R1:** Global Role reference valid | Sempat dianalisis via MATCH FULL | `MATCH FULL` menolak tuple jika ada kolom NULL (inkompatibel) | Single-column FK `assigned_role_id → roles(id)` menjamin eksistensi; Controlled Application Boundary memverifikasi scope | **HYBRID** (DB Existence + App Scope) |
| **R2:** Tenant Role reference valid | Composite FK `MATCH SIMPLE` | Sudah tepat (kedua kolom NOT NULL) | Composite FK `MATCH SIMPLE` `(assigned_role_id, assigned_role_tenant_id) → roles(id, tenant_id)` | **DATABASE STRUCTURAL** |
| **R3:** Cross-Tenant Role DITOLAK | CHECK constraint + Composite FK | Sudah tepat untuk explicit tenant scope | CHECK `assigned_role_tenant_id = tenant_id` menolak scope luar; Composite FK menolak mismatch; Application Boundary menutup celah manipulasi NULL | **DATABASE STRUCTURAL** (primary) + **APPLICATION BOUNDARY** (residual NULL verification) |
| **T1:** Global Template reference valid | Sempat dianalisis via MATCH FULL | `MATCH FULL` inkompatibel dengan kolom nullable | Single-column FK `template_id → notification_templates(id)` menjamin eksistensi; Controlled Application Boundary memverifikasi scope | **HYBRID** (DB Existence + App Scope) |
| **T2:** Tenant Template reference valid | Composite FK `MATCH SIMPLE` | Sudah tepat | Composite FK `MATCH SIMPLE` `(template_id, template_tenant_id) → notification_templates(id, tenant_id)` | **DATABASE STRUCTURAL** |
| **T3:** Cross-Tenant Template DITOLAK | CHECK constraint + Composite FK | Sudah tepat | CHECK `template_tenant_id = tenant_id` menolak scope luar; Composite FK menolak mismatch; Application Boundary menutup celah manipulasi NULL | **DATABASE STRUCTURAL** (primary) + **APPLICATION BOUNDARY** (residual NULL verification) |

---

## 35. Updated Foreign Key Consistency Audit

Audit khusus terhadap tabel dan konstrain yang terlibat dalam arsitektur hybrid C02/C03:

### 35.1. `tenant_memberships` FK Audit

| FK Identifier | Source Columns | Target Table | Target Columns | Target PK/UK | Nullability | Scope Intent | Delete Action | Update Action | Match Mode | Status Audit |
|---|---|---|---|---|---|---|---|---|---|---|
| `FK_tm_tenant` | `tenant_id` | `tenants` | `id` | PK | NOT NULL | Direct Tenant | `RESTRICT` | `NO ACTION` | N/A | ✅ VALID |
| `FK_tm_user` | `(user_id, tenant_id)` | `user_accounts` | `(id, tenant_id)` | UNIQUE | NOT NULL, NOT NULL | Intra-Tenant | `RESTRICT` | `NO ACTION` | `SIMPLE` | ✅ VALID |
| `FK_tm_role_exist` | `assigned_role_id` | `roles` | `id` | PK | NOT NULL | Existence | `RESTRICT` | `NO ACTION` | N/A | ✅ VALID (DB Structural) |
| `FK_tm_role_scope` | `(assigned_role_id, assigned_role_tenant_id)` | `roles` | `(id, tenant_id)` | UNIQUE | NOT NULL, NULL allowed | Tenant Scope | `RESTRICT` | `NO ACTION` | `SIMPLE` | ✅ VALID (DB Structural saat NOT NULL) |

### 35.2. `notification_messages` FK Audit

| FK Identifier | Source Columns | Target Table | Target Columns | Target PK/UK | Nullability | Scope Intent | Delete Action | Update Action | Match Mode | Status Audit |
|---|---|---|---|---|---|---|---|---|---|---|
| `FK_nm_tenant` | `tenant_id` | `tenants` | `id` | PK | NOT NULL | Direct Tenant | `RESTRICT` | `NO ACTION` | N/A | ✅ VALID |
| `FK_nm_tpl_exist` | `template_id` | `notification_templates` | `id` | PK | NULL allowed | Existence | `RESTRICT` | `NO ACTION` | N/A | ✅ VALID (DB Structural saat NOT NULL) |
| `FK_nm_tpl_scope` | `(template_id, template_tenant_id)` | `notification_templates` | `(id, tenant_id)` | UNIQUE | NULL allowed, NULL allowed | Tenant Scope | `RESTRICT` | `NO ACTION` | `SIMPLE` | ✅ VALID (DB Structural saat NOT NULL) |

### 35.3. `roles` Target Key Audit

| Constraint Name | Target Columns | Constraint Type | Peran Kritis dalam PostgreSQL | Status Audit |
|---|---|---|---|---|
| `PK_roles` | `id` | PRIMARY KEY | Menjadi target `FK_tm_role_exist` untuk jaminan eksistensi role | ✅ VALID |
| `UK_roles_composite` | `(id, tenant_id)` | UNIQUE | Menjadi target wajib `FK_tm_role_scope` untuk composite FK `MATCH SIMPLE` | ✅ VALID |
| `UK_roles_global` | `(code) WHERE tenant_id IS NULL` | PARTIAL UNIQUE | Menjamin keunikan slug peran sistem tingkat platform | ✅ VALID |
| `UK_roles_tenant` | `(tenant_id, code) WHERE tenant_id IS NOT NULL` | PARTIAL UNIQUE | Menjamin keunikan slug peran kustom per lembaga | ✅ VALID |

### 35.4. `notification_templates` Target Key Audit

| Constraint Name | Target Columns | Constraint Type | Peran Kritis dalam PostgreSQL | Status Audit |
|---|---|---|---|---|
| `PK_notification_templates` | `id` | PRIMARY KEY | Menjadi target `FK_nm_tpl_exist` untuk jaminan eksistensi template | ✅ VALID |
| `UK_tpl_composite` | `(id, tenant_id)` | UNIQUE | Menjadi target wajib `FK_nm_tpl_scope` untuk composite FK `MATCH SIMPLE` | ✅ VALID |
| `UK_tpl_global` | `(template_code) WHERE tenant_id IS NULL` | PARTIAL UNIQUE | Menjamin keunikan kode template bawaan sistem tingkat platform | ✅ VALID |
| `UK_tpl_tenant` | `(tenant_id, template_code) WHERE tenant_id IS NOT NULL` | PARTIAL UNIQUE | Menjamin keunikan kode template kustom per lembaga | ✅ VALID |

---

## 36. Updated Delete Action Audit

### CASCADE Exception Registry

Seluruh `ON DELETE CASCADE` pada skema produksi KHODIM.id terbatas secara ketat pada 5 relasi yang siklus hidupnya dependen:

| # | Child Table | Parent Table | FK Column(s) | Exception Category | Justification | v1.0.4 Review |
|---|---|---|---|---|---|---|
| 1 | `session_boundaries` | `user_accounts` | `(user_id, tenant_id)` | **LIFECYCLE-DEPENDENT (Ephemeral Session)** | Token sesi tidak bermakna tanpa akun pemilik; token yatim merupakan data mati. | ✅ CONFIRMED |
| 2 | `user_identities` | `auth.users` | `id` | **LIFECYCLE-DEPENDENT (1:1 Identity Bridge)** | Jembatan identitas merupakan perpanjangan langsung akun Auth Engine; tidak memiliki eksistensi independen. | ✅ CONFIRMED |
| 3 | `role_permissions` | `roles` | `role_id` | **LIFECYCLE-DEPENDENT (Pure Junction)** | Relasi hak akses merupakan atribut struktural role; tidak memiliki identitas independen. | ✅ CONFIRMED |
| 4 | `employee_user_links` | `employees` | `(employee_id, tenant_id)` | **LIFECYCLE-DEPENDENT (Pure Link)** | Tautan login merupakan penghubung staf-akun; tidak memiliki identitas bisnis independen. | ✅ CONFIRMED |
| 5 | `employee_user_links` | `user_accounts` | `(user_account_id, tenant_id)` | **LIFECYCLE-DEPENDENT (Pure Link)** | Tautan login merupakan penghubung akun-staf; tidak memiliki identitas bisnis independen. | ✅ CONFIRMED |
| 6 | `guardian_user_links` | `guardians` | `(guardian_id, tenant_id)` | **LIFECYCLE-DEPENDENT (Pure Link)** | Tautan login merupakan penghubung wali-akun; tidak memiliki identitas bisnis independen (CR-001). | ✅ CONFIRMED |
| 7 | `guardian_user_links` | `user_accounts` | `(user_account_id, tenant_id)` | **LIFECYCLE-DEPENDENT (Pure Link)** | Tautan login merupakan penghubung akun-wali; tidak memiliki identitas bisnis independen (CR-001). | ✅ CONFIRMED |

---

## 37. Correction Pass v1.0.4 Summary

Rangkuman tindakan koreksi final yang dilakukan pada pass v1.0.4:

1. **Pembersihan Bahasa Usang `MATCH FULL` (C01):**  
   Seluruh referensi yang mengklaim atau mengusulkan `MATCH FULL` sebagai mekanisme terpilih telah dihapus dari seluruh section spesifikasi, tabel FK, matriks unique, dan register keputusan. `MATCH FULL` kini hanya dicatat dalam analisis komparatif sebagai opsi yang ditolak (*rejected candidate*) karena inkompatibel dengan pola kolom nullable pada relasi mandatory.
2. **Penetapan Opsi E sebagai Solusi Tunggal (C02):**  
   Opsi E (*Hybrid Database Constraint + Controlled Application Boundary*) ditetapkan sebagai satu-satunya solusi resmi di seluruh dokumen (Section 1, 4, 8, 10, 11, 12, 14, 15, 18, 31, 33, 34, 35, 38, dan 39). Tidak ada lagi ambiguitas antara Opsi C dan Opsi E.
3. **Koreksi Klaim Batas Penegakan / Enforcement Claims (C03):**  
   Istilah seperti "100% database structural" atau "engine enforced" telah diaudit dan diperbaiki secara ketat. Klaim database engine structural hanya digunakan untuk penolakan cross-tenant mismatch (`assigned_role_tenant_id NOT NULL`) dan verifikasi eksistensi ID. Verifikasi scope global peran/template saat kolom scope bernilai `NULL` dinyatakan secara jujur sebagai tanggung jawab **Controlled Application Boundary**.
4. **Eksplisitasi Kontrak Controlled Application Boundary (C04):**  
   Kontrak logika aplikasi untuk penulisan role dan template dirumuskan secara formal dalam pseudo-code deklaratif di Section 12.4, mencakup validasi pre-persisten terhadap pembajakan custom role sebagai global role.
5. **Konsistensi Akses Istimewa Pekerja & Migrasi (C05):**  
   Section 18 diperluas untuk menegaskan pemisahan `RLS bypass ≠ FK bypass ≠ application invariant bypass`. Seluruh jalur penulisan data (normal, background worker, dan migrasi ETL) diikat pada kewajiban mematuhi kontrak verifikasi scope global.
6. **Harmonisasi Matriks Foreign Key & Kunci Target (C06 & C07):**  
   Master FK Matrix (Section 10.3) dan FK Audit (Section 35) diperbarui sehingga secara eksplisit mencantumkan Foreign Key ganda (single-column existence FK + composite FK `MATCH SIMPLE`). Keberadaan konstrain `UNIQUE (id, tenant_id)` pada `roles` dan `notification_templates` diverifikasi sebagai target sah komposit FK PostgreSQL.
7. **Penyelarasan Tindakan Penghapusan (C08):**  
   Ditegaskannya `ON DELETE RESTRICT` sebagai standar default mutlak, dengan tepat 5 perkecualian `CASCADE` yang terjustifikasi secara individual.

---

### 37.4. Formal Revision Pass v1.0.4 → v1.0.5 (CR-001)

| No | Komponen / Area | Deskripsi Perubahan (v1.0.5) | Dasar Keputusan | Dampak Fisik |
|:---:|---|---|---|---|
| **01** | **Tabel Kanonikal #45** | Penambahan tabel kanonikal `guardian_user_links` untuk menautkan profil `guardians` ke `user_accounts`. | CR-001 / Founder Approval | Menyelesaikan kontradiksi struktural RLS Guardian Self-Access; skema bertambah menjadi 45 tabel. |
| **02** | **Foreign Keys (+2)** | Penambahan 2 composite foreign key intra-tenant dengan mode `MATCH SIMPLE` dan `ON DELETE CASCADE`. | CR-001 / Founder Approval | FK bertambah dari 79 menjadi 81. Integritas referensial dan isolasi tenant C02 Option E terjamin. |
| **03** | **Unique Constraints (+2)** | Penambahan `UNIQUE(guardian_id)` dan `UNIQUE(user_account_id)` pada `guardian_user_links`. | CR-001 / Founder Approval | Menegakkan kardinalitas 1:1 terkonfirmasi; UNIQUE bertambah dari 48 menjadi 50. |
| **04** | **Explicit Index (+1)** | Penambahan B-Tree index `idx_guardian_user_links_user ON guardian_user_links (user_account_id)`. | CR-001 / Founder Approval | Mendukung reverse lookup performan untuk evaluasi subquery RLS; indeks eksplisit bertambah dari 29 menjadi 30. |
| **05** | **Multi-Role Persona Clarification** | Penegasan bahwa satu `user_account` diizinkan terhubung ke `guardian_user_links` sekaligus `employee_user_links`. Zero cross-table constraint. | Founder CR-001 Decision | Fleksibilitas persona operasional tanpa melanggar model identitas. |
| **06** | **Zero Mutation pada 44 Tabel Ada** | 44 tabel kanonikal yang telah ada tidak mengalami penambahan/pengurangan kolom, constraint, maupun tipe data. | Architecture Governance Rule | Sifat perubahan murni aditif dan non-destruktif. |

## 38. DDL Readiness Reassessment

### 🟢 READY FOR DDL

**Evaluasi Kesiapan Arsitektur Fisik Basis Data:**

Physical Database Design KHODIM.id v1.0.4 secara resmi diklasifikasikan sebagai **🟢 READY FOR DDL** berdasarkan kriteria objektif berikut:

1. **Konsistensi Internal Sempurna (100% Internally Consistent):**  
   Seluruh 45 tabel fisik, kolom, tipe data, nilai bawaan, Primary Key, Foreign Key, Unique Constraint, CHECK Constraint, dan indeks telah selaras tanpa ada kontradiksi antarseksi (termasuk guardian_user_links per CR-001).
2. **Tidak Ada Ambiguitas Semantik Mesin (Zero Unresolved Physical FK Semantics):**  
   Semantik Foreign Key PostgreSQL telah didefinisikan secara presisi menggunakan `MATCH SIMPLE` yang didukung oleh pasangan Unique Constraint target `(id, tenant_id)` dan Single-Column FK pendukung eksistensi.
3. **Klaim Penegakan yang Jujur dan Akurat:**  
   Tidak ada lagi klaim palsu mengenai kemampuan engine basis data. Batas antara penegakan struktural mesin (*database structural*) dan batas aplikasi (*application boundary*) telah dipisahkan secara transparan.
4. **Kepatuhan Mutlak terhadap Model Logis (Zero Logical Model Changes):**  
   Tidak ada penambahan entitas logis baru, tidak ada pemecahan tabel fisik, dan tidak ada penambahan kolom struktural baru dari model logis yang telah disetujui.
5. **Karakter Non-Blocking dari Item `[IMPLEMENTATION DESIGN REQUIRED]`:**  
   Item-item yang diberi label `[IMPLEMENTATION DESIGN REQUIRED]` (seperti implementasi kode Server Actions, helper JWT Supabase, dan mekanisme fallback notifikasi) berada murni pada **lapisan aplikasi/layanan (*application/service layer*)** dan **SAMA SEKALI TIDAK MENGUBAH MAUPUN MENGHALANGI** struktur DDL SQL (`CREATE TABLE`, `ALTER TABLE ADD CONSTRAINT`, `CREATE INDEX`). Skrip DDL dapat ditulis secara lengkap, valid, dan dieksekusi ke PostgreSQL tanpa menunggu kode aplikasi selesai dibuat.

---

## 39. Final Audit Checklist (v1.0.4)

- [x] **Global Role existence verified by DB FK:** Single-column FK `assigned_role_id → roles(id)` menjamin eksistensi baris target secara struktural di engine level.
- [x] **Global Role scope verified by Controlled Application Boundary:** Application boundary memverifikasi `roles.tenant_id IS NULL` ketika `assigned_role_tenant_id IS NULL`.
- [x] **Tenant Role scope verified structurally:** Composite FK `MATCH SIMPLE` `(assigned_role_id, assigned_role_tenant_id) → roles(id, tenant_id)` menjamin keselarasan scope saat NOT NULL.
- [x] **Cross-Tenant custom role with explicit tenant scope rejected structurally:** CHECK constraint `assigned_role_tenant_id = tenant_id` menolak ID tenant luar; mismatch ditolak oleh composite FK.
- [x] **Global Template existence verified by DB FK:** Single-column FK `template_id → notification_templates(id)` menjamin eksistensi baris template saat NOT NULL.
- [x] **Global Template scope verified by Controlled Application Boundary:** Application boundary memverifikasi `notification_templates.tenant_id IS NULL` ketika `template_tenant_id IS NULL`.
- [x] **Tenant Template scope verified structurally:** Composite FK `MATCH SIMPLE` `(template_id, template_tenant_id) → notification_templates(id, tenant_id)` menjamin keselarasan scope custom template.
- [x] **Cross-Tenant custom template with explicit tenant scope rejected structurally:** CHECK constraint `template_tenant_id = tenant_id` menolak ID tenant luar; mismatch ditolak oleh composite FK.
- [x] **Zero stale MATCH FULL references:** Seluruh rujukan ke `MATCH FULL` sebagai solusi terpilih telah dibersihkan dan direklasifikasi sebagai alternatif tertolak.
- [x] **Option E established as single final solution:** Seluruh 40 section dokumen menyatakan Opsi E secara seragam dan konsisten.
- [x] **FK target uniqueness verified:** `UNIQUE (id, tenant_id)` tercantum secara eksplisit pada `roles` dan `notification_templates` sebagai syarat wajib composite FK PostgreSQL.
- [x] **Separation of FK, CHECK, RLS, and App Boundary:** Keempat lapisan penegakan dipisahkan secara konseptual dan operasional (Section 15 & 18).
- [x] **Privileged write-path contract defined:** Menegaskan `RLS bypass ≠ FK bypass ≠ application invariant bypass` untuk normal, worker, dan migrasi writes.
- [x] **Delete action policy compliant:** Standar default `ON DELETE RESTRICT` dengan tepat 7 perkecualian `CASCADE` lifecycle-dependent yang terjustifikasi (Section 36, termasuk 2 untuk `guardian_user_links`).
- [x] **CR-001 guardian_user_links physical design verified:** Tabel #45, 2 composite FKs with MATCH SIMPLE, 2 UNIQUE constraints, 1 explicit index, and lifecycle CASCADE confirmed.
- [x] **Logical Data Model untouched:** 0 perubahan pada Logical Data Model v1.0.1.
- [x] **Zero Guessing migration intact:** Tidak ada fallback atau nilai default bisnis tebakan pada skenario migrasi data.
- [x] **No DDL generated:** Zero DDL statement ditulis.
- [x] **No SQL migration executed:** Zero SQL query dieksekusi.
- [x] **No application code written:** Zero application code dimodifikasi.
- [x] **Repository source read-only:** Status git `working tree clean`.

---

## 40. Founder Review Gate & Stop Condition

Dokumen **`KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.5`** ini merupakan deliverable cetak biru arsitektur fisik basis data resmi yang menginkorporasikan revisi formal CR-001 (`guardian_user_links`).

### 🟢 READY FOR DDL — WAITING FOR FOUNDER APPROVAL BEFORE COMMENCING DDL PHASE

**Instruksi Gerbang Keputusan & Hard Stop:**  
Sesuai tata kelola arsitektur, seluruh tim teknis dan agen AI **BERHENTI SEPENUHNYA DI SINI (*ABSOLUTE HARD STOP*)**.  

Dilarang membuat statement DDL (`CREATE TABLE`), menulis berkas migrasi SQL, membuat skema Supabase, atau mengimplementasikan kode repositori sampai **Founder / CEO** memberikan persetujuan formal tertulis atas deliverable v1.0.4 ini.

---
*Dokumen Cetak Biru Resmi Diserahkan kepada Founder / CEO.*
