export type NavigationItem = {
  label: string;
  href: string;
  module: string;
  icon?: string;
  permission?: string;
  children?: NavigationItem[];
};

export const navigationRegistry: NavigationItem[] = [
  {
    label: "Dashboard",
    href: "/app/dashboard",
    module: "dashboard",
    icon: "dashboard",
  },
  {
    label: "Kesantrian",
    href: "/app/kesantrian/santri",
    module: "kesantrian",
    icon: "groups",
    children: [
      { label: "Data Santri", href: "/app/kesantrian/santri", module: "kesantrian" },
      { label: "Penerimaan Baru", href: "/app/kesantrian/penerimaan", module: "kesantrian" },
      { label: "Kamar & Asrama", href: "/app/kesantrian/asrama", module: "kesantrian" },
      { label: "Jadwal Kegiatan", href: "/app/kesantrian/jadwal", module: "kesantrian" },
      { label: "Absensi Santri", href: "/app/kesantrian/absensi", module: "kesantrian" },
      { label: "Kesehatan", href: "/app/kesantrian/kesehatan", module: "kesantrian" },
      { label: "Perizinan", href: "/app/kesantrian/perizinan", module: "kesantrian" },
      { label: "Pelanggaran", href: "/app/kesantrian/pelanggaran", module: "kesantrian" },
      { label: "Alumni", href: "/app/kesantrian/alumni", module: "kesantrian" },
      { label: "Laporan", href: "/app/kesantrian/laporan", module: "kesantrian" },
    ],
  },
  {
    label: "Kepegawaian",
    href: "/app/kepegawaian/pegawai",
    module: "kepegawaian",
    icon: "badge",
    children: [
      { label: "Data Pegawai", href: "/app/kepegawaian/pegawai", module: "kepegawaian" },
      { label: "Struktur Organisasi", href: "/app/kepegawaian/struktur", module: "kepegawaian" },
      { label: "Absensi Pegawai", href: "/app/kepegawaian/absensi", module: "kepegawaian" },
      { label: "Cuti & Izin", href: "/app/kepegawaian/cuti", module: "kepegawaian" },
      { label: "Laporan", href: "/app/kepegawaian/laporan", module: "kepegawaian" },
    ],
  },
  {
    label: "Akademik",
    href: "/app/akademik/tahfidz",
    module: "akademik",
    icon: "school",
    children: [
      { label: "Tahfidz", href: "/app/akademik/tahfidz", module: "akademik" },
      { label: "Sorogan", href: "/app/akademik/sorogan", module: "akademik" },
      { label: "Diniyah", href: "/app/akademik/diniyah", module: "akademik" },
      { label: "Ujian", href: "/app/akademik/ujian", module: "akademik" },
      { label: "Rapor", href: "/app/akademik/rapor", module: "akademik" },
      { label: "Laporan", href: "/app/akademik/laporan", module: "akademik" },
    ],
  },
  {
    label: "Keuangan",
    href: "/app/keuangan/tagihan",
    module: "keuangan",
    icon: "account_balance_wallet",
    children: [
      { label: "Tagihan", href: "/app/keuangan/tagihan", module: "keuangan" },
      { label: "Uang Saku", href: "/app/keuangan/uang-saku", module: "keuangan" },
      { label: "Donasi", href: "/app/keuangan/donasi", module: "keuangan" },
      { label: "Penggajian", href: "/app/keuangan/penggajian", module: "keuangan" },
      { label: "Pengeluaran", href: "/app/keuangan/pengeluaran", module: "keuangan" },
      { label: "Laporan", href: "/app/keuangan/laporan", module: "keuangan" },
    ],
  },
  {
    label: "Akuntansi",
    href: "/app/akuntansi/jurnal",
    module: "akuntansi",
    icon: "receipt_long",
    children: [
      { label: "Jurnal", href: "/app/akuntansi/jurnal", module: "akuntansi" },
      { label: "Buku Besar", href: "/app/akuntansi/buku-besar", module: "akuntansi" },
      { label: "Laba Rugi", href: "/app/akuntansi/laba-rugi", module: "akuntansi" },
      { label: "Neraca", href: "/app/akuntansi/neraca", module: "akuntansi" },
      { label: "Arus Kas", href: "/app/akuntansi/arus-kas", module: "akuntansi" },
    ],
  },
  {
    label: "Pengumuman",
    href: "/app/pengumuman",
    module: "pengumuman",
    icon: "campaign",
    children: [
      { label: "Buat", href: "/app/pengumuman/buat", module: "pengumuman" },
      { label: "Notifikasi", href: "/app/pengumuman/notifikasi", module: "pengumuman" },
      { label: "Template", href: "/app/pengumuman/template", module: "pengumuman" },
      { label: "Riwayat", href: "/app/pengumuman/riwayat", module: "pengumuman" },
    ],
  },
  {
    label: "Laporan",
    href: "/app/laporan",
    module: "laporan",
    icon: "bar_chart",
  },
  {
    label: "Pimpinan",
    href: "/app/pimpinan",
    module: "pimpinan",
    icon: "admin_panel_settings",
  },
  {
    label: "Pengaturan",
    href: "/app/pengaturan/pengguna",
    module: "pengaturan",
    icon: "settings",
    children: [
      { label: "Pengguna", href: "/app/pengaturan/pengguna", module: "pengaturan" },
      { label: "Peran", href: "/app/pengaturan/peran", module: "pengaturan" },
      { label: "Pesantren", href: "/app/pengaturan/pesantren", module: "pengaturan" },
      { label: "Langganan", href: "/app/pengaturan/langganan", module: "pengaturan" },
      { label: "Backup", href: "/app/pengaturan/backup", module: "pengaturan" },
    ],
  },
];
