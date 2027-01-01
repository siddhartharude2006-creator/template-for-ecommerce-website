/**
 * Lets plain Node import modules written for Vite: `.svg` and `.json` imports,
 * import.meta.glob (finds nothing) and import.meta.env (globalThis.testEnv).
 * Import this first, then load the module under test with `await import()`.
 */
import { register } from 'node:module';

const hooks = `
import { readFile } from 'node:fs/promises';
export async function load(url, context, next) {
  const js = (source) => ({ format: 'module', shortCircuit: true, source });
  if (url.endsWith('.svg')) return js('export default "/stub.svg"');
  if (url.startsWith('file:') && url.endsWith('.json')) return js('export default ' + (await readFile(new URL(url), 'utf8')));
  if (!url.startsWith('file:') || !url.endsWith('.js') || url.includes('/node_modules/')) return next(url, context);
  const source = await readFile(new URL(url), 'utf8');
  if (!/import\\.meta\\.(glob|env)/.test(source)) return next(url, context);
  return js(source.replaceAll('import.meta.glob(', '(() => ({}))(').replaceAll('import.meta.env', '(globalThis.testEnv || {})'));
}`;
register(`data:text/javascript,${encodeURIComponent(hooks)}`);
