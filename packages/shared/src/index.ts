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

const emailSchema = z.string().trim().toLowerCase().email().max(320);
const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password must be at most 72 characters.")
  .refine((password) => new TextEncoder().encode(password).length <= 72, {
    message: "Password must be at most 72 bytes.",
  });

export const credentialsSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export type CredentialsInput = z.infer<typeof credentialsSchema>;

export const registerUserSchema = credentialsSchema.extend({
  name: z.string().trim().min(1).max(100),
});
export type RegisterUserInput = z.infer<typeof registerUserSchema>;
