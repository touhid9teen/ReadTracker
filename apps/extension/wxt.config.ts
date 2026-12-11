import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "ReadTrack",
    description: "Track your reading time and build a focused reading habit.",
    permissions: ["alarms", "identity", "notifications", "storage"],
    host_permissions: ["http://localhost:3001/*"],
    action: {
      default_title: "ReadTrack",
      default_icon: "icon-128.png",
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
