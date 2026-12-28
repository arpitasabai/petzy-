/* PETZY Admin E-Commerce API Client Service */
import { getCurrentUser, getAuthSessionToken, establishBackendSession } from './auth.js';

async function adminHeaders(extra = {}) {
  const user = getCurrentUser();
  if (user && !getAuthSessionToken()) {
    await establishBackendSession(user);
  }
  const token = getAuthSessionToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

async function adminFetch(url, options = {}) {
  const headers = await adminHeaders(options.headers || {});
  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'same-origin'
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    throw new Error((data && data.error) || `Admin API error (${res.status})`);
  }
  return data;
}

export async function uploadAdminImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await adminFetch('/api/admin/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
        });
        resolve(res.url);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

/* Products */
export async function fetchAdminProducts(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v));
  });
  return adminFetch(`/api/admin/products${qs.toString() ? `?${qs}` : ''}`);
}

export async function createAdminProduct(payload) {
  return adminFetch('/api/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export async function updateAdminProduct(id, payload) {
  return adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export async function deleteAdminProduct(id) {
  return adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/* Categories */
export async function fetchAdminCategories() {
  return adminFetch('/api/admin/categories');
}

export async function createAdminCategory(payload) {
  return adminFetch('/api/admin/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export async function updateAdminCategory(id, payload) {
  return adminFetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export async function deleteAdminCategory(id) {
  return adminFetch(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/* Inventory */
export async function fetchAdminInventory() {
  return adminFetch('/api/admin/inventory');
}

export async function updateAdminInventory(productId, payload) {
  return adminFetch(`/api/admin/inventory/${encodeURIComponent(productId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

/* Orders */
export async function fetchAdminOrders(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v));
  });
  return adminFetch(`/api/admin/orders${qs.toString() ? `?${qs}` : ''}`);
}

export async function updateAdminOrder(orderId, payload) {
  return adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

/* Coupons */
export async function fetchAdminCoupons() {
  return adminFetch('/api/admin/coupons');
}

export async function createAdminCoupon(payload) {
  return adminFetch('/api/admin/coupons', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export async function updateAdminCoupon(id, payload) {
  return adminFetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export async function deleteAdminCoupon(id) {
  return adminFetch(`/api/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/* Analytics, Activity Logs & Notifications */
export async function fetchAdminAnalytics(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v));
  });
  return adminFetch(`/api/admin/analytics${qs.toString() ? `?${qs}` : ''}`);
}

export async function fetchAdminActivityLogs() {
  return adminFetch('/api/admin/activity-logs');
}

export async function fetchAdminNotifications() {
  return adminFetch('/api/admin/notifications');
}

export async function downloadAnalyticsCsv() {
  const headers = await adminHeaders();
  const res = await fetch('/api/admin/analytics/csv', { headers, credentials: 'same-origin' });
  if (!res.ok) throw new Error('Failed to export CSV');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'petzy-sales-report.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}


/* Enquiries Management */
export async function fetchAdminEnquiries(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, String(v));
  });
  return adminFetch(`/api/admin/enquiries${qs.toString() ? `?${qs}` : ''}`);
}

export async function fetchAdminEnquiryById(id) {
  return adminFetch(`/api/admin/enquiries/${encodeURIComponent(id)}`);
}

export async function updateAdminEnquiryStatus(id, status) {
  return adminFetch(`/api/admin/enquiries/${encodeURIComponent(id)}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
}

export async function addAdminEnquiryNote(id, note) {
  return adminFetch(`/api/admin/enquiries/${encodeURIComponent(id)}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note })
  });
}

export async function recordAdminEnquiryResponse(id, payload) {
  return adminFetch(`/api/admin/enquiries/${encodeURIComponent(id)}/responses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

export async function deleteAdminEnquiry(id) {
  return adminFetch(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}
