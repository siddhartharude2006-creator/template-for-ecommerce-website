/**
 * The only module that imports content/shop-settings.json directly.
 * Kept separate because the `with { type: 'json' }` import attribute (needed
 * by Node's test runner; Vite accepts it too) isn't parseable by ESLint 8 —
 * so just this one-line file is in .eslintrc.cjs ignorePatterns.
 */
import shopSettings from '../content/shop-settings.json' with { type: 'json' };

export default shopSettings;
