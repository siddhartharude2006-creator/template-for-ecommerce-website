/**
 * "All of these changes, or none of them", for taking stock and saving the
 * order together (src/routes/orders.js).
 *
 * atomically(work) calls work({ session, onUndo }) and returns its result.
 *   session  pass it to every repository call that belongs to the change
 *   onUndo   register how to take a finished step back
 * If `work` throws, nothing of it stays.
 *
 * withUndo below takes the steps back itself. It is used by the tests and on
 * a single MongoDB server, which has no transactions; a crash halfway can
 * leave a step behind. repositories/transaction.js has the MongoDB version,
 * where the database guarantees it, even if the host stops halfway.
 * That version may run `work` more than once, so `work` must only change
 * things through `session`.
 */
export async function withUndo(work) {
  const undo = [];
  try {
    return await work({ session: undefined, onUndo: (step) => undo.push(step) });
  } catch (err) {
    await Promise.allSettled(undo.map((step) => step()));
    throw err;
  }
}
