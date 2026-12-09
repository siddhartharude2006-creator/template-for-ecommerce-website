import { api } from './api.js';
import { showToast } from './forms.js';
import placeholderLaptopUrl from '../assets/images/placeholder-laptop.svg';
import placeholderAccessoryUrl from '../assets/images/placeholder-accessory.svg';

// Cart module
export const cart = {
  async init() {
    const stored = await api.getCart();
    this.items = stored;
    this.total = this.calculateTotal();
    this.notifyListeners();
  },

  items: [],
  total: 0,
  listeners: [],

  async add(productId, quantity = 1) {
    const product = await api.getProduct(productId);
    if (!product) {
      showToast('Product not found.', 'error');
      return false;
    }

    const isService = product.category === 'service';
    const maxStock = isService ? 99 : Math.max(0, Number(product.stock ?? 0));
    if (!isService && maxStock <= 0) {
      showToast(`Sorry, ${product.name} is currently out of stock.`, 'warning');
      return false;
    }

    const existing = this.items.find((item) => (item.slug || item.productId) === productId);
    if (existing) {
      const currentQty = Number(existing.quantity || existing.qty || 1);
      const nextQty = currentQty + Math.max(1, Number(quantity) || 1);
      if (!isService && nextQty > maxStock) {
        existing.quantity = maxStock;
        existing.qty = maxStock;
        existing.maxStock = maxStock;
        showToast(`Only ${maxStock} unit(s) of ${product.name} available in stock.`, 'warning');
      } else {
        existing.quantity = nextQty;
        existing.qty = nextQty;
        existing.maxStock = maxStock;
      }
    } else {
      const clampedQty = isService
        ? Math.max(1, Number(quantity) || 1)
        : Math.min(maxStock, Math.max(1, Number(quantity) || 1));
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

  async remove(productId) {
    this.items = this.items.filter((item) => (item.slug || item.productId) !== productId);
    await this.save();
    this.total = this.calculateTotal();
    this.notifyListeners();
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
      const maxStock =
        product && product.category !== 'service'
          ? Math.max(0, Number(product.stock ?? 0))
          : Number(item.maxStock || 99);
      item.maxStock = maxStock;
      if (maxStock === 0) {
        await this.remove(productId);
        showToast(`${item.name} is now out of stock and was removed.`, 'warning');
        return;
      }
      const clamped = Math.min(maxStock, parsed);
      if (parsed > maxStock) {
        showToast(`Only ${maxStock} unit(s) available in stock.`, 'warning');
      }
      item.quantity = clamped;
      item.qty = clamped;
      await this.save();
    }
    this.total = this.calculateTotal();
    this.notifyListeners();
  },

  async clear() {
    this.items = [];
    await this.save();
    this.total = 0;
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
