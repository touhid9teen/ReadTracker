import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function Popup() {
  return (
    <main className="min-h-[420px] w-[360px] bg-slate-950 p-5 text-slate-100">
      <header className="flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-violet-500/15 text-xl text-violet-300">
          ◧
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">ReadTrack</h1>
          <p className="text-xs text-slate-400">Read more. Worry less.</p>
        </div>
      </header>

      <nav aria-label="ReadTrack sections" className="mt-6 grid grid-cols-3 gap-2">
        {["Timer", "Pomodoro", "Stopwatch"].map((section, index) => (
          <button
            aria-current={index === 0 ? "page" : undefined}
            className={`rounded-lg px-2 py-2 text-xs font-medium ${
              index === 0
                ? "bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/30"
                : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            }`}
            key={section}
            type="button"
          >
            {section}
          </button>
        ))}
      </nav>

      <section className="mt-5 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 text-center">
        <p className="text-sm font-medium text-slate-300">Timer interface</p>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Timer controls and persistence are the next implementation phase.
        </p>
      </section>

      <footer className="mt-4 flex justify-between text-xs text-slate-500">
        <span>Statistics · History · Settings</span>
        <span>0.1.0</span>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Popup />
  </React.StrictMode>,
);
