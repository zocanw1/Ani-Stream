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
      ...(data?.profile && typeof data.profile === "object" ? (data.profile as Record<string, unknown>) : {}),
    },
    degraded: !hasStarStella() || !data,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum login." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const data = await starStellaFetch<{ profile?: unknown; error?: string }>(
    "/api/anime-profile",
    {
      method: "PATCH",
      body: JSON.stringify({ user_id: user.id, ...body }),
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
