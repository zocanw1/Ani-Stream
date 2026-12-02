import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { starStellaFetch, hasStarStella, starStellaUpload } from "@/lib/star-stella";

export const runtime = "nodejs";

// Akun pemilik/admin (stabil berdasarkan user id).
const ADMIN_USER_IDS = new Set(["559187f2-13f0-460d-9db7-c78de2b29571"]);

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });

  const data = await starStellaFetch<{ profile: unknown }>(
    `/api/anime-profile?user_id=${encodeURIComponent(user.id)}`,
  );

  const prof = (data?.profile && typeof data.profile === "object" ? (data.profile as Record<string, unknown>) : {}) as Record<string, unknown>;
  if (typeof prof.avatar_url === "string" && prof.avatar_url.startsWith("data:")) {
    prof.avatar_url = `https://star-stella.my.id/api/anime-profile/image/${user.id}/avatar`;
  }
  if (typeof prof.banner_url === "string" && prof.banner_url.startsWith("data:")) {
    prof.banner_url = `https://star-stella.my.id/api/anime-profile/image/${user.id}/banner`;
  }

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      google_sub: user.google_sub ?? null,
      ...prof,
      role: ADMIN_USER_IDS.has(user.id) ? "admin" : "user",
    },
    degraded: !hasStarStella() || !data,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum login." }, { status: 401 });

  const contentType = request.headers.get("content-type") || "";
  let body: Record<string, unknown> = {};

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData().catch(() => null);
    if (!formData) return NextResponse.json({ error: "Invalid form data." }, { status: 400 });

    const username = formData.get("username");
    const displayName = formData.get("displayName");
    const bio = formData.get("bio");
    const avatarFile = formData.get("avatar") as File | null;
    const bannerFile = formData.get("banner") as File | null;

    if (username !== null) body.username = username;
    if (displayName !== null) body.displayName = displayName;
    if (bio !== null) body.bio = bio;

    if (avatarFile && avatarFile.size > 0) {
      const url = await starStellaUpload(avatarFile, user.id, "avatar");
      if (url) body.avatarUrl = url;
      else return NextResponse.json({ error: "Gagal upload foto profil." }, { status: 502 });
    }
    if (bannerFile && bannerFile.size > 0) {
      const url = await starStellaUpload(bannerFile, user.id, "banner");
      if (url) body.bannerUrl = url;
      else return NextResponse.json({ error: "Gagal upload banner." }, { status: 502 });
    }
  } else {
    body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  }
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
