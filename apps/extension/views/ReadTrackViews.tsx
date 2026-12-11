import { useEffect, useState, type ReactNode } from "react";
import type { AnalyticsRange } from "@readtrack/shared";
import { Icon, type IconName } from "../components/Icon";
import { getReadingAnalytics, type ReadingAnalytics } from "../services/analytics-client";
import type {
  CountdownController,
  PomodoroController,
  StopwatchController,
} from "../services/timer-controllers";
import type { StoredReadingSession } from "../services/timer-state";
import { formatClock, formatCompactDuration } from "../services/timer-format";

const DURATION_PRESETS = [10, 15, 20, 25, 30, 45, 60, 90, 120];

type Accent = "violet" | "rose" | "blue";

const ACCENT_CLASSES: Record<Accent, string> = {
  violet: "bg-[rgba(130,105,239,0.12)] text-[#a995ff]",
  rose: "bg-[rgba(251,102,123,0.12)] text-[#ff8f96]",
  blue: "bg-[rgba(84,171,222,0.12)] text-[#8fd0f0]",
};

export function TimerCard({
  onRemove,
  timer,
}: {
  onRemove: () => void;
  timer: CountdownController;
}) {
  const totalSeconds = Math.max(1, timer.durationMinutes * 60);
  const progress = Math.max(0, Math.min(1, 1 - timer.remainingSeconds / totalSeconds));
  const isActive = timer.status === "running" || timer.status === "paused";
  const statusLabel = {
    idle: "Ready to read",
    running: "Reading",
    paused: "Paused",
    finished: "Session complete",
    stopped: "Session ended",
  }[timer.status];

  return (
    <ToolCard
      accent="violet"
      icon="timer"
      onRemove={onRemove}
      progress={progress}
      status={statusLabel}
      time={formatClock(timer.remainingSeconds)}
      title="Reading timer"
    >
      <CardButton
        disabled={!timer.ready}
        onClick={timer.status === "running" ? timer.pause : timer.start}
        variant="primary"
      >
        {timer.status === "running"
          ? "Pause"
          : timer.status === "paused"
            ? "Resume"
            : timer.status === "finished"
              ? "Start again"
              : "Start"}
      </CardButton>
      <CardButton
        disabled={!timer.ready || timer.status === "idle"}
        onClick={isActive ? timer.stop : timer.reset}
      >
        {isActive ? "End" : "Reset"}
      </CardButton>
      <select
        aria-label="Reading session length"
        className="ml-auto h-7 rounded-lg border border-[rgba(144,130,221,0.22)] bg-[#191d32] px-1.5 text-[10px] text-[#d8d5f1] disabled:opacity-50"
        disabled={!timer.ready || isActive}
        onChange={(event) => timer.setDurationMinutes(Number(event.target.value))}
        value={timer.durationMinutes}
      >
        {DURATION_PRESETS.map((minutes) => (
          <option key={minutes} value={minutes}>{minutes} min</option>
        ))}
      </select>
    </ToolCard>
  );
}

export function PomodoroCard({
  onRemove,
  pomodoro,
}: {
  onRemove: () => void;
  pomodoro: PomodoroController;
}) {
  const phaseMinutes =
    pomodoro.phase === "focus"
      ? pomodoro.focusMinutes
      : pomodoro.phase === "shortBreak"
        ? pomodoro.shortBreakMinutes
        : pomodoro.longBreakMinutes;
  const progress = Math.max(0, Math.min(1, 1 - pomodoro.remainingSeconds / Math.max(1, phaseMinutes * 60)));
  const phaseLabel = {
    focus: "Focus",
    shortBreak: "Short break",
    longBreak: "Long break",
  }[pomodoro.phase];
  const isActive = pomodoro.status === "running" || pomodoro.status === "paused";

  return (
    <ToolCard
      accent="rose"
      icon="tomato"
      onRemove={onRemove}
      progress={progress}
      status={`${phaseLabel} · ${pomodoro.completedFocusSessions} focus done`}
      time={formatClock(pomodoro.remainingSeconds)}
      title="Pomodoro"
    >
      <CardButton
        disabled={!pomodoro.ready}
        onClick={pomodoro.status === "running" ? pomodoro.pause : pomodoro.start}
        variant="primary"
      >
        {pomodoro.status === "running" ? "Pause" : pomodoro.status === "paused" ? "Resume" : "Start"}
      </CardButton>
      <CardButton disabled={!pomodoro.ready || !isActive} onClick={pomodoro.stop}>
        End
      </CardButton>
      <span className="ml-auto text-[9px] text-[#7f88a2]">{pomodoro.focusMinutes}/{pomodoro.shortBreakMinutes}/{pomodoro.longBreakMinutes} min</span>
    </ToolCard>
  );
}

export function StopwatchCard({
  onRemove,
  stopwatch,
}: {
  onRemove: () => void;
  stopwatch: StopwatchController;
}) {
  const elapsedSeconds = Math.floor(stopwatch.elapsedMs / 1_000);
  const isActive = stopwatch.status === "running" || stopwatch.status === "paused";
  const statusLabel = {
    idle: "Ready",
    running: "Running",
    paused: "Paused",
    stopped: "Stopped",
  }[stopwatch.status];

  return (
    <ToolCard
      accent="blue"
      icon="stopwatch"
      onRemove={onRemove}
      status={`${statusLabel} · ${stopwatch.laps.length} ${stopwatch.laps.length === 1 ? "lap" : "laps"}`}
      time={formatClock(elapsedSeconds, true)}
      title="Stopwatch"
    >
      <CardButton
        disabled={!stopwatch.ready}
        onClick={stopwatch.status === "running" ? stopwatch.pause : stopwatch.start}
        variant="primary"
      >
        {stopwatch.status === "running"
          ? "Pause"
          : stopwatch.status === "paused"
            ? "Resume"
            : stopwatch.status === "stopped"
              ? "Start new"
              : "Start"}
      </CardButton>
      {isActive && (
        <CardButton disabled={!stopwatch.ready} onClick={stopwatch.addLap}>
          Lap
        </CardButton>
      )}
      <CardButton
        disabled={!stopwatch.ready || (!isActive && stopwatch.status !== "stopped")}
        onClick={isActive ? stopwatch.stop : stopwatch.reset}
        variant={isActive ? "danger" : "ghost"}
      >
        {isActive ? "Stop" : "Reset"}
      </CardButton>
    </ToolCard>
  );
}

function ToolCard({
  accent,
  children,
  icon,
  onRemove,
  progress,
  status,
  time,
  title,
}: {
  accent: Accent;
  children: ReactNode;
  icon: IconName;
  onRemove: () => void;
  progress?: number;
  status: string;
  time: string;
  title: string;
}) {
  return (
    <section className="rounded-[16px] border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.9),rgba(20,24,41,0.92))] px-3 py-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.12)]">
      <div className="flex items-center gap-2">
        <span className={`grid size-8 shrink-0 place-items-center rounded-[10px] ${ACCENT_CLASSES[accent]} [&_svg]:size-[17px]`}>
          <Icon name={icon} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[10px] font-medium text-[#dce0ef]">{title}</span>
          <span className="block truncate text-[9px] text-[#8992ac]">{status}</span>
        </span>
        <strong className="shrink-0 text-[19px] font-semibold tracking-[-0.04em] text-[#f4f3ff] [font-variant-numeric:tabular-nums]">
          {time}
        </strong>
        <button
          aria-label={`Remove ${title}`}
          className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg border border-transparent text-[#7d86a0] transition-colors duration-150 hover:bg-[rgba(220,118,149,0.12)] hover:text-[#e5a2b3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] [&_svg]:size-[14px]"
          onClick={onRemove}
          type="button"
        >
          <Icon name="close" />
        </button>
      </div>
      {progress !== undefined && (
        <span className="mt-2 block h-[3px] overflow-hidden rounded-full bg-[rgba(255,255,255,0.06)]">
          <span
            className="block h-full rounded-full bg-[linear-gradient(90deg,#7b65f0,#566fe7)] transition-[width] duration-300"
            style={{ width: `${progress * 100}%` }}
          />
        </span>
      )}
      <div className="mt-2 flex items-center gap-1.5">{children}</div>
    </section>
  );
}

function CardButton({
  children,
  disabled,
  onClick,
  variant = "ghost",
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
  variant?: "primary" | "ghost" | "danger";
}) {
  const variantClass =
    variant === "primary"
      ? "border-[rgba(188,172,255,0.17)] bg-[linear-gradient(105deg,#684ce3,#566fe7)] text-[#f5f2ff] shadow-[0_6px_14px_rgba(95,76,221,0.2)]"
      : variant === "danger"
        ? "border-[rgba(220,118,149,0.16)] bg-[rgba(108,46,68,0.16)] text-[#e5a2b3] hover:bg-[rgba(140,56,83,0.25)]"
        : "border-[rgba(137,149,183,0.16)] bg-[rgba(44,51,76,0.8)] text-[#c5cbe0] hover:bg-[rgba(58,66,95,0.85)]";

  return (
    <button
      className={`h-7 cursor-pointer rounded-lg border px-2.5 text-[10px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] ${variantClass}`}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

export function StatisticsView({
  userId,
  localSessions,
  refreshKey,
}: {
  userId: string | null;
  localSessions: StoredReadingSession[];
  refreshKey: number;
}) {
  const [range, setRange] = useState<AnalyticsRange>("7d");
  const [remoteResult, setRemoteResult] = useState<{ userId: string; range: AnalyticsRange; data: ReadingAnalytics } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [charts, setCharts] = useState<typeof import("recharts") | null>(null);

  useEffect(() => {
    let active = true;
    void import("recharts").then((module) => {
      if (active) setCharts(module);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!userId) {
      setRemoteResult(null);
      setError(null);
      return () => { active = false; };
    }

    setError(null);
    void getReadingAnalytics(range).then((data) => {
      if (active) setRemoteResult({ userId, range, data });
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Could not load reading statistics.");
    });
    return () => { active = false; };
  }, [range, refreshKey, userId]);

  const analytics = remoteResult?.userId === userId && remoteResult.range === range
    ? remoteResult.data
    : getLocalAnalytics(range, localSessions);
  const chartDays = analytics.days.map((day) => ({
    ...day,
    readingMinutes: Math.round(day.readingSeconds / 60),
  }));

  if (!userId) {
    return (
      <>
        <ViewHeading eyebrow="YOUR READING RHYTHM" title="Statistics" />
        <section className="rounded-[17px] border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] p-[15px] text-center shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
          <p className="m-0 text-[10px] leading-relaxed text-[#828ba6]">Sign in to view your reading statistics.</p>
        </section>
      </>
    );
  }

  return (
    <>
      <ViewHeading eyebrow="YOUR READING RHYTHM" title="Statistics" />
      <div className="mb-3 flex justify-center gap-[7px]" aria-label="Statistics range">
        {(["7d", "30d", "90d"] as const).map((item) => (
          <button
            aria-pressed={range === item}
            className={`rounded-full border px-[13px] py-1.5 text-[10px] transition-colors ${range === item ? "border-[rgba(153,130,255,0.4)] bg-[rgba(112,83,223,0.19)] text-[#ded6ff]" : "border-[rgba(130,144,181,0.15)] bg-[rgba(12,16,29,0.42)] text-[#aeb5cc] hover:text-white"}`}
            key={item}
            onClick={() => setRange(item)}
            type="button"
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="mb-[11px] grid grid-cols-2 gap-[9px]">
        <MetricCard icon="timer" label="Reading time" value={formatCompactDuration(analytics.totalReadingSeconds)} />
        <MetricCard icon="book" label="Sessions" value={String(analytics.totalSessions)} />
        <MetricCard icon="target" label="Current streak" value={`${analytics.currentStreakDays} ${analytics.currentStreakDays === 1 ? "day" : "days"}`} />
        <MetricCard icon="chart" label="Daily goal" value={`${formatCompactDuration(analytics.dailyGoalMinutes * 60)} / day`} />
      </div>
      <section className="border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] shadow-[0_12px_30px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.025)] rounded-[17px] p-[15px] pb-3">
        <div className="flex min-h-[21px] items-center justify-between [&_h3]:m-0 [&_h3]:text-xs [&_h3]:font-medium [&_h3]:text-[#e8eaf5]"><h3>Reading activity</h3><span className="text-[9px] text-[#78819d]">{userId ? "Your account" : "This device"}</span></div>
        <div className="mt-[10px] h-[115px] w-full" aria-label={`Reading activity for the last ${range.slice(0, -1)} days`}>
          {charts && (
            <charts.ResponsiveContainer height="100%" width="100%">
              <charts.BarChart data={chartDays} margin={{ top: 4, right: 2, bottom: 0, left: 0 }}>
                <charts.CartesianGrid vertical={false} stroke="rgba(129,143,179,0.12)" />
                <charts.XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#7f88a1", fontSize: 8 }} interval="preserveStartEnd" minTickGap={12} />
                <charts.YAxis hide domain={[0, (maximum: number) => Math.max(maximum, analytics.dailyGoalMinutes)]} />
                <charts.Tooltip
                  cursor={{ fill: "rgba(124,98,230,0.08)" }}
                  contentStyle={{ background: "#171c2d", border: "1px solid rgba(136,147,183,0.2)", borderRadius: 10, color: "#e8eaf5", fontSize: 10 }}
                  formatter={(value) => [`${Number(value)} min`, "Reading"]}
                  labelStyle={{ color: "#aeb5cc" }}
                />
                <charts.ReferenceLine y={analytics.dailyGoalMinutes} stroke="rgba(95,212,159,0.65)" strokeDasharray="4 4" />
                <charts.Bar dataKey="readingMinutes" fill="#795df1" radius={[4, 4, 1, 1]} maxBarSize={18} />
              </charts.BarChart>
            </charts.ResponsiveContainer>
          )}
        </div>
        {error && userId && <p aria-live="polite" className="mb-0 mt-1 text-center text-[9px] text-amber-300">Showing this device’s data. {error}</p>}
      </section>
    </>
  );
}

function getLocalAnalytics(range: AnalyticsRange, sessions: StoredReadingSession[]): ReadingAnalytics {
  const dayCount = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const today = localDateKey(new Date());
  const firstDay = shiftLocalDate(today, -(dayCount - 1));
  const byDate = new Map<string, { readingSeconds: number; sessionCount: number }>();
  for (const session of sessions) {
    const date = localDateKey(new Date(session.endedAtMs));
    const current = byDate.get(date) ?? { readingSeconds: 0, sessionCount: 0 };
    current.readingSeconds += session.durationSeconds;
    current.sessionCount += 1;
    byDate.set(date, current);
  }

  const days = Array.from({ length: dayCount }, (_, index) => {
    const date = shiftLocalDate(firstDay, index);
    const [year, month, day] = date.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day, 12);
    const aggregate = byDate.get(date);
    return {
      date,
      label: new Intl.DateTimeFormat(undefined, dayCount === 7 ? { weekday: "short" } : { month: "short", day: "numeric" }).format(dateObj),
      readingSeconds: aggregate?.readingSeconds ?? 0,
      sessionCount: aggregate?.sessionCount ?? 0,
    };
  });

  let streakCursor = byDate.has(today) ? today : shiftLocalDate(today, -1);
  let currentStreakDays = 0;
  while (byDate.has(streakCursor) && currentStreakDays < 366) {
    currentStreakDays += 1;
    streakCursor = shiftLocalDate(streakCursor, -1);
  }

  return {
    range,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    totalReadingSeconds: days.reduce((total, day) => total + day.readingSeconds, 0),
    totalSessions: days.reduce((total, day) => total + day.sessionCount, 0),
    currentStreakDays,
    dailyGoalMinutes: 180,
    days,
  };
}

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function shiftLocalDate(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(year, month - 1, day + days, 12);
  return localDateKey(shifted);
}

function ViewHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-[15px] ml-0.5 mt-0">
      <span className="text-[9px] font-semibold tracking-[0.13em] text-[#777f9a]">{eyebrow}</span>
      <h2 className="mt-[3px] text-[19px] font-semibold tracking-[-0.035em] text-[#f4f3ff]">{title}</h2>
    </div>
  );
}

function MetricCard({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <section className="grid min-h-[81px] grid-cols-[26px_1fr] content-center items-center gap-x-[7px] rounded-[15px] border border-[rgba(136,147,183,0.13)] p-[11px] shadow-[0_12px_30px_rgba(0,0,0,0.12)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] [&>span:nth-child(2)]:text-[9px] [&>span:nth-child(2)]:leading-[1.3] [&>span:nth-child(2)]:text-[#9da5bd] [&>strong]:col-start-2 [&>strong]:mt-[5px] [&>strong]:text-[15px] [&>strong]:font-semibold [&>strong]:text-[#ececff]">
      <span className="grid size-[25px] place-items-center rounded-lg bg-[rgba(130,105,239,0.12)] text-[#a995ff] [&_svg]:size-[14px]"><Icon name={icon} /></span>
      <span>{label}</span>
      <strong>{value}</strong>
    </section>
  );
}
