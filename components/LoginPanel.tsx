"use client";

import { FormEvent, useState } from "react";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";

type LoginPanelProps = { initialMode: "login" | "register"; nextPath: string };

export default function LoginPanel({ initialMode, nextPath }: LoginPanelProps) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!email.trim()) return setError("Email wajib diisi.");
    if (password.length < 6) return setError("Password minimal 6 karakter.");

    setLoading(true);
    const response = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const json = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) return setError(json.error || "Gagal memproses akun.");
    router.replace(nextPath);
    router.refresh();
  }

  function selectMode(value: "login" | "register") {
    setMode(value);
    setError("");
  }

  return (
    <section className="rounded-lg border p-6 shadow-2xl sm:p-8 glass" style={{borderColor: "var(--border)"}}>
      <p className="text-[10px] font-black uppercase" style={{color: "var(--primary)"}}>Account</p>
      <h2 className="mt-2 text-2xl font-black">{mode === "login" ? "Masuk ke AniStream" : "Buat akun AniStream"}</h2>
      <p className="mt-2 text-xs font-bold leading-6 text-neutral-500">{mode === "login" ? "Buka history dan lanjutkan episode terakhir." : "Daftar dengan email dan password minimal 6 karakter."}</p>

      <div className="mt-6 grid grid-cols-2 rounded-md border border-[var(--border)] bg-[var(--bg-deep)] p-1">
        <button type="button" onClick={() => selectMode("login")} className={`rounded py-3 text-xs font-black ${mode === "login" ? "bg-white text-black" : "text-neutral-400 hover:text-white"}`}>Masuk</button>
        <button type="button" onClick={() => selectMode("register")} className={`rounded py-3 text-xs font-black ${mode === "register" ? "text-white" : "text-neutral-400 hover:text-white"}`} style={mode === "register" ? {background: "var(--primary)"} : {}}>Daftar</button>
      </div>

      <a
        href={`/api/auth/google?next=${encodeURIComponent(nextPath)}`}
        className="mt-4 flex w-full items-center justify-center gap-3 rounded-md border border-white/10 bg-white/5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          <path fill="none" d="M0 0h48v48H0z"/>
        </svg>
        Masuk dengan Google
      </a>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block">
          <span className="text-[10px] font-black uppercase text-neutral-400">Email</span>
          <span className="mt-2 flex items-center gap-3 rounded-md border border-white/10 bg-black/35 px-4 focus-within:border-white/35">
            <Mail size={17} className="text-neutral-600" />
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@email.com" autoComplete="email" className="min-w-0 flex-1 bg-transparent py-4 text-sm font-bold text-white outline-none placeholder:text-neutral-700" />
          </span>
        </label>
        <label className="block">
          <span className="text-[10px] font-black uppercase text-neutral-400">Password</span>
          <span className="mt-2 flex items-center gap-3 rounded-md border border-white/10 bg-black/35 px-4 focus-within:border-white/35">
            <LockKeyhole size={17} className="text-neutral-600" />
            <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Minimal 6 karakter" autoComplete={mode === "login" ? "current-password" : "new-password"} className="min-w-0 flex-1 bg-transparent py-4 text-sm font-bold text-white outline-none placeholder:text-neutral-700" />
            <button type="button" onClick={() => setShowPassword((value) => !value)} className="icon-button h-9 w-9 rounded text-neutral-500 hover:bg-white/10 hover:text-white" aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </span>
        </label>
        {error && <div className="rounded-md border px-4 py-3 text-xs font-bold text-red-300" role="alert" style={{borderColor: "rgba(239,27,36,0.25)", background: "rgba(239,27,36,0.1)"}}>{error}</div>}
        <button type="submit" disabled={loading} className="w-full disabled:cursor-not-allowed disabled:opacity-50 btn-primary">{loading && <LoaderCircle size={17} className="animate-spin" />}{loading ? "Memproses..." : mode === "login" ? "Masuk Sekarang" : "Buat Akun"}</button>
      </form>
    </section>
  );
}
