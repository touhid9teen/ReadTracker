import { useEffect, useState } from "react";
import { Brand } from "../../components/Brand";
import { Icon, type IconName } from "../../components/Icon";
import { PomodoroCard, StatisticsView, StopwatchCard, TimerCard } from "../../views/ReadTrackViews";
import { useTimerStore } from "../../hooks/useTimerStore";
import {
  createCountdownController,
  createPomodoroController,
  createStopwatchController,
} from "../../services/timer-controllers";
import { formatCompactDuration } from "../../services/timer-format";
import { useAuthStore } from "../../hooks/useAuthStore";
import { AccountView } from "../../views/AccountView";
import { readAuthToken } from "../../services/auth-client";
import { syncAndLoadReadingSessions } from "../../services/reading-session-sync";
import type { StoredReadingSession } from "../../services/timer-state";

type ToolId = "timer" | "pomodoro" | "stopwatch";

const TOOL_ORDER: ToolId[] = ["timer", "pomodoro", "stopwatch"];

const TOOL_META: Record<ToolId, { label: string; icon: IconName }> = {
  timer: { label: "Timer", icon: "timer" },
  pomodoro: { label: "Pomodoro", icon: "tomato" },
  stopwatch: { label: "Stopwatch", icon: "stopwatch" },
};

const TOOLS_STORAGE_KEY = "readtrack.visible-tools";

function readStoredTools(): ToolId[] {
  try {
    const stored = window.localStorage.getItem(TOOLS_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as unknown;
    if (!Array.isArray(parsed)) return [];
    return TOOL_ORDER.filter((tool) => parsed.includes(tool));
  } catch {
    return [];
  }
}

export function PopupApp() {
  const [view, setView] = useState<"tools" | "account">("tools");
  const [tools, setTools] = useState<ToolId[]>(readStoredTools);
  const timerStore = useTimerStore();
  const auth = useAuthStore();
  const [cloudHistory, setCloudHistory] = useState<{ userId: string; sessions: StoredReadingSession[] } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(TOOLS_STORAGE_KEY, JSON.stringify(tools));
    } catch {
      // The visible tools simply reset next time if storage is unavailable.
    }
  }, [tools]);

  useEffect(() => {
    let active = true;
    if (!auth.user || !timerStore.ready) {
      setCloudHistory(null);
      return () => { active = false; };
    }

    const userId = auth.user.id;
    const localSessions = timerStore.state.sessions;
    void readAuthToken().then((token) => {
      if (!token) return null;
      return syncAndLoadReadingSessions(token, localSessions);
    }).then((sessions) => {
      if (active && sessions) setCloudHistory({ userId, sessions });
    }).catch(() => undefined);

    return () => { active = false; };
  }, [auth.user?.id, timerStore.ready, timerStore.state.sessions]);

  const countdown = createCountdownController(timerStore);
  const stopwatch = createStopwatchController(timerStore);
  const pomodoro = createPomodoroController(timerStore);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayReadingSeconds = timerStore.state.sessions
    .filter((session) => session.endedAtMs >= todayStart.getTime())
    .reduce((total, session) => total + session.durationSeconds, 0);
  const todayReadingLabel =
    todayReadingSeconds > 0 ? formatCompactDuration(todayReadingSeconds) : "No sessions yet";

  const activeTools = new Set<ToolId>(tools);
  if (countdown.status !== "idle") activeTools.add("timer");
  if (pomodoro.status !== "idle") activeTools.add("pomodoro");
  if (stopwatch.status !== "idle") activeTools.add("stopwatch");
  const visibleTools = TOOL_ORDER.filter((tool) => activeTools.has(tool));
  const availableTools = TOOL_ORDER.filter((tool) => !activeTools.has(tool));

  function addTool(tool: ToolId) {
    setTools((current) => (current.includes(tool) ? current : [...current, tool]));
  }

  async function removeTool(tool: ToolId) {
    if (tool === "timer") {
      if (countdown.status === "running" || countdown.status === "paused") {
        await timerStore.dispatch({ type: "countdown/stop" });
      }
      await timerStore.dispatch({ type: "countdown/reset" });
    }

    if (tool === "stopwatch") {
      if (stopwatch.status === "running" || stopwatch.status === "paused") {
        await timerStore.dispatch({ type: "stopwatch/stop" });
      }
      await timerStore.dispatch({ type: "stopwatch/reset" });
    }

    if (tool === "pomodoro" && pomodoro.status !== "idle") {
      await timerStore.dispatch({ type: "pomodoro/stop" });
    }

    setTools((current) => current.filter((item) => item !== tool));
  }

  return (
    <main className="min-h-[600px] max-h-[600px] w-[400px] overflow-y-auto px-[18px] pb-[15px] pt-5 [scrollbar-color:rgba(130,143,180,0.35)_transparent] [scrollbar-width:thin] [background:radial-gradient(ellipse_at_0%_48%,rgba(61,87,161,0.07),transparent_38%),linear-gradient(160deg,rgba(15,19,35,0.98),rgba(9,12,23,0.99))]">
      <header className="mb-3 flex min-h-9 items-center justify-between">
        <Brand />
        <div className="flex items-center gap-1.5">
          <span className="rounded-full border border-[rgba(130,143,180,0.12)] bg-[rgba(20,25,44,0.6)] px-2 py-[3px] text-[9px] text-[#8f98b1]">
            Today <strong className="font-medium text-[#d3d7e7]">{todayReadingLabel}</strong>
          </span>
          <button
            aria-label={auth.user ? `Account: ${auth.user.name ?? auth.user.email}` : "Sign in or register"}
            aria-current={view === "account" ? "page" : undefined}
            className="grid size-[34px] cursor-pointer place-items-center rounded-[11px] border border-transparent bg-transparent p-0 text-[#8990a7] transition-colors duration-150 hover:border-[rgba(152,129,246,0.2)] hover:bg-[rgba(123,97,226,0.13)] hover:text-[#c8b9ff] aria-[current=page]:border-[rgba(152,129,246,0.2)] aria-[current=page]:bg-[rgba(123,97,226,0.13)] aria-[current=page]:text-[#c8b9ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] [&_svg]:size-[18px]"
            onClick={() => setView(view === "account" ? "tools" : "account")}
            type="button"
          >
            <Icon name="user" />
          </button>
        </div>
      </header>

      {view === "account" ? (
        <>
          <button
            className="mb-3 flex cursor-pointer items-center gap-1 rounded-lg border border-[rgba(130,143,180,0.14)] bg-[rgba(20,25,44,0.6)] px-2.5 py-1.5 text-[10px] text-[#aab3cb] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff]"
            onClick={() => setView("tools")}
            type="button"
          >
            ← Back to timers
          </button>
          <AccountView auth={auth} />
          {auth.user && (
            <div className="mt-5">
              <StatisticsView
                localSessions={timerStore.state.sessions}
                refreshKey={cloudHistory?.sessions.length ?? 0}
                userId={auth.user.id}
              />
            </div>
          )}
        </>
      ) : (
        <section className="min-h-[468px]">
          {availableTools.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {availableTools.map((tool) => (
                <button
                  className="flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-[rgba(148,132,240,0.3)] bg-[rgba(112,83,223,0.08)] px-2.5 py-1.5 text-[10px] text-[#c8bcf8] transition-colors duration-150 hover:bg-[rgba(123,97,226,0.16)] hover:text-[#e2daff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b8cff] [&_svg]:size-[13px]"
                  key={tool}
                  onClick={() => addTool(tool)}
                  type="button"
                >
                  <Icon name={TOOL_META[tool].icon} />
                  Add {TOOL_META[tool].label}
                </button>
              ))}
            </div>
          )}

          {visibleTools.length === 0 ? (
            <p className="mt-6 rounded-[16px] border border-dashed border-[rgba(136,147,183,0.18)] px-4 py-8 text-center text-[10px] leading-relaxed text-[#828ba6]">
              Add a timer above to start a reading session.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {visibleTools.includes("timer") && (
                <TimerCard onRemove={() => void removeTool("timer")} timer={countdown} />
              )}
              {visibleTools.includes("pomodoro") && (
                <PomodoroCard onRemove={() => void removeTool("pomodoro")} pomodoro={pomodoro} />
              )}
              {visibleTools.includes("stopwatch") && (
                <StopwatchCard onRemove={() => void removeTool("stopwatch")} stopwatch={stopwatch} />
              )}
            </div>
          )}
        </section>
      )}

      <footer className="flex justify-between px-0.5 pt-3 text-[9px] text-[#646d87]">
        <span>Read more. Worry less.</span>
        <span className="text-[#525b75] [font-variant-numeric:tabular-nums]">0.1.0</span>
      </footer>
    </main>
  );
}
