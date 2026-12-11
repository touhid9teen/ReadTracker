import React from "react";
import { createRoot } from "react-dom/client";
import { PopupApp } from "./PopupApp";
import "./style.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("ReadTrack popup root element is missing.");
}

createRoot(rootElement).render(
  <React.StrictMode>
    <PopupApp />
  </React.StrictMode>,
);
