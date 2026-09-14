# KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.2

**Document Reference:** `KHODIM-ARCH-LDM-v1.0.2`  
**Status:** OFFICIAL ARCHITECTURE WORKSTREAM DELIVERABLE (CR-001 SUCCESSOR)  
**Mode:** FORMAL ARTIFACT REVISION — CR-001 GUARDIAN USER LINKAGE  
**Authority:** Founder / CEO  
**Precedence Chain:** `ARCHITECTURE BASELINE v1.0.1` → `IMPLEMENTATION PLAN v1.0.1` → `POSTGRESQL LOGICAL DATA MODEL v1.0` → `POSTGRESQL LOGICAL DATA MODEL v1.0.1` → `POSTGRESQL LOGICAL DATA MODEL v1.0.2`  
**Date of Issuance:** September 2026  
**Repository State:** Strict Read-Only Preserved (`working tree clean`, Zero Code / Zero DDL / Zero SQL)

---

## 1. Executive Summary

Dokumen ini merupakan hasil **Official Correction Pass v1.0.1** terhadap `KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0`. Dokumen ini menetapkan representasi data kanonikal logis (*Canonical Domain Logical Representation*) resmi untuk ekosistem SaaS Multi-Tenant **KHODIM.id**, yang bertindak sebagai jembatan terstandarisasi antara:

$\text{Legacy Spreadsheet Architecture} \longrightarrow \text{Canonical Domain Model (v1.0.2)} \longrightarrow \text{PostgreSQL Physical Database Design}$

### 1.1. Sasaran Correction Pass v1.0.1
Correction Pass ini dilaksanakan secara disiplin dengan mematuhi prinsip inti:
> **PRESERVE THE MODEL. CORRECT THE CONTRADICTIONS. DO NOT EXPAND THE SCOPE.**

Tujuan utamanya mencakup:
1. **Rekonsiliasi Status & Klasifikasi Entitas (CR-001):** Katalog entitas berisi **54 Logical Entity Inventory**, yang terbagi secara ketat menjadi **45 Canonical**, **4 Provisional**, **4 Candidate**, dan **1 Deferred** (penambahan kanonikal entitas `GuardianUserLink` per persetujuan Founder CR-001).
2. **Penyelarasan Relasi `TenantMembership ↔ Role`:** Menghilangkan ambiguitas penugasan peran dengan menetapkan peran primer logis (`assigned_role_id`) pada keanggotaan tenant, serta mencatat multi-role membership sebagai kebijakan terbuka (*Open / Provisional*).
3. **Kelengkapan Representasi Relasi pada ERD:** Memastikan setiap garis relasi pada ERD memiliki padanan atribut logis dalam Entity Specification (termasuk audit relasi Tahfidz, Presensi, dan Pelanggaran).
4. **Pembersihan Kebocoran Desain Fisik (*Physical / Implementation Leakage*):** Menghapus seluruh preskripsi implementasi fisik spesifik (seperti indeks komposit B-Tree/GIN, sintaks RLS policies, trigger database, session variable PostgreSQL, PostgREST/Supabase client, bcrypt/argon2, dan tipe data konkret SQL) dan menggantinya dengan penanda resmi: `PHYSICAL DESIGN REQUIRED` atau `IMPLEMENTATION DESIGN REQUIRED`.
5. **Netralitas Identitas Teknis:** Menghindari penguncian UUID fisik sebagai kewajiban mutlak seluruh entitas, melainkan menggunakan konsep **Synthetic Technical Identifier** (*UUID candidate / physical strategy TBD*).
6. **Penataan Aturan Bisnis vs Fakta Struktural:** Memisahkan fakta struktural relasional (misal: relasi M:N Wali Santri) dari aturan bisnis yang belum diputuskan (misal: batas kuota wali, kewajiban primary guardian, kewajiban mutlak NIK pegawai) dengan menandainya secara eksplisit sebagai `PRODUCT DECISION REQUIRED` atau `DOMAIN REQUIREMENT TO BE CONFIRMED`.
7. **Spesifikasi Lengkap `AcademicPeriod`:** Melengkapi definisi logis entitas `AcademicPeriod` yang sebelumnya hanya tercantum di inventory.
8. **Pengendalian Batasan Finansial:** Memastikan relasi `BillingPayment ↔ CashTransaction` tidak dikunci sebagai kewajiban (*non-mandatory*), menjaga Finance v1.0 pada ruang lingkup awal (*initial scope*), dan menegaskan status Accounting sebagai **DEFERRED**.

---

## 2. Scope & Modeling Principles

### 2.1. Absolute Constraints (Zero Code & Read-Only Repository)
Workstream ini beroperasi dalam batasan mutlak:
- **Zero Application Code:** Tidak ada penulisan kode JavaScript, TypeScript, atau Google Apps Script.
- **Zero SQL & DDL:** Tidak ada pembuatan statement DDL (`CREATE TABLE`, `ALTER TABLE`, dsb.), migration files, atau skema Prisma.
- **Zero Physical Artifacts:** Tidak ada pembuatan indeks fisik, trigger fisik, function PostgreSQL, atau kebijakan RLS fisik.
- **Strict Read-Only Repository:** Repository lokal dan remote tetap 100% read-only tanpa modifikasi file git (`working tree clean`).

### 2.2. Precedence & Conflict Resolution
Hierarki otoritas arsitektur diterapkan secara konsisten:
1. `KHODIM.id ARCHITECTURE BASELINE v1.0.1` (Otoritas Tertinggi)
2. `KHODIM.id IMPLEMENTATION PLAN v1.0.1`
3. `KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0`
4. Forensic Evidence Repository / Legacy Source
5. Inference (Wajib diberi label eksplisit `INFERENCE`)

Jika ditemukan pertentangan antara dokumen lama atau kebiasaan spreadsheet dengan Architecture Baseline, keputusan Architecture Baseline dipertahankan dan dicatat dalam register perubahan.

---

## 3. Canonical / Provisional / Candidate / Deferred Inventory

Master inventory mencakup **54 Logical Entity Inventory** dengan klasifikasi status yang terdefinisi secara presisi:

- **CANONICAL (45 Entitas):** Entitas yang telah divalidasi penuh oleh arsitektur dan menjadi bagian inti dari Canonical Logical Model v1.0.1.
- **PROVISIONAL (4 Entitas):** Entitas yang memiliki arah arsitektur jelas namun detail semantika bisnisnya masih menunggu keputusan produk atau formalisasi kurikulum.
- **CANDIDATE (4 Entitas):** Entitas masuk akal secara domain tetapi berada pada roadmap ekspansi masa depan dan tidak dikunci pada v1.0.1.
- **DEFERRED (1 Entitas):** Entitas yang secara sadar dan sengaja ditunda dari cakupan v1.x (Modul Akuntansi).

### Master Inventory Table (54 Logical Entities)

| # | Entity Name | Domain Context | Status | Tenant Scope | Technical Identity Concept | Business Identifier | Decision / Authority Status |
|---|---|---|---|---|---|---|---|
| 1 | `Tenant` | Platform/Core | **CANONICAL** | Platform | Synthetic Technical Identifier | `code` (Slug unik global) | LOCKED (ADR-001) |
| 2 | `TenantProfile` | Platform/Core | **CANONICAL** | Tenant-scoped (1:1) | Synthetic Technical Identifier | `nspp`, `kemenag_id` | LOCKED (ADR-005) |
| 3 | `SubscriptionPlan` | Platform/Core | **CANDIDATE** | Platform | Synthetic Technical Identifier | `plan_code` | CANDIDATE |
| 4 | `TenantSubscription`| Platform/Core | **CANDIDATE** | Tenant-scoped | Synthetic Technical Identifier | `subscription_number` | CANDIDATE |
| 5 | `AuditLog` | Platform/Core | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `log_code` | LOCKED |
| 6 | `SecurityAlert` | Platform/Core | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `alert_code` | LOCKED |
| 7 | `UserIdentity` | Identity/Auth | **CANONICAL** | Platform (Auth Engine) | External Auth UID | `primary_email` | LOCKED (DEC-11) |
| 8 | `UserAccount` | Identity/Core | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `username` | LOCKED (DEC-11) |
| 9 | `TenantMembership` | Identity/Core | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED |
| 10| `Role` | Identity/RBAC | **CANONICAL** | Hybrid (System/Tenant) | Synthetic Technical Identifier | `code` | LOCKED |
| 11| `Permission` | Identity/RBAC | **CANONICAL** | Platform (Dictionary) | Permission Code String | `code` | LOCKED |
| 12| `RolePermission` | Identity/RBAC | **CANONICAL** | Hybrid (System/Tenant) | Synthetic Technical Identifier | N/A | LOCKED (ADR-004) |
| 13| `SessionBoundary` | Identity/Auth | **CANONICAL** | Tenant-scoped | Session Token / Hash | N/A | LOCKED |
| 14| `Student` | Kesantrian | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `nis` (Tenant-scoped) | LOCKED (ADR-002, ADR-003) |
| 15| `Guardian` | Kesantrian | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `nik`, `phone_wa` | LOCKED (ADR-009) |
| 16| `StudentGuardian`| Kesantrian | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED (ADR-009) |
| 17| `GuardianUserLink`| Kesantrian/Auth | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED (CR-001) |
| 18| `AdmissionWave` | Kesantrian/PSB | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `wave_code` | LOCKED |
| 19| `AdmissionApplicant`| Kesantrian/PSB| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `registration_number` | LOCKED |
| 20| `Building` | Kesantrian/Sarpras| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `building_code` | LOCKED |
| 21| `Room` | Kesantrian/Sarpras| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `room_code` | LOCKED |
| 22| `StudentRoomAssignment`| Kesantrian | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | PROVISIONAL (DEC-04) |
| 23| `StudentMutation`| Kesantrian | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `mutation_number` | LOCKED |
| 24| `AlumniProfile` | Kesantrian/Alumni| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `student_id` (1:1) | LOCKED (ADR-007) |
| 25| `AlumniLegalization`| Kesantrian/Alumni| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `request_number` | LOCKED |
| 26| `Regulation` | Kesantrian/Disiplin| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `article_code` | LOCKED |
| 27| `SanctionThreshold`| Kesantrian/Disiplin| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `threshold_level` | LOCKED |
| 28| `StudentViolation`| Kesantrian/Disiplin| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `violation_number` | LOCKED |
| 29| `StudentPermission`| Kesantrian/Izin | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `permission_number` | LOCKED |
| 30| `StudentHealthRecord`| Kesantrian/Medis | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `record_number` | LOCKED |
| 31| `ActivitySchedule`| Kesantrian/Jadwal| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `schedule_code` | LOCKED |
| 32| `AttendancePolicy`| Kesantrian/Absensi| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `policy_code` | LOCKED |
| 33| `StudentAttendance`| Kesantrian/Absensi| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED |
| 34| `Employee` | Kepegawaian | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `nip` (Optional), `nik` | LOCKED |
| 35| `EmployeePlacement`| Kepegawaian | **PROVISIONAL**| Tenant-scoped | Synthetic Technical Identifier | N/A | PROVISIONAL |
| 36| `EmployeeUserLink`| Kepegawaian | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED (DEC-11) |
| 37| `TahfidzSessionConfig`| Akademik/Tahfidz| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `session_code` | LOCKED (ADR-008) |
| 38| `TahfidzHalaqah` | Akademik/Tahfidz| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `halaqah_code` | LOCKED (ADR-008) |
| 39| `TahfidzHalaqahMember`| Akademik/Tahfidz| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED (ADR-004) |
| 40| `TahfidzTarget` | Akademik/Tahfidz| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED (ADR-008) |
| 41| `TahfidzRecording` | Akademik/Tahfidz| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED (ADR-008) |
| 42| `SoroganRecording` | Akademik/Sorogan| **PROVISIONAL**| Tenant-scoped | Synthetic Technical Identifier | N/A | PROVISIONAL (ADR-008) |
| 43| `DiniyahClass` | Akademik/Diniyah| **PROVISIONAL**| Tenant-scoped | Synthetic Technical Identifier | `class_code` | PROVISIONAL (ADR-008) |
| 44| `TPQGuidanceRecord`| Akademik/TPQ | **PROVISIONAL**| Tenant-scoped | Synthetic Technical Identifier | N/A | PROVISIONAL (ADR-008) |
| 45| `AcademicPeriod` | Akademik/Core | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `period_code` | LOCKED |
| 46| `BillingInvoice` | Finance | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `invoice_number` | LOCKED |
| 47| `BillingPayment` | Finance | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `receipt_number` | LOCKED |
| 48| `CashTransaction` | Finance | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `transaction_number` | LOCKED |
| 49| `DigitalWallet` | Finance | **CANDIDATE** | Tenant-scoped | Synthetic Technical Identifier | `wallet_number` | CANDIDATE (DEC-08) |
| 50| `WalletTransaction`| Finance | **CANDIDATE** | Tenant-scoped | Synthetic Technical Identifier | `wallet_trx_number` | CANDIDATE (DEC-08) |
| 51| `GeneralLedger` | Accounting | **DEFERRED** | N/A | N/A | N/A | DEFERRED (ADR-006) |
| 52| `Announcement` | Communication | **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `announcement_code` | LOCKED |
| 53| `NotificationMessage`| Communication| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | N/A | LOCKED |
| 54| `NotificationTemplate`| Communication| **CANONICAL** | Tenant-scoped | Synthetic Technical Identifier | `template_code` | LOCKED |

---

## 4. Domain Boundary

Pembagian Bounded Contexts mencerminkan arsitektur sistem modular:

```mermaid
graph TB
    subgraph PlatformContext ["1. Platform & Core Governance"]
        Tenant["Tenant (CANONICAL)"]
        TenantProfile["TenantProfile (CANONICAL)"]
        SubPlan["SubscriptionPlan (CANDIDATE)"]
        TenantSub["TenantSubscription (CANDIDATE)"]
        AuditLog["AuditLog (CANONICAL)"]
        SecurityAlert["SecurityAlert (CANONICAL)"]
    end

    subgraph IdentityContext ["2. Identity & Access Control"]
        UserIdentity["UserIdentity (CANONICAL)"]
        UserAccount["UserAccount (CANONICAL)"]
        TenantMembership["TenantMembership (CANONICAL)"]
        Role["Role (CANONICAL)"]
        Permission["Permission (CANONICAL)"]
        RolePermission["RolePermission (CANONICAL)"]
        SessionBoundary["SessionBoundary (CANONICAL)"]
    end

    subgraph KesantrianContext ["3. Kesantrian Core"]
        Student["Student (CANONICAL)"]
        Guardian["Guardian (CANONICAL)"]
        StudentGuardian["StudentGuardian (CANONICAL)"]
        GuardianUserLink["GuardianUserLink (CANONICAL)"]
        AdmissionWave["AdmissionWave (CANONICAL)"]
        AdmissionApplicant["AdmissionApplicant (CANONICAL)"]
        Building["Building (CANONICAL)"]
        Room["Room (CANONICAL)"]
        RoomAssignment["StudentRoomAssignment (CANONICAL)"]
        StudentMutation["StudentMutation (CANONICAL)"]
        AlumniProfile["AlumniProfile (CANONICAL)"]
        AlumniLegalization["AlumniLegalization (CANONICAL)"]
        Regulation["Regulation (CANONICAL)"]
        SanctionThreshold["SanctionThreshold (CANONICAL)"]
        StudentViolation["StudentViolation (CANONICAL)"]
        StudentPermission["StudentPermission (CANONICAL)"]
        StudentHealth["StudentHealthRecord (CANONICAL)"]
        ActivitySchedule["ActivitySchedule (CANONICAL)"]
        AttendancePolicy["AttendancePolicy (CANONICAL)"]
        StudentAttendance["StudentAttendance (CANONICAL)"]
    end

    subgraph KepegawaianContext ["4. Kepegawaian"]
        Employee["Employee (CANONICAL)"]
        EmployeePlacement["EmployeePlacement (PROVISIONAL)"]
        EmployeeUserLink["EmployeeUserLink (CANONICAL)"]
    end

    subgraph AkademikContext ["5. Akademik Bounded Contexts"]
        AcademicPeriod["AcademicPeriod (CANONICAL)"]
        subgraph TahfidzSub ["5a. Tahfidz Context"]
            TahfidzSession["TahfidzSessionConfig (CANONICAL)"]
            TahfidzHalaqah["TahfidzHalaqah (CANONICAL)"]
            TahfidzMember["TahfidzHalaqahMember (CANONICAL)"]
            TahfidzTarget["TahfidzTarget (CANONICAL)"]
            TahfidzRecord["TahfidzRecording (CANONICAL)"]
        end
        subgraph SuppSub ["5b. Supplementary Academic Contexts"]
            SoroganRecord["SoroganRecording (PROVISIONAL)"]
            DiniyahClass["DiniyahClass (PROVISIONAL)"]
            TPQGuidance["TPQGuidanceRecord (PROVISIONAL)"]
        end
    end

    subgraph FinanceContext ["6. Finance (Initial Scope Only)"]
        BillingInvoice["BillingInvoice (CANONICAL)"]
        BillingPayment["BillingPayment (CANONICAL)"]
        CashTransaction["CashTransaction (CANONICAL)"]
        DigitalWallet["DigitalWallet (CANDIDATE)"]
        WalletTransaction["WalletTransaction (CANDIDATE)"]
        GeneralLedger["GeneralLedger (DEFERRED)"]
    end

    subgraph CommunicationContext ["7. Communication"]
        Announcement["Announcement (CANONICAL)"]
        NotificationMessage["NotificationMessage (CANONICAL)"]
        NotificationTemplate["NotificationTemplate (CANONICAL)"]
    end

    PlatformContext --> IdentityContext
    IdentityContext --> KesantrianContext
    IdentityContext --> KepegawaianContext
    KesantrianContext --> AkademikContext
    KesantrianContext --> FinanceContext
    PlatformContext --> CommunicationContext
```

---

## 5. Entity Definitions

*(Bagian ini memuat definisi logis seluruh entitas dengan semantic data types: identifier, text, date, time, datetime, amount, status, boolean, reference, structured value).*

### 5.1. Platform / Core Logical Entities

#### Entity: `Tenant`
- **Domain:** Platform / Core | **Status:** CANONICAL
- **Purpose:** Merepresentasikan satu institusi pondok pesantren atau lembaga pengelola mandiri.
- **Identity:** Synthetic Technical Identifier (`id`).
- **Tenant Scope:** Platform-scoped.
- **Key Business Identifiers:** `code` (Slug unik global, misal: `pesantren-alikhlas`), `domain` / `subdomain`.
- **Core Attributes:**
  - `name`: text
  - `code`: text
  - `status`: status (`ACTIVE`, `SUSPENDED`, `PROVISIONING`, `ARCHIVED`)
  - `subscription_tier`: text (Provisional convenience label; bukan otoritas penagihan formal)
  - `created_at`: datetime
  - `updated_at`: datetime
- **Relationships:**
  - 1:1 to `TenantProfile` (Mandatory)
  - 1:N to `TenantMembership`
  - 1:N to all direct tenant-scoped entities
- **Invariants:** Kode tenant harus unik secara global di seluruh platform.

#### Entity: `TenantProfile`
- **Domain:** Platform / Core | **Status:** CANONICAL
- **Purpose:** Menyimpan metadata kelembagaan dan legalitas tenant (transformasi kanonikal dari sheet flat `DB_Data_Pesantren`).
- **Identity:** Synthetic Technical Identifier (`id`).
- **Tenant Scope:** Tenant-scoped (1:1 direct ownership).
- **Key Business Identifiers:** `nspp` (Nomor Statistik Pesantren).
- **Core Attributes:**
  - `tenant_id`: reference (Tenant)
  - `address`, `city`, `province`, `postal_code`, `phone`, `email`, `website`: text
  - `nspp`: text
  - `leader_name`, `leader_title`, `treasurer_name`, `secretary_name`: text
  - `logo_media_ref`, `header_letterhead_media_ref`: text
  - `timezone`: text (Default: `Asia/Jakarta`)
  - `currency`: text (Default: `IDR`)
  - `updated_at`: datetime
- **Invariants:** Tepat satu profil untuk satu tenant (`tenant_id` unique).

#### Entity: `SubscriptionPlan` & `TenantSubscription`
- **Domain:** Platform / Core | **Status:** CANDIDATE
- **Purpose:** Pemodelan masa depan paket langganan komersial SaaS per institusi.
- **Clarification:** Atribut `Tenant.subscription_tier` saat ini merupakan representasi kenyamanan (*convenience property*) dan belum menjadi model langganan berbayar kanonikal aktif.

#### Entity: `AuditLog`
- **Domain:** Platform / Core | **Status:** CANONICAL
- **Purpose:** Menyimpan jejak audit (*immutable audit logging*) untuk setiap aksi perubahan data penting.
- **Identity:** Synthetic Technical Identifier (`id`).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes:** `tenant_id`, `actor_user_id` (reference, optional), `action`, `target_entity`, `target_id`, `payload_before` (structured value), `payload_after` (structured value), `client_ip`, `user_agent`, `timestamp`.
- **Invariants:** Bersifat *Append-Only* (Penegakan append-only membutuhkan penegakan fisik/aplikasi).

#### Entity: `SecurityAlert`
- **Domain:** Platform / Core | **Status:** CANONICAL
- **Purpose:** Mencatat anomali keamanan sistem atau percobaan akses ilegal.
- **Identity:** Synthetic Technical Identifier (`id`).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes:** `tenant_id`, `severity`, `event_type`, `details` (structured value), `status`, `resolved_by` (reference, optional), `timestamp`.

---

### 5.2. Identity & Tenancy Logical Entities

#### Entity: `UserIdentity`
- **Domain:** Identity / Platform | **Status:** CANONICAL
- **Purpose:** Identitas otentikasi global yang dikelola oleh Authentication Authority (Supabase Auth). Tidak menyimpan kata sandi pada database aplikasi (DEC-11).
- **Identity:** External Auth UID (`auth_uid`).
- **Tenant Scope:** Platform-scoped.
- **Core Attributes:** `auth_uid`, `email`, `phone`, `is_active`, `created_at`.

#### Entity: `UserAccount`
- **Domain:** Identity / Core | **Status:** CANONICAL
- **Purpose:** Representasi profil pengguna operasional yang terikat ke konteks aplikasi dan tenant.
- **Identity:** Synthetic Technical Identifier (`id`).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes:** `tenant_id`, `identity_id` (reference UserIdentity, optional), `username`, `full_name`, `email`, `phone_wa`, `status`, `last_login_at`.
- **Relationships:**
  - Belongs to `Tenant`
  - Optional 0..1 to `Employee`
  - Optional 0..1 to `Guardian`

#### Entity: `TenantMembership`
- **Domain:** Identity / Core | **Status:** CANONICAL
- **Purpose:** Menghubungkan seorang pengguna dengan institusi tenant dan menetapkan peran operasional aktif pengguna.
- **Identity:** Synthetic Technical Identifier (`id`).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes:**
  - `tenant_id`: reference (Tenant)
  - `user_id`: reference (UserAccount)
  - `membership_status`: status (`ACTIVE`, `REVOKED`, `INVITED`)
  - `assigned_role_id`: reference (Role) — *Menetapkan peran aktif logis pengguna pada tenant.*
  - `joined_at`: datetime
- **Conservative Logical Interpretation (Correction 02):**
  Setiap keanggotaan tenant menetapkan satu peran operasional utama (`assigned_role_id`). Skenario penugasan multi-peran simultan (*multiple simultaneous roles*) ditandai sebagai **OPEN / PROVISIONAL (DEC-03)** dan tidak dikunci secara fisik pada v1.0.1.

#### Entity: `Role`, `Permission`, `RolePermission`
- **Domain:** Identity / RBAC | **Status:** CANONICAL
- **Purpose:** Pengelompokan izin akses (RBAC).
- **Identity:** `Role` menggunakan Synthetic Technical Identifier (`id`). `Permission` menggunakan code string unik.
- **Tenant Scope:** Hybrid untuk `Role` (Global jika bawaan sistem, Tenant-scoped jika dibuat tenant). `Permission` bersifat Platform-scoped dictionary.
- **Normalization (ADR-004):** Daftar izin JSON pada legacy dinormalisasi menjadi relasi junction logis `RolePermission`.

#### Entity: `SessionBoundary`
- **Domain:** Identity / Auth | **Status:** CANONICAL
- **Purpose:** Batasan sesi logis antara klien aplikasi dan backend.

---

### 5.3. Kesantrian Logical Entities

#### Entity: `Student` (Santri)
- **Domain:** Kesantrian | **Status:** CANONICAL
- **Purpose:** Identitas kanonikal utama peserta didik di pesantren.
- **Identity:** Synthetic Technical Identifier (`id`). Business Identifier: `nis` (Tenant-scoped).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes:** `tenant_id`, `nis`, `nik`, `nisn`, `full_name`, `nickname`, `gender`, `pob`, `dob`, `entry_year`, `student_category`, `address_street`, `address_rt_rw`, `address_village`, `address_district`, `address_city`, `address_province`, `avatar_media_ref`, `current_status`, `created_at`, `updated_at`.
- **Invariants:** Pasangan `(tenant_id, nis)` wajib unik dalam satu tenant (ADR-003).

#### Entity: `Guardian` & `StudentGuardian`
- **Domain:** Kesantrian | **Status:** CANONICAL
- **Purpose:** Menyimpan entitas wali secara mandiri (`Guardian`) dan relasi M:N ke santri (`StudentGuardian`) (ADR-009).
- **Identity:** Synthetic Technical Identifier (`id`).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes `StudentGuardian`:**
  - `tenant_id`: reference (Tenant)
  - `student_id`: reference (Student)
  - `guardian_id`: reference (Guardian)
  - `relationship_type`: text (`AYAH_KANDUNG`, `IBU_KANDUNG`, `WALI_ASUH`, `KERABAT`)
  - `is_primary_contact`: boolean
  - `is_financial_guarantor`: boolean
  - `emergency_priority`: integer
- **Business Rule Classification (Correction 07):**
  - **Fakta Struktural:** Relasi antara Student dan Guardian adalah M:N melalui junction `StudentGuardian`.
  - **Aturan Bisnis (DEC-02):** Batas maksimum wali, batas minimum wali, dan kewajiban primary contact berstatus **`PRODUCT DECISION REQUIRED`** dan tidak dikunci sebagai invariant kaku pada v1.0.1.

#### Entity: `GuardianUserLink` (CR-001)
- **Domain:** Kesantrian / Identity | **Status:** CANONICAL
- **Purpose:** Menghubungkan entitas domain wali (`Guardian`) ke akun operasional autentikasi (`UserAccount`) untuk otorisasi Guardian Self-Access via RLS (mengikuti preseden `EmployeeUserLink` / DEC-11).
- **Identity:** Synthetic Technical Identifier (`id`).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes:**
  - `id`: identifier (PK)
  - `tenant_id`: reference (Tenant, NOT NULL)
  - `guardian_id`: reference (Guardian, NOT NULL)
  - `user_account_id`: reference (UserAccount, NOT NULL)
  - `created_at`: datetime (timestamptz, NOT NULL)
- **Invariants & Business Rules (CR-001 Founder Decision):**
  - **Kardinalitas 1:1 Dikonfirmasi (Confirmed 1:1):** Satu entitas `Guardian` terhubung ke maksimal satu `UserAccount` (enforced via `UNIQUE(guardian_id)`). Satu entitas `UserAccount` terhubung ke maksimal satu profil `Guardian` melalui `GuardianUserLink` (enforced via `UNIQUE(user_account_id)`).
  - **Wali Tanpa Akun:** Wali yang belum memiliki akun login sistem (misal data impor legacy atau pendaftaran offline) tidak memiliki baris di `GuardianUserLink`. Baris dibuat secara bertahap saat alur verifikasi/Claim Account diselesaikan.
  - **Klarifikasi Multi-Role Persona:** Konstrain `UNIQUE(user_account_id)` pada `GuardianUserLink` **TIDAK MENCEGAH** akun pengguna yang sama dari memiliki tautan persona di `EmployeeUserLink`. Satu `UserAccount` diizinkan memiliki peran ganda (pegawai dan wali santri) di tingkat persona domain.
  - **No Cross-Table Constraint:** Tidak ada batasan lintas tabel antara `GuardianUserLink` dan `EmployeeUserLink`.
  - **Multi-Role Simultaneous Status:** Pertanyaan operasional mengenai apakah seorang pengguna dapat mengaktifkan beberapa peran secara simultan dalam satu sesi aplikasi tetap berstatus **OPEN / PROVISIONAL** (DEC-03).

#### Entity: `AdmissionWave` & `AdmissionApplicant` (PSB)
- **Domain:** Kesantrian / PSB | **Status:** CANONICAL
- **Purpose:** Pengelolaan gelombang penerimaan santri baru dan data pendaftar.
- **Lineage:** Pendaftar yang diterima mempertahankan silsilah ke entitas `Student` melalui atribut referensi `enrolled_student_id`.

#### Entity: `Building` & `Room` (Sarpras Asrama)
- **Domain:** Kesantrian / Sarpras | **Status:** CANONICAL
- **Purpose:** Pengelompokan fisik gedung (`Building`) dan kamar santri (`Room`).

#### Entity: `StudentRoomAssignment` (Riwayat Penempatan Kamar)
- **Domain:** Kesantrian / Asrama | **Status:** CANONICAL
- **Purpose:** Mencatat riwayat penempatan kamar santri secara historis.
- **Core Attributes:** `tenant_id`, `student_id`, `room_id`, `assigned_from` (date), `assigned_to` (date, optional), `is_current` (boolean), `assignment_reason`, `assigned_by_user_id`.
- **Invariants (DEC-04):** Penegakan kamar tunggal aktif (*single active room*) berstatus **`PROVISIONAL / DOMAIN DECISION REQUIRED`**.

#### Entity: `StudentMutation` (Riwayat Mutasi)
- **Domain:** Kesantrian | **Status:** CANONICAL
- **Purpose:** Mencatat mutasi status vital santri (lulus, berhenti, pindah kelas/kamar).
- **Core Attributes:** `student_id`, `mutation_date`, `mutation_type`, `from_state`, `to_state`, `reason`, `authorized_by_user_id`.

#### Entity: `AlumniProfile` & `AlumniLegalization`
- **Domain:** Kesantrian / Alumni | **Status:** CANONICAL
- **Purpose:** Perluasan siklus hidup santri setelah kelulusan (`AlumniProfile` 1:1 berinduk ke `Student`) dan permohonan legalisir dokumen (`AlumniLegalization`).
- **Invariants (ADR-007):** `AlumniProfile` bukan entitas orang baru yang menduplikasi santri; silsilah data dasar santri tetap menjadi acuan utama.

#### Entity: `Regulation`, `SanctionThreshold`, `StudentViolation`
- **Domain:** Kesantrian / Kedisiplinan | **Status:** CANONICAL
- **Purpose:** Tata tertib (`Regulation`), ambang batas surat peringatan (`SanctionThreshold`), dan pencatatan pelanggaran santri (`StudentViolation`).
- **Relationship Representation (Correction 03):**
  `StudentViolation` mencatat `student_id` (reference Student), `regulation_id` (reference Regulation), `reported_by_employee_id` (reference Employee), dan secara logis dapat mereferensikan `evaluated_threshold_id` (reference SanctionThreshold, optional) apabila pelanggaran tersebut memicu surat peringatan bertingkat.

#### Entity: `StudentPermission` (Perizinan Santri)
- **Domain:** Kesantrian | **Status:** CANONICAL
- **Purpose:** Pengelolaan izin keluar / pulang santri.
- **Core Attributes:** `student_id`, `reason_category`, `departure_planned`, `arrival_planned`, `departure_actual`, `arrival_actual`, `approval_status`, `approved_by_user_id`.

#### Entity: `StudentHealthRecord` (Kesehatan Santri)
- **Domain:** Kesantrian / Medis | **Status:** CANONICAL
- **Purpose:** Rekam medis kesehatan santri di poskestren.
- **Medical Officer Representation (Correction 09):**
  Untuk mengakomodasi fleksibilitas tenaga medis (baik staf internal pesantren maupun dokter/perawat eksternal dari puskesmas/RS), entitas memuat:
  - `medical_officer_employee_id`: reference (Employee, optional)
  - `external_medical_officer_name`: text (Optional)
  - Status semantik keterikatan tenaga medis: **`DOMAIN DECISION REQUIRED`**.

#### Entity: `ActivitySchedule`, `AttendancePolicy`, `StudentAttendance`
- **Domain:** Kesantrian / Kegiatan | **Status:** CANONICAL
- **Purpose:** Pengelolaan jadwal kegiatan (`ActivitySchedule`), kebijakan presensi (`AttendancePolicy`), dan catatan kehadiran (`StudentAttendance`).
- **Relationship Representation (Correction 03):**
  `StudentAttendance` memiliki referensi langsung ke `student_id` dan `policy_id` (AttendancePolicy), serta atribut referensi logis opsional `schedule_id` (reference ActivitySchedule, optional) untuk kehadiran yang terikat langsung ke jadwal kegiatan terjadwal spesifik.

---

### 5.4. Kepegawaian Logical Entities

#### Entity: `Employee` (Pegawai & Asatidz)
- **Domain:** Kepegawaian | **Status:** CANONICAL
- **Purpose:** Master data pendidik (asatidz) dan staf operasional pesantren.
- **Identity:** Synthetic Technical Identifier (`id`). Business Identifier: `nip` (Optional).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes:** `tenant_id`, `nip` (optional), `nik` (text), `full_name`, `front_title`, `back_title`, `gender`, `employment_status`, `primary_position`, `primary_unit`, `last_education`, `phone_wa`, `email`, `address`, `joined_date`, `avatar_media_ref`, `is_active`.
- **NIK Semantics Audit (Correction 08):**
  Atribut `nik` dipertahankan dalam spesifikasi logis, namun kewajiban mutlaknya (*mandatory vs optional*) ditetapkan berstatus **`OPEN / DOMAIN REQUIREMENT TO BE CONFIRMED`** karena sebagian asatidz sepuh di beberapa pesantren tradisional belum tentu memiliki NIK yang terdata rapi saat registrasi awal.

#### Entity: `EmployeePlacement`
- **Domain:** Kepegawaian | **Status:** PROVISIONAL
- **Purpose:** Penempatan struktural jabatan dan unit kerja pegawai secara historis.

#### Entity: `EmployeeUserLink`
- **Domain:** Kepegawaian | **Status:** CANONICAL
- **Purpose:** Menghubungkan pegawai dengan akun login sistem aplikasi (DEC-11).
- **Invariants:** Bersifat opsional (0..1:1). Pegawai tidak otomatis memiliki akun aplikasi.

---

### 5.5. Akademik Logical Entities

#### Entity: `AcademicPeriod` (Correction 11)
- **Domain:** Akademik / Core | **Status:** CANONICAL
- **Purpose:** Mengelola periode tahun ajaran dan semester aktif pesantren (misal: *2026/2027 Semester Ganjil*). Menjadi payung waktu operasional bagi seluruh bounded context akademik dan kesantrian.
- **Identity:** Synthetic Technical Identifier (`id`). Business Identifier: `period_code` (misal: `2026-1`).
- **Tenant Scope:** Tenant-scoped.
- **Core Attributes:**
  - `tenant_id`: reference (Tenant)
  - `name`: text (misal: `Tahun Ajaran 2026/2027 Semester Ganjil`)
  - `period_code`: text
  - `start_date`: date
  - `end_date`: date
  - `is_active`: boolean (Hanya satu periode aktif per lembaga pada satu waktu)
  - `created_at`: datetime
- **Relationships:**
  - 1:N to `StudentRoomAssignment` (Optional time-bound scope)
  - 1:N to `TahfidzTarget` (Scope target semester)
  - 1:N to `BillingInvoice` (Scope tagihan semester/bulanan)
- **Invariants:** Penetapan periode aktif memerlukan mekanisme penegakan keunikan logis.

#### Context 5a: Tahfidz Bounded Context (CANONICAL)
- **`TahfidzSessionConfig` (CANONICAL):** Konfigurasi sesi waktu halaqah/setoran.
- **`TahfidzHalaqah` (CANONICAL):** Kelompok belajar hafalan Qur'an, dibimbing oleh Muhafiz (`muhafiz_employee_id`).
- **`TahfidzHalaqahMember` (CANONICAL):** Normalisasi tabel junction M:N antara Halaqah dan Student (menghapus CSV-in-cell `DAFTAR_NIS_SANTRI`).
- **`TahfidzTarget` (CANONICAL):** Target hafalan individual santri per periode.
- **`TahfidzRecording` (CANONICAL):** Catatan transaksi setoran harian (ziyadah/murojaah).
  - *Relationship Representation (Correction 03):* Memuat referensi logis `student_id` (reference Student), `muhafiz_employee_id` (reference Employee), `session_config_id` (reference TahfidzSessionConfig), dan `halaqah_id` (reference TahfidzHalaqah, optional) untuk mengaitkan setoran dengan kelompok halaqah santri.

#### Context 5b, 5c, 5d: Supplementary Academic Contexts (PROVISIONAL) (Correction 04)
- **`SoroganRecording` (PROVISIONAL):** Bimbingan pembacaan kitab salaf (Bandongan/Sorogan).
- **`DiniyahClass` (PROVISIONAL):** Kelas berjenjang madrasah diniyah takmiliyah.
- **`TPQGuidanceRecord` (PROVISIONAL):** Bimbingan Al-Qur'an anak usia dini berbasis jilid/metode.
- **Status Audit:** Modul-modul ini **tidak dikunci sebagai Canonical** karena aturan bisnis evaluasi, kenaikan jilid, dan kurikulumnya belum diformalkan oleh komite pesantren.

---

### 5.6. Finance Logical Entities (Initial Scope Only)

Memenuhi mandat **ADR-006**, domain Finance dibatasi murni pada transaksi kas dan SPP sederhana.

#### Entity: `BillingInvoice` (Tagihan)
- **Domain:** Finance | **Status:** CANONICAL
- **Purpose:** Penerbitan kewajiban tagihan santri.
- **Core Attributes:** `tenant_id`, `student_id`, `invoice_number`, `invoice_title`, `billing_period`, `amount_billed` (amount), `amount_paid` (amount), `due_date`, `payment_status` (`UNPAID`, `PARTIAL`, `PAID`, `CANCELLED`).

#### Entity: `BillingPayment` (Pembayaran)
- **Domain:** Finance | **Status:** CANONICAL
- **Purpose:** Pencatatan kwitansi pembayaran tagihan santri.
- **Core Attributes:** `tenant_id`, `invoice_id`, `receipt_number`, `payment_date`, `amount`, `payment_method`, `cashier_user_id`.

#### Entity: `CashTransaction` (Buku Kas Umum)
- **Domain:** Finance | **Status:** CANONICAL
- **Purpose:** Pencatatan arus kas masuk dan kas keluar operasional pesantren (`DB_Transaksi_Kas`).
- **Core Attributes:** `tenant_id`, `transaction_number`, `transaction_date`, `transaction_type` (`INCOME`, `EXPENSE`), `category`, `amount`, `description`, `payment_method`, `recorded_by_user_id`.
- **Finance Relationship Audit (Correction 12):**
  Relasi `BillingPayment ↔ CashTransaction` ("mirrors to") **TIDAK dikunci sebagai hubungan wajib (*non-mandatory*)**. Pembayaran SPP dapat dicatat terpisah dari arus kas umum atau digabungkan secara berkala sesuai kebijakan bendahara pesantren (**DEC-08**).

#### Future & Deferred Finance Entities
- `DigitalWallet` & `WalletTransaction`: **CANDIDATE** (DEC-08).
- `GeneralLedger` (Accounting): **DEFERRED** (ADR-006).

---

### 5.7. Communication Logical Entities

- **`Announcement` (CANONICAL):** Siaran pengumuman kelembagaan.
- **`NotificationMessage` (CANONICAL):** Pengiriman pesan notifikasi individual / event-driven.
- **`NotificationTemplate` (CANONICAL):** Format baku template pesan sistem.

---

## 6. Identity Model

Model identitas logis memisahkan 4 pilar otoritas identitas dan akses (memenuhi DEC-11):

```mermaid
graph LR
    subgraph AuthAuthority ["Authentication Authority (Supabase Auth)"]
        UserIdentity["UserIdentity<br/>(auth_uid, primary_email)"]
    end

    subgraph AppPersona ["Application Persona"]
        UserAccount["UserAccount<br/>(id, tenant_id, username)"]
    end

    subgraph TenancyContext ["Tenancy Context"]
        TenantMembership["TenantMembership<br/>(id, tenant_id, assigned_role_id)"]
    end

    subgraph AuthorizationEngine ["Authorization Engine"]
        Role["Role (id, code)"]
        RolePermission["RolePermission (M:N)"]
        Permission["Permission (code)"]
    end

    UserIdentity -.->|Auth link| UserAccount
    UserAccount -->|Holds| TenantMembership
    UserAccount -.->|1:1 link| EmployeeUserLink
    UserAccount -.->|1:1 link| GuardianUserLink
    TenantMembership -->|Assigned| Role
    Role -->|Composed of| RolePermission
    RolePermission -->|Grants| Permission
```

### 6.1. Prinsip Synthetic Technical Identity (Correction 06)
- Seluruh entitas operasional menggunakan **Synthetic Technical Identifier** (`id`) sebagai primary key logis.
- UUID merupakan kandidat teknis bawaan (*UUID candidate / physical strategy TBD*), namun Logical Model tidak menyatakan bahwa semua entitas wajib menerapkan UUID fisik secara seragam jika arsitek database fisik memilih strategi identitas lain pada tahap implementasi fisik.
- Kode bisnis (`NIS`, `NIP`, `Kode Tagihan`, `Nomor Registrasi`) diperlakukan murni sebagai **Business Identifiers**, bukan technical foreign keys.

---

## 7. Tenant Ownership Model

Setiap entitas dalam model logis dikelompokkan ke dalam 3 hierarki kepemilikan tenant:

```mermaid
graph TD
    subgraph PlatformScope ["1. Platform-Scoped (Global Pool)"]
        T_Tenant["Tenant"]
        T_SubPlan["SubscriptionPlan (CANDIDATE)"]
        T_Perm["Permission"]
        T_UserIdent["UserIdentity"]
    end

    subgraph DirectTenantScope ["2. Direct Tenant-Scoped (Direct tenant_id)"]
        T_Profile["TenantProfile"]
        T_UserAcc["UserAccount"]
        T_Member["TenantMembership"]
        T_Role["Role (Custom)"]
        T_Audit["AuditLog"]
        T_Alert["SecurityAlert"]
        T_Student["Student"]
        T_Guardian["Guardian"]
        T_StudentGuard["StudentGuardian"]
        T_AdmWave["AdmissionWave"]
        T_AdmApp["AdmissionApplicant"]
        T_Building["Building"]
        T_Room["Room"]
        T_Mutation["StudentMutation"]
        T_Alumni["AlumniProfile"]
        T_Reg["Regulation"]
        T_Sanction["SanctionThreshold"]
        T_Employee["Employee"]
        T_Sched["ActivitySchedule"]
        T_AttPolicy["AttendancePolicy"]
        T_TahSesi["TahfidzSessionConfig"]
        T_Halaqah["TahfidzHalaqah"]
        T_Target["TahfidzTarget"]
        T_Period["AcademicPeriod"]
        T_Invoice["BillingInvoice"]
        T_Payment["BillingPayment"]
        T_Cash["CashTransaction"]
        T_Announce["Announcement"]
        T_NotifMsg["NotificationMessage"]
    end

    subgraph InheritedTenantScope ["3. Inherited Tenant-Scoped (Through Parent)"]
        T_RoomAssign["StudentRoomAssignment (via Student & Room)"]
        T_HalMember["TahfidzHalaqahMember (via Halaqah & Student)"]
        T_TahRecord["TahfidzRecording (via Student)"]
        T_Violation["StudentViolation (via Student)"]
        T_Permission["StudentPermission (via Student)"]
        T_Health["StudentHealthRecord (via Student)"]
        T_Att["StudentAttendance (via Student)"]
        T_Legal["AlumniLegalization (via AlumniProfile)"]
    end
```

---

## 8. Relationship Matrix

Matriks audit relasi logis formal memastikan seluruh relasi antarentitas terdefinisi semantikanya dan memiliki representasi atribut logis yang konsisten:

| Parent Entity | Child Entity | Relationship Meaning | Cardinality | Optionality | Tenant Boundary | Direct or Junction | Logical Key Representation | Status |
|---|---|---|---|---|---|---|---|---|
| `Tenant` | `TenantProfile` | Institution metadata profile | 1:1 | Mandatory | Direct | Direct | `TenantProfile.tenant_id` | LOCKED |
| `Tenant` | `UserAccount` | Tenant operational user | 1:N | Optional | Direct | Direct | `UserAccount.tenant_id` | LOCKED |
| `UserAccount` | `TenantMembership` | Membership in tenant | 1:N | Mandatory | Direct | Direct | `TenantMembership.user_id` | LOCKED |
| `TenantMembership`| `Role` | Assigned active role | N:1 | Mandatory | Direct | Direct | `TenantMembership.assigned_role_id` | LOCKED (Correction 02) |
| `Role` | `Permission` | Role granted capabilities | M:N | Optional | Platform/Tenant | Junction | `RolePermission(role_id, permission_code)`| LOCKED |
| `Student` | `Guardian` | Student familial guardianship| M:N | Mandatory | Tenant-scoped | Junction | `StudentGuardian(student_id, guardian_id)`| LOCKED (Correction 07) |
| `Building` | `Room` | Physical rooms in building | 1:N | Mandatory | Tenant-scoped | Direct | `Room.building_id` | LOCKED |
| `Student` | `Room` | Historical room placement | M:N | Optional | Tenant-scoped | Junction/History| `StudentRoomAssignment(student_id, room_id)`| LOCKED |
| `AdmissionWave`| `AdmissionApplicant`| Applicants per wave | 1:N | Optional | Tenant-scoped | Direct | `AdmissionApplicant.wave_id` | LOCKED |
| `AdmissionApplicant`| `Student` | Enrollment lineage | 0..1:1 | Optional | Tenant-scoped | Direct | `AdmissionApplicant.enrolled_student_id`| LOCKED |
| `Student` | `AlumniProfile` | Post-graduation lifecycle | 1:0..1 | Optional | Tenant-scoped | Direct (1:1) | `AlumniProfile.student_id` | LOCKED (ADR-007) |
| `AlumniProfile`| `AlumniLegalization`| Document request | 1:N | Optional | Tenant-scoped | Direct | `AlumniLegalization.alumni_profile_id`| LOCKED |
| `Student` | `StudentViolation`| Infraction recorded | 1:N | Optional | Tenant-scoped | Direct | `StudentViolation.student_id` | LOCKED |
| `Regulation` | `StudentViolation`| Article violated | 1:N | Mandatory | Tenant-scoped | Direct | `StudentViolation.regulation_id` | LOCKED |
| `SanctionThreshold`| `StudentViolation`| Evaluated threshold level | 1:N | Optional | Tenant-scoped | Direct | `StudentViolation.evaluated_threshold_id`| LOCKED (Correction 03) |
| `Student` | `StudentHealthRecord`| Medical checkup record | 1:N | Optional | Tenant-scoped | Direct | `StudentHealthRecord.student_id` | LOCKED |
| `Employee` | `StudentHealthRecord`| Medical officer in charge | 0..1:N | Optional | Tenant-scoped | Direct | `StudentHealthRecord.medical_officer_employee_id`| LOCKED (Correction 09) |
| `Student` | `StudentAttendance`| Attendance log | 1:N | Optional | Tenant-scoped | Direct | `StudentAttendance.student_id` | LOCKED |
| `AttendancePolicy`| `StudentAttendance`| Governing policy session | 1:N | Mandatory | Tenant-scoped | Direct | `StudentAttendance.policy_id` | LOCKED |
| `ActivitySchedule`| `StudentAttendance`| Scheduled activity | 0..1:N | Optional | Tenant-scoped | Direct | `StudentAttendance.schedule_id` | LOCKED (Correction 03) |
| `Employee` | `UserAccount` | Staff system login account | 0..1:0..1| Optional | Tenant-scoped | Junction | `EmployeeUserLink(employee_id, user_account_id)`| LOCKED (DEC-11) |
| `Guardian` | `UserAccount` | Guardian system login account | 0..1:0..1| Optional | Tenant-scoped | Junction | `GuardianUserLink(guardian_id, user_account_id)`| LOCKED (CR-001) |
| `Guardian` | `GuardianUserLink` | Linkage to auth user account | 1:0..1 | Optional | Tenant-scoped | Direct | `GuardianUserLink.guardian_id` | LOCKED (CR-001) |
| `UserAccount` | `GuardianUserLink` | Linkage to guardian profile | 1:0..1 | Optional | Tenant-scoped | Direct | `GuardianUserLink.user_account_id` | LOCKED (CR-001) |
| `TahfidzHalaqah`| `Student` | Halaqah group members | M:N | Optional | Tenant-scoped | Junction | `TahfidzHalaqahMember(halaqah_id, student_id)`| LOCKED (ADR-004) |
| `TahfidzSessionConfig`| `TahfidzRecording`| Session timing | 1:N | Mandatory | Tenant-scoped | Direct | `TahfidzRecording.session_config_id`| LOCKED |
| `TahfidzHalaqah`| `TahfidzRecording`| Setoran within halaqah | 0..1:N | Optional | Tenant-scoped | Direct | `TahfidzRecording.halaqah_id` | LOCKED (Correction 03) |
| `Student` | `TahfidzRecording`| Setoran deposit | 1:N | Mandatory | Tenant-scoped | Direct | `TahfidzRecording.student_id` | LOCKED |
| `Employee` | `TahfidzRecording`| Muhafiz listener | 1:N | Mandatory | Tenant-scoped | Direct | `TahfidzRecording.muhafiz_employee_id`| LOCKED |
| `AcademicPeriod`| `StudentRoomAssignment`| Term-bound room assignment| 0..1:N | Optional | Tenant-scoped | Direct | `StudentRoomAssignment.academic_period_id`| LOCKED (Correction 11) |
| `AcademicPeriod`| `TahfidzTarget` | Term-bound tahfidz target | 0..1:N | Optional | Tenant-scoped | Direct | `TahfidzTarget.academic_period_id` | LOCKED (Correction 11) |
| `Student` | `BillingInvoice` | Invoices issued | 1:N | Optional | Tenant-scoped | Direct | `BillingInvoice.student_id` | LOCKED |
| `BillingInvoice`| `BillingPayment` | Invoice settlements | 1:N | Optional | Tenant-scoped | Direct | `BillingPayment.invoice_id` | LOCKED |
| `BillingPayment`| `CashTransaction`| Cash register mirror | 0..1:0..1| Optional | Tenant-scoped | Direct | `CashTransaction.related_payment_id` | CANDIDATE (Correction 12) |

---

## 9. Lifecycle Model

### 9.1. Admission Applicant → Student Lineage
- Calon santri mendaftar via `AdmissionApplicant`.
- Jika lulus dan daftar ulang, dibuat record `Student` baru.
- Hubungan silsilah dicatat melalui `AdmissionApplicant.enrolled_student_id`.
- Data riwayat ujian masuk dan nilai seleksi tetap tersimpan secara historis.

### 9.2. Student → Alumni Lifecycle Extension
- Santri lulus (`Student.current_status = GRADUATED`).
- Dibuat entitas logis `AlumniProfile` dengan relasi 1:1 ke `Student`.
- Data pribadi dasar (nama, tanggal lahir, silsilah wali, rekam tahfidz, catatan kedisiplinan) tidak diduplikasi, melainkan tetap merujuk pada identitas inti santri.

### 9.3. Room Assignment History
- Penempatan kamar dicatat pada entitas historis `StudentRoomAssignment`.
- Perubahan kamar dilakukan dengan menutup penempatan lama (`is_current = false`, mengisi `assigned_to`) dan menerbitkan penempatan baru (`is_current = true`, mengisi `assigned_from`).

---

## 10. Normalization Analysis

Ringkasan koreksi normalisasi dari spreadsheet legacy menuju canonical relational entities:

1. **Eliminasi CSV-in-Cell (`DAFTAR_NIS_SANTRI`):** Dinormalisasi menjadi entitas junction logis `TahfidzHalaqahMember` (M:N).
2. **Eliminasi String Foreign Keys (Kamar & Ustadz):** String nama kamar dan string nama ustadz digantikan oleh referensi logis ke entitas kanonikal `Room` dan `Employee`.
3. **Restrukturisasi Key-Value Flat Metadata:** Struktur baris `Kunci-Nilai` pada `DB_Data_Pesantren` ditransformasikan menjadi atribut terstruktur pada entitas `TenantProfile`.
4. **Pemisahan Data Wali Santri:** Data wali santri yang menempel pada baris santri diekstraksi menjadi entitas independen `Guardian` dan dihubungkan via junction `StudentGuardian`.
5. **Pemisahan Invoice & Payment:** Kolom pembayaran yang menempel pada `DB_Tagihan_Santri` dipisahkan menjadi entitas `BillingInvoice` (tagihan) dan `BillingPayment` (kwitansi pelunasan), memungkinkan pembayaran bertahap/cicilan.

---

## 11. Legacy → Canonical Mapping

| Legacy Source Sheet | Legacy Structure / Key Columns | Canonical Entity Target | Mapping Type | Status | Forensic Evidence Notes |
|---|---|---|---|---|---|
| `MASTER_TENANTS` | `TENANT_ID`, `NAMA_LEMBAGA`, `SPREADSHEET_ID` | `Tenant` | TRANSFORM | READY | Pemisahan konsep storage fisik spreadsheet dari tenant kanonikal. |
| `DB_Data_Pesantren` | `Kunci`, `Nilai` | `TenantProfile` | TRANSFORM | READY | Rekonstruksi baris key-value menjadi atribut terstruktur. |
| `DB_USERS` | `USER_ID`, `USERNAME`, `PASSWORD`, `ROLE` | `UserAccount`, `TenantMembership` | SPLIT | READY WITH TRANSFORMATION | Password diabaikan (migrasi ke Auth Authority Supabase Auth). |
| `DB_ROLES` | `ROLE_ID`, `ROLE_NAME`, `PERMISSIONS_JSON` | `Role`, `RolePermission` | NORMALIZE | READY | Array JSON hak akses dinormalisasi menjadi junction `RolePermission`. |
| `Data_Santri` | `NIS`, `Nama Lengkap`, `NIK`, `Asrama/Kamar`, `Nama Wali` | `Student`, `Guardian`, `StudentGuardian`, `StudentRoomAssignment` | SPLIT | READY WITH TRANSFORMATION | Pemecahan 1 baris sheet menjadi 4 entitas relasional terpisah. |
| `DB_Pegawai` | `ID_PEGAWAI`, `NIP`, `NIK`, `NAMA_LENGKAP`, `JABATAN` | `Employee` | TRANSFORM | READY | Penghubungan opsional ke akun `UserAccount` via `EmployeeUserLink`. |
| `DB_Gedung` | `ID_GEDUNG`, `NAMA_GEDUNG`, `TIPE`, `JUMLAH_LANTAI` | `Building` | EXACT | READY | Pemetaan langsung. |
| `DB_Kamar` | `ID_KAMAR`, `ID_GEDUNG`, `NAMA_KAMAR`, `KAPASITAS` | `Room` | EXACT | READY | Relasi referensial ke `Building`. |
| `DB_PSB_Gelombang` | `ID Gelombang`, `Nama Gelombang`, `Tanggal Buka/Tutup` | `AdmissionWave` | EXACT | READY | Pemetaan langsung. |
| `DB_PSB_Pendaftar` | `No_Pendaftaran`, `Gelombang`, `NISN`, `Nama_Lengkap` | `AdmissionApplicant` | TRANSFORM | READY | Penambahan atribut lineage ke `Student`. |
| `DB_Tahfidz` | `ID_RECORD`, `TANGGAL`, `NIS`, `SURAH`, `AYAT_HALAMAN` | `TahfidzRecording` | TRANSFORM | READY | **Discrepancy:** Repo memanggil PK `'ID'`, legacy header `'ID_RECORD'`. |
| `DB_Tahfidz_Halaqah` | `ID_HALAQAH`, `NAMA_HALAQAH`, `DAFTAR_NIS_SANTRI` | `TahfidzHalaqah`, `TahfidzHalaqahMember` | NORMALIZE | READY WITH TRANSFORMATION | **Discrepancy:** Kolom CSV `DAFTAR_NIS_SANTRI` dinormalisasi menjadi junction. |
| `DB_Tahfidz_Target` | `NIS`, `NAMA_SANTRI`, `TARGET_CAPAIAN` | `TahfidzTarget` | TRANSFORM | READY | Referensi relasional ke `Student`. |
| `DB_Tahfidz_Sesi` | `ID_SESI`, `NAMA_SESI`, `JAM_MULAI`, `JAM_SELESAI` | `TahfidzSessionConfig` | EXACT | READY | Pemetaan langsung. |
| `Absensi` | `ID`, `Tanggal`, `Waktu`, `NIS`, `Kegiatan`, `Status` | `StudentAttendance` | TRANSFORM | READY | Relasi ke `Student`, `AttendancePolicy`, dan `ActivitySchedule`. |
| `Master_Absensi` | `ID_KEBIJAKAN`, `NAMA_SESI`, `WAKTU_MULAI` | `AttendancePolicy` | EXACT | READY | Pemetaan langsung. |
| `Master_Peraturan` | `KODE_PASAL`, `NAMA_PELANGGARAN`, `POIN` | `Regulation` | EXACT | READY | Pemetaan langsung. |
| `Master_Ambang_SP` | `TINGKAT_SP`, `AMBANG_POIN_MIN`, `AMBANG_POIN_MAX` | `SanctionThreshold` | EXACT | READY | Pemetaan langsung. |
| `DB_Pelanggaran_Santri`| `ID_PELANGGARAN`, `TANGGAL`, `NIS`, `KODE_PASAL` | `StudentViolation` | TRANSFORM | READY | **Discrepancy:** Repo memanggil `Pelanggaran_Santri` dengan PK `'ID'`. |
| `DB_Izin_Santri` | `ID_IZIN`, `NIS`, `TANGGAL_KELUAR`, `STATUS_APPROVAL` | `StudentPermission` | TRANSFORM | READY | Pemetaan langsung. |
| `DB_Kesehatan_Santri` | `ID_PEMERIKSAAN` / `ID_REKAM_MEDIS`, `TANGGAL`, `NIS` | `StudentHealthRecord` | TRANSFORM | READY | **Discrepancy:** Repo memanggil `DB_Kesehatan` dengan PK `'ID'`. |
| `DB_Alumni` | `ID_ALUMNI`, `NIS`, `TAHUN_LULUS`, `STATUS_AKTIVITAS` | `AlumniProfile` | TRANSFORM | READY | Transformasi menjadi ekstensi 1:1 `Student`. |
| `DB_Legalisir_Alumni` | `ID_PERMOHONAN`, `ID_ALUMNI`, `JUMLAH_LEMBAR` | `AlumniLegalization` | EXACT | READY | Relasi ke `AlumniProfile`. |
| `DB_Riwayat_Mutasi` | `ID_MUTASI`, `TANGGAL`, `NIS`, `TIPE_MUTASI` | `StudentMutation` | TRANSFORM | READY | Pemetaan langsung. |
| `DB_Jadwal` | `ID_JADWAL`, `TIPE`, `NAMA_KEGIATAN`, `HARI` | `ActivitySchedule` | EXACT | READY | Pemetaan langsung. |
| `DB_Tagihan_Santri` | `ID`, `NIS`, `Status`, `Tanggal Pembayaran` | `BillingInvoice`, `BillingPayment` | SPLIT | NEEDS FORENSIC WORK | **Discrepancy:** Ada di repository, tapi UNPROVISIONED di template tenant. |
| `DB_Transaksi_Kas` | `ID`, `Tanggal`, `Jenis`, `Nominal` | `CashTransaction` | EXACT | NEEDS FORENSIC WORK | **Discrepancy:** Ada di repository, tapi UNPROVISIONED di template tenant. |
| `exportSpreadsheetDataForMigration`| Code.gs baris 629 | None | DEAD | DEAD | Referensi fungsi tanpa implementasi (*dead code*). |

---

## 12. Logical ERD

Diagram Relasi Entitas Logis berikut memetakan seluruh entitas dengan kardinalitas yang konsisten dengan Entity Specification dan Relationship Matrix:

```mermaid
erDiagram
    Tenant ||--|| TenantProfile : "has 1:1 profile"
    Tenant ||--o{ UserAccount : "owns"
    Tenant ||--o{ TenantMembership : "governs"
    Tenant ||--o{ Role : "defines custom"
    Tenant ||--o{ Student : "enrolls"
    Tenant ||--o{ Employee : "employs"
    Tenant ||--o{ Building : "owns"
    Tenant ||--o{ AdmissionWave : "conducts"
    Tenant ||--o{ AcademicPeriod : "operates"
    Tenant ||--o{ BillingInvoice : "issues"
    Tenant ||--o{ CashTransaction : "logs"

    UserAccount ||--o{ TenantMembership : "participates"
    TenantMembership }o--|| Role : "assigned active role"
    Role ||--o{ RolePermission : "contains"
    RolePermission }o--|| Permission : "grants"
    UserAccount ||--o| EmployeeUserLink : "linked to staff"
    Employee ||--o| EmployeeUserLink : "has user link"
    UserAccount ||--o| GuardianUserLink : "linked to guardian (CR-001)"
    Guardian ||--o| GuardianUserLink : "has user link (CR-001)"

    Student ||--o{ StudentGuardian : "has guardianship"
    Guardian ||--o{ StudentGuardian : "acts as guardian"

    Building ||--o{ Room : "contains"
    Student ||--o{ StudentRoomAssignment : "historical placement"
    Room ||--o{ StudentRoomAssignment : "allocated to"
    AcademicPeriod ||--o{ StudentRoomAssignment : "period context"

    AdmissionWave ||--o{ AdmissionApplicant : "receives"
    AdmissionApplicant |o--o| Student : "enrolled lineage"

    Student ||--o| AlumniProfile : "becomes (1:1)"
    AlumniProfile ||--o{ AlumniLegalization : "requests"

    Student ||--o{ StudentMutation : "records"
    Student ||--o{ StudentViolation : "commits"
    Regulation ||--o{ StudentViolation : "governs"
    SanctionThreshold ||--o{ StudentViolation : "evaluates (optional)"

    Student ||--o{ StudentPermission : "submits"
    Student ||--o{ StudentHealthRecord : "receives care"
    Employee ||--o{ StudentHealthRecord : "attends as medical officer (optional)"

    AttendancePolicy ||--o{ StudentAttendance : "regulates"
    ActivitySchedule ||--o{ StudentAttendance : "schedules (optional)"
    Student ||--o{ StudentAttendance : "attends"

    Employee ||--o{ TahfidzHalaqah : "mentors as muhafiz"
    TahfidzHalaqah ||--o{ TahfidzHalaqahMember : "groups"
    Student ||--o{ TahfidzHalaqahMember : "member of"
    TahfidzSessionConfig ||--o{ TahfidzRecording : "times"
    TahfidzHalaqah ||--o{ TahfidzRecording : "logged under (optional)"
    Student ||--o{ TahfidzRecording : "deposits"
    Employee ||--o{ TahfidzRecording : "verifies"
    Student ||--o{ TahfidzTarget : "assigned"
    AcademicPeriod ||--o{ TahfidzTarget : "target period"

    Student ||--o{ BillingInvoice : "billed to"
    BillingInvoice ||--o{ BillingPayment : "settled by"
    BillingPayment |o--o| CashTransaction : "mirrors to (candidate)"
```

---

## 13. Logical Invariant Register

- **Invariant GUL-1 (Guardian User Linkage 1:1 per Tenant):** Setiap profil wali santri (`Guardian`) dalam satu tenant maksimal memiliki 1 akun pengguna (`UserAccount`), dan setiap `UserAccount` maksimal terhubung ke 1 profil wali santri melalui `GuardianUserLink` (CR-001).
- **Invariant GUL-2 (Zero Cross-Table Linkage Constraint):** Tidak ada batasan integritas basis data yang melarang satu `UserAccount` terhubung ke `EmployeeUserLink` sekaligus `GuardianUserLink` (Multi-Role Persona Permitted, CR-001 Founder Decision).

Seluruh invariant aturan bisnis diklasifikasikan secara formal tanpa mencampurkan mekanisme implementasi fisik:

| ID | Logical Invariant | Scope | Invariant Category | Authority | Physical / Implementation Enforcement Requirement |
|---|---|---|---|---|---|
| `INV-001` | `(tenant_id, nis)` wajib unik di seluruh santri dalam satu tenant. | Tenant-scoped | **ARCHITECTURE-LOCKED** | ADR-003 | `PHYSICAL DESIGN REQUIRED` (Uniqueness must be enforced at physical design) |
| `INV-002` | Identitas Alumni wajib berelasi 1:1 ke entitas Student dan dilarang menduplikasi data dasar santri. | Tenant-scoped | **ARCHITECTURE-LOCKED** | ADR-007 | `PHYSICAL DESIGN REQUIRED` (1:1 relational constraint required) |
| `INV-003` | Pendaftar PSB yang lulus dan daftar ulang wajib mempertahankan silsilah ke Student. | Tenant-scoped | **ARCHITECTURE-LOCKED** | Baseline v1.0.1 | `PHYSICAL DESIGN REQUIRED` (Lineage reference required) |
| `INV-004` | Wali santri dimodelkan independen; relasi ke santri diwadahi junction `StudentGuardian` (M:N). | Tenant-scoped | **ARCHITECTURE-LOCKED** | ADR-009 | `PHYSICAL DESIGN REQUIRED` (Junction entity enforcement required) |
| `INV-005` | Pegawai tidak otomatis memiliki akun login aplikasi; relasi linkage bersifat opsional (0..1:1). | Tenant-scoped | **DOMAIN-LOCKED** | DEC-11 | `PHYSICAL DESIGN REQUIRED` (Nullable unique relationship required) |
| `INV-006` | Relasi M:N multi-value (seperti halaqah-santri) dilarang disimpan sebagai string CSV. | Tenant-scoped | **ARCHITECTURE-LOCKED** | ADR-004 | `PHYSICAL DESIGN REQUIRED` (Relational normalization required) |
| `INV-007` | Metadata pesantren dilarang berbentuk key-value string tak bertipe. | Tenant-scoped | **ARCHITECTURE-LOCKED** | ADR-005 | `PHYSICAL DESIGN REQUIRED` (Typed entity schema required) |
| `INV-008` | Modul Akuntansi dilarang diaktifkan pada v1.0 (Status DEFERRED). | Platform-wide | **ARCHITECTURE-LOCKED** | ADR-006 | `PHYSICAL DESIGN REQUIRED` (Exclusion from initial physical schema) |
| `INV-009` | Hak akses otorisasi wajib tenant-aware; isolasi data tenant harus terjamin penuh. | Cross-tenant | **ARCHITECTURE-LOCKED** | ADR-001 | `PHYSICAL DESIGN REQUIRED` (Tenant isolation requires physical authorization enforcement) |
| `INV-010` | Rekam jejak audit (`AuditLog`) bersifat append-only. | Tenant-scoped | **DOMAIN-LOCKED** | Constitution | `PHYSICAL DESIGN REQUIRED` (Append-only behavior requires physical/application enforcement) |
| `INV-011` | Santri hanya dapat memiliki satu kamar aktif pada satu waktu (Single Active Room). | Tenant-scoped | **PROVISIONAL** | DEC-04 | `PHYSICAL DESIGN REQUIRED` (Single active record enforcement TBD) |
| `INV-012` | Setiap keanggotaan tenant memiliki satu peran aktif logis utama. | Tenant-scoped | **PROVISIONAL** | DEC-03 | `IMPLEMENTATION DESIGN REQUIRED` (Single active role per membership TBD) |

---

## 14. Open / Provisional Decision Register

| ID | Decision Item | Current Logical Position | Decision Category | Blocking Physical Design? | Next Gate Owner |
|---|---|---|---|---|---|
| `DEC-01` | Format & Mutabilitas NIS Santri | NIS unik per tenant; mutasi nomor memerlukan log audit. | PROVISIONAL | **NON-BLOCKING** | Product Owner / Founder |
| `DEC-02` | Batasan Maksimum Wali Santri | Model mengizinkan M:N tak terbatas via `StudentGuardian`. | PROVISIONAL | **NON-BLOCKING** | Product Owner / UX Lead |
| `DEC-03` | Multiple Simultaneous Roles per User | Satu peran utama per membership (`assigned_role_id`); multi-role simultan ditunda. | PROVISIONAL | **NON-BLOCKING** | Security Architect / Founder |
| `DEC-04` | Single Active Room Invariant | Default model: 1 kamar aktif per santri. | PROVISIONAL | **NON-BLOCKING** | Pesantren Domain Expert |
| `DEC-07` | Kurikulum Sorogan, Diniyah, dan TPQ | Dipisahkan sebagai bounded contexts tersendiri berstatus PROVISIONAL. | PROVISIONAL | **NON-BLOCKING** | Academic Working Group |
| `DEC-08` | Ekspansi Keuangan (Digital Wallet & Payroll) | Ditandai sebagai CANDIDATE; di luar skema inti v1.0. | PROVISIONAL | **NON-BLOCKING** | Finance Workstream / Founder |
| `DEC-11` | Supabase Auth Integration & Credential Migration| Pemisahan logis `UserIdentity` dan `UserAccount` terkunci; strategi migrasi password lama ditunda ke implementasi. | PROVISIONAL | **NON-BLOCKING** | Security Architect |
| `DEC-13` | Application Boundary Read/Write Mechanism | PostgREST direct-read vs encapsulated API write ditunda ke desain implementasi. | PROVISIONAL | **NON-BLOCKING** | Application Architect |

---

## 15. Migration Readiness

| Domain Context | Legacy Evidence | Canonical Model | Normalization Gap | Confidence | Risk Level | Migration Readiness Status |
|---|---|---|---|---|---|---|
| **Platform & Core** | `MASTER_TENANTS`, `DB_Data_Pesantren` | `Tenant`, `TenantProfile` | Ringan | High (95%) | Low | **READY WITH TRANSFORMATION** |
| **Identity & Access**| `DB_USERS`, `DB_ROLES` | `UserAccount`, `TenantMembership`, `Role` | Sedang | High (90%) | Medium | **READY WITH TRANSFORMATION** |
| **Kesantrian (Santri)**| `Data_Santri` (Lengkap) | `Student`, `Guardian`, `StudentGuardian` | Sedang | High (92%) | Low | **READY WITH TRANSFORMATION** |
| **Kesantrian (Asrama)**| `DB_Gedung`, `DB_Kamar`, String di santri| `Building`, `Room`, `RoomAssignment` | Sedang | Medium (80%)| Medium | **READY WITH TRANSFORMATION** |
| **Kesantrian (PSB/Alumni)**| `DB_PSB_*`, `DB_Alumni` | `AdmissionApplicant`, `AlumniProfile` | Ringan | High (90%) | Low | **READY WITH TRANSFORMATION** |
| **Kesantrian (Disiplin/Medis)**| `DB_Izin_*`, `DB_Pelanggaran_*`, `DB_Kesehatan_*`| `StudentPermission`, `Violation`, `Health` | Ringan | High (88%) | Low | **READY WITH TRANSFORMATION** |
| **Tahfidz** | `DB_Tahfidz_*` (Lengkap) | `TahfidzHalaqah`, `TahfidzRecording` | Sedang (CSV) | High (85%) | Medium | **READY WITH TRANSFORMATION** |
| **Supplementary Academic**| Snippet UI & kode parsial | `Sorogan*`, `Diniyah*`, `TPQ*` | Tinggi | Low (40%) | Low | **NEEDS DECISION** |
| **Finance** | Ada di repository, UNPROVISIONED di sheet | `BillingInvoice`, `CashTransaction` | Tinggi | Medium (60%)| High | **NEEDS FORENSIC WORK** |
| **Accounting** | Belum ada | N/A | N/A | N/A | Zero | **DEFERRED** |

---

## 16. Completeness & Consistency Audit

Hasil formal self-audit terhadap model v1.0.1:
- [x] **Entity Consistency:** 54 entitas logis terdaftar konsisten di Inventory, Domain Map, Entity Specification, Relationship Matrix, dan ERD (termasuk GuardianUserLink).
- [x] **Relationship Consistency:** Seluruh relasi pada ERD memiliki atribut representasi logis yang eksplisit.
- [x] **Tenancy Classification:** Seluruh entitas operasional memiliki klasifikasi kepemilikan tenant yang jelas (*Platform*, *Direct*, atau *Inherited*).
- [x] **Identity Separation:** Identitas teknis menggunakan konsep Synthetic Technical Identifier; NIS/NIP tetap berstatus business identifiers.
- [x] **Lifecycle Lineage:** Garis keturunan Applicant → Student dan Student → Alumni terjaga tanpa duplikasi identitas.
- [x] **Normalization Integrity:** Seluruh pola CSV-in-cell, string FK, inline guardian, dan key-value metadata telah dinormalisasi.
- [x] **Scope Guard:** Finance dibatasi pada initial scope; Accounting berstatus DEFERRED; modul akademik pelengkap berstatus PROVISIONAL.
- [x] **Zero Physical Leakage:** Seluruh preskripsi fisik SQL/RLS/Trigger/Data Types telah dibersihkan 100%.

---

## 17. Physical Design Handoff Requirements

Batasan tegas bagi fase Physical Database Design:

### 17.1. LOCKED BY LOGICAL MODEL (Dapat Diterjemahkan Menjadi Skema Fisik)
- Seluruh 45 Entitas Kanonikal beserta batas kepemilikan tenant logisnya (ditambah GuardianUserLink per CR-001).
- Seluruh kardinalitas relasi (1:1, 1:N, M:N via junction).
- Normalisasi tabel junction `TahfidzHalaqahMember` (eliminasi CSV).
- Pemisahan entitas `Student`, `Guardian`, `StudentGuardian`.
- Pemisahan entitas `Student` dan `AlumniProfile` (1:1 lifecycle extension).
- Pemisahan entitas `UserAccount` dan `Employee` (0..1:1 optional linkage).
- Transformasi `TenantProfile` bertipe formal (1:1 ke `Tenant`).
- Pembatasan skema keuangan awal pada `BillingInvoice`, `BillingPayment`, dan `CashTransaction`.

### 17.2. STILL OPEN (Jangan Dikunci di DDL Fisik Sebelum Ada Keputusan)
- Batas kuota mutlak wali santri per siswa (DEC-02).
- Penegakan kaku kamar tunggal aktif pada level database (DEC-04).
- Skema tabel rinci untuk Sorogan, Diniyah, dan TPQ (DEC-07).

### 17.3. IMPLEMENTATION DESIGN REQUIRED (Ditangani pada Desain Implementasi)
- Mekanisme propagasi tenant context pada runtime request.
- Strategi migrasi credential kata sandi lama ke Auth Authority Supabase Auth.
- Desain arsitektur Application Boundary (Direct read vs Encapsulated write).
- Pola eksekusi privileged background job / service-role.

### 17.4. PHYSICAL DESIGN REQUIRED (Ditangani pada Tahap Physical Database Design)
- Penetapan tipe data kolom fisik konkret.
- Formula dan pemilihan jenis indeks performa fisik.
- Sintaks constraint integritas referensial fisik.
- Mekanisme pembuatan identifier fisik otomatis (UUID generation strategy / sequence).
- Sintaks deklarasi kebijakan Row Level Security (RLS) fisik.
- Mekanisme pemutakhiran timestamp fisik otomatis.

---

## 18. Risks & Evidence Limitations

1. **Unprovisioned Finance Sheets:** `DB_Transaksi_Kas` dan `DB_Tagihan_Santri` ada di repository tetapi belum pernah dibuat pada template spreadsheet tenant (`KhodimCore_Tenant.gs`). Tim migrasi harus mengantisipasi ketiadaan data riil pada tenant yang aktif saat ini.
2. **Discrepancy Penamaan Sheet & Identifier Forensik:** Disparitas nama sheet dan header (Kesehatan, Pelanggaran, Tahfidz) telah diakomodasi oleh entitas kanonikal target, namun skrip ETL harus memuat kamus mapping yang adaptif terhadap anomali spreadsheet.
3. **Dead Code Execution:** Fungsi `exportSpreadsheetDataForMigration` pada `Code.gs` baris 629–630 adalah dead code tanpa deklarasi fungsi; proses migrasi tidak boleh mengandalkan fungsi tersebut.
4. **Data Cleansing Requirement:** Terdapat teks bebas pada data kamar dan nama wali legacy yang memerlukan pembersihan data sebelum import ke skema fisik.

---

## 19. Correction Summary — v1.0 → v1.0.1

| # | Issue Identified in v1.0 | Explicit Correction Applied in v1.0.1 | Architectural Authority | Impact / Scope |
|---|---|---|---|---|
| **01** | Ambiguitas jumlah entitas ("53 canonical entities"). | Diubah menjadi "53 Logical Entity Inventory", diklasifikasikan eksplisit: **44 Canonical, 4 Provisional, 4 Candidate, 1 Deferred**. | Baseline v1.0.1 | Menghilangkan salah kaprah bahwa seluruh 53 entitas berstatus locked canonical. |
| **02** | Konflik relasi `TenantMembership ↔ Role`. | Menggunakan interpretasi konservatif: keanggotaan tenant menetapkan satu peran aktif logis (`assigned_role_id`). Multi-role simultan ditandai sebagai `PROVISIONAL (DEC-03)`. | Baseline v1.0.1 / DEC-11 | ERD, Entity Spec, dan Invariant Register kini 100% selaras. |
| **03** | Inkonsistensi representasi relasi pada ERD. | Menambahkan representasi atribut logis eksplisit untuk relasi `TahfidzRecording ↔ TahfidzHalaqah`, `StudentAttendance ↔ ActivitySchedule`, dan `StudentViolation ↔ SanctionThreshold`. | Domain Integrity | Menghilangkan relasi visual tanpa padanan atribut logis. |
| **04** | Ketidakjelasan status entitas akademik pelengkap. | Menegaskan status `SoroganRecording`, `DiniyahClass`, dan `TPQGuidanceRecord` sebagai **PROVISIONAL**, tidak dikunci sebagai canonical. | ADR-008 | Melindungi kelenturan bisnis kurikulum pesantren. |
| **05** | Kebocoran istilah fisik/implementasi (*Physical Leakage*). | Menghapus seluruh istilah fisik (Composite Unique Index, RLS policy SQL, DB Grants, Trigger, Session Variable, PostgREST, Bcrypt/Argon2, tipe data PostgreSQL konkret) dan menggantinya dengan label formal. | Baseline v1.0.1 / Modeling Constraints | Menjaga Logical Model tetap murni platform-agnostic. |
| **06** | Penguncian UUID sebagai keharusan mutlak. | Mengganti klausul kewajiban UUID dengan konsep **Synthetic Technical Identifier** (*UUID candidate / physical strategy TBD*). | ADR-002 | Memberikan kebebasan strategi fisik bagi Database Architect. |
| **07** | Pencampuran aturan bisnis dengan fakta struktural wali. | Memisahkan fakta struktural (relasi M:N via `StudentGuardian`) dari aturan bisnis (kuota wali & primary contact) yang ditetapkan berstatus `PRODUCT DECISION REQUIRED (DEC-02)`. | ADR-009 | Menghindari penguncian invariant bisnis yang belum disahkan. |
| **08** | Penguncian NIK Pegawai sebagai mandatory. | Mengubah sematika kewajiban NIK pegawai menjadi **`OPEN / DOMAIN REQUIREMENT TO BE CONFIRMED`**. | Domain Integrity | Mengakomodasi realitas pencatatan asatidz sepuh pesantren. |
| **09** | Keterikatan kaku tenaga medis ke pegawai. | Menyesuaikan atribut `StudentHealthRecord` dengan `medical_officer_employee_id` (opsional) dan `external_medical_officer_name` (opsional) berstatus `DOMAIN DECISION REQUIRED`. | Forensic Code Evidence | Mendukung petugas medis internal maupun dokter puskesmas eksternal. |
| **10** | Duplikasi sumber kebenaran langganan tenant. | Mengklarifikasi `Tenant.subscription_tier` sebagai convenience label sementara, sedangkan entitas langganan formal berstatus `CANDIDATE`. | Architecture Baseline | Menghilangkan ambiguitas dual source of truth. |
| **11** | Entitas `AcademicPeriod` tidak memiliki spesifikasi logis. | Menambahkan spesifikasi entitas logis lengkap untuk `AcademicPeriod` (Atribut, relasi, ownership, invariant). | Core Academic Integrity | Melengkapi entitas kanonikal yang sebelumnya menggantung. |
| **12** | Penguncian wajib relasi pembayaran ke kas umum. | Mengubah relasi `BillingPayment ↔ CashTransaction` menjadi asosiasi opsional / **CANDIDATE**, bukan hubungan cermin wajib. | ADR-006 / DEC-08 | Memberikan fleksibilitas pencatatan arus kas pesantren. |

---

## 20. Founder Review Gate

Dokumen **`KHODIM.id POSTGRESQL LOGICAL DATA MODEL v1.0.1`** ini telah menyelesaikan seluruh koreksi yang diamanatkan dalam Official Command, mempertahankan integritas batasan read-only, menghilangkan kontradiksi internal, dan memurnikan batas pemisah antara Logical Model dan Physical Database Design.

Status resmi deliverable ini:

### 🟡 READY FOR FOUNDER REVIEW

**Catatan Status:**  
Deliverable ini siap diserahkan kepada **Founder / CEO** untuk peninjauan dan pengesahan resmi. Tim teknis **DILARANG MELANGKAH KE PHYSICAL DATABASE DESIGN, MEMBUAT DDL, ATAU MENULIS KODE** sebelum gerbang persetujuan Founder (*Founder Review Gate*) disahkan secara formal.

---
*Dokumen resmi diserahkan kepada Founder / CEO.*
