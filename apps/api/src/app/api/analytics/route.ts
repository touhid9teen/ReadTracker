import { analyticsRangeSchema } from "@readtrack/shared";
import type { NextRequest } from "next/server";
import { getExtensionUser } from "../../../lib/auth-token";
import { prisma } from "../../../lib/prisma";

export const runtime = "nodejs";

const RANGE_DAYS = { "7d": 7, "30d": 30, "90d": 90 } as const;
const STREAK_LOOKBACK_DAYS = 366;

interface DailyAggregate {
  date: string;
  readingSeconds: number;
  sessionCount: number;
}

export async function GET(request: NextRequest) {
  const user = await getExtensionUser(request);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const query = request.nextUrl.searchParams;
  const parsedRange = analyticsRangeSchema.safeParse(query.get("range") ?? "7d");
  if (!parsedRange.success) return Response.json({ error: "invalid_range" }, { status: 400 });

  const timeZone = query.get("timeZone") ?? "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
  } catch {
    return Response.json({ error: "invalid_time_zone" }, { status: 400 });
  }

  const today = localDateKey(new Date(), timeZone);
  const rangeDays = RANGE_DAYS[parsedRange.data];
  const rangeStart = shiftDate(today, -(rangeDays - 1));
  const streakStart = shiftDate(today, -(STREAK_LOOKBACK_DAYS - 1));
  const startAt = localMidnight(streakStart, timeZone);
  const endAt = localMidnight(shiftDate(today, 1), timeZone);

  const aggregates = await prisma.$queryRaw<DailyAggregate[]>`
    SELECT
      to_char(("endedAt" AT TIME ZONE ${timeZone})::date, 'YYYY-MM-DD') AS "date",
      COALESCE(SUM("durationSeconds"), 0)::int AS "readingSeconds",
      COUNT(*)::int AS "sessionCount"
    FROM "reading_sessions"
    WHERE "userId" = ${user.id}::uuid
      AND "status" = 'completed'::"ReadingSessionStatus"
      AND "endedAt" >= ${startAt}
      AND "endedAt" < ${endAt}
    GROUP BY 1
    ORDER BY 1 ASC
  `;

  const byDate = new Map(aggregates.map((day) => [day.date, day]));
  const range = Array.from({ length: rangeDays }, (_, index) => {
    const date = shiftDate(rangeStart, index);
    const aggregate = byDate.get(date);
    return {
      date,
      label: formatDateLabel(date, rangeDays),
      readingSeconds: aggregate?.readingSeconds ?? 0,
      sessionCount: aggregate?.sessionCount ?? 0,
    };
  });

  const currentStreakDays = getCurrentStreak(byDate, today);
  const settings = await prisma.userSettings.findUnique({
    where: { userId: user.id },
    select: { dailyGoalMinutes: true },
  });

  return Response.json({
    range: parsedRange.data,
    timeZone,
    totalReadingSeconds: range.reduce((total, day) => total + day.readingSeconds, 0),
    totalSessions: range.reduce((total, day) => total + day.sessionCount, 0),
    currentStreakDays,
    dailyGoalMinutes: settings?.dailyGoalMinutes ?? 180,
    days: range,
  });
}

function localDateKey(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDate(date: string, amount: number) {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + amount));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}

function localMidnight(date: string, timeZone: string) {
  const [year, month, day] = date.split("-").map(Number);
  const targetUtc = Date.UTC(year, month - 1, day);
  let candidateUtc = targetUtc;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(candidateUtc));
    const values = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
    const representedUtc = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
    const correction = targetUtc - representedUtc;
    candidateUtc += correction;
    if (correction === 0) break;
  }

  return new Date(candidateUtc);
}

function formatDateLabel(date: string, rangeDays: number) {
  const [year, month, day] = date.split("-").map(Number);
  const middayUtc = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("en-US", rangeDays === 7
    ? { timeZone: "UTC", weekday: "short" }
    : { timeZone: "UTC", month: "short", day: "numeric" }).format(middayUtc);
}

function getCurrentStreak(days: Map<string, DailyAggregate>, today: string) {
  let cursor = days.has(today) ? today : shiftDate(today, -1);
  let streak = 0;
  while (streak < STREAK_LOOKBACK_DAYS && days.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}
