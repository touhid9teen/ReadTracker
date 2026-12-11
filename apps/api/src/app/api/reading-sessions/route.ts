import { createReadingSessionsSchema } from "@readtrack/shared";
import type { NextRequest } from "next/server";
import { prisma } from "../../../lib/prisma";
import { getExtensionUser } from "../../../lib/auth-token";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await getExtensionUser(request);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const query = request.nextUrl.searchParams;
  const requestedLimit = Number(query.get("limit") ?? 50);
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
    return Response.json({ error: "invalid_limit" }, { status: 400 });
  }
  const limit = Math.min(requestedLimit, 100);
  const cursorId = query.get("cursor");
  if (cursorId && !isUuid(cursorId)) return Response.json({ error: "invalid_cursor" }, { status: 400 });

  if (cursorId) {
    const cursor = await prisma.readingSession.findFirst({
      where: { id: cursorId, userId: user.id },
      select: { id: true },
    });
    if (!cursor) return Response.json({ error: "invalid_cursor" }, { status: 400 });
  }

  const sessions = await prisma.readingSession.findMany({
    where: { userId: user.id },
    orderBy: [{ endedAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
  });
  const hasMore = sessions.length > limit;
  const page = hasMore ? sessions.slice(0, limit) : sessions;

  return Response.json({
    sessions: page,
    nextCursor: hasMore ? page.at(-1)?.id ?? null : null,
  });
}

export async function POST(request: NextRequest) {
  const user = await getExtensionUser(request);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = createReadingSessionsSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "invalid_input", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const incoming = parsed.data.sessions;
  const ids = incoming.map((session) => session.id);
  const existing = await prisma.readingSession.findMany({
    where: { id: { in: ids } },
    select: { id: true, userId: true },
  });
  if (existing.some((session) => session.userId !== user.id)) {
    return Response.json({ error: "session_id_conflict" }, { status: 409 });
  }

  const result = await prisma.readingSession.createMany({
    data: incoming.map((session) => {
      const startedAt = new Date(session.startedAt);
      const endedAt = new Date(session.endedAt);
      return {
        id: session.id,
        userId: user.id,
        startedAt,
        endedAt,
        durationSeconds: session.durationSeconds,
        mode: session.mode,
      };
    }),
    skipDuplicates: true,
  });

  return Response.json({ accepted: incoming.length, created: result.count }, { status: 201 });
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
