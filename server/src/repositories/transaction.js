/**
 * src/atomically.js on MongoDB: a transaction where the database has them
 * (Atlas and every other replica set), otherwise withUndo.
 */
import mongoose from 'mongoose';
import { withUndo } from '../atomically.js';

// The driver itself would keep trying for two minutes, but Netlify stops a
// function sooner, and the customer needs an answer before that. It happens
// when the host was stopped in the middle of another order for the same
// laptop: MongoDB holds that laptop for up to a minute.
const GIVE_UP_MS = 8000;
// "Transactions need a replica set", and Atlas's "not allowed on this plan".
const UNSUPPORTED = new Set([20, 8000]);

let supported; // unknown until the first use

async function hasTransactions() {
  if (supported === undefined) {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    supported = Boolean(hello.setName || hello.msg === 'isdbgrid');
  }
  return supported;
}

/** Nothing was changed; trying again in a minute works. */
export class DatabaseBusyError extends Error {
  constructor() {
    super('Another change is holding the same data.');
    this.name = 'DatabaseBusyError';
  }
}

export async function mongoAtomically(work, { giveUpMs = GIVE_UP_MS } = {}) {
  if (!(await hasTransactions())) return withUndo(work);
  const session = await mongoose.startSession();
  const started = Date.now();
  try {
    // Runs again by itself when another order changes the same laptop at the same moment.
    return await session.withTransaction(async () => {
      if (Date.now() - started > giveUpMs) throw new DatabaseBusyError();
      return work({ session, onUndo: () => {} });
    });
  } catch (err) {
    if (!UNSUPPORTED.has(err?.code ?? err?.originalError?.code)) throw err;
    supported = false; // the transaction changed nothing, so it is safe to start over
    return withUndo(work);
  } finally {
    await session.endSession();
  }
}
