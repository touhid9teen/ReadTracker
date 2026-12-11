import { useEffect, useState } from "react";

export type StopwatchStatus = "idle" | "running" | "paused" | "stopped";

export interface StopwatchLap {
  totalMs: number;
  lapMs: number;
}

export interface StopwatchController {
  elapsedMs: number;
  laps: StopwatchLap[];
  status: StopwatchStatus;
  start: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
  addLap: () => void;
}

export function useStopwatch(): StopwatchController {
  const [status, setStatus] = useState<StopwatchStatus>("idle");
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [laps, setLaps] = useState<StopwatchLap[]>([]);

  const elapsedMs =
    status === "running" && startedAtMs !== null
      ? accumulatedMs + Math.max(0, nowMs - startedAtMs)
      : accumulatedMs;

  useEffect(() => {
    if (status !== "running") return;

    const intervalId = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(intervalId);
  }, [status]);

  function start() {
    if (status === "running") return;

    setStartedAtMs(Date.now());
    setNowMs(Date.now());
    setStatus("running");
  }

  function pause() {
    if (status !== "running" || startedAtMs === null) return;

    setAccumulatedMs(accumulatedMs + Math.max(0, Date.now() - startedAtMs));
    setStartedAtMs(null);
    setStatus("paused");
  }

  function stop() {
    if (status === "running" && startedAtMs !== null) {
      setAccumulatedMs(accumulatedMs + Math.max(0, Date.now() - startedAtMs));
    }

    setStartedAtMs(null);
    setStatus("stopped");
  }

  function reset() {
    setStatus("idle");
    setAccumulatedMs(0);
    setStartedAtMs(null);
    setNowMs(Date.now());
    setLaps([]);
  }

  function addLap() {
    if (status !== "running" && status !== "paused") return;

    const currentElapsedMs =
      status === "running" && startedAtMs !== null
        ? accumulatedMs + Math.max(0, Date.now() - startedAtMs)
        : elapsedMs;
    const previousTotalMs = laps.at(-1)?.totalMs ?? 0;
    setLaps([...laps, { totalMs: currentElapsedMs, lapMs: currentElapsedMs - previousTotalMs }]);
  }

  return { elapsedMs, laps, status, start, pause, stop, reset, addLap };
}
