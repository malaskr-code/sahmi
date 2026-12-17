import assert from "node:assert/strict";
import { test, mock } from "node:test";
import mongoose from "mongoose";
import Guest from "../models/Guest";
import User from "../models/User";
import { recordGuest } from "../lib/checkout-service";
import { databaseHost } from "../lib/admin-data";
import { checkGuestDetails, parseStoredGuestDetails } from "../lib/guest-details";
import { POST as signup } from "../app/api/auth/signup/route";

test("the Buy now sheet checks guest name and Kuwait phone like the server", () => {
  assert.deepEqual(checkGuestDetails("  Sara   Ali ", "9999 1234"), { details: { name: "Sara Ali", phone: "+96599991234" }, errors: {} });
  assert.deepEqual(checkGuestDetails("S", "99991234").errors, { name: "invalidName" });
  assert.deepEqual(checkGuestDetails("Sara", "123").errors, { phone: "invalidPhone" });
  assert.deepEqual(checkGuestDetails("", "").errors, { name: "invalidName", phone: "invalidPhone" });
  assert.equal(checkGuestDetails("x".repeat(81), "99991234").details, null);
});

test("checkout only prefills well-formed stored guest details", () => {
  assert.deepEqual(parseStoredGuestDetails(JSON.stringify({ name: "Sara", phone: "+96599991234" })), { name: "Sara", phone: "+96599991234" });
  for (const bad of [null, "", "{", "[]", JSON.stringify({ name: "Sara" }), JSON.stringify({ name: "S", phone: "99991234" })]) {
    assert.equal(parseStoredGuestDetails(bad), null, String(bad));
  }
});

test("a guest order upserts one Guest per phone with the latest name and a count", async () => {
  const update = mock.method(Guest, "updateOne", async () => ({ acknowledged: true }));
  try {
    const at = new Date("2026-12-17T10:00:00Z");
    await recordGuest({ name: "Sara Ali", phone: "+96599991234" }, at);
    const [filter, change, options] = update.mock.calls[0].arguments as unknown as [object, object, object];
    assert.deepEqual(filter, { phone: "+96599991234" });
    assert.deepEqual(change, { $set: { name: "Sara Ali", lastOrderAt: at }, $inc: { orders: 1 }, $setOnInsert: { firstOrderAt: at } });
    assert.deepEqual(options, { upsert: true });
  } finally { mock.restoreAll(); }
});

test("a failed Guest upsert never breaks the order", async () => {
  mock.method(Guest, "updateOne", async () => { throw new Error("down"); });
  mock.method(console, "error", () => {});
  try { await recordGuest({ name: "Sara", phone: "+96599991234" }); }
  finally { mock.restoreAll(); }
});

test("Guest documents validate phone and name", async () => {
  await new Guest({ name: "Sara", phone: "+96599991234" }).validate();
  await assert.rejects(new Guest({ name: "Sara", phone: "99991234" }).validate());
  await assert.rejects(new Guest({ phone: "+96599991234" }).validate());
});

test("the admin database line shows the host name only, never credentials", () => {
  assert.equal(databaseHost("mongodb+srv://user:p%40ss@cluster0.abcd.mongodb.net/sahmi?retryWrites=true"), "cluster0.abcd.mongodb.net");
  assert.equal(databaseHost("mongodb://u:p@a.example.net:27017,b.example.net:27017/db?replicaSet=x"), "a.example.net");
  assert.equal(databaseHost("mongodb://127.0.0.1:27017"), "127.0.0.1");
  assert.equal(databaseHost(undefined), "");
});

test("signing up writes the account to the users collection", async () => {
  const previousAdmin = process.env.ADMIN_EMAIL;
  process.env.ADMIN_EMAIL = "owner@example.com";
  mock.method(mongoose, "connect", async () => mongoose);
  mock.method(User, "init", async () => {});
  mock.method(User, "exists", async () => null);
  const create = mock.method(User, "create", async (doc: Record<string, unknown>) => ({ _id: new mongoose.Types.ObjectId(), role: "user", ...doc }));
  try {
    const response = await signup(new Request("https://sahmi.test/api/auth/signup", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Sara", email: "Sara@Example.com", phone: "99991234", password: "a-long-test-pass-1" }),
    }));
    assert.equal(response.status, 201);
    assert.equal(User.collection.collectionName, "users");
    assert.equal(create.mock.callCount(), 1);
    const doc = create.mock.calls[0].arguments[0] as unknown as Record<string, unknown>;
    assert.equal(doc.email, "sara@example.com");
    assert.equal(doc.role, "user");
    assert.notEqual(doc.passwordHash, "a-long-test-pass-1");
  } finally {
    mock.restoreAll();
    if (previousAdmin === undefined) delete process.env.ADMIN_EMAIL; else process.env.ADMIN_EMAIL = previousAdmin;
  }
});
