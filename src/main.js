/* PETZY Main Application Initializer */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { renderHeader } from './js/components/header.js';
import { renderFooter } from './js/components/footer.js';
import { initRouter } from './js/router.js';
import { syncCartFromBackend, syncWishlistFromBackend } from './js/services/shop-state.js';
import { hydrateAuthFromBackend } from './js/services/auth.js';
import { hydrateClinicFromBackend } from './js/services/storage.js';

document.addEventListener('DOMContentLoaded', async () => {
  // 1. Hydrate Auth & Clinic Data from MongoDB before rendering views
  await Promise.all([hydrateAuthFromBackend(), hydrateClinicFromBackend()]);

  // 2. Render Global Layout Components
  renderHeader();
  renderFooter();

  // 3. Initialize Client Router & Sync Authenticated Cart & Wishlist
  initRouter();
  syncCartFromBackend();
  syncWishlistFromBackend();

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
