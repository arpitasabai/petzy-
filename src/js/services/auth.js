/* PETZY Customer & Admin Authentication & HttpOnly Cookie Session Service */
import { seedDemoData, hydrateClinicFromBackend } from './storage.js';

let currentUserMemory = null;
let customersCache = [];

function cleanupLegacyAuthStorage() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem('petzy_session_token');
    localStorage.removeItem('petzy_current_user');
    localStorage.removeItem('petzy_remember_me');
  } catch (_) {}
}

cleanupLegacyAuthStorage();

export function getCsrfToken() {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|;\s*)petzy_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export async function ensureCsrfToken() {
  const existing = getCsrfToken();
  if (existing) return existing;
  if (typeof fetch !== 'function') return '';
  try {
    const res = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
    if (res.ok) {
      const data = await res.json();
      return data.csrfToken || getCsrfToken();
    }
  } catch (_) {}
  return getCsrfToken();
}

export function getAuthSessionToken() {
  // JWT session token is stored strictly in an HttpOnly cookie (not accessible to JS)
  return '';
}

export async function establishBackendSession() {
  // Session cookie is established on /api/auth/login or /api/auth/register
  return null;
}

export async function clearBackendSession() {
  if (typeof fetch !== 'function') return;
  try {
    const csrf = getCsrfToken();
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: csrf ? { 'X-CSRF-Token': csrf } : {},
      credentials: 'same-origin'
    });
  } catch (_) {}
}

// Default Demo Customer Account
export const DEFAULT_DEMO_USER = {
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
};

// Default Hospital Administrator Account
export const DEFAULT_ADMIN_USER = {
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
};

// Initialize persistent user accounts list (backed by MongoDB)
export function getStoredUsers() {
  const list = [...customersCache];
  if (!list.some((u) => u.email.toLowerCase() === DEFAULT_DEMO_USER.email.toLowerCase())) {
    list.push(DEFAULT_DEMO_USER);
  }
  if (!list.some((u) => u.email.toLowerCase() === DEFAULT_ADMIN_USER.email.toLowerCase())) {
    list.push(DEFAULT_ADMIN_USER);
  }
  return list;
}

export function saveStoredUsers(users) {
  customersCache = Array.isArray(users) ? users : [];
}

export async function hydrateAuthFromBackend() {
  if (typeof fetch !== 'function') return currentUserMemory;
  try {
    const res = await fetch('/api/auth/me', {
      credentials: 'same-origin'
    });
    if (res.ok) {
      const data = await res.json();
      if (data.user) {
        currentUserMemory = data.user;
        dispatchAuthChange(data.user);
        if (data.user.role === 'admin' || data.user.email?.toLowerCase() === 'admin@petzy.com') {
          await hydrateAdminCustomersFromBackend();
        }
        return data.user;
      }
    } else if (res.status === 401) {
      currentUserMemory = null;
    }
  } catch (_) {}
  return currentUserMemory;
}

export async function hydrateAdminCustomersFromBackend() {
  if (typeof fetch !== 'function') return customersCache;
  try {
    const res = await fetch('/api/admin/customers', {
      credentials: 'same-origin'
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.customers)) {
        customersCache = data.customers;
      }
    }
  } catch (_) {}
  return customersCache;
}

// Current Session (in-memory only, backed by HttpOnly cookie)
export function getCurrentUser() {
  return currentUserMemory;
}

export function isAuthenticated() {
  return !!getCurrentUser();
}

export function isAdmin() {
  const user = getCurrentUser();
  if (!user) return false;
  return user.role === 'admin' || user.email.toLowerCase() === 'admin@petzy.com';
}

function dispatchAuthChange(user) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('petzy-auth-change', { detail: { user } }));
  }
}

// Customer Registration (MongoDB + HttpOnly Cookie)
export async function registerUserRemote({ name, email, phone, password }) {
  const csrf = await ensureCsrfToken();
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(csrf ? { 'X-CSRF-Token': csrf } : {})
    },
    credentials: 'same-origin',
    body: JSON.stringify({ name, email, phone, password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.user) {
    throw new Error(data.error || 'Registration failed.');
  }
  currentUserMemory = data.user;
  await hydrateClinicFromBackend();
  dispatchAuthChange(data.user);
  return data.user;
}

export function registerUser({ name, email, phone, password }) {
  const users = getStoredUsers();
  const normalizedEmail = email.trim().toLowerCase();

  if (users.some(u => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email address already exists. Please sign in.');
  }

  const newUser = {
    id: `usr_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    password: password,
    role: 'customer',
    avatar: '',
    address: '',
    emergencyContact: '',
    joinedDate: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    membershipTier: 'PETZY Care Patient',
    status: 'active'
  };

  users.push(newUser);
  saveStoredUsers(users);
  currentUserMemory = newUser;
  dispatchAuthChange(newUser);
  return newUser;
}

// User / Customer / Admin Login (MongoDB + HttpOnly Cookie)
export async function loginUserRemote(email, password, rememberMe = true) {
  const normalizedEmail = email.trim().toLowerCase();
  const csrf = await ensureCsrfToken();
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(csrf ? { 'X-CSRF-Token': csrf } : {})
    },
    credentials: 'same-origin',
    body: JSON.stringify({ email: normalizedEmail, password, rememberMe })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.user) {
    throw new Error(data.error || 'Login failed.');
  }
  currentUserMemory = data.user;
  if (data.user.id === DEFAULT_DEMO_USER.id) {
    seedDemoData(data.user.id);
  }
  await hydrateClinicFromBackend();
  if (data.user.role === 'admin' || normalizedEmail === 'admin@petzy.com') {
    await hydrateAdminCustomersFromBackend();
  }
  dispatchAuthChange(data.user);
  return data.user;
}

export function loginUser(email, password, rememberMe = true) {
  const users = getStoredUsers();
  const normalizedEmail = email.trim().toLowerCase();

  const user = users.find(u => u.email.toLowerCase() === normalizedEmail);
  if (!user) {
    throw new Error('No account found with this email address. Please check or register.');
  }

  if (user.status === 'suspended' || user.status === 'disabled') {
    throw new Error('This account has been disabled by the clinic administration. Please contact support.');
  }

  if (user.password !== password) {
    throw new Error('Incorrect password. Please try again or use Forgot Password.');
  }

  if (user.id === DEFAULT_DEMO_USER.id) {
    seedDemoData(user.id);
  }

  currentUserMemory = user;
  dispatchAuthChange(user);
  return user;
}

// 1-Click Quick Demo Customer Login Helper
export async function loginAsDemoUser() {
  return loginUserRemote(DEFAULT_DEMO_USER.email, DEFAULT_DEMO_USER.password, true);
}

// 1-Click Quick Demo Admin Login Helper
export async function loginAsAdmin() {
  return loginUserRemote(DEFAULT_ADMIN_USER.email, DEFAULT_ADMIN_USER.password, true);
}

// Logout
export function logoutUser() {
  currentUserMemory = null;
  cleanupLegacyAuthStorage();
  clearBackendSession();
  dispatchAuthChange(null);
}

// Update Profile (persisted to MongoDB)
export function updateUserProfile(updates) {
  const current = getCurrentUser();
  if (!current) throw new Error('Not authenticated');

  const updatedUser = {
    ...current,
    ...updates,
    id: current.id
  };

  currentUserMemory = updatedUser;
  dispatchAuthChange(updatedUser);

  if (typeof fetch === 'function') {
    const csrf = getCsrfToken();
    fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(csrf ? { 'X-CSRF-Token': csrf } : {})
      },
      credentials: 'same-origin',
      body: JSON.stringify(updates)
    }).catch(() => {});
  }

  return updatedUser;
}

// Change Password
export function changeUserPassword(currentPassword, newPassword) {
  const current = getCurrentUser();
  if (!current) throw new Error('Not authenticated');

  const users = getStoredUsers();
  const user = users.find(u => u.id === current.id);
  if (!user) throw new Error('User not found');

  if (user.password !== currentPassword) {
    throw new Error('Current password is incorrect.');
  }

  if (newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters long.');
  }

  user.password = newPassword;
  saveStoredUsers(users);
  return true;
}

// Get Remembered Email
export function getRememberedEmail() {
  return '';
}

// ----------------------------------------------------
// ADMIN CUSTOMER MANAGEMENT OPERATIONS
// ----------------------------------------------------

export function getAllRegisteredCustomers() {
  const users = getStoredUsers();
  return users.filter(u => u.role !== 'admin');
}

export function getAllUsers() {
  return getStoredUsers();
}

export function getUserById(userId) {
  const users = getStoredUsers();
  return users.find(u => u.id === userId) || null;
}

export function updateCustomerByAdmin(userId, updates) {
  const users = getStoredUsers();
  const idx = users.findIndex(u => u.id === userId);
  if (idx === -1) throw new Error('Customer account not found.');

  const updated = {
    ...users[idx],
    ...updates,
    id: userId,
    password: updates.password || users[idx].password // preserve password unless explicitly updated
  };

  users[idx] = updated;
  saveStoredUsers(users);

  // If current logged-in user is this customer, update session
  const current = getCurrentUser();
  if (current && current.id === userId) {
    currentUserMemory = updated;
    dispatchAuthChange(updated);
  }

  return updated;
}

export function toggleCustomerStatus(userId) {
  const users = getStoredUsers();
  const user = users.find(u => u.id === userId);
  if (!user) throw new Error('Customer not found');
  if (user.role === 'admin') throw new Error('Cannot disable administrator accounts.');

  user.status = user.status === 'suspended' ? 'active' : 'suspended';
  saveStoredUsers(users);

  if (typeof fetch === 'function') {
    const csrf = getCsrfToken();
    fetch(`/api/admin/customers/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(csrf ? { 'X-CSRF-Token': csrf } : {})
      },
      credentials: 'same-origin',
      body: JSON.stringify({ status: user.status })
    }).catch(() => {});
  }
  return user;
}

export function deleteCustomerByAdmin(userId) {
  const users = getStoredUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return false;
  if (user.role === 'admin') throw new Error('Cannot delete primary administrator account.');
  if (user.id === DEFAULT_DEMO_USER.id) throw new Error('Cannot delete the primary demo customer account.');

  const filtered = users.filter(u => u.id !== userId);
  saveStoredUsers(filtered);

  if (typeof fetch === 'function') {
    const csrf = getCsrfToken();
    fetch(`/api/admin/customers/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: csrf ? { 'X-CSRF-Token': csrf } : {},
      credentials: 'same-origin'
    }).catch(() => {});
  }

  return true;
}

