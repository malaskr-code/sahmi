import assert from "node:assert/strict";
import { test, mock } from "node:test";
import mongoose from "mongoose";
import ContactMessage from "../models/ContactMessage";
import { CONTACT_LIMIT_PER_HOUR, clientIpHash, validateContact } from "../lib/contact";
import { POST as sendContact } from "../app/api/contact/route";

const valid = { name: "  Sara  ", email: " sara@example.invalid ", message: "  Hello Sahmi team  " };

function contactRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://sahmi.test/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7", ...headers },
    body: JSON.stringify(body),
  });
}

test("contact validation trims fields and rejects missing, long or malformed input", () => {
  assert.deepEqual(validateContact(valid), { name: "Sara", email: "sara@example.invalid", message: "Hello Sahmi team" });
  assert.equal(validateContact({ ...valid, name: "   " }), null);
  assert.equal(validateContact({ ...valid, name: "a".repeat(101) }), null);
  assert.ok(validateContact({ ...valid, name: "a".repeat(100) }));
  assert.equal(validateContact({ ...valid, email: "not-an-email" }), null);
  assert.equal(validateContact({ ...valid, message: "" }), null);
  assert.equal(validateContact({ ...valid, message: "م".repeat(2001) }), null);
  assert.ok(validateContact({ ...valid, message: "م".repeat(2000) }));
  assert.equal(validateContact({ ...valid, message: 42 }), null);
});

test("ip hashes are keyed, stable and never contain the raw address", () => {
  const hash = clientIpHash(contactRequest(valid));
  assert.equal(hash, clientIpHash(contactRequest(valid, { "x-forwarded-for": "203.0.113.7, 10.0.0.1" })));
  assert.notEqual(hash, clientIpHash(contactRequest(valid, { "x-forwarded-for": "203.0.113.8" })));
  assert.doesNotMatch(hash, /203/);
});

test("contact route stores a valid message with an ip hash and returns success", async () => {
  mock.method(mongoose, "connect", async () => mongoose);
  mock.method(ContactMessage, "countDocuments", async () => 0);
  const create = mock.method(ContactMessage, "create", async (doc: unknown) => doc);
  try {
    const response = await sendContact(contactRequest(valid));
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { success: true });
    const saved = create.mock.calls[0].arguments[0] as Record<string, string>;
    assert.equal(saved.name, "Sara");
    assert.equal(saved.message, "Hello Sahmi team");
    assert.match(saved.ipHash, /^[0-9a-f]{64}$/);
    assert.equal(Object.values(saved).includes("203.0.113.7"), false);
  } finally { mock.restoreAll(); }
});

test("filled honeypot pretends success and drops the message", async () => {
  mock.method(mongoose, "connect", async () => mongoose);
  const create = mock.method(ContactMessage, "create", async (doc: unknown) => doc);
  try {
    const response = await sendContact(contactRequest({ ...valid, _honey: "http://spam.invalid" }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    assert.equal(create.mock.callCount(), 0);
  } finally { mock.restoreAll(); }
});

test("invalid input and cross-site posts are rejected without saving", async () => {
  mock.method(mongoose, "connect", async () => mongoose);
  const create = mock.method(ContactMessage, "create", async (doc: unknown) => doc);
  try {
    assert.equal((await sendContact(contactRequest({ ...valid, email: "nope" }))).status, 400);
    assert.equal((await sendContact(contactRequest(valid, { "sec-fetch-site": "cross-site" }))).status, 403);
    assert.equal(create.mock.callCount(), 0);
  } finally { mock.restoreAll(); }
});

test("the same ip is limited per hour and gets a 429", async () => {
  mock.method(mongoose, "connect", async () => mongoose);
  const count = mock.method(ContactMessage, "countDocuments", async () => CONTACT_LIMIT_PER_HOUR);
  const create = mock.method(ContactMessage, "create", async (doc: unknown) => doc);
  try {
    const response = await sendContact(contactRequest(valid, { "accept-language": "ar" }));
    assert.equal(response.status, 429);
    assert.match((await response.json()).error, /محاولات/);
    assert.equal(create.mock.callCount(), 0);
    const filter = count.mock.calls[0].arguments[0] as unknown as { ipHash: string; createdAt: { $gte: Date } };
    assert.match(filter.ipHash, /^[0-9a-f]{64}$/);
    assert.ok(Date.now() - filter.createdAt.$gte.getTime() >= 59 * 60 * 1000);
  } finally { mock.restoreAll(); }
});
