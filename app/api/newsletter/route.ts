import { NextRequest, NextResponse } from "next/server";
import { verifyTurnstile, clientIp } from "@/lib/turnstile";

// Footer-inschrijving (vacature-alerts / nieuwsbrief) -> dashboard, pagina
// Online > Inschrijvingen. Het dashboard valideert en dedupliceert op e-mail.
const DASHBOARD_URL =
  process.env.DASHBOARD_NEWSLETTER_URL ??
  "https://q4s-dashboard-eta.vercel.app/api/public/nieuwsbrief";

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { email, alerts, newsletter, turnstileToken, _gotcha } = body;
  if (typeof _gotcha === "string" && _gotcha) return NextResponse.json({ ok: true });

  const verification = await verifyTurnstile(turnstileToken as string, clientIp(req));
  if (!verification.ok) {
    return NextResponse.json({ error: verification.error }, { status: verification.status });
  }
  if (typeof email !== "string" || !email.includes("@") || (!alerts && !newsletter)) {
    return NextResponse.json({ error: "Required fields are missing" }, { status: 400 });
  }

  try {
    const res = await fetch(DASHBOARD_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, alerts: !!alerts, nieuwsbrief: !!newsletter }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[newsletter] dashboard", res.status, await res.text().catch(() => ""));
      return NextResponse.json({ error: "Signup failed" }, { status: res.status === 400 ? 400 : 502 });
    }
  } catch (err) {
    console.error("[newsletter] dashboard unreachable", err);
    return NextResponse.json({ error: "Signup failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
