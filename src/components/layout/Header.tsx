"use client";

import React from "react";
import Link from "next/link";
import { Icon } from "../ui/Icon";
import { Avatar } from "../ui/Avatar";
import { usePathname } from "next/navigation";
import { navigationRegistry } from "../../lib/navigation/registry";

export function Breadcrumb() {
  const pathname = usePathname();
  
  // Very simplistic breadcrumb derivation based on exact match of href.
  // A robust one would traverse the tree.
  const currentItem = navigationRegistry.find(item => pathname.startsWith(item.href));
  const subItem = currentItem?.children?.find(child => pathname === child.href);

  return (
    <div className="hidden sm:flex items-center gap-2 text-sm text-on-surface-variant">
      <Link href="/app/dashboard" className="hover:text-primary transition-colors">Home</Link>
      {currentItem && (
        <>
          <Icon name="chevron_right" className="text-[16px]" />
          <Link href={currentItem.href} className={`transition-colors ${subItem ? 'hover:text-primary' : 'text-on-surface font-medium'}`}>{currentItem.label}</Link>
        </>
      )}
      {subItem && (
        <>
          <Icon name="chevron_right" className="text-[16px]" />
          <span className="text-on-surface font-medium">{subItem.label}</span>
        </>
      )}
    </div>
  );
}

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="h-[72px] border-b border-outline-variant bg-surface-container-lowest flex items-center justify-between px-4 sm:px-6 sticky top-0 z-40">
      <div className="flex items-center gap-4">
        <button onClick={onMenuClick} className="md:hidden p-2 -ml-2 text-on-surface-variant hover:bg-surface-container rounded-md">
          <Icon name="menu" />
        </button>
        <Breadcrumb />
      </div>
      <div className="flex items-center gap-3">
        <button className="p-2 text-on-surface-variant hover:bg-surface-container rounded-full transition-colors relative">
          <Icon name="notifications" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error"></span>
        </button>
        <div className="h-8 w-px bg-outline-variant mx-1 hidden sm:block"></div>
        <button className="flex items-center gap-2 hover:bg-surface-container rounded-full p-1 pr-3 transition-colors">
          <Avatar fallback="AD" size="sm" />
          <Icon name="expand_more" className="text-on-surface-variant text-[18px]" />
        </button>
      </div>
    </header>
  );
}
