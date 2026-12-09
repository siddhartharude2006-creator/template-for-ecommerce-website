(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const n of document.querySelectorAll('link[rel="modulepreload"]'))s(n);new MutationObserver(n=>{for(const r of n)if(r.type==="childList")for(const i of r.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&s(i)}).observe(document,{childList:!0,subtree:!0});function a(n){const r={};return n.integrity&&(r.integrity=n.integrity),n.referrerPolicy&&(r.referrerPolicy=n.referrerPolicy),n.crossOrigin==="use-credentials"?r.credentials="include":n.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function s(n){if(n.ep)return;n.ep=!0;const r=a(n);fetch(n.href,r)}})();const mo=`<!-- Header Component -->
<header class="c-header" data-component="header" role="banner">
  <div class="c-header__top">
    <div class="container">
      <div class="c-header__top-content flex justify-between items-center gap-4 flex-wrap">
        <div class="c-header__contact flex items-center gap-6 flex-wrap hidden-mobile">
          <a href="tel:{{shopPhone}}" class="c-header__phone flex items-center gap-2 text-sm" aria-label="Call us">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
            <span>{{shopPhone}}</span>
          </a>
          <a href="https://wa.me/{{shopWhatsApp}}" class="c-header__whatsapp flex items-center gap-2 text-sm" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp us">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173 0-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a20.16 20.16 0 01-3.478-.43c-1.723-.26-3.414-.79-4.682-1.794a21.177 21.177 0 01-2.16-5.157c-.26-1.657.015-3.286.792-4.766.815-1.548 2.03-2.842 3.437-3.808 1.487-1.02 3.285-1.584 4.995-1.487 1.587.086 3.086.476 4.46.997 1.573.6 2.876 1.51 3.919 2.721 1.195 1.384 1.958 3.174 1.998 4.803.021.977-.13 1.934-.41 2.868a.43.43 0 01-.175.213 11.26 11.26 0 01-2.117.62 13.52 13.52 0 01-.346.038c-.083.003-.167.007-.25.008l-.12.01-.167.03-.255.05a1.3 1.3 0 00-.31.126c-.265.16-.456.39-.57.674l-.082.19-.066.225a13.17 13.17 0 01-.23.68c-.148.39-.303.736-.455.994l-.144.235-.088.165-.061.13-.146.298h-.007a378.94 378.94 0 01-1.137 1.173l-.242.213-.332.202-.365.147-.208.068a1.37 1.37 0 00-.468.026 5.4 5.4 0 01-.507-.12 2.94 2.94 0 01-.4-.26c-.397-.3-.74-.66-.97-.964l-.196-.245-.068-.08a42.41 42.41 0 01-.385-.556l-.15-.17-.133-.152-.11-.125-.076-.086-.042-.047-.014-.017h-.002a322 322 0 01-1.168-.894c-.465-.298-.887-.586-1.263-.856l-.32-.23-.173-.123-.105-.075-.052-.037a.5.5 0 00-.08-.017h-.002c-.205.005-.41.02-.61.038a321 321 0 01-1.33.518 317 317 0 01-1.332.206 15.2 15.2 0 01-.61-.127c-.24-.056-.454-.13-.63-.22l-.11-.058-.127-.047a1.55 1.55 0 01-.49-.07c-.22-.02-.42-.04-.6-.056l-.17-.012a250 250 0 01-1.04-.06c-.133 0-.267.005-.397.017l-.22.02-.15.01a166 166 0 01-.533.043c-.228.014-.447.023-.653.026-.326.005-.64-.025-.912-.084l-.16-.032-.112-.02a86 86 0 01-.42-.052c-.18-.015-.35-.03-.5-.044l-.1-.01a52 52 0 01-.34-.023c-.12-.007-.225-.013-.32-.017l-.15-.008a122 122 0 01-.4-.012c-.138 0-.28.002-.412.003l-.12.002a107 107 0 01-.377.006c-.108 0-.205.002-.298.003l-.14.002a218 218 0 01-.44.008c-.083.002-.16.003-.232.003l-.1.0a526 526 0 01-.478.006c-.122 0-.237 0-.342-.003l-.14-.005a224 224 0 01-.443-.012c-.102-.005-.193-.01-.27-.017l-.11-.01a147 147 0 01-.35-.03l-.103-.01a92 92 0 01-.29-.025l-.08-.01a205 205 0 01-.27-.02l-.08-.01a460 460 0 01-.52-.033c-.1-.008-.19-.014-.27-.02l-.1-.01a163 163 0 01-.33-.023l-.08-.01a307 307 0 01-.3-.013l-.08 0a118 118 0 01-.25-.003l-.08 0c-.12 0-.23-.005-.33-.01l-.08-.005a168 168 0 01-.29-.013l-.07-.005a120 120 0 01-.23-.01l-.06-.005c-.1-.003-.19-.007-.27-.01l-.06-.005a224 224 0 01-.44-.017l-.1-.01a148 148 0 01-.35-.02l-.08-.008c-.115-.008-.22-.017-.315-.025l-.06-.007a378 378 0 01-.49-.037l-.11-.01-.1-.01-.1-.007-.08-.005-.07-.003-.07 0a.8.8 0 00-.12 0 .8.8 0 00-.1.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.29.023l-.08.01a460 460 0 01-.61.03l-.1.005-.1.005a.75.75 0 00-.1.005.75.75 0 00-.08.005l-.07.007a143 143 0 01-.21.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0c-.128 0-.25-.002-.36-.01l-.07-.005a300 300 0 01-.27-.01l-.07-.003a186 186 0 01-.22-.007l-.06-.002-.07.0c-.105 0-.195-.005-.27-.01l-.06-.003a278 278 0 01-.36-.017l-.08-.008-.08-.007-.07-.005-.07-.003a.85.85 0 00-.12 0 .85.85 0 00-.08.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0c-.128 0-.25-.002-.36-.01l-.07-.005a300 300 0 01-.27-.01l-.07-.003a186 186 0 01-.22-.007l-.06-.002-.07.0c-.105 0-.195-.005-.27-.01l-.06-.003a278 278 0 01-.36-.017l-.08-.008-.08-.007-.07-.005-.07-.003a.85.85 0 00-.12 0 .85.85 0 00-.08.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0c-.128 0-.25-.002-.36-.01l-.07-.005a300 300 0 01-.27-.01l-.07-.003a186 186 0 01-.22-.007l-.06-.002-.07.0c-.105 0-.195-.005-.27-.01l-.06-.003a278 278 0 01-.36-.017l-.08-.008-.08-.007-.07-.005-.07-.003a.85.85 0 00-.12 0 .85.85 0 00-.08.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0l-.08-.005h-.004z"/></svg>
            <span>Chat</span>
          </a>
        </div>
        <div class="c-header__hours flex items-center gap-2 text-sm text-gray-600 hidden-mobile">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          <span>{{shopHours}}</span>
        </div>
      </div>
    </div>
  </div>

  <div class="c-header__main">
    <div class="container">
      <div class="c-header__main-content flex justify-between items-center gap-4">
        <a href="/" class="c-header__logo flex items-center gap-3" aria-label="{{shopName}} - Home">
          <svg class="c-header__logo-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"></rect><path d="M8 21h8"></path><path d="M12 17v4"></path></svg>
          <span class="c-header__logo-text font-display font-bold text-xl">{{shopName}}</span>
        </a>
        <div class="c-header__search flex-1 max-w-md hidden-mobile" role="search">
          <form class="c-header__search-form flex" action="/search-results.html" method="get">
            <label for="header-search" class="visually-hidden">Search products</label>
            <input type="search" id="header-search" name="q" class="c-header__search-input form-input flex-1" placeholder="Search laptops, accessories, services..." autocomplete="off" aria-label="Search">
            <button type="submit" class="c-header__search-btn btn btn-primary" aria-label="Search">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="M21 21l-4.35-4.35"></path></svg>
            </button>
          </form>
        </div>
        <div class="c-header__actions flex items-center gap-3">
          <a href="/wishlist.html" class="c-header__wishlist btn btn-ghost btn-sm relative" aria-label="Wishlist">
            <span aria-hidden="true">♡</span>
            <span class="hidden-mobile">Wishlist</span>
            <span class="c-header__wishlist-count badge badge-stock" aria-live="polite" hidden>0</span>
          </a>
          <a href="/account.html" class="c-header__account btn btn-ghost btn-sm hidden-mobile" aria-label="Customer Account and Orders">Account</a>
          <a href="/admin/index.html" class="c-header__admin-link btn btn-outline btn-sm hidden-mobile" aria-label="Shop Admin Login">Admin</a>
          <button class="c-header__cart btn btn-ghost relative" aria-label="Shopping cart" data-component="cart-toggle">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
            <span class="c-header__cart-count badge badge-stock" aria-live="polite" hidden>0</span>
          </button>
          <button class="c-header__menu-toggle btn btn-ghost sm:block md:hidden" aria-label="Toggle menu" aria-expanded="false" aria-controls="mobile-menu" data-component="mobile-menu-toggle">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
          </button>
        </div>
      </div>
    </div>
  </div>

  <nav class="c-header__nav" aria-label="Main navigation">
    <div class="container">
      <ul class="c-header__nav-list flex justify-center gap-1 md:gap-4 flex-wrap" role="menubar">
        <li role="none"><a href="/laptops.html" class="c-header__nav-link" role="menuitem">Laptops</a></li>
        <li role="none"><a href="/accessories.html" class="c-header__nav-link" role="menuitem">Accessories</a></li>
        <li role="none"><a href="/services.html" class="c-header__nav-link" role="menuitem">Services</a></li>
        <li role="none"><a href="/about.html" class="c-header__nav-link" role="menuitem">About Us</a></li>
        <li role="none"><a href="/contact.html" class="c-header__nav-link" role="menuitem">Contact</a></li>
      </ul>
    </div>
  </nav>

  <div id="mobile-menu" class="c-header__mobile-menu" role="dialog" aria-labelledby="mobile-menu-title" hidden>
    <div class="c-header__mobile-menu-header flex justify-between items-center p-4 border-b">
      <h2 id="mobile-menu-title" class="font-semibold">Menu</h2>
      <button class="c-header__mobile-menu-close btn btn-ghost" aria-label="Close menu" data-component="mobile-menu-close">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
    <div class="c-header__mobile-search p-4 border-b">
      <form class="c-header__search-form flex" action="/search-results.html" method="get" role="search">
        <label for="mobile-header-search" class="visually-hidden">Search products</label>
        <input type="search" id="mobile-header-search" name="q" class="c-header__search-input form-input flex-1" placeholder="Search laptops, accessories..." autocomplete="off">
        <button type="submit" class="c-header__search-btn btn btn-primary" aria-label="Search">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><path d="M21 21l-4.35-4.35"></path></svg>
        </button>
      </form>
    </div>
    <nav class="c-header__mobile-nav p-4">
      <ul class="space-y-2" role="menubar">
        <li role="none"><a href="/laptops.html" class="c-header__mobile-nav-link block py-2 text-lg" role="menuitem">Laptops</a></li>
        <li role="none"><a href="/accessories.html" class="c-header__mobile-nav-link block py-2 text-lg" role="menuitem">Accessories</a></li>
        <li role="none"><a href="/services.html" class="c-header__mobile-nav-link block py-2 text-lg" role="menuitem">Services</a></li>
        <li role="none"><a href="/about.html" class="c-header__mobile-nav-link block py-2 text-lg" role="menuitem">About Us</a></li>
        <li role="none"><a href="/contact.html" class="c-header__mobile-nav-link block py-2 text-lg" role="menuitem">Contact</a></li>
        <li role="none"><a href="/wishlist.html" class="c-header__mobile-nav-link block py-2 text-lg" role="menuitem">Wishlist</a></li>
        <li role="none"><a href="/account.html" class="c-header__mobile-nav-link block py-2 text-lg" role="menuitem">My Account &amp; Orders</a></li>
        <li role="none"><a href="/admin/index.html" class="c-header__mobile-nav-link block py-2 text-lg" role="menuitem">Admin Login</a></li>
        <li role="none"><a href="tel:{{shopPhone}}" class="c-header__mobile-nav-link btn btn-primary btn-full mt-4" role="menuitem">Call Us</a></li>
        <li role="none"><a href="https://wa.me/{{shopWhatsApp}}" class="c-header__mobile-nav-link btn btn-whatsapp btn-full" target="_blank" rel="noopener noreferrer" role="menuitem">WhatsApp</a></li>
      </ul>
    </nav>
  </div>
</header>`,go=`<!-- Footer Component -->
<footer class="c-footer" data-component="footer" role="contentinfo">
  <div class="c-footer__main">
    <div class="container">
      <div class="c-footer__grid grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        <div class="c-footer__brand">
          <a href="/" class="c-footer__logo flex items-center gap-3 mb-4" aria-label="{{shopName}} - Home">
            <svg class="c-footer__logo-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"></rect><path d="M8 21h8"></path><path d="M12 17v4"></path></svg>
            <span class="c-footer__logo-text font-display font-bold text-xl">{{shopName}}</span>
          </a>
          <p class="c-footer__tagline text-gray-600 mb-6 max-w-xs">{{shopTagline}}</p>
          <div class="c-footer__social flex gap-4" aria-label="Social media links">
            <a href="{{facebookUrl}}" class="c-footer__social-link" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>
            </a>
            <a href="{{instagramUrl}}" class="c-footer__social-link" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            </a>
            <a href="{{twitterUrl}}" class="c-footer__social-link" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"></path></svg>
            </a>
            <a href="{{youtubeUrl}}" class="c-footer__social-link" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.378.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.873.505 9.378.505 9.378.505s7.505 0 9.378-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM12 17.25c-3.2 0-5.75-2.45-5.75-5.5s2.55-5.5 5.75-5.5 5.75 2.45 5.75 5.5-2.55 5.5-5.75 5.5zm0-9.5c-2.1 0-3.75 1.55-3.75 3.5s1.65 3.5 3.75 3.5 3.75-1.55 3.75-3.5-1.65-3.5-3.75-3.5z"></path></svg>
            </a>
          </div>
        </div>

        <nav class="c-footer__links" aria-labelledby="footer-links-title">
          <h3 id="footer-links-title" class="c-footer__heading font-semibold mb-4">Quick Links</h3>
          <ul class="c-footer__link-list space-y-3" role="list">
            <li><a href="/laptops.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Laptops</a></li>
            <li><a href="/accessories.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Accessories</a></li>
            <li><a href="/services.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Services</a></li>
            <li><a href="/about.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">About Us</a></li>
            <li><a href="/contact.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Contact</a></li>
            <li><a href="/faq.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">FAQ</a></li>
            <li><a href="/wishlist.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Wishlist</a></li>
            <li><a href="/account.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">My Account &amp; Orders</a></li>
            <li><a href="/admin/index.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Admin Login</a></li>
          </ul>
        </nav>

        <nav class="c-footer__policies" aria-labelledby="footer-policies-title">
          <h3 id="footer-policies-title" class="c-footer__heading font-semibold mb-4">Policies</h3>
          <ul class="c-footer__link-list space-y-3" role="list">
            <li><a href="/policy-shipping.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Shipping & Local Delivery</a></li>
            <li><a href="/policy-returns.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Return & Replacement</a></li>
            <li><a href="/policy-warranty.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Warranty Policy</a></li>
            <li><a href="/policy-privacy.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Privacy Policy</a></li>
            <li><a href="/policy-terms.html" class="c-footer__link text-gray-600 hover:text-primary transition-colors">Terms & Conditions</a></li>
          </ul>
        </nav>
      </div>
    </div>
  </div>

  <div class="c-footer__bottom">
    <div class="container">
      <div class="c-footer__bottom-content flex flex-col md:flex-row justify-between items-center gap-4 py-6 border-t border-gray-200">
        <p class="c-footer__copyright text-gray-500 text-sm">&copy; {{currentYear}} {{shopName}}. All rights reserved.</p>
        <div class="c-footer__payment-methods flex items-center flex-wrap gap-2" aria-label="Accepted payment methods">
          <span class="text-xs text-gray-500">Pay with:</span>
          <span class="badge" style="background:var(--color-neutral-100);color:var(--color-primary);">UPI</span>
          <span class="badge" style="background:var(--color-neutral-100);color:var(--color-primary);">Cards</span>
          <span class="badge" style="background:var(--color-neutral-100);color:var(--color-primary);">Net Banking</span>
          <span class="badge" style="background:var(--color-neutral-100);color:var(--color-primary);">COD / Pickup</span>
        </div>
      </div>
    </div>
  </div>
</footer>
`,ho=`<!-- Cart Drawer Component -->
<!-- A slide-out cart drawer that opens from the right -->
<!-- BEM: c-cart-drawer, c-cart-drawer--*, c-cart-drawer__* -->

<dialog class="c-cart-drawer" data-component="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
  <div class="c-cart-drawer__panel">
    <header class="c-cart-drawer__header">
      <h2 id="cart-drawer-title" class="c-cart-drawer__title">Shopping Cart</h2>
      <button class="c-btn c-btn--ghost c-btn--sm c-cart-drawer__close" data-cart-close aria-label="Close cart">
        <svg class="c-btn__icon" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24">
          <path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/>
        </svg>
      </button>
    </header>

    <div class="c-cart-drawer__content">
      <!-- Cart Items -->
      <div class="c-cart-drawer__items" data-cart-items role="list" aria-label="Cart items">
        <!-- Items injected by JS -->
        <div class="c-cart-drawer__empty" data-cart-empty>
          <svg class="c-cart-drawer__empty-icon" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="9" cy="21" r="1"/>
            <circle cx="20" cy="21" r="1"/>
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
          </svg>
          <p class="c-cart-drawer__empty-text">Your cart is empty</p>
          <a href="/laptops.html" class="c-btn c-btn--primary c-cart-drawer__continue">Continue Shopping</a>
        </div>
      </div>

      <!-- Cart Summary -->
      <div class="c-cart-drawer__summary" data-cart-summary hidden>
        <h3 class="c-cart-drawer__summary-title">Order Summary</h3>
        <div class="c-cart-drawer__summary-lines">
          <div class="c-cart-drawer__summary-line">
            <span class="c-cart-drawer__summary-label">Subtotal</span>
            <span class="c-cart-drawer__summary-value" data-subtotal>0</span>
          </div>
          <div class="c-cart-drawer__summary-line">
            <span class="c-cart-drawer__summary-label">Delivery</span>
            <span class="c-cart-drawer__summary-value" data-delivery>0</span>
          </div>
          <div class="c-cart-drawer__summary-line c-cart-drawer__summary-line--total">
            <span class="c-cart-drawer__summary-label">Total</span>
            <span class="c-cart-drawer__summary-value" data-total>0</span>
          </div>
        </div>

        <!-- Delivery Method Selector -->
        <div class="c-cart-drawer__delivery-method">
          <h4 class="c-cart-drawer__delivery-title">Delivery Method</h4>
          <div class="c-cart-drawer__delivery-options" data-delivery-options>
            <label class="c-cart-drawer__delivery-option">
              <input type="radio" name="delivery-method" value="pickup" checked data-delivery-method="pickup">
              <div class="c-cart-drawer__delivery-option-content">
                <span class="c-cart-drawer__delivery-option-name">Store Pickup</span>
                <span class="c-cart-drawer__delivery-option-desc">Collect from our shop Free</span>
              </div>
            </label>
            <label class="c-cart-drawer__delivery-option">
              <input type="radio" name="delivery-method" value="delivery" data-delivery-method="delivery">
              <div class="c-cart-drawer__delivery-option-content">
                <span class="c-cart-drawer__delivery-option-name">Local Delivery</span>
                <span class="c-cart-drawer__delivery-option-desc">Available for select PIN codes <span data-delivery-charge>99</span></span>
              </div>
            </label>
          </div>
          <div class="c-cart-drawer__pin-input" data-pin-input hidden>
            <label for="delivery-pin" class="c-cart-drawer__pin-label">Enter PIN code to check delivery</label>
            <div class="c-cart-drawer__pin-wrapper">
              <input type="text" id="delivery-pin" class="c-cart-drawer__pin-input-field" placeholder="Enter 6-digit PIN" maxlength="6" pattern="\\d{6}" data-pin-code>
              <button class="c-btn c-btn--secondary c-btn--sm" data-pin-check>Check</button>
            </div>
            <p class="c-cart-drawer__pin-message" data-pin-message hidden></p>
          </div>
        </div>

        <!-- WhatsApp Notice for High-Value Orders -->
        <div class="c-cart-drawer__whatsapp-notice" data-whatsapp-notice hidden>
          <svg class="c-cart-drawer__whatsapp-icon" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.466-2.39-1.475-.883-.788-1.48-1.48-1.653-1.678-.173-.199-.01-.358.13-.535.14-.178.297-.347.446-.52.149-.174.198-.298.298-.471.099-.174.05-.372-.025-.52-.075-.149-.669-1.612-.916-2.207-.247-.579-.487-.5-.669-.51-.173-.008-.372-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
          </svg>
          <span>High-value orders confirmed via WhatsApp/call</span>
        </div>

        <!-- Payment Methods Preview -->
        <div class="c-cart-drawer__payment-preview">
          <h4 class="c-cart-drawer__payment-title">Payment Options</h4>
          <div class="c-cart-drawer__payment-icons">
            <span class="c-cart-drawer__payment-icon" title="UPI">UPI</span>
            <span class="c-cart-drawer__payment-icon" title="Credit/Debit Cards">Cards</span>
            <span class="c-cart-drawer__payment-icon" title="Net Banking">Banking</span>
            <span class="c-cart-drawer__payment-icon" title="Cash at Pickup">Cash</span>
          </div>
        </div>

        <!-- Checkout Button -->
        <button
          class="c-btn c-btn--primary c-btn--lg c-btn--full c-cart-drawer__checkout"
          data-cart-checkout
        >
          Proceed to Checkout
        </button>
      </div>
    </div>
  </div>
</dialog>
`,bo=`<!-- Product Card Component -->
<!-- Usage: Include this HTML and populate with product data -->
<!-- BEM: c-product-card, c-product-card--*, c-product-card__* -->

<article class="c-product-card" data-component="product-card" data-product-slug="hp-15s-eq2144au">
  <!-- Product Image -->
  <div class="c-product-card__image-wrapper">
    <a href="/laptop-detail.html?slug=hp-15s-eq2144au" class="c-product-card__image-link" aria-label="View HP 15s-eq2144au details">
      <img
        src="/assets/images/placeholder-laptop.webp"
        alt="HP 15s-eq2144au - AMD Ryzen 5, 8GB RAM, 512GB SSD"
        class="c-product-card__image"
        loading="lazy"
        width="300"
        height="225"
      >
    </a>

    <!-- Badges -->
    <div class="c-product-card__badges">
      <span class="c-badge c-badge--condition c-badge--excellent">Excellent</span>
      <span class="c-badge c-badge--stock">In Stock</span>
      <span class="c-badge c-badge--warranty">6 Month Warranty</span>
    </div>

    <!-- Quick Actions -->
    <div class="c-product-card__quick-actions">
      <button
        class="c-btn c-btn--ghost c-btn--sm c-product-card__quick-btn"
        data-whatsapp-action="enquire"
        data-product-slug="hp-15s-eq2144au"
        aria-label="Enquire about HP 15s-eq2144au on WhatsApp"
      >
        <svg class="c-btn__icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
          <path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.466-2.39-1.475-.883-.788-1.48-1.48-1.653-1.678-.173-.199-.01-.358.13-.535.14-.178.297-.347.446-.52.149-.174.198-.298.298-.471.099-.174.05-.372-.025-.52-.075-.149-.669-1.612-.916-2.207-.247-.579-.487-.5-.669-.51-.173-.008-.372-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.194 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
        </svg>
      </button>
      <button
        class="c-btn c-btn--ghost c-btn--sm c-product-card__quick-btn"
        data-action="compare"
        data-product-slug="hp-15s-eq2144au"
        aria-label="Add HP 15s-eq2144au to compare"
      >
        <svg class="c-btn__icon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
          <path fill="currentColor" d="M10 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4v-2H6V5h4v-2zm0 16h4v-2h-4v2zm8-16H14a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4v-2h-4V5h4v-2zm0 16h4v-2h-4v2z"/>
        </svg>
      </button>
    </div>
  </div>

  <!-- Product Info -->
  <div class="c-product-card__content">
    <!-- Brand & Category -->
    <div class="c-product-card__meta">
      <span class="c-product-card__brand">HP</span>
      <span class="c-product-card__category">Laptop</span>
    </div>

    <!-- Title -->
    <h3 class="c-product-card__title">
      <a href="/laptop-detail.html?slug=hp-15s-eq2144au" class="c-product-card__title-link">
        HP 15s-eq2144au
      </a>
    </h3>

    <!-- Key Specs Preview -->
    <dl class="c-product-card__specs">
      <div class="c-product-card__spec">
        <dt class="c-product-card__spec-label">Processor</dt>
        <dd class="c-product-card__spec-value">AMD Ryzen 5 5500U</dd>
      </div>
      <div class="c-product-card__spec">
        <dt class="c-product-card__spec-label">RAM</dt>
        <dd class="c-product-card__spec-value">8 GB DDR4</dd>
      </div>
      <div class="c-product-card__spec">
        <dt class="c-product-card__spec-label">Storage</dt>
        <dd class="c-product-card__spec-value">512 GB SSD</dd>
      </div>
      <div class="c-product-card__spec">
        <dt class="c-product-card__spec-label">Display</dt>
        <dd class="c-product-card__spec-value">15.6" FHD</dd>
      </div>
    </dl>

    <!-- Use Cases -->
    <div class="c-product-card__use-cases" aria-label="Suitable for">
      <span class="c-product-card__use-case">Student</span>
      <span class="c-product-card__use-case">Office</span>
      <span class="c-product-card__use-case">Coding</span>
    </div>

    <!-- Price & CTA -->
    <div class="c-product-card__footer">
      <div class="c-product-card__price-wrapper">
        <span class="c-product-card__price" data-price="38999">₹38,999</span>
        <span class="c-product-card__original-price" data-original-price="45999">₹45,999</span>
        <span class="c-product-card__discount">15% OFF</span>
      </div>
      <div class="c-product-card__actions">
        <button
          class="c-btn c-btn--primary c-btn--sm c-btn--full c-product-card__add-to-cart"
          data-action="add-to-cart"
          data-product-slug="hp-15s-eq2144au"
          type="button"
        >
          Add to Cart
        </button>
        <a
          href="/laptop-detail.html?slug=hp-15s-eq2144au"
          class="c-btn c-btn--outline c-btn--sm c-btn--full c-product-card__view-details"
        >
          View Details
        </a>
      </div>
    </div>
  </div>
</article>

<!-- Accessory Card Variant (simpler) -->
<article class="c-product-card c-product-card--accessory" data-component="product-card" data-product-slug="65w-usbc-charger">
  <div class="c-product-card__image-wrapper">
    <a href="/accessory-detail.html?slug=65w-usbc-charger" class="c-product-card__image-link">
      <img
        src="/assets/images/placeholder-accessory.webp"
        alt="65W USB-C Charger"
        class="c-product-card__image"
        loading="lazy"
        width="300"
        height="225"
      >
    </a>
    <div class="c-product-card__badges">
      <span class="c-badge c-badge--stock">In Stock</span>
    </div>
  </div>
  <div class="c-product-card__content">
    <div class="c-product-card__meta">
      <span class="c-product-card__brand">Generic</span>
      <span class="c-product-card__category">Charger</span>
    </div>
    <h3 class="c-product-card__title">
      <a href="/accessory-detail.html?slug=65w-usbc-charger" class="c-product-card__title-link">
        65W USB-C Laptop Charger
      </a>
    </h3>
    <dl class="c-product-card__specs">
      <div class="c-product-card__spec">
        <dt class="c-product-card__spec-label">Power</dt>
        <dd class="c-product-card__spec-value">65W</dd>
      </div>
      <div class="c-product-card__spec">
        <dt class="c-product-card__spec-label">Connector</dt>
        <dd class="c-product-card__spec-value">USB-C</dd>
      </div>
      <div class="c-product-card__spec">
        <dt class="c-product-card__spec-label">Compatibility</dt>
        <dd class="c-product-card__spec-value">Most USB-C Laptops</dd>
      </div>
    </dl>
    <div class="c-product-card__footer">
      <div class="c-product-card__price-wrapper">
        <span class="c-product-card__price" data-price="1299">₹1,299</span>
      </div>
      <div class="c-product-card__actions">
        <button
          class="c-btn c-btn--primary c-btn--sm c-btn--full c-product-card__add-to-cart"
          data-action="add-to-cart"
          data-product-slug="65w-usbc-charger"
          type="button"
        >
          Add to Cart
        </button>
      </div>
    </div>
  </div>
</article>`,yo=`<!-- Filter Sidebar component -->
<aside class="border-r border-gray-100 sm:hidden" aria-label="Filter sidebar mobile">
  <div class="p-4">
    <h3 class="font-semibold text-primary mb-4">Refine Your Search</h3>
    
    <!-- Brand filter -->
    <details>
      <summary class="cursor-pointer flex items-center gap-2 py-2 border rounded-md text-sm text-gray-600 hover:text-primary transition-colors">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke-width="2">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
        Brands
      </summary>
      <div class="p-2 mt-2 space-y-1">
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="HP">
          <span>HP</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Dell">
          <span>Dell</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Lenovo">
          <span>Lenovo</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Asus">
          <span>Asus</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Acer">
          <span>Acer</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Apple">
          <span>Apple</span>
        </label>
      </div>
    </details>

    <!-- Price range -->
    <div class="mb-4">
      <label class="block text-sm text-gray-500 mb-2">Price range</label>
      <input type="range" min="10000" max="100000" value="35000" class="w-full accent-primary" aria-label="Price range slider">
      <div class="flex justify-between text-xs mt-1">
        <span>₹10K</span>
        <span>₹1L+</span>
      </div>
    </div>

    <!-- Condition -->
    <details>
      <summary class="cursor-pointer flex items-center gap-2 py-2 border rounded-md text-sm text-gray-600 hover:text-primary transition-colors">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke-width="2">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
        Condition
      </summary>
      <div class="p-2 mt-2 space-y-1">
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="condition" class="radio accent-primary" value="Excellent">
          <span>Excellent</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="condition" class="radio accent-primary" value="Good">
          <span>Good</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="radio" name="condition" class="radio accent-primary" value="Fair">
          <span>Fair</span>
        </label>
      </div>
    </details>

    <!-- Use case -->
    <details>
      <summary class="cursor-pointer flex items-center gap-2 py-2 border rounded-md text-sm text-gray-600 hover:text-primary transition-colors">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke-width="2">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
        Use Case
      </summary>
      <div class="p-2 mt-2 space-y-1">
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Student">
          <span>Student</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Office">
          <span>Office</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Coding">
          <span>Coding</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Gaming">
          <span>Gaming</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" class="checkbox accent-primary" value="Business">
          <span>Business</span>
        </label>
      </div>
    </details>

    <!-- Apply button -->
    <div class="mt-6 pt-4 border-t border-gray-200">
      <button class="w-full py-2 px-4 font-medium text-primary bg-white rounded-md shadow-sm hover:bg-gray-100 transition-colors">
        Apply Filters
      </button>
    </div>
  </div>
</aside>

<!-- Desktop filter area -->
<div class="sm:hidden border-b border-gray-100 py-4">
  <button class="w-full flex items-center justify-between text-sm text-gray-500 hover:text-primary transition-colors mb-4">
    <span>Filters</span>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke-width="2">
      <path d="M5 12h14M12 5l7 7-7 7"/>
    </svg>
  </button>
</div>
`,fo=`<!-- WhatsApp Floating Action Button -->
<a href="https://wa.me/{{shopWhatsApp}}?text={{whatsappDefaultMessage}}"
   class="c-whatsapp-fab"
   target="_blank"
   rel="noopener noreferrer"
   aria-label="Chat on WhatsApp"
   data-component="whatsapp-fab">
  <svg class="c-whatsapp-fab__icon" width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173 0-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a20.16 20.16 0 01-3.478-.43c-1.723-.26-3.414-.79-4.682-1.794a21.177 21.177 0 01-2.16-5.157c-.26-1.657.015-3.286.792-4.766.815-1.548 2.03-2.842 3.437-3.808 1.487-1.02 3.285-1.584 4.995-1.487 1.587.086 3.086.476 4.46.997 1.573.6 2.876 1.51 3.919 2.721 1.195 1.384 1.958 3.174 1.998 4.803.021.977-.13 1.934-.41 2.868a.43.43 0 01-.175.213 11.26 11.26 0 01-2.117.62 13.52 13.52 0 01-.346.038c-.083.003-.167.007-.25.008l-.12.01-.167.03-.255.05a1.3 1.3 0 00-.31.126c-.265.16-.456.39-.57.674l-.082.19-.066.225a13.17 13.17 0 01-.23.68c-.148.39-.303.736-.455.994l-.144.235-.088.165-.061.13-.146.298h-.007a378.94 378.94 0 01-1.137 1.173l-.242.213-.332.202-.365.147-.208.068a1.37 1.37 0 00-.468.026 5.4 5.4 0 01-.507-.12 2.94 2.94 0 01-.4-.26c-.397-.3-.74-.66-.97-.964l-.196-.245-.068-.08a42.41 42.41 0 01-.385-.556l-.15-.17-.133-.152-.11-.125-.076-.086-.042-.047-.014-.017h-.002a322 322 0 01-1.168-.894c-.465-.298-.887-.586-1.263-.856l-.32-.23-.173-.123-.105-.075-.052-.037a.5.5 0 00-.08-.017h-.002c-.205.005-.41.02-.61.038a321 321 0 01-1.33.518 317 317 0 01-1.332.206 15.2 15.2 0 01-.61-.127c-.24-.056-.454-.13-.63-.22l-.11-.058-.127-.047a1.55 1.55 0 01-.49-.07c-.22-.02-.42-.04-.6-.056l-.17-.012a250 250 0 01-1.04-.06c-.133 0-.267.005-.397.017l-.22.02-.15.01a166 166 0 01-.533.043c-.228.014-.447.023-.653.026-.326.005-.64-.025-.912-.084l-.16-.032-.112-.02a86 86 0 01-.42-.052c-.18-.015-.35-.03-.5-.044l-.1-.01a52 52 0 01-.34-.023c-.12-.007-.225-.013-.32-.017l-.15-.008a122 122 0 01-.4-.012c-.138 0-.28.002-.412.003l-.12.002a107 107 0 01-.377.006c-.108 0-.205.002-.298.003l-.14.002a218 218 0 01-.44.008c-.083.002-.16.003-.232.003l-.1.0a526 526 0 01-.478.006c-.122 0-.237 0-.342-.003l-.14-.005a224 224 0 01-.443-.012c-.102-.005-.193-.01-.27-.017l-.11-.01a147 147 0 01-.35-.03l-.103-.01a92 92 0 01-.29-.025l-.08-.01a205 205 0 01-.27-.02l-.08-.01a460 460 0 01-.52-.033c-.1-.008-.19-.014-.27-.02l-.1-.01a163 163 0 01-.33-.023l-.08-.01a307 307 0 01-.3-.013l-.08 0a118 118 0 01-.25-.003l-.08 0c-.12 0-.23-.005-.33-.01l-.08-.005a168 168 0 01-.29-.013l-.07-.005a120 120 0 01-.23-.01l-.06-.005c-.1-.003-.19-.007-.27-.01l-.06-.005a224 224 0 01-.44-.017l-.1-.01a148 148 0 01-.35-.02l-.08-.008c-.115-.008-.22-.017-.315-.025l-.06-.007a378 378 0 01-.49-.037l-.11-.01-.1-.01-.1-.007-.08-.005-.07-.003-.07 0a.8.8 0 00-.12 0 .8.8 0 00-.1.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.29.023l-.08.01a460 460 0 01-.61.03l-.1.005-.1.005a.75.75 0 00-.1.005.75.75 0 00-.08.005l-.07.007a143 143 0 01-.21.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0c-.128 0-.25-.002-.36-.01l-.07-.005a300 300 0 01-.27-.01l-.07-.003a186 186 0 01-.22-.007l-.06-.002-.07.0c-.105 0-.195-.005-.27-.01l-.06-.003a278 278 0 01-.36-.017l-.08-.008-.08-.007-.07-.005-.07-.003a.85.85 0 00-.12 0 .85.85 0 00-.08.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0c-.128 0-.25-.002-.36-.01l-.07-.005a300 300 0 01-.27-.01l-.07-.003a186 186 0 01-.22-.007l-.06-.002-.07.0c-.105 0-.195-.005-.27-.01l-.06-.003a278 278 0 01-.36-.017l-.08-.008-.08-.007-.07-.005-.07-.003a.85.85 0 00-.12 0 .85.85 0 00-.08.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0c-.128 0-.25-.002-.36-.01l-.07-.005a300 300 0 01-.27-.01l-.07-.003a186 186 0 01-.22-.007l-.06-.002-.07.0c-.105 0-.195-.005-.27-.01l-.06-.003a278 278 0 01-.36-.017l-.08-.008-.08-.007-.07-.005-.07-.003a.85.85 0 00-.12 0 .85.85 0 00-.08.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0c-.128 0-.25-.002-.36-.01l-.07-.005a300 300 0 01-.27-.01l-.07-.003a186 186 0 01-.22-.007l-.06-.002-.07.0c-.105 0-.195-.005-.27-.01l-.06-.003a278 278 0 01-.36-.017l-.08-.008-.08-.007-.07-.005-.07-.003a.85.85 0 00-.12 0 .85.85 0 00-.08.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0c-.128 0-.25-.002-.36-.01l-.07-.005a300 300 0 01-.27-.01l-.07-.003a186 186 0 01-.22-.007l-.06-.002-.07.0c-.105 0-.195-.005-.27-.01l-.06-.003a278 278 0 01-.36-.017l-.08-.008-.08-.007-.07-.005-.07-.003a.85.85 0 00-.12 0 .85.85 0 00-.08.005l-.06.007a153 153 0 01-.22.017l-.07.01a215 215 0 01-.28.02l-.08.008a378 378 0 01-.49.02l-.08.003a570 570 0 01-.29 0l-.08-.005h-.004z"/>
  </svg>
</a>`;function vo(){try{if(typeof localStorage>"u")return{};const e=JSON.parse(localStorage.getItem("admin_shop_info")||"null");if(!e||typeof e!="object")return{};const t={};for(const[a,s]of Object.entries(e))typeof s=="string"&&s.trim()&&!s.includes("[")&&(t[a]=s.trim());return t}catch{return{}}}const B=vo(),l={shop:{name:B.name||"Apex Laptop Hub",address:B.address||"128, 100 Feet Road, Indiranagar",city:B.city||"Bengaluru",phone:B.phone||"+91 98765 43210",whatsapp:B.whatsapp||"919876543210",mapsLink:B.mapsLink||"https://maps.google.com/?q=Indiranagar+Bengaluru",hours:{weekdays:"9:00 AM – 8:00 PM",saturday:"10:00 AM – 7:00 PM",sunday:"Closed"}},delivery:{pinCodes:["110001","110002","110003","110004","110005","400001","400002","400003","400004","400005","560001","560002","560003","560004","560005"],charge:99,freeDeliveryThreshold:2e4,etaHours:24,highValueThreshold:5e4},payments:{upi:{enabled:!0,vpa:"apexlaptophub@upi",name:B.name||"Apex Laptop Hub"},cards:{enabled:!0},netBanking:{enabled:!0},cashAtPickup:{enabled:!0},cod:{enabled:!0,maxAmount:5e4,pinCodes:["110001","110002","110003","400001","560001"]}},whatsapp:{number:B.whatsapp||"919876543210",defaultMessage:`Hi ${B.name||"Apex Laptop Hub"}, I'm interested in your laptops.`},seo:{siteName:`${B.name||"Apex Laptop Hub"} — Laptops, Accessories & Services`}};function Ei(e){return l.delivery.pinCodes.includes(String(e).trim())}function wo(e){return l.payments.cod.pinCodes.includes(String(e).trim())}function _o(e){return e>=l.delivery.freeDeliveryThreshold?0:l.delivery.charge}function $o(e){return e>=l.delivery.highValueThreshold}function F(e=document){const t=e.querySelector('[data-component="header"]');if(!t||t.dataset.initialized==="true")return;t.dataset.initialized="true";const a=t.querySelector('[data-component="mobile-menu-toggle"]'),s=t.querySelector(".c-header__mobile-menu"),n=t.querySelector('[data-component="mobile-menu-close"]'),r=t.querySelector(".c-header__overlay")||o();function i(){s.hidden=!1,r.hidden=!1,document.body.style.overflow="hidden",a.setAttribute("aria-expanded","true"),s.querySelector('[data-component="mobile-menu-close"]').focus()}function d(){s.hidden=!0,r.hidden=!0,document.body.style.overflow="",a.setAttribute("aria-expanded","false"),a.focus()}function o(){const g=document.createElement("div");return g.className="c-header__overlay",g.hidden=!0,document.body.appendChild(g),g}a&&s&&(a.addEventListener("click",i),n==null||n.addEventListener("click",d),r.addEventListener("click",d),document.addEventListener("keydown",g=>{g.key==="Escape"&&!s.hidden&&d()}));const u=t.querySelector('[data-component="cart-toggle"]');u&&u.addEventListener("click",()=>{window.dispatchEvent(new CustomEvent("cart:toggle"))});function h(){try{const g=localStorage.getItem("laptop-shop-cart")||localStorage.getItem("cart")||"[]",_=JSON.parse(g).reduce((w,p)=>w+(p.qty||p.quantity||1),0),C=t.querySelector(".c-header__cart-count");C&&(C.textContent=_,C.hidden=_===0)}catch(g){console.warn("Cart count update failed:",g)}}function b(){try{const g=JSON.parse(localStorage.getItem("laptop-shop-wishlist")||"[]"),y=Array.isArray(g)?g.length:0,_=t.querySelector(".c-header__wishlist-count");_&&(_.textContent=y,_.hidden=y===0)}catch{}}h(),b(),window.addEventListener("storage",()=>{h(),b()}),window.addEventListener("cart:updated",h),window.addEventListener("wishlist:updated",b),xo(t)}function xo(e){const t={"{{shopName}}":l.shop.name,"{{shopPhone}}":l.shop.phone,"{{shopWhatsApp}}":l.shop.whatsapp,"{{shopHours}}":`${l.shop.hours.weekdays} (Mon-Fri), ${l.shop.hours.saturday} (Sat)`,"{{shopAddress}}":l.shop.address},a=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),s=[];for(;a.nextNode();)s.push(a.currentNode);s.forEach(r=>{let i=r.textContent;Object.entries(t).forEach(([d,o])=>{i.includes(d)&&(i=i.replaceAll(d,o))}),i!==r.textContent&&(r.textContent=i)}),['[href*="{{"]','[src*="{{"]','[action*="{{"]'].forEach(r=>{e.querySelectorAll(r).forEach(i=>{["href","src","action"].forEach(d=>{if(i.hasAttribute(d)){let o=i.getAttribute(d);Object.entries(t).forEach(([u,h])=>{o=o.replaceAll(u,h)}),i.setAttribute(d,o)}})})})}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>F()):F();function z(e=document){const t=e.querySelector('[data-component="footer"]');!t||t.dataset.initialized==="true"||(t.dataset.initialized="true",ko(),Co())}function ko(){const e=document.getElementById("footer-year");e&&(e.textContent=new Date().getFullYear())}function Co(){document.querySelectorAll('a[href*="wa.me"]').forEach(o=>{if(o.href.includes("[WhatsApp Number]")){const u=l.shop.whatsapp.replace(/\D/g,"");o.href=`https://wa.me/${u}`}}),document.querySelectorAll('a[href^="tel:"]').forEach(o=>{o.href.includes("[Phone Number]")&&(o.href=`tel:${l.shop.phone}`)}),document.querySelectorAll('a[href="[Maps Link]"]').forEach(o=>{o.href=l.shop.mapsLink});const s=document.querySelector(".c-footer__social"),n=document.querySelectorAll(".c-footer__social-link");let r=0;n.forEach(o=>{var b,g,y,_;const u=o.getAttribute("href")||"";u.includes("[Facebook Page URL]")?o.setAttribute("href",((b=l.social)==null?void 0:b.facebook)||""):u.includes("[Instagram URL]")?o.setAttribute("href",((g=l.social)==null?void 0:g.instagram)||""):u.includes("[Twitter URL]")?o.setAttribute("href",((y=l.social)==null?void 0:y.twitter)||""):u.includes("[YouTube Channel URL]")&&o.setAttribute("href",((_=l.social)==null?void 0:_.youtube)||"");const h=o.getAttribute("href")||"";!h||h==="#"?o.hidden=!0:r+=1}),s&&r===0&&(s.hidden=!0),document.querySelectorAll(".c-footer__address-line span").forEach(o=>{o.textContent.includes("[Shop Address]")&&(o.textContent=`${l.shop.address}, ${l.shop.city}`)}),document.querySelectorAll(".c-footer__hours span").forEach(o=>{o.textContent.includes("9AM-8PM")&&(o.textContent=`Mon-Sat: ${l.shop.hours.weekdays} | Sun: ${l.shop.hours.sunday}`)})}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>z()):z();const X="16gb-ddr4-ram",ee="16GB DDR4 RAM (2666 MHz)",te="accessory",ae="Crucial",ne="CT16G4SFD8266",se=2799,re="INR",oe="New",ie=12,ce={capacity:"16 GB",type:"DDR4 SO-DIMM",speed:"2666 MHz",voltage:"1.2V"},le={main:"../product-images/accessories/16gb-ddr4-ram/main.webp",thumbnail:"../product-images/accessories/16gb-ddr4-ram/thumbnail.webp"},de=["ram","memory","upgrade","16gb"],pe=!1,ue="16GB DDR4 laptop memory upgrade.",So={slug:X,name:ee,category:te,brand:ae,model:ne,price:se,currency:re,condition:oe,stock:ie,specifications:ce,images:le,tags:de,featured:pe,description:ue},Io=Object.freeze(Object.defineProperty({__proto__:null,brand:ae,category:te,condition:oe,currency:re,default:So,description:ue,featured:pe,images:le,model:ne,name:ee,price:se,slug:X,specifications:ce,stock:ie,tags:de},Symbol.toStringTag,{value:"Module"})),me="1tb-nvme-ssd",ge="1TB NVMe SSD",he="accessory",be="Samsung",ye="980",fe=5999,ve="INR",we="New",_e=8,$e={capacity:"1 TB",type:"NVMe M.2 2280","read-speed":"3500 MB/s","write-speed":"3000 MB/s"},xe={main:"../product-images/accessories/1tb-nvme-ssd/main.webp",thumbnail:"../product-images/accessories/1tb-nvme-ssd/thumbnail.webp"},ke=["ssd","nvme","storage","upgrade"],Ce=!1,Se="High-speed NVMe SSD for laptop upgrades.",Po={slug:me,name:ge,category:he,brand:be,model:ye,price:fe,currency:ve,condition:we,stock:_e,specifications:$e,images:xe,tags:ke,featured:Ce,description:Se},Mo=Object.freeze(Object.defineProperty({__proto__:null,brand:be,category:he,condition:we,currency:ve,default:Po,description:Se,featured:Ce,images:xe,model:ye,name:ge,price:fe,slug:me,specifications:$e,stock:_e,tags:ke},Symbol.toStringTag,{value:"Module"})),Ie="65w-usbc-charger",Pe="65W USB-C Charger",Me="accessory",Ae="Generic",Le="65W USB-C Power Adapter",Be=1299,Ne="INR",De="New",je=20,Ee={output:"65W USB-C Power Delivery",input:"100-240V ~ 1.5A 50/60Hz",connector:"USB-C","cable-length":"1.5 m"},qe={main:"../product-images/accessories/65w-usbc-charger/main.webp",thumbnail:"../product-images/accessories/65w-usbc-charger/thumbnail.webp"},He=["charger","usb-c","power-adapter"],Re=!1,Oe="65W USB-C fast charger compatible with most laptops.",Ao={slug:Ie,name:Pe,category:Me,brand:Ae,model:Le,price:Be,currency:Ne,condition:De,stock:je,specifications:Ee,images:qe,tags:He,featured:Re,description:Oe},Lo=Object.freeze(Object.defineProperty({__proto__:null,brand:Ae,category:Me,condition:De,currency:Ne,default:Ao,description:Oe,featured:Re,images:qe,model:Le,name:Pe,price:Be,slug:Ie,specifications:Ee,stock:je,tags:He},Symbol.toStringTag,{value:"Module"})),Ge="acer-aspire-5",Te="Acer Aspire 5",Ue="laptop",We="Acer",Fe="Aspire 5",ze=39999,Ze=52999,Ve="INR",Qe="Excellent",Je="Excellent",Ye=6,Ke=4,Xe={processor:"Intel Core i5-1135G7",ram:"8 GB DDR4",storage:"512 GB SSD",display:'15.6" FHD (1920×1080) IPS',graphics:"NVIDIA GeForce MX450 (2 GB GDDR6)",battery:"3-cell 48 Wh, ~7 hrs claimed",os:"Windows 11 Home",ports:["1× USB-C","2× USB-A","1× HDMI","1× 3.5 mm"],weight:"1.9 kg"},et={main:"../product-images/acer-aspire-5/main.webp",gallery:["../product-images/acer-aspire-5/gallery-1.webp","../product-images/acer-aspire-5/gallery-2.webp"],thumbnail:"../product-images/acer-aspire-5/thumbnail.webp"},tt=["Office","Coding","Student"],at=["refurbished","corei5","mx450"],nt=!0,st="Reliable performance laptop with dedicated MX450 graphics.",Bo={slug:Ge,name:Te,category:Ue,brand:We,model:Fe,price:ze,originalPrice:Ze,currency:Ve,condition:Qe,conditionGrade:Je,warrantyMonths:Ye,stock:Ke,specifications:Xe,images:et,useCases:tt,tags:at,featured:nt,description:st},No=Object.freeze(Object.defineProperty({__proto__:null,brand:We,category:Ue,condition:Qe,conditionGrade:Je,currency:Ve,default:Bo,description:st,featured:nt,images:et,model:Fe,name:Te,originalPrice:Ze,price:ze,slug:Ge,specifications:Xe,stock:Ke,tags:at,useCases:tt,warrantyMonths:Ye},Symbol.toStringTag,{value:"Module"})),rt="asus-vivobook-15",ot="Asus Vivobook 15",it="laptop",ct="Asus",lt="Vivobook 15",dt=31999,pt=42999,ut="INR",mt="Fair",gt="Fair",ht=3,bt=2,yt={processor:"Intel Core i3-1005G1",ram:"4 GB DDR4",storage:"256 GB SSD",display:'15.6" FHD (1920×1080) Anti-glare',graphics:"Intel UHD Graphics",battery:"3-cell 42 Wh, ~6 hrs claimed",os:"Windows 11 Home",ports:["1× USB-C","2× USB-A","1× HDMI","1× 3.5 mm"],weight:"1.8 kg"},ft={main:"../product-images/asus-vivobook-15/main.webp",gallery:["../product-images/asus-vivobook-15/gallery-1.webp","../product-images/asus-vivobook-15/gallery-2.webp"],thumbnail:"../product-images/asus-vivobook-15/thumbnail.webp"},vt=["Office","Student"],wt=["refurbished","corei3","256gb-ssd"],_t=!1,$t="Budget-friendly laptop for everyday computing.",Do={slug:rt,name:ot,category:it,brand:ct,model:lt,price:dt,originalPrice:pt,currency:ut,condition:mt,conditionGrade:gt,warrantyMonths:ht,stock:bt,specifications:yt,images:ft,useCases:vt,tags:wt,featured:_t,description:$t},jo=Object.freeze(Object.defineProperty({__proto__:null,brand:ct,category:it,condition:mt,conditionGrade:gt,currency:ut,default:Do,description:$t,featured:_t,images:ft,model:lt,name:ot,originalPrice:pt,price:dt,slug:rt,specifications:yt,stock:bt,tags:wt,useCases:vt,warrantyMonths:ht},Symbol.toStringTag,{value:"Module"})),xt="cooling-pad",kt="Laptop Cooling Pad",Ct="accessory",St="Cooler Master",It="NotePal X3",Pt=1799,Mt="INR",At="New",Lt=10,Bt={"fan-size":"200 mm","fan-speed":"600-1800 RPM",power:"USB powered",compatibility:"Up to 17-inch laptops"},Nt={main:"../product-images/accessories/cooling-pad/main.webp",thumbnail:"../product-images/accessories/cooling-pad/thumbnail.webp"},Dt=["cooling","pad","accessory"],jt=!1,Et="Large fan cooling pad for gaming laptops.",Eo={slug:xt,name:kt,category:Ct,brand:St,model:It,price:Pt,currency:Mt,condition:At,stock:Lt,specifications:Bt,images:Nt,tags:Dt,featured:jt,description:Et},qo=Object.freeze(Object.defineProperty({__proto__:null,brand:St,category:Ct,condition:At,currency:Mt,default:Eo,description:Et,featured:jt,images:Nt,model:It,name:kt,price:Pt,slug:xt,specifications:Bt,stock:Lt,tags:Dt},Symbol.toStringTag,{value:"Module"})),qt="dell-inspiron-15",Ht="Dell Inspiron 15",Rt="laptop",Ot="Dell",Gt="Inspiron 15",Tt=27999,Ut=34999,Wt="INR",Ft="Fair",zt="Fair",Zt=3,Vt=8,Qt={processor:"Intel Core i3-1215U",ram:"4 GB DDR4",storage:"128 GB SSD",display:'15.6" HD (1366×768) Anti-glare',graphics:"Intel UHD Graphics",battery:"3-cell 41 Wh, ~5 hrs claimed",os:"Windows 11 Home",ports:["1× USB-C","2× USB-A","1× HDMI"],weight:"1.8 kg"},Jt={main:"../product-images/dell-inspiron-15/main.webp",gallery:["../product-images/dell-inspiron-15/gallery-1.webp","../product-images/dell-inspiron-15/gallery-2.webp"],thumbnail:"../product-images/dell-inspiron-15/thumbnail.webp"},Yt=["Student"],Kt=["refurbished","core-i3","128gb-ssd"],Xt=!1,ea="Budget-friendly laptop for basic computing needs.",Ho={slug:qt,name:Ht,category:Rt,brand:Ot,model:Gt,price:Tt,originalPrice:Ut,currency:Wt,condition:Ft,conditionGrade:zt,warrantyMonths:Zt,stock:Vt,specifications:Qt,images:Jt,useCases:Yt,tags:Kt,featured:Xt,description:ea},Ro=Object.freeze(Object.defineProperty({__proto__:null,brand:Ot,category:Rt,condition:Ft,conditionGrade:zt,currency:Wt,default:Ho,description:ea,featured:Xt,images:Jt,model:Gt,name:Ht,originalPrice:Ut,price:Tt,slug:qt,specifications:Qt,stock:Vt,tags:Kt,useCases:Yt,warrantyMonths:Zt},Symbol.toStringTag,{value:"Module"})),ta="dell-latitude-5420",aa="Dell Latitude 5420",na="laptop",sa="Dell",ra="Latitude 5420",oa=32999,ia=42999,ca="INR",la="Good",da="Good",pa=6,ua=3,ma={processor:"Intel Core i5-1135G7",ram:"8 GB DDR4",storage:"256 GB SSD",display:'14" FHD (1920×1080) Anti-glare',graphics:"Intel Iris Xe",battery:"3-cell 45 Wh, ~8 hrs claimed",os:"Windows 11 Pro",ports:["2× USB-C","2× USB-A","1× HDMI","1× 3.5 mm"],weight:"1.54 kg"},ga={main:"../product-images/dell-latitude-5420/main.webp",gallery:["../product-images/dell-latitude-5420/gallery-1.webp","../product-images/dell-latitude-5420/gallery-2.webp"],thumbnail:"../product-images/dell-latitude-5420/thumbnail.webp"},ha=["Office","Business"],ba=["refurbished","corei5","256gb-ssd"],ya=!1,fa="Business-class laptop tested and certified for daily use.",Oo={slug:ta,name:aa,category:na,brand:sa,model:ra,price:oa,originalPrice:ia,currency:ca,condition:la,conditionGrade:da,warrantyMonths:pa,stock:ua,specifications:ma,images:ga,useCases:ha,tags:ba,featured:ya,description:fa},Go=Object.freeze(Object.defineProperty({__proto__:null,brand:sa,category:na,condition:la,conditionGrade:da,currency:ca,default:Oo,description:fa,featured:ya,images:ga,model:ra,name:aa,originalPrice:ia,price:oa,slug:ta,specifications:ma,stock:ua,tags:ba,useCases:ha,warrantyMonths:pa},Symbol.toStringTag,{value:"Module"})),va="hp-15s-eq2144au",wa="HP 15s-eq2144au",_a="laptop",$a="HP",xa="15s-eq2144au",ka=38999,Ca=45999,Sa="INR",Ia="Excellent",Pa="Excellent",Ma=6,Aa=5,La={processor:"AMD Ryzen 5 5500U",ram:"8 GB DDR4",storage:"512 GB SSD",display:'15.6" FHD (1920×1080) Anti-glare',graphics:"AMD Radeon Integrated",battery:"3-cell 41 Wh, ~7 hrs claimed",os:"Windows 11 Home",ports:["1× USB-C","2× USB-A","1× HDMI","1× 3.5 mm"],weight:"1.69 kg"},Ba={main:"../product-images/hp-15s-eq2144au/main.webp",gallery:["../product-images/hp-15s-eq2144au/gallery-1.webp","../product-images/hp-15s-eq2144au/gallery-2.webp"],thumbnail:"../product-images/hp-15s-eq2144au/thumbnail.webp"},Na=["Student","Office","Coding"],Da=["refurbished","ryzen5","512gb-ssd"],ja=!0,Ea="Clean, tested, ready-to-ship laptop with 6-month shop warranty.",To={slug:va,name:wa,category:_a,brand:$a,model:xa,price:ka,originalPrice:Ca,currency:Sa,condition:Ia,conditionGrade:Pa,warrantyMonths:Ma,stock:Aa,specifications:La,images:Ba,useCases:Na,tags:Da,featured:ja,description:Ea},Uo=Object.freeze(Object.defineProperty({__proto__:null,brand:$a,category:_a,condition:Ia,conditionGrade:Pa,currency:Sa,default:To,description:Ea,featured:ja,images:Ba,model:xa,name:wa,originalPrice:Ca,price:ka,slug:va,specifications:La,stock:Aa,tags:Da,useCases:Na,warrantyMonths:Ma},Symbol.toStringTag,{value:"Module"})),qa="hp-pavilion-14",Ha="HP Pavilion 14",Ra="laptop",Oa="HP",Ga="Pavilion 14",Ta=36999,Ua=49999,Wa="INR",Fa="Good",za="Good",Za=6,Va=6,Qa={processor:"AMD Ryzen 5 5500U",ram:"8 GB DDR4",storage:"512 GB SSD",display:'14" FHD (1920×1080) IPS',graphics:"AMD Radeon Graphics",battery:"3-cell 52.5 Wh, ~8 hrs claimed",os:"Windows 11 Home",ports:["1× USB-C","2× USB-A","1× HDMI","1× 3.5 mm"],weight:"1.47 kg"},Ja={main:"../product-images/hp-pavilion-14/main.webp",gallery:["../product-images/hp-pavilion-14/gallery-1.webp","../product-images/hp-pavilion-14/gallery-2.webp"],thumbnail:"../product-images/hp-pavilion-14/thumbnail.webp"},Ya=["Office","Student"],Ka=["refurbished","ryzen5","14inch"],Xa=!1,en="Compact laptop with slim bezels for portability.",Wo={slug:qa,name:Ha,category:Ra,brand:Oa,model:Ga,price:Ta,originalPrice:Ua,currency:Wa,condition:Fa,conditionGrade:za,warrantyMonths:Za,stock:Va,specifications:Qa,images:Ja,useCases:Ya,tags:Ka,featured:Xa,description:en},Fo=Object.freeze(Object.defineProperty({__proto__:null,brand:Oa,category:Ra,condition:Fa,conditionGrade:za,currency:Wa,default:Wo,description:en,featured:Xa,images:Ja,model:Ga,name:Ha,originalPrice:Ua,price:Ta,slug:qa,specifications:Qa,stock:Va,tags:Ka,useCases:Ya,warrantyMonths:Za},Symbol.toStringTag,{value:"Module"})),tn="laptop-backpack-15",an="Laptop Backpack 15 inches",nn="accessory",sn="Laptop Shop",rn="LS-BP-15",on=2499,cn="INR",ln="New",dn=15,pn={compatibility:"15-inch laptops",material:"Water-resistant nylon",compartments:"Main + front pocket",straps:"Padded shoulder straps"},un={main:"../product-images/accessories/laptop-backpack-15/main.webp",thumbnail:"../product-images/accessories/laptop-backpack-15/thumbnail.webp"},mn=["bag","backpack","15inch"],gn=!1,hn="Padded laptop backpack for 15-inch laptops.",zo={slug:tn,name:an,category:nn,brand:sn,model:rn,price:on,currency:cn,condition:ln,stock:dn,specifications:pn,images:un,tags:mn,featured:gn,description:hn},Zo=Object.freeze(Object.defineProperty({__proto__:null,brand:sn,category:nn,condition:ln,currency:cn,default:zo,description:hn,featured:gn,images:un,model:rn,name:an,price:on,slug:tn,specifications:pn,stock:dn,tags:mn},Symbol.toStringTag,{value:"Module"})),bn="laptop-cleaning",yn="Laptop Cleaning",fn="service",vn=0,wn="INR",_n=999,$n={description:"Internal cleaning and thermal paste replacement",duration:"1-2 hours",includes:["Internal dust cleaning","Thermal paste replacement","Fan lubrication","Temperature testing"]},xn=[{name:"customerName",type:"text",label:"Customer Name",required:!0},{name:"phone",type:"tel",label:"Phone Number",required:!0},{name:"brand",type:"select",label:"Laptop Brand",required:!0},{name:"model",type:"text",label:"Laptop Model",required:!0},{name:"issue",type:"textarea",label:"Specific concerns",required:!1},{name:"preferredDate",type:"date",label:"Preferred Date"}],kn={main:"../assets/images/service-cleaning.webp",thumbnail:"../assets/images/service-cleaning-thumb.webp"},Cn=["cleaning","thermal-paste","maintenance","fan"],Sn=!1,In="Professional laptop cleaning with thermal paste replacement.",Vo={slug:bn,name:yn,category:fn,price:vn,currency:wn,stock:_n,specifications:$n,bookingFields:xn,images:kn,tags:Cn,featured:Sn,description:In},Qo=Object.freeze(Object.defineProperty({__proto__:null,bookingFields:xn,category:fn,currency:wn,default:Vo,description:In,featured:Sn,images:kn,name:yn,price:vn,slug:bn,specifications:$n,stock:_n,tags:Cn},Symbol.toStringTag,{value:"Module"})),Pn="laptop-repair",Mn="Laptop Repair",An="service",Ln=0,Bn="INR",Nn=999,Dn={description:"Diagnosis and fix for hardware and software issues",duration:"1-3 business days",includes:["Diagnostic","Repair","Testing"]},jn=[{name:"customerName",type:"text",label:"Customer Name",required:!0},{name:"phone",type:"tel",label:"Phone Number",required:!0},{name:"brand",type:"select",label:"Laptop Brand",required:!0},{name:"model",type:"text",label:"Laptop Model",required:!0},{name:"issue",type:"textarea",label:"Issue Description",required:!0},{name:"preferredDate",type:"date",label:"Preferred Date"}],En={main:"../assets/images/service-repair.webp",thumbnail:"../assets/images/service-repair-thumb.webp"},qn=["repair","hardware","software","diagnostic"],Hn=!0,Rn="Professional laptop repair for all brands and models.",Jo={slug:Pn,name:Mn,category:An,price:Ln,currency:Bn,stock:Nn,specifications:Dn,bookingFields:jn,images:En,tags:qn,featured:Hn,description:Rn},Yo=Object.freeze(Object.defineProperty({__proto__:null,bookingFields:jn,category:An,currency:Bn,default:Jo,description:Rn,featured:Hn,images:En,name:Mn,price:Ln,slug:Pn,specifications:Dn,stock:Nn,tags:qn},Symbol.toStringTag,{value:"Module"})),On="lenovo-ideapad-3",Gn="Lenovo Ideapad 3",Tn="laptop",Un="Lenovo",Wn="Ideapad 3",Fn=35999,zn=48999,Zn="INR",Vn="Good",Qn="Good",Jn=6,Yn=7,Kn={processor:"AMD Ryzen 5 5500U",ram:"16 GB DDR4",storage:"512 GB SSD",display:'15.6" FHD (1920×1080) Anti-glare',graphics:"AMD Radeon Graphics",battery:"3-cell 52.5 Wh, ~8 hrs claimed",os:"Windows 11 Home",ports:["1× USB-C","2× USB-A","1× HDMI","1× 3.5 mm"],weight:"1.85 kg"},Xn={main:"../product-images/lenovo-ideapad-3/main.webp",gallery:["../product-images/lenovo-ideapad-3/gallery-1.webp","../product-images/lenovo-ideapad-3/gallery-2.webp"],thumbnail:"../product-images/lenovo-ideapad-3/thumbnail.webp"},es=["Office","Coding","Business"],ts=["refurbished","ryzen5","16gb-ram"],as=!0,ns="Powerful multitasking laptop with 16GB RAM for demanding workloads.",Ko={slug:On,name:Gn,category:Tn,brand:Un,model:Wn,price:Fn,originalPrice:zn,currency:Zn,condition:Vn,conditionGrade:Qn,warrantyMonths:Jn,stock:Yn,specifications:Kn,images:Xn,useCases:es,tags:ts,featured:as,description:ns},Xo=Object.freeze(Object.defineProperty({__proto__:null,brand:Un,category:Tn,condition:Vn,conditionGrade:Qn,currency:Zn,default:Ko,description:ns,featured:as,images:Xn,model:Wn,name:Gn,originalPrice:zn,price:Fn,slug:On,specifications:Kn,stock:Yn,tags:ts,useCases:es,warrantyMonths:Jn},Symbol.toStringTag,{value:"Module"})),ss="macbook-air-m1",rs="MacBook Air M1",os="laptop",is="Apple",cs="M1",ls=54999,ds=89999,ps="INR",us="Excellent",ms="Excellent",gs=6,hs=1,bs={processor:"Apple M1 Chip",ram:"8 GB Unified",storage:"256 GB SSD",display:'13.3" Retina (2560×1600)',graphics:"Apple 7-core GPU",battery:"49.9 Wh, ~15 hrs claimed",os:"macOS Sonoma (upgradable)",ports:["2× Thunderbolt/USB-C","Headphone jack"],weight:"1.29 kg"},ys={main:"../product-images/macbook-air-m1/main.webp",gallery:["../product-images/macbook-air-m1/gallery-1.webp","../product-images/macbook-air-m1/gallery-2.webp"],thumbnail:"../product-images/macbook-air-m1/thumbnail.webp"},fs=["Coding","Business","Design"],vs=["refurbished","m1-chip","apple"],ws=!0,_s="Apple Silicon performance with all-day battery life.",ei={slug:ss,name:rs,category:os,brand:is,model:cs,price:ls,originalPrice:ds,currency:ps,condition:us,conditionGrade:ms,warrantyMonths:gs,stock:hs,specifications:bs,images:ys,useCases:fs,tags:vs,featured:ws,description:_s},ti=Object.freeze(Object.defineProperty({__proto__:null,brand:is,category:os,condition:us,conditionGrade:ms,currency:ps,default:ei,description:_s,featured:ws,images:ys,model:cs,name:rs,originalPrice:ds,price:ls,slug:ss,specifications:bs,stock:hs,tags:vs,useCases:fs,warrantyMonths:gs},Symbol.toStringTag,{value:"Module"})),$s="mechanical-keyboard",xs="Mechanical Keyboard",ks="accessory",Cs="Redragon",Ss="K552",Is=2999,Ps="INR",Ms="New",As=10,Ls={"switch-type":"Blue (Clicky)",layout:"TKL (87 keys)",backlight:"Red LED",connection:"Wired USB"},Bs={main:"../product-images/accessories/mechanical-keyboard/main.webp",thumbnail:"../product-images/accessories/mechanical-keyboard/thumbnail.webp"},Ns=["keyboard","mechanical","gaming"],Ds=!1,js="Compact mechanical keyboard with clicky switches.",ai={slug:$s,name:xs,category:ks,brand:Cs,model:Ss,price:Is,currency:Ps,condition:Ms,stock:As,specifications:Ls,images:Bs,tags:Ns,featured:Ds,description:js},ni=Object.freeze(Object.defineProperty({__proto__:null,brand:Cs,category:ks,condition:Ms,currency:Ps,default:ai,description:js,featured:Ds,images:Bs,model:Ss,name:xs,price:Is,slug:$s,specifications:Ls,stock:As,tags:Ns},Symbol.toStringTag,{value:"Module"})),Es="ram-upgrade",qs="RAM Upgrade",Hs="service",Rs=0,Os="INR",Gs=999,Ts={description:"Increase your laptop memory for better performance",duration:"30-60 minutes",includes:["Compatible RAM module","Installation","Testing"]},Us=[{name:"customerName",type:"text",label:"Customer Name",required:!0},{name:"phone",type:"tel",label:"Phone Number",required:!0},{name:"brand",type:"select",label:"Laptop Brand",required:!0},{name:"model",type:"text",label:"Laptop Model",required:!0},{name:"issue",type:"textarea",label:"Desired RAM capacity",required:!0},{name:"preferredDate",type:"date",label:"Preferred Date"}],Ws={main:"../assets/images/service-ram.webp",thumbnail:"../assets/images/service-ram-thumb.webp"},Fs=["ram","memory","upgrade","performance"],zs=!0,Zs="Upgrade your laptop RAM for smoother multitasking.",si={slug:Es,name:qs,category:Hs,price:Rs,currency:Os,stock:Gs,specifications:Ts,bookingFields:Us,images:Ws,tags:Fs,featured:zs,description:Zs},ri=Object.freeze(Object.defineProperty({__proto__:null,bookingFields:Us,category:Hs,currency:Os,default:si,description:Zs,featured:zs,images:Ws,name:qs,price:Rs,slug:Es,specifications:Ts,stock:Gs,tags:Fs},Symbol.toStringTag,{value:"Module"})),Vs="ssd-upgrade",Qs="SSD Upgrade",Js="service",Ys=0,Ks="INR",Xs=999,er={description:"Faster boot times and more storage space",duration:"1-2 hours",includes:["SSD module","Data migration","OS installation","Testing"]},tr=[{name:"customerName",type:"text",label:"Customer Name",required:!0},{name:"phone",type:"tel",label:"Phone Number",required:!0},{name:"brand",type:"select",label:"Laptop Brand",required:!0},{name:"model",type:"text",label:"Laptop Model",required:!0},{name:"issue",type:"textarea",label:"Desired SSD capacity",required:!0},{name:"preferredDate",type:"date",label:"Preferred Date"}],ar={main:"../assets/images/service-ssd.webp",thumbnail:"../assets/images/service-ssd-thumb.webp"},nr=["ssd","storage","upgrade","speed"],sr=!0,rr="Upgrade to fast NVMe SSD with data migration included.",oi={slug:Vs,name:Qs,category:Js,price:Ys,currency:Ks,stock:Xs,specifications:er,bookingFields:tr,images:ar,tags:nr,featured:sr,description:rr},ii=Object.freeze(Object.defineProperty({__proto__:null,bookingFields:tr,category:Js,currency:Ks,default:oi,description:rr,featured:sr,images:ar,name:Qs,price:Ys,slug:Vs,specifications:er,stock:Xs,tags:nr},Symbol.toStringTag,{value:"Module"})),or="trade-in",ir="Trade-in / Exchange",cr="service",lr=0,dr="INR",pr=999,ur={description:"Exchange your old laptop for a refurbished one",duration:"Same day",includes:["Valuation","Data transfer","Exchange discount"]},mr=[{name:"customerName",type:"text",label:"Customer Name",required:!0},{name:"phone",type:"tel",label:"Phone Number",required:!0},{name:"brand",type:"select",label:"Current Laptop Brand",required:!0},{name:"model",type:"text",label:"Current Laptop Model",required:!0},{name:"issue",type:"textarea",label:"Condition description",required:!0},{name:"preferredDate",type:"date",label:"Preferred Date"}],gr={main:"../assets/images/service-tradein.webp",thumbnail:"../assets/images/service-tradein-thumb.webp"},hr=["trade-in","exchange","valuation","upgrade"],br=!0,yr="Trade in your old laptop for credit towards a refurbished one.",ci={slug:or,name:ir,category:cr,price:lr,currency:dr,stock:pr,specifications:ur,bookingFields:mr,images:gr,tags:hr,featured:br,description:yr},li=Object.freeze(Object.defineProperty({__proto__:null,bookingFields:mr,category:cr,currency:dr,default:ci,description:yr,featured:br,images:gr,name:ir,price:lr,slug:or,specifications:ur,stock:pr,tags:hr},Symbol.toStringTag,{value:"Module"})),fr="usb-c-hub",vr="USB-C Hub 7-in-1",wr="accessory",_r="Anker",$r="341",xr=2499,kr="INR",Cr="New",Sr=12,Ir={ports:["HDMI 4K@30Hz","USB-A 3.0 x2","USB-C Data","SD","microSD"],"power-delivery":"Up to 100W PD",connector:"USB-C"},Pr={main:"../product-images/accessories/usb-c-hub/main.webp",thumbnail:"../product-images/accessories/usb-c-hub/thumbnail.webp"},Mr=["hub","usb-c","adapter","dock"],Ar=!1,Lr="7-in-1 USB-C hub with 4K HDMI and 100W PD.",di={slug:fr,name:vr,category:wr,brand:_r,model:$r,price:xr,currency:kr,condition:Cr,stock:Sr,specifications:Ir,images:Pr,tags:Mr,featured:Ar,description:Lr},pi=Object.freeze(Object.defineProperty({__proto__:null,brand:_r,category:wr,condition:Cr,currency:kr,default:di,description:Lr,featured:Ar,images:Pr,model:$r,name:vr,price:xr,slug:fr,specifications:Ir,stock:Sr,tags:Mr},Symbol.toStringTag,{value:"Module"})),Br="windows-install",Nr="Windows Installation",Dr="service",jr=0,Er="INR",qr=999,Hr={description:"Fresh Windows install with drivers and updates",duration:"1-2 hours",includes:["Windows 11 Pro","Drivers","Updates","Essential software"]},Rr=[{name:"customerName",type:"text",label:"Customer Name",required:!0},{name:"phone",type:"tel",label:"Phone Number",required:!0},{name:"brand",type:"select",label:"Laptop Brand",required:!0},{name:"model",type:"text",label:"Laptop Model",required:!0},{name:"issue",type:"textarea",label:"Windows version preference",required:!1},{name:"preferredDate",type:"date",label:"Preferred Date"}],Or={main:"../assets/images/service-windows.webp",thumbnail:"../assets/images/service-windows-thumb.webp"},Gr=["windows","installation","os","drivers"],Tr=!1,Ur="Clean Windows installation with all drivers and updates.",ui={slug:Br,name:Nr,category:Dr,price:jr,currency:Er,stock:qr,specifications:Hr,bookingFields:Rr,images:Or,tags:Gr,featured:Tr,description:Ur},mi=Object.freeze(Object.defineProperty({__proto__:null,bookingFields:Rr,category:Dr,currency:Er,default:ui,description:Ur,featured:Tr,images:Or,name:Nr,price:jr,slug:Br,specifications:Hr,stock:qr,tags:Gr},Symbol.toStringTag,{value:"Module"})),Wr="wireless-mouse",Fr="Wireless Mouse",zr="accessory",Zr="Logitech",Vr="M185",Qr=599,Jr="INR",Yr="New",Kr=30,Xr={connectivity:"2.4 GHz USB receiver",battery:"1× AA (included)",dpi:"1000 DPI",color:"Gray"},eo={main:"../product-images/accessories/wireless-mouse/main.webp",thumbnail:"../product-images/accessories/wireless-mouse/thumbnail.webp"},to=["mouse","wireless","logitech"],ao=!1,no="Reliable wireless mouse with 1-year battery life.",gi={slug:Wr,name:Fr,category:zr,brand:Zr,model:Vr,price:Qr,currency:Jr,condition:Yr,stock:Kr,specifications:Xr,images:eo,tags:to,featured:ao,description:no},hi=Object.freeze(Object.defineProperty({__proto__:null,brand:Zr,category:zr,condition:Yr,currency:Jr,default:gi,description:no,featured:ao,images:eo,model:Vr,name:Fr,price:Qr,slug:Wr,specifications:Xr,stock:Kr,tags:to},Symbol.toStringTag,{value:"Module"})),bi=Object.assign({"../product-data/16gb-ddr4-ram.json":Io,"../product-data/1tb-nvme-ssd.json":Mo,"../product-data/65w-usbc-charger.json":Lo,"../product-data/acer-aspire-5.json":No,"../product-data/asus-vivobook-15.json":jo,"../product-data/cooling-pad.json":qo,"../product-data/dell-inspiron-15.json":Ro,"../product-data/dell-latitude-5420.json":Go,"../product-data/hp-15s-eq2144au.json":Uo,"../product-data/hp-pavilion-14.json":Fo,"../product-data/laptop-backpack-15.json":Zo,"../product-data/laptop-cleaning.json":Qo,"../product-data/laptop-repair.json":Yo,"../product-data/lenovo-ideapad-3.json":Xo,"../product-data/macbook-air-m1.json":ti,"../product-data/mechanical-keyboard.json":ni,"../product-data/ram-upgrade.json":ri,"../product-data/ssd-upgrade.json":ii,"../product-data/trade-in.json":li,"../product-data/usb-c-hub.json":pi,"../product-data/windows-install.json":mi,"../product-data/wireless-mouse.json":hi}),J=Object.values(bi).map(e=>e.default||e);function Y(){try{const e=JSON.parse(localStorage.getItem("admin_products_map")||"{}"),t=new Set(JSON.parse(localStorage.getItem("admin_products_deleted")||"[]")),a=new Map;for(const s of J)t.has(s.slug)||a.set(s.slug,s);for(const[s,n]of Object.entries(e))t.has(s)||a.set(s,n);return Array.from(a.values())}catch{return[...J]}}const A={baseUrl:l.baseUrl||"/",async fetchJson(e,t={}){const a=new URL(e,window.location.origin),s={method:t.method||"GET",headers:{"Content-Type":"application/json",...t.headers},...t.body?{body:JSON.stringify(t.body)}:{}},n=await fetch(a,s);if(!n.ok)throw new Error(`HTTP ${n.status}`);return await n.json()},async getProducts(e={}){let t=Y();if(e.category&&(t=t.filter(a=>a.category===e.category)),e.featured!==void 0&&(t=t.filter(a=>!!a.featured==!!e.featured)),e.brand){const a=String(e.brand).toLowerCase();t=t.filter(s=>s.brand&&s.brand.toLowerCase()===a)}if(e.condition){const a=String(e.condition).toLowerCase();t=t.filter(s=>s.conditionGrade&&s.conditionGrade.toLowerCase()===a||s.condition&&s.condition.toLowerCase()===a)}if(e.useCase){const a=String(e.useCase).toLowerCase();t=t.filter(s=>Array.isArray(s.useCases)&&s.useCases.some(n=>n.toLowerCase()===a))}if(Array.isArray(e.useCases)&&e.useCases.length){const a=e.useCases.map(s=>String(s).toLowerCase());t=t.filter(s=>Array.isArray(s.useCases)&&s.useCases.some(n=>a.includes(n.toLowerCase())))}if(e.minPrice!==void 0&&e.minPrice!==""){const a=Number(e.minPrice);Number.isNaN(a)||(t=t.filter(s=>Number(s.price)>=a))}if(e.maxPrice!==void 0&&e.maxPrice!==""){const a=Number(e.maxPrice);Number.isNaN(a)||(t=t.filter(s=>Number(s.price)<=a))}if(e.ram){const a=String(e.ram).toLowerCase();t=t.filter(s=>{var n;return((n=s.specifications)==null?void 0:n.ram)&&s.specifications.ram.toLowerCase().includes(a)})}if(e.storage){const a=String(e.storage).toLowerCase();t=t.filter(s=>{var n;return((n=s.specifications)==null?void 0:n.storage)&&s.specifications.storage.toLowerCase().includes(a)})}if(e.search){const a=String(e.search).trim().toLowerCase();a&&(t=t.filter(s=>[s.name,s.brand,s.model,s.category,s.description,...s.tags||[],...s.useCases||[],...Object.values(s.specifications||{}).flat()].filter(Boolean).join(" ").toLowerCase().includes(a)))}return t},async getProduct(e){const t=Y().find(a=>a.slug===e);return t||null},async getCart(){try{const e=localStorage.getItem("laptop-shop-cart")||localStorage.getItem("cart"),t=e?JSON.parse(e):[];return Array.isArray(t)?t:[]}catch{return[]}},async saveCart(e){localStorage.setItem("laptop-shop-cart",JSON.stringify(e)),localStorage.removeItem("cart")}},E={required:e=>!e||typeof e=="string"&&!e.trim()?"This field is required":null,email:e=>e&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)?"Invalid email format":null,phone:e=>e&&!/^(\+91|91)?[6-9]\d{9}$/.test(e.replace(/\s/g,""))?"Invalid Indian phone number":null,minLength:e=>t=>t&&t.length<e?`Must be at least ${e} characters`:null,maxLength:e=>t=>t&&t.length>e?`Must not exceed ${e} characters`:null,pattern:(e,t)=>a=>a&&!e.test(a)?t||"Invalid format":null};function M(e,t="info",a=3e3){const s=document.createElement("div");s.className="fixed bottom-4 right-4 px-4 py-2 rounded-lg shadow-lg text-white z-50 transition-opacity duration-300";const n={success:"#10B981",error:"#EF4444",warning:"#F59E0B",info:"#3B82F6"};s.style.backgroundColor=n[t]||n.info,s.textContent=e,s.style.opacity="0",s.style.transform="translateY(20px)",document.body.appendChild(s),requestAnimationFrame(()=>{s.style.opacity="1",s.style.transform="translateY(0)"}),setTimeout(()=>{s.style.opacity="0",s.style.transform="translateY(20px)",setTimeout(()=>s.remove(),300)},a)}const yi={required:E.required,email:E.email,phone:E.phone,minLength:e=>E.minLength(e),maxLength:e=>E.maxLength(e),pattern:(e,t)=>E.pattern(e,t)},so="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA4MDAgNjAwIiB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCI+CiAgPHJlY3Qgd2lkdGg9IjgwMCIgaGVpZ2h0PSI2MDAiIGZpbGw9IiNFMkU4RjAiLz4KICA8cmVjdCB4PSIxNTAiIHk9IjgwIiB3aWR0aD0iNTAwIiBoZWlnaHQ9IjM0MCIgcng9IjEyIiBmaWxsPSIjRjFGNUY5IiBzdHJva2U9IiM5NEEzQjgiIHN0cm9rZS13aWR0aD0iMiIvPgogIDxyZWN0IHg9IjE2MCIgeT0iOTAiIHdpZHRoPSI0ODAiIGhlaWdodD0iMzIwIiByeD0iOCIgZmlsbD0iI0ZGRkZGRiIvPgogIDxyZWN0IHg9IjIwMCIgeT0iNDUwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwIiByeD0iNiIgZmlsbD0iI0YxRjVGOSIvPgogIDxyZWN0IHg9IjMwMCIgeT0iNTAwIiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjgiIHJ4PSI0IiBmaWxsPSIjOTRBM0I4Ii8+CiAgPHRleHQgeD0iNDAwIiB5PSIzNTAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzeXN0ZW0tdWksIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM2NDc0OEIiPkxhcHRvcCBJbWFnZSBQbGFjZWhvbGRlcjwvdGV4dD4KPC9zdmc+Cg==",ro="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0MDAgMzAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCI+CiAgPHJlY3Qgd2lkdGg9IjQwMCIgaGVpZ2h0PSIzMDAiIGZpbGw9IiNFMkU4RjAiLz4KICA8Y2lyY2xlIGN4PSIyMDAiIGN5PSIxMDAiIHI9IjUwIiBmaWxsPSIjRjFGNUY5IiBzdHJva2U9IiM5NEEzQjgiIHN0cm9rZS13aWR0aD0iMiIvPgogIDxyZWN0IHg9IjE1MCIgeT0iMTcwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjgiIHJ4PSI0IiBmaWxsPSIjOTRBM0I4Ii8+CiAgPHRleHQgeD0iMjAwIiB5PSIyMjAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJzeXN0ZW0tdWksIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZpbGw9IiM2NDc0OEIiPkFjY2Vzc29yeSBQbGFjZWhvbGRlcjwvdGV4dD4KPC9zdmc+Cg==",N={async init(){const e=await A.getCart();this.items=e,this.total=this.calculateTotal(),this.notifyListeners()},items:[],total:0,listeners:[],async add(e,t=1){var i;const a=await A.getProduct(e);if(!a)return M("Product not found.","error"),!1;const s=a.category==="service",n=s?99:Math.max(0,Number(a.stock??0));if(!s&&n<=0)return M(`Sorry, ${a.name} is currently out of stock.`,"warning"),!1;const r=this.items.find(d=>(d.slug||d.productId)===e);if(r){const o=Number(r.quantity||r.qty||1)+Math.max(1,Number(t)||1);!s&&o>n?(r.quantity=n,r.qty=n,r.maxStock=n,M(`Only ${n} unit(s) of ${a.name} available in stock.`,"warning")):(r.quantity=o,r.qty=o,r.maxStock=n)}else{const d=s?Math.max(1,Number(t)||1):Math.min(n,Math.max(1,Number(t)||1)),o=a.category==="accessory"?ro:so,u=(i=a.images)!=null&&i.thumbnail&&/^(data:image\/|https?:\/\/|\/)/.test(a.images.thumbnail)?a.images.thumbnail:o;this.items.push({productId:e,slug:e,quantity:d,qty:d,maxStock:n,name:a.name||e,price:Number(a.price||0),image:u})}return await this.save(),this.total=this.calculateTotal(),this.notifyListeners(),window.dispatchEvent(new CustomEvent("cart:toggle")),!0},async remove(e){this.items=this.items.filter(t=>(t.slug||t.productId)!==e),await this.save(),this.total=this.calculateTotal(),this.notifyListeners()},async updateQuantity(e,t){const a=this.items.find(s=>(s.slug||s.productId)===e);if(a){const s=Math.floor(Number(t)||0);if(s<=0){await this.remove(e);return}const n=await A.getProduct(e),r=n&&n.category!=="service"?Math.max(0,Number(n.stock??0)):Number(a.maxStock||99);if(a.maxStock=r,r===0){await this.remove(e),M(`${a.name} is now out of stock and was removed.`,"warning");return}const i=Math.min(r,s);s>r&&M(`Only ${r} unit(s) available in stock.`,"warning"),a.quantity=i,a.qty=i,await this.save()}this.total=this.calculateTotal(),this.notifyListeners()},async clear(){this.items=[],await this.save(),this.total=0,this.notifyListeners()},calculateTotal(){return this.items.reduce((e,t)=>e+Number(t.price||0)*(t.quantity||t.qty||1),0)},onChange(e){return this.listeners.push(e),()=>{this.listeners=this.listeners.filter(t=>t!==e)}},notifyListeners(){this.listeners.forEach(e=>e({items:this.items,total:this.total})),window.dispatchEvent(new CustomEvent("cart:updated"))},async save(){await A.saveCart(this.items)}},oo={async checkPinCode(e){let t=l.delivery.pinCodes;try{const n=JSON.parse(localStorage.getItem("admin_pin_codes")||"null");Array.isArray(n)&&n.length&&(t=n)}catch{}const a=String(e||"").replace(/\s/g,"");return/^\d{6}$/.test(a)?t.some(n=>String(n).replace(/\s/g,"")===a)?{valid:!0,available:!0,charge:l.delivery.charge,eta:l.delivery.etaHours,freeAbove:l.delivery.freeDeliveryThreshold}:{valid:!0,available:!1,charge:l.delivery.charge,eta:l.delivery.etaHours}:{valid:!1,available:!1,charge:l.delivery.charge,eta:l.delivery.etaHours,message:"Please enter a valid 6-digit PIN code."}},getPickupInfo(){return{address:l.shop.address,city:l.shop.city,phone:l.shop.phone,hours:"Weekdays: 9:00 AM – 8:00 PM, Saturdays: 10:00 AM – 7:00 PM, Sundays: Closed"}},calculateCharge(e){return e>=l.delivery.freeDeliveryThreshold?{charge:0,free:!0}:{charge:l.delivery.charge,free:!1}}};function fi(e,t="INR"){return new Intl.NumberFormat("en-IN",{style:"currency",currency:t,minimumFractionDigits:0,maximumFractionDigits:0}).format(e)}function c(e){return String(e??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}function vi(e=document){const t=e.querySelector('[data-component="cart-drawer"]');if(!t||t.dataset.initialized==="true")return;t.dataset.initialized="true";const a=t.querySelectorAll("[data-cart-close]"),s=t.querySelector("[data-cart-items]"),n=t.querySelector("[data-cart-empty]"),r=t.querySelector("[data-cart-summary]"),i=t.querySelector("[data-subtotal]"),d=t.querySelector("[data-delivery]"),o=t.querySelector("[data-total]"),u=t.querySelectorAll('input[name="delivery-method"]'),h=t.querySelector("[data-pin-input]"),b=t.querySelector("[data-pin-code]"),g=t.querySelector("[data-pin-check]"),y=t.querySelector("[data-pin-message]"),_=t.querySelector("[data-whatsapp-notice]"),C=t.querySelector("[data-cart-checkout]");let w=localStorage.getItem("laptop-shop-delivery-method")||"pickup",p=localStorage.getItem("laptop-shop-delivery-pin")||"";u.forEach(m=>{m.checked=m.value===w}),h&&(h.hidden=w!=="delivery"),b&&p&&(b.value=p);function x(){typeof t.showModal=="function"?t.open||t.showModal():t.setAttribute("open",""),document.body.style.overflow="hidden",S()}function I(){typeof t.close=="function"&&t.open?t.close():t.removeAttribute("open"),document.body.style.overflow=""}window.addEventListener("cart:toggle",()=>{t.open?I():x()}),a.forEach(m=>m.addEventListener("click",I)),t.addEventListener("click",m=>{m.target===t&&I()}),t.addEventListener("close",()=>{document.body.style.overflow=""});function S(){if(!s||!n)return;const m=N.items||[];if(m.length===0){n.hidden=!1,r&&(r.hidden=!0),s.querySelectorAll(".c-cart-drawer__item").forEach(k=>k.remove());return}n.hidden=!0,r&&(r.hidden=!1),s.querySelectorAll(".c-cart-drawer__item").forEach(k=>k.remove());const v=document.createDocumentFragment();m.forEach(k=>{const P=k.slug||k.productId,V=k.qty||k.quantity||1,Q=Number(k.price||0),R=document.createElement("div");R.className="c-cart-drawer__item",R.dataset.slug=P;const uo=Number(k.maxStock||99);R.innerHTML=`
        <img class="c-cart-drawer__item-image" src="${c(k.image||"/assets/images/placeholder-laptop.svg")}" alt="${c(k.name||P)}" loading="lazy" width="64" height="48">
        <div class="c-cart-drawer__item-info">
          <p class="c-cart-drawer__item-name">${c(k.name||P)}</p>
          <p class="c-cart-drawer__item-price">₹${Q.toLocaleString("en-IN")}</p>
          <div class="c-cart-drawer__item-qty">
            <button type="button" class="c-cart-drawer__qty-btn" data-action="decrease" data-slug="${c(P)}" aria-label="Decrease quantity">−</button>
            <input type="number" class="c-cart-drawer__qty-input" value="${V}" min="1" max="${uo}" data-slug="${c(P)}" aria-label="Quantity">
            <button type="button" class="c-cart-drawer__qty-btn" data-action="increase" data-slug="${c(P)}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="c-cart-drawer__item-end">
          <p class="c-cart-drawer__item-total">₹${(Q*V).toLocaleString("en-IN")}</p>
          <button type="button" class="c-cart-drawer__item-remove" data-slug="${c(P)}" aria-label="Remove ${c(k.name||P)}">Remove</button>
        </div>
      `,v.appendChild(R)}),s.appendChild(v);const f=m.reduce((k,P)=>k+Number(P.price||0)*(P.qty||P.quantity||1),0),L=w==="delivery"?_o(f):0;i&&(i.textContent="₹"+f.toLocaleString("en-IN")),d&&(d.textContent=L===0&&w==="delivery"?"Free":"₹"+L.toLocaleString("en-IN")),o&&(o.textContent="₹"+(f+L).toLocaleString("en-IN")),_&&(_.hidden=!$o(f)),j()}function j(){s&&(s.querySelectorAll(".c-cart-drawer__qty-btn").forEach(m=>{m.addEventListener("click",async()=>{const $=m.dataset.slug,v=m.dataset.action,f=s.querySelector(`input[data-slug="${$}"]`);let L=parseInt((f==null?void 0:f.value)||"1",10);v==="increase"&&L++,v==="decrease"&&(L=Math.max(1,L-1)),await N.updateQuantity($,L)})}),s.querySelectorAll(".c-cart-drawer__qty-input").forEach(m=>{m.addEventListener("change",async()=>{const $=m.dataset.slug,v=parseInt(m.value||"1",10),f=Number.isNaN(v)||v<1?1:v;await N.updateQuantity($,f)})}),s.querySelectorAll(".c-cart-drawer__item-remove").forEach(m=>{m.addEventListener("click",async()=>{await N.remove(m.dataset.slug)})}))}window.addEventListener("cart:updated",S),u.forEach(m=>{m.addEventListener("change",()=>{w=m.value,localStorage.setItem("laptop-shop-delivery-method",w),h&&(h.hidden=w!=="delivery"),S()})});async function H(){if(!y)return;const m=await oo.checkPinCode(p);if(y.hidden=!1,!m.valid){y.className="c-cart-drawer__pin-message c-cart-drawer__pin-message--error",y.textContent=m.message;return}if(m.available){const $=wo(p)?" · COD available":" · Prepay/UPI only";y.className="c-cart-drawer__pin-message c-cart-drawer__pin-message--ok",y.textContent=`Local delivery available (within ${m.eta} hrs${$}).`}else y.className="c-cart-drawer__pin-message c-cart-drawer__pin-message--error",y.textContent=`Delivery unavailable for ${p}. Please select Store Pickup.`}b&&(b.addEventListener("input",()=>{p=b.value.replace(/\D/g,"").slice(0,6),b.value=p,localStorage.setItem("laptop-shop-delivery-pin",p),y&&(y.hidden=!0)}),b.addEventListener("keydown",m=>{m.key==="Enter"&&(m.preventDefault(),H())})),g==null||g.addEventListener("click",m=>{m.preventDefault(),H()}),C==null||C.addEventListener("click",()=>{N.items.length&&(I(),window.location.href="/checkout.html")}),S()}const wi={"header-component":mo,"footer-component":go,"cart-drawer-component":ho,"product-card-component":bo,"filter-sidebar-component":yo,"whatsapp-fab-component":fo};function _i(e){var s,n,r,i,d;const t={"{{shopName}}":l.shop.name,"{{shopTagline}}":"Tested refurbished laptops, accessories & local repair services.","{{shopPhone}}":l.shop.phone,"{{shopWhatsApp}}":l.shop.whatsapp,"{{whatsappDefaultMessage}}":encodeURIComponent(((s=l.whatsapp)==null?void 0:s.defaultMessage)||""),"{{shopHours}}":`${l.shop.hours.weekdays} (Mon-Fri), ${l.shop.hours.saturday} (Sat)`,"{{shopAddress}}":l.shop.address,"{{currentYear}}":String(new Date().getFullYear()),"{{facebookUrl}}":((n=l.social)==null?void 0:n.facebook)||"#","{{instagramUrl}}":((r=l.social)==null?void 0:r.instagram)||"#","{{twitterUrl}}":((i=l.social)==null?void 0:i.twitter)||"#","{{youtubeUrl}}":((d=l.social)==null?void 0:d.youtube)||"#"};let a=e;for(const[o,u]of Object.entries(t))a=a.replaceAll(o,u);return a}function $i(e,t){customElements.get(e)||customElements.define(e,t)}async function xi(){for(const[e,t]of Object.entries(wi)){class a extends HTMLElement{connectedCallback(){this.children.length===0&&(this.innerHTML=_i(t))}}$i(e,a)}}async function ki(){await xi(),F(document),z(document),vi(document)}const D={apply(e,t={}){const a=e.filter(n=>{const r=n.specifications||{};if(t.brand&&(!n.brand||n.brand.toLowerCase()!==String(t.brand).toLowerCase())||t.condition&&(n.conditionGrade||n.condition||"").toLowerCase()!==String(t.condition).toLowerCase())return!1;if(t.useCase){const i=String(t.useCase).toLowerCase();if(!(Array.isArray(n.useCases)&&n.useCases.some(o=>o.toLowerCase()===i)))return!1}if(Array.isArray(t.useCases)&&t.useCases.length){const i=t.useCases.map(o=>o.toLowerCase());if(!(Array.isArray(n.useCases)&&n.useCases.some(o=>i.includes(o.toLowerCase()))))return!1}return!(t.minPrice!==void 0&&t.minPrice!==""&&!Number.isNaN(Number(t.minPrice))&&Number(n.price)<Number(t.minPrice)||t.maxPrice!==void 0&&t.maxPrice!==""&&!Number.isNaN(Number(t.maxPrice))&&Number(n.price)>Number(t.maxPrice)||t.ram&&(!r.ram||!r.ram.toLowerCase().includes(String(t.ram).toLowerCase()))||t.storage&&(!r.storage||!r.storage.toLowerCase().includes(String(t.storage).toLowerCase()))||t.processor&&(!r.processor||!r.processor.toLowerCase().includes(String(t.processor).toLowerCase()))||t.gpu&&(!r.graphics||!r.graphics.toLowerCase().includes(String(t.gpu).toLowerCase()))||t.display&&(!r.display||!r.display.toLowerCase().includes(String(t.display).toLowerCase())))}),s=t.sort||"";return s==="price-asc"?[...a].sort((n,r)=>Number(n.price||0)-Number(r.price||0)):s==="price-desc"?[...a].sort((n,r)=>Number(r.price||0)-Number(n.price||0)):s==="warranty-desc"?[...a].sort((n,r)=>Number(r.warrantyMonths||0)-Number(n.warrantyMonths||0)):s==="featured"?[...a].sort((n,r)=>+!!r.featured-+!!n.featured):a},getOptions(e){return!e||!e.length?{}:{brands:[...new Set(e.map(t=>t.brand).filter(Boolean))].sort(),conditions:[...new Set(e.map(t=>t.conditionGrade||t.condition).filter(Boolean))].sort(),useCases:[...new Set(e.flatMap(t=>t.useCases||[]))].sort(),rams:[...new Set(e.map(t=>{var a;return(a=t.specifications)==null?void 0:a.ram}).filter(Boolean))].sort(),storages:[...new Set(e.map(t=>{var a;return(a=t.specifications)==null?void 0:a.storage}).filter(Boolean))].sort()}},parseUrlParams(){const e=new URLSearchParams(window.location.search),t=e.get("minPrice"),a=e.get("maxPrice");return{brand:e.get("brand")||void 0,minPrice:t!==null&&t!==""?parseFloat(t):void 0,maxPrice:a!==null&&a!==""?parseFloat(a):void 0,condition:e.get("condition")||void 0,useCase:e.get("useCase")||void 0,useCases:e.getAll("useCase[]"),ram:e.get("ram")||void 0,storage:e.get("storage")||void 0,processor:e.get("processor")||void 0,gpu:e.get("gpu")||void 0,display:e.get("display")||void 0,sort:e.get("sort")||void 0}},stringifyParams(e={}){const t=new URLSearchParams;return e.brand&&t.append("brand",e.brand),e.minPrice!==void 0&&e.minPrice!==""&&t.append("minPrice",e.minPrice),e.maxPrice!==void 0&&e.maxPrice!==""&&t.append("maxPrice",e.maxPrice),e.condition&&t.append("condition",e.condition),e.useCase&&t.append("useCase",e.useCase),e.useCases&&e.useCases.length&&e.useCases.forEach(a=>t.append("useCase[]",a)),e.ram&&t.append("ram",e.ram),e.storage&&t.append("storage",e.storage),e.processor&&t.append("processor",e.processor),e.gpu&&t.append("gpu",e.gpu),e.display&&t.append("display",e.display),e.sort&&t.append("sort",e.sort),t.toString()}},Z={getNumber(){return l.shop.whatsapp.replace(/\D/g,"")},async buildProductEnquiryUrl(e){const t=this.getNumber(),a=e.warrantyMonths&&e.warrantyMonths!=="N/A"?` Does it come with ${e.warrantyMonths}-month warranty?`:"",s=`Hi, I'm interested in the ${e.name} (${e.slug}). Price: ₹${e.price}. Is it available?${a}`;return`https://wa.me/${t}?text=${encodeURIComponent(s)}`},async buildServiceBookingUrl(e){const t=this.getNumber(),{customerName:a="",phone:s="",brand:n="",model:r="",issue:i="",preferredDate:d="",serviceType:o="repair/upgrade"}=e,u=[`Hi ${l.shop.name}, I'd like to book a ${o} service.`,a?`Name: ${a}`:"",s?`Phone: ${s}`:"",n||r?`Laptop: ${n} ${r}`.trim():"",i?`Details: ${i}`:"",d?`Preferred Date: ${d}`:""].filter(Boolean).join(`
`);return`https://wa.me/${t}?text=${encodeURIComponent(u)}`},async buildContactUrl(e){const t=this.getNumber(),{name:a="",email:s="",phone:n="",subject:r="General Inquiry",message:i=""}=e,d=[`Hi ${l.shop.name}, new website inquiry:`,`Subject: ${r}`,`Name: ${a}`,s?`Email: ${s}`:"",n?`Phone: ${n}`:"",`Message: ${i}`].filter(Boolean).join(`
`);return`https://wa.me/${t}?text=${encodeURIComponent(d)}`},open(e){var a;if(/iPhone|iPad|Android/i.test(navigator.userAgent)){window.open(e,"_blank","noopener,noreferrer");return}window.open(e,"_blank","noopener,noreferrer"),(a=navigator.clipboard)!=null&&a.writeText&&navigator.clipboard.writeText(e).then(()=>M("WhatsApp link opened and copied to clipboard.","success"),()=>M("WhatsApp chat opened in a new tab.","info"))},async enquire(e){const t=await this.buildProductEnquiryUrl(e);this.open(t)},async handleBookingSubmit(e){const t=await this.buildServiceBookingUrl(e);return this.open(t),M("Service booking prepared for WhatsApp!","success"),t},async handleContactSubmit(e){const t=await this.buildContactUrl(e);return this.open(t),M("Your message is ready to send via WhatsApp!","success"),t}},io="laptop-shop-wishlist";function O(){try{const e=JSON.parse(localStorage.getItem(io)||"[]");return Array.isArray(e)?[...new Set(e.filter(Boolean))]:[]}catch{return[]}}function W(e){const t=[...new Set(e.filter(Boolean))];return localStorage.setItem(io,JSON.stringify(t)),window.dispatchEvent(new CustomEvent("wishlist:updated",{detail:{items:t}})),t}const T={getAll(){return O()},has(e){return O().includes(e)},add(e){if(!e)return this.getAll();const t=O();return t.includes(e)?t:(t.push(e),W(t))},remove(e){return W(O().filter(t=>t!==e))},toggle(e){return this.has(e)?(this.remove(e),!1):(this.add(e),!0)},clear(){return W([])}},G=Object.assign({});function co(e,t="main"){var s,n;const a=((s=e==null?void 0:e.images)==null?void 0:s[t])||((n=e==null?void 0:e.images)==null?void 0:n.main)||"";if(a){if(/^(data:image\/|https?:\/\/|\/assets\/)/.test(a))return a;const r=a.replace(/^\.\.\//,"../");if(G[r])return G[r]}return(e==null?void 0:e.category)==="accessory"?ro:so}function lo(e){const t=new Set(["ram","ssd","cpu","gpu","os","dpi","usb","led","pd"]);return String(e||"").replace(/[-_]+/g," ").replace(/([a-z])([A-Z])/g,"$1 $2").split(/\s+/).filter(Boolean).map(a=>t.has(a.toLowerCase())?a.toUpperCase():a.charAt(0).toUpperCase()+a.slice(1).toLowerCase()).join(" ")}function q(e){return"₹"+Number(e||0).toLocaleString("en-IN")}function Ci(e){return e.category==="accessory"?`/accessory-detail.html?slug=${encodeURIComponent(e.slug)}`:e.category==="service"?`/services.html?service=${encodeURIComponent(e.slug)}#booking`:`/laptop-detail.html?slug=${encodeURIComponent(e.slug)}`}function po(e){const t=e.conditionGrade||e.condition;if(!t)return"";const a=t.toLowerCase();return`<span class="c-badge c-badge--condition ${a==="excellent"||a==="new"?"c-badge--excellent":a==="good"?"c-badge--good":"c-badge--fair"}">${c(t)}</span>`}function Si(e){const t=e.specifications||{},s=(e.category==="laptop"?[["Processor",t.processor],["RAM",t.ram],["Storage",t.storage],["Display",t.display]]:Object.entries(t).slice(0,4).map(([n,r])=>[lo(n),r])).filter(([,n])=>n!=null&&n!=="");return s.length?`
    <dl class="c-product-card__specs">
      ${s.map(([n,r])=>`
        <div class="c-product-card__spec">
          <dt class="c-product-card__spec-label">${c(n)}</dt>
          <dd class="c-product-card__spec-value">${c(Array.isArray(r)?r.join(", "):r)}</dd>
        </div>`).join("")}
    </dl>`:""}function U(e){const t=Ci(e),a=co(e,"thumbnail"),s=Number(e.stock)>0?'<span class="c-badge c-badge--stock">In Stock</span>':'<span class="c-badge badge-out-of-stock">Out of Stock</span>',n=e.warrantyMonths?`<span class="c-badge c-badge--warranty">${c(e.warrantyMonths)} Mo Warranty</span>`:"",r=e.originalPrice&&Number(e.originalPrice)>Number(e.price),i=r?Math.round((e.originalPrice-e.price)/e.originalPrice*100):0,d=Array.isArray(e.useCases)&&e.useCases.length?`<div class="c-product-card__use-cases">${e.useCases.map(y=>`<span class="c-product-card__use-case">${c(y)}</span>`).join("")}</div>`:"",o=c(JSON.stringify({name:e.name,slug:e.slug,price:String(e.price||0),warrantyMonths:String(e.warrantyMonths||"N/A")})),u=e.category==="service",h=!u&&Number(e.stock||0)<=0,b=T.has(e.slug),g=u?Number(e.price)>0?`From ${q(e.price)}`:"Request Quote":q(e.price);return`
    <article class="c-product-card ${e.category==="accessory"?"c-product-card--accessory":""}" data-product-slug="${c(e.slug)}">
      <div class="c-product-card__image-wrapper">
        <a href="${t}" class="c-product-card__image-link" aria-label="View ${c(e.name)} details">
          <img
            src="${a}"
            alt="${c(e.name)}"
            class="c-product-card__image"
            loading="lazy"
            width="300"
            height="225"
          >
        </a>
        <div class="c-product-card__badges">
          ${po(e)}
          ${u?"":s}
          ${n}
        </div>
      </div>

      <div class="c-product-card__content">
        <div class="c-product-card__meta">
          <span class="c-product-card__brand">${c(e.brand||"Laptop Shop")}</span>
          <span class="c-product-card__category">${c(e.category)}</span>
        </div>

        <h3 class="c-product-card__title">
          <a href="${t}" class="c-product-card__title-link">${c(e.name)}</a>
        </h3>

        ${e.description?`<p class="text-xs text-gray-500 mb-3">${c(e.description)}</p>`:""}

        ${Si(e)}
        ${d}

        <div class="c-product-card__footer">
          <div class="c-product-card__price-wrapper">
            <span class="c-product-card__price">${g}</span>
            ${r?`<span class="c-product-card__original-price">${q(e.originalPrice)}</span>`:""}
            ${i>0?`<span class="c-product-card__discount">${i}% OFF</span>`:""}
          </div>
          <div class="c-product-card__actions">
            ${u?`<a href="${t}" class="c-btn c-btn--primary c-btn--sm c-btn--full">Book Service</a>`:`<button class="c-btn c-btn--primary c-btn--sm" data-add-to-cart="${c(e.slug)}" type="button" ${h?'disabled aria-disabled="true"':""}>${h?"Out of Stock":"Add to Cart"}</button>
                   <button class="c-btn c-btn--outline c-btn--sm" data-whatsapp-enquire='${o}' type="button">WhatsApp</button>
                   <button class="c-btn c-btn--ghost c-btn--sm ${b?"is-wishlisted":""}" data-wishlist-toggle="${c(e.slug)}" type="button" aria-pressed="${b}">${b?"♥ Saved":"♡ Save"}</button>
                   <a href="${t}" class="c-btn c-btn--ghost c-btn--sm">Details</a>`}
          </div>
        </div>
      </div>
    </article>
  `}function Ii(e){var s,n,r;const t=Array.isArray((s=e.specifications)==null?void 0:s.includes)?e.specifications.includes:[],a=(n=e.specifications)==null?void 0:n.duration;return`
    <article class="card p-4 flex flex-col justify-between" data-service-slug="${c(e.slug)}">
      <div>
        <div class="flex items-center justify-between mb-3">
          <span class="badge badge-info">Service</span>
          ${a?`<span class="text-xs text-gray-500">${c(a)}</span>`:""}
        </div>
        <h3 class="font-semibold text-primary mb-2">${c(e.name)}</h3>
        <p class="text-sm text-gray-500 mb-3">${c(e.description||((r=e.specifications)==null?void 0:r.description)||"")}</p>
        ${t.length?`<ul class="list-disc pl-5 text-xs text-gray-600 space-y-1 mb-4">
                ${t.map(i=>`<li>${c(i)}</li>`).join("")}
              </ul>`:""}
      </div>
      <div class="flex items-center justify-between pt-3 border-t border-gray-200">
        <span class="font-semibold text-primary text-sm">
          ${Number(e.price)>0?`From ${q(e.price)}`:"Free Estimate"}
        </span>
        <a href="#booking" class="btn btn-primary btn-sm" data-book-service="${c(e.name)}">Book Now</a>
      </div>
    </article>
  `}async function Pi(){const e=document.getElementById("featured-laptops");if(e){let n=await A.getProducts({category:"laptop",featured:!0});n.length||(n=(await A.getProducts({category:"laptop"})).slice(0,4)),e.innerHTML=n.map(U).join("")}const t=document.getElementById("brand-logos");if(t){const n=await A.getProducts({category:"laptop"}),r=[...new Set(n.map(i=>i.brand).filter(Boolean))];t.innerHTML=r.map(i=>`
        <a href="/laptops.html?brand=${encodeURIComponent(i)}" class="card p-4 text-center brand-logo font-semibold text-primary">
          ${c(i)}
        </a>`).join("")}const a=document.getElementById("reviews-grid");if(a){const n=[{name:"Rahul S.",rating:"★★★★★",text:"Bought an HP 15s for coding — clean condition and fast SSD."},{name:"Priya M.",rating:"★★★★★",text:"Great local pickup experience and 6-month warranty gave peace of mind."},{name:"Amit K.",rating:"★★★★☆",text:"Upgraded my Dell Latitude RAM and SSD in under two hours."},{name:"Sneha P.",rating:"★★★★★",text:"Honest grading and responsive WhatsApp support before purchase."}];a.innerHTML=n.map(r=>`
        <div class="card p-4">
          <div class="text-warning mb-2">${r.rating}</div>
          <p class="text-sm text-gray-600 mb-2">"${c(r.text)}"</p>
          <p class="text-xs font-semibold text-primary m-0">— ${c(r.name)}</p>
        </div>`).join("")}const s=document.getElementById("map-container");s&&s.children.length===0&&(s.innerHTML=`
      <div class="p-4 bg-gray-50 text-center border border-gray-200 rounded-xl">
        <h3 class="font-semibold text-primary mb-2">Visit Our Store for Pickup &amp; Demo</h3>
        <p class="text-sm text-gray-600 mb-2">${c(l.shop.address)}, ${c(l.shop.city)}</p>
        <p class="text-xs text-gray-500 m-0">Mon–Fri: ${c(l.shop.hours.weekdays)} · Sat: ${c(l.shop.hours.saturday)} · Sun: ${c(l.shop.hours.sunday)}</p>
      </div>`)}async function Mi(){var o;const e=document.getElementById("laptop-grid");if(!e)return;const t=await A.getProducts({category:"laptop"});let a=D.parseUrlParams();const s=document.getElementById("laptop-filter-bar"),n=()=>!!(a.brand||a.condition||a.maxPrice||a.ram||a.storage||a.processor||a.gpu||a.display||a.useCase||a.sort),r=()=>{const u=D.stringifyParams(a),h=u?`${window.location.pathname}?${u}`:window.location.pathname;window.history.replaceState(null,"",h)},i=()=>{var g;const u=D.apply(t,a),h=document.getElementById("laptop-count");h&&(h.textContent=String(u.length));const b=document.getElementById("clear-laptop-filters");if(b&&(b.hidden=!n()),r(),u.length===0){e.innerHTML=`
        <div class="p-4 text-center card" style="grid-column: 1 / -1;">
          <p class="text-gray-600 mb-4">No laptops match your selected filters.</p>
          <button type="button" id="empty-clear-filters" class="btn btn-outline btn-sm">Clear Filters</button>
        </div>`,(g=document.getElementById("empty-clear-filters"))==null||g.addEventListener("click",d);return}e.innerHTML=u.map(U).join("")},d=()=>{a={useCases:[]},["filter-brand","filter-condition","filter-max-price","filter-ram","filter-storage","filter-processor","filter-gpu","filter-display","filter-use-case","sort-laptops"].forEach(u=>{const h=document.getElementById(u);h&&(h.value="")}),i()};if(s){const u=[...new Set(t.map(p=>p.brand).filter(Boolean))].sort(),h=[...new Set(t.map(p=>p.conditionGrade||p.condition).filter(Boolean))].sort(),b=[...new Set(t.map(p=>{var x;return(x=p.specifications)==null?void 0:x.ram}).filter(Boolean))].sort(),g=[...new Set(t.map(p=>{var x;return(x=p.specifications)==null?void 0:x.storage}).filter(Boolean))].sort(),y=[...new Set(t.flatMap(p=>p.useCases||[]))].sort();s.innerHTML=`
      <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h1 class="heading-3 m-0">Refurbished Laptops (<span id="laptop-count">${t.length}</span>)</h1>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="toggle-mobile-filters" class="btn btn-outline btn-sm lg:hidden" aria-expanded="false" aria-controls="laptop-filter-controls">
            Filters &amp; Sort
          </button>
          <button type="button" id="clear-laptop-filters" class="btn btn-ghost btn-sm" ${n()?"":"hidden"}>
            Clear Filters
          </button>
        </div>
      </div>
      <div id="laptop-filter-controls" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 bg-gray-50 border border-gray-200 rounded-xl">
        <select id="filter-brand" class="form-input" aria-label="Filter by brand">
          <option value="">All Brands</option>
          ${u.map(p=>{var x;return`<option value="${c(p)}" ${((x=a.brand)==null?void 0:x.toLowerCase())===p.toLowerCase()?"selected":""}>${c(p)}</option>`}).join("")}
        </select>
        <select id="filter-condition" class="form-input" aria-label="Filter by condition">
          <option value="">All Conditions</option>
          ${h.map(p=>{var x;return`<option value="${c(p)}" ${((x=a.condition)==null?void 0:x.toLowerCase())===p.toLowerCase()?"selected":""}>${c(p)}</option>`}).join("")}
        </select>
        <select id="filter-max-price" class="form-input" aria-label="Filter by max price">
          <option value="">Any Budget</option>
          <option value="35000" ${a.maxPrice===35e3?"selected":""}>Under ₹35,000</option>
          <option value="45000" ${a.maxPrice===45e3?"selected":""}>Under ₹45,000</option>
          <option value="85000" ${a.maxPrice===85e3?"selected":""}>Under ₹85,000</option>
        </select>
        <select id="filter-ram" class="form-input" aria-label="Filter by RAM">
          <option value="">Any RAM</option>
          ${b.map(p=>`<option value="${c(p)}" ${a.ram===p?"selected":""}>${c(p)}</option>`).join("")}
        </select>
        <select id="filter-storage" class="form-input" aria-label="Filter by storage">
          <option value="">Any Storage</option>
          ${g.map(p=>`<option value="${c(p)}" ${a.storage===p?"selected":""}>${c(p)}</option>`).join("")}
        </select>
        <select id="filter-processor" class="form-input" aria-label="Filter by processor">
          <option value="">Any Processor</option>
          <option value="Ryzen 5" ${a.processor==="Ryzen 5"?"selected":""}>AMD Ryzen 5</option>
          <option value="Core i3" ${a.processor==="Core i3"?"selected":""}>Intel Core i3</option>
          <option value="Core i5" ${a.processor==="Core i5"?"selected":""}>Intel Core i5</option>
          <option value="Apple M1" ${a.processor==="Apple M1"?"selected":""}>Apple M1</option>
        </select>
        <select id="filter-gpu" class="form-input" aria-label="Filter by GPU">
          <option value="">Any Graphics</option>
          <option value="NVIDIA" ${a.gpu==="NVIDIA"?"selected":""}>NVIDIA Dedicated</option>
          <option value="Radeon" ${a.gpu==="Radeon"?"selected":""}>AMD Radeon</option>
          <option value="Intel" ${a.gpu==="Intel"?"selected":""}>Intel Integrated / Iris</option>
          <option value="Apple" ${a.gpu==="Apple"?"selected":""}>Apple GPU</option>
        </select>
        <select id="filter-display" class="form-input" aria-label="Filter by display size">
          <option value="">Any Display Size</option>
          <option value="13.3" ${a.display==="13.3"?"selected":""}>13.3"</option>
          <option value="14" ${a.display==="14"?"selected":""}>14"</option>
          <option value="15.6" ${a.display==="15.6"?"selected":""}>15.6"</option>
        </select>
        <select id="filter-use-case" class="form-input" aria-label="Filter by use case">
          <option value="">Any Use Case</option>
          ${y.map(p=>`<option value="${c(p)}" ${a.useCase===p?"selected":""}>${c(p)}</option>`).join("")}
        </select>
        <select id="sort-laptops" class="form-input" aria-label="Sort laptops">
          <option value="">Sort: Default</option>
          <option value="featured" ${a.sort==="featured"?"selected":""}>Featured First</option>
          <option value="price-asc" ${a.sort==="price-asc"?"selected":""}>Price: Low to High</option>
          <option value="price-desc" ${a.sort==="price-desc"?"selected":""}>Price: High to Low</option>
          <option value="warranty-desc" ${a.sort==="warranty-desc"?"selected":""}>Warranty: Longest First</option>
        </select>
      </div>`;const _=document.getElementById("laptop-filter-controls"),C=document.getElementById("toggle-mobile-filters");window.innerWidth<1024&&_&&!n()&&(_.hidden=!0),C==null||C.addEventListener("click",()=>{_&&(_.hidden=!_.hidden,C.setAttribute("aria-expanded",String(!_.hidden)))});const w=(p,x,I=S=>S||void 0)=>{var S;(S=document.getElementById(p))==null||S.addEventListener("change",j=>{a[x]=I(j.target.value),i()})};w("filter-brand","brand"),w("filter-condition","condition"),w("filter-max-price","maxPrice",p=>p?Number(p):void 0),w("filter-ram","ram"),w("filter-storage","storage"),w("filter-processor","processor"),w("filter-gpu","gpu"),w("filter-display","display"),w("filter-use-case","useCase"),w("sort-laptops","sort"),(o=document.getElementById("clear-laptop-filters"))==null||o.addEventListener("click",d)}i()}async function Ai(){var r,i;const e=document.getElementById("accessory-grid");if(!e)return;const t=await A.getProducts({category:"accessory"}),a=document.getElementById("accessory-filter-bar"),s=D.parseUrlParams(),n=()=>{const d=D.apply(t,s),o=document.getElementById("accessory-count");if(o&&(o.textContent=String(d.length)),!d.length){e.innerHTML='<div class="card p-4 text-center" style="grid-column: 1 / -1;"><p class="text-gray-600 m-0">No accessories match your filter.</p></div>';return}e.innerHTML=d.map(U).join("")};if(a){const d=[...new Set(t.map(o=>o.brand).filter(Boolean))].sort();a.innerHTML=`
      <div class="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h1 class="heading-3 m-0">Laptop Accessories (<span id="accessory-count">${t.length}</span>)</h1>
        <div class="flex flex-wrap items-center gap-3">
          <select id="acc-filter-brand" class="form-input" style="width:auto;" aria-label="Filter accessories by brand">
            <option value="">All Brands</option>
            ${d.map(o=>`<option value="${c(o)}">${c(o)}</option>`).join("")}
          </select>
          <select id="acc-sort" class="form-input" style="width:auto;" aria-label="Sort accessories">
            <option value="">Sort: Default</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>`,(r=document.getElementById("acc-filter-brand"))==null||r.addEventListener("change",o=>{s.brand=o.target.value||void 0,n()}),(i=document.getElementById("acc-sort"))==null||i.addEventListener("change",o=>{s.sort=o.target.value||void 0,n()})}n()}async function Li(){const e=document.getElementById("services-grid");if(!e)return;const t=await A.getProducts({category:"service"});e.innerHTML=t.map(Ii).join(""),e.addEventListener("click",s=>{const n=s.target.closest("[data-book-service]");if(!n)return;const r=n.dataset.bookService,i=document.querySelector('#service-booking-form textarea[name="issue"]');i&&(i.value=`Interested in: ${r}`,i.focus());const d=document.getElementById("booking");d==null||d.scrollIntoView({behavior:"smooth"})});const a=document.getElementById("service-booking-form");a&&a.dataset.bound!=="true"&&(a.dataset.bound="true",a.addEventListener("submit",s=>{var g,y;s.preventDefault();const n=new FormData(a),r=String(n.get("customerName")||"").trim(),i=String(n.get("phone")||"").trim(),d=String(n.get("brand")||"").trim(),o=String(n.get("model")||"").trim(),u=String(n.get("issue")||"").trim(),h=String(n.get("preferredDate")||"").trim();if(!r){M("Please enter your name.","error"),(g=a.elements.customerName)==null||g.focus();return}const b=yi.phone(i);if(!i||b){M(b||"Please enter a valid 10-digit phone number.","error"),(y=a.elements.phone)==null||y.focus();return}Z.handleBookingSubmit({serviceType:"repair/upgrade",customerName:r,phone:i,brand:d,model:o,issue:u,preferredDate:h})}))}async function Bi(){const e=document.getElementById("search-results-grid");if(!e)return;const a=new URLSearchParams(window.location.search).get("q")||"",s=document.getElementById("search-term");s&&(s.textContent=a||"all products");const n=await A.getProducts({search:a});if(!n.length){e.innerHTML=`
      <div class="card p-4 text-center" style="grid-column: 1 / -1;">
        <p class="text-gray-600 mb-4">No products found for "${c(a)}".</p>
        <a href="/laptops.html" class="btn btn-primary btn-sm">Browse All Laptops</a>
      </div>`;return}e.innerHTML=n.map(U).join("")}async function Ni(){var H,m;const e=window.location.pathname.endsWith("laptop-detail.html"),t=window.location.pathname.endsWith("accessory-detail.html");if(!e&&!t)return;const s=new URLSearchParams(window.location.search).get("slug")||(e?"hp-15s-eq2144au":"laptop-backpack-15"),n=await A.getProduct(s),r=document.getElementById("main-content");if(!n){document.title=`Product Not Found — ${l.shop.name}`,r&&(r.innerHTML=`
        <section class="py-16">
          <div class="container text-center">
            <h1 class="heading-2 mb-4">Product Not Found</h1>
            <p class="text-gray-600 mb-6">Sorry, we could not find "${c(s)}". It may have been sold out or removed.</p>
            <div class="flex flex-wrap gap-3 justify-center">
              <a href="/laptops.html" class="btn btn-primary">Browse Laptops</a>
              <a href="/accessories.html" class="btn btn-outline">Browse Accessories</a>
            </div>
          </div>
        </section>`);return}document.title=`${n.name} — ${l.shop.name}`;const i=document.querySelector("#product-gallery img"),d=co(n,"main");i&&(i.src=d,i.alt=n.name);const o=(H=i==null?void 0:i.parentElement)==null?void 0:H.querySelector(".mt-4");if(o){const $=[d];Array.isArray((m=n.images)==null?void 0:m.gallery)&&n.images.gallery.forEach(v=>{const f=v.replace(/^\.\.\//,"../");/^(data:image\/|https?:\/\/|\/assets\/)/.test(v)?$.push(v):G[f]&&$.push(G[f])}),$.length<=1?o.innerHTML="":(o.innerHTML=$.map((v,f)=>`
          <button type="button" class="thumb bg-white p-1 rounded border" data-index="${f}" data-thumb-src="${c(v)}" aria-pressed="${f===0?"true":"false"}" aria-label="View image ${f+1}">
            <img src="${c(v)}" alt="${c(n.name)} thumbnail ${f+1}" style="width:56px;height:42px;object-fit:cover;border-radius:4px;">
          </button>`).join(""),o.addEventListener("click",v=>{const f=v.target.closest("[data-thumb-src]");!f||!i||(i.src=f.dataset.thumbSrc,o.querySelectorAll(".thumb").forEach(L=>L.setAttribute("aria-pressed","false")),f.setAttribute("aria-pressed","true"))}))}const u=n.originalPrice&&Number(n.originalPrice)>Number(n.price),h=u?Math.round((n.originalPrice-n.price)/n.originalPrice*100):0,b=n.category!=="service"&&Number(n.stock||0)<=0,g=document.querySelector("#product-gallery .space-y-4");if(g){const $=Object.entries(n.specifications||{});g.innerHTML=`
      <div>
        <div class="flex flex-wrap items-center gap-2 mb-2">
          ${po(n)}
          <span class="c-badge ${b?"badge-out-of-stock":"c-badge--stock"}">${b?"Out of Stock":`In Stock (${Number(n.stock||0)})`}</span>
          ${n.warrantyMonths?`<span class="c-badge c-badge--warranty">${c(n.warrantyMonths)} Mo Warranty</span>`:""}
        </div>
        <h1 class="heading-3 mb-2">${c(n.name)}</h1>
        <p class="text-sm text-gray-500">Brand: ${c(n.brand||"Laptop Shop")}${n.model?` | Model: ${c(n.model)}`:""}</p>
        <div class="flex flex-wrap items-center gap-3 mt-2">
          <p class="text-xl font-bold text-primary m-0">${q(n.price)}</p>
          ${u?`<span class="c-product-card__original-price">${q(n.originalPrice)}</span>`:""}
          ${h>0?`<span class="c-product-card__discount">${h}% OFF</span>`:""}
        </div>
        ${n.description?`<p class="text-sm text-gray-600 mt-2">${c(n.description)}</p>`:""}
      </div>
      ${$.map(([v,f])=>`
        <div>
          <p class="text-xs text-gray-500 mb-1">${c(lo(v))}</p>
          <p class="font-medium">${c(Array.isArray(f)?f.join(", "):f)}</p>
        </div>`).join("")}
    `}const y=n.conditionGrade||n.condition||"Tested",_={excellent:"Like new, minimal signs of use",good:"Light cosmetic wear, 100% functional",fair:"Visible cosmetic wear, 100% functional",new:"Brand new sealed or unused item"},C=document.getElementById("detail-condition-heading"),w=document.getElementById("detail-condition-desc"),p=document.getElementById("warranty-badge"),x=document.getElementById("detail-trust-badges");if(C&&(C.textContent=`Condition: ${y}`),w&&(w.textContent=_[y.toLowerCase()]||"Tested & verified by technicians"),p&&(p.textContent=n.warrantyMonths?`${n.warrantyMonths} months warranty`:"Standard shop support"),x){const $=y.toLowerCase()==="fair"?"badge-fair":y.toLowerCase()==="good"?"badge-good":"badge-excellent";x.innerHTML=`
      <span class="badge ${$}">${c(y)}</span>
      <span class="badge badge-success">Verified</span>
      <span class="badge badge-info">Local</span>`}const I=document.querySelector("[data-add-to-cart]");if(I){I.dataset.addToCart=n.slug,b&&(I.disabled=!0,I.setAttribute("aria-disabled","true"),I.textContent="Out of Stock");const $=I.parentElement;if($&&!$.querySelector("[data-wishlist-toggle]")){const v=document.createElement("button");v.type="button";const f=T.has(n.slug);v.className=`btn btn-outline w-full mt-3 ${f?"is-wishlisted":""}`,v.dataset.wishlistToggle=n.slug,v.setAttribute("aria-pressed",String(f)),v.textContent=f?"♥ Saved in Wishlist":"♡ Save to Wishlist",$.appendChild(v)}}const S=document.querySelector("[data-buy-now]");S&&(b?(S.disabled=!0,S.setAttribute("aria-disabled","true")):S.addEventListener("click",async()=>{await N.add(n.slug,1)&&(window.location.href="/checkout.html")}));const j=document.querySelector("[data-whatsapp-enquire]");j&&(j.dataset.whatsappEnquire=JSON.stringify({name:n.name,slug:n.slug,price:String(n.price||0),warrantyMonths:String(n.warrantyMonths||"N/A")}))}async function Di(){await Promise.all([Pi(),Mi(),Ai(),Li(),Bi(),Ni()])}window.formatCurrency=fi;window.whatsapp=Z;window.cart=N;window.wishlist=T;window.filters=D;window.delivery=oo;async function K(){try{await ki(),await Di(),await N.init(),ji()}catch(e){console.error("Failed to initialize app:",e)}}function ji(){document.addEventListener("click",e=>{const t=e.target.closest("[data-whatsapp-enquire]");if(t){e.preventDefault();const a=JSON.parse(t.dataset.whatsappEnquire||"{}");Z.enquire(a)}}),document.addEventListener("click",e=>{const t=e.target.closest("[data-add-to-cart]");if(t){e.preventDefault();const a=t.dataset.addToCart;N.add(a,1)}}),document.addEventListener("click",e=>{const t=e.target.closest("[data-wishlist-toggle]");if(t){e.preventDefault();const a=t.dataset.wishlistToggle,s=T.toggle(a);t.setAttribute("aria-pressed",String(s)),t.classList.toggle("is-wishlisted",s),t.textContent=s?"♥ Saved":"♡ Save",M(s?"Added to wishlist.":"Removed from wishlist.","info")}}),document.addEventListener("submit",e=>{if(e.target.matches("[data-filter-form]")){e.preventDefault();const t=new FormData(e.target),a=Object.fromEntries(t.entries()),s=D.stringifyParams(a);window.location.search=s}}),document.addEventListener("click",e=>{e.target.closest("[data-cart-toggle]")&&(e.preventDefault(),window.dispatchEvent(new CustomEvent("cart:toggle")))})}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",K):K();export{N as a,wo as b,l as c,oo as d,c as e,A as f,_o as g,T as h,Ei as i,U as j,$o as r,M as s,yi as v,Z as w};
