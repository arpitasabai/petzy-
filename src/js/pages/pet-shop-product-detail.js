/* PETZY Individual Product Details Page (/pet-shop/product/:productId) */
import { fetchProductById } from '../services/product-api.js';
import { getWishlistIds, toggleWishlistItem, addToCart } from '../services/shop-state.js';
import { renderShopSubnav, setupShopSubnavEvents } from '../pet-shop/components/shop-subnav.js';
import {
  renderProductCard,
  setupProductCardActions,
  formatINR
} from '../pet-shop/components/shop-cards.js';
import { showToast } from '../components/toast.js';

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' fill='none'%3E%3Crect width='400' height='400' fill='%23FFF9F2'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23234D3C' font-family='sans-serif' font-size='16' font-weight='700'%3EProduct Image Pending%3C/text%3E%3C/svg%3E";

function renderProductNotFound(productId) {
  return `
    <div class="pet-shop-page">
      ${renderShopSubnav('/pet-shop')}
      <section class="section">
        <div class="container">
          <div class="pdp-not-found">
            <i class="fa-solid fa-box-open"></i>
            <h1>Product Not Found</h1>
            <p>We couldn't find a product matching ID <code>${productId || 'unknown'}</code> in our Pet Shop catalogue.</p>
            <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
              <a href="#/pet-shop" class="shop-hero-cta" style="text-decoration: none;">
                <span>Back to Pet Shop</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
              <a href="#/pet-shop/shop-by-pet" class="pet-selector-pill">Browse All Pets</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderProductDetailContent(product, relatedProducts) {
  const gallery =
    Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.image];
  const variants =
    Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants
      : [{ label: product.weight || 'Standard', price: product.price, mrp: product.mrp || null }];

  const hasDiscount =
    typeof product.mrp === 'number' && product.mrp > product.price && product.discountPercent;
  const isWishlisted = getWishlistIds().includes(product.id);
  const petTags = Array.isArray(product.petTypes)
    ? product.petTypes
    : (product.petType || 'Pets').split('&').map((s) => s.trim());
  const specs = product.specifications || {
    Brand: product.brand,
    Category: product.category,
    Subcategory: product.subcategory || 'General',
    'Weight / Size': product.weight || 'Standard',
    'Suitable For': product.petType || 'Pets'
  };
  const benefits = Array.isArray(product.benefits) ? product.benefits : [];
  const ratingVal = typeof product.rating === 'number' ? product.rating.toFixed(1) : '4.8';
  const reviewsCount = product.reviews || 45;
  const inStock = product.inStock !== false && (product.stockQuantity === undefined || product.stockQuantity > 0);
  const categorySlug = (product.category || 'food-treats')
    .toLowerCase()
    .replace(/&/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-');

  return `
    <div class="pet-shop-page">
      ${renderShopSubnav('/pet-shop')}

      <section class="pdp-section">
        <div class="container">
          <!-- Breadcrumb & Back Navigation -->
          <div class="pdp-breadcrumb-row">
            <button type="button" class="pet-back-link pdp-back-btn" id="pdp-back-btn">
              <i class="fa-solid fa-arrow-left"></i>
              <span>Back</span>
            </button>
            <nav class="pdp-breadcrumbs" aria-label="Breadcrumb">
              <a href="#/pet-shop">Pet Shop</a>
              <span>/</span>
              <a href="#/pet-shop/shop-by-category/${categorySlug}">${product.category}</a>
              <span>/</span>
              <span class="pdp-breadcrumb-current">${product.name}</span>
            </nav>
          </div>

          <!-- Main 2-Column Product Layout -->
          <div class="pdp-main-grid">
            <!-- Left: Gallery -->
            <div class="pdp-gallery-col">
              <div class="pdp-main-image-box">
                <img
                  id="pdp-main-image"
                  src="${gallery[0]}"
                  alt="${product.brand} ${product.name}"
                  onerror="this.src='${FALLBACK_IMAGE}'"
                >
                ${
                  hasDiscount
                    ? `<span class="shop-product-badge discount">${product.discountPercent}% OFF</span>`
                    : product.isNew
                      ? `<span class="shop-product-badge new">NEW</span>`
                      : ''
                }
              </div>

              <div class="pdp-thumbnails" id="pdp-thumbnails">
                ${gallery
                  .map(
                    (imgUrl, idx) => `
                  <button
                    type="button"
                    class="pdp-thumb-btn ${idx === 0 ? 'active' : ''}"
                    data-thumb-src="${imgUrl}"
                    aria-label="View product image ${idx + 1}"
                  >
                    <img src="${imgUrl}" alt="${product.name} thumbnail ${idx + 1}" onerror="this.src='${FALLBACK_IMAGE}'">
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>

            <!-- Right: Info & Actions -->
            <div class="pdp-info-col">
              <div class="pdp-brand-row">
                <span class="pdp-brand-pill">${product.brand}</span>
                <span class="pdp-availability ${inStock ? 'in-stock' : 'out-stock'}">
                  <i class="fa-solid ${inStock ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
                  ${product.availabilityStatus || (inStock ? 'In Stock' : 'Out of Stock')}
                  ${typeof product.stockQuantity === 'number' ? ` (${product.stockQuantity} available)` : ''}
                </span>
              </div>

              <h1 class="pdp-title">${product.name}</h1>

              <div class="pdp-rating-row">
                <div class="pdp-stars" aria-label="Rated ${ratingVal} out of 5">
                  <i class="fa-solid fa-star"></i>
                  <span>${ratingVal}</span>
                </div>
                <span class="pdp-reviews-count">${reviewsCount} verified reviews</span>
                <span class="pdp-subcat-tag">${product.subcategory || product.category}</span>
              </div>

              <div class="pdp-price-box">
                <span class="pdp-price-current" id="pdp-price-current">${formatINR(product.price)}</span>
                ${
                  hasDiscount
                    ? `<span class="pdp-price-mrp" id="pdp-price-mrp">${formatINR(product.mrp)}</span>`
                    : `<span class="pdp-price-mrp" id="pdp-price-mrp" style="display:none;"></span>`
                }
                ${
                  hasDiscount
                    ? `<span class="pdp-save-pill">Save ${formatINR(product.mrp - product.price)}</span>`
                    : ''
                }
              </div>

              <p class="pdp-description">${product.description || ''}</p>

              <!-- Weight / Size Variants -->
              <div class="pdp-option-group">
                <label class="pdp-option-label">Weight / Size:</label>
                <div class="pdp-variant-pills" id="pdp-variant-pills">
                  ${variants
                    .map(
                      (v, idx) => `
                    <button
                      type="button"
                      class="pdp-variant-pill ${idx === 0 ? 'active' : ''}"
                      data-variant-price="${v.price}"
                      data-variant-mrp="${v.mrp || ''}"
                    >
                      ${v.label}
                    </button>
                  `
                    )
                    .join('')}
                </div>
              </div>

              <!-- Quantity & Actions -->
              <div class="pdp-actions-row">
                <div class="pdp-qty-control" aria-label="Quantity selector">
                  <button type="button" id="pdp-qty-dec" aria-label="Decrease quantity">-</button>
                  <input type="number" id="pdp-qty-input" value="1" min="1" max="${product.stockQuantity || 20}" aria-label="Quantity">
                  <button type="button" id="pdp-qty-inc" aria-label="Increase quantity">+</button>
                </div>

                <button type="button" class="pdp-add-cart-btn" id="pdp-add-cart-btn" ${!inStock ? 'disabled' : ''}>
                  <i class="fa-solid fa-cart-plus"></i>
                  <span>Add to Cart</span>
                </button>

                <button
                  type="button"
                  class="pdp-wishlist-btn ${isWishlisted ? 'active' : ''}"
                  id="pdp-wishlist-btn"
                  aria-label="Toggle wishlist"
                  aria-pressed="${isWishlisted ? 'true' : 'false'}"
                >
                  <i class="${isWishlisted ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                </button>
              </div>

              <!-- Suitable Pet Types -->
              <div class="pdp-pet-types">
                <span class="pdp-option-label">Suitable For:</span>
                <div class="pdp-pet-tags">
                  ${petTags.map((pt) => `<span class="pdp-pet-tag"><i class="fa-solid fa-paw"></i> ${pt}</span>`).join('')}
                </div>
              </div>

              <!-- Benefits & Features -->
              ${
                benefits.length > 0
                  ? `
                <div class="pdp-benefits-box">
                  <h3>Key Benefits &amp; Features</h3>
                  <ul>
                    ${benefits.map((b) => `<li><i class="fa-solid fa-check"></i><span>${b}</span></li>`).join('')}
                  </ul>
                </div>
              `
                  : ''
              }

              <!-- Specifications -->
              <div class="pdp-specs-box">
                <h3>Product Specifications</h3>
                <dl class="pdp-specs-grid">
                  ${Object.entries(specs)
                    .map(([k, v]) => `<div class="pdp-spec-item"><dt>${k}</dt><dd>${v}</dd></div>`)
                    .join('')}
                </dl>
              </div>
            </div>
          </div>

          <!-- Related Products -->
          ${
            Array.isArray(relatedProducts) && relatedProducts.length > 0
              ? `
            <div class="pdp-related-section">
              <div class="pdp-related-header">
                <h2>Related Pet Essentials</h2>
                <a href="#/pet-shop/shop-by-category/${categorySlug}" class="pet-back-link">View All in ${product.category} &rarr;</a>
              </div>
              <div class="shop-products-grid shop-compact-grid">
                ${relatedProducts.map((rp) => renderProductCard(rp)).join('')}
              </div>
            </div>
          `
              : ''
          }
        </div>
      </section>
    </div>
  `;
}

export function renderPetShopProductDetailLoading() {
  return `
    <div class="pet-shop-page">
      ${renderShopSubnav('/pet-shop')}
      <section class="pdp-section">
        <div class="container">
          <div class="pdp-loading-box">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <p>Loading product details...</p>
          </div>
        </div>
      </section>
    </div>
  `;
}

export async function mountPetShopProductDetail(productId, appRoot) {
  appRoot.innerHTML = renderPetShopProductDetailLoading();
  setupShopSubnavEvents();

  try {
    const result = await fetchProductById(productId);
    if (!result || !result.product) {
      appRoot.innerHTML = renderProductNotFound(productId);
      setupShopSubnavEvents();
      document.title = 'Product Not Found — PETZY Pet Shop';
      return;
    }

    const { product, relatedProducts } = result;
    appRoot.innerHTML = renderProductDetailContent(product, relatedProducts || []);
    document.title = `${product.brand} ${product.name} — PETZY Pet Shop`;
    setupShopSubnavEvents();
    setupProductCardActions();

    // Back button
    const backBtn = document.getElementById('pdp-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (window.history.length > 1) {
          window.history.back();
        } else {
          window.location.hash = '#/pet-shop';
        }
      });
    }

    // Thumbnail switching
    const mainImg = document.getElementById('pdp-main-image');
    const thumbBtns = Array.from(document.querySelectorAll('.pdp-thumb-btn'));
    thumbBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const src = btn.getAttribute('data-thumb-src');
        if (mainImg && src) mainImg.src = src;
        thumbBtns.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    // Variant switching
    const priceEl = document.getElementById('pdp-price-current');
    const mrpEl = document.getElementById('pdp-price-mrp');
    const variantBtns = Array.from(document.querySelectorAll('.pdp-variant-pill'));
    variantBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        variantBtns.forEach((b) => b.classList.toggle('active', b === btn));
        const nextPrice = Number(btn.getAttribute('data-variant-price'));
        const nextMrp = Number(btn.getAttribute('data-variant-mrp'));
        if (priceEl && !Number.isNaN(nextPrice)) {
          priceEl.textContent = formatINR(nextPrice);
        }
        if (mrpEl) {
          if (nextMrp && nextMrp > nextPrice) {
            mrpEl.style.display = 'inline';
            mrpEl.textContent = formatINR(nextMrp);
          } else {
            mrpEl.style.display = 'none';
          }
        }
      });
    });

    // Quantity selector
    const qtyInput = document.getElementById('pdp-qty-input');
    const decBtn = document.getElementById('pdp-qty-dec');
    const incBtn = document.getElementById('pdp-qty-inc');
    if (qtyInput && decBtn && incBtn) {
      decBtn.addEventListener('click', () => {
        const val = Math.max(1, Number(qtyInput.value || 1) - 1);
        qtyInput.value = String(val);
      });
      incBtn.addEventListener('click', () => {
        const max = Number(qtyInput.getAttribute('max') || 20);
        const val = Math.min(max, Number(qtyInput.value || 1) + 1);
        qtyInput.value = String(val);
      });
    }

    // Add to Cart & Wishlist
    const addCartBtn = document.getElementById('pdp-add-cart-btn');
    if (addCartBtn) {
      addCartBtn.addEventListener('click', async () => {
        const qty = Number(qtyInput?.value || 1);
        const activeVariant = document.querySelector('.pdp-variant-pill.active');
        const variantLabel = activeVariant?.textContent?.trim() || product.weight;
        const result = await addToCart(product, {
          quantity: qty,
          variantLabel
        });
        if (result !== null) {
          showToast('Product added to your cart!', 'teal', 'fa-solid fa-cart-plus');
        }
      });
    }

    const wishlistBtn = document.getElementById('pdp-wishlist-btn');
    if (wishlistBtn) {
      wishlistBtn.addEventListener('click', async () => {
        const result = await toggleWishlistItem(product.id);
        if (!result) return;
        const { added } = result;
        wishlistBtn.classList.toggle('active', added);
        wishlistBtn.setAttribute('aria-pressed', added ? 'true' : 'false');
        const icon = wishlistBtn.querySelector('i');
        if (icon) icon.className = `${added ? 'fa-solid' : 'fa-regular'} fa-heart`;
        showToast(
          added ? 'Saved to your wishlist.' : 'Removed from wishlist.',
          added ? 'coral' : 'sage',
          'fa-solid fa-heart'
        );
      });
    }
  } catch (err) {
    appRoot.innerHTML = renderProductNotFound(productId);
    setupShopSubnavEvents();
  }
}
