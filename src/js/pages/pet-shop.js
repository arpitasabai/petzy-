/* PETZY Pet Shop Homepage View (Milestone 4) */
import { petShopData } from '../pet-shop/pet-shop-data.js';
import { fetchProducts, getCachedProducts } from '../services/product-api.js';
import {
  petFilterTabs,
  filterProductsByPet
} from '../pet-shop/pet-categories-data.js';
import {
  renderProductCategoryCard,
  renderProductCard,
  setupProductCardActions
} from '../pet-shop/components/shop-cards.js';
import { renderShopSubnav, setupShopSubnavEvents } from '../pet-shop/components/shop-subnav.js';

let activeHomePetId = 'all';

export function renderPetShop() {
  const { hero, shopByCategory, specialOffers } = petShopData;
  const cached = getCachedProducts();
  const bestSellers = cached.filter((p) => p.section === 'best-sellers');
  const newArrivals = cached.filter((p) => p.section === 'new-arrivals');
  const filteredProducts = filterProductsByPet(cached, activeHomePetId);

  return `
    <div class="pet-shop-page">
      ${renderShopSubnav('/pet-shop')}

      <!-- SECTION 1: HERO BANNER -->
      <section class="pet-shop-hero animate-fade-up" id="pet-shop-hero">
        <div class="shop-hero-banner-wrap">
          <img
            src="${hero.image}"
            alt="${hero.imageAlt}"
            class="shop-hero-banner-img"
            decoding="async"
          >
          <div class="shop-hero-overlay">
            <div class="shop-hero-content">
              <h1 class="shop-hero-heading">${hero.title}</h1>
              <p class="shop-hero-subtitle">${hero.subtitle}</p>
              <button type="button" class="shop-hero-cta" id="shop-hero-cta">
                <span>${hero.ctaText}</span>
                <span class="shop-hero-cta-arrow" aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 2: SHOP BY PET (ALL PETS + 5 PET FILTERS + PRODUCT GRID) -->
      <section class="pet-shop-wireframe-section" id="pet-shop-by-pet" aria-label="Shop by Pet">
        <div class="container">
          <div class="pet-selector-bar" id="home-pet-selector-bar" role="tablist" aria-label="Select Pet Type">
            ${petFilterTabs
              .map((pet) => {
                const isActive = pet.id === activeHomePetId;
                return `
                  <button
                    type="button"
                    class="pet-selector-pill ${isActive ? 'active' : ''}"
                    role="tab"
                    aria-selected="${isActive ? 'true' : 'false'}"
                    data-home-pet-tab="${pet.id}"
                  >
                    ${pet.label}
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="shop-products-grid shop-compact-grid" id="home-pet-category-grid">
            ${filteredProducts.map((product) => renderProductCard(product)).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 3: SHOP BY CATEGORY -->
      <section class="section shop-section-soft" id="pet-shop-by-category">
        <div class="container">
          <div class="shop-section-header">
            <div class="section-badge yellow">
              <i class="fa-solid fa-layer-group"></i>
              <span>Curated Departments</span>
            </div>
            <h2>Shop by Category</h2>
            <p>Browse our most-loved collections across food, play, grooming, comfort, and daily wellness.</p>
          </div>

          <div class="shop-category-grid">
            ${shopByCategory.map((category) => renderProductCategoryCard(category)).join('')}
          </div>
        </div>
      </section>

      <!-- SECTION 4: BEST SELLERS -->
      <section class="section" id="pet-shop-best-sellers">
        <div class="container">
          <div class="shop-section-header">
            <div class="section-badge coral">
              <i class="fa-solid fa-fire"></i>
              <span>Pet Parent Favorites</span>
            </div>
            <h2>Best Sellers</h2>
            <p>Top-rated essentials loved by thousands of pets—with special member savings on select items.</p>
          </div>

          <div class="shop-products-grid shop-compact-grid" id="home-pet-best-sellers-grid">
            ${bestSellers.slice(0, 5).map((product) => renderProductCard(product)).join('')}
          </div>

          <div style="text-align: center; margin-top: 1.75rem;">
            <a href="#/pet-shop/best-sellers" class="shop-hero-cta">
              <span>View More Best Sellers</span>
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
        </div>
      </section>

      <!-- SECTION 5: SPECIAL OFFERS -->
      <section class="section shop-section-soft" id="pet-shop-special-offers">
        <div class="container">
          <div class="shop-offers-banner">
            <div class="shop-offers-content">
              <div class="shop-offers-badge">
                <i class="fa-solid fa-tags"></i>
                <span>${specialOffers.badge}</span>
              </div>
              <h2>${specialOffers.title}</h2>
              <p>${specialOffers.description}</p>

              <div class="shop-offers-cards">
                ${specialOffers.highlights
                  .map(
                    (offer) => `
                  <div class="shop-offer-pill">
                    <span class="shop-offer-code">${offer.code}</span>
                    <div>
                      <strong>${offer.title}</strong>
                      <span>${offer.subtitle}</span>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>

            <div class="shop-offers-visual">
              <img src="${specialOffers.image}" alt="${specialOffers.imageAlt}" loading="lazy">
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 6: NEW ARRIVALS -->
      <section class="section" id="pet-shop-new-arrivals">
        <div class="container">
          <div class="shop-section-header">
            <div class="section-badge sage">
              <i class="fa-solid fa-sparkles"></i>
              <span>Fresh on the Shelves</span>
            </div>
            <h2>New Arrivals</h2>
            <p>Explore the latest vet-approved gear, cozy beds, and nourishing treats added to PETZY Pet Shop.</p>
          </div>

          <div class="shop-products-grid shop-compact-grid" id="home-pet-new-arrivals-grid">
            ${newArrivals
              .slice(0, 5)
              .map((product) => renderProductCard(product, { showNewBadge: true }))
              .join('')}
          </div>

          <div style="text-align: center; margin-top: 1.75rem;">
            <a href="#/pet-shop/new-arrivals" class="shop-hero-cta">
              <span>View More New Arrivals</span>
              <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
        </div>
      </section>
    </div>
  `;
}

export async function setupPetShopEvents() {
  setupShopSubnavEvents();
  setupProductCardActions();

  const heroCta = document.getElementById('shop-hero-cta');
  if (heroCta) {
    heroCta.addEventListener('click', () => {
      const target = document.getElementById('pet-shop-by-pet');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // Interactive All Pets + 5 Pet Selection Filter Tabs on /pet-shop
  const tabBar = document.getElementById('home-pet-selector-bar');
  const gridEl = document.getElementById('home-pet-category-grid');
  const bestGrid = document.getElementById('home-pet-best-sellers-grid');
  const newGrid = document.getElementById('home-pet-new-arrivals-grid');

  let allProducts = getCachedProducts();
  try {
    allProducts = await fetchProducts();
    if (gridEl) {
      gridEl.innerHTML = filterProductsByPet(allProducts, activeHomePetId)
        .map((product) => renderProductCard(product))
        .join('');
    }
    if (bestGrid) {
      bestGrid.innerHTML = allProducts
        .filter((p) => p.section === 'best-sellers')
        .slice(0, 5)
        .map((product) => renderProductCard(product))
        .join('');
    }
    if (newGrid) {
      newGrid.innerHTML = allProducts
        .filter((p) => p.section === 'new-arrivals')
        .slice(0, 5)
        .map((product) => renderProductCard(product, { showNewBadge: true }))
        .join('');
    }
  } catch (err) {
    if (gridEl && allProducts.length === 0) {
      gridEl.innerHTML = '<p style="grid-column:1/-1;text-align:center;">Unable to load products from backend.</p>';
    }
  }

  if (tabBar && gridEl) {
    const tabs = Array.from(tabBar.querySelectorAll('[data-home-pet-tab]'));
    tabs.forEach((tab) => {
      tab.addEventListener('click', async () => {
        const petId = tab.getAttribute('data-home-pet-tab');
        if (!petId) return;
        activeHomePetId = petId;

        tabs.forEach((t) => {
          const active = t.getAttribute('data-home-pet-tab') === petId;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        try {
          const filtered = await fetchProducts({ pet: petId });
          gridEl.innerHTML = filtered.map((product) => renderProductCard(product)).join('');
        } catch (_) {
          const filtered = filterProductsByPet(allProducts, petId);
          gridEl.innerHTML = filtered.map((product) => renderProductCard(product)).join('');
        }
      });
    });
  }

  document.querySelectorAll('[data-scroll-target]').forEach((card) => {
    card.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = card.getAttribute('data-scroll-target');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}
