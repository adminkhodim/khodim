export interface DashboardStats {
  totalSantri: number;
  kehadiranSubuh: number;
  tagihanLunas: number;
  izinPending: number;
}

export interface ApprovalRequest {
  id: string;
  nama: string;
  kelas: string;
  alasan: string;
  waktu: string;
}

export interface RecentActivity {
  id: string;
  type: "person_add" | "check_circle" | "edit_document" | "warning";
  title: string;
  desc: string;
  time: string;
  bgClass: string;
  textClass: string;
}

export interface ChartData {
  month: string;
  income: number;
  expense: number;
}

export interface DashboardData {
  stats: DashboardStats;
  approval: ApprovalRequest;
  activities: RecentActivity[];
  chartData: ChartData[];
}

export const mockDashboardData: DashboardData = {
  stats: {
    totalSantri: 342,
    kehadiranSubuh: 93,
    tagihanLunas: 87,
    izinPending: 3,
  },
  approval: {
    id: "REQ-001",
    nama: "Ahmad Fauzi",
    kelas: "Kelas 11 IPA - Asrama Umar",
    alasan: "Menghadiri acara pernikahan kakak kandung di luar kota.",
    waktu: "Hari ini, 08:30 WIB",
  },
  activities: [
    {
      id: "act-1",
      type: "person_add",
      title: "Pendaftaran Baru",
      desc: "Muhammad Yusuf",
      time: "10 menit yang lalu",
      bgClass: "bg-[#adedd3]",
      textClass: "text-[#306d58]",
    },
    {
      id: "act-2",
      type: "check_circle",
      title: "Pembayaran SPP",
      desc: "Siti Aminah Kelas 10",
      time: "45 menit yang lalu",
      bgClass: "bg-primary-container",
      textClass: "text-on-primary-container",
    },
    {
      id: "act-3",
      type: "edit_document",
      title: "Pembaruan Data",
      desc: "Kurikulum Semester Genap",
      time: "2 jam yang lalu",
      bgClass: "bg-surface-container",
      textClass: "text-on-surface-variant",
    },
  ],
  chartData: [
    { month: "Jan", income: 120, expense: 90 },
    { month: "Feb", income: 130, expense: 95 },
    { month: "Mar", income: 110, expense: 100 },
    { month: "Apr", income: 140, expense: 90 },
    { month: "May", income: 150, expense: 110 },
    { month: "Jun", income: 160, expense: 105 },
  ]
};

export class DashboardService {
  async getDashboardData(): Promise<DashboardData> {
    // Simulate network delay
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(mockDashboardData);
      }, 500);
    });
  }
}

export const dashboardService = new DashboardService();
