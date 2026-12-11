import { useEffect, useState } from "react";

export type CountdownStatus = "idle" | "running" | "paused" | "finished" | "stopped";

export interface CountdownController {
  durationMinutes: number;
  remainingSeconds: number;
  status: CountdownStatus;
  setDurationMinutes: (minutes: number) => void;
  start: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
}

const DEFAULT_DURATION_MINUTES = 25;
const MIN_DURATION_MINUTES = 1;
const MAX_DURATION_MINUTES = 180;

export function useCountdownTimer(): CountdownController {
  const [durationMinutes, setDurationMinutesState] = useState(DEFAULT_DURATION_MINUTES);
  const [status, setStatus] = useState<CountdownStatus>("idle");
  const [remainingMs, setRemainingMs] = useState(DEFAULT_DURATION_MINUTES * 60_000);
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
    if (status !== "running" || displayedRemainingMs > 0) return;

    setRemainingMs(0);
    setDeadlineMs(null);
    setStatus("finished");
  }, [displayedRemainingMs, status]);

  function setDurationMinutes(minutes: number) {
    if (!Number.isInteger(minutes)) return;
    if (minutes < MIN_DURATION_MINUTES || minutes > MAX_DURATION_MINUTES) return;

    setDurationMinutesState(minutes);
    setRemainingMs(minutes * 60_000);
    setDeadlineMs(null);
    setStatus("idle");
  }

  function start() {
    const nextRemainingMs =
      status === "paused" ? remainingMs : durationMinutes * 60_000;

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
    setStatus(nextRemainingMs === 0 ? "finished" : "paused");
  }

  function stop() {
    setRemainingMs(durationMinutes * 60_000);
    setDeadlineMs(null);
    setStatus("stopped");
  }

  function reset() {
    setRemainingMs(durationMinutes * 60_000);
    setDeadlineMs(null);
    setNowMs(Date.now());
    setStatus("idle");
  }

  return {
    durationMinutes,
    remainingSeconds: Math.ceil(displayedRemainingMs / 1_000),
    status,
    setDurationMinutes,
    start,
    pause,
    stop,
    reset,
  };
}
