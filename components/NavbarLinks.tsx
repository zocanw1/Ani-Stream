"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = { href: string; label: string; exact?: boolean };

export default function NavbarLinks({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const isOtakudesu = pathname.startsWith("/otakudesu");

  const items: NavItem[] = isOtakudesu
    ? [
        { href: "/otakudesu", label: "Home", exact: true },
        { href: "/otakudesu/ongoing", label: "Ongoing" },
        { href: "/otakudesu/completed", label: "Tamat" },
        { href: "/otakudesu/schedule", label: "Jadwal" },
        { href: "/otakudesu/genres", label: "Genre" },
        { href: "/otakudesu/anime/unlimited", label: "Semua" },
      ]
    : [
        { href: "/", label: "Home", exact: true },
        { href: "/popular", label: "Ongoing" },
        { href: "/otakudesu/completed", label: "Tamat" },
        { href: "/otakudesu/schedule", label: "Jadwal" },
        { href: "/otakudesu/genres", label: "Genre" },
        { href: "/otakudesu/anime/unlimited", label: "Semua" },
      ];

  return (
    <div className={`nav-links ${className}`} role="navigation" aria-label="Navigasi utama">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} prefetch={false} className="nav-link" aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
