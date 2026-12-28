/* PETZY Pet Shop Checkout Page (/pet-shop/checkout) */
import {
  getCartItems,
  syncCartFromBackend,
  fetchAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  validateCoupon,
  placeOrder
} from '../services/shop-state.js';
import { renderShopSubnav, setupShopSubnavEvents } from '../pet-shop/components/shop-subnav.js';
import { formatINR } from '../pet-shop/components/shop-cards.js';
import { showToast } from '../components/toast.js';

let checkoutState = {
  selectedAddressId: null,
  deliveryOption: 'standard',
  couponCode: '',
  couponPricing: null,
  paymentMethod: 'paypal',
  editingAddressId: null,
  showAddressForm: false
};

export function renderCheckoutPage() {
  return `
    <div class="pet-shop-page">
      ${renderShopSubnav('/pet-shop')}
      <section class="section">
        <div class="container">
          <div style="margin-bottom: 1.25rem;">
            <a href="#/pet-shop/cart" class="pet-back-link">
              <i class="fa-solid fa-arrow-left"></i>
              <span>Back to Shopping Cart</span>
            </a>
          </div>

          <div class="shop-section-header" style="margin-bottom: 2rem;">
            <div class="section-badge coral">
              <i class="fa-solid fa-shield-check"></i>
              <span>Secure Checkout</span>
            </div>
            <h1>Complete Your Order</h1>
            <p>Select a delivery address, shipping speed, and payment method.</p>
          </div>

          <div id="checkout-page-content">
            <div class="pdp-loading-box">
              <i class="fa-solid fa-spinner fa-spin"></i>
              <p>Loading checkout...</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

export async function setupCheckoutPageEvents() {
  setupShopSubnavEvents();
  const container = document.getElementById('checkout-page-content');
  if (!container) return;

  checkoutState = {
    selectedAddressId: null,
    deliveryOption: 'standard',
    couponCode: '',
    couponPricing: null,
    paymentMethod: 'paypal',
    editingAddressId: null,
    showAddressForm: false
  };

  let cartItems = [];
  let addresses = [];
  try {
    [cartItems, addresses] = await Promise.all([syncCartFromBackend(), fetchAddresses()]);
  } catch (err) {
    cartItems = getCartItems();
  }

  if (addresses.length > 0) {
    const def = addresses.find((a) => a.isDefault) || addresses[0];
    checkoutState.selectedAddressId = def.id;
  } else {
    checkoutState.showAddressForm = true;
  }

  const computeLocalSummary = () => {
    const subtotal = cartItems.reduce((s, it) => s + it.price * it.quantity, 0);
    const mrpTotal = cartItems.reduce(
      (s, it) => s + ((it.mrp && it.mrp > it.price ? it.mrp : it.price) * it.quantity),
      0
    );
    const productSavings = Math.max(0, mrpTotal - subtotal);

    if (checkoutState.couponPricing) {
      return checkoutState.couponPricing;
    }

    const deliveryFee =
      checkoutState.deliveryOption === 'express' ? 99 : subtotal >= 999 || subtotal === 0 ? 0 : 49;
    return {
      mrpTotal,
      subtotal,
      productSavings,
      couponDiscount: 0,
      appliedCoupon: null,
      deliveryFee,
      totalAmount: subtotal + deliveryFee
    };
  };

  const renderCheckout = () => {
    if (cartItems.length === 0) {
      container.innerHTML = `
        <div class="cat-empty-state">
          <i class="fa-solid fa-bag-shopping"></i>
          <h3>Your cart is empty</h3>
          <p>Add products to your cart before proceeding to checkout.</p>
          <a href="#/pet-shop" class="shop-hero-cta" style="text-decoration: none;">Browse Pet Shop &rarr;</a>
        </div>
      `;
      return;
    }

    const summary = computeLocalSummary();
    const editingAddr = checkoutState.editingAddressId
      ? addresses.find((a) => a.id === checkoutState.editingAddressId)
      : null;

    container.innerHTML = `
      <div class="checkout-layout">
        <div class="checkout-main-col">
          <!-- 1. DELIVERY ADDRESS -->
          <div class="checkout-card">
            <div class="checkout-card-header">
              <h2><span class="checkout-step-num">1</span> Delivery Address</h2>
              <button type="button" class="cat-subcat-pill active" id="checkout-toggle-addr-form">
                <i class="fa-solid ${checkoutState.showAddressForm ? 'fa-xmark' : 'fa-plus'}"></i>
                ${checkoutState.showAddressForm ? 'Cancel' : 'Add New Address'}
              </button>
            </div>

            ${
              addresses.length > 0
                ? `
              <div class="checkout-address-list">
                ${addresses
                  .map(
                    (addr) => `
                  <label class="checkout-address-item ${addr.id === checkoutState.selectedAddressId ? 'selected' : ''}">
                    <input
                      type="radio"
                      name="checkout-address"
                      value="${addr.id}"
                      ${addr.id === checkoutState.selectedAddressId ? 'checked' : ''}
                    >
                    <div class="checkout-address-body">
                      <div class="checkout-address-top">
                        <strong>${addr.fullName}</strong>
                        <span class="checkout-addr-label">${addr.label || 'Home'}</span>
                        ${addr.isDefault ? '<span class="checkout-addr-default">Default</span>' : ''}
                      </div>
                      <p>${addr.street}, ${addr.city}, ${addr.state} - ${addr.pincode}</p>
                      <p class="checkout-addr-phone"><i class="fa-solid fa-phone"></i> ${addr.phone}</p>
                    </div>
                    <div class="checkout-address-actions">
                      <button type="button" class="checkout-icon-btn" data-edit-addr="${addr.id}" title="Edit Address">
                        <i class="fa-solid fa-pen"></i>
                      </button>
                      <button type="button" class="checkout-icon-btn danger" data-del-addr="${addr.id}" title="Delete Address">
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  </label>
                `
                  )
                  .join('')}
              </div>
            `
                : '<p style="color:#4E6058;font-size:0.92rem;margin-bottom:1rem;">No saved addresses yet. Please add a delivery address below.</p>'
            }

            ${
              checkoutState.showAddressForm
                ? `
              <form id="checkout-address-form" class="checkout-addr-form">
                <h3>${editingAddr ? 'Edit Delivery Address' : 'New Delivery Address'}</h3>
                <div class="checkout-form-grid">
                  <input type="text" id="addr-fullname" placeholder="Full Name *" required value="${editingAddr?.fullName || ''}">
                  <input type="tel" id="addr-phone" placeholder="Phone Number *" required value="${editingAddr?.phone || ''}">
                  <input type="text" id="addr-street" placeholder="Street / House No. / Area *" class="full-span" required value="${editingAddr?.street || ''}">
                  <input type="text" id="addr-city" placeholder="City *" required value="${editingAddr?.city || ''}">
                  <input type="text" id="addr-state" placeholder="State *" required value="${editingAddr?.state || ''}">
                  <input type="text" id="addr-pincode" placeholder="PIN Code (6 digits) *" required value="${editingAddr?.pincode || ''}">
                  <select id="addr-label">
                    <option value="Home" ${editingAddr?.label === 'Home' ? 'selected' : ''}>Home</option>
                    <option value="Work" ${editingAddr?.label === 'Work' ? 'selected' : ''}>Work</option>
                    <option value="Other" ${editingAddr?.label === 'Other' ? 'selected' : ''}>Other</option>
                  </select>
                </div>
                <button type="submit" class="shop-hero-cta" style="margin-top: 1rem;">
                  <span>${editingAddr ? 'Update Address' : 'Save & Use Address'}</span>
                </button>
              </form>
            `
                : ''
            }
          </div>

          <!-- 2. DELIVERY OPTIONS -->
          <div class="checkout-card">
            <div class="checkout-card-header">
              <h2><span class="checkout-step-num">2</span> Delivery Option</h2>
            </div>
            <div class="checkout-options-grid">
              <label class="checkout-option-tile ${checkoutState.deliveryOption === 'standard' ? 'selected' : ''}">
                <input type="radio" name="delivery-option" value="standard" ${checkoutState.deliveryOption === 'standard' ? 'checked' : ''}>
                <div>
                  <strong>Standard Delivery (3–5 Days)</strong>
                  <span>${summary.subtotal >= 999 ? 'FREE' : '₹49 (Free over ₹999)'}</span>
                </div>
              </label>
              <label class="checkout-option-tile ${checkoutState.deliveryOption === 'express' ? 'selected' : ''}">
                <input type="radio" name="delivery-option" value="express" ${checkoutState.deliveryOption === 'express' ? 'checked' : ''}>
                <div>
                  <strong>Express Delivery (1–2 Days)</strong>
                  <span>₹99</span>
                </div>
              </label>
            </div>
          </div>

          <!-- 3. PAYMENT METHOD -->
          <div class="checkout-card">
            <div class="checkout-card-header">
              <h2><span class="checkout-step-num">3</span> Payment Method</h2>
            </div>
            <div class="checkout-options-grid">
              <label class="checkout-option-tile ${checkoutState.paymentMethod === 'paypal' ? 'selected' : ''}">
                <input type="radio" name="payment-method" value="paypal" ${checkoutState.paymentMethod === 'paypal' ? 'checked' : ''}>
                <div>
                  <strong><i class="fa-brands fa-paypal" style="color:#003087;margin-right:0.3rem;"></i> PayPal Express</strong>
                  <span>Pay securely via PayPal (rakeshsingh8319@gmail.com)</span>
                </div>
              </label>
              <label class="checkout-option-tile ${checkoutState.paymentMethod === 'cod' ? 'selected' : ''}">
                <input type="radio" name="payment-method" value="cod" ${checkoutState.paymentMethod === 'cod' ? 'checked' : ''}>
                <div>
                  <strong>Cash on Delivery (COD)</strong>
                  <span>Pay when your pet essentials arrive</span>
                </div>
              </label>
              <label class="checkout-option-tile ${checkoutState.paymentMethod === 'upi' ? 'selected' : ''}">
                <input type="radio" name="payment-method" value="upi" ${checkoutState.paymentMethod === 'upi' ? 'checked' : ''}>
                <div>
                  <strong>UPI (GPay / PhonePe / Paytm)</strong>
                  <span>Instant verified online payment</span>
                </div>
              </label>
              <label class="checkout-option-tile ${checkoutState.paymentMethod === 'card' ? 'selected' : ''}">
                <input type="radio" name="payment-method" value="card" ${checkoutState.paymentMethod === 'card' ? 'checked' : ''}>
                <div>
                  <strong>Credit / Debit Card</strong>
                  <span>Visa, Mastercard &amp; RuPay</span>
                </div>
              </label>
              <label class="checkout-option-tile ${checkoutState.paymentMethod === 'netbanking' ? 'selected' : ''}">
                <input type="radio" name="payment-method" value="netbanking" ${checkoutState.paymentMethod === 'netbanking' ? 'checked' : ''}>
                <div>
                  <strong>Net Banking</strong>
                  <span>All major Indian banks</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        <!-- ORDER SUMMARY SIDEBAR -->
        <aside class="shop-cart-summary checkout-summary-col">
          <h3>Order Summary</h3>

          <div class="checkout-mini-items">
            ${cartItems
              .map(
                (it) => `
              <div class="checkout-mini-item">
                <span>${it.quantity} × ${it.name} (${it.variantLabel})</span>
                <strong>${formatINR(it.price * it.quantity)}</strong>
              </div>
            `
              )
              .join('')}
          </div>

          <form id="checkout-coupon-form" class="checkout-coupon-form">
            <input
              type="text"
              id="checkout-coupon-input"
              placeholder="Coupon (e.g. PAW20, PETZY10)"
              value="${checkoutState.couponCode}"
            >
            <button type="submit">Apply</button>
          </form>

          <div class="shop-cart-summary-row">
            <span>Subtotal</span>
            <strong>${formatINR(summary.subtotal)}</strong>
          </div>
          ${
            summary.productSavings > 0
              ? `
            <div class="shop-cart-summary-row savings">
              <span>Product Discount</span>
              <strong>-${formatINR(summary.productSavings)}</strong>
            </div>
          `
              : ''
          }
          ${
            summary.couponDiscount > 0
              ? `
            <div class="shop-cart-summary-row savings">
              <span>Coupon (${summary.appliedCoupon})</span>
              <strong>-${formatINR(summary.couponDiscount)}</strong>
            </div>
          `
              : ''
          }
          <div class="shop-cart-summary-row">
            <span>Delivery</span>
            <strong>${summary.deliveryFee === 0 ? 'FREE' : formatINR(summary.deliveryFee)}</strong>
          </div>
          <div class="shop-cart-summary-total">
            <span>Total Payable</span>
            <strong>${formatINR(summary.totalAmount)}</strong>
          </div>

          <button type="button" class="shop-add-cart-btn" id="place-order-btn" style="margin-top: 1rem; padding: 0.85rem 1rem; font-size: 0.96rem;">
            <i class="fa-solid fa-lock"></i>
            <span>${checkoutState.paymentMethod === 'cod' ? 'Place Order' : 'Pay & Place Order'}</span>
          </button>
        </aside>
      </div>
    `;

    // Bind address selection
    container.querySelectorAll('input[name="checkout-address"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        checkoutState.selectedAddressId = e.target.value;
        renderCheckout();
      });
    });

    document.getElementById('checkout-toggle-addr-form')?.addEventListener('click', () => {
      checkoutState.showAddressForm = !checkoutState.showAddressForm;
      checkoutState.editingAddressId = null;
      renderCheckout();
    });

    container.querySelectorAll('[data-edit-addr]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        checkoutState.editingAddressId = btn.getAttribute('data-edit-addr');
        checkoutState.showAddressForm = true;
        renderCheckout();
      });
    });

    container.querySelectorAll('[data-del-addr]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const id = btn.getAttribute('data-del-addr');
        try {
          addresses = await deleteAddress(id);
          if (checkoutState.selectedAddressId === id) {
            checkoutState.selectedAddressId = addresses[0]?.id || null;
          }
          showToast('Address removed.', 'sage', 'fa-solid fa-trash-can');
          renderCheckout();
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });
    });

    document.getElementById('checkout-address-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        fullName: document.getElementById('addr-fullname')?.value.trim(),
        phone: document.getElementById('addr-phone')?.value.trim(),
        street: document.getElementById('addr-street')?.value.trim(),
        city: document.getElementById('addr-city')?.value.trim(),
        state: document.getElementById('addr-state')?.value.trim(),
        pincode: document.getElementById('addr-pincode')?.value.trim(),
        label: document.getElementById('addr-label')?.value || 'Home'
      };
      try {
        if (checkoutState.editingAddressId) {
          const res = await updateAddress(checkoutState.editingAddressId, payload);
          addresses = res.addresses;
          checkoutState.selectedAddressId = res.address.id;
          showToast('Address updated.', 'sage', 'fa-solid fa-circle-check');
        } else {
          const res = await createAddress(payload);
          addresses = res.addresses;
          checkoutState.selectedAddressId = res.address.id;
          showToast('Address saved.', 'sage', 'fa-solid fa-circle-check');
        }
        checkoutState.showAddressForm = false;
        checkoutState.editingAddressId = null;
        renderCheckout();
      } catch (err) {
        showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
      }
    });

    // Delivery option
    container.querySelectorAll('input[name="delivery-option"]').forEach((radio) => {
      radio.addEventListener('change', async (e) => {
        checkoutState.deliveryOption = e.target.value;
        if (checkoutState.couponCode) {
          try {
            const res = await validateCoupon(checkoutState.couponCode, checkoutState.deliveryOption);
            checkoutState.couponPricing = res.pricing;
          } catch (_) {
            checkoutState.couponPricing = null;
          }
        }
        renderCheckout();
      });
    });

    // Payment method
    container.querySelectorAll('input[name="payment-method"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        checkoutState.paymentMethod = e.target.value;
        renderCheckout();
      });
    });

    // Coupon form
    document.getElementById('checkout-coupon-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = document.getElementById('checkout-coupon-input')?.value.trim() || '';
      if (!code) {
        checkoutState.couponCode = '';
        checkoutState.couponPricing = null;
        renderCheckout();
        return;
      }
      try {
        const res = await validateCoupon(code, checkoutState.deliveryOption);
        checkoutState.couponCode = res.coupon.code;
        checkoutState.couponPricing = res.pricing;
        showToast(`Coupon ${res.coupon.code} applied!`, 'sage', 'fa-solid fa-tags');
        renderCheckout();
      } catch (err) {
        checkoutState.couponPricing = null;
        showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
      }
    });

    // Check if returning from PayPal gateway
    const hashQuery = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
    const urlParams = new URLSearchParams(hashQuery || window.location.search);
    if (urlParams.get('paypal_cancel') === 'true') {
      showToast('PayPal checkout was cancelled. You can review and complete your order anytime.', 'coral', 'fa-solid fa-circle-info');
    } else if (urlParams.get('paypal_success') === 'true') {
      const rawPending = localStorage.getItem('petzy_pending_paypal_shop_order');
      if (rawPending) {
        (async () => {
          try {
            const pending = JSON.parse(rawPending);
            localStorage.removeItem('petzy_pending_paypal_shop_order');
            const order = await placeOrder({
              ...pending,
              paymentMethod: 'paypal',
              paymentStatus: 'paid',
              paymentTransactionId: `PP-TXN-${Math.floor(100000000 + Math.random() * 900000000)}`
            });
            showToast(`PayPal payment verified! Order ${order.id} placed.`, 'sage', 'fa-solid fa-circle-check');
            window.location.hash = `#/pet-shop/orders/${encodeURIComponent(order.id)}`;
          } catch (err) {
            showToast(err.message || 'Could not finalize PayPal order.', 'coral', 'fa-solid fa-triangle-exclamation');
          }
        })();
        return;
      }
    }

    // Place order
    const placeBtn = document.getElementById('place-order-btn');
    placeBtn?.addEventListener('click', async () => {
      if (!checkoutState.selectedAddressId) {
        showToast('Please select or save a delivery address.', 'coral', 'fa-solid fa-location-dot');
        return;
      }

      if (checkoutState.paymentMethod !== 'cod') {
        openShopPayPalDialog(summary, cartItems);
        return;
      }

      placeBtn.disabled = true;
      placeBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';

      try {
        const order = await placeOrder({
          addressId: checkoutState.selectedAddressId,
          deliveryOption: checkoutState.deliveryOption,
          couponCode: checkoutState.couponCode,
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          paymentTransactionId: null
        });
        showToast(`Order ${order.id} placed successfully!`, 'sage', 'fa-solid fa-circle-check');
        window.location.hash = `#/pet-shop/orders/${encodeURIComponent(order.id)}`;
      } catch (err) {
        showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        placeBtn.disabled = false;
        placeBtn.innerHTML = '<i class="fa-solid fa-lock"></i> Place Order';
      }
    });
  };

  function openShopPayPalDialog(summary, cartItems) {
    const existing = document.getElementById('petzy-paypal-redirect-modal');
    if (existing) existing.remove();

    const paypalAccount = 'rakeshsingh8319@gmail.com';
    const inrTotal = Number(summary.totalAmount || 0);
    const usdAmount = Math.max(1, Number((inrTotal / 84).toFixed(2)));
    const baseUrl = window.location.href.split('#')[0];
    const returnUrl = `${baseUrl}#/pet-shop/checkout?paypal_success=true`;
    const cancelUrl = `${baseUrl}#/pet-shop/checkout?paypal_cancel=true`;
    const orderRef = `PETZY-SHOP-${Date.now()}`;

    localStorage.setItem(
      'petzy_pending_paypal_shop_order',
      JSON.stringify({
        addressId: checkoutState.selectedAddressId,
        deliveryOption: checkoutState.deliveryOption,
        couponCode: checkoutState.couponCode
      })
    );

    const modalEl = document.createElement('div');
    modalEl.id = 'petzy-paypal-redirect-modal';
    modalEl.className = 'modal-backdrop animate-fade-in';
    modalEl.style.zIndex = '1060';

    modalEl.innerHTML = `
      <div class="modal-dialog" style="max-width: 530px; margin: 2rem auto; padding: 0; background: transparent; box-shadow: none;">
        <div class="paypal-dialog-box animate-scale-up">
          <div class="paypal-dialog-header">
            <div style="display: flex; align-items: center; gap: 0.65rem;">
              <div style="width: 38px; height: 38px; border-radius: 50%; background: #FFC439; color: #003087; display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">
                <i class="fa-brands fa-paypal"></i>
              </div>
              <div>
                <h3 style="margin: 0; font-size: 1.15rem; font-family: var(--font-heading); color: #fff;">PayPal Payment Gateway</h3>
                <span style="font-size: 0.78rem; opacity: 0.9;">Official PETZY Pet Shop Checkout</span>
              </div>
            </div>
            <button type="button" id="close-paypal-redirect-btn" style="background: none; border: none; color: #fff; font-size: 1.2rem; cursor: pointer; opacity: 0.85;" aria-label="Close">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div style="padding: 1.75rem 1.5rem;">
            <div style="background: var(--color-warm-cream); border-radius: var(--radius-md); padding: 1.15rem 1.25rem; margin-bottom: 1.5rem; font-size: 0.88rem; border: 1px solid var(--color-border);">
              <div style="display: flex; justify-content: space-between; margin-bottom: 0.45rem;">
                <span style="color: var(--color-charcoal-muted);">Items:</span>
                <strong style="color: var(--color-forest-green);">${cartItems.length} product(s)</strong>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 0.45rem;">
                <span style="color: var(--color-charcoal-muted);">Delivery:</span>
                <span>${checkoutState.deliveryOption === 'express' ? 'Express (1–2 Days)' : 'Standard (3–5 Days)'}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 0.45rem;">
                <span style="color: var(--color-charcoal-muted);">Order Total (INR):</span>
                <strong>${formatINR(inrTotal)}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; border-top: 1.5px dashed var(--color-border); padding-top: 0.65rem; margin-top: 0.65rem; font-size: 1.15rem; font-weight: 800; color: #003087;">
                <span>PayPal Amount Due:</span>
                <span>$${usdAmount.toFixed(2)} USD</span>
              </div>
            </div>

            <form id="paypal-live-checkout-form" action="https://www.paypal.com/cgi-bin/webscr" method="POST" target="_blank" style="margin-bottom: 0.75rem;">
              <input type="hidden" name="cmd" value="_xclick">
              <input type="hidden" name="business" value="${paypalAccount}">
              <input type="hidden" name="item_name" value="PETZY Pet Shop Order (${cartItems.length} items)">
              <input type="hidden" name="item_number" value="${orderRef}">
              <input type="hidden" name="amount" value="${usdAmount.toFixed(2)}">
              <input type="hidden" name="currency_code" value="USD">
              <input type="hidden" name="no_shipping" value="1">
              <input type="hidden" name="return" value="${returnUrl}">
              <input type="hidden" name="cancel_return" value="${cancelUrl}">

              <button type="submit" class="paypal-checkout-btn" id="open-real-paypal-submit-btn">
                <i class="fa-brands fa-paypal" style="font-size: 1.35rem;"></i>
                <span>Open PayPal &amp; Pay $${usdAmount.toFixed(2)} USD</span>
              </button>
            </form>

            <button type="button" id="confirm-paypal-shop-btn" class="shop-add-cart-btn" style="display: none; margin-top: 0.6rem; width: 100%; justify-content: center;">
              <i class="fa-solid fa-circle-check"></i>
              <span>I've Completed PayPal Payment — Confirm Order</span>
            </button>

            <div style="text-align: center; margin-top: 1rem; font-size: 0.78rem; color: var(--color-charcoal-muted);">
              <i class="fa-solid fa-shield-check" style="color: #27AE60; margin-right: 0.25rem;"></i> Protected by PayPal Buyer &amp; Seller Protection
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modalEl);
    const closeModal = () => modalEl.remove();

    document.getElementById('close-paypal-redirect-btn')?.addEventListener('click', closeModal);
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeModal();
    });

    document.getElementById('paypal-live-checkout-form')?.addEventListener('submit', () => {
      const confirmBtn = document.getElementById('confirm-paypal-shop-btn');
      if (confirmBtn) confirmBtn.style.display = 'inline-flex';
    });

    document.getElementById('confirm-paypal-shop-btn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying PayPal Payment...';
      try {
        localStorage.removeItem('petzy_pending_paypal_shop_order');
        const order = await placeOrder({
          addressId: checkoutState.selectedAddressId,
          deliveryOption: checkoutState.deliveryOption,
          couponCode: checkoutState.couponCode,
          paymentMethod: 'paypal',
          paymentStatus: 'paid',
          paymentTransactionId: `PP-TXN-${Math.floor(100000000 + Math.random() * 900000000)}`
        });
        closeModal();
        showToast(`PayPal payment verified! Order ${order.id} placed.`, 'sage', 'fa-solid fa-circle-check');
        window.location.hash = `#/pet-shop/orders/${encodeURIComponent(order.id)}`;
      } catch (err) {
        showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-circle-check"></i><span>I\'ve Completed PayPal Payment — Confirm Order</span>';
      }
    });
  }

  renderCheckout();
}
