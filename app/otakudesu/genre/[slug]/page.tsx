import AnimeCard from "@/components/common/AnimeCard";
import SkeletonCard from "@/components/common/SkeletonCard";
import Pagination from "@/components/otakudesu/Pagination";
import { fetchAnimeApi } from "@/lib/anime-api";

type GenreAnime = {
  title: string;
  poster: string;
  score?: string;
  episodes?: number | string | null;
  season?: string;
  animeId: string;
  href: string;
};

type GenreAnimeResponse = {
  data?: {
    animeList?: GenreAnime[];
  };
  pagination?: {
    currentPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    totalPages: number;
  } | null;
};

const GENRE_SLUG_PATTERN = /^[A-Za-z0-9_-]+$/;

export const revalidate = 1800;

export default async function OtakudesuGenrePage(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await props.params;
  const { page: pageParam } = await props.searchParams;

  if (!GENRE_SLUG_PATTERN.test(slug)) {
    return (
      <div className="container-page" style={{ padding: "64px 16px" }}>
        <h1 className="episode-title">Genre tidak ditemukan</h1>
        <p className="episode-meta" style={{ marginTop: 8 }}>
          Parameter genre tidak valid.
        </p>
      </div>
    );
  }

  const parsedPage = Number.parseInt(pageParam ?? "1", 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 && parsedPage <= 10_000 ? parsedPage : 1;

  let animeList: GenreAnime[] = [];
  let totalPages = 0;
  try {
    const response = await fetchAnimeApi<GenreAnimeResponse>(
      `/genre/${encodeURIComponent(slug)}?page=${page}`,
      revalidate,
    );
    animeList = response.data?.animeList ?? [];
    totalPages = response.pagination?.totalPages ?? 0;
  } catch {
    animeList = [];
  }

  return (
    <div className="container-page" style={{ paddingBottom: 48 }}>
      <header style={{ margin: "24px 0 20px" }}>
        <h1 className="episode-title">Genre: {slug}</h1>
        <p className="episode-meta" style={{ marginTop: 6 }}>
          {animeList.length} judul pada halaman {page}
          {totalPages > 0 ? ` dari ${totalPages} halaman` : ""}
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
                subText={anime.season}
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
            Daftar anime pada genre ini tidak ditemukan atau gagal dimuat.
          </p>
        </>
      )}
    </div>
  );
}