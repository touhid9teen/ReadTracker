import { initializeTimerBackground } from "../services/timer-background";

export default defineBackground(() => {
  initializeTimerBackground();
});
