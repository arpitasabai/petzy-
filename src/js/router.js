/* PETZY Client-Side SPA Router (Dynamic Routes & Milestone 1 + Milestone 2 Pages) */
import { renderHome, setupHomeEvents } from './pages/home.js';
import { renderAbout, setupAboutEvents } from './pages/about.js';
import { renderServices, setupServicesEvents } from './pages/services.js';
import { renderServiceDetail, setupServiceDetailEvents } from './pages/service-detail.js';
import { renderVeterinarians, setupVeterinariansEvents } from './pages/veterinarians.js';
import { renderVeterinarianProfile, setupVeterinarianProfileEvents } from './pages/veterinarian-profile.js';
import { renderContact, setupContactEvents } from './pages/contact.js';
import { renderFaq, setupFaqEvents } from './pages/faq.js';
import { renderLogin, setupLoginEvents } from './pages/login.js';
import { renderRegister, setupRegisterEvents } from './pages/register.js';
import { renderPrivacyPolicy, setupPrivacyPolicyEvents } from './pages/privacy-policy.js';
import { renderTermsConditions, setupTermsConditionsEvents } from './pages/terms-conditions.js';
import { renderDashboard, setupDashboardEvents } from './pages/dashboard.js';
import { renderPetProfile, setupPetProfileEvents } from './pages/pet-profile.js';
import { renderScheduleAppointment, setupScheduleAppointmentEvents, resetBookingState } from './pages/schedule-appointment.js';
import { renderAdmin, setupAdminEvents } from './pages/admin.js';
import { renderAdminLogin, setupAdminLoginEvents } from './pages/admin/admin-login.js';
import { renderPetShop, setupPetShopEvents } from './pages/pet-shop.js';
import { renderPetShopCollection, setupPetShopCollectionEvents } from './pages/pet-shop-collection.js';
import { renderPetLandingPage, setupPetLandingEvents } from './pages/pet-shop-pet-landing.js';
import { mountPetShopProductDetail } from './pages/pet-shop-product-detail.js';
import { renderWishlistPage, setupWishlistPageEvents } from './pages/pet-shop-wishlist.js';
import { renderCartPage, setupCartPageEvents } from './pages/pet-shop-cart.js';
import { renderCheckoutPage, setupCheckoutPageEvents } from './pages/pet-shop-checkout.js';
import { renderOrdersPage, setupOrdersPageEvents } from './pages/pet-shop-orders.js';
import { updateActiveNav } from './components/header.js';
import { getDoctorById, getServiceById } from './services/storage.js';
import { getSmartParentRoute } from './components/back-button.js';
import { getCurrentUser, isAdmin } from './services/auth.js';
import { setPendingCartAction } from './services/shop-state.js';
import { showToast } from './components/toast.js';

const routes = {
  '/': { render: renderHome, setup: setupHomeEvents, title: 'PETZY — Because Every Paw Deserves the Best Care' },
  '/about': { render: renderAbout, setup: setupAboutEvents, title: 'About Us — PETZY Veterinary Care' },
  '/services': { render: renderServices, setup: setupServicesEvents, title: 'Services — PETZY Veterinary Hospital' },
  '/pet-shop': { render: renderPetShop, setup: setupPetShopEvents, title: 'Pet Shop — PETZY Veterinary & Pet Care' },
  '/pet-shop/wishlist': { render: renderWishlistPage, setup: setupWishlistPageEvents, title: 'My Wishlist — PETZY Pet Shop' },
  '/pet-shop/cart': { render: renderCartPage, setup: setupCartPageEvents, title: 'Shopping Cart — PETZY Pet Shop' },
  '/pet-shop/checkout': { render: renderCheckoutPage, setup: setupCheckoutPageEvents, title: 'Checkout — PETZY Pet Shop' },
  '/pet-shop/orders': { render: () => renderOrdersPage(null), setup: () => setupOrdersPageEvents(null), title: 'My Orders — PETZY Pet Shop' },
  '/service-detail': { render: renderServiceDetail, setup: setupServiceDetailEvents, title: 'Veterinary Consultation — PETZY' },
  '/veterinarians': { render: renderVeterinarians, setup: setupVeterinariansEvents, title: 'Meet Our Veterinary Experts — PETZY' },
  '/veterinarian-profile': { render: renderVeterinarianProfile, setup: setupVeterinarianProfileEvents, title: 'Veterinarian Profile — PETZY' },
  '/contact': { render: renderContact, setup: setupContactEvents, title: 'Contact & Appointments — PETZY Veterinary Hospital' },
  '/faq': { render: renderFaq, setup: setupFaqEvents, title: 'Frequently Asked Questions — PETZY' },
  '/login': { render: renderLogin, setup: setupLoginEvents, title: 'Pet Parent Portal Sign In — PETZY' },
  '/register': { render: renderRegister, setup: setupRegisterEvents, title: 'Register New Patient Account — PETZY' },
  '/dashboard': { render: renderDashboard, setup: setupDashboardEvents, title: 'Customer Dashboard — PETZY Veterinary Care' },
  '/schedule-appointment': { render: renderScheduleAppointment, setup: setupScheduleAppointmentEvents, title: 'Schedule Veterinary Appointment — PETZY' },
  '/book-appointment': { render: renderScheduleAppointment, setup: setupScheduleAppointmentEvents, title: 'Schedule Veterinary Appointment — PETZY' },
  '/admin/login': { render: renderAdminLogin, setup: setupAdminLoginEvents, title: 'Hospital Administration Sign In — PETZY' },
  '/admin': { render: renderAdmin, setup: setupAdminEvents, title: 'Hospital Administration — PETZY' },
  '/admin/dashboard': { render: renderAdmin, setup: setupAdminEvents, title: 'Hospital Administration — PETZY' },
  '/admin/customers': { render: renderAdmin, setup: setupAdminEvents, title: 'Customer Management — PETZY Admin' },
  '/admin/services': { render: renderAdmin, setup: setupAdminEvents, title: 'Services Catalog — PETZY Admin' },
  '/admin/veterinarians': { render: renderAdmin, setup: setupAdminEvents, title: 'Veterinarians Management — PETZY Admin' },
  '/admin/availability': { render: renderAdmin, setup: setupAdminEvents, title: 'Doctor Schedules & Availability — PETZY Admin' },
  '/admin/appointments': { render: renderAdmin, setup: setupAdminEvents, title: 'Global Appointments — PETZY Admin' },
  '/admin/payments': { render: renderAdmin, setup: setupAdminEvents, title: 'Payments & Revenue Ledger — PETZY Admin' },
  '/privacy-policy': { render: renderPrivacyPolicy, setup: setupPrivacyPolicyEvents, title: 'Privacy Policy — PETZY Veterinary Care' },
  '/privacy': { render: renderPrivacyPolicy, setup: setupPrivacyPolicyEvents, title: 'Privacy Policy — PETZY Veterinary Care' },
  '/terms-conditions': { render: renderTermsConditions, setup: setupTermsConditionsEvents, title: 'Terms & Conditions — PETZY Veterinary Care' },
  '/terms': { render: renderTermsConditions, setup: setupTermsConditionsEvents, title: 'Terms & Conditions — PETZY Veterinary Care' }
};

export function navigateTo(path) {
  window.location.hash = `#${path}`;
}

let currentActiveRoute = null;

export function handleRoute() {
  if (
    typeof window !== 'undefined' &&
    !window.location.hash &&
    window.location.pathname &&
    window.location.pathname !== '/'
  ) {
    const normalized = `${window.location.pathname}${window.location.search || ''}`;
    window.history.replaceState(null, '', `/#${normalized}`);
  }
  const fullRawHash = window.location.hash || '#/';
  const fullHash = fullRawHash.slice(1) || '/';
  const cleanPath = fullHash.split('?')[0].split('#')[0] || '/';
  
  if (typeof window !== 'undefined') {
    window.petzyHandleRoute = handleRoute;
    window.petzyNavCount = (window.petzyNavCount || 0) + 1;
  }

  if (currentActiveRoute && currentActiveRoute !== fullHash) {
    window.petzyPreviousRoute = currentActiveRoute;
  }
  currentActiveRoute = fullHash;

  // Reset booking wizard to start from beginning when leaving or entering fresh
  if (cleanPath !== '/book-appointment' && cleanPath !== '/schedule-appointment') {
    resetBookingState();
  } else if (!fullHash.includes('?') && !fullHash.includes('paypal_success')) {
    resetBookingState();
  }

  const appRoot = document.getElementById('app-root');
  if (!appRoot) return;

  // ----------------------------------------------------
  // STRICT ROUTE & ROLE-BASED ACCESS CONTROL (RBAC) GUARD
  // ----------------------------------------------------
  const currentUser = getCurrentUser();
  const isUserAdmin = isAdmin();

  // Guard 1: Any /admin/* route (except /admin/login) requires admin role
  if (cleanPath.startsWith('/admin') && cleanPath !== '/admin/login') {
    if (!currentUser) {
      showToast('Administrative authorization required. Please sign in.', 'coral', 'fa-solid fa-shield-halved');
      window.location.hash = '#/admin/login';
      return;
    }
    if (!isUserAdmin) {
      showToast('Access Denied: Restricted to PETZY hospital administrators.', 'coral', 'fa-solid fa-ban');
      window.location.hash = '#/dashboard';
      return;
    }
  }

  // Guard 2: Customer /dashboard requires authenticated customer session (Admins redirected to admin panel)
  if (cleanPath === '/dashboard') {
    if (!currentUser) {
      showToast('Please sign in to access your customer dashboard.', 'coral', 'fa-solid fa-user-lock');
      window.location.hash = '#/login';
      return;
    }
    if (isUserAdmin) {
      window.location.hash = '#/admin/dashboard';
      return;
    }
  }

  // Guard 3: If authenticated admin visits /admin/login, redirect to /admin/dashboard
  if (cleanPath === '/admin/login' && currentUser && isUserAdmin) {
    window.location.hash = '#/admin/dashboard';
    return;
  }

  // Guard 4: Pet Shop Cart, Wishlist, Checkout & Orders require authenticated PETZY user
  const protectedShopPaths = ['/pet-shop/cart', '/pet-shop/wishlist', '/pet-shop/checkout', '/pet-shop/orders'];
  if (
    (protectedShopPaths.includes(cleanPath) || cleanPath.startsWith('/pet-shop/orders/')) &&
    !currentUser
  ) {
    setPendingCartAction({ returnHash: `#${cleanPath}` });
    showToast('Please sign in to your PETZY account to continue.', 'coral', 'fa-solid fa-user-lock');
    window.location.hash = '#/login';
    return;
  }

  // 4. Individual Order Details route: /pet-shop/orders/:orderId
  if (cleanPath.startsWith('/pet-shop/orders/')) {
    const orderId = decodeURIComponent(
      cleanPath.replace('/pet-shop/orders/', '').replace(/\/$/, '')
    );
    appRoot.innerHTML = renderOrdersPage(orderId);
    setupOrdersPageEvents(orderId);
    document.title = `Order ${orderId} — PETZY Pet Shop`;
    updateActiveNav('/pet-shop');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // 1. Dynamic veterinarian profile route: /veterinarians/:doctorId
  if (cleanPath.startsWith('/veterinarians/') && cleanPath.length > '/veterinarians/'.length) {
    const doctorId = cleanPath.replace('/veterinarians/', '').replace(/\/$/, '');
    const doctor = getDoctorById(doctorId);
    
    appRoot.innerHTML = renderVeterinarianProfile(doctorId);
    if (typeof setupVeterinarianProfileEvents === 'function') {
      setupVeterinarianProfileEvents();
    }

    document.title = `${doctor.name} (${doctor.title}) — PETZY`;
    updateActiveNav('/veterinarians');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // 2. Dynamic service detail route: /service-detail?id=... or /services/:serviceId
  if (cleanPath === '/service-detail' || (cleanPath.startsWith('/services/') && cleanPath.length > '/services/'.length)) {
    let serviceId = null;
    if (fullHash.includes('?id=')) {
      serviceId = fullHash.split('?id=')[1]?.split('&')[0];
    } else if (cleanPath.startsWith('/services/')) {
      serviceId = cleanPath.replace('/services/', '').replace(/\/$/, '');
    }
    const service = getServiceById(serviceId);
    
    appRoot.innerHTML = renderServiceDetail(serviceId);
    if (typeof setupServiceDetailEvents === 'function') {
      setupServiceDetailEvents();
    }

    document.title = `${service.title} — PETZY`;
    updateActiveNav('/services');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // 3. Query/Legacy based veterinarian-profile route: /veterinarian-profile?id=...
  if (cleanPath === '/veterinarian-profile') {
    let doctorId = null;
    if (fullHash.includes('?id=')) {
      doctorId = fullHash.split('?id=')[1]?.split('&')[0];
    }
    const doctor = getDoctorById(doctorId);

    appRoot.innerHTML = renderVeterinarianProfile(doctorId);
    if (typeof setupVeterinarianProfileEvents === 'function') {
      setupVeterinarianProfileEvents();
    }

    document.title = `${doctor.name} (${doctor.title}) — PETZY`;
    updateActiveNav('/veterinarians');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // 3. Dynamic Individual Pet Profile Route: /pet-profile?id=... or /pet-profile/:id
  if (cleanPath === '/pet-profile' || cleanPath.startsWith('/pet-profile/')) {
    let petId = null;
    if (fullHash.includes('?id=')) {
      petId = fullHash.split('?id=')[1]?.split('&')[0];
    } else if (cleanPath.startsWith('/pet-profile/')) {
      petId = cleanPath.replace('/pet-profile/', '').replace(/\/$/, '');
    }

    appRoot.innerHTML = renderPetProfile(petId);
    if (typeof setupPetProfileEvents === 'function') {
      setupPetProfileEvents(petId);
    }

    document.title = `Pet Health Record — PETZY`;
    updateActiveNav('/dashboard');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // 4. Individual Product Details route: /pet-shop/product/:productId
  if (cleanPath.startsWith('/pet-shop/product/')) {
    const productId = decodeURIComponent(
      cleanPath.replace('/pet-shop/product/', '').replace(/\/$/, '')
    );
    updateActiveNav('/pet-shop');
    window.scrollTo({ top: 0, behavior: 'instant' });
    mountPetShopProductDetail(productId, appRoot);
    return;
  }

  // 5. Pet Shop "Shop by Pet" category landing & sub-routes: /pet-shop/shop-by-pet*
  if (cleanPath === '/pet-shop/shop-by-pet' || cleanPath.startsWith('/pet-shop/shop-by-pet/')) {
    appRoot.innerHTML = renderPetLandingPage(cleanPath);
    if (typeof setupPetLandingEvents === 'function') {
      setupPetLandingEvents();
    }
    document.title = `Shop by Pet — PETZY Pet Shop`;
    updateActiveNav('/pet-shop');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // 5. Exact static Pet Shop routes (/pet-shop/cart, /pet-shop/wishlist, /pet-shop/checkout, /pet-shop/orders)
  if (cleanPath.startsWith('/pet-shop/') && routes[cleanPath]) {
    const route = routes[cleanPath];
    appRoot.innerHTML = route.render();
    if (typeof route.setup === 'function') {
      route.setup();
    }
    document.title = route.title;
    updateActiveNav('/pet-shop');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // 6. Other Pet Shop collection & category sub-routes: /pet-shop/*
  if (cleanPath.startsWith('/pet-shop/')) {
    appRoot.innerHTML = renderPetShopCollection(cleanPath);
    if (typeof setupPetShopCollectionEvents === 'function') {
      setupPetShopCollectionEvents();
    }
    document.title = `Pet Shop — PETZY Veterinary & Pet Care`;
    updateActiveNav('/pet-shop');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  // 6. Standard static routes
  const route = routes[cleanPath] || routes['/'];
  appRoot.innerHTML = route.render();
  if (typeof route.setup === 'function') {
    route.setup();
  }

  // Update Page Title
  document.title = route.title;

  // Update Active Header Links
  updateActiveNav(cleanPath);

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'instant' });
}

export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  window.addEventListener('popstate', handleRoute);
  handleRoute();
}
