/**
 * Behaviour under test: netlify.toml sends a Content-Security-Policy that
 * blocks injected scripts, and no page depends on the inline scripts it blocks.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { globSync } from 'glob';

const root = new URL('../../', import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, root), 'utf8');

test('the site-wide policy only runs the site’s own script files', () => {
  const policy = /Content-Security-Policy = "([^"]+)"/.exec(read('netlify.toml'))[1];
  const rules = Object.fromEntries(policy.split(';').map((d) => d.trim().split(/ (.*)/s).slice(0, 2)));
  assert.equal(rules['script-src'], "'self'");
  assert.equal(rules['object-src'], "'none'");
  assert.equal(rules['base-uri'], "'self'");
  assert.equal(rules['frame-ancestors'], "'self'");
});

test('no page or template has a plain inline script or an onclick-style attribute', () => {
  const files = globSync(['pages/**/*.html', 'components/**/*.{html,js}', 'services/**/*.js', 'main.js'], { cwd: root });
  assert.ok(files.length > 50);
  for (const file of files) {
    const text = read(file);
    // Vite moves <script type="module"> into files; JSON-LD is data, not a script.
    if (file.endsWith('.html')) assert.doesNotMatch(text, /<script(?![^>]*(\ssrc=|type="module"|type="application\/ld\+json"))[^>]*>/i, file);
    assert.doesNotMatch(text, /<[a-z][^<>]*\son[a-z]+\s*=\s*["']/i, file);
  }
});
