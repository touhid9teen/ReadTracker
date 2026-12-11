import { auth } from "../../../../../auth";
import { createExtensionToken, EXTENSION_TOKEN_TTL_SECONDS } from "../../../../../lib/auth-token";

export const runtime = "nodejs";

export async function GET() {
  const redirectUri = process.env.AUTH_EXTENSION_REDIRECT_URL;
  if (!redirectUri) return new Response("Set AUTH_EXTENSION_REDIRECT_URL to enable extension sign-in.", { status: 503 });

  let callback: URL;
  try {
    callback = new URL(redirectUri);
  } catch {
    return new Response("AUTH_EXTENSION_REDIRECT_URL is invalid.", { status: 503 });
  }
  if (callback.protocol !== "https:" || !callback.hostname.endsWith(".chromiumapp.org")) {
    return new Response("AUTH_EXTENSION_REDIRECT_URL must be a Chrome identity redirect URL.", { status: 503 });
  }

  const session = await auth();
  if (!session?.user?.id) {
    const baseUrl = process.env.AUTH_URL ?? "http://localhost:3001";
    const signInUrl = new URL("/api/auth/signin", baseUrl);
    signInUrl.searchParams.set("callbackUrl", new URL("/api/auth/extension/complete", baseUrl).toString());
    return Response.redirect(signInUrl);
  }

  const token = await createExtensionToken({
    id: session.user.id,
    email: session.user.email ?? null,
    name: session.user.name ?? null,
  });
  callback.hash = new URLSearchParams({
    token,
    expiresIn: String(EXTENSION_TOKEN_TTL_SECONDS),
  }).toString();
  return Response.redirect(callback);
}
