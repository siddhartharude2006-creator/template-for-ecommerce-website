import { saveFile } from './storage.js';

const CONTENT_STORAGE_KEY = 'admin_content_map';

const contentModules = import.meta.glob('../../content/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const BASE_CONTENT = {};
for (const [path, raw] of Object.entries(contentModules)) {
  const fileName = path.split('/').pop();
  BASE_CONTENT[fileName] = raw;
}

function readOverrides() {
  try {
    return JSON.parse(localStorage.getItem(CONTENT_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function listFiles() {
  return ['hero-headlines.md', 'about-us.md', 'faq.md'];
}

export function load(filename) {
  const overrides = readOverrides();
  if (typeof overrides[filename] === 'string') {
    return overrides[filename];
  }
  return BASE_CONTENT[filename] || '';
}

export async function save(filename, markdown, { exportFile = true } = {}) {
  const overrides = readOverrides();
  overrides[filename] = String(markdown || '');
  localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(overrides));

  let saveResult = { method: 'local', path: `content/${filename}` };
  if (exportFile) {
    saveResult = await saveFile(`content/${filename}`, overrides[filename], 'text/markdown');
  }
  return { filename, markdown: overrides[filename], saveResult };
}

/**
 * Simple, safe Markdown-to-HTML preview renderer for shopkeeper
 */
export function renderMarkdownPreview(markdown) {
  const escape = (str) =>
    str
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');

  const lines = String(markdown || '').split(/\r?\n/);
  const out = [];
  let inList = false;

  const formatInline = (text) =>
    escape(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }

    if (trimmed.startsWith('### ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h4>${formatInline(trimmed.slice(4))}</h4>`);
    } else if (trimmed.startsWith('## ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h3>${formatInline(trimmed.slice(3))}</h3>`);
    } else if (trimmed.startsWith('# ')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h2>${formatInline(trimmed.slice(2))}</h2>`);
    } else if (trimmed.startsWith('- ')) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${formatInline(trimmed.slice(2))}</li>`);
    } else {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<p>${formatInline(trimmed)}</p>`);
    }
  }

  if (inList) out.push('</ul>');
  return out.join('\n');
}
