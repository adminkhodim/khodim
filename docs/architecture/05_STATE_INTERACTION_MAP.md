# Khodim.id --- State & Interaction Map

## Internal Contract v1.0

## 1. Purpose

This document translates prototype interactions into explicit
application state instead of DOM mutation.

## 2. Global UI State

``` ts
sidebarOpen
notificationOpen
userMenuOpen
activeModal
toast
```

## 3. Navigation State

Target source of truth:

``` ts
activeRoute
activeModule
breadcrumb
pageTitle
pageSubtitle
pageActions
```

These values should be derived from route metadata whenever possible.

## 4. Common Async State

Every data-driven feature should support:

``` text
idle
loading
success
empty
error
```

Mutation adds:

``` text
submitting
success
error
```

## 5. Table State

``` ts
searchQuery
filters
sort
page
pageSize
selectedRows
```

Recommended lifecycle:

``` text
User input
→ local state
→ query parameters / request
→ loading
→ result
→ empty/error/success
```

## 6. Detail State

For master-detail interfaces:

``` ts
selectedRecordId
detailOpen
```

Interaction:

``` text
Click row
→ set selectedRecordId
→ open detail
→ fetch/render detail
```

Do not use:

``` js
document.getElementById(...).style.display
```

## 7. Data Santri Interaction Map

``` text
Search
→ filter student list

Filter
→ update list

Select row
→ open student detail

Edit
→ open student form

Delete
→ confirmation
→ mutation
→ refresh

More
→ contextual actions
```

## 8. Admission Interaction

``` text
Open applicant
→ detail

Verify
→ confirmation/verification workflow

Approve selection
→ status transition

Reject
→ reason
→ status transition

Export
→ report generation
```

Status values observed in UI: - Pending - Terverifikasi - Lulus - Tidak
Lulus

## 9. Leave / Approval Interaction

Prototype establishes Approve/Reject actions.

Target interaction:

``` text
Pending request
→ open request
→ review
→ Approve OR Reject
→ confirmation where appropriate
→ server mutation
→ activity/audit event
→ UI refresh
```

Do not allow irreversible/destructive actions without an appropriate
confirmation policy.

## 10. Schedule Interaction

``` text
Daily
Weekly
Monthly
Yearly
```

View switch should preserve: - selected date/context - active filters -
current data scope

## 11. Attendance Interaction

``` text
Select date
→ load schedule/attendance scope
→ input attendance
→ validate
→ submit
→ success/error
```

Bulk attendance must have explicit selection and mutation feedback.

## 12. Finance Interaction

### Invoice

``` text
Create
→ validate
→ submit
→ pending
→ success/error
```

### QR

``` text
Open scanner
→ scan
→ resolve target
→ validate
→ payment action
→ result
```

Exact payment business rules remain OPEN.

## 13. Notification Interaction

``` text
Compose
→ choose audience
→ choose/create template
→ preview
→ send
→ delivery status
→ history
```

## 14. Settings Interaction

### Role / Permission

``` text
Open role
→ inspect permissions
→ edit
→ validate
→ save
→ success/error
```

Frontend permission changes must not be treated as the security
boundary.

## 15. Toast Contract

Toast types:

``` text
success
info
warning
error
```

Toast is for lightweight feedback.

Do not use toast as the only feedback for: - destructive actions -
complex validation - failed authentication - critical financial
operations

## 16. Modal Contract

Use modal for: - confirmation - compact focused forms - contextual
decisions

Use drawer/detail panel for: - record inspection - contextual editing -
master-detail workflows

Use full route/page for: - complex forms - multi-step workflows - deep
operational tasks

## 17. Loading Contract

Preferred order:

``` text
initial skeleton
→ loaded content
```

Avoid blank screens during normal data loading.

## 18. Empty State Contract

Every list/table must define: - what is empty - why it may be empty -
primary next action

Example:

``` text
Belum ada data santri
[Tambah Santri]
```

## 19. Error Contract

Every data-driven page should define: - human-readable message - retry
action - optional technical detail for logs only

## 20. Permission State

Required state:

``` text
authorized
unauthorized
permission-denied
```

Do not rely on hiding buttons as the only permission mechanism.

## 21. Approval State Model

Candidate generic workflow:

``` text
draft
submitted
pending
approved
rejected
completed
cancelled
```

This is a reusable state vocabulary, not a final business rule for every
domain.

## 22. Activity / Audit Interaction

Important mutations should produce an activity/audit event where
required.

Candidate events: - create - update - delete - approve - reject -
login - logout - permission change - financial mutation

Final audit policy is OPEN.

## 23. Interaction Architecture

Target:

``` text
User
 ↓
UI Event
 ↓
Component State / Action
 ↓
Feature Action
 ↓
Service
 ↓
Backend
 ↓
Result
 ↓
State Update
 ↓
UI Feedback
```

Not:

``` text
User
 ↓
DOM manipulation
```

## 24. State Boundary Rule

State must have a clear owner.

``` text
Global UI
→ App Shell

Navigation
→ Route/Navigation system

Server data
→ Data/query layer

Page filters
→ Feature/page

Form
→ Form component

Selected entity
→ Feature
```

## 25. Migration Rule

Any prototype interaction expressed as: - `onclick` -
`document.getElementById` - `style.display` - direct DOM mutation

must be translated into: - React event handler - explicit state - route
navigation - controlled component - service/action

before being accepted into production architecture.
