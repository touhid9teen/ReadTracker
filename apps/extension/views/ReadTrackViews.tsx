import { useEffect, useState, type CSSProperties } from "react";
import { Icon, type IconName } from "../components/Icon";
import type {
  CountdownController,
  PomodoroController,
  StopwatchController,
} from "../services/timer-controllers";
import type { StoredReadingSession } from "../services/timer-state";
import { formatClock, formatCompactDuration } from "../services/timer-format";
import { ui } from "../components/ui";

const DURATION_PRESETS = [10, 15, 20, 25, 30, 45, 60, 90, 120];

export function TimerView({
  timer,
  todayReadingLabel,
}: {
  timer: CountdownController;
  todayReadingLabel: string;
}) {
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
      <section aria-label="Reading timer" className={`${ui.card} ${ui.timerCard}`}>
        <div className={ui.orbit} style={orbitStyle}>
          <div className={ui.orbitInner}>
            <span className={ui.bookIcon}><Icon name="book" /></span>
            <strong className={ui.timerDigits}>{formatClock(timer.remainingSeconds)}</strong>
            <span className={ui.caption}>{statusLabel}</span>
          </div>
        </div>
        <label className={ui.durationPicker}>
          <span>Session length</span>
          <select
            aria-label="Reading session length"
            className={ui.select}
            disabled={!timer.ready || timer.status === "running" || timer.status === "paused"}
            onChange={(event) => timer.setDurationMinutes(Number(event.target.value))}
            value={timer.durationMinutes}
          >
            {DURATION_PRESETS.map((minutes) => (
              <option key={minutes} value={minutes}>{minutes} minutes</option>
            ))}
          </select>
        </label>
        <div className={ui.controls}>
          <button
            className={`${ui.primaryButton} !w-auto flex-1`}
            disabled={!timer.ready || timer.isBlocked}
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
            className={`${ui.secondaryButton} !w-[78px]`}
            disabled={!timer.ready || timer.status === "idle"}
            onClick={timer.status === "running" ? timer.stop : timer.reset}
            type="button"
          >
            {timer.status === "running" ? "End" : "Reset"}
          </button>
        </div>
        <p className={ui.muted}>
          {timer.isBlocked
            ? "Another timer is active. End it before starting this one."
            : "Your timer keeps running when the popup closes."}
        </p>
      </section>
      <SummaryCard
        icon="sparkle"
        label="Today's reading"
        value={todayReadingLabel}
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
      <section className={`${ui.focusCard} ${ui.pomodoroCard}`}>
        <div className={ui.tomato}><Icon name="tomato" /></div>
        <span className={`${ui.phaseBadge} ${pomodoro.phase === "shortBreak" ? ui.phaseBadgeShort : ""} ${pomodoro.phase === "longBreak" ? ui.phaseBadgeLong : ""}`}>{phaseLabel}</span>
        <strong className={`${ui.focusTime} ${ui.focusTimeCompact}`}>{formatClock(pomodoro.remainingSeconds)}</strong>
        <div aria-label={`Focus sessions completed: ${completedInCycle} of 4`} className={ui.cycle}>
          {[0, 1, 2, 3].map((index) => (
            <span className={`${ui.cycleDot} ${index < completedInCycle ? ui.cycleDotComplete : ""}`} key={index} />
          ))}
          <span className={ui.cycleLabel}>{completedInCycle} of 4 focus sessions</span>
        </div>
        <div className={ui.durationSettings}>
          <DurationInput
            disabled={!pomodoro.ready || pomodoro.status !== "idle"}
            label="Focus"
            max={120}
            onChange={pomodoro.setFocusMinutes}
            value={pomodoro.focusMinutes}
          />
          <DurationInput
            disabled={!pomodoro.ready || pomodoro.status !== "idle"}
            label="Short break"
            max={120}
            onChange={pomodoro.setShortBreakMinutes}
            value={pomodoro.shortBreakMinutes}
          />
          <DurationInput
            disabled={!pomodoro.ready || pomodoro.status !== "idle"}
            label="Long break"
            max={120}
            onChange={pomodoro.setLongBreakMinutes}
            value={pomodoro.longBreakMinutes}
          />
        </div>
        <div className={`${ui.controls} ${ui.pomodoroControls}`}>
          <button
            className={`${ui.primaryButton} !w-auto flex-1`}
            disabled={!pomodoro.ready || pomodoro.isBlocked}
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
            className={`${ui.secondaryButton} !w-[66px]`}
            disabled={!pomodoro.ready || pomodoro.status === "idle"}
            onClick={pomodoro.stop}
            type="button"
          >
            End
          </button>
        </div>
        <p className={`${ui.muted} ${ui.pomodoroNote}`}>
          {pomodoro.isBlocked
            ? "Another timer is active. End it before starting Pomodoro."
            : pomodoro.status === "running"
              ? "Focus, break transitions, and notifications continue in the background."
              : "Focus and break durations are saved on this device."}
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
      <section className={ui.stopwatchCard}>
        <div className={ui.stopwatchFace}>
          <span className={ui.stopwatchIcon}><Icon name="stopwatch" /></span>
          <strong className={ui.stopwatchDigits}>{formatClock(elapsedSeconds, true)}</strong>
          <span className={`${ui.caption} ${ui.stopwatchCaption}`}>{statusLabel.toUpperCase()}</span>
        </div>
        <div className={ui.buttonRow}>
          <button
            className={`${ui.primaryButton} !w-auto flex-1`}
            disabled={!stopwatch.ready || stopwatch.isBlocked}
            onClick={stopwatch.status === "running" ? stopwatch.pause : stopwatch.start}
            type="button"
          >
            {stopwatch.status === "running"
              ? "Pause"
              : stopwatch.status === "paused"
                ? "Resume"
                : stopwatch.status === "stopped"
                  ? "Start new"
                  : "Start"}
          </button>
          {(stopwatch.status === "running" || stopwatch.status === "paused") && (
            <button className={ui.secondaryButton} onClick={stopwatch.addLap} type="button">Lap</button>
          )}
          {stopwatch.status === "running" && (
            <button className={ui.stopButton} onClick={stopwatch.stop} type="button">Stop</button>
          )}
          {stopwatch.status === "paused" && (
            <button className={ui.stopButton} onClick={stopwatch.stop} type="button">Stop</button>
          )}
          {stopwatch.status === "stopped" && (
            <button className={ui.secondaryButton} onClick={stopwatch.reset} type="button">Reset</button>
          )}
        </div>
        <p className={ui.muted}>
          {stopwatch.isBlocked
            ? "Another timer is active. End it before starting the stopwatch."
            : "Your stopwatch and laps are saved when the popup closes."}
        </p>
      </section>
      <section className={`${ui.card} ${ui.contentCard} ${ui.lapCard}`}>
        <div className={ui.cardTitle}>
          <h3>Lap times</h3>
          <span className={ui.quiet}>{stopwatch.laps.length} {stopwatch.laps.length === 1 ? "lap" : "laps"}</span>
        </div>
        {stopwatch.laps.length === 0 ? (
          <p className={ui.lapEmpty}>Your laps will appear here.</p>
        ) : (
          <ol className={ui.lapList}>
            {stopwatch.laps.map((lap, index) => (
              <li key={`${lap.totalMs}-${index}`}>
                <span>Lap {index + 1}</span>
                <span>{formatClock(Math.floor(lap.lapMs / 1_000), true)}</span>
                <span className="text-right text-[#8992ad]">{formatClock(Math.floor(lap.totalMs / 1_000), true)}</span>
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
      <div className={ui.rangeRow} aria-label="Statistics range">
        <span className={`${ui.rangeChip} ${ui.rangeChipActive}`}>7 days</span>
        <span className={ui.rangeChip}>30 days</span>
        <span className={ui.rangeChip}>90 days</span>
      </div>
      <div className={ui.statsGrid}>
        <MetricCard icon="timer" label="Reading time" value="—" />
        <MetricCard icon="book" label="Sessions" value="0" />
        <MetricCard icon="target" label="Current streak" value="—" />
        <MetricCard icon="chart" label="Daily goal" value="Not set" />
      </div>
      <section className={`${ui.card} ${ui.contentCard} ${ui.chart}`}>
        <div className={ui.cardTitle}><h3>Reading activity</h3><span className={ui.quiet}>This week</span></div>
        <div className={ui.emptyChart} aria-hidden="true">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <div className={ui.chartDay} key={`${day}-${index}`}>
              <span className={ui.chartTrack} />
              <span>{day}</span>
            </div>
          ))}
        </div>
        <p className="m-0 text-center text-[9px] text-[#7f88a1]">Complete a reading session to see your activity here.</p>
      </section>
    </>
  );
}

export function HistoryView({ sessions }: { sessions: StoredReadingSession[] }) {
  return (
    <>
      <ViewHeading eyebrow="YOUR READING LOG" title="History" />
      <section className={`${ui.card} ${ui.contentCard} ${ui.historyCard}`}>
        <div className={ui.cardTitle}>
          <h3>Recent sessions</h3>
          <span className={ui.quiet}>{sessions.length} {sessions.length === 1 ? "entry" : "entries"}</span>
        </div>
        {sessions.length === 0 ? (
          <div className={ui.emptyState}>
            <span className={ui.emptyIcon}><Icon name="history" /></span>
            <h3 className={ui.emptyTitle}>No reading sessions yet</h3>
            <p className={ui.emptyText}>Your completed timer, Pomodoro, and stopwatch sessions will show up here.</p>
          </div>
        ) : (
          <ol className={ui.historyList}>
            {sessions.map((session) => {
              const modeLabel =
                session.mode === "timer"
                  ? "Reading session"
                  : session.mode === "pomodoro"
                    ? "Pomodoro focus"
                    : "Stopwatch session";
              const modeIcon: IconName =
                session.mode === "timer" ? "book" : session.mode === "pomodoro" ? "tomato" : "stopwatch";
              const endedAt = new Date(session.endedAtMs);

              return (
                <li key={session.id}>
                  <span className={ui.historyIcon}><Icon name={modeIcon} /></span>
                  <span className={ui.historyCopy}>
                    <strong>{modeLabel}</strong>
                    <span>{formatCompactDuration(session.durationSeconds)}</span>
                  </span>
                  <time className={ui.historyTime} dateTime={endedAt.toISOString()}>
                    {endedAt.toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </time>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </>
  );
}

export function SettingsView({ pomodoro }: { pomodoro: PomodoroController }) {
  return (
    <>
      <ViewHeading eyebrow="MAKE IT YOURS" title="Settings" />
      <section className={ui.settingsCard}>
        <SettingRow icon="target" label="Daily reading goal" value="Not set" />
        <SettingRow icon="tomato" label="Focus duration" value={`${pomodoro.focusMinutes} min`} />
        <SettingRow icon="timer" label="Short break" value={`${pomodoro.shortBreakMinutes} min`} />
        <SettingRow icon="timer" label="Long break" value={`${pomodoro.longBreakMinutes} min`} />
        <SettingRow icon="bell" label="Notifications" value="Enabled" />
        <SettingRow icon="cloud" label="Cloud sync" value="Sign-in required" />
      </section>
      <p className={ui.settingsNote}>Preferences will be editable in a later update.</p>
    </>
  );
}

function ViewHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className={ui.heading}>
      <span className={ui.eyebrow}>{eyebrow}</span>
      <h2 className={ui.title}>{title}</h2>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: IconName;
  label: string;
  value: string;
}) {
  return (
    <section className={`${ui.card} ${ui.summary}`}>
      <span className={ui.summaryIcon}><Icon name={icon} /></span>
      <span className={ui.summaryCopy}><span>{label}</span><strong>{value}</strong></span>
      <span aria-hidden="true" className={ui.summaryBars}><i /><i /><i /><i /></span>
    </section>
  );
}

function TipCard({ children }: { children: string }) {
  return (
    <aside className={ui.tip}>
      <span className={ui.tipIcon}><Icon name="sparkle" /></span>
      <p className={ui.tipText}>{children}</p>
    </aside>
  );
}

function MetricCard({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <section className={ui.metricCard}>
      <span className={ui.metricIcon}><Icon name={icon} /></span>
      <span>{label}</span>
      <strong>{value}</strong>
    </section>
  );
}

function SettingRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className={ui.settingRow}>
      <span className={ui.settingIcon}><Icon name={icon} /></span>
      <span className={ui.settingLabel}>{label}</span>
      <span className={ui.settingValue}>{value}</span>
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
    <label className={ui.durationField}>
      <span>{label}</span>
      <div className={ui.durationInputWrap}>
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
