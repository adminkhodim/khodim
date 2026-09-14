# KHODIM.id — SUPABASE FOUNDATION DESIGN v1.0.1
## ARCHITECTURAL & SECURITY SPECIFICATION GATE — READ-ONLY / NO EXECUTION

**Document Reference:** KHODIM-SUPABASE-FND-v1.0.1  
**Status:** 🔒 LOCKED & APPROVED (FOUNDER / CEO APPROVAL)  
**Approval Date:** September 2026  
**Primary Authorities:**  
- KHODIM.id ARCHITECTURE BASELINE v1.0.1 (LOCKED & APPROVED)  
- KHODIM.id IMPLEMENTATION PLAN v1.0.1 (LOCKED & APPROVED)  
- KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1 (LOCKED & APPROVED)  
- KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.4 (LOCKED & APPROVED)  
- KHODIM.id POSTGRESQL PRODUCTION DDL v1.0 (LOCKED & APPROVED)  
- KHODIM.id POSTGRESQL DDL VALIDATION REPORT v1.0.1 (LOCKED & APPROVED)  
- KHODIM.id DDL FINAL AUTHORIZATION AUDIT v1.0.2 (LOCKED & APPROVED)  

**Role:** Senior Supabase + PostgreSQL Platform Architect, Database Security Architect, and Architecture Governance Reviewer  
**Mode:** STRICT READ-ONLY / CONCEPTUAL & SECURITY FOUNDATION DESIGN (NO CODE EXECUTION)  
**Date of Issuance:** September 2026  

---

## 1. Executive Summary

Dokumen ini menetapkan spesifikasi arsitektur komprehensif untuk **Supabase Foundation v1.0.1** yang menjembatani baseline basis data relasional fisik PostgreSQL yang telah disahkan (**PDD v1.0.4** dan **DDL v1.0**) menuju lingkungan operasional platform Supabase yang aman, terisolasi, dan siap-produksi (*production-ready*).

Sesuai tata kelola proyek KHODIM.id, workstream ini adalah tahap **Perancangan Pondasi Arsitektur & Keamanan (Design Gate)**, bukan tahap eksekusi implementasi. Tidak ada perintah SQL yang dijalankan, tidak ada proyek Supabase yang dimutasi, dan tidak ada modifikasi pada kode aplikasi maupun sistem legacy.

### Prinsip Fondasi Utama:
1. **Pemisahan Dimensi Subjek (*Separation of Concerns*):** Memisahkan secara tegas antara Otentikasi (Supabase Auth), Identitas Global (`user_identities`), Keanggotaan Tenant (`tenant_memberships`), Otorisasi/RBAC (`roles`, `permissions`), Sesi (`session_boundaries`), dan Audit (`audit_logs`).
2. **Multi-Tenancy Defense-in-Depth:** Mengintegrasikan *Shared Database + Shared Schema (`public`)* dengan denormalisasi fisik `tenant_id uuid NOT NULL` pada seluruh tabel operasional, Foreign Key komposit intra-tenant (`MATCH SIMPLE`), dan Row-Level Security (RLS) deklaratif untuk isolasi visibilitas baris pengguna.
3. **Diktum Hak Akses Khusus (*Privileged Separation Invariant*):**
   $$\textbf{RLS Bypass} \quad \neq \quad \textbf{FK Bypass} \quad \neq \quad \textbf{Application Invariant Bypass}$$
   Penggunaan kredensial berhak istimewa (`service_role` atau `BYPASSRLS`) oleh pekerja latar belakang (*background workers*) tidak pernah diizinkan melompati atau merusak integritas referensial basis data maupun batas validasi aplikasi terkendali (*Controlled Application Boundary*).
4. **Preservasi Model Hybrid C02 / C03 (Option E):** Integritas peran hybrid dan template notifikasi hybrid dipertahankan murni melalui kombinasi: Single Existence FK + Composite Scope FK (`MATCH SIMPLE`) + Tenant-Scope CHECK + Consistency CHECK + Target UNIQUE + Controlled Application Boundary.
5. **Pemisahan Stub DDL vs Supabase Managed Auth:** Menetapkan batas tegas bahwa tabel `auth.users` dalam DDL v1.0 adalah *External Compatibility Stub* untuk validasi kompilasi mandiri (*standalone*), yang tidak boleh dikompilasi ke dalam skema terkelola Supabase Auth aktif.
6. **Ketegasan Terminologi Tabel:** Menstandarkan penyebutan **44 tabel fisik kanonikal KHODIM** + **1 external compatibility stub (`auth.users`)** = **45 pernyataan CREATE TABLE pada DDL standalone**.

---

## 2. Source-of-Truth & Governance

### 2.1. Hierarki Otoritas Dokumen
Seluruh perancangan Supabase Foundation tunduk pada rantai preseden resmi:
1. **KHODIM.id ARCHITECTURE BASELINE v1.0.1** (LOCKED & APPROVED) — Batasan domain, batas modul, dan keputusan arsitektur tingkat tinggi (ADR).
2. **KHODIM.id IMPLEMENTATION PLAN v1.0.1** (LOCKED & APPROVED) — Tahapan rilis, strategi migrasi paralel, dan batas lingkup implementasi.
3. **KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1** (LOCKED & APPROVED) — Definisi entitas bisnis, relasi, dan kardinalitas logis.
4. **KHODIM.id POSTGRESQL PHYSICAL DATABASE DESIGN v1.0.4** (LOCKED & APPROVED) — Otoritas primer untuk spesifikasi fisik basis data, tipe data, konstrain, dan model C02/C03 Option E.
5. **KHODIM.id POSTGRESQL PRODUCTION DDL v1.0** (LOCKED & APPROVED) — Naskah DDL kanonikal produksi (44 tabel kanonikal, 79 FK, 49 CHECK, 48 UNIQUE, 29 indeks eksplisit).
6. **KHODIM.id POSTGRESQL DDL VALIDATION REPORT v1.0.1** & **AUDIT v1.0.2** (LOCKED & APPROVED) — Hasil audit rekonsiliasi dan otorisasi non-tabel literal.

### 2.2. Taksonomi Status Keputusan
Setiap keputusan dan komponen dalam dokumen ini diklasifikasikan ke dalam 5 status formal:
- 🔒 **LOCKED:** Keputusan final yang telah disetujui, tidak dapat diubah tanpa Architecture Change Request formal kepada Founder/CEO.
- 🟡 **PROVISIONAL:** Keputusan terarah yang berfungsi sebagai baseline kerja, namun memiliki opsi penyesuaian non-breaking pada tahap implementasi.
- 🔵 **IMPLEMENTATION DESIGN REQUIRED:** Komponen teknis detail yang secara sadar dialokasikan ke fase implementasi (misal: penulisan fungsi helper SQL RLS, konfigurasi hook Supabase Auth, skrip deployment CLI).
- ⚪ **OPEN:** Keputusan bisnis/operasional masa depan yang belum diaktifkan (misal: aktivasi domain akuntansi penuh, gateway pembayaran pihak ketiga).
- ⛔ **BLOCKED:** Isu arsitektur yang menghentikan progres sampai ada klarifikasi resmi (saat ini: **NIHIL / ZERO**).

---

## 3. Supabase Foundation Scope

Supabase Foundation menyediakan lapisan infrastruktur runtime terkelola (*managed runtime foundation*) untuk menjalankan naskah DDL PostgreSQL v1.0 yang telah diaudit. Batasan cakupan platform dibagi secara tegas menjadi 11 pilar:

| Pilar Pondasi | Ruang Lingkup & Tanggung Jawab Platform Supabase | Status Tata Kelola |
|---|---|:---:|
| **A. PostgreSQL Engine & Schemas** | Penyediaan PostgreSQL dengan ekstensi prasyarat (`pgcrypto`), isolasi skema (`public` untuk kanonikal KHODIM, `auth` untuk Supabase Auth Engine terkelola). | 🔒 LOCKED |
| **B. Platform Infrastructure** | Pengaturan koneksi pooling dan parameter komputasi runtime. | 🔵 IMPL DESIGN REQ |
| **C. Authentication Engine** | Penanganan kredensial eksternal (email/password, token sesi JWT, refresh token) di dalam `auth.users`. | 🔒 LOCKED |
| **D. Identity & Tenant Membership** | Resolusi pemetaan 1:1 antara `auth.users.id` ke `user_identities.id`, dan pemetaan ke `user_accounts` dan `tenant_memberships`. | 🔒 LOCKED |
| **E. Authorization & RBAC** | Evaluasi izin deklaratif (`permissions`) melalui peran (`roles`) di dalam batas tenant (`tenant_memberships`). | 🔒 LOCKED |
| **F. Row-Level Security (RLS)** | Penegakan visibilitas data baris pengguna multi-tenant secara deklaratif pada level kueri basis data. | 🔒 LOCKED (Scope) / 🔵 IMPL (Code) |
| **G. Controlled Application Boundary** | Lapisan validasi logika sebelum komit untuk entitas hybrid (C02/C03) dan operasi penulisan berisiko tinggi. | 🔒 LOCKED |
| **H. Privileged Access Model** | Pembatasan dan audit jalur pekerja berhak istimewa (*Authorized Privileged Worker Class*). | 🔒 LOCKED |
| **I. Environments & Secrets** | Manajemen variabel lingkungan, pemisahan kunci publik/privat (`anon` vs `service_role`), dan siklus rahasia. | 🔒 LOCKED |
| **J. Observability & Auditing** | Pemisahan antara business audit (`audit_logs`), security alerts (`security_alerts`), dan platform telemetry. | 🔒 LOCKED |
| **K. Deployment & Verification** | Alur promosi DDL melalui migrasi terkelola, verifikasi integritas struktural, dan pengujian regresi. | 🔵 IMPL DESIGN REQ |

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
| **Identity Authority** | `auth.users` | Skema terkelola Supabase Auth (`auth.users`) | Pengelolaan akun otentikasi eksternal, hash kredensial, token sesi, dan siklus refresh. |
| **Global Identity Bridge** | `user_identities` | Skema `public.user_identities` (1:1 FK ke `auth.users`) | Menghubungkan subjek otentikasi global ke ekosistem internal KHODIM.id (DEC-11). |
| **Tenant Persona** | `user_accounts` | Skema `public.user_accounts` (`tenant_id`, profil akun) | Akun operasional lokal santri, wali, atau staf di dalam tenant tertentu. |
| **Tenant Membership** | `tenant_memberships` | Skema `public.tenant_memberships` (`tenant_id`, `user_id`, `role_id`) | Mengikat akun ke tenant dan menetapkan peran operasional aktif (C02 Option E). |
| **Canonical Tables** | 44 Tabel Kanonikal | Skema `public` (42 tabel UUID sintetis + `permissions` + `user_identities`) | 42 tabel operasional memiliki `tenant_id uuid NOT NULL` dan komposit FK intra-tenant. |
| **Row Visibility** | RLS Policies | Supabase RLS pada seluruh tabel operasional di skema `public` | Mencegah pembacaan/penulisan data antar-tenant pada level koneksi kueri pengguna. |
| **Structural Integrity** | DDL Constraints | PK, FK, CHECK, UNIQUE pada mesin PostgreSQL | Pertahanan mutlak lapis dalam (*Defense-in-Depth*); tidak dapat ditembus oleh bypass RLS. |

---

## 5. Authentication Foundation

### 5.1. Pemisahan Konseptual (*Separation of Concerns*)
Supabase Foundation menetapkan garis demarkasi yang tegas antara enam dimensi subjek sistem:
$$\textbf{Otentikasi} \; \neq \; \textbf{Identitas Global} \; \neq \; \textbf{Keanggotaan Tenant} \; \neq \; \textbf{Otorisasi (RBAC)} \; \neq \; \textbf{Sesi Klien} \; \neq \; \textbf{Audit}$$

```text
+--------------------------------------------------------------------------------------------------+
|                                    AUTHENTICATION (auth.users)                                   |
|   "Siapakah subjek yang memegang kredensial valid?" (Supabase UID, Email, Verifikasi Sesi)        |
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
   - Struktur payload JWT kustom (apakah menyematkan klaim tenant context atau diselesaikan secara runtime via fungsi helper RLS) dialokasikan ke tahap implementasi.
   - *Klasifikasi:* 🔵 **IMPLEMENTATION DESIGN REQUIRED**.
4. **Mekanisme Migrasi Kredensial Pengguna Lama (*Legacy Auth Cutover*):**
   - Pengguna legacy dari Google Sheets diimpor ke `user_accounts` dengan `identity_id = NULL`.
   - Pengguna mengaktifkan akun melalui alur *Claim Identity* yang menerbitkan akun Supabase Auth baru dan menautkan `user_identities.id`.
   - Tidak ada rekayasa tebakan kata sandi (*Zero Guessing Rule*).
   - *Klasifikasi:* 🔒 **LOCKED (Alur Logis)** / 🔵 **IMPLEMENTATION DESIGN REQUIRED (Endpoint Teknis)**.
5. **Parameter Runtime Sesi & Kredensial:**
   - Parameter durasi akses token, algoritma hash internal Supabase Auth, dan konfigurasi refresh token.
   - *Klasifikasi:* 🔵 **IMPLEMENTATION DESIGN REQUIRED**.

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
Hanya keanggotaan dengan status `ACTIVE` yang diizinkan meloloskan evaluasi RLS data operasional pengguna. Keanggotaan berstatus `REVOKED` secara instan memblokir seluruh visibilitas kueri tenant tanpa perlu menghapus akun pengguna. [🔒 LOCKED]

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
Dukungan multi-role simultan dalam satu sesi tenant berstatus 🟡 **PROVISIONAL**. Pada baseline Foundation v1.0.1, satu keanggotaan tenant menetapkan satu peran aktif utama guna memitigasi ambiguitas eskalasi hak istimewa (*Privilege Creep*).

---

## 9. RLS Foundation Matrix

> [!IMPORTANT]
> **BATASAN TATA KELOLA:** Bagian ini **TIDAK MENULIS PERNYATAAN SQL (`CREATE POLICY`)** DAN **TIDAK MEMASUKKAN ATURAN BISNIS PRODUK SECARA DIAM-DIAM**.  
> Matriks ini mendefinisikan persyaratan logis kebijakan akses baris (*Row Visibility Criteria*), dependensi keanggotaan, dan batasan operasional untuk seluruh domain data sesuai PDD v1.0.4.

### Matriks Kriteria Visibilitas RLS Antar-Domain:

| # | Kategori Domain / Tabel Terproteksi | Batas Tenant Scope | Kriteria Akses Baca Pengguna (SELECT) | Kriteria Akses Tulis Pengguna (INSERT / UPDATE) | Kriteria Akses Hapus Pengguna (DELETE) | Ketergantungan Privileged Worker Class | Ketergantungan Batas Aplikasi |
|---|---|---|---|---|---|---|---|
| 1 | **Platform Profiles** (`tenant_profiles`) | Single Tenant (`tenant_id`) | Pengguna aktif yang terdaftar pada tenant tersebut | Administrator Institusi (`tenant_admin`) | **DITOLAK SECARA MUTLAK** (Profil tidak boleh dihapus) | Platform Admin Worker (Read/Update) | Validasi integritas profil tenant |
| 2 | **User Accounts** (`user_accounts`) | Intra-Tenant (`tenant_id`) | Pengguna membaca profil sendiri; Administrator membaca staf/santri tenant | Admin tenant mengelola akun; Pengguna mengupdate profil kontak | **RESTRICTED** (Penonaktifan via status akun) | Identity Sync Worker Class | Sinkronisasi profil pengguna |
| 3 | **Tenant Memberships** (`tenant_memberships`) | Intra-Tenant (`tenant_id`) | Anggota membaca keanggotaan sendiri; Admin membaca seluruh anggota | Administrator Institusi (`tenant_admin`) | **RESTRICTED** (Pencabutan via status REVOKED) | Identity Sync Worker Class | **C02 Controlled Application Boundary** |
| 4 | **Roles & Permissions** (`roles`, `role_permissions`) | Hybrid (`tenant_id IS NULL` atau `tenant_id = current`) | Seluruh pengguna membaca peran global & peran lokal tenant | Admin Tenant untuk peran custom tenant (`tenant_id NOT NULL`) | Hanya untuk peran custom tenant non-aktif | System Catalog Seeder Class | **C02 Controlled Application Boundary** |
| 5 | **Kesantrian Master** (`students`, `guardians`, `student_guardians`) | Intra-Tenant (`tenant_id`) | Staf pesantren terotorisasi; Wali santri membaca santri binaannya | Pengurus kesantrian, staf tata usaha | **RESTRICTED** (Penonaktifan via status santri / mutasi) | Batch Data Importer Class | Validasi relasi santri & wali |
| 6 | **Sarana & Asrama** (`buildings`, `rooms`, `student_room_assignments`) | Intra-Tenant (`tenant_id`) | Staf pesantren terotorisasi; Santri membaca penempatan kamarnya | Pengurus asrama / pembina kamar | **RESTRICTED** (Penutupan penugasan kamar via `is_current = false`) | Capacity Monitor Worker Class | Validasi penempatan kamar |
| 7 | **Kedisiplinan & Perizinan** (`regulations`, `student_violations`, `student_permissions`) | Intra-Tenant (`tenant_id`) | Staf ketertiban; Santri/wali membaca catatan pelanggaran/izin miliknya | Bagian Keamanan / Kedisiplinan Pesantren | **RESTRICTED** (Pembatalan perizinan via status) | Gatekeeper Integration Worker Class | Validasi aturan kedisiplinan & izin |
| 8 | **Kesehatan Santri** (`student_health_records`) | Intra-Tenant (`tenant_id`) | Tenaga medis Poskestren; Wali membaca riwayat santri binaannya | Petugas medis terotorisasi | **DITOLAK** (Log pemeriksaan medis permanen) | Emergency Notification Worker Class | Validasi kerahasiaan data medis |
| 9 | **Kepegawaian** (`employees`, `employee_user_links`) | Intra-Tenant (`tenant_id`) | Pegawai membaca data sendiri; Pimpinan/HR membaca seluruh staf | Bagian Tata Usaha & Kepegawaian | **RESTRICTED** (Penonaktifan via status kepegawaian) | Staff Data Worker Class | Sinkronisasi akun pegawai |
| 10 | **Akademik & Tahfidz** (`tahfidz_recordings`, `tahfidz_halaqahs`, `targets`) | Intra-Tenant (`tenant_id`) | Muhafiz membaca halaqahnya; Wali membaca mutabaah santrinya | Muhafiz penanggung jawab halaqah / Bagian Tahfidz | **RESTRICTED** (Log setoran hafalan permanen) | Progress Aggregator Worker Class | Validasi pencatatan setoran tahfidz |
| 11 | **Keuangan SPP & Kas** (`billing_invoices`, `billing_payments`, `cash_transactions`) | Intra-Tenant (`tenant_id`) | Bendahara membaca seluruh transaksi; Wali membaca tagihan santrinya | Bendahara / Kasir keuangan pesantren | **DITOLAK SECARA MUTLAK** (Integritas pembukuan kas) | Payment Settlement Worker Class | Validasi transaksi kas umum & pembayaran |
| 12 | **Komunikasi & Notifikasi** (`announcements`, `notification_messages`) | Intra-Tenant / Hybrid | Penerima membaca pengumuman publik / pesan miliknya | Pengurus publikasi / Pengirim pesan otomatis | **RESTRICTED** (Pengarsipan status pesan) | Outbound Message Dispatcher Class | **C03 Controlled Application Boundary** |
| 13 | **Audit & Security** (`audit_logs`, `security_alerts`) | Intra-Tenant (`tenant_id`) | Administrator Institusi / Security Officer | **DITOLAK SECARA MUTLAK** (Hanya ditulis via sistem/trigger) | **DITOLAK SECARA MUTLAK** (Append-Only) | Security Alert Engine Class | Audit immutability verification |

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

### 11.1. Kasus Penggunaan Sah (*Authorized Privileged Worker Class*)
1. **Asynchronous Outbound Dispatchers:** Pemrosesan antrean pesan keluar (`notification_messages`) yang membaca pesan lintas tenant untuk dikirim ke gateway eksternal.
2. **Scheduled Aggregation Jobs:** Pekerja terjadwal yang menghitung rekapitulasi data agregat atau penutupan buku operasional.
3. **Data Ingestion & Migration Pipelines:** Skrip batch ETL terkontrol yang memindahkan data historis dari Google Sheets ke KHODIM PostgreSQL.
4. **Security Telemetry Escalation:** Proses deteksi anomali yang membaca pola pelanggaran keamanan lintas tenant.

*Catatan Tata Kelola:* Nama-nama worker di atas adalah contoh konkret dari **Authorized Privileged Worker Class**. Implementasi konkret dari masing-masing worker dialokasikan ke tahap Implementation Design. [🔵 IMPL DESIGN REQ]

### 11.2. Larangan Penggunaan Kunci Istimewa (*Prohibited Usages*)
- **DILARANG KERAS** mengekspos `service_role` key pada kode sisi klien (browser/mobile app).
- **DILARANG KERAS** menggunakan `service_role` key untuk operasi kueri pengguna biasa yang diinisiasi oleh santri/wali/staf.
- **DILARANG KERAS** memanfaatkan `BYPASSRLS` untuk menghindari kegagalan penulisan akibat relasi foreign key atau CHECK constraint yang salah.

### 11.3. Kontrak Integritas Jalur Istimewa (*Privileged Write-Path Contracts*)
Pekerja istimewa yang menggunakan `service_role` key **TETAP TERIKAT MUTLAK** pada:
1. **Foreign Key Invariants:** Mesin PostgreSQL tetap memvalidasi eksistensi parent ID dan kecocokan tenant komposit.
2. **Audit Logging Mandate:** Setiap mutasi data yang dijalankan oleh proses berhak `service_role` wajib mencatat entri pada `audit_logs` dengan identitas worker penanggung jawab.
3. **C02/C03 Boundary Compliance:** Pekerja latar belakang dilarang menulis ke `tenant_memberships` atau `notification_messages` tanpa melalui modul layanan validasi scope. [🔒 LOCKED]

---

## 12. Client, Application, and Database Access Layers

Pemisahan arsitektur hak akses runtime dibagi menjadi 5 tingkatan konseptual (*Tiered Access Layers*):

```text
[Layer 1: Untrusted Client Tier]
  - Browser UI / Mobile App
  - Kunci: Supabase anon key + User Auth Token
  - Hak Akses: Terikat mutlak pada otentikasi valid dan evaluasi PostgreSQL RLS
        |
        v
[Layer 2: Application Presentation Tier]
  - Next.js Server Components / Route Handlers / Server Actions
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
  - Authorized Privileged Worker Class (Queue Dispatcher, Scheduled Jobs)
  - Kunci: service_role key (Disimpan secara aman di server-only secret)
  - Hak Akses: BYPASSRLS untuk pembacaan antrean lintas-tenant; Wajib audit logging
        |
        v
[Layer 5: Database Platform Governance Tier]
  - PostgreSQL Engine / Supabase Managed Platform
  - DDL schema management, backup/restore, extension provisioning
```

*Catatan Implementasi:* Pemilihan teknis antara kueri langsung sisi klien via PostgREST vs perantara Server Actions / Route Handlers dialokasikan ke tahap implementasi aplikasi. [🔵 IMPL DESIGN REQ]

---

## 13. Environment Strategy

Pondasi Supabase KHODIM.id menerapkan strategi pemisahan tiga lingkungan kerja konseptual (*Three-Tier Environment Lifecycle*):

| Parameter Lingkungan | 1. Local Development | 2. Staging / Preview | 3. Production |
|---|---|---|---|
| **Karakteristik Lingkungan** | Lingkungan lokal pengembang (CLI terisolasi) | Lingkungan staging terkelola terpisah | Lingkungan produksi terkelola terenkripsi penuh |
| **Isolasi Basis Data** | Basis data lokal terisolasi penuh | Basis data staging terpisah dari data riil | Basis data production terlindungi |
| **Karakteristik Data** | Data dummy / sintetis pengujian | Salinan data tersanitasi / anonim | Data riil pesantren operasional |
| **Siklus Hidup DDL** | Uji coba naskah migrasi & verifikasi DDL | Validasi kompatibilitas staging & verifikasi regresi | Penerapan terkontrol terencana |
| **Manajemen Kunci & Secret** | Kunci lokal pengembang (.env.local) | Kunci khusus lingkungan staging | Kunci produksi aman terisolasi |
| **Rollback Strategy** | Reset container lokal | Restore snapshot staging | Eksekusi rencana rollback tersertifikasi |

*Catatan Tooling:* Pemilihan spesifik vendor CI/CD runner dan penyedia secret vault dialokasikan ke tahap implementasi platform. [🔵 IMPL DESIGN REQ]

---

## 14. DDL Deployment Boundary & Execution Sequence

Naskah DDL kanonikal [`KHODIM_POSTGRESQL_PRODUCTION_DDL_v1.0.sql`](file:///c:/Users/pc/Documents/APP/KHODIM.id/KHODIM_POSTGRESQL_PRODUCTION_DDL_v1.0.sql) telah disahkan secara penuh, namun **BELUM DIKOMPILASI/DISEBARKAN KE SUPABASE**.

Penyebaran DDL wajib mengikuti sekuens 7 gerbang tahapan (*7-Step Deployment Sequence*):

```text
Step 1: PDD v1.0.4 & DDL v1.0 Authorized (COMPLETED - AUDIT v1.0.2 LOCKED)
   |
Step 2: Supabase Environment Compatibility & Prerequisite Check (Section 15)
   |
Step 3: Supabase CLI Migration File Packaging (Excluding standalone stub) [🔵 IMPL REQ]
   |
Step 4: Dry-Run Migration Execution on Local Supabase Environment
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
- **Kondisi Lingkungan Supabase Nyata:** Supabase telah memiliki skema terkelola `auth` dan tabel terkelola `auth.users` dengan skema internal lengkap.
- **Aturan Penyebaran Produksi (*Deployment Boundary Rule*):**
  Saat naskah DDL dikemas menjadi berkas migrasi Supabase CLI resmi:
  > **BLOK PERNYATAAN `CREATE SCHEMA auth` DAN `CREATE TABLE auth.users` WAJIB DIKECUALIKAN ATAU DIBERI KLAUSA GUARD AGAR TIDAK MENIMPA SKEMA `auth` ASLI SUPABASE.**
  Konstrain kunci asing `user_identities.id REFERENCES auth.users(id)` akan langsung mengait ke tabel `auth.users` asli yang disediakan oleh Supabase Auth. Langkah packaging ini diklasifikasikan sebagai: [🔵 IMPL DESIGN REQ].

---

## 16. Observability & Audit Foundation

Sistem memisahkan telemetri dan rekam jejak menjadi 3 domain konseptual terisolasi:

```text
+---------------------------------------------------------------------------------------+
|                                    OBSERVABILITY TIERS                                |
+---------------------------------------------------------------------------------------+
|  Tier 1: Business Audit Trail (public.audit_logs)                                     |
|  - Rekam jejak mutasi data bisnis: aktor, entitas target, aksi, payload before/after. |
|  - Bersifat Append-Only; Tidak boleh di-UPDATE atau di-DELETE oleh pengguna biasa.    |
+---------------------------------------------------------------------------------------+
|  Tier 2: Security Incident Alerts (public.security_alerts)                            |
|  - Anomali keamanan: upaya akses unauthorized, indikasi pelanggaran batas tenant.     |
|  - Memiliki status mutasi: OPEN, RESOLVED, IGNORED; Terhubung ke alur tindak lanjut.  |
+---------------------------------------------------------------------------------------+
|  Tier 3: Platform Telemetry & Logs (PostgreSQL Engine & Managed Gateway Metrics)      |
|  - Utilisasi sumber daya komputasi, performa kueri basis data, dan status koneksi API.|
+---------------------------------------------------------------------------------------+
```

*Catatan Kebijakan:* Masa retensi data audit dan implementasi teknis enkripsi payload pada REST/storage diklasifikasikan sebagai kebijakan operasional: [🔵 IMPL DESIGN REQ].

---

## 17. Backup & Recovery Foundation

### 17.1. Persyaratan Fondasi Pemulihan
1. **Kemampuan Cadangan Terjadwal (*Automated Backup Capability*):** Wajib didukung oleh lingkungan Supabase produksi. [🔒 LOCKED]
2. **Pemisahan Cadangan Skema vs Data:** Cadangan definisi skema DDL versi terkunci dikelola via Git repository (*Infrastructure-as-Code*). Cadangan data fisik dikelola melalui mekanisme pencadangan platform basis data. [🔒 LOCKED]
3. **Batas Rollback Skema:** Jika penyebaran migrasi baru gagal pada tahap deployment, sekuens rollback wajib memulihkan skema dari snapshot sebelum migrasi tanpa merusak data operasional pesantren. [🔒 LOCKED]

### 17.2. Konfigurasi Operasional Pemulihan
Parameter operasional detail seperti konfigurasi Point-in-Time Recovery (PITR), target waktu pemulihan (RTO), target titik pemulihan (RPO), dan jadwal simulasi pemulihan bencana diklasifikasikan sebagai: [🔵 IMPL DESIGN REQ].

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

Tujuh hukum invariant keamanan sistem mutlak yang dijamin oleh Supabase Foundation:

$$\text{HUKUM 1:} \quad \textbf{NO VALID USER AUTH CONTEXT} \implies \textbf{NO USER-INITIATED TENANT DATA ACCESS}$$
Permintaan kueri yang diinisiasi oleh pengguna tanpa konteks otentikasi yang valid ditolak pada gerbang akses basis data.

$$\text{HUKUM 2:} \quad \textbf{NO VALID TENANT CONTEXT} \implies \textbf{NO USER-INITIATED TENANT DATA ACCESS}$$
Sesi pengguna tanpa keanggotaan tenant aktif (`tenant_memberships.membership_status = 'ACTIVE'`) menghasilkan himpunan baris kosong (*empty resultset*) pada seluruh kueri tabel operasional yang diakses pengguna.

$$\text{HUKUM 3:} \quad \textbf{UNAUTHORIZED CROSS-TENANT ACCESS} \implies \textbf{HARD DENIAL}$$
Upaya penyisipan, pembaruan, atau pembacaan data lintas-tenant tanpa hak yang sah digagalkan oleh kombinasi FK komposit intra-tenant dan kebijakan isolasi RLS.

$$\text{HUKUM 4:} \quad \textbf{NO AUTHORIZED PRIVILEGED CONTEXT} \implies \textbf{NO PRIVILEGED OPERATION}$$
Operasi dengan hak istimewa hanya dapat dieksekusi jika proses berada di dalam konteks eksekusi pekerja istimewa yang terverifikasi (*Authorized Privileged Worker Class*).

$$\text{HUKUM 5:} \quad \textbf{PRIVILEGED ACCESS} \implies \textbf{STRICTLY BOUNDED + AUDITED}$$
Penggunaan kredensial istimewa diaudit pada `audit_logs` dan dibatasi pada tugas operasional berizin.

$$\text{HUKUM 6:} \quad \textbf{RLS BYPASS} \neq \textbf{FK BYPASS} \neq \textbf{APPLICATION INVARIANT BYPASS}$$
Penulisan dengan hak `BYPASSRLS` tetap terikat 100% pada Foreign Key dan CHECK constraint PostgreSQL engine, serta wajib mematuhi batas validasi aplikasi terkendali.

$$\text{HUKUM 7:} \quad \textbf{GLOBAL ROLE / TEMPLATE SCOPE} \implies \textbf{CONTROLLED APP BOUNDARY ENFORCED}$$
Validasi kepemilikan parent global saat atribut scope bernilai NULL dikawal mutlak oleh lapisan aplikasi pra-komit.

---

## 20. Implementation-Design-Required Register

Daftar modul teknis yang secara sadar dialokasikan untuk fase implementasi detail berikutnya:

| ID Register | Komponen / Mekanisme Teknis | Alasan Penundaan ke Fase Implementasi | Ketergantungan Arsitektur |
|---|---|---|---|
| `IDR-FND-01` | Penulisan fungsi helper SQL RLS (`current_tenant_id()`, `has_permission()`) | Membutuhkan penetapan format final payload JWT claims Supabase Auth | Section 5.2 & Section 9 |
| `IDR-FND-02` | Skrip integrasi Supabase CLI Migration Packaging | Menyesuaikan berkas DDL v1.0 tanpa menyertakan stub `auth.users` | Section 14 & Section 15 |
| `IDR-FND-03` | Konfigurasi runtime penyedia otentikasi (Email / OTP) | Bergantung pada penyedia gateway pesan dan kredensial SMTP | Section 5.2 |
| `IDR-FND-04` | Parameter teknis connection pooling & timeout | Memerlukan uji beban kapasitas konkurensi server | Section 3 (Pilar B) |
| `IDR-FND-05` | Konfigurasi operasional backup PITR & target pemulihan | Pengaturan platform pada dasbor proyek Supabase | Section 17 |
| `IDR-FND-06` | Pipeline CI/CD pengujian otomatis isolasi RLS (*pgTAP*) | Menulis rangkaian pengujian regresi isolasi tenant | Section 9 |
| `IDR-FND-07` | Kebijakan retensi log audit dan spesifikasi enkripsi at-rest | Membutuhkan penetapan kebijakan tata kelola kepatuhan data pesantren | Section 16 |
| `IDR-FND-08` | Pemilihan teknis vendor CI/CD runner & secret vault | Bergantung pada toolchain DevOps yang disepakati tim | Section 13 |

---

## 21. Open Decisions / Non-Blocking Questions

Daftar keputusan tingkat bisnis/operasional jangka panjang yang tidak memblokir perancangan pondasi Supabase saat ini:
1. **Multi-Role Simultan per Tenant:** Apakah di masa depan seorang pengguna diizinkan memegang peran staf dan wali secara bersamaan dalam satu sesi login aktif? *(Status: 🟡 PROVISIONAL - Default saat ini Single Active Role).*
2. **Penyimpanan Berkas Fisik (Supabase Storage):** Penggunaan Supabase Storage buckets untuk lampiran berkas operasional. *(Status: ⚪ OPEN - Struktur tabel saat ini hanya menyimpan metadata URI string).*
3. **Penyedia Gateway Pesan WhatsApp Produksi:** Pemilihan vendor WhatsApp API resmi untuk worker notifikasi. *(Status: ⚪ OPEN - Foundation hanya menyediakan antrean tabel pesan).*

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
|                     SUPABASE FOUNDATION DESIGN v1.0.1                         |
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
|  - Connection Pooling Management  |   |  - Controlled Application Boundary    |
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

## 23. Governance Consistency & Forensic Reconciliation Audit

Tabel berikut merekam rekonsiliasi dan resolusi inkonsistensi dari versi v1.0 menuju v1.0.1 sesuai mandat tata kelola:

| ID | Item Audit | Temuan pada v1.0 | Resolusi pada v1.0.1 | Status Konsistensi |
|---|---|---|---|:---:|
| **A** | **Architecture Contradiction** | Nol kontradiksi arsitektur; baseline terjaga. | Seluruh keputusan arsitektur PDD v1.0.4 dan DDL v1.0 dipertahankan 100%. | ✅ RESOLVED |
| **B** | **Table-Count Terminology** | Penyebutan "40 tabel", "42 tabel", "44 tabel" tanpa definisi presisi. | Distandarkan secara konsisten: **44 tabel kanonikal KHODIM** + **1 external compatibility stub (`auth.users`)** = **45 CREATE TABLE pada DDL standalone**. | ✅ RESOLVED (C02) |
| **C** | **Document Status Contradiction** | Header tertulis "LOCKED & APPROVED", sementara isi meminta Founder Approval. | Header diubah menjadi **READY FOR FOUNDER REVIEW**; penutup berbunyi **READY FOR FOUNDER APPROVAL**. | ✅ RESOLVED (C01) |
| **D** | **C02/C03 Preservation** | Option E sudah ada, namun perlu penegasan anti-faking. | Ditegaskan ulang bahwa `MATCH SIMPLE` tidak membuktikan parent global saat scope NULL; tanggung jawab berada pada Controlled Application Boundary. | ✅ RESOLVED (C05) |
| **E** | **RLS vs Application Boundary** | RLS dan Application Boundary telah dipisahkan. | Dipertahankan tanpa mencampuradukkan peran FK, CHECK, RLS, dan Application Boundary. | ✅ RESOLVED |
| **F** | **Privileged Worker Contradiction** | Nama-nama worker spesifik terkesan dikunci sebagai arsitektur wajib. | Dialihkan menjadi konseptual **Authorized Privileged Worker Class** dengan contoh worker non-binding. | ✅ RESOLVED (C04) |
| **G** | **Authentication Detail Over-locking** | Penyebutan algoritma hash tertentu dan durasi sesi terkesan terkunci. | Parameter runtime sesi dan hash internal diklasifikasikan sebagai `🔵 IMPLEMENTATION DESIGN REQUIRED`. | ✅ RESOLVED (C07) |
| **H** | **Business-Rule Leakage in RLS** | RLS matrix memuat asumsi aturan bisnis (prioritas darurat, alokasi gender, kuota). | Seluruh asumsi aturan bisnis produk dibersihkan dari RLS matrix; RLS fokus murni pada visibilitas baris & tenant scope. | ✅ RESOLVED (C06) |
| **I** | **Platform Provider Leakage** | Nama vendor secret vault dan toolchain spesifik terkesan mengikat. | Spesifikasi vendor tooling spesifik dialihkan menjadi `🔵 IMPLEMENTATION DESIGN REQUIRED`. | ✅ RESOLVED (C09) |
| **J** | **Backup/DR Over-locking** | PITR dan parameter RPO/RTO terkesan terkunci secara kaku. | Dipisahkan antara kebutuhan fondasi (LOCKED) vs parameter operasional detail (`🔵 IMPL DESIGN REQ`). | ✅ RESOLVED (C08) |
| **K** | **Environment Over-locking** | Strategi 3 lingkungan sudah tepat, namun tooling CI/CD perlu fleksibilitas. | Tooling CI/CD diklasifikasikan sebagai implementasi. | ✅ RESOLVED (C09) |
| **L** | **Legacy Coexistence Contradiction** | Koeksistensi legacy sudah benar dan dipertahankan. | Reafirmasi: Google Sheets sumber kebenaran operasional sebelum cutover; Supabase sumber tunggal setelah cutover. | ✅ RESOLVED (C15) |
| **M** | **Implementation Detail Leakage** | Pernyataan "browser has zero direct write" terkesan mengunci pola implementasi. | Pola penulisan sisi klien dialokasikan ke Implementation Design tanpa mengubah batas keamanan. | ✅ RESOLVED (C13) |
| **N** | **Terminology Inconsistency** | Beberapa sebutan informal mengenai status dan tiering. | Seluruh istilah diselaraskan dengan taksonomi tata kelola resmi KHODIM.id. | ✅ RESOLVED |

---

## 24. Phase Gate Assessment & Founder Approval Gate

Audit kepatuhan komprehensif terhadap kriteria gerbang Supabase Foundation:

| Kriteria Kepatuhan Arsitektur | Evaluasi Kepatuhan | Bukti Validasi | Status |
|---|---|---|:---:|
| Preservasi Keputusan Terkunci | 100% patuh | Tidak ada tabel, kolom, tipe, PK, FK, CHECK, atau UNIQUE yang diubah dari PDD v1.0.4 / DDL v1.0. | ✅ PASS |
| Ketiadaan Mutasi Runtime | 100% patuh | Zero SQL execution, Zero database connection, Zero code mutation. | ✅ PASS |
| Ketegasan Batas Tenant | 100% patuh | Shared database + shared schema + `tenant_id` fisik + komposit FK intra-tenant + RLS. | ✅ PASS |
| Ketegasan Batas Otentikasi | 100% patuh | Supabase Auth (`auth.users`) dipisahkan dari Identitas (`user_identities`) dan Akun (`user_accounts`). | ✅ PASS |
| Preservasi Model Hybrid C02/C03 | 100% patuh | Option E dipertahankan penuh tanpa pemalsuan klaim jaminan basis data pada scope NULL. | ✅ PASS |
| Pengendalian Hak Istimewa | 100% patuh | Penggunaan `service_role` dibatasi pada Authorized Privileged Worker Class dan wajib audit. | ✅ PASS |
| Pemisahan Stub DDL | 100% patuh | Stub `auth.users` ditandai untuk dikecualikan dari migrasi skema terkelola Supabase Auth aktif. | ✅ PASS |
| Zero Blocker Arsitektural | 100% patuh | Seluruh dependensi terselesaikan secara konsisten tanpa kontradiksi antardokumen. | ✅ PASS |

Berdasarkan pemenuhan seluruh kriteria evaluasi gerbang perancangan pondasi tanpa adanya kontradiksi skema maupun pelanggaran batas arsitektur:

### 🔒 LOCKED & APPROVED BY FOUNDER / CEO

Spesifikasi perancangan Supabase Foundation v1.0.1 resmi disahkan oleh **FOUNDER / CEO KHODIM.id** pada September 2026.

#### Basis Pengesahan (Approval Basis):
- **Final Forensic & Baseline Conformance Audit v1.0:** 🟢 **PASS** (Zero Blocker, Zero Major, Zero Minor).
- **Kepatuhan Mutlak Baseline:** Konsisten 100% terhadap Architecture Baseline v1.0.1, LDM v1.0.1, PDD v1.0.4, dan Production DDL v1.0.

#### Cakupan Terkunci (Locked Scope):
- **Authentication Authority:** Supabase Auth Engine (`auth.users`) sebagai otoritas otentikasi eksternal target.
- **Tenant Isolation Architecture:** Shared PostgreSQL Database + Shared Schema (`public`) + denormalisasi fisik `tenant_id` + komposit intra-tenant FK + Row-Level Security (RLS).
- **Identity & Membership:** Model federasi `user_identities`, `user_accounts`, dan `tenant_memberships` (Single Active Role).
- **Authorization / RBAC Foundation:** Model RBAC ternormalisasi deklaratif (`permissions`, `roles`, `role_permissions`).
- **Hybrid Scope Integrity (C02/C03 Option E):** Penegakan existence FK + composite FK `MATCH SIMPLE` + CHECK constraints + **Controlled Application Boundary** untuk validasi scope global.
- **Privileged Access Separation:** Pemisahan mutlak `Authorized Privileged Worker Class` dengan kewajiban audit trail dan diktum: $\text{RLS BYPASS} \neq \text{FK BYPASS} \neq \text{APPLICATION INVARIANT BYPASS}$.
- **auth.users Compatibility Boundary:** Pengecualian mutlak stub DDL mandiri dari penyebaran skema terkelola aktif Supabase.
- **Legacy Coexistence Strategy:** Google Sheets sebagai operational source-of-truth pre-cutover; Supabase PostgreSQL sebagai sole source-of-truth post-cutover (*Zero Guessing Rule*).
- **Security Invariants:** 7 Hukum Invariant Keamanan Sistem mengikat secara mutlak.

#### Aturan Tata Kelola Pasca-Pengesahan (Post-Lock Governance):
1. **Larangan Modifikasi Diam-Diam:** Artefak ini berstatus **LOCKED**. Dilarang mengubah, menambah, atau mengurangi keputusan fondasi tanpa otorisasi formal.
2. **Prosedur Perubahan (Change Management):** Setiap usulan revisi terhadap keputusan berstatus `LOCKED` wajib melalui mekanisme formal: *Change Request (CR)* + *Architectural Impact Analysis* + *Founder Approval*.
3. **Pemisahan Implementasi:** Seluruh rincian teknis pada *Implementation-Design-Required Register* (Bagian 20) dikembangkan pada tahap Implementation Design terpisah dan tidak dianggap sebagai perubahan baseline arsitektur.

> [!CAUTION]
> ### HARD STOP CONDITION:
> Pengesahan dokumen ini menandai selesainya fase perancangan fondasi.
> **DILARANG MELAKUKAN IMPLEMENTASI SUPABASE, EKSEKUSI DDL, PENULISAN RLS, KONFIGURASI AUTH, MAUPUN MIGRASI DATA**
> sebelum diterbitkannya mandat resmi dan instruksi tertulis untuk workstream implementasi berikutnya.

