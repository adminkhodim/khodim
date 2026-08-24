import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../../components/ui/Card";
import { Button } from "../../../components/ui/Button";
import { Icon } from "../../../components/ui/Icon";
import { ApprovalRequest } from "../../../lib/services/dashboard";

export function ApprovalCard({ approval }: { approval: ApprovalRequest }) {
  return (
    <Card className="border-outline/20 flex flex-col h-full">
      <CardHeader>
        <CardTitle className="text-lg">Persetujuan Menunggu</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between">
        <div className="bg-surface-container-low rounded-lg p-4 border border-outline-variant mb-4">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="font-semibold text-on-surface">{approval.nama}</p>
              <p className="text-xs text-on-surface-variant">{approval.kelas}</p>
            </div>
            <span className="text-xs text-on-surface-variant bg-surface-container px-2 py-1 rounded-full">
              {approval.id}
            </span>
          </div>
          <p className="text-sm text-on-surface mt-2">{approval.alasan}</p>
          <p className="text-xs text-on-surface-variant mt-2 flex items-center gap-1">
            <Icon name="schedule" className="text-[14px]" /> {approval.waktu}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1 text-error border-error-container hover:bg-error-container">Tolak</Button>
          <Button className="flex-1">Setujui</Button>
        </div>
      </CardContent>
    </Card>
  );
}
