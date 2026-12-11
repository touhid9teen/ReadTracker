export type TimerMode = "countdown" | "stopwatch" | "pomodoro";
export type PomodoroPhase = "focus" | "shortBreak" | "longBreak";
export type CountdownStatus = "idle" | "running" | "paused" | "finished" | "stopped";
export type StopwatchStatus = "idle" | "running" | "paused" | "stopped";
export type PomodoroStatus = "idle" | "running" | "paused";

export interface StoredLap {
  totalMs: number;
  lapMs: number;
}

export interface StoredReadingSession {
  id: string;
  startedAtMs: number;
  endedAtMs: number;
  durationSeconds: number;
  mode: "timer" | "stopwatch" | "pomodoro";
}

export interface PersistedCountdown {
  durationMinutes: number;
  status: CountdownStatus;
  remainingMs: number;
  deadlineMs: number | null;
  sessionStartedAtMs: number | null;
}

export interface PersistedStopwatch {
  status: StopwatchStatus;
  elapsedMs: number;
  startedAtMs: number | null;
  sessionStartedAtMs: number | null;
  laps: StoredLap[];
}

export interface PersistedPomodoro {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  completedFocusSessions: number;
  phase: PomodoroPhase;
  status: PomodoroStatus;
  remainingMs: number;
  deadlineMs: number | null;
  focusSessionStartedAtMs: number | null;
  focusSessionId: string | null;
}

export interface PersistedTimerState {
  version: 1;
  activeTimer: TimerMode | null;
  countdown: PersistedCountdown;
  stopwatch: PersistedStopwatch;
  pomodoro: PersistedPomodoro;
  sessions: StoredReadingSession[];
}

export type TimerAction =
  | { type: "countdown/start" }
  | { type: "countdown/pause" }
  | { type: "countdown/stop" }
  | { type: "countdown/reset" }
  | { type: "countdown/set-duration"; minutes: number }
  | { type: "stopwatch/start" }
  | { type: "stopwatch/pause" }
  | { type: "stopwatch/stop" }
  | { type: "stopwatch/reset" }
  | { type: "stopwatch/lap" }
  | { type: "pomodoro/start" }
  | { type: "pomodoro/pause" }
  | { type: "pomodoro/stop" }
  | { type: "pomodoro/set-focus"; minutes: number }
  | { type: "pomodoro/set-short-break"; minutes: number }
  | { type: "pomodoro/set-long-break"; minutes: number };

export interface TimerActionMessage {
  kind: "readtrack/timer-action";
  action: TimerAction;
}

export interface TimerInitializeMessage {
  kind: "readtrack/timer-initialize";
}

export const TIMER_STATE_KEY = "readtrack.timer-state";
export const TIMER_ALARM_NAME = "readtrack.active-timer-deadline";
export const TIMER_MESSAGE_KIND = "readtrack/timer-action";
export const TIMER_INITIALIZE_KIND = "readtrack/timer-initialize";
export const USER_SETTINGS_STORAGE_KEY = "readtrack.user-settings";
export const MAX_SAVED_SESSIONS = 500;

export function createInitialTimerState(): PersistedTimerState {
  return {
    version: 1,
    activeTimer: null,
    countdown: {
      durationMinutes: 25,
      status: "idle",
      remainingMs: 25 * 60_000,
      deadlineMs: null,
      sessionStartedAtMs: null,
    },
    stopwatch: {
      status: "idle",
      elapsedMs: 0,
      startedAtMs: null,
      sessionStartedAtMs: null,
      laps: [],
    },
    pomodoro: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      completedFocusSessions: 0,
      phase: "focus",
      status: "idle",
      remainingMs: 25 * 60_000,
      deadlineMs: null,
      focusSessionStartedAtMs: null,
      focusSessionId: null,
    },
    sessions: [],
  };
}
