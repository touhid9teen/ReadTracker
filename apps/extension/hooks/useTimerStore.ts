import { useCallback, useEffect, useState } from "react";
import { browser } from "wxt/browser";
import {
  createInitialTimerState,
  TIMER_INITIALIZE_KIND,
  TIMER_MESSAGE_KIND,
  TIMER_STATE_KEY,
  type PersistedTimerState,
  type TimerAction,
} from "../services/timer-state";

export interface TimerStore {
  state: PersistedTimerState;
  nowMs: number;
  ready: boolean;
  dispatch: (action: TimerAction) => Promise<boolean>;
}

export function useTimerStore(): TimerStore {
  const [state, setState] = useState(createInitialTimerState);
  const [nowMs, setNowMs] = useState(Date.now());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let receivedStorageUpdate = false;

    const handleStorageChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string,
    ) => {
      if (areaName !== "local" || !(TIMER_STATE_KEY in changes)) return;
      receivedStorageUpdate = true;
      const nextState = changes[TIMER_STATE_KEY]?.newValue as PersistedTimerState | undefined;
      if (nextState?.version === 1) setState(nextState);
      setReady(true);
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    void browser.storage.local
      .get(TIMER_STATE_KEY)
      .then((stored) => {
        if (!isMounted) return;
        const savedState = stored[TIMER_STATE_KEY] as PersistedTimerState | undefined;
        if (!receivedStorageUpdate && savedState?.version === 1) setState(savedState);
        setReady(true);
        if (!savedState) {
          void browser.runtime.sendMessage({ kind: TIMER_INITIALIZE_KIND }).catch(() => undefined);
        }
      })
      .catch(() => {
        if (isMounted) setReady(true);
      });

    return () => {
      isMounted = false;
      browser.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const hasRunningTimer =
    (state.activeTimer === "countdown" && state.countdown.status === "running") ||
    (state.activeTimer === "stopwatch" && state.stopwatch.status === "running") ||
    (state.activeTimer === "pomodoro" && state.pomodoro.status === "running");

  useEffect(() => {
    if (!hasRunningTimer) return;
    const intervalId = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(intervalId);
  }, [hasRunningTimer]);

  const dispatch = useCallback(async (action: TimerAction) => {
    try {
      const result = (await browser.runtime.sendMessage({
        kind: TIMER_MESSAGE_KIND,
        action,
      })) as { ok?: boolean } | undefined;
      return result?.ok === true;
    } catch {
      return false;
    }
  }, []);

  return { state, nowMs, ready, dispatch };
}
