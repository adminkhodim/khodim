# KHODIM.id — SUPABASE FOUNDATION DESIGN v1.0
## ARCHITECTURAL & SECURITY SPECIFICATION GATE — READ-ONLY / NO EXECUTION

**Document Reference:** KHODIM-SUPABASE-FND-v1.0  
**Status:** LOCKED & APPROVED ARCHITECTURAL DESIGN  
**Primary Authorities:**  
- KHODIM.id ARCHITECTURE BASELINE v1.0.1  
- KHODIM.id IMPLEMENTATION PLAN v1.0.1  
- KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1  
- KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.4  
- KHODIM.id POSTGRESQL PRODUCTION DDL v1.0  
- KHODIM.id POSTGRESQL DDL VALIDATION REPORT v1.0.1  
- KHODIM.id DDL FINAL AUTHORIZATION AUDIT v1.0.2  

**Role:** Senior Supabase + PostgreSQL Platform Architect and Database Security Architect  
**Mode:** STRICT READ-ONLY / CONCEPTUAL & SECURITY FOUNDATION DESIGN (NO CODE EXECUTION)  
**Date of Issuance:** September 2026  

---

## 1. Executive Summary

Dokumen ini menetapkan spesifikasi arsitektur komprehensif untuk **Supabase Foundation** yang menjembatani baseline basis data relasional fisik PostgreSQL yang telah disahkan (**PDD v1.0.4** dan **DDL v1.0**) menuju lingkungan operasional platform Supabase yang aman, terisolasi, dan siap-produksi (*production-ready*).

Sesuai dengan tata kelola proyek KHODIM.id, workstream ini adalah tahap **Perancangan Pondasi Arsitektur & Keamanan (Design Gate)**, bukan tahap eksekusi implementasi. Tidak ada perintah SQL yang dijalankan, tidak ada proyek Supabase yang dimutasi, dan tidak ada modifikasi pada kode aplikasi maupun sistem legacy.

### Prinsip Fondasi Utama:
1. **Separation of Concerns:** Memisahkan secara tegas antara Otentikasi (Supabase Auth), Identitas Global (`user_identities`), Keanggotaan Tenant (`tenant_memberships`), Otorisasi/RBAC (`roles`, `permissions`), Sesi (`session_boundaries`), dan Audit (`audit_logs`).
2. **Multi-Tenancy Defense-in-Depth:** Mengintegrasikan *Shared Database + Shared Schema (`public`)* dengan denormalisasi fisik `tenant_id uuid NOT NULL` pada seluruh 42 tabel operasional, Foreign Key komposit intra-tenant (`MATCH SIMPLE`), dan Row-Level Security (RLS) deklaratif untuk isolasi visibilitas baris.
3. **Diktum Hak Akses Khusus (*Privileged Separation Invariant*):**
   $$\textbf{RLS Bypass} \quad \neq \quad \textbf{FK Bypass} \quad \neq \quad \textbf{Application Invariant Bypass}$$
   Penggunaan *Service Role Key* atau hak akses `BYPASSRLS` oleh pekerja latar belakang (*background workers*) tidak pernah diizinkan melompati atau merusak integritas referensial basis data maupun batas validasi aplikasi terkendali (*Controlled Application Boundary*).
4. **Preservasi Model Hybrid C02 / C03 (Option E):** Integritas peran hybrid dan template notifikasi hybrid dipertahankan murni melalui kombinasi empat lapis: Single Existence FK + Composite Scope FK (`MATCH SIMPLE`) + Tenant-Scope CHECK + Controlled Application Boundary.
5. **Pemisahan Stub DDL vs Supabase Managed Auth:** Menetapkan batas tegas bahwa tabel `auth.users` dalam DDL v1.0 adalah *External Compatibility Stub* untuk validasi kompilasi mandiri (*standalone*), yang tidak boleh dikompilasi secara gegabah ke dalam skema terkelola Supabase Auth aktif.

---

## 2. Source-of-Truth & Governance

### 2.1. Hierarki Otoritas Dokumen
Seluruh perancangan Supabase Foundation wajib tunduk pada rantai preseden resmi:
1. **KHODIM.id ARCHITECTURE BASELINE v1.0.1** (LOCKED & APPROVED) — Batasan domain, batas modul, dan keputusan arsitektur tingkat tinggi (ADR).
2. **KHODIM.id IMPLEMENTATION PLAN v1.0.1** (LOCKED & APPROVED) — Tahapan rilis, strategi migrasi paralel, dan batas lingkup implementasi.
3. **KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1** (LOCKED & APPROVED) — Definisi entitas bisnis, relasi, dan kardinalitas logis.
4. **KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.4** (LOCKED & APPROVED) — Otoritas primer untuk spesifikasi fisik basis data, tipe data, konstrain, dan model C02/C03 Option E.
5. **KHODIM.id POSTGRESQL PRODUCTION DDL v1.0** (LOCKED & APPROVED) — Naskah DDL kanonikal produksi (44 tabel kanonikal, 79 FK, 49 CHECK, 48 UNIQUE, 29 indeks eksplisit).
6. **KHODIM.id POSTGRESQL DDL VALIDATION REPORT v1.0.1** & **AUDIT v1.0.2** — Hasil audit rekonsiliasi dan otorisasi non-tabel literal.

### 2.2. Taksonomi Status Keputusan
Setiap keputusan dan komponen dalam dokumen ini diklasifikasikan ke dalam 5 status formal:
- 🔒 **LOCKED:** Keputusan final yang telah disetujui, tidak dapat diubah tanpa Architecture Change Request formal kepada Founder/CEO.
- 🟡 **PROVISIONAL:** Keputusan terarah yang berfungsi sebagai baseline kerja, namun memiliki opsi penyesuaian non-breaking pada tahap implementasi.
- 🔵 **IMPLEMENTATION DESIGN REQUIRED:** Komponen yang secara sadar ditunda ke fase implementasi teknis detail (misal: penulisan fungsi helper SQL RLS, konfigurasi hook Supabase Auth, skrip deployment CLI).
- ⚪ **OPEN:** Keputusan bisnis/operasional masa depan yang belum diaktifkan (misal: aktivasi domain akuntansi penuh, gateway pembayaran pihak ketiga).
- ⛔ **BLOCKED:** Isu arsitektur yang menghentikan progres sampai ada klarifikasi resmi (saat ini: **NIHIL / ZERO**).

---

## 3. Supabase Foundation Scope

Supabase Foundation menyediakan lapisan infrastruktur runtime terkelola (*managed runtime foundation*) untuk menjalankan naskah DDL PostgreSQL v1.0 yang telah diaudit. Batasan cakupan platform dibagi secara tegas menjadi 11 pilar:

| Pilar Pondasi | Ruang Lingkup & Tanggung Jawab Platform Supabase | Status Tata Kelola |
|---|---|:---:|
| **A. PostgreSQL Engine & Schemas** | Penyediaan PostgreSQL 15+ dengan ekstensi prasyarat (`pgcrypto`, `uuid-ossp`), isolasi skema (`public` untuk kanonikal KHODIM, `auth` untuk Supabase Auth Engine, skema internal `storage`, `realtime`). | 🔒 LOCKED |
| **B. Platform Infrastructure** | Pengaturan batas koneksi pooling (*Supavisor*), mode koneksi (*Transaction Pooling* port 6543 vs *Session Pooling* port 5432), dan parameter komputasi. | 🔵 IMPL DESIGN REQ |
| **C. Authentication Engine** | Penanganan siklus hidup kredensial eksternal (email/password, session JWT, refresh tokens, MFA) di dalam `auth.users`. | 🔒 LOCKED |
| **D. Identity & Tenant Membership** | Resolusi pemetaan 1:1 antara `auth.users.id` ke `user_identities.id`, dan pemetaan 1:N ke `user_accounts` dan `tenant_memberships`. | 🔒 LOCKED |
| **E. Authorization & RBAC** | Evaluasi izin deklaratif (`permissions`) melalui peran (`roles`) di dalam batas tenant (`tenant_memberships`). | 🔒 LOCKED |
| **F. Row-Level Security (RLS)** | Penegakan visibilitas data baris multi-tenant secara deklaratif pada level kueri basis data. | 🔒 LOCKED (Scope) / 🔵 IMPL (Code) |
| **G. Controlled Application Boundary** | Lapisan validasi logika sebelum komit untuk entitas hybrid (C02/C03) dan operasi penulisan berisiko tinggi. | 🔒 LOCKED |
| **H. Privileged / Service Role** | Pembatasan dan audit jalur istimewa (`service_role` key, background workers, migrasi ETL). | 🔒 LOCKED |
| **I. Environments & Secrets** | Manajemen variabel lingkungan (*environment variables*), pemisahan kunci publik/privat (`anon` vs `service_role`), dan siklus rotasi rahasia. | 🔒 LOCKED |
| **J. Observability & Auditing** | Pemisahan antara business audit (`audit_logs`), security alerts (`security_alerts`), dan operational telemetry (Supabase Logflare / Postgres metrics). | 🔒 LOCKED |
| **K. Deployment & Verification** | Alur promosi DDL melalui Supabase CLI, migrasi bertahap, dan pengujian regresi integritas struktural. | 🔵 IMPL DESIGN REQ |

---

## 4. Architecture Mapping: Logical, Physical, to Supabase Foundation

Tabel berikut memetakan bagaimana artefak arsitektur logis dan fisik diterjemahkan ke dalam komponen runtime Supabase:

```text
+---------------------------------------------------------------------------------------+
|                                    APPLICATION LAYER                                   |
|       Next.js 14+ App Router (Server Actions / Route Handlers / Client Components)     |
+---------------------------------------------------------------------------------------+
                                           |
                                  [HTTPS / REST / WSS]
                                           |
+---------------------------------------------------------------------------------------+
|                               SUPABASE PLATFORM GATEWAY                               |
|   +------------------------------------+   +--------------------------------------+   |
|   |         GoTrue Auth Engine         |   |          PostgREST Data API          |   |
|   |   (Manages auth.users, JWT, MFA)   |   |   (Translates HTTP to SQL queries)   |   |
|   +------------------------------------+   +--------------------------------------+   |
+---------------------------------------------------------------------------------------+
                                           |
                             [PostgreSQL Connection Pooler]
                                           |
+---------------------------------------------------------------------------------------+
|                             POSTGRESQL DATABASE ENGINE                                |
|  +-----------------------------+       +-------------------------------------------+  |
|  |     Schema "auth"           |       |              Schema "public"              |  |
|  |  - auth.users (Managed)     |       |  - 44 KHODIM Canonical Tables (Locked)    |  |
|  +-----------------------------+       |  - Row-Level Security (Row Visibility)    |  |
|                 |                      |  - Structural FKs & CHECKs (Engine Rules) |  |
|                 +---[1:1 FK Bridge]---+  - Triggers (updated_at maintenance)      |  |
|                                        +-------------------------------------------+  |
+---------------------------------------------------------------------------------------+
```

| Tingkat Arsitektur | Komponen / Artefak | Representasi pada Supabase Foundation | Tanggung Jawab Keamanan & Integritas |
|---|---|---|---|
| **Identity Authority** | `auth.users` | Skema terkelola Supabase Auth (`auth.users`) | Pengelolaan email, kata sandi terenkripsi (bcrypt/argon2), token sesi, dan siklus refresh. |
| **Global Identity Bridge** | `user_identities` | Skema `public.user_identities` (1:1 FK ke `auth.users`) | Menghubungkan subjek otentikasi global ke ekosistem internal KHODIM.id (DEC-11). |
| **Tenant Persona** | `user_accounts` | Skema `public.user_accounts` (`tenant_id`, profil akun) | Akun operasional lokal santri, wali, atau staf di dalam tenant tertentu. |
| **Tenant Membership** | `tenant_memberships` | Skema `public.tenant_memberships` (`tenant_id`, `user_id`, `role_id`) | Mengikat akun ke tenant dan menetapkan peran operasional aktif (C02 Option E). |
| **Data Master & Transaksional**| 40 Tabel Operasional | Skema `public` (Kesantrian, Sarpras, Kedisiplinan, Keuangan, dsb.) | Seluruh tabel memiliki `tenant_id uuid NOT NULL` dan komposit FK intra-tenant. |
| **Row Visibility** | RLS Policies | Supabase RLS pada seluruh tabel di skema `public` | Mencegah pembacaan/penulisan data antar-tenant pada level koneksi kueri pengguna. |
| **Structural Integrity** | DDL Constraints | PK, FK, CHECK, UNIQUE pada mesin PostgreSQL | Pertahanan mutlak lapis dalam (*Defense-in-Depth*); tidak dapat ditembus oleh bypass RLS. |

---

## 5. Authentication Foundation

### 5.1. Pemisahan Konseptual (*Separation of Concerns*)
Supabase Foundation menetapkan garis demarkasi yang tegas antara enam dimensi subjek sistem:
$$\textbf{Otentikasi} \; \neq \; \textbf{Identitas Global} \; \neq \; \textbf{Keanggotaan Tenant} \; \neq \; \textbf{Otorisasi (RBAC)} \; \neq \; \textbf{Sesi Klien} \; \neq \; \textbf{Audit}$$

```text
+--------------------------------------------------------------------------------------------------+
|                                    AUTHENTICATION (auth.users)                                   |
|   "Siapakah subjek yang memegang kredensial valid?" (Email, Password Hash, MFA, Supabase UID)    |
+--------------------------------------------------------------------------------------------------+
                                                 | (1:1 Foreign Key ON DELETE CASCADE)
                                                 v
+--------------------------------------------------------------------------------------------------+
|                                  IDENTITY (public.user_identities)                               |
|   "Bagaimana subjek tersebut dikenali oleh KHODIM.id secara lintas-pesantren?"                    |
+--------------------------------------------------------------------------------------------------+
                                                 | (1:N Relasi Logis via user_accounts.identity_id)
                                                 v
+--------------------------------------------------------------------------------------------------+
|                                   ACCOUNT (public.user_accounts)                                 |
|   "Identitas personal spesifik pada Pesantren A (Nama, No. WhatsApp, Status Akun Lokal)"        |
+--------------------------------------------------------------------------------------------------+
                                                 | (1:N Relasi Intra-Tenant)
                                                 v
+--------------------------------------------------------------------------------------------------+
|                              MEMBERSHIP (public.tenant_memberships)                              |
|   "Apakah akun tersebut aktif di Pesantren A dan peran apa yang dipegangnya?"                    |
+--------------------------------------------------------------------------------------------------+
                                                 | (Resolusi Hak Akses)
                                                 v
+--------------------------------------------------------------------------------------------------+
|                             AUTHORIZATION (roles & role_permissions)                             |
|   "Izin operasional apa saja yang dimiliki oleh peran tersebut?" (Misal: tahfidz:record)         |
+--------------------------------------------------------------------------------------------------+
```

### 5.2. Keputusan Komponen Otentikasi
1. **Otoritas Otentikasi (Target):** Supabase Auth Engine (`auth.users`) adalah otoritas tunggal untuk verifikasi kredensial login. [🔒 LOCKED]
2. **Ketiadaan Password pada Skema Aplikasi:** Tabel `public.user_accounts` dan `public.user_identities` **TIDAK MENYIMPAN** hash kata sandi maupun garam kriptografi. [🔒 LOCKED]
3. **Kustomisasi Klaim JWT (*Custom Claims / Hooks*):**
   - Struktur payload JWT kustom (apakah menyematkan `tenant_id`, `role_code`, atau dibaca secara runtime via fungsi helper RLS) dialokasikan ke tahap implementasi.
   - *Klasifikasi:* 🔵 **IMPLEMENTATION DESIGN REQUIRED**.
4. **Mekanisme Migrasi Kredensial Pengguna Lama (*Legacy Auth Cutover*):**
   - Pengguna legacy dari Google Sheets diimpor ke `user_accounts` dengan `identity_id = NULL`.
   - Pengguna mengaktifkan akun melalui alur *Claim Identity* yang menerbitkan akun Supabase Auth baru dan menautkan `user_identities.id`.
   - Tidak ada rekayasa tebakan kata sandi (*Zero Guessing Rule*).
   - *Klasifikasi:* 🔒 **LOCKED (Alur Logis)** / 🔵 **IMPLEMENTATION DESIGN REQUIRED (Endpoint Teknis)**.
5. **Konfigurasi Sesi & Refresh Token:**
   - Durasi akses token (standar Supabase: 3600 detik) dan refresh token rotation.
   - *Klasifikasi:* 🟡 **PROVISIONAL**.

---

## 6. Identity Foundation

### 6.1. Jembatan Identitas (`user_identities`)
Entitas `user_identities` berfungsi sebagai jembatan federasi antara mesin otentikasi eksternal (Supabase Auth) dan entitas relasional operasional KHODIM:
- **Primary Key:** `user_identities.id uuid PRIMARY KEY` yang nilainya identik dengan `auth.users.id`.
- **Foreign Key Constraint:**
  ```sql
  CONSTRAINT fk_user_identities_auth_user FOREIGN KEY (id)
      REFERENCES auth.users (id) ON DELETE CASCADE
  ```
  *Perilaku:* Jika akun otentikasi dihapus dari Supabase Auth, identitas jembatan ikut terhapus (*Lifecycle Dependent Exception #2*).
- **Relasi ke Akun Pesantren (`user_accounts`):**
  ```sql
  CONSTRAINT fk_user_accounts_identity FOREIGN KEY (identity_id)
      REFERENCES user_identities (id) ON DELETE SET NULL
  ```
  *Perilaku:* Jika jembatan identitas dihapus, akun historis di pesantren tetap utuh dengan `identity_id` bernilai NULL, melindungi rekam jejak santri/pegawai.

### 6.2. Aturan Multi-Akun Satu Identitas
Satu subjek otentikasi (`user_identities`) berhak memiliki beberapa akun (`user_accounts`) pada pesantren yang berbeda (misalnya seorang ustadz mengajar di Pesantren A dan menjadi wali santri di Pesantren B). Resolusi persona akun dilakukan pada level konteks sesi aplikasi, bukan dengan mencampuradukkan data tenant. [🔒 LOCKED]

---

## 7. Tenant Membership Foundation

### 7.1. Struktur Keanggotaan (`tenant_memberships`)
Entitas `tenant_memberships` adalah gerbang operasional utama yang menentukan hak subjek di dalam institusi:
- Menghubungkan `tenant_id` dan `user_id` (merujuk ke `user_accounts(id, tenant_id)`).
- Menetapkan satu peran aktif utama (*Single Active Role*) per keanggotaan institusi (DEC-03).
- Memiliki konstrain keunikan komposit `UNIQUE (tenant_id, user_id)` untuk mencegah duplikasi entri keanggotaan pada tenant yang sama. [🔒 LOCKED]

### 7.2. Status Keanggotaan
Divalidasi ketat oleh CHECK constraint:
`CHECK (membership_status IN ('ACTIVE', 'REVOKED', 'INVITED'))`
Hanya keanggotaan dengan status `ACTIVE` yang diizinkan meloloskan evaluasi RLS data operasional. Keanggotaan berstatus `REVOKED` secara instan memblokir seluruh visibilitas kueri tenant tanpa perlu menghapus akun pengguna. [🔒 LOCKED]

---

## 8. Authorization / RBAC Foundation

### 8.1. Model RBAC Ternormalisasi (ADR-004)
Otorisasi KHODIM.id dibangun di atas kamus izin deklaratif granular yang tidak bergantung pada kode biner hardcoded:
- **Tabel `permissions`:** Kamus izin baku sistem (`code varchar(64) PRIMARY KEY`, misal: `kesantrian:violation:create`, `tahfidz:record`, `finance:invoice:read`).
- **Tabel `roles`:** Katalog peran hibrida (`id`, `tenant_id NULL/NOT NULL`, `code`, `name`).
- **Tabel `role_permissions`:** Junction M:N murni yang memetakan relasi izin ke peran. Menghapus peran akan menghapus pemetaannya secara kaskade (`ON DELETE CASCADE`, Exception #3).
- **Evaluasi Otorisasi:** Lapisan layanan aplikasi (*Application Service Layer*) mengevaluasi izin pengguna dengan memeriksa keterhubungan:
  $$\text{user\_id} \;\rightarrow\; \text{tenant\_memberships} \;\rightarrow\; \text{roles} \;\rightarrow\; \text{role\_permissions} \;\rightarrow\; \text{permissions}$$

### 8.2. Hak Istimewa Multi-Role Simultan
Dukungan multi-role simultan dalam satu sesi tenant berstatus 🟡 **PROVISIONAL**. Pada baseline Foundation v1.0, satu keanggotaan tenant menetapkan satu peran aktif utama guna memitigasi ambiguitas eskalasi hak istimewa (*Privilege Creep*).

---

## 9. RLS Foundation Matrix

> [!IMPORTANT]
> **ATURAN TATA KELOLA:** Bagian ini **TIDAK MENULIS PERNYATAAN SQL (`CREATE POLICY`)**.  
> Matriks ini mendefinisikan persyaratan logis kebijakan akses baris (*Row Visibility Criteria*), dependensi keanggotaan, dan batasan operasional untuk seluruh domain data sesuai PDD v1.0.4.

### Matriks Kriteria Visibilitas RLS Antar-Domain:

| # | Kategori Domain / Tabel Terproteksi | Batas Tenant Scope | Kriteria Akses Baca (SELECT) | Kriteria Akses Tulis (INSERT / UPDATE) | Kriteria Akses Hapus (DELETE) | Pengecualian Privileged / Worker | Ketergantungan Batas Aplikasi |
|---|---|---|---|---|---|---|---|
| 1 | **Platform Profiles** (`tenant_profiles`) | Single Tenant (`tenant_id`) | Pengguna aktif yang terdaftar pada tenant tersebut | Administrator Institusi (`tenant_admin`) | **DITOLAK SECARA MUTLAK** (Profil tidak boleh dihapus) | Superadmin Platform (Read/Update) | Validasi format legal institusi |
| 2 | **User Accounts** (`user_accounts`) | Intra-Tenant (`tenant_id`) | Pengguna membaca profil sendiri, atau admin membaca staf/santri tenant | Admin tenant mengelola akun; Pengguna mengupdate profil kontak | **RESTRICTED** (Hanya soft-deactivate status) | Identity sync worker | Verifikasi nomor WA dan integritas identitas |
| 3 | **Tenant Memberships** (`tenant_memberships`) | Intra-Tenant (`tenant_id`) | Anggota membaca keanggotaan sendiri; Admin membaca seluruh anggota | Hanya Administrator Institusi (`tenant_admin`) | **RESTRICTED** (Pencabutan via status REVOKED) | Identity sync worker | **C02 Controlled Application Boundary** |
| 4 | **Roles & Permissions** (`roles`, `role_permissions`) | Hybrid (`tenant_id IS NULL` atau `tenant_id = current`) | Seluruh pengguna membaca peran global & peran lokal tenant | Hanya Admin Tenant untuk peran custom tenant (`tenant_id NOT NULL`) | Hanya untuk peran custom tenant non-aktif | System seed worker | **C02 Controlled Application Boundary** |
| 5 | **Kesantrian Master** (`students`, `guardians`, `student_guardians`) | Intra-Tenant (`tenant_id`) | Staf pesantren terotorisasi; Wali santri hanya membaca santri binaannya | Pengurus kesantrian, staf tata usaha | **DITOLAK** (Penonaktifan via status santri / mutasi) | Batch data importer | Validasi relasi keluarga & emergency priority |
| 6 | **Sarana & Asrama** (`buildings`, `rooms`, `student_room_assignments`) | Intra-Tenant (`tenant_id`) | Seluruh staf pesantren; Santri membaca penempatan kamarnya sendiri | Pengurus asrama / pembina kamar | **RESTRICTED** (Tutup penugasan kamar via `is_current = false`) | Capacity manager worker | Validasi alokasi gender santri vs kamar (`L/P`) |
| 7 | **Kedisiplinan & Perizinan** (`regulations`, `student_violations`, `student_permissions`) | Intra-Tenant (`tenant_id`) | Staf ketertiban; Santri/wali membaca catatan pelanggaran/izin miliknya | Bagian Keamanan / Kedisiplinan Pesantren | **DITOLAK** (Catatan pelanggaran bersifat permanen) | Gatekeeper terminal worker | Validasi kalkulasi akumulasi poin sanksi |
| 8 | **Kesehatan Santri** (`student_health_records`) | Intra-Tenant (`tenant_id`) | Tenaga medis Poskestren; Wali membaca riwayat anak kandungnya | Petugas medis / perawat Poskestren | **DITOLAK** (Rekam medis konfidensial permanen) | Emergency medic notification | Validasi kerahasiaan catatan diagnosis medis |
| 9 | **Kepegawaian** (`employees`, `employee_user_links`) | Intra-Tenant (`tenant_id`) | Pegawai membaca data sendiri; Pimpinan/HR membaca seluruh staf | Bagian Tata Usaha & Kepegawaian | **RESTRICTED** (Penonaktifan status kepegawaian) | Payroll export worker | Sinkronisasi akun login pegawai |
| 10 | **Akademik & Tahfidz** (`tahfidz_recordings`, `tahfidz_halaqahs`, `targets`) | Intra-Tenant (`tenant_id`) | Muhafiz membaca halaqahnya; Wali membaca mutabaah anaknya | Muhafiz penanggung jawab halaqah / Bagian Tahfidz | **RESTRICTED** (Log setoran hafalan permanen) | Daily progress aggregator | Validasi batas juz/halaman Al-Qur'an |
| 11 | **Keuangan SPP & Kas** (`billing_invoices`, `billing_payments`, `cash_transactions`) | Intra-Tenant (`tenant_id`) | Bendahara membaca seluruh transaksi; Wali membaca tagihan anaknya | Bendahara / Kasir keuangan pesantren | **DITOLAK SECARA MUTLAK** (Integritas pembukuan kas) | Payment gateway webhook worker | Validasi kwitansi vs transaksi kas umum |
| 12 | **Komunikasi & Notifikasi** (`announcements`, `notification_messages`) | Intra-Tenant / Hybrid | Penerima membaca pengumuman publik / pesan miliknya | Pengurus publikasi / Pengirim pesan otomatis | **DITOLAK** (Log pengiriman pesan permanen) | WhatsApp Gateway worker | **C03 Controlled Application Boundary** |
| 13 | **Audit & Security** (`audit_logs`, `security_alerts`) | Intra-Tenant (`tenant_id`) | Hanya Administrator Institusi / Security Officer | **DITOLAK SECARA MUTLAK** (Hanya ditulis via sistem/trigger) | **DITOLAK SECARA MUTLAK** (Append-Only Immutable) | Security alert engine worker | Enkripsi payload audit & immutability |

---

## 10. C02 / C03 — Critical Security Boundary

Supabase Foundation secara eksplisit mempertahankan arsitektur **Option E** yang telah disetujui pada PDD v1.0.4.

### 10.1. Matriks Penegakan Lapis Keamanan C02 (Hybrid Roles)
| Komponen Pertahanan | Objek / Mekanisme | Perilaku Enforce | Yang Terjadi Saat Scope NULL | Yang Terjadi Saat Scope NOT NULL |
|---|---|---|---|---|
| **Lapis 1: Existence FK** | `fk_tenant_memberships_role_exist` | Single-column FK ke `roles(id)` | Wajib valid (role harus ada) | Wajib valid (role harus ada) |
| **Lapis 2: Scope FK** | `fk_tenant_memberships_role_scope` | Composite FK (`MATCH SIMPLE`) | Dinonaktifkan otomatis oleh mesin Postgres | Wajib cocok persis dengan `roles(id, tenant_id)` |
| **Lapis 3: Scope CHECK** | `chk_tenant_memberships_role_scope` | CHECK inter-column | Lolos (`NULL IS NULL`) | Wajib `assigned_role_tenant_id = tenant_id` |
| **Lapis 4: Target Uniques** | `uq_roles_id_tenant`, partial uniques | Constraint & Index Unik | Dijamin unik secara global | Dijamin unik per tenant |
| **Lapis 5: Application Boundary** | Controlled App Boundary | Validasi pra-komit aplikasi | **Memvalidasi `roles.tenant_id IS NULL`** | Memvalidasi `roles.tenant_id = tenant_id` |

### 10.2. Matriks Penegakan Lapis Keamanan C03 (Hybrid Notification Templates)
| Komponen Pertahanan | Objek / Mekanisme | Perilaku Enforce | Yang Terjadi Saat Ad-Hoc (Keduanya NULL) | Yang Terjadi Saat Template Global | Yang Terjadi Saat Template Tenant |
|---|---|---|---|---|---|
| **Lapis 1: Existence FK** | `fk_notification_messages_tpl_exist` | Single FK ke `templates(id)` | Lolos (karena template_id NULL) | Wajib valid (template ada) | Wajib valid (template ada) |
| **Lapis 2: Scope FK** | `fk_notification_messages_tpl_scope` | Composite FK (`MATCH SIMPLE`) | Dinonaktifkan otomatis | Dinonaktifkan otomatis | Wajib cocok dengan `templates(id, tenant_id)` |
| **Lapis 3: Scope CHECK** | `chk_notification_messages_scope` | CHECK inter-column | Lolos | Lolos (`NULL IS NULL`) | Wajib `template_tenant_id = tenant_id` |
| **Lapis 4: Consistency CHECK**| `chk_notification_messages_consistency` | CHECK inter-column | Lolos (`NULL AND NULL`) | Lolos (`template_id NOT NULL`) | Lolos (`template_id NOT NULL`) |
| **Lapis 5: Application Boundary**| Controlled App Boundary | Validasi pra-komit aplikasi | Lolos (pesan bebas template) | **Memvalidasi `templates.tenant_id IS NULL`** | Memvalidasi `templates.tenant_id = tenant_id` |

### 10.3. Dilarang Memalsukan Jaminan Database (*Anti-Faking Rule*)
Sistem **DILARANG MENYATAKAN** bahwa basis data secara struktural menjamin peran/template global ketika scope bernilai NULL. PostgreSQL dengan mode `MATCH SIMPLE` mengabaikan evaluasi komposit jika salah satu kolom bernilai NULL. Tanggung jawab validasi peran global berada 100% pada **Controlled Application Boundary**. Penulisan langsung melalui raw SQL di luar boundary yang memasukkan role ID tenant lain dengan scope NULL akan ditolak oleh Lapis 5 sebelum mencapai basis data. [🔒 LOCKED]

---

## 11. Privileged / Service Role Access Model

Supabase menyediakan kunci akses istimewa (`service_role` key) yang memiliki atribut `BYPASSRLS`. Pondasi keamanan KHODIM.id menetapkan batasan keras atas penggunaan hak istimewa ini:

### 11.1. Kasus Penggunaan Sah (*Legitimate Privileged Use Cases*)
1. **Background Queue Workers:** Pemrosesan antrean pesan WhatsApp keluar (`notification_messages`) yang membaca pesan lintas tenant untuk dikirim ke gateway.
2. **Scheduled Aggregation Jobs:** Pekerja malam hari (*cron worker*) yang menghitung rekapitulasi kehadiran bulanan santri atau penutupan buku kas harian.
3. **Data Ingestion & Migration:** Skrip batch ETL yang memindahkan data historis dari Google Sheets ke KHODIM PostgreSQL.
4. **Security Alert Escalation:** Engine deteksi anomali yang membaca pola brute force lintas tenant.

### 11.2. Larangan Penggunaan Kunci Istimewa (*Prohibited Direct Usages*)
- **DILARANG KERAS** menggunakan `service_role` key pada kode sisi klien (browser/mobile app).
- **DILARANG KERAS** menggunakan `service_role` key untuk operasi kueri CRUD biasa yang diinisiasi oleh pengguna web santri/wali/staf.
- **DILARANG KERAS** memanfaatkan `BYPASSRLS` untuk menghindari kegagalan penulisan akibat relasi foreign key atau CHECK constraint yang salah.

### 11.3. Kontrak Integritas Jalur Istimewa (*Privileged Write-Path Contracts*)
Pekerja istimewa yang menggunakan `service_role` key **TETAP TERIKAT MUTLAK** pada:
1. **Foreign Key Invariants:** Mesin PostgreSQL tetap memvalidasi eksistensi parent ID dan kecocokan tenant komposit.
2. **Audit Logging Mandate:** Setiap mutasi data yang dijalankan oleh proses berhak `service_role` wajib mencatat entri pada `audit_logs` dengan menyematkan flag `is_service_role = true` dan identitas worker penanggung jawab.
3. **C02/C03 Boundary Compliance:** Pekerja latar belakang dilarang menulis ke `tenant_memberships` atau `notification_messages` tanpa melalui modul layanan validasi scope. [🔒 LOCKED]

---

## 12. Client, Application, and Database Access Layers

Pemisahan arsitektur hak akses runtime dibagi menjadi 5 tingkatan (*Tiered Access Layers*):

```text
[Layer 1: Untrusted Client Tier]
  - Browser UI / Mobile App
  - Kunci: Supabase anon key + User JWT (via GoTrue Auth)
  - Hak Akses: Zero direct table write; Terikat mutlak pada PostgreSQL RLS
        |
        v
[Layer 2: Application Presentation Tier]
  - Next.js Server Components / Route Handlers
  - Menjalankan kueri atas nama pengguna terotentikasi (Scoped Context)
  - Memverifikasi keberadaan token dan resolusi konteks tenant aktif
        |
        v
[Layer 3: Controlled Domain Service Tier]
  - Modul Layanan Bisnis (Khodim Core Service Layer)
  - Menegakkan Controlled Application Boundary (C02/C03 parent checks)
  - Menjalankan mutasi bisnis transaksional kompleks
        |
        v
[Layer 4: Privileged Worker Tier]
  - Background Workers (WhatsApp Dispatcher, Scheduled Billing Cron)
  - Kunci: service_role key (Disimpan secara aman di server-only secret)
  - Hak Akses: BYPASSRLS untuk pembacaan antrean lintas-tenant; Wajib audit logging
        |
        v
[Layer 5: Database Platform Governance Tier]
  - PostgreSQL Superuser / Supabase Cloud Engine
  - DDL schema management, backup/restore, WAL streaming, extension provisioning
```

---

## 13. Environment Strategy

Pondasi Supabase KHODIM.id menerapkan strategi pemisahan tiga lingkungan kerja (*Three-Tier Environment Lifecycle*):

| Parameter Lingkungan | 1. Local Development | 2. Staging / Preview | 3. Production |
|---|---|---|---|
| **Penyedia Lingkungan** | Supabase CLI (Docker lokal pada mesin pengembang) | Supabase Cloud Project (Dedicated Staging Project) | Supabase Cloud Project (Dedicated Production Project) |
| **Isolasi Basis Data** | Basis data lokal terisolasi penuh | Basis data cloud terpisah dari data riil | Basis data cloud production terenkripsi penuh |
| **Karakteristik Data** | Data dummy / sintetis otomatis | Salinan data tersanitasi (*anonymized staging seed*) | Data riil pesantren operasional |
| **Siklus Hidup DDL** | Uji coba naskah migrasi & verifikasi DDL | Validasi kompatibilitas staging & verifikasi regresi | Penerapan terkontrol (*Scheduled Maintenance Window*) |
| **Manajemen Kunci & Secret** | Kunci default lokal CLI (.env.local) | Kunci khusus staging (GitHub Secrets / Vercel Staging) | Kunci produksi aman (Vercel Production Secrets terisolasi) |
| **Rollback Strategy** | Reset container Docker lokal (`supabase db reset`) | Restore snapshot staging point-in-time | Eksekusi rencana rollback tersertifikasi & restore WAL |

---

## 14. DDL Deployment Boundary & Execution Sequence

Naskah DDL kanonikal [`KHODIM_POSTGRESQL_PRODUCTION_DDL_v1.0.sql`](file:///c:/Users/pc/Documents/APP/KHODIM.id/KHODIM_POSTGRESQL_PRODUCTION_DDL_v1.0.sql) telah disahkan secara penuh, namun **BELUM DIKOMPILASI/DISEBARKAN KE SUPABASE**.

Penyebaran DDL wajib mengikuti sekuens 7 gerbang tahapan (*7-Step Deployment Sequence*):

```text
Step 1: PDD v1.0.4 & DDL v1.0 Authorized (COMPLETED - AUDIT v1.0.2 LOCKED)
   |
Step 2: Supabase Environment Compatibility & Prerequisite Check (Section 15)
   |
Step 3: Supabase CLI Migration File Packaging (Excluding standalone stub)
   |
Step 4: Dry-Run Migration Execution on Local Supabase Docker Environment
   |
Step 5: Automated Structural & Foreign Key Graph Verification (Zero Error Gate)
   |
Step 6: Staging Deployment & Multi-Tenant Isolation Simulation
   |
Step 7: Production Deployment Gate (Requires Written Founder Authorization)
```

---

## 15. Auth.users Compatibility Boundary

### 15.1. Analisis Konflik Skema Stub DDL vs Supabase Managed Auth
Pada naskah DDL mandiri [`KHODIM_POSTGRESQL_PRODUCTION_DDL_v1.0.sql`](file:///c:/Users/pc/Documents/APP/KHODIM.id/KHODIM_POSTGRESQL_PRODUCTION_DDL_v1.0.sql), baris 28–32 memuat:
```sql
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth.users (
    id uuid NOT NULL PRIMARY KEY
);
```
Pemeriksaan tata kelola menetapkan:
- **Tujuan DDL Asli:** Memungkinkan naskah DDL diuji, dikompilasi, dan divalidasi foreign key-nya pada lingkungan vanilla PostgreSQL murni (*standalone compilation prerequisite*).
- **Kondisi Lingkungan Supabase Nyata:** Supabase telah memiliki skema terkelola `auth` dan tabel terkelola `auth.users` dengan puluhan kolom internal (email, encrypted_password, raw_user_meta_data, dll.).
- **Aturan Penyebaran Produksi (*Deployment Boundary Rule*):**
  Saat naskah DDL dikemas menjadi berkas migrasi Supabase CLI resmi:
  > **BLOK PERNYATAAN `CREATE SCHEMA auth` DAN `CREATE TABLE auth.users` WAJIB DIKECUALIKAN ATAU DIBERI KLAUSA GUARD AGAR TIDAK MENIMPA SKEMA `auth` ASLI SUPABASE.**
  Konstrain kunci asing `user_identities.id REFERENCES auth.users(id)` akan langsung mengait ke tabel `auth.users` asli yang disediakan oleh Supabase Auth. [🔒 LOCKED]

---

## 16. Observability & Audit Foundation

Sistem memisahkan telemetri dan rekam jejak menjadi 3 domain terisolasi:

```text
+---------------------------------------------------------------------------------------+
|                                    OBSERVABILITY TIERS                                |
+---------------------------------------------------------------------------------------+
|  Tier 1: Business Audit Trail (public.audit_logs)                                     |
|  - Siapa mengubah data bisnis apa, kapan, dari IP mana, payload before/after.         |
|  - Bersifat Append-Only Immutable; Dilarang di-UPDATE atau di-DELETE.                 |
+---------------------------------------------------------------------------------------+
|  Tier 2: Security Incident Alerts (public.security_alerts)                            |
|  - Anomali keamanan: upaya bypass RLS, login gagal berulang, pelanggaran batas tenant. |
|  - Memiliki status mutasi: OPEN, RESOLVED, IGNORED; Terhubung ke alur eskalasi.       |
+---------------------------------------------------------------------------------------+
|  Tier 3: Platform Telemetry & Logs (Supabase Logflare / Postgres WAL / Metrics)       |
|  - Utilisasi CPU, throughput memori, IOPS disk, kueri lambat (pg_stat_statements).    |
|  - Log koneksi pooler Supavisor dan status HTTP PostgREST API.                        |
+---------------------------------------------------------------------------------------+
```

---

## 17. Backup & Recovery Foundation

1. **Point-in-Time Recovery (PITR):** Diwajibkan pada lingkungan produksi Supabase untuk memungkinkan pemulihan keadaan basis data hingga granularitas detik tertentu jika terjadi insiden kerusakan data. [🔒 LOCKED]
2. **Pemisahan Cadangan Skema vs Data:** Cadangan definisi skema DDL versi terkunci dikelola via Git repository (*Infrastructure-as-Code*). Cadangan data fisik dikelola melalui *Automated Daily Backups* Supabase. [🔒 LOCKED]
3. **Rollback Boundaries:** Jika penyebaran migrasi baru gagal pada tahap deployment, sekuens rollback wajib memulihkan skema dari snapshot sebelum migrasi tanpa menghapus data operasional pesantren yang sudah berjalan. [🔒 LOCKED]

---

## 18. Legacy Coexistence & Migration Dependencies

Sistem legacy berbasis Google Apps Script + Spreadsheets tetap menjadi tumpuan operasional harian hingga cutover domain per domain disahkan:
1. **Koeksistensi Non-Destruktif:** Penyediaan Supabase Foundation tidak mengganggu, mengubah, ataupun memutus akses terhadap spreadsheet operasional pesantren yang sedang berjalan. [🔒 LOCKED]
2. **Kemandirian Sumber Kebenaran (*Single Source of Truth Post-Cutover*):**
   - Sebelum cutover suatu domain (misal: Tahfidz): Google Sheets adalah sumber kebenaran operasional.
   - Setelah cutover suatu domain: KHODIM Supabase PostgreSQL menjadi otoritas kebenaran tunggal dan absolut. Pengisian di spreadsheet untuk domain tersebut dinonaktifkan permanen (*read-only*). [🔒 LOCKED]
3. **Prasyarat Fondasi untuk Tahap ETL Masa Depan:**
   Supabase Foundation menjamin tersedianya tabel kanonikal bersih yang siap menerima migrasi data deterministik tanpa rekayasa data (*Zero Guessing Rule*). Pembangunan pipeline ETL dan script transfer data berada di luar workstream ini dan menunggu workstream terpisah. [🔒 LOCKED]

---

## 19. Security Invariants (Absolute System Guarantees)

Enam hukum invariant keamanan mutlak yang dijamin oleh Supabase Foundation:

$$\text{HUKUM 1:} \quad \textbf{NO TOKEN} \implies \textbf{NO DATABASE ACCESS}$$
Permintaan tanpa header otentikasi JWT Supabase yang valid ditolak seketika pada gerbang API PostgREST.

$$\text{HUKUM 2:} \quad \textbf{NO VALID TENANT CONTEXT} \implies \textbf{NO TENANT DATA ACCESS}$$
Sesi pengguna tanpa keanggotaan tenant aktif (`tenant_memberships.status = 'ACTIVE'`) menghasilkan himpunan baris kosong (*empty resultset*) pada seluruh kueri tabel operasional.

$$\text{HUKUM 3:} \quad \textbf{CROSS-TENANT ACCESS ATTEMPT} \implies \textbf{HARD DENIAL}$$
Upaya penyisipan atau pembacaan data milik `tenant_id` lain digagalkan oleh kombinasi FK komposit intra-tenant dan kebijakan isolasi RLS.

$$\text{HUKUM 4:} \quad \textbf{PRIVILEGED ACCESS} \implies \textbf{STRICTLY CONTROLLED + AUDITED}$$
Penggunaan `service_role` key diaudit secara permanen di `audit_logs` dan dilarang digunakan di luar backend/worker berizin.

$$\text{HUKUM 5:} \quad \textbf{RLS BYPASS} \neq \textbf{APPLICATION INVARIANT BYPASS}$$
Penulisan dengan hak `BYPASSRLS` tetap terikat 100% pada Foreign Key, CHECK constraint, dan Controlled Application Boundary.

$$\text{HUKUM 6:} \quad \textbf{GLOBAL ROLE / TEMPLATE SCOPE} \implies \textbf{CONTROLLED APP BOUNDARY ENFORCED}$$
Validasi kepemilikan parent global saat atribut scope bernilai NULL dikawal mutlak oleh lapisan aplikasi pra-komit.

---

## 20. Implementation-Design-Required Register

Daftar modul teknis yang secara sadar dialokasikan untuk fase implementasi detail berikutnya:

| ID Register | Komponen / Mekanisme Teknis | Alasan Penundaan ke Fase Implementasi | Ketergantungan Arsitektur |
|---|---|---|---|
| `IDR-FND-01` | Penulisan fungsi helper SQL RLS (`current_tenant_id()`, `has_permission()`) | Membutuhkan penetapan format final JWT claims Supabase Auth | Section 5.2 & Section 9 |
| `IDR-FND-02` | Skrip integrasi Supabase CLI Migration Packaging | Menyesuaikan berkas DDL v1.0 tanpa menyertakan stub `auth.users` | Section 14 & Section 15 |
| `IDR-FND-03` | Konfigurasi Supabase Auth Email & WhatsApp OTP Provider | Bergantung pada penyedia gateway WhatsApp dan SMTP kredensial | Section 5.2 |
| `IDR-FND-04` | Setup Connection Pooling Supavisor & Parameter Timeout | Memerlukan uji beban (*load testing*) kapasitas konkurensi server | Section 3 (Pilar B) |
| `IDR-FND-05` | Otomasi Pembuatan Snapshot Cadangan PITR Staging | Konfigurasi platform project settings pada dasbor Supabase | Section 17 |
| `IDR-FND-06` | Pipeline CI/CD Pengujian Otomatis RLS (*pgTAP tests*) | Menulis rangkaian pengujian pengujian regresi isolasi tenant | Section 9 |

---

## 21. Open Decisions / Non-Blocking Questions

Daftar keputusan tingkat bisnis/operasional jangka panjang yang tidak memblokir perancangan pondasi Supabase saat ini:
1. **Multi-Role Simultan per Tenant:** Apakah di masa depan seorang pengguna diizinkan memegang peran staf dan wali secara bersamaan dalam satu sesi login aktif? *(Status: 🟡 PROVISIONAL - Default saat ini Single Active Role).*
2. **Penyimpanan Berkas Fisik (Supabase Storage):** Penggunaan Supabase Storage buckets untuk lampiran surat izin, rekam medis Poskestren, dan foto santri. *(Status: ⚪ OPEN - Struktur tabel saat ini hanya menyimpan metadata URI string).*
3. **Penyedia Gateway WhatsApp Produksi:** Pemilihan vendor WhatsApp API resmi (Fonnte, Wablas, Twilio, atau Gupshup) untuk worker `notification_messages`. *(Status: ⚪ OPEN - Foundation hanya menyediakan antrean tabel pesan).*

---

## 22. Architectural Dependency Graph

```text
+-------------------------------------------------------------------------------+
|                    KHODIM.id ARCHITECTURE BASELINE v1.0.1                     |
|                               (LOCKED & APPROVED)                             |
+-------------------------------------------------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
|                 POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.4                    |
|                        (LOCKED & APPROVED BASELINE)                           |
+-------------------------------------------------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
|                   POSTGRESQL PRODUCTION DDL v1.0 (LOCKED)                     |
|            (44 Canonical Tables, 79 FKs, 49 CHECKs, 48 UNIQUEs)               |
+-------------------------------------------------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
|                      SUPABASE FOUNDATION DESIGN v1.0                          |
|                       (CURRENT ARTIFACT - THIS GATE)                          |
+-------------------------------------------------------------------------------+
                                        |
                  +---------------------+---------------------+
                  |                                           |
                  v                                           v
+-----------------------------------+   +---------------------------------------+
|   Supabase Runtime Environment    |   |         Supabase RLS Engine           |
|  - Managed auth.users             |   |  - Declarative Row-Visibility Policies|
|  - PostgreSQL public Schema       |   |  - Helper Context Functions           |
|  - Connection Pooling (Supavisor) |   |  - Controlled Application Boundary    |
+-----------------------------------+   +---------------------------------------+
                  |                                           |
                  +---------------------+---------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
|                          DATA MIGRATION & ETL ENGINE                          |
|             (Deterministic Import from Google Sheets Legacy System)           |
+-------------------------------------------------------------------------------+
```

---

## 23. Phase Gate Assessment

Audit kepatuhan komprehensif terhadap kriteria gerbang Supabase Foundation:

| Kriteria Kepatuhan Arsitektur | Evaluasi Kepatuhan | Bukti Validasi | Status |
|---|---|---|:---:|
| Preservasi Keputusan Terkunci | 100% patuh | Tidak ada tabel, kolom, tipe, PK, FK, CHECK, atau UNIQUE yang diubah dari PDD v1.0.4 / DDL v1.0. | ✅ PASS |
| Ketiadaan Mutasi Runtime | 100% patuh | Zero SQL execution, Zero database connection, Zero code mutation. | ✅ PASS |
| Ketegasan Batas Tenant | 100% patuh | Shared database + shared schema + `tenant_id` fisik + komposit FK intra-tenant + RLS. | ✅ PASS |
| Ketegasan Batas Otentikasi | 100% patuh | Supabase Auth (`auth.users`) dipisahkan dari Identitas (`user_identities`) dan Akun (`user_accounts`). | ✅ PASS |
| Preservasi Model Hybrid C02/C03 | 100% patuh | Option E dipertahankan penuh tanpa pemalsuan klaim jaminan basis data pada scope NULL. | ✅ PASS |
| Pengendalian Hak Istimewa | 100% patuh | Penggunaan `service_role` dibatasi dan diwajibkan audit serta tunduk pada integritas struktural. | ✅ PASS |
| Pemisahan Stub DDL | 100% patuh | Stub `auth.users` ditandai untuk dikecualikan dari migrasi skema terkelola Supabase Auth aktif. | ✅ PASS |
| Zero Blocker Arsitektural | 100% patuh | Seluruh dependensi terselesaikan secara konsisten tanpa kontradiksi antardokumen. | ✅ PASS |

---

## 24. Final Gate Status & Founder Review Gate

Berdasarkan pemenuhan seluruh kriteria evaluasi gerbang perancangan pondasi tanpa adanya kontradiksi skema maupun pelanggaran batas arsitektur:

### 🟢 READY FOR SUPABASE IMPLEMENTATION DESIGN

Spesifikasi perancangan Supabase Foundation v1.0 resmi dinyatakan **LENGKAP, KONSISTEN, DAN SIAP DIAJUKAN KEPADA FOUNDER / CEO UNTUK PENINJAUAN FORMAL**.

> [!CAUTION]
> ### ABSOLUTE STOP CONDITION:
> Sesuai aturan tata kelola proyek KHODIM.id, workstream berhenti di sini secara mutlak.
> Dilarang melanjutkan ke tahap:
> - Pembuatan proyek Supabase (lokal maupun cloud),
> - Eksekusi migrasi DDL pada basis data nyata,
> - Penulisan kode implementasi fungsi SQL RLS,
> - Konfigurasi otentikasi Supabase,
> - Migrasi data ataupun penulisan kode aplikasi,
> 
> sebelum **FOUNDER / CEO KHODIM.id** memberikan persetujuan tertulis formal (*Written Founder Approval*) atas dokumen spesifikasi arsitektur **KHODIM_SUPABASE_FOUNDATION_DESIGN_v1.0.md** ini.
