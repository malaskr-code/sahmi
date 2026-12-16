import { connectDB } from "../lib/db";
import Product from "../models/Product";
import { syncCatalog } from "../lib/catalog-sync";
import { seedProducts } from "../data/catalog";

async function main() {
  const db = await connectDB();
  try {
    await Product.init();
    const { inserted, total } = await syncCatalog();
    console.log(`Seed complete: ${inserted} inserted; ${total} total companies.`);
    console.log(`Tickers: ${seedProducts.map(p => p.ticker).join(", ")}`);
  } finally {
    await db.disconnect();
  }
}
main().catch(() => {
  console.error("Seed failed. Check MONGODB_URI and MongoDB network access.");
  process.exitCode = 1;
});
