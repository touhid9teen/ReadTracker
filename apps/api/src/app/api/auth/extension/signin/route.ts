import { NextRequest, NextResponse } from "next/server";
import { signIn } from "../../../../../auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const provider = request.nextUrl.searchParams.get("provider");
  const baseUrl = process.env.AUTH_URL ?? request.nextUrl.origin;
  const completeUrl = new URL("/api/auth/extension/complete", baseUrl).toString();

  if (provider !== "google" && provider !== "github") {
    const fallbackUrl = new URL("/api/auth/signin", baseUrl);
    fallbackUrl.searchParams.set("callbackUrl", completeUrl);
    return NextResponse.redirect(fallbackUrl);
  }

  const redirectUrl = await signIn(provider, {
    redirect: false,
    redirectTo: completeUrl,
  });
  return NextResponse.redirect(redirectUrl);
}
