import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { prerenderHeader } from '../../vite-plugins/prerender-header.js';
import { interpolateTemplate, templateConfigFromSettings } from '../../services/componentTemplate.js';

const settings = JSON.parse(
  fs.readFileSync(new URL('../../content/shop-settings.json', import.meta.url), 'utf8')
);
const headerTemplate = fs.readFileSync(
  new URL('../../components/header/header.html', import.meta.url),
  'utf8'
);

test('prerenderHeader fills an empty <header-component> with the header markup', () => {
  const page = '<body><header-component></header-component><main></main></body>';
  const out = prerenderHeader(page, headerTemplate, settings);
  assert.match(out, /<header-component data-prerendered>\s*<!-- Header Component -->/);
  assert.ok(out.includes('class="c-header"'));
  assert.ok(out.includes(settings.shop.name));
  assert.ok(!/\{\{shop[A-Za-z]*\}\}/.test(out), 'no unfilled {{shop…}} tokens');
  assert.ok(out.includes('<main></main>'));
});

test('prerenderHeader leaves pages without an empty header untouched', () => {
  const page = '<header-component><p>custom</p></header-component>';
  assert.equal(prerenderHeader(page, headerTemplate, settings), page);
  assert.equal(prerenderHeader('<main></main>', headerTemplate, settings), '<main></main>');
});

test('interpolateTemplate HTML-escapes shop values and encodes the WhatsApp message', () => {
  const cfg = templateConfigFromSettings({ shop: { name: 'A & <B>', phone: '+91 1', whatsapp: '911' } });
  const out = interpolateTemplate(
    '{{shopName}}|{{shopPhone}}|{{whatsappDefaultMessage}}|{{currentYear}}',
    cfg,
    new Date('2026-01-02T00:00:00Z')
  );
  assert.equal(
    out,
    `A &amp; &lt;B&gt;|+91 1|${encodeURIComponent("Hi A & <B>, I'm interested in your laptops.")}|2026`
  );
});

test('the footer tagline comes from the admin setting, escaped, with a default', () => {
  const tpl = '<p>{{shopTagline}}</p>';
  assert.equal(
    interpolateTemplate(tpl, { shop: { tagline: 'Best laptops <in> town' } }),
    '<p>Best laptops &lt;in&gt; town</p>'
  );
  assert.match(interpolateTemplate(tpl, { shop: {} }), /Tested refurbished laptops, accessories &amp; local repair/);
});
