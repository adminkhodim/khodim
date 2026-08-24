import React from "react";
import { Card, CardContent } from "../../../components/ui/Card";
import { Icon } from "../../../components/ui/Icon";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: string;
  trend?: string;
  trendUp?: boolean;
}

export function StatCard({ title, value, icon, trend, trendUp }: StatCardProps) {
  return (
    <Card className="border-outline/20">
      <CardContent className="p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-on-surface-variant mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-on-surface">{value}</h3>
          {trend && (
            <p className={`text-xs mt-2 flex items-center gap-1 ${trendUp ? 'text-primary' : 'text-error'}`}>
              <Icon name={trendUp ? 'arrow_upward' : 'arrow_downward'} className="text-[14px]" />
              {trend}
            </p>
          )}
        </div>
        <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center text-primary">
          <Icon name={icon} className="text-2xl" />
        </div>
      </CardContent>
    </Card>
  );
}
