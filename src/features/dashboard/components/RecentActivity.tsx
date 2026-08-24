import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../../components/ui/Card";
import { Icon } from "../../../components/ui/Icon";
import { RecentActivity as RecentActivityType } from "../../../lib/services/dashboard";

export function RecentActivity({ activities }: { activities: RecentActivityType[] }) {
  return (
    <Card className="border-outline/20 h-full">
      <CardHeader>
        <CardTitle className="text-lg">Aktivitas Terakhir</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {activities.map((act) => (
            <div key={act.id} className="flex gap-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${act.bgClass} ${act.textClass}`}>
                <Icon name={act.type} />
              </div>
              <div>
                <p className="text-sm font-medium text-on-surface">{act.title}</p>
                <p className="text-sm text-on-surface-variant">{act.desc}</p>
                <p className="text-xs text-on-surface-variant mt-1">{act.time}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
