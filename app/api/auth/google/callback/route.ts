import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createSession,
  getCurrentUser,
  findUserByGoogleSub,
  findUserByEmail,
  createGoogleUser,
  linkGoogleToUser,
} from "@/lib/auth";
import { normalizeNextPath } from "@/lib/navigation";

export const runtime = "nodejs";

type GoogleTokenResponse = {
  access_token?: string;
  error?: string;
};

type GoogleUserInfo = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const stored = cookieStore.get("anistream_oauth_state")?.value;
  const [storedState, nextPathRaw, mode] = (stored || "").split("|");

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(
      new URL("/login?auth=error", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    );
  }

  cookieStore.delete("anistream_oauth_state");
  const nextPath = normalizeNextPath(nextPathRaw || "/", "/");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.redirect(
      new URL("/login?auth=error", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    );
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  const tokenData = (await tokenResponse.json()) as GoogleTokenResponse;
  if (!tokenResponse.ok || !tokenData.access_token) {
    return NextResponse.redirect(
      new URL("/login?auth=error", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    );
  }

  const userResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  const user = (await userResponse.json()) as GoogleUserInfo;
  if (!userResponse.ok || !user.sub || !user.email || !user.email_verified) {
    return NextResponse.redirect(
      new URL("/login?auth=error", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    );
  }

  const profile = {
    sub: user.sub,
    email: user.email,
    verified: user.email_verified,
    name: user.name,
    picture: user.picture,
  };

  if (mode === "link") {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.redirect(
        new URL("/login", process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
      );
    }
    await linkGoogleToUser(currentUser.id, profile);
    return NextResponse.redirect(
      new URL(`${nextPath}?google=linked`, process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    );
  }

  let dbUser = await findUserByGoogleSub(profile.sub);
  if (!dbUser) {
    const existingByEmail = await findUserByEmail(profile.email);
    if (existingByEmail) {
      await linkGoogleToUser(existingByEmail.id, profile);
      dbUser = existingByEmail;
    } else {
      dbUser = await createGoogleUser(profile);
    }
  }

  await createSession(dbUser.id);
  return NextResponse.redirect(
    new URL(nextPath, process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  );
}
