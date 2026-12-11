import { useState } from "react";
import type { AuthStore } from "../hooks/useAuthStore";
import { Icon } from "../components/Icon";

export function AccountView({ auth }: { auth: AuthStore }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setError(null);
    setBusy(true);
    try {
      await auth.signIn();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!auth.ready) {
    return <section className="rounded-[18px] border border-white/10 bg-[#171c2d] p-5 text-center text-sm text-slate-400">Checking account…</section>;
  }

  if (auth.user) {
    const displayName = auth.user.name ?? auth.user.email ?? "ReadTrack reader";
    return (
      <>
        <div className="mb-4">
          <span className="text-[9px] font-semibold tracking-[0.13em] text-[#777f9a]">YOUR READTRACK ACCOUNT</span>
          <h2 className="mt-1 text-[19px] font-semibold tracking-tight text-[#f4f3ff]">You’re signed in</h2>
        </div>
        <section className="rounded-[18px] border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
          <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-[rgba(117,89,231,0.2)] text-sm font-semibold text-violet-200">
            {displayName.slice(0, 1).toUpperCase()}
          </div>
          <p className="m-0 text-sm font-semibold text-slate-100">{displayName}</p>
          {auth.user.email && <p className="mb-0 mt-1 text-xs text-slate-400">{auth.user.email}</p>}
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
      <div className="mb-5 text-center">
        <div className="mx-auto mb-2 grid size-11 place-items-center rounded-2xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
          <Icon name="book" className="size-6" />
        </div>
        <span className="text-[9px] font-semibold tracking-[0.13em] text-[#777f9a]">READTRACK ACCOUNT</span>
        <h2 className="mt-1 text-[19px] font-semibold tracking-tight text-[#f4f3ff]">Welcome to ReadTrack</h2>
        <p className="mb-0 mt-1 text-[11px] text-slate-400">Sign in or create an account with your OAuth provider.</p>
      </div>

      {error && <p aria-live="polite" className="mb-3 rounded-lg border border-rose-400/15 bg-rose-400/5 px-3 py-2 text-[10px] text-rose-300">{error}</p>}
      <button
        className="min-h-11 w-full rounded-xl bg-[linear-gradient(105deg,#684ce3,#566fe7)] text-xs font-semibold text-white shadow-[0_8px_20px_rgba(95,76,221,0.2)] transition-opacity disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
        disabled={busy}
        onClick={() => void signIn()}
        type="button"
      >
        {busy ? "Opening secure sign-in…" : "Continue with Google or GitHub"}
      </button>
      <p className="mb-0 mt-3 text-center text-[9px] leading-relaxed text-slate-600">New accounts are created when you sign in. ReadTrack does not store passwords.</p>
    </>
  );
}
