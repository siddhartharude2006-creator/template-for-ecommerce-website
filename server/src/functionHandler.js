/**
 * The Netlify Function around the Express app: connects to the database,
 * answers /health, and turns a failed start into a clear answer.
 *
 * Called by netlify/functions/api.mjs, which passes in the real connection
 * and app; tests pass fakes. The connection and app are kept between
 * requests, and a failure is retried on the next one.
 */
import { createDatabaseCheck } from './health.js';
import { problemCode, scrub, UNAVAILABLE } from './problems.js';

const answer = (statusCode, body, headers = {}) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
  body: JSON.stringify(body),
});

/**
 * @param connect      resolves once the database is connected
 * @param buildHandler returns the (event, context) handler of the Express app;
 *                     throws when a required setting is missing
 * @param ping         rejects when the connected database doesn't answer
 * @param problems     the error log (src/problems.js)
 */
export function createFunctionHandler({ connect, buildHandler, ping, problems, basePath, healthOptions }) {
  let connection;
  let appHandler;

  const connected = () => {
    connection ||= Promise.resolve()
      .then(connect)
      .catch((err) => {
        connection = undefined; // try again on the next request
        throw err;
      });
    return connection;
  };
  const databaseWorks = createDatabaseCheck(async () => {
    await connected();
    await ping();
  }, healthOptions);

  const note = (message) => {
    const problem = { kind: 'server', message, where: 'Starting the API' };
    problems.hold({ ...problem, code: problemCode(problem) });
  };

  async function health(event) {
    if (event.queryStringParameters?.deep === undefined) return answer(200, { ok: true });
    let settings = true;
    try {
      appHandler ||= buildHandler();
    } catch {
      settings = false;
    }
    const db = await databaseWorks();
    return answer(db && settings ? 200 : 503, { ok: db && settings, db, settings });
  }

  return async function handler(event, context) {
    context.callbackWaitsForEmptyEventLoop = false; // keep the DB connection warm
    if (event.path === '/health' || event.path === `${basePath}/health`) return health(event);

    try {
      await connected();
    } catch (err) {
      console.error('Database connection failed:', scrub(`${err.name}: ${err.message}`));
      note('The database could not be reached');
      return answer(503, UNAVAILABLE, { 'retry-after': '30' });
    }
    try {
      appHandler ||= buildHandler();
      const response = await appHandler(event, context);
      // The database works again: save what could not be written while it was down.
      if (response.statusCode < 500) await problems.flush();
      return response;
    } catch (err) {
      console.error('API function failed:', scrub(`${err.name}: ${err.message}`));
      return answer(500, { error: 'Something went wrong on our side. Please try again in a minute.', code: 'server_error' });
    }
  };
}
