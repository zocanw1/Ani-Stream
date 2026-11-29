import type { Metadata } from "next";
import { Geist, Nunito } from "next/font/google";
import Link from "next/link";
import { Play } from "lucide-react";

import "./globals.css";
import AuthMenu from "@/components/AuthMenu";
import MobileDock from "@/components/MobileDock";
import NavbarLinks from "@/components/NavbarLinks";
import NavbarSearch from "@/components/NavbarSearch";
import SourceInitializer from "@/components/SourceInitializer";
import SourceSwitcher from "@/components/SourceSwitcher";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AniStream - Nonton Anime Sub Indo",
  description: "Platform streaming anime subtitle Indonesia dengan jadwal rilis, pencarian, dan riwayat tontonan.",
  keywords: ["anime", "streaming", "nonton anime", "subtitle indonesia", "sub indo"],
};

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" prefetch={false} className="brand-link" aria-label="AniStream beranda">
      <span className="brand-mark" aria-hidden="true"><Play size={17} fill="currentColor" /></span>
      {!compact && (
        <span className="brand-wordmark"><span>ANI</span>STREAM</span>
      )}
    </Link>
  );
}

function SiteHeader() {
  return (
    <header className="site-header">
      <nav className="site-header__inner" aria-label="Navigasi utama">
        <Brand />
        <NavbarLinks className="site-header__nav" />
        <div className="site-header__actions">
          <div className="site-header__search"><NavbarSearch /></div>
          <SourceSwitcher className="hidden md:inline-flex" />
          <AuthMenu />
        </div>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <Brand compact />
        <nav className="site-footer__nav" aria-label="Navigasi footer">
          <Link href="/" prefetch={false}>Beranda</Link>
          <Link href="/popular" prefetch={false}>Ongoing</Link>
          <Link href="/otakudesu/completed" prefetch={false}>Tamat</Link>
          <Link href="/otakudesu/schedule" prefetch={false}>Jadwal</Link>
        </nav>
        <p>&copy; {new Date().getFullYear()} AniStream. Untuk tujuan edukasi.</p>
      </div>
    </footer>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${geist.variable} ${nunito.variable} min-h-screen antialiased`}>
        <a href="#main-content" className="skip-link">Lewati ke konten</a>
        <SourceInitializer />
        <SiteHeader />
        <main id="main-content" className="site-main">{children}</main>
        <Footer />
        <MobileDock />
      </body>
    </html>
  );
}

