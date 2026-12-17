import { normalizeKuwaitPhone } from "@/lib/auth-validation";

// Browser-safe guest rules shared by the Buy now sheet, checkout and the server (lib/guest-checkout.ts).
export const GUEST_DETAILS_KEY = "sahmi-guest-details";

export type GuestFieldErrors = { name?: "invalidName"; phone?: "invalidPhone" };

export function normalizeGuestName(value: unknown) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

export function checkGuestDetails(name: unknown, phone: unknown) {
  const cleanName = normalizeGuestName(name);
  const cleanPhone = normalizeKuwaitPhone(phone);
  const errors: GuestFieldErrors = {
    ...(cleanName.length < 2 || cleanName.length > 80 ? { name: "invalidName" as const } : {}),
    ...(!cleanPhone ? { phone: "invalidPhone" as const } : {}),
  };
  const details = !errors.name && cleanPhone ? { name: cleanName, phone: cleanPhone } : null;
  return { details, errors };
}

// Reads details saved by the Buy now sheet; anything malformed is ignored.
export function parseStoredGuestDetails(raw: string | null) {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { name?: unknown; phone?: unknown };
    return checkGuestDetails(value?.name, value?.phone).details;
  } catch { return null; }
}
