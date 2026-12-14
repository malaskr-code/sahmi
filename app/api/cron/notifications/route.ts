import { createHash, timingSafeEqual } from "node:crypto";
import { connectDB } from "@/lib/db";
import { sendGiftGrewNotifications, sendOccasionReminders } from "@/lib/notification-jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("CRON_SECRET is not set; refusing to run the notification cron.");
    return false;
  }
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${secret}`));
}

// Daily job (see vercel.json): occasion gift reminders and "your gift grew" notifications.
export async function GET(request: Request) {
  if (!authorized(request)) return Response.json({ ok: false, code: "unauthorized" }, { status: 401, headers: noStore });
  // Outside production, ?now=<ISO date> lets the job be tested against a chosen day.
  const nowParam = process.env.NODE_ENV === "production" ? null : new URL(request.url).searchParams.get("now");
  const now = nowParam ? new Date(nowParam) : new Date();
  if (Number.isNaN(now.getTime())) return Response.json({ ok: false, code: "invalidRequest" }, { status: 400, headers: noStore });
  try {
    await connectDB();
    const occasions = await sendOccasionReminders(now);
    const giftGrew = await sendGiftGrewNotifications(now);
    return Response.json({ ok: true, now: now.toISOString(), occasions, giftGrew }, { headers: noStore });
  } catch (error) {
    console.error("Notification cron failed.", error instanceof Error ? error.message : "unknown");
    return Response.json({ ok: false, code: "serverError" }, { status: 500, headers: noStore });
  }
}
