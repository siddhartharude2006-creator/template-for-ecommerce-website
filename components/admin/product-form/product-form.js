import { slugify, save } from '../../../services/admin/products.js';
import { escapeHtml } from '../../../services/utils.js';
import { openModal } from '../modal/modal.js';
import { mountImageUploader } from '../image-uploader/image-uploader.js';
import { showToast } from '../toast/toast.js';
import { watchFields } from '../../../services/formErrors.js';
import { numberProblem, required } from '../../../services/fieldChecks.js';

const USE_CASES = ['Student', 'Office', 'Coding', 'Gaming', 'Business'];
const ACCESSORY_TYPES = ['Charger', 'Bag', 'Mouse', 'Keyboard', 'RAM', 'SSD', 'Cooling Pad', 'Hub'];
const SERVICE_TYPES = ['RAM Upgrade', 'SSD Upgrade', 'Windows Install', 'Cleaning', 'Trade-in', 'Repair'];

export function openProductFormModal(existingProduct = null, onSaved) {
  const isEdit = Boolean(existingProduct);
  const initialCategory = existingProduct?.category || 'laptop';
  const specs = existingProduct?.specifications || {};
  const isCustomAccessoryType =
    Boolean(specs.type) && !ACCESSORY_TYPES.includes(specs.type);
  // An existing product without a type keeps none, rather than getting the first in the list.
  const unset = isEdit && !specs.type;
  const selectedAccessoryOption = isCustomAccessoryType
    ? '__custom__'
    : specs.type || (unset ? '' : ACCESSORY_TYPES[0]);
  const useCases = new Set(existingProduct?.useCases || []);

  const { dialog, close } = openModal({
    title: isEdit ? `Edit: ${existingProduct.name}` : 'Add New Product',
    bodyHtml: `
      <form id="admin-product-form" novalidate>
        <div class="c-admin-form-grid c-admin-form-grid--2 mb-4">
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-category">Product Type</label>
            <select id="pf-category" name="category" class="c-admin-field__select">
              <option value="laptop" ${initialCategory === 'laptop' ? 'selected' : ''}>Laptop</option>
              <option value="accessory" ${initialCategory === 'accessory' ? 'selected' : ''}>Accessory</option>
              <option value="service" ${initialCategory === 'service' ? 'selected' : ''}>Repair / Upgrade Service</option>
            </select>
          </div>
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-name">Product Name *</label>
            <input id="pf-name" name="name" type="text" class="c-admin-field__input" required value="${escapeHtml(existingProduct?.name || '')}" placeholder="e.g., HP 15s-eq2144au">
          </div>
        </div>

        <div class="c-admin-form-grid c-admin-form-grid--3 mb-4">
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-price">Selling Price (₹) *</label>
            <input id="pf-price" name="price" type="number" min="0" class="c-admin-field__input" required value="${escapeHtml(existingProduct?.price ?? '')}">
          </div>
          <div class="c-admin-field" data-section="non-service">
            <label class="c-admin-field__label" for="pf-stock">Stock Available *</label>
            <input id="pf-stock" name="stock" type="number" min="0" class="c-admin-field__input" value="${escapeHtml(existingProduct?.stock ?? 1)}">
          </div>
          <div class="c-admin-field" data-section="laptop-only">
            <label class="c-admin-field__label" for="pf-condition">Condition</label>
            <select id="pf-condition" name="conditionGrade" class="c-admin-field__select">
              <option value="Excellent" ${(existingProduct?.conditionGrade || '') === 'Excellent' ? 'selected' : ''}>Excellent</option>
              <option value="Good" ${(existingProduct?.conditionGrade || '') === 'Good' ? 'selected' : ''}>Good</option>
              <option value="Fair" ${(existingProduct?.conditionGrade || '') === 'Fair' ? 'selected' : ''}>Fair</option>
            </select>
          </div>
        </div>

        <div class="c-admin-form-grid c-admin-form-grid--3 mb-4" data-section="laptop-only">
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-brand">Brand</label>
            <input id="pf-brand" name="brand" type="text" class="c-admin-field__input" value="${escapeHtml(existingProduct?.brand || '')}" placeholder="HP, Dell, Lenovo...">
          </div>
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-model">Model</label>
            <input id="pf-model" name="model" type="text" class="c-admin-field__input" value="${escapeHtml(existingProduct?.model || '')}">
          </div>
          <div class="c-admin-field">
            <label class="c-admin-field__label" for="pf-warranty">Warranty (Months)</label>
            <input id="pf-warranty" name="warrantyMonths" type="number" min="0" class="c-admin-field__input" value="${escapeHtml(existingProduct?.warrantyMonths ?? 6)}">
          </div>
        </div>

        <!-- Laptop Specs -->
        <div data-section="laptop-only" class="mb-4">
          <h3 class="font-semibold text-primary mb-3">Laptop Specifications</h3>
          <div class="c-admin-form-grid c-admin-form-grid--3 mb-3">
            <div class="c-admin-field"><label class="c-admin-field__label">Processor</label><input name="spec_processor" class="c-admin-field__input" value="${escapeHtml(specs.processor || '')}" placeholder="Intel Core i5 / Ryzen 5"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">RAM</label><input name="spec_ram" class="c-admin-field__input" value="${escapeHtml(specs.ram || '')}" placeholder="8 GB DDR4"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Storage</label><input name="spec_storage" class="c-admin-field__input" value="${escapeHtml(specs.storage || '')}" placeholder="512 GB SSD"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Graphics</label><input name="spec_graphics" class="c-admin-field__input" value="${escapeHtml(specs.graphics || '')}" placeholder="Integrated"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Screen</label><input name="spec_display" class="c-admin-field__input" value="${escapeHtml(specs.display || '')}" placeholder="15.6&quot; FHD"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Operating System</label><input name="spec_os" class="c-admin-field__input" value="${escapeHtml(specs.os || 'Windows 11 Home')}"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Battery</label><input name="spec_battery" class="c-admin-field__input" value="${escapeHtml(specs.battery || '')}" placeholder="41 Wh"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Weight</label><input name="spec_weight" class="c-admin-field__input" value="${escapeHtml(specs.weight || '')}" placeholder="1.69 kg"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Ports (comma separated)</label><input name="spec_ports" class="c-admin-field__input" value="${escapeHtml(Array.isArray(specs.ports) ? specs.ports.join(', ') : (specs.ports || ''))}"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Webcam</label><input name="spec_webcam" class="c-admin-field__input" value="${escapeHtml(specs.webcam || '')}" placeholder="720p HD"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Keyboard</label><input name="spec_keyboard" class="c-admin-field__input" value="${escapeHtml(specs.keyboard || '')}" placeholder="Backlit"></div>
            <div class="c-admin-field"><label class="c-admin-field__label">Color</label><input name="spec_color" class="c-admin-field__input" value="${escapeHtml(specs.color || '')}" placeholder="Silver"></div>
          </div>
          <div class="c-admin-field">
            <span class="c-admin-field__label">Best For</span>
            <div class="c-admin-check-group">
              ${USE_CASES.map(
                (u) => `
                <label class="c-admin-check">
                  <input type="checkbox" name="useCases" value="${escapeHtml(u)}" ${useCases.has(u) ? 'checked' : ''}>
                  <span>${u}</span>
                </label>`
              ).join('')}
            </div>
          </div>
        </div>

        <!-- Accessory Fields -->
        <div data-section="accessory-only" class="mb-4">
          <div class="c-admin-form-grid c-admin-form-grid--2">
            <div class="c-admin-field">
              <label class="c-admin-field__label" for="pf-accessory-type">Accessory Type</label>
              <select id="pf-accessory-type" name="accessoryType" class="c-admin-field__select">
                ${unset ? '<option value="" selected>Not set</option>' : ''}
                ${ACCESSORY_TYPES.map((t) => `<option value="${escapeHtml(t)}" ${selectedAccessoryOption === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                <option value="__custom__" ${selectedAccessoryOption === '__custom__' ? 'selected' : ''}>Other (Enter manually)</option>
              </select>
              <input
                id="pf-accessory-custom-type"
                name="accessoryCustomType"
                type="text"
                class="c-admin-field__input mt-2"
                value="${escapeHtml(isCustomAccessoryType ? specs.type : '')}"
                placeholder="Enter accessory type (e.g., Laptop Stand, Dock)"
                ${selectedAccessoryOption === '__custom__' ? '' : 'hidden'}
              >
            </div>
            <div class="c-admin-field">
              <label class="c-admin-field__label">Brand</label>
              <input name="acc_brand" class="c-admin-field__input" value="${escapeHtml(existingProduct?.brand || 'Laptop Shop')}">
            </div>
            <div class="c-admin-field">
              <label class="c-admin-field__label">Compatibility</label>
              <input name="acc_compatibility" class="c-admin-field__input" value="${escapeHtml(specs.compatibility || '')}" placeholder="e.g., 15-inch laptops / USB-C">
            </div>
            <div class="c-admin-field">
              <label class="c-admin-field__label">Warranty (Months)</label>
              <input name="acc_warranty" type="number" min="0" class="c-admin-field__input" value="${escapeHtml(existingProduct?.warrantyMonths ?? 6)}">
            </div>
          </div>
        </div>

        <!-- Service Fields -->
        <div data-section="service-only" class="mb-4">
          <div class="c-admin-form-grid c-admin-form-grid--2">
            <div class="c-admin-field">
              <label class="c-admin-field__label">Service Type</label>
              <select name="serviceType" class="c-admin-field__select">
                ${unset ? '<option value="" selected>Not set</option>' : ''}
                ${SERVICE_TYPES.map((t) => `<option value="${escapeHtml(t)}" ${specs.type === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            <div class="c-admin-field">
              <label class="c-admin-field__label">Estimated Duration</label>
              <input name="service_duration" class="c-admin-field__input" value="${escapeHtml(specs.duration || '')}" placeholder="e.g., 2 hours">
            </div>
          </div>
        </div>

        <div class="c-admin-field mb-4">
          <label class="c-admin-field__label" for="pf-desc">Short Description</label>
          <textarea id="pf-desc" name="description" class="c-admin-field__textarea">${escapeHtml(existingProduct?.description || '')}</textarea>
        </div>

        <div class="c-admin-field mb-4" data-section="non-service">
          <label class="c-admin-check">
            <input type="checkbox" name="featured" ${existingProduct?.featured ? 'checked' : ''}>
            <span>Show in Homepage Featured Section</span>
          </label>
        </div>

        <div data-section="non-service">
          <span class="c-admin-field__label block mb-2">Product Photos</span>
          <div id="pf-uploader"></div>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="c-admin-btn c-admin-btn--outline" data-modal-close>Cancel</button>
      <button type="submit" form="admin-product-form" class="c-admin-btn c-admin-btn--primary" id="pf-save-btn">Save Product</button>
    `,
    onMount: (dlg) => {
      const form = dlg.querySelector('#admin-product-form');
      const catSelect = dlg.querySelector('#pf-category');
      const uploaderMount = dlg.querySelector('#pf-uploader');
      const uploader = mountImageUploader(uploaderMount, existingProduct?.images || {});

      const syncVisibility = () => {
        const cat = catSelect.value;
        dlg.querySelectorAll('[data-section="laptop-only"]').forEach((el) => {
          el.hidden = cat !== 'laptop';
        });
        dlg.querySelectorAll('[data-section="accessory-only"]').forEach((el) => {
          el.hidden = cat !== 'accessory';
        });
        dlg.querySelectorAll('[data-section="service-only"]').forEach((el) => {
          el.hidden = cat !== 'service';
        });
        dlg.querySelectorAll('[data-section="non-service"]').forEach((el) => {
          el.hidden = cat === 'service';
        });
      };

      catSelect.addEventListener('change', syncVisibility);
      syncVisibility();

      const accTypeSelect = dlg.querySelector('#pf-accessory-type');
      const accCustomInput = dlg.querySelector('#pf-accessory-custom-type');
      const syncAccessoryType = () => {
        if (!accTypeSelect || !accCustomInput) return;
        const isCustom = accTypeSelect.value === '__custom__';
        accCustomInput.hidden = !isCustom;
        if (!isCustom) errors.dismiss('accessoryCustomType');
        if (isCustom && !accCustomInput.value.trim()) {
          accCustomInput.focus();
        }
      };
      accTypeSelect?.addEventListener('change', syncAccessoryType);

      let loadedStock = Number(existingProduct?.stock ?? 0);
      const errors = watchFields(
        form,
        {
          name: required('Enter a product name.'),
          price: numberProblem('Enter the selling price in rupees, 0 or more.'),
          stock: numberProblem('Enter how many are in stock, as a whole number.', { whole: true }),
          warrantyMonths: numberProblem('Enter whole months from 0 to 120.', { whole: true, max: 120, emptyOk: true }),
          acc_warranty: numberProblem('Enter whole months from 0 to 120.', { whole: true, max: 120, emptyOk: true }),
          accessoryCustomType: required('Enter the accessory type.'),
        },
        { errorClass: 'c-admin-field__error' }
      );
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const category = fd.get('category');
        const wanted = ['name', 'price'];
        if (category !== 'service') wanted.push('stock');
        if (category === 'laptop') wanted.push('warrantyMonths');
        if (category === 'accessory') {
          wanted.push('acc_warranty');
          if (fd.get('accessoryType') === '__custom__') wanted.push('accessoryCustomType');
        }
        if (!errors.check(wanted)) return;
        const name = String(fd.get('name') || '').trim();
        const price = Number(fd.get('price'));

        let payload;
        if (category === 'laptop') {
          const portsRaw = String(fd.get('spec_ports') || '');
          payload = {
            ...(existingProduct || {}),
            _originalSlug: existingProduct?.slug || null,
            slug: existingProduct?.slug || slugify(name),
            name,
            category: 'laptop',
            brand: String(fd.get('brand') || '').trim() || 'Laptop Shop',
            model: String(fd.get('model') || '').trim(),
            price,
            currency: 'INR',
            condition: fd.get('conditionGrade') || 'Good',
            conditionGrade: fd.get('conditionGrade') || 'Good',
            warrantyMonths: Number(fd.get('warrantyMonths') || 6),
            stock: Math.max(0, Number(fd.get('stock') || 0)),
            specifications: {
              processor: String(fd.get('spec_processor') || '').trim(),
              ram: String(fd.get('spec_ram') || '').trim(),
              storage: String(fd.get('spec_storage') || '').trim(),
              graphics: String(fd.get('spec_graphics') || '').trim(),
              display: String(fd.get('spec_display') || '').trim(),
              os: String(fd.get('spec_os') || '').trim(),
              battery: String(fd.get('spec_battery') || '').trim(),
              weight: String(fd.get('spec_weight') || '').trim(),
              ports: portsRaw ? portsRaw.split(',').map((s) => s.trim()).filter(Boolean) : [],
              webcam: String(fd.get('spec_webcam') || '').trim(),
              keyboard: String(fd.get('spec_keyboard') || '').trim(),
              color: String(fd.get('spec_color') || '').trim(),
            },
            useCases: fd.getAll('useCases'),
            images: uploader.getImages(),
            featured: Boolean(fd.get('featured')),
            description: String(fd.get('description') || '').trim(),
          };
        } else if (category === 'accessory') {
          const selectedAccType = fd.get('accessoryType');
          const resolvedAccType =
            selectedAccType === '__custom__'
              ? String(fd.get('accessoryCustomType') || '').trim()
              : String(selectedAccType || '').trim();
          payload = {
            ...(existingProduct || {}),
            _originalSlug: existingProduct?.slug || null,
            slug: existingProduct?.slug || slugify(name),
            name,
            category: 'accessory',
            brand: String(fd.get('acc_brand') || 'Laptop Shop').trim(),
            price,
            currency: 'INR',
            condition: 'New',
            warrantyMonths: Number(fd.get('acc_warranty') || 6),
            stock: Math.max(0, Number(fd.get('stock') || 0)),
            specifications: {
              ...(existingProduct?.specifications || {}),
              type: resolvedAccType,
              compatibility: String(fd.get('acc_compatibility') || '').trim(),
            },
            images: uploader.getImages(),
            featured: Boolean(fd.get('featured')),
            description: String(fd.get('description') || '').trim(),
          };
        } else {
          payload = {
            ...(existingProduct || {}),
            _originalSlug: existingProduct?.slug || null,
            slug: existingProduct?.slug || slugify(name),
            name,
            category: 'service',
            price,
            currency: 'INR',
            stock: 999,
            specifications: {
              ...(existingProduct?.specifications || {}),
              type: fd.get('serviceType'),
              duration: String(fd.get('service_duration') || '').trim(),
              description: String(fd.get('description') || '').trim(),
            },
            featured: false,
            description: String(fd.get('description') || '').trim(),
          };
        }

        if (existingProduct && category !== 'service') payload._loadedStock = loadedStock;
        const saveBtn = dlg.querySelector('#pf-save-btn');
        saveBtn.disabled = true;
        try {
          const { product, saveResult } = await save(payload, { exportFile: true });
          const where =
            saveResult.method === 'live'
              ? 'Saved — live on your website now!'
              : saveResult.method === 'folder'
                ? 'Saved directly to your shop folder!'
                : 'Saved! Product file downloaded to your Downloads folder.';
          showToast(`${product.name}: ${where}`, 'success');
          close();
          onSaved?.(product);
        } catch (err) {
          if (err.code === 'stock_changed') {
            loadedStock = err.data.stock;
            const stockInput = dlg.querySelector('#pf-stock');
            stockInput.value = String(loadedStock);
            stockInput.focus();
            showToast(`${err.message} Perhaps one was sold. Check the stock number, then save again.`, 'warning', 8000);
          } else {
            errors.show(err.errors || {});
            showToast(err.message || 'Could not save product.', 'error');
          }
        } finally {
          saveBtn.disabled = false;
        }
      });
    },
  });

  return dialog;
}
