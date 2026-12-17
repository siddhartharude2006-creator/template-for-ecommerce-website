/**
 * Vite plugin: fills `{{shop.*}}` tokens in every page's HTML from
 * content/shop-settings.json (see services/shopSettings.js → settingsTokens
 * for the available keys, e.g. {{shop.name}}, {{shop.phone}},
 * {{shop.fullAddress}}, {{shop.deliveryPinSummary}}).
 *
 * Used by vite.config.js and vite.config.admin.js. The file is re-read on
 * every transform, and the dev server reloads when it changes, so an edit
 * saved from Admin → Settings into the project folder shows up on the next
 * page load in dev and in the next build/deploy.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fillShopTokensInHtml } from '../services/shopSettings.js';

export function shopSettingsPlugin(projectRoot) {
  const settingsPath = path.resolve(projectRoot, 'content/shop-settings.json');
  const readSettings = () => JSON.parse(fs.readFileSync(settingsPath, 'utf8'));

  return {
    name: 'shop-settings-html-tokens',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return fillShopTokensInHtml(html, readSettings());
      },
    },
    configureServer(server) {
      server.watcher.add(settingsPath);
      server.watcher.on('change', (file) => {
        if (path.resolve(file) === settingsPath) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
