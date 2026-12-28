/* PETZY Admin — Sales Reports & Analytics */
import { fetchAdminAnalytics, downloadAnalyticsCsv } from '../../services/admin-shop-api.js';

let state = {
  range: 'monthly',
  start: '',
  end: '',
  data: null,
  loading: true,
  error: ''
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

export function renderAdminShopAnalytics() {
  return `
    <div id="admin-shop-analytics-root" class="admin-shop-module">
      <div class="admin-toolbar-row no-print">
        <div class="admin-toolbar-filters">
          <select id="analytics-range-select" class="admin-select">
            <option value="daily" ${state.range === 'daily' ? 'selected' : ''}>Daily</option>
            <option value="weekly" ${state.range === 'weekly' ? 'selected' : ''}>Weekly</option>
            <option value="monthly" ${state.range === 'monthly' ? 'selected' : ''}>Monthly</option>
            <option value="yearly" ${state.range === 'yearly' ? 'selected' : ''}>Yearly</option>
          </select>
          <input type="date" id="analytics-start-date" class="admin-input" value="${esc(state.start)}" title="From Date" />
          <input type="date" id="analytics-end-date" class="admin-input" value="${esc(state.end)}" title="To Date" />
          <button type="button" id="analytics-apply-btn" class="admin-btn admin-btn-secondary">Apply</button>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" id="analytics-export-csv" class="admin-btn admin-btn-secondary">
            <i class="fa-solid fa-file-csv"></i> Export CSV
          </button>
          <button type="button" id="analytics-export-pdf" class="admin-btn admin-btn-primary">
            <i class="fa-solid fa-file-pdf"></i> Export PDF
          </button>
        </div>
      </div>
      <div id="admin-analytics-content">
        <div class="admin-loading-state">Loading sales analytics...</div>
      </div>
    </div>
  `;
}

function renderAnalyticsBody() {
  const host = document.getElementById('admin-analytics-content');
  if (!host) return;

  if (state.loading) {
    host.innerHTML = `<div class="admin-loading-state">Loading sales analytics...</div>`;
    return;
  }

  if (state.error) {
    host.innerHTML = `<div class="admin-error-banner">${esc(state.error)}</div>`;
    return;
  }

  const d = state.data || {};
  const kpis = d.kpis || {};
  const timeline = Array.isArray(d.salesTimeline) ? d.salesTimeline : [];
  const maxRev = Math.max(1, ...timeline.map((t) => Number(t.revenue || 0)));
  const categorySales = Array.isArray(d.categorySales) ? d.categorySales : [];
  const bestSellers = Array.isArray(d.bestSellingProducts) ? d.bestSellingProducts : [];
  const leastSellers = Array.isArray(d.leastSellingProducts) ? d.leastSellingProducts : [];
  const couponPerf = Array.isArray(d.couponPerformance) ? d.couponPerformance : [];

  host.innerHTML = `
    <div class="admin-kpi-grid">
      <div class="admin-kpi-card">
        <span class="admin-kpi-label">Net Revenue</span>
        <strong class="admin-kpi-value">${formatInr(kpis.totalRevenue)}</strong>
        <small class="admin-muted">Excludes cancelled & refunded orders</small>
      </div>
      <div class="admin-kpi-card">
        <span class="admin-kpi-label">Active Orders</span>
        <strong class="admin-kpi-value">${Number(kpis.totalOrders || 0)}</strong>
        <small class="admin-muted">${Number(kpis.cancelledOrders || 0)} cancelled / ${formatInr(kpis.refundedAmount)} refunded</small>
      </div>
      <div class="admin-kpi-card">
        <span class="admin-kpi-label">Products Sold</span>
        <strong class="admin-kpi-value">${Number(kpis.totalProductsSold || 0)}</strong>
        <small class="admin-muted">Total units across non-cancelled orders</small>
      </div>
      <div class="admin-kpi-card">
        <span class="admin-kpi-label">Average Order Value</span>
        <strong class="admin-kpi-value">${formatInr(kpis.averageOrderValue)}</strong>
        <small class="admin-muted">Range: ${esc(String(d.range || state.range).toUpperCase())}</small>
      </div>
    </div>

    <div class="admin-split-grid" style="margin-top:18px;">
      <div class="admin-panel-card">
        <div class="admin-panel-header">
          <h3>Revenue Overview (${esc(String(d.range || state.range).toUpperCase())})</h3>
        </div>
        ${
          timeline.length
            ? `<div class="admin-bar-chart">
                ${timeline
                  .map((pt) => {
                    const pct = Math.max(6, Math.round((Number(pt.revenue || 0) / maxRev) * 100));
                    return `
                      <div class="admin-bar-col">
                        <div class="admin-bar-value">${formatInr(pt.revenue)}</div>
                        <div class="admin-bar-track">
                          <div class="admin-bar-fill" style="height:${pct}%;"></div>
                        </div>
                        <div class="admin-bar-label">${esc(pt.label)}</div>
                        <small class="admin-muted">${Number(pt.orders || 0)} ord</small>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
            : `<div class="admin-empty-state">No revenue data in this date range yet.</div>`
        }
      </div>

      <div class="admin-panel-card">
        <div class="admin-panel-header">
          <h3>Category-Wise Sales</h3>
        </div>
        ${
          categorySales.length
            ? `<div class="admin-table-wrap">
                <table class="admin-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Units Sold</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${categorySales
                      .map(
                        (c) => `
                      <tr>
                        <td><strong>${esc(c.category)}</strong></td>
                        <td>${Number(c.units || 0)}</td>
                        <td><strong>${formatInr(c.revenue)}</strong></td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="admin-empty-state">No category sales recorded yet.</div>`
        }
      </div>
    </div>

    <div class="admin-split-grid" style="margin-top:18px;">
      <div class="admin-panel-card">
        <div class="admin-panel-header">
          <h3>Best-Selling Products</h3>
        </div>
        ${
          bestSellers.length
            ? `<div class="admin-table-wrap">
                <table class="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Units Sold</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${bestSellers
                      .map(
                        (p) => `
                      <tr>
                        <td><strong>${esc(p.name)}</strong><div class="admin-muted" style="font-size:12px;">${esc(p.brand || '')}</div></td>
                        <td>${Number(p.units || 0)}</td>
                        <td><strong>${formatInr(p.revenue)}</strong></td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="admin-empty-state">No product sales yet.</div>`
        }
      </div>

      <div class="admin-panel-card">
        <div class="admin-panel-header">
          <h3>Least-Selling Products</h3>
        </div>
        ${
          leastSellers.length
            ? `<div class="admin-table-wrap">
                <table class="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Units Sold</th>
                      <th>Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${leastSellers
                      .map(
                        (p) => `
                      <tr>
                        <td><strong>${esc(p.name)}</strong><div class="admin-muted" style="font-size:12px;">${esc(p.brand || '')}</div></td>
                        <td>${Number(p.units || 0)}</td>
                        <td>${Number(p.stock ?? 0)}</td>
                      </tr>
                    `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="admin-empty-state">No products available.</div>`
        }
      </div>
    </div>

    <div class="admin-panel-card" style="margin-top:18px;">
      <div class="admin-panel-header">
        <h3>Coupon Performance</h3>
      </div>
      ${
        couponPerf.length
          ? `<div class="admin-table-wrap">
              <table class="admin-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Orders Used</th>
                    <th>Total Discount Given</th>
                    <th>Attributed Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  ${couponPerf
                    .map(
                      (cp) => `
                    <tr>
                      <td><strong>${esc(cp.code)}</strong></td>
                      <td>${Number(cp.usedCount || 0)}</td>
                      <td>${formatInr(cp.discountGiven)}</td>
                      <td><strong>${formatInr(cp.revenueGenerated)}</strong></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
          : `<div class="admin-empty-state">No coupon usage recorded yet.</div>`
      }
    </div>
  `;
}

async function loadAnalytics() {
  state.loading = true;
  state.error = '';
  renderAnalyticsBody();
  try {
    state.data = await fetchAdminAnalytics({
      range: state.range,
      start: state.start,
      end: state.end
    });
  } catch (err) {
    state.error = err.message || 'Failed to load analytics';
  } finally {
    state.loading = false;
    renderAnalyticsBody();
  }
}

export function setupAdminShopAnalyticsEvents() {
  const root = document.getElementById('admin-shop-analytics-root');
  if (!root) return;

  document.getElementById('analytics-range-select')?.addEventListener('change', (e) => {
    state.range = e.target.value;
    loadAnalytics();
  });

  document.getElementById('analytics-apply-btn')?.addEventListener('click', () => {
    state.start = document.getElementById('analytics-start-date')?.value || '';
    state.end = document.getElementById('analytics-end-date')?.value || '';
    loadAnalytics();
  });

  document.getElementById('analytics-export-csv')?.addEventListener('click', async () => {
    try {
      await downloadAnalyticsCsv();
    } catch (err) {
      window.alert(err.message || 'CSV export failed');
    }
  });

  document.getElementById('analytics-export-pdf')?.addEventListener('click', () => {
    window.print();
  });

  loadAnalytics();
}

