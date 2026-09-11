"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Clock3, Download, ListVideo, Play } from "lucide-react";
import WatchRecorder from "@/components/WatchRecorder";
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

  const currentFormatData = data.downloadUrl.formats.find((format) => format.title === selectedFormat);
  const currentQualityData = currentFormatData?.qualities.find((quality) => quality.title === selectedQuality);
  const animeTitle = data.title.split(" Episode")[0] || data.title;

  return (
    <div className="container-page" style={{ paddingBottom: 48 }}>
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
      <header style={{ margin: "18px 0 16px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
          <Link
            href={`/anime/${data.animeId}`}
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
              {data.releasedOn}
            </p>
            {data.genreList.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                {data.genreList.map((genre) => (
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
          {data.poster && (
            <Image
              src={data.poster}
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
              href={`/anime/episode/${cleanEpisodeSlug(data.prevEpisode.href)}`}
              prefetch={false}
              className="episode-nav__btn"
            >
              <ChevronLeft size={15} /> Episode Sebelumnya
            </Link>
          ) : (
            <span />
          )}
          <Link href={`/anime/${data.animeId}`} prefetch={false} className="episode-nav__btn">
            <ListVideo size={15} /> Detail Anime
          </Link>
          {data.hasNextEpisode && data.nextEpisode ? (
            <Link
              href={`/anime/episode/${cleanEpisodeSlug(data.nextEpisode.href)}`}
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

      {/* EPISODE-LAYOUT */}
      <div className="episode-layout" style={{ marginTop: 24 }}>
        <div>
          <section className="episode-panel" aria-label="Unduh episode">
            <div className="episode-panel__head">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span className="catalog-heading__icon"><Download size={16} /></span>
                <h2 className="section-title">Unduh Episode</h2>
              </div>
              <div className="quality-tabs">
                {data.downloadUrl.formats.map((format) => (
                  <button
                    key={format.title}
                    type="button"
                    className="quality-tab"
                    aria-pressed={selectedFormat === format.title}
                    onClick={() => {
                      setSelectedFormat(format.title);
                      if (format.qualities.length > 0) setSelectedQuality(format.qualities[0].title);
                    }}
                  >
                    {format.title.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="quality-tabs" style={{ marginBottom: 14 }}>
              {currentFormatData?.qualities.map((quality) => (
                <button
                  key={quality.title}
                  type="button"
                  className="quality-tab"
                  aria-pressed={selectedQuality === quality.title}
                  onClick={() => setSelectedQuality(quality.title)}
                >
                  {quality.title}
                </button>
              ))}
            </div>

            {currentQualityData ? (
              <div className="download-grid">
                {currentQualityData.urls.map((download) => (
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

          {/* EPISODE-EXTRA */}
          <section className="episode-panel" aria-label="Ringkasan episode">
            <div className="episode-panel__head">
              <h2 className="section-title">Ringkasan</h2>
            </div>
            <div className="synopsis-block">
              {data.synopsis ? (
                data.synopsis.paragraphs?.map((paragraph, i) => <p key={i}>{paragraph}</p>)
              ) : (
                <p style={{ color: "var(--text-dim)" }}>Ringkasan tidak tersedia untuk episode ini.</p>
              )}
            </div>
          </section>

          {data.movie?.animeList && data.movie.animeList.length > 0 && (
            <section className="episode-panel" aria-label="Rekomendasi film">
              <div className="episode-panel__head">
                <h2 className="section-title">Rekomendasi Film</h2>
              </div>
              <div className="ranked-list">
                {data.movie.animeList.slice(0, 5).map((anime, i) => (
                  <Link key={i} href={`/anime/${cleanAnimeSlug(anime.href)}`} prefetch={false} className="ranked-card">
                    <span className="ranked-card__poster">
                      <Image src={anime.poster} alt="" fill sizes="46px" className="object-cover" />
                    </span>
                    <span className="ranked-card__copy">
                      <strong>{anime.title}</strong>
                      <span>{anime.genreList.slice(0, 2).map((genre) => genre.title).join(", ")}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="episode-sidebar" aria-label="Daftar episode">
          <div className="episode-panel__head" style={{ marginBottom: 12 }}>
            <h2 className="section-title">Daftar Episode</h2>
            <span className="badge">{episodeList.length} eps</span>
          </div>
          {episodeList.length > 0 ? (
            <div className="episode-list" ref={episodeListRef}>
              {episodeList.map((episode, i) => {
                const isActive = episode.episodeId === slug || cleanEpisodeSlug(episode.href) === slug;
                return (
                  <Link
                    key={`${episode.episodeId}-${i}`}
                    ref={isActive ? activeEpisodeRef : undefined}
                    href={`/anime/episode/${cleanEpisodeSlug(episode.href)}`}
                    prefetch={false}
                    className="episode-row"
                    aria-current={isActive ? "page" : undefined}
                  >
                    <span className="episode-row__num">{readEpisodeNumber(episode) ?? "EP"}</span>
                    <span className="episode-row__copy">
                      <strong>{episode.title}</strong>
                      <small>{episode.date || episode.releaseDate || "Siap ditonton"}</small>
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
