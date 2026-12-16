import { createHmac } from "node:crypto";

export const CONTACT_LIMIT_PER_HOUR = 10;

export type ContactInput = { name: string; email: string; message: string };

// Returns the trimmed message, or null when any field is missing, too long or not a valid email.
export function validateContact(input: Record<string, unknown>): ContactInput | null {
  const text = (key: string) => typeof input[key] === "string" ? (input[key] as string).trim() : "";
  const fields = { name: text("name"), email: text("email"), message: text("message") };
  if (!fields.name || fields.name.length > 100) return null;
  if (fields.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return null;
  if (!fields.message || fields.message.length > 2000) return null;
  return fields;
}

// Bots fill every field, people never see this one.
export function isHoneypotFilled(input: Record<string, unknown>) {
  return typeof input._honey === "string" && input._honey.trim() !== "";
}

export function clientIpHash(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is missing.");
  return createHmac("sha256", secret).update(`contact:${ip}`).digest("hex");
}
