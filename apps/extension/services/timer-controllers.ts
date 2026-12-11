import type { TimerStore } from "../hooks/useTimerStore";
import type {
  CountdownStatus,
  PomodoroPhase,
  PomodoroStatus,
  StopwatchStatus,
} from "./timer-state";
import type { StoredLap } from "./timer-state";

export interface CountdownController {
  durationMinutes: number;
  remainingSeconds: number;
  status: CountdownStatus;
  ready: boolean;
  isBlocked: boolean;
  setDurationMinutes: (minutes: number) => void;
  start: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
}

export interface StopwatchController {
  elapsedMs: number;
  laps: StoredLap[];
  status: StopwatchStatus;
  ready: boolean;
  isBlocked: boolean;
  start: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
  addLap: () => void;
}

export interface PomodoroController {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  completedFocusSessions: number;
  phase: PomodoroPhase;
  status: PomodoroStatus;
  remainingSeconds: number;
  ready: boolean;
  isBlocked: boolean;
  setFocusMinutes: (minutes: number) => void;
  setShortBreakMinutes: (minutes: number) => void;
  setLongBreakMinutes: (minutes: number) => void;
  start: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
}

export function createCountdownController(store: TimerStore): CountdownController {
  const { countdown } = store.state;
  const isRunning = store.state.activeTimer === "countdown" && countdown.status === "running";
  const remainingMs =
    isRunning && countdown.deadlineMs !== null
      ? Math.max(0, countdown.deadlineMs - store.nowMs)
      : countdown.remainingMs;

  return {
    durationMinutes: countdown.durationMinutes,
    remainingSeconds: Math.ceil(remainingMs / 1_000),
    status: countdown.status,
    ready: store.ready,
    isBlocked: store.state.activeTimer !== null && store.state.activeTimer !== "countdown",
    setDurationMinutes: (minutes) => void store.dispatch({ type: "countdown/set-duration", minutes }),
    start: () => void store.dispatch({ type: "countdown/start" }),
    pause: () => void store.dispatch({ type: "countdown/pause" }),
    stop: () => void store.dispatch({ type: "countdown/stop" }),
    reset: () => void store.dispatch({ type: "countdown/reset" }),
  };
}

export function createStopwatchController(store: TimerStore): StopwatchController {
  const { stopwatch } = store.state;
  const isRunning = store.state.activeTimer === "stopwatch" && stopwatch.status === "running";
  const elapsedMs =
    isRunning && stopwatch.startedAtMs !== null
      ? stopwatch.elapsedMs + Math.max(0, store.nowMs - stopwatch.startedAtMs)
      : stopwatch.elapsedMs;

  return {
    elapsedMs,
    laps: stopwatch.laps,
    status: stopwatch.status,
    ready: store.ready,
    isBlocked: store.state.activeTimer !== null && store.state.activeTimer !== "stopwatch",
    start: () => void store.dispatch({ type: "stopwatch/start" }),
    pause: () => void store.dispatch({ type: "stopwatch/pause" }),
    stop: () => void store.dispatch({ type: "stopwatch/stop" }),
    reset: () => void store.dispatch({ type: "stopwatch/reset" }),
    addLap: () => void store.dispatch({ type: "stopwatch/lap" }),
  };
}

export function createPomodoroController(store: TimerStore): PomodoroController {
  const { pomodoro } = store.state;
  const isRunning = store.state.activeTimer === "pomodoro" && pomodoro.status === "running";
  const remainingMs =
    isRunning && pomodoro.deadlineMs !== null
      ? Math.max(0, pomodoro.deadlineMs - store.nowMs)
      : pomodoro.remainingMs;

  return {
    focusMinutes: pomodoro.focusMinutes,
    shortBreakMinutes: pomodoro.shortBreakMinutes,
    longBreakMinutes: pomodoro.longBreakMinutes,
    completedFocusSessions: pomodoro.completedFocusSessions,
    phase: pomodoro.phase,
    status: pomodoro.status,
    remainingSeconds: Math.ceil(remainingMs / 1_000),
    ready: store.ready,
    isBlocked: store.state.activeTimer !== null && store.state.activeTimer !== "pomodoro",
    setFocusMinutes: (minutes) => void store.dispatch({ type: "pomodoro/set-focus", minutes }),
    setShortBreakMinutes: (minutes) =>
      void store.dispatch({ type: "pomodoro/set-short-break", minutes }),
    setLongBreakMinutes: (minutes) =>
      void store.dispatch({ type: "pomodoro/set-long-break", minutes }),
    start: () => void store.dispatch({ type: "pomodoro/start" }),
    pause: () => void store.dispatch({ type: "pomodoro/pause" }),
    stop: () => void store.dispatch({ type: "pomodoro/stop" }),
    reset: () => void store.dispatch({ type: "pomodoro/stop" }),
  };
}
