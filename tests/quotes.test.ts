import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test, mock } from "node:test";
import { parseQuotes } from "../lib/quotes";
import { seedProducts } from "../data/catalog";

// Real oanor /v1/screener response (sort=market_cap, limit=100) captured 2026-12-16, request id removed.
const screener = JSON.parse(readFileSync(new URL("./fixtures/oanor-screener.json", import.meta.url), "utf8"));
const stockTickers = seedProducts.filter(product => product.type !== "metal").map(product => product.ticker);

function payload(results: unknown[] = [
  { symbol: "KFH", ticker: "KSE:KFH", last: 759, change_pct: -0.1316, currency: "KWF" },
  { symbol: "NBK", ticker: "KSE:NBK", last: 0.813, change_pct: 0, currency: "KWD" },
]) {
  return { success: true, data: { results }, meta: { timestamp: "2026-10-18T19:41:49.724Z" } };
}

test("converts fils to KWD and preserves percentages, zero change and timestamp", () => {
  const quotes = parseQuotes(payload(), ["KFH", "NBK"]);
  assert.equal(quotes[0].price, 0.759);
  assert.equal(quotes[0].change, -0.1316);
  assert.equal(quotes[1].price, 0.813);
  assert.equal(quotes[1].change, 0);
  assert.equal(quotes[0].priceUpdatedAt.toISOString(), "2026-10-18T19:41:49.724Z");
});

test("the real screener fixture prices every catalog stock ticker", () => {
  const quotes = parseQuotes(screener, stockTickers);
  assert.deepEqual(quotes.map(q => q.ticker), stockTickers);
  const kfh = quotes.find(q => q.ticker === "KFH")!;
  const row = screener.data.results.find((r: { symbol: string }) => r.symbol === "KFH");
  assert.equal(kfh.price, row.last_kwd);
  for (const quote of quotes) assert.ok(quote.price > 0 && quote.price < 100, `${quote.ticker} price looks like KWD`);
});

test("accepts KSE:-prefixed symbols", () => {
  const quotes = parseQuotes(payload([{ symbol: "KSE:ZAIN", last: 500, change_pct: 1, currency: "KWF" }]), ["ZAIN"]);
  assert.equal(quotes[0].price, 0.5);
});

test("skips missing or invalid tickers and keeps the rest", () => {
  const warn = mock.method(console, "warn", () => {});
  try {
    const quotes = parseQuotes(payload([
      { symbol: "KFH", last: 759, change_pct: 0, currency: "KWF" },
      { symbol: "NBK", last: 0, change_pct: 0, currency: "KWF" },
      { symbol: "ZAIN", last: 500, change_pct: 0, currency: "USD" },
    ]), ["KFH", "NBK", "ZAIN", "MISSING"]);
    assert.deepEqual(quotes.map(q => q.ticker), ["KFH"]);
    assert.match(String(warn.mock.calls[0].arguments[0]), /NBK, ZAIN, MISSING/);
  } finally { mock.restoreAll(); }
});

test("rejects error responses and responses with none of our tickers", () => {
  mock.method(console, "warn", () => {});
  try {
    assert.throws(() => parseQuotes({ success: false }, ["KFH"]));
    assert.throws(() => parseQuotes({ success: true, data: { quotes: [] } }, ["KFH"]));
    assert.throws(() => parseQuotes(payload(), ["MISSING"]));
  } finally { mock.restoreAll(); }
});
