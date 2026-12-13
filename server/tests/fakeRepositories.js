/**
 * Test doubles for the settings and upload repositories, same function
 * shape as src/repositories/settingsRepository.js and uploadRepository.js
 * (in-memory, no MongoDB). Used only by server/tests/*.test.js, together
 * with tests/fakeProductRepository.js. Hold synthetic test data only.
 */

export function createFakeSettingsRepository(initial = null) {
  let value = initial;
  return {
    async get() {
      return value ? structuredClone(value) : null;
    },
    async save(next) {
      value = structuredClone(next);
      return structuredClone(value);
    },
  };
}

export function createFakeUploadRepository() {
  const files = new Map();
  let counter = 0;
  return {
    async save({ data, contentType }) {
      counter += 1;
      const id = `up${counter}`;
      files.set(id, { data, contentType });
      return { id };
    },
    async get(id) {
      return files.get(id) || null;
    },
  };
}
