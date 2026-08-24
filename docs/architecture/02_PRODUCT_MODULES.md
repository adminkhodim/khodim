# Khodim.id --- Product Modules

## Internal Contract v1.0

**Basis:** UI/UX prototype `index.html`.\
**Status:** module discovery; domain/data rules are not yet final.

## 1. Product Surface

``` text
Khodim.id
├── Dashboard
├── Kesantrian
├── Kepegawaian
├── Akademik
├── Keuangan
├── Akuntansi
├── Pengumuman & Notifikasi
├── Laporan Admin
├── Pimpinan
└── Pengaturan
```

## 2. Module Inventory

### M01 --- Dashboard

Purpose: cross-domain operational summary.

UI: - Total Santri - Kehadiran Subuh - Tagihan Lunas - Izin Pending -
dynamic chart area - approval card - recent activity

Dependencies: - Student - Attendance - Finance - Leave -
Activity/Audit - Permission

### M02 --- Kesantrian

Submodules: - Data Santri - Penerimaan Santri Baru - Kamar & Asrama -
Jadwal Kegiatan - Absensi Santri - Kesehatan Santri - Izin Keluar /
Perpulangan - Pelanggaran & Tata Tertib - Alumni - Laporan Kesantrian

#### Data Santri

Pattern: master-detail.

Core concepts evidenced by UI: - identity - NIS - class - dorm/room -
status - personal data - guardian - permission history - violations

#### Penerimaan Santri Baru

Workflow surface: - applicant - registration wave - verification -
selection - quota - conversion to student

Observed statuses: - Pending - Terverifikasi - Lulus - Tidak Lulus

#### Kamar & Asrama

Concepts: - dorm - room - occupancy - assignment

#### Jadwal Kegiatan

Views: - daily - weekly - monthly - yearly

#### Absensi Santri

Concepts: - date - attendance - attendance point/location - status -
report/export

#### Kesehatan

UI evidence: - santri sakit hari ini - health/medical information -
history - clinic/UKS context

Business rules remain open.

#### Izin / Perpulangan

Workflow candidate:

``` text
Draft → Submitted → Pending Approval → Approved/Rejected → Active → Returned
```

This lifecycle is an architectural candidate, not yet an approved
business rule.

#### Pelanggaran

Concepts: - case - category - severity - handler - resolution - history

#### Alumni

Concepts evidenced by UI: - graduation - post-graduation status -
study - work - entrepreneurship - university

### M03 --- Kepegawaian

Submodules: - Data Ustadz & Pegawai - Jabatan & Struktur Organisasi -
Absensi Pegawai - Cuti & Izin Pegawai - Laporan Kepegawaian

Domain candidates: - employee - position - organization structure -
attendance - leave

### M04 --- Akademik

Submodules: - Tahfidz - Sorogan Al-Qur'an - Madrasah Diniyah - Ujian &
Evaluasi - Penilaian & Rapor - Laporan Akademik

Important: Tahfidz, Sorogan, and Diniyah are kept separate because the
prototype separates them. Their final business/data models must not be
invented.

### M05 --- Keuangan

Submodules: - Tagihan Santri - Uang Saku Santri - Donasi & Infaq -
Penggajian - Pengeluaran Operasional - Laporan Keuangan

Dependencies: - Student - Employee - Billing - Payment - Donation -
Expense - Payroll

### M06 --- Akuntansi

Submodules: - Jurnal Umum - Buku Besar - Laba Rugi - Neraca - Arus Kas

The UI marks this capability as PRO. Treat Finance and Accounting as
separate product surfaces until explicitly consolidated.

### M07 --- Pengumuman & Notifikasi

Submodules: - Buat Pengumuman - Notifikasi ke Wali - Template Pesan -
Riwayat Pemberitahuan

Candidate flow:

``` text
Announcement → Audience → Template/Message → Delivery → History
```

### M08 --- Laporan Admin

Cross-domain reporting surface: - Kesantrian - Akademik - Keuangan -
Kepegawaian - comprehensive reports - export

### M09 --- Pimpinan

Persona-oriented surface: - executive dashboard - read-only advanced
reports - approval actions

Prototype permission evidence indicates Pimpinan is not intended to have
unrestricted operational access.

### M10 --- Pengaturan

Submodules: - Manajemen Pengguna - Manajemen Peran - Data Pesantren -
Paket & Langganan - Backup & Keamanan

This area crosses: - identity - authorization - institution -
subscription - security

## 3. Module Classification

  Module                    Status
  ------------------------- ------------
  Dashboard                 UI-defined
  Kesantrian                UI-defined
  Kepegawaian               UI-defined
  Akademik                  UI-defined
  Keuangan                  UI-defined
  Akuntansi                 UI-defined
  Pengumuman & Notifikasi   UI-defined
  Laporan                   UI-defined
  Pimpinan                  UI-defined
  Pengaturan                UI-defined

UI-defined does not mean the database/domain contract is final.

## 4. Product Boundary Rule

No module may invent business rules merely because a UI needs data.

When the UI does not establish a rule, mark it: - OPEN - CANDIDATE -
NEEDS PRODUCT DECISION

Do not silently convert it into production behavior.
