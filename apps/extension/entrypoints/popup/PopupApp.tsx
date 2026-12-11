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
import { useCountdownTimer } from "../../hooks/useCountdownTimer";
import { useStopwatch } from "../../hooks/useStopwatch";
import { usePomodoro } from "../../hooks/usePomodoro";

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
  const countdown = useCountdownTimer();
  const stopwatch = useStopwatch();
  const pomodoro = usePomodoro();

  return (
    <main className="app-shell">
      <header className="app-header">
        <Brand />
        <button
          aria-label="Open settings"
          aria-current={section === "settings" ? "page" : undefined}
          className="icon-button"
          onClick={() => setSection("settings")}
          type="button"
        >
          <Icon name="settings" />
        </button>
      </header>

      <nav aria-label="Reading tools" className="navigation tool-navigation">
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

      <nav aria-label="Library and preferences" className="navigation section-navigation">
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

      <section className="view-container">
        {section === "timer" && <TimerView timer={countdown} />}
        {section === "pomodoro" && <PomodoroView pomodoro={pomodoro} />}
        {section === "stopwatch" && <StopwatchView stopwatch={stopwatch} />}
        {section === "statistics" && <StatisticsView />}
        {section === "history" && <HistoryView />}
        {section === "settings" && <SettingsView />}
      </section>

      <footer className="app-footer">
        <span>Read more. Worry less.</span>
        <span className="version-label">0.1.0</span>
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
      className={`navigation-button${active ? " is-active" : ""}`}
      onClick={onClick}
      type="button"
    >
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}
