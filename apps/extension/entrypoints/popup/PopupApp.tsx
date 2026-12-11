import { useState } from "react";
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
import { ui } from "../../components/ui";

type Section = "timer" | "pomodoro" | "stopwatch" | "statistics" | "history" | "settings";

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
    <main className={ui.shell}>
      <header className={ui.header}>
        <Brand />
        <button
          aria-label="Open settings"
          aria-current={section === "settings" ? "page" : undefined}
          className={ui.iconButton}
          onClick={() => setSection("settings")}
          type="button"
        >
          <Icon name="settings" />
        </button>
      </header>

      <nav aria-label="Reading tools" className={`${ui.nav} ${ui.navPrimary}`}>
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

      <nav aria-label="Library and preferences" className={`${ui.nav} ${ui.navSecondary}`}>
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

      <section className={ui.viewContainer}>
        {section === "timer" && <TimerView timer={countdown} todayReadingLabel={todayReadingLabel} />}
        {section === "pomodoro" && <PomodoroView pomodoro={pomodoro} />}
        {section === "stopwatch" && <StopwatchView stopwatch={stopwatch} />}
        {section === "statistics" && <StatisticsView />}
        {section === "history" && <HistoryView sessions={timerStore.state.sessions} />}
        {section === "settings" && <SettingsView pomodoro={pomodoro} />}
      </section>

      <footer className={ui.footer}>
        <span>Read more. Worry less.</span>
        <span className={ui.version}>0.1.0</span>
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
      className={`${ui.navButton} ${active ? ui.navButtonActive : ""}`}
      onClick={onClick}
      type="button"
    >
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}
