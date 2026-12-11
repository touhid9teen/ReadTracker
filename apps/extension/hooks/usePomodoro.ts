import { useEffect, useState } from "react";

export type PomodoroPhase = "focus" | "shortBreak" | "longBreak";
export type PomodoroStatus = "idle" | "running" | "paused";

export interface PomodoroController {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  completedFocusSessions: number;
  phase: PomodoroPhase;
  status: PomodoroStatus;
  remainingSeconds: number;
  setFocusMinutes: (minutes: number) => void;
  setShortBreakMinutes: (minutes: number) => void;
  setLongBreakMinutes: (minutes: number) => void;
  start: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
}

const MIN_DURATION_MINUTES = 1;
const MAX_DURATION_MINUTES = 120;
const FOCUS_SESSIONS_PER_CYCLE = 4;

function durationForPhase(
  phase: PomodoroPhase,
  durations: { focus: number; shortBreak: number; longBreak: number },
) {
  switch (phase) {
    case "focus":
      return durations.focus;
    case "shortBreak":
      return durations.shortBreak;
    case "longBreak":
      return durations.longBreak;
  }
}

export function usePomodoro(): PomodoroController {
  const [focusMinutes, setFocusMinutesState] = useState(25);
  const [shortBreakMinutes, setShortBreakMinutesState] = useState(5);
  const [longBreakMinutes, setLongBreakMinutesState] = useState(15);
  const [completedFocusSessions, setCompletedFocusSessions] = useState(0);
  const [phase, setPhase] = useState<PomodoroPhase>("focus");
  const [status, setStatus] = useState<PomodoroStatus>("idle");
  const [remainingMs, setRemainingMs] = useState(25 * 60_000);
  const [deadlineMs, setDeadlineMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());

  const displayedRemainingMs =
    status === "running" && deadlineMs !== null
      ? Math.max(0, deadlineMs - nowMs)
      : remainingMs;

  useEffect(() => {
    if (status !== "running") return;

    const intervalId = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(intervalId);
  }, [status]);

  useEffect(() => {
    if (status !== "running" || deadlineMs === null || displayedRemainingMs > 0) return;

    const completedPhase = phase;
    const nextFocusCount =
      phase === "focus" ? completedFocusSessions + 1 : completedFocusSessions;
    const nextPhase: PomodoroPhase =
      phase === "focus"
        ? nextFocusCount % FOCUS_SESSIONS_PER_CYCLE === 0
          ? "longBreak"
          : "shortBreak"
        : "focus";
    const nextDurationMinutes = durationForPhase(nextPhase, {
      focus: focusMinutes,
      shortBreak: shortBreakMinutes,
      longBreak: longBreakMinutes,
    });
    const nextDurationMs = nextDurationMinutes * 60_000;
    const nextDeadlineMs = Date.now() + nextDurationMs;

    setCompletedFocusSessions(nextFocusCount);
    setPhase(nextPhase);
    setRemainingMs(nextDurationMs);
    setDeadlineMs(nextDeadlineMs);
    setNowMs(Date.now());
    showPomodoroNotification(completedPhase, nextPhase);
  }, [
    completedFocusSessions,
    deadlineMs,
    displayedRemainingMs,
    focusMinutes,
    longBreakMinutes,
    phase,
    shortBreakMinutes,
    status,
  ]);

  function setDuration(
    minutes: number,
    setter: (value: number) => void,
    durationPhase: PomodoroPhase,
  ) {
    if (status !== "idle" || !Number.isInteger(minutes)) return;
    if (minutes < MIN_DURATION_MINUTES || minutes > MAX_DURATION_MINUTES) return;

    setter(minutes);
    if (phase === durationPhase) {
      setRemainingMs(minutes * 60_000);
    }
  }

  function start() {
    const durations = {
      focus: focusMinutes,
      shortBreak: shortBreakMinutes,
      longBreak: longBreakMinutes,
    };
    const nextRemainingMs =
      status === "paused"
        ? remainingMs
        : durationForPhase(phase, durations) * 60_000;

    setRemainingMs(nextRemainingMs);
    setDeadlineMs(Date.now() + nextRemainingMs);
    setNowMs(Date.now());
    setStatus("running");
  }

  function pause() {
    if (status !== "running" || deadlineMs === null) return;

    const nextRemainingMs = Math.max(0, deadlineMs - Date.now());
    setRemainingMs(nextRemainingMs);
    setDeadlineMs(null);
    setStatus("paused");
  }

  function stop() {
    setStatus("idle");
    setPhase("focus");
    setCompletedFocusSessions(0);
    setRemainingMs(focusMinutes * 60_000);
    setDeadlineMs(null);
    setNowMs(Date.now());
  }

  function reset() {
    stop();
  }

  return {
    focusMinutes,
    shortBreakMinutes,
    longBreakMinutes,
    completedFocusSessions,
    phase,
    status,
    remainingSeconds: Math.ceil(displayedRemainingMs / 1_000),
    setFocusMinutes: (minutes) => setDuration(minutes, setFocusMinutesState, "focus"),
    setShortBreakMinutes: (minutes) =>
      setDuration(minutes, setShortBreakMinutesState, "shortBreak"),
    setLongBreakMinutes: (minutes) =>
      setDuration(minutes, setLongBreakMinutesState, "longBreak"),
    start,
    pause,
    stop,
    reset,
  };
}

function showPomodoroNotification(completedPhase: PomodoroPhase, nextPhase: PomodoroPhase) {
  if (typeof chrome === "undefined" || !chrome.notifications) return;

  const title = completedPhase === "focus" ? "Focus session complete" : "Break complete";
  const message =
    nextPhase === "focus"
      ? "Your break is over. Time to focus again."
      : nextPhase === "longBreak"
        ? "Great work. Your long break starts now."
        : "Take a short break. Your next focus session starts now.";

  chrome.notifications.create(
    `readtrack-pomodoro-${Date.now()}`,
    {
      type: "basic",
      iconUrl: chrome.runtime.getURL("icon-128.png"),
      title,
      message,
      priority: 1,
    },
    () => {
      // Read lastError so Chrome does not report an unhandled callback error.
      void chrome.runtime.lastError;
    },
  );
}
