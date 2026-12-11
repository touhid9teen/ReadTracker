import { useState } from "react";
import type { AuthStore } from "../hooks/useAuthStore";
import type { AuthProvider } from "../services/auth-client";
import { WelcomeBookIllustration } from "../components/BackgroundArt";

export function AccountView({ auth }: { auth: AuthStore }) {
  const [error, setError] = useState<string | null>(null);
  const [busyProvider, setBusyProvider] = useState<AuthProvider | null>(null);

  async function signIn(provider: AuthProvider) {
    setError(null);
    setBusyProvider(provider);
    try {
      await auth.signIn(provider);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed.");
    } finally {
      setBusyProvider(null);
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

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[linear-gradient(95deg,#8b5cf6,#6d4aff,#4f6ef7)] px-5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(95,76,221,0.38),inset_0_1px_0_rgba(255,255,255,0.2)] transition-opacity hover:opacity-95 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
            disabled={busyProvider !== null}
            onClick={() => void signIn("google")}
            type="button"
          >
            <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                fill="#EA4335"
              />
            </svg>
            <span>{busyProvider === "google" ? "Opening Google sign-in…" : "Continue with Google"}</span>
          </button>

          <button
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[rgba(136,147,183,0.28)] bg-[rgba(22,26,52,0.72)] px-5 text-xs font-medium text-[#e7e9f8] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-colors hover:border-[rgba(167,139,250,0.45)] hover:bg-[rgba(30,35,68,0.85)] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
            disabled={busyProvider !== null}
            onClick={() => void signIn("github")}
            type="button"
          >
            <svg aria-hidden="true" className="size-4 shrink-0 fill-current text-white" viewBox="0 0 24 24">
              <path d="M12 1.27a11 11 0 0 0-3.48 21.46c.55.1.75-.24.75-.53v-1.85c-3.05.66-3.7-1.47-3.7-1.47-.5-1.27-1.22-1.6-1.22-1.6-1-.68.08-.67.08-.67 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.57 1.2 3.2.91.1-.71.38-1.2.7-1.47-2.44-.28-5-1.22-5-5.43 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .92-.3 3.02 1.13a10.5 10.5 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.6 1.51.22 2.63.11 2.91.7.77 1.13 1.75 1.13 2.95 0 4.22-2.57 5.15-5.02 5.42.39.34.75 1.01.75 2.04v3.02c0 .29.2.63.76.53A11 11 0 0 0 12 1.27Z" />
            </svg>
            <span>{busyProvider === "github" ? "Opening GitHub sign-in…" : "Continue with GitHub"}</span>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 text-[10px] text-[#6d7592]">
          <span className="h-px flex-1 bg-[rgba(136,147,183,0.16)]" />
          <span>or</span>
          <span className="h-px flex-1 bg-[rgba(136,147,183,0.16)]" />
        </div>

        <p className="mb-0 mt-3 text-center text-[11px] text-[#969eb9]">
          Read more. Worry less. <span aria-hidden="true">💜</span>
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between text-[9px] text-[#68708c]">
        <span>v0.1.0</span>
        <span>No passwords stored</span>
      </div>
    </div>
  );
}
