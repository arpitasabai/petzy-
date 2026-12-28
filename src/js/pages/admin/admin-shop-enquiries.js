/* PETZY Admin — Enquiries Management */
import {
  fetchAdminEnquiries,
  fetchAdminEnquiryById,
  updateAdminEnquiryStatus,
  addAdminEnquiryNote,
  recordAdminEnquiryResponse,
  deleteAdminEnquiry
} from '../../services/admin-shop-api.js';
import { showToast } from '../../components/toast.js';

const ENQUIRY_STATUSES = ['New', 'In Progress', 'Replied', 'Resolved'];
const ENQUIRY_CATEGORIES = [
  'General Enquiry',
  'Pet Shop Order',
  'Product Question',
  'Returns & Refunds',
  'Veterinary Consultation',
  'Vaccination & Immunity',
  'Spa & Medical Grooming',
  'Dental Cleaning & Exam',
  'Surgical Consultation',
  'Urgent Emergency Care'
];

let state = {
  enquiries: [],
  counts: { total: 0, newCount: 0, inProgressCount: 0, repliedCount: 0, resolvedCount: 0 },
  total: 0,
  page: 1,
  totalPages: 1,
  q: '',
  status: 'all',
  category: 'all',
  date: '',
  sort: 'newest',
  selectedEnquiry: null,
  loading: true,
  saving: false,
  error: ''
};

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function statusBadgeCls(status) {
  if (status === 'New') return 'badge-danger';
  if (status === 'In Progress') return 'badge-warning';
  if (status === 'Replied') return 'badge-info';
  if (status === 'Resolved') return 'badge-success';
  return 'badge-info';
}

export function renderAdminShopEnquiries() {
  return `
    <div id="admin-shop-enquiries-root" class="admin-shop-module">
      <div id="admin-enquiries-summary-host"></div>

      <div class="admin-toolbar-row">
        <div class="admin-toolbar-filters">
          <input type="search" id="enq-search-input" class="admin-input" placeholder="Search ID, customer, email, subject..." value="${esc(state.q)}">
          <select id="enq-status-filter" class="admin-select">
            <option value="all">All Statuses</option>
            ${ENQUIRY_STATUSES.map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <select id="enq-category-filter" class="admin-select">
            <option value="all">All Categories</option>
            ${ENQUIRY_CATEGORIES.map((c) => `<option value="${c}" ${state.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
          <input type="date" id="enq-date-filter" class="admin-input" value="${esc(state.date)}" title="Filter by submission date">
          <select id="enq-sort-select" class="admin-select">
            <option value="newest" ${state.sort === 'newest' ? 'selected' : ''}>Newest First</option>
            <option value="oldest" ${state.sort === 'oldest' ? 'selected' : ''}>Oldest First</option>
          </select>
        </div>
        <button type="button" id="enq-refresh-btn" class="admin-btn admin-btn-secondary">
          <i class="fa-solid fa-rotate"></i> Refresh
        </button>
      </div>

      <div id="admin-enquiries-table-host">
        <div class="admin-loading-state">Loading enquiries...</div>
      </div>

      <div id="admin-enquiry-modal-host"></div>
    </div>
  `;
}

function renderSummaryCards() {
  const host = document.getElementById('admin-enquiries-summary-host');
  if (!host) return;
  const c = state.counts || {};
  host.innerHTML = `
    <div class="admin-kpi-grid">
      <div class="admin-kpi-card">
        <span class="admin-kpi-label">Total Enquiries</span>
        <strong class="admin-kpi-value">${Number(c.total || 0)}</strong>
      </div>
      <div class="admin-kpi-card" style="${c.newCount > 0 ? 'border-color:#f7c4c0;background:#fff8f7;' : ''}">
        <span class="admin-kpi-label">New Enquiries</span>
        <strong class="admin-kpi-value" style="color:${c.newCount > 0 ? '#b42318' : 'var(--color-forest-green)'};">${Number(c.newCount || 0)}</strong>
      </div>
      <div class="admin-kpi-card">
        <span class="admin-kpi-label">In Progress</span>
        <strong class="admin-kpi-value">${Number(c.inProgressCount || 0)}</strong>
      </div>
      <div class="admin-kpi-card">
        <span class="admin-kpi-label">Replied</span>
        <strong class="admin-kpi-value">${Number(c.repliedCount || 0)}</strong>
      </div>
      <div class="admin-kpi-card">
        <span class="admin-kpi-label">Resolved</span>
        <strong class="admin-kpi-value">${Number(c.resolvedCount || 0)}</strong>
      </div>
    </div>
  `;
}

function renderTable() {
  const host = document.getElementById('admin-enquiries-table-host');
  if (!host) return;

  if (state.loading) {
    host.innerHTML = `<div class="admin-loading-state">Loading enquiries...</div>`;
    return;
  }
  if (state.error) {
    host.innerHTML = `<div class="admin-error-banner">${esc(state.error)}</div>`;
    return;
  }
  if (!state.enquiries.length) {
    host.innerHTML = `
      <div class="admin-panel-card">
        <div class="admin-empty-state">No enquiries match the selected filters.</div>
      </div>
    `;
    return;
  }

  host.innerHTML = `
    <div class="admin-panel-card">
      <div class="admin-panel-header">
        <h3>Customer Enquiries (${state.total})</h3>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Enquiry ID</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Subject</th>
              <th>Category</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${state.enquiries
              .map((e) => {
                const isNew = e.status === 'New';
                return `
                  <tr style="${isNew ? 'background:#fff9f6;font-weight:600;' : ''}">
                    <td>
                      <strong>${esc(e.id)}</strong>
                      ${isNew ? '<span class="admin-status-badge badge-danger" style="margin-left:4px;">UNREAD</span>' : ''}
                    </td>
                    <td>
                      <div>${esc(e.customerName)}</div>
                      <small class="admin-muted">${esc(e.email)}</small>
                    </td>
                    <td><small>${esc(e.phone)}</small></td>
                    <td>
                      <div>${esc(e.subject)}</div>
                      ${e.orderId ? `<small class="admin-muted">Order: ${esc(e.orderId)}</small>` : ''}
                    </td>
                    <td><small>${esc(e.category)}</small></td>
                    <td><small>${esc(formatDate(e.createdAt))}</small></td>
                    <td><span class="admin-status-badge ${statusBadgeCls(e.status)}">${esc(e.status)}</span></td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="admin-btn admin-btn-sm admin-btn-primary js-view-enq" data-id="${esc(e.id)}">View</button>
                        <button type="button" class="admin-btn admin-btn-sm admin-btn-danger js-del-enq" data-id="${esc(e.id)}">Delete</button>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
      <div class="admin-pagination-row">
        <span class="admin-muted">Page ${state.page} of ${state.totalPages} (${state.total} total)</span>
        <div style="display:flex;gap:6px;">
          <button type="button" id="enq-prev-page" class="admin-btn admin-btn-sm admin-btn-secondary" ${state.page <= 1 ? 'disabled' : ''}>Previous</button>
          <button type="button" id="enq-next-page" class="admin-btn admin-btn-sm admin-btn-secondary" ${state.page >= state.totalPages ? 'disabled' : ''}>Next</button>
        </div>
      </div>
    </div>
  `;
}

function renderModal() {
  const host = document.getElementById('admin-enquiry-modal-host');
  if (!host) return;
  const e = state.selectedEnquiry;
  if (!e) {
    host.innerHTML = '';
    return;
  }

  const notes = Array.isArray(e.internalNotes) ? e.internalNotes : [];
  const responses = Array.isArray(e.responses) ? e.responses : [];
  const mailtoSubject = encodeURIComponent(`Re: ${e.subject || 'Your PETZY Enquiry'} (${e.id})`);

  host.innerHTML = `
    <div class="admin-modal-backdrop" id="enq-modal-backdrop">
      <div class="admin-prod-modal-card" role="dialog" aria-modal="true">
        <div class="admin-prod-modal-header">
          <div>
            <h3>Enquiry ${esc(e.id)}</h3>
            <p class="admin-prod-modal-sub">
              Submitted ${esc(formatDate(e.createdAt))} • Category: <strong>${esc(e.category)}</strong>
              ${e.orderId ? ` • Order ID: <strong>${esc(e.orderId)}</strong>` : ''}
            </p>
          </div>
          <button type="button" id="close-enq-modal" class="admin-prod-close-btn" aria-label="Close">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div class="admin-prod-modal-body">
          <!-- Customer Info & Message -->
          <div class="admin-prod-section">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.85rem;">
              <div>
                <strong style="font-size:1.05rem;color:var(--color-forest-green);">${esc(e.customerName)}</strong>
                <div class="admin-muted" style="font-size:0.85rem;">
                  <i class="fa-solid fa-envelope"></i> ${esc(e.email)} &nbsp;|&nbsp;
                  <i class="fa-solid fa-phone"></i> ${esc(e.phone)}
                </div>
              </div>
              <span class="admin-status-badge ${statusBadgeCls(e.status)}">${esc(e.status)}</span>
            </div>

            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-bottom:1rem;">
              <a href="mailto:${esc(e.email)}?subject=${mailtoSubject}" class="admin-btn admin-btn-sm admin-btn-secondary">
                <i class="fa-solid fa-envelope"></i> Open Email Client
              </a>
              <button type="button" id="enq-copy-email" class="admin-btn admin-btn-sm admin-btn-secondary" data-copy="${esc(e.email)}">
                <i class="fa-regular fa-copy"></i> Copy Email
              </button>
              <a href="tel:${esc(e.phone)}" class="admin-btn admin-btn-sm admin-btn-secondary">
                <i class="fa-solid fa-phone"></i> Call Customer
              </a>
              <button type="button" id="enq-copy-phone" class="admin-btn admin-btn-sm admin-btn-secondary" data-copy="${esc(e.phone)}">
                <i class="fa-regular fa-copy"></i> Copy Phone
              </button>
            </div>

            <div style="background:#fff9f2;border:1px solid var(--color-border);border-radius:10px;padding:0.9rem 1rem;">
              <div style="font-weight:700;color:var(--color-forest-green);margin-bottom:0.35rem;">Subject: ${esc(e.subject)}</div>
              <div style="white-space:pre-wrap;font-size:0.9rem;line-height:1.5;color:var(--color-charcoal);">${esc(e.message)}</div>
            </div>

            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:1rem;align-items:center;">
              <span style="font-size:0.8rem;font-weight:700;color:var(--color-charcoal-muted);">Set Status:</span>
              ${ENQUIRY_STATUSES.map(
                (st) => `
                <button type="button" class="admin-btn admin-btn-sm ${e.status === st ? 'admin-btn-primary' : 'admin-btn-secondary'} js-set-enq-status" data-status="${st}" ${state.saving ? 'disabled' : ''}>
                  ${e.status === 'Resolved' && st !== 'Resolved' ? `Reopen as ${st}` : st}
                </button>
              `
              ).join('')}
            </div>
          </div>

          <div class="admin-split-grid">
            <!-- Private Internal Notes -->
            <div class="admin-prod-section">
              <h4 class="admin-prod-section-title">
                <i class="fa-solid fa-lock"></i>
                <span>Private Internal Notes (Admin Only)</span>
              </h4>
              <form id="enq-add-note-form" style="display:flex;flex-direction:column;gap:0.55rem;margin-bottom:0.85rem;">
                <textarea id="enq-note-input" class="admin-prod-textarea" rows="2" placeholder="Add a private note (never shown to customers)..." required></textarea>
                <button type="submit" class="admin-btn admin-btn-secondary" style="align-self:flex-start;" ${state.saving ? 'disabled' : ''}>
                  <i class="fa-solid fa-note-sticky"></i> Add Internal Note
                </button>
              </form>
              ${
                notes.length
                  ? `<ul class="admin-history-list">
                      ${notes
                        .map(
                          (n) => `
                        <li>
                          <div>${esc(n.note)}</div>
                          <small class="admin-muted">${esc(n.adminEmail)} • ${esc(formatDate(n.createdAt))}</small>
                        </li>
                      `
                        )
                        .join('')}
                    </ul>`
                  : `<p class="admin-muted" style="font-size:0.84rem;margin:0;">No internal notes yet.</p>`
              }
            </div>

            <!-- Record Customer Response -->
            <div class="admin-prod-section">
              <h4 class="admin-prod-section-title">
                <i class="fa-solid fa-reply"></i>
                <span>Record Customer Response</span>
              </h4>
              <p class="admin-muted" style="font-size:0.78rem;margin:0 0 0.65rem;">
                Use "Open Email Client" or "Call Customer" above to reach the customer, then log the response summary here.
              </p>
              <form id="enq-add-resp-form" style="display:flex;flex-direction:column;gap:0.55rem;margin-bottom:0.85rem;">
                <select id="enq-resp-channel" class="admin-prod-input">
                  <option value="Email (Manual)">Email (Manual)</option>
                  <option value="Phone Call">Phone Call</option>
                  <option value="WhatsApp / SMS">WhatsApp / SMS</option>
                </select>
                <textarea id="enq-resp-input" class="admin-prod-textarea" rows="2" placeholder="Summary of response sent to customer..." required></textarea>
                <button type="submit" class="admin-btn admin-btn-primary" style="align-self:flex-start;" ${state.saving ? 'disabled' : ''}>
                  <i class="fa-solid fa-check"></i> Record Response &amp; Mark Replied
                </button>
              </form>
              ${
                responses.length
                  ? `<ul class="admin-history-list">
                      ${responses
                        .map(
                          (r) => `
                        <li>
                          <div><span class="admin-status-badge badge-info">${esc(r.channel)}</span> ${esc(r.message)}</div>
                          <small class="admin-muted">${esc(r.adminEmail)} • ${esc(formatDate(r.sentAt))}</small>
                        </li>
                      `
                        )
                        .join('')}
                    </ul>`
                  : `<p class="admin-muted" style="font-size:0.84rem;margin:0;">No responses recorded yet.</p>`
              }
            </div>
          </div>
        </div>

        <div class="admin-prod-modal-footer">
          <button type="button" id="modal-del-enq-btn" class="admin-btn admin-btn-danger admin-prod-footer-btn">
            <i class="fa-solid fa-trash-can"></i> Delete Enquiry
          </button>
          <button type="button" id="modal-done-enq-btn" class="admin-btn admin-btn-secondary admin-prod-footer-btn">Close</button>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    state.selectedEnquiry = null;
    renderModal();
  };

  document.getElementById('close-enq-modal')?.addEventListener('click', close);
  document.getElementById('modal-done-enq-btn')?.addEventListener('click', close);
  document.getElementById('enq-modal-backdrop')?.addEventListener('click', (ev) => {
    if (ev.target.id === 'enq-modal-backdrop') close();
  });

  [document.getElementById('enq-copy-email'), document.getElementById('enq-copy-phone')].forEach((btn) => {
    btn?.addEventListener('click', async () => {
      const txt = btn.getAttribute('data-copy') || '';
      try {
        await navigator.clipboard.writeText(txt);
        showToast(`Copied: ${txt}`, 'sage', 'fa-regular fa-copy');
      } catch {
        showToast(txt, 'sage', 'fa-regular fa-copy');
      }
    });
  });

  host.querySelectorAll('.js-set-enq-status').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const nextStatus = btn.getAttribute('data-status');
      state.saving = true;
      renderModal();
      try {
        const res = await updateAdminEnquiryStatus(e.id, nextStatus);
        state.selectedEnquiry = res.enquiry;
        showToast(`Enquiry status updated to ${nextStatus}.`, 'sage', 'fa-solid fa-circle-check');
        await loadEnquiries();
      } catch (err) {
        showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
      } finally {
        state.saving = false;
        renderModal();
      }
    });
  });

  document.getElementById('enq-add-note-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const note = document.getElementById('enq-note-input')?.value.trim();
    if (!note) return;
    state.saving = true;
    renderModal();
    try {
      const res = await addAdminEnquiryNote(e.id, note);
      state.selectedEnquiry = res.enquiry;
      showToast('Internal note added.', 'sage', 'fa-solid fa-note-sticky');
      await loadEnquiries();
    } catch (err) {
      showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
    } finally {
      state.saving = false;
      renderModal();
    }
  });

  document.getElementById('enq-add-resp-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const channel = document.getElementById('enq-resp-channel')?.value || 'Email (Manual)';
    const message = document.getElementById('enq-resp-input')?.value.trim();
    if (!message) return;
    state.saving = true;
    renderModal();
    try {
      const res = await recordAdminEnquiryResponse(e.id, { channel, message, markReplied: true });
      state.selectedEnquiry = res.enquiry;
      showToast('Customer response recorded.', 'sage', 'fa-solid fa-circle-check');
      await loadEnquiries();
    } catch (err) {
      showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
    } finally {
      state.saving = false;
      renderModal();
    }
  });

  document.getElementById('modal-del-enq-btn')?.addEventListener('click', async () => {
    if (!window.confirm(`Delete enquiry ${e.id}? This action cannot be undone.`)) return;
    try {
      await deleteAdminEnquiry(e.id);
      state.selectedEnquiry = null;
      showToast('Enquiry deleted.', 'sage', 'fa-solid fa-trash-can');
      renderModal();
      await loadEnquiries();
    } catch (err) {
      showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
    }
  });
}

async function loadEnquiries() {
  state.loading = true;
  state.error = '';
  renderTable();
  try {
    const data = await fetchAdminEnquiries({
      q: state.q,
      status: state.status,
      category: state.category,
      date: state.date,
      sort: state.sort,
      page: state.page,
      limit: 10
    });
    state.enquiries = Array.isArray(data.enquiries) ? data.enquiries : [];
    state.counts = data.counts || state.counts;
    state.total = data.total ?? state.enquiries.length;
    state.page = data.page || 1;
    state.totalPages = data.totalPages || 1;
    window.dispatchEvent(
      new CustomEvent('petzy:admin-enquiries-updated', { detail: { counts: state.counts } })
    );
  } catch (err) {
    state.error = err.message || 'Failed to load enquiries';
  } finally {
    state.loading = false;
    renderSummaryCards();
    renderTable();
  }
}

export function setupAdminShopEnquiriesEvents() {
  const root = document.getElementById('admin-shop-enquiries-root');
  if (!root) return;

  let qTimer = null;
  document.getElementById('enq-search-input')?.addEventListener('input', (e) => {
    state.q = e.target.value.trim();
    state.page = 1;
    clearTimeout(qTimer);
    qTimer = setTimeout(loadEnquiries, 250);
  });

  document.getElementById('enq-status-filter')?.addEventListener('change', (e) => {
    state.status = e.target.value;
    state.page = 1;
    loadEnquiries();
  });

  document.getElementById('enq-category-filter')?.addEventListener('change', (e) => {
    state.category = e.target.value;
    state.page = 1;
    loadEnquiries();
  });

  document.getElementById('enq-date-filter')?.addEventListener('change', (e) => {
    state.date = e.target.value;
    state.page = 1;
    loadEnquiries();
  });

  document.getElementById('enq-sort-select')?.addEventListener('change', (e) => {
    state.sort = e.target.value;
    state.page = 1;
    loadEnquiries();
  });

  document.getElementById('enq-refresh-btn')?.addEventListener('click', loadEnquiries);

  root.addEventListener('click', async (ev) => {
    const viewBtn = ev.target.closest('.js-view-enq');
    if (viewBtn) {
      const id = viewBtn.getAttribute('data-id');
      try {
        const res = await fetchAdminEnquiryById(id);
        state.selectedEnquiry = res.enquiry;
        renderModal();
      } catch (err) {
        showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
      }
      return;
    }

    const delBtn = ev.target.closest('.js-del-enq');
    if (delBtn) {
      const id = delBtn.getAttribute('data-id');
      if (!window.confirm(`Delete enquiry ${id}?`)) return;
      try {
        await deleteAdminEnquiry(id);
        showToast('Enquiry deleted.', 'sage', 'fa-solid fa-trash-can');
        await loadEnquiries();
      } catch (err) {
        showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
      }
      return;
    }

    if (ev.target.closest('#enq-prev-page') && state.page > 1) {
      state.page -= 1;
      loadEnquiries();
    } else if (ev.target.closest('#enq-next-page') && state.page < state.totalPages) {
      state.page += 1;
      loadEnquiries();
    }
  });

  loadEnquiries();
}
