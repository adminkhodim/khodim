# KHODIM Wali Santri Mobile — Golden Screen v1.0

Status:
**APPROVED / FROZEN**

Reference viewport:
**390 × 892**

Purpose:
Visual source of truth for the KHODIM Wali Santri mobile dashboard.

---

## Approved Structure

1. **System Status / Top Area**
   - Native mobile status bar styling (Time: 9:41, Cellular Signal, Wifi, Battery Pill).
2. **Search + Top Actions**
   - Search field pill placeholder: `"Cari layanan, tagihan, izin..."`.
   - Circular Notification Bell action with unread indicator badge.
   - Circular Brand/Profile avatar pill (`Khodim`).
3. **Greeting / Institution Context**
   - Personalized guardian greeting: `"Assalamu'alaikum, selamat pagi"`.
   - Guardian Name: `"Bpk. Hendra Gunawan"`.
   - Glassmorphic Institution context badge with Mosque icon: `"Pesantren Modern Al-Hikmah"`.
4. **Student Identity Card**
   - High-contrast gradient card overlapping the hero section.
   - Student Avatar initials (`"MF"`).
   - Student Name: `"Muhammad Fatih"`.
   - Class & Dormitory: `"Kelas 2 Ula • Asrama Ibnu Sina"`.
   - NIS: `"NIS KHD-2026-0842"`.
   - Status badge: `"Aktif"` with emerald pulse indicator.
   - Right-facing chevron for student profile navigation / switcher.
5. **Today's Summary (`Ringkasan hari ini`)**
   - 4-column metric card grid (`Tahfiz`, `Poin`, `Hadir`, `Kantin`).
   - Compact `"Sync"` action button.
6. **Information Carousel (`Status & Notifikasi`)**
   - Horizontal 4-item card carousel (`0 Tagihan (Lunas)`, `1 Izin (Disetujui)`, `Hafalan (Surah Al-Mulk)`, `Pengumuman (Kunjungan Wali)`).
   - Carousel pagination indicator dots.
7. **Main Services (`Layanan utama`)**
   - 2×4 Service Grid (8 primary modules: Akademik, Tahfiz, Diniyah, Asrama [with 'Soon' badge], Presensi, Perizinan, Keuangan, Lainnya).
   - Header with `"Semua >"` navigation button.
8. **Floating Bottom Navigation**
   - Floating curved frosted-glass dock (`Home`, `Aktivitas`, `QR Santri`, `Pesan`, `Profil`).
   - Elevated center floating action button (FAB) for `QR Santri`.
   - Notification dot indicator on `Pesan`.
   - iOS home indicator bar.

---

## Approved Design Decisions

- **Student Identity Card**: Uses a right-facing chevron instead of a visible "Ganti" button.
- **Today's Summary**: Uses a four-column metric card.
- **Information Carousel**: The previous 2×2 Attention Cards are replaced by a compact horizontal information carousel.
- **Visual Consistency**: Information Carousel uses the same visual family as Today's Summary.
- **Main Services**: Remains a 2×4 grid.
- **Accessibility & Safe Area**: Main Services must remain accessible above the floating bottom navigation.
- **Bottom Navigation**: Contains 5 items:
  1. `Home`
  2. `Aktivitas`
  3. `QR Santri` (Primary central elevated action)
  4. `Pesan`
  5. `Profil`
- **Mobile Safe Area**: Mobile safe-area padding (`pb-28`) prevents navigation dock from obscuring interactive content.

---

## Relationship to Architecture & Codebase

- **Architecture documentation** (`docs/architecture/`) answers:
  > *"How does KHODIM work?"*
- **Mobile Design Language** (`docs/design/mobile/design-language/`) answers:
  > *"How should KHODIM look and behave on mobile?"*
- **Golden Screen** (`docs/design/mobile/golden-screen/`) answers:
  > *"What is the approved visual target?"*
- **Legacy frontend** (`legacy/index.html`) answers:
  > *"What is currently implemented?"*

> [!IMPORTANT]
> The Golden Screen is **NOT** automatically the source code of the current legacy frontend.

---

## Classification of Stitch Code

The files in `prototype/` and `stitch-source-v1.zip` are classified as:

**REFERENCE IMPLEMENTATION / UI PROTOTYPE**

They are **NOT**:
- Production frontend
- Business logic
- Backend integration
- Application source of truth

Do not merge Stitch HTML into `legacy/index.html` directly or overwrite existing production frontend files.
