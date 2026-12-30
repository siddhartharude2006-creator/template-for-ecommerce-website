/** The built-in catalogue (product-data/*.json), for the site without the API. */
const productModules = import.meta.glob('../product-data/*.json', { eager: true });

export default Object.values(productModules).map((mod) => mod.default || mod);
