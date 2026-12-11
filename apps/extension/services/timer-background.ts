import { browser } from "wxt/browser";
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
  type TimerMode,
  type TimerInitializeMessage,
  type StoredReadingSession,
} from "./timer-state";

type ActionResult = { ok: true } | { ok: false; reason: string };

let queue = Promise.resolve();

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
  const result = queue.then(operation, operation);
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

async function readTimerState(): Promise<PersistedTimerState> {
  const stored = await browser.storage.local.get(TIMER_STATE_KEY);
  const state = stored[TIMER_STATE_KEY] as PersistedTimerState | undefined;
  if (state?.version === 1) return state;

  const initialState = createInitialTimerState();
  await writeTimerState(initialState);
  return initialState;
}

async function writeTimerState(state: PersistedTimerState) {
  await browser.storage.local.set({ [TIMER_STATE_KEY]: state });
}

function isAnotherTimerActive(state: PersistedTimerState, requested: TimerMode) {
  return state.activeTimer !== null && state.activeTimer !== requested;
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
        focusSessionId: nextPhase === "focus" ? crypto.randomUUID() : null,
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
      if (state.activeTimer === "countdown") return { ok: false, reason: "timer_is_active" };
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
      if (isAnotherTimerActive(state, "countdown")) {
        reason = "another_timer_is_active";
        break;
      }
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
      if (state.activeTimer !== "countdown" || state.countdown.status !== "running") break;
      const remainingMs = Math.max(0, (state.countdown.deadlineMs ?? nowMs) - nowMs);
      nextState = {
        ...state,
        countdown: { ...state.countdown, status: "paused", remainingMs, deadlineMs: null },
      };
      break;
    }
    case "countdown/stop": {
      if (state.activeTimer !== "countdown") break;
      const remainingMs =
        state.countdown.status === "running"
          ? Math.max(0, (state.countdown.deadlineMs ?? nowMs) - nowMs)
          : state.countdown.remainingMs;
      const totalMs = state.countdown.durationMinutes * 60_000;
      const session = createSession(
        state.countdown.sessionStartedAtMs ? crypto.randomUUID() : null,
        "timer",
        state.countdown.sessionStartedAtMs,
        nowMs,
        totalMs - remainingMs,
      );
      nextState = {
        ...state,
        activeTimer: null,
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
        state.activeTimer === "countdown" ||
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
      if (isAnotherTimerActive(state, "stopwatch")) {
        reason = "another_timer_is_active";
        break;
      }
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
      if (state.activeTimer !== "stopwatch" || state.stopwatch.status !== "running") break;
      const elapsedMs =
        state.stopwatch.elapsedMs + Math.max(0, nowMs - (state.stopwatch.startedAtMs ?? nowMs));
      nextState = {
        ...state,
        stopwatch: { ...state.stopwatch, status: "paused", elapsedMs, startedAtMs: null },
      };
      break;
    }
    case "stopwatch/stop": {
      if (state.activeTimer !== "stopwatch") break;
      const elapsedMs =
        state.stopwatch.status === "running"
          ? state.stopwatch.elapsedMs + Math.max(0, nowMs - (state.stopwatch.startedAtMs ?? nowMs))
          : state.stopwatch.elapsedMs;
      const session = createSession(
        state.stopwatch.sessionStartedAtMs ? crypto.randomUUID() : null,
        "stopwatch",
        state.stopwatch.sessionStartedAtMs,
        nowMs,
        elapsedMs,
      );
      nextState = {
        ...state,
        activeTimer: null,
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
      if (state.activeTimer === "stopwatch" || state.stopwatch.status === "stopped") {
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
      if (state.activeTimer !== "stopwatch" || state.stopwatch.status === "stopped") break;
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
      if (state.activeTimer === "pomodoro") return { ok: false, reason: "timer_is_active" };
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
      if (isAnotherTimerActive(state, "pomodoro")) {
        reason = "another_timer_is_active";
        break;
      }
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
          focusSessionId: isStartingFocus ? crypto.randomUUID() : state.pomodoro.focusSessionId,
        },
      };
      break;
    }
    case "pomodoro/pause": {
      if (state.activeTimer !== "pomodoro" || state.pomodoro.status !== "running") break;
      const remainingMs = Math.max(0, (state.pomodoro.deadlineMs ?? nowMs) - nowMs);
      nextState = {
        ...state,
        pomodoro: { ...state.pomodoro, status: "paused", remainingMs, deadlineMs: null },
      };
      break;
    }
    case "pomodoro/stop": {
      if (state.activeTimer !== "pomodoro") break;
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
        activeTimer: null,
        sessions: appendSession(state, partialFocus),
        pomodoro: { ...pomodoro, focusMinutes: state.pomodoro.focusMinutes, remainingMs: state.pomodoro.focusMinutes * 60_000 },
      };
      break;
    }
  }

  if (reason) return { ok: false, reason };
  if (nextState !== state) await writeTimerState(nextState);
  await syncTimerAlarm(nextState);
  return { ok: true };
}

async function finishCountdown(state: PersistedTimerState, nowMs: number) {
  const countdown = state.countdown;
  const completedAtMs = countdown.deadlineMs ?? nowMs;
  const session = createSession(
    countdown.sessionStartedAtMs ? crypto.randomUUID() : null,
    "timer",
    countdown.sessionStartedAtMs,
    completedAtMs,
    countdown.durationMinutes * 60_000,
  );
  const nextState: PersistedTimerState = {
    ...state,
    activeTimer: null,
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
  await syncTimerAlarm(nextState);
}

async function handleTimerAlarm() {
  const state = await readTimerState();
  const nowMs = Date.now();

  if (state.activeTimer === "countdown" && state.countdown.status === "running") {
    if ((state.countdown.deadlineMs ?? 0) > nowMs) {
      await syncTimerAlarm(state);
      return;
    }
    await finishCountdown(state, nowMs);
    return;
  }

  if (state.activeTimer === "pomodoro" && state.pomodoro.status === "running") {
    const deadlineMs = state.pomodoro.deadlineMs ?? 0;
    if (deadlineMs > nowMs) {
      await syncTimerAlarm(state);
      return;
    }

    const transition = transitionPomodoro(state, nowMs, deadlineMs);
    await writeTimerState(transition.state);
    await syncTimerAlarm(transition.state);
    await showPomodoroNotification(transition.completedPhase, transition.nextPhase);
    return;
  }

  await browser.alarms.clear(TIMER_ALARM_NAME);
}

async function recoverTimerState() {
  const state = await readTimerState();
  const nowMs = Date.now();

  if (state.activeTimer === "countdown" && state.countdown.status === "running") {
    if ((state.countdown.deadlineMs ?? 0) <= nowMs) {
      await finishCountdown(state, nowMs);
      return;
    }
    await syncTimerAlarm(state);
    return;
  }

  if (state.activeTimer === "pomodoro" && state.pomodoro.status === "running") {
    const deadlineMs = state.pomodoro.deadlineMs ?? 0;
    if (deadlineMs <= nowMs) {
      const transition = transitionPomodoro(state, nowMs, deadlineMs);
      await writeTimerState(transition.state);
      await syncTimerAlarm(transition.state);
      await showPomodoroNotification(transition.completedPhase, transition.nextPhase);
      return;
    }
    await syncTimerAlarm(state);
    return;
  }

  await browser.alarms.clear(TIMER_ALARM_NAME);
}

async function syncTimerAlarm(state: PersistedTimerState) {
  const deadlineMs =
    state.activeTimer === "countdown" && state.countdown.status === "running"
      ? state.countdown.deadlineMs
      : state.activeTimer === "pomodoro" && state.pomodoro.status === "running"
        ? state.pomodoro.deadlineMs
        : null;

  if (deadlineMs === null) {
    await browser.alarms.clear(TIMER_ALARM_NAME);
    return;
  }

  await browser.alarms.create(TIMER_ALARM_NAME, { when: deadlineMs });
}

async function showPomodoroNotification(completedPhase: PomodoroPhase, nextPhase: PomodoroPhase) {
  try {
    const stored = await browser.storage.local.get(USER_SETTINGS_STORAGE_KEY);
    const userSettings = stored[USER_SETTINGS_STORAGE_KEY] as { notificationsEnabled?: boolean } | undefined;
    if (userSettings?.notificationsEnabled === false) return;
  } catch {
    // Keep the existing default notification behavior if local settings are unavailable.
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
  } catch {
    // The timer should keep running even if desktop notifications are unavailable.
  }
}
