"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Clock3, Download, ListVideo, Play } from "lucide-react";
import WatchRecorder from "@/components/WatchRecorder";
import MobileFullscreenPlayer from "@/components/MobileFullscreenPlayer";

type DownloadUrl = { title: string; url: string };
type DownloadQuality = { title: string; size?: string; urls: DownloadUrl[] };

type ServerItem = { title: string; serverId: string; href: string };
type ServerQuality = { title: string; serverList: ServerItem[] };

type EpisodeListItem = {
  title: string;
  eps: number | string;
  date: string;
  episodeId: string;
  href: string;
};

export type EpisodeData = {
  title: string;
  animeId: string;
  releaseTime?: string;
  defaultStreamingUrl: string;
  hasPrevEpisode: boolean;
  prevEpisode?: { title: string; episodeId: string; href: string };
  hasNextEpisode: boolean;
  nextEpisode?: { title: string; episodeId: string; href: string };
  server: { qualities: ServerQuality[] };
  downloadUrl: { qualities: DownloadQuality[] };
  info: {
    credit?: string;
    duration?: string;
    type?: string;
    genreList: { title: string; genreId: string; href: string }[];
    episodeList: EpisodeListItem[];
  };
};

interface OtakudesuEpisodeClientProps {
  initialData: EpisodeData;
  slug: string;
  poster?: string;
}

export default function OtakudesuEpisodeClient({ initialData, slug, poster = "" }: OtakudesuEpisodeClientProps) {
  const [data] = useState<EpisodeData>(initialData);
  const [playStarted, setPlayStarted] = useState(false);
  const [streamingUrl, setStreamingUrl] = useState(initialData.defaultStreamingUrl);
  const [selectedQuality, setSelectedQuality] = useState(initialData.downloadUrl.qualities[initialData.downloadUrl.qualities.length - 1]?.title || "");
  const [activeServer, setActiveServer] = useState("");
  const [switching, setSwitching] = useState(false);
  const [serverSwitchError, setServerSwitchError] = useState("");

  const cleanEpisodeSlug = (href: string) => href.replace(/^\/anime\/episode\//, "");

  const fetchServerUrl = async (serverId: string) => {
    try {
      setSwitching(true);
      setServerSwitchError("");
      const res = await fetch(`/api/anime/server?source=otakudesu&serverId=${encodeURIComponent(serverId)}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Gagal mengambil URL server");
      const json = await res.json();
      const nextUrl = json.data?.url;
      if (typeof nextUrl !== "string" || new URL(nextUrl).protocol !== "https:") {
        throw new Error("Server tidak memberikan URL streaming yang aman");
      }

      setStreamingUrl(nextUrl);
      setActiveServer(serverId);
    } catch (error: unknown) {
      console.error(error);
      setServerSwitchError("Server ini sedang tidak tersedia. Player tetap memakai server sebelumnya.");
    } finally {
      setSwitching(false);
    }
  };

  const currentDownloadData = data.downloadUrl.qualities.find((quality) => quality.title === selectedQuality);
  const animeTitle = data.title.split(" Episode")[0] || data.title;

  const episodeListRef = useRef<HTMLDivElement | null>(null);
  const activeEpisodeRef = useRef<HTMLAnchorElement | null>(null);

  // Keep the active episode visible inside the sidebar without scrolling the page.
  useEffect(() => {
    const container = episodeListRef.current;
    const active = activeEpisodeRef.current;
    if (!container || !active) return;
    container.scrollTop = active.offsetTop - container.clientHeight / 2 + active.clientHeight / 2;
  }, [slug, data.info.episodeList.length]);

  return (
    <div className="container-page" style={{ paddingBottom: 48 }}>
      <WatchRecorder
        source="otakudesu"
        animeSlug={data.animeId}
        animeTitle={animeTitle}
        episodeSlug={slug}
        episodeTitle={data.title}
        animePath={`/otakudesu/anime/${data.animeId}`}
        episodePath={`/otakudesu/episode/${slug}`}
        playerSrc={streamingUrl}
      />

      <header style={{ margin: "18px 0 16px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <Link
            href={`/otakudesu/anime/${data.animeId}`}
            prefetch={false}
            className="catalog-heading__icon"
            aria-label="Kembali ke detail anime"
          >
            <ChevronLeft size={17} />
          </Link>
          <div>
            <h1 className="episode-title">{data.title}</h1>
            <p className="episode-meta" style={{ marginTop: 6 }}>
              <Clock3 size={13} />
              {data.releaseTime || "Baru diperbarui"}
            </p>
            {data.info.genreList.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                {data.info.genreList.slice(0, 3).map((genre) => (
                  <span key={genre.genreId} className="badge">{genre.title}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {playStarted ? (
        <MobileFullscreenPlayer src={streamingUrl} title={data.title} className="episode-player">
          {switching && (
            <div className="switch-overlay" role="status">
              <span className="switch-overlay__spinner" aria-hidden="true" />
              Ganti server
            </div>
          )}
        </MobileFullscreenPlayer>
      ) : (
        <button
          type="button"
          onClick={() => setPlayStarted(true)}
          className="play-gate"
          aria-label={`Putar ${data.title}`}
        >
          {poster && (
            <Image
              src={poster}
              alt=""
              fill
              priority
              sizes="(max-width: 900px) 100vw, 66vw"
              className="play-gate__poster"
            />
          )}
          <span className="play-gate__shade" aria-hidden="true" />
          <span className="play-gate__cta">
            <span className="play-gate__button">
              <Play size={26} fill="currentColor" />
            </span>
            <span className="play-gate__label">Putar Episode</span>
            <span className="play-gate__hint">Video dimuat setelah tombol putar ditekan. Pilih server di bawah jika gagal.</span>
          </span>
        </button>
      )}

      {/* OTAKU-SERVER */}
      <section className="episode-panel" style={{ marginTop: 16 }} aria-label="Server streaming">
        <div className="episode-panel__head">
          <h2 className="section-title">Server Streaming</h2>
          {serverSwitchError && (
            <p role="alert" style={{ color: "var(--danger)", fontSize: 12, fontWeight: 700 }}>
              {serverSwitchError}
            </p>
          )}
        </div>
        <div className="server-grid">
          {data.server.qualities.map((qual) =>
            qual.serverList.length > 0 && (
              <div className="server-group" key={qual.title}>
                <span className="server-group__label">{qual.title}</span>
                <div className="server-group__options">
                  {qual.serverList.map((server) => (
                    <button
                      key={server.serverId}
                      type="button"
                      className="server-pill"
                      disabled={switching}
                      aria-pressed={activeServer === server.serverId}
                      onClick={() => {
                        setPlayStarted(true);
                        void fetchServerUrl(server.serverId);
                      }}
                    >
                      {server.title.trim()}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
        <nav className="episode-nav" aria-label="Navigasi episode">
          {data.hasPrevEpisode && data.prevEpisode ? (
            <Link
              href={`/otakudesu/episode/${cleanEpisodeSlug(data.prevEpisode.href)}`}
              prefetch={false}
              className="episode-nav__btn"
            >
              <ChevronLeft size={15} /> Episode Sebelumnya
            </Link>
          ) : (
            <span />
          )}
          <Link href={`/otakudesu/anime/${data.animeId}`} prefetch={false} className="episode-nav__btn">
            <ListVideo size={15} /> Detail Anime
          </Link>
          {data.hasNextEpisode && data.nextEpisode ? (
            <Link
              href={`/otakudesu/episode/${cleanEpisodeSlug(data.nextEpisode.href)}`}
              prefetch={false}
              className="episode-nav__btn episode-nav__btn--primary"
            >
              Episode Selanjutnya <ChevronRight size={15} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </section>

      {/* OTAKU-LAYOUT */}
      <div className="episode-layout" style={{ marginTop: 24 }}>
        <div>
          <section className="episode-panel" aria-label="Unduh episode">
            <div className="episode-panel__head">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="catalog-heading__icon"><Download size={16} /></span>
                <h2 className="section-title">Unduh Episode</h2>
              </div>
              <span className="badge">
                {data.info.duration || "Durasi tidak diketahui"}
                {data.info.type ? `, ${data.info.type}` : ""}
              </span>
            </div>

            <div className="quality-tabs" style={{ marginBottom: 14 }}>
              {data.downloadUrl.qualities.map((quality) => (
                <button
                  key={quality.title}
                  type="button"
                  className="quality-tab"
                  aria-pressed={selectedQuality === quality.title}
                  onClick={() => setSelectedQuality(quality.title)}
                >
                  {quality.title}
                  {quality.size ? <small style={{ marginLeft: 6, fontWeight: 600 }}>{quality.size}</small> : null}
                </button>
              ))}
            </div>

            {currentDownloadData ? (
              <div className="download-grid">
                {currentDownloadData.urls.map((download) => (
                  <a
                    key={download.title}
                    href={download.url}
                    target="_blank"
                    rel="noreferrer"
                    className="download-link"
                  >
                    {download.title}
                    <Download size={14} />
                  </a>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text-dim)" }}>
                Pilih kualitas untuk memunculkan link unduhan.
              </p>
            )}
          </section>
        </div>

        <aside className="episode-sidebar" aria-label="Daftar episode">
          <div className="episode-panel__head" style={{ marginBottom: 12 }}>
            <h2 className="section-title">Daftar Episode</h2>
            <span className="badge">{data.info.episodeList.length} eps</span>
          </div>
          {data.info.episodeList.length > 0 ? (
            <div className="episode-list" ref={episodeListRef}>
              {data.info.episodeList.map((episode, i) => {
                const isActive = episode.episodeId === slug;
                return (
                  <Link
                    key={`${episode.episodeId}-${i}`}
                    ref={isActive ? activeEpisodeRef : undefined}
                    href={`/otakudesu/episode/${cleanEpisodeSlug(episode.href)}`}
                    prefetch={false}
                    className="episode-row"
                    aria-current={isActive ? "page" : undefined}
                  >
                    <span className="episode-row__num">{String(episode.eps).match(/\d+/)?.[0] ?? "EP"}</span>
                    <span className="episode-row__copy">
                      <strong>{episode.title}</strong>
                      <small>{episode.date || "Siap ditonton"}</small>
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text-dim)" }}>
              Daftar episode tidak tersedia.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}