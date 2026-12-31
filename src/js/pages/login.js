/* PETZY Login View (Veterinary Platform - Customer & Admin) */
import { loginUserRemote, loginAsDemoUser, loginAsAdmin, getCurrentUser, isAdmin, getRememberedEmail } from '../services/auth.js';
import { completePendingCartAction } from '../services/shop-state.js';
import { showToast } from '../components/toast.js';
import { renderBackButton } from '../components/back-button.js';

export function renderLogin() {
  const currentUser = getCurrentUser();
  if (currentUser) {
    setTimeout(() => {
      window.location.hash = isAdmin() ? '#/admin/dashboard' : '#/dashboard';
    }, 10);
    return `<div class="auth-page-wrapper"><p>Redirecting to portal...</p></div>`;
  }

  const rememberedEmail = getRememberedEmail();

  return `
    <div class="auth-page-wrapper animate-fade-up">
      <div class="auth-card-box">
        <div style="display: flex; justify-content: flex-start; margin-bottom: 1rem;">
          ${renderBackButton('#/')}
        </div>
        <div class="auth-card-header">
          <div class="section-badge" style="margin-bottom: 0.5rem;">
            <i class="fa-solid fa-paw"></i>
            <span>Pet Parent Portal</span>
          </div>
          <h2 style="font-size: 1.95rem; color: var(--color-forest-green); margin-bottom: 0.35rem;">Sign In to PETZY</h2>
          <p style="font-size: 0.95rem; color: var(--color-charcoal-muted);">Access your companion pet medical files, vaccinations, and appointment history.</p>
        </div>

        <!-- Form -->
        <form id="petzy-login-form">
          <div class="form-group">
            <label class="form-label" for="login-email">Email Address *</label>
            <input type="email" id="login-email" class="form-input" placeholder="parent@example.com" autocomplete="email" required value="">
          </div>

          <div class="form-group">
            <label class="form-label" for="login-password">Password *</label>
            <div class="password-input-wrap">
              <input type="password" id="login-password" class="form-input" placeholder="••••••••" autocomplete="current-password" required value="">
              <button type="button" class="password-toggle-btn" id="login-pwd-toggle" aria-label="Toggle password visibility">
                <i class="fa-solid fa-eye"></i>
              </button>
            </div>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.88rem; margin-bottom: 1.5rem;">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer; color: var(--color-charcoal-muted);">
              <input type="checkbox" id="login-remember-me" checked style="accent-color: var(--color-forest-green);">
              <span>Remember me</span>
            </label>
            <a href="javascript:void(0)" style="color: var(--color-soft-coral); font-weight: 700;" id="forgot-password-link">Forgot password?</a>
          </div>

          <button type="submit" class="btn btn-teal btn-lg" style="width: 100%;">
            <i class="fa-solid fa-right-to-bracket"></i>
            <span>Sign In to Portal</span>
          </button>
        </form>

        <div style="text-align: center; margin-top: 1.75rem; font-size: 0.92rem; color: var(--color-charcoal-muted);">
          New to PETZY? <a href="#/register" style="color: var(--color-soft-coral); font-weight: 800;">Create Parent Account</a>
        </div>
      </div>
    </div>
  `;
}

export function setupLoginEvents() {
  const form = document.getElementById('petzy-login-form');
  const pwdInput = document.getElementById('login-password');
  const pwdToggle = document.getElementById('login-pwd-toggle');
  const emailInput = document.getElementById('login-email');
  const rememberCheckbox = document.getElementById('login-remember-me');
  const forgotBtn = document.getElementById('forgot-password-link');

  // Password visibility toggle
  pwdToggle?.addEventListener('click', () => {
    if (pwdInput.type === 'password') {
      pwdInput.type = 'text';
      pwdToggle.querySelector('i').className = 'fa-solid fa-eye-slash';
    } else {
      pwdInput.type = 'password';
      pwdToggle.querySelector('i').className = 'fa-solid fa-eye';
    }
  });

  // Login Submit
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput?.value.trim();
    const password = pwdInput?.value;
    const rememberMe = rememberCheckbox?.checked;

    if (!email || !password) {
      showToast('Please provide both email and password.', 'coral', 'fa-solid fa-triangle-exclamation');
      return;
    }

    try {
      const user = await loginUserRemote(email, password, rememberMe);
      const isAdm = user.role === 'admin' || user.email.toLowerCase() === 'admin@petzy.com';
      showToast(`Welcome back, ${user.name}! Signed in successfully.`, 'sage', 'fa-solid fa-circle-check');
      const pendingReturn = await completePendingCartAction();
      setTimeout(() => {
        window.location.hash = pendingReturn || (isAdm ? '#/admin/dashboard' : '#/dashboard');
      }, 400);
    } catch (err) {
      showToast(err.message || 'Login failed', 'coral', 'fa-solid fa-triangle-exclamation');
    }
  });

  // Forgot Password
  forgotBtn?.addEventListener('click', () => {
    const email = emailInput?.value.trim() || 'your email';
    showToast(`Password recovery link sent to ${email}. Please check your inbox.`, 'coral', 'fa-solid fa-paper-plane');
  });
}


