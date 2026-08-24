# Khodim.id --- UI Reference

## Internal Contract v1.0

**Source of truth:** `index.html` prototype hasil Gemini Canvas, audit
24 Agustus 2026.\
**Purpose:** menjadi kontrak visual dan UX untuk migrasi ke
Next.js/Antigravity.

## 1. Principle

> Preserve UX intent, not prototype implementation.

Yang dipertahankan: - visual hierarchy - information architecture -
terminology - interaction intent - responsive behavior - design language

Yang tidak dipertahankan: - DOM manipulation - inline `onclick` -
`style.display` sebagai routing - hardcoded mock data - CDN sebagai
production architecture - simulated backend

## 2. Application Shell

Struktur utama:

``` text
AppShell
├── Sidebar
├── Header
│   ├── Mobile Menu
│   ├── Breadcrumb
│   ├── Notification
│   ├── Logout
│   └── User Profile
└── Main
    ├── Page Header
    │   ├── Title
    │   ├── Subtitle
    │   └── Page Actions
    └── Page Content
```

Prototype menunjukkan sidebar 270px dan header 72px.

## 3. Typography

-   Display: Plus Jakarta Sans
-   Body: Inter

Hierarchy harus mempertahankan kontras ukuran/weight yang sudah
ditunjukkan prototype.

## 4. Color Tokens

  Token                       Value
  --------------------------- -----------
  surface                     `#F5FBF5`
  surface-dim                 `#D5DCD6`
  surface-container-lowest    `#FFFFFF`
  surface-container-low       `#EFF5EF`
  surface-container           `#E9EFE9`
  surface-container-high      `#E4EAE4`
  surface-container-highest   `#DEE4DE`
  on-surface                  `#171D19`
  on-surface-variant          `#3D4A42`
  outline                     `#6D7A72`
  outline-variant             `#BCCAC0`
  primary                     `#006948`
  primary-container           `#00855D`
  secondary                   `#2B6954`
  secondary-container         `#ADEDD3`
  tertiary                    `#9B3E3B`
  tertiary-container          `#BA5551`
  error                       `#BA1A1A`
  error-container             `#FFDAD6`

## 5. Visual Patterns

### Cards

-   rounded, generally 12--16px
-   subtle border
-   soft shadow
-   clear heading/body hierarchy

### Tables

-   light header background
-   compact metadata typography
-   row hover state
-   contextual actions on row
-   pagination footer where needed

### Status

Use semantic badges: - success/active - warning/pending -
error/rejected - neutral/completed

### Forms

-   compact labels
-   clear focus state
-   required marker
-   validation/error state
-   primary action visually dominant

### Loading

Prototype already uses skeleton loading. Skeleton is a first-class
state, not decorative.

## 6. Important Visual Decision

Prototype contains two visual systems: 1. global light surface system 2.
dark dashboard implementation

The dashboard uses dark values such as `#04110E`, `#0A1F1B`, and
`#E6F4F1`.

**Decision status: OPEN.**

Do not normalize this automatically during migration. Preserve the
current reference until the design decision is explicitly approved.

## 7. Responsive Rules

-   Desktop: persistent sidebar
-   Mobile: sidebar becomes drawer
-   Main content remains fluid
-   Dense tables require horizontal overflow or mobile-specific
    presentation
-   Detail panels may become drawer/modal on narrow screens

## 8. UX Patterns

Required reusable patterns: - page header + contextual actions -
search/filter toolbar - data table - detail panel - modal/drawer -
toast - confirmation dialog - skeleton - empty state - error state -
permission denied state - tabs/view switcher

## 9. UI Fidelity Rule

Antigravity may refactor markup and CSS, but must not silently change: -
labels - information hierarchy - status meaning - page composition -
interaction intent - navigation terminology

Any intentional UX change requires an explicit architecture/design
decision.
