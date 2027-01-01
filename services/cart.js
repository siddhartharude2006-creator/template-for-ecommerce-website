import { api } from './api.js';
import { showToast } from './forms.js';
import { applyLiveProducts } from './cartCheck.js';
import { MAX_QTY_PER_ITEM, maxOrderQty } from './orderLimits.js';
import placeholderLaptopUrl from '../assets/images/placeholder-laptop.svg';
import placeholderAccessoryUrl from '../assets/images/placeholder-accessory.svg';

const limitMessage = (max, name) =>
  max >= MAX_QTY_PER_ITEM
    ? `You can order up to ${MAX_QTY_PER_ITEM} of ${name} at a time. Contact us for bulk orders.`
    : `Only ${max} unit(s) of ${name} available in stock.`;

// Cart module
export const cart = {
  async init() {
    // Read once per page: main.js and the checkout both call this, and a second
    // read could bring back lines that refresh() has just corrected.
    this.loaded ||= api.getCart().then((stored) => {
      this.items = stored;
    });
    await this.loaded;
    this.total = this.calculateTotal();
    this.notifyListeners();
  },

  items: [],
  total: 0,
  loaded: null,
  listeners: [],

  async add(productId, quantity = 1) {
    const product = await api.getProduct(productId);
    if (!product) {
      showToast('Product not found.', 'error');
      return false;
    }

    const maxStock = maxOrderQty(product);
    if (maxStock <= 0) {
      showToast(`Sorry, ${product.name} is currently out of stock.`, 'warning');
      return false;
    }

    const existing = this.items.find((item) => (item.slug || item.productId) === productId);
    if (existing) {
      const currentQty = Number(existing.quantity || existing.qty || 1);
      const nextQty = currentQty + Math.max(1, Number(quantity) || 1);
      if (nextQty > maxStock) {
        existing.quantity = maxStock;
        existing.qty = maxStock;
        existing.maxStock = maxStock;
        showToast(limitMessage(maxStock, product.name), 'warning');
      } else {
        existing.quantity = nextQty;
        existing.qty = nextQty;
        existing.maxStock = maxStock;
      }
    } else {
      const clampedQty = Math.min(maxStock, Math.max(1, Number(quantity) || 1));
      const fallbackImg =
        product.category === 'accessory' ? placeholderAccessoryUrl : placeholderLaptopUrl;
      const customImg =
        product.images?.thumbnail && /^(data:image\/|https?:\/\/|\/)/.test(product.images.thumbnail)
          ? product.images.thumbnail
          : fallbackImg;
      this.items.push({
        productId,
        slug: productId,
        quantity: clampedQty,
        qty: clampedQty,
        maxStock,
        name: product.name || productId,
        price: Number(product.price || 0),
        image: customImg,
      });
    }
    await this.save();
    this.total = this.calculateTotal();
    this.notifyListeners();
    window.dispatchEvent(new CustomEvent('cart:toggle'));
    return true;
  },

  /** Returns what restore() needs to put the line back, or null when it wasn't there. */
  async remove(productId) {
    const index = this.items.findIndex((item) => (item.slug || item.productId) === productId);
    const removed = index < 0 ? null : { item: this.items[index], index };
    this.items = this.items.filter((item) => (item.slug || item.productId) !== productId);
    await this.save();
    this.total = this.calculateTotal();
    this.notifyListeners();
    return removed;
  },

  /** Undo remove(): same place and quantity, but with today's price and stock. Returns what changed, in words. */
  async restore({ item, index }) {
    const slug = item.slug || item.productId;
    if (this.items.some((i) => (i.slug || i.productId) === slug)) return []; // added again meanwhile
    await this.replace([...this.items.slice(0, index), item, ...this.items.slice(index)]);
    return this.refresh();
  },

  async updateQuantity(productId, quantity) {
    const item = this.items.find((i) => (i.slug || i.productId) === productId);
    if (item) {
      const parsed = Math.floor(Number(quantity) || 0);
      if (parsed <= 0) {
        await this.remove(productId);
        return;
      }
      const product = await api.getProduct(productId);
      const maxStock = product ? maxOrderQty(product) : Math.min(MAX_QTY_PER_ITEM, Number(item.maxStock || MAX_QTY_PER_ITEM));
      item.maxStock = maxStock;
      if (product) item.price = Number(product.price || 0);
      if (maxStock === 0) {
        await this.remove(productId);
        showToast(`${item.name} is now out of stock and was removed.`, 'warning');
        return;
      }
      const clamped = Math.min(maxStock, parsed);
      if (parsed > maxStock) {
        showToast(limitMessage(maxStock, item.name), 'warning');
      }
      item.quantity = clamped;
      item.qty = clamped;
      await this.save();
    }
    this.total = this.calculateTotal();
    this.notifyListeners();
  },

  /**
   * Bring prices, names and quantities up to date with the live products.
   * Returns sentences describing what changed. Lines that can't be checked
   * (no connection) stay as they are; the server checks every order again.
   */
  async refresh() {
    const slugs = this.items.map((i) => i.slug || i.productId);
    const products = new Map();
    await Promise.all(
      slugs.map((slug) =>
        api.getProduct(slug).then(
          (product) => products.set(slug, product),
          () => {}
        )
      )
    );
    // this.items is read again here: the customer may have changed the cart meanwhile.
    const { items, messages } = applyLiveProducts(this.items, products);
    if (messages.length) await this.replace(items);
    return messages;
  },

  async clear() {
    await this.replace([]);
  },

  async replace(items) {
    this.items = items;
    await this.save();
    this.total = this.calculateTotal();
    this.notifyListeners();
  },

  calculateTotal() {
    return this.items.reduce(
      (sum, item) => sum + Number(item.price || 0) * (item.quantity || item.qty || 1),
      0
    );
  },

  onChange(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  },

  notifyListeners() {
    this.listeners.forEach((callback) => callback({ items: this.items, total: this.total }));
    window.dispatchEvent(new CustomEvent('cart:updated'));
  },

  async save() {
    await api.saveCart(this.items);
  },
};
