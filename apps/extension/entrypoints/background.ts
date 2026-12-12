import { browser } from "wxt/browser";
import { initializeTimerBackground } from "../services/timer-background";

// WXT's dev-mode bootstrap calls browser.commands.onCommand, which is not
// available in every environment. Guard it so dev mode cannot crash startup.
if (!browser.commands || !browser.commands.onCommand || typeof browser.commands.onCommand.addListener !== "function") {
  (browser as { commands?: unknown }).commands = {
    onCommand: { addListener: () => undefined },
  };
}

export default defineBackground(() => {
  initializeTimerBackground();
});
