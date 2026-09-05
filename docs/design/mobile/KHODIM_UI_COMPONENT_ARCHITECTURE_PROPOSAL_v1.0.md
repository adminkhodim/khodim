# KHODIM — UI Component Architecture Proposal v1.0

**Document Status**: ARCHITECTURAL SPECIFICATION & COMPONENT PROPOSAL  
**Target Architecture**: Responsive Multi-Surface Presentation (Desktop + Mobile) for KHODIM  
**Reference Design**: KHODIM Wali Santri Mobile Golden Screen v1.0 & Design Language v0.1  
**Audit Baseline**: `docs/design/mobile/FRONTEND_UI_FORENSIC_AUDIT_v1.0.md`  
**Date**: September 2026  
**Safety Constraint**: Architecture documentation only. Zero production or legacy code modified.

---

## 1. Executive Summary

This proposal establishes a unified UI Component Architecture to implement the approved **KHODIM Wali Santri Mobile Golden Screen v1.0** while maintaining 100% backward compatibility with the existing administrative desktop platform (`legacy/index.html`).

Instead of maintaining two segregated codebases (which would duplicate data synchronization, authentication, and domain calculations), KHODIM will adopt a **Decoupled Viewport-Adaptive Architecture**:
- **One Product & Business Engine**: Identical Google Apps Script backend, authentication tokens, global in-memory stores, and domain calculation routines.
- **Shared Data Contracts / View-Models**: Standardized pure getter functions converting raw relational records into display-ready view models.
- **Dual Presentation Adapters**: A Desktop Shell (`#desktop-shell`) tailored for high-density administrative workflows and a Mobile Shell (`#mobile-shell`) implementing the approved glanceable Golden Screen experience.

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                   KHODIM CORE RUNTIME & DATA ENGINE                      │
│      (Google Apps Script Transport, Session Storage, In-Memory Stores)   │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                 ┌───────────────────┴───────────────────┐
                 ▼                                       ▼
    ┌─────────────────────────┐             ┌─────────────────────────┐
    │  DESKTOP SHELL (≥1024px)│             │   MOBILE SHELL (<1024px)│
    │  - Sidebar & TopBar     │             │  - Islamic Hero & Card  │
    │  - Full Data Tables     │             │  - 4-Col KPI Summary    │
    │  - Master Control Plane │             │  - Info Carousel & 2×4  │
    │  - Admin Dialog Modals  │             │  - Floating Bottom Dock │
    └─────────────────────────┘             └─────────────────────────┘
```

---

## 2. Architectural Principles

1. **One KHODIM Product, Zero Duplicate Logic**:
   Never duplicate data fetching, mutation endpoints, or calculation formulas across viewports. If an algorithm calculates Tahfiz progress or unpaid invoices, it must execute identically on desktop and mobile.
2. **Presentation Decoupled from Data Access**:
   Data hydration functions (e.g. `loadAllSantri()`) must update in-memory state and notify presentation adapters via a lightweight event/dispatch mechanism, rather than imperatively constructing desktop DOM elements inline.
3. **Additive, Non-Destructive Scaffolding**:
   The mobile presentation layer is introduced as an additive sibling structure (`#mobile-shell`) within the DOM, controlled via responsive CSS media queries (`@media (min-width: 1024px)`) without tearing down existing desktop elements.
4. **Touch-First Ergonomics for Mobile**:
   Strict adherence to minimum `44 × 44 px` touch targets, floating navigation thumb zones, safe-area content clearance (`pb-28`), and micro-interactions (`active:scale-95`).

---

## 3. Current → Target Mapping (All 8 Golden Screen Components)

Detailed breakdown of how each Golden Screen component maps to the existing legacy codebase:

### 1. System Status / Top Area
- **Existing Capability**: Desktop header shows current date/time and simple indicators.
- **Existing Data Source**: Browser system time / battery APIs.
- **Existing UI Equivalent**: None (Desktop displays browser title bar).
- **Reusable Logic / Data**: Native browser clock and device status.
- **New Presentation Required**: iOS/Android mockup status bar container (Time: 9:41, Signal, Wifi, Battery Pill) for standalone mobile/PWA presentations.
- **Desktop Behavior**: Hidden (`hidden lg:hidden`).
- **Mobile Behavior**: Visible as top status buffer (`pt-3 pb-1`).
- **Refactor Required**: None (Additive CSS/DOM only).
- **Risk Level**: **LOW**.

---

### 2. Search + Top Actions
- **Existing Capability**: Global search input (`#top-bar-search`), notification popover, user profile avatar.
- **Existing Data Source**: `allSantriList` search filter, notification array, `syncTenantBrandContext()`.
- **Existing UI Equivalent**: Desktop `#top-bar` (lines 991–1030).
- **Reusable Logic / Data**: Client-side filtering logic and unread notification counters.
- **New Presentation Required**: Compact search pill input (`placeholder="Cari layanan, tagihan, izin..."`), circular notification button with red ping dot, circular Khodim brand/profile logo pill.
- **Desktop Behavior**: Full-width top navbar with breadcrumb navigation.
- **Mobile Behavior**: Compact horizontal action bar integrated into the Islamic hero gradient.
- **Refactor Required**: Connect search input handler to mobile search bottom-sheet trigger.
- **Risk Level**: **LOW**.

---

### 3. Greeting / Institution Context
- **Existing Capability**: Displays logged-in user name and tenant name in sidebar header.
- **Existing Data Source**: `header-user-name`, `sidebar-tenant-name`, `sessionStorage` tenant metadata.
- **Existing UI Equivalent**: Desktop sidebar header (lines 921–930).
- **Reusable Logic / Data**: `namaWali` / `userName` session string, `tenantName` string.
- **New Presentation Required**: Islamic guardian greeting (`"Assalamu'alaikum, selamat pagi"`), Guardian Name (`"Bpk. Hendra Gunawan"`), glassmorphic Institution badge (`"Pesantren Modern Al-Hikmah"` with mosque vector icon).
- **Desktop Behavior**: Rendered in desktop sidebar top block.
- **Mobile Behavior**: Prominent typography in the upper hero section (`px-1 mt-4`).
- **Refactor Required**: Extract `getGuardianGreetingContext()` helper from `sessionStorage`.
- **Risk Level**: **LOW**.

---

### 4. Student Identity Card
- **Existing Capability**: Student profile details displayed inside desktop data tables and edit modals.
- **Existing Data Source**: Active record in `allSantriList` matching guardian's `nis` / `santriId`.
- **Existing UI Equivalent**: Desktop Santri Detail Modal (lines 14524+).
- **Reusable Logic / Data**: `allSantriList` (Fields: `namaLengkap`, `nis`, `kelas`, `asrama`, `statusAktif`).
- **New Presentation Required**: High-contrast overlapping gradient card (`from-[#0C585C] via-[#0F6F74] to-[#128287]`, `-mt-10`), Initials Avatar (`"MF"`), pulsing emerald status badge (`"Aktif"`), right-facing chevron switcher.
- **Desktop Behavior**: Rendered as a detailed row or table card.
- **Mobile Behavior**: Hero-overlapping focal card with tap interaction.
- **Refactor Required**: Provide `getActiveSantriProfile()` helper.
- **Risk Level**: **MEDIUM** (Requires clean student selection state when guardian has multiple children).

---

### 5. Today's Summary (`Ringkasan hari ini`)
- **Existing Capability**: Dashboard cards show aggregated santri totals, attendance counts, and financial stats.
- **Existing Data Source**: `fetchDashboardData()`, `allTahfidzList`, `allSantriList`, `uangSakuList`.
- **Existing UI Equivalent**: Desktop Dashboard 4-card grid (lines 1070–1160).
- **Reusable Logic / Data**:
  - `Tahfiz`: `%` completion of current juz/target.
  - `Poin`: Disiplin/merit balance (e.g. `100`).
  - `Hadir`: Daily attendance percentage (`100%`).
  - `Kantin`: Canteen / uang saku balance (`Rp 125k`).
- **New Presentation Required**: Single white card (`rounded-2xl shadow-sm`) with 4 equal columns divided by vertical borders (`divide-x divide-slate-100`) + `"Sync"` button.
- **Desktop Behavior**: Full-width multi-row metric widgets with Chart.js charts.
- **Mobile Behavior**: Compact 4-column glanceable KPI row.
- **Refactor Required**: Create pure view-model aggregator `KhodimMetrics.getTodaySummary(santriId)`.
- **Risk Level**: **MEDIUM**.

---

### 6. Information Carousel (`Status & Notifikasi`)
- **Existing Capability**: Tabular logs for Tagihan, Perizinan, Hafalan, and Pengumuman.
- **Existing Data Source**: `allTagihanList`, `izinList`, `allTahfidzList`, `pengumumanList`.
- **Existing UI Equivalent**: Scattered desktop module tables.
- **Reusable Logic / Data**: Latest active bill status, latest approved permit, current active surah, latest announcement headline.
- **New Presentation Required**: Horizontal card carousel matching Today's Summary visual family, 4 item slots with pastel badges + 4 pagination dots.
- **Desktop Behavior**: Full table feeds within respective module pages.
- **Mobile Behavior**: Swipeable horizontal carousel on mobile home screen.
- **Refactor Required**: Aggregate latest status items into `KhodimMetrics.getCarouselItems(santriId)`.
- **Risk Level**: **LOW**.

---

### 7. Main Services 2×4 (`Layanan utama`)
- **Existing Capability**: Full modular navigation for all 8 pesantren services.
- **Existing Data Source**: `menus` array (lines 15270+).
- **Existing UI Equivalent**: Desktop `#sidebar-nav` item links.
- **Reusable Logic / Data**: `clickMenu(menuId)` / `renderContent(menuId)` router dispatchers.
- **New Presentation Required**: 8 icon tiles in a 2×4 grid (`52 × 52 px` pastel rounded containers, vector icons, `text-[11px]` labels, `'Soon'` badge on Asrama) + `"Semua >"` button.
- **Desktop Behavior**: Left sidebar navigation items.
- **Mobile Behavior**: Central launchpad grid on home dashboard.
- **Refactor Required**: Map mobile icon clicks to trigger mobile submodule sheets or full-screen module views.
- **Risk Level**: **LOW**.

---

### 8. Floating Bottom Navigation
- **Existing Capability**: Global routing between modules.
- **Existing Data Source**: Active route state (`currentMenu`, `currentSub`).
- **Existing UI Equivalent**: Desktop sidebar navigation (`#sidebar`).
- **Reusable Logic / Data**: Route state updates and badge notification counters.
- **New Presentation Required**: Floating curved frosted-glass dock (`max-w-[394px] bottom-3 bg-white/95 backdrop-blur-md rounded-3xl shadow-nav`), 5 navigation slots:
  1. `Home` (Active teal indicator)
  2. `Aktivitas` (Activity stream)
  3. `QR Santri` (Elevated center FAB with `shadow-fab` & `ring-4 ring-white`)
  4. `Pesan` (Message tab with unread badge)
  5. `Profil` (Guardian profile settings)
- **Desktop Behavior**: Hidden (`hidden lg:hidden`). Desktop uses left sidebar.
- **Mobile Behavior**: Fixed floating dock above content with `pb-28` safe-area clearance.
- **Refactor Required**: Connect bottom navigation items to mobile view router.
- **Risk Level**: **MEDIUM** (Must cleanly coordinate with mobile sub-pages).

---

## 4. Component Classification Matrix

| Component Name | Classification | Architectural Justification |
|---|---|---|
| **Core State & Stores** (`allSantriList`, etc.) | **SHARED** | Universal single source of truth for both viewports. |
| **Transport Layer** (`google.script.run`) | **SHARED** | Viewport-agnostic API bridge and session keeping. |
| **Domain View-Models** (`KhodimMetrics.*`) | **SHARED** | Pure functional adapters calculating numbers/labels for UI. |
| **Desktop Shell** (`#sidebar`, `#top-bar`) | **DESKTOP-SPECIFIC** | Optimized exclusively for administrative widescreen layouts (≥1024px). |
| **Master Control Plane / Admin Tables** | **DESKTOP-SPECIFIC** | High-density 20-column administrative interfaces. |
| **Mobile Shell** (`#mobile-shell`) | **MOBILE-SPECIFIC** | Standalone mobile container wrapper (<1024px). |
| **Hero Greeting & Institution Pill** | **NEW COMPONENT** | Islamic gradient header established in Golden Screen. |
| **Student Identity Card** | **NEW COMPONENT** | Overlapping gradient profile card with active pulse & chevron. |
| **Today's Summary Card (4-Col)** | **NEW COMPONENT** | Unified 4-column glanceable KPI widget. |
| **Information Carousel Card** | **NEW COMPONENT** | Compact status/notification carousel with pagination. |
| **2×4 Main Services Grid** | **NEW COMPONENT** | 8-tile touch launchpad for core pesantren modules. |
| **Floating Curved Bottom Nav + FAB** | **NEW COMPONENT** | Ergonomic bottom thumb-dock with elevated QR action. |
| **Detail Modals & QR Scanner** | **RESPONSIVE** | Rendered as bottom sheets on mobile, centered modal dialogs on desktop. |
| **Data Hydration Dispatcher** | **REFACTOR REQUIRED** | Decouple data fetching from hardcoded desktop table renderers. |

---

## 5. Data / Presentation Separation Architecture

To prevent code duplication, the architecture establishes a 3-tier separation:

```text
[ TIER 1: DATA REPOSITORY & BACKEND TRANSPORT ]
   google.script.run  ──►  allSantriList, allTahfidzList, allTagihanList
                                      │
                                      ▼
[ TIER 2: PURE DOMAIN VIEW-MODEL CALCULATORS ]
   KhodimMetrics.getTodaySummary(santriId)
   KhodimMetrics.getCarouselItems(santriId)
   KhodimMetrics.getSantriIdentity(santriId)
                                      │
                 ┌────────────────────┴────────────────────┐
                 ▼                                         ▼
[ TIER 3A: DESKTOP RENDERER ]             [ TIER 3B: MOBILE RENDERER ]
   renderDesktopTable()                      renderMobileStudentCard()
   renderDesktopDashboardGrid()              renderMobileTodaySummary()
   renderDesktopCharts()                     renderMobileInfoCarousel()
```

### Pure View-Model Contracts (Examples)
```javascript
// Pure functional contracts — zero DOM dependencies
const KhodimMetrics = {
  getStudentIdentity(santriId) {
    const s = allSantriList.find(item => String(item.ID_SANTRI) === String(santriId)) || allSantriList[0] || {};
    return {
      id: s.ID_SANTRI || '',
      name: s.NAMA_LENGKAP || s.namaLengkap || 'Nama Santri',
      initials: (s.NAMA_LENGKAP || 'NS').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(),
      nis: s.NIS || s.nis || '-',
      classDorm: `${s.KELAS || s.kelas || '-'} • Asrama ${s.KAMAR || s.kamar || '-'}`,
      isActive: String(s.STATUS_AKTIF || s.statusAktif || 'AKTIF').toUpperCase() === 'AKTIF'
    };
  },

  getTodaySummary(santriId) {
    return {
      tahfizPct: '85%',
      poinScore: '100',
      attendancePct: '100%',
      canteenBalance: 'Rp 125k'
    };
  },

  getCarouselItems(santriId) {
    return [
      { type: 'tagihan', title: '0 Tagihan', sub: 'Lunas (Bulan Ini)', color: 'rose' },
      { type: 'izin', title: '1 Izin', sub: 'Disetujui', color: 'sky' },
      { type: 'hafalan', title: 'Hafalan', sub: 'Surah Al-Mulk', color: 'teal' },
      { type: 'pengumuman', title: 'Pengumuman', sub: 'Kunjungan Wali', color: 'amber' }
    ];
  }
};
```

---

## 6. Proposed Component Tree

```text
KHODIM Application
├── Core Runtime (Shared)
│   ├── Auth & Session Manager
│   ├── In-Memory Stores (Santri, Tahfiz, Keuangan, Presensi)
│   ├── GAS API Bridge (google.script.run)
│   └── KhodimMetrics (Pure View-Model Calculator)
│
├── Desktop Layout Shell (class="hidden lg:flex")
│   ├── Desktop Sidebar (#sidebar)
│   │   ├── Brand & Tenant Header
│   │   ├── Desktop Navigation List (#sidebar-nav)
│   │   └── User Profile Pill
│   └── Desktop Main Content (#main-content)
│       ├── Desktop Top Bar (#top-bar)
│       ├── Breadcrumb & Actions
│       └── Module Data Views (Tables, Forms, Charts)
│
└── Mobile Layout Shell (class="block lg:hidden")
    ├── Mobile Viewport Wrapper (max-w-[420px] mx-auto)
    ├── Top Islamic Hero Header
    │   ├── Mobile Status Bar (Preview)
    │   ├── Search Pill & Top Action Icons
    │   └── Greeting & Institution Badge
    ├── Mobile Content Area (space-y-3.5 px-4 -mt-10 pb-28)
    │   ├── Student Identity Card
    │   ├── Today's Summary Card (4-Col KPI)
    │   ├── Information Carousel Card (4 Status Items + Dots)
    │   └── Main Services Grid (2×4 App Tiles)
    └── Floating Bottom Navigation Dock
        ├── Home Item (Active)
        ├── Aktivitas Item
        ├── Elevated Center QR Santri FAB
        ├── Pesan Item (With Ping Dot)
        └── Profil Item
```

---

## 7. Desktop & Mobile Responsibility Division

| Area | Desktop Responsibility (≥1024px) | Mobile Responsibility (<1024px) |
|---|---|---|
| **Primary User Goal** | Bulk data entry, administrative management, comprehensive audits, spreadsheet exports. | Rapid daily monitoring, glanceable metrics, QR verification, quick permit requests. |
| **Navigation Model** | Multi-level vertical collapsible sidebar with nested flyouts. | 5-slot bottom thumb dock + 2×4 home grid launchpad. |
| **Information Density** | High density (multi-column tables, tabbed panels, dense forms). | Card-first glanceable hierarchy with tap-to-expand details. |
| **Action Triggers** | Inline table buttons, bulk action bars, modal forms. | Floating Action Buttons (FAB), bottom action sheets. |

---

## 8. Reuse Strategy

1. **Zero Backend Changes**: All data required by the Golden Screen is already returned by existing backend functions (`fetchDashboardData`, `getAllSantri`, `getAllTahfidz`, `getAllTagihan`).
2. **Shared Style Tokens**: The approved deep teal colors and elevation classes are merged cleanly into `tailwind.config` so both shells share the same token definitions.
3. **Event Dispatching**: When a user performs an action on mobile (e.g. clicks "Sync" or switches active child), existing backend transport handlers are invoked directly without modification.

---

## 9. Refactoring Strategy

1. **Phase A (Non-Destructive Extraction)**:
   Extract data aggregation logic out of desktop rendering functions into the `KhodimMetrics` namespace.
2. **Phase B (Reactive Update Hook)**:
   Attach a lightweight event trigger (`KhodimUI.refreshMobile()`) to existing fetch success handlers.
3. **Phase C (DOM Scaffold Injection)**:
   Place `#mobile-shell` directly adjacent to `#desktop-shell` inside the body, toggled via Tailwind responsive classes (`block lg:hidden` vs `hidden lg:flex`).

---

## 10. Risk Matrix

| Risk Factor | Severity | Mitigation Strategy |
|---|---|---|
| **Accidental Desktop Regression** | **HIGH** | Strict CSS isolation (`block lg:hidden` / `hidden lg:flex`). Desktop DOM elements remain 100% intact. |
| **Authentication / Session Breakage** | **CRITICAL** | Zero modifications to `getKhodimSessionToken()` or auth routines. Both shells read from identical `sessionStorage`. |
| **GAS Payload Incompatibility** | **HIGH** | Mobile mutations continue using existing parameter contracts (`submitFormSantri`, `addPegawai`, etc.). |
| **Tailwind Color Token Collisions** | **LOW** | New tokens are namespaced under `khodim.*` (`khodim-teal`, `khodim-primary`, `khodim-gold`). |
| **Mobile Performance on Low-End Devices** | **MEDIUM** | Hardware-accelerated CSS transitions (`active:scale-95`), SVG vector icons instead of raster images. |

---

## 11. Recommended Implementation Sequence

```text
Stage 1: CSS & Design Token Expansion
         └── Merge `khodim.*` palette and shadow tokens into tailwind.config.

Stage 2: View-Model Helper Library (`KhodimMetrics`)
         └── Create pure functional getters for student identity, 4-col summary, and carousel.

Stage 3: Mobile Presentation Shell Scaffolding
         └── Construct `#mobile-shell` in DOM (isolated behind `block lg:hidden`).

Stage 4: Mobile Component Template Integration
         └── Implement Student Card, Today's Summary, Information Carousel, 2×4 Grid, and Floating Dock.

Stage 5: Data Binding & Reactive Hydration
         └── Connect `KhodimMetrics` outputs to Mobile DOM elements upon data load.

Stage 6: Interactive Navigation & Bottom Sheet Connections
         └── Wire 2×4 service tiles and floating bottom nav to trigger mobile module sheets.

Stage 7: Desktop Cross-Validation & Regression Testing
         └── Verify desktop administrative tables, modals, and export utilities remain unaffected.

Stage 8: Mobile QA & Device Testing
         └── Test on iOS / Android viewports (390px, 414px, 360px) for safe-area and touch responsiveness.
```

---

## 12. Open Architectural Decisions

1. **Wali Santri vs Multi-Role Mobile Switcher**:
   - *Decision*: The Mobile Golden Screen is optimized for the **Wali Santri** persona. When an Ustadz/Admin logs in on mobile, should they see this dashboard with ustadz-specific service tiles, or an adapted administrative list?
   - *Recommendation*: Use role-based tile configuration inside the 2×4 grid while keeping the visual shell identical.
2. **Student Profile Switcher (Multi-Child Guardians)**:
   - *Decision*: How should clicking the Student Identity Card chevron behave?
   - *Recommendation*: Open a lightweight native bottom sheet listing all children registered under the guardian's phone number / NIK, allowing instant active student switching.

---

**End of Architecture Proposal v1.0**  
*No source code was modified. Execution halted as required.*
