import { createHash } from "node:crypto";
import { prisma } from "./prisma";

type AuthAction = "login" | "register";

const limits: Record<AuthAction, { attempts: number; windowMs: number }> = {
  login: { attempts: 10, windowMs: 15 * 60_000 },
  register: { attempts: 5, windowMs: 60 * 60_000 },
};

let callsSinceCleanup = 0;

export async function allowAuthAttempt(request: Request, action: AuthAction) {
  const now = new Date();
  if (++callsSinceCleanup >= 100) {
    callsSinceCleanup = 0;
    await prisma.authRateLimit.deleteMany({ where: { expiresAt: { lte: now } } });
  }

  const sourceIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const keyHash = createHash("sha256")
    .update(`readtrack-auth:${action}:${sourceIp}`)
    .digest("hex");
  const limit = limits[action];
  const windowStartedAt = new Date(now.getTime() - limit.windowMs);
  const expiresAt = new Date(now.getTime() + limit.windowMs);

  const rows = await prisma.$queryRaw<Array<{ attempts: number }>>`
    INSERT INTO "auth_rate_limits" ("keyHash", "attempts", "windowStartedAt", "expiresAt")
    VALUES (${keyHash}, 1, ${now}, ${expiresAt})
    ON CONFLICT ("keyHash") DO UPDATE SET
      "attempts" = CASE
        WHEN "auth_rate_limits"."windowStartedAt" <= ${windowStartedAt} THEN 1
        ELSE "auth_rate_limits"."attempts" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "auth_rate_limits"."windowStartedAt" <= ${windowStartedAt} THEN ${now}
        ELSE "auth_rate_limits"."windowStartedAt"
      END,
      "expiresAt" = ${expiresAt}
    RETURNING "attempts"
  `;

  return (rows[0]?.attempts ?? limit.attempts + 1) <= limit.attempts;
}
