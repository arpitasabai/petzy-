/* PETZY Backend REST API & MongoDB / JSON Database Engine */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadAllStoreDocs, saveStoreDoc } from './mongo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_VERCEL = Boolean(process.env.VERCEL);
const BUNDLED_DATA_DIR = path.resolve(__dirname, '..', 'data');
const DATA_DIR = IS_VERCEL ? path.join(os.tmpdir(), 'petzy-data') : BUNDLED_DATA_DIR;
const UPLOADS_DIR = path.resolve(__dirname, '..', 'public', 'images', 'uploads');

const DB_PATHS = {
  products: path.join(DATA_DIR, 'products.json'),
  categories: path.join(DATA_DIR, 'categories.json'),
  carts: path.join(DATA_DIR, 'carts.json'),
  sessions: path.join(DATA_DIR, 'sessions.json'),
  wishlists: path.join(DATA_DIR, 'wishlists.json'),
  addresses: path.join(DATA_DIR, 'addresses.json'),
  orders: path.join(DATA_DIR, 'orders.json'),
  coupons: path.join(DATA_DIR, 'coupons.json'),
  stockMovements: path.join(DATA_DIR, 'stock-movements.json'),
  activityLogs: path.join(DATA_DIR, 'activity-logs.json'),
  enquiries: path.join(DATA_DIR, 'enquiries.json'),
  users: path.join(DATA_DIR, 'users.json'),
  pets: path.join(DATA_DIR, 'pets.json'),
  appointments: path.join(DATA_DIR, 'appointments.json'),
  services: path.join(DATA_DIR, 'services.json'),
  veterinarians: path.join(DATA_DIR, 'veterinarians.json'),
  vetAvailability: path.join(DATA_DIR, 'vet-availability.json'),
  payments: path.join(DATA_DIR, 'payments.json')
};

const mongoMemoryCache = {};
let mongoHydrated = false;
let lastHydratedAt = 0;
let mongoHydratePromise = null;
const pendingMongoWrites = new Set();

class MongoUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'MongoUnavailableError';
    this.statusCode = 503;
  }
}

async function ensureMongoHydrated() {
  if (mongoHydrated && Date.now() - lastHydratedAt < 500) return;
  if (!mongoHydratePromise) {
    mongoHydratePromise = (async () => {
      try {
        const docs = await loadAllStoreDocs();
        if (docs) {
          for (const [k, v] of Object.entries(docs)) {
            if (v !== undefined) mongoMemoryCache[k] = v;
          }
          // One-time initial seed of catalog/coupons into MongoDB if empty
          const seedKeys = ['products', 'categories', 'coupons'];
          for (const key of seedKeys) {
            if (mongoMemoryCache[key] === undefined && DB_PATHS[key] && fs.existsSync(DB_PATHS[key])) {
              try {
                const seedVal = JSON.parse(fs.readFileSync(DB_PATHS[key], 'utf-8'));
                mongoMemoryCache[key] = seedVal;
                await saveStoreDoc(key, seedVal);
              } catch {
                // ignore seed parse error
              }
            }
          }
          mongoHydrated = true;
          lastHydratedAt = Date.now();
        }
      } catch (err) {
        console.error('[PETZY MongoDB] Hydration error:', err.message);
        throw new MongoUnavailableError('Database unavailable. Unable to connect to MongoDB.');
      } finally {
        mongoHydratePromise = null;
      }
    })();
  }
  await mongoHydratePromise;
}

async function flushMongoWrites() {
  if (pendingMongoWrites.size === 0) return;
  const tasks = Array.from(pendingMongoWrites);
  await Promise.all(tasks);
}

function readDb(key, defaultVal = []) {
  if (mongoMemoryCache[key] !== undefined) {
    return mongoMemoryCache[key];
  }
  return defaultVal;
}

function writeDb(key, data) {
  mongoMemoryCache[key] = data;
  const p = saveStoreDoc(key, data)
    .catch((err) => {
      console.error(`[PETZY MongoDB] Save error (${key}):`, err.message);
      throw new MongoUnavailableError('Failed to persist data to MongoDB.');
    })
    .finally(() => pendingMongoWrites.delete(p));
  pendingMongoWrites.add(p);
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'object' && req.body !== null) return Promise.resolve(req.body);
    if (typeof req.body === 'string') {
      try {
        return Promise.resolve(req.body ? JSON.parse(req.body) : {});
      } catch (err) {
        return Promise.reject(err);
      }
    }
  }
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const cookieHeader = req.headers.cookie || '';
  const cookies = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        cookies[k] = decodeURIComponent(v);
      } catch {
        cookies[k] = v;
      }
    }
  }
  return cookies;
}

function extractSessionToken(req) {
  const cookies = parseCookies(req);
  if (cookies.petzy_session) {
    return cookies.petzy_session;
  }
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function isSecureRequest(req) {
  if (IS_VERCEL || process.env.NODE_ENV === 'production') return true;
  const proto = String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase();
  return proto === 'https';
}

function setAuthCookies(req, res, token, maxAgeSeconds = 60 * 60 * 24) {
  const secureFlag = isSecureRequest(req) ? '; Secure' : '';
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.setHeader('Set-Cookie', [
    `petzy_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secureFlag}`,
    `petzy_csrf=${encodeURIComponent(csrfToken)}; Path=/; SameSite=Lax; Max-Age=${maxAgeSeconds}${secureFlag}`
  ]);
  return csrfToken;
}

function setCsrfOnlyCookie(req, res) {
  const cookies = parseCookies(req);
  if (cookies.petzy_csrf) return cookies.petzy_csrf;
  const secureFlag = isSecureRequest(req) ? '; Secure' : '';
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.setHeader(
    'Set-Cookie',
    `petzy_csrf=${encodeURIComponent(csrfToken)}; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24}${secureFlag}`
  );
  return csrfToken;
}

function clearAuthCookies(req, res) {
  const secureFlag = isSecureRequest(req) ? '; Secure' : '';
  res.setHeader('Set-Cookie', [
    `petzy_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secureFlag}`,
    `petzy_csrf=; Path=/; Max-Age=0; SameSite=Lax${secureFlag}`
  ]);
}

function readLocalEnvVar(varName) {
  if (process.env[varName]) return process.env[varName];
  const envFiles = [
    path.resolve(__dirname, '..', '.env.local'),
    path.resolve(__dirname, '..', '.env')
  ];
  for (const filePath of envFiles) {
    if (!fs.existsSync(filePath)) continue;
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        if (key !== varName) continue;
        let val = line.slice(eqIdx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (val) return val;
      }
    } catch {
      // ignore env read errors
    }
  }
  return '';
}

const SESSION_SECRET =
  readLocalEnvVar('PETZY_SESSION_SECRET') ||
  readLocalEnvVar('JWT_SECRET') ||
  'petzy-m4-hmac-secret-v1';

function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(plainPassword, storedPassword) {
  if (!storedPassword || typeof plainPassword !== 'string') return false;
  if (String(storedPassword).startsWith('scrypt$')) {
    const parts = String(storedPassword).split('$');
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    const derived = crypto.scryptSync(plainPassword, salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  }
  // Legacy plaintext fallback for seamless migration
  const a = Buffer.from(plainPassword);
  const b = Buffer.from(String(storedPassword));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const authRateLimitMap = new Map();
function checkRateLimit(key, maxAttempts = 10, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const entry = authRateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    authRateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }
  if (entry.count >= maxAttempts) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count += 1;
  return { allowed: true };
}

function clearRateLimit(key) {
  authRateLimitMap.delete(key);
}

function isTrustedOrigin(req, origin) {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const host = String(req.headers.host || '').toLowerCase();
    if (host && parsed.host.toLowerCase() === host) return true;
    const allowed = new Set([
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174',
      'https://petzy-kohl.vercel.app'
    ]);
    const extra = readLocalEnvVar('ALLOWED_ORIGINS');
    if (extra) {
      for (const item of extra.split(',')) {
        const trimmed = item.trim();
        if (trimmed) allowed.add(trimmed);
      }
    }
    return allowed.has(parsed.origin);
  } catch {
    return false;
  }
}

function verifyCsrfIfCookieAuth(req) {
  const method = String(req.method || 'GET').toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return true;
  const cookies = parseCookies(req);
  if (!cookies.petzy_session) return true;
  const headerToken = String(req.headers['x-csrf-token'] || '');
  const cookieToken = String(cookies.petzy_csrf || '');
  if (!headerToken || !cookieToken) return false;
  const a = Buffer.from(headerToken);
  const b = Buffer.from(cookieToken);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function getRazorpayConfig() {
  return {
    keyId: readLocalEnvVar('RAZORPAY_KEY_ID'),
    keySecret: readLocalEnvVar('RAZORPAY_KEY_SECRET')
  };
}

function verifyRazorpaySignature(orderId, paymentId, signature, keySecret) {
  if (!orderId || !paymentId || !signature || !keySecret) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const a = Buffer.from(String(signature));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function signSessionPayload(payloadObj, ttlMs = 1000 * 60 * 60 * 24) {
  const now = Date.now();
  const fullPayload = {
    ...payloadObj,
    iat: payloadObj.iat || now,
    exp: payloadObj.exp || now + ttlMs
  };
  const payload = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedToken(token) {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (!parsed || !parsed.userId) return null;
    if (parsed.exp && Date.now() > Number(parsed.exp)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getAuthenticatedSessionUser(req) {
  const token = extractSessionToken(req);
  if (!token) return null;
  const signedSession = verifySignedToken(token);
  if (signedSession) return signedSession;
  const sessions = readDb('sessions', {});
  const session = sessions[token];
  if (!session || !session.userId) return null;
  return session;
}

function requireAuth(req, res) {
  const session = getAuthenticatedSessionUser(req);
  if (!session) {
    sendJson(res, 401, { error: 'Authentication required. Please sign in.' });
    return null;
  }
  return session;
}

function requireAdmin(req, res) {
  const session = requireAuth(req, res);
  if (!session) return null;
  const isAdm =
    session.role === 'admin' || (session.email || '').toLowerCase() === 'admin@petzy.com';
  if (!isAdm) {
    sendJson(res, 403, { error: 'Forbidden: Administrator privileges required.' });
    return null;
  }
  return session;
}

function logAdminActivity(adminEmail, action, entity, details = '') {
  const logs = readDb('activityLogs', []);
  logs.unshift({
    id: `LOG-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    adminEmail,
    action,
    entity,
    details,
    timestamp: Date.now()
  });
  writeDb('activityLogs', logs.slice(0, 200));
}

function computeAvailabilityStatus(stockQty, threshold = 5) {
  const qty = Number(stockQty) || 0;
  if (qty <= 0) return 'Out of Stock';
  if (qty <= Number(threshold || 5)) return 'Low Stock';
  return 'In Stock';
}

function recordStockMovement({ productId, productName, previousStock, newStock, reason, actor }) {
  const movements = readDb('stockMovements', []);
  movements.unshift({
    id: `STK-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    productId,
    productName,
    previousStock,
    change: newStock - previousStock,
    newStock,
    reason,
    actor: actor || 'system',
    timestamp: Date.now()
  });
  writeDb('stockMovements', movements.slice(0, 300));
}

function matchesPet(product, petParam) {
  if (!petParam || petParam === 'all') return true;
  const keywordMap = {
    dogs: 'dogs',
    cats: 'cats',
    birds: 'birds',
    'small-pets': 'small animals',
    'small-animals': 'small animals',
    fish: 'fish'
  };
  const keyword = keywordMap[petParam.toLowerCase()] || petParam.toLowerCase();
  const petStr = (product.petType || '').toLowerCase();
  const petArr = Array.isArray(product.petTypes)
    ? product.petTypes.map((p) => p.toLowerCase())
    : [];
  return petStr.includes(keyword) || petArr.some((p) => p.includes(keyword));
}

function applyProductFilters(products, urlObj) {
  let list = [...products];
  const pet = urlObj.searchParams.get('pet');
  const category = urlObj.searchParams.get('category');
  const subcategory = urlObj.searchParams.get('subcategory');
  const section = urlObj.searchParams.get('section');
  const brand = urlObj.searchParams.get('brand');
  const minPrice = Number(urlObj.searchParams.get('minPrice'));
  const maxPrice = Number(urlObj.searchParams.get('maxPrice'));
  const inStock = urlObj.searchParams.get('inStock');
  const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
  const sort = urlObj.searchParams.get('sort') || '';

  if (pet && pet !== 'all') list = list.filter((p) => matchesPet(p, pet));
  if (category && category !== 'all') {
    list = list.filter((p) => (p.category || '').toLowerCase() === category.toLowerCase());
  }
  if (subcategory && subcategory !== 'all') {
    list = list.filter((p) => (p.subcategory || '').toLowerCase() === subcategory.toLowerCase());
  }
  if (section && section !== 'all') {
    list = list.filter((p) => (p.section || '').toLowerCase() === section.toLowerCase());
  }
  if (brand && brand !== 'all') {
    list = list.filter((p) => (p.brand || '').toLowerCase() === brand.toLowerCase());
  }
  if (!Number.isNaN(minPrice) && minPrice > 0) {
    list = list.filter((p) => Number(p.price) >= minPrice);
  }
  if (!Number.isNaN(maxPrice) && maxPrice > 0) {
    list = list.filter((p) => Number(p.price) <= maxPrice);
  }
  if (inStock === 'true') {
    list = list.filter(
      (p) => p.inStock !== false && (p.stockQuantity === undefined || p.stockQuantity > 0)
    );
  }
  if (q) {
    list = list.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        (p.petType || '').toLowerCase().includes(q)
    );
  }

  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (sort === 'newest') list.sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
  else if (sort === 'popular') {
    list.sort(
      (a, b) =>
        Number(b.section === 'best-sellers') - Number(a.section === 'best-sellers') ||
        (b.rating || 0) - (a.rating || 0)
    );
  }

  return list;
}

function getSyncedCoupons() {
  const coupons = readDb('coupons', []);
  const today = new Date().toISOString().slice(0, 10);
  let changed = false;
  const updated = coupons.map((c) => {
    if (c.active && c.expiryDate && c.expiryDate < today) {
      changed = true;
      return { ...c, active: false };
    }
    return c;
  });
  if (changed) writeDb('coupons', updated);
  return updated;
}

function evaluateCoupon(code, subtotal, userId, deliveryOption = 'standard') {
  const cleanCode = (code || '').trim().toUpperCase();
  if (!cleanCode) return { valid: false, coupon: null, discount: 0, freeShip: false };

  const coupons = getSyncedCoupons();
  const coupon = coupons.find((c) => c.code.toUpperCase() === cleanCode);
  if (!coupon) return { valid: false, error: 'Invalid coupon code.' };
  if (!coupon.active) return { valid: false, error: `Coupon ${cleanCode} is inactive or expired.` };

  const today = new Date().toISOString().slice(0, 10);
  if (coupon.startDate && today < coupon.startDate) {
    return { valid: false, error: `Coupon ${cleanCode} starts on ${coupon.startDate}.` };
  }
  if (coupon.expiryDate && today > coupon.expiryDate) {
    return { valid: false, error: `Coupon ${cleanCode} has expired.` };
  }
  if (coupon.usageLimit && (coupon.usedCount || 0) >= coupon.usageLimit) {
    return { valid: false, error: `Coupon ${cleanCode} has reached its usage limit.` };
  }
  if (Array.isArray(coupon.usedByUsers) && userId && coupon.usedByUsers.includes(userId)) {
    return { valid: false, error: `You have already used coupon ${cleanCode}.` };
  }
  if (coupon.minOrder && subtotal < coupon.minOrder) {
    return {
      valid: false,
      error: `Coupon ${cleanCode} requires a minimum order of ₹${coupon.minOrder}.`
    };
  }

  let discount = 0;
  let freeShip = false;
  if (coupon.type === 'percent') {
    discount = Math.round((subtotal * Number(coupon.value || 0)) / 100);
    if (coupon.maxDiscount) discount = Math.min(Number(coupon.maxDiscount), discount);
  } else if (coupon.type === 'fixed') {
    discount = Math.min(subtotal, Number(coupon.value || 0));
  } else if (coupon.type === 'freeship' && deliveryOption !== 'express') {
    freeShip = true;
  }

  return { valid: true, coupon, discount, freeShip };
}

function computeOrderPricing(cartItems, deliveryOption = 'standard', couponCode = '', userId = null) {
  const products = readDb('products', []);
  const resolvedItems = [];
  let subtotal = 0;
  let mrpTotal = 0;

  for (const item of cartItems) {
    const prod = products.find((p) => p.id === item.productId && p.active !== false);
    if (!prod) continue;
    const variantLabel = item.variantLabel || prod.weight || 'Standard';
    const matchedVariant = Array.isArray(prod.variants)
      ? prod.variants.find((v) => v.label === variantLabel)
      : null;
    const unitPrice = matchedVariant ? matchedVariant.price : prod.price;
    const unitMrp = matchedVariant ? matchedVariant.mrp || unitPrice : prod.mrp || unitPrice;
    const qty = Math.max(1, Number(item.quantity) || 1);

    subtotal += unitPrice * qty;
    mrpTotal += Math.max(unitPrice, unitMrp) * qty;
    resolvedItems.push({
      productId: prod.id,
      brand: prod.brand,
      name: prod.name,
      category: prod.category,
      image: prod.image,
      variantLabel,
      price: unitPrice,
      mrp: unitMrp,
      quantity: qty,
      lineTotal: unitPrice * qty
    });
  }

  let deliveryFee = deliveryOption === 'express' ? 99 : subtotal >= 999 || subtotal === 0 ? 0 : 49;
  let couponDiscount = 0;
  let appliedCoupon = null;

  if (couponCode) {
    const evalRes = evaluateCoupon(couponCode, subtotal, userId, deliveryOption);
    if (evalRes.valid) {
      appliedCoupon = evalRes.coupon.code;
      couponDiscount = evalRes.discount;
      if (evalRes.freeShip) deliveryFee = 0;
    }
  }

  const totalAmount = Math.max(0, subtotal - couponDiscount + deliveryFee);
  return {
    items: resolvedItems,
    mrpTotal,
    subtotal,
    productSavings: Math.max(0, mrpTotal - subtotal),
    couponDiscount,
    appliedCoupon,
    deliveryFee,
    totalAmount
  };
}

function buildAnalytics(orders, products, range = 'all', startStr = '', endStr = '') {
  const now = Date.now();
  const rangeMsMap = {
    daily: 24 * 60 * 60 * 1000,
    weekly: 7 * 24 * 60 * 60 * 1000,
    monthly: 30 * 24 * 60 * 60 * 1000,
    yearly: 365 * 24 * 60 * 60 * 1000
  };
  const startMs = startStr ? new Date(startStr).getTime() : rangeMsMap[range] ? now - rangeMsMap[range] : 0;
  const endMs = endStr ? new Date(endStr).getTime() + 86400000 : Infinity;

  const rangedOrders = orders.filter((o) => {
    const ts = o.createdAt || 0;
    return ts >= startMs && ts <= endMs;
  });

  const validSalesOrders = rangedOrders.filter(
    (o) => o.status !== 'Cancelled' && o.refundStatus !== 'Refunded'
  );

  const totalRevenue = validSalesOrders.reduce(
    (sum, o) => sum + (Number(o.pricing?.totalAmount) || 0),
    0
  );
  const totalOrders = validSalesOrders.length;
  const totalProductsSold = validSalesOrders.reduce(
    (sum, o) => sum + (o.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0),
    0
  );
  const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  // Product & Category performance
  const productSalesMap = {};
  const categorySalesMap = {};
  const couponSalesMap = {};

  for (const ord of validSalesOrders) {
    if (ord.pricing?.appliedCoupon) {
      const code = ord.pricing.appliedCoupon;
      if (!couponSalesMap[code]) couponSalesMap[code] = { code, uses: 0, discountGiven: 0, revenue: 0 };
      couponSalesMap[code].uses += 1;
      couponSalesMap[code].discountGiven += ord.pricing.couponDiscount || 0;
      couponSalesMap[code].revenue += ord.pricing.totalAmount || 0;
    }

    for (const it of ord.items || []) {
      const prodMeta = products.find((p) => p.id === it.productId);
      const cat = it.category || prodMeta?.category || 'Uncategorized';
      const lineRev = it.lineTotal || it.price * it.quantity;

      if (!productSalesMap[it.productId]) {
        productSalesMap[it.productId] = {
          productId: it.productId,
          name: it.name,
          brand: it.brand,
          category: cat,
          unitsSold: 0,
          revenue: 0
        };
      }
      productSalesMap[it.productId].unitsSold += it.quantity;
      productSalesMap[it.productId].revenue += lineRev;

      if (!categorySalesMap[cat]) categorySalesMap[cat] = { category: cat, unitsSold: 0, revenue: 0 };
      categorySalesMap[cat].unitsSold += it.quantity;
      categorySalesMap[cat].revenue += lineRev;
    }
  }

  const productPerf = Object.values(productSalesMap).sort((a, b) => b.unitsSold - a.unitsSold);
  const bestSellingProducts = productPerf.slice(0, 5);
  const leastSellingProducts = [...products]
    .map((p) => productSalesMap[p.id] || { productId: p.id, name: p.name, brand: p.brand, category: p.category, unitsSold: 0, revenue: 0 })
    .sort((a, b) => a.unitsSold - b.unitsSold)
    .slice(0, 5);

  // Daily series for chart (last 7 days or buckets)
  const dayBuckets = {};
  for (const ord of validSalesOrders) {
    const d = new Date(ord.createdAt || Date.now()).toISOString().slice(0, 10);
    if (!dayBuckets[d]) dayBuckets[d] = { date: d, revenue: 0, orders: 0 };
    dayBuckets[d].revenue += ord.pricing?.totalAmount || 0;
    dayBuckets[d].orders += 1;
  }
  const revenueSeries = Object.values(dayBuckets).sort((a, b) => a.date.localeCompare(b.date));

  const lowStockProducts = products.filter(
    (p) => p.active !== false && (Number(p.stockQuantity) || 0) <= (p.lowStockThreshold || 5)
  );

  return {
    totalRevenue,
    totalOrders,
    totalProductsSold,
    averageOrderValue,
    totalProducts: products.length,
    lowStockCount: lowStockProducts.length,
    lowStockProducts,
    recentOrders: rangedOrders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 6),
    bestSellingProducts,
    leastSellingProducts,
    categoryWiseSales: Object.values(categorySalesMap).sort((a, b) => b.revenue - a.revenue),
    couponPerformance: Object.values(couponSalesMap),
    revenueSeries
  };
}

export async function handlePetzyApiRequest(req, res, next) {
    const prefixes = [
      '/api/products',
      '/api/categories',
      '/api/cart',
      '/api/auth',
      '/api/wishlist',
      '/api/addresses',
      '/api/orders',
      '/api/payments',
      '/api/clinic',
      '/api/coupons',
      '/api/enquiries',
      '/api/admin'
    ];
    if (!req.url || !prefixes.some((pfx) => req.url.startsWith(pfx))) {
      return next();
    }

    const origin = req.headers.origin;
    if (origin) {
      if (!isTrustedOrigin(req, origin)) {
        return sendJson(res, 403, { error: 'Forbidden: Untrusted origin.' });
      }
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token');
    }
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      return res.end();
    }

    if (!verifyCsrfIfCookieAuth(req)) {
      return sendJson(res, 403, { error: 'CSRF validation failed. Please refresh and try again.' });
    }

    try {
      await ensureMongoHydrated();
      const urlObj = new URL(req.url, 'http://localhost');
      const pathname = urlObj.pathname.replace(/\/+$/, '');

      const SEEDED_USERS = [
        {
          id: 'usr_samantha_hayes_01',
          name: 'Samantha Hayes',
          email: 'samantha@petzy.com',
          phone: '+1 (555) 234-5678',
          password: 'password123',
          role: 'customer',
          avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
          address: '742 Evergreen Paws Way, Apt 3B, San Francisco, CA',
          emergencyContact: '+1 (555) 987-6543 (Mark Hayes)',
          joinedDate: 'March 2025',
          membershipTier: 'PETZY CarePlus Member',
          status: 'active'
        },
        {
          id: 'usr_admin_marcus_vance_01',
          name: 'Dr. Marcus Vance (Admin)',
          email: 'admin@petzy.com',
          phone: '+1 (800) 555-PAWS',
          password: 'admin123',
          role: 'admin',
          avatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80',
          address: 'PETZY Headquarters, Medical Board Division, San Francisco, CA',
          emergencyContact: '+1 (800) 911-PAWS (Hospital Concierge)',
          joinedDate: 'January 2024',
          membershipTier: 'Hospital Chief Administrator',
          status: 'active'
        }
      ];

      function getUsersStore() {
        const users = readDb('users', []);
        let changed = false;
        const list = Array.isArray(users) ? [...users] : [];
        for (const seed of SEEDED_USERS) {
          if (!list.some((u) => String(u.email || '').toLowerCase() === seed.email)) {
            list.push(seed);
            changed = true;
          }
        }
        if (changed) writeDb('users', list);
        return list;
      }

      // ==========================================
      // 1. AUTHENTICATION & USER ACCOUNTS API (MongoDB + HttpOnly Cookie + CSRF)
      // ==========================================
      if (pathname === '/api/auth/csrf' && req.method === 'GET') {
        const csrfToken = setCsrfOnlyCookie(req, res);
        return sendJson(res, 200, { csrfToken });
      }

      if (pathname === '/api/auth/logout' && req.method === 'POST') {
        const token = extractSessionToken(req);
        if (token) {
          const sessions = readDb('sessions', {});
          if (sessions[token]) {
            delete sessions[token];
            writeDb('sessions', sessions);
            await flushMongoWrites();
          }
        }
        clearAuthCookies(req, res);
        return sendJson(res, 200, { signedOut: true });
      }

      if (pathname === '/api/auth/register' && req.method === 'POST') {
        const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
        const rl = checkRateLimit(`reg:${clientIp}`, 10, 15 * 60 * 1000);
        if (!rl.allowed) {
          return sendJson(res, 429, { error: `Too many registration attempts. Please try again in ${rl.retryAfterSec}s.` });
        }

        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const phone = String(body.phone || '').trim();
        const password = String(body.password || '');

        if (!name || !email || !password) {
          return sendJson(res, 400, { error: 'Name, email, and password are required.' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return sendJson(res, 400, { error: 'Please provide a valid email address.' });
        }
        if (password.length < 8) {
          return sendJson(res, 400, { error: 'Password must be at least 8 characters long.' });
        }

        const users = getUsersStore();
        if (users.some((u) => String(u.email || '').toLowerCase() === email)) {
          return sendJson(res, 409, { error: 'An account with this email already exists.' });
        }

        const newUser = {
          id: `usr_${Date.now()}`,
          name,
          email,
          phone: phone || 'Not provided',
          password: hashPassword(password),
          role: 'customer',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
          address: '',
          emergencyContact: '',
          joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          membershipTier: 'PETZY Standard Member',
          status: 'active'
        };
        users.push(newUser);
        writeDb('users', users);

        const maxAgeSeconds = 60 * 60 * 24;
        const sessionPayload = {
          userId: newUser.id,
          email: newUser.email,
          role: 'customer'
        };
        const token = signSessionPayload(sessionPayload, maxAgeSeconds * 1000);
        setAuthCookies(req, res, token, maxAgeSeconds);
        await flushMongoWrites();

        const { password: _pw, ...safeUser } = newUser;
        return sendJson(res, 201, { user: safeUser });
      }

      if (pathname === '/api/auth/login' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const rememberMe = body.rememberMe !== false;

        if (!email || !password) {
          return sendJson(res, 400, { error: 'Email and password are required.' });
        }

        const clientIp = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
        const rlKey = `login:${clientIp}:${email}`;
        const rl = checkRateLimit(rlKey, 10, 15 * 60 * 1000);
        if (!rl.allowed) {
          return sendJson(res, 429, { error: `Too many login attempts. Please try again in ${rl.retryAfterSec}s.` });
        }

        const users = getUsersStore();
        const userIdx = users.findIndex((u) => String(u.email || '').toLowerCase() === email);
        const user = userIdx >= 0 ? users[userIdx] : null;
        if (!user) {
          return sendJson(res, 404, { error: 'No account found with this email address. Please check or register.' });
        }
        if (!verifyPassword(password, user.password)) {
          return sendJson(res, 401, { error: 'Incorrect password. Please try again.' });
        }
        if (user.status === 'suspended' || user.status === 'disabled') {
          return sendJson(res, 403, { error: 'This account has been suspended by Hospital Administration.' });
        }

        clearRateLimit(rlKey);

        // Transparently upgrade legacy plaintext password to salted scrypt hash
        if (!String(user.password).startsWith('scrypt$')) {
          users[userIdx].password = hashPassword(password);
          writeDb('users', users);
        }

        const role = user.role === 'admin' || email === 'admin@petzy.com' ? 'admin' : 'customer';
        const maxAgeSeconds = rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 24;
        const token = signSessionPayload(
          {
            userId: user.id,
            email: user.email.toLowerCase(),
            role
          },
          maxAgeSeconds * 1000
        );
        setAuthCookies(req, res, token, maxAgeSeconds);
        await flushMongoWrites();

        const { password: _pw, ...safeUser } = user;
        return sendJson(res, 200, { user: safeUser });
      }

      if (pathname === '/api/auth/me' && req.method === 'GET') {
        const session = requireAuth(req, res);
        if (!session) return;
        const users = getUsersStore();
        const user = users.find((u) => u.id === session.userId || String(u.email || '').toLowerCase() === String(session.email || '').toLowerCase());
        if (!user) return sendJson(res, 404, { error: 'User not found' });
        setCsrfOnlyCookie(req, res);
        const { password: _pw, ...safeUser } = user;
        return sendJson(res, 200, { user: safeUser });
      }

      if (pathname === '/api/auth/profile' && req.method === 'PUT') {
        const session = requireAuth(req, res);
        if (!session) return;
        const body = await readJsonBody(req);
        const users = getUsersStore();
        const idx = users.findIndex((u) => u.id === session.userId);
        if (idx === -1) return sendJson(res, 404, { error: 'User not found' });
        const allowed = ['name', 'phone', 'address', 'emergencyContact', 'avatar'];
        for (const key of allowed) {
          if (body[key] !== undefined) users[idx][key] = body[key];
        }
        writeDb('users', users);
        await flushMongoWrites();
        const { password: _pw, ...safeUser } = users[idx];
        return sendJson(res, 200, { user: safeUser });
      }

      if (pathname === '/api/admin/customers') {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        if (req.method === 'GET') {
          const users = getUsersStore()
            .filter((u) => u.role !== 'admin' && String(u.email || '').toLowerCase() !== 'admin@petzy.com')
            .map(({ password: _pw, ...u }) => u);
          return sendJson(res, 200, { customers: users });
        }
      }

      if (pathname.startsWith('/api/admin/customers/') && (req.method === 'PATCH' || req.method === 'DELETE')) {
        const admin = requireAdmin(req, res);
        if (!admin) return;
        const custId = decodeURIComponent(pathname.replace('/api/admin/customers/', ''));
        const users = getUsersStore();
        const idx = users.findIndex((u) => u.id === custId);
        if (idx === -1) return sendJson(res, 404, { error: 'Customer not found.' });
        if (req.method === 'DELETE') {
          users.splice(idx, 1);
          writeDb('users', users);
          await flushMongoWrites();
          return sendJson(res, 200, { deleted: true, id: custId });
        }
        const body = await readJsonBody(req);
        if (body.status) users[idx].status = body.status;
        writeDb('users', users);
        await flushMongoWrites();
        const { password: _pw, ...safeUser } = users[idx];
        return sendJson(res, 200, { customer: safeUser });
      }

      // ==========================================
      // 1B. CLINIC & PORTAL DATA API (/api/clinic/* -> MongoDB)
      // ==========================================
      if (pathname === '/api/clinic/bootstrap' && req.method === 'GET') {
        const session = getAuthenticatedSessionUser(req);
        const services = readDb('services', null);
        const veterinarians = readDb('veterinarians', null);
        const vetAvailability = readDb('vetAvailability', null);
        const petsDb = readDb('pets', {});
        const apptsDb = readDb('appointments', {});
        const paymentsDb = readDb('payments', []);

        let userPets = {};
        let userAppts = {};
        let userPayments = [];
        if (session) {
          if (session.role === 'admin') {
            userPets = petsDb || {};
            userAppts = apptsDb || {};
            userPayments = Array.isArray(paymentsDb) ? paymentsDb : [];
          } else {
            userPets = { [session.userId]: Array.isArray(petsDb?.[session.userId]) ? petsDb[session.userId] : [] };
            userAppts = { [session.userId]: Array.isArray(apptsDb?.[session.userId]) ? apptsDb[session.userId] : [] };
            userPayments = (Array.isArray(paymentsDb) ? paymentsDb : []).filter((p) => p.userId === session.userId);
          }
        }

        return sendJson(res, 200, {
          services,
          veterinarians,
          vetAvailability,
          petsByUser: userPets,
          appointmentsByUser: userAppts,
          payments: userPayments
        });
      }

      if (pathname === '/api/clinic/sync' && req.method === 'PUT') {
        const body = await readJsonBody(req);
        const session = getAuthenticatedSessionUser(req);

        if ((body.pets !== undefined || body.appointments !== undefined || body.payments !== undefined) && !session) {
          return sendJson(res, 401, { error: 'Authentication required to modify personal clinic records.' });
        }

        if (body.pets !== undefined && session) {
          const petsDb = readDb('pets', {});
          const targetUid = session.role === 'admin' && body.userId ? String(body.userId) : session.userId;
          petsDb[targetUid] = Array.isArray(body.pets) ? body.pets : [];
          writeDb('pets', petsDb);
        }
        if (body.appointments !== undefined && session) {
          const apptsDb = readDb('appointments', {});
          const targetUid = session.role === 'admin' && body.userId ? String(body.userId) : session.userId;
          apptsDb[targetUid] = Array.isArray(body.appointments) ? body.appointments : [];
          writeDb('appointments', apptsDb);
        }
        if (body.payments !== undefined && session) {
          const paymentsDb = readDb('payments', []);
          const existing = Array.isArray(paymentsDb) ? paymentsDb : [];
          if (session.role === 'admin') {
            writeDb('payments', Array.isArray(body.payments) ? body.payments : existing);
          } else {
            const others = existing.filter((p) => p.userId !== session.userId);
            const mine = Array.isArray(body.payments) ? body.payments : [];
            writeDb('payments', [...others, ...mine]);
          }
        }
        if (body.services !== undefined) {
          const current = readDb('services', null);
          if (current !== null && (!session || session.role !== 'admin')) {
            return sendJson(res, 403, { error: 'Administrator privileges required to modify services.' });
          }
          writeDb('services', body.services);
        }
        if (body.veterinarians !== undefined) {
          const current = readDb('veterinarians', null);
          if (current !== null && (!session || session.role !== 'admin')) {
            return sendJson(res, 403, { error: 'Administrator privileges required to modify veterinarians.' });
          }
          writeDb('veterinarians', body.veterinarians);
        }
        if (body.vetAvailability !== undefined) {
          const current = readDb('vetAvailability', null);
          if (current !== null && (!session || session.role !== 'admin')) {
            return sendJson(res, 403, { error: 'Administrator privileges required to modify availability.' });
          }
          writeDb('vetAvailability', body.vetAvailability);
        }

        await flushMongoWrites();
        return sendJson(res, 200, { ok: true });
      }

      // ==========================================
      // 1. AUTHENTICATION SESSION API
      // ==========================================
      if (pathname === '/api/auth/session') {
        if (req.method === 'POST') {
          const existing = requireAuth(req, res);
          if (!existing) return;
          return sendJson(res, 200, { authenticated: true, userId: existing.userId, role: existing.role });
        }

        if (req.method === 'DELETE') {
          const token = extractSessionToken(req);
          if (token) {
            const sessions = readDb('sessions', {});
            delete sessions[token];
            writeDb('sessions', sessions);
          }
          clearAuthCookies(req, res);
          return sendJson(res, 200, { signedOut: true });
        }

        if (req.method === 'GET') {
          const session = requireAuth(req, res);
          if (!session) return;
          setCsrfOnlyCookie(req, res);
          return sendJson(res, 200, { authenticated: true, userId: session.userId, role: session.role });
        }
      }

      // ==========================================
      // 2. PUBLIC CATEGORIES & PRODUCTS APIs
      // ==========================================
      if (req.method === 'GET' && pathname === '/api/categories') {
        const categories = readDb('categories', []).filter((c) => c.active !== false);
        return sendJson(res, 200, { categories });
      }

      if (req.method === 'GET' && pathname === '/api/products') {
        const activeCategories = new Set(
          readDb('categories', []).filter((c) => c.active !== false).map((c) => c.name.toLowerCase())
        );
        const products = readDb('products', []).filter(
          (p) => p.active !== false && (activeCategories.size === 0 || activeCategories.has((p.category || '').toLowerCase()))
        );
        const filtered = applyProductFilters(products, urlObj);
        return sendJson(res, 200, { products: filtered, total: filtered.length });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/products/pet/')) {
        const petType = decodeURIComponent(pathname.replace('/api/products/pet/', ''));
        const products = readDb('products', []).filter((p) => p.active !== false && matchesPet(p, petType));
        return sendJson(res, 200, { products, total: products.length });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/products/category/')) {
        const cat = decodeURIComponent(pathname.replace('/api/products/category/', ''));
        const products = readDb('products', []).filter(
          (p) => p.active !== false && (p.category || '').toLowerCase() === cat.toLowerCase()
        );
        return sendJson(res, 200, { products, total: products.length });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/products/section/')) {
        const section = decodeURIComponent(pathname.replace('/api/products/section/', ''));
        const products = readDb('products', []).filter(
          (p) => p.active !== false && (p.section || '').toLowerCase() === section.toLowerCase()
        );
        return sendJson(res, 200, { products, total: products.length });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/products/')) {
        const id = decodeURIComponent(pathname.replace('/api/products/', ''));
        const products = readDb('products', []).filter((p) => p.active !== false);
        const product = products.find((p) => p.id === id);
        if (!product) return sendJson(res, 404, { error: 'Product not found', id });
        const relatedProducts = products
          .filter((p) => p.id !== product.id && (p.category === product.category || matchesPet(p, product.petType)))
          .slice(0, 5);
        return sendJson(res, 200, { product, relatedProducts });
      }

      // ==========================================
      // 3. PROTECTED CUSTOMER CART API (/api/cart*)
      // ==========================================
      if (pathname === '/api/cart' || pathname.startsWith('/api/cart/')) {
        const session = requireAuth(req, res);
        if (!session) return;

        const userId = session.userId;
        const carts = readDb('carts', {});
        const userCart = Array.isArray(carts[userId]) ? carts[userId] : [];
        const calcCount = (items) => items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);

        if (req.method === 'GET' && pathname === '/api/cart') {
          return sendJson(res, 200, { items: userCart, totalCount: calcCount(userCart) });
        }

        if (req.method === 'POST' && pathname === '/api/cart/items') {
          const body = await readJsonBody(req);
          const products = readDb('products', []);
          const product = products.find((p) => p.id === body.productId && p.active !== false);
          if (!product) return sendJson(res, 404, { error: 'Product not found' });

          const variantLabel = body.variantLabel || product.weight || 'Standard';
          const matchedVariant = Array.isArray(product.variants)
            ? product.variants.find((v) => v.label === variantLabel)
            : null;
          const price = matchedVariant ? matchedVariant.price : product.price;
          const mrp = matchedVariant ? matchedVariant.mrp : product.mrp || null;
          const qtyToAdd = Math.max(1, Number(body.quantity) || 1);

          const idx = userCart.findIndex((it) => it.productId === product.id && it.variantLabel === variantLabel);
          const nextQty = idx >= 0 ? userCart[idx].quantity + qtyToAdd : qtyToAdd;
          if (typeof product.stockQuantity === 'number' && nextQty > product.stockQuantity) {
            return sendJson(res, 400, { error: `Only ${product.stockQuantity} units available in stock.` });
          }

          if (idx >= 0) {
            userCart[idx] = { ...userCart[idx], quantity: nextQty, price, mrp };
          } else {
            userCart.push({
              productId: product.id,
              brand: product.brand,
              name: product.name,
              image: product.image,
              variantLabel,
              price,
              mrp,
              quantity: qtyToAdd
            });
          }

          carts[userId] = userCart;
          writeDb('carts', carts);
          await flushMongoWrites();
          return sendJson(res, 200, { items: userCart, totalCount: calcCount(userCart) });
        }

        if (req.method === 'PUT' && pathname === '/api/cart/items') {
          const body = await readJsonBody(req);
          const { productId, variantLabel, quantity } = body;
          const qty = Number(quantity);
          let updated;
          if (Number.isNaN(qty) || qty <= 0) {
            updated = userCart.filter((it) => !(it.productId === productId && it.variantLabel === variantLabel));
          } else {
            updated = userCart.map((it) =>
              it.productId === productId && it.variantLabel === variantLabel ? { ...it, quantity: qty } : it
            );
          }
          carts[userId] = updated;
          writeDb('carts', carts);
          await flushMongoWrites();
          return sendJson(res, 200, { items: updated, totalCount: calcCount(updated) });
        }

        if (req.method === 'DELETE' && pathname === '/api/cart/items') {
          const body = await readJsonBody(req);
          const updated = userCart.filter(
            (it) => !(it.productId === body.productId && it.variantLabel === body.variantLabel)
          );
          carts[userId] = updated;
          writeDb('carts', carts);
          await flushMongoWrites();
          return sendJson(res, 200, { items: updated, totalCount: calcCount(updated) });
        }

        return sendJson(res, 404, { error: 'Cart endpoint not found' });
      }

      // ==========================================
      // 4. PROTECTED WISHLIST API (/api/wishlist*)
      // ==========================================
      if (pathname === '/api/wishlist' || pathname.startsWith('/api/wishlist/')) {
        const session = requireAuth(req, res);
        if (!session) return;

        const userId = session.userId;
        const wishlists = readDb('wishlists', {});
        const userIds = Array.isArray(wishlists[userId]) ? wishlists[userId] : [];
        const products = readDb('products', []);

        if (req.method === 'GET' && pathname === '/api/wishlist') {
          const items = userIds.map((id) => products.find((p) => p.id === id)).filter(Boolean);
          return sendJson(res, 200, { ids: userIds, items, totalCount: userIds.length });
        }

        if (req.method === 'POST' && pathname === '/api/wishlist/items') {
          const body = await readJsonBody(req);
          if (!body.productId || !products.some((p) => p.id === body.productId)) {
            return sendJson(res, 404, { error: 'Product not found' });
          }
          if (!userIds.includes(body.productId)) {
            userIds.push(body.productId);
            wishlists[userId] = userIds;
            writeDb('wishlists', wishlists);
            await flushMongoWrites();
          }
          return sendJson(res, 200, { ids: userIds, totalCount: userIds.length, added: true });
        }

        if (req.method === 'POST' && pathname === '/api/wishlist/move-to-cart') {
          const body = await readJsonBody(req);
          const product = products.find((p) => p.id === body.productId);
          if (!product) return sendJson(res, 404, { error: 'Product not found' });

          const carts = readDb('carts', {});
          const userCart = Array.isArray(carts[userId]) ? carts[userId] : [];
          const variantLabel = product.weight || 'Standard';
          const existingIdx = userCart.findIndex(
            (it) => it.productId === product.id && it.variantLabel === variantLabel
          );
          if (existingIdx >= 0) userCart[existingIdx].quantity += 1;
          else {
            userCart.push({
              productId: product.id,
              brand: product.brand,
              name: product.name,
              image: product.image,
              variantLabel,
              price: product.price,
              mrp: product.mrp || null,
              quantity: 1
            });
          }
          carts[userId] = userCart;
          writeDb('carts', carts);

          const nextIds = userIds.filter((id) => id !== body.productId);
          wishlists[userId] = nextIds;
          writeDb('wishlists', wishlists);
          await flushMongoWrites();

          const cartCount = userCart.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
          return sendJson(res, 200, { ids: nextIds, wishlistCount: nextIds.length, cartItems: userCart, cartCount });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/wishlist/items/')) {
          const productId = decodeURIComponent(pathname.replace('/api/wishlist/items/', ''));
          const nextIds = userIds.filter((id) => id !== productId);
          wishlists[userId] = nextIds;
          writeDb('wishlists', wishlists);
          await flushMongoWrites();
          return sendJson(res, 200, { ids: nextIds, totalCount: nextIds.length, removed: true });
        }
      }

      // ==========================================
      // 5. PROTECTED ADDRESSES API (/api/addresses*)
      // ==========================================
      if (pathname === '/api/addresses' || pathname.startsWith('/api/addresses/')) {
        const session = requireAuth(req, res);
        if (!session) return;

        const userId = session.userId;
        const addressesDb = readDb('addresses', {});
        const userAddresses = Array.isArray(addressesDb[userId]) ? addressesDb[userId] : [];

        if (req.method === 'GET' && pathname === '/api/addresses') {
          return sendJson(res, 200, { addresses: userAddresses });
        }

        if (req.method === 'POST' && pathname === '/api/addresses') {
          const body = await readJsonBody(req);
          const { fullName, phone, street, city, state, pincode, label = 'Home', isDefault = false } = body;
          if (!fullName || !phone || !street || !city || !state || !pincode) {
            return sendJson(res, 400, { error: 'All address fields are required.' });
          }
          if (!/^\d{5,6}$/.test(String(pincode).trim())) {
            return sendJson(res, 400, { error: 'Please enter a valid 5 or 6 digit PIN/ZIP code.' });
          }
          const newAddr = {
            id: `addr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
            userId,
            label: String(label).trim(),
            fullName: String(fullName).trim(),
            phone: String(phone).trim(),
            street: String(street).trim(),
            city: String(city).trim(),
            state: String(state).trim(),
            pincode: String(pincode).trim(),
            isDefault: Boolean(isDefault) || userAddresses.length === 0
          };
          let updated = userAddresses;
          if (newAddr.isDefault) updated = updated.map((a) => ({ ...a, isDefault: false }));
          updated.push(newAddr);
          addressesDb[userId] = updated;
          writeDb('addresses', addressesDb);
          await flushMongoWrites();
          return sendJson(res, 201, { address: newAddr, addresses: updated });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/addresses/')) {
          const addrId = decodeURIComponent(pathname.replace('/api/addresses/', ''));
          const idx = userAddresses.findIndex((a) => a.id === addrId);
          if (idx === -1) return sendJson(res, 404, { error: 'Address not found' });
          const body = await readJsonBody(req);
          let updated = [...userAddresses];
          if (body.isDefault) updated = updated.map((a) => ({ ...a, isDefault: false }));
          updated[idx] = { ...updated[idx], ...body, id: addrId, userId };
          addressesDb[userId] = updated;
          writeDb('addresses', addressesDb);
          await flushMongoWrites();
          return sendJson(res, 200, { address: updated[idx], addresses: updated });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/addresses/')) {
          const addrId = decodeURIComponent(pathname.replace('/api/addresses/', ''));
          const filtered = userAddresses.filter((a) => a.id !== addrId);
          if (filtered.length === userAddresses.length) return sendJson(res, 404, { error: 'Address not found' });
          if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) filtered[0].isDefault = true;
          addressesDb[userId] = filtered;
          writeDb('addresses', addressesDb);
          await flushMongoWrites();
          return sendJson(res, 200, { addresses: filtered });
        }
      }

      // ==========================================
      // 6. COUPON VALIDATION API (/api/coupons/validate)
      // ==========================================
      if (req.method === 'POST' && pathname === '/api/coupons/validate') {
        const session = requireAuth(req, res);
        if (!session) return;
        const body = await readJsonBody(req);
        const carts = readDb('carts', {});
        const userCart = Array.isArray(carts[session.userId]) ? carts[session.userId] : [];
        const basePricing = computeOrderPricing(userCart, body.deliveryOption || 'standard', '');
        const evalRes = evaluateCoupon(body.code, basePricing.subtotal, session.userId, body.deliveryOption || 'standard');
        if (!evalRes.valid) {
          return sendJson(res, 400, { error: evalRes.error || 'Invalid coupon code.' });
        }
        const pricing = computeOrderPricing(userCart, body.deliveryOption || 'standard', body.code, session.userId);
        return sendJson(res, 200, { coupon: evalRes.coupon, pricing });
      }

      // ==========================================
      // 6B. RAZORPAY PAYMENT GATEWAY API (/api/payments/razorpay*)
      // ==========================================
      if (pathname === '/api/payments/razorpay/create-order' && req.method === 'POST') {
        const session = requireAuth(req, res);
        if (!session) return;

        const { keyId, keySecret } = getRazorpayConfig();
        if (!keyId || !keySecret) {
          return sendJson(res, 500, {
            error: 'Razorpay credentials are not configured on the server.'
          });
        }

        const body = await readJsonBody(req);
        const amountInr = Number(body.amountInr || 0);
        if (!Number.isFinite(amountInr) || amountInr <= 0) {
          return sendJson(res, 400, { error: 'A valid positive amount is required.' });
        }

        const amountPaise = Math.max(100, Math.round(amountInr * 100));
        const receipt = String(body.receipt || `petzy_${Date.now()}`).slice(0, 40);
        const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt,
            notes: {
              userId: session.userId,
              email: session.email || '',
              ...(body.notes && typeof body.notes === 'object' ? body.notes : {})
            }
          })
        });

        const rzpData = await rzpRes.json().catch(() => ({}));
        if (!rzpRes.ok || !rzpData.id) {
          const errMsg = rzpData?.error?.description || rzpData?.error?.reason || 'Failed to create Razorpay order.';
          return sendJson(res, rzpRes.status >= 400 ? rzpRes.status : 502, { error: errMsg });
        }

        return sendJson(res, 200, {
          orderId: rzpData.id,
          amount: rzpData.amount,
          currency: rzpData.currency || 'INR',
          keyId
        });
      }

      if (pathname === '/api/payments/razorpay/verify' && req.method === 'POST') {
        const session = requireAuth(req, res);
        if (!session) return;

        const { keySecret } = getRazorpayConfig();
        if (!keySecret) {
          return sendJson(res, 500, { error: 'Razorpay secret is not configured on the server.' });
        }

        const body = await readJsonBody(req);
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body || {};
        const valid = verifyRazorpaySignature(
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
          keySecret
        );
        if (!valid) {
          return sendJson(res, 400, { error: 'Razorpay payment signature verification failed.' });
        }

        return sendJson(res, 200, {
          verified: true,
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id
        });
      }

      // ==========================================
      // 7. CUSTOMER ORDERS API (/api/orders*)
      // ==========================================
      if (pathname === '/api/orders' || pathname.startsWith('/api/orders/')) {
        const session = requireAuth(req, res);
        if (!session) return;
        const userId = session.userId;
        const ordersDb = readDb('orders', []);

        if (req.method === 'GET' && (pathname === '/api/orders' || pathname === '/api/orders/my-orders')) {
          const userOrders = ordersDb
            .filter((o) => o.userId === userId)
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
            .map((o) => ({
              ...o,
              totalAmount: o.pricing?.totalAmount ?? o.totalAmount ?? 0
            }));
          return sendJson(res, 200, { orders: userOrders, total: userOrders.length });
        }

        if (req.method === 'POST' && pathname === '/api/orders') {
          const body = await readJsonBody(req);
          const {
            addressId,
            deliveryOption = 'standard',
            couponCode = '',
            paymentMethod = 'cod',
            paymentStatus,
            paymentTransactionId
          } = body;

          const carts = readDb('carts', {});
          const userCart = Array.isArray(carts[userId]) ? carts[userId] : [];
          if (userCart.length === 0) return sendJson(res, 400, { error: 'Your cart is empty.' });

          const addressesDb = readDb('addresses', {});
          const userAddresses = Array.isArray(addressesDb[userId]) ? addressesDb[userId] : [];
          const address = userAddresses.find((a) => a.id === addressId);
          if (!address) return sendJson(res, 400, { error: 'Please select a valid delivery address.' });

          if (!['cod', 'razorpay', 'upi', 'card', 'netbanking'].includes(paymentMethod)) {
            return sendJson(res, 400, { error: 'Invalid payment method.' });
          }

          const isOnline = paymentMethod !== 'cod';
          if (isOnline && (paymentStatus !== 'paid' || !paymentTransactionId)) {
            return sendJson(res, 402, {
              error: 'Online payment verification failed. Payment must be completed before confirming order.'
            });
          }

          if (isOnline && body.razorpayOrderId && body.razorpaySignature) {
            const { keySecret } = getRazorpayConfig();
            const sigOk = verifyRazorpaySignature(
              body.razorpayOrderId,
              paymentTransactionId,
              body.razorpaySignature,
              keySecret
            );
            if (!sigOk) {
              return sendJson(res, 402, {
                error: 'Razorpay payment signature verification failed.'
              });
            }
          }

          // Transactional inventory check & deduction
          const products = readDb('products', []);
          for (const item of userCart) {
            const prod = products.find((p) => p.id === item.productId && p.active !== false);
            if (!prod) return sendJson(res, 400, { error: `Product ${item.name} is no longer available.` });
            const avail = Number(prod.stockQuantity || 0);
            if (avail < Number(item.quantity || 1)) {
              return sendJson(res, 400, { error: `Insufficient stock for ${prod.name} (${avail} left).` });
            }
          }

          const pricing = computeOrderPricing(userCart, deliveryOption, couponCode, userId);
          if (pricing.items.length === 0) return sendJson(res, 400, { error: 'No valid products found in cart.' });

          const now = Date.now();
          const orderId = `ORD-${now.toString().slice(-6)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`;

          // Deduct stock & log movements
          for (const item of pricing.items) {
            const idx = products.findIndex((p) => p.id === item.productId);
            if (idx !== -1) {
              const prevStock = Number(products[idx].stockQuantity || 0);
              const nextStock = Math.max(0, prevStock - item.quantity);
              products[idx].stockQuantity = nextStock;
              products[idx].availabilityStatus = computeAvailabilityStatus(
                nextStock,
                products[idx].lowStockThreshold
              );
              products[idx].inStock = nextStock > 0;
              recordStockMovement({
                productId: products[idx].id,
                productName: products[idx].name,
                previousStock: prevStock,
                newStock: nextStock,
                reason: `Order Placed (${orderId})`,
                actor: session.email
              });
            }
          }
          writeDb('products', products);

          // Record coupon usage
          if (pricing.appliedCoupon) {
            const coupons = readDb('coupons', []);
            const cIdx = coupons.findIndex((c) => c.code === pricing.appliedCoupon);
            if (cIdx !== -1) {
              coupons[cIdx].usedCount = (coupons[cIdx].usedCount || 0) + 1;
              coupons[cIdx].usedByUsers = [...new Set([...(coupons[cIdx].usedByUsers || []), userId])];
              writeDb('coupons', coupons);
            }
          }

          const order = {
            id: orderId,
            userId,
            customerEmail: session.email,
            customerName: address.fullName,
            items: pricing.items,
            address,
            deliveryOption,
            pricing,
            paymentMethod,
            paymentStatus: isOnline ? 'Paid' : 'Pending (COD)',
            paymentTransactionId: isOnline ? String(paymentTransactionId) : null,
            refundStatus: null,
            courierName: '',
            trackingNumber: '',
            status: 'Placed',
            statusHistory: [{ status: 'Placed', timestamp: now, note: 'Order placed successfully' }],
            createdAt: now
          };

          ordersDb.push(order);
          writeDb('orders', ordersDb);

          carts[userId] = [];
          writeDb('carts', carts);

          await flushMongoWrites();
          return sendJson(res, 201, { order: { ...order, totalAmount: order.pricing?.totalAmount ?? 0 } });
        }

        if (req.method === 'POST' && pathname.endsWith('/cancel')) {
          const orderId = decodeURIComponent(pathname.replace('/api/orders/', '').replace('/cancel', ''));
          const idx = ordersDb.findIndex((o) => o.id === orderId);
          if (idx === -1) return sendJson(res, 404, { error: 'Order not found' });
          if (ordersDb[idx].userId !== userId) return sendJson(res, 403, { error: 'Access denied' });
          if (!['Placed', 'Confirmed', 'Processing'].includes(ordersDb[idx].status)) {
            return sendJson(res, 400, { error: `Order cannot be cancelled once ${ordersDb[idx].status}.` });
          }

          // Restore stock
          const products = readDb('products', []);
          for (const it of ordersDb[idx].items || []) {
            const pIdx = products.findIndex((p) => p.id === it.productId);
            if (pIdx !== -1) {
              const prevStock = Number(products[pIdx].stockQuantity || 0);
              const nextStock = prevStock + Number(it.quantity || 1);
              products[pIdx].stockQuantity = nextStock;
              products[pIdx].availabilityStatus = computeAvailabilityStatus(
                nextStock,
                products[pIdx].lowStockThreshold
              );
              products[pIdx].inStock = true;
              recordStockMovement({
                productId: products[pIdx].id,
                productName: products[pIdx].name,
                previousStock: prevStock,
                newStock: nextStock,
                reason: `Order Cancelled (${orderId})`,
                actor: session.email
              });
            }
          }
          writeDb('products', products);

          ordersDb[idx].status = 'Cancelled';
          if (ordersDb[idx].paymentStatus === 'Paid') {
            ordersDb[idx].refundStatus = 'Refund Initiated';
          }
          ordersDb[idx].statusHistory.push({
            status: 'Cancelled',
            timestamp: Date.now(),
            note: 'Cancelled by customer'
          });
          writeDb('orders', ordersDb);
          await flushMongoWrites();
          return sendJson(res, 200, { order: ordersDb[idx] });
        }

        if (req.method === 'POST' && pathname.endsWith('/reorder')) {
          const orderId = decodeURIComponent(pathname.replace('/api/orders/', '').replace('/reorder', ''));
          const order = ordersDb.find((o) => o.id === orderId);
          if (!order) return sendJson(res, 404, { error: 'Order not found' });
          if (order.userId !== userId) return sendJson(res, 403, { error: 'Access denied' });

          const carts = readDb('carts', {});
          const userCart = Array.isArray(carts[userId]) ? carts[userId] : [];
          for (const item of order.items) {
            const idx = userCart.findIndex((c) => c.productId === item.productId && c.variantLabel === item.variantLabel);
            if (idx >= 0) userCart[idx].quantity += item.quantity;
            else {
              userCart.push({
                productId: item.productId,
                brand: item.brand,
                name: item.name,
                image: item.image,
                variantLabel: item.variantLabel,
                price: item.price,
                mrp: item.mrp || null,
                quantity: item.quantity
              });
            }
          }
          carts[userId] = userCart;
          writeDb('carts', carts);
          await flushMongoWrites();
          const totalCount = userCart.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
          return sendJson(res, 200, { items: userCart, totalCount });
        }

        if (req.method === 'GET' && pathname.startsWith('/api/orders/')) {
          const orderId = decodeURIComponent(pathname.replace('/api/orders/', ''));
          const order = ordersDb.find((o) => o.id === orderId);
          if (!order) return sendJson(res, 404, { error: 'Order not found' });
          if (order.userId !== userId) return sendJson(res, 403, { error: 'Access denied' });
          return sendJson(res, 200, { order });
        }
      }

      // ==========================================
      // 8. ADMIN E-COMMERCE ENDPOINTS (/api/admin/*) — STRICT ADMIN RBAC
      // ==========================================
      if (pathname.startsWith('/api/admin')) {
        const admin = requireAdmin(req, res);
        if (!admin) return;

        // IMAGE UPLOAD
        if (req.method === 'POST' && pathname === '/api/admin/upload') {
          const body = await readJsonBody(req);
          const { filename = 'upload.png', dataUrl = '' } = body;
          const match = String(dataUrl).match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
          if (!match) {
            return sendJson(res, 400, { error: 'Only PNG, JPG, and WEBP images are supported.' });
          }
          const mime = match[1].toLowerCase();
          const buffer = Buffer.from(match[2], 'base64');
          if (buffer.length > 5 * 1024 * 1024) {
            return sendJson(res, 400, { error: 'Image size must be under 5MB.' });
          }
          if (IS_VERCEL) {
            logAdminActivity(admin.email, 'UPLOAD_IMAGE', filename, 'inline-data-url');
            return sendJson(res, 201, { url: dataUrl });
          }
          fs.mkdirSync(UPLOADS_DIR, { recursive: true });
          const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
          const safeName = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
          fs.writeFileSync(path.join(UPLOADS_DIR, safeName), buffer);
          logAdminActivity(admin.email, 'UPLOAD_IMAGE', filename, `/images/uploads/${safeName}`);
          return sendJson(res, 201, { url: `/images/uploads/${safeName}` });
        }

        // ADMIN PRODUCTS CRUD (WITH PAGINATION, SEARCH, FILTER, SORT)
        if (req.method === 'GET' && pathname === '/api/admin/products') {
          const products = readDb('products', []);
          const filtered = applyProductFilters(products, urlObj);
          const page = Math.max(1, Number(urlObj.searchParams.get('page') || 1));
          const limit = Math.max(1, Math.min(100, Number(urlObj.searchParams.get('limit') || 10)));
          const total = filtered.length;
          const totalPages = Math.max(1, Math.ceil(total / limit));
          const paged = filtered.slice((page - 1) * limit, page * limit);
          return sendJson(res, 200, { products: paged, total, page, totalPages });
        }

        if (req.method === 'POST' && pathname === '/api/admin/products') {
          const body = await readJsonBody(req);
          if (!body.name || !body.brand || Number(body.price) <= 0) {
            return sendJson(res, 400, { error: 'Product name, brand, and valid positive price are required.' });
          }
          const products = readDb('products', []);
          const id = body.id || `prod-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
          if (products.some((p) => p.id === id)) {
            return sendJson(res, 409, { error: 'Product ID already exists.' });
          }
          const price = Number(body.price);
          const mrp = body.mrp ? Number(body.mrp) : null;
          const discountPercent =
            mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : body.discountPercent || null;
          const stockQty = Math.max(0, Number(body.stockQuantity ?? 20));
          const threshold = Math.max(1, Number(body.lowStockThreshold ?? 5));
          const imgs = Array.isArray(body.images) && body.images.length > 0 ? body.images : [body.image || '/images/logo.png'];

          const newProd = {
            id,
            sku: body.sku || `PTZ-${Math.floor(1000 + Math.random() * 9000)}`,
            brand: String(body.brand).trim(),
            name: String(body.name).trim(),
            description: String(body.description || '').trim(),
            weight: String(body.weight || 'Standard').trim(),
            category: body.category || 'Food & Treats',
            subcategory: body.subcategory || '',
            petType: body.petType || 'Dogs',
            petTypes: Array.isArray(body.petTypes)
              ? body.petTypes
              : String(body.petType || 'Dogs').split('&').map((s) => s.trim()),
            price,
            mrp,
            discountPercent,
            stockQuantity: stockQty,
            lowStockThreshold: threshold,
            availabilityStatus: computeAvailabilityStatus(stockQty, threshold),
            inStock: stockQty > 0,
            active: body.active !== false,
            bestSeller: Boolean(body.bestSeller),
            featured: Boolean(body.featured),
            isNew: Boolean(body.isNew),
            section: body.bestSeller ? 'best-sellers' : body.isNew ? 'new-arrivals' : discountPercent ? 'special-offers' : 'best-sellers',
            image: imgs[0],
            images: imgs,
            rating: 4.8,
            reviews: 12,
            updatedAt: Date.now()
          };
          products.unshift(newProd);
          writeDb('products', products);
          recordStockMovement({
            productId: newProd.id,
            productName: newProd.name,
            previousStock: 0,
            newStock: stockQty,
            reason: 'Initial Stock (Admin Created)',
            actor: admin.email
          });
          logAdminActivity(admin.email, 'CREATE_PRODUCT', newProd.id, `${newProd.brand} ${newProd.name}`);
          return sendJson(res, 201, { product: newProd });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/products/')) {
          const id = decodeURIComponent(pathname.replace('/api/admin/products/', ''));
          const products = readDb('products', []);
          const idx = products.findIndex((p) => p.id === id);
          if (idx === -1) return sendJson(res, 404, { error: 'Product not found' });

          const body = await readJsonBody(req);
          const prevStock = Number(products[idx].stockQuantity || 0);
          const nextStock =
            body.stockQuantity !== undefined ? Math.max(0, Number(body.stockQuantity)) : prevStock;
          const threshold =
            body.lowStockThreshold !== undefined
              ? Math.max(1, Number(body.lowStockThreshold))
              : products[idx].lowStockThreshold || 5;
          const price = body.price !== undefined ? Number(body.price) : products[idx].price;
          if (Number.isNaN(price) || price <= 0) {
            return sendJson(res, 400, { error: 'Price must be greater than 0.' });
          }
          const mrp = body.mrp !== undefined ? (body.mrp ? Number(body.mrp) : null) : products[idx].mrp;
          const discountPercent =
            mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : null;
          const imgs =
            Array.isArray(body.images) && body.images.length > 0
              ? body.images
              : body.image
                ? [body.image]
                : products[idx].images || [products[idx].image];

          products[idx] = {
            ...products[idx],
            ...body,
            id,
            price,
            mrp,
            discountPercent,
            stockQuantity: nextStock,
            lowStockThreshold: threshold,
            availabilityStatus: computeAvailabilityStatus(nextStock, threshold),
            inStock: nextStock > 0,
            image: imgs[0],
            images: imgs,
            updatedAt: Date.now()
          };
          writeDb('products', products);

          if (nextStock !== prevStock) {
            recordStockMovement({
              productId: id,
              productName: products[idx].name,
              previousStock: prevStock,
              newStock: nextStock,
              reason: 'Admin Product Update',
              actor: admin.email
            });
          }
          logAdminActivity(admin.email, 'UPDATE_PRODUCT', id, products[idx].name);
          return sendJson(res, 200, { product: products[idx] });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/products/')) {
          const id = decodeURIComponent(pathname.replace('/api/admin/products/', ''));
          const products = readDb('products', []);
          const target = products.find((p) => p.id === id);
          if (!target) return sendJson(res, 404, { error: 'Product not found' });
          const nextList = products.filter((p) => p.id !== id);
          writeDb('products', nextList);
          logAdminActivity(admin.email, 'DELETE_PRODUCT', id, target.name);
          return sendJson(res, 200, { deleted: id });
        }

        // ADMIN CATEGORIES CRUD
        if (req.method === 'GET' && pathname === '/api/admin/categories') {
          const categories = readDb('categories', []);
          const products = readDb('products', []);
          const enriched = categories.map((c) => ({
            ...c,
            productCount: products.filter(
              (p) => (p.category || '').toLowerCase() === c.name.toLowerCase() && p.active !== false
            ).length
          }));
          return sendJson(res, 200, { categories: enriched });
        }

        if (req.method === 'POST' && pathname === '/api/admin/categories') {
          const body = await readJsonBody(req);
          if (!body.name) return sendJson(res, 400, { error: 'Category name is required.' });
          const categories = readDb('categories', []);
          const slug =
            body.slug ||
            String(body.name)
              .toLowerCase()
              .replace(/&/g, '')
              .replace(/\s+/g, '-')
              .replace(/--+/g, '-');
          if (categories.some((c) => c.slug === slug)) {
            return sendJson(res, 409, { error: 'Category with this slug already exists.' });
          }
          const newCat = {
            id: `cat-${slug}-${Date.now().toString().slice(-4)}`,
            name: String(body.name).trim(),
            slug,
            description: String(body.description || '').trim(),
            image: body.image || '',
            bannerImage: body.bannerImage || '/images/food-treats-banner.jpg',
            subcategories: Array.isArray(body.subcategories) ? body.subcategories : [],
            active: body.active !== false
          };
          categories.push(newCat);
          writeDb('categories', categories);
          logAdminActivity(admin.email, 'CREATE_CATEGORY', newCat.id, newCat.name);
          return sendJson(res, 201, { category: newCat });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/categories/')) {
          const id = decodeURIComponent(pathname.replace('/api/admin/categories/', ''));
          const categories = readDb('categories', []);
          const idx = categories.findIndex((c) => c.id === id);
          if (idx === -1) return sendJson(res, 404, { error: 'Category not found' });
          const body = await readJsonBody(req);
          const oldName = categories[idx].name;
          categories[idx] = { ...categories[idx], ...body, id };
          writeDb('categories', categories);

          if (body.name && body.name !== oldName) {
            const products = readDb('products', []);
            const updatedProds = products.map((p) =>
              p.category === oldName ? { ...p, category: body.name } : p
            );
            writeDb('products', updatedProds);
          }
          logAdminActivity(admin.email, 'UPDATE_CATEGORY', id, categories[idx].name);
          return sendJson(res, 200, { category: categories[idx] });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/categories/')) {
          const id = decodeURIComponent(pathname.replace('/api/admin/categories/', ''));
          const categories = readDb('categories', []);
          const target = categories.find((c) => c.id === id);
          if (!target) return sendJson(res, 404, { error: 'Category not found' });

          const products = readDb('products', []);
          const activeCount = products.filter(
            (p) => (p.category || '').toLowerCase() === target.name.toLowerCase() && p.active !== false
          ).length;
          if (activeCount > 0) {
            return sendJson(res, 409, {
              error: `Cannot delete "${target.name}" because it contains ${activeCount} active product(s). Deactivate or reassign them first.`
            });
          }

          writeDb('categories', categories.filter((c) => c.id !== id));
          logAdminActivity(admin.email, 'DELETE_CATEGORY', id, target.name);
          return sendJson(res, 200, { deleted: id });
        }

        // ADMIN INVENTORY MANAGEMENT
        if (req.method === 'GET' && pathname === '/api/admin/inventory') {
          const products = readDb('products', []);
          const movements = readDb('stockMovements', []);
          return sendJson(res, 200, { products, movements });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/inventory/')) {
          const productId = decodeURIComponent(pathname.replace('/api/admin/inventory/', ''));
          const products = readDb('products', []);
          const idx = products.findIndex((p) => p.id === productId);
          if (idx === -1) return sendJson(res, 404, { error: 'Product not found' });

          const body = await readJsonBody(req);
          const prevStock = Number(products[idx].stockQuantity || 0);
          const nextStock = Math.max(0, Number(body.stockQuantity ?? prevStock));
          const threshold = Math.max(1, Number(body.lowStockThreshold ?? (products[idx].lowStockThreshold || 5)));

          products[idx].stockQuantity = nextStock;
          products[idx].lowStockThreshold = threshold;
          products[idx].availabilityStatus = computeAvailabilityStatus(nextStock, threshold);
          products[idx].inStock = nextStock > 0;
          writeDb('products', products);

          recordStockMovement({
            productId,
            productName: products[idx].name,
            previousStock: prevStock,
            newStock: nextStock,
            reason: body.reason || 'Manual Admin Stock Adjustment',
            actor: admin.email
          });
          logAdminActivity(admin.email, 'UPDATE_INVENTORY', productId, `${prevStock} -> ${nextStock}`);
          return sendJson(res, 200, { product: products[idx] });
        }

        // ADMIN ORDERS MANAGEMENT
        if (req.method === 'GET' && pathname === '/api/admin/orders') {
          let orders = readDb('orders', []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
          const status = urlObj.searchParams.get('status');
          const paymentStatus = urlObj.searchParams.get('paymentStatus');
          const dateStr = urlObj.searchParams.get('date');

          if (q) {
            orders = orders.filter(
              (o) =>
                (o.id || '').toLowerCase().includes(q) ||
                (o.customerName || '').toLowerCase().includes(q) ||
                (o.customerEmail || '').toLowerCase().includes(q)
            );
          }
          if (status && status !== 'all') {
            orders = orders.filter((o) => o.status === status);
          }
          if (paymentStatus && paymentStatus !== 'all') {
            orders = orders.filter((o) => (o.paymentStatus || '').toLowerCase().includes(paymentStatus.toLowerCase()));
          }
          if (dateStr) {
            orders = orders.filter(
              (o) => new Date(o.createdAt || 0).toISOString().slice(0, 10) === dateStr
            );
          }
          return sendJson(res, 200, { orders });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/orders/')) {
          const orderId = decodeURIComponent(pathname.replace('/api/admin/orders/', ''));
          const orders = readDb('orders', []);
          const idx = orders.findIndex((o) => o.id === orderId);
          if (idx === -1) return sendJson(res, 404, { error: 'Order not found' });

          const body = await readJsonBody(req);
          const prevStatus = orders[idx].status;
          const nextStatus = body.status || prevStatus;

          // Restore inventory if transitioning into Cancelled from a non-cancelled state
          if (nextStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
            const products = readDb('products', []);
            for (const it of orders[idx].items || []) {
              const pIdx = products.findIndex((p) => p.id === it.productId);
              if (pIdx !== -1) {
                const prevStock = Number(products[pIdx].stockQuantity || 0);
                const nextStock = prevStock + Number(it.quantity || 1);
                products[pIdx].stockQuantity = nextStock;
                products[pIdx].availabilityStatus = computeAvailabilityStatus(
                  nextStock,
                  products[pIdx].lowStockThreshold
                );
                products[pIdx].inStock = true;
                recordStockMovement({
                  productId: products[pIdx].id,
                  productName: products[pIdx].name,
                  previousStock: prevStock,
                  newStock: nextStock,
                  reason: `Admin Cancelled/Refunded (${orderId})`,
                  actor: admin.email
                });
              }
            }
            writeDb('products', products);
          }

          if (body.courierName !== undefined) orders[idx].courierName = String(body.courierName).trim();
          if (body.trackingNumber !== undefined) orders[idx].trackingNumber = String(body.trackingNumber).trim();
          if (body.refundStatus !== undefined) orders[idx].refundStatus = body.refundStatus;
          if (body.paymentStatus !== undefined) orders[idx].paymentStatus = body.paymentStatus;

          if (nextStatus !== prevStatus) {
            orders[idx].status = nextStatus;
            orders[idx].statusHistory = orders[idx].statusHistory || [];
            orders[idx].statusHistory.push({
              status: nextStatus,
              timestamp: Date.now(),
              note: body.note || `Status updated to ${nextStatus} by admin`
            });
          }
          orders[idx].updatedAt = Date.now();
          writeDb('orders', orders);
          logAdminActivity(admin.email, 'UPDATE_ORDER', orderId, `Status: ${nextStatus}`);
          await flushMongoWrites();
          return sendJson(res, 200, { order: orders[idx] });
        }

        // ADMIN COUPONS CRUD
        if (req.method === 'GET' && pathname === '/api/admin/coupons') {
          return sendJson(res, 200, { coupons: getSyncedCoupons() });
        }

        if (req.method === 'POST' && pathname === '/api/admin/coupons') {
          const body = await readJsonBody(req);
          const code = String(body.code || '').trim().toUpperCase();
          if (!code) return sendJson(res, 400, { error: 'Coupon code is required.' });
          const coupons = getSyncedCoupons();
          if (coupons.some((c) => c.code.toUpperCase() === code)) {
            return sendJson(res, 409, { error: `Coupon ${code} already exists.` });
          }
          const newCoupon = {
            id: `cpn-${Date.now()}`,
            code,
            type: body.type || 'percent',
            value: Number(body.value || 0),
            minOrder: Number(body.minOrder || 0),
            maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : null,
            startDate: body.startDate || new Date().toISOString().slice(0, 10),
            expiryDate: body.expiryDate || '2027-12-31',
            usageLimit: Number(body.usageLimit || 100),
            usedCount: 0,
            usedByUsers: [],
            active: body.active !== false,
            description: String(body.description || '').trim()
          };
          coupons.unshift(newCoupon);
          writeDb('coupons', coupons);
          logAdminActivity(admin.email, 'CREATE_COUPON', code, newCoupon.description);
          return sendJson(res, 201, { coupon: newCoupon });
        }

        if (req.method === 'PUT' && pathname.startsWith('/api/admin/coupons/')) {
          const id = decodeURIComponent(pathname.replace('/api/admin/coupons/', ''));
          const coupons = getSyncedCoupons();
          const idx = coupons.findIndex((c) => c.id === id);
          if (idx === -1) return sendJson(res, 404, { error: 'Coupon not found' });
          const body = await readJsonBody(req);
          coupons[idx] = { ...coupons[idx], ...body, id };
          writeDb('coupons', coupons);
          logAdminActivity(admin.email, 'UPDATE_COUPON', coupons[idx].code, `Active: ${coupons[idx].active}`);
          return sendJson(res, 200, { coupon: coupons[idx] });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/coupons/')) {
          const id = decodeURIComponent(pathname.replace('/api/admin/coupons/', ''));
          const coupons = getSyncedCoupons();
          const target = coupons.find((c) => c.id === id);
          if (!target) return sendJson(res, 404, { error: 'Coupon not found' });
          writeDb('coupons', coupons.filter((c) => c.id !== id));
          logAdminActivity(admin.email, 'DELETE_COUPON', target.code);
          return sendJson(res, 200, { deleted: id });
        }

        // ADMIN ANALYTICS & CSV REPORT EXPORT
        if (req.method === 'GET' && pathname === '/api/admin/analytics') {
          const orders = readDb('orders', []);
          const products = readDb('products', []);
          const range = urlObj.searchParams.get('range') || 'all';
          const start = urlObj.searchParams.get('start') || '';
          const end = urlObj.searchParams.get('end') || '';
          const analytics = buildAnalytics(orders, products, range, start, end);
          return sendJson(res, 200, analytics);
        }

        if (req.method === 'GET' && pathname === '/api/admin/analytics/csv') {
          const orders = readDb('orders', []);
          const rows = [
            ['Order ID', 'Date', 'Customer', 'Email', 'Status', 'Payment Method', 'Payment Status', 'Subtotal (INR)', 'Coupon Discount', 'Delivery Fee', 'Total (INR)'].join(',')
          ];
          for (const o of orders) {
            rows.push([
              o.id,
              new Date(o.createdAt || 0).toISOString().slice(0, 10),
              `"${(o.customerName || '').replace(/"/g, '""')}"`,
              o.customerEmail || '',
              o.status,
              o.paymentMethod,
              o.paymentStatus,
              o.pricing?.subtotal || 0,
              o.pricing?.couponDiscount || 0,
              o.pricing?.deliveryFee || 0,
              o.pricing?.totalAmount || 0
            ].join(','));
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader('Content-Disposition', 'attachment; filename="petzy-sales-report.csv"');
          return res.end(rows.join('\n'));
        }

        // ADMIN ACTIVITY LOGS & NOTIFICATIONS
        if (req.method === 'GET' && pathname === '/api/admin/activity-logs') {
          return sendJson(res, 200, { logs: readDb('activityLogs', []) });
        }

        if (req.method === 'GET' && pathname === '/api/admin/notifications') {
          const orders = readDb('orders', []);
          const products = readDb('products', []);
          const enquiries = readDb('enquiries', []);
          const recentOrders = orders.filter((o) => o.status === 'Placed').slice(0, 5);
          const lowStock = products.filter(
            (p) => p.active !== false && (Number(p.stockQuantity) || 0) <= (p.lowStockThreshold || 5)
          );
          const newEnquiries = enquiries.filter((e) => e.status === 'New').slice(0, 10);
          return sendJson(res, 200, {
            recentOrders,
            lowStock,
            newEnquiries,
            newEnquiryCount: enquiries.filter((e) => e.status === 'New').length
          });
        }

        // ADMIN ENQUIRIES MANAGEMENT
        if (req.method === 'GET' && pathname === '/api/admin/enquiries') {
          const allEnquiries = readDb('enquiries', []);
          const counts = {
            total: allEnquiries.length,
            newCount: allEnquiries.filter((e) => e.status === 'New').length,
            inProgressCount: allEnquiries.filter((e) => e.status === 'In Progress').length,
            repliedCount: allEnquiries.filter((e) => e.status === 'Replied').length,
            resolvedCount: allEnquiries.filter((e) => e.status === 'Resolved').length
          };

          const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
          const status = urlObj.searchParams.get('status') || '';
          const category = urlObj.searchParams.get('category') || '';
          const dateStr = urlObj.searchParams.get('date') || '';
          const sort = urlObj.searchParams.get('sort') || 'newest';
          const page = Math.max(1, Number(urlObj.searchParams.get('page') || 1));
          const limit = Math.max(1, Math.min(100, Number(urlObj.searchParams.get('limit') || 10)));

          let filtered = [...allEnquiries];
          if (q) {
            filtered = filtered.filter(
              (e) =>
                (e.id || '').toLowerCase().includes(q) ||
                (e.customerName || '').toLowerCase().includes(q) ||
                (e.email || '').toLowerCase().includes(q) ||
                (e.subject || '').toLowerCase().includes(q)
            );
          }
          if (status && status !== 'all') {
            filtered = filtered.filter((e) => e.status === status);
          }
          if (category && category !== 'all') {
            filtered = filtered.filter((e) => e.category === category);
          }
          if (dateStr) {
            filtered = filtered.filter(
              (e) => new Date(e.createdAt || 0).toISOString().slice(0, 10) === dateStr
            );
          }

          filtered.sort((a, b) =>
            sort === 'oldest'
              ? (a.createdAt || 0) - (b.createdAt || 0)
              : (b.createdAt || 0) - (a.createdAt || 0)
          );

          const total = filtered.length;
          const totalPages = Math.max(1, Math.ceil(total / limit));
          const safePage = Math.min(page, totalPages);
          const items = filtered.slice((safePage - 1) * limit, safePage * limit);

          return sendJson(res, 200, {
            enquiries: items,
            counts,
            total,
            page: safePage,
            limit,
            totalPages
          });
        }

        if (req.method === 'GET' && pathname.startsWith('/api/admin/enquiries/')) {
          const id = decodeURIComponent(pathname.replace('/api/admin/enquiries/', ''));
          const enquiries = readDb('enquiries', []);
          const found = enquiries.find((e) => e.id === id);
          if (!found) return sendJson(res, 404, { error: 'Enquiry not found.' });
          return sendJson(res, 200, { enquiry: found });
        }

        if (req.method === 'PUT' && /^\/api\/admin\/enquiries\/[^/]+\/status$/.test(pathname)) {
          const id = decodeURIComponent(
            pathname.replace('/api/admin/enquiries/', '').replace('/status', '')
          );
          const body = await readJsonBody(req);
          const allowed = ['New', 'In Progress', 'Replied', 'Resolved'];
          if (!allowed.includes(body.status)) {
            return sendJson(res, 400, { error: 'Invalid enquiry status.' });
          }
          const enquiries = readDb('enquiries', []);
          const idx = enquiries.findIndex((e) => e.id === id);
          if (idx === -1) return sendJson(res, 404, { error: 'Enquiry not found.' });

          enquiries[idx].status = body.status;
          enquiries[idx].updatedAt = Date.now();
          writeDb('enquiries', enquiries);
          logAdminActivity(admin.email, 'UPDATE_ENQUIRY_STATUS', id, `Status -> ${body.status}`);
          return sendJson(res, 200, { enquiry: enquiries[idx] });
        }

        if (req.method === 'POST' && /^\/api\/admin\/enquiries\/[^/]+\/notes$/.test(pathname)) {
          const id = decodeURIComponent(
            pathname.replace('/api/admin/enquiries/', '').replace('/notes', '')
          );
          const body = await readJsonBody(req);
          const noteText = String(body.note || '').trim();
          if (!noteText) return sendJson(res, 400, { error: 'Internal note cannot be empty.' });

          const enquiries = readDb('enquiries', []);
          const idx = enquiries.findIndex((e) => e.id === id);
          if (idx === -1) return sendJson(res, 404, { error: 'Enquiry not found.' });

          const noteEntry = {
            id: `NOTE-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            note: noteText,
            adminEmail: admin.email,
            createdAt: Date.now()
          };
          enquiries[idx].internalNotes = [noteEntry, ...(enquiries[idx].internalNotes || [])];
          enquiries[idx].updatedAt = Date.now();
          writeDb('enquiries', enquiries);
          logAdminActivity(admin.email, 'ADD_ENQUIRY_NOTE', id, noteText.slice(0, 80));
          return sendJson(res, 201, { enquiry: enquiries[idx], note: noteEntry });
        }

        if (req.method === 'POST' && /^\/api\/admin\/enquiries\/[^/]+\/responses$/.test(pathname)) {
          const id = decodeURIComponent(
            pathname.replace('/api/admin/enquiries/', '').replace('/responses', '')
          );
          const body = await readJsonBody(req);
          const msg = String(body.message || '').trim();
          if (!msg) return sendJson(res, 400, { error: 'Response details cannot be empty.' });

          const enquiries = readDb('enquiries', []);
          const idx = enquiries.findIndex((e) => e.id === id);
          if (idx === -1) return sendJson(res, 404, { error: 'Enquiry not found.' });

          const respEntry = {
            id: `RESP-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
            message: msg,
            channel: String(body.channel || 'Email / Manual Contact').trim(),
            adminEmail: admin.email,
            sentAt: Date.now()
          };
          enquiries[idx].responses = [respEntry, ...(enquiries[idx].responses || [])];
          if (body.markReplied !== false && enquiries[idx].status !== 'Resolved') {
            enquiries[idx].status = 'Replied';
          }
          enquiries[idx].updatedAt = Date.now();
          writeDb('enquiries', enquiries);
          logAdminActivity(admin.email, 'RECORD_ENQUIRY_RESPONSE', id, respEntry.channel);
          return sendJson(res, 201, { enquiry: enquiries[idx], response: respEntry });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/enquiries/')) {
          const id = decodeURIComponent(pathname.replace('/api/admin/enquiries/', ''));
          const enquiries = readDb('enquiries', []);
          const exists = enquiries.some((e) => e.id === id);
          if (!exists) return sendJson(res, 404, { error: 'Enquiry not found.' });
          const next = enquiries.filter((e) => e.id !== id);
          writeDb('enquiries', next);
          logAdminActivity(admin.email, 'DELETE_ENQUIRY', id, 'Enquiry deleted');
          return sendJson(res, 200, { deleted: true, id });
        }

        if (req.method === 'GET' && pathname === '/api/admin/customers-orders') {
          const orders = readDb('orders', []);
          return sendJson(res, 200, { orders });
        }

        return sendJson(res, 404, { error: 'Admin endpoint not found' });
      }

      // ==========================================
      // PUBLIC & CUSTOMER ENQUIRIES API (/api/enquiries*)
      // ==========================================
      if (req.method === 'POST' && pathname === '/api/enquiries') {
        const body = await readJsonBody(req);
        const customerName = String(body.customerName || body.name || '').trim();
        const email = String(body.email || '').trim();
        const phone = String(body.phone || '').trim();
        const subject = String(body.subject || '').trim();
        const category = String(body.category || 'General Enquiry').trim();
        const orderId = String(body.orderId || '').trim();
        const message = String(body.message || '').trim();

        if (!customerName || !email || !phone || !subject || !message) {
          return sendJson(res, 400, {
            error: 'Name, email, phone number, subject, and message are required.'
          });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return sendJson(res, 400, { error: 'Please provide a valid email address.' });
        }

        const session = getAuthenticatedSessionUser(req);
        const enquiries = readDb('enquiries', []);
        const newEnquiry = {
          id: `ENQ-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
          customerId: session ? session.userId : null,
          customerName,
          email,
          phone,
          subject,
          category,
          orderId: orderId || null,
          message,
          status: 'New',
          internalNotes: [],
          responses: [],
          createdAt: Date.now(),
          updatedAt: Date.now()
        };

        enquiries.unshift(newEnquiry);
        writeDb('enquiries', enquiries);
        await flushMongoWrites();

        const { internalNotes, ...publicSafe } = newEnquiry;
        return sendJson(res, 201, { enquiry: publicSafe });
      }

      if (req.method === 'GET' && pathname === '/api/enquiries/mine') {
        const session = requireAuth(req, res);
        if (!session) return;
        const enquiries = readDb('enquiries', []);
        const mine = enquiries
          .filter((e) => e.customerId && e.customerId === session.userId)
          .map(({ internalNotes, ...rest }) => rest);
        return sendJson(res, 200, { enquiries: mine });
      }

      return sendJson(res, 404, { error: 'API endpoint not found' });
    } catch (err) {
      return sendJson(res, err?.statusCode || 500, { error: err.message || 'Internal server error' });
    }
}

export function attachPetzyApi(middlewares) {
  middlewares.use((req, res, next) => handlePetzyApiRequest(req, res, next));
}
