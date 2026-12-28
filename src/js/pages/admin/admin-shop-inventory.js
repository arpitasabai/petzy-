/* PETZY Admin Inventory Management & Stock Movements */
import { fetchAdminInventory, updateAdminInventory } from '../../services/admin-shop-api.js';
import { showToast } from '../../components/toast.js';

let invFilter = { q: '', status: 'all' };

export function renderAdminShopInventory() {
  return `<div id="admin-shop-inv-root"><div class="admin-panel-card" style="text-align:center;padding:2.5rem;"><i class="fa-solid fa-spinner fa-spin"></i> Loading inventory...</div></div>`;
}

export async function setupAdminShopInventoryEvents() {
  const root = document.getElementById('admin-shop-inv-root');
  if (!root) return;

  const loadAndRender = async () => {
    try {
      const { products, movements } = await fetchAdminInventory();
      let list = [...products];
      if (invFilter.q) {
        const q = invFilter.q.toLowerCase();
        list = list.filter((p) => p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q));
      }
      if (invFilter.status !== 'all') {
        list = list.filter((p) => (p.availabilityStatus || 'In Stock') === invFilter.status);
      }

      root.innerHTML = `
        <div class="admin-panel-card" style="margin-bottom:1.5rem;">
          <div class="admin-toolbar-row">
            <div class="admin-toolbar-filters">
              <input type="search" id="adm-inv-search" class="form-input" placeholder="Search product or SKU..." value="${invFilter.q}" style="max-width:240px;">
              <select id="adm-inv-status" class="form-input" style="max-width:180px;">
                <option value="all" ${invFilter.status === 'all' ? 'selected' : ''}>All Stock Status</option>
                <option value="In Stock" ${invFilter.status === 'In Stock' ? 'selected' : ''}>In Stock</option>
                <option value="Low Stock" ${invFilter.status === 'Low Stock' ? 'selected' : ''}>Low Stock</option>
                <option value="Out of Stock" ${invFilter.status === 'Out of Stock' ? 'selected' : ''}>Out of Stock</option>
              </select>
            </div>
          </div>

          <div class="admin-table-wrap" style="margin-top:1rem;">
            <table class="admin-table">
              <thead>
                <tr><th>Product</th><th>SKU</th><th>Status</th><th>Stock Qty</th><th>Low-Stock Threshold</th><th>Update</th></tr>
              </thead>
              <tbody>
                ${list
                  .map((p) => {
                    const st = p.availabilityStatus || 'In Stock';
                    const badgeCls = st === 'Out of Stock' ? 'danger' : st === 'Low Stock' ? 'warning' : '';
                    return `
                    <tr data-inv-row="${p.id}">
                      <td><strong>${p.name}</strong><br><small style="color:#7E938A;">${p.brand}</small></td>
                      <td><code>${p.sku || '-'}</code></td>
                      <td><span class="admin-status-badge ${badgeCls}">${st}</span></td>
                      <td><input type="number" class="form-input inv-qty-input" min="0" value="${p.stockQuantity ?? 0}" style="width:86px;padding:0.35rem 0.5rem;"></td>
                      <td><input type="number" class="form-input inv-thresh-input" min="1" value="${p.lowStockThreshold ?? 5}" style="width:86px;padding:0.35rem 0.5rem;"></td>
                      <td><button type="button" class="btn btn-teal inv-save-btn" style="padding:0.4rem 0.85rem;font-size:0.8rem;">Save</button></td>
                    </tr>
                  `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="admin-panel-card">
          <h3 style="margin-bottom:1rem;"><i class="fa-solid fa-clock-rotate-left" style="margin-right:0.4rem;color:var(--color-forest-green);"></i> Stock Movement History</h3>
          ${
            movements.length === 0
              ? '<p style="color:var(--color-charcoal-muted);">No stock movements recorded yet.</p>'
              : `
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead><tr><th>Time</th><th>Product</th><th>Change</th><th>New Stock</th><th>Reason</th><th>Actor</th></tr></thead>
                <tbody>
                  ${movements
                    .slice(0, 20)
                    .map(
                      (m) => `
                    <tr>
                      <td style="font-size:0.8rem;">${new Date(m.timestamp).toLocaleString('en-IN')}</td>
                      <td><strong>${m.productName}</strong></td>
                      <td><span style="font-weight:700;color:${m.change >= 0 ? '#234D3C' : '#C0392B'};">${m.change >= 0 ? `+${m.change}` : m.change}</span></td>
                      <td><strong>${m.newStock}</strong></td>
                      <td>${m.reason}</td>
                      <td style="font-size:0.8rem;">${m.actor}</td>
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
      `;

      document.getElementById('adm-inv-search')?.addEventListener('input', (e) => {
        invFilter.q = e.target.value;
        loadAndRender();
      });
      document.getElementById('adm-inv-status')?.addEventListener('change', (e) => {
        invFilter.status = e.target.value;
        loadAndRender();
      });

      root.querySelectorAll('[data-inv-row]').forEach((row) => {
        const id = row.getAttribute('data-inv-row');
        row.querySelector('.inv-save-btn')?.addEventListener('click', async () => {
          const stockQuantity = Number(row.querySelector('.inv-qty-input')?.value || 0);
          const lowStockThreshold = Number(row.querySelector('.inv-thresh-input')?.value || 5);
          try {
            await updateAdminInventory(id, { stockQuantity, lowStockThreshold });
            showToast('Inventory updated!', 'sage', 'fa-solid fa-circle-check');
            loadAndRender();
          } catch (err) {
            showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
          }
        });
      });
    } catch (err) {
      root.innerHTML = `<div class="admin-panel-card"><p style="color:#C0392B;">${err.message}</p></div>`;
    }
  };

  loadAndRender();
}
