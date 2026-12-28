/* PETZY Admin — Discount & Coupon Management */
import {
  fetchAdminCoupons,
  createAdminCoupon,
  updateAdminCoupon,
  deleteAdminCoupon
} from '../../services/admin-shop-api.js';

let state = {
  coupons: [],
  editingCoupon: null,
  showModal: false,
  loading: true,
  saving: false,
  error: '',
  toast: ''
};

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

function toDateInput(iso) {
  if (!iso) return '';
  return String(iso).slice(0, 10);
}

function isExpired(c) {
  return c.expiresAt && new Date(c.expiresAt).getTime() < Date.now();
}

export function renderAdminShopCoupons() {
  return `
    <div id="admin-shop-coupons-root" class="admin-shop-module">
      <div class="admin-toolbar-row">
        <div>
          <h3 style="margin:0;">Discount Codes & Promotional Offers</h3>
          <small class="admin-muted">Expired coupons are automatically deactivated during checkout and listing.</small>
        </div>
        <button type="button" id="add-coupon-btn" class="admin-btn admin-btn-primary">
          <i class="fa-solid fa-plus"></i> Create Coupon
        </button>
      </div>
      <div id="admin-coupons-content">
        <div class="admin-loading-state">Loading coupons...</div>
      </div>
      <div id="admin-coupon-modal-host"></div>
    </div>
  `;
}

function renderCouponsTable() {
  const host = document.getElementById('admin-coupons-content');
  if (!host) return;

  if (state.loading) {
    host.innerHTML = `<div class="admin-loading-state">Loading coupons...</div>`;
    return;
  }

  if (state.error) {
    host.innerHTML = `<div class="admin-error-banner">${esc(state.error)}</div>`;
    return;
  }

  const toastHtml = state.toast
    ? `<div class="admin-success-banner">${esc(state.toast)}</div>`
    : '';

  if (!state.coupons.length) {
    host.innerHTML = `
      ${toastHtml}
      <div class="admin-panel-card">
        <div class="admin-empty-state">No coupons created yet. Click "Create Coupon" to add a promotional offer.</div>
      </div>
    `;
    return;
  }

  host.innerHTML = `
    ${toastHtml}
    <div class="admin-panel-card">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Type & Value</th>
              <th>Min Order / Max Cap</th>
              <th>Validity</th>
              <th>Usage</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${state.coupons
              .map((c) => {
                const expired = isExpired(c);
                const statusLabel = expired ? 'Expired' : c.active ? 'Active' : 'Inactive';
                const badgeCls = expired
                  ? 'badge-danger'
                  : c.active
                    ? 'badge-success'
                    : 'badge-warning';
                const valueText =
                  c.discountType === 'percent'
                    ? `${c.value}% OFF`
                    : c.discountType === 'free_shipping'
                      ? 'Free Shipping'
                      : `${formatInr(c.value)} OFF`;
                return `
                  <tr>
                    <td>
                      <strong>${esc(c.code)}</strong>
                      <div class="admin-muted" style="font-size:12px;">${esc(c.description || '')}</div>
                    </td>
                    <td><strong>${esc(valueText)}</strong></td>
                    <td>
                      <div>Min: ${formatInr(c.minOrder || 0)}</div>
                      <small class="admin-muted">${c.maxDiscount ? `Max: ${formatInr(c.maxDiscount)}` : 'No max cap'}</small>
                    </td>
                    <td>
                      <div>Start: ${esc(toDateInput(c.startDate) || 'Immediate')}</div>
                      <small class="admin-muted">Expires: ${esc(toDateInput(c.expiresAt) || 'No expiry')}</small>
                    </td>
                    <td>
                      <strong>${Number(c.usedCount || 0)}</strong> / ${c.usageLimit ? Number(c.usageLimit) : '∞'}
                    </td>
                    <td><span class="admin-status-badge ${badgeCls}">${statusLabel}</span></td>
                    <td>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="admin-btn admin-btn-sm admin-btn-secondary js-edit-coupon" data-id="${esc(c.id)}">Edit</button>
                        <button type="button" class="admin-btn admin-btn-sm admin-btn-secondary js-toggle-coupon" data-id="${esc(c.id)}">
                          ${c.active ? 'Disable' : 'Enable'}
                        </button>
                        <button type="button" class="admin-btn admin-btn-sm admin-btn-danger js-delete-coupon" data-id="${esc(c.id)}" data-code="${esc(c.code)}">
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderCouponModal() {
  const host = document.getElementById('admin-coupon-modal-host');
  if (!host) return;
  if (!state.showModal) {
    host.innerHTML = '';
    return;
  }

  const c = state.editingCoupon || {
    code: '',
    description: '',
    discountType: 'percent',
    value: 10,
    minOrder: 0,
    maxDiscount: '',
    startDate: '',
    expiresAt: '',
    usageLimit: '',
    active: true
  };

  host.innerHTML = `
    <div class="admin-modal-backdrop" id="coupon-modal-backdrop">
      <div class="admin-modal-card">
        <div class="admin-modal-header">
          <h3>${state.editingCoupon ? `Edit Coupon: ${esc(c.code)}` : 'Create New Coupon'}</h3>
          <button type="button" class="admin-modal-close" id="close-coupon-modal">&times;</button>
        </div>
        <form id="admin-coupon-form" class="admin-modal-body">
          <div class="admin-form-grid">
            <label>
              <span>Coupon Code *</span>
              <input type="text" id="coupon-code" class="admin-input" required placeholder="e.g. PETZY15" value="${esc(c.code)}" style="text-transform:uppercase;" />
            </label>
            <label>
              <span>Discount Type</span>
              <select id="coupon-type" class="admin-select">
                <option value="percent" ${c.discountType === 'percent' ? 'selected' : ''}>Percentage (%)</option>
                <option value="fixed" ${c.discountType === 'fixed' ? 'selected' : ''}>Fixed Amount (₹)</option>
                <option value="free_shipping" ${c.discountType === 'free_shipping' ? 'selected' : ''}>Free Shipping</option>
              </select>
            </label>
            <label>
              <span>Discount Value</span>
              <input type="number" id="coupon-value" class="admin-input" min="0" step="1" value="${Number(c.value || 0)}" />
            </label>
            <label>
              <span>Minimum Purchase (₹)</span>
              <input type="number" id="coupon-min-order" class="admin-input" min="0" step="1" value="${Number(c.minOrder || 0)}" />
            </label>
            <label>
              <span>Max Discount Cap (₹, optional)</span>
              <input type="number" id="coupon-max-discount" class="admin-input" min="0" step="1" value="${c.maxDiscount ?? ''}" placeholder="Unlimited" />
            </label>
            <label>
              <span>Usage Limit (optional)</span>
              <input type="number" id="coupon-usage-limit" class="admin-input" min="1" step="1" value="${c.usageLimit ?? ''}" placeholder="Unlimited" />
            </label>
            <label>
              <span>Start Date (optional)</span>
              <input type="date" id="coupon-start-date" class="admin-input" value="${esc(toDateInput(c.startDate))}" />
            </label>
            <label>
              <span>Expiry Date (optional)</span>
              <input type="date" id="coupon-expiry-date" class="admin-input" value="${esc(toDateInput(c.expiresAt))}" />
            </label>
          </div>
          <label style="display:block; margin-top:10px;">
            <span>Description</span>
            <input type="text" id="coupon-desc" class="admin-input" placeholder="e.g. 15% off on orders above ₹1,499" value="${esc(c.description || '')}" />
          </label>
          <label class="admin-checkbox-row" style="margin-top:12px;">
            <input type="checkbox" id="coupon-active" ${c.active !== false ? 'checked' : ''} />
            <span>Coupon Active</span>
          </label>
          <div class="admin-modal-actions" style="margin-top:16px;">
            <button type="button" id="cancel-coupon-modal" class="admin-btn admin-btn-secondary">Cancel</button>
            <button type="submit" class="admin-btn admin-btn-primary" ${state.saving ? 'disabled' : ''}>
              ${state.saving ? 'Saving...' : state.editingCoupon ? 'Update Coupon' : 'Create Coupon'}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;

  const close = () => {
    state.showModal = false;
    state.editingCoupon = null;
    renderCouponModal();
  };

  document.getElementById('close-coupon-modal')?.addEventListener('click', close);
  document.getElementById('cancel-coupon-modal')?.addEventListener('click', close);
  document.getElementById('coupon-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'coupon-modal-backdrop') close();
  });

  document.getElementById('admin-coupon-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const maxVal = document.getElementById('coupon-max-discount')?.value;
    const limitVal = document.getElementById('coupon-usage-limit')?.value;
    const payload = {
      code: document.getElementById('coupon-code')?.value?.trim().toUpperCase(),
      discountType: document.getElementById('coupon-type')?.value,
      value: Number(document.getElementById('coupon-value')?.value || 0),
      minOrder: Number(document.getElementById('coupon-min-order')?.value || 0),
      maxDiscount: maxVal ? Number(maxVal) : null,
      usageLimit: limitVal ? Number(limitVal) : null,
      startDate: document.getElementById('coupon-start-date')?.value || null,
      expiresAt: document.getElementById('coupon-expiry-date')?.value || null,
      description: document.getElementById('coupon-desc')?.value?.trim() || '',
      active: Boolean(document.getElementById('coupon-active')?.checked)
    };

    state.saving = true;
    state.error = '';
    renderCouponModal();
    try {
      if (state.editingCoupon) {
        await updateAdminCoupon(state.editingCoupon.id, payload);
        state.toast = `Coupon ${payload.code} updated.`;
      } else {
        await createAdminCoupon(payload);
        state.toast = `Coupon ${payload.code} created.`;
      }
      state.showModal = false;
      state.editingCoupon = null;
      await loadCoupons();
    } catch (err) {
      state.error = err.message || 'Failed to save coupon';
      renderCouponsTable();
    } finally {
      state.saving = false;
      renderCouponModal();
    }
  });
}

async function loadCoupons() {
  state.loading = true;
  state.error = '';
  renderCouponsTable();
  try {
    const data = await fetchAdminCoupons();
    state.coupons = Array.isArray(data.coupons) ? data.coupons : [];
  } catch (err) {
    state.error = err.message || 'Failed to load coupons';
  } finally {
    state.loading = false;
    renderCouponsTable();
  }
}

export function setupAdminShopCouponsEvents() {
  const root = document.getElementById('admin-shop-coupons-root');
  if (!root) return;

  document.getElementById('add-coupon-btn')?.addEventListener('click', () => {
    state.editingCoupon = null;
    state.showModal = true;
    renderCouponModal();
  });

  root.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('.js-edit-coupon');
    if (editBtn) {
      const id = editBtn.getAttribute('data-id');
      state.editingCoupon = state.coupons.find((c) => c.id === id) || null;
      state.showModal = true;
      renderCouponModal();
      return;
    }

    const toggleBtn = e.target.closest('.js-toggle-coupon');
    if (toggleBtn) {
      const id = toggleBtn.getAttribute('data-id');
      const target = state.coupons.find((c) => c.id === id);
      if (!target) return;
      try {
        await updateAdminCoupon(id, { active: !target.active });
        state.toast = `Coupon ${target.code} ${!target.active ? 'enabled' : 'disabled'}.`;
        await loadCoupons();
      } catch (err) {
        state.error = err.message || 'Failed to update coupon status';
        renderCouponsTable();
      }
      return;
    }

    const delBtn = e.target.closest('.js-delete-coupon');
    if (delBtn) {
      const id = delBtn.getAttribute('data-id');
      const code = delBtn.getAttribute('data-code');
      if (!window.confirm(`Delete coupon "${code}"? This cannot be undone.`)) return;
      try {
        await deleteAdminCoupon(id);
        state.toast = `Coupon ${code} deleted.`;
        await loadCoupons();
      } catch (err) {
        state.error = err.message || 'Failed to delete coupon';
        renderCouponsTable();
      }
    }
  });

  loadCoupons();
}
