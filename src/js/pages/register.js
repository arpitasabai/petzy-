/* PETZY Customer Registration View (Milestone 2) */
import { registerUserRemote, loginAsDemoUser, getCurrentUser } from '../services/auth.js';
import { completePendingCartAction } from '../services/shop-state.js';
import { showToast } from '../components/toast.js';
import { renderBackButton } from '../components/back-button.js';
import { renderIntlPhoneInput, getIntlPhoneValue } from '../components/phone-input.js';

export function renderRegister() {
  const currentUser = getCurrentUser();
  if (currentUser) {
    setTimeout(() => {
      window.location.hash = '#/dashboard';
    }, 10);
    return `<div class="auth-page-wrapper"><p>Redirecting to dashboard...</p></div>`;
  }

  return `
    <div class="auth-page-wrapper animate-fade-up">
      <div class="auth-card-box">
        <div style="display: flex; justify-content: flex-start; margin-bottom: 1rem;">
          ${renderBackButton('#/')}
        </div>
        <div class="auth-card-header">
          <div class="section-badge coral" style="margin-bottom: 0.5rem;">
            <i class="fa-solid fa-sparkles"></i>
            <span>New Family Registration</span>
          </div>
          <h2 style="font-size: 1.95rem; color: var(--color-forest-green); margin-bottom: 0.35rem;">Join the PETZY Family</h2>
          <p style="font-size: 0.95rem; color: var(--color-charcoal-muted);">Register your pet parent account for online vaccination tracking and priority appointments.</p>
        </div>

        <!-- Form -->
        <form id="petzy-register-form">
          <div class="form-group">
            <label class="form-label" for="reg-fullname">Full Name *</label>
            <input type="text" id="reg-fullname" class="form-input" placeholder="e.g. Alex Morgan" required>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-user-email">Email Address *</label>
            <input type="email" id="reg-user-email" class="form-input" placeholder="alex@example.com" required>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-user-phone">Phone Number *</label>
            ${renderIntlPhoneInput({ id: 'reg-user-phone', placeholder: '98765 43210', required: true })}
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label" for="reg-user-password">Password (Min 8 Chars) *</label>
              <div class="password-input-wrap">
                <input type="password" id="reg-user-password" class="form-input" placeholder="At least 8 characters" required minlength="8">
                <button type="button" class="password-toggle-btn" data-target="reg-user-password" aria-label="Toggle password visibility">
                  <i class="fa-solid fa-eye"></i>
                </button>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="reg-user-confirm">Confirm Password *</label>
              <div class="password-input-wrap">
                <input type="password" id="reg-user-confirm" class="form-input" placeholder="Repeat password" required minlength="8">
                <button type="button" class="password-toggle-btn" data-target="reg-user-confirm" aria-label="Toggle password visibility">
                  <i class="fa-solid fa-eye"></i>
                </button>
              </div>
            </div>
          </div>

          <div style="margin-bottom: 1.5rem;">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.85rem; color: var(--color-charcoal-muted);">
              <input type="checkbox" id="reg-terms-check" required checked style="accent-color: var(--color-forest-green);">
              <span>I agree to the <a href="#/terms-conditions" target="_blank" style="color: var(--color-forest-green); font-weight: 700; text-decoration: underline;">Terms & Conditions</a> & <a href="#/privacy-policy" target="_blank" style="color: var(--color-forest-green); font-weight: 700; text-decoration: underline;">Privacy Policy</a></span>
            </label>
          </div>

          <button type="submit" class="btn btn-teal btn-lg" style="width: 100%;">
            <i class="fa-solid fa-user-plus"></i>
            <span>Create Patient Portal Account</span>
          </button>
        </form>

        <div style="text-align: center; margin-top: 1.75rem; font-size: 0.92rem; color: var(--color-charcoal-muted);">
          Already registered? <a href="#/login" style="color: var(--color-soft-coral); font-weight: 800;">Sign In here</a>
        </div>
      </div>
    </div>
  `;
}

export function setupRegisterEvents() {
  const form = document.getElementById('petzy-register-form');

  // Password visibility toggles
  document.querySelectorAll('.password-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      const icon = btn.querySelector('i');
      if (input) {
        if (input.type === 'password') {
          input.type = 'text';
          if (icon) icon.className = 'fa-solid fa-eye-slash';
        } else {
          input.type = 'password';
          if (icon) icon.className = 'fa-solid fa-eye';
        }
      }
    });
  });

  // Submit Handler
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-fullname')?.value.trim();
    const email = document.getElementById('reg-user-email')?.value.trim();
    const phone = getIntlPhoneValue('reg-user-phone');
    const pwd = document.getElementById('reg-user-password')?.value;
    const confirmPwd = document.getElementById('reg-user-confirm')?.value;
    const terms = document.getElementById('reg-terms-check')?.checked;

    if (!name || !email || !phone || !pwd) {
      showToast('Please fill out all required fields.', 'coral', 'fa-solid fa-triangle-exclamation');
      return;
    }

    if (pwd.length < 8) {
      showToast('Password must be at least 8 characters long.', 'coral', 'fa-solid fa-shield-halved');
      return;
    }

    if (pwd !== confirmPwd) {
      showToast('Passwords do not match. Please verify.', 'coral', 'fa-solid fa-triangle-exclamation');
      return;
    }

    if (!terms) {
      showToast('Please agree to the Terms & Conditions.', 'coral', 'fa-solid fa-circle-exclamation');
      return;
    }

    try {
      const newUser = await registerUserRemote({ name, email, phone, password: pwd });
      showToast(`Welcome to PETZY, ${newUser.name}! Your patient account is created.`, 'sage', 'fa-solid fa-circle-check');
      const pendingReturn = await completePendingCartAction();
      setTimeout(() => {
        window.location.hash = pendingReturn || getRedirectTarget();
      }, 500);
    } catch (err) {
      showToast(err.message || 'Registration failed', 'coral', 'fa-solid fa-triangle-exclamation');
    }
  });
}

function getRedirectTarget() {
  const hash = window.location.hash || '';
  if (hash.includes('?redirect=')) {
    const r = hash.split('?redirect=')[1]?.split('&')[0];
    if (r) return `#/${r}`;
  }
  return '#/dashboard';
}

