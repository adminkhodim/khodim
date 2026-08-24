# Khodim.id — Implementation Discovery

## 1. Executive Summary

This document serves as the implementation discovery report for the Khodim.id frontend migration. Based on the inspection of the repository against the approved architecture contracts (v1.0), it is clear that the current codebase is **a raw HTML prototype** (`index.html`). 

There is currently no React, Next.js, or structured frontend architecture in place. The entire application exists as a massive single-page HTML file (approx. 744 KB) utilizing DOM manipulation for routing and state, and Tailwind CSS via CDN for styling. Consequently, the implementation will be a "greenfield" (or bluefield) Next.js initialization that borrows the visual and UX intent from the prototype, rather than a refactoring of existing React code.

## 2. Repository Inventory

* **package.json**: Missing.
* **framework/version**: None (Vanilla HTML).
* **TypeScript configuration**: Missing.
* **Next.js configuration**: Missing.
* **Tailwind/styling configuration**: Inline within `index.html` via CDN script.
* **existing src structure**: Missing.
* **existing app routes**: Missing.
* **existing components**: Missing (only raw HTML fragments).
* **existing hooks**: Missing.
* **existing utilities**: Missing.
* **existing state management**: Missing (DOM-driven).
* **existing API/service layer**: Missing.
* **existing mock data**: Hardcoded into HTML markup.
* **existing assets**: None formally organized; inline SVGs or external links used.
* **existing fonts/icons**: Imported via Google Fonts CDN in `index.html` (Plus Jakarta Sans, Inter, Material Symbols).
* **existing environment configuration**: Missing.

## 3. Existing Architecture

* **current routing architecture**: DOM manipulation (`style.display` toggling via vanilla JavaScript).
* **current component architecture**: None (monolithic HTML).
* **current layout architecture**: Hardcoded HTML shell.
* **current styling architecture**: Tailwind CSS via CDN with inline configuration and custom `<style>` blocks.
* **current data access architecture**: Hardcoded directly into the DOM.
* **current state architecture**: DOM-based state (elements show/hide based on JS functions).
* **current authentication architecture**: None.
* **current permission architecture**: None (visual only, likely tied to hidden elements).

## 4. Contract Mapping

| Major Contract | Status | Description |
| :--- | :--- | :--- |
| Next.js / React Foundation | 🔵 BLUE | New implementation required. |
| Application Shell | 🔵 BLUE | Needs to be extracted from HTML into a React Layout. |
| Global Design Tokens | 🟡 YELLOW | Tokens exist in `index.html` `<script>` tag. Require adaptation to `tailwind.config.ts`. |
| Dashboard Dark Theme | 🟡 YELLOW | Present in HTML classes. Requires controlled adaptation to isolate it to the Dashboard route. |
| Routing | 🔵 BLUE | New implementation required (App Router). |
| Component Primitives | 🔵 BLUE | New implementation required (extraction from HTML). |
| Data Layer (Mock Services) | 🔵 BLUE | New implementation required. |
| Global / Feature State | 🔵 BLUE | New implementation required. |

*Status Key:*
* GREEN = compatible / already available
* YELLOW = partial / requires controlled adaptation
* RED = architectural conflict
* BLUE = new implementation required

## 5. Route Mapping

Since no Next.js routing exists, all routes are pending implementation.

| Approved Route | Existing Route | Status | Action |
| :--- | :--- | :--- | :--- |
| `/auth/login` | None | 🔵 BLUE | Implement page |
| `/auth/forgot-password` | None | 🔵 BLUE | Implement page |
| `/onboarding/institution` | None | 🔵 BLUE | Implement page |
| `/app` | `index.html` (DOM state) | 🔵 BLUE | Implement Layout/Redirect |
| `/app/dashboard` | `index.html` (DOM state) | 🔵 BLUE | Implement page |
| `/app/kesantrian/*` | `index.html` (DOM state) | 🔵 BLUE | Implement pages |
| `/app/kepegawaian/*` | `index.html` (DOM state) | 🔵 BLUE | Implement pages |
| `/app/akademik/*` | `index.html` (DOM state) | 🔵 BLUE | Implement pages |
| `/app/keuangan/*` | `index.html` (DOM state) | 🔵 BLUE | Implement pages |
| `/app/akuntansi/*` | `index.html` (DOM state) | 🔵 BLUE | Implement pages |
| `/app/pengumuman/*` | `index.html` (DOM state) | 🔵 BLUE | Implement pages |
| `/app/laporan` | `index.html` (DOM state) | 🔵 BLUE | Implement page |
| `/app/pimpinan` | `index.html` (DOM state) | 🔵 BLUE | Implement page |
| `/app/pengaturan/*` | `index.html` (DOM state) | 🔵 BLUE | Implement pages |

## 6. Component Mapping

Comparing existing components with `04_COMPONENT_ARCHITECTURE.md`:
No React components currently exist. All components must be extracted from the `index.html` prototype and built as reusable React components. 

**Layer 1 (Primitives) & Layer 2 (Shared Patterns) to be implemented:**
* `Button`, `Input`, `Select`, `Badge`, `Avatar`, `Icon`
* `Card`, `StatCard`, `DataTable`, `Modal`, `Drawer`, `Toast`, `PageHeader`, `Sidebar`, `Header`, `Tabs`, `Skeleton`, `EmptyState`, `ErrorState`

*Rule:* Avoid duplicating HTML snippets; build these primitives first and compose them.

## 7. Design System Mapping

The current styling in `index.html` relies on Tailwind CSS via CDN. 

* **Typography**: Plus Jakarta Sans (Display) and Inter (Body) are imported correctly.
* **Colors & Surfaces**: The global light system tokens are defined in the inline Tailwind config (`#F5FBF5`, `#006948`, etc.).
* **Dashboard Dark Treatment**: The dark aesthetic for the dashboard is achieved through specific utility classes applied directly to the HTML elements in that section.

**Conclusion:** The current visual assets can fully support both the Khodim.id global light system and the approved dark Dashboard treatment. However, they must be ported to a standard Next.js Tailwind configuration (`tailwind.config.ts` and `globals.css`).

## 8. Data / Service Mapping

Currently, the repository has **zero** data, service, or mock abstractions. Data is entirely hardcoded as text within HTML tags.

**Target Implementation for Wave 1:**
* **Page** -> **Feature** -> **Mock Service** -> **Typed Mock Data**

*Note:* Supabase is explicitly NOT to be introduced at this stage.

## 9. State Mapping

Current state handling is 100% DOM-driven via inline JavaScript (e.g., `onclick="showSection('santri')"`).

**Target Architecture:**
* **Global UI state**: App layout context (e.g., Sidebar toggle).
* **Navigation state**: Next.js App Router (`usePathname`, `useRouter`).
* **Server data state**: React state/hooks connected to mock services.
* **Table state**: URL query params or local state (Pagination, Filtering).
* **Form state**: Controlled React components.
* **Selected entity / Modal state**: Local component state.

## 10. Prototype Migration Risks

The `index.html` prototype contains several patterns that MUST NOT be carried into production:
1. **Inline `onclick` attributes**: Widespread use of `onclick="functionName()"` must be replaced with React event handlers.
2. **`document.getElementById` and direct DOM mutation**: Must be replaced with React state and declarative rendering.
3. **`style.display` as routing**: Hiding/showing massive DOM trees must be replaced by Next.js routes.
4. **Hardcoded production data**: Must be extracted into typed mock files.
5. **Giant single-page HTML**: The 700KB+ file must be split into properly scoped components and route modules.
6. **CDN Dependencies**: Tailwind and plugins via CDN must be replaced with NPM packages and a build pipeline.

## 11. Architectural Conflicts

| CONFLICT ID | Current Implementation | Approved Architecture | Why They Conflict | Impact | Recommended Resolution | Risk |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **AC-001** | Monolithic HTML / No Build System | Next.js App Router | The repo lacks the foundation to build React components or routes. | Complete blocker for modular development. | Initialize a Next.js project using standard CLI tools (e.g., `npx create-next-app`). | Low (Standard initialization) |
| **AC-002** | DOM-based Routing | URL-driven Routing | Navigation does not update the URL or maintain state on refresh. | Breaks deep-linking, browser history, and modularity. | Implement Next.js App Router hierarchy according to `03_ROUTE_MAP.md`. | Medium (Requires careful state extraction) |
| **AC-003** | Inline CDN Tailwind Config | `tailwind.config.ts` | Cannot use PostCSS or optimize CSS for production. | Performance and maintainability issues. | Port inline config to standard Tailwind configuration file. | Low |

## 12. Recommended Implementation Plan

Based on the `06_ANTIGRAVITY_BUILD_SPEC.md`, the implementation must follow this strict sequence:

* **Phase A — Foundation**: Initialize Next.js, configure Tailwind/fonts, establish design tokens, build global primitives (Button, Input, etc.), and implement the AppShell (Sidebar, Header).
* **Phase B — Routing**: Scaffold all approved routes from `03_ROUTE_MAP.md` as empty or skeleton pages.
* **Phase C — Shared UI**: Build and stabilize complex shared patterns (DataTable, Modal, Drawer, Toast, PageHeader).
* **Phase D — Dashboard**: Implement the Dashboard module, carefully scoping the dark visual treatment.
* **Phase E — Data Santri**: Implement the first major operational CRUD interface with master-detail patterns and mock services.
* **Phase F — Kesantrian**: Progressively build out remaining Kesantrian submodules.
* **Phase G — Other Modules**: Build Kepegawaian, Akademik, Keuangan, Akuntansi, dll.
* **Phase H — Visual/Functional Parity Audit**: Verify fidelity against the original `index.html` prototype.

## 13. Open Questions

1. Are there specific linting/formatting rules (ESLint/Prettier) desired for the new Next.js setup, or should standard Next.js defaults be used?
2. Should we initialize the project in the root directory (overwriting/ignoring `index.html`) or inside a `src/` or `client/` subdirectory? (Assuming root initialization based on build spec).

## 14. Final Readiness Assessment

The repository is currently a blank slate functionally, acting merely as a container for the design prototype. The architecture contracts are clear, comprehensive, and provide strict guardrails for the migration.

**Status: READY FOR PHASE A (Foundation)**. 
Waiting for explicit approval to initialize the Next.js framework and begin Phase A.
