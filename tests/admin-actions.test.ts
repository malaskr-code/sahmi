import assert from "node:assert/strict";
import { test, mock } from "node:test";
import mongoose from "mongoose";
import { createSessionToken, SESSION_COOKIE } from "../lib/auth";
import { getAdminPrices } from "../lib/admin-data";
import { PATCH as adminPatch } from "../app/api/admin/route";
import ApiCallLog from "../models/ApiCallLog";
import ContactMessage from "../models/ContactMessage";
import Gift from "../models/Gift";
import Holding from "../models/Holding";
import MetalPrice from "../models/MetalPrice";
import Notification from "../models/Notification";
import Order from "../models/Order";
import PriceRefresh from "../models/PriceRefresh";
import Product from "../models/Product";
import Transaction from "../models/Transaction";
import User from "../models/User";

process.env.JWT_SECRET ??= "test-secret-for-admin-actions-only";
const adminId = new mongoose.Types.ObjectId().toString();

function mockAdmin(role = "admin") {
  mock.method(mongoose, "connect", async () => mongoose);
  mock.method(User, "findById", () => ({
    select: () => ({ lean: async () => ({ _id: adminId, name: "Admin", email: "admin@example.invalid", phone: "", role }) }),
  }));
}

async function patch(body: unknown) {
  const token = await createSessionToken(adminId);
  return adminPatch(new Request("https://sahmi.test/api/admin", {
    method: "PATCH",
    headers: { "content-type": "application/json", cookie: `${SESSION_COOKIE}=${token}` },
    body: JSON.stringify(body),
  }));
}

function mockDeletes() {
  const counts = new Map<unknown, number>([[Gift, 2], [Order, 3], [Transaction, 4], [Holding, 1], [Notification, 5], [ContactMessage, 6]]);
  const deleteMany = [Gift, Order, Transaction, Holding, Notification, ContactMessage, User, Product, MetalPrice, PriceRefresh, ApiCallLog]
    .map(model => ({ model, spy: mock.method(model, "deleteMany", async () => ({ deletedCount: counts.get(model) ?? 99 })) }));
  const userUpdate = mock.method(User, "updateMany", async () => ({ modifiedCount: 4 }));
  return { deleteMany, userUpdate };
}

test("purgeTestData refuses to run without confirm DELETE", async () => {
  mockAdmin();
  const { deleteMany, userUpdate } = mockDeletes();
  try {
    for (const confirm of [undefined, "", "delete", "DELETE "]) {
      const response = await patch({ action: "purgeTestData", confirm });
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: "confirmRequired" });
    }
    assert.equal(deleteMany.every(({ spy }) => spy.mock.callCount() === 0), true);
    assert.equal(userUpdate.mock.callCount(), 0);
  } finally { mock.restoreAll(); }
});

test("purgeTestData is admin-only", async () => {
  mockAdmin("user");
  const { deleteMany } = mockDeletes();
  try {
    assert.equal((await patch({ action: "purgeTestData", confirm: "DELETE" })).status, 403);
    assert.equal(deleteMany.every(({ spy }) => spy.mock.callCount() === 0), true);
  } finally { mock.restoreAll(); }
});

test("purgeTestData deletes only gifts, orders, transactions, holdings, notifications and messages", async () => {
  mockAdmin();
  const { deleteMany, userUpdate } = mockDeletes();
  try {
    const response = await patch({ action: "purgeTestData", confirm: "DELETE" });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      deleted: { gifts: 2, orders: 3, transactions: 4, holdings: 1, notifications: 5, messages: 6 },
    });
    const purged = [Gift, Order, Transaction, Holding, Notification, ContactMessage];
    for (const { model, spy } of deleteMany) {
      assert.equal(spy.mock.callCount(), purged.includes(model) ? 1 : 0, model.modelName);
      if (purged.includes(model)) assert.deepEqual(spy.mock.calls[0].arguments[0], {});
    }
    assert.deepEqual(userUpdate.mock.calls[0].arguments, [{}, { $set: { walletRevision: 0 } }]);
  } finally { mock.restoreAll(); }
});

test("setMessageReplied stamps repliedAt and marks the message read", async () => {
  mockAdmin();
  const update = mock.method(ContactMessage, "findByIdAndUpdate", () => ({ select: () => ({ lean: async () => ({ _id: "x" }) }) }));
  try {
    const id = new mongoose.Types.ObjectId().toString();
    const before = Date.now();
    const response = await patch({ action: "setMessageReplied", id });
    assert.equal(response.status, 200);
    const [calledId, change] = update.mock.calls[0].arguments as unknown as [string, { $set: { repliedAt: Date; read: boolean } }];
    assert.equal(calledId, id);
    assert.equal(change.$set.read, true);
    assert.ok(change.$set.repliedAt instanceof Date && change.$set.repliedAt.getTime() >= before);
    assert.equal((await patch({ action: "setMessageReplied", id: "nope" })).status, 400);
  } finally { mock.restoreAll(); }
});

function mockPriceQueries() {
  mock.method(Product, "find", () => ({ select: () => ({ lean: async () => [] }) }));
  mock.method(MetalPrice, "findOne", () => ({ sort: () => ({ select: () => ({ lean: async () => null }) }) }));
  return mock.method(ApiCallLog, "countDocuments", async () => 12);
}

test("oanor counter defaults to 50 calls in total and counts every logged call", async () => {
  const saved = { limit: process.env.STOCK_API_MONTHLY_LIMIT, period: process.env.STOCK_API_LIMIT_PERIOD };
  delete process.env.STOCK_API_MONTHLY_LIMIT;
  delete process.env.STOCK_API_LIMIT_PERIOD;
  const count = mockPriceQueries();
  try {
    const prices = await getAdminPrices();
    assert.equal(prices.callsUsed, 12);
    assert.equal(prices.callLimit, 50);
    assert.equal(prices.limitPeriod, "total");
    assert.deepEqual(count.mock.calls[0].arguments[0], { provider: "oanor" });

    process.env.STOCK_API_LIMIT_PERIOD = "month";
    process.env.STOCK_API_MONTHLY_LIMIT = "46000";
    const monthly = await getAdminPrices();
    assert.equal(monthly.callLimit, 46000);
    assert.equal(monthly.limitPeriod, "month");
    const filter = count.mock.calls[1].arguments[0] as { calledAt?: { $gte: Date } };
    assert.ok(filter.calledAt?.$gte instanceof Date);
  } finally {
    mock.restoreAll();
    for (const [key, value] of [["STOCK_API_MONTHLY_LIMIT", saved.limit], ["STOCK_API_LIMIT_PERIOD", saved.period]] as const) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
