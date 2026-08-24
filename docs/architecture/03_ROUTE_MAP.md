# Khodim.id --- Route Map

## Internal Contract v1.0

**Purpose:** normalize the single-page prototype into Next.js App Router
routes.

## 1. Route Principles

1.  Route is the page identity.
2.  Navigation must not depend on DOM visibility.
3.  URL must represent the current product surface.
4.  Page metadata should be derived from route configuration.
5.  Permission must be evaluated independently from visual navigation.
6.  Deep links must be supported.

## 2. Auth Routes

``` text
/auth/login
/auth/forgot-password
```

## 3. Onboarding

``` text
/onboarding/institution
```

## 4. Application Shell

``` text
/app
/app/dashboard
```

## 5. Kesantrian

``` text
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
```

## 6. Kepegawaian

``` text
/app/kepegawaian/pegawai
/app/kepegawaian/struktur
/app/kepegawaian/absensi
/app/kepegawaian/cuti
/app/kepegawaian/laporan
```

## 7. Akademik

``` text
/app/akademik/tahfidz
/app/akademik/sorogan
/app/akademik/diniyah
/app/akademik/ujian
/app/akademik/rapor
/app/akademik/laporan
```

## 8. Keuangan

``` text
/app/keuangan/tagihan
/app/keuangan/uang-saku
/app/keuangan/donasi
/app/keuangan/penggajian
/app/keuangan/pengeluaran
/app/keuangan/laporan
```

## 9. Akuntansi

``` text
/app/akuntansi/jurnal
/app/akuntansi/buku-besar
/app/akuntansi/laba-rugi
/app/akuntansi/neraca
/app/akuntansi/arus-kas
```

## 10. Pengumuman & Notifikasi

``` text
/app/pengumuman
/app/pengumuman/buat
/app/pengumuman/notifikasi
/app/pengumuman/template
/app/pengumuman/riwayat
```

## 11. Laporan

``` text
/app/laporan
```

Specific report types may later use query parameters or nested routes
after the reporting contract is approved.

## 12. Pimpinan

``` text
/app/pimpinan
```

## 13. Pengaturan

``` text
/app/pengaturan/pengguna
/app/pengaturan/peran
/app/pengaturan/pesantren
/app/pengaturan/langganan
/app/pengaturan/backup
```

## 14. Recommended Route Tree

``` text
app/
├── (auth)/
│   ├── login/
│   └── forgot-password/
├── onboarding/
│   └── institution/
└── app/
    ├── dashboard/
    ├── kesantrian/
    ├── kepegawaian/
    ├── akademik/
    ├── keuangan/
    ├── akuntansi/
    ├── pengumuman/
    ├── laporan/
    ├── pimpinan/
    └── pengaturan/
```

## 15. Route Metadata

Each route should have declarative metadata:

``` ts
type RouteDefinition = {
  path: string
  label: string
  module: string
  icon?: string
  permission?: string
  title: string
  description?: string
}
```

This metadata should drive: - sidebar - breadcrumb - page title - page
subtitle - permission guard

## 16. Prototype-to-Route Migration

Current prototype:

``` text
menu click
→ hide all content
→ show selected content
```

Target:

``` text
navigation
→ route
→ page
→ feature components
→ data layer
```

Do not reproduce `style.display` navigation in Next.js.
