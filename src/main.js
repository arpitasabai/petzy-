/* PETZY Main Application Initializer */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { renderHeader } from './js/components/header.js';
import { renderFooter } from './js/components/footer.js';
import { initRouter } from './js/router.js';
import { syncCartFromBackend, syncWishlistFromBackend } from './js/services/shop-state.js';
import { hydrateAuthFromBackend, getCsrfToken } from './js/services/auth.js';
import { hydrateClinicFromBackend } from './js/services/storage.js';

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(resolve, ms))
  ]);
}

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Only block initial route if a session cookie indicator (petzy_csrf) exists,
  //    so public pages (#/, #/login, #/register) render immediately with zero blank screen.
  const hasSessionHint = Boolean(getCsrfToken());
  if (hasSessionHint) {
    await withTimeout(hydrateAuthFromBackend(), 3000);
  }

  // 2. Render Global Layout & Initial Route immediately
  renderHeader();
  renderFooter();
  initRouter();

  // 3. Hydrate clinic data, cart, and wishlist in the background
  hydrateClinicFromBackend();
  if (hasSessionHint) {
    syncCartFromBackend();
    syncWishlistFromBackend();
  }

  // 3. Setup Global Anchor Smooth Scroll Handler
  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (href && href.startsWith('#featured-products')) {
      const target = document.getElementById('featured-products');
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  });

  // console.log('🐾 PETZY Web Application Initialized — Milestone 1');
});
