import React from "react";

export function Toast({ message, type = "info" }: { message: string, type?: "success" | "error" | "info" | "warning" }) {
  // Simplistic presentation component. Actual toast needs context/portal.
  const bg = {
    success: "bg-primary text-on-primary",
    error: "bg-error text-on-error",
    warning: "bg-secondary-container text-on-secondary-container",
    info: "bg-surface-container-highest text-on-surface"
  };

  return (
    <div className={`fixed bottom-4 right-4 rounded-lg px-4 py-3 shadow-glass flex items-center gap-2 ${bg[type]}`}>
      {message}
    </div>
  );
}
