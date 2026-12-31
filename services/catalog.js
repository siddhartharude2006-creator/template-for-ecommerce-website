import { api } from './api.js';
import { config } from './config.js';
import { activeFilterLabels, filters, laptopFilterOptions } from './filters.js';
import { closestMatches, preferLaptops } from './search.js';
import { watchFields } from './formErrors.js';
import { phoneProblem, required } from './fieldChecks.js';
import { reportProblem } from './problemReporter.js';
import { whatsapp } from './whatsapp.js';
import { cart } from './cart.js';
import { wishlist } from './wishlist.js';
import { escapeHtml } from './utils.js';
import { setCounter } from './motion.js';
import { applyClaims, discountPercent, stockClaims } from './claims.js';
import { reviewCardHtml } from './reviewText.js';
import { apiClient, isBackendConfigured } from './apiClient.js';
import { buildProductJsonLd, serializeJsonLd } from './productSchema.js';
import placeholderLaptopUrl from '../assets/images/placeholder-laptop.svg';
import placeholderAccessoryUrl from '../assets/images/placeholder-accessory.svg';

const localProductImages = import.meta.glob('../product-images/**/*.{webp,jpg,jpeg,png,svg}', {
  eager: true,
  import: 'default',
});

/** The product's own photo, or '' when there is none. */
function productPhoto(product, variant = 'main') {
  const rawPath = product?.images?.[variant] || product?.images?.main || '';
  if (/^(data:image\/|https?:\/\/|\/assets\/)/.test(rawPath)) return rawPath;
  return localProductImages[rawPath] || '';
}

function resolveProductImage(product, variant = 'main') {
  return productPhoto(product, variant) || (product?.category === 'accessory' ? placeholderAccessoryUrl : placeholderLaptopUrl);
}

function formatSpecLabel(key) {
  const upperWords = new Set(['ram', 'ssd', 'cpu', 'gpu', 'os', 'dpi', 'usb', 'led', 'pd']);
  return String(key || '')
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      upperWords.has(word.toLowerCase())
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(' ');
}

function formatInr(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN');
}

function getDetailHref(product) {
  if (product.category === 'accessory') {
    return `/accessory-detail.html?slug=${encodeURIComponent(product.slug)}`;
  }
  if (product.category === 'service') {
    return `/services.html?service=${encodeURIComponent(product.slug)}#booking`;
  }
  return `/laptop-detail.html?slug=${encodeURIComponent(product.slug)}`;
}

/** Category → colour scope (see .hue-* in assets/css/global.css). */
const CATEGORY_HUES = { laptop: 'hue-laptop', accessory: 'hue-accessory', service: 'hue-service' };
const hueClass = (product) => CATEGORY_HUES[product?.category] || 'hue-laptop';

/** Colour scope for a list where hue is only rhythm (brands, reviews). */
const HUE_CYCLE = ['hue-laptop', 'hue-service', 'hue-accessory', 'hue-people'];

/** What each condition grade means; the same words everywhere on the site. */
const GRADE_MEANING = {
  excellent: 'Like new, minimal signs of use',
  good: 'Light cosmetic wear, 100% functional',
  fair: 'Visible cosmetic wear, 100% functional',
  new: 'Brand new sealed or unused item',
};

/** Sellers use the same grade names for different things, so say what ours mean. */
function gradeGuideHtml() {
  const rows = ['Excellent', 'Good', 'Fair']
    .map((grade) => `<div><dt>${renderConditionBadge({ conditionGrade: grade })}</dt><dd>${GRADE_MEANING[grade.toLowerCase()]}</dd></div>`)
    .join('');
  return `
    <details class="c-grades">
      <summary>What do Excellent, Good and Fair mean?</summary>
      <dl class="c-grades__list">${rows}</dl>
    </details>`;
}

/** Stroke icons for the service keycaps, matched on the service slug. */
const SERVICE_ICONS = [
  [/clean/, '<path d="M12 3v7M8 10h8l2 11H6zM10 21v-4M14 21v-4"/>'],
  [/ram|memory/, '<path d="M3 7h18v9H3zM7 10v3M12 10v3M17 10v3M6 16v3M10 16v3M14 16v3M18 16v3"/>'],
  [/ssd|storage/, '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="4"/><path d="M8 18h3"/>'],
  [/trade|exchange/, '<path d="M4 8h14l-4-4M20 16H6l4 4"/>'],
  [/windows|install|os/, '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6M9 11l3 3 3-3M8 21h8"/>'],
];
const SERVICE_ICON_DEFAULT = '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7 6.3 21l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.8-.7-.7-2.8z"/>';

function serviceIcon(slug) {
  const match = SERVICE_ICONS.find(([re]) => re.test(String(slug || '').toLowerCase()));
  return match ? match[1] : SERVICE_ICON_DEFAULT;
}

function renderConditionBadge(product) {
  const grade = product.conditionGrade || product.condition;
  if (!grade) return '';
  const lower = grade.toLowerCase();
  const variant =
    lower === 'excellent' || lower === 'new'
      ? 'c-badge--excellent'
      : lower === 'good'
        ? 'c-badge--good'
        : 'c-badge--fair';
  return `<span class="c-badge c-badge--condition ${variant}">${escapeHtml(grade)}</span>`;
}

function renderSpecRows(product) {
  const specs = product.specifications || {};
  const entries =
    product.category === 'laptop'
      ? [
          ['Processor', specs.processor],
          ['RAM', specs.ram],
          ['Storage', specs.storage],
          ['Display', specs.display],
        ]
      : Object.entries(specs)
          .slice(0, 4)
          .map(([k, v]) => [formatSpecLabel(k), v]);

  const valid = entries.filter(([, val]) => val !== undefined && val !== null && val !== '');
  if (!valid.length) return '';

  return `
    <dl class="c-product-card__specs">
      ${valid
        .map(
          ([label, val]) => `
        <div class="c-product-card__spec">
          <dt class="c-product-card__spec-label">${escapeHtml(label)}</dt>
          <dd class="c-product-card__spec-value">${escapeHtml(Array.isArray(val) ? val.join(', ') : val)}</dd>
        </div>`
        )
        .join('')}
    </dl>`;
}

export function renderProductCard(product, index) {
  // The first photos are on screen at once: waiting to load them delays the page.
  const loading = index < 2 ? `loading="eager"${index === 0 ? ' fetchpriority="high"' : ''}` : 'loading="lazy"';
  const detailUrl = getDetailHref(product);
  const imgSrc = resolveProductImage(product, 'thumbnail');
  const stockBadge =
    Number(product.stock) > 0
      ? '<span class="c-badge c-badge--stock">In Stock</span>'
      : '<span class="c-badge badge-out-of-stock">Out of Stock</span>';
  const warrantyBadge = product.warrantyMonths
    ? `<span class="c-badge c-badge--warranty">${escapeHtml(product.warrantyMonths)} Mo Warranty</span>`
    : '';

  const discountPct = discountPercent(product);
  const hasDiscount = discountPct > 0;

  const useCasesHtml =
    Array.isArray(product.useCases) && product.useCases.length
      ? `<div class="c-product-card__use-cases">${product.useCases
          .map((u) => `<span class="c-product-card__use-case">${escapeHtml(u)}</span>`)
          .join('')}</div>`
      : '';

  const enquirePayload = enquiryAttr(product);

  const isService = product.category === 'service';
  const isOutOfStock = !isService && Number(product.stock || 0) <= 0;
  const isWishlisted = wishlist.has(product.slug);
  const priceDisplay = isService
    ? Number(product.price) > 0
      ? `From ${formatInr(product.price)}`
      : 'Request Quote'
    : formatInr(product.price);

  return `
    <article class="c-product-card ${hueClass(product)}" data-product-slug="${escapeHtml(product.slug)}">
      <div class="c-product-card__image-wrapper">
        <a href="${detailUrl}" class="c-product-card__image-link" tabindex="-1" aria-hidden="true">
          <img
            src="${escapeHtml(imgSrc)}"
            alt="${escapeHtml(product.name)}"
            class="c-product-card__image"
            ${loading}
            width="300"
            height="225"
          >
        </a>
        <div class="c-product-card__badges">
          ${renderConditionBadge(product)}
          ${!isService ? stockBadge : ''}
          ${warrantyBadge}
        </div>
      </div>

      <div class="c-product-card__content">
        <div class="c-product-card__meta">
          <span class="c-product-card__brand">${escapeHtml(product.brand || config.shop.name)}</span>
          <span class="c-product-card__category">${escapeHtml(product.category)}</span>
        </div>

        <h3 class="c-product-card__title">
          <a href="${detailUrl}" class="c-product-card__title-link">${escapeHtml(product.name)}</a>
        </h3>

        ${
          product.description
            ? `<p class="c-product-card__description">${escapeHtml(product.description)}</p>`
            : ''
        }

        ${renderSpecRows(product)}
        ${useCasesHtml}

        <div class="c-product-card__footer">
          <div class="c-product-card__price-wrapper">
            <span class="c-product-card__price">${priceDisplay}</span>
            ${hasDiscount ? `<span class="c-product-card__original-price">${formatInr(product.originalPrice)}</span>` : ''}
            ${discountPct > 0 ? `<span class="c-product-card__discount">${discountPct}% OFF</span>` : ''}
          </div>
          <div class="c-product-card__actions">
            ${
              isService
                ? `<a href="${detailUrl}" class="c-btn c-btn--primary c-btn--sm c-btn--full">Book Service</a>`
                : `<button class="c-btn c-btn--primary c-btn--sm" data-add-to-cart="${escapeHtml(product.slug)}" type="button" aria-label="${isOutOfStock ? 'Out of Stock' : 'Add to Cart'}: ${escapeHtml(product.name)}" ${isOutOfStock ? 'disabled aria-disabled="true"' : ''}>${isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</button>
                   <button class="c-btn c-btn--outline c-btn--sm" data-whatsapp-enquire='${enquirePayload}' type="button" aria-label="WhatsApp about ${escapeHtml(product.name)}">WhatsApp</button>
                   <button class="c-btn c-btn--ghost c-btn--sm ${isWishlisted ? 'is-wishlisted' : ''}" data-wishlist-toggle="${escapeHtml(product.slug)}" type="button" aria-label="${isWishlisted ? 'Saved' : 'Save'} ${escapeHtml(product.name)}" aria-pressed="${isWishlisted}">${isWishlisted ? '♥ Saved' : '♡ Save'}</button>
                   <a href="${detailUrl}" class="c-btn c-btn--ghost c-btn--sm c-product-card__details" aria-label="Details of ${escapeHtml(product.name)}">Details</a>`
            }
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderServiceCard(service) {
  const includes = Array.isArray(service.specifications?.includes)
    ? service.specifications.includes
    : [];
  const duration = service.specifications?.duration;

  return `
    <article class="card c-service hue-service p-4 flex flex-col justify-between" data-service-slug="${escapeHtml(service.slug)}">
      <div>
        <div class="flex items-center justify-between mb-3">
          <span class="c-keycap">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${serviceIcon(service.slug)}</svg>
          </span>
          ${duration ? `<span class="badge badge-info">${escapeHtml(duration)}</span>` : ''}
        </div>
        <h3 class="c-service__name font-semibold text-primary mt-4 mb-2">${escapeHtml(service.name)}</h3>
        <p class="text-sm text-gray-500 mb-3">${escapeHtml(service.description || service.specifications?.description || '')}</p>
        ${
          includes.length
            ? `<ul class="list-disc pl-5 text-xs text-gray-600 space-y-1 mb-4">
                ${includes.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
              </ul>`
            : ''
        }
      </div>
      <div class="flex items-center justify-between pt-3 border-t border-gray-200">
        <span class="font-semibold text-primary text-sm">
          ${Number(service.price) > 0 ? `From ${formatInr(service.price)}` : 'Free Estimate'}
        </span>
        <a href="#booking" class="btn btn-primary btn-sm" data-book-service="${escapeHtml(service.name)}">Book Now</a>
      </div>
    </article>
  `;
}

/** Fill the homepage stats strip from live catalog data (count-up via motion.js). */
async function renderHomeStats() {
  const strip = document.querySelector('[data-home-stats]');
  if (!strip) return;
  const [laptops, accessories] = await Promise.all([
    api.getProducts({ category: 'laptop' }),
    api.getProducts({ category: 'accessory' }),
  ]);
  const inStock = laptops.filter((l) => Number(l.stock) > 0).length;
  const brands = new Set(laptops.map((l) => l.brand).filter(Boolean)).size;
  const warranty = stockClaims(laptops).months;
  const values = { laptops: inStock, brands, accessories: accessories.length, warranty };
  strip.querySelectorAll('[data-stat]').forEach((el) => setCounter(el, values[el.dataset.stat] ?? 0));
  // "0 mo shop warranty" would read as a claim of its own
  if (!warranty) strip.querySelector('[data-stat="warranty"]').parentElement.hidden = true;
}

/** The reviews the owner shows (Admin → Reviews). None, or no live API: the section stays hidden. */
async function renderReviews() {
  const section = document.getElementById('reviews');
  const grid = document.getElementById('reviews-grid');
  if (!section || !grid || !isBackendConfigured()) return;
  try {
    const reviews = (await apiClient.listReviews()) || [];
    if (!reviews.length) return;
    grid.innerHTML = reviews.map(reviewCardHtml).join('');
    section.hidden = false;
  } catch (err) {
    console.warn('Could not load customer reviews:', err.message);
  }
}

/** Warranty and discount wording that follows the laptops in stock (services/claims.js). */
async function initClaims() {
  if (!document.querySelector('[data-claim]')) return;
  try {
    applyClaims(await api.getProducts({ category: 'laptop' }));
  } catch (err) {
    console.warn('Showing the general warranty text:', err.message); // the page's own wording stays
  }
}

async function initHomePage() {
  const featuredGrid = document.getElementById('featured-laptops');
  if (featuredGrid) {
    const allLaptops = await api.getProducts({ category: 'laptop' });
    let laptops = allLaptops.filter((l) => Boolean(l.featured));
    if (!laptops.length) {
      laptops = allLaptops;
    }
    const shown = laptops.slice(0, 8);
    // Below the hero, so these photos can wait.
    featuredGrid.innerHTML = shown.map((p) => renderProductCard(p)).join('');

    const sectionContainer = featuredGrid.parentElement;
    if (allLaptops.length > shown.length && sectionContainer && !sectionContainer.querySelector('#view-all-laptops-cta')) {
      const ctaWrap = document.createElement('div');
      ctaWrap.id = 'view-all-laptops-cta';
      ctaWrap.className = 'mt-8 text-center';
      ctaWrap.innerHTML = `<a href="/laptops.html" class="btn btn-outline">View All Laptops (${allLaptops.length})</a>`;
      sectionContainer.appendChild(ctaWrap);
    }
  }

  const brandLogos = document.getElementById('brand-logos');
  if (brandLogos) {
    const laptops = await api.getProducts({ category: 'laptop' });
    const brands = [...new Set(laptops.map((l) => l.brand).filter(Boolean))];
    brandLogos.innerHTML = brands
      .map(
        (brand, i) => `
        <a href="/laptops.html?brand=${encodeURIComponent(brand)}" class="card p-4 fx-brand-card ${HUE_CYCLE[i % HUE_CYCLE.length]}">
          <span class="fx-brand-card__name">${escapeHtml(brand)}</span>
          <span class="fx-brand-card__pill" aria-hidden="true">Shop now</span>
        </a>`
      )
      .join('');
  }

  await renderHomeStats();

  await renderReviews();

  const mapContainer = document.getElementById('map-container');
  if (mapContainer && mapContainer.children.length === 0) {
    mapContainer.innerHTML = `
      <div class="c-store">
        <h3 class="font-semibold mb-2">Visit Our Store for Pickup &amp; Demo</h3>
        <p class="mb-2">${escapeHtml(config.shop.address)}, ${escapeHtml(config.shop.city)}</p>
        <p class="text-sm m-0">Mon–Fri: ${escapeHtml(config.shop.hours.weekdays)} · Sat: ${escapeHtml(config.shop.hours.saturday)} · Sun: ${escapeHtml(config.shop.hours.sunday)}</p>
      </div>`;
  }
}

async function initLaptopsPage() {
  const laptopGrid = document.getElementById('laptop-grid');
  if (!laptopGrid) return;

  const allLaptops = await api.getProducts({ category: 'laptop' });
  let filterState = filters.parseUrlParams();
  const filterBar = document.getElementById('laptop-filter-bar');

  const activeFilterCount = () => activeFilterLabels(filterState).length + (filterState.sort ? 1 : 0);
  const hasActiveFilters = () => activeFilterCount() > 0;
  const SELECTS = {
    brand: 'filter-brand',
    condition: 'filter-condition',
    maxPrice: 'filter-max-price',
    ram: 'filter-ram',
    storage: 'filter-storage',
    processor: 'filter-processor',
    gpu: 'filter-gpu',
    display: 'filter-display',
    useCase: 'filter-use-case',
    sort: 'sort-laptops',
  };

  const renderChips = () => {
    const box = document.getElementById('laptop-filter-chips');
    if (!box) return;
    const active = activeFilterLabels(filterState);
    box.hidden = !active.length;
    box.innerHTML = active
      .map(
        ({ key, value = '', label }) =>
          `<button type="button" class="c-chip" data-remove-filter="${key}" data-value="${escapeHtml(value)}" aria-label="Remove filter: ${escapeHtml(label)}">${escapeHtml(label)} <span aria-hidden="true">×</span></button>`
      )
      .join('');
  };

  const removeFilter = (key, value) => {
    if (key === 'useCases') filterState.useCases = filterState.useCases.filter((u) => u !== value);
    else delete filterState[key];
    const select = document.getElementById(SELECTS[key]);
    if (select) select.value = '';
    render();
  };

  const syncUrl = () => {
    const qs = filters.stringifyParams(filterState);
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  };

  const render = () => {
    const filtered = filters.apply(allLaptops, filterState);
    const countEl = document.getElementById('laptop-count');
    if (countEl) countEl.textContent = String(filtered.length);
    const announce = document.getElementById('laptop-count-status');
    if (announce) announce.textContent = `${filtered.length} ${filtered.length === 1 ? 'laptop' : 'laptops'} shown`;
    renderChips();
    const clearBtn = document.getElementById('clear-laptop-filters');
    if (clearBtn) clearBtn.hidden = !hasActiveFilters();
    const toggleBtn = document.getElementById('toggle-mobile-filters');
    if (toggleBtn) toggleBtn.textContent = `Filters & Sort${hasActiveFilters() ? ` (${activeFilterCount()})` : ''}`;

    syncUrl();

    if (filtered.length === 0) {
      laptopGrid.innerHTML = `
        <div class="p-4 text-center card" style="grid-column: 1 / -1;">
          <p class="text-gray-600 mb-4">No laptops match your selected filters.</p>
          <button type="button" id="empty-clear-filters" class="btn btn-outline btn-sm">Clear Filters</button>
        </div>`;
      document.getElementById('empty-clear-filters')?.addEventListener('click', resetFilters);
      return;
    }
    laptopGrid.innerHTML = filtered.map(renderProductCard).join('');
  };

  const resetFilters = () => {
    filterState = { useCases: [] };
    Object.values(SELECTS).forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    render();
    // The Clear Filters button that was pressed is now gone.
    const heading = filterBar?.querySelector('h1');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus();
  };

  if (filterBar) {
    const options = laptopFilterOptions(allLaptops);
    const { brands, conditions, rams, storages, useCases } = options;
    // A value from the address bar stays in its list even if no step or laptop has it.
    const withCurrent = (list, current) => (current && !list.includes(current) ? [...list, current] : list);
    const budgets = withCurrent(options.budgets, filterState.maxPrice).sort((x, y) => x - y);
    const processors = withCurrent(options.processors, filterState.processor);
    const screens = withCurrent(options.screens, Number(filterState.display) || 0);

    filterBar.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h1 class="heading-3 m-0">Refurbished Laptops (<span id="laptop-count">${allLaptops.length}</span>)</h1>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="toggle-mobile-filters" class="btn btn-outline btn-sm" aria-expanded="false" aria-controls="laptop-filter-controls">
            Filters &amp; Sort
          </button>
          <button type="button" id="clear-laptop-filters" class="btn btn-ghost btn-sm" ${hasActiveFilters() ? '' : 'hidden'}>
            Clear Filters
          </button>
        </div>
      </div>
      <div id="laptop-filter-chips" class="c-chips" role="group" aria-label="Filters in use" hidden></div>
      <div id="laptop-filter-controls" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 bg-gray-50 border border-gray-200 rounded-xl">
        <select id="filter-brand" class="form-input" aria-label="Filter by brand">
          <option value="">All Brands</option>
          ${brands.map((b) => `<option value="${escapeHtml(b)}" ${filterState.brand?.toLowerCase() === b.toLowerCase() ? 'selected' : ''}>${escapeHtml(b)}</option>`).join('')}
        </select>
        <select id="filter-condition" class="form-input" aria-label="Filter by condition">
          <option value="">All Conditions</option>
          ${conditions.map((c) => `<option value="${escapeHtml(c)}" ${filterState.condition?.toLowerCase() === c.toLowerCase() ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
        </select>
        <select id="filter-max-price" class="form-input" aria-label="Filter by max price">
          <option value="">Any Budget</option>
          ${budgets.map((p) => `<option value="${escapeHtml(p)}" ${filterState.maxPrice === p ? 'selected' : ''}>Under ${formatInr(p)}</option>`).join('')}
        </select>
        <select id="filter-ram" class="form-input" aria-label="Filter by RAM">
          <option value="">Any RAM</option>
          ${rams.map((r) => `<option value="${escapeHtml(r)}" ${filterState.ram === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
        </select>
        <select id="filter-storage" class="form-input" aria-label="Filter by storage">
          <option value="">Any Storage</option>
          ${storages.map((s) => `<option value="${escapeHtml(s)}" ${filterState.storage === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
        </select>
        <select id="filter-processor" class="form-input" aria-label="Filter by processor">
          <option value="">Any Processor</option>
          ${processors.map((p) => `<option value="${escapeHtml(p)}" ${filterState.processor === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
        </select>
        <select id="filter-gpu" class="form-input" aria-label="Filter by GPU">
          <option value="">Any Graphics</option>
          <option value="NVIDIA" ${filterState.gpu === 'NVIDIA' ? 'selected' : ''}>NVIDIA Dedicated</option>
          <option value="Radeon" ${filterState.gpu === 'Radeon' ? 'selected' : ''}>AMD Radeon</option>
          <option value="Intel" ${filterState.gpu === 'Intel' ? 'selected' : ''}>Intel Integrated / Iris</option>
          <option value="Apple" ${filterState.gpu === 'Apple' ? 'selected' : ''}>Apple GPU</option>
        </select>
        <select id="filter-display" class="form-input" aria-label="Filter by display size">
          <option value="">Any Display Size</option>
          ${screens.map((size) => `<option value="${escapeHtml(size)}" ${Number(filterState.display) === size ? 'selected' : ''}>${size}"</option>`).join('')}
        </select>
        <select id="filter-use-case" class="form-input" aria-label="Filter by use case">
          <option value="">Any Use Case</option>
          ${useCases.map((u) => `<option value="${escapeHtml(u)}" ${filterState.useCase === u ? 'selected' : ''}>${escapeHtml(u)}</option>`).join('')}
        </select>
        <select id="sort-laptops" class="form-input" aria-label="Sort laptops">
          <option value="">Sort: Default</option>
          <option value="featured" ${filterState.sort === 'featured' ? 'selected' : ''}>Featured First</option>
          <option value="price-asc" ${filterState.sort === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
          <option value="price-desc" ${filterState.sort === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
          <option value="warranty-desc" ${filterState.sort === 'warranty-desc' ? 'selected' : ''}>Warranty: Longest First</option>
        </select>
      </div>
      <p id="laptop-count-status" class="visually-hidden" role="status"></p>
      ${gradeGuideHtml()}`;

    document.getElementById('laptop-filter-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-remove-filter]');
      if (!chip) return;
      const index = [...chip.parentElement.children].indexOf(chip);
      removeFilter(chip.dataset.removeFilter, chip.dataset.value);
      // Keep the keyboard where it was: the next chip, or the filters button.
      const chips = document.querySelectorAll('#laptop-filter-chips .c-chip');
      const next = chips[Math.min(index, chips.length - 1)] || document.getElementById('toggle-mobile-filters');
      if (next?.offsetParent) next.focus();
      else document.getElementById('filter-brand')?.focus();
    });

    const controls = document.getElementById('laptop-filter-controls');
    const mobileToggle = document.getElementById('toggle-mobile-filters');
    // From 1024px surface.css always shows the panel and hides the button.
    // On phones it starts closed: the labels above say which filters are on.
    mobileToggle?.addEventListener('click', () => {
      const open = controls.classList.toggle('is-open');
      mobileToggle.setAttribute('aria-expanded', String(open));
    });

    const bindSelect = (id, key, transform = (v) => v || undefined) => {
      document.getElementById(id)?.addEventListener('change', (e) => {
        filterState[key] = transform(e.target.value);
        render();
      });
    };

    bindSelect('filter-brand', 'brand');
    bindSelect('filter-condition', 'condition');
    bindSelect('filter-max-price', 'maxPrice', (v) => (v ? Number(v) : undefined));
    bindSelect('filter-ram', 'ram');
    bindSelect('filter-storage', 'storage');
    bindSelect('filter-processor', 'processor');
    bindSelect('filter-gpu', 'gpu');
    bindSelect('filter-display', 'display');
    bindSelect('filter-use-case', 'useCase');
    bindSelect('sort-laptops', 'sort');
    document.getElementById('clear-laptop-filters')?.addEventListener('click', resetFilters);
  }

  render();
}

async function initAccessoriesPage() {
  const accessoryGrid = document.getElementById('accessory-grid');
  if (!accessoryGrid) return;

  const accessories = await api.getProducts({ category: 'accessory' });
  const filterBar = document.getElementById('accessory-filter-bar');
  const filterState = filters.parseUrlParams();

  const render = () => {
    const filtered = filters.apply(accessories, filterState);
    const countEl = document.getElementById('accessory-count');
    if (countEl) countEl.textContent = String(filtered.length);
    const announce = document.getElementById('accessory-count-status');
    if (announce) announce.textContent = `${filtered.length} ${filtered.length === 1 ? 'accessory' : 'accessories'} shown`;
    if (!filtered.length) {
      accessoryGrid.innerHTML = '<div class="card p-4 text-center" style="grid-column: 1 / -1;"><p class="text-gray-600 m-0">No accessories match your filter.</p></div>';
      return;
    }
    accessoryGrid.innerHTML = filtered.map(renderProductCard).join('');
  };

  // Kept in the address, so Back from a product shows the same list.
  const choose = (key, value) => {
    filterState[key] = value || undefined;
    const qs = filters.stringifyParams(filterState);
    window.history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
    render();
  };

  if (filterBar) {
    const brands = [...new Set(accessories.map((a) => a.brand).filter(Boolean))].sort();
    filterBar.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h1 class="heading-3 m-0">Laptop Accessories (<span id="accessory-count">${accessories.length}</span>)</h1>
        <div class="flex flex-wrap items-center gap-3">
          <select id="acc-filter-brand" class="form-input" style="width:auto;" aria-label="Filter accessories by brand">
            <option value="">All Brands</option>
            ${brands.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('')}
          </select>
          <select id="acc-sort" class="form-input" style="width:auto;" aria-label="Sort accessories">
            <option value="">Sort: Default</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>
      <p id="accessory-count-status" class="visually-hidden" role="status"></p>`;
    document.getElementById('acc-filter-brand')?.addEventListener('change', (e) => {
      choose('brand', e.target.value);
    });
    document.getElementById('acc-sort')?.addEventListener('change', (e) => {
      choose('sort', e.target.value);
    });
    const brandSelect = document.getElementById('acc-filter-brand');
    brandSelect.value = brands.find((b) => b.toLowerCase() === filterState.brand?.toLowerCase()) || '';
    document.getElementById('acc-sort').value = filterState.sort?.startsWith('price-') ? filterState.sort : '';
  }

  render();
}

async function initServicesPage() {
  const servicesGrid = document.getElementById('services-grid');
  if (!servicesGrid) return;

  const bookingForm = document.getElementById('service-booking-form');
  if (bookingForm && bookingForm.dataset.bound !== 'true') {
    bookingForm.dataset.bound = 'true';
    const errors = watchFields(bookingForm, { customerName: required('Enter your name.'), phone: phoneProblem });
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(bookingForm);
      const customerName = String(fd.get('customerName') || '').trim();
      const phone = String(fd.get('phone') || '').trim();
      const brand = String(fd.get('brand') || '').trim();
      const model = String(fd.get('model') || '').trim();
      const issue = String(fd.get('issue') || '').trim();
      const preferredDate = String(fd.get('preferredDate') || '').trim();

      if (!errors.check()) return;

      whatsapp.handleBookingSubmit({
        serviceType: 'repair/upgrade',
        customerName,
        phone,
        brand,
        model,
        issue,
        preferredDate,
      });
    });
  }

  const services = await api.getProducts({ category: 'service' });
  servicesGrid.innerHTML = services.map(renderServiceCard).join('');
  // Give up the reserved room before scrolling to the form, or the target moves mid-scroll.
  servicesGrid.removeAttribute('aria-busy');

  const bookService = (serviceName, focus) => {
    const issueField = document.querySelector('#service-booking-form textarea[name="issue"]');
    // Coming from a link, leave alone what the customer has already typed.
    if (!focus && issueField?.value.trim()) return;
    if (issueField) {
      issueField.value = `Interested in: ${serviceName}`;
      if (focus) issueField.focus({ preventScroll: true });
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('booking')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  };

  servicesGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-book-service]');
    if (!btn) return;
    bookService(btn.dataset.bookService, true);
  });

  const wanted = services.find((item) => item.slug === new URLSearchParams(window.location.search).get('service'));
  // Not while someone is filling in the form: the page must not jump under them.
  if (wanted && !bookingForm?.contains(document.activeElement)) bookService(wanted.name, false);
  // Opened at #booking: the cards have just pushed the form further down.
  else if (window.location.hash === '#booking' && !bookingForm?.contains(document.activeElement)) {
    document.getElementById('booking')?.scrollIntoView({ behavior: 'instant' });
  }
}

async function initSearchPage() {
  const resultsGrid = document.getElementById('search-results-grid');
  if (!resultsGrid) return;

  const params = new URLSearchParams(window.location.search);
  const query = (params.get('q') || '').trim();
  const searchTermEl = document.getElementById('search-term');
  if (searchTermEl) {
    searchTermEl.textContent = query || 'all products';
  }
  // Keep the words in the search boxes so they can be changed.
  document.querySelectorAll('input[name="q"]').forEach((input) => {
    input.value = query;
  });

  const results = preferLaptops(await api.getProducts({ search: query }), query);
  const countEl = document.getElementById('search-count');
  if (countEl) countEl.textContent = `${results.length} ${results.length === 1 ? 'result' : 'results'}`;
  if (results.length) {
    resultsGrid.innerHTML = results.map(renderProductCard).join('');
    return;
  }

  const closest = closestMatches(await api.getProducts(), query);
  resultsGrid.innerHTML = `
    <div class="card p-4 text-center" style="grid-column: 1 / -1;">
      <p class="text-gray-600 mb-4">Nothing matches "${escapeHtml(query)}" exactly. New stock arrives often, so ask us.</p>
      <div class="flex flex-wrap gap-3 justify-center">
        <a href="${escapeHtml(whatsapp.buildSearchRequestUrl(query))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Ask us on WhatsApp</a>
        <a href="/laptops.html" class="btn btn-outline btn-sm">Browse All Laptops</a>
        <a href="/accessories.html" class="btn btn-outline btn-sm">Browse Accessories</a>
      </div>
    </div>
    ${closest.length ? '<h2 class="heading-3 m-0" style="grid-column: 1 / -1;">Closest matches</h2>' : ''}
    ${closest.map((p) => renderProductCard(p)).join('')}`;
}

function renderProductStructuredData(product, imageSrc, isLaptopDetail) {
  const baseUrl = config.shop.siteUrl || window.location.origin;
  const page = isLaptopDetail ? 'laptop-detail.html' : 'accessory-detail.html';
  const data = buildProductJsonLd(product, {
    baseUrl,
    imageUrl: imageSrc,
    pageUrl: `/${page}?slug=${encodeURIComponent(product.slug)}`,
  });
  if (!data) return;
  let script = document.getElementById('product-jsonld');
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'product-jsonld';
    document.head.appendChild(script);
  }
  script.textContent = serializeJsonLd(data);
}

async function initDetailPage() {
  const detail = detailRequest();
  if (!detail) return;
  const { isLaptop: isLaptopDetail, slug } = detail;

  const mainEl = document.getElementById('main-content');
  let product;
  try {
    product = await (earlyProduct || api.getProduct(slug));
  } catch (err) {
    mainEl.innerHTML = `
      <section class="py-16">
        <div class="container text-center" role="alert">
          <h1 class="heading-2 mb-4">We could not load this product</h1>
          <p class="text-gray-600 mb-6">${escapeHtml(err.message)}</p>
          <a href="${escapeHtml(window.location.pathname + window.location.search)}" class="btn btn-primary">Try Again</a>
        </div>
      </section>`;
    return;
  }

  if (!product) {
    document.title = `Product Not Found — ${config.shop.name}`;
    if (mainEl) {
      mainEl.innerHTML = `
        <section class="py-16">
          <div class="container text-center">
            <h1 class="heading-2 mb-4">Product Not Found</h1>
            <p class="text-gray-600 mb-6">Sorry, we could not find "${escapeHtml(slug)}". It may have been sold out or removed.</p>
            <div class="flex flex-wrap gap-3 justify-center">
              <a href="/laptops.html" class="btn btn-primary">Browse Laptops</a>
              <a href="/accessories.html" class="btn btn-outline">Browse Accessories</a>
            </div>
          </div>
        </section>`;
    }
    return;
  }

  document.title = `${product.name} — ${config.shop.name}`;

  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription && product.description) {
    metaDescription.setAttribute('content', String(product.description));
  }

  const primarySrc = resolveProductImage(product, 'main');
  renderProductStructuredData(product, primarySrc, isLaptopDetail);

  const mainImg = document.querySelector('#product-gallery img');
  if (mainImg) {
    mainImg.fetchPriority = 'high'; // the largest thing on the page
    mainImg.src = primarySrc;
    mainImg.alt = product.name;
  }

  // Render gallery thumbnails cleanly
  const thumbsWrap = mainImg?.parentElement?.querySelector('.mt-4');
  if (thumbsWrap) {
    const gallerySrcs = [primarySrc];
    if (Array.isArray(product.images?.gallery)) {
      product.images.gallery.forEach((raw) => {
        const normalized = raw.replace(/^\.\.\//, '../');
        if (/^(data:image\/|https?:\/\/|\/assets\/)/.test(raw)) {
          gallerySrcs.push(raw);
        } else if (localProductImages[normalized]) {
          gallerySrcs.push(localProductImages[normalized]);
        }
      });
    }
    if (gallerySrcs.length <= 1) {
      thumbsWrap.innerHTML = '';
    } else {
      thumbsWrap.innerHTML = gallerySrcs
        .map(
          (src, idx) => `
          <button type="button" class="thumb bg-white p-1 rounded border" data-index="${idx}" data-thumb-src="${escapeHtml(src)}" aria-pressed="${idx === 0 ? 'true' : 'false'}" aria-label="View image ${idx + 1}">
            <img src="${escapeHtml(src)}" alt="${escapeHtml(product.name)} thumbnail ${idx + 1}" style="width:56px;height:42px;object-fit:cover;border-radius:4px;">
          </button>`
        )
        .join('');
      thumbsWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-thumb-src]');
        if (!btn || !mainImg) return;
        mainImg.src = btn.dataset.thumbSrc;
        thumbsWrap.querySelectorAll('.thumb').forEach((b) => b.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
      });
    }
  }

  const discountPct = discountPercent(product);
  const hasDiscount = discountPct > 0;
  const isOutOfStock = Number(product.stock || 0) <= 0;
  const grade = product.conditionGrade || product.condition;

  if (thumbsWrap && !productPhoto(product) && !thumbsWrap.children.length && !isOutOfStock) {
    thumbsWrap.innerHTML = '<button type="button" class="btn btn-outline w-full" data-ask-photos>Ask for real photos on WhatsApp</button>';
    thumbsWrap.firstElementChild.addEventListener('click', () => whatsapp.askForPhotos(product));
  }

  document.getElementById('detail-header').innerHTML = `
    <div class="flex flex-wrap items-center gap-2 mb-2">
      ${renderConditionBadge(product)}
      <span class="c-badge ${isOutOfStock ? 'badge-out-of-stock' : 'c-badge--stock'}">${isOutOfStock ? 'Out of Stock' : `In Stock (${Number(product.stock || 0)})`}</span>
      ${product.warrantyMonths ? `<span class="c-badge c-badge--warranty">${escapeHtml(product.warrantyMonths)} Mo Warranty</span>` : ''}
    </div>
    <h1 class="heading-3 mb-2">${escapeHtml(product.name)}</h1>
    <p class="text-sm text-gray-500">Brand: ${escapeHtml(product.brand || config.shop.name)}${product.model ? ` | Model: ${escapeHtml(product.model)}` : ''}</p>
    <div class="flex flex-wrap items-center gap-3 mt-2">
      <p class="text-xl font-bold text-primary m-0">${formatInr(product.price)}</p>
      ${hasDiscount ? `<span class="c-product-card__original-price">${formatInr(product.originalPrice)}</span>` : ''}
      ${hasDiscount ? `<span class="c-product-card__discount">${discountPct}% OFF</span>` : ''}
    </div>
    ${product.description ? `<p class="text-sm text-gray-600 mt-2">${escapeHtml(product.description)}</p>` : ''}`;

  const promisesEl = document.getElementById('detail-promises');
  if (promisesEl) promisesEl.innerHTML = promisesHtml(product, grade);

  const rows = [
    ['Brand', product.brand || config.shop.name],
    ...(product.model ? [['Model', product.model]] : []),
    ...Object.entries(product.specifications || {}).map(([k, v]) => [formatSpecLabel(k), Array.isArray(v) ? v.join(', ') : v]),
  ];
  document.querySelector('#specs-table tbody').innerHTML = rows
    .map(
      ([label, val]) => `
      <tr>
        <th scope="row" class="p-2 border-b border-gray-100 text-gray-500">${escapeHtml(label)}</th>
        <td class="p-2 border-b border-gray-100 font-medium">${escapeHtml(val)}</td>
      </tr>`
    )
    .join('');

  const useCasesSection = document.getElementById('use-cases-section');
  if (useCasesSection && Array.isArray(product.useCases) && product.useCases.length) {
    useCasesSection.hidden = false;
    document.getElementById('use-cases-tags').innerHTML = product.useCases
      .map((u) => `<span class="badge badge-info">${escapeHtml(u)}</span>`)
      .join('');
  }

  renderBuyButtons(product, isOutOfStock);
}

const enquiryAttr = (product) =>
  escapeHtml(
    JSON.stringify({
      name: product.name,
      slug: product.slug,
      price: String(product.price || 0),
      warrantyMonths: String(product.warrantyMonths || 'N/A'),
    })
  );

/** Condition, warranty, testing and local support, straight under the buy buttons. */
function promisesHtml(product, grade) {
  const months = Number(product.warrantyMonths) || 0;
  const items = [
    grade && ['hue-laptop', '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6-4.5-4.2 6.1-.8z"/>', `Condition: ${grade}`, GRADE_MEANING[String(grade).toLowerCase()] || 'Tested & verified by technicians'],
    ['hue-service', '<circle cx="12" cy="8" r="6"/><path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1"/>', months ? `${months}-Month Warranty` : 'Shop Support', months ? 'From our shop' : 'Ask us about cover for this laptop'],
    ['hue-people', '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>', 'Tested & Verified', 'Checked before it is sold'],
    ['hue-accessory', '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>', 'Local Support', `Our shop in ${config.shop.city}`],
  ].filter(Boolean);
  return items
    .map(
      ([hue, icon, title, text]) => `
      <li class="c-promises__item">
        <span class="c-keycap c-keycap--sm ${hue}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg></span>
        <span><strong>${escapeHtml(title)}</strong><br>${escapeHtml(text)}</span>
      </li>`
    )
    .join('');
}

/** Send this laptop to family or a friend: the phone's share sheet, else WhatsApp. */
async function shareProduct(product) {
  const share = {
    title: product.name,
    text: `${product.name}, ${formatInr(product.price)} at ${config.shop.name}`,
    url: window.location.href,
  };
  if (navigator.share) {
    try {
      await navigator.share(share);
      return;
    } catch (err) {
      if (err.name === 'AbortError') return; // they closed the share sheet
    }
  }
  window.open(whatsapp.buildShareUrl(share), '_blank', 'noopener');
}

/**
 * Buy buttons under the price, and on phones and tablets a bar at the bottom
 * of the screen while those are scrolled away. Clicks on [data-add-to-cart],
 * [data-whatsapp-enquire] and [data-wishlist-toggle] are handled in main.js.
 */
function renderBuyButtons(product, isOutOfStock) {
  const buyEl = document.getElementById('detail-buy');
  const slug = escapeHtml(product.slug);
  const saved = wishlist.has(product.slug);
  const add = (cls) =>
    `<button type="button" class="btn btn-primary ${cls}" data-add-to-cart="${slug}" ${isOutOfStock ? 'disabled' : ''}>${isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</button>`;
  buyEl.innerHTML = `
    ${add('btn-lg')}
    <button type="button" class="btn btn-secondary btn-lg" data-buy-now ${isOutOfStock ? 'disabled' : ''}>Buy Now</button>
    <button type="button" class="btn btn-whatsapp" data-whatsapp-enquire="${enquiryAttr(product)}">Ask on WhatsApp</button>
    <button type="button" class="btn btn-outline ${saved ? 'is-wishlisted' : ''}" data-wishlist-toggle="${slug}" aria-label="${saved ? 'Saved' : 'Save'} ${escapeHtml(product.name)}" aria-pressed="${saved}">${saved ? '♥ Saved' : '♡ Save'}</button>
    <button type="button" class="btn btn-ghost" data-share>Share</button>`;
  buyEl.hidden = false;
  buyEl.querySelector('[data-share]').addEventListener('click', () => shareProduct(product));

  buyEl.querySelector('[data-buy-now]').addEventListener('click', async () => {
    if (await cart.add(product.slug, 1)) window.location.href = '/checkout.html';
  });

  const bar = document.createElement('div');
  bar.className = 'c-buybar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Buy this product');
  bar.hidden = true;
  bar.innerHTML = `
    <strong class="c-buybar__price">${formatInr(product.price)}</strong>
    ${add('')}
    <button type="button" class="btn btn-whatsapp" data-whatsapp-enquire="${enquiryAttr(product)}">WhatsApp</button>`;
  document.body.appendChild(bar);
  document.body.classList.add('has-buybar');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      bar.hidden = entry.isIntersecting;
    }).observe(buyEl);
  }
}

/** Said where the products would be, when they could not be loaded. */
function showLoadError(gridId) {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  grid.innerHTML = `
    <div class="card p-4 text-center" style="grid-column: 1 / -1;" role="alert">
      <p class="text-gray-600 mb-4">We could not load the products. Check your connection and try again.</p>
      <div class="flex flex-wrap gap-3 justify-center">
        <a href="${escapeHtml(window.location.pathname + window.location.search)}" class="btn btn-primary btn-sm">Try Again</a>
        <a href="${escapeHtml(`https://wa.me/${whatsapp.getNumber()}`)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Ask us on WhatsApp</a>
      </div>
    </div>`;
}

/** The product the detail page shows, taken from the address. */
function detailRequest() {
  const path = window.location.pathname;
  const isLaptop = path.endsWith('laptop-detail.html');
  if (!isLaptop && !path.endsWith('accessory-detail.html')) return null;
  const slug = new URLSearchParams(window.location.search).get('slug') || (isLaptop ? 'hp-15s-eq2144au' : 'laptop-backpack-15');
  return { isLaptop, slug };
}

let earlyProduct;

/** Start this page's product request before anything else needs waiting for. */
export function preloadCatalog() {
  const detail = detailRequest();
  if (detail) {
    earlyProduct = api.getProduct(detail.slug);
    earlyProduct.catch(() => {}); // initDetailPage shows the error
    return;
  }
  const category = document.getElementById('featured-laptops') || document.getElementById('laptop-grid')
    ? 'laptop'
    : document.getElementById('accessory-grid')
      ? 'accessory'
      : document.getElementById('services-grid') && 'service';
  if (category) api.getProducts({ category }).catch(() => {}); // the page asks again and reports it
}

export async function initCatalog() {
  // Each part on its own: one failed request must not blank the others.
  const parts = [
    [initClaims],
    [initHomePage, 'featured-laptops'],
    [initLaptopsPage, 'laptop-grid'],
    [initAccessoriesPage, 'accessory-grid'],
    [initServicesPage, 'services-grid'],
    [initSearchPage, 'search-results-grid'],
    [initDetailPage, 'product-gallery'],
  ];
  // aria-busy holds room for what is coming, so the page doesn't jump (global.css).
  const results = await Promise.allSettled(
    parts.map(([init, areaId]) =>
      init().finally(() => {
        if (!areaId) return;
        for (const id of [areaId, areaId.replace(/-grid$/, '-filter-bar')]) document.getElementById(id)?.removeAttribute('aria-busy');
      })
    )
  );
  results.forEach((result, i) => {
    if (result.status !== 'rejected') return;
    console.error('Could not set up part of the page:', result.reason);
    reportProblem({ error: result.reason });
    if (parts[i][1] && parts[i][1] !== 'product-gallery') showLoadError(parts[i][1]);
  });
}
