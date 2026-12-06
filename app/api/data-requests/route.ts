import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/backend";

/** The data request form on the privacy policy page posts here; only the request's own fields go on */
export async function POST(request: Request) {
  if (!backendUrl) return NextResponse.json({ error: "The backend URL is not configured." }, { status: 503 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const pick = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : undefined);
    const response = await fetch(`${backendUrl}/api/data-requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: pick("name"),
        phone: pick("phone"),
        email: pick("email") || undefined,
        requestType: pick("requestType"),
        details: pick("details") || undefined,
      }),
      cache: "no-store",
    });
    return new NextResponse((await response.text()) || null, {
      status: response.status,
      headers: { "Content-Type": response.headers.get("content-type") ?? "application/json" },
    });
  } catch {
    return NextResponse.json({ error: "The backend could not be reached." }, { status: 502 });
  }
}
