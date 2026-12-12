import React, { Component, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { PopupApp } from "./PopupApp";
import "./tailwind.css";

class PopupErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ReadTrack] popup crashed", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[600px] w-[400px] items-center justify-center bg-[#0b0d1e] text-sm text-[#aab3cb]">
          Something went wrong. Close and reopen the popup.
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("ReadTrack popup root element is missing.");
}

createRoot(rootElement).render(
  <React.StrictMode>
    <PopupErrorBoundary>
      <PopupApp />
    </PopupErrorBoundary>
  </React.StrictMode>,
);
