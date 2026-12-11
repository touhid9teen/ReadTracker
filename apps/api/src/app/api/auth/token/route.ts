import { credentialsSchema } from "@readtrack/shared";
import { encode } from "next-auth/jwt";
import { authenticateCredentials } from "../../../../lib/auth-credentials";
import { EXTENSION_TOKEN_SALT, EXTENSION_TOKEN_TTL_SECONDS } from "../../../../lib/auth-token";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "invalid_input", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const authentication = await authenticateCredentials(parsed.data, request);
  if (authentication.rateLimited) {
    return Response.json({ error: "too_many_requests" }, { status: 429 });
  }
  const user = authentication.user;
  if (!user) {
    return Response.json({ error: "invalid_email_or_password" }, { status: 401 });
  }

  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    return Response.json({ error: "authentication_unavailable" }, { status: 503 });
  }

  const token = await encode({
    token: { sub: user.id, email: user.email, name: user.name },
    secret,
    salt: EXTENSION_TOKEN_SALT,
    maxAge: EXTENSION_TOKEN_TTL_SECONDS,
  });

  return Response.json({
    token,
    expiresAt: new Date(Date.now() + EXTENSION_TOKEN_TTL_SECONDS * 1_000).toISOString(),
    user,
  });
}
