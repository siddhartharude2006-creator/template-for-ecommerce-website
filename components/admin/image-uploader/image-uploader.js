import { compressToWebP, createThumbnail } from '../../../services/admin/image.js';
import { escapeHtml } from '../../../services/utils.js';
import { showToast } from '../toast/toast.js';

/**
 * Mounts an accessible drag-and-drop photo uploader with WebP compression
 */
export function mountImageUploader(container, initialImages = {}) {
  const state = {
    main: initialImages.main || '',
    thumbnail: initialImages.thumbnail || '',
    gallery: Array.isArray(initialImages.gallery) ? [...initialImages.gallery] : [],
  };

  const render = () => {
    container.innerHTML = `
      <div class="c-admin-dropzone" tabindex="0" role="button" aria-label="Upload product photos">
        <p class="font-medium text-primary mb-1">Click or drop product photos here</p>
        <p class="text-xs text-gray-500 m-0">First photo becomes the main image. Up to 6 photos total (auto-resized for fast loading).</p>
        <input type="file" accept="image/*" multiple hidden data-image-input>
      </div>
      <div class="text-xs text-gray-500 mt-2" data-upload-status></div>
      <div class="c-admin-thumbs" data-thumbs></div>
    `;

    const dropzone = container.querySelector('.c-admin-dropzone');
    const fileInput = container.querySelector('[data-image-input]');
    const statusEl = container.querySelector('[data-upload-status]');
    const thumbsEl = container.querySelector('[data-thumbs]');

    const renderThumbs = () => {
      const all = [];
      if (state.main) all.push({ kind: 'main', src: state.main, label: 'Main' });
      state.gallery.forEach((src, i) => all.push({ kind: 'gallery', index: i, src, label: `Photo ${i + 2}` }));

      thumbsEl.innerHTML = all
        .map(
          (item) => `
          <div class="c-admin-thumb">
            <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.label)}">
            <button
              type="button"
              class="c-admin-thumb__remove"
              data-remove-kind="${escapeHtml(item.kind)}"
              data-remove-index="${escapeHtml(item.index ?? '')}"
              aria-label="Remove ${escapeHtml(item.label)}"
            >×</button>
          </div>`
        )
        .join('');

      thumbsEl.querySelectorAll('.c-admin-thumb__remove').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (btn.dataset.removeKind === 'main') {
            state.main = state.gallery.shift() || '';
            state.thumbnail = '';
          } else {
            state.gallery.splice(Number(btn.dataset.removeIndex), 1);
          }
          renderThumbs();
        });
      });
    };

    const handleFiles = async (files) => {
      const list = Array.from(files || []);
      if (!list.length) return;

      for (const file of list) {
        if (state.main && state.gallery.length >= 5) {
          showToast('Maximum 6 photos per product.', 'warning');
          break;
        }
        try {
          statusEl.textContent = `Compressing ${file.name}...`;
          const compressed = await compressToWebP(file, 150, 800, (pct) => {
            statusEl.textContent = `Optimizing ${file.name} (${pct}%)...`;
          });
          if (!state.main) {
            state.main = compressed.dataUrl;
            const thumb = await createThumbnail(compressed.dataUrl, 40);
            state.thumbnail = thumb.dataUrl;
          } else {
            state.gallery.push(compressed.dataUrl);
          }
          statusEl.textContent = `Added ${file.name} (${compressed.sizeKB} KB)`;
        } catch (err) {
          statusEl.textContent = '';
          showToast(err.message || `Could not add ${file.name}`, 'error');
        }
      }
      renderThumbs();
    };

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      handleFiles(e.dataTransfer.files);
    });

    renderThumbs();
  };

  render();

  return {
    getImages: () => ({
      main: state.main,
      thumbnail: state.thumbnail || state.main,
      gallery: [...state.gallery],
    }),
  };
}
