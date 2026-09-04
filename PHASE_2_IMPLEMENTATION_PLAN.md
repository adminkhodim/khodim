# KHODIM.ID - PHASE 2 IMPLEMENTATION PLAN
## Fondasi Infrastruktur Multi-Tenant Backend & Pilot Migration Modul Santri

> **Document Version**: 1.3.1 (Phase 2 Execution & Validation Completed)  
> **Status**: COMPLETED & VALIDATED (All Unit Tests & Syntax Validated)  
> **Target Scope**: Pure Backend Infrastructure + Pilot Migration (Modul Santri Backend Only) + Backend Test Harness Validation  
> **Deployment Classification**: Backend Infrastructure Release (NOT User-Facing Production Release)  
> **Execution Strategy**: Non-destructive, Zero Disruption to Other Modules, Zero UI/Frontend Modifications  
> **Date**: 5 September 2026

---

## 1. TUJUAN & BATASAN RUANG LINGKUP (PHASE 2 SCOPE)

Fase 2 **TIDAK melakukan refactoring total** pada 121 fungsi backend dan **TIDAK mengubah UI/frontend (`index.html`)**. 

### 1.1. Batasan Deployment Fase 2 (Deployment Boundary)
- **Fase 2 BUKAN User-Facing Production Release**: Fase 2 bertujuan memvalidasi keandalan fondasi backend dan repository pattern.
- **Validasi via Backend Test Harness**: Karena `index.html` tidak disentuh di Fase 2, pengujian Modul Santri dilakukan secara eksklusif menggunakan **Backend Test Harness / Controlled Test Client** yang mengirimkan `KHODIM Signed Session Token` valid.
- **Integrasi Frontend Tetap di Fase 4**: Integrasi `sessionStorage` dan session token pada UI `index.html` dilakukan pada **Fase 4**.
- **Dilarang Keras**: Membuat unauthenticated compatibility fallback hanya demi mengakomodasi frontend lama yang belum mengirim token pada Fase 2.

### 1.2. Apa yang TELAH Dikerjakan di Fase 2:
1. **Pembangunan Infrastruktur Backend Inti**:
   - Skema & Service Katalog Tenant (`MASTER_TENANTS`).
   - Token & Sesi Bertanda Tangan Kriptografis (`SessionTokenService` HMAC-SHA256 Message Authentication Code / MAC).
   - `TenantResolver` & `TenantContext` (Zero-trust, verifikasi status tenant, fail-closed).
   - `AuthFreshnessGuard` (Read-only authorization lookup ke `DB_USERS` tenant untuk verifikasi status aktif user).
   - `TenantDatabaseAdapter` (`GoogleSpreadsheetAdapter` dengan dynamic `openById` dan request memoization).
   - `BaseRepository` & Pola Repository Terstandar.
   - Concurrency Locking (`LockService`) & Scoped Cache (`CacheService`).
   - Structured Audit & Error Logger.
   - **Interface / Contract Onboarding Tenant** (`ITenantProvisioner`).
2. **Pilot Migration (Modul Santri Backend Saja)**:
   - Membuat `SantriRepository`.
   - Mengalihkan 5 fungsi santri: `getSantriList`, `addSantri`, `updateSantri`, `deleteSantri`, dan `importSantriBulk` agar mengeksekusi I/O via `SantriRepository`.
   - Menerapkan *Batch Validation + Batch Write + Failure Handling Strategy* pada `importSantriBulk`.
3. **Backend Security & Unit Testing via Test Harness**:
   - Pengujian isolasi data antar dua tenant uji coba.
   - Pengujian penolakan request tanpa token / token MAC rusak / tenant non-aktif / user disabled.

### 1.3. Apa yang TIDAK Disentuh di Fase 2 (Strict Out-of-Scope):
- ❌ **Tidak** mengubah file `legacy/index.html` atau memodifikasi antarmuka UI.
- ❌ **Tidak** mengubah business logic pada 10 modul lainnya (*Tahfidz, Pegawai, Absensi, Perizinan, Sarpras, Akademik, Alumni, PSB, Keuangan, Pengaturan*).
- ❌ **Tidak** membuat fallback otomatis yang membiarkan request tanpa token mengakses database default.

---

## 2. DETAIL KOMPONEN & STRICT 7-STAGE PIPELINE

```
legacy/
├── Code.gs                          (Entrypoint: doPost, doGet, google.script.run dispatcher)
├── KhodimCore_Tenant.gs             (Master Tenants Registry, Resolver, Context, Provisioning Service)
├── KhodimCore_Security.gs           (HMAC-SHA256 SessionTokenService, AuthFreshnessGuard, RBACGuard)
├── KhodimCore_Adapter.gs            (GoogleSpreadsheetAdapter, ConcurrencyLockService, ScopedCache, Logger)
├── KhodimCore_Repository.gs         (BaseRepository, SantriRepository, UserRepository, RoleRepository)
└── KhodimCore_TestHarness.gs        (Comprehensive Multi-Tenant & Security Automated Test Suite)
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

## 3. RENCANA KERJA & STATUS PENCAPAIAN

### Milestone 1: Core Foundation Setup
- [x] Buat modul `SessionTokenService` (HMAC-SHA256 Message Authentication Code / MAC).
- [x] Buat skema `MASTER_TENANTS` dan modul `MasterTenantsConfig`.
- [x] Buat `TenantResolver` dan `TenantContext` dengan zero-trust session extraction.
- [x] Buat `AuthFreshnessGuard` (Read-only authorization lookup terisolasi ke `DB_USERS`).
- [x] Buat `GoogleSpreadsheetAdapter` dengan abstraksi CRUD dan connection memoization.
- [x] Buat `ConcurrencyLockService` dan `TenantScopedCache`.
- [x] Siapkan file kontrak `ITenantProvisioner`.

### Milestone 2: Pilot Migration Modul Santri (Backend Only)
- [x] Buat class `SantriRepository` yang mewarisi `BaseRepository`.
- [x] Refactor 5 fungsi backend santri di `Code.gs`:
  - `getSantriList` ➔ Menggunakan `SantriRepository.findAll(context)`
  - `addSantri` ➔ Menggunakan `SantriRepository.create(context, santriData)`
  - `updateSantri` ➔ Menggunakan `SantriRepository.update(context, nis, santriData)`
  - `deleteSantri` ➔ Menggunakan `SantriRepository.delete(context, nis)`
  - `importSantriBulk` ➔ Menggunakan `SantriRepository.importBulk(context, santriList)`
- [x] Mempertahankan stabilitas 10 modul lainnya tanpa perubahan.

---

## 4. VERIFIKASI VIA BACKEND TEST HARNESS (TEST PLAN)

| No | Skenario Pengujian | Input / Kondisi | Ekspektasi Hasil | Status Target |
|---|---|---|---|:---:|
| 1 | **Unauthenticated Request** | Request tanpa session token | Ditolak seketika dengan pesan `401 UNAUTHORIZED`. Tidak ada spreadsheet yang dibuka. | ✅ PASSED |
| 2 | **Forged / Tampered Token MAC** | Token diubah payload-nya secara manual | Verifikasi HMAC MAC gagal, request ditolak dengan pesan `401 INVALID_TOKEN_MAC`. | ✅ PASSED |
| 3 | **Tenant Spoofing Attempt** | Token milik *Tenant A*, tetapi payload request mengirim `tenantId="Tenant B"` | Server **mengabaikan** payload dan hanya membuka database *Tenant A*. Tidak ada kebocoran data ke Tenant B. | ✅ PASSED |
| 4 | **Suspended Tenant Request** | Token dari tenant berstatus `SUSPENDED` di `MASTER_TENANTS` | Ditolak dengan pesan `403 TENANT_SUSPENDED`. | ✅ PASSED |
| 5 | **Disabled User Account** | Token valid tetapi status user di-nonaktifkan di `DB_USERS` | Ditolak oleh `AuthFreshnessGuard` dengan pesan `403 ACCOUNT_DISABLED`. | ✅ PASSED |
| 6 | **Data Isolation Modul Santri** | Tambah santri baru di *Tenant A* | Data santri baru **hanya** muncul saat di-query oleh user *Tenant A*. User *Tenant B* melihat daftar santri miliknya sendiri tanpa perubahan. | ✅ PASSED |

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

> ✅ **STATUS EKSEKUSI**:  
> Seluruh fondasi backend Multi-Tenant Fase 2, Pilot Modul Santri Repository, dan Automated Test Harness telah lengkap, tervalidasi secara sintaksis, dan siap untuk deployment.
