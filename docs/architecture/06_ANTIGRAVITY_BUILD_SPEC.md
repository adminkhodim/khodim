# Khodim.id --- Antigravity Build Specification

## Internal Build Contract v1.0

**Purpose:** official context/brief for Antigravity IDE to implement the
audited Gemini Canvas prototype as a maintainable Next.js frontend.

**Authoritative inputs:** - `01_UI_REFERENCE.md` -
`02_PRODUCT_MODULES.md` - `03_ROUTE_MAP.md` -
`04_COMPONENT_ARCHITECTURE.md` - `05_STATE_INTERACTION_MAP.md` -
`ARCHITECTURE_CHECKPOINT.md`

------------------------------------------------------------------------

# 1. Mission

Build the **Khodim.id** frontend from the approved UI/UX prototype.

The task is NOT to mechanically convert `index.html`.

The task is to preserve the approved UX intent while replacing prototype
implementation with a clean Next.js architecture.

Core principle:

> Preserve UX intent, not prototype implementation.

------------------------------------------------------------------------

# 2. Non-Negotiable Rules

## 2.1 Product name

Use:

``` text
Khodim.id
```

Do not use KHODIM EDU in new implementation.

## 2.2 Do not invent business rules

If a requirement is not established by the source contracts:

``` text
DO NOT GUESS.
```

Mark it as:

``` text
OPEN
CANDIDATE
NEEDS PRODUCT DECISION
```

## 2.3 Do not mechanically port prototype implementation

Never reproduce: - `onclick` - `document.getElementById` -
`style.display` - DOM-driven routing - hardcoded production records -
giant single-page HTML - direct DOM mutation

Translate them into React architecture.

## 2.4 Do not connect UI directly to Supabase

Target:

``` text
Page
 ↓
Feature
 ↓
Service / Query
 ↓
Data Adapter
 ↓
Backend
```

For Wave 1:

``` text
Page
 ↓
Feature
 ↓
Mock Service
 ↓
Typed Mock Data
```

------------------------------------------------------------------------

# 3. Target Stack

Use the existing project stack where already established.

Target architecture:

``` text
Next.js
React
TypeScript
Tailwind / existing approved styling strategy
```

Backend is NOT part of the first implementation milestone.

Do not add major infrastructure dependencies unless required and
justified.

------------------------------------------------------------------------

# 4. Target Directory

Use a structure equivalent to:

``` text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── forgot-password/
│   │
│   ├── onboarding/
│   │   └── institution/
│   │
│   └── app/
│       ├── dashboard/
│       ├── kesantrian/
│       ├── kepegawaian/
│       ├── akademik/
│       ├── keuangan/
│       ├── akuntansi/
│       ├── pengumuman/
│       ├── laporan/
│       ├── pimpinan/
│       └── pengaturan/
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── navigation/
│   ├── tables/
│   └── forms/
│
├── features/
│   ├── dashboard/
│   ├── students/
│   ├── admissions/
│   ├── dormitories/
│   ├── schedules/
│   ├── attendance/
│   ├── health/
│   ├── leave/
│   ├── violations/
│   ├── alumni/
│   ├── employees/
│   ├── academics/
│   ├── finance/
│   ├── accounting/
│   ├── notifications/
│   ├── reporting/
│   └── settings/
│
├── lib/
│   ├── navigation/
│   ├── permissions/
│   ├── services/
│   └── utils/
│
├── mocks/
├── types/
└── config/
```

Adapt only when the existing repository has an established equivalent
that is cleaner and consistent.

------------------------------------------------------------------------

# 5. Build Order

Implement in this order.

## Phase A --- Foundation

1.  Design tokens
2.  typography
3.  global surfaces
4.  UI primitives
5.  AppShell
6.  Sidebar
7.  Header
8.  Breadcrumb
9.  navigation registry
10. route metadata

Do not start with business pages.

------------------------------------------------------------------------

## Phase B --- Routing

Implement:

``` text
/auth/login
/auth/forgot-password
/onboarding/institution

/app
/app/dashboard
```

Then establish module routes from `03_ROUTE_MAP.md`.

Every route must render independently.

------------------------------------------------------------------------

## Phase C --- Core UI Patterns

Implement and stabilize:

``` text
Button
Input
Select
Badge
Card
StatCard
DataTable
Toolbar
FilterBar
Pagination
Modal
Drawer
Tabs
ViewSwitcher
Toast
ConfirmDialog
Skeleton
EmptyState
ErrorState
PermissionDenied
PageHeader
Breadcrumb
```

Before duplicating any pattern, inspect existing components.

------------------------------------------------------------------------

# 6. App Shell Requirements

Implement:

``` text
AppShell
├── Sidebar
├── Header
└── Main
```

Sidebar: - persistent on desktop - drawer on mobile - active route
state - expandable groups - permission-aware navigation

Header: - mobile menu - breadcrumb - notification - user menu - logout

Page header: - title - subtitle - contextual actions

The visual reference specifies approximately 270px sidebar and 72px
header.

------------------------------------------------------------------------

# 7. Navigation Registry

Create one declarative source of truth.

Concept:

``` ts
type NavigationItem = {
  label: string
  href: string
  module: string
  icon?: string
  permission?: string
  children?: NavigationItem[]
}
```

Use it to derive: - sidebar - breadcrumb - page title - page subtitle -
permission requirements

Do not hardcode the same navigation metadata in multiple places.

------------------------------------------------------------------------

# 8. Route Contract

Use the approved route map.

Core examples:

``` text
/app/dashboard

/app/kesantrian/santri
/app/kesantrian/penerimaan
/app/kesantrian/asrama
/app/kesantrian/jadwal
/app/kesantrian/absensi
/app/kesantrian/kesehatan
/app/kesantrian/perizinan
/app/kesantrian/pelanggaran
/app/kesantrian/alumni
/app/kesantrian/laporan

/app/kepegawaian/pegawai
/app/kepegawaian/struktur
/app/kepegawaian/absensi
/app/kepegawaian/cuti
/app/kepegawaian/laporan

/app/akademik/tahfidz
/app/akademik/sorogan
/app/akademik/diniyah
/app/akademik/ujian
/app/akademik/rapor
/app/akademik/laporan

/app/keuangan/tagihan
/app/keuangan/uang-saku
/app/keuangan/donasi
/app/keuangan/penggajian
/app/keuangan/pengeluaran
/app/keuangan/laporan

/app/akuntansi/jurnal
/app/akuntansi/buku-besar
/app/akuntansi/laba-rugi
/app/akuntansi/neraca
/app/akuntansi/arus-kas

/app/pengumuman
/app/pengumuman/buat
/app/pengumuman/notifikasi
/app/pengumuman/template
/app/pengumuman/riwayat

/app/laporan
/app/pimpinan

/app/pengaturan/pengguna
/app/pengaturan/peran
/app/pengaturan/pesantren
/app/pengaturan/langganan
/app/pengaturan/backup
```

------------------------------------------------------------------------

# 9. Design System

Implement the approved tokens from `01_UI_REFERENCE.md`.

Typography: - Plus Jakarta Sans for display - Inter for body

Primary:

``` text
#006948
```

Primary container:

``` text
#00855D
```

Surface:

``` text
#F5FBF5
```

Do not silently change the palette.

Dashboard: - retain approved dark visual treatment - do not spread
dashboard dark styling to other modules

------------------------------------------------------------------------

# 10. Dashboard

Implement the dashboard first after foundation.

Required surface:

``` text
Dashboard
├── Total Santri
├── Kehadiran Subuh
├── Tagihan Lunas
├── Izin Pending
├── Chart Area
├── Approval Card
└── Recent Activity
```

Dashboard should use mock data.

Required states: - skeleton - loaded - empty where applicable - error
where applicable

Dashboard dark visual treatment is locked by Architecture Checkpoint.

------------------------------------------------------------------------

# 11. Data Santri

This is the first major operational feature.

Required UX:

``` text
PageHeader
 ↓
Search / Filter Toolbar
 ↓
Master Table
 ↓
Pagination

+

Detail Panel
```

Detail should support the UI evidence from the prototype: - identity -
NIS - class - dorm/room - status - personal information - guardian -
relevant history

Do not invent additional business fields merely because they are common
in other systems.

Use mock typed data.

------------------------------------------------------------------------

# 12. Master-Detail Pattern

Implement reusable master-detail behavior.

State:

``` ts
selectedRecordId
detailOpen
```

Interaction:

``` text
row click
→ select
→ detail open
```

Desktop: - side detail panel

Mobile: - drawer/detail route as appropriate

Do not use DOM display toggling.

------------------------------------------------------------------------

# 13. Admissions

Implement: - applicant table - status badge - applicant detail -
verification action - admission stats - registration wave -
source/origin statistics

Observed statuses:

``` text
Pending
Terverifikasi
Lulus
Tidak Lulus
```

The frontend may demonstrate transitions with mock services.

Do not define final admission business rules.

------------------------------------------------------------------------

# 14. Other Kesantrian Features

Implement progressively:

``` text
Asrama
Jadwal
Absensi
Kesehatan
Perizinan
Pelanggaran
Alumni
```

Use the feature/component contract.

Do not overbuild domain logic during UI migration.

------------------------------------------------------------------------

# 15. Schedule

Implement view switching:

``` text
Daily
Weekly
Monthly
Yearly
```

Preserve selected context and filters where practical.

Create reusable:

``` text
ScheduleToolbar
DailySchedule
WeeklySchedule
MonthlyCalendar
YearlyCalendar
ScheduleEvent
```

------------------------------------------------------------------------

# 16. Approval UI

Implement shared approval presentation:

``` text
LeaveApprovalCard
ApprovalActions
```

The generic UI can expose: - approve - reject

But do not hardcode a universal business lifecycle into every domain.

------------------------------------------------------------------------

# 17. Finance and Accounting

Implement the UI surfaces separately.

Finance:

``` text
Tagihan
Uang Saku
Donasi
Penggajian
Pengeluaran
Laporan
```

Accounting:

``` text
Jurnal
Buku Besar
Laba Rugi
Neraca
Arus Kas
```

Use mock data only.

Do not implement accounting calculations unless explicitly specified by
a later product contract.

------------------------------------------------------------------------

# 18. Reporting

Implement `/app/laporan` as a cross-domain reporting shell.

Required shared components:

``` text
ReportSelector
ReportViewer
ReportFilters
ReportExport
```

Report calculation logic is outside this build spec.

------------------------------------------------------------------------

# 19. Pimpinan

Implement as a distinct persona-oriented surface.

It should emphasize: - executive summary - reports - approval

Do not make it a copy of Admin dashboard with hidden controls.

------------------------------------------------------------------------

# 20. Settings

Implement the shell for: - users - roles - institution - subscription -
backup/security

Permission editing may use mock data.

Do not claim that frontend permission changes provide security.

------------------------------------------------------------------------

# 21. State Rules

Every data-driven feature must support:

``` text
idle
loading
success
empty
error
```

Mutations:

``` text
submitting
success
error
```

Tables:

``` text
searchQuery
filters
sort
page
pageSize
selectedRows
```

Forms: - controlled state - validation - submit state - success/error
feedback

------------------------------------------------------------------------

# 22. UX Feedback

Use:

``` text
Skeleton
EmptyState
ErrorState
Toast
ConfirmDialog
```

Toast types:

``` text
success
info
warning
error
```

Do not use toast as the only feedback for critical financial or
destructive operations.

------------------------------------------------------------------------

# 23. Mock Service Architecture

Create typed mock service boundaries.

Example:

``` ts
getStudents()
getStudentById(id)
searchStudents(params)

getDashboardSummary()
getLeaveRequests()
approveLeave(id)
rejectLeave(id)
```

The exact service list can grow with features.

Important:

``` text
Component
→ Feature action
→ Service
→ Mock implementation
```

not:

``` text
Component
→ hardcoded array
```

------------------------------------------------------------------------

# 24. Permission Architecture for Wave 1

Implement an abstraction such as:

``` ts
can(permission)
```

or equivalent.

For Wave 1: - permission data may be mocked - navigation may respond to
mock permissions - protected actions should have explicit permission
checks

But do not claim this is final security.

Backend/RLS will become the authoritative enforcement layer later.

------------------------------------------------------------------------

# 25. Responsive Requirements

Desktop:

``` text
Sidebar persistent
Main fluid
```

Mobile:

``` text
Sidebar drawer
Header compact
Tables horizontally scrollable or transformed
Detail panels become drawer/modal/route
```

Do not simply shrink desktop layouts until unusable.

------------------------------------------------------------------------

# 26. Accessibility

Required baseline: - keyboard-accessible controls - visible focus -
semantic buttons/links - labels for inputs - dialog semantics -
accessible table headers - sufficient text/background contrast -
meaningful empty/error states

Do not replace semantic controls with clickable `div`s.

------------------------------------------------------------------------

# 27. Performance Rules

Avoid: - rendering every module's page into one DOM tree - loading every
module component on initial route - unnecessary global state - duplicate
data fetching - giant client components

Use route-level and feature-level composition.

------------------------------------------------------------------------

# 28. Definition of Done --- Wave 1

Wave 1 is complete only when:

### Architecture

-   [ ] route-driven navigation works
-   [ ] no prototype DOM routing remains
-   [ ] components are layered
-   [ ] mock service boundary exists
-   [ ] types are explicit

### UI

-   [ ] visual hierarchy matches reference
-   [ ] typography matches
-   [ ] approved tokens are used
-   [ ] dashboard dark treatment is preserved
-   [ ] responsive shell works

### Interaction

-   [ ] navigation
-   [ ] search
-   [ ] filters
-   [ ] table
-   [ ] master-detail
-   [ ] modal/drawer
-   [ ] loading
-   [ ] empty
-   [ ] error
-   [ ] toast
-   [ ] permission denied

### Quality

-   [ ] no `onclick`
-   [ ] no `document.getElementById` for application behavior
-   [ ] no `style.display` routing
-   [ ] no hardcoded production records
-   [ ] no direct UI → Supabase
-   [ ] no invented business rules

------------------------------------------------------------------------

# 29. Implementation Sequence for Antigravity

Execute sequentially.

``` text
STEP 01
Read all six contracts.

STEP 02
Inspect existing repository.

STEP 03
Produce an implementation plan before editing.

STEP 04
Build design tokens.

STEP 05
Build UI primitives.

STEP 06
Build AppShell.

STEP 07
Build navigation registry + route metadata.

STEP 08
Implement auth/onboarding shell.

STEP 09
Implement dashboard.

STEP 10
Implement Data Santri.

STEP 11
Implement remaining Kesantrian surfaces.

STEP 12
Implement remaining modules progressively.

STEP 13
Run visual and functional parity audit.

STEP 14
Fix architecture violations.

STEP 15
Stop before introducing production database rules.
```

------------------------------------------------------------------------

# 30. Required Antigravity Behavior

Before editing code:

1.  inspect repository
2.  identify existing Next.js structure
3.  identify existing dependencies
4.  identify reusable components
5.  compare with the six contracts
6.  report conflicts before making architectural changes

If the existing repository contradicts a contract:

``` text
DO NOT silently choose.
```

Report:

``` text
CONFLICT
Current:
Approved:
Impact:
Recommended resolution:
```

Then wait for a decision when the conflict materially changes
architecture or UX.

------------------------------------------------------------------------

# 31. Final Build Principle

The prototype is not the architecture.

The prototype is the **UX reference**.

The contracts define the architecture.

Antigravity implements the architecture.

``` text
Gemini Canvas
   ↓
UI/UX Evidence
   ↓
Contracts 01–05
   ↓
Architecture Checkpoint
   ↓
Antigravity Build Spec
   ↓
Next.js Implementation
   ↓
Mock Functional Product
   ↓
Future Backend Contract
```

Do not skip the contract layer.
