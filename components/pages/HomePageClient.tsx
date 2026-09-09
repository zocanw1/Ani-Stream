"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, Clock3, Flame, Play, Star } from "lucide-react";

import AnimeCard from "@/components/common/AnimeCard";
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
        <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
      </div>
      {href && <Link href={href} prefetch={false}>{linkLabel ?? "Lihat Semua"} <ChevronRight size={15} /></Link>}
    </div>
  );
}

function UpdateCard({ anime }: { anime: SamehadakuAnime }) {
  const detailHref = `/anime/${cleanSlug(anime.href)}`;
  return (
    <article className="update-card">
      <Link href={detailHref} prefetch={false} className="update-card__media" aria-label={`Buka ${anime.title}`}>
        <Image src={anime.poster} alt="" fill sizes="(max-width: 640px) 46vw, (max-width: 1100px) 30vw, 20vw" className="object-cover" />
        {anime.episodes && (
          <span className="anime-badge anime-badge--accent" style={{ position: "absolute", top: 8, left: 8, zIndex: 2 }}>
            Eps {anime.episodes}
          </span>
        )}
        <span className="anime-card__play" aria-hidden="true"><Play size={19} fill="currentColor" /></span>
      </Link>
      <Link href={detailHref} prefetch={false} className="update-card__title">{anime.title}</Link>
      <div className="update-card__chapters">
        <Link href={detailHref} prefetch={false} className="chapter-row">
          <span>{anime.episodes ? `Eps ${anime.episodes}` : anime.type || "Episode"}</span>
          <small>{anime.releasedOn || "Baru dirilis"}</small>
        </Link>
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

  return (
    <div>
      <ContinueWatchingShelf />

      {error && (
        <div className="state-panel state-panel--error" role="alert" style={{ marginBottom: 24 }}>
          <div><strong>Data anime belum dapat dimuat.</strong><span>{error}</span></div>
          <button type="button" onClick={() => window.location.reload()}>Muat Ulang</button>
        </div>
      )}

      <div className="home-columns">
        {/* ── Kolom utama: episode terbaru + jadwal + katalog ── */}
        <div>
          <section className="home-section" aria-labelledby="latest-title">
            <SectionHeading icon={Clock3} title="Episode Terbaru" description="Rilisan paling baru dari Samehadaku" />
            {loading ? (
              <div className="update-grid" aria-hidden="true">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="skeleton" style={{ aspectRatio: "2 / 3", borderRadius: 10 }} />
                ))}
              </div>
            ) : (
              <div className="update-grid">
                {data?.homeData.recent.animeList.slice(0, 8).map((anime) => (
                  <UpdateCard key={anime.animeId} anime={anime} />
                ))}
              </div>
            )}
          </section>

          <section id="jadwal-rilis" className="schedule-panel" aria-labelledby="schedule-title">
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
                  <span className="schedule-item__poster"><Image src={anime.poster} alt="" fill sizes="56px" className="object-cover" /></span>
                  <span><strong>{anime.title}</strong><small>{anime.estimation || anime.type}</small></span>
                  <ChevronRight size={16} />
                </Link>
              ))}
              {!activeDayList.length && !loading && <p className="schedule-empty">Tidak ada jadwal pada hari ini.</p>}
            </div>
          </section>

          <section className="catalog-panel" aria-labelledby="ongoing-title">
            <SectionHeading icon={Flame} title="Sedang Tayang" description="Anime yang masih berjalan" href="/popular" />
            <div className="catalog-panel__grid">
              {data?.ongoingData.animeList.slice(0, 8).map((anime) => (
                <AnimeCard key={anime.animeId} compact source="samehadaku" title={anime.title} poster={anime.poster} href={`/anime/${cleanSlug(anime.href)}`} score={scoreValue(anime.score)} status={anime.status} />
              ))}
              {loading && Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton" style={{ aspectRatio: "2 / 3", borderRadius: 10 }} aria-hidden="true" />
              ))}
            </div>
          </section>

          <section className="catalog-panel" aria-labelledby="movie-title">
            <SectionHeading icon={Play} title="Film Anime" description="Judul layar lebar" />
            <div className="catalog-panel__grid">
              {data?.homeData.movie.animeList.slice(0, 4).map((anime) => (
                <AnimeCard key={anime.animeId} compact source="samehadaku" title={anime.title} poster={anime.poster} href={`/anime/${cleanSlug(anime.href)}`} subText="Movie" />
              ))}
            </div>
          </section>
        </div>

        {/* ── Sidebar: top populer ── */}
        <aside className="popular-box" aria-labelledby="popular-title">
          <SectionHeading icon={Flame} title="Top Populer" href="/popular" linkLabel="Detail Anime" />
          <div className="ranked-list">
            {data?.popularData.slice(0, 7).map((anime, index) => (
              <Link key={anime.animeId} href={`/anime/${cleanSlug(anime.href)}`} prefetch={false} className="ranked-card">
                <span className="ranked-card__rank">{index + 1}</span>
                <span className="ranked-card__poster"><Image src={anime.poster} alt="" fill sizes="54px" className="object-cover" /></span>
                <span className="ranked-card__copy">
                  <strong>{anime.title}</strong>
                  <span>
                    {anime.type}
                    {anime.score && scoreValue(anime.score) !== "0" ? <> <Star size={11} fill="currentColor" /> {scoreValue(anime.score)}</> : null}
                  </span>
                </span>
              </Link>
            ))}
            {loading && Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="skeleton" style={{ height: 66, borderRadius: 10 }} aria-hidden="true" />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
