/* PETZY Pet Shop Orders & Order Tracking Page (/pet-shop/orders & /pet-shop/orders/:orderId) */
import {
  fetchOrders,
  fetchOrderById,
  cancelOrder,
  reorderOrder
} from '../services/shop-state.js';
import { renderShopSubnav, setupShopSubnavEvents } from '../pet-shop/components/shop-subnav.js';
import { formatINR } from '../pet-shop/components/shop-cards.js';
import { showToast } from '../components/toast.js';

const TRACKING_STEPS = [
  'Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered'
];

export function renderOrdersPage(orderId = null) {
  return `
    <div class="pet-shop-page">
      ${renderShopSubnav('/pet-shop')}
      <section class="section">
        <div class="container">
          <div style="margin-bottom: 1.25rem;">
            <a href="${orderId ? '#/pet-shop/orders' : '#/pet-shop'}" class="pet-back-link">
              <i class="fa-solid fa-arrow-left"></i>
              <span>${orderId ? 'Back to My Orders' : 'Back to Pet Shop'}</span>
            </a>
          </div>

          <div id="orders-page-content" data-order-id="${orderId || ''}">
            <div class="pdp-loading-box">
              <i class="fa-solid fa-spinner fa-spin"></i>
              <p>Loading order details...</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

export async function setupOrdersPageEvents(orderId = null) {
  setupShopSubnavEvents();
  const container = document.getElementById('orders-page-content');
  if (!container) return;

  const renderTrackingStepper = (status) => {
    if (status === 'Cancelled') {
      return `
        <div class="order-cancelled-banner">
          <i class="fa-solid fa-circle-xmark"></i>
          <span>This order has been cancelled.</span>
        </div>
      `;
    }
    const activeIdx = Math.max(0, TRACKING_STEPS.indexOf(status));
    return `
      <div class="order-tracking-stepper">
        ${TRACKING_STEPS.map((step, idx) => {
          const done = idx <= activeIdx;
          return `
            <div class="order-track-step ${done ? 'done' : ''}">
              <div class="order-track-dot">${done ? '<i class="fa-solid fa-check"></i>' : idx + 1}</div>
              <span>${step}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  if (orderId) {
    try {
      const order = await fetchOrderById(orderId);
      if (!order) {
        container.innerHTML = `
          <div class="cat-empty-state">
            <i class="fa-solid fa-box-open"></i>
            <h3>Order Not Found</h3>
            <p>We couldn't locate order <code>${orderId}</code> under your account.</p>
            <a href="#/pet-shop/orders" class="shop-hero-cta" style="text-decoration:none;">View All Orders</a>
          </div>
        `;
        return;
      }

      const cancellable = ['Placed', 'Confirmed', 'Processing'].includes(order.status);
      container.innerHTML = `
        <div class="order-detail-card">
          <div class="order-detail-header">
            <div>
              <span class="pdp-brand-pill">${order.status}</span>
              <h1 style="margin-top:0.5rem;">Order ${order.id}</h1>
              <p>Placed on ${new Date(order.createdAt).toLocaleString('en-IN')}</p>
            </div>
            <div class="order-detail-actions">
              <button type="button" class="shop-hero-cta" id="order-reorder-btn">
                <i class="fa-solid fa-rotate-right"></i> Reorder
              </button>
              ${
                cancellable
                  ? `<button type="button" class="pet-selector-pill" id="order-cancel-btn" style="border-color:#EF806F;color:#E47764;">Cancel Order</button>`
                  : ''
              }
            </div>
          </div>

          ${renderTrackingStepper(order.status)}

          <div class="order-detail-meta-grid">
            <div class="order-meta-box">
              <h3>Delivery Address</h3>
              <p><strong>${order.address.fullName}</strong> (${order.address.label || 'Home'})</p>
              <p>${order.address.street}, ${order.address.city}, ${order.address.state} - ${order.address.pincode}</p>
              <p>Phone: ${order.address.phone}</p>
            </div>
            <div class="order-meta-box">
              <h3>Payment &amp; Delivery</h3>
              <p>Method: <strong>${order.paymentMethod.toUpperCase()}</strong></p>
              <p>Payment Status: <strong>${order.paymentStatus}</strong></p>
              ${order.paymentTransactionId ? `<p>Transaction ID: <code>${order.paymentTransactionId}</code></p>` : ''}
              <p>Delivery: <strong>${order.deliveryOption === 'express' ? 'Express (1–2 Days)' : 'Standard (3–5 Days)'}</strong></p>
            </div>
          </div>

          <div class="order-items-list">
            <h3>Order Items (${order.items.length})</h3>
            ${order.items
              .map(
                (it) => `
              <div class="order-item-row">
                <img src="${it.image}" alt="${it.name}">
                <div>
                  <span class="shop-product-brand">${it.brand}</span>
                  <strong>${it.name}</strong>
                  <span>${it.variantLabel} • Qty: ${it.quantity}</span>
                </div>
                <strong>${formatINR(it.lineTotal || it.price * it.quantity)}</strong>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="order-pricing-summary">
            <div class="shop-cart-summary-row"><span>Subtotal</span><strong>${formatINR(order.pricing.subtotal)}</strong></div>
            ${
              order.pricing.couponDiscount > 0
                ? `<div class="shop-cart-summary-row savings"><span>Coupon (${order.pricing.appliedCoupon})</span><strong>-${formatINR(order.pricing.couponDiscount)}</strong></div>`
                : ''
            }
            <div class="shop-cart-summary-row"><span>Delivery Fee</span><strong>${order.pricing.deliveryFee === 0 ? 'FREE' : formatINR(order.pricing.deliveryFee)}</strong></div>
            <div class="shop-cart-summary-total"><span>Total Paid / Payable</span><strong>${formatINR(order.pricing.totalAmount)}</strong></div>
          </div>
        </div>
      `;

      document.getElementById('order-cancel-btn')?.addEventListener('click', async () => {
        try {
          await cancelOrder(order.id);
          showToast(`Order ${order.id} cancelled.`, 'sage', 'fa-solid fa-circle-check');
          setupOrdersPageEvents(order.id);
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });

      document.getElementById('order-reorder-btn')?.addEventListener('click', async () => {
        try {
          await reorderOrder(order.id);
          showToast('Items added back to your cart!', 'teal', 'fa-solid fa-cart-plus');
          window.location.hash = '#/pet-shop/cart';
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });
    } catch (err) {
      container.innerHTML = '<p>Unable to load order details.</p>';
    }
    return;
  }

  // Order History List
  try {
    const orders = await fetchOrders();
    if (orders.length === 0) {
      container.innerHTML = `
        <div class="cat-empty-state">
          <i class="fa-solid fa-box"></i>
          <h3>No orders placed yet</h3>
          <p>Explore our Pet Shop and place your first order for your companion.</p>
          <a href="#/pet-shop" class="shop-hero-cta" style="text-decoration:none;">Shop Now &rarr;</a>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="shop-section-header" style="margin-bottom:2rem;">
        <div class="section-badge sage"><i class="fa-solid fa-box"></i><span>Order History</span></div>
        <h1>My Pet Shop Orders</h1>
        <p>Track deliveries, view receipts, or reorder your pet's favourites.</p>
      </div>
      <div class="orders-history-list">
        ${orders
          .map(
            (ord) => `
          <article class="order-history-card">
            <div class="order-history-top">
              <div>
                <strong>${ord.id}</strong>
                <span>Placed ${new Date(ord.createdAt).toLocaleDateString('en-IN')}</span>
              </div>
              <span class="pdp-brand-pill">${ord.status}</span>
            </div>
            <div class="order-history-mid">
              <span>${ord.items.length} item${ord.items.length === 1 ? '' : 's'} • ${ord.paymentMethod.toUpperCase()} (${ord.paymentStatus})</span>
              <strong>${formatINR(ord.pricing.totalAmount)}</strong>
            </div>
            <div class="order-history-actions">
              <a href="#/pet-shop/orders/${encodeURIComponent(ord.id)}" class="shop-hero-cta" style="text-decoration:none;padding:0.5rem 1.2rem;font-size:0.85rem;">Track &amp; View Details</a>
              <button type="button" class="pet-selector-pill" data-list-reorder="${ord.id}" style="min-width:auto;padding:0.45rem 1rem;font-size:0.85rem;">Reorder</button>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;

    container.querySelectorAll('[data-list-reorder]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-list-reorder');
        try {
          await reorderOrder(id);
          showToast('Items added back to your cart!', 'teal', 'fa-solid fa-cart-plus');
          window.location.hash = '#/pet-shop/cart';
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });
    });
  } catch (err) {
    container.innerHTML = '<p>Unable to load order history.</p>';
  }
}
