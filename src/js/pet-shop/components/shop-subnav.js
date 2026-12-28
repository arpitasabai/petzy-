/* PETZY Pet Shop Secondary Navigation Bar Component */

export const shopSubnavItems = [
  {
    id: 'shop-by-pet',
    label: 'Shop by Pet',
    route: '/pet-shop/shop-by-pet',
    dropdown: [
      { label: 'Dogs', route: '/pet-shop/shop-by-pet/dogs', icon: 'fa-solid fa-dog' },
      { label: 'Cats', route: '/pet-shop/shop-by-pet/cats', icon: 'fa-solid fa-cat' },
      { label: 'Birds', route: '/pet-shop/shop-by-pet/birds', icon: 'fa-solid fa-dove' },
      { label: 'Small Animals', route: '/pet-shop/shop-by-pet/small-animals', icon: 'fa-solid fa-carrot' },
      { label: 'Fish', route: '/pet-shop/shop-by-pet/fish', icon: 'fa-solid fa-fish' }
    ]
  },
  {
    id: 'shop-by-category',
    label: 'Shop by Category',
    route: '/pet-shop/shop-by-category',
    dropdown: [
      { label: 'Food & Treats', route: '/pet-shop/shop-by-category/food-treats', icon: 'fa-solid fa-bone' },
      { label: 'Toys & Accessories', route: '/pet-shop/shop-by-category/toys-accessories', icon: 'fa-solid fa-baseball' },
      { label: 'Grooming & Hygiene', route: '/pet-shop/shop-by-category/grooming-hygiene', icon: 'fa-solid fa-pump-soap' },
      { label: 'Beds & Furniture', route: '/pet-shop/shop-by-category/beds-furniture', icon: 'fa-solid fa-couch' },
      { label: 'Healthcare Essentials', route: '/pet-shop/shop-by-category/healthcare-essentials', icon: 'fa-solid fa-kit-medical' }
    ]
  },
  {
    id: 'best-sellers',
    label: 'Best Sellers',
    route: '/pet-shop/best-sellers',
    dropdown: null
  },
  {
    id: 'special-offers',
    label: 'Special Offers',
    route: '/pet-shop/special-offers',
    dropdown: null
  },
  {
    id: 'new-arrivals',
    label: 'New Arrivals',
    route: '/pet-shop/new-arrivals',
    dropdown: null
  }
];

/**
 * Renders the full-width Pet Shop secondary navigation bar.
 * @param {string} activePath Current hash path (e.g. '/pet-shop/shop-by-pet')
 */
export function renderShopSubnav(activePath = '') {
  return `
    <nav class="shop-subnav" id="shop-subnav" aria-label="Pet Shop Secondary Navigation">
      <div class="container shop-subnav-container">
        <ul class="shop-subnav-list" role="menubar">
          ${shopSubnavItems
            .map((item) => {
              const isActive = activePath.startsWith(item.route);
              const hasDropdown = Array.isArray(item.dropdown) && item.dropdown.length > 0;
              return `
                <li class="shop-subnav-item ${isActive ? 'active' : ''}" data-subnav-id="${item.id}" role="none">
                  <div class="shop-subnav-trigger-wrap">
                    <a
                      href="#${item.route}"
                      class="shop-subnav-link"
                      role="menuitem"
                      ${hasDropdown ? 'aria-haspopup="true" aria-expanded="false"' : ''}
                      data-subnav-link="${item.id}"
                    >
                      <span>${item.label}</span>
                      ${hasDropdown ? '<i class="fa-solid fa-chevron-down shop-subnav-chevron" aria-hidden="true"></i>' : ''}
                    </a>
                    ${
                      hasDropdown
                        ? `
                    <button
                      type="button"
                      class="shop-subnav-mobile-toggle"
                      aria-label="Toggle ${item.label} menu"
                      aria-expanded="false"
                      data-subnav-toggle="${item.id}"
                    >
                      <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                    </button>
                    `
                        : ''
                    }
                  </div>

                  ${
                    hasDropdown
                      ? `
                  <div class="shop-subnav-dropdown" role="menu" aria-label="${item.label} submenu">
                    <ul class="shop-subnav-dropdown-list">
                      ${item.dropdown
                        .map(
                          (sub) => `
                        <li role="none">
                          <a href="#${sub.route}" class="shop-subnav-dropdown-link" role="menuitem">
                            <i class="${sub.icon}" aria-hidden="true"></i>
                            <span>${sub.label}</span>
                          </a>
                        </li>
                      `
                        )
                        .join('')}
                    </ul>
                  </div>
                  `
                      : ''
                  }
                </li>
              `;
            })
            .join('')}
        </ul>
      </div>
    </nav>
  `;
}

/**
 * Attaches hover, click/tap, outside-click, and keyboard accessibility handlers
 * for the Pet Shop secondary navigation bar.
 */
export function setupShopSubnavEvents() {
  const navEl = document.getElementById('shop-subnav');
  if (!navEl) return;

  const items = Array.from(navEl.querySelectorAll('.shop-subnav-item'));
  const isTouchOrMobile = () => window.matchMedia('(max-width: 900px)').matches;

  const closeAll = (exceptItem = null) => {
    items.forEach((item) => {
      if (item !== exceptItem) {
        item.classList.remove('open');
        const link = item.querySelector('.shop-subnav-link');
        const toggle = item.querySelector('.shop-subnav-mobile-toggle');
        if (link) link.setAttribute('aria-expanded', 'false');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      }
    });
  };

  const openItem = (item) => {
    closeAll(item);
    item.classList.add('open');
    const link = item.querySelector('.shop-subnav-link');
    const toggle = item.querySelector('.shop-subnav-mobile-toggle');
    if (link) link.setAttribute('aria-expanded', 'true');
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
  };

  items.forEach((item) => {
    let closeTimer = null;
    const link = item.querySelector('.shop-subnav-link');
    const toggleBtn = item.querySelector('.shop-subnav-mobile-toggle');
    const dropdownLinks = Array.from(item.querySelectorAll('.shop-subnav-dropdown-link'));

    // Desktop hover: open immediately, close with slight grace delay when leaving item+dropdown
    item.addEventListener('mouseenter', () => {
      if (isTouchOrMobile()) return;
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      openItem(item);
    });

    item.addEventListener('mouseleave', () => {
      if (isTouchOrMobile()) return;
      closeTimer = setTimeout(() => {
        item.classList.remove('open');
        if (link) link.setAttribute('aria-expanded', 'false');
      }, 120);
    });

    // Mobile toggle button: tap to expand/collapse dropdown without leaving page
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (item.classList.contains('open')) {
          closeAll();
        } else {
          openItem(item);
        }
      });
    }

    // Keyboard accessibility: ArrowDown opens dropdown & focuses first link; Escape closes
    if (link) {
      link.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          openItem(item);
          dropdownLinks[0]?.focus();
        } else if (e.key === 'Escape') {
          closeAll();
          link.focus();
        }
      });
    }

    dropdownLinks.forEach((subLink, idx) => {
      subLink.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeAll();
          link?.focus();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          dropdownLinks[(idx + 1) % dropdownLinks.length]?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (idx === 0) {
            link?.focus();
          } else {
            dropdownLinks[idx - 1]?.focus();
          }
        }
      });

      subLink.addEventListener('click', () => {
        closeAll();
      });
    });

    item.addEventListener('focusout', (e) => {
      if (!item.contains(e.relatedTarget)) {
        item.classList.remove('open');
        if (link) link.setAttribute('aria-expanded', 'false');
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // Close dropdowns when clicking outside or pressing Escape
  document.addEventListener('click', (e) => {
    if (!navEl.contains(e.target)) {
      closeAll();
    }
  });
}
