import assert from "node:assert/strict";
import { test, mock } from "node:test";
import mongoose from "mongoose";
import Order from "../models/Order";
import Gift from "../models/Gift";
import { MIN_SERVICE_FEE_FILS, filsToKwd, serviceFeeFils } from "../lib/money";
import { giftPricing } from "../lib/products";
import { multiplyFilsByQuantity } from "../lib/metal-units";
import { normalizeKuwaitPhone } from "../lib/auth-validation";
import { GUEST_CHECKOUT_LIMIT_PER_HOUR, GUEST_ORDER_COOKIE, hashGuestOrderToken, validateGuest } from "../lib/guest-checkout";
import { POST as checkout } from "../app/api/checkout/route";
import { POST as complete } from "../app/api/checkout/complete/route";

test("service fee is 1.5% of the subtotal, rounded half up to the fils, minimum 0.250 KWD", () => {
  assert.equal(MIN_SERVICE_FEE_FILS, 250);
  assert.equal(serviceFeeFils(0), 250);
  assert.equal(serviceFeeFils(1_000), 250); // 1 KWD → 15 fils → minimum
  assert.equal(serviceFeeFils(16_666), 250); // 249.99 fils rounds to 250
  assert.equal(serviceFeeFils(16_700), 251); // 250.5 rounds half up
  assert.equal(serviceFeeFils(50_000), 750);
  assert.equal(serviceFeeFils(100_000), 1_500);
  assert.equal(serviceFeeFils(123_457), 1_852); // 1851.855 → 1852
  assert.throws(() => serviceFeeFils(-1));
  assert.throws(() => serviceFeeFils(1.5));
});

test("the fee and total shown in the browser match what the server charges", () => {
  const cases = [
    [{ price: 0.813, quantity: 10 }],
    [{ price: 0.5, quantity: 100 }],
    [{ price: 1.234, quantity: 81 }],
    [{ price: 35.278, quantity: 1.25 }, { price: 0.42, quantity: 7 }],
  ];
  for (const lines of cases) {
    // Server: unit price in fils × quantity per line, then serviceFeeFils(subtotal).
    const subtotalFils = lines.reduce((sum, line) => sum + multiplyFilsByQuantity(Math.round(line.price * 1000), line.quantity), 0);
    const feeFils = serviceFeeFils(subtotalFils);
    const client = giftPricing(lines);
    assert.equal(client.subtotal, filsToKwd(subtotalFils));
    assert.equal(client.fee, filsToKwd(feeFils));
    assert.equal(client.total, filsToKwd(subtotalFils + feeFils));
  }
  assert.deepEqual(giftPricing([{ price: 1, quantity: 50 }]), { subtotal: 50, fee: 0.75, total: 50.75 });
  assert.deepEqual(giftPricing([]), { subtotal: 0, fee: 0.25, total: 0.25 });
});

test("Kuwait phone numbers are normalized and bad ones rejected", () => {
  assert.equal(normalizeKuwaitPhone("9999 1234"), "+96599991234");
  assert.equal(normalizeKuwaitPhone("+965 5123-4567"), "+96551234567");
  assert.equal(normalizeKuwaitPhone("0096522345678"), "+96522345678");
  assert.equal(normalizeKuwaitPhone("٦٥٤٣٢١٠٩"), "+96565432109");
  for (const bad of ["", "1234567", "12345678", "99991234 5", "+966 512345678", "abcdefgh", 99991234, null]) {
    assert.equal(normalizeKuwaitPhone(bad), null, String(bad));
  }
  assert.deepEqual(validateGuest({ name: "  Sara   Ali ", phone: "99991234" }), { name: "Sara Ali", phone: "+96599991234" });
  assert.equal(validateGuest({ name: "S", phone: "99991234" }), null);
  assert.equal(validateGuest({ name: "Sara", phone: "123" }), null);
  assert.equal(validateGuest("Sara"), null);
});

test("an order needs exactly one of a user or a guest, and guests only pay by card or demo", async () => {
  const base = { type: "gift", items: [], fee: 0.25, total: 1.25, paymentMethod: "card" };
  const guest = { name: "Sara", phone: "+96599991234", ipHash: "a".repeat(64) };
  const errorsFor = async (doc: Record<string, unknown>) => {
    try { await new Order(doc).validate(); return []; }
    catch (error) { return Object.keys((error as mongoose.Error.ValidationError).errors ?? {}); }
  };
  assert.deepEqual(await errorsFor({ ...base, user: new mongoose.Types.ObjectId() }), []);
  assert.deepEqual(await errorsFor({ ...base, guest, guestTokenHash: "h" }), []);
  assert.deepEqual(await errorsFor({ ...base, guest, guestTokenHash: "h", paymentMethod: "demo" }), []);
  assert.ok((await errorsFor(base)).includes("user"));
  assert.ok((await errorsFor({ ...base, user: new mongoose.Types.ObjectId(), guest, guestTokenHash: "h" })).includes("user"));
  assert.ok((await errorsFor({ ...base, guest, guestTokenHash: "h", paymentMethod: "wallet" })).includes("guest"));
  assert.ok((await errorsFor({ ...base, guest })).includes("guest"));
  assert.ok((await errorsFor({ ...base, guest: { ...guest, phone: "12345" }, guestTokenHash: "h" })).some(key => key.startsWith("guest")));
});

test("a gift needs a buyer account or a guest sender name", async () => {
  const base = {
    order: new mongoose.Types.ObjectId(), occasion: "general", theme: "general", recipientName: "Ali",
    codeHash: "x", codeEncrypted: "y",
  };
  await new Gift({ ...base, guestName: "Sara" }).validate();
  await new Gift({ ...base, buyer: new mongoose.Types.ObjectId() }).validate();
  await assert.rejects(new Gift(base).validate());
});

function jsonRequest(path: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`https://sahmi.test${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.9", ...headers },
    body: JSON.stringify(body),
  });
}

const guestGift = {
  action: "gift", items: [{ productId: "NBK", shares: 10 }], recipientName: "Ali", message: "", theme: "general",
  payment: "card", quoteToken: "x", guest: { name: "Sara", phone: "99991234" },
};

test("logged-out visitors can't top up and must give a valid name and phone for a guest gift", async () => {
  mock.method(mongoose, "connect", async () => mongoose);
  const count = mock.method(Order, "countDocuments", async () => 0);
  try {
    assert.equal((await checkout(jsonRequest("/api/checkout", { action: "topup", amount: 5 }))).status, 401);
    const bad = await checkout(jsonRequest("/api/checkout", { ...guestGift, guest: { name: "Sara", phone: "123" } }));
    assert.equal(bad.status, 400);
    assert.equal((await bad.json()).code, "invalidGuest");
    assert.equal(count.mock.callCount(), 0);
  } finally { mock.restoreAll(); }
});

test("guest checkout is rate limited per IP and gets a 429", async () => {
  mock.method(mongoose, "connect", async () => mongoose);
  const count = mock.method(Order, "countDocuments", async () => GUEST_CHECKOUT_LIMIT_PER_HOUR);
  try {
    const response = await checkout(jsonRequest("/api/checkout", guestGift, { "accept-language": "ar" }));
    assert.equal(response.status, 429);
    assert.equal((await response.json()).code, "tooManyRequests");
    const filter = count.mock.calls[0].arguments[0] as unknown as Record<string, unknown> & { createdAt: { $gte: Date } };
    assert.match(String(filter["guest.ipHash"]), /^[0-9a-f]{64}$/);
    assert.ok(Date.now() - filter.createdAt.$gte.getTime() >= 59 * 60 * 1000);
  } finally { mock.restoreAll(); }
});

test("guests can only open their own order on the success page, by cookie token", async () => {
  const orderId = String(new mongoose.Types.ObjectId());
  const token = "A".repeat(43);
  mock.method(mongoose, "connect", async () => mongoose);
  const findOne = mock.method(Order, "findOne", () => ({ select() { return this; }, lean: async () => null }));
  try {
    // No session and no guest cookie: refused before any lookup.
    const noCookie = await complete(jsonRequest("/api/checkout/complete", { orderId }));
    assert.equal(noCookie.status, 401);
    assert.equal(findOne.mock.callCount(), 0);

    // A cookie whose token doesn't match the order: not found, and only the hash is queried.
    const wrong = await complete(jsonRequest("/api/checkout/complete", { orderId }, { cookie: `${GUEST_ORDER_COOKIE}=${token}` }));
    assert.equal(wrong.status, 404);
    const filter = findOne.mock.calls[0].arguments[0] as unknown as Record<string, unknown>;
    assert.equal(filter.guestTokenHash, hashGuestOrderToken(token));
    assert.deepEqual(filter.guest, { $exists: true });
    assert.equal(String(filter._id), orderId);
    assert.equal(JSON.stringify(filter).includes(token), false);

    // A cookie without an order id is rejected.
    const missingId = await complete(jsonRequest("/api/checkout/complete", { tapId: "chg_1" }, { cookie: `${GUEST_ORDER_COOKIE}=${token}` }));
    assert.equal(missingId.status, 400);

    // A malformed cookie counts as no cookie.
    const malformed = await complete(jsonRequest("/api/checkout/complete", { orderId }, { cookie: `${GUEST_ORDER_COOKIE}=short` }));
    assert.equal(malformed.status, 401);
  } finally { mock.restoreAll(); }
});

test("a guest order and gift built like checkout-service builds them pass real validation, also after reload", async () => {
  const productId = new mongoose.Types.ObjectId();
  const order = {
    _id: new mongoose.Types.ObjectId(),
    guest: { name: "Booth Tester", phone: "+96555512345", ipHash: "a".repeat(64) },
    guestTokenHash: "h".repeat(64),
    type: "gift",
    items: [{ product: productId, shares: 10, price: 0.892, occasion: "general", theme: "general" }],
    recipientName: "Sara", message: "", fee: 0.25, total: 9.17, paidFromWallet: 0, paidByCard: 0,
    paymentMethod: "demo", priceLockedAt: new Date(), priceLockExpiresAt: new Date(Date.now() + 600_000),
    reservationExpiresAt: new Date(Date.now() + 600_000), status: "pending",
  };
  await new Order(order).validate();
  await new Order({ ...order, paymentMethod: "card", paidByCard: 9.17 }).validate();

  // Finalize reloads the order with findOne: select:false fields are absent, then status becomes "paid" and it is saved.
  const { guestTokenHash: _hash, ...stored } = order;
  const reloaded = Order.hydrate({ ...stored, guest: { name: order.guest.name, phone: order.guest.phone } }, { guestTokenHash: 0, "guest.ipHash": 0 });
  reloaded.status = "paid";
  await reloaded.validate();

  // createGiftForOrder: buyer null + guestName from the order.
  await new Gift({
    order: order._id, buyer: reloaded.user ?? null, guestName: reloaded.guest.name,
    items: [{ product: productId, shares: 10, priceAtPurchase: 8.92 }], product: productId, shares: 10, priceAtPurchase: 8.92,
    occasion: "general", theme: "general", message: "", recipientName: "Sara", codeHash: "x", codeEncrypted: "y", codeLast4: "1234",
  }).validate();
});
