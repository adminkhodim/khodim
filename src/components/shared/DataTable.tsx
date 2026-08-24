import React from "react";

interface DataTableProps {
  columns: { key: string; label: string }[];
  data: Record<string, React.ReactNode>[];
}

export function DataTable({ columns, data }: DataTableProps) {
  return (
    <div className="w-full overflow-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
      <table className="w-full text-sm text-left">
        <thead className="bg-surface-container-low text-on-surface-variant text-xs uppercase">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-6 py-3 font-medium">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-8 text-center text-on-surface-variant">
                Tidak ada data
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={i} className="border-t border-outline-variant hover:bg-surface-container-low transition-colors">
                {columns.map((col) => (
                  <td key={col.key} className="px-6 py-4 text-on-surface">
                    {row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
