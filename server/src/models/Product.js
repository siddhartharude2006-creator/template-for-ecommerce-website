/**
 * Mongoose schema for a product (laptop, accessory, or service).
 * Mirrors the shape of the existing product-data/<slug>.json files
 * (see server/scripts/migrate-json-to-mongo.js) so migration is a
 * near-direct copy, and so the API's JSON output matches what the
 * storefront/admin code already expects from services/api.js.
 *
 * `specifications` is intentionally schemaless (Mixed): a laptop has
 * processor/ram/storage/etc., an accessory has different fields, and a
 * service has duration/includes — trying to force one fixed shape here
 * is exactly the normalization problem a document database avoids.
 */
import mongoose from 'mongoose';

const { Schema } = mongoose;

const ImagesSchema = new Schema(
  {
    main: { type: String, default: '' },
    thumbnail: { type: String, default: '' },
    gallery: { type: [String], default: [] },
  },
  { _id: false }
);

const ProductSchema = new Schema(
  {
    slug: {
      type: String,
      required: [true, 'slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be kebab-case'],
    },
    name: { type: String, required: [true, 'name is required'], trim: true },
    category: {
      type: String,
      required: [true, 'category is required'],
      enum: {
        values: ['laptop', 'accessory', 'service'],
        message: 'category must be laptop, accessory, or service',
      },
    },
    brand: { type: String, trim: true, default: '' },
    model: { type: String, trim: true, default: '' },
    price: {
      type: Number,
      required: [true, 'price is required'],
      min: [0, 'price must be 0 or higher'],
    },
    originalPrice: { type: Number, min: 0, default: undefined },
    currency: { type: String, default: 'INR' },
    condition: { type: String, trim: true, default: '' },
    conditionGrade: {
      type: String,
      enum: ['Excellent', 'Good', 'Fair', ''],
      default: '',
    },
    warrantyMonths: { type: Number, min: 0, default: 0 },
    stock: {
      type: Number,
      min: [0, 'stock must be 0 or higher'],
      default: 0,
    },
    specifications: { type: Schema.Types.Mixed, default: {} },
    images: { type: ImagesSchema, default: () => ({}) },
    useCases: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    featured: { type: Boolean, default: false },
    description: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: false,
      versionKey: false,
      transform: (_doc, ret) => {
        delete ret._id;
        return ret;
      },
    },
  }
);

// The laptop, accessory and service lists: one category, sorted by name.
ProductSchema.index({ category: 1, name: 1 });

export const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);
