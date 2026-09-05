# KHODIM — Frontend UI Forensic Audit v1.0

**Document Status**: READ-ONLY FORENSIC AUDIT & ARCHITECTURAL MAPPING  
**Audit Target**: `legacy/index.html` (Current Legacy Frontend SPA) & Related Assets  
**Reference Design Target**: KHODIM Wali Santri Mobile Golden Screen v1.0 (`docs/design/mobile/golden-screen/`) & Design Language v0.1 (`docs/design/mobile/design-language/`)  
**Date**: September 2026  
**Safety Constraint Verified**: Read-only investigation. No production, legacy, backend, or application code was modified.

---

## 1. Executive Summary

A forensic audit of the KHODIM frontend repository was conducted to assess the structural gap between the current monolithic desktop implementation (`legacy/index.html`, 33,405 lines, ~2.28 MB) and the approved **KHODIM Wali Santri Mobile Golden Screen v1.0** (Viewport: `390 × 892 px`).

### Key Findings
1. **Single-Page Application (SPA) Monolith**: The current frontend is an all-in-one HTML document containing HTML markup, CSS styling (`Tailwind CSS CDN` + custom `<style>` blocks), and vanilla JavaScript logic (476 global functions).
2. **Desktop-Centric Desktop Shell**: The legacy DOM assumes a desktop viewport featuring a fixed left sidebar (`#sidebar`, lines 915–990), a top breadcrumb bar (`#top-bar`), and wide multi-column table/grid content views (`#main-content`).
3. **Rich Domain Logic & Data Surface**: The legacy frontend possesses extensive data structures and operational logic for Kesantrian, Tahfiz, Presensi, Pelanggaran/Poin, Perizinan, Asrama, and Keuangan. However, these are tightly coupled with desktop DOM rendering routines.
4. **Mobile Layout Gap**: The new Wali Santri mobile presentation (overlapping Student Card, 4-column KPI Today's Summary, compact Information Carousel, 2×4 Main Services Grid, and Floating Bottom Navigation Dock) is **currently missing from the DOM**.
5. **Architectural Opportunity**: Rather than creating a detached mobile codebase, KHODIM can achieve a **Unified Responsive Architecture ("One Product, One Business Logic, Shared UI System, Responsive Presentation")** by isolating core data services from viewport-specific layout adapters.

---

## 2. Existing Frontend Architecture

### 2.1 File & Asset Inventory
- **Primary Legacy SPA**: [legacy/index.html](file:///c:/Users/pc/Documents/APP/KHODIM.id/legacy/index.html) (33,405 lines, 2,280,696 bytes)
- **Workspaces Mirrored**: [index.html](file:///c:/Users/pc/Documents/APP/KHODIM.id/index.html), [public/index.html](file:///c:/Users/pc/Documents/APP/KHODIM.id/public/index.html)
- **Backend Bridge**: [legacy/Code.gs](file:///c:/Users/pc/Documents/APP/KHODIM.id/legacy/Code.gs), [legacy/KhodimCore_Repository.gs](file:///c:/Users/pc/Documents/APP/KHODIM.id/legacy/KhodimCore_Repository.gs), [legacy/KhodimCore_Tenant.gs](file:///c:/Users/pc/Documents/APP/KHODIM.id/legacy/KhodimCore_Tenant.gs)
- **Configuration**: [legacy/appsscript.json](file:///c:/Users/pc/Documents/APP/KHODIM.id/legacy/appsscript.json)
- **External Dependencies (CDN)**:
  - Tailwind CSS (`https://cdn.tailwindcss.com?plugins=forms,container-queries`)
  - Google Fonts: `Plus Jakarta Sans`, `Inter`, `Material Symbols Outlined`
  - HTML5 QR Code Scanner (`https://unpkg.com/html5-qrcode`)
  - SheetJS (`https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js`)
  - Chart.js (`https://cdn.jsdelivr.net/npm/chart.js`)

### 2.2 Execution Architecture
- **Runtime Environment**: Google Apps Script Web App / Web Browser Client.
- **Client State**: In-memory global variables (`allSantriList`, `allPegawaiList`, `allTahfidzList`, `allTagihanList`, etc.).
- **Transport Layer**: Asynchronous execution via `google.script.run` with success/failure handler chaining, falling back to mock fixtures when executed in standalone preview mode.

---

## 3. DOM Component Inventory

The existing DOM layout in `legacy/index.html` is structured as follows:

| DOM Region / Component | Line Range | Purpose & Responsibilities | Responsiveness | Coupling Status |
|---|---|---|---|---|
| **Splash & Login Screen** | Lines 327–890 | Splash progress animation, Tenant login form, Auth session check | Responsive (sm/md breakpoints) | Moderately decoupled |
| **Sidebar Navigation** (`#sidebar`) | Lines 915–990 | Desktop primary navigation dock, Logo, Tenant switcher, Role menus | Desktop-only (collapsible on mobile) | Coupled to `clickMenu` / `renderNav` |
| **Top Bar Header** (`#top-bar`) | Lines 991–1030 | Breadcrumbs, User Profile dropdown, Global search placeholder | Partially responsive | Coupled to DOM IDs |
| **Dashboard Overview** (`#dashboard-content`) | Lines 1031–2745 | 6 KPI Overview Cards, Chart.js widgets, Quick Action buttons | Multi-column grid (`grid-cols-1 md:grid-cols-4`) | Coupled to `dashboardData` |
| **Data Santri Module** (`#data-santri-content`) | Lines 2746–3500 | Santri listing, Demographics, Asrama occupancy, Filter pills | Table with horizontal overflow | Coupled to `allSantriList` |
| **Kamar & Asrama Module** (`#kamar-asrama-content`) | Lines 3501–4200 | Building/Room management, Occupancy status, Bed assignment | Desktop Grid | Coupled to `kamarList` |
| **Absensi & Presensi Module** (`#absensi-santri-content`) | Lines 4201–5800 | Shalat, Halaqah, School attendance logs, Scanner modal | Desktop Table & QR Scanner | Coupled to absensi state |
| **Jadwal & Agenda Module** (`#jadwal-kegiatan-content`) | Lines 5801–6200 | Calendar view (Harian, Mingguan, Bulanan, Tahunan) | Multi-view tabs | Coupled to event lists |
| **Tahfiz & Sorogan Module** (`#tahfidz-content`) | Lines 6201–8500 | Surah/Juz progress, Setoran logs, Target Tahfiz, Rapor Tahfiz | Detailed Tables & History Modal | Coupled to `allTahfidzList` |
| **Perizinan & Mahkamah Module** (`#izin-keluar-content`) | Lines 8501–10500 | Izin keluar tracking, Disiplin/Poin pelanggaran, SP generator | Workflow status lists | Coupled to `izinList` & `poinList` |
| **Keuangan & Tagihan Module** (`#tagihan-santri-content`) | Lines 10501–13000 | SPP/Tagihan list, Uang saku wallet, Jurnal umum, Arus kas | Accounting tables & Invoicing | Coupled to `tagihanList` |
| **Global Modals Layer** | Lines 13443–14850 | 25+ action modals (Form Santri, Pegawai, Izin, Tahfidz, Settings) | Centered floating modals | Generic overlay pattern |

---

## 4. CSS Architecture

### 4.1 Styling Stack
1. **Tailwind CSS CDN**: Utilizes utility-first styling with `@tailwindcss/forms` and `@tailwindcss/container-queries`.
2. **Tailwind Configuration** (`tailwind.config` in `<head>`):
   ```javascript
   tailwind.config = {
     theme: {
       extend: {
         colors: {
           primary: '#006948',
           secondary: '#85f8c4',
           surface: '#fcf9f4',
           'surface-container-lowest': '#ffffff',
           'on-surface': '#1b1c19',
           'on-surface-variant': '#43483f',
           'outline-variant': '#c3c8bc'
         }
       }
     }
   }
   ```
3. **Custom CSS Blocks** (`<style>` in lines 24–326):
   - Custom scrollbars (`.custom-scrollbar`).
   - Modal transitions & keyframe animations (`@keyframes shimmer`, `.dash-anim-item`).
   - Print stylesheet (`@media print`) for Rapor & SPP receipt generation.

### 4.2 CSS Gaps vs Mobile Design Language v0.1
- **Color Palette Alignment**: The legacy config uses Emerald/Sage tones (`#006948`, `#85f8c4`), whereas the approved Golden Screen introduces the refined **Khodim Deep Teal Palette** (`#0E5B5B`, `#0B666A`, `#147A7F`, `#35A29F`, `#C59A45`).
- **Shadow Tokens**: Legacy uses default Tailwind shadows. The Mobile Golden Screen defines tailored elevation tokens (`shadow-card`, `shadow-nav`, `shadow-fab`).
- **Radius Tokens**: Golden Screen defines specialized curved geometry (`rounded-3xl` dock, `rounded-[44px]` frame, `w-13 h-13 rounded-2xl` app tiles).

---

## 5. JavaScript / Interaction Inventory

### 5.1 Function & Event Categorization (476 Total Functions)
- **Session & Auth Management** (Lines 14890–15220): `getKhodimSessionToken`, `setKhodimSession`, `clearKhodimSession`, `syncTenantBrandContext`, `startSessionKeepAliveTimer`.
- **Navigation & Routing Engine** (Lines 15442–15800): `renderNav`, `updateRoute`, `resolveRoute`, `restoreActiveRoute`, `clickMenu`, `clickSub`, `renderContent`.
- **Data Hydration & Fetching** (Lines 16600–18500): `fetchDashboardData`, `loadAllSantri`, `loadAllPegawai`, `loadTahfidzData`, `loadTagihanData`.
- **Filtering & Search** (Lines 18501–21000): Table client-side search, multi-field filters, status dropdown filters.
- **Form Submission & Mutators** (Lines 21001–26500): `submitFormSantri`, `submitFormPegawai`, `submitTahfidzSetoran`, `submitIzinSantri`, `submitBayarTagihan`.
- **Export & Printing Utilities** (Lines 26501–29000): SheetJS `.xlsx` generation, printable HTML templates.
- **SuperAdmin & Multi-Tenant Control** (Lines 29001–33405): Tenant management, Provisioning triggers, Role permission matrix.

---

## 6. Business Logic Boundary Analysis

```mermaid
graph TD
    subgraph UI_Presentation ["Presentation Layer (DOM)"]
        DeskShell["Desktop Shell (Sidebar + TopBar + Tables)"]
        MobShell["Mobile Shell (Hero + Student Card + Floating Nav)"]
    end

    subgraph UI_Interaction ["Interaction & State Handlers"]
        Router["Route Resolver & Nav Handlers"]
        ModalMgr["Modal State Manager"]
        FilterEngine["Client-Side Filter / Search Engine"]
    end

    subgraph Business_Domain ["Business Domain Services"]
        SantriService["Santri Domain Service"]
        TahfizService["Tahfiz Progress Service"]
        KeuanganService["Keuangan / Tagihan Service"]
        IzinService["Perizinan / Presensi Service"]
    end

    subgraph Data_Access ["Data Access Layer (GAS Transport)"]
        GASBridge["google.script.run API Bridge"]
        CacheLayer["In-Memory Client Cache & State"]
    end

    DeskShell --> Router
    MobShell --> Router
    Router --> Business_Domain
    FilterEngine --> Business_Domain
    Business_Domain --> CacheLayer
    CacheLayer --> GASBridge
```

### Coupling Assessment
- **Current State**: High coupling between *Presentation* and *Business Logic*. Data transformation routines (e.g. calculating tahfiz completion percentage, counting active violations) are currently embedded directly inside DOM rendering loops (e.g. `renderDashboardTable()`, `renderTahfidzProgress()`).
- **Target State**: Extract domain calculation helpers into pure reusable JavaScript functions (`KhodimDomain.Tahfiz.getMetric()`, `KhodimDomain.Santri.getSummary()`), allowing both Desktop and Mobile views to consume identical metrics without duplicating logic.

---

## 7. Golden Screen Component Mapping

Comparison of the 8 approved components in **KHODIM Wali Santri Mobile Golden Screen v1.0** against the current codebase:

| Component # | Golden Screen Component | Current Status | Description of Gap & Mapping |
|---|---|---|---|
| **1** | **System Status / Top Area** (9:41, Signal, Wifi, Battery) | **MISSING** | Native status bar styling does not exist in legacy desktop view. Needed for mobile presentation container. |
| **2** | **Search + Top Actions** (Search Pill, Notification Bell with badge, Logo Pill) | **PARTIAL** | Legacy has a desktop search input (`#top-bar-search`) and notification dropdown, but lacks the compact circular mobile action pills and Khodim logo badge. |
| **3** | **Greeting & Institution Context** ("Assalamu'alaikum", Guardian Name, Institution Badge) | **PARTIAL** | Legacy has tenant name in sidebar (`#sidebar-tenant-name`) and user greeting in header, but lacks the Islamic guardian greeting format and glassmorphic mosque badge. |
| **4** | **Student Identity Card** (Initials avatar, Name, Class/Dorm, NIS, Pulse Badge, Chevron) | **MISSING** | Legacy has Santri profile cards in desktop modal views, but lacks the hero-overlapping gradient identity card with quick chevron navigation. |
| **5** | **Today's Summary (`Ringkasan hari ini`)** (4-column metric: Tahfiz, Poin, Hadir, Kantin + Sync) | **PARTIAL / CONFLICTING** | Metrics exist across scattered tables (`absensi`, `poin`, `tahfidz`, `uang-saku`), but are rendered in desktop multi-row card grids rather than the unified 4-column divider layout. |
| **6** | **Information Carousel** (Tagihan Lunas, 1 Izin Disetujui, Surah Al-Mulk, Pengumuman) | **MISSING** | Legacy has raw data lists, but lacks the swipeable horizontal carousel with pagination dots. |
| **7** | **Main Services 2×4 (`Layanan utama`)** (Akademik, Tahfiz, Diniyah, Asrama, Presensi, Perizinan, Keuangan, Lainnya) | **PARTIAL** | Modules exist in the desktop sidebar navigation, but are rendered as desktop sidebar menu items rather than 52×52px touch-friendly service grid tiles. |
| **8** | **Floating Bottom Navigation** (Home, Aktivitas, QR Santri FAB, Pesan, Profil) | **MISSING** | Legacy uses a desktop left sidebar. Floating curved bottom navigation dock with central elevated FAB is completely missing. |

---

## 8. Desktop vs Mobile Classification

To uphold the strategic principle of **"One Product, One Business Logic, Shared UI System, Responsive Presentation"**, components are classified into four architectural categories:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        SHARED CORE SERVICES                            │
│  - Session & Authentication Engine                                     │
│  - Apps Script API Bridge (google.script.run)                          │
│  - Data Models & In-Memory Stores (Santri, Tahfiz, Tagihan, Izin)     │
│  - Permission & Multi-Tenant Context Engine                            │
│  - Utility Helpers (Formatters, Date Parsers, Currency)                │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
         ┌──────────────────────────┴──────────────────────────┐
         ▼                                                     ▼
┌───────────────────────────────────┐ ┌───────────────────────────────────┐
│     DESKTOP PRESENTATION SHELL    │ │      MOBILE PRESENTATION SHELL    │
│  (Viewport: ≥ 1024px)             │ │  (Viewport: < 1024px / < 640px)   │
│  - Left Collapsible Sidebar       │ │  - Islamic Gradient Hero & Greeting│
│  - Top Breadcrumb Bar             │ │  - Student Identity Gradient Card │
│  - Full Multi-Column Data Tables  │ │  - 4-Column KPI Summary Card      │
│  - Advanced Export/Print Toolbars │ │  - 4-Item Information Carousel    │
│  - Master Control Plane           │ │  - 2×4 Main Services Grid         │
│  - Multi-Pane Filter Controls     │ │  - Floating Curved Dock & QR FAB  │
└───────────────────────────────────┘ └───────────────────────────────────┘
```

### Detailed Classification Matrix
1. **SHARED (Viewport-Agnostic Core)**:
   - Data stores (`allSantriList`, `allTahfidzList`, `allTagihanList`, `allIzinList`).
   - Business calculation logic (`getTahfizProgressPct()`, `getSantriPoin()`, `getUnpaidInvoices()`).
   - Toast notifications & error handling (`showToast()`).
   - Session keeping & Tenant branding sync (`syncTenantBrandContext()`).
2. **DESKTOP-SPECIFIC**:
   - Sidebar navigation (`#sidebar`, `#sidebar-nav`).
   - Top breadcrumb & action bar (`#top-bar`).
   - 20-column administrative data tables.
   - Master Control Plane multi-tenant superadmin panels.
3. **MOBILE-SPECIFIC**:
   - Overlapping Student Identity Card with active status pulse.
   - 4-Column Today's Summary card (`Ringkasan hari ini`).
   - Swipeable Information Carousel with dot indicators.
   - 2×4 Main Services Grid launcher.
   - Floating Bottom Navigation Dock with elevated center `QR Santri` FAB.
4. **RESPONSIVE (Adaptive Presentation)**:
   - Detail Modals & Form Dialogs (Fullscreen bottom-sheet on mobile, centered modal on desktop).
   - QR Scanner View (Embedded widget on desktop, full-screen camera sheet on mobile).
   - Notification & Announcement feeds.

---

## 9. Reuse Opportunities

The following high-value assets can be directly leveraged without rewriting:
1. **Data Hydration Pipelines**: Existing functions `fetchDashboardData()`, `loadAllSantri()`, and `loadTahfidzData()` already fetch all data points required by the Mobile Golden Screen.
2. **Icons & Assets**: Material Symbols Outlined and inline SVG vectors already in use can be mapped directly to mobile service tiles.
3. **Multi-Tenant Context Hook**: `syncTenantBrandContext()` provides dynamic tenant logo and institution name to populate the mobile institution badge.
4. **Authentication Token Persistence**: `getKhodimSessionToken()` and role definitions operate independently of viewport and require zero modifications.

---

## 10. Refactoring Candidates (For Future Implementation Phases)

1. **Decouple Data Fetching from Table Rendering**:
   - *Current*: `loadAllSantri()` fetches data AND immediately invokes `renderSantriTable()`.
   - *Refactored Target*: `loadAllSantri()` updates `allSantriList` and triggers a reactive event `onDataUpdated('santri')`, allowing desktop table renderer AND mobile student card renderer to update independently.
2. **Consolidate KPI Calculation Routines**:
   - Create pure getter functions:
     - `KhodimMetrics.getTahfizSummary(santriId)` -> `{ progressPct: 85, surah: 'Al-Mulk' }`
     - `KhodimMetrics.getPoinSummary(santriId)` -> `{ totalPoin: 100, violations: 0 }`
     - `KhodimMetrics.getAttendanceSummary(santriId)` -> `{ hadirPct: 100 }`
     - `KhodimMetrics.getFinanceSummary(santriId)` -> `{ kantinSaldo: 125000, unbilledTagihan: 0 }`
3. **Modular CSS Variables**:
   - Standardize `:root` tokens to incorporate the approved `#0E5B5B` teal palette and shadow elevations alongside legacy classes.

---

## 11. High-Risk Areas & Protection Constraints

> [!CAUTION]
> The following areas contain critical dependencies and must **NOT** be modified during early UI adaptation phases:

1. **Apps Script Transport & Session Security** (Lines 14890–15220):
   - Modifying JSONP / postMessage / token storage will break authentication across live tenant deployments.
2. **Spreadsheet Header Mapping & Mutators** (`submitFormSantri`, `submitFormPegawai`, `submitBayarTagihan`):
   - Modifying payload keys will cause silent write errors in Google Sheets.
3. **Master Control Plane & Multi-Tenant Provisioning** (Lines 29000+):
   - Core tenant routing and billing tier enforcement.
4. **Print / Export Templates** (Lines 26500+):
   - Complex inline CSS for physical paper formatting (Rapor & Kuitansi).

---

## 12. Recommended Implementation Sequence

To safely introduce the mobile Golden Screen UI without risking legacy desktop regressions, the following sequence is recommended for subsequent engineering phases:

```text
Phase 1: Domain Logic Extraction (Pure JS helper library for KPI summaries)
   ↓
Phase 2: CSS Design Tokens Unification (Khodim Teal Palette & Custom Shadows)
   ↓
Phase 3: Mobile Shell Component Scaffolding (Isolated container in DOM)
   ↓
Phase 4: Viewport Adapter Engine (CSS media query / container query switching)
   ↓
Phase 5: Component Data Binding (Binding extracted domain metrics to Mobile UI)
   ↓
Phase 6: Desktop + Mobile Cross-Verification & Acceptance Testing
```

---

## 13. Proposed Component Architecture (Unified Target)

```text
docs/design/mobile/
├── golden-screen/
│   ├── golden-screen-v1.png          [Visual Source of Truth]
│   ├── README.md                     [Approved Specs]
│   ├── stitch-source-v1.zip          [Archived Source]
│   └── prototype/                    [Reference Implementation]
├── design-language/
│   └── KHODIM_MOBILE_DESIGN_LANGUAGE_v0.1.md [Design System Tokens]
└── FRONTEND_UI_FORENSIC_AUDIT_v1.0.md        [This Forensic Document]
```

---

## 14. Open Questions & Architectural Clarifications

1. **Role Context for Mobile Experience**:
   - *Question*: Is the Mobile Golden Screen v1.0 exclusively for the **Wali Santri** role, or should ustadz/pegawai also see an adapted variation of this dashboard?
   - *Recommendation*: Maintain Golden Screen v1.0 as the primary Wali Santri view, with role-based feature gating for service tiles.
2. **Single-Child vs Multi-Child Wali Santri**:
   - *Observation*: The Student Identity Card includes a right-facing chevron.
   - *Clarification*: When a guardian has multiple children enrolled in the same pesantren, clicking the chevron should open a bottom-sheet student switcher.

---

**End of Forensic Audit Report v1.0**  
*No source code was modified. Execution halted as required.*
