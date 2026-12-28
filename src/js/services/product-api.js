/* PETZY Backend Product API Client Service (Milestone 4) */

const API_BASE = '/api/products';
const CACHE_KEY = 'petzy_products_api_cache_v1';

let memoryCache = null;

function saveCache(products) {
  memoryCache = products;
  try {
    if (typeof localStorage !== 'undefined' && Array.isArray(products)) {
      localStorage.setItem(CACHE_KEY, JSON.stringify(products));
    }
  } catch (_) {}
}

export function getCachedProducts() {
  if (Array.isArray(memoryCache)) return memoryCache;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          memoryCache = parsed;
          return parsed;
        }
      }
    }
  } catch (_) {}
  return [];
}

/**
 * Fetches products from the backend API with optional filters:
 * { pet, category, subcategory, section, q, sort }
 */
export async function fetchProducts(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '' && val !== 'all') {
      params.set(key, String(val));
    }
  });
  const query = params.toString();
  const url = query ? `${API_BASE}?${query}` : API_BASE;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch products (${res.status})`);
  }
  const data = await res.json();
  const list = Array.isArray(data.products) ? data.products : [];

  if (!query) {
    saveCache(list);
  }
  return list;
}

/**
 * Fetches a single product by its unique ID + related products from backend.
 * Returns null if the product does not exist (404).
 */
export async function fetchProductById(productId) {
  if (!productId) return null;
  const res = await fetch(`${API_BASE}/${encodeURIComponent(productId)}`);
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Failed to load product (${res.status})`);
  }
  return await res.json();
}

export async function fetchProductsByPet(petType) {
  const res = await fetch(`${API_BASE}/pet/${encodeURIComponent(petType || 'all')}`);
  if (!res.ok) throw new Error(`Failed to fetch pet products (${res.status})`);
  const data = await res.json();
  return data.products || [];
}

export async function fetchProductsByCategory(category) {
  const res = await fetch(`${API_BASE}/category/${encodeURIComponent(category)}`);
  if (!res.ok) throw new Error(`Failed to fetch category products (${res.status})`);
  const data = await res.json();
  return data.products || [];
}

export async function fetchBestSellers() {
  return fetchProducts({ section: 'best-sellers' });
}

export async function fetchSpecialOffers() {
  return fetchProducts({ section: 'special-offers' });
}

export async function fetchNewArrivals() {
  return fetchProducts({ section: 'new-arrivals' });
}

export async function searchProducts(query) {
  return fetchProducts({ q: query });
}
