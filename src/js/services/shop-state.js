/* PETZY Unified E-Commerce State & Backend API Service (Cart, Wishlist, Addresses, Checkout, Orders) */
import { getCurrentUser, getAuthSessionToken, establishBackendSession } from './auth.js';
import { showToast } from '../components/toast.js';

const CART_CACHE_KEY_PREFIX = 'petzy_shop_cart_cache_';
const WISHLIST_CACHE_KEY_PREFIX = 'petzy_shop_wishlist_cache_';
const PENDING_CART_KEY = 'petzy_pending_cart_action';

function getAccountScope() {
  const user = getCurrentUser();
  return user && user.id ? user.id : 'guest';
}

function getCartCacheKey() {
  return `${CART_CACHE_KEY_PREFIX}${getAccountScope()}`;
}

function getWishlistCacheKey() {
  return `${WISHLIST_CACHE_KEY_PREFIX}${getAccountScope()}`;
}

function getAuthHeaders(extra = {}) {
  const token = getAuthSessionToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

async function ensureSessionHeaders(extra = {}) {
  const user = getCurrentUser();
  const token = getAuthSessionToken();
  if (user && (!token || !token.includes('.'))) {
    await establishBackendSession(user);
  }
  return getAuthHeaders(extra);
}

function emitShopStateChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('petzy-shop-state-change', {
        detail: {
          cartCount: getCartCount(),
          wishlistCount: getWishlistCount()
        }
      })
    );
  }
}

/* ---------------- WISHLIST (AUTHENTICATED BACKEND DB) ---------------- */
export function getWishlistIds() {
  if (!getCurrentUser()) return [];
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(getWishlistCacheKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    }
  } catch (_) {}
  return [];
}

function saveWishlistCache(ids) {
  if (!getCurrentUser()) return [];
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(getWishlistCacheKey(), JSON.stringify(ids));
    }
  } catch (_) {}
  emitShopStateChange();
  return ids;
}

export function getWishlistCount() {
  if (!getCurrentUser()) return 0;
  return getWishlistIds().length;
}

export async function syncWishlistFromBackend() {
  const user = getCurrentUser();
  if (!user) {
    emitShopStateChange();
    return [];
  }
  try {
    const headers = await ensureSessionHeaders();
    const res = await fetch('/api/wishlist', { headers, credentials: 'same-origin' });
    if (res.status === 401) return saveWishlistCache([]);
    if (res.ok) {
      const data = await res.json();
      return saveWishlistCache(Array.isArray(data.ids) ? data.ids : []);
    }
  } catch (_) {}
  return getWishlistIds();
}

export async function toggleWishlistItem(productId) {
  const user = getCurrentUser();
  if (!user) {
    showToast(
      'Please sign in to your PETZY account to save items to your wishlist.',
      'coral',
      'fa-solid fa-user-lock'
    );
    if (typeof window !== 'undefined') {
      window.location.hash = '#/login';
    }
    return null;
  }

  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const currentlySaved = getWishlistIds().includes(productId);

  const res = currentlySaved
    ? await fetch(`/api/wishlist/items/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers,
        credentials: 'same-origin'
      })
    : await fetch('/api/wishlist/items', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ productId })
      });

  if (res.status === 401) {
    if (typeof window !== 'undefined') window.location.hash = '#/login';
    return null;
  }

  if (!res.ok) {
    throw new Error('Failed to update wishlist');
  }

  const data = await res.json();
  const ids = saveWishlistCache(Array.isArray(data.ids) ? data.ids : []);
  return { added: !currentlySaved, ids };
}

export async function moveWishlistItemToCart(productId) {
  const user = getCurrentUser();
  if (!user) {
    if (typeof window !== 'undefined') window.location.hash = '#/login';
    return null;
  }

  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/wishlist/move-to-cart', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({ productId })
  });

  if (!res.ok) {
    throw new Error('Failed to move item to cart');
  }
  const data = await res.json();
  saveWishlistCache(Array.isArray(data.ids) ? data.ids : []);
  saveCartCache(Array.isArray(data.cartItems) ? data.cartItems : []);
  return data;
}

/* ---------------- PENDING CART ACTION (FOR LOGGED-OUT USERS) ---------------- */
export function setPendingCartAction(action) {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(PENDING_CART_KEY, JSON.stringify(action));
    }
  } catch (_) {}
}

export function getPendingCartAction() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(PENDING_CART_KEY);
      return raw ? JSON.parse(raw) : null;
    }
  } catch (_) {}
  return null;
}

export function clearPendingCartAction() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(PENDING_CART_KEY);
    }
  } catch (_) {}
}

export function redirectToLoginForCart(pendingAction) {
  if (pendingAction) {
    setPendingCartAction(pendingAction);
  }
  showToast(
    'Please sign in to your PETZY account before adding products to your cart.',
    'coral',
    'fa-solid fa-user-lock'
  );
  if (typeof window !== 'undefined') {
    window.location.hash = '#/login';
  }
}

export async function completePendingCartAction() {
  const user = getCurrentUser();
  if (!user) return null;

  const pending = getPendingCartAction();
  if (!pending) return null;

  clearPendingCartAction();

  if (!getAuthSessionToken()) {
    await establishBackendSession(user);
  }

  if (pending.productId) {
    await addToCart(
      { id: pending.productId, weight: pending.variantLabel },
      { quantity: pending.quantity || 1, variantLabel: pending.variantLabel }
    );
    showToast('Product added to your cart!', 'sage', 'fa-solid fa-cart-plus');
  }

  return pending.returnHash || '#/pet-shop';
}

/* ---------------- AUTHENTICATED BACKEND CART ---------------- */
export function getCartItems() {
  const user = getCurrentUser();
  if (!user) return [];
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(getCartCacheKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    }
  } catch (_) {}
  return [];
}

function saveCartCache(items) {
  const user = getCurrentUser();
  if (!user) return [];
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(getCartCacheKey(), JSON.stringify(items));
    }
  } catch (_) {}
  emitShopStateChange();
  return items;
}

export function getCartCount() {
  if (!getCurrentUser()) return 0;
  return getCartItems().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

export async function syncCartFromBackend() {
  const user = getCurrentUser();
  if (!user) {
    emitShopStateChange();
    return [];
  }

  try {
    const headers = await ensureSessionHeaders();
    const res = await fetch('/api/cart', {
      method: 'GET',
      headers,
      credentials: 'same-origin'
    });
    if (res.status === 401) {
      return saveCartCache([]);
    }
    if (res.ok) {
      const data = await res.json();
      return saveCartCache(Array.isArray(data.items) ? data.items : []);
    }
  } catch (_) {}
  return getCartItems();
}

export async function addToCart(product, { quantity = 1, variantLabel = null } = {}) {
  const user = getCurrentUser();
  if (!user) {
    redirectToLoginForCart({
      productId: product?.id,
      variantLabel: variantLabel || product?.weight || 'Standard',
      quantity: Math.max(1, Number(quantity) || 1),
      returnHash: typeof window !== 'undefined' ? window.location.hash || '#/pet-shop' : '#/pet-shop'
    });
    return null;
  }

  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/cart/items', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({
      productId: product.id,
      variantLabel: variantLabel || product.weight || 'Standard',
      quantity: Math.max(1, Number(quantity) || 1)
    })
  });

  if (res.status === 401) {
    redirectToLoginForCart({
      productId: product?.id,
      variantLabel: variantLabel || product?.weight || 'Standard',
      quantity: Math.max(1, Number(quantity) || 1),
      returnHash: typeof window !== 'undefined' ? window.location.hash || '#/pet-shop' : '#/pet-shop'
    });
    return null;
  }

  if (!res.ok) {
    throw new Error(`Failed to add item to cart (${res.status})`);
  }

  const data = await res.json();
  return saveCartCache(Array.isArray(data.items) ? data.items : []);
}

export async function updateCartQuantity(productId, variantLabel, nextQuantity) {
  const user = getCurrentUser();
  if (!user) return [];

  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/cart/items', {
    method: 'PUT',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({ productId, variantLabel, quantity: Number(nextQuantity) })
  });

  if (res.ok) {
    const data = await res.json();
    return saveCartCache(Array.isArray(data.items) ? data.items : []);
  }
  return getCartItems();
}

export async function removeFromCart(productId, variantLabel) {
  const user = getCurrentUser();
  if (!user) return [];

  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/cart/items', {
    method: 'DELETE',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({ productId, variantLabel })
  });

  if (res.ok) {
    const data = await res.json();
    return saveCartCache(Array.isArray(data.items) ? data.items : []);
  }
  return getCartItems();
}

/* ---------------- ADDRESSES API ---------------- */
export async function fetchAddresses() {
  const headers = await ensureSessionHeaders();
  const res = await fetch('/api/addresses', { headers, credentials: 'same-origin' });
  if (!res.ok) throw new Error('Failed to load addresses');
  const data = await res.json();
  return data.addresses || [];
}

export async function createAddress(payload) {
  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/addresses', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to save address');
  return data;
}

export async function updateAddress(addressId, payload) {
  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`/api/addresses/${encodeURIComponent(addressId)}`, {
    method: 'PUT',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update address');
  return data;
}

export async function deleteAddress(addressId) {
  const headers = await ensureSessionHeaders();
  const res = await fetch(`/api/addresses/${encodeURIComponent(addressId)}`, {
    method: 'DELETE',
    headers,
    credentials: 'same-origin'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete address');
  return data.addresses || [];
}

/* ---------------- COUPONS & ORDERS API ---------------- */
export async function validateCoupon(code, deliveryOption = 'standard') {
  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/coupons/validate', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({ code, deliveryOption })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Invalid coupon');
  return data;
}

export async function placeOrder(payload) {
  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to place order');
  saveCartCache([]);
  return data.order;
}

export async function fetchOrders() {
  const headers = await ensureSessionHeaders();
  const res = await fetch('/api/orders', { headers, credentials: 'same-origin' });
  if (!res.ok) throw new Error('Failed to load orders');
  const data = await res.json();
  return data.orders || [];
}

export async function fetchOrderById(orderId) {
  const headers = await ensureSessionHeaders();
  const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
    headers,
    credentials: 'same-origin'
  });
  if (res.status === 404 || res.status === 403) return null;
  if (!res.ok) throw new Error('Failed to load order');
  const data = await res.json();
  return data.order || null;
}

export async function cancelOrder(orderId) {
  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    headers,
    credentials: 'same-origin'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Unable to cancel order');
  return data.order;
}

export async function reorderOrder(orderId) {
  const headers = await ensureSessionHeaders({ 'Content-Type': 'application/json' });
  const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/reorder`, {
    method: 'POST',
    headers,
    credentials: 'same-origin'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Unable to reorder');
  saveCartCache(Array.isArray(data.items) ? data.items : []);
  return data;
}

// Re-sync cart and wishlist whenever auth state changes (login/logout)
if (typeof window !== 'undefined') {
  window.addEventListener('petzy-auth-change', () => {
    syncCartFromBackend();
    syncWishlistFromBackend();
  });
}
