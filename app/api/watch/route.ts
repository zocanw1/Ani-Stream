import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { getLastWatchHistory, recordWatchHistory, type WatchHistoryPayload } from "@/lib/watch-history";
import { starStellaFetch } from "@/lib/star-stella";
import { isAdminUserId } from "@/lib/admin";

export const runtime = "nodejs";

export async function GET() {
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ history: null, databaseConfigured: false });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ history: null, databaseConfigured: true });
  }

  return NextResponse.json({ history: await getLastWatchHistory(user.id), databaseConfigured: true });
}

export async function POST(request: Request) {
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ ok: false, error: "DATABASE_URL belum diatur di Vercel." }, { status: 503 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Login diperlukan." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as WatchHistoryPayload | null;
  const result = await recordWatchHistory(user.id, body);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  // Sinkron level & jumlah anime ke star-stella (fire-and-forget, jangan block response)
  // Khusus admin: anime_count dibekukan (tidak nambah, tidak berkurang).
  if (!isAdminUserId(user.id)) {
    void (async () => {
      try {
        const history = await getLastWatchHistory(user.id);
        const animeCount = history ? 1 : 0;
        await starStellaFetch("/api/anime-profile", {
          method: "PATCH",
          body: JSON.stringify({
            user_id: user.id,
            anime_count: animeCount,
          }),
          timeoutMs: 3000,
        });
      } catch {
        // ignore
      }
    })();
  }

  return NextResponse.json({ ok: true });
}
