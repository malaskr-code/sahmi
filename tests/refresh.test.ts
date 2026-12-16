import assert from "node:assert/strict";
import { test, mock } from "node:test";
import Product from "../models/Product";
import PriceRefresh from "../models/PriceRefresh";
import { refreshPrices } from "../lib/price-refresh";
import { PRICE_REFRESH_MS } from "../lib/quotes";
import { seedProducts } from "../data/catalog";

const stockProducts = seedProducts.filter(product => product.type !== "metal");

test("fresh products do not call the quote API or acquire a lease", async () => {
  mock.method(Product, "findOne", () => ({ sort: () => ({ lean: async () => ({ priceUpdatedAt: new Date() }) }) }));
  const fetchMock = mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected network call"); });
  try { await refreshPrices(); assert.equal(fetchMock.mock.callCount(), 0); }
  finally { mock.restoreAll(); }
});

test("concurrent readers refresh every stock ticker with one screener request and save one batch", async () => {
  let leaseUpdate: Record<string, Date> | undefined;
  mock.method(Product, "findOne", () => ({ sort: () => ({ lean: async () => ({ priceUpdatedAt: null }) }) }));
  mock.method(Product, "find", () => ({ select: () => ({ lean: async () => stockProducts.map(p => ({ ticker: p.ticker, priceUpdatedAt: null })) }) }));
  mock.method(PriceRefresh, "updateOne", async () => ({}));
  mock.method(PriceRefresh, "findOneAndUpdate", async (_query: unknown, update: { $set: Record<string, Date> }) => {
    leaseUpdate = update.$set;
    return { _id: "kuwait-quotes" };
  });
  const writes = mock.method(Product, "bulkWrite", async () => ({}));
  const fetchMock = mock.method(globalThis, "fetch", async (url: URL | RequestInfo) => {
    const requested = new URL(String(url));
    assert.equal(requested.pathname, "/kuwait-stock-api/v1/screener");
    assert.equal(requested.searchParams.get("limit"), "100");
    return Response.json({ success: true, data: { results: stockProducts.map(p => ({
      symbol: p.ticker, ticker: `KSE:${p.ticker}`, last: 759, change_pct: 0, currency: "KWF",
    })) } });
  });
  try {
    const before = Date.now();
    await Promise.all(Array.from({ length: 20 }, () => refreshPrices()));
    assert.equal(fetchMock.mock.callCount(), 1);
    assert.equal(writes.mock.callCount(), 1);
    assert.ok(stockProducts.length > 20, "more tickers than the old 20-symbol quote limit");
    assert.equal((writes.mock.calls[0].arguments[0] as unknown[]).length, stockProducts.length);
    assert.ok(leaseUpdate!.nextAttemptAt.getTime() >= before + PRICE_REFRESH_MS);
  } finally { mock.restoreAll(); }
});

test("another server holding the durable lease prevents a quote request", async () => {
  mock.method(Product, "findOne", () => ({ sort: () => ({ lean: async () => ({ priceUpdatedAt: null }) }) }));
  mock.method(PriceRefresh, "updateOne", async () => ({}));
  mock.method(PriceRefresh, "findOneAndUpdate", async () => null);
  const fetchMock = mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected network call"); });
  try { await refreshPrices(); assert.equal(fetchMock.mock.callCount(), 0); }
  finally { mock.restoreAll(); }
});

test("upstream failure keeps saved prices and releases the lease", async () => {
  mock.method(Product, "findOne", () => ({ sort: () => ({ lean: async () => ({ priceUpdatedAt: null }) }) }));
  mock.method(Product, "find", () => ({ select: () => ({ lean: async () => [{ ticker: "KFH", priceUpdatedAt: null }] }) }));
  const leaseWrites = mock.method(PriceRefresh, "updateOne", async () => ({}));
  mock.method(PriceRefresh, "findOneAndUpdate", async () => ({ _id: "kuwait-quotes" }));
  const productWrites = mock.method(Product, "bulkWrite", async () => ({}));
  mock.method(globalThis, "fetch", async () => Response.json({ error: "quota" }, { status: 429 }));
  mock.method(console, "warn", () => {});
  try {
    await refreshPrices();
    assert.equal(productWrites.mock.callCount(), 0);
    assert.equal(leaseWrites.mock.callCount(), 2);
  } finally { mock.restoreAll(); }
});
