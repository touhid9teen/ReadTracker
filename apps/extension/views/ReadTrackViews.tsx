import { useEffect, useState, type CSSProperties } from "react";
import { Icon, type IconName } from "../components/Icon";
import type { CountdownController } from "../hooks/useCountdownTimer";
import type { PomodoroController } from "../hooks/usePomodoro";
import type { StopwatchController } from "../hooks/useStopwatch";
import { formatClock } from "../services/timer-format";

const DURATION_PRESETS = [10, 15, 20, 25, 30, 45, 60, 90, 120];

export function TimerView({ timer }: { timer: CountdownController }) {
  const totalSeconds = timer.durationMinutes * 60;
  const progress = totalSeconds === 0 ? 0 : 1 - timer.remainingSeconds / totalSeconds;
  const orbitStyle = { "--timer-progress": `${Math.max(0, progress) * 100}%` } as CSSProperties;
  const statusLabel = {
    idle: "Ready to begin",
    running: "Reading in progress",
    paused: "Session paused",
    finished: "Session complete",
    stopped: "Session ended",
  }[timer.status];

  return (
    <>
      <ViewHeading eyebrow="FOCUS MODE" title="Reading timer" />
      <section aria-label="Reading timer" className="timer-card">
        <div className="timer-orbit" style={orbitStyle}>
          <div className="timer-orbit-inner">
            <span className="timer-book"><Icon name="book" /></span>
            <strong>{formatClock(timer.remainingSeconds)}</strong>
            <span className="timer-caption">{statusLabel}</span>
          </div>
        </div>
        <label className="duration-picker">
          <span>Session length</span>
          <select
            aria-label="Reading session length"
            disabled={timer.status === "running" || timer.status === "paused"}
            onChange={(event) => timer.setDurationMinutes(Number(event.target.value))}
            value={timer.durationMinutes}
          >
            {DURATION_PRESETS.map((minutes) => (
              <option key={minutes} value={minutes}>{minutes} minutes</option>
            ))}
          </select>
        </label>
        <div className="timer-controls">
          <button
            className="primary-button"
            onClick={timer.status === "running" ? timer.pause : timer.start}
            type="button"
          >
            {timer.status === "running"
              ? "Pause"
              : timer.status === "paused"
                ? "Resume"
                : timer.status === "finished"
                  ? "Start again"
                  : "Start reading"}
          </button>
          <button
            className="secondary-button"
            disabled={timer.status === "idle"}
            onClick={timer.status === "running" ? timer.stop : timer.reset}
            type="button"
          >
            {timer.status === "running" ? "End" : "Reset"}
          </button>
        </div>
        <p className="muted-note">Keep the popup open while reading for now.</p>
      </section>
      <SummaryCard
        accent="amber"
        icon="sparkle"
        label="Today's reading"
        value="No sessions yet"
      />
    </>
  );
}

export function PomodoroView({ pomodoro }: { pomodoro: PomodoroController }) {
  const phaseLabel = {
    focus: "Focus session",
    shortBreak: "Short break",
    longBreak: "Long break",
  }[pomodoro.phase];
  const completedInCycle =
    pomodoro.phase === "longBreak" ? 4 : pomodoro.completedFocusSessions % 4;
  return (
    <>
      <ViewHeading eyebrow="FOCUS IN SPRINTS" title="Pomodoro" />
      <section className={`focus-card pomodoro-card ${pomodoro.phase}`}>
        <div className="tomato-art"><Icon name="tomato" /></div>
        <span className="phase-badge">{phaseLabel}</span>
        <strong className="focus-time">{formatClock(pomodoro.remainingSeconds)}</strong>
        <div aria-label={`Focus sessions completed: ${completedInCycle} of 4`} className="focus-cycle">
          {[0, 1, 2, 3].map((index) => (
            <span className={index < completedInCycle ? "complete" : ""} key={index} />
          ))}
          <span className="focus-cycle-label">{completedInCycle} of 4 focus sessions</span>
        </div>
        <div className="duration-settings">
          <DurationInput
            disabled={pomodoro.status !== "idle"}
            label="Focus"
            max={120}
            onChange={pomodoro.setFocusMinutes}
            value={pomodoro.focusMinutes}
          />
          <DurationInput
            disabled={pomodoro.status !== "idle"}
            label="Short break"
            max={120}
            onChange={pomodoro.setShortBreakMinutes}
            value={pomodoro.shortBreakMinutes}
          />
          <DurationInput
            disabled={pomodoro.status !== "idle"}
            label="Long break"
            max={120}
            onChange={pomodoro.setLongBreakMinutes}
            value={pomodoro.longBreakMinutes}
          />
        </div>
        <div className="timer-controls pomodoro-controls">
          <button
            className="primary-button"
            onClick={pomodoro.status === "running" ? pomodoro.pause : pomodoro.start}
            type="button"
          >
            {pomodoro.status === "running"
              ? "Pause"
              : pomodoro.status === "paused"
                ? "Resume"
                : "Start focus"}
          </button>
          <button
            className="secondary-button"
            disabled={pomodoro.status === "idle"}
            onClick={pomodoro.stop}
            type="button"
          >
            End
          </button>
        </div>
        <p className="muted-note">
          {pomodoro.status === "running"
            ? "The next focus or break session starts automatically."
            : "Keep the popup open while a Pomodoro is running."}
        </p>
      </section>
      <TipCard>Take a breath, find a comfortable spot, and enjoy your next chapter.</TipCard>
    </>
  );
}

export function StopwatchView({ stopwatch }: { stopwatch: StopwatchController }) {
  const elapsedSeconds = Math.floor(stopwatch.elapsedMs / 1_000);
  const statusLabel = {
    idle: "Ready to begin",
    running: "Stopwatch running",
    paused: "Stopwatch paused",
    stopped: "Stopped",
  }[stopwatch.status];

  return (
    <>
      <ViewHeading eyebrow="OPEN-ENDED SESSION" title="Stopwatch" />
      <section className="stopwatch-card">
        <div className="stopwatch-face">
          <span className="stopwatch-icon"><Icon name="stopwatch" /></span>
          <strong>{formatClock(elapsedSeconds, true)}</strong>
          <span className="timer-caption">{statusLabel.toUpperCase()}</span>
        </div>
        <div className="button-row">
          <button
            className="primary-button"
            onClick={stopwatch.status === "running" ? stopwatch.pause : stopwatch.start}
            type="button"
          >
            {stopwatch.status === "running"
              ? "Pause"
              : stopwatch.status === "paused"
                ? "Resume"
                : stopwatch.status === "stopped"
                  ? "Continue"
                  : "Start"}
          </button>
          {(stopwatch.status === "running" || stopwatch.status === "paused") && (
            <button className="secondary-button" onClick={stopwatch.addLap} type="button">Lap</button>
          )}
          {stopwatch.status === "running" && (
            <button className="stop-button" onClick={stopwatch.stop} type="button">Stop</button>
          )}
          {stopwatch.status === "paused" && (
            <button className="stop-button" onClick={stopwatch.stop} type="button">Stop</button>
          )}
          {stopwatch.status === "stopped" && (
            <button className="secondary-button" onClick={stopwatch.reset} type="button">Reset</button>
          )}
        </div>
        <p className="muted-note">Stopwatch state resets when the popup closes for now.</p>
      </section>
      <section className="content-card lap-placeholder">
        <div className="card-title-row">
          <h3>Lap times</h3>
          <span className="quiet-count">{stopwatch.laps.length} {stopwatch.laps.length === 1 ? "lap" : "laps"}</span>
        </div>
        {stopwatch.laps.length === 0 ? (
          <p>Your laps will appear here.</p>
        ) : (
          <ol className="lap-list">
            {stopwatch.laps.map((lap, index) => (
              <li key={`${lap.totalMs}-${index}`}>
                <span>Lap {index + 1}</span>
                <span>{formatClock(Math.floor(lap.lapMs / 1_000), true)}</span>
                <span className="lap-total">{formatClock(Math.floor(lap.totalMs / 1_000), true)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

export function StatisticsView() {
  return (
    <>
      <ViewHeading eyebrow="YOUR READING RHYTHM" title="Statistics" />
      <div className="range-row" aria-label="Statistics range">
        <span className="range-chip selected">7 days</span>
        <span className="range-chip">30 days</span>
        <span className="range-chip">90 days</span>
      </div>
      <div className="stats-grid">
        <MetricCard icon="timer" label="Reading time" value="—" />
        <MetricCard icon="book" label="Sessions" value="0" />
        <MetricCard icon="target" label="Current streak" value="—" />
        <MetricCard icon="chart" label="Daily goal" value="Not set" />
      </div>
      <section className="content-card chart-placeholder">
        <div className="card-title-row"><h3>Reading activity</h3><span className="quiet-count">This week</span></div>
        <div className="empty-chart" aria-hidden="true">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <div className="chart-day" key={`${day}-${index}`}>
              <span className="chart-track" />
              <span>{day}</span>
            </div>
          ))}
        </div>
        <p>Complete a reading session to see your activity here.</p>
      </section>
    </>
  );
}

export function HistoryView() {
  return (
    <>
      <ViewHeading eyebrow="YOUR READING LOG" title="History" />
      <section className="content-card history-card">
        <div className="card-title-row"><h3>Recent sessions</h3><span className="quiet-count">0 entries</span></div>
        <div className="empty-state">
          <span className="empty-icon"><Icon name="history" /></span>
          <h3>No reading sessions yet</h3>
          <p>Your completed timer, Pomodoro, and stopwatch sessions will show up here.</p>
        </div>
      </section>
    </>
  );
}

export function SettingsView() {
  return (
    <>
      <ViewHeading eyebrow="MAKE IT YOURS" title="Settings" />
      <section className="settings-card">
        <SettingRow icon="target" label="Daily reading goal" value="Not set" />
        <SettingRow icon="tomato" label="Focus duration" value="25 min" />
        <SettingRow icon="timer" label="Short break" value="5 min" />
        <SettingRow icon="timer" label="Long break" value="15 min" />
        <SettingRow icon="bell" label="Notifications" value="Not configured" />
        <SettingRow icon="cloud" label="Cloud sync" value="Sign-in required" />
      </section>
      <p className="settings-note">Preferences will be editable in a later update.</p>
    </>
  );
}

function ViewHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="view-heading">
      <span>{eyebrow}</span>
      <h2>{title}</h2>
    </div>
  );
}

function SummaryCard({
  accent,
  icon,
  label,
  value,
}: {
  accent: "amber";
  icon: IconName;
  label: string;
  value: string;
}) {
  return (
    <section className="summary-card">
      <span className={`summary-icon ${accent}`}><Icon name={icon} /></span>
      <span className="summary-copy"><span>{label}</span><strong>{value}</strong></span>
      <span aria-hidden="true" className="summary-bars"><i /><i /><i /><i /></span>
    </section>
  );
}

function TipCard({ children }: { children: string }) {
  return (
    <aside className="tip-card">
      <span className="tip-icon"><Icon name="sparkle" /></span>
      <p>{children}</p>
    </aside>
  );
}

function MetricCard({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <section className="metric-card">
      <span className="metric-icon"><Icon name={icon} /></span>
      <span>{label}</span>
      <strong>{value}</strong>
    </section>
  );
}

function SettingRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="setting-row">
      <span className="setting-icon"><Icon name={icon} /></span>
      <span className="setting-label">{label}</span>
      <span className="setting-value">{value}</span>
    </div>
  );
}

function DurationInput({
  disabled,
  label,
  max,
  onChange,
  value,
}: {
  disabled: boolean;
  label: string;
  max: number;
  onChange: (minutes: number) => void;
  value: number;
}) {
  const [draft, setDraft] = useState(String(value));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(String(value));
  }, [editing, value]);

  function commitDraft() {
    const nextValue = Number(draft);
    if (Number.isInteger(nextValue) && nextValue >= 1 && nextValue <= max) {
      onChange(nextValue);
    } else {
      setDraft(String(value));
    }
    setEditing(false);
  }

  return (
    <label className="duration-field">
      <span>{label}</span>
      <div className="duration-input-wrap">
        <input
          disabled={disabled}
          max={max}
          min={1}
          onBlur={commitDraft}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={() => setEditing(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          type="number"
          value={draft}
        />
        <span>m</span>
      </div>
    </label>
  );
}
