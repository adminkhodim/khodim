import React from "react";
import { TahfidzProgress, TahfidzRecord } from "@/lib/services/tahfidz";
import { Icon } from "@/components/ui/Icon";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";

interface TahfidzDetailPanelProps {
  progress: TahfidzProgress;
  history: TahfidzRecord[];
  onClose: () => void;
}

export function TahfidzDetailPanel({ progress, history, onClose }: TahfidzDetailPanelProps) {
  const initials = progress.santriName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface-container-lowest">
      {/* Panel Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold text-on-surface">Detail Progres Tahfidz</h2>
        <button
          onClick={onClose}
          className="p-1.5 text-on-surface-variant hover:bg-surface-container rounded-md transition-colors"
        >
          <Icon name="close" />
        </button>
      </div>

      {/* Santri Meta Profile */}
      <div className="flex items-center gap-4 mb-6 pb-4 border-b border-outline-variant/30">
        <Avatar
          fallback={initials}
          size="lg"
          className="bg-primary/10 text-primary font-bold text-lg"
        />
        <div className="truncate">
          <h3 className="text-lg font-bold text-on-surface truncate">{progress.santriName}</h3>
          <p className="text-xs text-on-surface-variant">ID: {progress.santriId} &bull; NIS: {progress.nis}</p>
        </div>
      </div>

      {/* Details Container */}
      <div className="space-y-6 flex-1 overflow-y-auto pr-1">
        {/* Info Akademik & Halaqah */}
        <div>
          <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-3 border-b border-outline-variant pb-1">
            Informasi Halaqah
          </h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-on-surface-variant text-[11px] uppercase tracking-wider">Halaqah</p>
              <p className="text-on-surface font-semibold mt-0.5">{progress.halaqah}</p>
            </div>
            <div>
              <p className="text-on-surface-variant text-[11px] uppercase tracking-wider">Muhafiz</p>
              <p className="text-on-surface font-semibold mt-0.5">{progress.muhafiz}</p>
            </div>
            <div>
              <p className="text-on-surface-variant text-[11px] uppercase tracking-wider">Kelas</p>
              <p className="text-on-surface font-medium mt-0.5">{progress.class}</p>
            </div>
            <div>
              <p className="text-on-surface-variant text-[11px] uppercase tracking-wider">Asrama</p>
              <p className="text-on-surface font-medium mt-0.5">{progress.room}</p>
            </div>
          </div>
        </div>

        {/* Resume Progres Hafalan */}
        <div>
          <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-3 border-b border-outline-variant pb-1">
            Status Hafalan
          </h4>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-on-surface-variant text-[11px] uppercase tracking-wider">Total Hafalan</p>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-xl font-bold text-primary">{progress.totalJuzMemorized}</span>
                  <span className="text-xs text-on-surface-variant font-medium">dari 30 Juz</span>
                </div>
              </div>
              <div>
                <p className="text-on-surface-variant text-[11px] uppercase tracking-wider">Setoran Terakhir</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <Badge variant={progress.status === "Ziyadah" ? "success" : "warning"}>
                    {progress.status}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Visual target progress bar */}
            <div>
              <div className="flex justify-between text-[11px] font-bold text-on-surface-variant mb-1">
                <span>Progres Target</span>
                <span>{Math.round((progress.totalJuzMemorized / 30) * 100)}%</span>
              </div>
              <div className="w-full bg-surface-container-high h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-300"
                  style={{ width: `${(progress.totalJuzMemorized / 30) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Riwayat Setoran */}
        <div>
          <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider mb-3 border-b border-outline-variant pb-1">
            Riwayat Setoran
          </h4>
          {history.length === 0 ? (
            <p className="text-sm text-on-surface-variant text-center py-4">
              Belum ada riwayat setoran hafalan.
            </p>
          ) : (
            <div className="relative border-l border-outline-variant/50 ml-2.5 pl-4 space-y-5">
              {history.map((record) => (
                <div key={record.id} className="relative group">
                  {/* Timeline point indicator */}
                  <span className="absolute -left-[22.5px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-background border border-outline-variant">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                  </span>

                  {/* Record content */}
                  <div>
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
                      <p className="text-xs text-on-surface-variant font-medium">
                        {formatDate(record.date)}
                      </p>
                      <div className="flex gap-1">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                          record.type === "Ziyadah" 
                            ? "bg-primary-container/20 text-primary border-primary/20" 
                            : "bg-secondary-container/20 text-on-secondary-container border-secondary-container/30"
                        }`}>
                          {record.type}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                          record.status === "Lancar" 
                            ? "bg-[#f5fff7] text-[#006948] border-[#85f8c4]" 
                            : "bg-[#fffbf0] text-[#7a5a00] border-[#ffdf99]"
                        }`}>
                          {record.status}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-on-surface">
                      Juz {record.juz} &bull; {record.surah} ({record.verseRange})
                    </p>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Muhafiz: {record.muhafiz}
                    </p>
                    {record.notes && (
                      <p className="text-xs text-on-surface-variant bg-surface-container-low p-2 rounded-lg mt-2 border-l-2 border-primary italic">
                        &ldquo;{record.notes}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
