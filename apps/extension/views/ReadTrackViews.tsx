import { useEffect, useState, type ReactNode } from "react";
import type { AnalyticsRange } from "@readtrack/shared";
import { Icon, type IconName } from "../components/Icon";
import {
  PomodoroTomatoBackground,
  StopwatchBackground,
  StreakBannerBackground,
  TimerBookBackground,
} from "../components/BackgroundArt";
import { getReadingAnalytics, type ReadingAnalytics } from "../services/analytics-client";
import type {
  CountdownController,
  PomodoroController,
  StopwatchController,
} from "../services/timer-controllers";
import type { StoredReadingSession } from "../services/timer-state";
import { formatClock, formatCompactDuration } from "../services/timer-format";

const DURATION_PRESETS = [10, 15, 20, 25, 30, 45, 60, 90, 120];

export function TimerCard({
  onRemove: _onRemove,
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
    <section className="relative overflow-hidden rounded-[18px] border border-[rgba(148,136,245,0.22)] bg-[#14143e] px-3.5 py-3 shadow-[0_14px_34px_rgba(6,8,24,0.34),inset_0_1px_0_rgba(255,255,255,0.06)]">
      <TimerBookBackground />
      <div className="relative flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[rgba(130,105,239,0.15)] text-[#a995ff] [&_svg]:size-4">
          <Icon name="timer" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11.5px] font-semibold leading-tight text-[#e8eaf5]">Reading Timer</span>
          <span className="block text-[8.5px] leading-tight text-[#8992ac]">Track your reading time</span>
        </span>
        <span className="text-[9px] text-[#9aa3c4]">{statusLabel}</span>
      </div>
      <div className="relative mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[28px] font-bold leading-none tracking-[-0.04em] text-white [font-variant-numeric:tabular-nums]">
            {formatClock(timer.remainingSeconds)}
          </div>
          <span className="mt-1.5 block h-[4px] w-full max-w-[140px] overflow-hidden rounded-full bg-[rgba(255,255,255,0.06)]">
            <span
              className="block h-full rounded-full bg-[linear-gradient(90deg,#7b65f0,#566fe7)] transition-[width] duration-300"
              style={{ width: `${progress * 100}%` }}
            />
          </span>
        </div>
      </div>
      <div className="relative mt-2.5 flex items-center gap-2">
        <button
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-[linear-gradient(105deg,#684ce3,#566fe7)] px-3.5 text-[10.5px] font-semibold text-white shadow-[0_6px_14px_rgba(95,76,221,0.25)] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!timer.ready}
          onClick={timer.status === "running" ? timer.pause : timer.start}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-3 fill-current" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          {timer.status === "running" ? "Pause" : timer.status === "paused" ? "Resume" : timer.status === "finished" ? "Start again" : "Start"}
        </button>
        <button
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(137,149,183,0.2)] bg-[rgba(44,51,76,0.6)] px-3.5 text-[10.5px] font-medium text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!timer.ready || timer.status === "idle"}
          onClick={isActive ? timer.stop : timer.reset}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7M21 3v6h-6" /></svg>
          Reset
        </button>
        <select
          aria-label="Reading session length"
          className="ml-auto h-7 rounded-full border border-[rgba(144,130,221,0.22)] bg-[#191d32] px-2 text-[9.5px] text-[#d8d5f1] disabled:opacity-50"
          disabled={!timer.ready || isActive}
          onChange={(event) => timer.setDurationMinutes(Number(event.target.value))}
          value={timer.durationMinutes}
        >
          {DURATION_PRESETS.map((minutes) => (
            <option key={minutes} value={minutes}>{minutes} min</option>
          ))}
        </select>
      </div>
    </section>
  );
}

export function PomodoroCard({
  onRemove: _onRemove,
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
  const phaseLabel = { focus: "Focus", shortBreak: "Short break", longBreak: "Long break" }[pomodoro.phase];
  const isActive = pomodoro.status === "running" || pomodoro.status === "paused";

  return (
    <section className="relative overflow-hidden rounded-[18px] border border-[rgba(192,110,210,0.2)] bg-[#23144d] px-3.5 py-3 shadow-[0_14px_34px_rgba(6,8,24,0.34),inset_0_1px_0_rgba(255,255,255,0.05)]">
      <PomodoroTomatoBackground />
      <div className="relative flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[rgba(251,102,123,0.12)] text-[#ff8f96] [&_svg]:size-4">
          <Icon name="tomato" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11.5px] font-semibold leading-tight text-[#e8eaf5]">Pomodoro</span>
          <span className="block text-[8.5px] leading-tight text-[#8992ac]">Focus for {pomodoro.focusMinutes} min, take a {pomodoro.shortBreakMinutes} min break</span>
        </span>
        <button
          className="inline-flex h-6 items-center gap-1 rounded-full border border-[rgba(144,130,221,0.22)] bg-[#191d32] px-2 text-[9.5px] text-[#d8d5f1]"
          type="button"
        >
          {formatClock(pomodoro.remainingSeconds === 0 ? phaseMinutes * 60 : pomodoro.remainingSeconds)}
          <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>
      <div className="relative mt-2 text-[26px] font-bold leading-none tracking-[-0.04em] text-white [font-variant-numeric:tabular-nums]">
        {formatClock(pomodoro.remainingSeconds)}
      </div>
      <span className="relative mt-1.5 block h-[4px] w-full max-w-[200px] overflow-hidden rounded-full bg-[rgba(255,255,255,0.06)]">
        <span
          className="block h-full rounded-full bg-[linear-gradient(90deg,#ff6b8a,#7b65f0)] transition-[width] duration-300"
          style={{ width: `${progress * 100}%` }}
        />
      </span>
      <div className="relative mt-2.5 flex items-center gap-2">
        <button
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-[linear-gradient(105deg,#684ce3,#566fe7)] px-3.5 text-[10.5px] font-semibold text-white shadow-[0_6px_14px_rgba(95,76,221,0.25)] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!pomodoro.ready}
          onClick={pomodoro.status === "running" ? pomodoro.pause : pomodoro.start}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-3 fill-current" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          {pomodoro.status === "running" ? "Pause" : pomodoro.status === "paused" ? "Resume" : "Start"}
        </button>
        <select
          aria-label="Pomodoro focus length"
          className="h-7 rounded-full border border-[rgba(144,130,221,0.22)] bg-[#191d32] px-2 text-[9.5px] text-[#d8d5f1] disabled:opacity-50"
          disabled={!pomodoro.ready || isActive}
          onChange={(event) => pomodoro.setFocusMinutes(Number(event.target.value))}
          value={pomodoro.focusMinutes}
        >
          {DURATION_PRESETS.map((minutes) => (
            <option key={minutes} value={minutes}>{minutes} min</option>
          ))}
        </select>
        <span className="ml-auto text-[9px] text-[#9aa3c4]">{phaseLabel} · {pomodoro.completedFocusSessions} done</span>
      </div>
    </section>
  );
}

export function StopwatchCard({
  onRemove: _onRemove,
  stopwatch,
}: {
  onRemove: () => void;
  stopwatch: StopwatchController;
}) {
  const elapsedSeconds = Math.floor(stopwatch.elapsedMs / 1_000);
  const isActive = stopwatch.status === "running" || stopwatch.status === "paused";
  const statusLabel = { idle: "Ready", running: "Running", paused: "Paused", stopped: "Stopped" }[stopwatch.status];

  return (
    <section className="relative overflow-hidden rounded-[18px] border border-[rgba(96,165,250,0.2)] bg-[#0b1b58] px-3.5 py-3 shadow-[0_14px_34px_rgba(6,8,24,0.34),inset_0_1px_0_rgba(255,255,255,0.05)]">
      <StopwatchBackground />
      <div className="relative flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[rgba(84,171,222,0.12)] text-[#8fd0f0] [&_svg]:size-4">
          <Icon name="stopwatch" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11.5px] font-semibold leading-tight text-[#e8eaf5]">Stopwatch</span>
          <span className="block text-[8.5px] leading-tight text-[#8992ac]">Measure your reading time</span>
        </span>
      </div>
      <div className="relative mt-2 text-[26px] font-bold leading-none tracking-[-0.04em] text-white [font-variant-numeric:tabular-nums]">
        {formatClock(elapsedSeconds, true)}
      </div>
      <div className="relative mt-2.5 flex items-center gap-2">
        <button
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-[linear-gradient(105deg,#684ce3,#566fe7)] px-3.5 text-[10.5px] font-semibold text-white shadow-[0_6px_14px_rgba(95,76,221,0.25)] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!stopwatch.ready}
          onClick={stopwatch.status === "running" ? stopwatch.pause : stopwatch.start}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-3 fill-current" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          {stopwatch.status === "running" ? "Pause" : stopwatch.status === "paused" ? "Resume" : stopwatch.status === "stopped" ? "Start new" : "Start"}
        </button>
        {isActive && (
          <button
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(137,149,183,0.2)] bg-[rgba(44,51,76,0.6)] px-3 text-[10.5px] font-medium text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
            disabled={!stopwatch.ready}
            onClick={stopwatch.addLap}
            type="button"
          >
            <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>
            Lap
          </button>
        )}
        <button
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(220,118,149,0.18)] bg-[rgba(108,46,68,0.16)] px-3 text-[10.5px] font-medium text-[#e5a2b3] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!stopwatch.ready || (!isActive && stopwatch.status !== "stopped")}
          onClick={isActive ? stopwatch.stop : stopwatch.reset}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
          {isActive ? "Stop" : "Reset"}
        </button>
        <span className="ml-auto text-[9px] text-[#9aa3c4]">{statusLabel} · {stopwatch.laps.length} laps</span>
      </div>
    </section>
  );
}

export function BannerCard({ streak }: { streak: number }) {
  return (
    <section className="relative overflow-hidden rounded-[18px] border border-[rgba(167,139,250,0.26)] bg-[#311b7a] px-3.5 py-3 shadow-[0_14px_34px_rgba(6,8,24,0.34),inset_0_1px_0_rgba(255,255,255,0.08)]">
      <StreakBannerBackground />
      <div className="relative flex items-center gap-2 drop-shadow-[0_1px_4px_rgba(12,8,34,0.65)]">
        <span className="text-[14px]">✨</span>
        <span className="text-[11px] font-medium text-[#f1efff]">
          Keep going! You're on a {streak}-day streak! 🎉
        </span>
      </div>
    </section>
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
      <div className="mb-2.5 flex justify-center gap-[7px]" aria-label="Statistics range">
        {(["7d", "30d", "90d"] as const).map((item) => (
          <button
            aria-pressed={range === item}
            className={`rounded-full border px-[13px] py-1 text-[10px] transition-colors ${range === item ? "border-[rgba(153,130,255,0.4)] bg-[rgba(112,83,223,0.19)] text-[#ded6ff]" : "border-[rgba(130,144,181,0.15)] bg-[rgba(12,16,29,0.42)] text-[#aeb5cc] hover:text-white"}`}
            key={item}
            onClick={() => setRange(item)}
            type="button"
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="mb-2.5 grid grid-cols-2 gap-2">
        <MetricCard icon="timer" label="Reading time" value={formatCompactDuration(analytics.totalReadingSeconds)} />
        <MetricCard icon="book" label="Sessions" value={String(analytics.totalSessions)} />
        <MetricCard icon="target" label="Current streak" value={`${analytics.currentStreakDays} ${analytics.currentStreakDays === 1 ? "day" : "days"}`} />
        <MetricCard icon="chart" label="Daily goal" value={`${formatCompactDuration(analytics.dailyGoalMinutes * 60)} / day`} />
      </div>
      <section className="rounded-[16px] border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] p-3 pb-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.025)]">
        <div className="flex min-h-[18px] items-center justify-between [&_h3]:m-0 [&_h3]:text-xs [&_h3]:font-medium [&_h3]:text-[#e8eaf5]"><h3>Reading activity</h3><span className="text-[9px] text-[#78819d]">{userId ? "Your account" : "This device"}</span></div>
        <div className="mt-2 h-[108px] w-full" aria-label={`Reading activity for the last ${range.slice(0, -1)} days`}>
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

export function getLocalAnalytics(range: AnalyticsRange, sessions: StoredReadingSession[]): ReadingAnalytics {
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
    <div className="mb-2.5 ml-0.5 mt-0">
      <span className="text-[9px] font-semibold tracking-[0.13em] text-[#777f9a]">{eyebrow}</span>
      <h2 className="mt-[2px] text-[17px] font-semibold tracking-[-0.035em] text-[#f4f3ff]">{title}</h2>
    </div>
  );
}

function MetricCard({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <section className="grid min-h-[64px] grid-cols-[26px_1fr] content-center items-center gap-x-[7px] rounded-[14px] border border-[rgba(136,147,183,0.13)] px-2.5 py-2 shadow-[0_12px_30px_rgba(0,0,0,0.12)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] [&>span:nth-child(2)]:text-[9px] [&>span:nth-child(2)]:leading-[1.3] [&>span:nth-child(2)]:text-[#9da5bd] [&>strong]:col-start-2 [&>strong]:mt-[3px] [&>strong]:text-[14px] [&>strong]:font-semibold [&>strong]:text-[#ececff]">
      <span className="grid size-[26px] place-items-center rounded-[8px] bg-[rgba(255,177,65,0.1)] text-[#ffbf50] [&_svg]:size-[15px]">
        <Icon name={icon} />
      </span>
      <span>{label}</span>
      <strong>{value}</strong>
    </section>
  );
}
