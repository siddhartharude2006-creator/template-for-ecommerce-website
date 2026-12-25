/**
 * Run with `npm run migrate` inside server/.
 * One-time (re-runnable) import: reads every ../../product-data/*.json file
 * from the existing static catalog and upserts it into MongoDB, matching
 * the shape defined in src/models/Product.js. Re-running is safe — each
 * product is upserted by slug, so it just updates existing documents.
 */
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDb, disconnectDb } from '../src/db.js';
import { Product } from '../src/models/Product.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRODUCT_DATA_DIR = path.resolve(__dirname, '../../product-data');

async function main() {
  await connectDb(process.env.MONGODB_URI);
  console.log(`Connected. Reading product JSON files from ${PRODUCT_DATA_DIR}`);

  const files = (await fs.readdir(PRODUCT_DATA_DIR)).filter((f) => f.endsWith('.json'));
  if (!files.length) {
    console.log('No product-data/*.json files found — nothing to migrate.');
    await disconnectDb();
    return;
  }

  let upserted = 0;
  let failed = 0;

  for (const file of files) {
    const fullPath = path.join(PRODUCT_DATA_DIR, file);
    try {
      const raw = await fs.readFile(fullPath, 'utf8');
      const product = JSON.parse(raw);
      if (!product.slug) {
        console.warn(`Skipping ${file}: no "slug" field.`);
        failed += 1;
        continue;
      }
      await Product.findOneAndUpdate({ slug: product.slug }, product, {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        setDefaultsOnInsert: true,
      });
      upserted += 1;
      console.log(`✓ ${product.slug}`);
    } catch (err) {
      failed += 1;
      console.error(`✗ ${file}: ${err.message}`);
    }
  }

  console.log(`\nDone. ${upserted} product(s) upserted, ${failed} failed.`);
  await disconnectDb();
}

main().catch(async (err) => {
  console.error('Migration failed:', err.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
