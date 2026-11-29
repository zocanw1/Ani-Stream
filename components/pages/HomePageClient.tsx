"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Clock3, Flame, Play, Star } from "lucide-react";

import ContinueWatchingShelf from "@/components/ContinueWatchingShelf";

const DAY_NAMES_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_NAMES_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

type Genre = { title: string; genreId: string; href: string };

type SamehadakuAnime = {
  title: string;
  poster: string;
  type: string;
  score: string | { value: string; users: string };
  status: string;
  animeId: string;
  href: string;
  samehadakuUrl: string;
  genreList?: Genre[];
  releasedOn?: string;
  episodes?: string;
};

type ScheduleItem = {
  title: string;
  poster: string;
  type: string;
  score: string;
  estimation: string;
  genres: string;
  animeId: string;
  href: string;
};

type DaySchedule = { day: string; animeList: ScheduleItem[] };

export type HomeData = {
  recent: { animeList: SamehadakuAnime[] };
  movie: { animeList: SamehadakuAnime[] };
  top10: { animeList: (SamehadakuAnime & { rank: number })[] };
};

type Pagination = {
  currentPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  totalPages: number;
};

export type PaginatedAnime = { animeList: SamehadakuAnime[]; pagination: Pagination };

export type HomePageInitialData = {
  homeData: HomeData;
  scheduleData: DaySchedule[];
  ongoingData: PaginatedAnime;
  popularData: SamehadakuAnime[];
};

function scoreValue(score: SamehadakuAnime["score"]) {
  return typeof score === "string" ? score : score?.value ?? "";
}

function cleanSlug(href: string) {
  return href.replace(/^\/samehadaku\/anime\//, "");
}

function SectionHeading({ icon: Icon, title, description, href, linkLabel }: {
  icon: typeof Flame;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="catalog-heading">
      <div>
        <span className="catalog-heading__icon"><Icon size={17} /></span>
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      {href && <Link href={href} prefetch={false}>{linkLabel ?? "Lihat Semua"} <ChevronRight size={15} /></Link>}
    </div>
  );
}

/* ---------- Featured Anime (compact, replaces big hero banner) ---------- */

function FeaturedAnime({ anime }: { anime: SamehadakuAnime }) {
  const detailHref = `/anime/${cleanSlug(anime.href)}`;
  return (
    <section className="featured-panel" aria-labelledby="featured-title">
      <div className="featured-inner">
        <span className="featured-inner__poster">
          <Image
            src={anime.poster}
            alt={anime.title}
            fill
            sizes="(max-width: 768px) 120px, 140px"
            className="object-cover"
            loading="eager"
          />
        </span>
        <div className="featured-inner__info">
          <h2 id="featured-title" className="featured-inner__title">{anime.title}</h2>
          <div className="featured-inner__meta">
            <span className="featured-inner__badge">{anime.status}</span>
            <span className="featured-inner__badge">{anime.type}</span>
            <span className="featured-inner__badge">{anime.episodes ? `Eps ${anime.episodes}` : "-"}</span>
          </div>
          <p className="featured-inner__desc">{anime.releasedOn ? `Rilis: ${anime.releasedOn}` : "Tersedia untuk ditonton"}</p>
          <div className="featured-inner__actions">
            <Link href={detailHref} prefetch={false} className="btn-primary">
              <Play size={15} fill="#fff" /> Tonton
            </Link>
            <Link href={detailHref} prefetch={false} className="btn-secondary">
              Detail
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Compact anime card used across grids ---------- */

function CompactCard({ anime }: { anime: SamehadakuAnime }) {
  const detailHref = `/anime/${cleanSlug(anime.href)}`;
  return (
    <article className="anime-card compact">
      <Link href={detailHref} prefetch={false} className="poster-card" aria-label={`Buka ${anime.title}`}>
        <Image
          src={anime.poster}
          alt={anime.title}
          fill
          sizes="(max-width: 768px) 44vw, (max-width: 1024px) 20vw, 14vw"
          className="object-cover"
          loading="lazy"
        />
        {anime.episodes && (
          <span className="anime-badge anime-badge--accent" style={{ position: "absolute", top: 6, left: 6, zIndex: 2 }}>
            Eps {anime.episodes}
          </span>
        )}
        <span className="anime-card__play" aria-hidden="true"><Play size={16} fill="currentColor" /></span>
      </Link>
      <Link href={detailHref} prefetch={false} className="anime-card__title">{anime.title}</Link>
      <div className="anime-card__meta">
        <span>{anime.status}</span>
        {anime.score && scoreValue(anime.score) !== "0" && scoreValue(anime.score) !== "?" && (
          <>
            <Star size={10} fill="currentColor" /> <span>{scoreValue(anime.score)}</span>
          </>
        )}
      </div>
    </article>
  );
}

export default function HomePageClient({ initialData, initialError = null }: {
  initialData: HomePageInitialData | null;
  initialError?: string | null;
}) {
  const [data, setData] = useState<HomePageInitialData | null>(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(initialError);
  const [activeDay, setActiveDay] = useState("");

  useEffect(() => {
    setActiveDay(DAY_NAMES_EN[new Date().getDay()]);
    if (initialData) return;

    async function fetchInitialData() {
      try {
        setLoading(true);
        const [homeRes, scheduleRes, popularRes, ongoingRes] = await Promise.all([
          fetch("/api/anime/samehadaku?resource=home", { cache: "no-store" }),
          fetch("/api/anime/samehadaku?resource=schedule", { cache: "no-store" }),
          fetch("/api/anime/samehadaku?resource=popular&page=1", { cache: "no-store" }),
          fetch("/api/anime/samehadaku?resource=ongoing&page=1", { cache: "no-store" }),
        ]);
        if (![homeRes, scheduleRes, popularRes, ongoingRes].every((response) => response.ok)) throw new Error("Gagal mengambil data dari server");
        const [home, schedule, popular, ongoing] = await Promise.all([homeRes.json(), scheduleRes.json(), popularRes.json(), ongoingRes.json()]);
        setData({
          homeData: home.data,
          scheduleData: schedule.data.days,
          popularData: popular.data?.animeList?.slice(0, 7) ?? [],
          ongoingData: { animeList: ongoing.data?.animeList ?? [], pagination: ongoing.pagination },
        });
        setError(null);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Gagal mengambil data anime");
      } finally {
        setLoading(false);
      }
    }
    fetchInitialData();
  }, [initialData]);

  const activeDayList = useMemo(() => {
    return data?.scheduleData.find((entry) => entry.day === activeDay)?.animeList ?? [];
  }, [activeDay, data?.scheduleData]);

  const featured = useMemo(() => data?.homeData.top10.animeList[0] ?? data?.homeData.recent.animeList[0], [data]);
  const trending = useMemo(() => data?.homeData.top10.animeList.slice(1, 12) ?? [], [data]);
  const recentlyAdded = useMemo(() => data?.homeData.recent.animeList.slice(0, 12) ?? [], [data]);
  const completed = useMemo(() => data?.homeData.movie.animeList.slice(0, 12) ?? [], [data]);

  return (
    <div>
      <ContinueWatchingShelf />

      {error && (
        <div className="state-panel state-panel--error" role="alert" style={{ marginBottom: 20 }}>
          <div><strong>Data anime belum dapat dimuat.</strong><span>{error}</span></div>
          <button type="button" onClick={() => window.location.reload()}>Muat Ulang</button>
        </div>
      )}

      {/* Featured Anime (compact panel, no big banner) */}
      {featured && !loading ? (
        <FeaturedAnime anime={featured} />
      ) : (
        <section className="featured-panel" aria-labelledby="featured-title" style={{ minHeight: 160 }}>
          <div className="featured-inner" style={{ gridTemplateColumns: "140px 1fr" }}>
            <span className="featured-inner__poster">
              <div className="skeleton" style={{ width: 120, height: 180 }} />
            </span>
            <div className="featured-inner__info">
              <h2 id="featured-title" className="featured-inner__title">
                <span className="skeleton" style={{ width: "40%", height: 22 }} />
              </h2>
              <div className="featured-inner__meta">
                <span className="skeleton" style={{ width: "30%", height: 14 }} />
                <span className="skeleton" style={{ width: "20%", height: 14 }} />
                <span className="skeleton" style={{ width: "25%", height: 14 }} />
              </div>
              <p className="featured-inner__desc">
                <span className="skeleton" style={{ width: "60%", height: 16 }} />
              </p>
              <div className="featured-inner__actions">
                <span className="skeleton" style={{ width: 120, height: 38, borderRadius: 8 }} />
                <span className="skeleton" style={{ width: 80, height: 38, borderRadius: 8 }} />
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="home-grid">
        {/* Main column */}
        <main className="home-main">

          {/* Trending */}
          <section className="home-section" aria-labelledby="trending-title">
            <SectionHeading icon={Flame} title="Trending Anime" description="Judul yang banyak ditonton" href="/popular" linkLabel="Lihat Semua" />
            <div className="anime-grid">
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => <div key={i} className="skeleton compact-skeleton" />)
              ) : trending.length ? (
                trending.map((anime) => <CompactCard key={anime.animeId} anime={anime} />)
              ) : (
                <p className="home-empty">Tidak ada data trending.</p>
              )}
            </div>
          </section>

          {/* Jadwal Rilis */}
          <section id="jadwal-rilis" className="home-section schedule-panel" aria-labelledby="schedule-title">
            <SectionHeading icon={Clock3} title="Jadwal Rilis Minggu Ini" description="Pilih hari untuk melihat anime yang tayang" />
            <div className="schedule-days" aria-label="Hari jadwal rilis">
              {DAY_NAMES_EN.map((day, index) => (
                <button key={day} type="button" aria-pressed={activeDay === day} onClick={() => setActiveDay(day)}>
                  {DAY_NAMES_ID[index]}
                  {day === DAY_NAMES_EN[new Date().getDay()] ? " • Hari ini" : ""}
                </button>
              ))}
            </div>
            <div className="schedule-list">
              {activeDayList.map((anime) => (
                <Link key={anime.animeId} href={`/anime/${cleanSlug(anime.href)}`} prefetch={false} className="schedule-item">
                  <span className="schedule-item__poster">
                    <Image src={anime.poster} alt={anime.title} fill sizes="48px" className="object-cover" loading="lazy" />
                  </span>
                  <span>
                    <strong>{anime.title}</strong>
                    <small>{anime.estimation || anime.type}</small>
                  </span>
                  <ChevronRight size={15} />
                </Link>
              ))}
              {!activeDayList.length && !loading && <p className="schedule-empty">Tidak ada jadwal pada hari ini.</p>}
            </div>
          </section>

          {/* Ongoing */}
          <section className="home-section catalog-panel" aria-labelledby="ongoing-title">
            <SectionHeading icon={Flame} title="Sedang Tayang" description="Anime yang masih berjalan" href="/popular" />
            <div className="anime-grid">
              {loading ? (
                Array.from({ length: 10 }).map((_, i) => <div key={i} className="skeleton compact-skeleton" />)
              ) : data?.ongoingData.animeList.length ? (
                data.ongoingData.animeList.slice(0, 12).map((anime) => <CompactCard key={anime.animeId} anime={anime} />)
              ) : (
                <p className="home-empty">Tidak ada anime sedang tayang.</p>
              )}
            </div>
          </section>

        </main>

        {/* Sidebar */}
        <aside className="home-sidebar" aria-label="Sidebar homepage">
          {/* Recently Added */}
          <section className="home-section" aria-labelledby="recent-title">
            <SectionHeading icon={Clock3} title="Baru Ditambahkan" description="Anime baru di database" />
            <div className="anime-grid compact-grid">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton compact-skeleton" />)
              ) : recentlyAdded.length ? (
                recentlyAdded.map((anime) => <CompactCard key={anime.animeId} anime={anime} />)
              ) : (
                <p className="home-empty">Tidak ada data baru.</p>
              )}
            </div>
          </section>

          {/* Completed */}
          <section className="home-section" aria-labelledby="completed-title">
            <SectionHeading icon={Play} title="Sudah Tamat" description="Anime yang telah selesai" />
            <div className="anime-grid compact-grid">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton compact-skeleton" />)
              ) : completed.length ? (
                completed.map((anime) => <CompactCard key={anime.animeId} anime={anime} />)
              ) : (
                <p className="home-empty">Tidak ada data tamat.</p>
              )}
            </div>
          </section>

          {/* Top Populer (existing sidebar kept) */}
          <section className="home-section" aria-labelledby="popular-title">
            <SectionHeading icon={Flame} title="Top Populer" href="/popular" linkLabel="Detail Anime" />
            <div className="ranked-list">
              {data?.popularData.slice(0, 7).map((anime, index) => (
                <Link key={anime.animeId} href={`/anime/${cleanSlug(anime.href)}`} prefetch={false} className="ranked-card">
                  <span className="ranked-card__rank">{index + 1}</span>
                  <span className="ranked-card__poster">
                    <Image src={anime.poster} alt={anime.title} fill sizes="54px" className="object-cover" loading="lazy" />
                  </span>
                  <span className="ranked-card__copy">
                    <strong>{anime.title}</strong>
                    <span>
                      {anime.type}
                      {anime.score && scoreValue(anime.score) !== "0" && scoreValue(anime.score) !== "?" ? <> <Star size={11} fill="currentColor" /> {scoreValue(anime.score)}</> : null}
                    </span>
                  </span>
                </Link>
              ))}
              {loading && Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="skeleton" style={{ height: 66, borderRadius: 8 }} aria-hidden="true" />
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
