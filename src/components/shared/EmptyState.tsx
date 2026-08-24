import React from "react";
import { Icon } from "../ui/Icon";
import { Button } from "../ui/Button";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon = "inbox", title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-container text-primary mb-4">
        <Icon name={icon} className="text-3xl" />
      </div>
      <h3 className="text-lg font-semibold text-on-surface mb-2">{title}</h3>
      <p className="text-on-surface-variant text-sm max-w-sm mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} icon={<Icon name="add" />}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
