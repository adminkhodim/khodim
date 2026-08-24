import React from "react";
import { Santri } from "../../../lib/services/santri";
import { Badge } from "../../../components/ui/Badge";
import { Avatar } from "../../../components/ui/Avatar";

interface SantriTableProps {
  data: Santri[];
  onRowClick: (id: string) => void;
  selectedId?: string | null;
}

export function SantriTable({ data, onRowClick, selectedId }: SantriTableProps) {
  return (
    <div className="w-full overflow-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
      <table className="w-full text-sm text-left">
        <thead className="bg-surface-container-low text-on-surface-variant text-xs uppercase">
          <tr>
            <th className="px-6 py-3 font-medium">Santri</th>
            <th className="px-6 py-3 font-medium">NIS</th>
            <th className="px-6 py-3 font-medium">Kelas & Asrama</th>
            <th className="px-6 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-6 py-8 text-center text-on-surface-variant">
                Tidak ada data
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr 
                key={row.id} 
                onClick={() => onRowClick(row.id)}
                className={`border-t border-outline-variant cursor-pointer transition-colors ${selectedId === row.id ? 'bg-primary-container/20' : 'hover:bg-surface-container-low'}`}
              >
                <td className="px-6 py-4 flex items-center gap-3">
                  <Avatar fallback={row.name.substring(0,2).toUpperCase()} size="sm" />
                  <span className="font-medium text-on-surface">{row.name}</span>
                </td>
                <td className="px-6 py-4 text-on-surface-variant">{row.nis}</td>
                <td className="px-6 py-4 text-on-surface-variant">
                  {row.class} <br/> <span className="text-xs">{row.room}</span>
                </td>
                <td className="px-6 py-4">
                  <Badge variant={row.status === 'Aktif' ? 'success' : row.status === 'Nonaktif' ? 'error' : 'default'}>
                    {row.status}
                  </Badge>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
