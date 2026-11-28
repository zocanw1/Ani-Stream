import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureDatabase, getSql, hasDatabaseUrl } from "@/lib/db";

export const runtime = "nodejs";

function clean(value: unknown, max = 120) {
  return String(value ?? "").trim().slice(0, max);
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  if (!hasDatabaseUrl()) return NextResponse.json({ user }, { status: 200 });

  await ensureDatabase();
  const rows = await getSql()`
    SELECT id, email, google_sub, name, avatar_url, username, display_name, bio, created_at, updated_at
    FROM users WHERE id = ${user.id} LIMIT 1
  `;
  const profile = (rows as unknown as Record<string, unknown>[])[0] ?? null;
  return NextResponse.json({ user: profile });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Belum login." }, { status: 401 });
  if (!hasDatabaseUrl()) return NextResponse.json({ error: "DATABASE_URL belum diatur." }, { status: 503 });

  const body = await request.json().catch(() => null);
  const username = clean(body?.username, 24);
  const displayName = clean(body?.displayName, 60);
  const bio = clean(body?.bio, 240);

  if (username && !/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
    return NextResponse.json({ error: "Username 3-24 karakter, huruf/angka/underscore." }, { status: 400 });
  }

  await ensureDatabase();
  try {
    await getSql()`
      UPDATE users
      SET username = ${username || null},
          display_name = ${displayName || null},
          bio = ${bio || null},
          updated_at = NOW()
      WHERE id = ${user.id}
    `;
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "23505") {
      return NextResponse.json({ error: "Username sudah dipakai." }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal menyimpan profil." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
