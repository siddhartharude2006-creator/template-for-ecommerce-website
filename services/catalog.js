import { api } from './api.js';
import { config } from './config.js';
import { filters } from './filters.js';
import { whatsapp } from './whatsapp.js';
import { cart } from './cart.js';
import { wishlist } from './wishlist.js';
import { validators, showToast } from './forms.js';
import { escapeHtml } from './utils.js';
import { setCounter } from './motion.js';
import { buildProductJsonLd, serializeJsonLd } from './productSchema.js';
import placeholderLaptopUrl from '../assets/images/placeholder-laptop.svg';
import placeholderAccessoryUrl from '../assets/images/placeholder-accessory.svg';

const localProductImages = import.meta.glob('../product-images/**/*.{webp,jpg,jpeg,png,svg}', {
  eager: true,
  import: 'default',
});

function resolveProductImage(product, variant = 'main') {
  const rawPath = product?.images?.[variant] || product?.images?.main || '';
  if (rawPath) {
    if (/^(data:image\/|https?:\/\/|\/assets\/)/.test(rawPath)) {
      return rawPath;
    }
    const normalized = rawPath.replace(/^\.\.\//, '../');
    if (localProductImages[normalized]) {
      return localProductImages[normalized];
    }
  }
  return product?.category === 'accessory' ? placeholderAccessoryUrl : placeholderLaptopUrl;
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

export function renderProductCard(product) {
  const detailUrl = getDetailHref(product);
  const imgSrc = resolveProductImage(product, 'thumbnail');
  const stockBadge =
    Number(product.stock) > 0
      ? '<span class="c-badge c-badge--stock">In Stock</span>'
      : '<span class="c-badge badge-out-of-stock">Out of Stock</span>';
  const warrantyBadge = product.warrantyMonths
    ? `<span class="c-badge c-badge--warranty">${escapeHtml(product.warrantyMonths)} Mo Warranty</span>`
    : '';

  const hasDiscount =
    product.originalPrice && Number(product.originalPrice) > Number(product.price);
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const useCasesHtml =
    Array.isArray(product.useCases) && product.useCases.length
      ? `<div class="c-product-card__use-cases">${product.useCases
          .map((u) => `<span class="c-product-card__use-case">${escapeHtml(u)}</span>`)
          .join('')}</div>`
      : '';

  const enquirePayload = escapeHtml(
    JSON.stringify({
      name: product.name,
      slug: product.slug,
      price: String(product.price || 0),
      warrantyMonths: String(product.warrantyMonths || 'N/A'),
    })
  );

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
        <a href="${detailUrl}" class="c-product-card__image-link" aria-label="View ${escapeHtml(product.name)} details">
          <img
            src="${escapeHtml(imgSrc)}"
            alt="${escapeHtml(product.name)}"
            class="c-product-card__image"
            loading="lazy"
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
            ? `<p class="text-xs text-gray-500 mb-3">${escapeHtml(product.description)}</p>`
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
                : `<button class="c-btn c-btn--primary c-btn--sm" data-add-to-cart="${escapeHtml(product.slug)}" type="button" ${isOutOfStock ? 'disabled aria-disabled="true"' : ''}>${isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</button>
                   <button class="c-btn c-btn--outline c-btn--sm" data-whatsapp-enquire='${enquirePayload}' type="button">WhatsApp</button>
                   <button class="c-btn c-btn--ghost c-btn--sm ${isWishlisted ? 'is-wishlisted' : ''}" data-wishlist-toggle="${escapeHtml(product.slug)}" type="button" aria-pressed="${isWishlisted}">${isWishlisted ? '♥ Saved' : '♡ Save'}</button>
                   <a href="${detailUrl}" class="c-btn c-btn--ghost c-btn--sm">Details</a>`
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
  const warranty = Math.max(0, ...laptops.map((l) => Number(l.warrantyMonths) || 0));
  const values = { laptops: inStock, brands, accessories: accessories.length, warranty };
  strip.querySelectorAll('[data-stat]').forEach((el) => setCounter(el, values[el.dataset.stat] ?? 0));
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
    featuredGrid.innerHTML = shown.map(renderProductCard).join('');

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

  const reviewsGrid = document.getElementById('reviews-grid');
  if (reviewsGrid) {
    const reviews = [
      { name: 'Rahul S.', rating: '★★★★★', text: 'Bought an HP 15s for coding — clean condition and fast SSD.' },
      { name: 'Priya M.', rating: '★★★★★', text: 'Great local pickup experience and 6-month warranty gave peace of mind.' },
      { name: 'Amit K.', rating: '★★★★☆', text: 'Upgraded my Dell Latitude RAM and SSD in under two hours.' },
      { name: 'Sneha P.', rating: '★★★★★', text: 'Honest grading and responsive WhatsApp support before purchase.' },
    ];
    reviewsGrid.innerHTML = reviews
      .map(
        (r, i) => `
        <div class="card c-review p-4 ${HUE_CYCLE[(i + 3) % HUE_CYCLE.length]}" data-tilt>
          <div class="text-warning mb-2">${r.rating}</div>
          <p class="text-sm text-gray-600 mb-2">"${escapeHtml(r.text)}"</p>
          <p class="text-xs font-semibold text-primary m-0">— ${escapeHtml(r.name)}</p>
        </div>`
      )
      .join('');
  }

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

  const hasActiveFilters = () =>
    Boolean(
      filterState.brand ||
        filterState.condition ||
        filterState.maxPrice ||
        filterState.ram ||
        filterState.storage ||
        filterState.processor ||
        filterState.gpu ||
        filterState.display ||
        filterState.useCase ||
        filterState.sort
    );

  const syncUrl = () => {
    const qs = filters.stringifyParams(filterState);
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  };

  const render = () => {
    const filtered = filters.apply(allLaptops, filterState);
    const countEl = document.getElementById('laptop-count');
    if (countEl) countEl.textContent = String(filtered.length);
    const clearBtn = document.getElementById('clear-laptop-filters');
    if (clearBtn) clearBtn.hidden = !hasActiveFilters();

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
    ['filter-brand', 'filter-condition', 'filter-max-price', 'filter-ram', 'filter-storage', 'filter-processor', 'filter-gpu', 'filter-display', 'filter-use-case', 'sort-laptops'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    render();
  };

  if (filterBar) {
    const brands = [...new Set(allLaptops.map((l) => l.brand).filter(Boolean))].sort();
    const conditions = [...new Set(allLaptops.map((l) => l.conditionGrade || l.condition).filter(Boolean))].sort();
    const rams = [...new Set(allLaptops.map((l) => l.specifications?.ram).filter(Boolean))].sort();
    const storages = [...new Set(allLaptops.map((l) => l.specifications?.storage).filter(Boolean))].sort();
    const useCases = [...new Set(allLaptops.flatMap((l) => l.useCases || []))].sort();

    filterBar.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h1 class="heading-3 m-0">Refurbished Laptops (<span id="laptop-count">${allLaptops.length}</span>)</h1>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="toggle-mobile-filters" class="btn btn-outline btn-sm lg:hidden" aria-expanded="false" aria-controls="laptop-filter-controls">
            Filters &amp; Sort
          </button>
          <button type="button" id="clear-laptop-filters" class="btn btn-ghost btn-sm" ${hasActiveFilters() ? '' : 'hidden'}>
            Clear Filters
          </button>
        </div>
      </div>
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
          <option value="35000" ${filterState.maxPrice === 35000 ? 'selected' : ''}>Under ₹35,000</option>
          <option value="45000" ${filterState.maxPrice === 45000 ? 'selected' : ''}>Under ₹45,000</option>
          <option value="85000" ${filterState.maxPrice === 85000 ? 'selected' : ''}>Under ₹85,000</option>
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
          <option value="Ryzen 5" ${filterState.processor === 'Ryzen 5' ? 'selected' : ''}>AMD Ryzen 5</option>
          <option value="Core i3" ${filterState.processor === 'Core i3' ? 'selected' : ''}>Intel Core i3</option>
          <option value="Core i5" ${filterState.processor === 'Core i5' ? 'selected' : ''}>Intel Core i5</option>
          <option value="Apple M1" ${filterState.processor === 'Apple M1' ? 'selected' : ''}>Apple M1</option>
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
          <option value="13.3" ${filterState.display === '13.3' ? 'selected' : ''}>13.3"</option>
          <option value="14" ${filterState.display === '14' ? 'selected' : ''}>14"</option>
          <option value="15.6" ${filterState.display === '15.6' ? 'selected' : ''}>15.6"</option>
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
      </div>`;

    const controls = document.getElementById('laptop-filter-controls');
    const mobileToggle = document.getElementById('toggle-mobile-filters');
    if (window.innerWidth < 1024 && controls && !hasActiveFilters()) {
      controls.hidden = true;
    }
    mobileToggle?.addEventListener('click', () => {
      if (!controls) return;
      controls.hidden = !controls.hidden;
      mobileToggle.setAttribute('aria-expanded', String(!controls.hidden));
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
    if (!filtered.length) {
      accessoryGrid.innerHTML = '<div class="card p-4 text-center" style="grid-column: 1 / -1;"><p class="text-gray-600 m-0">No accessories match your filter.</p></div>';
      return;
    }
    accessoryGrid.innerHTML = filtered.map(renderProductCard).join('');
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
      </div>`;
    document.getElementById('acc-filter-brand')?.addEventListener('change', (e) => {
      filterState.brand = e.target.value || undefined;
      render();
    });
    document.getElementById('acc-sort')?.addEventListener('change', (e) => {
      filterState.sort = e.target.value || undefined;
      render();
    });
  }

  render();
}

async function initServicesPage() {
  const servicesGrid = document.getElementById('services-grid');
  if (!servicesGrid) return;

  const services = await api.getProducts({ category: 'service' });
  servicesGrid.innerHTML = services.map(renderServiceCard).join('');

  servicesGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-book-service]');
    if (!btn) return;
    const serviceName = btn.dataset.bookService;
    const issueField = document.querySelector('#service-booking-form textarea[name="issue"]');
    if (issueField) {
      issueField.value = `Interested in: ${serviceName}`;
      issueField.focus();
    }
    const bookingEl = document.getElementById('booking');
    bookingEl?.scrollIntoView({ behavior: 'smooth' });
  });

  const bookingForm = document.getElementById('service-booking-form');
  if (bookingForm && bookingForm.dataset.bound !== 'true') {
    bookingForm.dataset.bound = 'true';
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(bookingForm);
      const customerName = String(fd.get('customerName') || '').trim();
      const phone = String(fd.get('phone') || '').trim();
      const brand = String(fd.get('brand') || '').trim();
      const model = String(fd.get('model') || '').trim();
      const issue = String(fd.get('issue') || '').trim();
      const preferredDate = String(fd.get('preferredDate') || '').trim();

      if (!customerName) {
        showToast('Please enter your name.', 'error');
        bookingForm.elements.customerName?.focus();
        return;
      }
      const phoneErr = validators.phone(phone);
      if (!phone || phoneErr) {
        showToast(phoneErr || 'Please enter a valid 10-digit phone number.', 'error');
        bookingForm.elements.phone?.focus();
        return;
      }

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
}

async function initSearchPage() {
  const resultsGrid = document.getElementById('search-results-grid');
  if (!resultsGrid) return;

  const params = new URLSearchParams(window.location.search);
  const query = params.get('q') || '';
  const searchTermEl = document.getElementById('search-term');
  if (searchTermEl) {
    searchTermEl.textContent = query || 'all products';
  }

  const results = await api.getProducts({ search: query });
  if (!results.length) {
    resultsGrid.innerHTML = `
      <div class="card p-4 text-center" style="grid-column: 1 / -1;">
        <p class="text-gray-600 mb-4">No products found for "${escapeHtml(query)}".</p>
        <a href="/laptops.html" class="btn btn-primary btn-sm">Browse All Laptops</a>
      </div>`;
    return;
  }

  resultsGrid.innerHTML = results.map(renderProductCard).join('');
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
  const isLaptopDetail = window.location.pathname.endsWith('laptop-detail.html');
  const isAccessoryDetail = window.location.pathname.endsWith('accessory-detail.html');
  if (!isLaptopDetail && !isAccessoryDetail) return;

  const params = new URLSearchParams(window.location.search);
  const slug =
    params.get('slug') || (isLaptopDetail ? 'hp-15s-eq2144au' : 'laptop-backpack-15');
  const product = await api.getProduct(slug);

  const mainEl = document.getElementById('main-content');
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

  const hasDiscount =
    product.originalPrice && Number(product.originalPrice) > Number(product.price);
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const isOutOfStock = product.category !== 'service' && Number(product.stock || 0) <= 0;

  const grade = product.conditionGrade || product.condition || 'Tested';
  const gradeDescriptions = {
    excellent: 'Like new, minimal signs of use',
    good: 'Light cosmetic wear, 100% functional',
    fair: 'Visible cosmetic wear, 100% functional',
    new: 'Brand new sealed or unused item',
  };
  const condClass = grade.toLowerCase() === 'fair' ? 'badge-fair' : grade.toLowerCase() === 'good' ? 'badge-good' : 'badge-excellent';

  const specsTable = document.getElementById('specs-table');
  const detailHeader = document.getElementById('detail-header');
  const specsContainer = document.querySelector('#product-gallery .space-y-4');

  if (specsTable) {
    if (detailHeader) {
      detailHeader.innerHTML = `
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
          ${discountPct > 0 ? `<span class="c-product-card__discount">${discountPct}% OFF</span>` : ''}
        </div>
        ${product.description ? `<p class="text-sm text-gray-600 mt-2">${escapeHtml(product.description)}</p>` : ''}
      `;
    }

    const condBadgeEl = document.getElementById('detail-condition-badge');
    const condBadgeDescEl = document.getElementById('detail-condition-desc');
    const discountBadgeEl = document.getElementById('detail-discount-badge');
    if (condBadgeEl) {
      condBadgeEl.className = `badge ${condClass} condition-badge`;
      condBadgeEl.textContent = grade;
    }
    if (condBadgeDescEl) {
      condBadgeDescEl.textContent = gradeDescriptions[grade.toLowerCase()] || 'Tested & verified by technicians';
    }
    if (discountBadgeEl) {
      discountBadgeEl.hidden = discountPct <= 0;
      if (discountPct > 0) discountBadgeEl.textContent = `${discountPct}% OFF`;
    }

    const tbody = specsTable.querySelector('tbody');
    if (tbody) {
      const rows = [
        ['Brand', product.brand || config.shop.name],
        ...(product.model ? [['Model', product.model]] : []),
        ...Object.entries(product.specifications || {}).map(([k, v]) => [
          formatSpecLabel(k),
          Array.isArray(v) ? v.join(', ') : v,
        ]),
      ];
      tbody.innerHTML = rows
        .map(
          ([label, val]) => `
          <tr>
            <td class="p-2 border-b border-gray-100 text-gray-500">${escapeHtml(label)}</td>
            <td class="p-2 border-b border-gray-100 font-medium">${escapeHtml(val)}</td>
          </tr>`
        )
        .join('');
    }

    const useCasesSection = document.getElementById('use-cases-section');
    const useCasesTags = document.getElementById('use-cases-tags');
    if (useCasesSection && useCasesTags) {
      if (Array.isArray(product.useCases) && product.useCases.length) {
        useCasesSection.hidden = false;
        useCasesTags.innerHTML = product.useCases
          .map((u) => `<span class="badge badge-info">${escapeHtml(u)}</span>`)
          .join('');
      } else {
        useCasesSection.hidden = true;
      }
    }
  } else if (specsContainer) {
    const specEntries = Object.entries(product.specifications || {});
    specsContainer.innerHTML = `
      <div>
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
          ${discountPct > 0 ? `<span class="c-product-card__discount">${discountPct}% OFF</span>` : ''}
        </div>
        ${product.description ? `<p class="text-sm text-gray-600 mt-2">${escapeHtml(product.description)}</p>` : ''}
      </div>
      ${specEntries
        .map(
          ([key, value]) => `
        <div>
          <p class="text-xs text-gray-500 mb-1">${escapeHtml(formatSpecLabel(key))}</p>
          <p class="font-medium">${escapeHtml(Array.isArray(value) ? value.join(', ') : value)}</p>
        </div>`
        )
        .join('')}
    `;
  }

  // Update dynamic condition & warranty block in CTA section
  const condHeading = document.getElementById('detail-condition-heading');
  const condDesc = document.getElementById('detail-condition-desc');
  const warrantyBadge = document.getElementById('warranty-badge');
  const trustRow = document.getElementById('detail-trust-badges');
  if (condHeading) condHeading.textContent = `Condition: ${grade}`;
  if (condDesc) condDesc.textContent = gradeDescriptions[grade.toLowerCase()] || 'Tested & verified by technicians';
  if (warrantyBadge) {
    warrantyBadge.textContent = product.warrantyMonths
      ? `${product.warrantyMonths} months warranty`
      : 'Standard shop support';
  }
  if (trustRow) {
    trustRow.innerHTML = `
      <span class="badge ${condClass}">${escapeHtml(grade)}</span>
      <span class="badge badge-success">Verified</span>
      <span class="badge badge-info">Local</span>`;
  }

  const addBtn = document.querySelector('[data-add-to-cart]');
  if (addBtn) {
    addBtn.dataset.addToCart = product.slug;
    if (isOutOfStock) {
      addBtn.disabled = true;
      addBtn.setAttribute('aria-disabled', 'true');
      addBtn.textContent = 'Out of Stock';
    }
    const ctaWrap = addBtn.parentElement;
    if (ctaWrap && !ctaWrap.querySelector('[data-wishlist-toggle]')) {
      const wBtn = document.createElement('button');
      wBtn.type = 'button';
      const saved = wishlist.has(product.slug);
      wBtn.className = `btn btn-outline w-full mt-3 ${saved ? 'is-wishlisted' : ''}`;
      wBtn.dataset.wishlistToggle = product.slug;
      wBtn.setAttribute('aria-pressed', String(saved));
      wBtn.textContent = saved ? '♥ Saved in Wishlist' : '♡ Save to Wishlist';
      ctaWrap.appendChild(wBtn);
    }
  }

  const buyNowBtn = document.querySelector('[data-buy-now], [data-contact-owner]');
  if (buyNowBtn) {
    if (isOutOfStock) {
      buyNowBtn.disabled = true;
      buyNowBtn.setAttribute('aria-disabled', 'true');
    } else {
      buyNowBtn.addEventListener('click', async () => {
        const ok = await cart.add(product.slug, 1);
        if (ok) {
          window.location.href = '/checkout.html';
        }
      });
    }
  }

  const waBtn = document.querySelector('[data-whatsapp-enquire]');
  if (waBtn) {
    waBtn.dataset.whatsappEnquire = JSON.stringify({
      name: product.name,
      slug: product.slug,
      price: String(product.price || 0),
      warrantyMonths: String(product.warrantyMonths || 'N/A'),
    });
  }
}

export async function initCatalog() {
  await Promise.all([
    initHomePage(),
    initLaptopsPage(),
    initAccessoriesPage(),
    initServicesPage(),
    initSearchPage(),
    initDetailPage(),
  ]);
}
