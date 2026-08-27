import React from "react";
import { TahfidzStats as StatsType } from "@/lib/services/tahfidz";
import { Icon } from "@/components/ui/Icon";
import { Card } from "@/components/ui/Card";

interface TahfidzStatsProps {
  stats: StatsType;
}

export function TahfidzStats({ stats }: TahfidzStatsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-6">
      {/* Card 1: Khatam Bulan Ini */}
      <Card className="p-6 flex items-center gap-5 relative overflow-hidden group">
        <div className="w-12 h-12 rounded-xl bg-[#fffbf0] flex items-center justify-center text-[#ba8a1a] shrink-0">
          <Icon name="verified" className="text-[24px]" />
        </div>
        <div>
          <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
            Khatam Bulan Ini
          </p>
          <p className="font-display text-3xl font-bold text-on-surface">
            {stats.khatamBulanIni}{" "}
            <span className="text-sm font-medium text-on-surface-variant">Santri</span>
          </p>
        </div>
        <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
          <Icon name="menu_book" className="text-[100px]" />
        </div>
      </Card>

      {/* Card 2: Rata-Rata Hafalan Baru */}
      <Card className="p-6 flex items-center gap-5 relative overflow-hidden group">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
          <Icon name="trending_up" className="text-[24px]" />
        </div>
        <div>
          <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
            Rata-Rata Hafalan Baru
          </p>
          <p className="font-display text-3xl font-bold text-on-surface flex items-baseline gap-1.5">
            {stats.rataRataHafalanBaru}{" "}
            <span className="text-sm font-medium text-on-surface-variant">Baris/Hari</span>
          </p>
        </div>
        <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
          <Icon name="show_chart" className="text-[100px]" />
        </div>
      </Card>

      {/* Card 3: Total Hafalan Terkumpul */}
      <Card className="p-6 flex items-center gap-5 relative overflow-hidden group">
        <div className="w-12 h-12 rounded-xl bg-secondary-container/50 flex items-center justify-center text-on-secondary-container shrink-0">
          <Icon name="library_books" className="text-[24px]" />
        </div>
        <div>
          <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
            Total Hafalan Terkumpul
          </p>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold text-on-surface">
              {stats.totalHafalanTerkumpul}
            </span>
            <span className="text-sm font-medium text-on-surface-variant">Juz</span>
          </div>
        </div>
        <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
          <Icon name="import_contacts" className="text-[100px]" />
        </div>
      </Card>
    </div>
  );
}
