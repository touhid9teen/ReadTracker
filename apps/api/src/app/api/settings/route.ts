import { userSettingsSchema } from "@readtrack/shared";
import type { NextRequest } from "next/server";
import { getExtensionUser } from "../../../lib/auth-token";
import { prisma } from "../../../lib/prisma";

export const runtime = "nodejs";

const settingsSelect = {
  dailyGoalMinutes: true,
  pomodoroDuration: true,
  shortBreakDuration: true,
  longBreakDuration: true,
  notificationsEnabled: true,
  timeZone: true,
} as const;

export async function GET(request: NextRequest) {
  const user = await getExtensionUser(request);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const settings = await prisma.userSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id },
    update: {},
    select: settingsSelect,
  });
  return Response.json({ settings });
}

export async function PATCH(request: NextRequest) {
  const user = await getExtensionUser(request);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = userSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "invalid_input", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: parsed.data.timeZone }).format();
  } catch {
    return Response.json({ error: "invalid_time_zone" }, { status: 400 });
  }

  const settings = await prisma.userSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...parsed.data },
    update: parsed.data,
    select: settingsSelect,
  });
  return Response.json({ settings });
}
