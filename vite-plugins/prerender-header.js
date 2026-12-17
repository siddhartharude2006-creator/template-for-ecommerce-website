/**
 * Vite plugin: writes the site header's markup into every page at build
 * time, inside `<header-component data-prerendered>`.
 *
 * Without this the header (100–240 px tall depending on width) is inserted
 * by JavaScript after the first paint and pushes the whole page down — the
 * main cause of the storefront's Cumulative Layout Shift in Lighthouse.
 * services/components.js re-renders prerendered components at start-up with
 * the live config, so backend-mode settings still apply.
 */
import fs from 'node:fs';
import path from 'node:path';
import { interpolateTemplate, templateConfigFromSettings } from '../services/componentTemplate.js';

const EMPTY_HEADER = /<header-component>\s*<\/header-component>/;

export function prerenderHeader(html, headerTemplate, settings, now) {
  if (!EMPTY_HEADER.test(html)) return html;
  const markup = interpolateTemplate(headerTemplate, templateConfigFromSettings(settings), now);
  return html.replace(
    EMPTY_HEADER,
    () => `<header-component data-prerendered>${markup}</header-component>`
  );
}

export function prerenderHeaderPlugin(projectRoot) {
  const templatePath = path.resolve(projectRoot, 'components/header/header.html');
  const settingsPath = path.resolve(projectRoot, 'content/shop-settings.json');
  return {
    name: 'prerender-header',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const template = fs.readFileSync(templatePath, 'utf8');
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        return prerenderHeader(html, template, settings);
      },
    },
  };
}
