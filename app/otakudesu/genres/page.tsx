import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { fetchAnimeApi } from "@/lib/anime-api";

type GenreItem = {
  title: string;
  genreId: string;
  href: string;
};

type GenreListResponse = {
  data?: {
    genreList?: GenreItem[];
  };
};

export const revalidate = 3600;

export default async function OtakudesuGenresPage() {
  let genreList: GenreItem[] = [];
  try {
    const response = await fetchAnimeApi<GenreListResponse>("/genre", revalidate);
    genreList = response.data?.genreList ?? [];
  } catch {
    genreList = [];
  }

  return (
    <div className="container-page" style={{ paddingBottom: 48 }}>
      <header style={{ margin: "24px 0 20px" }}>
        <h1 className="episode-title">Genre Anime</h1>
        <p className="episode-meta" style={{ marginTop: 6 }}>
          {genreList.length} genre tersedia di Otakudesu
        </p>
      </header>

      {genreList.length > 0 ? (
        <div className="server-grid">
          {genreList.map((genre) => (
            <Link
              key={genre.genreId}
              href={`/otakudesu/genre/${genre.genreId}`}
              prefetch={false}
              className="chapter-row"
            >
              {genre.title}
              <ChevronRight size={15} />
            </Link>
          ))}
        </div>
      ) : (
        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text-dim)" }}>
          Daftar genre sedang tidak dapat dimuat. Coba lagi nanti.
        </p>
      )}
    </div>
  );
}