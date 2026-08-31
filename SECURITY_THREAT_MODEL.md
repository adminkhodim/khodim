# KHODIM.ID - MULTI-TENANT SECURITY THREAT MODEL & DEFENSE-IN-DEPTH

> **Document Version**: 1.3.0 (Operational Boundaries Hardened)  
> **Security Classification**: Internal Architecture & Engineering  
> **Scope**: Multi-Tenant SaaS Engine (Google Apps Script Backend & Data Layer)  
> **Standard**: STRIDE & OWASP Top 10 Multi-Tenant Security Standards  
> **Date**: 31 Agustus 2026

---

## 1. PENDAHULUAN & PRINSIP DASAR KEAMANAN

Dalam arsitektur Multi-Tenant, kegagalan isolasi data (*cross-tenant data leakage / cross-contamination*) merupakan risiko fatal (*critical severity*). Mengingat KHODIM.id mengelola data sensitif institusi pesantren (biodata santri, catatan kesehatan, data keuangan, perizinan, dan rekam jejak wali), sistem **wajib** menerapkan prinsip **Zero-Trust Security** tanpa kompromi.

### Prinsip Utama (Non-Negotiable Rules):
1. **Zero Client Trust**: Nilai `tenantId` yang dikirim dari klien (payload, URL parameter, atau localStorage) **BUKAN sumber otoritas**. Klien dilarang keras menentukan atau memilih spreadsheet database mana yang dibuka oleh server.
2. **Cryptographic Identity & Context Binding**: Konteks tenant **hanya** dapat di-resolve dari sesi terautentikasi / **KHODIM Signed Session Token** yang diverifikasi menggunakan algoritma **Message Authentication Code (MAC - HMAC-SHA256)** di server.
3. **Fail-Closed Policy**: Setiap request yang tidak memiliki token sesi sah, MAC invalid, token kedaluwarsa, atau tenant berstatus non-aktif (`SUSPENDED`/`EXPIRED`) **WAJIB langsung ditolak** (`401 Unauthorized` / `403 Forbidden`). Dilarang menyediakan fallback otomatis ke database default.
4. **Security Invariant Mutlak**: **`NO TOKEN → NO DATABASE ACCESS`**. Bahkan dalam mode feature-toggle rollback, tidak ada akses database yang diberikan tanpa token terautentikasi.

---

## 2. STRIDE THREAT ANALYSIS PADA MULTI-TENANT KHODIM.ID

```mermaid
graph TD
    Attacker["Potensi Penyerang / User Nakal"]
    
    subgraph Threats ["Vektor Serangan Multi-Tenant"]
        T1["1. Tenant Spoofing / Hijacking (S)"]
        T2["2. Token Tampering (T)"]
        T3["3. Action Repudiation (R)"]
        T4["4. Cross-Tenant Data Leak / Caching Collision (I)"]
        T5["5. Denial of Service via GAS Quota Exhaustion (D)"]
        T6["6. Horizontal Privilege Escalation & Stale Authorization (E)"]
    end
    
    subgraph Defenses ["Lapisan Pertahanan (Mitigasi)"]
        D1["KHODIM Signed Session Token (HMAC-SHA256 MAC Verification)"]
        D2["Server-side Tenant Resolution from Validated Token"]
        D3["Tenant-Scoped Cache Keys & Strict Cache Partitioning"]
        D4["Cryptographic MAC Verification"]
        D5["Rate Limiting & Execution Timeout Shield"]
        D6["AuthFreshnessGuard & Immutable Audit Logging"]
    end
    
    Attacker --> Threats
    T1 --> D1 & D2
    T2 --> D4
    T3 --> D6
    T4 --> D3
    T5 --> D5
    T6 --> D6
```

### 2.1. Spoofing Identity & Tenant (S)
- **Vektor Serangan**: Penyerang dari *Pesantren A* memanipulasi payload HTTP request dengan menyisipkan `tenantId: "pesantren-b"`.
- **Mitigasi Wajib**:
  - Server mengabaikan field `tenantId` dari payload klien.
  - Server mengekstrak `tenantId` murni dari token sesi yang telah divalidasi Message Authentication Code-nya (**HMAC-SHA256 MAC**).
  - Server memvalidasi bahwa `tenantId` terdaftar dan berstatus `ACTIVE` di sheet `MASTER_TENANTS`.

### 2.2. Tampering Data & Tokens (T)
- **Vektor Serangan**: Pengguna memodifikasi payload token (misal mengubah role atau tenant).
- **Mitigasi Wajib**:
  - Token diverifikasi menggunakan **Message Authentication Code (MAC)**: `HMAC_SHA256(Base64Url(Header) + "." + Base64Url(Payload), SERVER_SECRET_KEY)`.
  - Jika satu byte saja pada token diubah oleh klien, verifikasi MAC di server akan gagal total dan request ditolak seketika (`401 INVALID_TOKEN_MAC`).

### 2.3. Repudiation / Penyangkalan Aksi (R)
- **Vektor Serangan**: Pengguna menghapus data nilai tahfidz atau riwayat keuangan, lalu menyangkal telah melakukannya.
- **Mitigasi Wajib**:
  - Setiap operasi mutasi data (Create, Update, Delete) mencatat log terstruktur ke sheet `Log_Audit` milik tenant bersangkutan (Timestamp, UserID, Username, Role, Action, ResourceID, ClientHint).

### 2.4. Information Disclosure / Cross-Tenant Data Leaks (I)
- **Vektor Serangan**:
  - Penggunaan cache global (`CacheService.getScriptCache()`) tanpa partisi tenant namespace sehingga terjadi *cache collision*.
  - Penyimpanan state tenant pada variabel global di runtime Google Apps Script.
- **Mitigasi Wajib**:
  - **Tenant-Scoped Cache Key**: Seluruh cache key **wajib** menggunakan namespace tenant: `khodim:t:{tenantId}:m:{module}:{key}`.
  - **Stateless Execution**: Dilarang mengandalkan state global lintas request. Konteks tenant wajib dibuat baru pada setiap siklus request dari token sesi.

### 2.5. Denial of Service / Resource Quota Exhaustion (D)
- **Vektor Serangan**: Satu tenant melakukan lonjakan request ribuan kali dalam waktu singkat, menghabiskan kuota runtime Google Apps Script.
- **Mitigasi Wajib**:
  - **Rate Limiting Guard**: Membatasi frekuensi request per `tenantId` menggunakan `CacheService` counter.
  - **Execution Time Budget**: Pembatasan eksekusi maksimal per-request (misal 15 detik).

### 2.6. Elevation of Privilege, IDOR, & Stale Authorization (E)
- **Vektor Serangan**:
  1. *IDOR*: User Pesantren A memanggil fungsi detail data dengan mengirim NIS santri milik Pesantren B.
  2. *Stale Authorization*: User yang baru saja di-nonaktifkan atau diturunkan role-nya di `DB_USERS` masih memegang token sesi aktif sebelum kedaluwarsa.
- **Mitigasi Wajib**:
  - **Pencegahan IDOR Struktural**: Database yang dibuka adalah spreadsheet terisolasi `SpreadsheetApp.openById(tenantSpreadsheetId)` milik Pesantren A. Record ID milik Pesantren B otomatis `NOT FOUND`.
  - **Authorization Freshness Boundary**: Validitas kriptografis token (valid MAC) membuktikan *autentisitas identitas/sesi*, namun **bukan** jaminan mutlak bahwa hak akses masih berlaku. Sistem menerapkan `AuthFreshnessGuard` untuk memeriksa status akun di `DB_USERS` tenant sebelum evaluasi RBAC.

---

## 3. STRICT 7-STAGE EXECUTION PIPELINE

Setiap pemanggilan backend wajib dieksekusi melalui urutan pipeline terisolasi berikut:

```
[Incoming Request]
       │
       ▼
1. Auth / MAC Guard ───────────────► Verifikasi HMAC-SHA256 MAC & format token
       │ (Valid Identity Claim)
       ▼
2. Tenant Resolver ────────────────► Verifikasi status tenant di MASTER_TENANTS
       │ (Active Tenant)
       ▼
3. TenantContext ──────────────────► Instansiasi Immutable TenantContext (tenantId, spreadsheetId, userId)
       │ (Context Ready)
       ▼
4. AuthFreshnessGuard ─────────────► Read-Only Authorization Lookup ke DB_USERS tenant (User Active Status)
       │ (User Active & Fresh)
       ▼
5. RBAC Guard ─────────────────────► Validasi Hak Akses Role terhadap Target Action
       │ (Authorized)
       ▼
6. Business Repository / Service ──► Eksekusi Logika Domain (misal: SantriRepository)
       │ (Data Operation)
       ▼
7. Tenant Database Adapter ────────► Physical I/O ke Spreadsheet Terisolasi (openById)
```

```mermaid
sequenceDiagram
    autonumber
    actor Client as Backend Test Client / Harness
    participant GW as API Gateway (doPost/doGet)
    participant Auth as Stage 1: Auth & MAC Guard
    participant Resolv as Stage 2: Tenant Resolver
    participant Ctx as Stage 3: TenantContext
    participant Fresh as Stage 4: AuthFreshnessGuard (Read-Only Auth Lookup)
    participant RBAC as Stage 5: RBAC Guard
    participant Repo as Stage 6: SantriRepository
    participant Adapter as Stage 7: Tenant DB Router
    participant GSheet as Isolated Tenant Sheet

    Client->>GW: Request + SessionToken + Action + Args
    
    Note over GW,Auth: Stage 1: Verifikasi HMAC-SHA256 MAC
    GW->>Auth: validateSessionTokenMAC(token)
    alt Token Missing / Invalid MAC / Expired
        Auth-->>Client: 401 UNAUTHORIZED (Request Ditutup Seketika)
    end
    Auth-->>Resolv: Identity Payload (userId, username, tokenTenantId, claimedRole)

    Note over Resolv: Stage 2: Validasi Status Tenant
    Resolv->>Resolv: resolveAndVerifyTenant(tokenTenantId)
    alt Tenant Tidak Terdaftar / Non-Active / Suspended
        Resolv-->>Client: 403 FORBIDDEN: Tenant Inactive or Suspended
    end
    Resolv-->>Ctx: createTenantContext(...)

    Note over Ctx,Fresh: Stage 3 & 4: TenantContext & AuthFreshnessGuard
    Ctx-->>Fresh: TenantContext
    Fresh->>Fresh: readOnlyUserAuthLookup(tenantContext, userId)
    alt User Disabled / Role Changed di DB_USERS
        Fresh-->>Client: 403 FORBIDDEN: User Account Inactive / Revoked
    end
    Fresh-->>RBAC: Verified Fresh Authorization State

    Note over RBAC,Repo: Stage 5 & 6: RBAC & Domain Repository
    RBAC->>RBAC: checkPermission(freshRole, action)
    alt Role Tidak Berhak
        RBAC-->>Client: 403 FORBIDDEN: Insufficient Permissions
    end
    RBAC-->>Repo: Authorized Request
    Repo->>Adapter: repoOperation(tenantContext, ...)

    Note over Adapter,GSheet: Stage 7: Database Routing & Execution
    Adapter->>GSheet: SpreadsheetApp.openById(tenantSpreadsheetId)
    GSheet-->>Adapter: Raw Data
    Adapter-->>Repo: Processed DTO
    Repo-->>Client: Success Response DTO
```

### 3.1. Batasan Read-Only Authorization Lookup
- `AuthFreshnessGuard` memiliki jalur pembacaan khusus (*Read-Only Authorization Boundary*) untuk membaca status akun di sheet `DB_USERS` tenant.
- Jalur ini **terpisah total** dari business repositories (*SantriRepository, TahfidzRepository, dll.*) guna mencegah *circular dependency* dan menjaga pemisahan tanggung jawab (*Separation of Concerns*).

---

## 4. SPESIFIKASI TOKEN KEAMANAN (KHODIM SIGNED SESSION TOKEN)

### 4.1. Struktur Token Sesi
Format: `BASE64URL(Header) . BASE64URL(Payload) . BASE64URL(MAC)`

> **Catatan Kriptografi**: HMAC-SHA256 adalah algoritma **Message Authentication Code (MAC)** simetris untuk memverifikasi integritas data dan keaslian asal token, **bukan enkripsi** dan **bukan asimetris digital signature**. Informasi payload dapat dibaca (Base64), namun tidak dapat dimanipulasi tanpa merusak nilai MAC.

**Header**:
```json
{
  "alg": "HS256",
  "typ": "KHODIM_SESSION"
}
```

**Payload**:
```json
{
  "sub": "USR-10029",
  "tenant_id": "pesantren-al-ikhlas",
  "username": "ustadz_ahmad",
  "role": "USTADZ",
  "iat": 1788100000,
  "exp": 1788186400
}
```

**Message Authentication Code (MAC)**:
`HMAC_SHA256(Base64Url(Header) + "." + Base64Url(Payload), SERVER_SECRET_KEY)`

---

## 5. ANALISIS CONCURRENCY & LIMITASI LOCKING GOOGLE APPS SCRIPT

1. **Primitive Concurrency Resmi**:
   - Google Apps Script menyediakan `LockService.getScriptLock()`.
   - `CacheService` **TIDAK MEMILIKI** operasi *check-and-set* (CAS) dan dilarang digunakan sebagai atomic lock.
2. **Limitasi Engine**:
   - `LockService.getScriptLock()` mengunci pada level deployment script secara global.
   - Mitigasi: Critical section penulisan spreadsheet dibuat sesingkat mungkin (timeout 3000ms - 5000ms, batch write, langsung `releaseLock()`).
3. **Target Jangka Panjang**:
   - Pada migrasi ke PostgreSQL/Supabase, locking akan ditangani via native database transaction & row-level locks.

---

## 6. ROLLBACK SEMANTICS & SECURITY INVARIANT

1. **Definisi Rollback**:
   - Feature toggle `FEATURE_PILOT_SANTRI_REPO_ENABLED=false` **hanya** mengubah jalur routing implementasi (memanggil fungsi legacy santri di dalam backend yang terisolasi).
2. **Security Invariant**:
   - Rollback **TIDAK BOLEH**:
     - Membypass autentikasi atau MAC guard.
     - Membypass `TenantResolver`.
     - Membuka default database.
     - Menggunakan `SpreadsheetApp.getActiveSpreadsheet()` sebagai fallback tanpa token.
3. **Prinsip Utama**:
   - **`NO TOKEN → NO DATABASE ACCESS`** (Berlaku 100% pada mode normal maupun mode rollback).
   - *Rollback Implementation ≠ Rollback Security*.

---

## 7. FINAL ARCHITECTURE GATE: SECURITY & INTEGRITY CHECK

| Domain | Kontrol Keamanan | Status Validasi |
|---|---|:---:|
| **1. Kriptografi** | Terminologi dibakukan murni sebagai **Message Authentication Code (MAC)** via HMAC-SHA256 simetris. | ✅ VALID |
| **2. Pipeline Eksekusi** | Strict 7-Stage Pipeline dengan Read-Only Authorization Lookup terisolasi (`AuthFreshnessGuard`). | ✅ VALID |
| **3. Deployment Boundary** | Fase 2 = Backend Infrastructure + Pilot Test Harness. UI `index.html` 100% tidak diubah. | ✅ VALID |
| **4. Rollback Security** | Rollback implementasi tidak membypass Zero-Trust (`NO TOKEN → NO DATABASE ACCESS`). | ✅ VALID |
