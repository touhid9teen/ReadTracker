import { browser } from "wxt/browser";
import { formatClock } from "./timer-format";
import {
  createInitialTimerState,
  MAX_SAVED_SESSIONS,
  TIMER_ALARM_NAME,
  TIMER_INITIALIZE_KIND,
  TIMER_MESSAGE_KIND,
  TIMER_STATE_KEY,
  USER_SETTINGS_STORAGE_KEY,
  type PersistedPomodoro,
  type PersistedTimerState,
  type PomodoroPhase,
  type TimerAction,
  type TimerActionMessage,
  type TimerInitializeMessage,
  type StoredReadingSession,
} from "./timer-state";

type ActionResult = { ok: true } | { ok: false; reason: string };

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `rt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

let queue = Promise.resolve();
let badgeTicker: ReturnType<typeof setInterval> | null = null;

export function initializeTimerBackground() {
  browser.runtime.onMessage.addListener((message: unknown) => {
    if (isTimerActionMessage(message)) {
      return serialize(() => handleAction(message.action));
    }
    if (isInitializeMessage(message)) {
      return serialize(async () => {
        await recoverTimerState();
        return { ok: true } satisfies ActionResult;
      });
    }
    return undefined;
  });

  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === TIMER_ALARM_NAME) {
      void serialize(handleTimerAlarm);
    }
  });

  browser.runtime.onInstalled.addListener(() => void serialize(recoverTimerState));
  browser.runtime.onStartup.addListener(() => void serialize(recoverTimerState));
  void serialize(recoverTimerState);
}

function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(() => operation());
  queue = result.then(() => undefined, () => undefined);
  return result;
}

function isTimerActionMessage(value: unknown): value is TimerActionMessage {
  return Boolean(
    value &&
      typeof value === "object" &&
      "kind" in value &&
      value.kind === TIMER_MESSAGE_KIND &&
      "action" in value,
  );
}

function isInitializeMessage(value: unknown): value is TimerInitializeMessage {
  return Boolean(
    value &&
      typeof value === "object" &&
      "kind" in value &&
      value.kind === TIMER_INITIALIZE_KIND,
  );
}

function migrateTimerState(stored: unknown): PersistedTimerState | null {
  if (!stored || typeof stored !== "object") return null;
  const candidate = stored as { version?: unknown };
  if (candidate.version === 1) return stored as PersistedTimerState;
  // Unknown/future versions fall back to a fresh state rather than crashing.
  return null;
}

async function readTimerState(): Promise<PersistedTimerState> {
  const stored = await browser.storage.local.get(TIMER_STATE_KEY);
  const migrated = migrateTimerState(stored[TIMER_STATE_KEY]);
  if (migrated) return migrated;

  const initialState = createInitialTimerState();
  await writeTimerState(initialState);
  return initialState;
}

async function writeTimerState(state: PersistedTimerState) {
  await browser.storage.local.set({ [TIMER_STATE_KEY]: state });
}

function isValidDuration(minutes: number) {
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 120;
}

function createSession(
  id: string | null,
  mode: StoredReadingSession["mode"],
  startedAtMs: number | null,
  endedAtMs: number,
  durationMs: number,
): StoredReadingSession | null {
  if (!id || startedAtMs === null || durationMs < 1_000) return null;
  return {
    id,
    mode,
    startedAtMs,
    endedAtMs,
    durationSeconds: Math.floor(durationMs / 1_000),
  };
}

function appendSession(state: PersistedTimerState, session: StoredReadingSession | null) {
  if (!session || state.sessions.some((saved) => saved.id === session.id)) return state.sessions;
  return [session, ...state.sessions].slice(0, MAX_SAVED_SESSIONS);
}

function getPomodoroDurationMs(pomodoro: PersistedPomodoro, phase = pomodoro.phase) {
  const minutes =
    phase === "focus"
      ? pomodoro.focusMinutes
      : phase === "shortBreak"
        ? pomodoro.shortBreakMinutes
        : pomodoro.longBreakMinutes;
  return minutes * 60_000;
}

function getNextPomodoroPhase(
  phase: PomodoroPhase,
  completedFocusSessions: number,
): { phase: PomodoroPhase; completedFocusSessions: number } {
  if (phase === "focus") {
    const nextCount = completedFocusSessions + 1;
    return {
      phase: nextCount % 4 === 0 ? "longBreak" : "shortBreak",
      completedFocusSessions: nextCount,
    };
  }

  return { phase: "focus", completedFocusSessions };
}

function transitionPomodoro(
  state: PersistedTimerState,
  nowMs: number,
  completedAtMs: number,
): { state: PersistedTimerState; completedPhase: PomodoroPhase; nextPhase: PomodoroPhase } {
  const current = state.pomodoro;
  const { phase: nextPhase, completedFocusSessions } = getNextPomodoroPhase(
    current.phase,
    current.completedFocusSessions,
  );
  const isFocusSession = current.phase === "focus";
  const completedSession = isFocusSession
    ? createSession(
        current.focusSessionId,
        "pomodoro",
        current.focusSessionStartedAtMs,
        completedAtMs,
        getPomodoroDurationMs(current, "focus"),
      )
    : null;
  const nextDurationMs = getPomodoroDurationMs(current, nextPhase);

  return {
    completedPhase: current.phase,
    nextPhase,
    state: {
      ...state,
      activeTimer: "pomodoro",
      sessions: appendSession(state, completedSession),
      pomodoro: {
        ...current,
        phase: nextPhase,
        status: "running",
        completedFocusSessions,
        remainingMs: nextDurationMs,
        deadlineMs: nowMs + nextDurationMs,
        focusSessionStartedAtMs: nextPhase === "focus" ? nowMs : null,
        focusSessionId: nextPhase === "focus" ? generateId() : null,
      },
    },
  };
}

async function handleAction(action: TimerAction): Promise<ActionResult> {
  const state = await readTimerState();
  const nowMs = Date.now();
  let nextState = state;
  let reason: string | null = null;

  switch (action.type) {
    case "countdown/set-duration": {
      if (!isValidDuration(action.minutes)) return { ok: false, reason: "invalid_duration" };
      if (state.countdown.status === "running" || state.countdown.status === "paused") {
        return { ok: false, reason: "timer_is_active" };
      }
      nextState = {
        ...state,
        countdown: {
          ...state.countdown,
          durationMinutes: action.minutes,
          status: "idle",
          remainingMs: action.minutes * 60_000,
          deadlineMs: null,
          sessionStartedAtMs: null,
        },
      };
      break;
    }
    case "countdown/start": {
      if (state.countdown.status === "running") break;
      const isResume = state.countdown.status === "paused";
      const remainingMs = isResume
        ? state.countdown.remainingMs
        : state.countdown.durationMinutes * 60_000;
      nextState = {
        ...state,
        activeTimer: "countdown",
        countdown: {
          ...state.countdown,
          status: "running",
          remainingMs,
          deadlineMs: nowMs + remainingMs,
          sessionStartedAtMs: isResume ? state.countdown.sessionStartedAtMs : nowMs,
        },
      };
      break;
    }
    case "countdown/pause": {
      if (state.countdown.status !== "running") break;
      const remainingMs = Math.max(0, (state.countdown.deadlineMs ?? nowMs) - nowMs);
      nextState = {
        ...state,
        countdown: { ...state.countdown, status: "paused", remainingMs, deadlineMs: null },
      };
      break;
    }
    case "countdown/stop": {
      if (state.countdown.status !== "running" && state.countdown.status !== "paused") break;
      const remainingMs =
        state.countdown.status === "running"
          ? Math.max(0, (state.countdown.deadlineMs ?? nowMs) - nowMs)
          : state.countdown.remainingMs;
      const totalMs = state.countdown.durationMinutes * 60_000;
      const session = createSession(
        state.countdown.sessionStartedAtMs ? generateId() : null,
        "timer",
        state.countdown.sessionStartedAtMs,
        nowMs,
        totalMs - remainingMs,
      );
      nextState = {
        ...state,
        activeTimer: state.activeTimer === "countdown" ? null : state.activeTimer,
        sessions: appendSession(state, session),
        countdown: {
          ...state.countdown,
          status: "stopped",
          remainingMs: totalMs,
          deadlineMs: null,
          sessionStartedAtMs: null,
        },
      };
      break;
    }
    case "countdown/reset": {
      if (
        state.countdown.status === "running" ||
        state.countdown.status === "paused" ||
        state.countdown.status === "stopped" ||
        state.countdown.status === "finished"
      ) {
        nextState = {
          ...state,
          activeTimer: state.activeTimer === "countdown" ? null : state.activeTimer,
          countdown: {
            ...state.countdown,
            status: "idle",
            remainingMs: state.countdown.durationMinutes * 60_000,
            deadlineMs: null,
            sessionStartedAtMs: null,
          },
        };
      }
      break;
    }
    case "stopwatch/start": {
      if (state.stopwatch.status === "running") break;
      const isResume = state.stopwatch.status === "paused";
      nextState = {
        ...state,
        activeTimer: "stopwatch",
        stopwatch: {
          ...state.stopwatch,
          status: "running",
          elapsedMs: isResume ? state.stopwatch.elapsedMs : 0,
          startedAtMs: nowMs,
          sessionStartedAtMs: isResume ? state.stopwatch.sessionStartedAtMs : nowMs,
          laps: isResume ? state.stopwatch.laps : [],
        },
      };
      break;
    }
    case "stopwatch/pause": {
      if (state.stopwatch.status !== "running") break;
      const elapsedMs =
        state.stopwatch.elapsedMs + Math.max(0, nowMs - (state.stopwatch.startedAtMs ?? nowMs));
      nextState = {
        ...state,
        stopwatch: { ...state.stopwatch, status: "paused", elapsedMs, startedAtMs: null },
      };
      break;
    }
    case "stopwatch/stop": {
      if (state.stopwatch.status !== "running" && state.stopwatch.status !== "paused") break;
      const elapsedMs =
        state.stopwatch.status === "running"
          ? state.stopwatch.elapsedMs + Math.max(0, nowMs - (state.stopwatch.startedAtMs ?? nowMs))
          : state.stopwatch.elapsedMs;
      const session = createSession(
        state.stopwatch.sessionStartedAtMs ? generateId() : null,
        "stopwatch",
        state.stopwatch.sessionStartedAtMs,
        nowMs,
        elapsedMs,
      );
      nextState = {
        ...state,
        activeTimer: state.activeTimer === "stopwatch" ? null : state.activeTimer,
        sessions: appendSession(state, session),
        stopwatch: {
          ...state.stopwatch,
          status: "stopped",
          elapsedMs,
          startedAtMs: null,
          sessionStartedAtMs: null,
        },
      };
      break;
    }
    case "stopwatch/reset": {
      if (
        state.stopwatch.status === "running" ||
        state.stopwatch.status === "paused" ||
        state.stopwatch.status === "stopped"
      ) {
        nextState = {
          ...state,
          activeTimer: state.activeTimer === "stopwatch" ? null : state.activeTimer,
          stopwatch: {
            status: "idle",
            elapsedMs: 0,
            startedAtMs: null,
            sessionStartedAtMs: null,
            laps: [],
          },
        };
      }
      break;
    }
    case "stopwatch/lap": {
      if (state.stopwatch.status === "idle" || state.stopwatch.status === "stopped") break;
      const elapsedMs =
        state.stopwatch.status === "running"
          ? state.stopwatch.elapsedMs + Math.max(0, nowMs - (state.stopwatch.startedAtMs ?? nowMs))
          : state.stopwatch.elapsedMs;
      const previousTotalMs = state.stopwatch.laps.at(-1)?.totalMs ?? 0;
      nextState = {
        ...state,
        stopwatch: {
          ...state.stopwatch,
          elapsedMs: state.stopwatch.status === "paused" ? elapsedMs : state.stopwatch.elapsedMs,
          laps: [...state.stopwatch.laps, { totalMs: elapsedMs, lapMs: elapsedMs - previousTotalMs }],
        },
      };
      break;
    }
    case "pomodoro/set-focus":
    case "pomodoro/set-short-break":
    case "pomodoro/set-long-break": {
      if (!isValidDuration(action.minutes)) return { ok: false, reason: "invalid_duration" };
      if (state.pomodoro.status !== "idle") return { ok: false, reason: "timer_is_active" };
      const field =
        action.type === "pomodoro/set-focus"
          ? "focusMinutes"
          : action.type === "pomodoro/set-short-break"
            ? "shortBreakMinutes"
            : "longBreakMinutes";
      const updated = { ...state.pomodoro, [field]: action.minutes };
      if (field === "focusMinutes" && state.pomodoro.phase === "focus") {
        updated.remainingMs = action.minutes * 60_000;
      }
      nextState = { ...state, pomodoro: updated };
      break;
    }
    case "pomodoro/start": {
      if (state.pomodoro.status === "running") break;
      const isResume = state.pomodoro.status === "paused";
      const remainingMs = isResume
        ? state.pomodoro.remainingMs
        : getPomodoroDurationMs(state.pomodoro);
      const isStartingFocus = !isResume && state.pomodoro.phase === "focus";
      nextState = {
        ...state,
        activeTimer: "pomodoro",
        pomodoro: {
          ...state.pomodoro,
          status: "running",
          remainingMs,
          deadlineMs: nowMs + remainingMs,
          focusSessionStartedAtMs: isStartingFocus ? nowMs : state.pomodoro.focusSessionStartedAtMs,
          focusSessionId: isStartingFocus ? generateId() : state.pomodoro.focusSessionId,
        },
      };
      break;
    }
    case "pomodoro/pause": {
      if (state.pomodoro.status !== "running") break;
      const remainingMs = Math.max(0, (state.pomodoro.deadlineMs ?? nowMs) - nowMs);
      nextState = {
        ...state,
        pomodoro: { ...state.pomodoro, status: "paused", remainingMs, deadlineMs: null },
      };
      break;
    }
    case "pomodoro/stop": {
      if (state.pomodoro.status === "idle") break;
      const remainingMs =
        state.pomodoro.status === "running"
          ? Math.max(0, (state.pomodoro.deadlineMs ?? nowMs) - nowMs)
          : state.pomodoro.remainingMs;
      const partialFocus =
        state.pomodoro.phase === "focus"
          ? createSession(
              state.pomodoro.focusSessionId,
              "pomodoro",
              state.pomodoro.focusSessionStartedAtMs,
              nowMs,
              getPomodoroDurationMs(state.pomodoro, "focus") - remainingMs,
            )
          : null;
      const pomodoro = createInitialTimerState().pomodoro;
      nextState = {
        ...state,
        activeTimer: state.activeTimer === "pomodoro" ? null : state.activeTimer,
        sessions: appendSession(state, partialFocus),
        pomodoro: { ...pomodoro, focusMinutes: state.pomodoro.focusMinutes, remainingMs: state.pomodoro.focusMinutes * 60_000 },
      };
      break;
    }
  }

  if (reason) return { ok: false, reason };
  if (nextState !== state) await writeTimerState(nextState);
  await syncTimerAlarm(nextState);
  await updateBadge(nextState, nowMs);
  return { ok: true };
}

async function finishCountdown(state: PersistedTimerState, nowMs: number) {
  const countdown = state.countdown;
  const completedAtMs = countdown.deadlineMs ?? nowMs;
  const session = createSession(
    countdown.sessionStartedAtMs ? generateId() : null,
    "timer",
    countdown.sessionStartedAtMs,
    completedAtMs,
    countdown.durationMinutes * 60_000,
  );
  const nextState: PersistedTimerState = {
    ...state,
    activeTimer: state.activeTimer === "countdown" ? null : state.activeTimer,
    sessions: appendSession(state, session),
    countdown: {
      ...countdown,
      status: "finished",
      remainingMs: 0,
      deadlineMs: null,
      sessionStartedAtMs: null,
    },
  };
  await writeTimerState(nextState);
  return nextState;
}

async function runExpiredTimers(state: PersistedTimerState, nowMs: number) {
  let nextState = state;
  let completedPomodoro: { completedPhase: PomodoroPhase; nextPhase: PomodoroPhase } | null = null;

  if (
    nextState.countdown.status === "running" &&
    (nextState.countdown.deadlineMs ?? Infinity) <= nowMs
  ) {
    nextState = await finishCountdown(nextState, nowMs);
  }

  if (
    nextState.pomodoro.status === "running" &&
    (nextState.pomodoro.deadlineMs ?? Infinity) <= nowMs
  ) {
    const transition = transitionPomodoro(nextState, nowMs, nextState.pomodoro.deadlineMs ?? nowMs);
    nextState = transition.state;
    await writeTimerState(nextState);
    completedPomodoro = {
      completedPhase: transition.completedPhase,
      nextPhase: transition.nextPhase,
    };
  }

  await syncTimerAlarm(nextState);

  if (completedPomodoro) {
    await showPomodoroNotification(completedPomodoro.completedPhase, completedPomodoro.nextPhase);
  }

  await updateBadge(nextState, nowMs);
  return nextState;
}

async function handleTimerAlarm() {
  await runExpiredTimers(await readTimerState(), Date.now());
}

async function recoverTimerState() {
  await runExpiredTimers(await readTimerState(), Date.now());
}

async function syncTimerAlarm(state: PersistedTimerState) {
  const deadlines = [
    state.countdown.status === "running" ? state.countdown.deadlineMs : null,
    state.pomodoro.status === "running" ? state.pomodoro.deadlineMs : null,
  ].filter((deadline): deadline is number => typeof deadline === "number");

  if (deadlines.length === 0) {
    await browser.alarms.clear(TIMER_ALARM_NAME);
    return;
  }

  await browser.alarms.create(TIMER_ALARM_NAME, { when: Math.min(...deadlines) });
}

async function showPomodoroNotification(completedPhase: PomodoroPhase, nextPhase: PomodoroPhase) {
  try {
    const stored = await browser.storage.local.get(USER_SETTINGS_STORAGE_KEY);
    const userSettings = stored[USER_SETTINGS_STORAGE_KEY] as { notificationsEnabled?: boolean } | undefined;
    if (userSettings?.notificationsEnabled === false) return;
  } catch (error) {
    console.debug("[ReadTrack] user settings unavailable", error);
  }

  const title = completedPhase === "focus" ? "Focus session complete" : "Break complete";
  const message =
    nextPhase === "focus"
      ? "Your break is over. Time to focus again."
      : nextPhase === "longBreak"
        ? "Great work. Your long break starts now."
        : "Take a short break. Your next focus session starts now.";

  try {
    await browser.notifications.create(`readtrack-pomodoro-${Date.now()}`, {
      type: "basic",
      iconUrl: browser.runtime.getURL("/icon-128.png"),
      title,
      message,
      priority: 1,
    });
  } catch (error) {
    console.debug("[ReadTrack] notification failed", error);
  }
}

// NOTE: MV3 service workers are terminated when idle (~30s). setInterval
// stops on termination, so in production the badge refreshes on the next
// wake (alarm/message) rather than every second. True 1s updates require an
// offscreen document or accepting 1-min alarm granularity.
function ensureBadgeTicker() {
  if (badgeTicker !== null) return;
  badgeTicker = setInterval(() => {
    void serialize(async () => {
      const nextState = await runExpiredTimers(await readTimerState(), Date.now());
      await updateBadge(nextState, Date.now());
    });
  }, 1000);
}

function stopBadgeTicker() {
  if (badgeTicker !== null) {
    clearInterval(badgeTicker);
    badgeTicker = null;
  }
}

interface RunningTimer {
  key: string;
  label: string;
  remainingMs: number;
  elapsed: boolean;
}

function collectRunningTimers(state: PersistedTimerState, nowMs: number): RunningTimer[] {
  const running: RunningTimer[] = [];
  if (state.countdown.status === "running" && typeof state.countdown.deadlineMs === "number") {
    running.push({
      key: "countdown",
      label: "Timer",
      remainingMs: Math.max(0, state.countdown.deadlineMs - nowMs),
      elapsed: false,
    });
  }
  if (state.pomodoro.status === "running" && typeof state.pomodoro.deadlineMs === "number") {
    running.push({
      key: "pomodoro",
      label: "Pomodoro",
      remainingMs: Math.max(0, state.pomodoro.deadlineMs - nowMs),
      elapsed: false,
    });
  }
  if (state.stopwatch.status === "running") {
    running.push({
      key: "stopwatch",
      label: "Stopwatch",
      remainingMs:
        state.stopwatch.elapsedMs +
        Math.max(0, nowMs - (state.stopwatch.startedAtMs ?? nowMs)),
      elapsed: true,
    });
  }
  return running;
}

async function updateBadge(state: PersistedTimerState, nowMs: number) {
  try {
    const running = collectRunningTimers(state, nowMs);

    if (running.length === 0) {
      await browser.action?.setBadgeText?.({ text: "" });
      await browser.action?.setTitle?.({ title: "ReadTrack" });
      stopBadgeTicker();
      return;
    }

    // Chrome badges hold ~4 characters, so show the primary (first running)
    // timer on the icon and list every running timer's time in the hover title.
    const current = running[0];
    const totalSeconds = Math.max(0, Math.ceil(current.remainingMs / 1000));
    const badgeText = totalSeconds >= 60 ? `${Math.ceil(totalSeconds / 60)}m` : `${totalSeconds}s`;
    await browser.action?.setBadgeText?.({ text: badgeText });
    await browser.action?.setBadgeBackgroundColor?.({ color: "#7c3aed" });

    if (running.length === 1) {
      const clock = formatClock(totalSeconds);
      const title = current.elapsed ? `ReadTrack - ${clock} elapsed` : `ReadTrack - ${clock} remaining`;
      await browser.action?.setTitle?.({ title });
    } else {
      const parts = running.map((timer) => {
        const seconds = Math.max(0, Math.ceil(timer.remainingMs / 1000));
        const clock = formatClock(seconds);
        return timer.elapsed ? `${timer.label} ${clock} elapsed` : `${timer.label} ${clock} remaining`;
      });
      await browser.action?.setTitle?.({ title: `ReadTrack - ${parts.join(" | ")}` });
    }

    ensureBadgeTicker();
  } catch (error) {
    console.debug("[ReadTrack] badge update failed", error);
  }
}
