import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: () => {
    const configuredApiBaseUrl = import.meta.env.WXT_API_BASE_URL?.trim() || "http://localhost:3001";
    const apiUrl = new URL(configuredApiBaseUrl);
    if (apiUrl.pathname !== "/" || apiUrl.search || apiUrl.hash) {
      throw new Error("WXT_API_BASE_URL must contain only the API origin.");
    }
    return {
      name: "ReadTrack",
      description: "Track your reading time and build a focused reading habit.",
      permissions: ["alarms", "identity", "notifications", "storage"],
      host_permissions: [`${apiUrl.origin}/*`],
      action: {
        default_title: "ReadTrack",
        default_icon: "icon-128.png",
      },
    };
  },
  vite: (configEnv) => {
    const configuredApiBaseUrl = import.meta.env.WXT_API_BASE_URL?.trim() || "http://localhost:3001";
    const apiUrl = new URL(configuredApiBaseUrl);
    const isLoopback = apiUrl.hostname === "localhost"
      || apiUrl.hostname.endsWith(".localhost")
      || apiUrl.hostname === "[::1]"
      || /^127(?:\.\d{1,3}){0,3}$/.test(apiUrl.hostname);
    if (configEnv.command === "build" && configEnv.mode === "production" && (apiUrl.protocol !== "https:" || isLoopback)) {
      throw new Error("Set WXT_API_BASE_URL to your HTTPS API origin before building the extension for release.");
    }
    return { plugins: [tailwindcss()] };
  },
});
