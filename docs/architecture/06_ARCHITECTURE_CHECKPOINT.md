# Khodim.id --- Architecture Checkpoint

## Internal Decision Record v1.0

**Date:** 24 August 2026\
**Scope:** Resolution of OPEN architecture/design decisions identified
during the `index.html` → Product Architecture audit.

------------------------------------------------------------------------

## 1. Checkpoint Objective

This checkpoint converts the discovery contracts into implementation
constraints for Antigravity.

Source hierarchy:

1.  `index.html` prototype = UI/UX evidence
2.  Contracts 01--05 = normalized architecture interpretation
3.  This checkpoint = explicit decisions for frontend implementation
4.  Unresolved business/domain rules remain outside the authority of
    this checkpoint

The governing principle remains:

> Preserve UX intent, not prototype implementation.

------------------------------------------------------------------------

# 2. Decision Status

  -----------------------------------------------------------------------
  ID                      Decision                Status
  ----------------------- ----------------------- -----------------------
  AD-001                  Product identity is     LOCKED
                          **Khodim.id**           

  AD-002                  Prototype UI is the     LOCKED
                          visual/UX reference     

  AD-003                  Dashboard visual        LOCKED --- hybrid
                          treatment               visual system retained

  AD-004                  Pimpinan is a           LOCKED
                          persona-oriented        
                          application surface     

  AD-005                  Laporan is a            LOCKED
                          cross-domain capability 

  AD-006                  Finance and Accounting  LOCKED
                          remain separate product 
                          surfaces                

  AD-007                  Approval is a reusable  LOCKED
                          interaction pattern,    
                          not one universal       
                          business workflow       

  AD-008                  Route is the page       LOCKED
                          identity                

  AD-009                  Navigation is           LOCKED
                          declarative and         
                          route-driven            

  AD-010                  Permission is separate  LOCKED
                          from visual navigation  

  AD-011                  Database schema is NOT  LOCKED
                          frozen by this          
                          checkpoint              

  AD-012                  Business rules absent   LOCKED
                          from source remain OPEN 

  AD-013                  Prototype hardcoded     LOCKED
                          data is mock/reference  
                          data only               

  AD-014                  Supabase is not         LOCKED
                          required for the first  
                          UI build wave           

  AD-015                  First Antigravity       LOCKED
                          milestone is UI         
                          parity + functional     
                          mock                    
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 3. AD-001 --- Product Identity

### Decision

The product name used in all architecture, route, component,
documentation, and Antigravity context is:

**Khodim.id**

### Rejected

-   KHODIM EDU
-   Khodim EDU
-   KHODIM EDU Platform

### Rule

Do not introduce another product name unless explicitly approved.

------------------------------------------------------------------------

# 4. AD-002 --- UI/UX Reference

### Decision

The audited Gemini Canvas `index.html` is the current UI/UX reference.

Preserve: - visual hierarchy - information architecture - terminology -
interaction intent - responsive behavior - design language

Do not preserve: - DOM manipulation - inline `onclick` - `style.display`
routing - hardcoded production data - simulated backend - prototype-only
implementation choices

This directly follows Contract 01.

------------------------------------------------------------------------

# 5. AD-003 --- Dashboard Visual System

### Decision

The dark dashboard treatment is **intentional for the current
implementation baseline** and will be retained.

The prototype contains a global light surface system while the dashboard
uses a dark treatment. Contract 01 identified this as OPEN. This
checkpoint now resolves it for implementation: **do not normalize the
dashboard back to light.**

### Implementation rule

The design system must support:

``` text
Global Application Theme
+
Dashboard-specific Visual Surface
```

This is not permission to create arbitrary dark themes for other
modules.

### Scope

Only the dashboard may use the approved dark visual treatment unless
another surface is explicitly approved.

------------------------------------------------------------------------

# 6. AD-004 --- Pimpinan

### Decision

`Pimpinan` is a **persona-oriented application surface**, not merely
another CRUD module.

Its purpose is: - executive dashboard - advanced/read-only reporting -
approval actions

The prototype evidence indicates Pimpinan should not receive
unrestricted operational access.

### Architecture

``` text
User
 ↓
Role / Permission
 ↓
Pimpinan Persona Surface
 ├── Executive Dashboard
 ├── Reports
 └── Approval Actions
```

Do not implement Pimpinan as "Admin with some buttons hidden".

------------------------------------------------------------------------

# 7. AD-005 --- Laporan

### Decision

`Laporan` is a **cross-domain reporting capability**.

It should not duplicate every domain page.

Target:

``` text
Domain Data
 ↓
Reporting Layer
 ↓
Report Definition
 ↓
Report Viewer
 ↓
Export
```

The route `/app/laporan` remains the primary reporting surface for the
first frontend implementation.

Specific report routing remains extensible.

------------------------------------------------------------------------

# 8. AD-006 --- Finance vs Accounting

### Decision

`Keuangan` and `Akuntansi` remain separate product surfaces.

Reason: - prototype explicitly separates them - Accounting is marked
PRO - business consolidation has not been established by the source

### Rule

``` text
Keuangan
= operational financial workflows

Akuntansi
= accounting/reporting workflows
```

Do not merge them merely to simplify frontend architecture.

------------------------------------------------------------------------

# 9. AD-007 --- Approval Architecture

### Decision

Approval is a **reusable interaction pattern**, not one universal state
machine.

The prototype provides clear approval evidence for leave/perpulangan and
Pimpinan actions.

Use shared interaction vocabulary:

``` text
draft
submitted
pending
approved
rejected
completed
cancelled
```

But each domain must define its own authoritative lifecycle before
backend implementation.

Therefore:

``` text
Shared UI Pattern
≠
Shared Business Rule
```

------------------------------------------------------------------------

# 10. AD-008 --- Route Identity

### Decision

A route is the identity of a page.

Example:

``` text
/app/kesantrian/santri
```

represents the Data Santri page.

The URL must: - support deep linking - represent current application
state - be refresh-safe - be bookmarkable

The prototype's DOM show/hide mechanism is not part of the target
architecture.

------------------------------------------------------------------------

# 11. AD-009 --- Navigation

### Decision

Navigation is **declarative and route-driven**.

One navigation registry should be able to provide:

``` text
Sidebar
Breadcrumb
Page Title
Page Subtitle
Page Actions
Route
Permission Requirement
```

Recommended conceptual structure:

``` ts
navigation
  → module
  → item
  → route
  → permission
  → metadata
```

Do not scatter navigation definitions across individual components.

------------------------------------------------------------------------

# 12. AD-010 --- Permission Boundary

### Decision

Frontend navigation visibility is not the security boundary.

Required conceptual layers:

``` text
User
 ↓
Membership
 ↓
Role
 ↓
Permission
 ↓
Route Access
 ↓
Action Access
 ↓
Backend / RLS
```

For the current frontend-only build, permission checks may be mocked,
but the architecture must leave a clear insertion point for
authoritative backend enforcement.

------------------------------------------------------------------------

# 13. AD-011 --- Database Schema

### Decision

No database schema is frozen by this checkpoint.

Do not let Antigravity infer production tables merely from UI labels.

Examples that remain outside this checkpoint: - exact Student schema -
academic year model - Tahfidz assessment model - Sorogan rules - finance
calculation rules - accounting rules - approval hierarchy - subscription
enforcement

UI needs may be represented through typed mock/service contracts without
establishing database truth.

------------------------------------------------------------------------

# 14. AD-012 --- Unknown Business Rules

### Decision

If the source does not establish a business rule, Antigravity must not
invent one.

Use one of:

``` text
OPEN
CANDIDATE
NEEDS PRODUCT DECISION
```

This rule is mandatory.

------------------------------------------------------------------------

# 15. AD-013 --- Mock Data

### Decision

All data currently embedded in the prototype is treated as:

``` text
UI reference / mock data
```

It is not authoritative institution data.

Target:

``` text
UI
 ↓
Typed Feature Model
 ↓
Mock Service
```

Later:

``` text
UI
 ↓
Typed Feature Model
 ↓
Service Contract
 ↓
Supabase
```

------------------------------------------------------------------------

# 16. AD-014 --- Supabase Timing

### Decision

Supabase is **not required for Wave 1 frontend implementation**.

Wave 1 uses: - local typed mock data - mock service functions -
simulated loading - simulated mutations where needed

This allows visual and interaction parity to stabilize before backend
coupling.

------------------------------------------------------------------------

# 17. AD-015 --- First Antigravity Milestone

### Decision

The first implementation milestone is:

**UI Parity + Functional Mock**

Scope:

``` text
Design tokens
App shell
Sidebar
Header
Routing
Dashboard
Core UI primitives
Data table
Master-detail
Forms
Modal/drawer
Toast
Loading
Empty
Error
Permission denied
Mock data/services
```

No production database is required for this milestone.

------------------------------------------------------------------------

# 18. Remaining OPEN Decisions

These are intentionally NOT resolved here:

### Business/domain

-   student lifecycle
-   academic year structure
-   unit/institution hierarchy
-   admission conversion rules
-   attendance rules
-   health record rules
-   violation severity/rules
-   leave approval hierarchy
-   Tahfidz rules
-   Sorogan rules
-   Diniyah rules

### Finance

-   billing rules
-   payment lifecycle
-   wallet rules
-   payroll rules
-   donation accounting
-   expense policy

### Accounting

-   chart of accounts
-   journal rules
-   accounting period
-   financial closing
-   report calculation rules

### Platform

-   multi-tenant database model
-   subscription enforcement
-   storage architecture
-   audit retention
-   backup implementation
-   notification providers

These require separate product/domain architecture checkpoints.

------------------------------------------------------------------------

# 19. Checkpoint Result

The frontend architecture may now proceed.

**Approved for Antigravity:**

``` text
UI Reference
      ↓
Product Modules
      ↓
Route Map
      ↓
Component Architecture
      ↓
State & Interaction
      ↓
Architecture Checkpoint
      ↓
ANTIGRAVITY BUILD SPEC
```

No backend implementation may reinterpret unresolved business rules as
facts.
