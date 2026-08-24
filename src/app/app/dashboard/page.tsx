"use client";

import React, { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { dashboardService, DashboardData } from "@/lib/services/dashboard";
import { StatCard } from "@/features/dashboard/components/StatCard";
import { ApprovalCard } from "@/features/dashboard/components/ApprovalCard";
import { RecentActivity } from "@/features/dashboard/components/RecentActivity";
import { ChartArea } from "@/features/dashboard/components/ChartArea";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const res = await dashboardService.getDashboardData();
      setData(res);
      setLoading(false);
    };
    loadData();
  }, []);

  return (
    <div className="dark-dashboard min-h-full rounded-xl bg-background p-4 sm:p-6 -m-4 sm:-m-6 lg:-m-8">
      <PageHeader title="Dashboard" subtitle="Ringkasan operasional pesantren hari ini." />
      
      {loading ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl border border-outline/20 p-6 bg-surface-container-lowest">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-8 w-16" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl border border-outline/20 h-96 p-6 bg-surface-container-lowest">
              <Skeleton className="h-full w-full" />
            </div>
            <div className="rounded-xl border border-outline/20 h-96 p-6 bg-surface-container-lowest">
              <Skeleton className="h-full w-full" />
            </div>
          </div>
        </>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard title="Total Santri Aktif" value={data.stats.totalSantri} icon="groups" trend="Naik 2%" trendUp={true} />
            <StatCard title="Kehadiran Subuh" value={`${data.stats.kehadiranSubuh}%`} icon="how_to_reg" trend="Turun 1%" trendUp={false} />
            <StatCard title="Tagihan Lunas" value={`${data.stats.tagihanLunas}%`} icon="account_balance_wallet" trend="Stabil" trendUp={true} />
            <StatCard title="Izin Pending" value={data.stats.izinPending} icon="pending_actions" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <ChartArea data={data.chartData} />
            </div>
            <div className="flex flex-col gap-6">
              <div className="flex-1">
                <ApprovalCard approval={data.approval} />
              </div>
              <div className="flex-1">
                <RecentActivity activities={data.activities} />
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
