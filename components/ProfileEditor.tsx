"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Profile = {
  username?: string | null;
  display_name?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  banner_url?: string | null;
  level?: number;
  anime_count?: number;
  google_sub?: string | null;
};

export default function ProfileEditor() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const p = (json.user ?? {}) as Profile;
        setProfile(p);
        setUsername(p.username ?? "");
        setDisplayName(p.display_name ?? "");
        setBio(p.bio ?? "");
        setLoading(false);
      })
      .catch(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setOk("");

    const formData = new FormData();
    formData.append("username", username);
    formData.append("displayName", displayName);
    formData.append("bio", bio);
    if (avatarFile) formData.append("avatar", avatarFile);
    if (bannerFile) formData.append("banner", bannerFile);

    const res = await fetch("/api/profile", {
      method: "PATCH",
      body: formData,
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(json.error || "Gagal menyimpan.");
    if (json.profile) setProfile(json.profile as Profile);
    setOk("Profil tersimpan.");
    setAvatarFile(null);
    setBannerFile(null);
    router.refresh();
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-40 w-full rounded-lg bg-white/10" />
        <div className="h-20 w-20 rounded-full bg-white/10" />
        <div className="h-4 w-40 rounded bg-white/10" />
        <div className="h-4 w-64 rounded bg-white/10" />
      </div>
    );
  }

  const avatarUrl = profile?.avatar_url ?? null;
  const bannerUrl = profile?.banner_url ?? null;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="relative h-40 w-full overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-pink-500/20 to-purple-500/20">
        {bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bannerUrl} alt="banner" className="h-full w-full object-cover" />
        ) : null}
      </div>

      {/* Banner */}
      <div className="relative h-40 w-full overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-pink-500/20 to-purple-500/20">
        {bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bannerUrl} alt="banner" className="h-full w-full object-cover" />
        ) : null}
      </div>

      {/* Avatar + info */}
      <div className="flex gap-4 pt-2 px-4">
        <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-[var(--bg-surface)] bg-white/5 shadow-lg">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="avatar" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-3xl font-black text-neutral-500">
              {(profile?.display_name || profile?.username || "?").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="pb-2">
          <p className="text-lg font-black">{profile?.display_name || profile?.username || "AniStream User"}</p>
          <p className="text-xs font-bold text-neutral-400">@{profile?.username || "username"}</p>
          <p className="mt-1 text-xs font-bold text-neutral-500">
            Level {profile?.level ?? 1} · {profile?.anime_count ?? 0} anime selesai
          </p>
        </div>
      </div>

      {/* Avatar + info */}
      <div className="flex gap-4 pt-2 px-4">
        <div className="h-24 w-24 overflow-hidden rounded-full border-4 border-[var(--bg-surface)] bg-white/5 shadow-lg">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="avatar" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-3xl font-black text-neutral-500">
              {(profile?.display_name || profile?.username || "?").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="pb-2">
          <p className="text-lg font-black">{profile?.display_name || profile?.username || "AniStream User"}</p>
          <p className="text-xs font-bold text-neutral-400">@{profile?.username || "username"}</p>
          <p className="mt-1 text-xs font-bold text-neutral-500">
            Level {profile?.level ?? 1} · {profile?.anime_count ?? 0} anime selesai
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="space-y-5 rounded-lg border border-white/10 p-5" style={{ background: "var(--bg-deep)" }}>
        <label className="block">
          <span className="text-[10px] font-black uppercase text-neutral-400">Foto Profil (pilih dari device, max 2MB)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
            className="mt-2 w-full rounded-md border border-white/10 bg-black/35 px-4 py-3 text-sm font-bold text-white outline-none file:mr-3 file:rounded file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-xs file:font-bold file:text-white focus:border-white/35"
          />
          {avatarFile ? <p className="mt-1 text-xs text-neutral-500">{avatarFile.name} ({(avatarFile.size / 1024).toFixed(0)} KB)</p> : null}
        </label>
        <label className="block">
          <span className="text-[10px] font-black uppercase text-neutral-400">Banner (pilih dari device, max 2MB)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)}
            className="mt-2 w-full rounded-md border border-white/10 bg-black/35 px-4 py-3 text-sm font-bold text-white outline-none file:mr-3 file:rounded file:border-0 file:bg-white/10 file:px-3 file:py-1 file:text-xs file:font-bold file:text-white focus:border-white/35"
          />
          {bannerFile ? <p className="mt-1 text-xs text-neutral-500">{bannerFile.name} ({(bannerFile.size / 1024).toFixed(0)} KB)</p> : null}
        </label>
        <label className="block">
          <span className="text-[10px] font-black uppercase text-neutral-400">Username</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="username_kamu"
            className="mt-2 w-full rounded-md border border-white/10 bg-black/35 px-4 py-3 text-sm font-bold text-white outline-none focus:border-white/35"
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-black uppercase text-neutral-400">Nama Tampilan</span>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Nama yang ditampilkan"
            className="mt-2 w-full rounded-md border border-white/10 bg-black/35 px-4 py-3 text-sm font-bold text-white outline-none focus:border-white/35"
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-black uppercase text-neutral-400">Bio</span>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            placeholder="Cerita singkat tentang kamu..."
            className="mt-2 w-full rounded-md border border-white/10 bg-black/35 px-4 py-3 text-sm font-bold text-white outline-none focus:border-white/35"
          />
        </label>

        {error && <div className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-bold text-red-300">{error}</div>}
        {ok && <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-300">{ok}</div>}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-md bg-white py-3 text-sm font-black text-black disabled:opacity-50"
        >
          {saving ? "Menyimpan..." : "Simpan Profil"}
        </button>
      </form>

      {/* Account linking */}
      <div className="rounded-lg border border-white/10 p-5" style={{ background: "var(--bg-deep)" }}>
        <p className="text-[10px] font-black uppercase text-neutral-400">Akun Terhubung</p>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            <span className="text-sm font-bold">
              {profile?.google_sub ? "Google terhubung" : "Google belum terhubung"}
            </span>
          </div>
          {profile?.google_sub ? (
            <form action="/api/auth/google/unlink" method="POST">
              <button type="submit" className="text-xs font-bold text-red-400 hover:text-red-300">
                Lepas
              </button>
            </form>
          ) : (
            <a
              href="/api/auth/google/link?next=/profile"
              className="text-xs font-bold text-blue-400 hover:text-blue-300"
            >
              Hubungkan
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
