/**
 * Real server entrypoint — run with `npm start` (or `npm run dev`) inside server/.
 * Connects to MongoDB via MONGODB_URI, then serves the Express app from app.js
 * with the real Mongoose-backed repository.
 */
import 'dotenv/config';
import { createApp } from './app.js';
import { connectDb } from './db.js';
import { mongoProductRepository } from './repositories/productRepository.js';
import { mongoSettingsRepository } from './repositories/settingsRepository.js';
import { mongoUploadRepository } from './repositories/uploadRepository.js';
import { mongoOrderRepository } from './repositories/orderRepository.js';
import { mongoSignInStore } from './repositories/signInRepository.js';
import { createAuth } from './auth.js';

const PORT = Number(process.env.PORT) || 4000;
const CORS_ORIGIN = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

async function main() {
  // Throws (and the server refuses to start) if ADMIN_PASSWORD / SESSION_SECRET
  // are missing or too short — write routes are never left unprotected.
  const auth = createAuth({
    password: process.env.ADMIN_PASSWORD,
    secret: process.env.SESSION_SECRET,
    totpSecret: process.env.ADMIN_TOTP_SECRET,
    signIns: mongoSignInStore,
  });

  await connectDb(process.env.MONGODB_URI);
  console.log('Connected to MongoDB.');

  const app = createApp(mongoProductRepository, {
    corsOrigins: CORS_ORIGIN,
    auth,
    settingsRepository: mongoSettingsRepository,
    uploadRepository: mongoUploadRepository,
    orderRepository: mongoOrderRepository,
    trustProxy: process.env.TRUST_PROXY === 'true',
  });
  app.listen(PORT, () => {
    console.log(`Laptop Shop API listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
