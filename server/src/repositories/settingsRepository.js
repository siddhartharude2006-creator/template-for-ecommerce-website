/**
 * Shop-settings storage (one document in MongoDB, key "shop").
 *
 * Called by server/src/routes/settings.js (GET/PUT /api/settings) through
 * the injected-repository pattern; tests use tests/fakeRepositories.js.
 * No existing file serves this purpose. Reads/writes one document shaped
 * like content/shop-settings.json ({ shop, delivery, social }) — shop name,
 * address, phone, PIN codes, etc. No credentials are stored here.
 */
import mongoose from 'mongoose';

const SettingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'shop' },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

const Settings = mongoose.models.Settings || mongoose.model('Settings', SettingsSchema);

export const mongoSettingsRepository = {
  /** Returns the saved settings object, or null if none saved yet. */
  async get() {
    const doc = await Settings.findOne({ key: 'shop' }).lean();
    return doc ? doc.value : null;
  },
  async save(value) {
    const doc = await Settings.findOneAndUpdate(
      { key: 'shop' },
      { key: 'shop', value },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();
    return doc.value;
  },
};
