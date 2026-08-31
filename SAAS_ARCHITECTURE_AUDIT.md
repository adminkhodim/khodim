# KHODIM.ID - MULTI-TENANT SAAS ARCHITECTURE AUDIT & REFACTORING BLUEPRINT

> **Document Version**: 1.3.0  
> **Status**: Final Operational Boundaries Hardened / Ready for Final User Approval  
> **Target System**: KHODIM.id (Sistem Manajemen Pesantren & Lembaga Pendidikan Islam)  
> **Strategy**: Non-destructive, Modular Refactor (No Total Rewrite)  
> **Phase 2 Database Target**: Google Spreadsheet — Database-per-Tenant  
> **Long-Term Target**: PostgreSQL / Supabase (Future Migration Target)  
> **Date**: 31 Agustus 2026

---

## DAFTAR ISI
1. [Ringkasan Eksekutif & Sasaran](#1-ringkasan-eksekutif--sasaran)
2. [Audit Komprehensif Codebase Eksisting](#2-audit-komprehensif-codebase-eksisting)
   - 2.1. Arsitektur Monolitik Eksisting
   - 2.2. Inventaris Modul & 121 Fungsi Backend (`Code.gs`)
   - 2.3. Inventaris 24 Sheets / Tables & Skema Relasional
   - 2.4. Mekanisme Komunikasi Frontend-Backend (`index.html`)
   - 2.5. Autentikasi, Otorisasi, & Manajemen Sesi Eksisting
   - 2.6. Dependensi & Layanan Eksternal
3. [Analisis Kesenjangan & Risiko Single-Tenant Eksisting](#3-analisis-kesenjangan--risiko-single-tenant-eksisting)
4. [Arsitektur Target: Multi-Tenant SaaS Engine](#4-arsitektur-target-multi-tenant-saas-engine)
   - 4.1. Strategi Isolasi Tenant: Database-per-Tenant (Google Sheets) ➔ Hybrid Postgres
   - 4.2. Master Tenant Registry
   - 4.3. Tenant Resolver Layer
   - 4.4. Tenant Database Adapter (`ITenantDatabaseAdapter`)
   - 4.5. Repository Layer Pattern
   - 4.6. Service & Domain Business Logic Layer
5. [Skema & Data Contracts (Siap Migrasi ke PostgreSQL / Supabase)](#5-skema--data-contracts-siap-migrasi-ke-postgresql--supabase)
6. [Mekanisme Otomatisasi Provisioning Tenant Baru](#6-mekanisme-otomatisasi-provisioning-tenant-baru)
7. [Rencana Migrasi Bertahap (Phased Migration Plan)](#7-rencana-migrasi-bertahap-phased-migration-plan)
8. [Matriks Mitigasi Risiko & Rollback Strategy](#8-matriks-mitigasi-risiko--rollback-strategy)

---

## 1. RINGKASAN EKSEKUTIF & SASARAN

KHODIM.id dirancang untuk menjadi platform SaaS terdepan bagi ratusan institusi Pondok Pesantren, Rumah Tahfidz, dan Madrasah di Indonesia. 

Saat ini, aplikasi berjalan dengan arsitektur **Single-Tenant Monolithic** di mana:
- Backend Google Apps Script (`Code.gs` - 5.529 baris) terikat langsung ke satu Google Spreadsheet via `SpreadsheetApp.getActiveSpreadsheet()`.
- Frontend SPA (`index.html` - 28.659 baris) menyimpan *state* global di memori klien dan memanggil GAS tanpa konteks `tenant_id`.

### Sasaran Utama Refactoring:
1. **Multi-Tenant Isolation**: Memungkinkan 1 instance aplikasi melayani banyak pesantren (misal: *Pesantren Al-Ikhlas*, *Pesantren Darussalam*, *Pesantren Nurul Huda*) dengan isolasi data 100%.
2. **Zero Total Rewrite**: Tetap mempertahankan seluruh logika bisnis pesantren, algoritma tahfidz, alur perizinan, dan UI rich-aesthetic yang sudah berjalan matang.
3. **Database-per-Tenant (Spreadsheet)**: Setiap tenant memiliki Google Spreadsheet terisolasi di Google Drive mereka masing-masing (biaya server $0, privasi data terjamin, dapat diakses langsung oleh pengurus).
4. **PostgreSQL / Supabase Ready**: Seluruh query dan mutasi data dialihkan melalui *Repository Layer* & *Database Adapter*, sehingga migrasi ke PostgreSQL/Supabase di masa depan cukup dengan mengganti konfigurasi driver tanpa mengubah frontend/logika bisnis.

---

## 2. AUDIT KOMPREHENSIF CODEBASE EKSISTING

### 2.1. Arsitektur Monolitik Eksisting

```mermaid
graph TD
    Client["Browser SPA (index.html)"]
    Vercel["Vercel Hosting"]
    GAS["Google Apps Script (Code.gs)"]
    GSheet["Single Spreadsheet (getActiveSpreadsheet)"]

    Client -->|Static Asset Load| Vercel
    Client -->|google.script.run OR POST/GET API| GAS
    GAS -->|Direct Hardcoded Access| GSheet
```

- **Ukuran File**:
  - `legacy/Code.gs`: 5.529 baris (~217 KB)
  - `legacy/index.html`: 28.659 baris (~2,01 MB)
- **Kelemahan Utama**: Tidak ada lapisan pemisah antara *Request Dispatching*, *Business Logic*, dan *Direct Sheet I/O*.

---

### 2.2. Inventaris Modul & 121 Fungsi Backend (`Code.gs`)

Berdasarkan audit statis terhadap 5.529 baris `Code.gs`, terdapat **121 fungsi backend** yang terbagi ke dalam 11 domain:

| No | Domain Modul | Jumlah Fungsi | Contoh Fungsi Utama |
|---|---|:---:|---|
| 1 | **Core Router & Gateway** | 7 | `doPost`, `doGet`, `include`, `getDashboardData`, `handleApprovalAction` |
| 2 | **Autentikasi & Akun** | 12 | `loginUser`, `getUserList`, `saveUser`, `deleteUser`, `changePassword`, `resetUserPassword` |
| 3 | **Data Santri & Wali** | 16 | `getSantriList`, `addSantri`, `updateSantri`, `deleteSantri`, `getSantriDetail`, `importSantriBulk` |
| 4 | **Tahfidz & Halaqah** | 18 | `getTahfidzRecords`, `saveTahfidzRecord`, `deleteTahfidzRecord`, `getTahfidzSettings`, `saveTahfidzSettings`, `assignSantriToHalaqah` |
| 5 | **Kepegawaian & Ustadz** | 14 | `getPegawaiList`, `savePegawai`, `updatePegawai`, `deletePegawai`, `getUstadzMuhafidzList` |
| 6 | **Absensi & Kedisiplinan** | 15 | `getAbsensiData`, `saveBulkAbsensi`, `getMasterAbsensi`, `savePelanggaranSantri`, `getMasterPeraturan`, `saveAmbangSP` |
| 7 | **Perizinan & Kesehatan** | 11 | `getIzinSantriList`, `approveIzinSantri`, `rejectIzinSantri`, `getKesehatanList`, `saveRekamMedis` |
| 8 | **Sarpras & Asrama** | 8 | `getGedungList`, `getKamarList`, `saveKamar`, `deleteKamar`, `updateKapasitasKamar` |
| 9 | **Akademik & Jadwal** | 6 | `getJadwalEvents`, `saveJadwalEvent`, `deleteJadwalEvent`, `getKalenderPendidikan` |
| 10 | **Alumni & Legalisir** | 8 | `getAlumniData`, `saveAlumni`, `syncAlumniFromSantri`, `getDaftarLegalisir`, `updateStatusLegalisir` |
| 11 | **PSB (Penerimaan Santri)** | 6 | `getPSBActiveGelombang`, `getPSBPendaftarList`, `savePendaftarPSB`, `updateStatusPSB` |

---

### 2.3. Inventaris 24 Sheets / Tables & Skema Relasional

Aplikasi saat ini berinteraksi dengan 24 sheet pada workbook Google Spreadsheet:

```
├── MASTER CONFIG & USERS
│   ├── DB_USERS                     (ID, Username, PasswordHash, Role, Nama, Email, Status, TenantId)
│   ├── DB_Data_Pesantren            (Key, Value, Kategori, LogoUrl, TtdUrl, Alamat, Kontak)
│   ├── Master_Absensi               (Kode Sesi, Nama Sesi, Kategori, Jam Mulai, Jam Selesai, Toleransi)
│   ├── Master_Peraturan             (Kode Pasal, Kategori, Nama Pelanggaran, Poin, Sanksi)
│   └── Master_Ambang_SP             (Level SP, Batas Poin Min, Batas Poin Max, Tindakan)
│
├── DATA INDUK (MASTER DATA)
│   ├── Data_Santri                  (NIS, Nama, Gender, TTL, Kategori, Tingkatan, Asrama, Wali, No WA)
│   ├── DB_Pegawai                   (ID/NIP, Nama, Gender, Jabatan, Kategori Pegawai, Status, Kontak)
│   ├── DB_Gedung                    (ID Gedung, Nama Gedung, Peruntukan, Jumlah Lantai)
│   └── DB_Kamar                     (ID Kamar, ID Gedung, Nama Kamar, Kapasitas, Terisi, Musyrif)
│
├── AKADEMIK & TAHFIDZ
│   ├── DB_Tahfidz                   (ID Setoran, NIS, Tanggal, Surah/Juz, Nilai, Muhafiz, Catatan)
│   ├── DB_Tahfidz_Halaqah           (ID Halaqah, Nama Halaqah, Kategori, ID Muhafiz, Target, Daftar NIS)
│   ├── DB_Tahfidz_Target            (ID Target, Tingkatan, Target Juz, Standar Mutqin)
│   └── DB_Jadwal                    (ID Event, Judul, Kategori, Waktu Mulai, Waktu Selesai, PIC)
│
├── KESANTRIAN & KEDISIPLINAN
│   ├── Absensi                      (ID Absensi, Tanggal, Sesi, NIS, Status Kehadiran, Petugas)
│   ├── DB_Izin_Santri / Data_Izin   (ID Izin, NIS, Tanggal Keluar, Tanggal Kembali, Alasan, Status Approval)
│   ├── DB_Pelanggaran_Santri        (ID Kasus, NIS, Tanggal, Kode Pasal, Poin, Ustadz Pelapor, Status SP)
│   ├── DB_Kesehatan_Santri          (ID Rekam Medis, NIS, Tanggal, Gejala, Diagnosa, Obat, Status Rawat)
│   └── DB_Riwayat_Mutasi            (ID Mutasi, NIS, Tanggal, Jenis Mutasi, Dari, Menjadi, SK/Catatan)
│
└── PSB & ALUMNI
    ├── DB_PSB_Gelombang             (ID Gelombang, Nama, Periode Buka, Periode Tutup, Biaya, Kuota)
    ├── DB_PSB_Pendaftar             (No Pendaftaran, Nama, Jalur, Status Seleksi, Berkas, Kontak)
    ├── DB_Alumni                    (ID Alumni, NIS, Nama, Tahun Lulus, Status Pendidikan, Karir)
    └── DB_Legalisir_Alumni          (ID Permohonan, ID Alumni, Dokumen, Keperluan, Status Kirim)
```

---

### 2.4. Mekanisme Komunikasi Frontend-Backend (`index.html`)

Frontend memiliki mode **Hybrid Dual-Engine**:
1. **Google Apps Script Native**: Ketika diakses di lingkungan GAS, frontend memanggil `google.script.run.withSuccessHandler(...).functionName(...)`.
2. **Vercel / External Web Hosting**: Ketika diakses via `khodim-ui-legacy.vercel.app`, frontend memanggil `doPost` / `doGet` via JSON payload / iframe-post untuk membypass CORS.
3. **Standalone Fallback Mode**: Jika backend belum terhubung, frontend menggunakan data mock lokal sehingga UI tetap interaktif 100%.

---

### 2.5. Autentikasi, Otorisasi, & Manajemen Sesi Eksisting

- **Role Matrix**: `SUPERADMIN`, `ADMIN_KESANTRIAN`, `ADMIN_KEUANGAN`, `USTADZ`, `WALI_SANTRI`, `SANTRI`.
- **Kelemahan Eksisting**: Sesi saat ini hanya mengidentifikasi `role` dan `username`, belum mengikat `tenant_id`. User yang login belum dibatasi namespace-nya ke database spreadsheet milik institusinya.

---

## 3. ANALISIS KESENJANGAN & RISIKO SINGLE-TENANT EKSISTING

| Aspek | Kondisi Eksisting | Risiko Jika Multi-Tenant Tanpa Refactor | Kebutuhan Target |
|---|---|---|---|
| **Database Binding** | `SpreadsheetApp.getActiveSpreadsheet()` | Semua pesantren akan membaca & menimpa data satu sama lain (Data Contamination). | **Tenant Database Adapter**: Membuka spreadsheet dinamis berdasarkan `tenant_id`. |
| **Penyimpanan ID Spreadsheet** | Hardcoded di script properties / binding tunggal | Tidak dapat menambah pesantren baru secara mandiri. | **Master Tenant Registry**: Database pusat pemetaan tenant ➔ `spreadsheet_id`. |
| **Routing Request** | `doPost(e)` memanggil fungsi global langsung | Tidak ada validasi hak akses tenant per-request (Tenant Hijacking). | **Tenant Resolver Middleware**: Mengekstrak dan memvalidasi `tenant_id` pada setiap request. |
| **Concurrency / Lock** | `LockService` hanya diterapkan di beberapa fungsi secara parsial | Potensi race condition jika penulisan sheet terjadi simultan. | **Deployment Lock with Minimal Critical Section**: `LockService.getScriptLock()` global deployment mutex dengan timeout pendek (3-5 dtk) & batch write (GAS tidak menyediakan native tenant-scoped lock; isolasi tenant tidak bergantung pada LockService). |
| **Struktur Query Data** | Query manual `sheet.getDataRange().getValues()` | Duplikasi kode manipulasi baris dan kolom di 121 fungsi. | **Repository Layer**: Abstraksi CRUD terpusat (`findAll`, `findById`, `create`, `update`, `delete`). |

---

## 4. ARSITEKTUR TARGET: MULTI-TENANT SAAS ENGINE

```mermaid
graph TD
    subgraph ClientLayer ["Client Layer (Frontend)"]
        UI["Khodim Web App (SPA)"]
        ClientSession["Client Session State (Non-Authoritative Token Holder)"]
    end

    subgraph GatewayLayer ["API Gateway & Security Pipeline"]
        Gateway["API Gateway (doPost / doGet / Dispatcher)"]
        AuthGuard["Stage 1: Auth & MAC Guard (HMAC-SHA256)"]
        Resolver["Stage 2: Tenant Resolver (Extract tenantId ONLY from Valid Token)"]
        AuthFresh["Stage 3 & 4: TenantContext & AuthFreshnessGuard (Read-Only DB_USERS)"]
        RBAC["Stage 5: RBAC Guard"]
    end

    subgraph RegistryLayer ["Central Metadata"]
        MasterDB[("Master Tenant Registry (Central DB)")]
        Cache["Tenant-Namespaced Cache (CacheService)"]
    end

    subgraph ServiceRepoLayer ["Business & Repository Layer"]
        Services["Domain Services (Santri, Tahfidz, Keuangan, dll.)"]
        Repos["Repository Layer (ITenantRepository)"]
    end

    subgraph AdapterLayer ["Tenant Database Adapter Layer"]
        Adapter{"ITenantDatabaseAdapter"}
        GSheetAdapter["Google Spreadsheet Adapter (openById per Tenant)"]
        PostgresAdapter["PostgreSQL / Supabase Adapter (Long-Term Target)"]
    end

    subgraph DataStorage ["Data Storage Layer"]
        TenantA_Sheet[("Tenant A: Spreadsheet Al-Ikhlas")]
        TenantB_Sheet[("Tenant B: Spreadsheet Darussalam")]
        TenantC_Sheet[("Tenant C: Spreadsheet Nurul Huda")]
        SupabaseDB[("Enterprise: Supabase PostgreSQL (Long-Term Target)")]
    end

    UI --> ClientSession
    ClientSession -->|Request + Signed Session Token| Gateway
    Gateway --> AuthGuard
    AuthGuard --> Resolver
    Resolver <--> Cache
    Resolver <--> MasterDB
    Resolver --> AuthFresh
    AuthFresh --> RBAC
    RBAC --> Services
    Services --> Repos
    Repos --> Adapter
    Adapter --> GSheetAdapter
    Adapter --> PostgresAdapter

    GSheetAdapter --> TenantA_Sheet
    GSheetAdapter --> TenantB_Sheet
    GSheetAdapter --> TenantC_Sheet
    PostgresAdapter --> SupabaseDB
```

---

### 4.1. Strategi Isolasi Tenant

Kami menetapkan strategi **Database-per-Tenant berbasis Google Spreadsheet** untuk fase awal, dengan **Abstraksi Repository** yang siap beralih ke PostgreSQL:

1. **Physical Isolation**: Setiap Pesantren memiliki file Spreadsheet tersendiri (`https://docs.google.com/spreadsheets/d/{SPREADSHEET_ID}`).
2. **Kelebihan**:
   - Privasi & Kepatuhan Data 100% terisolasi.
   - Limit ukuran sheet (10 juta sel) berlaku **per-pesantren**, bukan dibagi bersama.
   - Pihak pesantren dapat memiliki akses read-only/backup ke Google Drive mereka sendiri.
   - Biaya infrastruktur awal: $0.

---

### 4.2. Master Tenant Registry

Database Master (disimpan di 1 Spreadsheet Utama Pusat / Superadmin DB) menyimpan katalog seluruh tenant:

**Skema Sheet `MASTER_TENANTS`**:
| Kolom | Tipe | Keterangan |
|---|---|---|
| `tenant_id` | String (PK) | Slug unik, misal: `alikhlas`, `darussalam` |
| `nama_lembaga` | String | Nama resmi pesantren |
| `spreadsheet_id` | String | ID Google Spreadsheet data tenant |
| `drive_folder_id` | String | ID Google Drive folder penyimpanan berkas/foto |
| `domain_custom` | String | Subdomain atau custom domain (opsional) |
| `plan` | String | `FREE`, `STARTER`, `PRO`, `ENTERPRISE` |
| `status` | String | `ACTIVE`, `TRIAL`, `SUSPENDED` |
| `admin_email` | String | Email penanggung jawab tenant |
| `created_at` | ISOString | Tanggal registrasi |
| `config_json` | JSON | Fitur aktif, batas kuota santri, timezone, dll. |

---

### 4.3. Tenant Resolver Layer (Zero-Trust Security & Non-Authoritative Client State)

**Prinsip Otoritas Mutlak (Zero Client Trust)**:
- `TenantResolver` **HANYA** me-resolve `tenantId` dari **KHODIM Signed Session Token** yang telah diverifikasi nilai MAC-nya (`HMAC-SHA256`).
- `tenantId` yang dikirim melalui `localStorage`, Header, URL query parameter, payload argumen, atau subdomain **BUKAN sumber otoritas** dan **DILARANG** dijadikan penentu database yang dibuka oleh server.
- Konteks tenant di sisi klien (*client-side tenant context*) hanya berfungsi sebagai *non-authoritative presentation state* untuk keperluan display antarmuka.

```javascript
// Konsep TenantResolver Hardened di GAS Backend (Zero-Trust)
const TenantResolver = {
  resolve(requestPayload, e) {
    const sessionToken = requestPayload ? requestPayload.sessionToken : null;
    
    // 1. Validasi Token Sesi Kriptografis (HMAC-SHA256 MAC)
    if (!sessionToken) {
      throw new Error("UNAUTHORIZED: Session token is required.");
    }
    
    const decodedSession = SessionTokenService.verifyAndDecodeMAC(sessionToken);
    if (!decodedSession || !decodedSession.tenantId) {
      throw new Error("UNAUTHORIZED: Invalid or expired session token MAC.");
    }
    
    // tenantId HANYA diambil dari decodedSession token, BUKAN dari payload klien
    const resolvedTenantId = decodedSession.tenantId;
    
    // 2. Verifikasi terhadap Master Tenant Registry
    const tenantConfig = TenantRegistry.getTenantConfig(resolvedTenantId);
    if (!tenantConfig || tenantConfig.status !== 'ACTIVE') {
      throw new Error("FORBIDDEN: Tenant is not active or suspended.");
    }
    
    // 3. Kembalikan Immutable TenantContext
    return new TenantContext({
      tenantId: resolvedTenantId,
      tenantName: tenantConfig.nama_lembaga,
      spreadsheetId: tenantConfig.spreadsheet_id,
      driveFolderId: tenantConfig.drive_folder_id,
      userId: decodedSession.userId,
      username: decodedSession.username,
      role: decodedSession.role,
      plan: tenantConfig.plan
    });
  }
};
```

---

### 4.4. Tenant Database Adapter (`ITenantDatabaseAdapter`)

Adapter memisahkan logika aplikasi dari Google Apps Script API:

```javascript
/**
 * Interface Adapter Database Tenant
 */
class ITenantDatabaseAdapter {
  getSheet(tableName) {}
  findAll(tableName, filterFn) {}
  findById(tableName, idColumn, idValue) {}
  insert(tableName, rowData) {}
  update(tableName, idColumn, idValue, updateData) {}
  delete(tableName, idColumn, idValue) {}
  batchInsert(tableName, rowsArray) {}
  withLock(callback, timeoutMs) {}
}

/**
 * Implementasi Google Spreadsheet Driver
 */
class GoogleSpreadsheetAdapter extends ITenantDatabaseAdapter {
  constructor(spreadsheetId) {
    super();
    this.spreadsheetId = spreadsheetId;
    this.ss = SpreadsheetApp.openById(spreadsheetId);
  }
  
  findAll(tableName, filterFn) {
    const sheet = this.ss.getSheetByName(tableName);
    if (!sheet) return [];
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) return [];
    
    const headers = values[0];
    const rows = values.slice(1);
    const results = rows.map(r => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = r[i]; });
      return obj;
    });
    
    return filterFn ? results.filter(filterFn) : results;
  }
  
  insert(tableName, rowData) {
    const sheet = this.ss.getSheetByName(tableName);
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const newRow = headers.map(h => rowData[h] !== undefined ? rowData[h] : '');
    sheet.appendRow(newRow);
    return rowData;
  }
  
  // Implementasi update, delete, withLock, batch...
}
```

---

### 4.5. Repository Layer Pattern

Seluruh fungsi modul pesantren dialihkan menggunakan Repository:

```
├── repositories/
│   ├── TenantRepository.js          (Akses Master Tenant)
│   ├── SantriRepository.js          (Akses sheet Data_Santri)
│   ├── TahfidzRepository.js         (Akses sheet DB_Tahfidz & DB_Tahfidz_Halaqah)
│   ├── PegawaiRepository.js         (Akses sheet DB_Pegawai)
│   ├── AbsensiRepository.js         (Akses sheet Absensi & Master_Absensi)
│   ├── PerizinanRepository.js       (Akses sheet DB_Izin_Santri)
│   ├── KeuanganRepository.js        (Akses transaksi & tagihan)
│   └── UserRepository.js            (Akses sheet DB_USERS)
```

---

## 5. SKEMA & DATA CONTRACTS (SIAP MIGRASI KE POSTGRESQL / SUPABASE)

Struktur data didesain dengan format DTO standar yang dapat dipetakan langsung ke tabel relasional PostgreSQL:

```sql
-- DDL PostgreSQL / Supabase untuk Masa Depan

-- 1. Tenants Table
CREATE TABLE tenants (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    spreadsheet_id VARCHAR(128),
    drive_folder_id VARCHAR(128),
    plan VARCHAR(32) DEFAULT 'STARTER',
    status VARCHAR(32) DEFAULT 'ACTIVE',
    config JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Santri Table (dengan Tenant RLS)
CREATE TABLE santri (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) REFERENCES tenants(id) ON DELETE CASCADE,
    nis VARCHAR(32) NOT NULL,
    nama_lengkap VARCHAR(255) NOT NULL,
    jenis_kelamin VARCHAR(2) CHECK (jenis_kelamin IN ('L', 'P')),
    tempat_lahir VARCHAR(100),
    tanggal_lahir DATE,
    kategori VARCHAR(50),
    tahun_masuk VARCHAR(10),
    asrama_kamar VARCHAR(100),
    tingkatan_quran VARCHAR(50),
    tingkatan_diniyah VARCHAR(50),
    tingkatan_formal VARCHAR(50),
    nama_wali VARCHAR(255),
    no_wa_wali VARCHAR(32),
    status VARCHAR(32) DEFAULT 'Aktif',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_santri_tenant_nis UNIQUE(tenant_id, nis)
);

-- 3. Row Level Security Policy untuk Supabase
ALTER TABLE santri ENABLE ROW LEVEL SECURITY;
CREATE POLICY santri_tenant_isolation ON santri
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant_id', true));
```

---

## 6. KONTRAK & STRATEGI PROVISIONING TENANT BARU

Pada Fase 2, sistem hanya mendefinisikan **Interface / DTO Contract Onboarding** (`ITenantProvisioner`). Implementasi penuh otomatisasi onboarding dialokasikan pada Fase 5 dengan alur:
1. **Auto-Clone Spreadsheet Template**: Sistem menduplikasi file *Master Template Spreadsheet Khodim* (berisi 24 sheet lengkap dengan validasi) ke folder Google Drive institusi.
2. **Setup Permissions**: Memberikan hak akses aman ke Service Account.
3. **Register Tenant Record**: Menuliskan record baru ke sheet `MASTER_TENANTS`.
4. **Generate Initial Credentials**: Menghasilkan akun Super Admin awal bagi tenant tersebut.

---

## 7. RENCANA MIGRASI BERTAHAP (PHASED MIGRATION PLAN)

```mermaid
gantt
    title Roadmap Migrasi Multi-Tenant KHODIM.id
    dateFormat  YYYY-MM-DD
    section Fase 1: Desain & Audit
    Audit & Architecture Blueprint (SAAS_ARCHITECTURE_AUDIT.md) :done, des1, 2026-08-31, 1d
    section Fase 2: Fondasi & Pilot Santri
    Core Infrastructure (Registry, SessionToken, Adapter)        :active, des2, 2026-09-01, 2d
    Pilot Migration: Modul Santri (SantriRepository)             :des3, after des2, 2d
    section Fase 3: Rollout Modul Lain
    Refactor Modul Tahfidz, Pegawai, & Absensi                   :des4, after des3, 3d
    Refactor Modul Perizinan, Keuangan, Sarpras, PSB, Alumni     :des5, after des4, 3d
    section Fase 4: Frontend Tenant Integration
    Session Token Storage & Context Passing di UI (index.html)   :des6, after des5, 2d
    section Fase 5: Provisioning & Automated Testing
    Full Provisioning Automation & Cross-Tenant Regression Test  :des7, after des6, 3d
```

### Rincian Tiap Fase:

- **FASE 1: Blueprint & Architecture Plan (Selesai)**
  - Menghasilkan audit mendalam, inventaris 121 fungsi, 24 sheet, Threat Model, dan data contract target.
- **FASE 2: Fondasi Infrastruktur Backend & Pilot Modul Santri (Fase Saat Ini)**
  - **Bukan User-Facing Release**: Fase 2 murni backend infrastructure + backend test harness validation. UI `index.html` tidak disentuh.
  - Membangun `MASTER_TENANTS` registry.
  - Membangun `SessionTokenService` (HMAC-SHA256 Message Authentication Code / MAC), `TenantResolver`, dan `TenantDatabaseAdapter`.
  - Menerapkan **Strict 7-Stage Pipeline** dengan `AuthFreshnessGuard` (Read-only authorization lookup terisolasi ke `DB_USERS`).
  - Membangun `BaseRepository` dan mengonversi **Modul Santri Backend** (5 fungsi) sebagai pilot migration.
  - Menerapkan *Fail-Closed Zero-Trust* (request tanpa token sah langsung ditolak; dilarang membuat unauthenticated compatibility fallback).
- **FASE 3: Rollout Repository Pattern ke 10 Modul Lainnya**
  - Mengonversi modul-modul lainnya secara bertahap menggunakan repository pattern setelah pilot santri terbukti stabil.
- **FASE 4: Frontend Tenant Session Integration (`index.html`)**
  - Menyimpan token sesi bertanda tangan server di client session dan menyertakannya pada setiap pemanggilan API.
- **FASE 5: Automated Tenant Provisioning & Verifikasi Lintas Tenant**
  - Implementasi penuh `ITenantProvisioner`.
  - Pengujian isolasi data antar-tenant secara komprehensif.

---

## 8. MATRIKS MITIGASI RISIKO & ROLLBACK STRATEGY

| Potensi Risiko | Tingkat | Strategi Mitigasi |
|---|:---:|---|
| **Breaking Changes pada Logika Bisnis Eksisting** | Tinggi | **Strict Rule**: Jangan ubah tanda tangan fungsi (signature) atau output JSON bisnis. Cukup ganti sumber pembacaan sheet di lapisan internal fungsi. |
| **Quota Limit Google Apps Script (Executions & Quota)** | Sedang | Menerapkan `CacheService` untuk konfigurasi tenant & master data (TTL 3600 detik) agar mengurangi frekuensi pembacaan `MASTER_TENANTS`. |
| **Latency Pembukaan Spreadsheet (`openById`)** | Rendah | Menggunakan caching instance adapter per-eksekusi request dan batch read/write. |
| **Kegagalan saat Deploy ke Vercel/GAS** | Sedang | Setiap fase memiliki branch rollback dan backup `Code.gs.bak` & `index.html.bak`. Mode fallback standalone di frontend tetap terjaga. |
| **Insecure Rollback Bypass** | Kritis | **Rollback Security Invariant**: `FEATURE_PILOT_SANTRI_REPO_ENABLED=false` hanya mengubah routing implementasi, **TIDAK PERNAH** membypass autentikasi atau membuka unauthenticated default database (`NO TOKEN → NO DATABASE ACCESS`). |

### 8.1. Batasan & Semantik Rollback (Rollback Routing vs Security)
- **Rollback Implementation Only**: Mengubah feature toggle `FEATURE_PILOT_SANTRI_REPO_ENABLED=false` murni memindahkan eksekusi dari `SantriRepository` ke fungsi legacy santri.
- **Strict Security & Tenant Routing**: Jalur rollback **TETAP WAJIB** berada dalam pipeline keamanan yang sama:
  `Auth / MAC Guard ➔ Tenant Resolver ➔ TenantContext ➔ AuthFreshnessGuard ➔ RBAC`.
- **Dilarang Keras**: Fungsi legacy pada jalur rollback **DILARANG** memanggil `SpreadsheetApp.getActiveSpreadsheet()` sebagai fallback. Fungsi legacy tetap wajib menerima `TenantContext` yang sah dan mengakses database melalui `SpreadsheetApp.openById(context.spreadsheetId)`.
- **Aksioma**: **`Rollback Implementation ≠ Rollback Security`** & **`Rollback Implementation ≠ Rollback Tenant Routing`**.
- **Security Invariant**: **`NO TOKEN → NO DATABASE ACCESS`**.

---

## 9. FINAL ARCHITECTURE GATE

| Checkpoint Gate | Status | Evaluasi & Keselarasan |
|---|:---:|---|
| **1. Auth Freshness Execution Order** | ✅ VALID | Strict 7-Stage Pipeline dengan Read-Only Authorization lookup terisolasi (`AuthFreshnessGuard`). |
| **2. Phase 2 Deployment Boundary** | ✅ VALID | Backend infrastructure + test harness validation. UI `index.html` tidak disentuh. No unauthenticated fallback. |
| **3. Rollback Semantics** | ✅ VALID | Rollback routing ≠ rollback security. Invariant **`NO TOKEN → NO DATABASE ACCESS`** mutlak ditegakkan. |
| **4. Cryptography Terminology** | ✅ VALID | Menggunakan istilah baku **Message Authentication Code (MAC)** berbasis HMAC-SHA256 simetris. |

---

> **Kesimpulan**:  
> Refactoring ini **tidak memerlukan penulisan ulang (rewrite total)** dari nol. Dengan mengisolasi akses data ke dalam **Tenant Database Adapter & Repository Layer**, KHODIM.id dapat bertransformasi menjadi platform SaaS Multi-Tenant yang andal, hemat biaya, dan siap bermigrasi mulus ke PostgreSQL / Supabase kapan pun dibutuhkan.
