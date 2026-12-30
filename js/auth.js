/**
 * AuctionHub - Demo Authentication & Session Management
 * Frontend-only demonstration auth stored in LocalStorage.
 * Not intended for production credentials.
 */

import { generateId, loadSession, saveSession } from './storage.js';
import { icon } from './icons.js';

export function getCurrentUser(state) {
  const session = loadSession();
  if (!session || !session.userId) return null;
  return state.users.find((u) => u.id === session.userId) || null;
}

export function isAdmin(user) {
  return Boolean(user && user.role === 'admin');
}

export function getInitials(name = 'U') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();
}

export function loginUser(state, email, password) {
  const normalized = String(email || '').trim().toLowerCase();
  const user = state.users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) {
    return { ok: false, error: 'No demo account found for that email address.' };
  }
  if (user.password !== String(password || '')) {
    return { ok: false, error: 'Incorrect password. Use the demo credentials shown on this page.' };
  }
  saveSession({ userId: user.id, loggedInAt: new Date().toISOString() });
  return { ok: true, user };
}

export function registerUser(state, saveStateFn, { name, email, password, confirmPassword }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (cleanPassword.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters long.' };
  }
  if (cleanPassword !== String(confirmPassword || '')) {
    return { ok: false, error: 'Password and confirm password do not match.' };
  }
  if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }

  const newUser = {
    id: generateId('usr'),
    name: cleanName,
    email: cleanEmail,
    password: cleanPassword,
    // Public registration always assigns the Collector role; admin creation is disallowed
    role: 'user',
    title: 'Collector',
    joinedAt: new Date().toISOString(),
  };

  state.users.push(newUser);
  if (!state.watchlists[newUser.id]) {
    state.watchlists[newUser.id] = [];
  }
  state.activities.unshift({
    id: generateId('ACT'),
    type: 'user',
    text: `${newUser.name} registered a new Collector account`,
    timestamp: new Date().toISOString(),
  });
  saveStateFn(state, true, 'auth');
  saveSession({ userId: newUser.id, loggedInAt: new Date().toISOString() });

  return { ok: true, user: newUser };
}

export function logoutUser() {
  saveSession(null);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ROLE_META = {
  collector: {
    label: 'Collector',
    description: 'Browse auctions, place bids and manage watchlists.',
    iconName: 'user',
  },
  admin: {
    label: 'Administrator',
    description: 'Manage auctions, users, categories and reports.',
    iconName: 'shield-check',
  },
};

let selectedLoginRole = 'collector';
let authRoleListenersBound = false;

function syncLoginRoleDOM() {
  const meta = ROLE_META[selectedLoginRole] || ROLE_META.collector;
  document.querySelectorAll('[data-auth-role-btn]').forEach((btn) => {
    const isSelected = btn.dataset.authRoleBtn === selectedLoginRole;
    btn.classList.toggle('active', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
  });
  const roleLabelEl = document.getElementById('selected-login-role-label');
  if (roleLabelEl) roleLabelEl.textContent = meta.label;
  const roleDescEl = document.getElementById('selected-login-role-desc');
  if (roleDescEl) roleDescEl.textContent = meta.description;
  const roleIconEl = document.getElementById('selected-login-role-icon');
  if (roleIconEl) roleIconEl.innerHTML = icon(meta.iconName, { size: 15 });
  const roleSummaryEl = document.getElementById('selected-login-role-summary');
  if (roleSummaryEl) roleSummaryEl.setAttribute('data-role', selectedLoginRole);
}

function ensureAuthRoleListeners() {
  if (authRoleListenersBound) return;
  authRoleListenersBound = true;

  document.addEventListener('click', (e) => {
    const roleBtn = e.target.closest('[data-auth-role-btn]');
    if (roleBtn) {
      const next = roleBtn.dataset.authRoleBtn;
      if (next === 'admin' || next === 'collector') {
        selectedLoginRole = next;
        syncLoginRoleDOM();
      }
      return;
    }

    const quickBtn = e.target.closest('[data-action="quick-login"]');
    if (quickBtn) {
      const email = String(quickBtn.dataset.email || '').toLowerCase();
      selectedLoginRole = email === 'admin@auctionhub.demo' ? 'admin' : 'collector';
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'login-email') {
      const val = String(e.target.value || '').trim().toLowerCase();
      if (val === 'admin@auctionhub.demo' && selectedLoginRole !== 'admin') {
        selectedLoginRole = 'admin';
        syncLoginRoleDOM();
      } else if (
        (val === 'maya@auctionhub.demo' ||
          val === 'arjun@auctionhub.demo' ||
          val === 'clara@auctionhub.demo' ||
          val === 'david@auctionhub.demo') &&
        selectedLoginRole !== 'collector'
      ) {
        selectedLoginRole = 'collector';
        syncLoginRoleDOM();
      }
    }
  });
}

export function renderAuthView(ctx) {
  ensureAuthRoleListeners();
  const { authTab = 'login', currentUser } = ctx;

  if (currentUser) {
    const roleKey = currentUser.role === 'admin' ? 'admin' : 'collector';
    const roleInfo = ROLE_META[roleKey];
    return `
      <div class="page-header">
        <div class="page-header-text">
          <h2>Account Session</h2>
          <p class="page-subtitle">You are signed in with a frontend-only demonstration profile.</p>
        </div>
      </div>
      <div class="card card-pad" style="max-width: 560px;">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;">
          <div class="avatar avatar-lg">${escapeHtml(getInitials(currentUser.name))}</div>
          <div>
            <h3>${escapeHtml(currentUser.name)}</h3>
            <p class="text-muted">${escapeHtml(currentUser.email)}</p>
            <div class="meta-line" style="margin-top:4px;">
              <span class="font-semibold text-purple">${escapeHtml(roleInfo.label)}</span>
              <span class="meta-sep">·</span>
              <span>${escapeHtml(roleInfo.description)}</span>
            </div>
          </div>
        </div>
        <div class="demo-notice mb-20">
          ${icon('info', { size: 16 })}
          <span>Sessions persist locally in your browser via LocalStorage. No passwords are sent to any server.</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-primary" data-action="navigate" data-page="user-dashboard">
            ${icon('user-circle', { size: 16 })} Go to My Dashboard
          </button>
          <button class="btn btn-secondary" data-action="logout">
            ${icon('log-out', { size: 16 })} Sign Out
          </button>
        </div>
      </div>
    `;
  }

  const activeRoleMeta = ROLE_META[selectedLoginRole] || ROLE_META.collector;

  return `
    <div class="auth-layout">
      <div class="auth-brand-panel">
        <div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="brand-logo" style="background:rgba(255,255,255,0.2);">${icon('gavel', { size: 18 })}</span>
            <span style="font-family:var(--font-display);font-size:18px;font-weight:800;">AuctionHub</span>
          </div>
          <h2>Bid Smart. Win Big.</h2>
          <p>Sign in to place live simulated bids, configure maximum auto-bid limits, manage your watchlist, create auctions, and track settlements across all six curated categories.</p>
        </div>

        <div class="demo-accounts">
          <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.9);">Quick Demo Accounts</div>
          <div class="demo-account-row">
            <div class="demo-account-info">
              <strong>Demo Administrator — Elena Rostova</strong>
              <span>admin@auctionhub.demo · admin123</span>
              <span class="demo-account-desc">Manage auctions, users, categories and reports.</span>
            </div>
            <button type="button" class="demo-quick-btn" data-action="quick-login" data-email="admin@auctionhub.demo" data-pass="admin123">Use Admin</button>
          </div>
          <div class="demo-account-row">
            <div class="demo-account-info">
              <strong>Demo Collector — Maya Patel</strong>
              <span>maya@auctionhub.demo · demo123</span>
              <span class="demo-account-desc">Browse auctions, place bids and manage watchlists.</span>
            </div>
            <button type="button" class="demo-quick-btn" data-action="quick-login" data-email="maya@auctionhub.demo" data-pass="demo123">Use Collector</button>
          </div>
        </div>
      </div>

      <div class="card auth-form-panel">
        <div class="segmented-tabs" role="tablist">
          <button type="button" class="seg-btn ${authTab === 'login' ? 'active' : ''}" data-action="set-auth-tab" data-tab="login">Sign In</button>
          <button type="button" class="seg-btn ${authTab === 'register' ? 'active' : ''}" data-action="set-auth-tab" data-tab="register">Create Account</button>
        </div>

        ${
          authTab === 'login'
            ? `
              <form id="login-form" novalidate>
                <div class="auth-role-section">
                  <div class="auth-role-header">
                    <span class="form-label">Account Role</span>
                    <span class="auth-role-current">Selected: <strong id="selected-login-role-label">${escapeHtml(activeRoleMeta.label)}</strong></span>
                  </div>
                  <div class="segmented-tabs auth-role-tabs" role="group" aria-label="Select account role">
                    <button type="button" class="seg-btn ${selectedLoginRole === 'collector' ? 'active' : ''}" data-auth-role-btn="collector" aria-pressed="${selectedLoginRole === 'collector'}">
                      ${icon('user', { size: 14 })} Collector
                    </button>
                    <button type="button" class="seg-btn ${selectedLoginRole === 'admin' ? 'active' : ''}" data-auth-role-btn="admin" aria-pressed="${selectedLoginRole === 'admin'}">
                      ${icon('shield-check', { size: 14 })} Administrator
                    </button>
                  </div>
                  <div id="selected-login-role-summary" class="auth-role-note" data-role="${escapeHtml(selectedLoginRole)}">
                    <span id="selected-login-role-icon" class="auth-role-note-icon">${icon(activeRoleMeta.iconName, { size: 15 })}</span>
                    <span id="selected-login-role-desc">${escapeHtml(activeRoleMeta.description)}</span>
                  </div>
                </div>

                <div class="form-group mb-20">
                  <label class="form-label" for="login-email">Email Address <span class="req">*</span></label>
                  <input id="login-email" name="email" type="email" class="form-control" placeholder="name@auctionhub.demo" required autocomplete="email" />
                </div>
                <div class="form-group mb-20">
                  <label class="form-label" for="login-password">Password <span class="req">*</span></label>
                  <input id="login-password" name="password" type="password" class="form-control" placeholder="Enter your password" required autocomplete="current-password" />
                </div>
                <div id="auth-error-msg" class="form-error mb-20" style="display:none;"></div>
                <button type="submit" class="btn btn-primary btn-lg btn-block">
                  ${icon('log-in', { size: 17 })} Sign In to AuctionHub
                </button>

                <div class="auth-role-legend">
                  <p><strong>Administrator:</strong> Manage auctions, users, categories and reports.</p>
                  <p><strong>Collector:</strong> Browse auctions, place bids and manage watchlists.</p>
                </div>
              </form>
            `
            : `
              <form id="register-form" novalidate>
                <div class="auth-collector-only-box mb-20">
                  <div class="auth-collector-only-title">
                    ${icon('user', { size: 15 })}
                    <span>Collector Accounts Only</span>
                  </div>
                  <p>Every newly registered account is automatically assigned the <strong>Collector</strong> role to browse auctions, place bids and manage watchlists. Administrator accounts cannot be created through public registration.</p>
                </div>

                <div class="form-group mb-20">
                  <label class="form-label" for="reg-name">Full Name <span class="req">*</span></label>
                  <input id="reg-name" name="name" type="text" class="form-control" placeholder="Alex Mercer" required />
                </div>
                <div class="form-group mb-20">
                  <label class="form-label" for="reg-email">Email Address <span class="req">*</span></label>
                  <input id="reg-email" name="email" type="email" class="form-control" placeholder="alex@example.com" required />
                </div>
                <div class="form-grid mb-20">
                  <div class="form-group">
                    <label class="form-label" for="reg-password">Password <span class="req">*</span></label>
                    <input id="reg-password" name="password" type="password" class="form-control" placeholder="Min. 6 characters" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-confirm">Confirm Password <span class="req">*</span></label>
                    <input id="reg-confirm" name="confirmPassword" type="password" class="form-control" placeholder="Repeat password" required />
                  </div>
                </div>
                <div id="auth-error-msg" class="form-error mb-20" style="display:none;"></div>
                <button type="submit" class="btn btn-primary btn-lg btn-block">
                  ${icon('user', { size: 17 })} Register Collector Account
                </button>

                <div class="auth-role-legend">
                  <p><strong>Collector:</strong> Browse auctions, place bids and manage watchlists.</p>
                  <p><strong>Administrator:</strong> Manage auctions, users, categories and reports.</p>
                </div>
              </form>
            `
        }

        <div class="demo-notice">
          ${icon('shield-check', { size: 16 })}
          <span>This is a frontend-only internship demonstration. Accounts are stored strictly in browser LocalStorage and provide no production security.</span>
        </div>
      </div>
    </div>
  `;
}
