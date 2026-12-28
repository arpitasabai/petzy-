/* PETZY Admin — Profile, Security, Notifications & Activity Logs */
import {
  getCurrentUser,
  updateUserProfile,
  changeUserPassword,
  logoutUser
} from '../../services/auth.js';
import {
  fetchAdminActivityLogs,
  fetchAdminNotifications
} from '../../services/admin-shop-api.js';

let state = {
  logs: [],
  notifications: [],
  loading: true,
  profileMsg: '',
  profileErr: '',
  pwdMsg: '',
  pwdErr: ''
};

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function renderAdminShopSettings() {
  const admin = getCurrentUser() || {};
  return `
    <div id="admin-shop-settings-root" class="admin-shop-module">
      <div class="admin-split-grid">
        <form id="admin-profile-form" class="admin-panel-card">
          <div class="admin-panel-header">
            <h3>Admin Profile</h3>
          </div>
          ${state.profileMsg ? `<div class="admin-success-banner">${esc(state.profileMsg)}</div>` : ''}
          ${state.profileErr ? `<div class="admin-error-banner">${esc(state.profileErr)}</div>` : ''}
          <div class="admin-form-grid">
            <label>
              <span>Full Name</span>
              <input type="text" id="admin-profile-name" class="admin-input" required value="${esc(admin.name || '')}" />
            </label>
            <label>
              <span>Email Address</span>
              <input type="email" id="admin-profile-email" class="admin-input" required value="${esc(admin.email || '')}" />
            </label>
            <label>
              <span>Phone Number</span>
              <input type="text" id="admin-profile-phone" class="admin-input" value="${esc(admin.phone || '')}" />
            </label>
          </div>
          <div style="margin-top:14px; display:flex; gap:10px; justify-content:space-between; flex-wrap:wrap;">
            <button type="submit" class="admin-btn admin-btn-primary">Update Profile</button>
            <button type="button" id="admin-settings-logout-btn" class="admin-btn admin-btn-danger">
              <i class="fa-solid fa-right-from-bracket"></i> Secure Logout
            </button>
          </div>
        </form>

        <form id="admin-password-form" class="admin-panel-card">
          <div class="admin-panel-header">
            <h3>Change Admin Password</h3>
          </div>
          ${state.pwdMsg ? `<div class="admin-success-banner">${esc(state.pwdMsg)}</div>` : ''}
          ${state.pwdErr ? `<div class="admin-error-banner">${esc(state.pwdErr)}</div>` : ''}
          <div class="admin-form-grid">
            <label>
              <span>Current Password</span>
              <input type="password" id="admin-current-password" class="admin-input" required autocomplete="current-password" />
            </label>
            <label>
              <span>New Password</span>
              <input type="password" id="admin-new-password" class="admin-input" required minlength="6" autocomplete="new-password" />
            </label>
            <label>
              <span>Confirm New Password</span>
              <input type="password" id="admin-confirm-password" class="admin-input" required minlength="6" autocomplete="new-password" />
            </label>
          </div>
          <div style="margin-top:14px;">
            <button type="submit" class="admin-btn admin-btn-primary">Change Password</button>
          </div>
        </form>
      </div>

      <div class="admin-split-grid" style="margin-top:18px;">
        <div class="admin-panel-card">
          <div class="admin-panel-header">
            <h3>Notifications (New Orders & Low Stock)</h3>
          </div>
          <div id="admin-notifications-list">
            <div class="admin-loading-state">Loading notifications...</div>
          </div>
        </div>

        <div class="admin-panel-card">
          <div class="admin-panel-header">
            <h3>Admin Activity Logs</h3>
          </div>
          <div id="admin-activity-logs-list">
            <div class="admin-loading-state">Loading activity logs...</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderFeeds() {
  const notifHost = document.getElementById('admin-notifications-list');
  const logsHost = document.getElementById('admin-activity-logs-list');

  if (notifHost) {
    if (state.loading) {
      notifHost.innerHTML = `<div class="admin-loading-state">Loading notifications...</div>`;
    } else if (!state.notifications.length) {
      notifHost.innerHTML = `<div class="admin-empty-state">All caught up! No active alerts.</div>`;
    } else {
      notifHost.innerHTML = `
        <ul class="admin-history-list">
          ${state.notifications
            .map(
              (n) => `
            <li>
              <span class="admin-status-badge ${n.severity === 'danger' ? 'badge-danger' : n.severity === 'warning' ? 'badge-warning' : 'badge-info'}">
                ${esc(n.type || 'alert')}
              </span>
              <strong>${esc(n.title)}</strong> — ${esc(n.message)}
              <div class="admin-muted" style="font-size:12px;">${esc(formatDate(n.at))}</div>
            </li>
          `
            )
            .join('')}
        </ul>
      `;
    }
  }

  if (logsHost) {
    if (state.loading) {
      logsHost.innerHTML = `<div class="admin-loading-state">Loading activity logs...</div>`;
    } else if (!state.logs.length) {
      logsHost.innerHTML = `<div class="admin-empty-state">No admin actions recorded yet.</div>`;
    } else {
      logsHost.innerHTML = `
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Admin</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              ${state.logs
                .slice(0, 30)
                .map(
                  (l) => `
                <tr>
                  <td><small>${esc(formatDate(l.at))}</small></td>
                  <td><small>${esc(l.adminEmail || 'Admin')}</small></td>
                  <td><span class="admin-status-badge badge-info">${esc(l.action)}</span></td>
                  <td><small>${esc(l.details || '')}</small></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  }
}

async function loadFeeds() {
  state.loading = true;
  renderFeeds();
  try {
    const [notifRes, logsRes] = await Promise.all([
      fetchAdminNotifications(),
      fetchAdminActivityLogs()
    ]);
    state.notifications = Array.isArray(notifRes.notifications) ? notifRes.notifications : [];
    state.logs = Array.isArray(logsRes.logs) ? logsRes.logs : [];
  } catch (err) {
    console.warn('Failed to load admin feeds:', err);
  } finally {
    state.loading = false;
    renderFeeds();
  }
}

export function setupAdminShopSettingsEvents() {
  const root = document.getElementById('admin-shop-settings-root');
  if (!root) return;

  document.getElementById('admin-profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    state.profileMsg = '';
    state.profileErr = '';
    const name = document.getElementById('admin-profile-name')?.value?.trim();
    const email = document.getElementById('admin-profile-email')?.value?.trim();
    const phone = document.getElementById('admin-profile-phone')?.value?.trim();
    const res = await updateUserProfile({ name, email, phone });
    if (res.success) {
      state.profileMsg = 'Admin profile updated successfully.';
    } else {
      state.profileErr = res.message || 'Failed to update profile.';
    }
    const container = root.parentElement;
    if (container) {
      container.innerHTML = renderAdminShopSettings();
      setupAdminShopSettingsEvents();
    }
  });

  document.getElementById('admin-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    state.pwdMsg = '';
    state.pwdErr = '';
    const currentPassword = document.getElementById('admin-current-password')?.value || '';
    const newPassword = document.getElementById('admin-new-password')?.value || '';
    const confirmPassword = document.getElementById('admin-confirm-password')?.value || '';
    if (newPassword !== confirmPassword) {
      state.pwdErr = 'New passwords do not match.';
    } else {
      const res = await changeUserPassword(currentPassword, newPassword);
      if (res.success) {
        state.pwdMsg = 'Admin password changed successfully.';
      } else {
        state.pwdErr = res.message || 'Failed to change password.';
      }
    }
    const container = root.parentElement;
    if (container) {
      container.innerHTML = renderAdminShopSettings();
      setupAdminShopSettingsEvents();
    }
  });

  document.getElementById('admin-settings-logout-btn')?.addEventListener('click', () => {
    logoutUser();
    window.location.hash = '#/admin/login';
  });

  loadFeeds();
}

