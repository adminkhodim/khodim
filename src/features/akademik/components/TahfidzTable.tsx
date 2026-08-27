import React from "react";
import { TahfidzProgress } from "@/lib/services/tahfidz";
import { Badge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";

interface TahfidzTableProps {
  data: TahfidzProgress[];
  onRowClick: (santriId: string) => void;
  selectedId?: string | null;
}

export function TahfidzTable({ data, onRowClick, selectedId }: TahfidzTableProps) {
  return (
    <div className="w-full overflow-auto rounded-xl border border-outline-variant bg-surface-container-lowest shadow-soft">
      <table className="w-full text-sm text-left border-collapse min-w-[800px]">
        <thead className="bg-surface-container-low border-b border-outline-variant/50 text-on-surface-variant text-xs uppercase">
          <tr>
            <th className="px-6 py-4 font-semibold w-[25%]">Santri</th>
            <th className="px-6 py-4 font-semibold w-[25%]">Progress Saat Ini</th>
            <th className="px-6 py-4 font-semibold w-[15%]">Status</th>
            <th className="px-6 py-4 font-semibold w-[35%]">Progress Hafalan (0-30 Juz)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/30">
          {data.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">
                Tidak ada data progres tahfidz
              </td>
            </tr>
          ) : (
            data.map((row) => {
              const isSelected = selectedId === row.santriId;
              const progressPercent = (row.totalJuzMemorized / 30) * 100;
              const initials = row.santriName
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase();

              return (
                <tr
                  key={row.santriId}
                  onClick={() => onRowClick(row.santriId)}
                  className={`cursor-pointer transition-colors border-t border-outline-variant/30 ${
                    isSelected ? "bg-primary-container/10" : "hover:bg-surface-container-low"
                  }`}
                >
                  {/* Santri Column */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar
                        fallback={initials}
                        size="sm"
                        className="bg-primary/10 text-primary font-bold"
                      />
                      <div>
                        <p className="font-semibold text-on-surface">{row.santriName}</p>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">ID: {row.santriId}</p>
                      </div>
                    </div>
                  </td>

                  {/* Current Progress Column */}
                  <td className="px-6 py-4">
                    <p className="font-semibold text-on-surface">Juz {row.currentJuz}</p>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">
                      {row.currentSurah}, {row.currentVerseRange}
                    </p>
                  </td>

                  {/* Status Column */}
                  <td className="px-6 py-4">
                    <Badge variant={row.status === "Ziyadah" ? "success" : "warning"}>
                      {row.status}
                    </Badge>
                  </td>

                  {/* Progress Bar Column */}
                  <td className="px-6 py-4 pr-8">
                    <div className="flex justify-end mb-1.5">
                      <span className="text-[10px] font-bold text-on-surface-variant">
                        {row.totalJuzMemorized}/30
                      </span>
                    </div>
                    <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
