import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "ReadTrack",
    description: "Track your reading time and build a focused reading habit.",
    permissions: ["alarms", "notifications", "storage"],
    action: {
      default_title: "ReadTrack",
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
