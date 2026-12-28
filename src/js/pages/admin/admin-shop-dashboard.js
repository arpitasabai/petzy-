/* PETZY Admin Pet Shop Dashboard Overview */
import { fetchAdminAnalytics } from '../../services/admin-shop-api.js';
import { getAllRegisteredCustomers } from '../../services/auth.js';
import { formatINR } from '../../pet-shop/components/shop-cards.js';

export function renderAdminShopDashboard() {
  return `
    <div id="admin-shop-dashboard-root">
      <div class="admin-panel-card" style="text-align:center; padding: 3rem;">
        <i class="fa-solid fa-spinner fa-spin" style="font-size:2rem;color:var(--color-forest-green);"></i>
        <p style="margin-top:0.75rem;">Loading live Pet Shop analytics from database...</p>
      </div>
    </div>
  `;
}

export async function setupAdminShopDashboardEvents() {
  const root = document.getElementById('admin-shop-dashboard-root');
  if (!root) return;

  try {
    const data = await fetchAdminAnalytics({ range: 'all' });
    const customersCount = getAllRegisteredCustomers().length;
    const maxSeriesRev = Math.max(1, ...(data.revenueSeries || []).map((s) => s.revenue));

    root.innerHTML = `
      <!-- KPI Cards -->
      <div class="admin-kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));">
        <div class="admin-kpi-card">
          <div class="admin-kpi-icon" style="background: #EEF5EC; color: #174A3A;"><i class="fa-solid fa-indian-rupee-sign"></i></div>
          <div>
            <span class="admin-kpi-label">Total Shop Revenue</span>
            <h3 class="admin-kpi-value">${formatINR(data.totalRevenue)}</h3>
          </div>
        </div>
        <div class="admin-kpi-card">
          <div class="admin-kpi-icon" style="background: #FDECE8; color: #E47764;"><i class="fa-solid fa-box"></i></div>
          <div>
            <span class="admin-kpi-label">Total Orders</span>
            <h3 class="admin-kpi-value">${data.totalOrders}</h3>
          </div>
        </div>
        <div class="admin-kpi-card">
          <div class="admin-kpi-icon" style="background: #FCF5DC; color: #B88B1D;"><i class="fa-solid fa-cubes"></i></div>
          <div>
            <span class="admin-kpi-label">Total Products</span>
            <h3 class="admin-kpi-value">${data.totalProducts}</h3>
          </div>
        </div>
        <div class="admin-kpi-card">
          <div class="admin-kpi-icon" style="background: #E8F4FA; color: #1D6FA5;"><i class="fa-solid fa-users"></i></div>
          <div>
            <span class="admin-kpi-label">Registered Customers</span>
            <h3 class="admin-kpi-value">${customersCount}</h3>
          </div>
        </div>
        <div class="admin-kpi-card">
          <div class="admin-kpi-icon" style="background: #FDEDEC; color: #C0392B;"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <div>
            <span class="admin-kpi-label">Low Stock Products</span>
            <h3 class="admin-kpi-value">${data.lowStockCount}</h3>
          </div>
        </div>
      </div>

      <!-- Charts & Revenue Overview -->
      <div class="admin-split-grid" style="margin-top: 1.5rem;">
        <div class="admin-panel-card">
          <h3 style="margin-bottom: 1rem;"><i class="fa-solid fa-chart-column" style="color:var(--color-soft-coral);margin-right:0.4rem;"></i> Revenue Overview</h3>
          ${
            data.revenueSeries.length === 0
              ? '<p style="color:var(--color-charcoal-muted);">No completed orders yet. Revenue bars will appear as orders are placed.</p>'
              : `
            <div class="admin-bar-chart">
              ${data.revenueSeries
                .slice(-8)
                .map((pt) => {
                  const pct = Math.max(8, Math.round((pt.revenue / maxSeriesRev) * 100));
                  return `
                  <div class="admin-bar-col">
                    <span class="admin-bar-val">${formatINR(pt.revenue)}</span>
                    <div class="admin-bar-track"><div class="admin-bar-fill" style="height:${pct}%;"></div></div>
                    <span class="admin-bar-lbl">${pt.date.slice(5)}</span>
                  </div>
                `;
                })
                .join('')}
            </div>
          `
          }
        </div>

        <div class="admin-panel-card">
          <h3 style="margin-bottom: 1rem;"><i class="fa-solid fa-fire" style="color:var(--color-soft-coral);margin-right:0.4rem;"></i> Best-Selling Products</h3>
          ${
            data.bestSellingProducts.length === 0
              ? '<p style="color:var(--color-charcoal-muted);">No product sales recorded yet.</p>'
              : `
            <div class="admin-mini-list">
              ${data.bestSellingProducts
                .map(
                  (p) => `
                <div class="admin-mini-row">
                  <div>
                    <strong>${p.name}</strong>
                    <span style="display:block;font-size:0.78rem;color:#7E938A;">${p.brand} • ${p.category}</span>
                  </div>
                  <div style="text-align:right;">
                    <strong>${p.unitsSold} sold</strong>
                    <span style="display:block;font-size:0.78rem;color:#234D3C;">${formatINR(p.revenue)}</span>
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          `
          }
        </div>
      </div>

      <!-- Recent Orders & Low Stock Alerts -->
      <div class="admin-split-grid" style="margin-top: 1.5rem;">
        <div class="admin-panel-card">
          <h3 style="margin-bottom: 1rem;">Recent Orders</h3>
          ${
            data.recentOrders.length === 0
              ? '<p style="color:var(--color-charcoal-muted);">No orders placed yet.</p>'
              : `
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead><tr><th>Order ID</th><th>Customer</th><th>Status</th><th>Total</th></tr></thead>
                <tbody>
                  ${data.recentOrders
                    .map(
                      (o) => `
                    <tr>
                      <td><strong>${o.id}</strong></td>
                      <td>${o.customerName || o.customerEmail || 'Customer'}</td>
                      <td><span class="admin-status-badge">${o.status}</span></td>
                      <td><strong>${formatINR(o.pricing?.totalAmount || 0)}</strong></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
          }
        </div>

        <div class="admin-panel-card">
          <h3 style="margin-bottom: 1rem;">Low Stock Alerts</h3>
          ${
            data.lowStockProducts.length === 0
              ? '<p style="color:#234D3C;"><i class="fa-solid fa-circle-check"></i> All active products are well-stocked.</p>'
              : `
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead><tr><th>Product</th><th>SKU</th><th>Stock</th></tr></thead>
                <tbody>
                  ${data.lowStockProducts
                    .slice(0, 6)
                    .map(
                      (p) => `
                    <tr>
                      <td><strong>${p.name}</strong></td>
                      <td>${p.sku || '-'}</td>
                      <td><span class="admin-status-badge danger">${p.stockQuantity} left</span></td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
          }
        </div>
      </div>
    `;
  } catch (err) {
    root.innerHTML = `<div class="admin-panel-card"><p style="color:#C0392B;">Error loading dashboard: ${err.message}</p></div>`;
  }
}
