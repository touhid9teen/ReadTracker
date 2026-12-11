import type { NextRequest } from "next/server";
import { getExtensionUser } from "../../../../lib/auth-token";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await getExtensionUser(request);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  return Response.json({ user });
}
