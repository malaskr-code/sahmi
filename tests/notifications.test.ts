import assert from "node:assert/strict";
import { test, mock } from "node:test";
import mongoose from "mongoose";
import Gift from "../models/Gift";
import Holding from "../models/Holding";
import Notification from "../models/Notification";
import User from "../models/User";
import { upcomingOccasions } from "../lib/occasions";
import { giftGrewText, occasionReminderText, renderNotification } from "../lib/notification-copy";
import {
  giftGrewWorthSending,
  giftGrowthPercent,
  sendGiftGrewNotifications,
  sendOccasionReminders,
} from "../lib/notification-jobs";

test("occasion reminders open seven days before, in Kuwait time, and close the day before", () => {
  // Eid al-Fitr 2027 is 2027-03-10 in the table.
  const ids = (iso: string) => upcomingOccasions(new Date(iso)).map(occasion => occasion.dedupeKey);
  assert.deepEqual(ids("2027-03-02T12:00:00Z"), []); // 8 days before
  assert.deepEqual(ids("2027-03-03T06:00:00Z"), ["occasion:eid_al_fitr:2027"]); // 7 days before
  assert.deepEqual(ids("2027-03-09T12:00:00Z"), ["occasion:eid_al_fitr:2027"]); // the day before
  assert.deepEqual(ids("2027-03-10T06:00:00Z"), []); // the day itself
  // 22:00 UTC on 2 March is already 3 March in Kuwait (UTC+3).
  assert.deepEqual(ids("2027-03-02T22:00:00Z"), ["occasion:eid_al_fitr:2027"]);
  const eid = upcomingOccasions(new Date("2027-03-03T06:00:00Z"))[0];
  assert.equal(eid.daysUntil, 7);
});

test("fixed occasions repeat every year and roll over the new year", () => {
  assert.deepEqual(upcomingOccasions(new Date("2026-02-18T06:00:00Z")).map(o => o.dedupeKey), ["occasion:national_day:2026"]);
  assert.deepEqual(upcomingOccasions(new Date("2029-05-25T06:00:00Z")).map(o => o.dedupeKey), ["occasion:graduation:2029"]);
  // Ramadan 2028 (28 Jan) is reminded from late January, and the year in the key is the occasion's year.
  assert.deepEqual(upcomingOccasions(new Date("2028-01-21T06:00:00Z")).map(o => o.dedupeKey), ["occasion:ramadan_start:2028"]);
  assert.deepEqual(upcomingOccasions(new Date("2026-12-14T06:00:00Z")), []);
});

test("notification keys render in English and Arabic, and unknown text falls back to itself", () => {
  assert.equal(renderNotification(occasionReminderText("eid_al_fitr", 7), "en"), "Eid al-Fitr is a week away. Send a gift that grows.");
  assert.equal(renderNotification(occasionReminderText("eid_al_fitr", 7), "ar"), "عيد الفطر بعد أسبوع. أرسل عيدية تنمو مع الأيام.");
  assert.equal(renderNotification(occasionReminderText("eid_al_adha", 2), "en"), "Eid al-Adha is just days away. Send a gift that grows.");
  const grew = giftGrewText({ ticker: "KFH", quantity: 10, percent: 6.2, occasion: "eid", unit: "share" });
  assert.ok(grew.length <= 240);
  assert.equal(renderNotification(grew, "en"), "Your gift of 10 KFH shares has grown 6.2% since Eid.");
  assert.equal(renderNotification(grew, "ar"), "ارتفعت قيمة هديتك من 10 أسهم في KFH بنسبة 6.2% منذ العيد.");
  const gold = giftGrewText({ ticker: "XAU", quantity: 2.5, percent: 5, occasion: "something-old", unit: "metal" });
  assert.equal(renderNotification(gold, "en"), "Your gift of 2.5 g of gold has grown 5% since you received it.");
  assert.equal(renderNotification("Welcome to Sahmi", "ar"), "Welcome to Sahmi");
  assert.equal(renderNotification("occasion_reminder:unknown:7", "en"), "occasion_reminder:unknown:7");
  assert.equal(renderNotification("gift_grew:KFH:10:-3:eid:share", "en"), "gift_grew:KFH:10:-3:eid:share");
});

test("gift-grew threshold is +5% and drops are never sent", () => {
  assert.equal(giftGrowthPercent(10, 10.62), 6.2);
  assert.equal(giftGrewWorthSending(giftGrowthPercent(10, 10.5)), true);
  assert.equal(giftGrewWorthSending(giftGrowthPercent(10, 10.44)), false);
  assert.equal(giftGrewWorthSending(giftGrowthPercent(10, 9)), false);
  assert.equal(giftGrowthPercent(0, 5), null);
  assert.equal(giftGrewWorthSending(giftGrowthPercent(10, Number.NaN)), false);
});

test("occasion reminders are idempotent: a second run upserts nothing new", async () => {
  const userIds = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  const stored = new Map<string, unknown>();
  mock.method(User, "find", () => ({ select: () => ({ lean: async () => userIds.map(_id => ({ _id })) }) }));
  const bulk = mock.method(Notification, "bulkWrite", async (operations: Array<{ updateOne: { filter: { user: unknown; dedupeKey: string }; update: { $setOnInsert: unknown }; upsert: boolean } }>) => {
    let upsertedCount = 0;
    for (const { updateOne } of operations) {
      assert.equal(updateOne.upsert, true);
      const key = `${updateOne.filter.user}|${updateOne.filter.dedupeKey}`;
      if (!stored.has(key)) { stored.set(key, updateOne.update.$setOnInsert); upsertedCount += 1; }
    }
    return { upsertedCount };
  });
  try {
    const now = new Date("2027-03-04T05:00:00Z");
    assert.deepEqual(await sendOccasionReminders(now), { occasions: ["occasion:eid_al_fitr:2027"], created: 2 });
    assert.deepEqual(await sendOccasionReminders(now), { occasions: ["occasion:eid_al_fitr:2027"], created: 0 });
    assert.deepEqual(await sendOccasionReminders(new Date("2027-03-05T05:00:00Z")), { occasions: ["occasion:eid_al_fitr:2027"], created: 0 });
    assert.equal(stored.size, 2);
    assert.equal(bulk.mock.callCount(), 3);
    // Opted-out and disabled users are filtered out in the query.
    assert.deepEqual((User.find as unknown as { mock: { calls: Array<{ arguments: unknown[] }> } }).mock.calls[0].arguments[0], { disabled: { $ne: true }, occasionReminders: { $ne: false } });
    // No occasion in range: no database work at all.
    assert.deepEqual(await sendOccasionReminders(new Date("2026-12-14T05:00:00Z")), { occasions: [], created: 0 });
    assert.equal(bulk.mock.callCount(), 3);
  } finally { mock.restoreAll(); }
});

test("gift-grew notifies once per claimed holding, only when up 5% or more", async () => {
  const product = { _id: new mongoose.Types.ObjectId(), ticker: "KFH", type: "share", price: 0.778 };
  const up = { _id: new mongoose.Types.ObjectId(), user: new mongoose.Types.ObjectId(), shares: 10, costBasis: 7.3, product };
  const down = { _id: new mongoose.Types.ObjectId(), user: new mongoose.Types.ObjectId(), shares: 10, costBasis: 8, product };
  const claimed = new Set<string>();
  mock.method(Holding, "find", () => ({ select: () => ({ populate: () => ({ lean: async () => [up, down] }) }) }));
  const claims = mock.method(Holding, "updateOne", async (filter: { _id: mongoose.Types.ObjectId }) => {
    const id = String(filter._id);
    if (claimed.has(id)) return { modifiedCount: 0 };
    claimed.add(id);
    return { modifiedCount: 1 };
  });
  mock.method(Gift, "findOne", () => ({ sort: () => ({ select: () => ({ lean: async () => ({ occasion: "eid" }) }) }) }));
  const created = mock.method(Notification, "create", async (doc: unknown) => doc);
  try {
    const now = new Date("2027-01-10T05:00:00Z");
    assert.deepEqual(await sendGiftGrewNotifications(now), { checked: 2, created: 1 });
    // Same day again (e.g. a retried cron): the holding is already claimed.
    assert.deepEqual(await sendGiftGrewNotifications(now), { checked: 2, created: 0 });
    assert.equal(claims.mock.callCount(), 2); // the falling holding is never claimed
    assert.equal(created.mock.callCount(), 1);
    const doc = created.mock.calls[0].arguments[0] as { text: string; user: unknown };
    assert.equal(doc.user, up.user);
    assert.equal(renderNotification(doc.text, "en"), "Your gift of 10 KFH shares has grown 6.6% since Eid.");
  } finally { mock.restoreAll(); }
});
