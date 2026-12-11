import { z } from "zod";

export const readingModeSchema = z.enum(["timer", "stopwatch", "pomodoro"]);
export type ReadingMode = z.infer<typeof readingModeSchema>;

export const readingSessionStatusSchema = z.enum(["completed", "cancelled"]);
export type ReadingSessionStatus = z.infer<typeof readingSessionStatusSchema>;

export const createReadingSessionSchema = z.object({
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime(),
  durationSeconds: z.number().int().positive(),
  mode: readingModeSchema,
});
export type CreateReadingSessionInput = z.infer<typeof createReadingSessionSchema>;
