import mongoose from "mongoose";
import { requestUser } from "@/lib/auth";
import { readAuthBody, sameOrigin } from "@/lib/auth-response";
import { connectDB } from "@/lib/db";
import { prepareGiftPriceQuote, startGiftCheckout, startTopupCheckout } from "@/lib/checkout-service";
import { PaymentError, paymentJson, paymentServerError } from "@/lib/payment-errors";
import { TapConfigurationError } from "@/lib/tap";
import { clientIpHash } from "@/lib/contact";
import { GUEST_CHECKOUT_LIMIT_PER_HOUR, guestOrderCookie, validateGuest } from "@/lib/guest-checkout";
import Order from "@/models/Order";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return paymentJson(request, 403, "invalidRequest");
  const user = await requestUser(request);
  const body = await readAuthBody(request);
  if (!body) return paymentJson(request, 400, "invalidRequest");
  // Without an account only gift quotes and guest gift checkout (card or demo code) are allowed.
  if (!user && body.action !== "quote" && body.action !== "gift") return paymentJson(request, 401, "unauthorized");

  try {
    await connectDB();
    const origin = new URL(request.url).origin;
    const langCode = request.headers.get("accept-language")?.toLowerCase().startsWith("ar") ? "ar" : "en";
    if (body.action === "quote") {
      return Response.json(
        { ok: true, ...await prepareGiftPriceQuote(user?.id ?? null, body) },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (body.action === "topup" && user) {
      const result = await startTopupCheckout(user, body.amount, origin, langCode);
      return Response.json({ ok: true, ...result }, { headers: { "Cache-Control": "no-store" } });
    }
    if (body.action === "gift") {
      let guest;
      if (!user) {
        const details = validateGuest(body.guest);
        if (!details) return paymentJson(request, 400, "invalidGuest");
        const ipHash = clientIpHash(request);
        const recent = await Order.countDocuments({ "guest.ipHash": ipHash, createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) } });
        if (recent >= GUEST_CHECKOUT_LIMIT_PER_HOUR) return paymentJson(request, 429, "tooManyRequests");
        guest = { ...details, ipHash };
      }
      const { guestToken, ...result } = await startGiftCheckout(user, body, origin, langCode, guest);
      const headers = new Headers({ "Cache-Control": "no-store" });
      if (guestToken) headers.append("Set-Cookie", guestOrderCookie(guestToken));
      return Response.json({
        ok: true,
        ...result,
        successUrl: result.url === null ? `/checkout/success?order_id=${encodeURIComponent(result.orderId)}` : null,
      }, { headers });
    }
    return paymentJson(request, 400, "invalidRequest");
  } catch (error) {
    if (error instanceof PaymentError) return paymentJson(request, error.status, error.code);
    if (error instanceof TapConfigurationError) return paymentJson(request, 503, "tapError");
    console.error("Unable to create a checkout session.", error instanceof Error ? error.name : "unknown");
    if (error instanceof mongoose.Error.ValidationError) return paymentJson(request, 400, "invalidRequest");
    return paymentServerError(request);
  }
}
