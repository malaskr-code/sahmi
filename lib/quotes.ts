import mongoose from "mongoose";
import ApiCallLog from "@/models/ApiCallLog";

export const PRICE_REFRESH_MS = 8 * 60 * 60 * 1000;

type Quote = { symbol: string; ticker?: string; last: number; change_pct: number; currency: string };

const SCREENER_PATH = "/kuwait-stock-api/v1/screener";

// Parses an oanor screener response, keeping only our tickers. A ticker that is
// missing or has an invalid row is skipped (its saved price stays) instead of
// failing the whole refresh; the refresh fails only when none of them is usable.
export function parseQuotes(payload: unknown, tickers: string[]) {
  const body = payload as { success?: boolean; data?: { results?: Quote[] }; meta?: { timestamp?: string } };
  if (body.success !== true || !Array.isArray(body.data?.results)) {
    throw new Error("Stock API returned an error or invalid quotes.");
  }
  const timestamp = body.meta?.timestamp ? new Date(body.meta.timestamp) : new Date();
  if (!Number.isFinite(timestamp.getTime())) throw new Error("Invalid quote timestamp.");
  const rows = new Map<string, Quote>();
  for (const row of body.data!.results!) {
    const symbol = String(row?.symbol ?? row?.ticker ?? "").replace(/^KSE:/, "");
    if (symbol) rows.set(symbol, row);
  }
  const quotes = [];
  const missing = [];
  for (const ticker of tickers) {
    const quote = rows.get(ticker);
    if (!quote || !Number.isFinite(quote.last) || quote.last <= 0 || !Number.isFinite(quote.change_pct)
      || (quote.currency !== "KWF" && quote.currency !== "KWD")) {
      missing.push(ticker);
      continue;
    }
    quotes.push({
      ticker,
      price: quote.currency === "KWF" ? quote.last / 1000 : quote.last,
      change: quote.change_pct,
      priceUpdatedAt: timestamp,
    });
  }
  if (missing.length) console.warn(`Stock screener had no valid quote for ${missing.join(", ")}; keeping their saved prices.`);
  if (!quotes.length) throw new Error("Stock screener returned none of our tickers.");
  return quotes;
}

export async function fetchQuotes(tickers: string[]) {
  const key = process.env.KUWAIT_STOCK_API_KEY;
  if (!key) throw new Error("KUWAIT_STOCK_API_KEY is missing. Add it in Replit Secrets.");
  // One screener call covers every listed company we sell (the quote endpoint caps at 20 symbols).
  const url = new URL(`https://api.oanor.com${SCREENER_PATH}`);
  url.searchParams.set("sort", "market_cap");
  url.searchParams.set("order", "desc");
  url.searchParams.set("limit", "100");
  const calledAt = new Date();
  let statusCode: number | null = null;
  let succeeded = false;
  try {
    const response = await fetch(url, {
      headers: { "x-oanor-key": key },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    statusCode = response.status;
    if (!response.ok) throw new Error(`Stock API request failed (${response.status}).`);
    const quotes = parseQuotes(await response.json(), tickers);
    succeeded = true;
    return quotes;
  } finally {
    // API requests are logged only on the already-open database connection; a
    // logging outage must never replace the quote result or its original error.
    if (mongoose.connection.readyState === 1) {
      try {
        await ApiCallLog.create({
          provider: "oanor",
          endpoint: SCREENER_PATH,
          calledAt,
          succeeded,
          statusCode,
        });
      } catch {
        console.warn("Could not record the oanor API call.");
      }
    }
  }
}
