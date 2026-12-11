import { useState } from "react";
import type { AuthStore } from "../hooks/useAuthStore";
import { WelcomeBookIllustration } from "../components/BackgroundArt";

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
      <section className="flex items-center gap-3 rounded-[16px] border border-[rgba(136,147,183,0.16)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] p-3 shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[rgba(117,89,231,0.24)] text-xs font-semibold text-violet-200">
          {displayName.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-xs font-semibold text-slate-100">{displayName}</p>
          {auth.user.email && <p className="m-0 mt-0.5 truncate text-[10px] text-slate-400">{auth.user.email}</p>}
        </div>
        <button
          className="h-8 shrink-0 cursor-pointer rounded-full border border-white/10 bg-white/5 px-3 text-[10.5px] font-semibold text-slate-200 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
          onClick={() => void auth.signOut()}
          type="button"
        >
          Sign out
        </button>
      </section>
    );
  }

  return (
    <div className="relative flex flex-col justify-between pb-0.5">
      <div>
        <div className="mt-1">
          <WelcomeBookIllustration />
        </div>
        <div className="mt-2 text-center">
          <h2 className="m-0 text-[22px] font-bold tracking-[-0.03em] text-white">
            Welcome to <span className="bg-[linear-gradient(90deg,#a78bfa,#7c6bff)] bg-clip-text text-transparent">ReadTrack</span>
          </h2>
          <p className="mx-auto mb-0 mt-2 max-w-[260px] text-[11px] leading-[1.45] text-[#98a0bc]">
            Sign in or create an account with your Google or GitHub provider.
          </p>
        </div>

        {error && (
          <p aria-live="polite" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-center text-[10px] text-rose-200">
            {error}
          </p>
        )}

        <div className="mt-6">
          <button
            className="min-h-11 w-full cursor-pointer rounded-full bg-[linear-gradient(95deg,#7c4dff,#5468ff)] px-5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(95,76,221,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] transition-opacity hover:opacity-95 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
            disabled={busy}
            onClick={() => void signIn()}
            type="button"
          >
            {busy ? "Opening secure sign-in…" : "Continue with Google or GitHub"}
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3 text-[10px] text-[#6d7592]">
          <span className="h-px flex-1 bg-[rgba(136,147,183,0.16)]" />
          <span>or</span>
          <span className="h-px flex-1 bg-[rgba(136,147,183,0.16)]" />
        </div>

        <p className="mb-0 mt-4 text-center text-[11px] text-[#969eb9]">
          Read more. Worry less. <span aria-hidden="true">💜</span>
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between text-[9px] text-[#68708c]">
        <span>v0.1.0</span>
        <span>No passwords stored</span>
      </div>
    </div>
  );
}
