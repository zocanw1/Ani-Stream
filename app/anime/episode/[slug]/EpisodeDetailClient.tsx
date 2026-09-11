"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import WatchRecorder from "@/components/WatchRecorder";
import Image from "next/image";
import MobileFullscreenPlayer from "@/components/MobileFullscreenPlayer";

type DownloadUrl = { title: string; url: string };
type DownloadQuality = { title: string; urls: DownloadUrl[] };
type DownloadFormat = { title: string; qualities: DownloadQuality[] };

type ServerItem = { title: string; serverId: string; href: string };
type ServerQuality = { title: string; serverList: ServerItem[] };

export type EpisodeListItem = {
  title: string;
  poster?: string;
  eps?: string | number;
  date?: string;
  releaseDate?: string;
  episodeId: string;
  href: string;
};

export type EpisodeData = {
  title: string;
  animeId: string;
  poster: string;
  releasedOn: string;
  defaultStreamingUrl: string;
  hasPrevEpisode: boolean;
  prevEpisode?: { title: string; episodeId: string; href: string };
  hasNextEpisode: boolean;
  nextEpisode?: { title: string; episodeId: string; href: string };
  synopsis: { paragraphs: string[] };
  genreList: { title: string; genreId: string; href: string }[];
  server: { qualities: ServerQuality[] };
  downloadUrl: { formats: DownloadFormat[] };
  recommendedEpisodeList?: EpisodeListItem[];
  movie?: {
    href: string;
    animeList: {
      title: string;
      poster: string;
      animeId: string;
      href: string;
      genreList: { title: string; genreId: string }[];
    }[];
  };
};

interface EpisodeDetailClientProps {
  initialData: EpisodeData;
  slug: string;
  animeMeta?: { poster: string; episodeList: EpisodeListItem[] } | null;
}

export default function EpisodeDetailClient({ initialData, slug, animeMeta = null }: EpisodeDetailClientProps) {
  const [data] = useState<EpisodeData>(initialData);
  const [playStarted, setPlayStarted] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState(initialData.downloadUrl.formats[0]?.title || "");
  const [selectedQuality, setSelectedQuality] = useState(initialData.downloadUrl.formats[0]?.qualities[0]?.title || "");
  const [streamingUrl, setStreamingUrl] = useState(initialData.defaultStreamingUrl);
  const [activeServer, setActiveServer] = useState("");
  const [switching, setSwitching] = useState(false);
  const [serverSwitchError, setServerSwitchError] = useState("");

  const cleanEpisodeSlug = (href: string) => href.replace(/^\/samehadaku\/episode\//, "");
  const cleanAnimeSlug = (href: string) => href.replace(/^\/samehadaku\/anime\//, "");

  const readEpisodeNumber = (ep: EpisodeListItem) => {
    const raw = String(ep.eps ?? "");
    const match = raw.match(/\d+/) ?? ep.title.match(/\d+/) ?? ep.href.match(/(\d+)/);
    return match ? Number.parseInt(match[0], 10) : null;
  };

  // Full episode list (oldest first) from the anime detail endpoint, with the
  // lightweight recommended list from the episode endpoint as a fallback.
  const episodeList = useMemo<EpisodeListItem[]>(() => {
    const source: EpisodeListItem[] = animeMeta?.episodeList?.length
      ? animeMeta.episodeList
      : data.recommendedEpisodeList ?? [];
    return [...source].sort((a, b) => (readEpisodeNumber(a) ?? 9e9) - (readEpisodeNumber(b) ?? 9e9));
  }, [animeMeta, data.recommendedEpisodeList]);

  const episodeListRef = useRef<HTMLDivElement | null>(null);
  const activeEpisodeRef = useRef<HTMLAnchorElement | null>(null);

  // Keep the active episode visible inside the sidebar without scrolling the page.
  useEffect(() => {
    const container = episodeListRef.current;
    const active = activeEpisodeRef.current;
    if (!container || !active) return;
    container.scrollTop = active.offsetTop - container.clientHeight / 2 + active.clientHeight / 2;
  }, [slug, episodeList.length]);


  const fetchServerUrl = async (serverId: string) => {
    try {
      setSwitching(true);
      setServerSwitchError("");
      const res = await fetch(`/api/anime/server?source=samehadaku&serverId=${encodeURIComponent(serverId)}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Gagal mengambil server");
      const json = await res.json();
      const nextUrl = json.data?.url;
      if (typeof nextUrl !== "string" || new URL(nextUrl).protocol !== "https:") {
        throw new Error("Server tidak memberikan URL streaming yang aman");
      }

      setStreamingUrl(nextUrl);
      setActiveServer(serverId);
    } catch (err) {
      console.error(err);
      setServerSwitchError("Server ini sedang tidak tersedia. Player tetap memakai server sebelumnya.");
    } finally {
      setSwitching(false);
    }
  };

  const currentFormatData = data.downloadUrl.formats.find(f => f.title === selectedFormat);
  const currentQualityData = currentFormatData?.qualities.find(q => q.title === selectedQuality);
  const animeTitle = data.title.split(" Episode")[0] || data.title;

  return (
    <div className="min-h-screen animate-fade-in font-sans">
      <WatchRecorder
        source="samehadaku"
        animeSlug={data.animeId}
        animeTitle={animeTitle}
        episodeSlug={slug}
        episodeTitle={data.title}
        posterUrl={data.poster}
        animePath={`/anime/${data.animeId}`}
        episodePath={`/anime/episode/${slug}`}
        playerSrc={streamingUrl}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">

        {/* ── Title & Meta ──────────────────────────── */}
        <div className="space-y-4">
          <div className="flex items-start gap-4">
            <Link
              href={`/anime/${data.animeId}`}
              prefetch={false}
              className="mt-1 flex-shrink-0 w-10 h-10 rounded-xl bg-white/5 hover:bg-[var(--primary-soft)] border border-white/10 flex items-center justify-center transition-all group active:scale-95"
            >
              <svg className="w-5 h-5 text-gray-400 group-hover:text-[var(--primary)]" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight tracking-tight drop-shadow-md">{data.title}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-bold font-sans">
                <span className="px-2 py-1 rounded uppercase tracking-widest text-[10px]" style={{background: "var(--primary-soft)", color: "var(--primary)"}}>Episode</span>
                <span className="text-gray-500 flex items-center gap-1.5 uppercase tracking-[0.2em] text-[9px]">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor"><path d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {data.releasedOn}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {data.genreList.map((genre) => (
              <span key={genre.genreId} className="px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg bg-white/5 border border-white/10 text-gray-500 hover:text-white transition-colors hover-glow">
                {genre.title}
              </span>
            ))}
          </div>
        </div>

        {/* ── Video Player ──────────────────────────── */}
        <div className="space-y-4">
          {playStarted ? (
            <MobileFullscreenPlayer
              src={streamingUrl}
              title={data.title}
              className="rounded-2xl overflow-hidden border border-white/[0.08] shadow-2xl shadow-black/60 bg-black aspect-video relative group/player"
            >
              {switching && (
                <div className="absolute inset-0 z-20 bg-[rgba(16,18,23,0.9)] flex flex-col items-center justify-center gap-3 animate-fade-in">
                  <div className="w-12 h-12 border-4 border-[var(--primary-soft)] border-t-[var(--primary)] rounded-full animate-spin" />
                  <span className="text-[10px] font-black uppercase text-white tracking-[0.3em] animate-pulse">Switching Server...</span>
                </div>
              )}
            </MobileFullscreenPlayer>
          ) : (
            <button
              type="button"
              onClick={() => setPlayStarted(true)}
              aria-label={`Putar ${data.title}`}
              className="relative block w-full aspect-video overflow-hidden rounded-2xl border border-white/[0.08] shadow-2xl shadow-black/60 bg-[var(--bg-surface)] group cursor-pointer"
            >
              {data.poster && (
                <Image
                  src={data.poster}
                  alt={data.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover opacity-40 transition-transform duration-700 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-[rgba(16,18,23,0.55)]" />
              <span className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4">
                <span
                  className="w-20 h-20 rounded-full flex items-center justify-center shadow-2xl transition-transform duration-300 group-hover:scale-110"
                  style={{background: "var(--primary)"}}
                >
                  <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5.14v13.72c0 .8.87 1.3 1.56.88l11-6.86a1.04 1.04 0 000-1.76l-11-6.86A1.04 1.04 0 008 5.14z" />
                  </svg>
                </span>
                <span className="text-[11px] font-black uppercase text-white tracking-[0.3em]">Putar Episode</span>
                <span className="text-[10px] font-bold text-gray-400 tracking-wide">Video dimuat setelah tombol play ditekan — pilih server di bawah jika error</span>
              </span>
            </button>
          )}

          <div className="flex flex-col gap-4">
            {/* Server & Resolution Picker */}
            <div className="glass p-6 rounded-[2rem] border border-white/5 space-y-5 shadow-xl">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-4 bg-[var(--primary)] rounded-full" />
                <h3 className="text-[10px] font-black text-white uppercase tracking-widest opacity-60">Pilih Server Streaming</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.server.qualities.map((qual) => (
                  qual.serverList.length > 0 && (
                    <div key={qual.title} className="bg-white/[0.02] p-4 rounded-2xl border border-white/[0.04] transition-all hover:border-white/10">
                      <span className="text-[9px] font-black text-gray-500 uppercase block mb-3 tracking-widest">{qual.title} RESOLUTION</span>
                      <div className="flex flex-wrap gap-2">
                        {qual.serverList.map((server) => (
                          <button
                            key={server.serverId}
                            type="button"
                            disabled={switching}
                            onClick={() => {
                              setPlayStarted(true);
                              void fetchServerUrl(server.serverId);
                            }}
                            className={`px-4 py-2.5 text-[10px] font-black uppercase tracking-tighter rounded-xl transition-all border active:scale-95 ${
                              activeServer === server.serverId
                                ? "bg-[var(--primary)] border-[var(--primary)] text-white shadow-xl"
                                : "bg-white/5 border-white/5 text-gray-400 hover:text-white hover:bg-white/10 disabled:cursor-wait disabled:opacity-50"
                            }`}
                          >
                            {server.title.trim()}
                          </button>
                        ))}
                      </div>
                    </div>
                  )
                ))}
              </div>
              {serverSwitchError && (
                <p role="alert" className="text-center text-xs font-bold text-red-400">
                  {serverSwitchError}
                </p>
              )}
            </div>

            {/* Prev / Next */}
            <div className="flex items-center gap-3">
              {data.hasPrevEpisode && data.prevEpisode && (
                <Link href={`/anime/episode/${cleanEpisodeSlug(data.prevEpisode.href)}`} prefetch={false} className="flex-1 py-4 glass border border-white/5 hover:border-[var(--primary)] rounded-[20px] text-[11px] font-black uppercase text-gray-400 hover:text-white transition-all text-center flex items-center justify-center gap-2 group active:scale-95">
                  <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor"><path d="M15 19l-7-7 7-7" /></svg>
                  Previous
                </Link>
              )}
              <Link
                href={`/anime/${data.animeId}`}
                prefetch={false}
                className="px-8 py-4 glass border border-white/5 hover:bg-white/5 rounded-[20px] text-[11px] font-black uppercase text-gray-400 hover:text-white transition-all hidden sm:flex items-center gap-3 active:scale-95"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
                List
              </Link>
              {data.hasNextEpisode && data.nextEpisode && (
                <Link href={`/anime/episode/${cleanEpisodeSlug(data.nextEpisode.href)}`} prefetch={false} className="flex-1 py-4 bg-[var(--primary)] hover:bg-[var(--primary-dim)] rounded-[20px] text-[11px] font-black uppercase text-white transition-all text-center flex items-center justify-center gap-2 group active:scale-95">
                  Next
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor"><path d="M9 5l7 7-7 7" /></svg>
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-12">
            {/* ── Download Section ──────────────────────── */}
            <section className="glass rounded-[2rem] overflow-hidden border border-white/5 shadow-2xl">
              <div className="p-8 border-b border-white/5 flex items-center justify-between flex-wrap gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-xl" style={{background: "var(--primary)"}}>
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor"><path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white uppercase tracking-tight">Unduh Episode</h2>
                    <p className="text-[10px] text-gray-500 font-bold tracking-[0.3em] uppercase mt-1">Pilih format & kualitas</p>
                  </div>
                </div>

                <div className="flex p-1.5 bg-white/[0.03] rounded-2xl border border-white/[0.05] ring-1 ring-white/5">
                  {data.downloadUrl.formats.map((f) => (
                    <button
                      key={f.title}
                      onClick={() => {
                        setSelectedFormat(f.title);
                        if (f.qualities.length > 0) setSelectedQuality(f.qualities[0].title);
                      }}
                      className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        selectedFormat === f.title ? "bg-white/10 text-white shadow-lg" : "text-gray-500 hover:text-gray-300"
                      }`}
                    >
                      {f.title.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-8 space-y-8">
                <div className="flex flex-wrap gap-2">
                  {currentFormatData?.qualities.map((q) => (
                    <button
                      key={q.title}
                      onClick={() => setSelectedQuality(q.title)}
                      className={`px-6 py-3 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all border ${
                        selectedQuality === q.title
                          ? "text-white scale-105"
                          : "bg-white/5 border-white/5 text-gray-400 hover:bg-white/10 hover:border-white/10"
                      }`}
                      style={selectedQuality === q.title ? {background: "var(--primary)", borderColor: "transparent"} : {}}
                    >
                      {q.title}
                    </button>
                  ))}
                </div>

                {currentQualityData && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {currentQualityData.urls.map((dl) => (
                      <a
                        key={dl.title}
                        href={dl.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center p-4 rounded-[20px] bg-white/[0.02] border border-white/[0.04] text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white transition-all text-center leading-tight active:scale-95 hover-glow"
                      >
                        {dl.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* ── Ringkasan ────────────────────── */}
            <section className="space-y-6">
              <h3 className="section-title tracking-[0.3em]">Ringkasan Episode</h3>
              <div className="glass p-8 rounded-[2rem] border border-white/5 space-y-6 shadow-xl">
                {data.synopsis ? (
                  data.synopsis.paragraphs?.map((p, i) => (
                    <p key={i} className="text-sm leading-loose text-gray-400 font-medium animate-fade-in" style={{ animationDelay: `${i * 0.1}s` }}>{p}</p>
                  ))
                ) : (
                  <p className="italic text-gray-500 text-center py-4">Ringkasan tidak tersedia untuk episode ini.</p>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-10">
            {/* ── Full Episode List ──────────────────── */}
            {episodeList.length > 0 && (
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="section-title tracking-[0.2em]">Daftar Episode</h3>
                  <span className="px-3 py-1 bg-white/5 rounded-xl text-[10px] font-black text-gray-500 border border-white/5">{episodeList.length} ITEMS</span>
                </div>
                <div ref={episodeListRef} className="relative space-y-3 max-h-[700px] overflow-y-auto pr-3 custom-scrollbar">
                  {episodeList.map((ep, i) => {
                    const isActive = ep.episodeId === slug || cleanEpisodeSlug(ep.href) === slug;
                    const epNumber = readEpisodeNumber(ep);
                    return (
                      <Link
                        key={`${ep.episodeId}-${i}`}
                        ref={isActive ? activeEpisodeRef : undefined}
                        href={`/anime/episode/${cleanEpisodeSlug(ep.href)}`}
                        prefetch={false}
                        className={`group flex items-center gap-4 p-3.5 rounded-2xl border transition-all active:scale-[0.98] ${
                          isActive
                            ? "bg-[var(--primary-soft)] border-[var(--primary)]"
                            : "glass border-white/5 hover:bg-white/[0.04] hover:border-white/10"
                        }`}
                      >
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-[11px] flex-shrink-0 transition-all ${
                          isActive
                            ? "bg-[var(--primary)] text-white shadow-xl"
                            : "bg-white/5 text-gray-500 group-hover:text-white group-hover:bg-[var(--primary-soft)] group-hover:scale-105"
                        }`}>
                          {epNumber ?? "EP"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className={`text-[12px] font-black truncate transition-colors ${isActive ? "text-white" : "text-gray-400 group-hover:text-gray-200"}`}>{ep.title}</h4>
                          <p className="text-[9px] text-gray-500 font-black uppercase mt-2 tracking-widest opacity-60">{ep.date || ep.releaseDate || "Ready to Stream"}</p>
                        </div>
                        {isActive && <span className="w-2 h-2 rounded-full flex-shrink-0" style={{background: "var(--primary)"}} />}
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ── Recommended Movies ────────────────────── */}
            {data.movie?.animeList && data.movie.animeList.length > 0 && (
              <section className="space-y-6">
                <h3 className="section-title tracking-[0.3em]">Rekomendasi Film</h3>
                <div className="space-y-4">
                  {data.movie.animeList.slice(0, 5).map((anime, i) => (
                    <Link key={i} href={`/anime/${cleanAnimeSlug(anime.href)}`} prefetch={false} className="group flex gap-4 h-24 glass p-3 rounded-2xl border border-white/5 hover:bg-white/[0.04] transition-all hover-glow">
                      <div className="relative w-16 h-full rounded-xl overflow-hidden flex-shrink-0 shadow-lg border border-white/10">
                         <Image src={anime.poster} alt={anime.title} fill sizes="4rem" className="object-cover group-hover:scale-110 transition-transform duration-700" />
                      </div>
                      <div className="flex-1 py-1 flex flex-col justify-center">
                        <h4 className="text-[11px] font-black text-gray-300 group-hover:text-white line-clamp-2 leading-tight transition-colors">{anime.title}</h4>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {anime.genreList.slice(0, 2).map((g, gi) => (
                            <span key={gi} className="px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest" style={{background: "var(--primary-soft)", color: "var(--primary)"}}>{g.title}</span>
                          ))}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
