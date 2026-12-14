import { Types } from "mongoose";
import Gift from "@/models/Gift";
import Holding from "@/models/Holding";
import Notification from "@/models/Notification";
import "@/models/Product"; // registers the model used by populate("product")
import User from "@/models/User";
import { upcomingOccasions } from "@/lib/occasions";
import { giftGrewText, occasionReminderText } from "@/lib/notification-copy";

export const GIFT_GREW_THRESHOLD_PERCENT = 5;
export const GIFT_GREW_COOLDOWN_DAYS = 30;
const DAY_MS = 86_400_000;

/** Growth of a holding since it was gifted, in percent rounded to one decimal; null when it cannot be measured. */
export function giftGrowthPercent(costBasis: number, currentValue: number) {
  if (!(costBasis > 0) || !(currentValue > 0)) return null;
  return Math.round(((currentValue - costBasis) / costBasis) * 1000) / 10;
}

export function giftGrewWorthSending(percent: number | null): percent is number {
  return percent !== null && percent >= GIFT_GREW_THRESHOLD_PERCENT;
}

/**
 * One reminder per user per occasion per year. Each notification is an upsert on
 * (user, dedupeKey), backed by a unique index, so running this twice sends nothing new.
 */
export async function sendOccasionReminders(now = new Date()) {
  const occasions = upcomingOccasions(now);
  if (!occasions.length) return { occasions: [] as string[], created: 0 };
  const users = await User.find({ disabled: { $ne: true }, occasionReminders: { $ne: false } }).select("_id").lean();
  let created = 0;
  for (let start = 0; start < users.length; start += 500) {
    const operations = users.slice(start, start + 500).flatMap(user => occasions.map(occasion => ({
      updateOne: {
        filter: { user: user._id, dedupeKey: occasion.dedupeKey },
        update: { $setOnInsert: { text: occasionReminderText(occasion.id, occasion.daysUntil), read: false, createdAt: now } },
        upsert: true,
      },
    })));
    const result = await Notification.bulkWrite(operations, { ordered: false });
    created += result.upsertedCount;
  }
  return { occasions: occasions.map(occasion => occasion.dedupeKey), created };
}

type HoldingRow = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  shares: number;
  costBasis: number;
  product: { _id: Types.ObjectId; ticker: string; type?: string; price: number } | null;
};

/**
 * "Your gift grew" for received holdings that are up GIFT_GREW_THRESHOLD_PERCENT or more,
 * using the saved product prices (no stock API calls). Each holding is claimed with a
 * conditional update on grewNotifiedAt before its notification is written, so a holding gets
 * at most one notification per GIFT_GREW_COOLDOWN_DAYS, even if the job runs twice.
 */
export async function sendGiftGrewNotifications(now = new Date()) {
  const due = { $or: [{ grewNotifiedAt: null }, { grewNotifiedAt: { $lte: new Date(now.getTime() - GIFT_GREW_COOLDOWN_DAYS * DAY_MS) } }] };
  const holdings = await Holding.find({ shares: { $gt: 0 }, costBasis: { $gt: 0 }, ...due })
    .select("user product shares costBasis")
    .populate({ path: "product", select: "ticker type price" })
    .lean() as unknown as HoldingRow[];
  let created = 0;
  for (const holding of holdings) {
    const product = holding.product;
    if (!product?.ticker) continue;
    const shares = Number(holding.shares);
    const percent = giftGrowthPercent(Number(holding.costBasis), Number(product.price) * shares);
    if (!giftGrewWorthSending(percent)) continue;
    const claim = await Holding.updateOne({ _id: holding._id, ...due }, { $set: { grewNotifiedAt: now } });
    if (claim.modifiedCount !== 1) continue;
    const gift = await Gift.findOne({
      redeemedBy: holding.user,
      status: "redeemed",
      $or: [{ "items.product": product._id }, { product: product._id }],
    }).sort({ redeemedAt: -1 }).select("occasion").lean() as { occasion?: string } | null;
    await Notification.create({
      user: holding.user,
      text: giftGrewText({
        ticker: product.ticker,
        quantity: Number(shares.toFixed(3)),
        percent,
        occasion: gift?.occasion ?? "general",
        unit: product.type === "metal" ? "metal" : "share",
      }),
      read: false,
      createdAt: now,
      dedupeKey: `gift_grew:${holding._id}:${now.toISOString().slice(0, 10)}`,
    });
    created += 1;
  }
  return { checked: holdings.length, created };
}
