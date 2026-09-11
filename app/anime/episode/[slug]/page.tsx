import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAnimeNotFoundResponse } from "@/lib/anime-response";
import EpisodeDetailClient, { EpisodeData, EpisodeListItem } from "./EpisodeDetailClient";

type AnimeEpisodeMeta = { poster: string; episodeList: EpisodeListItem[] } | null;

// Full episode list lives in the anime detail endpoint; a failure here is
// non-fatal because the episode page still renders without it.
async function getAnimeEpisodeMeta(animeId: string): Promise<AnimeEpisodeMeta> {
  try {
    const res = await fetch(`https://www.sankavollerei.web.id/anime/samehadaku/anime/${animeId}`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null) as { data?: { poster?: string; episodeList?: EpisodeListItem[] } | null } | null;
    if (!json?.data || isAnimeNotFoundResponse(json)) return null;
    return {
      poster: typeof json.data.poster === "string" ? json.data.poster : "",
      episodeList: Array.isArray(json.data.episodeList) ? json.data.episodeList : [],
    };
  } catch {
    return null;
  }
}

// Helper to fetch data on server
async function getEpisodeData(slug: string): Promise<EpisodeData | null> {
  const res = await fetch(`https://www.sankavollerei.web.id/anime/samehadaku/episode/${slug}`, {
    next: { revalidate: 3600 }
  });
  const json = await res.json().catch(() => null) as { data?: EpisodeData | null } | null;
  if (isAnimeNotFoundResponse(json)) return null;
  if (!res.ok) {
    if (res.status >= 400 && res.status < 500) return null;
    throw new Error(`Samehadaku episode API gagal dengan status ${res.status}`);
  }
  return json?.data || null;
}

// Generate Dynamic Metadata for SEO (Next.js 15+ needs await params)
export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  const data = await getEpisodeData(params.slug);
  
  if (!data) {
    return {
      title: "Episode Tidak Ditemukan â€” AniStream",
    };
  }

  return {
    title: `Nonton ${data.title} Sub Indo â€” AniStream`,
    description: `Streaming dan download ${data.title} subtitle Indonesia gratis di AniStream. Kualitas 360p, 480p, 720p, 1080p tersedia.`,
    openGraph: {
      title: data.title,
      description: `Streaming ${data.title} di AniStream`,
      images: [{ url: data.poster }],
    },
  };
}

export default async function Page(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const data = await getEpisodeData(params.slug);

  if (!data) {
    notFound();
  }

  return <EpisodeDetailClient initialData={data} slug={params.slug} animeMeta={await getAnimeEpisodeMeta(data.animeId)} />;
}
