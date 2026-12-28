/* PETZY Pet Shop Reusable Card Components (Milestone 4) */
import { getWishlistIds, toggleWishlistItem, addToCart } from '../../services/shop-state.js';
import { getCachedProducts } from '../../services/product-api.js';
import { showToast } from '../../components/toast.js';

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 300' fill='none'%3E%3Crect width='300' height='300' fill='%23FFF9F2'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23234D3C' font-family='sans-serif' font-size='15' font-weight='700'%3EProduct Image Pending%3C/text%3E%3C/svg%3E";

export function formatINR(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return 'Price pending';
  return `₹${amount.toLocaleString('en-IN')}`;
}

/**
 * Renders a clickable "Shop by Pet" category card.
 */
export function renderPetCategoryCard(pet) {
  return `
    <a href="#/pet-shop" class="shop-pet-card" data-pet-category="${pet.id}" data-scroll-target="pet-shop-best-sellers">
      <div class="shop-pet-card-media">
        <img src="${pet.image}" alt="${pet.name} essentials at PETZY Pet Shop" loading="lazy" onerror="this.src='${FALLBACK_IMAGE}'">
        <span class="shop-pet-count-pill">${pet.itemCount}</span>
      </div>
      <div class="shop-pet-card-body">
        <h3>${pet.name}</h3>
        <p>${pet.tagline}</p>
        <span class="shop-card-link">Explore <i class="fa-solid fa-arrow-right"></i></span>
      </div>
    </a>
  `;
}

/**
 * Renders a "Shop by Category" product category card.
 */
export function renderProductCategoryCard(category) {
  return `
    <a href="#/pet-shop/shop-by-category/${category.id}" class="shop-category-card" data-product-category="${category.id}">
      <div class="shop-category-media">
        <img src="${category.image}" alt="${category.name}" loading="lazy" onerror="this.src='${FALLBACK_IMAGE}'">
        <div class="shop-category-icon-badge">
          <i class="${category.icon}"></i>
        </div>
      </div>
      <div class="shop-category-body">
        <h3>${category.name}</h3>
        <p>${category.description}</p>
      </div>
    </a>
  `;
}

/**
 * Renders a compact e-commerce product card. Clicking anywhere on the card
 * (except Wishlist or Add to Cart buttons) opens /pet-shop/product/:productId.
 */
export function renderProductCard(product, { showNewBadge = false } = {}) {
  const mrpValue = typeof product.mrp === 'number' ? product.mrp : product.originalPrice;
  const hasDiscount =
    typeof mrpValue === 'number' &&
    typeof product.price === 'number' &&
    mrpValue > product.price &&
    product.discountPercent;

  const isWishlisted = getWishlistIds().includes(product.id);
  const badgeHtml =
    showNewBadge && product.isNew && !hasDiscount
      ? `<span class="shop-product-badge new">NEW</span>`
      : hasDiscount
        ? `<span class="shop-product-badge discount">${product.discountPercent}% OFF</span>`
        : product.isNew
          ? `<span class="shop-product-badge new">NEW</span>`
          : '';

  return `
    <article
      class="shop-product-card"
      data-product-id="${product.id}"
      data-product-href="#/pet-shop/product/${encodeURIComponent(product.id)}"
      tabindex="0"
      role="link"
      aria-label="${product.brand ? `${product.brand} ` : ''}${product.name}"
    >
      <div class="shop-product-media">
        <img
          src="${product.image}"
          alt="${product.brand ? `${product.brand} ` : ''}${product.name}"
          loading="lazy"
          onerror="this.src='${FALLBACK_IMAGE}'"
        >
        ${badgeHtml}
        <button
          type="button"
          class="shop-wishlist-btn ${isWishlisted ? 'active' : ''}"
          data-wishlist-id="${product.id}"
          aria-label="${isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}"
          aria-pressed="${isWishlisted ? 'true' : 'false'}"
        >
          <i class="${isWishlisted ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
        </button>
      </div>

      <div class="shop-product-body">
        <div class="shop-product-meta-row">
          <span class="shop-product-brand">${product.brand || 'PETZY'}</span>
          <span class="shop-product-weight">${product.weight || 'Standard'}</span>
        </div>

        <h3 class="shop-product-title" title="${product.name}">${product.name}</h3>

        <div class="shop-product-price-row">
          <span class="shop-price-current">${formatINR(product.price)}</span>
          ${
            hasDiscount
              ? `<span class="shop-price-original">${formatINR(mrpValue)}</span>`
              : ''
          }
        </div>

        <button
          type="button"
          class="shop-add-cart-btn"
          data-add-cart-id="${product.id}"
          data-product-name="${product.brand ? `${product.brand} ` : ''}${product.name}"
        >
          <i class="fa-solid fa-cart-plus" aria-hidden="true"></i>
          <span>Add to Cart</span>
        </button>
      </div>
    </article>
  `;
}

let cardActionsBound = false;

/**
 * Sets up delegated click & keyboard handlers for product navigation, Add to Cart, and Wishlist.
 */
export function setupProductCardActions() {
  if (cardActionsBound) return;
  cardActionsBound = true;

  document.addEventListener('click', async (e) => {
    const wishlistBtn = e.target.closest('[data-wishlist-id]');
    if (wishlistBtn) {
      e.preventDefault();
      e.stopPropagation();
      const productId = wishlistBtn.getAttribute('data-wishlist-id');
      if (!productId) return;
      const result = await toggleWishlistItem(productId);
      if (!result) return;
      const { added } = result;
      wishlistBtn.classList.toggle('active', added);
      wishlistBtn.setAttribute('aria-pressed', added ? 'true' : 'false');
      wishlistBtn.setAttribute('aria-label', added ? 'Remove from wishlist' : 'Add to wishlist');
      const icon = wishlistBtn.querySelector('i');
      if (icon) {
        icon.className = `${added ? 'fa-solid' : 'fa-regular'} fa-heart`;
      }
      showToast(
        added ? 'Saved to your wishlist.' : 'Removed from wishlist.',
        added ? 'coral' : 'sage',
        'fa-solid fa-heart'
      );
      return;
    }

    const cartBtn = e.target.closest('[data-add-cart-id]');
    if (cartBtn) {
      e.preventDefault();
      e.stopPropagation();
      const productId = cartBtn.getAttribute('data-add-cart-id');
      const name = cartBtn.getAttribute('data-product-name') || 'Product';
      const cardEl = cartBtn.closest('.shop-product-card');
      const cached = getCachedProducts();
      const matched = cached.find((p) => p.id === productId) || {
        id: productId,
        name,
        brand: cardEl?.querySelector('.shop-product-brand')?.textContent?.trim() || 'PETZY',
        weight: cardEl?.querySelector('.shop-product-weight')?.textContent?.trim() || 'Standard',
        image: cardEl?.querySelector('.shop-product-media img')?.getAttribute('src') || '',
        price: Number((cardEl?.querySelector('.shop-price-current')?.textContent || '0').replace(/[^\d.]/g, '')) || 0
      };
      const updated = await addToCart(matched, { quantity: 1 });
      if (updated !== null) {
        showToast('Product added to your cart!', 'teal', 'fa-solid fa-cart-plus');
      }
      return;
    }

    const card = e.target.closest('.shop-product-card[data-product-href]');
    if (card) {
      const href = card.getAttribute('data-product-href');
      if (href) {
        window.location.hash = href;
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('.shop-product-card[data-product-href]');
    if (!card || e.target !== card) return;
    e.preventDefault();
    const href = card.getAttribute('data-product-href');
    if (href) {
      window.location.hash = href;
    }
  });
}
