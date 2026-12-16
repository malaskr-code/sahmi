import Product from "../models/Product";
import { seedProducts } from "../data/catalog";

// Inserts catalog companies that are not in the database yet. Existing products
// are left untouched so admin edits, live prices and active flags survive.
// Makes no stock-API call: new companies keep their starting price until the
// next scheduled refresh.
export async function syncCatalog() {
  const result = await Product.bulkWrite(seedProducts.map(product => {
    const { type = "share", purity = null, ...fields } = product;
    return {
      updateOne: {
        filter: { ticker: product.ticker },
        update: { $setOnInsert: { ...fields, type, purity, image: "", active: true, priceUpdatedAt: null, createdAt: new Date() } },
        upsert: true,
      },
    };
  }));
  return { inserted: result.upsertedCount, total: await Product.countDocuments() };
}
