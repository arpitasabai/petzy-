/* PETZY Pet Shop Dedicated Collection & Category Pages */
import { petShopData } from '../pet-shop/pet-shop-data.js';
import { fetchProducts, getCachedProducts } from '../services/product-api.js';
import {
  categoryBannersBySlug,
  petFilterTabs,
  filterProductsByPet
} from '../pet-shop/pet-categories-data.js';
import {
  renderProductCard,
  setupProductCardActions
} from '../pet-shop/components/shop-cards.js';
import { renderShopSubnav, setupShopSubnavEvents } from '../pet-shop/components/shop-subnav.js';

const COLLECTION_META = {
  'shop-by-pet': {
    title: 'Shop by Pet',
    subtitle: 'Select your companion to explore tailored food, toys, habitats, and care essentials.',
    badge: 'Species Collections',
    image: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80'
  },
  'shop-by-category': {
    title: 'Shop by Category',
    subtitle: 'Browse vet-approved pet essentials organized by daily care department.',
    badge: 'Shop Departments',
    image: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=900&q=80'
  },
  'best-sellers': {
    title: 'Best Sellers',
    subtitle: 'Most-loved pet food, beds, toys, and wellness picks trusted by PETZY pet parents.',
    badge: 'Top Rated',
    image: 'https://images.unsplash.com/photo-1568640347023-a616a30bc3bd?auto=format&fit=crop&w=900&q=80'
  },
  'special-offers': {
    title: 'Special Offers',
    subtitle: 'Save on curated wellness bundles, seasonal discounts, and free delivery deals.',
    badge: 'Limited Deals',
    image: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80'
  },
  'new-arrivals': {
    title: 'New Arrivals',
    subtitle: 'Freshly added feeders, cozy hideaways, nutrition mixes, and aquatic kits.',
    badge: 'Just Landed',
    image: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=900&q=80'
  }
};

const CATEGORY_SLUG_MAP = {
  'food-treats': 'Food & Treats',
  'toys-accessories': 'Toys & Accessories',
  'grooming-hygiene': 'Grooming & Hygiene',
  'beds-furniture': 'Beds & Furniture',
  'healthcare-essentials': 'Healthcare Essentials'
};

let categoryFilterState = {
  pet: 'all',
  subcategory: 'all',
  brand: 'all',
  priceRange: 'all',
  inStockOnly: false,
  search: '',
  sort: 'popular'
};

function formatSlugTitle(slug) {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function getFilteredCategoryProducts(baseProducts) {
  let list = filterProductsByPet(baseProducts, categoryFilterState.pet);

  if (categoryFilterState.subcategory !== 'all') {
    list = list.filter(
      (p) => (p.subcategory || '').toLowerCase() === categoryFilterState.subcategory.toLowerCase()
    );
  }

  const q = categoryFilterState.search.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        (p.petType || '').toLowerCase().includes(q)
    );
  }

  const sorted = [...list];
  if (categoryFilterState.sort === 'price-asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (categoryFilterState.sort === 'price-desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (categoryFilterState.sort === 'newest') {
    sorted.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
  } else {
    sorted.sort(
      (a, b) =>
        Number(b.section === 'best-sellers') - Number(a.section === 'best-sellers') ||
        (b.discountPercent || 0) - (a.discountPercent || 0)
    );
  }

  return sorted;
}

export function renderPetShopCollection(cleanPath) {
  const parts = cleanPath.replace(/^\/pet-shop\/?/, '').split('/').filter(Boolean);
  const section = parts[0] || 'shop-by-pet';
  const subSlug = parts[1] || null;

  // Reset category filters when opening a category page
  categoryFilterState = {
    pet: 'all',
    subcategory: 'all',
    brand: 'all',
    priceRange: 'all',
    inStockOnly: false,
    search: '',
    sort: 'popular'
  };

  const meta = COLLECTION_META[section] || COLLECTION_META['shop-by-pet'];
  const activeCategorySlug = section === 'shop-by-category' ? subSlug || 'food-treats' : null;
  const pageTitle = activeCategorySlug
    ? CATEGORY_SLUG_MAP[activeCategorySlug] || formatSlugTitle(activeCategorySlug)
    : subSlug
      ? `${formatSlugTitle(subSlug)}`
      : meta.title;

  let bodyHtml = '';

  if (section === 'shop-by-pet') {
    const petFilterMap = {
      dogs: 'Dogs',
      cats: 'Cats',
      birds: 'Birds',
      'small-animals': 'Small Animals',
      fish: 'Fish'
    };
    const petName = subSlug ? petFilterMap[subSlug] : null;
    const allProducts = getCachedProducts();
    const matchingProducts = petName
      ? allProducts.filter((p) => p.petType.toLowerCase().includes(petName.toLowerCase()))
      : allProducts;

    bodyHtml = `
      <div class="shop-products-grid shop-compact-grid" id="collection-pet-grid" data-pet-filter="${subSlug || 'all'}">
        ${matchingProducts.map((p) => renderProductCard(p)).join('')}
      </div>
    `;
  } else if (section === 'shop-by-category') {
    const catName = CATEGORY_SLUG_MAP[activeCategorySlug] || 'Food & Treats';
    const allProducts = getCachedProducts();
    const categoryProducts = allProducts.filter(
      (p) => p.category.toLowerCase() === catName.toLowerCase()
    );
    const subcategories = [
      'all',
      ...new Set(categoryProducts.map((p) => p.subcategory).filter(Boolean))
    ];
    const filteredProducts = getFilteredCategoryProducts(categoryProducts);

    bodyHtml = `
      <div class="cat-filter-toolbar" id="cat-filter-toolbar" data-category-name="${catName}">
        <div class="cat-filter-top-row">
          <div class="cat-pet-pills" role="tablist" aria-label="Filter by Pet Type">
            ${petFilterTabs
              .map(
                (pet) => `
              <button
                type="button"
                class="pet-selector-pill cat-filter-pill ${pet.id === 'all' ? 'active' : ''}"
                data-cat-pet-filter="${pet.id}"
                aria-selected="${pet.id === 'all' ? 'true' : 'false'}"
              >
                ${pet.label}
              </button>
            `
              )
              .join('')}
          </div>

          <div class="cat-search-sort-group">
            <div class="cat-search-box">
              <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
              <input
                type="search"
                id="cat-search-input"
                placeholder="Search in ${catName}..."
                aria-label="Search within ${catName}"
              >
            </div>

            <select id="cat-brand-select" class="cat-sort-select" aria-label="Filter by brand">
              <option value="all">All Brands</option>
            </select>

            <select id="cat-price-select" class="cat-sort-select" aria-label="Filter by price">
              <option value="all">All Prices</option>
              <option value="0-500">Under ₹500</option>
              <option value="500-1500">₹500 – ₹1,500</option>
              <option value="1500-999999">Above ₹1,500</option>
            </select>

            <label class="cat-stock-toggle">
              <input type="checkbox" id="cat-stock-check">
              <span>In Stock</span>
            </label>

            <select id="cat-sort-select" class="cat-sort-select" aria-label="Sort products">
              <option value="popular">Sort: Popularity</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest First</option>
            </select>
          </div>
        </div>

        <div class="cat-subcat-row">
          <div class="cat-subcat-pills" id="cat-subcat-pills">
            ${subcategories
              .map(
                (sub) => `
              <button
                type="button"
                class="cat-subcat-pill ${sub === 'all' ? 'active' : ''}"
                data-cat-sub-filter="${sub}"
              >
                ${sub === 'all' ? `All ${catName}` : sub}
              </button>
            `
              )
              .join('')}
          </div>
          <span class="cat-results-count" id="cat-results-count">
            Showing ${filteredProducts.length} product${filteredProducts.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <div class="shop-products-grid shop-compact-grid" id="cat-filtered-products-grid">
        ${filteredProducts.map((p) => renderProductCard(p)).join('')}
      </div>
    `;
  } else if (section === 'best-sellers') {
    const bestSellers = getCachedProducts().filter((p) => p.section === 'best-sellers');
    bodyHtml = `
      <div class="shop-products-grid shop-compact-grid" id="collection-section-grid" data-section-filter="best-sellers">
        ${bestSellers.map((p) => renderProductCard(p)).join('')}
      </div>
    `;
  } else if (section === 'special-offers') {
    const specialOffersList = getCachedProducts().filter((p) => p.section === 'special-offers');
    bodyHtml = `
      <div class="shop-offers-banner" style="margin-bottom: 3rem;">
        <div class="shop-offers-content">
          <div class="shop-offers-badge">
            <i class="fa-solid fa-tags"></i>
            <span>${petShopData.specialOffers.badge}</span>
          </div>
          <h2>${petShopData.specialOffers.title}</h2>
          <p>${petShopData.specialOffers.description}</p>
          <div class="shop-offers-cards">
            ${petShopData.specialOffers.highlights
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
          <img src="${petShopData.specialOffers.image}" alt="${petShopData.specialOffers.imageAlt}" loading="lazy">
        </div>
      </div>
      <div class="shop-products-grid shop-compact-grid" id="collection-section-grid" data-section-filter="special-offers">
        ${specialOffersList.map((p) => renderProductCard(p)).join('')}
      </div>
    `;
  } else {
    const newArrivals = getCachedProducts().filter((p) => p.section === 'new-arrivals');
    bodyHtml = `
      <div class="shop-products-grid shop-compact-grid" id="collection-section-grid" data-section-filter="new-arrivals">
        ${newArrivals.map((p) => renderProductCard(p, { showNewBadge: true })).join('')}
      </div>
    `;
  }

  const categoryBanner =
    activeCategorySlug ? categoryBannersBySlug[activeCategorySlug] : null;

  const bannerHtml =
    section === 'shop-by-category'
      ? `
      <section class="pet-subbanner animate-fade-up">
        <div class="container">
          <div class="cat-food-banner-wrap">
            <img
              src="/images/food-treats-banner.jpg"
              alt="Good Food. Happier Pets. Wholesome nutrition, tasty treats and natural goodness for every pet."
              class="cat-food-banner-img"
              decoding="async"
            >
            <button
              type="button"
              class="cat-food-banner-btn"
              id="cat-banner-scroll-cta"
            >
              <span>Browse Food &amp; Treats</span>
              <span class="shop-hero-cta-arrow" aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>
      </section>
    `
      : section === 'best-sellers'
        ? `
      <section class="pet-subbanner animate-fade-up">
        <div class="container">
          <div class="cat-food-banner-wrap">
            <img
              src="/images/best-sellers-banner.jpg"
              alt="Best Sellers — Most-loved pet food, beds, toys, and wellness picks trusted by PETZY pet parents."
              class="cat-food-banner-img"
              decoding="async"
            >
            <a
              href="#/pet-shop"
              class="cat-food-banner-btn cat-best-sellers-btn"
            >
              <span>Back to Pet Shop Home</span>
              <span class="shop-hero-cta-arrow shop-hero-cta-arrow--left" aria-hidden="true">&larr;</span>
            </a>
          </div>
        </div>
      </section>
    `
        : section === 'special-offers'
          ? `
      <section class="pet-subbanner animate-fade-up">
        <div class="container">
          <div class="cat-food-banner-wrap">
            <img
              src="/images/special-offers-banner.jpg"
              alt="Special Offers — Big savings on your favourite pet essentials. Because they deserve the best!"
              class="cat-food-banner-img"
              decoding="async"
            >
            <button
              type="button"
              class="cat-food-banner-btn cat-special-offers-btn"
              id="cat-banner-scroll-cta"
            >
              <span>Shop Special Offers</span>
              <span class="shop-hero-cta-arrow" aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>
      </section>
    `
          : section === 'new-arrivals'
            ? `
      <section class="pet-subbanner animate-fade-up">
        <div class="container">
          <div class="cat-food-banner-wrap">
            <img
              src="/images/new-arrivals-banner.jpg"
              alt="New Arrivals — Discover the latest pet essentials, handpicked for your furry friends!"
              class="cat-food-banner-img"
              decoding="async"
            >
            <button
              type="button"
              class="cat-food-banner-btn cat-new-arrivals-btn"
              id="cat-banner-scroll-cta"
            >
              <span>Shop New Arrivals</span>
              <span class="shop-hero-cta-arrow" aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>
      </section>
    `
            : categoryBanner
              ? `
      <section class="pet-subbanner animate-fade-up">
        <div class="container">
          <div class="pet-subbanner-card cat-campaign-banner cat-campaign--${categoryBanner.variant}">
            <div class="cat-campaign-bg-shape-1" aria-hidden="true"></div>
            <div class="cat-campaign-bg-shape-2" aria-hidden="true"></div>

            <div class="cat-campaign-content">
              <h1 class="pet-subbanner-heading">${categoryBanner.heading}</h1>
              <p class="pet-subbanner-subtitle">${categoryBanner.subtitle}</p>
              <button type="button" class="shop-hero-cta" id="cat-banner-scroll-cta">
                <span>${categoryBanner.ctaText}</span>
                <span class="shop-hero-cta-arrow" aria-hidden="true">&rarr;</span>
              </button>
            </div>

            <div class="cat-campaign-visual">
              <div class="cat-campaign-photo cat-campaign-photo--primary">
                <img src="${categoryBanner.primaryImage}" alt="${categoryBanner.primaryAlt}" decoding="async">
              </div>
              <div class="cat-campaign-photo cat-campaign-photo--secondary">
                <img src="${categoryBanner.secondaryImage}" alt="${categoryBanner.secondaryAlt}" decoding="async">
              </div>
              <div class="cat-campaign-photo cat-campaign-photo--accent">
                <img src="${categoryBanner.accentImage}" alt="${categoryBanner.accentAlt}" decoding="async">
              </div>
            </div>
          </div>
        </div>
      </section>
    `
              : `
      <section class="pet-subbanner animate-fade-up">
        <div class="container">
          <div class="pet-subbanner-card">
            <div class="pet-subbanner-content">
              <span class="pet-subbanner-badge">${meta.badge}</span>
              <h1 class="pet-subbanner-heading">${pageTitle}</h1>
              <p class="pet-subbanner-subtitle">${meta.subtitle}</p>
              <a href="#/pet-shop" class="pet-back-link">
                <i class="fa-solid fa-arrow-left"></i>
                <span>Back to Pet Shop Home</span>
              </a>
            </div>
            <div class="pet-subbanner-media">
              <img src="${meta.image}" alt="${pageTitle}">
            </div>
          </div>
        </div>
      </section>
    `;

  return `
    <div class="pet-shop-page">
      ${renderShopSubnav(cleanPath)}
      ${bannerHtml}

      <section class="section" id="cat-collection-products">
        <div class="container">
          ${bodyHtml}
        </div>
      </section>
    </div>
  `;
}

export async function setupPetShopCollectionEvents() {
  setupShopSubnavEvents();
  setupProductCardActions();

  const cta = document.getElementById('cat-banner-scroll-cta');
  if (cta) {
    cta.addEventListener('click', () => {
      const target = document.getElementById('cat-collection-products');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // Dynamic backend load for Best Sellers, Special Offers, New Arrivals
  const sectionGrid = document.getElementById('collection-section-grid');
  if (sectionGrid) {
    const sectionAttr = sectionGrid.getAttribute('data-section-filter');
    try {
      const items = await fetchProducts({ section: sectionAttr });
      sectionGrid.innerHTML = items
        .map((p) => renderProductCard(p, { showNewBadge: sectionAttr === 'new-arrivals' }))
        .join('');
    } catch (_) {}
  }

  const petGrid = document.getElementById('collection-pet-grid');
  if (petGrid) {
    const petAttr = petGrid.getAttribute('data-pet-filter') || 'all';
    try {
      const items = await fetchProducts({ pet: petAttr });
      petGrid.innerHTML = items.map((p) => renderProductCard(p)).join('');
    } catch (_) {}
  }

  const toolbar = document.getElementById('cat-filter-toolbar');
  const gridEl = document.getElementById('cat-filtered-products-grid');
  if (!toolbar || !gridEl) return;

  const categoryName = toolbar.getAttribute('data-category-name') || 'Food & Treats';
  let baseProducts = getCachedProducts().filter(
    (p) => p.category.toLowerCase() === categoryName.toLowerCase()
  );

  const countEl = document.getElementById('cat-results-count');
  const searchInput = document.getElementById('cat-search-input');
  const sortSelect = document.getElementById('cat-sort-select');
  const brandSelect = document.getElementById('cat-brand-select');
  const priceSelect = document.getElementById('cat-price-select');
  const stockCheck = document.getElementById('cat-stock-check');
  const petBtns = Array.from(toolbar.querySelectorAll('[data-cat-pet-filter]'));
  const subcatPillsWrap = document.getElementById('cat-subcat-pills');

  const bindSubBtns = () => {
    const currentSubBtns = Array.from(toolbar.querySelectorAll('[data-cat-sub-filter]'));
    currentSubBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = btn.getAttribute('data-cat-sub-filter') || 'all';
        categoryFilterState.subcategory = sub;
        currentSubBtns.forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-cat-sub-filter') === sub);
        });
        refreshGrid();
      });
    });
  };

  try {
    baseProducts = await fetchProducts({ category: categoryName });
    if (brandSelect) {
      const brands = [...new Set(baseProducts.map((p) => p.brand).filter(Boolean))].sort();
      brandSelect.innerHTML =
        '<option value="all">All Brands</option>' +
        brands.map((b) => `<option value="${b}">${b}</option>`).join('');
    }
    if (subcatPillsWrap) {
      const subcategories = ['all', ...new Set(baseProducts.map((p) => p.subcategory).filter(Boolean))];
      subcatPillsWrap.innerHTML = subcategories
        .map(
          (sub) => `
          <button
            type="button"
            class="cat-subcat-pill ${sub === categoryFilterState.subcategory ? 'active' : ''}"
            data-cat-sub-filter="${sub}"
          >
            ${sub === 'all' ? `All ${categoryName}` : sub}
          </button>
        `
        )
        .join('');
      bindSubBtns();
    }
  } catch (_) {}

  const refreshGrid = async () => {
    let filtered = getFilteredCategoryProducts(baseProducts);
    try {
      const [minP, maxP] =
        categoryFilterState.priceRange !== 'all'
          ? categoryFilterState.priceRange.split('-')
          : [null, null];
      filtered = await fetchProducts({
        category: categoryName,
        pet: categoryFilterState.pet,
        subcategory: categoryFilterState.subcategory,
        brand: categoryFilterState.brand,
        minPrice: minP,
        maxPrice: maxP,
        inStock: categoryFilterState.inStockOnly ? 'true' : '',
        q: categoryFilterState.search,
        sort: categoryFilterState.sort
      });
    } catch (_) {}

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} product${filtered.length === 1 ? '' : 's'}`;
    }
    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <div class="cat-empty-state">
          <i class="fa-solid fa-paw"></i>
          <h3>No matching products found</h3>
          <p>Try clearing your search or selecting "All Pets" to view all ${categoryName} items.</p>
          <button type="button" class="shop-hero-cta" id="cat-reset-filters-btn">Reset Filters</button>
        </div>
      `;
      const resetBtn = document.getElementById('cat-reset-filters-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          categoryFilterState = {
            pet: 'all',
            subcategory: 'all',
            brand: 'all',
            priceRange: 'all',
            inStockOnly: false,
            search: '',
            sort: 'popular'
          };
          if (searchInput) searchInput.value = '';
          if (sortSelect) sortSelect.value = 'popular';
          if (brandSelect) brandSelect.value = 'all';
          if (priceSelect) priceSelect.value = 'all';
          if (stockCheck) stockCheck.checked = false;
          petBtns.forEach((b) => {
            const active = b.getAttribute('data-cat-pet-filter') === 'all';
            b.classList.toggle('active', active);
            b.setAttribute('aria-selected', active ? 'true' : 'false');
          });
          Array.from(toolbar.querySelectorAll('[data-cat-sub-filter]')).forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-cat-sub-filter') === 'all');
          });
          refreshGrid();
        });
      }
      return;
    }

    gridEl.innerHTML = filtered.map((p) => renderProductCard(p)).join('');
  };

  refreshGrid();

  petBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const petId = btn.getAttribute('data-cat-pet-filter') || 'all';
      categoryFilterState.pet = petId;
      petBtns.forEach((b) => {
        const active = b.getAttribute('data-cat-pet-filter') === petId;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      refreshGrid();
    });
  });

  bindSubBtns();

  if (brandSelect) {
    brandSelect.addEventListener('change', (e) => {
      categoryFilterState.brand = e.target.value || 'all';
      refreshGrid();
    });
  }

  if (priceSelect) {
    priceSelect.addEventListener('change', (e) => {
      categoryFilterState.priceRange = e.target.value || 'all';
      refreshGrid();
    });
  }

  if (stockCheck) {
    stockCheck.addEventListener('change', (e) => {
      categoryFilterState.inStockOnly = Boolean(e.target.checked);
      refreshGrid();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      categoryFilterState.search = e.target.value || '';
      refreshGrid();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      categoryFilterState.sort = e.target.value || 'popular';
      refreshGrid();
    });
  }
}
