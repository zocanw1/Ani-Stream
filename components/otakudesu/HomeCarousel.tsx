"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

type OtakudesuAnime = {
  title: string;
  poster: string;
  episodes?: number | string;
  animeId: string;
  href: string;
};

export default function HomeCarousel({ data }: { data: OtakudesuAnime[] }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const reduce = useReducedMotion();

  const cleanSlug = (href: string) => href.replace(/^\/anime\/anime\//, "");

  useEffect(() => {
    if (data.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % data.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [data]);

  if (data.length === 0) return null;

  return (
    <section className="relative w-full overflow-hidden mb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto mt-6">
      <div className="relative w-full h-[420px] sm:h-[500px] lg:h-[560px] rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={data[currentSlide].animeId}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
          >
            <div className="absolute inset-0">
              <Image src={data[currentSlide].poster} alt="" fill className="object-cover" priority />
            </div>
            {/* Solid legibility panel — no gradient */}
            <div className="absolute inset-x-0 bottom-0 bg-[rgba(16,18,23,0.94)] px-6 py-8 sm:px-12 lg:px-16">
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3 py-1 rounded-lg bg-[var(--primary)] text-white text-[10px] font-black uppercase tracking-widest">
                  New Update
                </span>
                <span className="px-3 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[10px] font-black text-white uppercase tracking-widest">
                  Episode {data[currentSlide].episodes}
                </span>
              </div>

              <h2 className="mt-4 text-3xl sm:text-5xl lg:text-6xl font-black text-white leading-[1.1]">
                {data[currentSlide].title}
              </h2>

              <div className="flex items-center gap-4 pt-6">
                <Link
                  href={`/otakudesu/anime/${cleanSlug(data[currentSlide].href)}`}
                  prefetch={false}
                  className="btn-primary px-8 py-4 text-xs font-black uppercase tracking-widest flex items-center gap-3"
                >
                  Tonton Sekarang
                </Link>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="absolute bottom-4 right-6 z-30 flex gap-3">
          {data.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              aria-label={`Tampilkan slide ${i + 1}`}
              aria-pressed={i === currentSlide}
              className={`h-1.5 transition-all duration-300 rounded-full ${i === currentSlide ? 'w-8 bg-[var(--primary)]' : 'w-4 bg-[var(--border-strong)] hover:bg-[var(--text-dim)]'}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
