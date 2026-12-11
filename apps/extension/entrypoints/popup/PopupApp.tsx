import { useEffect, useState } from "react";
import { Brand } from "../../components/Brand";
import { Icon, type IconName } from "../../components/Icon";
import {
  HistoryView,
  PomodoroView,
  SettingsView,
  StatisticsView,
  StopwatchView,
  TimerView,
} from "../../views/ReadTrackViews";
import { useTimerStore } from "../../hooks/useTimerStore";
import {
  createCountdownController,
  createPomodoroController,
  createStopwatchController,
} from "../../services/timer-controllers";
import { formatCompactDuration } from "../../services/timer-format";
import { useAuthStore } from "../../hooks/useAuthStore";
import { AccountView } from "../../views/AccountView";
import { readAuthToken } from "../../services/auth-client";
import { syncAndLoadReadingSessions } from "../../services/reading-session-sync";
import type { StoredReadingSession } from "../../services/timer-state";

type Section = "timer" | "pomodoro" | "stopwatch" | "statistics" | "history" | "settings" | "account";

const timerSections: { id: Section; label: string; icon: IconName }[] = [
  { id: "timer", label: "Timer", icon: "timer" },
  { id: "pomodoro", label: "Pomodoro", icon: "tomato" },
  { id: "stopwatch", label: "Stopwatch", icon: "stopwatch" },
];

const librarySections: { id: Section; label: string; icon: IconName }[] = [
  { id: "statistics", label: "Statistics", icon: "chart" },
  { id: "history", label: "History", icon: "history" },
  { id: "settings", label: "Settings", icon: "settings" },
];

export function PopupApp() {
  const [section, setSection] = useState<Section>("timer");
  const timerStore = useTimerStore();
  const auth = useAuthStore();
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

  const accountHistory = cloudHistory && auth.user && cloudHistory.userId === auth.user.id
    ? cloudHistory.sessions
    : [];
  const historyById = new Map(accountHistory.map((session) => [session.id, session]));
  for (const session of timerStore.state.sessions) historyById.set(session.id, session);
  const historySessions = [...historyById.values()].sort((a, b) => b.endedAtMs - a.endedAtMs);
  const countdown = createCountdownController(timerStore);
  const stopwatch = createStopwatchController(timerStore);
  const pomodoro = createPomodoroController(timerStore);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayReadingSeconds = timerStore.state.sessions
    .filter((session) => session.endedAtMs >= todayStart.getTime())
    .reduce((total, session) => total + session.durationSeconds, 0);
  const todayReadingLabel =
    todayReadingSeconds > 0 ? formatCompactDuration(todayReadingSeconds) : "No sessions yet";

  return (
    <main className="min-h-[600px] max-h-[600px] w-[400px] overflow-y-auto px-[18px] pb-[15px] pt-5 [scrollbar-color:rgba(130,143,180,0.35)_transparent] [scrollbar-width:thin] [background:radial-gradient(ellipse_at_0%_48%,rgba(61,87,161,0.07),transparent_38%),linear-gradient(160deg,rgba(15,19,35,0.98),rgba(9,12,23,0.99))]">
      <header className="mb-[19px] flex min-h-10 items-center justify-between">
        <Brand />
        <button
          aria-label={auth.user ? `Account: ${auth.user.name ?? auth.user.email}` : "Sign in or register"}
          aria-current={section === "account" ? "page" : undefined}
          className="grid size-[34px] cursor-pointer place-items-center rounded-[11px] border border-transparent bg-transparent p-0 text-[#8990a7] transition-colors duration-150 hover:border-[rgba(152,129,246,0.2)] hover:bg-[rgba(123,97,226,0.13)] hover:text-[#c8b9ff] aria-[current=page]:border-[rgba(152,129,246,0.2)] aria-[current=page]:bg-[rgba(123,97,226,0.13)] aria-[current=page]:text-[#c8b9ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] [&_svg]:size-[18px]"
          onClick={() => setSection("account")}
          type="button"
        >
          <Icon name="user" />
        </button>
      </header>

      <nav aria-label="Reading tools" className="flex items-center gap-[5px] rounded-[14px] border border-[rgba(130,143,180,0.1)] bg-[rgba(20,25,44,0.78)] p-1 mb-2">
        {timerSections.map((item) => (
          <NavigationButton
            active={section === item.id}
            icon={item.icon}
            key={item.id}
            label={item.label}
            onClick={() => setSection(item.id)}
          />
        ))}
      </nav>

      <nav aria-label="Library and preferences" className="flex items-center gap-[5px] rounded-[14px] border border-[rgba(130,143,180,0.1)] bg-[rgba(15,19,34,0.62)] p-1 mb-5">
        {librarySections.map((item) => (
          <NavigationButton
            active={section === item.id}
            icon={item.icon}
            key={item.id}
            label={item.label}
            onClick={() => setSection(item.id)}
          />
        ))}
      </nav>

      <section className="min-h-[443px]">
        {section === "timer" && <TimerView timer={countdown} todayReadingLabel={todayReadingLabel} />}
        {section === "pomodoro" && <PomodoroView pomodoro={pomodoro} />}
        {section === "stopwatch" && <StopwatchView stopwatch={stopwatch} />}
        {section === "statistics" && (
          <StatisticsView
            localSessions={timerStore.state.sessions}
            refreshKey={cloudHistory?.sessions.length ?? 0}
            userId={auth.user?.id ?? null}
          />
        )}
        {section === "history" && <HistoryView sessions={historySessions} />}
        {section === "settings" && <SettingsView pomodoro={pomodoro} userId={auth.user?.id ?? null} />}
        {section === "account" && <AccountView auth={auth} />}
      </section>

      <footer className="flex justify-between px-0.5 pt-3 text-[9px] text-[#646d87]">
        <span>Read more. Worry less.</span>
        <span className="text-[#525b75] [font-variant-numeric:tabular-nums]">0.1.0</span>
      </footer>
    </main>
  );
}

function NavigationButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: IconName;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-current={active ? "page" : undefined}
      className={`flex h-9 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] border border-transparent px-[7px] text-[11px] font-medium text-[#929ab4] transition-colors duration-150 hover:bg-[rgba(255,255,255,0.035)] hover:text-[#d7d8e6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] [&_svg]:size-[15px] [&_svg]:shrink-0 ${active ? "!border-[rgba(154,130,255,0.2)] !bg-[linear-gradient(120deg,rgba(117,89,231,0.24),rgba(77,103,193,0.12))] !text-[#d8ceff] shadow-[0_3px_12px_rgba(4,5,12,0.18)]" : ""}`}
      onClick={onClick}
      type="button"
    >
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}
