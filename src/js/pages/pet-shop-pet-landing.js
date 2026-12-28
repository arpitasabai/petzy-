/* PETZY Pet Shop "Shop by Pet" Page (All Pets Default + Instant Pet Filtering) */
import { fetchProducts, getCachedProducts } from '../services/product-api.js';
import {
  petSelectionList,
  petFilterTabs,
  petCategoriesByPet,
  normalizePetId,
  filterProductsByPet
} from '../pet-shop/pet-categories-data.js';
import { renderShopSubnav, setupShopSubnavEvents } from '../pet-shop/components/shop-subnav.js';
import {
  renderPetLandingHeroBanner,
  renderPetSelectorTabs,
  renderWireframeCategoryCard
} from '../pet-shop/components/pet-landing-components.js';
import { renderProductCard, setupProductCardActions } from '../pet-shop/components/shop-cards.js';

let selectedPetState = 'all';

export function renderPetLandingPage(cleanPath) {
  const parts = cleanPath.replace(/^\/pet-shop\/shop-by-pet\/?/, '').split('/').filter(Boolean);
  const rawPetSlug = parts[0] || null;
  const categorySlug = parts[1] || null;

  // Reset to 'all' when opening /pet-shop/shop-by-pet without a specific pet slug
  selectedPetState = rawPetSlug ? normalizePetId(rawPetSlug) : 'all';

  const allProducts = getCachedProducts();

  // Category listing page when a category card is clicked
  if (rawPetSlug && categorySlug) {
    const activePetId = normalizePetId(rawPetSlug);
    const petCategories = petCategoriesByPet[activePetId] || petCategoriesByPet.dogs;
    const activePetMeta = petSelectionList.find((p) => p.id === activePetId) || petSelectionList[0];
    const matchedCat =
      petCategories.find((c) => c.id === categorySlug) || {
        id: categorySlug,
        name: categorySlug
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      };

    const petProducts = filterProductsByPet(allProducts, activePetId);
    const displayProducts = petProducts.length > 0 ? petProducts : allProducts.slice(0, 3);

    return `
      <div class="pet-shop-page">
        ${renderShopSubnav(cleanPath)}

        <section class="section">
          <div class="container">
            <div style="margin-bottom: 1.5rem;">
              <a href="#/pet-shop/shop-by-pet/${activePetId}" class="pet-back-link">
                <i class="fa-solid fa-arrow-left"></i>
                <span>Back to ${activePetMeta.label} Categories</span>
              </a>
            </div>

            <div class="shop-section-header" style="margin-bottom: 2.5rem;">
              <div class="section-badge sage">
                <i class="fa-solid fa-paw"></i>
                <span>${activePetMeta.label}</span>
              </div>
              <h1>${matchedCat.name}</h1>
              <p>Curated ${matchedCat.name.toLowerCase()} essentials for ${activePetMeta.label.toLowerCase()}.</p>
            </div>

            <div class="shop-products-grid shop-compact-grid" id="shop-by-pet-cat-products-grid" data-pet-filter="${activePetId}">
              ${displayProducts.map((product) => renderProductCard(product)).join('')}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // Specific pet landing route (e.g. /pet-shop/shop-by-pet/dogs) keeps its dedicated banner + 3x2 category cards
  if (rawPetSlug && selectedPetState !== 'all') {
    const activePetId = selectedPetState;
    const petCategories = petCategoriesByPet[activePetId] || petCategoriesByPet.dogs;
    const activePetMeta = petSelectionList.find((p) => p.id === activePetId) || petSelectionList[0];

    return `
      <div class="pet-shop-page">
        ${renderShopSubnav(cleanPath)}
        ${renderPetLandingHeroBanner(activePetId)}
        ${renderPetSelectorTabs(activePetId)}

        <section class="pet-category-grid-section" id="pet-category-grid" aria-label="${activePetMeta.label} Categories">
          <div class="container">
            <div class="pet-category-grid">
              ${petCategories
                .map((category) => renderWireframeCategoryCard(activePetId, category))
                .join('')}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // Default /pet-shop/shop-by-pet view:
  // 1. Existing Shop by Pet Hero Banner (always visible, independent of filter)
  // 2. Pet Selection Buttons (All Pets default active + Dogs, Cats, Birds, Small Pets, Fish)
  // 3. Product Listing
  const filteredProducts = filterProductsByPet(allProducts, selectedPetState);

  return `
    <div class="pet-shop-page">
      ${renderShopSubnav(cleanPath)}
      ${renderPetLandingHeroBanner('dogs')}

      <section class="pet-shop-wireframe-section" id="shop-by-pet-filter-section" aria-label="Shop by Pet">
        <div class="container">
          <div class="pet-selector-bar" id="shop-by-pet-selector-bar" role="tablist" aria-label="Filter Products by Pet">
            ${petFilterTabs
              .map((pet) => {
                const isActive = pet.id === selectedPetState;
                return `
                  <button
                    type="button"
                    class="pet-selector-pill ${isActive ? 'active' : ''}"
                    role="tab"
                    aria-selected="${isActive ? 'true' : 'false'}"
                    data-pet-filter-tab="${pet.id}"
                  >
                    ${pet.label}
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="shop-products-grid shop-compact-grid" id="shop-by-pet-products-grid">
            ${filteredProducts.map((product) => renderProductCard(product)).join('')}
          </div>
        </div>
      </section>
    </div>
  `;
}

export async function setupPetLandingEvents() {
  setupShopSubnavEvents();
  setupProductCardActions();

  const heroCta = document.getElementById('shop-landing-hero-cta');
  if (heroCta) {
    heroCta.addEventListener('click', () => {
      const target =
        document.getElementById('shop-by-pet-selector-bar') ||
        document.getElementById('pet-selector-bar') ||
        document.getElementById('pet-category-grid');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  const catProductsGrid = document.getElementById('shop-by-pet-cat-products-grid');
  if (catProductsGrid) {
    const petAttr = catProductsGrid.getAttribute('data-pet-filter') || 'dogs';
    try {
      const petProducts = await fetchProducts({ pet: petAttr });
      catProductsGrid.innerHTML = petProducts.map((product) => renderProductCard(product)).join('');
    } catch (_) {}
  }

  const filterBar = document.getElementById('shop-by-pet-selector-bar');
  const productsGrid = document.getElementById('shop-by-pet-products-grid');
  if (filterBar && productsGrid) {
    let allProducts = getCachedProducts();
    try {
      allProducts = await fetchProducts({ pet: selectedPetState });
      productsGrid.innerHTML = allProducts.map((product) => renderProductCard(product)).join('');
    } catch (_) {
      if (allProducts.length === 0) {
        productsGrid.innerHTML = '<p style="grid-column:1/-1;text-align:center;">Unable to load products.</p>';
      }
    }

    const tabs = Array.from(filterBar.querySelectorAll('[data-pet-filter-tab]'));

    tabs.forEach((tab) => {
      tab.addEventListener('click', async () => {
        const petId = tab.getAttribute('data-pet-filter-tab');
        if (!petId) return;
        selectedPetState = petId;

        tabs.forEach((t) => {
          const isActive = t.getAttribute('data-pet-filter-tab') === petId;
          t.classList.toggle('active', isActive);
          t.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });

        try {
          const filtered = await fetchProducts({ pet: petId });
          productsGrid.innerHTML = filtered.map((product) => renderProductCard(product)).join('');
        } catch (_) {
          const filtered = filterProductsByPet(allProducts, petId);
          productsGrid.innerHTML = filtered.map((product) => renderProductCard(product)).join('');
        }
      });
    });
  }
}
