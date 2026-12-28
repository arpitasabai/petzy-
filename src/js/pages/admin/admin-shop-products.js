/* PETZY Admin Product Management (CRUD, Pagination, Multi-Image Upload) */
import {
  fetchAdminProducts,
  fetchAdminCategories,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  uploadAdminImage
} from '../../services/admin-shop-api.js';
import { formatINR } from '../../pet-shop/components/shop-cards.js';
import { showToast } from '../../components/toast.js';

let prodState = {
  page: 1,
  limit: 8,
  q: '',
  category: 'all',
  pet: 'all',
  sort: 'newest',
  editingProduct: null,
  uploadedImages: [],
  showModal: false
};

export function renderAdminShopProducts() {
  return `<div id="admin-shop-products-root"><div class="admin-panel-card" style="text-align:center;padding:2.5rem;"><i class="fa-solid fa-spinner fa-spin"></i> Loading products...</div></div>`;
}

export async function setupAdminShopProductsEvents() {
  const root = document.getElementById('admin-shop-products-root');
  if (!root) return;

  let categories = [];
  try {
    const catRes = await fetchAdminCategories();
    categories = catRes.categories || [];
  } catch (_) {}

  const loadAndRender = async () => {
    try {
      const res = await fetchAdminProducts({
        page: prodState.page,
        limit: prodState.limit,
        q: prodState.q,
        category: prodState.category,
        pet: prodState.pet,
        sort: prodState.sort
      });

      const { products, total, page, totalPages } = res;
      const pEdit = prodState.editingProduct;

      root.innerHTML = `
        <div class="admin-panel-card">
          <div class="admin-toolbar-row">
            <div class="admin-toolbar-filters">
              <input type="search" id="adm-prod-search" class="form-input" placeholder="Search name, brand, SKU..." value="${prodState.q}" style="max-width:230px;">
              <select id="adm-prod-cat" class="form-input" style="max-width:190px;">
                <option value="all">All Categories</option>
                ${categories.map((c) => `<option value="${c.name}" ${prodState.category === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
              </select>
              <select id="adm-prod-pet" class="form-input" style="max-width:150px;">
                <option value="all">All Pets</option>
                ${['Dogs', 'Cats', 'Birds', 'Small Animals', 'Fish'].map((pt) => `<option value="${pt}" ${prodState.pet === pt ? 'selected' : ''}>${pt}</option>`).join('')}
              </select>
              <select id="adm-prod-sort" class="form-input" style="max-width:170px;">
                <option value="popular" ${prodState.sort === 'popular' ? 'selected' : ''}>Sort: Popular</option>
                <option value="price-asc" ${prodState.sort === 'price-asc' ? 'selected' : ''}>Price: Low-High</option>
                <option value="price-desc" ${prodState.sort === 'price-desc' ? 'selected' : ''}>Price: High-Low</option>
                <option value="newest" ${prodState.sort === 'newest' ? 'selected' : ''}>Newest</option>
              </select>
            </div>
            <button type="button" class="btn btn-teal" id="adm-add-prod-btn">
              <i class="fa-solid fa-plus"></i> Add Product
            </button>
          </div>

          <div class="admin-table-wrap" style="margin-top:1rem;">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category / Pet</th>
                  <th>Price / MRP</th>
                  <th>Stock</th>
                  <th>Labels</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${
                  products.length === 0
                    ? '<tr><td colspan="8" style="text-align:center;padding:2rem;">No products found.</td></tr>'
                    : products
                        .map(
                          (p) => `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:0.65rem;">
                        <img src="${p.image}" alt="${p.name}" style="width:42px;height:42px;object-fit:contain;border-radius:8px;border:1px solid #eee;background:#fff;">
                        <div>
                          <strong>${p.name}</strong>
                          <span style="display:block;font-size:0.76rem;color:#7E938A;">${p.brand} • ${p.weight}</span>
                        </div>
                      </div>
                    </td>
                    <td><code>${p.sku || '-'}</code></td>
                    <td>${p.category}<br><small style="color:#7E938A;">${p.petType}</small></td>
                    <td><strong>${formatINR(p.price)}</strong>${p.mrp ? `<br><small style="text-decoration:line-through;color:#999;">${formatINR(p.mrp)}</small>` : ''}</td>
                    <td><strong>${p.stockQuantity ?? 0}</strong></td>
                    <td>
                      ${p.bestSeller ? '<span class="admin-status-badge">Best Seller</span> ' : ''}
                      ${p.featured ? '<span class="admin-status-badge">Featured</span> ' : ''}
                      ${p.isNew ? '<span class="admin-status-badge">New</span>' : ''}
                    </td>
                    <td><span class="admin-status-badge ${p.active !== false ? '' : 'danger'}">${p.active !== false ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <div style="display:flex;gap:0.4rem;">
                        <button type="button" class="btn btn-outline" style="padding:0.35rem 0.65rem;font-size:0.78rem;" data-edit-prod="${p.id}">Edit</button>
                        <button type="button" class="btn btn-outline" style="padding:0.35rem 0.65rem;font-size:0.78rem;border-color:#F5B7B1;color:#C0392B;" data-del-prod="${p.id}" data-del-name="${p.name}">Delete</button>
                      </div>
                    </td>
                  </tr>
                `
                        )
                        .join('')
                }
              </tbody>
            </table>
          </div>

          <div class="admin-pagination-row">
            <span>Showing page ${page} of ${totalPages} (${total} total products)</span>
            <div style="display:flex;gap:0.5rem;">
              <button type="button" class="btn btn-outline" id="adm-prev-page" ${page <= 1 ? 'disabled' : ''}>Prev</button>
              <button type="button" class="btn btn-outline" id="adm-next-page" ${page >= totalPages ? 'disabled' : ''}>Next</button>
            </div>
          </div>
        </div>

        ${
          prodState.showModal
            ? `
          <div class="admin-modal-backdrop" id="adm-prod-modal">
            <div class="admin-prod-modal-card" role="dialog" aria-modal="true" aria-labelledby="adm-prod-modal-title">
              <div class="admin-prod-modal-header">
                <div>
                  <h3 id="adm-prod-modal-title">${pEdit ? 'Edit Product' : 'Add New Product'}</h3>
                  <p class="admin-prod-modal-sub">
                    ${pEdit ? `Editing ${pEdit.name || 'product'}${pEdit.sku ? ` • SKU: ${pEdit.sku}` : ''}` : 'Create a new product listing for the PETZY Pet Shop catalog.'}
                  </p>
                </div>
                <button type="button" id="adm-close-prod-modal" class="admin-prod-close-btn" aria-label="Close modal">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>

              <form id="adm-prod-form" class="admin-prod-modal-form">
                <div class="admin-prod-modal-body">
                  <!-- Section 1: Basic Product Information -->
                  <div class="admin-prod-section">
                    <h4 class="admin-prod-section-title">
                      <i class="fa-solid fa-box-open"></i>
                      <span>Basic Product Information</span>
                    </h4>
                    <div class="admin-prod-grid">
                      <div class="admin-prod-field">
                        <label for="p-name">Product Name <span class="req">*</span></label>
                        <input type="text" id="p-name" class="admin-prod-input" placeholder="e.g. Royal Canin Mini Adult" required value="${String(pEdit?.name || '').replace(/"/g, '&quot;')}">
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-brand">Brand <span class="req">*</span></label>
                        <input type="text" id="p-brand" class="admin-prod-input" placeholder="e.g. Royal Canin" required value="${String(pEdit?.brand || '').replace(/"/g, '&quot;')}">
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-sku">SKU</label>
                        <input type="text" id="p-sku" class="admin-prod-input" placeholder="e.g. PTZ-101" value="${String(pEdit?.sku || '').replace(/"/g, '&quot;')}">
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-weight">Unit / Pack Size <span class="req">*</span></label>
                        <input type="text" id="p-weight" class="admin-prod-input" placeholder="e.g. 2 kg, 400 g, 1 pc" required value="${String(pEdit?.weight || '').replace(/"/g, '&quot;')}">
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-price">Selling Price (₹) <span class="req">*</span></label>
                        <input type="number" id="p-price" class="admin-prod-input" placeholder="e.g. 1899" min="1" required value="${pEdit?.price || ''}">
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-mrp">Original MRP (₹)</label>
                        <input type="number" id="p-mrp" class="admin-prod-input" placeholder="e.g. 2140" min="0" value="${pEdit?.mrp || ''}">
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-stock">Stock Quantity <span class="req">*</span></label>
                        <input type="number" id="p-stock" class="admin-prod-input" placeholder="e.g. 20" min="0" required value="${pEdit?.stockQuantity ?? 20}">
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-pet">Pet Type</label>
                        <select id="p-pet" class="admin-prod-input">
                          ${['Dogs', 'Cats', 'Dogs & Cats', 'Birds', 'Small Animals', 'Fish'].map((pt) => `<option value="${pt}" ${pEdit?.petType === pt ? 'selected' : ''}>${pt}</option>`).join('')}
                        </select>
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-cat">Main Category</label>
                        <select id="p-cat" class="admin-prod-input">
                          ${categories.map((c) => `<option value="${c.name}" ${pEdit?.category === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
                        </select>
                      </div>
                      <div class="admin-prod-field">
                        <label for="p-subcat">Subcategory</label>
                        <input type="text" id="p-subcat" class="admin-prod-input" placeholder="e.g. Dry Dog Food" value="${String(pEdit?.subcategory || '').replace(/"/g, '&quot;')}">
                      </div>
                      <div class="admin-prod-field admin-prod-field-full">
                        <label for="p-desc">Short Product Description</label>
                        <textarea id="p-desc" class="admin-prod-textarea" rows="3" placeholder="Describe key ingredients, benefits, or product highlights...">${pEdit?.description || ''}</textarea>
                      </div>
                    </div>
                  </div>

                  <!-- Section 2: Product Images -->
                  <div class="admin-prod-section">
                    <h4 class="admin-prod-section-title">
                      <i class="fa-solid fa-images"></i>
                      <span>Product Images</span>
                    </h4>
                    <div class="admin-prod-upload-box">
                      <div class="admin-prod-upload-controls">
                        <label for="p-image-upload" class="admin-prod-file-btn">
                          <i class="fa-solid fa-cloud-arrow-up"></i>
                          <span>Upload Images</span>
                          <input type="file" id="p-image-upload" accept="image/png,image/jpeg,image/webp" multiple hidden>
                        </label>
                        <div class="admin-prod-url-group">
                          <input type="url" id="p-image-url" class="admin-prod-input" placeholder="Or paste an image URL (https://...)" value="">
                          <button type="button" id="p-add-url-btn" class="admin-btn admin-btn-secondary">Add URL</button>
                        </div>
                      </div>
                      ${
                        prodState.uploadedImages.length
                          ? `<div class="admin-prod-thumbs">
                              ${prodState.uploadedImages
                                .map(
                                  (u, i) => `
                                <div class="admin-prod-thumb-item">
                                  <img src="${u}" alt="Product image ${i + 1}">
                                  <button type="button" data-rm-img="${i}" class="admin-prod-thumb-rm" aria-label="Remove image">&times;</button>
                                </div>
                              `
                                )
                                .join('')}
                            </div>`
                          : `<p class="admin-prod-empty-imgs">No images added yet. Upload PNG/JPG/WEBP files or paste an image URL above.</p>`
                      }
                    </div>
                  </div>

                  <!-- Section 3: Product Status & Labels -->
                  <div class="admin-prod-section">
                    <h4 class="admin-prod-section-title">
                      <i class="fa-solid fa-tags"></i>
                      <span>Product Status &amp; Labels</span>
                    </h4>
                    <div class="admin-prod-toggles-grid">
                      <label class="admin-prod-toggle-card">
                        <input type="checkbox" id="p-active" ${pEdit?.active !== false ? 'checked' : ''}>
                        <span class="admin-prod-toggle-switch"></span>
                        <span class="admin-prod-toggle-text">
                          <strong>Active</strong>
                          <small>Visible in Pet Shop</small>
                        </span>
                      </label>
                      <label class="admin-prod-toggle-card">
                        <input type="checkbox" id="p-bestseller" ${pEdit?.bestSeller ? 'checked' : ''}>
                        <span class="admin-prod-toggle-switch"></span>
                        <span class="admin-prod-toggle-text">
                          <strong>Best Seller</strong>
                          <small>Show in Best Sellers</small>
                        </span>
                      </label>
                      <label class="admin-prod-toggle-card">
                        <input type="checkbox" id="p-featured" ${pEdit?.featured ? 'checked' : ''}>
                        <span class="admin-prod-toggle-switch"></span>
                        <span class="admin-prod-toggle-text">
                          <strong>Featured</strong>
                          <small>Highlight on store</small>
                        </span>
                      </label>
                      <label class="admin-prod-toggle-card">
                        <input type="checkbox" id="p-new" ${pEdit?.isNew ? 'checked' : ''}>
                        <span class="admin-prod-toggle-switch"></span>
                        <span class="admin-prod-toggle-text">
                          <strong>New Arrival</strong>
                          <small>Show NEW badge</small>
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                <div class="admin-prod-modal-footer">
                  <button type="button" class="admin-btn admin-btn-secondary admin-prod-footer-btn" id="adm-cancel-prod-modal">Cancel</button>
                  <button type="submit" class="admin-btn admin-btn-primary admin-prod-footer-btn">
                    <i class="fa-solid ${pEdit ? 'fa-floppy-disk' : 'fa-plus'}"></i>
                    <span>${pEdit ? 'Save Changes' : 'Create Product'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        `
            : ''
        }
      `;

      // Bind toolbar
      document.getElementById('adm-prod-search')?.addEventListener('input', (e) => {
        prodState.q = e.target.value;
        prodState.page = 1;
        loadAndRender();
      });
      document.getElementById('adm-prod-cat')?.addEventListener('change', (e) => {
        prodState.category = e.target.value;
        prodState.page = 1;
        loadAndRender();
      });
      document.getElementById('adm-prod-pet')?.addEventListener('change', (e) => {
        prodState.pet = e.target.value;
        prodState.page = 1;
        loadAndRender();
      });
      document.getElementById('adm-prod-sort')?.addEventListener('change', (e) => {
        prodState.sort = e.target.value;
        loadAndRender();
      });
      document.getElementById('adm-prev-page')?.addEventListener('click', () => {
        if (prodState.page > 1) {
          prodState.page -= 1;
          loadAndRender();
        }
      });
      document.getElementById('adm-next-page')?.addEventListener('click', () => {
        if (prodState.page < totalPages) {
          prodState.page += 1;
          loadAndRender();
        }
      });

      document.getElementById('adm-add-prod-btn')?.addEventListener('click', () => {
        prodState.editingProduct = null;
        prodState.uploadedImages = [];
        prodState.showModal = true;
        loadAndRender();
      });

      root.querySelectorAll('[data-edit-prod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-edit-prod');
          const found = products.find((p) => p.id === id);
          if (!found) return;
          prodState.editingProduct = found;
          prodState.uploadedImages = Array.isArray(found.images) ? [...found.images] : [found.image];
          prodState.showModal = true;
          loadAndRender();
        });
      });

      root.querySelectorAll('[data-del-prod]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-del-prod');
          const name = btn.getAttribute('data-del-name');
          if (!window.confirm(`Delete product "${name}"? Historical orders will still preserve its details.`)) return;
          try {
            await deleteAdminProduct(id);
            showToast('Product deleted.', 'sage', 'fa-solid fa-trash-can');
            loadAndRender();
          } catch (err) {
            showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
          }
        });
      });

      // Modal events
      document.getElementById('adm-close-prod-modal')?.addEventListener('click', () => {
        prodState.showModal = false;
        loadAndRender();
      });
      document.getElementById('adm-cancel-prod-modal')?.addEventListener('click', () => {
        prodState.showModal = false;
        loadAndRender();
      });
      document.getElementById('adm-prod-modal')?.addEventListener('click', (e) => {
        if (e.target.id === 'adm-prod-modal') {
          prodState.showModal = false;
          loadAndRender();
        }
      });
      document.getElementById('p-add-url-btn')?.addEventListener('click', () => {
        const urlEl = document.getElementById('p-image-url');
        const val = urlEl?.value.trim();
        if (!val) {
          showToast('Please paste an image URL first.', 'coral', 'fa-solid fa-link');
          return;
        }
        prodState.uploadedImages.push(val);
        loadAndRender();
      });
      root.querySelectorAll('[data-rm-img]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-rm-img'));
          prodState.uploadedImages.splice(idx, 1);
          loadAndRender();
        });
      });
      document.getElementById('p-image-upload')?.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        for (const f of files) {
          try {
            const url = await uploadAdminImage(f);
            prodState.uploadedImages.push(url);
          } catch (err) {
            showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
          }
        }
        loadAndRender();
      });

      document.getElementById('adm-prod-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const urlInput = document.getElementById('p-image-url')?.value.trim();
        const imgs =
          prodState.uploadedImages.length > 0
            ? prodState.uploadedImages
            : urlInput
              ? [urlInput]
              : ['/images/logo.png'];
        const payload = {
          name: document.getElementById('p-name')?.value.trim(),
          brand: document.getElementById('p-brand')?.value.trim(),
          sku: document.getElementById('p-sku')?.value.trim(),
          weight: document.getElementById('p-weight')?.value.trim(),
          price: Number(document.getElementById('p-price')?.value),
          mrp: Number(document.getElementById('p-mrp')?.value) || null,
          stockQuantity: Number(document.getElementById('p-stock')?.value || 0),
          petType: document.getElementById('p-pet')?.value,
          category: document.getElementById('p-cat')?.value,
          subcategory: document.getElementById('p-subcat')?.value.trim(),
          description: document.getElementById('p-desc')?.value.trim(),
          images: imgs,
          image: imgs[0],
          active: document.getElementById('p-active')?.checked,
          bestSeller: document.getElementById('p-bestseller')?.checked,
          featured: document.getElementById('p-featured')?.checked,
          isNew: document.getElementById('p-new')?.checked
        };
        try {
          if (prodState.editingProduct) {
            await updateAdminProduct(prodState.editingProduct.id, payload);
            showToast('Product updated!', 'sage', 'fa-solid fa-circle-check');
          } else {
            await createAdminProduct(payload);
            showToast('Product created!', 'sage', 'fa-solid fa-circle-check');
          }
          prodState.showModal = false;
          loadAndRender();
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });
    } catch (err) {
      root.innerHTML = `<div class="admin-panel-card"><p style="color:#C0392B;">${err.message}</p></div>`;
    }
  };

  loadAndRender();
}
