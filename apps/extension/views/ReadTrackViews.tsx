import { useEffect, useRef, useState, type FormEvent } from "react";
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

const TIMER_QUICK_PRESETS = [15, 25, 45, 60];

function clampMinutes(raw: string, fallback: number) {
  return Math.max(1, Math.min(120, Math.round(Number(raw) || fallback)));
}

function useDismissiblePopover(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onCloseRef.current();
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return ref;
}

export function TimerCard({
  onRemove: _onRemove,
  timer,
}: {
  onRemove: () => void;
  timer: CountdownController;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [durationInput, setDurationInput] = useState(String(timer.durationMinutes));
  const settingsRef = useDismissiblePopover(settingsOpen, () => setSettingsOpen(false));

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

  useEffect(() => {
    if (!settingsOpen) setDurationInput(String(timer.durationMinutes));
  }, [timer.durationMinutes, settingsOpen]);

  function applySettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!timer.ready || isActive) return;
    const parsed = clampMinutes(durationInput, timer.durationMinutes);
    timer.setDurationMinutes(parsed);
    setDurationInput(String(parsed));
    setSettingsOpen(false);
  }

  return (
    <section className={`relative rounded-[18px] border border-[rgba(148,136,245,0.22)] bg-[#14143e] px-3.5 py-3 shadow-[0_14px_34px_rgba(6,8,24,0.34),inset_0_1px_0_rgba(255,255,255,0.06)] ${settingsOpen ? "z-20" : ""}`}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[18px]">
        <TimerBookBackground />
      </div>
      <div className="relative flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[rgba(130,105,239,0.15)] text-[#a995ff] [&_svg]:size-4">
          <Icon name="timer" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-semibold leading-tight text-[#f5f6ff]">Reading Timer</span>
          <span className="mt-0.5 block text-[9.5px] leading-snug text-[#cfd6f6] drop-shadow-[0_1px_2px_rgba(6,8,24,0.55)]">Track your reading time · {timer.durationMinutes} min</span>
        </span>
        <span className="shrink-0 rounded-full border border-[rgba(167,139,250,0.3)] bg-[rgba(16,18,52,0.74)] px-2.5 py-0.5 text-[9px] font-medium text-[#e4dfff]">
          {statusLabel}
        </span>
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
      <div className="relative mt-2.5 flex items-center gap-1.5">
        <button
          className="inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full bg-[linear-gradient(105deg,#684ce3,#566fe7)] px-2.5 text-[10px] font-semibold text-white shadow-[0_6px_14px_rgba(95,76,221,0.25)] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!timer.ready}
          onClick={timer.status === "running" ? timer.pause : timer.start}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-2.5 fill-current" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          {timer.status === "running" ? "Pause" : timer.status === "paused" ? "Resume" : timer.status === "finished" ? "Again" : "Start"}
        </button>
        <button
          className="inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full border border-[rgba(137,149,183,0.2)] bg-[rgba(44,51,76,0.6)] px-2.5 text-[10px] font-medium text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!timer.ready || timer.status === "idle"}
          onClick={isActive ? timer.stop : timer.reset}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7M21 3v6h-6" /></svg>
          Reset
        </button>
        <div className="relative" ref={settingsRef}>
          <button
            aria-expanded={settingsOpen}
            aria-haspopup="dialog"
            aria-label="Reading timer settings"
            className={`inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full border px-2 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] [&_svg]:size-3 ${
              settingsOpen
                ? "border-[rgba(167,139,250,0.55)] bg-[rgba(112,83,223,0.34)] text-white"
                : "border-[rgba(148,136,245,0.28)] bg-[rgba(22,24,62,0.72)] text-[#e3defa] hover:border-[rgba(167,139,250,0.48)] hover:text-white"
            }`}
            onClick={() => setSettingsOpen((open) => !open)}
            type="button"
          >
            <Icon name="settings" />
            <span>Setting</span>
          </button>

          {settingsOpen && (
            <form
              aria-label="Reading timer settings"
              className="absolute left-0 top-8 z-30 w-[212px] rounded-[14px] border border-[rgba(167,139,250,0.28)] bg-[#141634]/95 p-3 shadow-[0_16px_36px_rgba(4,5,18,0.65)] backdrop-blur-md"
              onSubmit={applySettings}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-[#f1efff]">Timer Settings</span>
                <span className="text-[8.5px] text-[#8d96b8]">1–120 min</span>
              </div>
              <label className="block">
                <span className="mb-1 block text-[9px] text-[#a7afd0]">Duration (min)</span>
                <input
                  className="h-7 w-full rounded-lg border border-[rgba(144,130,221,0.28)] bg-[#0d1026] px-2 text-[11px] font-medium text-white outline-none focus:border-[#8b5cf6] disabled:opacity-50"
                  disabled={!timer.ready || isActive}
                  inputMode="numeric"
                  max={120}
                  min={1}
                  onChange={(event) => setDurationInput(event.target.value)}
                  type="number"
                  value={durationInput}
                />
              </label>
              <div className="mt-2 grid grid-cols-4 gap-1">
                {TIMER_QUICK_PRESETS.map((minutes) => (
                  <button
                    className={`h-6 cursor-pointer rounded-md border text-[9px] transition-colors disabled:opacity-50 ${
                      Number(durationInput) === minutes
                        ? "border-[rgba(167,139,250,0.55)] bg-[rgba(124,77,255,0.28)] text-white"
                        : "border-[rgba(144,130,221,0.2)] bg-[#0d1026] text-[#aeb5cc] hover:text-white"
                    }`}
                    disabled={!timer.ready || isActive}
                    key={minutes}
                    onClick={() => setDurationInput(String(minutes))}
                    type="button"
                  >
                    {minutes}m
                  </button>
                ))}
              </div>
              {isActive ? (
                <p className="mb-0 mt-2 text-[8.5px] text-amber-300/90">Reset timer to change duration.</p>
              ) : (
                <button
                  className="mt-2.5 h-7 w-full cursor-pointer rounded-full bg-[linear-gradient(95deg,#7c4dff,#5468ff)] text-[10px] font-semibold text-white shadow-[0_6px_14px_rgba(95,76,221,0.28)] transition-opacity hover:opacity-95 disabled:opacity-50"
                  disabled={!timer.ready}
                  type="submit"
                >
                  Apply
                </button>
              )}
            </form>
          )}
        </div>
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [focusInput, setFocusInput] = useState(String(pomodoro.focusMinutes));
  const [breakInput, setBreakInput] = useState(String(pomodoro.shortBreakMinutes));
  const settingsRef = useDismissiblePopover(settingsOpen, () => setSettingsOpen(false));

  const phaseMinutes =
    pomodoro.phase === "focus"
      ? pomodoro.focusMinutes
      : pomodoro.phase === "shortBreak"
        ? pomodoro.shortBreakMinutes
        : pomodoro.longBreakMinutes;
  const progress = Math.max(0, Math.min(1, 1 - pomodoro.remainingSeconds / Math.max(1, phaseMinutes * 60)));
  const phaseLabel = { focus: "Focus", shortBreak: "Short break", longBreak: "Long break" }[pomodoro.phase];
  const isActive = pomodoro.status === "running" || pomodoro.status === "paused";

  useEffect(() => {
    if (!settingsOpen) {
      setFocusInput(String(pomodoro.focusMinutes));
      setBreakInput(String(pomodoro.shortBreakMinutes));
    }
  }, [pomodoro.focusMinutes, pomodoro.shortBreakMinutes, settingsOpen]);

  function applySettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pomodoro.ready || isActive) return;
    const parsedFocus = clampMinutes(focusInput, pomodoro.focusMinutes);
    const parsedBreak = clampMinutes(breakInput, pomodoro.shortBreakMinutes);
    pomodoro.setFocusMinutes(parsedFocus);
    pomodoro.setShortBreakMinutes(parsedBreak);
    setFocusInput(String(parsedFocus));
    setBreakInput(String(parsedBreak));
    setSettingsOpen(false);
  }

  return (
    <section className={`relative rounded-[18px] border border-[rgba(192,110,210,0.2)] bg-[#23144d] px-3.5 py-3 shadow-[0_14px_34px_rgba(6,8,24,0.34),inset_0_1px_0_rgba(255,255,255,0.05)] ${settingsOpen ? "z-20" : ""}`}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[18px]">
        <PomodoroTomatoBackground />
      </div>
      <div className="relative flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[rgba(251,102,123,0.12)] text-[#ff8f96] [&_svg]:size-4">
          <Icon name="tomato" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-semibold leading-tight text-[#f5f6ff]">Pomodoro</span>
          <span className="mt-0.5 block text-[9.5px] leading-snug text-[#dfd4f7] drop-shadow-[0_1px_2px_rgba(12,6,30,0.6)]">Focus for {pomodoro.focusMinutes} min, take a {pomodoro.shortBreakMinutes} min break</span>
        </span>
        <span className="shrink-0 rounded-full border border-[rgba(244,114,182,0.28)] bg-[rgba(22,12,50,0.68)] px-2.5 py-0.5 text-[9px] font-medium text-[#f5d0fe]">
          {phaseLabel} · {pomodoro.completedFocusSessions} done
        </span>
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
      <div className="relative mt-2.5 flex items-center gap-1.5">
        <button
          className="inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full bg-[linear-gradient(105deg,#684ce3,#566fe7)] px-2.5 text-[10px] font-semibold text-white shadow-[0_6px_14px_rgba(95,76,221,0.25)] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!pomodoro.ready}
          onClick={pomodoro.status === "running" ? pomodoro.pause : pomodoro.start}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-2.5 fill-current" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          {pomodoro.status === "running" ? "Pause" : pomodoro.status === "paused" ? "Resume" : "Start"}
        </button>
        {isActive && (
          <button
            className="inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full border border-[rgba(137,149,183,0.2)] bg-[rgba(44,51,76,0.6)] px-2.5 text-[10px] font-medium text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
            disabled={!pomodoro.ready}
            onClick={pomodoro.reset}
            type="button"
          >
            <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7M21 3v6h-6" /></svg>
            Reset
          </button>
        )}
        <div className="relative" ref={settingsRef}>
          <button
            aria-expanded={settingsOpen}
            aria-haspopup="dialog"
            aria-label="Pomodoro settings"
            className={`inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full border px-2 text-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] [&_svg]:size-3 ${
              settingsOpen
                ? "border-[rgba(244,114,182,0.5)] bg-[rgba(150,48,136,0.35)] text-white"
                : "border-[rgba(167,139,250,0.28)] bg-[rgba(26,18,62,0.72)] text-[#e3defa] hover:border-[rgba(244,114,182,0.45)] hover:text-white"
            }`}
            onClick={() => setSettingsOpen((open) => !open)}
            type="button"
          >
            <Icon name="settings" />
            <span>Setting</span>
          </button>

          {settingsOpen && (
            <form
              aria-label="Pomodoro timer settings"
              className="absolute left-0 top-8 z-30 w-[212px] rounded-[14px] border border-[rgba(167,139,250,0.28)] bg-[#141634]/95 p-3 shadow-[0_16px_36px_rgba(4,5,18,0.65)] backdrop-blur-md"
              onSubmit={applySettings}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-[#f1efff]">Pomodoro Settings</span>
                <span className="text-[8.5px] text-[#8d96b8]">1–120 min</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[9px] text-[#a7afd0]">Focus (min)</span>
                  <input
                    className="h-7 w-full rounded-lg border border-[rgba(144,130,221,0.28)] bg-[#0d1026] px-2 text-[11px] font-medium text-white outline-none focus:border-[#8b5cf6] disabled:opacity-50"
                    disabled={!pomodoro.ready || isActive}
                    inputMode="numeric"
                    max={120}
                    min={1}
                    onChange={(event) => setFocusInput(event.target.value)}
                    type="number"
                    value={focusInput}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[9px] text-[#a7afd0]">Break (min)</span>
                  <input
                    className="h-7 w-full rounded-lg border border-[rgba(144,130,221,0.28)] bg-[#0d1026] px-2 text-[11px] font-medium text-white outline-none focus:border-[#8b5cf6] disabled:opacity-50"
                    disabled={!pomodoro.ready || isActive}
                    inputMode="numeric"
                    max={120}
                    min={1}
                    onChange={(event) => setBreakInput(event.target.value)}
                    type="number"
                    value={breakInput}
                  />
                </label>
              </div>
              {isActive ? (
                <p className="mb-0 mt-2 text-[8.5px] text-amber-300/90">Reset timer to change durations.</p>
              ) : (
                <button
                  className="mt-2.5 h-7 w-full cursor-pointer rounded-full bg-[linear-gradient(95deg,#7c4dff,#5468ff)] text-[10px] font-semibold text-white shadow-[0_6px_14px_rgba(95,76,221,0.28)] transition-opacity hover:opacity-95 disabled:opacity-50"
                  disabled={!pomodoro.ready}
                  type="submit"
                >
                  Apply
                </button>
              )}
            </form>
          )}
        </div>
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
          <span className="block text-[12px] font-semibold leading-tight text-[#f5f6ff]">Stopwatch</span>
          <span className="mt-0.5 block text-[9.5px] leading-snug text-[#c7daf8] drop-shadow-[0_1px_2px_rgba(4,10,36,0.6)]">Measure your reading time</span>
        </span>
        <span className="shrink-0 rounded-full border border-[rgba(96,165,250,0.32)] bg-[rgba(8,18,58,0.78)] px-2.5 py-0.5 text-[9px] font-medium text-[#dbeafe]">
          {statusLabel} · {stopwatch.laps.length} laps
        </span>
      </div>
      <div className="relative mt-2 text-[26px] font-bold leading-none tracking-[-0.04em] text-white [font-variant-numeric:tabular-nums]">
        {formatClock(elapsedSeconds, true)}
      </div>
      <div className="relative mt-2.5 flex items-center gap-1.5">
        <button
          className="inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full bg-[linear-gradient(105deg,#684ce3,#566fe7)] px-2.5 text-[10px] font-semibold text-white shadow-[0_6px_14px_rgba(95,76,221,0.25)] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!stopwatch.ready}
          onClick={stopwatch.status === "running" ? stopwatch.pause : stopwatch.start}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-2.5 fill-current" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          {stopwatch.status === "running" ? "Pause" : stopwatch.status === "paused" ? "Resume" : stopwatch.status === "stopped" ? "Start new" : "Start"}
        </button>
        {isActive && (
          <button
            className="inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full border border-[rgba(137,149,183,0.2)] bg-[rgba(44,51,76,0.6)] px-2.5 text-[10px] font-medium text-[#c5cbe0] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
            disabled={!stopwatch.ready}
            onClick={stopwatch.addLap}
            type="button"
          >
            <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>
            Lap
          </button>
        )}
        <button
          className="inline-flex h-[26px] cursor-pointer items-center gap-1 rounded-full border border-[rgba(220,118,149,0.18)] bg-[rgba(108,46,68,0.16)] px-2.5 text-[10px] font-medium text-[#e5a2b3] disabled:cursor-not-allowed disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
          disabled={!stopwatch.ready || (!isActive && stopwatch.status !== "stopped")}
          onClick={isActive ? stopwatch.stop : stopwatch.reset}
          type="button"
        >
          <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
          {isActive ? "Stop" : "Reset"}
        </button>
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
