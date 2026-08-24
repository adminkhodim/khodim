import React from "react";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  fallback?: string;
  size?: "sm" | "md" | "lg";
}

export function Avatar({ src, fallback, size = "md", className = "", ...props }: AvatarProps) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base"
  };

  return (
    <div className={`relative flex shrink-0 overflow-hidden rounded-full bg-surface-container ${sizes[size]} ${className}`} {...props}>
      {src ? (
        <img className="aspect-square h-full w-full object-cover" src={src} alt="Avatar" />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-medium text-on-surface">
          {fallback}
        </div>
      )}
    </div>
  );
}
