import { api } from './api.js';

// Products module
export const products = {
  async loadProducts(filters = {}) {
    return await api.getProducts(filters);
  },

  async getProduct(slug) {
    return await api.getProduct(slug);
  },

  async searchProducts(query) {
    return await api.getProducts({ search: query });
  },

  // Get unique filter options from products
  getFilterOptions(productList) {
    if (!productList || !productList.length) return {};

    const brands = [...new Set(productList.map((p) => p.brand).filter(Boolean))].sort();
    const conditions = [
      ...new Set(productList.map((p) => p.conditionGrade || p.condition).filter(Boolean)),
    ].sort();
    const useCases = [...new Set(productList.flatMap((p) => p.useCases || []))].sort();
    const ramOptions = [
      ...new Set(productList.map((p) => p.specifications?.ram).filter(Boolean)),
    ].sort();
    const storageOptions = [
      ...new Set(productList.map((p) => p.specifications?.storage).filter(Boolean)),
    ].sort();
    const prices = productList.map((p) => Number(p.price || 0));
    const priceRange = {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };

    return { brands, conditions, useCases, ramOptions, storageOptions, priceRange };
  },
};
