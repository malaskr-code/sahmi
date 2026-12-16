import { connectDB } from "@/lib/db";
import { authError, authSuccess, readAuthBody, sameOrigin } from "@/lib/auth-response";
import { CONTACT_LIMIT_PER_HOUR, clientIpHash, isHoneypotFilled, validateContact } from "@/lib/contact";
import ContactMessage from "@/models/ContactMessage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return authError("forbidden", 403, request);
  try {
    const body = await readAuthBody(request);
    if (!body) return authError("invalidRequest", 400, request);
    if (isHoneypotFilled(body)) return authSuccess({ success: true });
    const fields = validateContact(body);
    if (!fields) return authError("invalidRequest", 400, request);
    const ipHash = clientIpHash(request);
    await connectDB();
    const recent = await ContactMessage.countDocuments({ ipHash, createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) } });
    if (recent >= CONTACT_LIMIT_PER_HOUR) return authError("tooManyRequests", 429, request);
    await ContactMessage.create({ ...fields, ipHash });
    return authSuccess({ success: true }, 201);
  } catch {
    return authError("serverError", 500, request);
  }
}
