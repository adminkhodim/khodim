import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../../components/ui/Card";
import { ChartData } from "../../../lib/services/dashboard";

export function ChartArea({ data }: { data: ChartData[] }) {
  // Simple CSS-based bar chart for MVP to avoid external dependencies
  const maxVal = Math.max(...data.flatMap(d => [d.income, d.expense]));

  return (
    <Card className="border-outline/20 flex flex-col h-full">
      <CardHeader>
        <CardTitle className="text-lg">Ringkasan Keuangan (Bulan ini)</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-end min-h-[250px]">
        <div className="flex justify-between items-end h-48 gap-2 w-full mt-4">
          {data.map((d, i) => (
            <div key={i} className="flex flex-col items-center flex-1 gap-2">
              <div className="flex items-end gap-1 w-full h-full justify-center group relative">
                {/* Income Bar */}
                <div 
                  className="bg-primary/80 hover:bg-primary rounded-t-sm w-1/3 transition-all cursor-pointer"
                  style={{ height: `${(d.income / maxVal) * 100}%` }}
                ></div>
                {/* Expense Bar */}
                <div 
                  className="bg-secondary/80 hover:bg-secondary rounded-t-sm w-1/3 transition-all cursor-pointer"
                  style={{ height: `${(d.expense / maxVal) * 100}%` }}
                ></div>
                
                {/* Tooltip (simplified) */}
                <div className="absolute -top-12 opacity-0 group-hover:opacity-100 bg-surface-container-high text-on-surface text-xs p-2 rounded shadow-soft transition-opacity pointer-events-none whitespace-nowrap z-10">
                  <span className="text-primary font-bold">In: {d.income}</span><br />
                  <span className="text-secondary font-bold">Out: {d.expense}</span>
                </div>
              </div>
              <span className="text-xs text-on-surface-variant">{d.month}</span>
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-4 mt-6">
          <div className="flex items-center gap-2 text-sm text-on-surface-variant">
            <div className="w-3 h-3 rounded-sm bg-primary/80"></div>
            Pemasukan
          </div>
          <div className="flex items-center gap-2 text-sm text-on-surface-variant">
            <div className="w-3 h-3 rounded-sm bg-secondary/80"></div>
            Pengeluaran
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
