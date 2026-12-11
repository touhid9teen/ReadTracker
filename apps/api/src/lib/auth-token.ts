import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { prisma } from "./prisma";

export const EXTENSION_TOKEN_SALT = "readtrack-extension-token-v1";
export const EXTENSION_TOKEN_TTL_SECONDS = 60 * 60 * 24;

export async function createExtensionToken(user: { id: string; email: string | null; name: string | null }) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");

  const { encode } = await import("next-auth/jwt");
  return encode({
    token: { sub: user.id, email: user.email, name: user.name },
    secret,
    salt: EXTENSION_TOKEN_SALT,
    maxAge: EXTENSION_TOKEN_TTL_SECONDS,
  });
}

export async function getExtensionUser(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;

  try {
    const token = await getToken({
      req: request,
      secret,
      salt: EXTENSION_TOKEN_SALT,
      cookieName: EXTENSION_TOKEN_SALT,
    });
    if (typeof token?.sub !== "string") return null;

    return await prisma.user.findUnique({
      where: { id: token.sub },
      select: { id: true, name: true, email: true },
    });
  } catch {
    return null;
  }
}
