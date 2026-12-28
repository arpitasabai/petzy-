/* PETZY Pet Shop Wishlist Page (/pet-shop/wishlist) */
import { fetchProducts, getCachedProducts } from '../services/product-api.js';
import {
  getWishlistIds,
  syncWishlistFromBackend,
  moveWishlistItemToCart
} from '../services/shop-state.js';
import { renderShopSubnav, setupShopSubnavEvents } from '../pet-shop/components/shop-subnav.js';
import { renderProductCard, setupProductCardActions } from '../pet-shop/components/shop-cards.js';
import { showToast } from '../components/toast.js';

export function renderWishlistPage() {
  return `
    <div class="pet-shop-page">
      ${renderShopSubnav('/pet-shop')}
      <section class="section">
        <div class="container">
          <div class="shop-section-header" style="margin-bottom: 2rem;">
            <div class="section-badge coral">
              <i class="fa-solid fa-heart"></i>
              <span>Saved Items</span>
            </div>
            <h1>My Wishlist</h1>
            <p>Your saved PETZY Pet Shop favourites, synchronized with your account.</p>
          </div>

          <div id="wishlist-page-content">
            <div class="pdp-loading-box">
              <i class="fa-solid fa-spinner fa-spin"></i>
              <p>Loading your wishlist...</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

export async function setupWishlistPageEvents() {
  setupShopSubnavEvents();
  setupProductCardActions();

  const container = document.getElementById('wishlist-page-content');
  if (!container) return;

  let allProducts = getCachedProducts();
  try {
    [allProducts] = await Promise.all([fetchProducts(), syncWishlistFromBackend()]);
  } catch (_) {}

  const renderGrid = () => {
    const ids = new Set(getWishlistIds());
    const saved = allProducts.filter((p) => ids.has(p.id));
    if (saved.length === 0) {
      container.innerHTML = `
        <div class="cat-empty-state">
          <i class="fa-regular fa-heart"></i>
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart icon on any product in the Pet Shop to save it here.</p>
          <a href="#/pet-shop" class="shop-hero-cta" style="text-decoration: none;">
            <span>Explore Pet Shop</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="shop-products-grid shop-compact-grid">
        ${saved
          .map(
            (p) => `
          <div class="wishlist-card-wrap">
            ${renderProductCard(p)}
            <button type="button" class="wishlist-move-btn" data-move-to-cart="${p.id}">
              <i class="fa-solid fa-bag-shopping"></i> Move to Cart
            </button>
          </div>
        `
          )
          .join('')}
      </div>
    `;

    container.querySelectorAll('[data-move-to-cart]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-move-to-cart');
        try {
          await moveWishlistItemToCart(id);
          showToast('Moved to your shopping cart!', 'teal', 'fa-solid fa-cart-plus');
          renderGrid();
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });
    });
  };

  renderGrid();

  const onShopChange = () => {
    if (document.getElementById('wishlist-page-content')) {
      renderGrid();
    } else {
      window.removeEventListener('petzy-shop-state-change', onShopChange);
    }
  };
  window.addEventListener('petzy-shop-state-change', onShopChange);
}
