import { createHash, randomBytes, randomUUID } from "crypto";
import { cookies } from "next/headers";
import { ensureDatabase, getSql, hasDatabaseUrl } from "./db";

export const SESSION_COOKIE = "anistream_session";
const SESSION_DAYS = 36500;

export type CurrentUser = {
  id: string;
  email: string;
  google_sub?: string | null;
  name?: string | null;
  avatar_url?: string | null;
  username?: string | null;
  display_name?: string | null;
  bio?: string | null;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function sessionExpiresAt() {
  const date = new Date();
  date.setDate(date.getDate() + SESSION_DAYS);
  return date;
}

export async function createSession(userId: string) {
  await ensureDatabase();

  const sql = getSql();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = sessionExpiresAt();

  await sql`
    INSERT INTO sessions (id, user_id, token_hash, expires_at)
    VALUES (${randomUUID()}, ${userId}, ${hashToken(token)}, ${expiresAt.toISOString()})
  `;

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token && hasDatabaseUrl()) {
    try {
      await ensureDatabase();
      await getSql()`DELETE FROM sessions WHERE token_hash = ${hashToken(token)}`;
    } catch {
      // Cookie cleanup should still happen if the database is unavailable.
    }
  }

  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!hasDatabaseUrl()) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  await ensureDatabase();
  const rows = await getSql()`
    SELECT users.id, users.email, users.google_sub, users.name, users.avatar_url,
           users.username, users.display_name, users.bio
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ${hashToken(token)}
      AND sessions.expires_at > NOW()
    LIMIT 1
  `;

  const user = (rows as unknown as CurrentUser[])[0];
  return user ?? null;
}


export type GoogleProfile = {
  sub: string;
  email: string;
  verified: boolean;
  name?: string;
  picture?: string;
};

export async function findUserByGoogleSub(sub: string) {
  await ensureDatabase();
  const rows = await getSql()`
    SELECT id, email, google_sub, name, avatar_url
    FROM users
    WHERE google_sub = ${sub}
    LIMIT 1
  `;
  return (rows as unknown as { id: string; email: string; google_sub: string | null; name: string | null; avatar_url: string | null }[])[0] ?? null;
}

export async function findUserByEmail(email: string) {
  await ensureDatabase();
  const rows = await getSql()`
    SELECT id, email, google_sub, name, avatar_url, password_hash
    FROM users
    WHERE email = ${email}
    LIMIT 1
  `;
  return (rows as unknown as { id: string; email: string; google_sub: string | null; name: string | null; avatar_url: string | null; password_hash: string | null }[])[0] ?? null;
}

export async function createGoogleUser(profile: GoogleProfile) {
  await ensureDatabase();
  const sql = getSql();
  const id = randomUUID();
  const rows = await sql`
    INSERT INTO users (id, email, password_hash, google_sub, google_email, name, avatar_url)
    VALUES (${id}, ${profile.email}, NULL, ${profile.sub}, ${profile.email}, ${profile.name ?? null}, ${profile.picture ?? null})
    RETURNING id, email, google_sub, name, avatar_url
  `;
  const user = (rows as unknown as { id: string; email: string; google_sub: string | null; name: string | null; avatar_url: string | null }[])[0];
  return user;
}

export async function linkGoogleToUser(userId: string, profile: GoogleProfile) {
  await ensureDatabase();
  await getSql()`
    UPDATE users
    SET google_sub = ${profile.sub},
        google_email = ${profile.email},
        name = COALESCE(${profile.name ?? null}, name),
        avatar_url = COALESCE(${profile.picture ?? null}, avatar_url)
    WHERE id = ${userId}
  `;
}
