import React from "react";

export function Icon({ name, className = "", filled = false }: { name: string; className?: string; filled?: boolean }) {
  return (
    <span
      className={`material-symbols-outlined ${filled ? 'fill-1' : ''} ${className}`}
      style={{ fontSize: "inherit" }}
    >
      {name}
    </span>
  );
}
