# KHODIM Mobile Design Language v0.1

## 1. Status
**DRAFT — DERIVED FROM GOLDEN SCREEN v1.0**  
Frozen on: September 2026  
Design Source: Google Stitch Approved Prototype (`Golden Screen v1.0`)

---

## 2. Golden Screen Reference
- **Target Surface**: KHODIM Wali Santri Mobile Experience
- **Reference Viewport**: `390 × 892` px (Standard modern iOS / Android mobile viewport)
- **Max Width Container**: `420px` (Center-aligned on wider viewports)
- **Source Artifact**: `docs/design/mobile/golden-screen/golden-screen-v1.png`
- **Prototype Artifact**: `docs/design/mobile/golden-screen/prototype/index.html`

---

## 3. Design Principles
1. **Calm, Dignified Islamic Modernism**:
   Deep teal core palettes with subtle silhouette mosque architectural motifs, avoiding noisy ornamentation while maintaining spiritual warmth.
2. **Glanceable Hierarchy**:
   Critical daily metrics (Tahfiz progress, points, attendance, canteen balance, approval status) are immediately accessible without scrolling.
3. **Card-First Modularity**:
   Consistent card geometry, standardized 4-column metric grids, and unified visual rhythm across summaries and carousels.
4. **Ergonomic Thumb-Zone Navigation**:
   Floating bottom dock with an elevated central Quick-Action FAB (`QR Santri`) placed comfortably within primary thumb reach.
5. **Clear Separation of Concerns**:
   Strict distinction between visual presentation specifications and business/runtime logic.

---

## 4. Color System

### Primary Brand Palette (Khodim Teal)
| Token Name | Hex Code | Usage |
|---|---|---|
| `khodim-teal` | `#0E5B5B` | Primary brand accent & hero mid-tone |
| `khodim-primary` | `#0B666A` | Dominant brand identity |
| `khodim-lightTeal` | `#147A7F` | Subtle interactive accents & borders |
| `khodim-mint` | `#E6F4F1` | Soft tint background for active indicators |
| `khodim-accent` | `#35A29F` | Vibrant secondary buttons & icons |
| `khodim-gold` | `#C59A45` | Traditional & premium accents |

### Gradients
- **Top Header Hero**: `linear-gradient(to bottom, #08484B, #0E5B5B, #136E73)`
- **Student Identity Card**: `linear-gradient(to right, #0C585C, #0F6F74, #128287)`
- **QR Santri Center FAB**: `linear-gradient(to top right, #095759, #0CB9C1)`

### Semantic & Surface Colors
- **Canvas / App Background**: `#F8FAFC` (Slate-50)
- **Container / Card Background**: `#FFFFFF` (White)
- **Border Subtle**: `#F1F5F9` (Slate-100) / `#E2E8F0` (Slate-200)
- **Text Primary**: `#1E293B` (Slate-800)
- **Text Secondary / Label**: `#64748B` (Slate-500)
- **Text On-Dark**: `#FFFFFF` / `#CCFBF1` (Teal-100)
- **Success / Poin / Presensi**: `#10B981` (Emerald-500) / Background: `#ECFDF5` (Emerald-50)
- **Info / Akademik / Izin**: `#06B6D4` (Cyan-500) & `#0284C7` (Sky-500) / Background: `#ECFEFF` & `#F0F9FF`
- **Warning / Kantin / Keuangan**: `#F59E0B` (Amber-500) / Background: `#FFFBEB` (Amber-50)
- **Danger / Tagihan / Badge**: `#F43F5E` (Rose-500) / Background: `#FFF1F2` (Rose-50)

---

## 5. Typography

### Font Family
- **System Stack**: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, sans-serif`
- **Alternative (Web)**: `Plus Jakarta Sans`, `Inter`

### Type Scale & Hierarchy
| Level | Font Size | Line Height | Weight | Usage |
|---|---|---|---|---|
| Micro / Pill Badge | `7px` - `8px` | `10px` | Bold (`700`) | Logo pill, 'Soon' badges |
| Caption 2 | `9px` - `9.5px` | `12px` | Medium (`500`) / Bold (`700`) | Carousel sub-label, FAB label |
| Caption 1 | `10px` - `10.5px` | `14px` | Regular (`400`) / Medium (`500`) | Metric labels, Student NIS |
| Footnote | `11px` | `14px` | Medium / SemiBold | Service title, Institution pill |
| Body Small | `12px` (`text-xs`) | `16px` | Regular (`400`) | Search placeholder, Hero greeting |
| Subhead | `13px` | `18px` | Bold (`700`) | Section titles (`Ringkasan`, `Layanan`) |
| Title Small | `14px` (`text-sm`) | `20px` | Bold (`700`) | Student Name (`Muhammad Fatih`) |
| Title Large | `20px` (`text-xl`) | `28px` | Bold (`700`) | Guardian Name (`Bpk. Hendra Gunawan`) |

---

## 6. Spacing
- **Base Unit**: `4px` grid system
- **Screen Gutter / Page Padding**: `16px` (`px-4`)
- **Card Padding**: `14px` (`p-3.5`)
- **Section Gap**: `14px` (`space-y-3.5`)
- **Header Top Padding**: `12px` (`pt-3`)
- **Header Bottom Spacing**: `64px` (`pb-16`)
- **Card Overlap Offset**: `-40px` (`-mt-10`)
- **Bottom Safe Area Clearance**: `112px` (`pb-28`)
- **Floating Dock Bottom Offset**: `12px` (`bottom-3`)

---

## 7. Border Radius / Geometry
- **Outer Shell (Desktop/Device Frame)**: `rounded-[44px]`
- **Floating Navigation Dock**: `rounded-3xl` (`24px`)
- **Primary Cards (Student, Summary, Carousel)**: `rounded-2xl` (`16px`)
- **Service App Icons**: `w-13 h-13 rounded-2xl` (`16px`)
- **Metric KPI Icon Boxes**: `w-9 h-9 rounded-xl` (`12px`)
- **Pills, Avatars, Badges, Search Field, FAB**: `rounded-full` (`9999px`)

---

## 8. Elevation / Shadows
- **Card Shadow (`shadow-card`)**:  
  `0 8px 24px -4px rgba(15, 76, 76, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)`
- **Floating Navigation Shadow (`shadow-nav`)**:  
  `0 -4px 25px rgba(0, 0, 0, 0.06)`
- **Center Action FAB Shadow (`shadow-fab`)**:  
  `0 10px 20px rgba(14, 91, 91, 0.35)`
- **Subtle Surface Shadow (`shadow-sm`)**:  
  `0 1px 2px 0 rgba(0, 0, 0, 0.05)`

---

## 9. Iconography
- **Style**: Outlined SVG icons with consistent `1.8px` to `2.0px` stroke width.
- **Tone**: Rounded terminals, soft corners.
- **Metric Icon Containers**: `36 × 36 px` (`w-9 h-9`) rounded square with light pastel background.
- **Service Icon Containers**: `52 × 52 px` (`w-13 h-13`) rounded square with soft pastel fill and `active:scale-95` micro-interaction.

---

## 10. Student Identity Card
- **Structure**: Overlapping gradient banner bridging Hero and Content.
- **Left Element**: 
  - Avatar circle (`48 × 48 px`) with student initials (e.g. `"MF"`).
  - Student Name (Title Small, White).
  - Class & Dormitory info with building icon.
  - Student Identification Number (NIS) with ID badge icon.
- **Right Element**:
  - Pill badge (`Aktif`) with animated pulsing emerald dot.
  - Right-facing chevron icon (`w-4 h-4`) replacing legacy "Ganti" button.

---

## 11. Today's Summary (`Ringkasan hari ini`)
- **Header**: Title (`Ringkasan hari ini`, `13px` bold) + `"Sync"` button (`bg-teal-50`, text-teal-700).
- **Grid Layout**: 4-column equal split with subtle vertical dividers (`divide-x divide-slate-100`).
- **Standard KPI Slots**:
  1. **Tahfiz**: Cyan theme, percentage progress (e.g. `85%`).
  2. **Poin**: Emerald theme, merit point score (e.g. `100`).
  3. **Hadir**: Indigo theme, attendance percentage (e.g. `100%`).
  4. **Kantin**: Amber theme, wallet/spending balance (e.g. `Rp 125k`).

---

## 12. Information Carousel
- **Purpose**: Unified glanceable status/notification card replacing previous 2×2 Attention Cards.
- **Visual Family**: Identical geometry, padding, and 4-column divider layout as Today's Summary.
- **Items**:
  1. **Tagihan**: Rose theme (`0 Tagihan`, `Lunas (Bulan Ini)`).
  2. **Izin**: Sky theme (`1 Izin`, `Disetujui`).
  3. **Hafalan**: Teal theme (`Hafalan`, `Surah Al-Mulk`).
  4. **Pengumuman**: Amber theme (`Pengumuman`, `Kunjungan Wali`).
- **Pagination**: Centered dot indicator with active state pill (`w-2.5 h-1.5 bg-teal-700`).

---

## 13. Main Services (`Layanan utama`)
- **Header**: Section title + `"Semua >"` view-all button.
- **Layout**: Fixed `2 × 4` grid (8 core service modules).
- **Modules**:
  1. `Akademik` (Cyan)
  2. `Tahfiz` (Emerald)
  3. `Diniyah` (Teal)
  4. `Asrama` (Sky, with 'Soon' pill badge)
  5. `Presensi` (Emerald)
  6. `Perizinan` (Sky)
  7. `Keuangan` (Amber)
  8. `Lainnya` (Slate)
- **Icon Sizing**: `52 × 52 px` (`w-13 h-13`) container with `24 × 24 px` (`w-6 h-6`) vector glyph.

---

## 14. Floating Bottom Navigation
- **Dock Positioning**: Floating curved bar (`bottom-3`, `inset-x-3`, `max-w-[394px]`, `mx-auto`, `z-30`).
- **Material**: `bg-white/95 backdrop-blur-md` with `shadow-nav` and subtle border `border-slate-200/70`.
- **Navigation Items (5)**:
  1. `Home` (Active: Teal color + active indicator dot)
  2. `Aktivitas`
  3. `QR Santri` (Elevated Center FAB: `48 × 48 px`, Gradient Teal, `ring-4 ring-white`, `shadow-fab`)
  4. `Pesan` (With unread notification dot)
  5. `Profil`
- **Bottom Bar**: Standard iOS Home Indicator Pill.

---

## 15. Mobile Safe Area
- **Bottom Content Buffer**: Main container must have `pb-28` (`112px`) bottom padding so that the floating dock does not obscure the last row of Main Services or interactive buttons.
- **Top Status Clearance**: `pt-3` top padding accommodating hardware notches or status bars.

---

## 16. Responsive Rules
- **Mobile Viewports (< 640px)**: Full screen edge-to-edge layout (`w-full min-h-screen`).
- **Tablet / Desktop Preview (≥ 640px)**: Center-aligned device frame (`max-w-[420px] rounded-[44px] border-[8px] border-slate-800 shadow-2xl`).

---

## 17. Interaction States
- **Touch Feedback**: `active:scale-95` on all primary buttons, service cards, and FAB.
- **Transitions**: Smooth color and transform transitions (`transition-all duration-200`).
- **Loading / Pulse**: `animate-pulse` on active status badges and live indicators.

---

## 18. Accessibility
- All icon-only buttons include explicit `aria-label` attributes (`Notifikasi`, `QR Santri`, `Akademik`, etc.).
- High contrast ratio maintained for text over gradients (`#FFFFFF` on `#0E5B5B`).
- Touch targets for primary actions maintain minimum `44 × 44 px` interactive area.

---

## 19. Implementation Notes
- **Prototype Reference**: The visual design is preserved as an isolated reference prototype in `docs/design/mobile/golden-screen/prototype/index.html`.
- **Relationship to Legacy**: This design specification serves as the target mobile experience. It is not currently merged into `legacy/index.html`. Implementation into production code will follow a dedicated multi-phase engineering workstream.
