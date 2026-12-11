import { z } from "zod";

export const readingModeSchema = z.enum(["timer", "stopwatch", "pomodoro"]);
export type ReadingMode = z.infer<typeof readingModeSchema>;

export const readingSessionStatusSchema = z.enum(["completed", "cancelled"]);
export type ReadingSessionStatus = z.infer<typeof readingSessionStatusSchema>;

export const createReadingSessionSchema = z.object({
  id: z.uuid(),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime(),
  durationSeconds: z.number().int().positive(),
  mode: readingModeSchema,
}).refine((session) => Date.parse(session.endedAt) > Date.parse(session.startedAt), {
  message: "The session end time must be after its start time.",
  path: ["endedAt"],
});
export type CreateReadingSessionInput = z.infer<typeof createReadingSessionSchema>;

export const createReadingSessionsSchema = z.object({
  sessions: z.array(createReadingSessionSchema).min(1).max(100),
}).refine((input) => new Set(input.sessions.map((session) => session.id)).size === input.sessions.length, {
  message: "Session IDs must be unique in a batch.",
  path: ["sessions"],
});
export type CreateReadingSessionsInput = z.infer<typeof createReadingSessionsSchema>;

export const analyticsRangeSchema = z.enum(["7d", "30d", "90d"]);
export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>;

export const userSettingsSchema = z.object({
  dailyGoalMinutes: z.number().int().min(1).max(1_440),
  pomodoroDuration: z.number().int().min(1).max(120),
  shortBreakDuration: z.number().int().min(1).max(120),
  longBreakDuration: z.number().int().min(1).max(120),
  notificationsEnabled: z.boolean(),
  timeZone: z.string().trim().min(1).max(64),
});
export type UserSettingsInput = z.infer<typeof userSettingsSchema>;
