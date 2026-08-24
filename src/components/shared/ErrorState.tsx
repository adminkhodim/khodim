import React from "react";
import { Icon } from "../ui/Icon";
import { Button } from "../ui/Button";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ title = "Terjadi Kesalahan", message = "Mohon maaf, terjadi kesalahan saat memuat data.", onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-xl border border-error-container bg-error-container/20">
      <Icon name="error" className="text-error text-4xl mb-4" />
      <h3 className="text-lg font-semibold text-error mb-2">{title}</h3>
      <p className="text-on-surface-variant text-sm max-w-sm mb-6">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Coba Lagi
        </Button>
      )}
    </div>
  );
}
