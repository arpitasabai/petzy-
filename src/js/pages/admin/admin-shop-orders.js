/* PETZY Admin — Order Management */
import { fetchAdminOrders, updateAdminOrder } from '../../services/admin-shop-api.js';

const ORDER_STATUSES = [
  'Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

let state = {
  orders: [],
  total: 0,
  search: '',
  status: '',
  paymentStatus: '',
  startDate: '',
  endDate: '',
  selectedOrder: null,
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

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function statusBadgeClass(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'delivered' || s === 'paid') return 'badge-success';
  if (s === 'cancelled' || s === 'failed') return 'badge-danger';
  if (s === 'refunded' || s === 'pending' || s === 'placed') return 'badge-warning';
  return 'badge-info';
}

export function renderAdminShopOrders() {
  return `
    <div id="admin-shop-orders-root" class="admin-shop-module">
      <div class="admin-toolbar-row">
        <div class="admin-toolbar-filters">
          <input type="search" id="order-search-input" class="admin-input" placeholder="Search Order ID or Customer..." value="${esc(state.search)}" />
          <select id="order-status-filter" class="admin-select">
            <option value="">All Order Statuses</option>
            ${ORDER_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select id="order-payment-filter" class="admin-select">
            <option value="">All Payment Statuses</option>
            ${PAYMENT_STATUSES.map((p) => `<option value="${p}" ${state.paymentStatus === p ? 'selected' : ''}>${p.toUpperCase()}</option>`).join('')}
          </select>
          <input type="date" id="order-start-date" class="admin-input" value="${esc(state.startDate)}" title="Start Date" />
          <input type="date" id="order-end-date" class="admin-input" value="${esc(state.endDate)}" title="End Date" />
        </div>
        <button type="button" id="order-refresh-btn" class="admin-btn admin-btn-secondary">
          <i class="fa-solid fa-rotate"></i> Refresh
        </button>
      </div>
      <div id="admin-orders-content">
        <div class="admin-loading-state">Loading orders...</div>
      </div>
      <div id="admin-order-modal-host"></div>
    </div>
  `;
}

function renderOrdersTable() {
  const host = document.getElementById('admin-orders-content');
  if (!host) return;

  if (state.loading) {
    host.innerHTML = `<div class="admin-loading-state">Loading orders...</div>`;
    return;
  }

  if (state.error) {
    host.innerHTML = `<div class="admin-error-banner">${esc(state.error)}</div>`;
    return;
  }

  const toastHtml = state.toast
    ? `<div class="admin-success-banner">${esc(state.toast)}</div>`
    : '';

  if (!state.orders.length) {
    host.innerHTML = `
      ${toastHtml}
      <div class="admin-panel-card">
        <div class="admin-empty-state">No customer orders match the selected filters.</div>
      </div>
    `;
    return;
  }

  host.innerHTML = `
    ${toastHtml}
    <div class="admin-panel-card">
      <div class="admin-panel-header">
        <h3>Customer Orders (${state.total})</h3>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Date</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Order Status</th>
              <th>Courier / Tracking</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${state.orders
              .map((o) => {
                const itemCount = Array.isArray(o.items)
                  ? o.items.reduce((sum, it) => sum + Number(it.quantity || 1), 0)
                  : 0;
                const customerName = o.customerName || o.address?.fullName || 'Customer';
                const trackingInfo = o.trackingNumber
                  ? `${esc(o.courier || 'Courier')} • ${esc(o.trackingNumber)}`
                  : '—';
                return `
                  <tr>
                    <td><strong>${esc(o.id)}</strong></td>
                    <td>
                      <div>${esc(customerName)}</div>
                      <small class="admin-muted">${esc(o.customerEmail || o.address?.phone || '')}</small>
                    </td>
                    <td>${esc(formatDate(o.createdAt))}</td>
                    <td>${itemCount} item${itemCount === 1 ? '' : 's'}</td>
                    <td><strong>${formatInr(o.total)}</strong></td>
                    <td>
                      <div>${esc(String(o.paymentMethod || 'cod').toUpperCase())}</div>
                      <span class="admin-status-badge ${statusBadgeClass(o.paymentStatus)}">${esc(o.paymentStatus || 'pending')}</span>
                    </td>
                    <td>
                      <span class="admin-status-badge ${statusBadgeClass(o.status)}">${esc(o.status || 'Placed')}</span>
                    </td>
                    <td><small>${trackingInfo}</small></td>
                    <td>
                      <button type="button" class="admin-btn admin-btn-sm admin-btn-primary js-view-order" data-order-id="${esc(o.id)}">
                        Manage
                      </button>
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

function renderOrderModal() {
  const modalHost = document.getElementById('admin-order-modal-host');
  if (!modalHost) return;
  const o = state.selectedOrder;
  if (!o) {
    modalHost.innerHTML = '';
    return;
  }

  const addr = o.address || {};
  const history = Array.isArray(o.statusHistory) ? o.statusHistory : [];
  const items = Array.isArray(o.items) ? o.items : [];

  modalHost.innerHTML = `
    <div class="admin-modal-backdrop" id="order-modal-backdrop">
      <div class="admin-modal-card admin-modal-lg">
        <div class="admin-modal-header">
          <div>
            <h3>Order ${esc(o.id)}</h3>
            <small class="admin-muted">Placed on ${esc(formatDate(o.createdAt))}</small>
          </div>
          <button type="button" class="admin-modal-close" id="close-order-modal">&times;</button>
        </div>
        <div class="admin-modal-body">
          <div class="admin-split-grid">
            <div class="admin-panel-card">
              <h4>Customer & Delivery Address</h4>
              <p><strong>${esc(o.customerName || addr.fullName || 'Customer')}</strong></p>
              <p>${esc(o.customerEmail || '')} ${addr.phone ? `• ${esc(addr.phone)}` : ''}</p>
              <p class="admin-muted">
                ${esc(addr.line1 || '')}${addr.line2 ? `, ${esc(addr.line2)}` : ''}<br/>
                ${esc(addr.city || '')}${addr.state ? `, ${esc(addr.state)}` : ''} ${esc(addr.pincode || '')}
              </p>
              <p><strong>Delivery Option:</strong> ${esc(o.deliveryOption || 'Standard')}</p>
              <p><strong>Payment:</strong> ${esc(String(o.paymentMethod || 'cod').toUpperCase())} (${esc(o.paymentStatus || 'pending')})</p>
              ${o.couponCode ? `<p><strong>Coupon:</strong> ${esc(o.couponCode)} (-${formatInr(o.discount || 0)})</p>` : ''}
            </div>

            <form id="admin-order-update-form" class="admin-panel-card">
              <h4>Fulfillment & Status</h4>
              <div class="admin-form-grid">
                <label>
                  <span>Order Status</span>
                  <select id="modal-order-status" class="admin-select">
                    ${ORDER_STATUSES.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </label>
                <label>
                  <span>Payment Status</span>
                  <select id="modal-payment-status" class="admin-select">
                    ${PAYMENT_STATUSES.map((p) => `<option value="${p}" ${o.paymentStatus === p ? 'selected' : ''}>${p.toUpperCase()}</option>`).join('')}
                  </select>
                </label>
                <label>
                  <span>Courier Partner</span>
                  <input type="text" id="modal-order-courier" class="admin-input" placeholder="e.g. Delhivery, BlueDart" value="${esc(o.courier || '')}" />
                </label>
                <label>
                  <span>Tracking Number</span>
                  <input type="text" id="modal-order-tracking" class="admin-input" placeholder="e.g. TRK9823412" value="${esc(o.trackingNumber || '')}" />
                </label>
              </div>
              <label style="display:block; margin-top: 10px;">
                <span>Status / Refund Note</span>
                <input type="text" id="modal-order-note" class="admin-input" placeholder="Optional note for order history" />
              </label>
              <div class="admin-modal-actions" style="margin-top: 14px;">
                <button type="submit" class="admin-btn admin-btn-primary" ${state.saving ? 'disabled' : ''}>
                  ${state.saving ? 'Saving...' : 'Save Order Update'}
                </button>
                ${
                  o.status !== 'Cancelled'
                    ? `<button type="button" id="modal-cancel-refund-btn" class="admin-btn admin-btn-danger" ${state.saving ? 'disabled' : ''}>
                        Cancel & ${o.paymentStatus === 'paid' ? 'Refund' : 'Restore Stock'}
                      </button>`
                    : ''
                }
              </div>
            </form>
          </div>

          <div class="admin-panel-card" style="margin-top: 16px;">
            <h4>Order Items</h4>
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Variant</th>
                    <th>Unit Price</th>
                    <th>Qty</th>
                    <th>Line Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${items
                    .map(
                      (it) => `
                    <tr>
                      <td>
                        <div style="display:flex; align-items:center; gap:10px;">
                          ${it.image ? `<img src="${esc(it.image)}" alt="" style="width:36px; height:36px; object-fit:contain; border-radius:6px; background:#fff;" />` : ''}
                          <div>
                            <strong>${esc(it.name || it.productId)}</strong>
                            <div class="admin-muted" style="font-size:12px;">${esc(it.brand || '')}</div>
                          </div>
                        </div>
                      </td>
                      <td>${esc(it.variantLabel || 'Standard')}</td>
                      <td>${formatInr(it.price)}</td>
                      <td>${Number(it.quantity || 1)}</td>
                      <td><strong>${formatInr(Number(it.price || 0) * Number(it.quantity || 1))}</strong></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
            <div style="text-align:right; margin-top:10px;">
              <span>Subtotal: ${formatInr(o.subtotal)}</span> &nbsp;|&nbsp;
              <span>Shipping: ${formatInr(o.shippingFee)}</span> &nbsp;|&nbsp;
              <span>Discount: -${formatInr(o.discount)}</span> &nbsp;|&nbsp;
              <strong>Total: ${formatInr(o.total)}</strong>
            </div>
          </div>

          <div class="admin-panel-card" style="margin-top: 16px;">
            <h4>Status History</h4>
            ${
              history.length
                ? `<ul class="admin-history-list">
                    ${history
                      .map(
                        (h) => `<li><strong>${esc(h.status)}</strong> — ${esc(formatDate(h.at))} ${h.note ? `<span class="admin-muted">(${esc(h.note)})</span>` : ''}</li>`
                      )
                      .join('')}
                  </ul>`
                : '<p class="admin-muted">No status updates recorded yet.</p>'
            }
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('close-order-modal')?.addEventListener('click', () => {
    state.selectedOrder = null;
    renderOrderModal();
  });

  document.getElementById('order-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'order-modal-backdrop') {
      state.selectedOrder = null;
      renderOrderModal();
    }
  });

  document.getElementById('admin-order-update-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = document.getElementById('modal-order-status')?.value;
    const paymentStatus = document.getElementById('modal-payment-status')?.value;
    const courier = document.getElementById('modal-order-courier')?.value?.trim() || '';
    const trackingNumber = document.getElementById('modal-order-tracking')?.value?.trim() || '';
    const note = document.getElementById('modal-order-note')?.value?.trim() || '';

    await saveOrderUpdate(o.id, { status, paymentStatus, courier, trackingNumber, note });
  });

  document.getElementById('modal-cancel-refund-btn')?.addEventListener('click', async () => {
    if (!window.confirm(`Cancel order ${o.id} and restore inventory stock?`)) return;
    const nextPaymentStatus = o.paymentStatus === 'paid' ? 'refunded' : o.paymentStatus;
    await saveOrderUpdate(o.id, {
      status: 'Cancelled',
      paymentStatus: nextPaymentStatus,
      note: 'Cancelled by Admin'
    });
  });
}

async function saveOrderUpdate(orderId, payload) {
  state.saving = true;
  state.error = '';
  renderOrderModal();
  try {
    const res = await updateAdminOrder(orderId, payload);
    state.selectedOrder = res.order || null;
    state.toast = `Order ${orderId} updated successfully.`;
    await loadOrders();
    window.dispatchEvent(new CustomEvent('petzy:admin-shop-updated'));
  } catch (err) {
    state.error = err.message || 'Failed to update order';
    renderOrdersTable();
  } finally {
    state.saving = false;
    renderOrderModal();
  }
}

async function loadOrders() {
  state.loading = true;
  state.error = '';
  renderOrdersTable();
  try {
    const data = await fetchAdminOrders({
      search: state.search,
      status: state.status,
      paymentStatus: state.paymentStatus,
      startDate: state.startDate,
      endDate: state.endDate
    });
    state.orders = Array.isArray(data.orders) ? data.orders : [];
    state.total = data.total ?? state.orders.length;
  } catch (err) {
    state.error = err.message || 'Failed to load orders';
  } finally {
    state.loading = false;
    renderOrdersTable();
  }
}

export function setupAdminShopOrdersEvents() {
  const root = document.getElementById('admin-shop-orders-root');
  if (!root) return;

  const searchInput = document.getElementById('order-search-input');
  const statusSelect = document.getElementById('order-status-filter');
  const paymentSelect = document.getElementById('order-payment-filter');
  const startInput = document.getElementById('order-start-date');
  const endInput = document.getElementById('order-end-date');
  const refreshBtn = document.getElementById('order-refresh-btn');

  let searchTimer = null;
  searchInput?.addEventListener('input', (e) => {
    state.search = e.target.value.trim();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadOrders, 250);
  });

  statusSelect?.addEventListener('change', (e) => {
    state.status = e.target.value;
    loadOrders();
  });

  paymentSelect?.addEventListener('change', (e) => {
    state.paymentStatus = e.target.value;
    loadOrders();
  });

  startInput?.addEventListener('change', (e) => {
    state.startDate = e.target.value;
    loadOrders();
  });

  endInput?.addEventListener('change', (e) => {
    state.endDate = e.target.value;
    loadOrders();
  });

  refreshBtn?.addEventListener('click', () => {
    state.toast = '';
    loadOrders();
  });

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-view-order');
    if (!btn) return;
    const orderId = btn.getAttribute('data-order-id');
    state.selectedOrder = state.orders.find((o) => o.id === orderId) || null;
    renderOrderModal();
  });

  loadOrders();
}
