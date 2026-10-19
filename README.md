# KHODIM.id — Ekosistem Digital & Sistem Manajemen Pesantren

Platform SaaS multi-tenant modern untuk tata kelola institusi Pondok Pesantren, Rumah Tahfidz, dan Madrasah di Indonesia.

---

## 🏛️ Arsitektur Sistem

KHODIM.id mengadopsi arsitektur **Hybrid Cloud & Edge Engine**:
- **Landing Page Publik**: [`index.html`](file:///c:/Users/pc/Documents/APP/KHODIM.id/index.html) — Landing page responsif bertema emerald dark mode untuk edukasi, fitur, dan pendaftaran tenant pesantren baru.
- **Core Dashboard SPA**: [`app.html`](file:///c:/Users/pc/Documents/APP/KHODIM.id/app.html) — Single Page Application (SPA) komprehensif mencakup modul Santri, Tahfidz, Presensi, Kedisiplinan, Kesehatan, Kepegawaian, Keuangan/SPP, Perizinan, Asrama, dan Portal Wali.
- **Cloud Database (Primary Read/Accelerated Write)**: PostgreSQL via **Supabase Cloud** dengan Row Level Security (RLS) berbasis `x-khodim-tenant-id` untuk isolasi multi-tenant yang ketat.
- **Backend Legacy & Automation Engine**: **Google Apps Script** (`legacy/Code.gs`) yang mengelola provisioning spreadsheet per tenant, integrasi Google Workspace, serta fallback runtime.
- **Hosting & Routing**: Static Edge Deployment via **Vercel** (`vercel.json`) dengan URL rewriting otomatis:
  - `/` $\rightarrow$ `index.html` (Landing Page)
  - `/app` $\rightarrow$ `app.html` (Core Application)
  - `/dashboard`, `/login` $\rightarrow$ `app.html`

---

## 📁 Struktur Direktori

```text
KHODIM.id/
├── index.html            # Landing page publik Khodim.com
├── app.html              # Core Management Dashboard SPA (Multi-Tenant)
├── vercel.json           # Konfigurasi routing URL Vercel
├── package.json          # Script pengujian dan verifikasi terstandar
├── docs/                 # Dokumentasi arsitektur, UI forensic audit, dan design tokens
│   ├── architecture/     # Component architecture, route map, & build specs
│   └── design/mobile/    # Golden screen prototypes & mobile UI design language
├── legacy/               # Google Apps Script project (clasp compatible)
│   ├── Code.gs           # GAS backend router & multi-tenant spreadsheet resolver
│   ├── app.html          # Synchronized dashboard SPA for GAS iframe deployment
│   └── .clasp.json       # Clasp configuration for Apps Script deployment
├── public/               # Asset statis dan mirror untuk edge hosting
├── supabase/             # Skema basis data PostgreSQL & migration scripts
│   └── migrations/       # DDL schema, Row Level Security, & security definers
└── tools/                # Script audit database, migrator, dan automated test suites
    ├── test_hybrid_frontend.js   # Verifikasi 14 kriteria adapter Supabase di frontend
    ├── test_*_api.js             # Verifikasi konektivitas PostgREST API
    ├── audit_database_integrity.js # Forensic audit integritas relasional Supabase
    └── migrator/                 # Data importer dari spreadsheet ke PostgreSQL
```

---

## 🧪 Skrip Pengujian & Audit

Repositori ini dilengkapi dengan automated testing suite di root:

```bash
# Menjalankan seluruh pengujian frontend & API
npm test

# Menjalankan verifikasi hybrid frontend Supabase (14 checks + in-memory simulation)
npm run test:frontend

# Menjalankan pengujian endpoint PostgREST API (Presensi, Kedisiplinan, Kesehatan, Tahfidz)
npm run test:api

# Menjalankan audit forensik integritas database Supabase Cloud
npm run audit:db

# Menjalankan verifikasi integritas struktural DOM HTML
npm run verify

# Menjalankan seluruh rangkaian audit dan verifikasi sekaligus
npm run audit:all
```

---

## 🚀 Deployment & Sinkronisasi

1. **Deploy ke Vercel**:
   Push ke branch `main`. Vercel akan otomatis menyajikan `index.html` pada root `/` dan `app.html` pada rute `/app` sesuai konfigurasi `vercel.json`.

2. **Sinkronisasi ke Google Apps Script (Clasp)**:
   Pastikan `legacy/app.html` selalu sinkron dengan root `app.html`:
   ```bash
   # Jalankan clasp push dari folder legacy jika diperlukan
   cd legacy
   clasp push
   ```

---

## 🔒 Keamanan & Isolasi Tenant
- Prinsip **Zero Client Trust**: Parameter tenant dari URL atau localStorage diverifikasi oleh server / Row Level Security.
- Isolasi tenant PostgreSQL ditegakkan melalui function `public.current_tenant_id()` yang memvalidasi keanggotaan aktif (`tenant_memberships`).
