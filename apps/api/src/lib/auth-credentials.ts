import bcrypt from "bcryptjs";
import { credentialsSchema } from "@readtrack/shared";
import { allowAuthAttempt } from "./auth-rate-limit";
import { prisma } from "./prisma";

const DUMMY_PASSWORD_HASH = bcrypt.hashSync("readtrack-placeholder-password", 12);

export interface AuthenticatedUser {
  id: string;
  name: string | null;
  email: string;
}

export async function authenticateCredentials(
  input: unknown,
  request: Request,
): Promise<{ user: AuthenticatedUser | null; rateLimited: boolean }> {
  const parsed = credentialsSchema.safeParse(input);
  if (!parsed.success) return { user: null, rateLimited: false };
  if (!(await allowAuthAttempt(request, "login"))) {
    return { user: null, rateLimited: true };
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true, passwordHash: true },
  });
  // Keep unknown-email failures on the same password-hash work path as bad passwords.
  const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const passwordMatches = await bcrypt.compare(parsed.data.password, passwordHash);

  if (!user || !user.passwordHash || !passwordMatches) {
    return { user: null, rateLimited: false };
  }
  return { user: { id: user.id, name: user.name, email: user.email }, rateLimited: false };
}
