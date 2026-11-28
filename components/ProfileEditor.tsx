"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Profile = {
  username?: string | null;
  display_name?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  banner_url?: string | null;
  level?: number;
  anime_count?: number;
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
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, displayName, bio }),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(json.error || "Gagal menyimpan.");
    setOk("Profil tersimpan.");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-20 w-20 rounded-full bg-white/10" />
        <div className="h-4 w-40 rounded bg-white/10" />
        <div className="h-4 w-64 rounded bg-white/10" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex items-center gap-4">
        <div className="h-20 w-20 overflow-hidden rounded-full border border-white/10 bg-white/5">
          {profile?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt="avatar" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-2xl font-black text-neutral-500">
              {(profile?.display_name || profile?.username || "?").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div>
          <p className="text-xs font-black uppercase text-neutral-500">Level {profile?.level ?? 1}</p>
          <p className="text-sm font-bold text-neutral-400">{profile?.anime_count ?? 0} anime selesai</p>
        </div>
      </div>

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
  );
}
