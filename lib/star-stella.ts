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
        "Content-Type": "application/json",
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
