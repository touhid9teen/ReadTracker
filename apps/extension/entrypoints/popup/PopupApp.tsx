import { useEffect, useState } from "react";
import { Brand } from "../../components/Brand";
import { Icon } from "../../components/Icon";
import { AccountView } from "../../views/AccountView";
import {
  BannerCard,
  getLocalAnalytics,
  PomodoroCard,
  StatisticsView,
  StopwatchCard,
  TimerCard,
  TodayProgressCard,
} from "../../views/ReadTrackViews";
import { useTimerStore } from "../../hooks/useTimerStore";
import { useAuthStore } from "../../hooks/useAuthStore";
import {
  createCountdownController,
  createPomodoroController,
  createStopwatchController,
} from "../../services/timer-controllers";
import { readAuthToken } from "../../services/auth-client";
import { syncAndLoadReadingSessions } from "../../services/reading-session-sync";
import type { StoredReadingSession } from "../../services/timer-state";
import { formatCompactDuration } from "../../services/timer-format";

export function PopupApp() {
  const timerStore = useTimerStore();
  const auth = useAuthStore();
  const [view, setView] = useState<"home" | "account">("home");
  const [cloudHistory, setCloudHistory] = useState<{ userId: string; sessions: StoredReadingSession[] } | null>(null);

  useEffect(() => {
    let active = true;
    if (!auth.user || !timerStore.ready) {
      setCloudHistory(null);
      return () => { active = false; };
    }

    const userId = auth.user.id;
    const localSessions = timerStore.state.sessions;
    void readAuthToken().then((token) => {
      if (!token) return null;
      return syncAndLoadReadingSessions(token, localSessions);
    }).then((sessions) => {
      if (active && sessions) setCloudHistory({ userId, sessions });
    }).catch(() => undefined);

    return () => { active = false; };
  }, [auth.user?.id, timerStore.ready, timerStore.state.sessions]);

  const countdown = createCountdownController(timerStore);
  const stopwatch = createStopwatchController(timerStore);
  const pomodoro = createPomodoroController(timerStore);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayReadingSeconds = timerStore.state.sessions
    .filter((session) => session.endedAtMs >= today.getTime())
    .reduce((total, session) => total + session.durationSeconds, 0);
  const todayReadingLabel = todayReadingSeconds > 0 ? formatCompactDuration(todayReadingSeconds) : "0m";

  const streak = getLocalAnalytics("7d", timerStore.state.sessions).currentStreakDays;

  if (view === "account") {
    return (
      <main className="min-h-[600px] max-h-[600px] w-[400px] overflow-y-auto px-[18px] pb-[15px] pt-5 [scrollbar-color:rgba(130,143,180,0.35)_transparent] [scrollbar-width:thin] [background:radial-gradient(ellipse_at_0%_48%,rgba(61,87,161,0.07),transparent_38%),linear-gradient(160deg,rgba(15,19,35,0.98),rgba(9,12,23,0.99))]">
        <header className="mb-3 flex min-h-9 items-center justify-between">
          <Brand />
          <button
            className="flex cursor-pointer items-center gap-1 rounded-lg border border-[rgba(130,143,180,0.14)] bg-[rgba(20,25,44,0.6)] px-2.5 py-1.5 text-[10px] text-[#aab3cb] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
            onClick={() => setView("home")}
            type="button"
          >
            ← Back to timers
          </button>
        </header>
        <AccountView auth={auth} />
        {auth.user && (
          <div className="mt-5">
            <StatisticsView
              localSessions={timerStore.state.sessions}
              refreshKey={cloudHistory?.sessions.length ?? 0}
              userId={auth.user.id}
            />
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="min-h-[600px] max-h-[600px] w-[400px] overflow-y-auto px-[18px] pb-4 pt-5 [scrollbar-color:rgba(130,143,180,0.35)_transparent] [scrollbar-width:thin] [background:radial-gradient(ellipse_at_0%_48%,rgba(61,87,161,0.07),transparent_38%),linear-gradient(160deg,rgba(15,19,35,0.98),rgba(9,12,23,0.99))]">
      <header className="mb-4 flex min-h-9 items-center justify-between">
        <Brand />
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full border border-[rgba(130,143,180,0.14)] bg-[rgba(20,25,44,0.6)] px-3 py-1.5 text-[10px] text-[#d3d7e7]">
            <span className="size-1.5 rounded-full bg-[#4ade80] shadow-[0_0_6px_#4ade80]" />
            Today • {todayReadingLabel}
          </span>
          <button
            aria-label={auth.user ? `Account: ${auth.user.name ?? auth.user.email}` : "Sign in or register"}
            className="grid size-[34px] cursor-pointer place-items-center rounded-full border border-[rgba(130,143,180,0.14)] bg-[rgba(20,25,44,0.6)] text-[#8990a7] transition-colors duration-150 hover:text-[#c8b9ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] [&_svg]:size-[18px]"
            onClick={() => setView("account")}
            type="button"
          >
            <Icon name="user" />
          </button>
        </div>
      </header>

      <div className="flex flex-col gap-3">
        <TimerCard onRemove={() => {}} timer={countdown} />
        <PomodoroCard onRemove={() => {}} pomodoro={pomodoro} />
        <StopwatchCard onRemove={() => {}} stopwatch={stopwatch} />
        <TodayProgressCard
          localSessions={timerStore.state.sessions}
          onViewDetails={() => setView("account")}
          refreshKey={cloudHistory?.sessions.length ?? 0}
          userId={auth.user?.id ?? null}
        />
        <BannerCard streak={streak} />
      </div>
    </main>
  );
}
