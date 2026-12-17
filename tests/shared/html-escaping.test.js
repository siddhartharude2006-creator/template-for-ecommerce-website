/**
 * Regression guard for XSS through attributes: product data (from the API,
 * product-data/*.json or a restored admin backup) is interpolated into
 * innerHTML templates. Every `src="${...}"` / `value="${...}"` built from a
 * variable in these templates must go through escapeHtml. Static source scan.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const FILES = ['services/catalog.js', 'components/admin/product-form/product-form.js'];

test('attribute values built from product data are HTML-escaped', () => {
  for (const file of FILES) {
    const src = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    const raw = [...src.matchAll(/\b(src|value)="\$\{(?!escapeHtml\()([^}]*)\}"/g)].map((m) => m[0]);
    assert.deepEqual(raw, [], `${file} has unescaped attribute interpolations`);
  }
});
