/* PETZY Pet Shop Category Landing Reusable Components */
import { petSelectionList, petBannersByPet } from '../pet-categories-data.js';

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' fill='none'%3E%3Crect width='400' height='300' fill='%23EEF5EC'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23174A3A' font-family='sans-serif' font-size='18' font-weight='700'%3EPETZY Shop%3C/text%3E%3C/svg%3E";

/**
 * Renders a pet-specific promotional banner for each Shop by Pet subcategory page.
 * @param {string} activePetId
 */
export function renderPetLandingHeroBanner(activePetId = 'dogs') {
  const banner = petBannersByPet[activePetId] || petBannersByPet.dogs;
  const isDogs = activePetId === 'dogs';

  return `
    <section class="pet-subbanner animate-fade-up" id="pet-shop-subbanner" data-pet-banner="${activePetId}">
      <div class="container">
        <div class="pet-subbanner-card pet-subbanner-card--campaign ${isDogs ? 'pet-subbanner-card--dogs-full' : ''}">
          <img
            src="${banner.image}"
            alt="${banner.imageAlt}"
            class="${isDogs ? 'pet-subbanner-dogs-img' : 'pet-subbanner-campaign-img'}"
            decoding="async"
            onerror="this.src='${FALLBACK_IMAGE}'"
          >
          ${isDogs ? '' : '<div class="pet-subbanner-campaign-scrim" aria-hidden="true"></div>'}
          <div class="${isDogs ? 'pet-subbanner-dogs-content' : 'pet-subbanner-campaign-content'}">
            <h1 class="pet-subbanner-heading">${banner.title}</h1>
            <p class="pet-subbanner-subtitle">${banner.subtitle}</p>
            <button type="button" class="shop-hero-cta" id="shop-landing-hero-cta">
              <span>${banner.ctaText}</span>
              <span class="shop-hero-cta-arrow" aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  `;
}

/**
 * Renders the 5 horizontally aligned pet selection pill buttons.
 * @param {string} activePetId
 */
export function renderPetSelectorTabs(activePetId) {
  return `
    <section class="pet-selector-section" id="pet-selector-bar" aria-label="Select Pet Type">
      <div class="container">
        <div class="pet-selector-bar" role="tablist" aria-label="Pet Types">
          <a
            href="#/pet-shop/shop-by-pet"
            class="pet-selector-pill ${activePetId === 'all' ? 'active' : ''}"
            role="tab"
            aria-selected="${activePetId === 'all' ? 'true' : 'false'}"
            data-pet-tab="all"
          >
            All Pets
          </a>
          ${petSelectionList
            .map((pet) => {
              const isActive = pet.id === activePetId;
              return `
                <a
                  href="#${pet.route}"
                  class="pet-selector-pill ${isActive ? 'active' : ''}"
                  role="tab"
                  aria-selected="${isActive ? 'true' : 'false'}"
                  data-pet-tab="${pet.id}"
                >
                  ${pet.label}
                </a>
              `;
            })
            .join('')}
        </div>
      </div>
    </section>
  `;
}

/**
 * Renders a wireframe-structured category card:
 * Upper portion: large category image; Lower portion: separate text area with category name.
 */
export function renderWireframeCategoryCard(petId, category) {
  return `
    <a
      href="#/pet-shop/shop-by-pet/${petId}/${category.id}"
      class="pet-category-card"
      data-pet-category-card="${category.id}"
    >
      <div class="pet-category-card-media">
        <img
          src="${category.image}"
          alt="${category.name}"
          loading="lazy"
          onerror="this.src='${FALLBACK_IMAGE}'"
        >
      </div>
      <div class="pet-category-card-body">
        <h3 class="pet-category-card-title">${category.name}</h3>
      </div>
    </a>
  `;
}
