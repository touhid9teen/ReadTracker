import bcrypt from "bcryptjs";
import { registerUserSchema } from "@readtrack/shared";
import { allowAuthAttempt } from "../../../../lib/auth-rate-limit";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = registerUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "invalid_input", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  if (!(await allowAuthAttempt(request, "register"))) {
    return Response.json({ error: "too_many_requests" }, { status: 429 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  try {
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        settings: { create: {} },
      },
      select: { id: true, name: true, email: true },
    });

    return Response.json({ user }, { status: 201 });
  } catch (error) {
    if (isUniqueEmailError(error)) {
      return Response.json({ error: "email_already_registered" }, { status: 409 });
    }
    return Response.json({ error: "registration_unavailable" }, { status: 503 });
  }
}

function isUniqueEmailError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}
