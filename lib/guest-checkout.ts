import { createHash, randomBytes } from "node:crypto";
import { normalizeKuwaitPhone } from "@/lib/auth-validation";

// Booths share one public IP, so this is per hour per IP and generous on purpose.
export const GUEST_CHECKOUT_LIMIT_PER_HOUR = 30;
export const GUEST_ORDER_COOKIE = "__Host-sahmi-guest-order";
export const GUEST_ORDER_COOKIE_SECONDS = 24 * 60 * 60;

export type GuestDetails = { name: string; phone: string };

export function validateGuest(input: unknown): GuestDetails | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  const name = typeof raw.name === "string" ? raw.name.trim().replace(/\s+/g, " ") : "";
  const phone = normalizeKuwaitPhone(raw.phone);
  if (name.length < 2 || name.length > 80 || !phone) return null;
  return { name, phone };
}

// The token only lives in the guest's httpOnly cookie; the order stores its hash.
export function createGuestOrderToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashGuestOrderToken(token) };
}

export function hashGuestOrderToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function guestTokenFromRequest(request: Request) {
  const entry = request.headers.get("cookie")?.split(";").map(value => value.trim()).find(value => value.startsWith(`${GUEST_ORDER_COOKIE}=`));
  const token = entry?.slice(GUEST_ORDER_COOKIE.length + 1) ?? "";
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

export function guestOrderCookie(token: string) {
  return `${GUEST_ORDER_COOKIE}=${token}; Path=/; Max-Age=${GUEST_ORDER_COOKIE_SECONDS}; HttpOnly; Secure; SameSite=Lax`;
}
