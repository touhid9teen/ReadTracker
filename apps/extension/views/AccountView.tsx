import { useState, type FormEvent } from "react";
import type { AuthStore } from "../hooks/useAuthStore";
import { Icon } from "../components/Icon";

type AccountMode = "signIn" | "register";

export function AccountView({ auth }: { auth: AuthStore }) {
  const [mode, setMode] = useState<AccountMode>("signIn");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "register") await auth.register(name, email, password);
      else await auth.signIn(email, password);
      setPassword("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!auth.ready) {
    return <section className="rounded-[18px] border border-white/10 bg-[#171c2d] p-5 text-center text-sm text-slate-400">Checking account…</section>;
  }

  if (auth.user) {
    return (
      <>
        <div className="mb-4">
          <span className="text-[9px] font-semibold tracking-[0.13em] text-[#777f9a]">YOUR READTRACK ACCOUNT</span>
          <h2 className="mt-1 text-[19px] font-semibold tracking-tight text-[#f4f3ff]">You’re signed in</h2>
        </div>
        <section className="rounded-[18px] border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
          <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-[rgba(117,89,231,0.2)] text-sm font-semibold text-violet-200">
            {(auth.user.name ?? auth.user.email).slice(0, 1).toUpperCase()}
          </div>
          <p className="m-0 text-sm font-semibold text-slate-100">{auth.user.name ?? "ReadTrack reader"}</p>
          <p className="mb-0 mt-1 text-xs text-slate-400">{auth.user.email}</p>
          <p className="mb-0 mt-4 text-[10px] leading-relaxed text-slate-500">Your account is ready. Reading history sync will be added in a later phase.</p>
          <button
            className="mt-4 min-h-10 w-full rounded-xl border border-white/10 bg-white/5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
            onClick={() => void auth.signOut()}
            type="button"
          >
            Sign out
          </button>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="mb-4 text-center">
        <div className="mx-auto mb-2 grid size-11 place-items-center rounded-2xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
          <Icon name="book" className="size-6" />
        </div>
        <span className="text-[9px] font-semibold tracking-[0.13em] text-[#777f9a]">READTRACK ACCOUNT</span>
        <h2 className="mt-1 text-[19px] font-semibold tracking-tight text-[#f4f3ff]">{mode === "signIn" ? "Welcome back" : "Create your account"}</h2>
      </div>

      <div className="mb-3 grid grid-cols-2 rounded-xl border border-white/5 bg-[#13182a] p-1">
        <button className={`rounded-lg py-2 text-xs font-medium transition ${mode === "signIn" ? "bg-[#282343] text-violet-200" : "text-slate-400 hover:text-slate-200"}`} onClick={() => { setMode("signIn"); setError(null); }} type="button">Login</button>
        <button className={`rounded-lg py-2 text-xs font-medium transition ${mode === "register" ? "bg-[#282343] text-violet-200" : "text-slate-400 hover:text-slate-200"}`} onClick={() => { setMode("register"); setError(null); }} type="button">Register</button>
      </div>

      <form className="space-y-3" onSubmit={(event) => void submit(event)}>
        {mode === "register" && (
          <label className="block text-[10px] font-medium text-slate-400">
            Name
            <input autoComplete="name" className="mt-1.5 h-10 w-full rounded-xl border border-white/5 bg-[#1c2234] px-3 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-violet-400/50" maxLength={100} onChange={(event) => setName(event.target.value)} placeholder="Your name" required value={name} />
          </label>
        )}
        <label className="block text-[10px] font-medium text-slate-400">
          Email address
          <input autoComplete="email" className="mt-1.5 h-10 w-full rounded-xl border border-white/5 bg-[#1c2234] px-3 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-violet-400/50" onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required type="email" value={email} />
        </label>
        <label className="block text-[10px] font-medium text-slate-400">
          Password
          <input autoComplete={mode === "register" ? "new-password" : "current-password"} className="mt-1.5 h-10 w-full rounded-xl border border-white/5 bg-[#1c2234] px-3 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-violet-400/50" minLength={8} maxLength={72} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" required type="password" value={password} />
        </label>
        {error && <p aria-live="polite" className="m-0 rounded-lg border border-rose-400/15 bg-rose-400/5 px-3 py-2 text-[10px] text-rose-300">{error}</p>}
        <button className="min-h-10 w-full rounded-xl bg-[linear-gradient(105deg,#684ce3,#566fe7)] text-xs font-semibold text-white shadow-[0_8px_20px_rgba(95,76,221,0.2)] transition-opacity disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300" disabled={busy} type="submit">
          {busy ? "Please wait…" : mode === "signIn" ? "Login" : "Create account"}
        </button>
      </form>
      <p className="mb-0 mt-3 text-center text-[9px] leading-relaxed text-slate-600">Your password is hashed before it is stored. Your sign-in is saved on this device.</p>
    </>
  );
}
