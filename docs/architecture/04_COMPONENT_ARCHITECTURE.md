# Khodim.id --- Component Architecture

## Internal Contract v1.0

## 1. Architecture Principle

Components must be organized by responsibility, not by the order in
which they appear in `index.html`.

## 2. Component Layers

``` text
Layer 1 — Primitives
Layer 2 — Shared UI Patterns
Layer 3 — Domain Components
Layer 4 — Feature/Page Composition
Layer 5 — Route/Page
```

## 3. Layer 1 --- UI Primitives

``` text
Button
Input
Select
Textarea
Checkbox
Radio
Switch
Avatar
Icon
Badge
Tooltip
Divider
Spinner
Skeleton
```

These components should not know business rules.

## 4. Layer 2 --- Shared Patterns

``` text
Card
StatCard
DataTable
DataTableToolbar
FilterBar
Pagination
Modal
Drawer
Tabs
ViewSwitcher
Toast
ConfirmDialog
EmptyState
ErrorState
LoadingState
PermissionDenied
PageHeader
Breadcrumb
```

## 5. Layer 3 --- Layout

``` text
AppShell
Sidebar
SidebarNav
SidebarNavGroup
Header
MobileSidebar
NotificationButton
UserMenu
```

## 6. Layer 4 --- Domain Components

### Students

``` text
SantriTable
SantriRow
SantriFilters
SantriDetailPanel
SantriIdentity
SantriAcademicInfo
SantriPersonalInfo
SantriGuardianInfo
SantriQuickStats
```

### Admissions

``` text
ApplicantTable
ApplicantStatusBadge
AdmissionStats
RegistrationWaveCard
AdmissionSourceStats
VerificationAction
```

### Dormitory

``` text
DormitoryStats
DormitoryList
RoomList
OccupancyCard
RoomAssignment
```

### Schedule

``` text
ScheduleToolbar
DailySchedule
WeeklySchedule
MonthlyCalendar
YearlyCalendar
ScheduleEvent
```

### Attendance

``` text
AttendanceStats
AttendanceTable
AttendanceFilters
AttendanceInput
AttendanceSummary
```

### Leave

``` text
LeaveRequestTable
LeaveRequestDetail
LeaveApprovalCard
ApprovalActions
```

### Violations

``` text
ViolationTable
ViolationDetail
ViolationSeverityBadge
ViolationHistory
```

### Alumni

``` text
AlumniTable
AlumniProfile
AlumniStatus
```

### Employees

``` text
EmployeeTable
EmployeeProfile
OrganizationChart
EmployeeAttendance
EmployeeLeave
```

### Academics

``` text
TahfidzRecord
SoroganRecord
DiniyahRecord
ExamTable
AssessmentTable
ReportCard
```

### Finance

``` text
InvoiceTable
InvoiceStatus
WalletSummary
DonationTable
PayrollTable
ExpenseTable
```

### Accounting

``` text
JournalTable
LedgerTable
IncomeStatement
BalanceSheet
CashFlowStatement
```

### Communication

``` text
AnnouncementComposer
AudienceSelector
MessageTemplate
NotificationHistory
```

### Reporting

``` text
ReportSelector
ReportViewer
ReportFilters
ReportExport
```

## 7. Feature Folder Structure

Recommended:

``` text
src/features/
├── dashboard/
├── students/
├── admissions/
├── dormitories/
├── schedules/
├── attendance/
├── health/
├── leave/
├── violations/
├── alumni/
├── employees/
├── academics/
├── finance/
├── accounting/
├── notifications/
├── reporting/
└── settings/
```

Each feature may contain:

``` text
feature/
├── components/
├── hooks/
├── schemas/
├── types/
├── services/
├── mocks/
└── index.ts
```

## 8. Page Composition Rule

Page components compose features. They should not contain low-level
business logic.

Example:

``` tsx
<SantriPage>
  <PageHeader />
  <SantriToolbar />
  <SantriTable />
  <SantriDetailPanel />
</SantriPage>
```

## 9. Data Access Rule

Do not:

``` text
UI component → Supabase directly
```

Prefer:

``` text
Page
 ↓
Feature service / query
 ↓
Data adapter
 ↓
Backend
```

This allows:

``` text
Mock Data
→ Service Contract
→ Supabase
```

without rewriting UI.

## 10. State Ownership

-   global UI state → app/layout level
-   page filter state → page/feature level
-   selected record → feature level
-   form state → form component
-   server data → query/data layer
-   permission → authorization layer

## 11. Component Reuse Rule

Create a shared component only when: - the pattern appears more than
once, or - the pattern is a foundational UI primitive, or - consistency
is materially important.

Do not abstract purely to reduce file count.

## 12. Anti-Patterns

Do not reproduce: - one giant `Dashboard.tsx` - one giant `page.tsx` for
an entire module - inline business logic in JSX - direct DOM queries -
inline `onclick` - hardcoded production data - module-specific copies of
shared UI primitives

## 13. Antigravity Rule

Before creating a new component, inspect: 1. shared primitives 2. shared
patterns 3. existing feature components

Reuse before duplicating.
