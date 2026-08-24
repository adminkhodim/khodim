"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "../ui/Icon";
import { navigationRegistry } from "../../lib/navigation/registry";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex flex-col w-[var(--spacing-sidebar)] border-r border-outline-variant bg-surface-container-lowest h-screen sticky top-0">
      <div className="p-6 border-b border-outline-variant">
        <Link href="/app/dashboard" className="flex items-center gap-2">
          <div className="bg-primary text-on-primary w-8 h-8 rounded flex items-center justify-center font-bold">
            K
          </div>
          <span className="font-display font-bold text-xl text-on-surface">Khodim.id</span>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {navigationRegistry.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors font-medium text-sm ${isActive ? 'bg-primary-container text-on-primary-container' : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'}`}
            >
              {item.icon && <Icon name={item.icon} filled={isActive} />}
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-outline-variant">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
            <Icon name="person" />
          </div>
          <div className="flex-1 truncate">
            <div className="text-sm font-medium text-on-surface truncate">Admin Khodim</div>
            <div className="text-xs text-on-surface-variant truncate">Administrator</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
