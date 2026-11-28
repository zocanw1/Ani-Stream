import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { starStellaFetch, hasStarStella } from "@/lib/star-stella";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });

  const data = await starStellaFetch<{ profile: unknown }>(
    `/api/anime-profile?user_id=${encodeURIComponent(user.id)}`,
  );

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      google_sub: user.google_sub ?? null,
      ...(data?.profile && typeof data.profile === "object" ? (data.profile as Record<string, unknown>) : {}),
    },
    degraded: !hasStarStella() || !data,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum login." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const payload: Record<string, unknown> = { user_id: user.id };
  if (body?.username !== undefined) payload.username = body.username;
  if (body?.displayName !== undefined) payload.display_name = body.displayName;
  if (body?.bio !== undefined) payload.bio = body.bio;
  if (body?.avatarUrl !== undefined) payload.avatar_url = body.avatarUrl;
  if (body?.bannerUrl !== undefined) payload.banner_url = body.bannerUrl;

  const data = await starStellaFetch<{ profile?: unknown; error?: string }>(
    "/api/anime-profile",
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );

  if (!data) {
    return NextResponse.json({ error: "Gagal menyimpan profil (server tidak tersedia)." }, { status: 502 });
  }
  if (data.error) {
    return NextResponse.json({ error: data.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, profile: data.profile });
}
