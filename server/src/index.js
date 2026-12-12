/**
 * Real server entrypoint — run with `npm start` (or `npm run dev`) inside server/.
 * Connects to MongoDB via MONGODB_URI, then serves the Express app from app.js
 * with the real Mongoose-backed repository.
 */
import 'dotenv/config';
import { createApp } from './app.js';
import { connectDb } from './db.js';
import { mongoProductRepository } from './repositories/productRepository.js';

const PORT = Number(process.env.PORT) || 4000;
const CORS_ORIGIN = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

async function main() {
  await connectDb(process.env.MONGODB_URI);
  console.log('Connected to MongoDB.');

  const app = createApp(mongoProductRepository, { corsOrigins: CORS_ORIGIN });
  app.listen(PORT, () => {
    console.log(`Laptop Shop API listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
