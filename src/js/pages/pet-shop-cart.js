/* PETZY Pet Shop Shopping Cart Page (/pet-shop/cart) */
import {
  getCartItems,
  updateCartQuantity,
  removeFromCart,
  syncCartFromBackend
} from '../services/shop-state.js';
import { renderShopSubnav, setupShopSubnavEvents } from '../pet-shop/components/shop-subnav.js';
import { formatINR } from '../pet-shop/components/shop-cards.js';
import { showToast } from '../components/toast.js';

export function renderCartPage() {
  return `
    <div class="pet-shop-page">
      ${renderShopSubnav('/pet-shop')}
      <section class="section">
        <div class="container">
          <div class="shop-section-header" style="margin-bottom: 2rem;">
            <div class="section-badge sage">
              <i class="fa-solid fa-bag-shopping"></i>
              <span>Pet Shop Bag</span>
            </div>
            <h1>Shopping Cart</h1>
            <p>Review your selected pet essentials and adjust quantities before checkout.</p>
          </div>

          <div id="cart-page-content"></div>
        </div>
      </section>
    </div>
  `;
}

export async function setupCartPageEvents() {
  setupShopSubnavEvents();

  const container = document.getElementById('cart-page-content');
  if (!container) return;

  await syncCartFromBackend();

  const renderCartContent = () => {
    const items = getCartItems();
    if (items.length === 0) {
      container.innerHTML = `
        <div class="cat-empty-state">
          <i class="fa-solid fa-bag-shopping"></i>
          <h3>Your shopping cart is empty</h3>
          <p>Browse our Pet Shop to add food, toys, grooming care, and accessories.</p>
          <a href="#/pet-shop" class="shop-hero-cta" style="text-decoration: none;">
            <span>Continue Shopping</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        </div>
      `;
      return;
    }

    const totalItems = items.reduce((s, it) => s + it.quantity, 0);
    const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
    const mrpTotal = items.reduce(
      (s, it) => s + ((it.mrp && it.mrp > it.price ? it.mrp : it.price) * it.quantity),
      0
    );
    const totalSavings = Math.max(0, mrpTotal - subtotal);

    container.innerHTML = `
      <div class="shop-cart-layout">
        <div class="shop-cart-items">
          ${items
            .map(
              (item) => `
            <article class="shop-cart-item" data-cart-id="${item.productId}" data-cart-variant="${item.variantLabel}">
              <a href="#/pet-shop/product/${encodeURIComponent(item.productId)}" class="shop-cart-thumb">
                <img src="${item.image}" alt="${item.name}">
              </a>

              <div class="shop-cart-item-info">
                <span class="shop-product-brand">${item.brand}</span>
                <a href="#/pet-shop/product/${encodeURIComponent(item.productId)}" class="shop-cart-item-title">${item.name}</a>
                <span class="shop-product-weight">${item.variantLabel}</span>
                <div class="shop-product-price-row" style="margin-top: 0.4rem; margin-bottom: 0;">
                  <span class="shop-price-current">${formatINR(item.price)}</span>
                  ${
                    item.mrp && item.mrp > item.price
                      ? `<span class="shop-price-original">${formatINR(item.mrp)}</span>`
                      : ''
                  }
                </div>
              </div>

              <div class="shop-cart-item-actions">
                <div class="pdp-qty-control">
                  <button type="button" class="cart-qty-dec" aria-label="Decrease quantity">-</button>
                  <input type="number" class="cart-qty-val" value="${item.quantity}" min="1" max="50" readonly aria-label="Quantity">
                  <button type="button" class="cart-qty-inc" aria-label="Increase quantity">+</button>
                </div>
                <strong class="shop-cart-line-total">${formatINR(item.price * item.quantity)}</strong>
                <button type="button" class="shop-cart-remove-btn" aria-label="Remove item">
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </article>
          `
            )
            .join('')}
        </div>

        <aside class="shop-cart-summary">
          <h3>Order Summary</h3>
          <div class="shop-cart-summary-row">
            <span>Items (${totalItems})</span>
            <strong>${formatINR(mrpTotal)}</strong>
          </div>
          ${
            totalSavings > 0
              ? `
            <div class="shop-cart-summary-row savings">
              <span>Product Savings</span>
              <strong>-${formatINR(totalSavings)}</strong>
            </div>
          `
              : ''
          }
          <div class="shop-cart-summary-row">
            <span>Delivery</span>
            <strong>${subtotal >= 999 ? 'FREE' : formatINR(49)}</strong>
          </div>
          <div class="shop-cart-summary-total">
            <span>Total</span>
            <strong>${formatINR(subtotal + (subtotal >= 999 ? 0 : 49))}</strong>
          </div>
          <a href="#/pet-shop/checkout" class="shop-add-cart-btn" style="text-decoration: none; margin-top: 1rem; padding: 0.78rem 1rem; font-size: 0.92rem;">
            <i class="fa-solid fa-lock"></i>
            <span>Proceed to Checkout</span>
          </a>
          <a href="#/pet-shop" class="pet-back-link" style="display: flex; justify-content: center; margin-top: 0.85rem;">
            <span>Continue Shopping</span>
          </a>
        </aside>
      </div>
    `;

    container.querySelectorAll('.shop-cart-item').forEach((row) => {
      const productId = row.getAttribute('data-cart-id');
      const variantLabel = row.getAttribute('data-cart-variant');
      const qtyInput = row.querySelector('.cart-qty-val');
      const currentQty = Number(qtyInput?.value || 1);

      row.querySelector('.cart-qty-dec')?.addEventListener('click', () => {
        updateCartQuantity(productId, variantLabel, currentQty - 1);
      });
      row.querySelector('.cart-qty-inc')?.addEventListener('click', () => {
        updateCartQuantity(productId, variantLabel, currentQty + 1);
      });
      row.querySelector('.shop-cart-remove-btn')?.addEventListener('click', () => {
        removeFromCart(productId, variantLabel);
        showToast('Item removed from cart.', 'sage', 'fa-solid fa-trash-can');
      });
    });
  };

  renderCartContent();

  const onShopChange = () => {
    if (document.getElementById('cart-page-content')) {
      renderCartContent();
    } else {
      window.removeEventListener('petzy-shop-state-change', onShopChange);
    }
  };
  window.addEventListener('petzy-shop-state-change', onShopChange);
}
