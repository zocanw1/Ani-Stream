import AnimeCard from "@/components/common/AnimeCard";
import SkeletonCard from "@/components/common/SkeletonCard";
import Pagination from "@/components/otakudesu/Pagination";
import { fetchAnimeApi } from "@/lib/anime-api";

type OtakudesuAnime = {
  title: string;
  poster: string;
  episodes?: number | string | null;
  score?: string;
  releaseDay?: string;
  latestReleaseDate?: string;
  lastReleaseDate?: string;
  animeId: string;
  href: string;
};

type OngoingResponse = {
  data?: {
    animeList?: OtakudesuAnime[];
  };
  pagination?: {
    currentPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    totalPages: number;
  } | null;
};

export const revalidate = 1800;

export default async function OtakudesuOngoingPage(props: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageParam } = await props.searchParams;
  const parsedPage = Number.parseInt(pageParam ?? "1", 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 && parsedPage <= 10_000 ? parsedPage : 1;

  let animeList: OtakudesuAnime[] = [];
  let totalPages = 0;
  try {
    const response = await fetchAnimeApi<OngoingResponse>(`/ongoing-anime?page=${page}`, revalidate);
    animeList = response.data?.animeList ?? [];
    totalPages = response.pagination?.totalPages ?? 0;
  } catch {
    animeList = [];
  }

  return (
    <div className="container-page" style={{ paddingBottom: 48 }}>
      <header style={{ margin: "24px 0 20px" }}>
        <h1 className="episode-title">Anime Sedang Tayang</h1>
        <p className="episode-meta" style={{ marginTop: 6 }}>
          Daftar anime Otakudesu yang masih berjalan
        </p>
      </header>

      {animeList.length > 0 ? (
        <>
          <div className="catalog-panel__grid">
            {animeList.map((anime, idx) => (
              <AnimeCard
                key={`${anime.animeId}-${idx}`}
                source="otakudesu"
                title={anime.title}
                poster={anime.poster}
                href={`/otakudesu/anime/${anime.animeId}`}
                score={anime.score}
                episodes={anime.episodes ?? undefined}
                subText={anime.releaseDay || anime.latestReleaseDate || anime.lastReleaseDate}
              />
            ))}
          </div>
          <Pagination currentPage={page} totalPages={totalPages} />
        </>
      ) : (
        <>
          <div className="catalog-panel__grid">
            {Array.from({ length: 10 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
          <p style={{ marginTop: 20, fontSize: 13, fontWeight: 600, color: "var(--text-dim)" }}>
            Daftar anime ongoing tidak ditemukan atau gagal dimuat.
          </p>
        </>
      )}
    </div>
  );
}