import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { ensureDatabase, getSql, hasDatabaseUrl } from "@/lib/db";

export const runtime = "nodejs";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Belum login." }, { status: 401 });
  }
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: "DATABASE_URL belum diatur." }, { status: 503 });
  }
  await ensureDatabase();
  const rows = await getSql()`
    SELECT password_hash FROM users WHERE id = ${user.id} LIMIT 1
  `;
  const passwordHash = (rows as unknown as { password_hash: string | null }[])[0]?.password_hash;
  if (!passwordHash) {
    return NextResponse.json(
      { error: "Tidak bisa melepas Google: akun ini hanya login via Google. Set password dulu." },
      { status: 400 },
    );
  }
  await getSql()`
    UPDATE users SET google_sub = NULL, google_email = NULL WHERE id = ${user.id}
  `;
  return NextResponse.json({ ok: true });
}
