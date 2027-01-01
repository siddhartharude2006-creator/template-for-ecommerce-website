const WISHLIST_KEY = 'laptop-shop-wishlist';

function readWishlist() {
  try {
    const raw = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    return Array.isArray(raw) ? [...new Set(raw.filter(Boolean))] : [];
  } catch {
    return [];
  }
}

function writeWishlist(slugs) {
  const unique = [...new Set(slugs.filter(Boolean))];
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(unique));
  window.dispatchEvent(new CustomEvent('wishlist:updated', { detail: { items: unique } }));
  return unique;
}

export const wishlist = {
  getAll() {
    return readWishlist();
  },

  has(slug) {
    return readWishlist().includes(slug);
  },

  add(slug) {
    if (!slug) return this.getAll();
    const current = readWishlist();
    if (!current.includes(slug)) {
      current.push(slug);
      return writeWishlist(current);
    }
    return current;
  },

  remove(slug) {
    return writeWishlist(readWishlist().filter((s) => s !== slug));
  },

  /** Put an earlier list back (undo), with anything that was saved since. */
  restore(slugs) {
    return writeWishlist([...slugs, ...readWishlist()]);
  },

  toggle(slug) {
    if (this.has(slug)) {
      this.remove(slug);
      return false;
    }
    this.add(slug);
    return true;
  },

  clear() {
    return writeWishlist([]);
  },
};
