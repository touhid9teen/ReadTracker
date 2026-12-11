import type { SVGProps } from "react";

export type IconName =
  | "book"
  | "timer"
  | "tomato"
  | "stopwatch"
  | "chart"
  | "history"
  | "settings"
  | "target"
  | "bell"
  | "cloud"
  | "sparkle"
  | "user"
  | "close";

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  const shared = {
    "aria-hidden": true as const,
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.8,
    viewBox: "0 0 24 24",
    ...props,
  };

  switch (name) {
    case "book":
      return <svg {...shared}><path d="M12 6.5c-2.1-2-5.2-2-8-1.5v13c2.8-.5 5.9-.5 8 1.5m0-13c2.1-2 5.2-2 8-1.5v13c-2.8-.5-5.9-.5-8 1.5m0-13v13" /></svg>;
    case "timer":
      return <svg {...shared}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M9 2h6m-3 0v3m6.7 2.3 1.4-1.4" /></svg>;
    case "tomato":
      return <svg {...shared}><path d="M12 7c-4.5-2.2-8 1.5-8 6a8 8 0 0 0 16 0c0-4.5-3.5-8.2-8-6Z" /><path d="M12 7c0-2 1.5-3.5 4-4-0.2 2-1.1 3.4-3 4m-1 0c-1.4-1.7-3.2-2.3-5.2-2.1 1.1 1.7 2.5 2.5 4.7 2.5" /></svg>;
    case "stopwatch":
      return <svg {...shared}><circle cx="12" cy="14" r="7.5" /><path d="M12 10v4l2.5 1.5M9 2h6m-3 0v4m6.5 1.5 1.5-1.5" /></svg>;
    case "chart":
      return <svg {...shared}><path d="M4 19V5m0 14h17M8 15v-3m5 3V8m5 7V5" /></svg>;
    case "history":
      return <svg {...shared}><path d="M3.5 12a8.5 8.5 0 1 0 2.2-5.7L3.5 8.5M3.5 4.5v4h4M12 7v5l3 2" /></svg>;
    case "settings":
      return <svg {...shared}><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.4-.5a7.9 7.9 0 0 1-1.5.9l-.2 1.5h-2.4l-.3-1.5a7.9 7.9 0 0 1-1.6-.9l-1.4.5-1.2-2.1 1.2-.9a8 8 0 0 1 0-1.8l-1.2-.9 1.2-2.1 1.4.5a7.9 7.9 0 0 1 1.6-.9l.3-1.5h2.4l.2 1.5a7.9 7.9 0 0 1 1.5.9l1.4-.5 1.2 2.1-1.2.9a8 8 0 0 1 0 1.7Z" /></svg>;
    case "target":
      return <svg {...shared}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /><path d="m12 12 7-7m-2 0h2v2" /></svg>;
    case "bell":
      return <svg {...shared}><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" /></svg>;
    case "cloud":
      return <svg {...shared}><path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9Z" /><path d="M12 11v7m-3-3 3 3 3-3" /></svg>;
    case "sparkle":
      return <svg {...shared}><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" /></svg>;
    case "user":
      return <svg {...shared}><circle cx="12" cy="8" r="3.5" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></svg>;
    case "close":
      return <svg {...shared}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  }
}
