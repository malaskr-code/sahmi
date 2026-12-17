import { requestUser } from "@/lib/auth";
import { readAuthBody, sameOrigin } from "@/lib/auth-response";
import { completeCheckoutOrder, completeGuestCheckoutOrder, completePaidTapOrder } from "@/lib/checkout-service";
import { readGiftCardForBuyer, readGiftCardForGuestOrder } from "@/lib/gift-service";
import { guestTokenFromRequest } from "@/lib/guest-checkout";
import { PaymentError, paymentJson, paymentServerError } from "@/lib/payment-errors";
import { TapConfigurationError } from "@/lib/tap";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return paymentJson(request, 403, "invalidRequest");
  const user = await requestUser(request);
  const guestToken = user ? null : guestTokenFromRequest(request);
  if (!user && !guestToken) return paymentJson(request, 401, "unauthorized");
  const body = await readAuthBody(request);
  if (!body) return paymentJson(request, 400, "invalidRequest");
  const tapId = typeof body.tapId === "string" ? body.tapId : "";
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (!tapId && !orderId) return paymentJson(request, 400, "invalidRequest");

  try {
    if (!user) {
      // Guests must give the order id from their success URL and hold its cookie token.
      if (!orderId) return paymentJson(request, 400, "invalidRequest");
      const result = await completeGuestCheckoutOrder(guestToken!, orderId, tapId || undefined);
      const gift = result.giftId ? await readGiftCardForGuestOrder(result.giftId, result.orderId) : null;
      if (!gift) throw new PaymentError("sessionInvalid", 404);
      return Response.json({ ...result, gift, guest: true }, { headers: { "Cache-Control": "no-store" } });
    }
    const result = tapId
      ? await completePaidTapOrder(tapId, user.id, orderId || undefined)
      : await completeCheckoutOrder(orderId, user.id);
    const gift = result.giftId ? await readGiftCardForBuyer(result.giftId, user.id) : null;
    if (result.giftId && !gift) throw new PaymentError("sessionInvalid", 404);
    return Response.json({ ...result, gift }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof PaymentError) return paymentJson(request, error.status, error.code);
    if (error instanceof TapConfigurationError) return paymentJson(request, 503, "tapError");
    console.error("Unable to verify checkout completion.", error instanceof Error ? error.name : "unknown");
    return paymentServerError(request);
  }
}
