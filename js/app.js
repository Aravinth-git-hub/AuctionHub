/**
 * AuctionHub — Main Application Orchestrator (Pure Vanilla JavaScript)
 * Wires all 10 modules, routing, live countdowns, simulated real-time updates,
 * theme toggle, notifications, modals, toasts, and LocalStorage persistence.
 */

import { createSeedState } from './data.js';
import { loadState, loadTheme, resetState, saveState, saveTheme } from './storage.js';
import { icon } from './icons.js';
import {
  escapeHtml,
  getCurrentUser,
  getInitials,
  isAdmin,
  loginUser,
  logoutUser,
  registerUser,
  renderAuthView,
} from './auth.js';
import {
  deleteAutoBidRule,
  declareWinner,
  formatCurrency,
  formatDateTime,
  formatRelativeTime,
  formatCountdownParts,
  getAuctionBids,
  getAuctionCountdownText,
  getAuctionStatus,
  placeBid,
  renderBidManagementView,
  renderSettlementView,
  renderStatusText,
  setAutoBidRule,
  toggleAutoBidRule,
  triggerSimulatedBidEvent,
  updateSettlementStatus,
} from './bidding.js';
import {
  addCategory,
  deleteCategory,
  renderCategoriesView,
  renderCategoryFormModal,
  renderDeleteCategoryModal,
  updateCategory,
} from './categories.js';
import {
  cancelAuction,
  computeDurationLabel,
  createAuction,
  createDefaultAuctionDraft,
  isInWatchlist,
  renderAuctionDetailView,
  renderAuctionGridCard,
  renderAuctionListingView,
  renderCreateAuctionView,
  toggleWatchlist,
} from './auctions.js';
import {
  buildReportData,
  destroyReportCharts,
  exportReportCSV,
  exportReportPDF,
  mountDashboardCharts,
  mountReportCharts,
  renderReportsView,
} from './reports.js';
import { renderLandingPage } from './landing.js';

const PAGE_TITLES = {
  landing: 'Welcome',
  dashboard: 'Dashboard',
  'create-auction': 'Create Auction',
  auctions: 'Auction Listing',
  'auction-detail': 'Auction Detail',
  bids: 'Bid Management',
  settlement: 'Winning & Settlement',
  categories: 'Category Management',
  'user-dashboard': 'User Dashboard',
  reports: 'Reports',
  auth: 'Login / Register',
};

let state = loadState(createSeedState);

const ui = {
  page: 'landing',
  selectedAuctionId: state.auctions[0]?.id || null,
  detailImageIdx: 0,
  sidebarOpen: false,
  openPopover: null, // 'notif' | 'profile' | null
  theme: loadTheme(),
  simRunning: false,
  simTimer: null,
  countdownTimer: null,

  // Listing filters
  filters: {
    search: '',
    categoryId: 'all',
    status: 'all',
    minPrice: '',
    maxPrice: '',
    sort: 'ending-soon',
  },
  viewMode: 'grid',

  // Module tabs & search
  bidTab: 'all',
  bidSearch: '',
  categorySearch: '',
  userTab: 'overview',
  reportTab: 'performance',
  reportFrom: '',
  reportTo: '',
  authTab: 'login',

  // Create auction wizard
  wizardStep: 1,
  wizardError: '',
  auctionDraft: createDefaultAuctionDraft(state.categories),
};

function applyTheme(theme) {
  ui.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', ui.theme);
  saveTheme(ui.theme);
}

function showToast(title, message = '', type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icoName =
    type === 'success' ? 'check-circle-2' : type === 'error' ? 'x-circle' : type === 'warning' ? 'alert-triangle' : 'info';
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `
    <span class="toast-icon">${icon(icoName, { size: 17 })}</span>
    <div class="toast-content">
      <div class="toast-title">${escapeHtml(title)}</div>
      ${message ? `<div class="toast-msg">${escapeHtml(message)}</div>` : ''}
    </div>
    <button type="button" class="toast-close" aria-label="Dismiss">${icon('x', { size: 14 })}</button>
  `;
  const closeBtn = el.querySelector('.toast-close');
  closeBtn.addEventListener('click', () => el.remove());
  container.appendChild(el);
  setTimeout(() => {
    if (el.parentNode) el.remove();
  }, 4200);
}

function openModal(html) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = html;
  root.classList.add('open');
  root.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.classList.remove('open');
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '';
}

function openConfirmModal({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
  openModal(`
    <div class="modal-backdrop" data-action="close-modal"></div>
    <div class="modal-dialog" role="dialog" aria-modal="true" style="max-width:440px;">
      <div class="modal-header">
        <h3>${escapeHtml(title)}</h3>
        <button class="icon-btn" style="width:32px;height:32px;" data-action="close-modal">${icon('x', { size: 16 })}</button>
      </div>
      <div class="modal-body">
        <p style="color:var(--text-secondary);line-height:1.6;">${escapeHtml(message)}</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modal-confirm-btn">${escapeHtml(confirmLabel)}</button>
      </div>
    </div>
  `);
  const confirmBtn = document.getElementById('modal-confirm-btn');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      closeModal();
      onConfirm();
    });
  }
}

/* ==========================================================================
   Dashboard View
   ========================================================================== */

function renderDashboardView() {
  const totalAuctions = state.auctions.length;
  const activeAuctions = state.auctions.filter((a) => getAuctionStatus(a) === 'Active').length;
  const upcomingAuctions = state.auctions.filter((a) => getAuctionStatus(a) === 'Upcoming').length;
  const closedAuctions = state.auctions.filter((a) => getAuctionStatus(a) === 'Closed').length;
  const totalBids = state.bids.length;
  const totalRevenue = state.settlements.reduce((sum, s) => sum + Number(s.winningBid || 0), 0);
  const totalUsers = state.users.length;
  const userMap = new Map(state.users.map((u) => [u.id, u]));
  const auctionMap = new Map(state.auctions.map((a) => [a.id, a]));

  const recentAuctionActivities = state.activities.filter((x) => x.type !== 'bid').slice(0, 5);
  const recentBids = [...state.bids].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 6);

  const topAuctions = [...state.auctions]
    .sort((a, b) => (Number(b.currentHighestBid) || 0) - (Number(a.currentHighestBid) || 0))
    .slice(0, 5);

  return `
    <div class="page-header">
      <div class="page-header-text">
        <h2>Platform Overview</h2>
        <p class="page-subtitle">Live metrics calculated from ${totalAuctions} auctions, ${totalBids} bids, and ${totalUsers} registered demo users.</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" data-action="simulate-bid-once">
          ${icon('zap', { size: 15 })} Simulate Bid Event
        </button>
        <button class="btn btn-primary" data-action="navigate" data-page="create-auction">
          ${icon('plus-circle', { size: 16 })} Create Auction
        </button>
      </div>
    </div>

    ${
      ui.simRunning
        ? `<div class="sim-banner">
             <span style="display:inline-flex;align-items:center;gap:8px;">
               ${icon('radio', { size: 15 })}
               <strong>Simulated Demo Activity Active:</strong> Generating periodic local bid events (not real multi-user sync).
             </span>
             <button class="btn btn-secondary btn-sm" data-action="toggle-sim">Pause Simulation</button>
           </div>`
        : ''
    }

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Auctions</span><span class="kpi-icon">${icon('gavel', { size: 17 })}</span></div>
        <div class="kpi-value">${totalAuctions}</div>
        <div class="kpi-meta">${activeAuctions} active · ${upcomingAuctions} upcoming · ${closedAuctions} closed</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Active Auctions</span><span class="kpi-icon success">${icon('activity', { size: 17 })}</span></div>
        <div class="kpi-value">${activeAuctions}</div>
        <div class="kpi-meta">Currently accepting live bids</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Bids Placed</span><span class="kpi-icon">${icon('trending-up', { size: 17 })}</span></div>
        <div class="kpi-value">${totalBids}</div>
        <div class="kpi-meta">Updated instantly in LocalStorage</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Settled Revenue</span><span class="kpi-icon success">${icon('dollar-sign', { size: 17 })}</span></div>
        <div class="kpi-value">${formatCurrency(totalRevenue)}</div>
        <div class="kpi-meta">${state.settlements.length} settled lots · ${totalUsers} users</div>
      </div>
    </div>

    <div class="kpi-grid kpi-grid-compact">
      <div class="kpi-card" style="padding:16px 20px;">
        <div class="kpi-top"><span class="kpi-label">Upcoming Auctions</span><span class="kpi-icon warning">${icon('calendar', { size: 16 })}</span></div>
        <div class="kpi-value" style="font-size:22px;">${upcomingAuctions}</div>
      </div>
      <div class="kpi-card" style="padding:16px 20px;">
        <div class="kpi-top"><span class="kpi-label">Closed Auctions</span><span class="kpi-icon">${icon('clock', { size: 16 })}</span></div>
        <div class="kpi-value" style="font-size:22px;">${closedAuctions}</div>
      </div>
      <div class="kpi-card" style="padding:16px 20px;">
        <div class="kpi-top"><span class="kpi-label">Registered Demo Users</span><span class="kpi-icon">${icon('users', { size: 16 })}</span></div>
        <div class="kpi-value" style="font-size:22px;">${totalUsers}</div>
      </div>
    </div>

    <div class="dashboard-grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Revenue & Volume Analytics</h3>
            <p class="card-subtitle">Monthly auction value calculated from current highest and starting bids</p>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="navigate" data-page="reports">Full Reports ${icon('chevron-right', { size: 14 })}</button>
        </div>
        <div class="chart-box"><canvas id="dash-chart-revenue"></canvas></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Auction Status Overview</h3>
            <p class="card-subtitle">Live status breakdown across all lots</p>
          </div>
        </div>
        <div class="chart-box"><canvas id="dash-chart-status"></canvas></div>
      </div>
    </div>

    <div class="dashboard-grid-equal">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Monthly Auction Statistics</h3>
            <p class="card-subtitle">Auctions listed vs. bids placed per month</p>
          </div>
        </div>
        <div class="chart-box chart-box-sm"><canvas id="dash-chart-monthly"></canvas></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Category-wise Auction Statistics</h3>
            <p class="card-subtitle">Total lots assigned across all categories</p>
          </div>
        </div>
        <div class="chart-box chart-box-sm"><canvas id="dash-chart-category"></canvas></div>
      </div>
    </div>

    <div class="card mb-20">
      <div class="card-header">
        <div>
          <h3 class="card-title">Top Performing Auctions</h3>
          <p class="card-subtitle">Highest current bid value across the catalog</p>
        </div>
        <button class="btn btn-ghost btn-sm" data-action="navigate" data-page="auctions">View All Lots ${icon('chevron-right', { size: 14 })}</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Lot</th>
              <th>Status</th>
              <th class="num">Starting</th>
              <th class="num">Highest Bid</th>
              <th class="num">Bids</th>
              <th class="num">Remaining</th>
            </tr>
          </thead>
          <tbody>
            ${topAuctions
              .map((a) => {
                const status = getAuctionStatus(a);
                const bidsCount = getAuctionBids(state, a.id).length;
                const cd = getAuctionCountdownText(a);
                return `
                  <tr>
                    <td>
                      <div class="table-thumb-cell">
                        <img class="table-thumb" src="${escapeHtml(a.images[0])}" alt="${escapeHtml(a.title)}" referrerPolicy="no-referrer" />
                        <div>
                          <button class="table-link" data-action="view-auction" data-id="${escapeHtml(a.id)}">${escapeHtml(a.title)}</button>
                          <div class="text-muted mono" style="font-size:11.5px;">${escapeHtml(a.id)}</div>
                        </div>
                      </div>
                    </td>
                    <td>${renderStatusText(status)}</td>
                    <td class="num mono">${formatCurrency(a.startingPrice)}</td>
                    <td class="num mono font-semibold">${a.currentHighestBid > 0 ? formatCurrency(a.currentHighestBid) : '—'}</td>
                    <td class="num mono">${bidsCount}</td>
                    <td class="num countdown-val ${cd.urgent ? 'countdown-urgent' : ''}" data-countdown-id="${escapeHtml(a.id)}">${escapeHtml(cd.text)}</td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="dashboard-grid-equal">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Recent Auction Activities</h3>
            <p class="card-subtitle">Listings, settlements, and category changes</p>
          </div>
        </div>
        <div class="activity-list">
          ${
            recentAuctionActivities.length === 0
              ? `<div class="empty-state" style="padding:28px;"><p>No recent auction activities yet.</p></div>`
              : recentAuctionActivities
                  .map(
                    (act) => `
                      <div class="activity-item">
                        <span class="activity-icon">${icon(act.type === 'settlement' ? 'trophy' : act.type === 'category' ? 'folder-kanban' : 'gavel', { size: 15 })}</span>
                        <div>
                          <div class="activity-text">${escapeHtml(act.text)}</div>
                          <div class="activity-time">${formatRelativeTime(act.timestamp)}</div>
                        </div>
                      </div>
                    `
                  )
                  .join('')
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Recent Bidding Activities</h3>
            <p class="card-subtitle">Latest incoming manual and auto-bids</p>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="navigate" data-page="bids">All Bids ${icon('chevron-right', { size: 14 })}</button>
        </div>
        <div class="activity-list">
          ${recentBids
            .map((b) => {
              const u = userMap.get(b.userId);
              const a = auctionMap.get(b.auctionId);
              return `
                <div class="activity-item" style="justify-content:space-between;align-items:center;">
                  <div style="display:flex;align-items:flex-start;gap:11px;min-width:0;">
                    <span class="activity-icon">${icon('trending-up', { size: 15 })}</span>
                    <div style="min-width:0;">
                      <div class="activity-text">
                        <strong>${escapeHtml(u ? u.name : 'Bidder')}</strong> on
                        <button class="table-link" style="font-weight:500;" data-action="view-auction" data-id="${escapeHtml(b.auctionId)}">${escapeHtml(a ? a.title : b.auctionId)}</button>
                      </div>
                      <div class="activity-time">${formatRelativeTime(b.timestamp)} · ${b.isAutoBid ? 'Auto-Bid' : 'Manual'}</div>
                    </div>
                  </div>
                  <div style="text-align:right;flex-shrink:0;">
                    <div class="mono font-semibold">${formatCurrency(b.amount)}</div>
                    <div style="font-size:11.5px;">${renderStatusText(b.status)}</div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;
}

/* ==========================================================================
   User Dashboard View
   ========================================================================== */

function renderUserDashboardView() {
  const user = getCurrentUser(state);
  if (!user) {
    return `
      <div class="page-header">
        <div class="page-header-text">
          <h2>User Dashboard</h2>
          <p class="page-subtitle">Your personal hub for active bids, won items, watchlist, and selling history.</p>
        </div>
      </div>
      <div class="card empty-state">
        <span class="empty-icon">${icon('user-circle', { size: 24 })}</span>
        <h3>Sign in to open your personal dashboard</h3>
        <p>Log in with a demo account (like maya@auctionhub.demo) or create a new profile to track your activity.</p>
        <button class="btn btn-primary" data-action="navigate" data-page="auth">Sign In / Register</button>
      </div>
    `;
  }

  const catMap = new Map(state.categories.map((c) => [c.id, c]));
  const auctionMap = new Map(state.auctions.map((a) => [a.id, a]));
  const myBids = state.bids.filter((b) => b.userId === user.id).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const myActiveBids = myBids.filter((b) => {
    const a = auctionMap.get(b.auctionId);
    return a && getAuctionStatus(a) === 'Active';
  });
  const myWinningBids = myBids.filter((b) => b.status === 'Winning');
  const myLostBids = myBids.filter((b) => b.status === 'Lost' || b.status === 'Outbid');
  const myWonSettlements = state.settlements.filter((s) => s.winnerId === user.id);
  const myWatchIds = state.watchlists[user.id] || [];
  const myWatchAuctions = myWatchIds.map((id) => auctionMap.get(id)).filter(Boolean);
  const myListings = state.auctions.filter((a) => a.sellerId === user.id);
  const mySoldListings = myListings.filter((a) => getAuctionStatus(a) === 'Sold');

  const tabs = [
    { id: 'overview', label: 'My Overview' },
    { id: 'active', label: `My Active Bids (${myActiveBids.length})` },
    { id: 'winning', label: `My Winning Bids (${myWinningBids.length})` },
    { id: 'lost', label: `My Lost / Outbid (${myLostBids.length})` },
    { id: 'won', label: `My Won Items (${myWonSettlements.length})` },
    { id: 'watchlist', label: `My Watchlist (${myWatchAuctions.length})` },
    { id: 'selling', label: `My Selling History (${mySoldListings.length})` },
    { id: 'listings', label: `My Auction Listings (${myListings.length})` },
  ];

  let bodyHtml = '';

  if (ui.userTab === 'overview') {
    bodyHtml = `
      <div class="dashboard-grid-equal">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Recent Personal Bids</h3>
            <button class="btn btn-ghost btn-sm" data-action="set-user-tab" data-tab="active">View All</button>
          </div>
          ${renderUserBidsTable(myBids.slice(0, 6), auctionMap)}
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Saved Watchlist Preview</h3>
            <button class="btn btn-ghost btn-sm" data-action="set-user-tab" data-tab="watchlist">Manage</button>
          </div>
          ${
            myWatchAuctions.length === 0
              ? `<div class="empty-state" style="padding:36px 20px;"><p>No saved lots yet.</p><button class="btn btn-secondary btn-sm" data-action="navigate" data-page="auctions">Browse Lots</button></div>`
              : `<div class="activity-list">
                   ${myWatchAuctions
                     .slice(0, 5)
                     .map((a) => `
                       <div class="activity-item" style="justify-content:space-between;align-items:center;">
                         <div class="table-thumb-cell" style="min-width:0;">
                           <img class="table-thumb" src="${escapeHtml(a.images[0])}" alt="${escapeHtml(a.title)}" referrerPolicy="no-referrer" />
                           <div>
                             <button class="table-link" data-action="view-auction" data-id="${escapeHtml(a.id)}">${escapeHtml(a.title)}</button>
                             <div class="text-muted mono" style="font-size:12px;">${formatCurrency(a.currentHighestBid || a.startingPrice)}</div>
                           </div>
                         </div>
                         <button class="btn btn-ghost btn-sm" data-action="toggle-watchlist" data-id="${escapeHtml(a.id)}" title="Remove from Watchlist">${icon('x', { size: 15 })}</button>
                       </div>
                     `)
                     .join('')}
                 </div>`
          }
        </div>
      </div>
    `;
  } else if (ui.userTab === 'active') {
    bodyHtml = `<div class="card">${renderUserBidsTable(myActiveBids, auctionMap)}</div>`;
  } else if (ui.userTab === 'winning') {
    bodyHtml = `<div class="card">${renderUserBidsTable(myWinningBids, auctionMap)}</div>`;
  } else if (ui.userTab === 'lost') {
    bodyHtml = `<div class="card">${renderUserBidsTable(myLostBids, auctionMap)}</div>`;
  } else if (ui.userTab === 'won') {
    bodyHtml = `
      <div class="card">
        ${
          myWonSettlements.length === 0
            ? `<div class="empty-state"><span class="empty-icon">${icon('trophy', { size: 22 })}</span><h3>No won items yet</h3><p>Keep bidding on active lots — declared wins will appear here with fulfillment status.</p></div>`
            : `<div class="table-wrap">
                 <table class="data-table">
                   <thead><tr><th>Settlement</th><th>Item</th><th class="num">Winning Bid</th><th>Payment</th><th>Delivery</th></tr></thead>
                   <tbody>
                     ${myWonSettlements
                       .map((s) => {
                         const auc = auctionMap.get(s.auctionId);
                         return `
                           <tr>
                             <td class="mono">${escapeHtml(s.id)}</td>
                             <td><button class="table-link" data-action="view-auction" data-id="${escapeHtml(s.auctionId)}">${escapeHtml(auc ? auc.title : s.auctionId)}</button></td>
                             <td class="num mono font-semibold">${formatCurrency(s.winningBid)}</td>
                             <td>${renderStatusText(s.paymentStatus)}</td>
                             <td>${renderStatusText(s.deliveryStatus)}</td>
                           </tr>
                         `;
                       })
                       .join('')}
                   </tbody>
                 </table>
               </div>`
        }
      </div>
    `;
  } else if (ui.userTab === 'watchlist') {
    bodyHtml =
      myWatchAuctions.length === 0
        ? `<div class="card empty-state"><span class="empty-icon">${icon('heart', { size: 22 })}</span><h3>Your watchlist is empty</h3><p>Save auctions from the listing or detail page to track their countdowns here.</p><button class="btn btn-primary" data-action="navigate" data-page="auctions">Explore Auctions</button></div>`
        : `<div class="auction-grid">${myWatchAuctions.map((a) => renderAuctionGridCard(a, state, user, catMap)).join('')}</div>`;
  } else if (ui.userTab === 'selling') {
    bodyHtml = `<div class="card">${renderUserListingsTable(mySoldListings, catMap, 'No sold items yet.')}</div>`;
  } else {
    bodyHtml = `<div class="card">${renderUserListingsTable(myListings, catMap, 'You have not created any auction listings yet.')}</div>`;
  }

  return `
    <div class="page-header">
      <div class="page-header-text">
        <div class="meta-line"><span>${escapeHtml(user.role === 'admin' ? 'Demo Administrator' : user.title || 'Collector')}</span><span class="meta-sep">·</span><span>${escapeHtml(user.email)}</span></div>
        <h2 style="margin-top:4px;">Welcome back, ${escapeHtml(user.name)}</h2>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" data-action="navigate" data-page="create-auction">${icon('plus-circle', { size: 16 })} Create Auction</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Active Bids</span><span class="kpi-icon">${icon('gavel', { size: 17 })}</span></div>
        <div class="kpi-value">${myActiveBids.length}</div>
        <div class="kpi-meta">${myWinningBids.length} currently winning</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Won Items</span><span class="kpi-icon success">${icon('trophy', { size: 17 })}</span></div>
        <div class="kpi-value">${myWonSettlements.length}</div>
        <div class="kpi-meta">${formatCurrency(myWonSettlements.reduce((s, r) => s + r.winningBid, 0))} total awards</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Watchlist</span><span class="kpi-icon danger">${icon('heart', { size: 17 })}</span></div>
        <div class="kpi-value">${myWatchAuctions.length}</div>
        <div class="kpi-meta">Saved auctions tracked</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">My Listings</span><span class="kpi-icon warning">${icon('package', { size: 17 })}</span></div>
        <div class="kpi-value">${myListings.length}</div>
        <div class="kpi-meta">${mySoldListings.length} completed sales</div>
      </div>
    </div>

    <div class="underline-tabs">
      ${tabs
        .map((t) => `<button class="tab-btn ${ui.userTab === t.id ? 'active' : ''}" data-action="set-user-tab" data-tab="${t.id}">${escapeHtml(t.label)}</button>`)
        .join('')}
    </div>

    ${bodyHtml}
  `;
}

function renderUserBidsTable(bids, auctionMap) {
  if (!bids.length) {
    return `<div class="empty-state" style="padding:36px 20px;"><p>No bids in this section yet.</p><button class="btn btn-secondary btn-sm" data-action="navigate" data-page="auctions">Browse Active Lots</button></div>`;
  }
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Auction</th><th class="num">Bid Amount</th><th>Time</th><th>Status</th></tr></thead>
        <tbody>
          ${bids
            .map((b) => {
              const auc = auctionMap.get(b.auctionId);
              return `
                <tr>
                  <td>
                    <button class="table-link" data-action="view-auction" data-id="${escapeHtml(b.auctionId)}">${escapeHtml(auc ? auc.title : b.auctionId)}</button>
                    <div class="text-muted mono" style="font-size:11.5px;">${escapeHtml(b.auctionId)}</div>
                  </td>
                  <td class="num mono font-semibold">${formatCurrency(b.amount)}</td>
                  <td class="text-muted tabular">${formatDateTime(b.timestamp)}</td>
                  <td>${renderStatusText(b.status)}</td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderUserListingsTable(listings, catMap, emptyMessage) {
  if (!listings.length) {
    return `<div class="empty-state" style="padding:40px 20px;"><p>${escapeHtml(emptyMessage)}</p><button class="btn btn-primary btn-sm" data-action="navigate" data-page="create-auction">Create Your First Auction</button></div>`;
  }
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Auction</th><th>Category</th><th class="num">Start</th><th class="num">Highest</th><th class="num">Bids</th><th>Status</th></tr></thead>
        <tbody>
          ${listings
            .map((a) => `
              <tr>
                <td>
                  <div class="table-thumb-cell">
                    <img class="table-thumb" src="${escapeHtml(a.images[0])}" alt="${escapeHtml(a.title)}" referrerPolicy="no-referrer" />
                    <button class="table-link" data-action="view-auction" data-id="${escapeHtml(a.id)}">${escapeHtml(a.title)}</button>
                  </div>
                </td>
                <td class="text-muted">${escapeHtml(catMap.get(a.categoryId)?.name || '—')}</td>
                <td class="num mono">${formatCurrency(a.startingPrice)}</td>
                <td class="num mono font-semibold">${a.currentHighestBid > 0 ? formatCurrency(a.currentHighestBid) : '—'}</td>
                <td class="num mono">${getAuctionBids(state, a.id).length}</td>
                <td>${renderStatusText(getAuctionStatus(a))}</td>
              </tr>
            `)
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

/* ==========================================================================
   Main App Shell Renderer
   ========================================================================== */

function render() {
  const app = document.getElementById('app');
  if (!app) return;

  destroyReportCharts();

  const currentUser = getCurrentUser(state);

  app.classList.toggle('app-shell', ui.page !== 'landing');
  if (ui.page === 'landing') {
    app.innerHTML = renderLandingPage(state, currentUser);
    return;
  }

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const activeCount = state.auctions.filter((a) => getAuctionStatus(a) === 'Active').length;
  const pendingSettleCount = state.auctions.filter((a) => getAuctionStatus(a) === 'Closed' && getAuctionBids(state, a.id).length > 0).length;

  const navPrimary = [
    { page: 'dashboard', label: 'Dashboard', ico: 'layout-dashboard' },
    { page: 'auctions', label: 'Auction Listing', ico: 'gavel', count: activeCount },
    { page: 'auction-detail', label: 'Auction Detail', ico: 'eye' },
    { page: 'create-auction', label: 'Create Auction', ico: 'plus-circle' },
  ];
  const navManage = [
    { page: 'bids', label: 'Bid Management', ico: 'trending-up', count: state.bids.length },
    { page: 'settlement', label: 'Winning & Settlement', ico: 'trophy', count: pendingSettleCount || null },
    { page: 'categories', label: 'Category Management', ico: 'folder-kanban', count: state.categories.length },
    { page: 'reports', label: 'Reports', ico: 'bar-chart-3' },
  ];
  const navAccount = [
    { page: 'user-dashboard', label: 'User Dashboard', ico: 'user-circle' },
    { page: 'auth', label: currentUser ? 'Account Session' : 'Login / Register', ico: 'log-in' },
  ];

  const renderNavGroup = (label, items) => `
    <div>
      <div class="nav-group-label">${label}</div>
      <div class="nav-list">
        ${items
          .map(
            (item) => `
              <button type="button" class="nav-item ${ui.page === item.page ? 'active' : ''}" data-action="navigate" data-page="${item.page}">
                ${icon(item.ico, { size: 17 })}
                <span class="nav-item-label">${item.label}</span>
                ${item.count ? `<span class="nav-count">${item.count}</span>` : ''}
              </button>
            `
          )
          .join('')}
      </div>
    </div>
  `;

  let pageHtml = '';
  const ctx = {
    state,
    currentUser,
    filters: ui.filters,
    viewMode: ui.viewMode,
    auctionId: ui.selectedAuctionId,
    detailImageIdx: ui.detailImageIdx,
    bidTab: ui.bidTab,
    bidSearch: ui.bidSearch,
    categorySearch: ui.categorySearch,
    reportTab: ui.reportTab,
    reportFrom: ui.reportFrom,
    reportTo: ui.reportTo,
    authTab: ui.authTab,
    wizardStep: ui.wizardStep,
    auctionDraft: ui.auctionDraft,
    wizardError: ui.wizardError,
  };

  switch (ui.page) {
    case 'dashboard':
      pageHtml = renderDashboardView();
      break;
    case 'create-auction':
      pageHtml = renderCreateAuctionView(ctx);
      break;
    case 'auctions':
      pageHtml = renderAuctionListingView(ctx);
      break;
    case 'auction-detail':
      pageHtml = renderAuctionDetailView(ctx);
      break;
    case 'bids':
      pageHtml = renderBidManagementView(ctx);
      break;
    case 'settlement':
      pageHtml = renderSettlementView(ctx);
      break;
    case 'categories':
      pageHtml = renderCategoriesView(ctx);
      break;
    case 'user-dashboard':
      pageHtml = renderUserDashboardView();
      break;
    case 'reports':
      pageHtml = renderReportsView(ctx);
      break;
    case 'auth':
      pageHtml = renderAuthView(ctx);
      break;
    default:
      pageHtml = renderDashboardView();
  }

  app.innerHTML = `
    <div class="sidebar-backdrop ${ui.sidebarOpen ? 'open' : ''}" data-action="close-sidebar"></div>

    <aside class="sidebar ${ui.sidebarOpen ? 'open' : ''}" aria-label="Primary navigation">
      <div class="sidebar-brand">
        <a href="#landing" class="brand-lockup" data-action="navigate" data-page="landing" title="Back to Home — Online Auction Platform" aria-label="AuctionHub — Return to Landing Page">
          <span class="brand-logo">${icon('gavel', { size: 18 })}</span>
          <span class="brand-text">
            <span class="brand-name">AuctionHub</span>
            <span class="brand-tagline">Bid Smart. Win Big.</span>
          </span>
        </a>
        <button type="button" class="sidebar-close" data-action="close-sidebar" aria-label="Close navigation">
          ${icon('x', { size: 18 })}
        </button>
      </div>

      <nav class="sidebar-nav">
        ${renderNavGroup('Workspace', navPrimary)}
        ${renderNavGroup('Operations', navManage)}
        ${renderNavGroup('Account', navAccount)}
      </nav>

      <div class="sidebar-footer">
        ${
          currentUser
            ? `<div class="sidebar-user">
                 <span class="avatar avatar-sm">${escapeHtml(getInitials(currentUser.name))}</span>
                 <div class="sidebar-user-meta">
                   <div class="sidebar-user-name">${escapeHtml(currentUser.name)}</div>
                   <div class="sidebar-user-role">${isAdmin(currentUser) ? 'Demo Administrator' : 'Demo Collector'}</div>
                 </div>
               </div>`
            : `<button type="button" class="btn btn-primary btn-sm btn-block" data-action="navigate" data-page="auth">
                 ${icon('log-in', { size: 15 })} Sign In
               </button>`
        }
        <button type="button" class="btn btn-ghost btn-sm btn-block" style="justify-content:flex-start;" data-action="reset-demo-data">
          ${icon('refresh-cw', { size: 14 })} Reset Demo Data
        </button>
      </div>
    </aside>

    <div class="main-column">
      <header class="topbar">
        <div class="topbar-left">
          <button type="button" class="mobile-menu-btn" data-action="open-sidebar" aria-label="Open menu">
            ${icon('menu', { size: 18 })}
          </button>
          <div class="topbar-title-wrap">
            <h1 class="topbar-title">${PAGE_TITLES[ui.page] || 'AuctionHub'}</h1>
          </div>
        </div>

        <form class="topbar-search" id="global-search-form" role="search">
          ${icon('search', { size: 16 })}
          <input type="text" id="global-search-input" placeholder="Search auctions, lots, categories..." value="${escapeHtml(ui.filters.search)}" aria-label="Search auctions" />
        </form>

        <div class="topbar-actions">
          <button type="button" class="sim-toggle-btn ${ui.simRunning ? 'active' : ''}" data-action="toggle-sim" title="Toggle simulated demo bid updates">
            ${icon('radio', { size: 15 })}
            <span class="sim-toggle-label">${ui.simRunning ? 'Sim Active' : 'Demo Live'}</span>
          </button>

          <button type="button" class="icon-btn" data-action="toggle-theme" title="Toggle light or dark mode" aria-label="Toggle theme">
            ${icon(ui.theme === 'dark' ? 'sun' : 'moon', { size: 17 })}
          </button>

          <div class="popover-anchor">
            <button type="button" class="icon-btn ${ui.openPopover === 'notif' ? 'is-active' : ''}" data-action="toggle-popover" data-popover="notif" aria-label="Notifications">
              ${icon('bell', { size: 17 })}
              ${unreadCount > 0 ? `<span class="notif-count">${unreadCount > 9 ? '9+' : unreadCount}</span>` : ''}
            </button>
            ${
              ui.openPopover === 'notif'
                ? `<div class="popover-panel">
                     <div class="popover-head">
                       <span>Notifications</span>
                       ${unreadCount > 0 ? `<button class="btn btn-ghost btn-sm" style="height:26px;padding:0 8px;" data-action="mark-all-read">Mark all read</button>` : ''}
                     </div>
                     <div class="popover-list">
                       ${
                         state.notifications.length === 0
                           ? `<div style="padding:20px;text-align:center;color:var(--text-secondary);">No notifications yet.</div>`
                           : state.notifications
                               .slice(0, 10)
                               .map(
                                 (n) => `
                                   <button type="button" class="notif-item ${n.read ? '' : 'unread'}" data-action="open-notif" data-id="${escapeHtml(n.id)}">
                                     <span class="notif-item-title">${escapeHtml(n.title)}</span>
                                     <span class="notif-item-msg">${escapeHtml(n.message)}</span>
                                     <span class="notif-item-time">${formatRelativeTime(n.timestamp)}</span>
                                   </button>
                                 `
                               )
                               .join('')
                       }
                     </div>
                   </div>`
                : ''
            }
          </div>

          <div class="popover-anchor">
            <button type="button" class="profile-btn" data-action="toggle-popover" data-popover="profile" aria-label="Account menu">
              <span class="avatar avatar-sm">${escapeHtml(currentUser ? getInitials(currentUser.name) : 'G')}</span>
              <span class="profile-btn-name">${escapeHtml(currentUser ? currentUser.name.split(' ')[0] : 'Sign In')}</span>
            </button>
            ${
              ui.openPopover === 'profile'
                ? `<div class="popover-panel popover-panel-sm">
                     ${
                       currentUser
                         ? `<div style="padding:14px 16px;border-bottom:1px solid var(--border);">
                              <div class="font-semibold">${escapeHtml(currentUser.name)}</div>
                              <div class="text-muted" style="font-size:12px;">${escapeHtml(currentUser.email)}</div>
                            </div>
                            <button type="button" class="menu-action" data-action="navigate" data-page="user-dashboard">${icon('user-circle', { size: 15 })} My Dashboard</button>
                            <button type="button" class="menu-action" data-action="navigate" data-page="bids">${icon('trending-up', { size: 15 })} Bid Management</button>
                            <button type="button" class="menu-action" data-action="navigate" data-page="create-auction">${icon('plus-circle', { size: 15 })} Create Auction</button>
                            <div style="height:1px;background:var(--border);"></div>
                            <button type="button" class="menu-action danger" data-action="logout">${icon('log-out', { size: 15 })} Sign Out</button>`
                         : `<div style="padding:14px 16px;border-bottom:1px solid var(--border);">
                              <div class="font-semibold">Guest Visitor</div>
                              <div class="text-muted" style="font-size:12px;">Sign in to bid and save lots</div>
                            </div>
                            <button type="button" class="menu-action" data-action="navigate" data-page="auth">${icon('log-in', { size: 15 })} Login / Register</button>
                            <button type="button" class="menu-action" data-action="quick-login" data-email="admin@auctionhub.demo" data-pass="admin123">${icon('shield-check', { size: 15 })} Demo Admin Sign In</button>`
                     }
                   </div>`
                : ''
            }
          </div>
        </div>
      </header>

      <main class="content-viewport" id="main-content">
        ${pageHtml}
      </main>

      <footer class="app-footer">
        <span><strong>AuctionHub</strong> · Bid Smart. Win Big.</span>
        <span>Frontend-only demonstration platform · Data persisted in browser LocalStorage</span>
      </footer>
    </div>
  `;

  bindDynamicListeners();

  // Mount Chart.js charts on views that include canvases
  requestAnimationFrame(() => {
    if (ui.page === 'dashboard') mountDashboardCharts(state);
    else if (ui.page === 'reports') mountReportCharts(state);
  });
}

/* ==========================================================================
   Event Delegation & Form Handlers
   ========================================================================== */

function bindDynamicListeners() {
  // Global search bar
  const globalForm = document.getElementById('global-search-form');
  if (globalForm) {
    globalForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('global-search-input');
      ui.filters.search = input ? input.value : '';
      ui.page = 'auctions';
      ui.openPopover = null;
      render();
    });
  }

  // Listing filter controls
  const fSearch = document.getElementById('filter-search');
  if (fSearch) {
    fSearch.addEventListener('input', (e) => {
      ui.filters.search = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = document.getElementById('filter-search');
      if (next) {
        next.focus();
        try {
          next.setSelectionRange(pos, pos);
        } catch (_) {}
      }
    });
  }
  const fCat = document.getElementById('filter-category');
  if (fCat) fCat.addEventListener('change', (e) => { ui.filters.categoryId = e.target.value; render(); });
  const fStatus = document.getElementById('filter-status');
  if (fStatus) fStatus.addEventListener('change', (e) => { ui.filters.status = e.target.value; render(); });
  const fMin = document.getElementById('filter-min-price');
  if (fMin) fMin.addEventListener('change', (e) => { ui.filters.minPrice = e.target.value; render(); });
  const fMax = document.getElementById('filter-max-price');
  if (fMax) fMax.addEventListener('change', (e) => { ui.filters.maxPrice = e.target.value; render(); });
  const fSort = document.getElementById('filter-sort');
  if (fSort) fSort.addEventListener('change', (e) => { ui.filters.sort = e.target.value; render(); });

  // Bid search
  const bidSearch = document.getElementById('bid-search-input');
  if (bidSearch) {
    bidSearch.addEventListener('input', (e) => {
      ui.bidSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = document.getElementById('bid-search-input');
      if (next) {
        next.focus();
        try {
          next.setSelectionRange(pos, pos);
        } catch (_) {}
      }
    });
  }

  // Category search
  const catSearch = document.getElementById('category-search-input');
  if (catSearch) {
    catSearch.addEventListener('input', (e) => {
      ui.categorySearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const next = document.getElementById('category-search-input');
      if (next) {
        next.focus();
        try {
          next.setSelectionRange(pos, pos);
        } catch (_) {}
      }
    });
  }

  // Report date range filters
  const repFrom = document.getElementById('report-from');
  if (repFrom) repFrom.addEventListener('change', (e) => { ui.reportFrom = e.target.value; render(); });
  const repTo = document.getElementById('report-to');
  if (repTo) repTo.addEventListener('change', (e) => { ui.reportTo = e.target.value; render(); });

  // Settlement dropdown updates
  document.querySelectorAll('select[data-action="update-settlement"]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const { id, field } = e.currentTarget.dataset;
      const res = updateSettlementStatus(state, saveState, id, field, e.target.value, getCurrentUser(state));
      if (res.ok) {
        showToast('Settlement updated', `Status changed to ${e.target.value}.`, 'success');
      } else {
        showToast('Permission required', res.error, 'error');
      }
      render();
    });
  });

  // Create Auction Draft field syncing
  document.querySelectorAll('[data-draft-field]').forEach((el) => {
    const handler = (e) => {
      const key = e.currentTarget.dataset.draftField;
      ui.auctionDraft[key] = e.target.value;
      ui.wizardError = '';
      if (key === 'startTime' || key === 'endTime') {
        const durEl = document.getElementById('draft-duration-display');
        if (durEl) durEl.textContent = computeDurationLabel(ui.auctionDraft.startTime, ui.auctionDraft.endTime);
      }
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
  });

  // Multi-image upload preview
  const imgInput = document.getElementById('draft-images-input');
  if (imgInput) {
    imgInput.addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []).slice(0, 4);
      if (!files.length) return;
      let loaded = 0;
      files.forEach((file) => {
        if (file.size > 2.5 * 1024 * 1024) {
          showToast('Image too large', `${file.name} exceeds 2.5 MB limit for LocalStorage demo.`, 'warning');
          loaded += 1;
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          ui.auctionDraft.images.push(String(reader.result));
          loaded += 1;
          if (loaded === files.length) render();
        };
        reader.readAsDataURL(file);
      });
    });
  }

  // Place Bid form
  const bidForm = document.getElementById('place-bid-form');
  if (bidForm) {
    bidForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const auctionId = bidForm.dataset.auctionId;
      const amount = new FormData(bidForm).get('amount');
      const res = placeBid(state, saveState, { auctionId, user: getCurrentUser(state), amount });
      if (!res.ok) {
        const errEl = document.getElementById('bid-error-msg');
        if (errEl) {
          errEl.textContent = res.error;
          errEl.style.display = 'block';
        }
        showToast('Bid rejected', res.error, 'error');
        return;
      }
      if (res.outbidByProxy) {
        showToast('Outbid by auto-bidder', `Your bid was placed, then immediately matched by a higher proxy limit.`, 'warning');
      } else {
        showToast('Bid placed successfully', `You are the highest bidder at ${formatCurrency(res.bid.amount)}.`, 'success');
      }
      render();
    });
  }

  // Auto-Bid form
  const autoForm = document.getElementById('auto-bid-form');
  if (autoForm) {
    autoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(autoForm);
      const res = setAutoBidRule(state, saveState, {
        auctionId: autoForm.dataset.auctionId,
        user: getCurrentUser(state),
        maxAmount: fd.get('maxAmount'),
        increment: fd.get('increment'),
      });
      if (!res.ok) {
        showToast('Auto-bid invalid', res.error, 'error');
        return;
      }
      showToast('Auto-bid configured', 'AuctionHub will automatically counter-bid up to your max limit.', 'success');
      render();
    });
  }

  // Login form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(loginForm);
      const res = loginUser(state, fd.get('email'), fd.get('password'));
      if (!res.ok) {
        const errEl = document.getElementById('auth-error-msg');
        if (errEl) {
          errEl.textContent = res.error;
          errEl.style.display = 'block';
        }
        return;
      }
      showToast('Signed in', `Welcome back, ${res.user.name}.`, 'success');
      ui.page = 'dashboard';
      render();
    });
  }

  // Register form
  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(regForm);
      const res = registerUser(state, saveState, {
        name: fd.get('name'),
        email: fd.get('email'),
        password: fd.get('password'),
        confirmPassword: fd.get('confirmPassword'),
      });
      if (!res.ok) {
        const errEl = document.getElementById('auth-error-msg');
        if (errEl) {
          errEl.textContent = res.error;
          errEl.style.display = 'block';
        }
        return;
      }
      showToast('Account created', `Welcome to AuctionHub, ${res.user.name}.`, 'success');
      ui.page = 'user-dashboard';
      render();
    });
  }
}

function validateWizardStep(step) {
  const d = ui.auctionDraft;
  if (step === 1) {
    if (!d.title || d.title.trim().length < 3) return 'Please enter a product name (at least 3 characters).';
    if (!d.categoryId) return 'Please select a category.';
    if (!d.description || d.description.trim().length < 15) return 'Please provide a description (at least 15 characters).';
  }
  if (step === 2) {
    const start = Number(d.startingPrice);
    const inc = Number(d.minIncrement);
    const res = d.reservePrice !== '' ? Number(d.reservePrice) : null;
    if (!Number.isFinite(start) || start <= 0) return 'Starting price must be greater than $0.';
    if (!Number.isFinite(inc) || inc <= 0) return 'Minimum bid increment must be greater than $0.';
    if (res !== null && (Number.isNaN(res) || res < start)) {
      return 'Reserve price must be empty or greater than/equal to the starting price.';
    }
  }
  if (step === 3) {
    const startMs = new Date(d.startTime).getTime();
    const endMs = new Date(d.endTime).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 'Please provide valid start and end dates.';
    if (endMs <= startMs) return 'Auction end date and time must be strictly after the start date and time.';
  }
  return '';
}

function bindGlobalClicks() {
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) {
      if (ui.openPopover && !e.target.closest('.popover-anchor')) {
        ui.openPopover = null;
        render();
      }
      return;
    }

    const action = target.dataset.action;
    if (action === 'navigate') {
      e.preventDefault();
      ui.page = target.dataset.page || 'dashboard';
      ui.sidebarOpen = false;
      ui.openPopover = null;
      window.location.hash = ui.page;
      window.scrollTo({ top: 0, behavior: 'instant' });
      render();
    } else if (action === 'view-auction') {
      e.preventDefault();
      ui.selectedAuctionId = target.dataset.id;
      ui.detailImageIdx = 0;
      ui.page = 'auction-detail';
      ui.openPopover = null;
      window.scrollTo({ top: 0, behavior: 'instant' });
      render();
    } else if (action === 'open-sidebar') {
      ui.sidebarOpen = true;
      render();
    } else if (action === 'close-sidebar') {
      ui.sidebarOpen = false;
      render();
    } else if (action === 'toggle-theme') {
      applyTheme(ui.theme === 'dark' ? 'light' : 'dark');
      render();
    } else if (action === 'toggle-popover') {
      e.stopPropagation();
      const pop = target.dataset.popover;
      ui.openPopover = ui.openPopover === pop ? null : pop;
      render();
    } else if (action === 'mark-all-read') {
      state.notifications.forEach((n) => { n.read = true; });
      saveState(state, false);
      render();
    } else if (action === 'open-notif') {
      const n = state.notifications.find((x) => x.id === target.dataset.id);
      if (n) {
        n.read = true;
        saveState(state, false);
        ui.openPopover = null;
        if (n.targetPage === 'auction-detail' && n.targetId) {
          ui.selectedAuctionId = n.targetId;
          ui.page = 'auction-detail';
        } else if (n.targetPage) {
          ui.page = n.targetPage;
        }
        render();
      }
    } else if (action === 'toggle-sim') {
      toggleSimulatedLive();
    } else if (action === 'simulate-bid-once') {
      const ev = triggerSimulatedBidEvent(state, saveState);
      if (ev) {
        showToast('Simulated bid event', `${ev.bidder.name} bid ${formatCurrency(ev.bid.amount)} on ${ev.auction.title}.`, 'info');
      } else {
        showToast('No active auctions', 'Create or activate an auction to simulate bids.', 'warning');
      }
      render();
    } else if (action === 'quick-login') {
      const res = loginUser(state, target.dataset.email, target.dataset.pass);
      if (res.ok) {
        showToast('Signed in', `Active demo user: ${res.user.name}.`, 'success');
        ui.openPopover = null;
        ui.page = 'dashboard';
        render();
      }
    } else if (action === 'set-auth-tab') {
      ui.authTab = target.dataset.tab;
      render();
    } else if (action === 'logout') {
      logoutUser();
      ui.openPopover = null;
      showToast('Signed out', 'Your demo session has ended.', 'info');
      render();
    } else if (action === 'set-view-mode') {
      ui.viewMode = target.dataset.mode;
      render();
    } else if (action === 'reset-filters') {
      ui.filters = { search: '', categoryId: 'all', status: 'all', minPrice: '', maxPrice: '', sort: 'ending-soon' };
      render();
    } else if (action === 'filter-by-category') {
      ui.filters = { ...ui.filters, categoryId: target.dataset.id, status: 'all' };
      ui.page = 'auctions';
      window.location.hash = 'auctions';
      window.scrollTo({ top: 0, behavior: 'instant' });
      render();
    } else if (action === 'toggle-watchlist') {
      e.stopPropagation();
      const res = toggleWatchlist(state, saveState, getCurrentUser(state), target.dataset.id);
      if (!res.ok) {
        showToast('Sign in required', res.error, 'warning');
        return;
      }
      showToast(res.saved ? 'Added to Watchlist' : 'Removed from Watchlist', '', res.saved ? 'success' : 'info');
      render();
    } else if (action === 'select-detail-img') {
      ui.detailImageIdx = Number(target.dataset.idx) || 0;
      render();
    } else if (action === 'quick-bid-fill') {
      const input = document.getElementById('bid-amount-input');
      if (input) input.value = target.dataset.amount;
    } else if (action === 'cancel-auction') {
      const id = target.dataset.id;
      openConfirmModal({
        title: 'Cancel Auction',
        message: 'Are you sure you want to cancel this auction? Bidding will stop permanently and its status will be marked Cancelled.',
        confirmLabel: 'Cancel Auction',
        danger: true,
        onConfirm: () => {
          const res = cancelAuction(state, saveState, id, getCurrentUser(state));
          showToast(res.ok ? 'Auction cancelled' : 'Action blocked', res.ok ? 'The lot status is now Cancelled.' : res.error, res.ok ? 'warning' : 'error');
          render();
        },
      });
    } else if (action === 'set-bid-tab') {
      ui.bidTab = target.dataset.tab;
      render();
    } else if (action === 'toggle-autobid') {
      const res = toggleAutoBidRule(state, saveState, target.dataset.id, getCurrentUser(state));
      if (res.ok) showToast(res.active ? 'Auto-bid resumed' : 'Auto-bid paused', '', 'info');
      else showToast('Error', res.error, 'error');
      render();
    } else if (action === 'delete-autobid') {
      const res = deleteAutoBidRule(state, saveState, target.dataset.id, getCurrentUser(state));
      if (res.ok) showToast('Auto-bid rule removed', '', 'info');
      else showToast('Error', res.error, 'error');
      render();
    } else if (action === 'declare-winner') {
      const id = target.dataset.id;
      openConfirmModal({
        title: 'Declare Auction Winner',
        message: 'Confirm winner declaration for the highest valid bidder? The auction will be marked Sold and added to the Settlement ledger.',
        confirmLabel: 'Declare Winner',
        onConfirm: () => {
          const res = declareWinner(state, saveState, id, getCurrentUser(state));
          if (!res.ok) showToast('Cannot declare winner', res.error, 'error');
          else showToast('Winner declared', `${res.winner ? res.winner.name : 'Winner'} won at ${formatCurrency(res.settlement.winningBid)}.`, 'success');
          render();
        },
      });
    } else if (action === 'open-category-modal') {
      openModal(renderCategoryFormModal(null));
      bindCategoryModalEvents();
    } else if (action === 'edit-category') {
      const cat = state.categories.find((c) => c.id === target.dataset.id);
      if (cat) {
        openModal(renderCategoryFormModal(cat));
        bindCategoryModalEvents();
      }
    } else if (action === 'delete-category') {
      const cat = state.categories.find((c) => c.id === target.dataset.id);
      if (cat) {
        const count = state.auctions.filter((a) => a.categoryId === cat.id).length;
        const others = state.categories.filter((c) => c.id !== cat.id);
        openModal(renderDeleteCategoryModal(cat, count, others));
        const form = document.getElementById('delete-category-form');
        if (form) {
          form.addEventListener('submit', (ev) => {
            ev.preventDefault();
            const sel = document.getElementById('reassign-cat-select');
            const res = deleteCategory(state, saveState, cat.id, sel ? sel.value : null);
            if (!res.ok) {
              showToast('Cannot delete', res.error, 'error');
              return;
            }
            closeModal();
            showToast('Category deleted', res.reassignedCount ? `${res.reassignedCount} auction(s) reassigned safely.` : '', 'success');
            render();
          });
        }
      }
    } else if (action === 'pick-cat-icon') {
      document.querySelectorAll('.icon-pick-btn').forEach((b) => b.classList.remove('active'));
      target.classList.add('active');
      const hidden = document.getElementById('cat-icon-input');
      if (hidden) hidden.value = target.dataset.icon;
    } else if (action === 'close-modal') {
      closeModal();
    } else if (action === 'wizard-prev') {
      if (ui.wizardStep > 1) {
        ui.wizardStep -= 1;
        ui.wizardError = '';
        render();
      }
    } else if (action === 'wizard-next') {
      const err = validateWizardStep(ui.wizardStep);
      if (err) {
        ui.wizardError = err;
        render();
        return;
      }
      ui.wizardError = '';
      ui.wizardStep = Math.min(4, ui.wizardStep + 1);
      render();
    } else if (action === 'wizard-jump') {
      const targetStep = Number(target.dataset.step);
      if (targetStep < ui.wizardStep) {
        ui.wizardStep = targetStep;
        ui.wizardError = '';
        render();
      } else {
        for (let s = ui.wizardStep; s < targetStep; s++) {
          const err = validateWizardStep(s);
          if (err) {
            ui.wizardStep = s;
            ui.wizardError = err;
            render();
            return;
          }
        }
        ui.wizardStep = targetStep;
        ui.wizardError = '';
        render();
      }
    } else if (action === 'remove-draft-image') {
      const idx = Number(target.dataset.idx);
      ui.auctionDraft.images.splice(idx, 1);
      render();
    } else if (action === 'wizard-publish') {
      for (let s = 1; s <= 3; s++) {
        const err = validateWizardStep(s);
        if (err) {
          ui.wizardStep = s;
          ui.wizardError = err;
          render();
          return;
        }
      }
      try {
        const created = createAuction(state, saveState, ui.auctionDraft, getCurrentUser(state));
        ui.auctionDraft = createDefaultAuctionDraft(state.categories);
        ui.wizardStep = 1;
        ui.wizardError = '';
        ui.selectedAuctionId = created.id;
        ui.page = 'auction-detail';
        showToast('Auction published', `"${created.title}" is now live in listings and dashboard.`, 'success');
        render();
      } catch (_) {
        showToast('Storage limit reached', 'Try removing large uploaded images and publishing again.', 'error');
      }
    } else if (action === 'set-user-tab') {
      ui.userTab = target.dataset.tab;
      render();
    } else if (action === 'set-report-tab') {
      ui.reportTab = target.dataset.tab;
      render();
    } else if (action === 'clear-report-dates') {
      ui.reportFrom = '';
      ui.reportTo = '';
      render();
    } else if (action === 'export-csv') {
      const data = buildReportData(state, ui.reportTab, ui.reportFrom, ui.reportTo);
      exportReportCSV(data);
      showToast('CSV downloaded', `${data.title} exported cleanly.`, 'success');
    } else if (action === 'export-pdf') {
      const data = buildReportData(state, ui.reportTab, ui.reportFrom, ui.reportTo);
      exportReportPDF(data, ui.reportFrom, ui.reportTo);
      showToast('PDF exported', `${data.title} downloaded as PDF.`, 'success');
    } else if (action === 'reset-demo-data') {
      openConfirmModal({
        title: 'Reset Demo Data',
        message: 'This will restore all initial sample auctions, bids, categories, settlements, and users in LocalStorage. Any custom entries you created will be cleared.',
        confirmLabel: 'Reset Data',
        danger: true,
        onConfirm: () => {
          state = resetState(createSeedState);
          ui.selectedAuctionId = state.auctions[0]?.id || null;
          ui.auctionDraft = createDefaultAuctionDraft(state.categories);
          ui.filters = { search: '', categoryId: 'all', status: 'all', minPrice: '', maxPrice: '', sort: 'ending-soon' };
          ui.page = 'dashboard';
          showToast('Demo data restored', 'AuctionHub has been reset to its initial state.', 'success');
          render();
        },
      });
    }
  });
}

function bindCategoryModalEvents() {
  const form = document.getElementById('category-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = form.dataset.id;
    const fd = new FormData(form);
    const payload = {
      name: fd.get('name'),
      description: fd.get('description'),
      iconName: fd.get('icon'),
    };
    const res = id
      ? updateCategory(state, saveState, id, payload)
      : addCategory(state, saveState, payload);
    if (!res.ok) {
      const errEl = document.getElementById('cat-form-error');
      if (errEl) {
        errEl.textContent = res.error;
        errEl.style.display = 'block';
      }
      return;
    }
    closeModal();
    showToast(id ? 'Category updated' : 'Category added', `"${res.category.name}" saved.`, 'success');
    render();
  });
}

function toggleSimulatedLive() {
  ui.simRunning = !ui.simRunning;
  if (ui.simRunning) {
    showToast('Simulated Demo Activity On', 'Demo rival bids will fire every 9 seconds (local simulation only).', 'info');
    ui.simTimer = setInterval(() => {
      const ev = triggerSimulatedBidEvent(state, saveState);
      if (ev) {
        showToast('Simulated bid', `${ev.bidder.name} bid ${formatCurrency(ev.bid.amount)} on ${ev.auction.title}`, 'info');
        if (['dashboard', 'auctions', 'auction-detail', 'bids'].includes(ui.page)) {
          render();
        }
      }
    }, 9000);
  } else {
    clearInterval(ui.simTimer);
    ui.simTimer = null;
    showToast('Simulated Demo Activity Off', '', 'info');
  }
  render();
}

function startCountdownLoop() {
  if (ui.countdownTimer) clearInterval(ui.countdownTimer);
  ui.countdownTimer = setInterval(() => {
    const now = Date.now();
    // Inline compact countdown updates (no full re-render flicker)
    document.querySelectorAll('[data-countdown-id]').forEach((el) => {
      const auc = state.auctions.find((a) => a.id === el.dataset.countdownId);
      if (!auc) return;
      const cd = getAuctionCountdownText(auc, now);
      if (el.textContent !== cd.text) el.textContent = cd.text;
      el.classList.toggle('countdown-urgent', cd.urgent);
    });
    // Detailed 4-block countdown update
    document.querySelectorAll('[data-detail-countdown]').forEach((box) => {
      const auc = state.auctions.find((a) => a.id === box.dataset.detailCountdown);
      if (!auc) return;
      const status = getAuctionStatus(auc, now);
      const targetIso = status === 'Upcoming' ? auc.startTime : auc.endTime;
      const parts = formatCountdownParts(targetIso, now);
      const d = box.querySelector('[data-cd="d"]');
      const h = box.querySelector('[data-cd="h"]');
      const m = box.querySelector('[data-cd="m"]');
      const s = box.querySelector('[data-cd="s"]');
      if (d) d.textContent = String(parts.days).padStart(2, '0');
      if (h) h.textContent = String(parts.hours).padStart(2, '0');
      if (m) m.textContent = String(parts.minutes).padStart(2, '0');
      if (s) s.textContent = String(parts.seconds).padStart(2, '0');
      if (parts.diff <= 0 && (status === 'Closed' || status === 'Active')) {
        render();
      }
    });
  }, 1000);
}

// Bootstrap — always open the new Landing Page first on startup/reload,
// clearing any stale #dashboard/#auth hash left over from earlier sessions.
applyTheme(ui.theme);
ui.page = 'landing';
if (window.location.hash && window.location.hash !== '#landing') {
  try {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch (_) {
    window.location.hash = '';
  }
}
bindGlobalClicks();
startCountdownLoop();
render();
