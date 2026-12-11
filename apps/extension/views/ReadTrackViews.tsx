import { useEffect, useState, type CSSProperties } from "react";
import type { AnalyticsRange } from "@readtrack/shared";
import { Icon, type IconName } from "../components/Icon";
import { getReadingAnalytics, type ReadingAnalytics } from "../services/analytics-client";
import { readAuthToken } from "../services/auth-client";
import {
  DEFAULT_USER_SETTINGS,
  loadUserSettings,
  saveUserSettings,
} from "../services/user-settings";
import type { UserSettingsInput } from "@readtrack/shared";
import type {
  CountdownController,
  PomodoroController,
  StopwatchController,
} from "../services/timer-controllers";
import type { StoredReadingSession } from "../services/timer-state";
import { formatClock, formatCompactDuration } from "../services/timer-format";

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
      <section aria-label="Reading timer" className="border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] shadow-[0_12px_30px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.025)] flex min-h-[315px] flex-col items-center justify-center rounded-[20px] px-[18px] pb-[15px] pt-[18px]">
        <div className="mb-[14px] grid size-[218px] place-items-center rounded-full border border-[rgba(142,129,247,0.42)] shadow-[0_0_38px_rgba(103,80,218,0.12),inset_0_0_20px_rgba(10,13,25,0.35)] [background:radial-gradient(circle,rgba(111,92,223,0.12)_0_56%,transparent_56.5%),conic-gradient(from_-90deg,#7b65f0_0_var(--timer-progress,0%),#37436b_var(--timer-progress,0%)_100%)]" style={orbitStyle}>
          <div className="flex size-[194px] flex-col items-center justify-center rounded-full border border-[rgba(141,153,194,0.1)] [background:radial-gradient(circle_at_50%_36%,#161b30,#111525_72%)]">
            <span className="mb-1 grid size-[34px] place-items-center text-[#a88eff] [&_svg]:size-[25px]"><Icon name="book" /></span>
            <strong className="text-[39px] font-semibold tracking-[-0.06em] text-[#fbfaff] [font-variant-numeric:tabular-nums]">{formatClock(timer.remainingSeconds)}</strong>
            <span className="text-[11px] text-[#9aa2bc]">{statusLabel}</span>
          </div>
        </div>
        <label className="mb-[10px] flex w-full items-center justify-between text-[10px] text-[#8f98b1]">
          <span>Session length</span>
          <select
            aria-label="Reading session length"
            className="min-w-[112px] rounded-[9px] border border-[rgba(144,130,221,0.25)] bg-[#191d32] px-[9px] py-1.5 text-[10px] text-[#d8d5f1] disabled:text-[#747c96]"
            disabled={!timer.ready || timer.status === "running" || timer.status === "paused"}
            onChange={(event) => timer.setDurationMinutes(Number(event.target.value))}
            value={timer.durationMinutes}
          >
            {DURATION_PRESETS.map((minutes) => (
              <option key={minutes} value={minutes}>{minutes} minutes</option>
            ))}
          </select>
        </label>
        <div className="flex w-full gap-2">
          <button
            className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center rounded-xl border border-[rgba(188,172,255,0.17)] bg-[linear-gradient(105deg,#684ce3,#566fe7)] text-xs font-semibold text-[#f5f2ff] shadow-[0_8px_20px_rgba(95,76,221,0.2)] transition-opacity disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] !w-auto flex-1"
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
            className="inline-flex min-h-[38px] w-[98px] cursor-pointer items-center justify-center rounded-xl border border-[rgba(137,149,183,0.16)] bg-[rgba(44,51,76,0.8)] text-xs font-semibold text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] !w-[78px]"
            disabled={!timer.ready || timer.status === "idle"}
            onClick={timer.status === "running" ? timer.stop : timer.reset}
            type="button"
          >
            {timer.status === "running" ? "End" : "Reset"}
          </button>
        </div>
        <p className="mt-[9px] text-center text-[10px] text-[#707994]">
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
      <section className="flex min-h-0 flex-col items-center justify-center rounded-[20px] border border-[rgba(136,147,183,0.13)] px-4 pb-[13px] pt-[15px] shadow-[0_12px_30px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.025)] [background:radial-gradient(ellipse_at_50%_16%,rgba(91,113,192,0.15),transparent_42%),linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))]">
        <div className="mb-[10px] grid size-[70px] place-items-center rounded-3xl text-[#ff747b] [background:radial-gradient(circle,rgba(251,102,123,0.18),rgba(251,102,123,0.015)_70%)] [&_svg]:size-12 [&_svg]:[stroke-width:1.5]"><Icon name="tomato" /></div>
        <span className={`rounded-full border border-[rgba(154,130,255,0.2)] bg-[rgba(112,83,223,0.13)] px-[9px] py-1 text-[9px] font-medium text-[#d7ceff] ${pomodoro.phase === "shortBreak" ? "!border-[rgba(87,197,151,0.2)] !bg-[rgba(65,171,125,0.1)] !text-[#9fe0c2]" : ""} ${pomodoro.phase === "longBreak" ? "!border-[rgba(84,171,222,0.2)] !bg-[rgba(61,145,194,0.1)] !text-[#9fd5f4]" : ""}`}>{phaseLabel}</span>
        <strong className="mt-[3px] mb-1 text-[38px] font-semibold tracking-[-0.055em] text-[#f4f2ff] [font-variant-numeric:tabular-nums]">{formatClock(pomodoro.remainingSeconds)}</strong>
        <div aria-label={`Focus sessions completed: ${completedInCycle} of 4`} className="mb-3 flex items-center gap-[5px]">
          {[0, 1, 2, 3].map((index) => (
            <span className={`size-[7px] rounded-full border border-[rgba(153,139,210,0.35)] bg-[rgba(102,91,141,0.25)] ${index < completedInCycle ? "!border-[#9d83ff] !bg-[#9277f2] shadow-[0_0_8px_rgba(149,119,242,0.4)]" : ""}`} key={index} />
          ))}
          <span className="ml-[3px] text-[8px] text-[#838ca6]">{completedInCycle} of 4 focus sessions</span>
        </div>
        <div className="mb-3 grid w-full grid-cols-3 gap-[7px]">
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
        <div className="flex w-full gap-2 max-w-[280px]">
          <button
            className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center rounded-xl border border-[rgba(188,172,255,0.17)] bg-[linear-gradient(105deg,#684ce3,#566fe7)] text-xs font-semibold text-[#f5f2ff] shadow-[0_8px_20px_rgba(95,76,221,0.2)] transition-opacity disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] !w-auto flex-1"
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
            className="inline-flex min-h-[38px] w-[98px] cursor-pointer items-center justify-center rounded-xl border border-[rgba(137,149,183,0.16)] bg-[rgba(44,51,76,0.8)] text-xs font-semibold text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] !w-[66px]"
            disabled={!pomodoro.ready || pomodoro.status === "idle"}
            onClick={pomodoro.stop}
            type="button"
          >
            End
          </button>
        </div>
        <p className="mt-[7px] text-center text-[10px] text-[#707994]">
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
      <section className="rounded-[20px] border border-[rgba(136,147,183,0.13)] px-5 pb-[15px] pt-5 shadow-[0_12px_30px_rgba(0,0,0,0.12)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))]">
        <div className="flex flex-col items-center py-[15px] pb-5">
          <span className="mb-[10px] grid size-[42px] place-items-center rounded-[15px] bg-[rgba(125,98,234,0.12)] text-[#a894ff] [&_svg]:size-[23px]"><Icon name="stopwatch" /></span>
          <strong className="text-[37px] font-semibold tracking-[-0.055em] text-[#f6f5ff] [font-variant-numeric:tabular-nums]">{formatClock(elapsedSeconds, true)}</strong>
          <span className="text-[11px] text-[#9aa2bc] mt-[3px] text-[9px] tracking-[0.12em]">{statusLabel.toUpperCase()}</span>
        </div>
        <div className="flex items-center justify-center gap-[9px]">
          <button
            className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center rounded-xl border border-[rgba(188,172,255,0.17)] bg-[linear-gradient(105deg,#684ce3,#566fe7)] text-xs font-semibold text-[#f5f2ff] shadow-[0_8px_20px_rgba(95,76,221,0.2)] transition-opacity disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] !w-auto flex-1"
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
            <button className="inline-flex min-h-[38px] w-[98px] cursor-pointer items-center justify-center rounded-xl border border-[rgba(137,149,183,0.16)] bg-[rgba(44,51,76,0.8)] text-xs font-semibold text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]" onClick={stopwatch.addLap} type="button">Lap</button>
          )}
          {stopwatch.status === "running" && (
            <button className="min-h-[38px] cursor-pointer rounded-xl border border-[rgba(220,118,149,0.16)] bg-[rgba(108,46,68,0.16)] px-[11px] text-[11px] font-medium text-[#e5a2b3] hover:bg-[rgba(140,56,83,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]" onClick={stopwatch.stop} type="button">Stop</button>
          )}
          {stopwatch.status === "paused" && (
            <button className="min-h-[38px] cursor-pointer rounded-xl border border-[rgba(220,118,149,0.16)] bg-[rgba(108,46,68,0.16)] px-[11px] text-[11px] font-medium text-[#e5a2b3] hover:bg-[rgba(140,56,83,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]" onClick={stopwatch.stop} type="button">Stop</button>
          )}
          {stopwatch.status === "stopped" && (
            <button className="inline-flex min-h-[38px] w-[98px] cursor-pointer items-center justify-center rounded-xl border border-[rgba(137,149,183,0.16)] bg-[rgba(44,51,76,0.8)] text-xs font-semibold text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]" onClick={stopwatch.reset} type="button">Reset</button>
          )}
        </div>
        <p className="mt-[9px] text-center text-[10px] text-[#707994]">
          {stopwatch.isBlocked
            ? "Another timer is active. End it before starting the stopwatch."
            : "Your stopwatch and laps are saved when the popup closes."}
        </p>
      </section>
      <section className="border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] shadow-[0_12px_30px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.025)] rounded-[17px] p-[15px] mt-3">
        <div className="flex min-h-[21px] items-center justify-between [&_h3]:m-0 [&_h3]:text-xs [&_h3]:font-medium [&_h3]:text-[#e8eaf5]">
          <h3>Lap times</h3>
          <span className="text-[9px] text-[#78819d]">{stopwatch.laps.length} {stopwatch.laps.length === 1 ? "lap" : "laps"}</span>
        </div>
        {stopwatch.laps.length === 0 ? (
          <p className="mt-[13px] border-t border-[rgba(129,142,178,0.1)] py-[13px] pb-[3px] text-center text-[10px] text-[#7f88a2]">Your laps will appear here.</p>
        ) : (
          <ol className="mt-3 list-none p-0 [&_li]:grid [&_li]:grid-cols-3 [&_li]:gap-2 [&_li]:border-t [&_li]:border-[rgba(129,142,178,0.1)] [&_li]:px-px [&_li]:py-[9px] [&_li]:text-[10px] [&_li]:text-[#d3d7e7] [&_li]:[font-variant-numeric:tabular-nums] [&_li_span:nth-child(2)]:text-center">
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

export function HistoryView({ sessions }: { sessions: StoredReadingSession[] }) {
  return (
    <>
      <ViewHeading eyebrow="YOUR READING LOG" title="History" />
      <section className="border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] shadow-[0_12px_30px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.025)] rounded-[17px] p-[15px] min-h-[325px]">
        <div className="flex min-h-[21px] items-center justify-between [&_h3]:m-0 [&_h3]:text-xs [&_h3]:font-medium [&_h3]:text-[#e8eaf5]">
          <h3>Recent sessions</h3>
          <span className="text-[9px] text-[#78819d]">{sessions.length} {sessions.length === 1 ? "entry" : "entries"}</span>
        </div>
        {sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 pb-[45px] pt-14 text-center">
            <span className="mb-[13px] grid size-12 place-items-center rounded-2xl border border-[rgba(149,127,245,0.2)] bg-[rgba(126,100,230,0.12)] text-[#a694ff] [&_svg]:size-[23px]"><Icon name="history" /></span>
            <h3 className="mb-[7px] mt-0 text-xs font-medium text-[#e1e4f2]">No reading sessions yet</h3>
            <p className="m-0 max-w-[230px] text-[10px] leading-[1.55] text-[#828ba6]">Your completed timer, Pomodoro, and stopwatch sessions will show up here.</p>
          </div>
        ) : (
          <ol className="mt-3 list-none p-0 [&_li]:flex [&_li]:min-h-[62px] [&_li]:items-center [&_li]:gap-[10px] [&_li]:border-t [&_li]:border-[rgba(132,143,176,0.1)] [&_li]:px-0.5 [&_li]:py-[9px]">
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
                  <span className="grid size-[34px] shrink-0 place-items-center rounded-[11px] bg-[rgba(130,105,239,0.12)] text-[#a891ff] [&_svg]:size-[18px]"><Icon name={modeIcon} /></span>
                  <span className="grid min-w-0 gap-1 [&_strong]:overflow-hidden [&_strong]:text-ellipsis [&_strong]:whitespace-nowrap [&_strong]:text-[10px] [&_strong]:font-medium [&_strong]:text-[#dce0ef] [&>span]:text-[9px] [&>span]:text-[#8992ac]">
                    <strong>{modeLabel}</strong>
                    <span>{formatCompactDuration(session.durationSeconds)}</span>
                  </span>
                  <time className="ml-auto whitespace-nowrap text-right text-[8px] text-[#8b94ad]" dateTime={endedAt.toISOString()}>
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

export function SettingsView({ pomodoro, userId }: { pomodoro: PomodoroController; userId: string | null }) {
  const [settings, setSettings] = useState<UserSettingsInput>(DEFAULT_USER_SETTINGS);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const canChangePomodoro = pomodoro.ready && pomodoro.status === "idle";

  useEffect(() => {
    let active = true;
    setReady(false);
    setSaveMessage(null);
    void readAuthToken().then((token) => loadUserSettings(userId ? token : null, userId)).then((result) => {
      if (!active) return;
      setSettings(result.settings);
      setReady(true);
      setSaveMessage(userId
        ? result.synced ? "Settings loaded from your account." : "Using settings saved on this device."
        : "Settings are saved on this device.");
      if (pomodoro.status === "idle") {
        if (pomodoro.focusMinutes !== result.settings.pomodoroDuration) pomodoro.setFocusMinutes(result.settings.pomodoroDuration);
        if (pomodoro.shortBreakMinutes !== result.settings.shortBreakDuration) pomodoro.setShortBreakMinutes(result.settings.shortBreakDuration);
        if (pomodoro.longBreakMinutes !== result.settings.longBreakDuration) pomodoro.setLongBreakMinutes(result.settings.longBreakDuration);
      }
    }).catch(() => {
      if (active) {
        setSettings(DEFAULT_USER_SETTINGS);
        setReady(true);
        setSaveMessage("Using default settings.");
      }
    });
    return () => { active = false; };
  }, [userId]);

  async function save() {
    setSaving(true);
    setSaveMessage(null);
    try {
      const token = userId ? await readAuthToken() : null;
      const result = await saveUserSettings({
        ...settings,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      }, token, userId);
      setSettings(result.settings);
      if (pomodoro.status === "idle") {
        pomodoro.setFocusMinutes(result.settings.pomodoroDuration);
        pomodoro.setShortBreakMinutes(result.settings.shortBreakDuration);
        pomodoro.setLongBreakMinutes(result.settings.longBreakDuration);
      }
      setSaveMessage(result.synced ? "Settings saved and synced." : userId ? "Saved on this device. Sign in or reconnect to sync." : "Settings saved on this device.");
    } catch {
      setSaveMessage("Could not save settings. Check the values and try again.");
    } finally {
      setSaving(false);
    }
  }

  function update<K extends keyof UserSettingsInput>(key: K, value: UserSettingsInput[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
    setSaveMessage("Unsaved changes");
  }

  return (
    <>
      <ViewHeading eyebrow="MAKE IT YOURS" title="Settings" />
      <section className="rounded-[17px] border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] p-[13px] shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
        <label className="block border-b border-[rgba(132,143,176,0.1)] pb-3">
          <span className="flex items-center justify-between text-[10px] font-medium text-[#d5d8e6]">
            <span className="flex items-center gap-2"><Icon name="target" className="size-4 text-[#a995ff]" /> Daily reading goal</span>
            <strong className="text-[#cfc5ff]">{formatCompactDuration(settings.dailyGoalMinutes * 60)}</strong>
          </span>
          <input
            aria-label="Daily reading goal in minutes"
            className="mt-3 h-1.5 w-full cursor-pointer accent-[#8a6ff0] disabled:opacity-50"
            disabled={!ready || saving}
            max={1_440}
            min={15}
            onChange={(event) => update("dailyGoalMinutes", Number(event.target.value))}
            step={15}
            type="range"
            value={Math.max(15, Math.min(1_440, settings.dailyGoalMinutes))}
          />
          <span className="mt-1 flex justify-between text-[8px] text-[#6f7893]"><span>15 min</span><span>24 hours</span></span>
        </label>

        <div className="grid grid-cols-3 gap-2 border-b border-[rgba(132,143,176,0.1)] py-3">
          <DurationInput label="Focus" max={120} disabled={!ready || !canChangePomodoro || saving} onChange={(value) => update("pomodoroDuration", value)} value={settings.pomodoroDuration} />
          <DurationInput label="Short break" max={120} disabled={!ready || !canChangePomodoro || saving} onChange={(value) => update("shortBreakDuration", value)} value={settings.shortBreakDuration} />
          <DurationInput label="Long break" max={120} disabled={!ready || !canChangePomodoro || saving} onChange={(value) => update("longBreakDuration", value)} value={settings.longBreakDuration} />
        </div>

        <div className="flex min-h-[45px] items-center justify-between border-b border-[rgba(132,143,176,0.1)]">
          <span className="flex items-center gap-2 text-[10px] text-[#d5d8e6]"><Icon name="bell" className="size-4 text-[#a995ff]" /> Notifications</span>
          <button
            aria-checked={settings.notificationsEnabled}
            aria-label="Pomodoro notifications"
            className={`relative h-[19px] w-[34px] rounded-full transition-colors ${settings.notificationsEnabled ? "bg-[#765ce8]" : "bg-[#3b435a]"}`}
            disabled={!ready || saving}
            onClick={() => update("notificationsEnabled", !settings.notificationsEnabled)}
            role="switch"
            type="button"
          >
            <span className={`absolute top-[3px] size-[13px] rounded-full bg-white transition-transform ${settings.notificationsEnabled ? "translate-x-[18px]" : "translate-x-[3px]"}`} />
          </button>
        </div>

        <button
          className="mt-3 min-h-9 w-full rounded-xl bg-[linear-gradient(105deg,#684ce3,#566fe7)] text-[11px] font-semibold text-white transition-opacity disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
          disabled={!ready || saving}
          onClick={() => void save()}
          type="button"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </section>
      <p aria-live="polite" className="mx-[3px] mt-[9px] text-center text-[9px] text-[#8b94ad]">{saveMessage ?? " "}</p>
      {!canChangePomodoro && pomodoro.status !== "idle" && <p className="m-0 text-center text-[9px] text-[#707994]">Pause or end Pomodoro before changing its durations.</p>}
    </>
  );
}

function ViewHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-[15px] ml-0.5 mt-0">
      <span className="text-[9px] font-semibold tracking-[0.13em] text-[#777f9a]">{eyebrow}</span>
      <h2 className="mt-[3px] text-[19px] font-semibold tracking-[-0.035em] text-[#f4f3ff]">{title}</h2>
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
    <section className="border border-[rgba(136,147,183,0.13)] bg-[linear-gradient(150deg,rgba(28,34,56,0.88),rgba(20,24,41,0.9))] shadow-[0_12px_30px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.025)] mt-3 flex min-h-[68px] items-center gap-[11px] rounded-[15px] px-[13px] py-[11px]">
      <span className="grid size-[37px] shrink-0 place-items-center rounded-xl bg-[rgba(255,177,65,0.1)] text-[#ffbf50] [&_svg]:size-5"><Icon name={icon} /></span>
      <span className="grid gap-1 [&>span]:text-[10px] [&>span]:text-[#99a1b8] [&>strong]:text-xs [&>strong]:font-medium [&>strong]:text-[#e7e9f4]"><span>{label}</span><strong>{value}</strong></span>
      <span aria-hidden="true" className="ml-auto flex h-[25px] items-end gap-[3px] [&_i]:w-1 [&_i]:rounded [&_i]:bg-[linear-gradient(#ac94ff,#6655d9)] [&_i:nth-child(1)]:h-[9px] [&_i:nth-child(1)]:opacity-55 [&_i:nth-child(2)]:h-4 [&_i:nth-child(2)]:opacity-70 [&_i:nth-child(3)]:h-3 [&_i:nth-child(3)]:opacity-80 [&_i:nth-child(4)]:h-[23px]"><i /><i /><i /><i /></span>
    </section>
  );
}

function TipCard({ children }: { children: string }) {
  return (
    <aside className="mt-3 flex min-h-[57px] items-center gap-2.5 rounded-[14px] border border-[rgba(136,147,183,0.13)] px-[13px] py-[10px] shadow-[0_12px_30px_rgba(0,0,0,0.12)] [background:linear-gradient(100deg,rgba(42,53,86,0.72),rgba(26,31,51,0.72))]">
      <span className="grid size-[27px] shrink-0 place-items-center text-[#f2c668] [&_svg]:size-5"><Icon name="sparkle" /></span>
      <p className="m-0 text-[10px] leading-[1.5] text-[#aeb6cd]">{children}</p>
    </aside>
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
    <label className="grid gap-[5px] text-[8px] text-[#8790aa]">
      <span>{label}</span>
      <div className="flex h-[30px] items-center gap-1 rounded-[9px] border border-[rgba(135,146,181,0.17)] bg-[rgba(11,15,28,0.42)] px-[7px] [&_input]:min-w-0 [&_input]:w-full [&_input]:bg-transparent [&_input]:p-0 [&_input]:text-[10px] [&_input]:text-[#e3e2f3] [&_input]:[font-variant-numeric:tabular-nums] [&_input:disabled]:text-[#737b95] [&_input::-webkit-inner-spin-button]:appearance-none [&_input::-webkit-outer-spin-button]:appearance-none [&>span]:text-[8px] [&>span]:text-[#68718c]">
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
