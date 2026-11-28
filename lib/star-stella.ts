const BASE_URL = process.env.STAR_STELLA_API_URL || "https://star-stella.my.id";
const SECRET = process.env.ANIME_PROFILE_SECRET || "";

export function hasStarStella() {
  return Boolean(SECRET);
}

export async function starStellaFetch<T = unknown>(
  path: string,
  init?: RequestInit & { timeoutMs?: number },
): Promise<T | null> {
  if (!SECRET) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), init?.timeoutMs ?? 4000);
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        "x-internal-secret": SECRET,
        ...(init?.headers || {}),
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function starStellaUpload(
  file: File,
  userId: string,
  kind: "avatar" | "banner",
): Promise<string | null> {
  if (!SECRET) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const form = new FormData();
    form.append("user_id", userId);
    form.append("kind", kind);
    form.append("file", file);

    const response = await fetch(`${BASE_URL}/api/anime-profile/upload`, {
      method: "POST",
      headers: { "x-internal-secret": SECRET },
      body: form,
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { url?: string };
    return data?.url ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
