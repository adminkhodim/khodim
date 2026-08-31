# KHODIM.ID - PHASE 2 IMPLEMENTATION PLAN
## Fondasi Infrastruktur Multi-Tenant Backend & Pilot Migration Modul Santri

> **Document Version**: 1.3.0 (Operational Boundaries Hardened)  
> **Status**: PENDING FINAL USER APPROVAL (Do Not Execute Before Review)  
> **Target Scope**: Pure Backend Infrastructure + Pilot Migration (Modul Santri Backend Only) + Backend Test Harness Validation  
> **Deployment Classification**: Backend Infrastructure Release (NOT User-Facing Production Release)  
> **Execution Strategy**: Non-destructive, Zero Disruption to Other Modules, Zero UI/Frontend Modifications  
> **Date**: 31 Agustus 2026

---

## 1. TUJUAN & BATASAN RUANG LINGKUP (PHASE 2 SCOPE)

Fase 2 **TIDAK melakukan refactoring total** pada 121 fungsi backend dan **TIDAK mengubah UI/frontend (`index.html`)**. 

### 1.1. Batasan Deployment Fase 2 (Deployment Boundary)
- **Fase 2 BUKAN User-Facing Production Release**: Fase 2 bertujuan memvalidasi keandalan fondasi backend dan repository pattern.
- **Validasi via Backend Test Harness**: Karena `index.html` tidak disentuh di Fase 2, pengujian Modul Santri dilakukan secara eksklusif menggunakan **Backend Test Harness / Controlled Test Client** yang mengirimkan `KHODIM Signed Session Token` valid.
- **Integrasi Frontend Tetap di Fase 4**: Integrasi `sessionStorage` dan session token pada UI `index.html` dilakukan pada **Fase 4**.
- **Dilarang Keras**: Membuat unauthenticated compatibility fallback hanya demi mengakomodasi frontend lama yang belum mengirim token pada Fase 2.

### 1.2. Apa yang AKAN Dikerjakan di Fase 2:
1. **Pembangunan Infrastruktur Backend Inti**:
   - Skema & Service Katalog Tenant (`MASTER_TENANTS`).
   - Token & Sesi Bertanda Tangan Kriptografis (`SessionTokenService` HMAC-SHA256 Message Authentication Code / MAC).
   - `TenantResolver` & `TenantContext` (Zero-trust, verifikasi status tenant, fail-closed).
   - `AuthFreshnessGuard` (Read-only authorization lookup ke `DB_USERS` tenant untuk verifikasi status aktif user).
   - `TenantDatabaseAdapter` (`GoogleSpreadsheetAdapter` dengan dynamic `openById` dan request memoization).
   - `BaseRepository` & Pola Repository Terstandar.
   - Concurrency Locking (`LockService`) & Scoped Cache (`CacheService`).
   - Structured Audit & Error Logger.
   - **Interface / Contract Onboarding Tenant** (`ITenantProvisioner` - *hanya deklarasi interface/contract untuk fase mendatang*).
2. **Pilot Migration (Modul Santri Backend Saja)**:
   - Membuat `SantriRepository`.
   - Mengalihkan 5 fungsi santri: `getSantriList`, `addSantri`, `updateSantri`, `deleteSantri`, dan `importSantriBulk` agar mengeksekusi I/O via `SantriRepository`.
   - Menerapkan *Batch Validation + Batch Write + Failure Handling Strategy* pada `importSantriBulk`.
3. **Backend Security & Unit Testing via Test Harness**:
   - Pengujian isolasi data antar dua tenant uji coba.
   - Pengujian penolakan request tanpa token / token MAC rusak / tenant non-aktif / user disabled.

### 1.3. Apa yang TIDAK Boleh Disentuh di Fase 2 (Strict Out-of-Scope):
- ❌ **Dilarang** mengubah file `legacy/index.html` atau memodifikasi antarmuka UI.
- ❌ **Dilarang** mengubah business logic pada 10 modul lainnya (*Tahfidz, Pegawai, Absensi, Perizinan, Sarpras, Akademik, Alumni, PSB, Keuangan, Pengaturan*).
- ❌ **Dilarang** mengimplementasikan full auto-cloning spreadsheet provisioning di Fase 2 (cukup siapkan interface kontrak).
- ❌ **Dilarang** membuat fallback otomatis yang membiarkan request tanpa token mengakses database default.

---

## 2. DETAIL KOMPONEN & STRICT 7-STAGE PIPELINE

```
legacy/
├── Code.gs                          (Entrypoint: doPost, doGet, google.script.run dispatcher)
└── src_core/ (Modular Backend Foundation)
    ├── config/
    │   └── MasterTenantsConfig.js   (Skema & Service Registry MASTER_TENANTS)
    ├── contracts/
    │   └── ITenantProvisioner.js    (Interface/Kontrak Provisioning untuk Fase Mendatang)
    ├── security/
    │   ├── SessionTokenService.js   (HMAC-SHA256 MAC Signer & Validator)
    │   ├── AuthFreshnessGuard.js    (Read-Only Server-side Authorization State Lookup)
    │   └── RBACGuard.js             (Role-based permission checker)
    ├── resolver/
    │   ├── TenantContext.js         (Immutable Execution Context per request)
    │   └── TenantResolver.js        (Zero-Trust Tenant Extractor from Token)
    ├── adapter/
    │   ├── ITenantDatabaseAdapter.js (Database Interface)
    │   └── GoogleSpreadsheetAdapter.js (Spreadsheet Driver dengan connection memoization)
    ├── lock_cache/
    │   ├── ConcurrencyLockService.js (LockService wrapper dengan timeout & release guard)
    │   └── TenantScopedCache.js     (CacheService wrapper dengan tenant namespace)
    ├── logging/
    │   └── StructuredLogger.js      (Audit trail & security anomaly logging)
    └── repositories/
        ├── BaseRepository.js        (Generic CRUD & Entity Mapper)
        └── SantriRepository.js      (Pilot Repository untuk Modul Santri Backend)
```

---

### Urutan Eksekusi Pipeline (Strict 7-Stage Pipeline):
1. **Auth / MAC Guard**: Verifikasi token structure dan HMAC-SHA256 Message Authentication Code (`SessionTokenService.validateMAC`).
2. **Tenant Resolver**: Verifikasi bahwa `tenantId` terdaftar dan berstatus `ACTIVE` di `MASTER_TENANTS`.
3. **TenantContext**: Instansiasi immutable `TenantContext` (`tenantId`, `spreadsheetId`, `userId`, `claimedRole`).
4. **AuthFreshnessGuard**: Menjalankan *read-only authorization lookup* ke `DB_USERS` tenant untuk memastikan user berstatus `ACTIVE` dan hak aksesnya valid.
   - *Boundary*: Jalur ini murni *read-only authorization lookup* dan **terpisah total** dari business repository.
5. **RBAC Guard**: Validasi apakah role/permissions yang telah diverifikasi berhak menjalankan action target.
6. **Business Repository / Service**: Eksekusi logika domain pada `SantriRepository`.
7. **Tenant Database Adapter**: Eksekusi physical I/O ke spreadsheet tenant terisolasi via `SpreadsheetApp.openById(spreadsheetId)`.

---

## 3. RENCANA KERJA TAHAP DEMI TAHAP (STEP-BY-STEP WORK PLAN)

```mermaid
gantt
    title Tahapan Pengerjaan Fase 2
    dateFormat  YYYY-MM-DD
    section Langkah 1: Security & Registry
    Skema MASTER_TENANTS & SessionTokenService (MAC)   :done, step1, 2026-08-31, 1d
    section Langkah 2: Resolver & Freshness
    TenantResolver, Context, & AuthFreshnessGuard      :active, step2, after step1, 1d
    section Langkah 3: Adapter & Concurrency
    DatabaseAdapter, LockService Wrapper, ScopedCache  :step3, after step2, 1d
    section Langkah 4: Repositories
    BaseRepository & SantriRepository (Backend)        :step4, after step3, 1d
    section Langkah 5: Pilot Migration Modul Santri
    Refactor 5 Fungsi Santri di Code.gs               :step5, after step4, 1d
    section Langkah 6: Verifikasi via Test Harness
    Backend Security & Data Isolation Tests            :step6, after step5, 1d
```

### Milestone 1: Core Foundation Setup
- [ ] Buat modul `SessionTokenService` (HMAC-SHA256 Message Authentication Code / MAC).
- [ ] Buat skema `MASTER_TENANTS` dan modul `MasterTenantsConfig`.
- [ ] Buat `TenantResolver` dan `TenantContext` dengan zero-trust session extraction.
- [ ] Buat `AuthFreshnessGuard` (Read-only authorization lookup terisolasi ke `DB_USERS`).
- [ ] Buat `GoogleSpreadsheetAdapter` dengan abstraksi CRUD dan connection memoization.
- [ ] Buat `ConcurrencyLockService` dan `TenantScopedCache`.
- [ ] Siapkan file kontrak `ITenantProvisioner.js`.

### Milestone 2: Pilot Migration Modul Santri (Backend Only)
- [ ] Buat class `SantriRepository` yang mewarisi `BaseRepository`.
- [ ] Refactor 5 fungsi backend santri di `Code.gs`:
  - `getSantriList` ➔ Menggunakan `SantriRepository.findAll(context)`
  - `addSantri` ➔ Menggunakan `SantriRepository.create(context, santriData)`
  - `updateSantri` ➔ Menggunakan `SantriRepository.update(context, nis, santriData)`
  - `deleteSantri` ➔ Menggunakan `SantriRepository.delete(context, nis)`
  - `importSantriBulk` ➔ Menggunakan `SantriRepository.importBulk(context, santriList)`
- [ ] Mempertahankan stabilitas 10 modul lainnya tanpa perubahan.

---

## 4. VERIFIKASI VIA BACKEND TEST HARNESS (TEST PLAN)

| No | Skenario Pengujian | Input / Kondisi | Ekspektasi Hasil | Status Target |
|---|---|---|---|:---:|
| 1 | **Unauthenticated Request** | Request tanpa session token | Ditolak seketika dengan pesan `401 UNAUTHORIZED`. Tidak ada spreadsheet yang dibuka. | WAJIB LOLOS |
| 2 | **Forged / Tampered Token MAC** | Token diubah payload-nya secara manual | Verifikasi HMAC MAC gagal, request ditolak dengan pesan `401 INVALID_TOKEN_MAC`. | WAJIB LOLOS |
| 3 | **Tenant Spoofing Attempt** | Token milik *Tenant A*, tetapi payload request mengirim `tenantId="Tenant B"` | Server **mengabaikan** payload dan hanya membuka database *Tenant A*. Tidak ada kebocoran data ke Tenant B. | WAJIB LOLOS |
| 4 | **Suspended Tenant Request** | Token dari tenant berstatus `SUSPENDED` di `MASTER_TENANTS` | Ditolak dengan pesan `403 TENANT_SUSPENDED`. | WAJIB LOLOS |
| 5 | **Disabled User Account** | Token valid tetapi status user di-nonaktifkan di `DB_USERS` | Ditolak oleh `AuthFreshnessGuard` dengan pesan `403 ACCOUNT_DISABLED`. | WAJIB LOLOS |
| 6 | **Data Isolation Modul Santri** | Tambah santri baru di *Tenant A* | Data santri baru **hanya** muncul saat di-query oleh user *Tenant A*. User *Tenant B* melihat daftar santri miliknya sendiri tanpa perubahan. | WAJIB LOLOS |

---

## 5. STRATEGI & SEMANTIK ROLLBACK

1. **Definisi Semantik Rollback**:
   - `FEATURE_PILOT_SANTRI_REPO_ENABLED=false` **hanya** mengubah jalur routing implementasi santri (kembali ke fungsi legacy santri di backend).
2. **Security Invariant Mutlak**:
   - Rollback **TIDAK BOLEH**:
     - Membypass autentikasi.
     - Membypass `TenantResolver`.
     - Membuka default database.
     - Menggunakan `SpreadsheetApp.getActiveSpreadsheet()` sebagai fallback tanpa token.
   - Prinsip: **`NO TOKEN → NO DATABASE ACCESS`** (Berlaku 100% pada mode normal maupun rollback).
   - *Rollback Implementation ≠ Rollback Security*.
3. **Backup File**:
   - File cadangan `legacy/Code.gs.v1.bak` diamankan secara otomatis di git repository.

---

## 6. FINAL ARCHITECTURE GATE

| Checkpoint | Status | Deskripsi |
|---|:---:|---|
| **1. Auth Freshness Execution Order** | ✅ VALID | Strict 7-Stage Pipeline dengan Read-Only Authorization lookup terisolasi (`AuthFreshnessGuard`). |
| **2. Phase 2 Deployment Boundary** | ✅ VALID | Backend infrastructure + test harness validation. UI `index.html` tidak disentuh. No unauthenticated fallback. |
| **3. Rollback Semantics** | ✅ VALID | Rollback routing ≠ rollback security. Invariant **`NO TOKEN → NO DATABASE ACCESS`** mutlak ditegakkan. |
| **4. Cryptography Terminology** | ✅ VALID | Formalisasi nama: **Message Authentication Code (MAC)** via HMAC-SHA256 simetris. |

---

> 🛑 **STATUS CHECKPOINT**:  
> Dokumen ini siap ditinjau. **Tidak ada coding implementasi yang dijalankan sampai Bapak/Ibu memberikan instruksi persetujuan final (FINAL APPROVAL)**.
