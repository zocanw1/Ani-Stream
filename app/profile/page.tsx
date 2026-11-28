import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import ProfileEditor from "@/components/ProfileEditor";

export const metadata = { title: "Profil - AniStream" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile");

  return (
    <div className="min-h-[calc(100vh-60px)] px-4 py-10 text-white sm:px-6 lg:px-8" style={{ background: "var(--bg-deep)" }}>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-black sm:text-4xl">Profil Saya</h1>
        <p className="mt-2 text-sm font-bold text-neutral-400">Username, foto, banner, dan level kamu.</p>
        <div className="mt-8 rounded-lg border border-white/10 p-6 glass" style={{ background: "var(--bg-surface)" }}>
          <ProfileEditor />
        </div>
      </div>
    </div>
  );
}
