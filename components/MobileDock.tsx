"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Clock3, Flame, Home, ListVideo, Search, Layers3 } from "lucide-react";

type DockItem = { href: string; label: string; icon: typeof Home; exact?: boolean };

const defaultItems: DockItem[] = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/popular", label: "Populer", icon: Flame },
  { href: "/search", label: "Cari", icon: Search },
  { href: "/batch", label: "Batch", icon: Layers3 },
  { href: "/history", label: "History", icon: Clock3 },
];

const otakudesuItems: DockItem[] = [
  { href: "/otakudesu", label: "Home", icon: Home, exact: true },
  { href: "/otakudesu/ongoing", label: "Ongoing", icon: Flame },
  { href: "/otakudesu/completed", label: "Tamat", icon: ListVideo },
  { href: "/otakudesu/schedule", label: "Jadwal", icon: CalendarDays },
  { href: "/history", label: "History", icon: Clock3 },
];

export default function MobileDock() {
  const pathname = usePathname();
  const items = pathname.startsWith("/otakudesu") ? otakudesuItems : defaultItems;

  return (
    <nav className="mobile-dock md:hidden" aria-label="Navigasi mobile">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} prefetch={false} aria-current={active ? "page" : undefined}>
            <Icon size={19} strokeWidth={active ? 2.6 : 2} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
