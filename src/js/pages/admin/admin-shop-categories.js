/* PETZY Admin Category Management */
import {
  fetchAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  uploadAdminImage
} from '../../services/admin-shop-api.js';
import { showToast } from '../../components/toast.js';

let catEditState = {
  showForm: false,
  editingCat: null,
  image: '',
  bannerImage: ''
};

export function renderAdminShopCategories() {
  return `<div id="admin-shop-cats-root"><div class="admin-panel-card" style="text-align:center;padding:2.5rem;"><i class="fa-solid fa-spinner fa-spin"></i> Loading categories...</div></div>`;
}

export async function setupAdminShopCategoriesEvents() {
  const root = document.getElementById('admin-shop-cats-root');
  if (!root) return;

  const loadAndRender = async () => {
    try {
      const { categories } = await fetchAdminCategories();
      const cEdit = catEditState.editingCat;

      root.innerHTML = `
        <div class="admin-panel-card">
          <div class="admin-toolbar-row">
            <h3>Pet Shop Categories (${categories.length})</h3>
            <button type="button" class="btn btn-teal" id="adm-add-cat-btn">
              <i class="fa-solid fa-plus"></i> Add Category
            </button>
          </div>

          ${
            catEditState.showForm
              ? `
            <form id="adm-cat-form" class="checkout-form-grid" style="margin:1.25rem 0;padding:1.25rem;background:#FFF9F2;border-radius:14px;">
              <input type="text" id="c-name" placeholder="Category Name *" required value="${cEdit?.name || ''}">
              <input type="text" id="c-subcats" placeholder="Subcategories (comma-separated)" value="${(cEdit?.subcategories || []).join(', ')}">
              <input type="text" id="c-desc" placeholder="Description" class="full-span" value="${cEdit?.description || ''}">
              <div>
                <label style="font-size:0.8rem;font-weight:700;">Category Image</label>
                <input type="file" id="c-img-file" accept="image/png,image/jpeg,image/webp">
                <input type="text" id="c-img-url" placeholder="Image URL" value="${catEditState.image || cEdit?.image || ''}" style="margin-top:0.35rem;width:100%;">
              </div>
              <div>
                <label style="font-size:0.8rem;font-weight:700;">Category Banner</label>
                <input type="file" id="c-banner-file" accept="image/png,image/jpeg,image/webp">
                <input type="text" id="c-banner-url" placeholder="Banner URL" value="${catEditState.bannerImage || cEdit?.bannerImage || ''}" style="margin-top:0.35rem;width:100%;">
              </div>
              <div class="full-span" style="display:flex;justify-content:space-between;align-items:center;">
                <label><input type="checkbox" id="c-active" ${cEdit?.active !== false ? 'checked' : ''}> Active</label>
                <div style="display:flex;gap:0.65rem;">
                  <button type="button" class="btn btn-outline" id="adm-cancel-cat">Cancel</button>
                  <button type="submit" class="btn btn-teal">${cEdit ? 'Update Category' : 'Create Category'}</button>
                </div>
              </div>
            </form>
          `
              : ''
          }

          <div class="admin-table-wrap" style="margin-top:1rem;">
            <table class="admin-table">
              <thead>
                <tr><th>Category</th><th>Subcategories</th><th>Active Products</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                ${categories
                  .map(
                    (c) => `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:0.65rem;">
                        ${c.image ? `<img src="${c.image}" alt="${c.name}" style="width:40px;height:40px;object-fit:cover;border-radius:8px;">` : ''}
                        <div>
                          <strong>${c.name}</strong>
                          <span style="display:block;font-size:0.76rem;color:#7E938A;">/${c.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td style="max-width:260px;font-size:0.82rem;">${(c.subcategories || []).join(', ') || '-'}</td>
                    <td><strong>${c.productCount || 0}</strong></td>
                    <td><span class="admin-status-badge ${c.active !== false ? '' : 'danger'}">${c.active !== false ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <div style="display:flex;gap:0.4rem;">
                        <button type="button" class="btn btn-outline" style="padding:0.35rem 0.65rem;font-size:0.78rem;" data-edit-cat="${c.id}">Edit</button>
                        <button type="button" class="btn btn-outline" style="padding:0.35rem 0.65rem;font-size:0.78rem;" data-toggle-cat="${c.id}" data-cat-active="${c.active !== false}">${c.active !== false ? 'Deactivate' : 'Activate'}</button>
                        <button type="button" class="btn btn-outline" style="padding:0.35rem 0.65rem;font-size:0.78rem;border-color:#F5B7B1;color:#C0392B;" data-del-cat="${c.id}" data-del-cat-name="${c.name}">Delete</button>
                      </div>
                    </td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('adm-add-cat-btn')?.addEventListener('click', () => {
        catEditState = { showForm: true, editingCat: null, image: '', bannerImage: '' };
        loadAndRender();
      });
      document.getElementById('adm-cancel-cat')?.addEventListener('click', () => {
        catEditState.showForm = false;
        loadAndRender();
      });

      document.getElementById('c-img-file')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          catEditState.image = await uploadAdminImage(file);
          document.getElementById('c-img-url').value = catEditState.image;
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });

      document.getElementById('c-banner-file')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          catEditState.bannerImage = await uploadAdminImage(file);
          document.getElementById('c-banner-url').value = catEditState.bannerImage;
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });

      document.getElementById('adm-cat-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const subRaw = document.getElementById('c-subcats')?.value || '';
        const payload = {
          name: document.getElementById('c-name')?.value.trim(),
          description: document.getElementById('c-desc')?.value.trim(),
          subcategories: subRaw.split(',').map((s) => s.trim()).filter(Boolean),
          image: document.getElementById('c-img-url')?.value.trim(),
          bannerImage: document.getElementById('c-banner-url')?.value.trim(),
          active: document.getElementById('c-active')?.checked
        };
        try {
          if (catEditState.editingCat) {
            await updateAdminCategory(catEditState.editingCat.id, payload);
            showToast('Category updated.', 'sage', 'fa-solid fa-circle-check');
          } else {
            await createAdminCategory(payload);
            showToast('Category created.', 'sage', 'fa-solid fa-circle-check');
          }
          catEditState.showForm = false;
          loadAndRender();
        } catch (err) {
          showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
        }
      });

      root.querySelectorAll('[data-edit-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = categories.find((c) => c.id === btn.getAttribute('data-edit-cat'));
          if (!cat) return;
          catEditState = { showForm: true, editingCat: cat, image: cat.image || '', bannerImage: cat.bannerImage || '' };
          loadAndRender();
        });
      });

      root.querySelectorAll('[data-toggle-cat]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-toggle-cat');
          const currentlyActive = btn.getAttribute('data-cat-active') === 'true';
          try {
            await updateAdminCategory(id, { active: !currentlyActive });
            showToast(`Category ${currentlyActive ? 'deactivated' : 'activated'}.`, 'sage', 'fa-solid fa-circle-check');
            loadAndRender();
          } catch (err) {
            showToast(err.message, 'coral', 'fa-solid fa-triangle-exclamation');
          }
        });
      });

      root.querySelectorAll('[data-del-cat]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-del-cat');
          const name = btn.getAttribute('data-del-cat-name');
          if (!window.confirm(`Delete category "${name}"?`)) return;
          try {
            await deleteAdminCategory(id);
            showToast('Category deleted.', 'sage', 'fa-solid fa-trash-can');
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
