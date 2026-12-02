import ScheduleSection from "@/components/otakudesu/ScheduleSection";
import { fetchAnimeApi } from "@/lib/anime-api";

type ScheduleItem = {
  title: string;
  slug: string;
  url: string;
  poster: string;
};

type ScheduleDay = {
  day: string;
  anime_list: ScheduleItem[];
};

type ScheduleResponse = {
  data?: ScheduleDay[];
};

export const revalidate = 3600;

export default async function OtakudesuSchedulePage() {
  let days: ScheduleDay[] = [];
  try {
    const response = await fetchAnimeApi<ScheduleResponse>("/schedule", revalidate);
    days = Array.isArray(response.data) ? response.data : [];
  } catch {
    days = [];
  }

  return (
    <div className="container-page" style={{ paddingBottom: 48 }}>
      <header style={{ margin: "24px 0 20px" }}>
        <h1 className="episode-title">Jadwal Rilis Anime</h1>
        <p className="episode-meta" style={{ marginTop: 6 }}>
          Rencana rilis episode Otakudesu per hari
        </p>
      </header>

      {days.length > 0 ? (
        <ScheduleSection data={days} />
      ) : (
        <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text-dim)" }}>
          Jadwal rilis sedang tidak dapat dimuat. Coba lagi nanti.
        </p>
      )}
    </div>
  );
}