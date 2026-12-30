/**
 * AuctionHub - Auction Listing, Auction Detail & 4-Step Create Auction Wizard
 */

import { generateId } from './storage.js';
import { escapeHtml, getInitials, isAdmin } from './auth.js';
import { icon } from './icons.js';
import { ARTWORKS } from './artworks.js';
import {
  formatCurrency,
  formatDateTime,
  formatCountdownParts,
  getAuctionBids,
  getAuctionCountdownText,
  getAuctionStatus,
  getHighestBid,
  getMinNextBid,
  renderStatusText,
} from './bidding.js';

export function isInWatchlist(state, userId, auctionId) {
  if (!userId) return false;
  const list = state.watchlists[userId];
  return Array.isArray(list) && list.includes(auctionId);
}

export function toggleWatchlist(state, saveStateFn, user, auctionId) {
  if (!user) return { ok: false, error: 'Please sign in to save auctions to your watchlist.' };
  if (!state.watchlists[user.id]) state.watchlists[user.id] = [];
  const list = state.watchlists[user.id];
  const idx = list.indexOf(auctionId);
  let saved = false;
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(auctionId);
    saved = true;
  }
  saveStateFn(state, true, 'watchlist');
  return { ok: true, saved };
}

export function cancelAuction(state, saveStateFn, auctionId, actor) {
  const auction = state.auctions.find((a) => a.id === auctionId);
  if (!auction) return { ok: false, error: 'Auction not found.' };
  if (!isAdmin(actor) && (!actor || actor.id !== auction.sellerId)) {
    return { ok: false, error: 'Only the seller or demo administrator can cancel this auction.' };
  }
  const status = getAuctionStatus(auction);
  if (status === 'Sold') return { ok: false, error: 'Sold auctions cannot be cancelled.' };
  auction.manualStatus = 'Cancelled';
  state.activities.unshift({
    id: generateId('ACT'),
    type: 'auction',
    text: `Auction "${auction.title}" was cancelled`,
    timestamp: new Date().toISOString(),
  });
  saveStateFn(state, true, 'auction');
  return { ok: true };
}

export function createAuction(state, saveStateFn, draft, seller) {
  const startMs = new Date(draft.startTime).getTime();
  const endMs = new Date(draft.endTime).getTime();

  const fallbackImg = ARTWORKS.bronzeSculpture;
  const images = draft.images && draft.images.length ? [...draft.images] : [fallbackImg];

  const auction = {
    id: generateId('AUC'),
    title: String(draft.title).trim(),
    description: String(draft.description).trim(),
    categoryId: draft.categoryId,
    sellerId: seller.id,
    images,
    startingPrice: Math.round(Number(draft.startingPrice)),
    minIncrement: Math.round(Number(draft.minIncrement)),
    reservePrice: draft.reservePrice ? Math.round(Number(draft.reservePrice)) : null,
    currentHighestBid: 0,
    startTime: new Date(startMs).toISOString(),
    endTime: new Date(endMs).toISOString(),
    manualStatus: null,
    createdAt: new Date().toISOString(),
  };

  state.auctions.unshift(auction);
  state.activities.unshift({
    id: generateId('ACT'),
    type: 'auction',
    text: `${seller.name} published "${auction.title}" starting at ${formatCurrency(auction.startingPrice)}`,
    timestamp: auction.createdAt,
  });
  state.notifications.unshift({
    id: generateId('NTF'),
    title: 'New auction published',
    message: `"${auction.title}" is now listed with starting price ${formatCurrency(auction.startingPrice)}.`,
    timestamp: auction.createdAt,
    read: false,
    targetPage: 'auction-detail',
    targetId: auction.id,
  });

  saveStateFn(state, true, 'auction-create');
  return auction;
}

export function renderAuctionListingView(ctx) {
  const { state, currentUser, filters, viewMode = 'grid' } = ctx;
  const catMap = new Map(state.categories.map((c) => [c.id, c]));

  const q = (filters.search || '').trim().toLowerCase();
  const minP = filters.minPrice !== '' && filters.minPrice != null ? Number(filters.minPrice) : null;
  const maxP = filters.maxPrice !== '' && filters.maxPrice != null ? Number(filters.maxPrice) : null;

  let list = state.auctions.filter((a) => {
    const status = getAuctionStatus(a);
    const displayPrice = Number(a.currentHighestBid) > 0 ? Number(a.currentHighestBid) : Number(a.startingPrice);
    if (q) {
      const catName = (catMap.get(a.categoryId)?.name || '').toLowerCase();
      if (!a.title.toLowerCase().includes(q) && !a.description.toLowerCase().includes(q) && !catName.includes(q) && !a.id.toLowerCase().includes(q)) {
        return false;
      }
    }
    if (filters.categoryId && filters.categoryId !== 'all' && a.categoryId !== filters.categoryId) return false;
    if (filters.status && filters.status !== 'all' && status !== filters.status) return false;
    if (minP !== null && !Number.isNaN(minP) && displayPrice < minP) return false;
    if (maxP !== null && !Number.isNaN(maxP) && displayPrice > maxP) return false;
    return true;
  });

  const sort = filters.sort || 'ending-soon';
  list.sort((a, b) => {
    const priceA = Number(a.currentHighestBid) > 0 ? Number(a.currentHighestBid) : Number(a.startingPrice);
    const priceB = Number(b.currentHighestBid) > 0 ? Number(b.currentHighestBid) : Number(b.startingPrice);
    if (sort === 'highest-bid') return priceB - priceA;
    if (sort === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
    // ending-soon: Active lots ending soonest first, then Upcoming, then others
    const rank = (x) => {
      const s = getAuctionStatus(x);
      if (s === 'Active') return 0;
      if (s === 'Upcoming') return 1;
      return 2;
    };
    const rDiff = rank(a) - rank(b);
    if (rDiff !== 0) return rDiff;
    return new Date(a.endTime) - new Date(b.endTime);
  });

  const hasActiveFilter = q || (filters.categoryId && filters.categoryId !== 'all') || (filters.status && filters.status !== 'all') || filters.minPrice || filters.maxPrice;

  return `
    <div class="page-header">
      <div class="page-header-text">
        <h2>Auction Listing</h2>
        <p class="page-subtitle">Browse ${list.length} of ${state.auctions.length} curated lots across all categories.</p>
      </div>
      <div class="page-header-actions">
        ${hasActiveFilter ? `<button class="btn btn-secondary" data-action="reset-filters">${icon('refresh-cw', { size: 15 })} Reset Filters</button>` : ''}
        <button class="btn btn-primary" data-action="navigate" data-page="create-auction">
          ${icon('plus-circle', { size: 16 })} Create Auction
        </button>
      </div>
    </div>

    <div class="card filter-bar">
      <input id="filter-search" type="text" class="form-control" placeholder="Search product name or ID..." value="${escapeHtml(filters.search || '')}" />
      <select id="filter-category" class="form-control" aria-label="Filter by category">
        <option value="all">All Categories</option>
        ${state.categories
          .map(
            (c) => `<option value="${escapeHtml(c.id)}" ${filters.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
          )
          .join('')}
      </select>
      <select id="filter-status" class="form-control" aria-label="Filter by status">
        <option value="all">All Statuses</option>
        ${['Active', 'Upcoming', 'Closed', 'Sold', 'Cancelled']
          .map((s) => `<option value="${s}" ${filters.status === s ? 'selected' : ''}>${s}</option>`)
          .join('')}
      </select>
      <input id="filter-min-price" type="number" min="0" class="form-control" placeholder="Min $" value="${escapeHtml(filters.minPrice || '')}" />
      <input id="filter-max-price" type="number" min="0" class="form-control" placeholder="Max $" value="${escapeHtml(filters.maxPrice || '')}" />
      <select id="filter-sort" class="form-control" aria-label="Sort auctions">
        <option value="ending-soon" ${sort === 'ending-soon' ? 'selected' : ''}>Ending Soon</option>
        <option value="highest-bid" ${sort === 'highest-bid' ? 'selected' : ''}>Highest Bid</option>
        <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest First</option>
      </select>
      <div class="view-toggle" role="group" aria-label="View mode">
        <button type="button" class="${viewMode === 'grid' ? 'active' : ''}" data-action="set-view-mode" data-mode="grid" title="Grid View">
          ${icon('layout-grid', { size: 16 })}
        </button>
        <button type="button" class="${viewMode === 'list' ? 'active' : ''}" data-action="set-view-mode" data-mode="list" title="List View">
          ${icon('list', { size: 16 })}
        </button>
      </div>
    </div>

    ${
      list.length === 0
        ? `<div class="card empty-state">
             <span class="empty-icon">${icon('search', { size: 22 })}</span>
             <h3>No auctions match your filters</h3>
             <p>Adjust your price range, status, or search keywords to see more listings.</p>
             <button class="btn btn-primary" data-action="reset-filters">Clear All Filters</button>
           </div>`
        : viewMode === 'grid'
          ? `<div class="auction-grid">${list.map((a) => renderAuctionGridCard(a, state, currentUser, catMap)).join('')}</div>`
          : `<div class="auction-list">${list.map((a) => renderAuctionListRow(a, state, currentUser, catMap)).join('')}</div>`
    }
  `;
}

export function renderAuctionGridCard(a, state, currentUser, catMap) {
  const status = getAuctionStatus(a);
  const bids = getAuctionBids(state, a.id);
  const highest = bids[0] ? bids[0].amount : Number(a.currentHighestBid) || 0;
  const saved = isInWatchlist(state, currentUser && currentUser.id, a.id);
  const cd = getAuctionCountdownText(a);
  const catName = catMap.get(a.categoryId)?.name || 'Uncategorized';

  return `
    <article class="auction-card">
      <div class="auction-media" data-action="view-auction" data-id="${escapeHtml(a.id)}">
        <img src="${escapeHtml(a.images[0])}" alt="${escapeHtml(a.title)}" referrerPolicy="no-referrer" />
        <button type="button" class="watchlist-float ${saved ? 'saved' : ''}" data-action="toggle-watchlist" data-id="${escapeHtml(a.id)}" title="${saved ? 'Remove from Watchlist' : 'Add to Watchlist'}" aria-label="${saved ? 'Remove from Watchlist' : 'Add to Watchlist'}">
          ${icon('heart', { size: 16, fill: saved ? 'currentColor' : 'none' })}
        </button>
      </div>
      <div class="auction-body">
        <div class="meta-line">
          <span>${escapeHtml(catName)}</span>
          <span class="meta-sep">·</span>
          ${renderStatusText(status)}
        </div>
        <h3 class="auction-title" data-action="view-auction" data-id="${escapeHtml(a.id)}">${escapeHtml(a.title)}</h3>
        <div class="meta-line tabular">
          <span>Start ${formatCurrency(a.startingPrice)}</span>
          <span class="meta-sep">·</span>
          <span>${bids.length} ${bids.length === 1 ? 'bid' : 'bids'}</span>
        </div>

        <div class="auction-price-row">
          <div>
            <div class="price-label">${highest > 0 ? 'Current Highest Bid' : 'Starting Price'}</div>
            <div class="price-value">${formatCurrency(highest > 0 ? highest : a.startingPrice)}</div>
          </div>
          <div style="text-align:right;">
            <div class="price-label">Time Left</div>
            <div class="countdown-val ${cd.urgent ? 'countdown-urgent' : ''}" data-countdown-id="${escapeHtml(a.id)}">${escapeHtml(cd.text)}</div>
          </div>
        </div>

        <div class="auction-card-actions">
          <button type="button" class="btn btn-primary btn-sm" data-action="view-auction" data-id="${escapeHtml(a.id)}">
            View Details
          </button>
          <button type="button" class="btn ${saved ? 'btn-soft' : 'btn-secondary'} btn-sm" data-action="toggle-watchlist" data-id="${escapeHtml(a.id)}">
            ${icon('heart', { size: 14, fill: saved ? 'currentColor' : 'none' })} ${saved ? 'Saved' : 'Watch'}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderAuctionListRow(a, state, currentUser, catMap) {
  const status = getAuctionStatus(a);
  const bids = getAuctionBids(state, a.id);
  const highest = bids[0] ? bids[0].amount : Number(a.currentHighestBid) || 0;
  const saved = isInWatchlist(state, currentUser && currentUser.id, a.id);
  const cd = getAuctionCountdownText(a);
  const catName = catMap.get(a.categoryId)?.name || 'Uncategorized';

  return `
    <article class="auction-row-card">
      <div class="auction-row-thumb" data-action="view-auction" data-id="${escapeHtml(a.id)}">
        <img src="${escapeHtml(a.images[0])}" alt="${escapeHtml(a.title)}" referrerPolicy="no-referrer" />
      </div>
      <div>
        <div class="meta-line">
          <span>${escapeHtml(catName)}</span>
          <span class="meta-sep">·</span>
          <span class="mono">${escapeHtml(a.id)}</span>
          <span class="meta-sep">·</span>
          ${renderStatusText(status)}
        </div>
        <h3 class="auction-title" style="margin-top:5px;" data-action="view-auction" data-id="${escapeHtml(a.id)}">${escapeHtml(a.title)}</h3>
        <div class="meta-line tabular" style="margin-top:6px;">
          <span>Starting ${formatCurrency(a.startingPrice)}</span>
          <span class="meta-sep">·</span>
          <span>${bids.length} ${bids.length === 1 ? 'bid' : 'bids'}</span>
        </div>
      </div>
      <div class="row-meta-col">
        <div class="price-label">${highest > 0 ? 'Highest Bid' : 'Starting Price'}</div>
        <div class="price-value">${formatCurrency(highest > 0 ? highest : a.startingPrice)}</div>
      </div>
      <div class="row-meta-col">
        <div class="price-label">Remaining</div>
        <div class="countdown-val ${cd.urgent ? 'countdown-urgent' : ''}" data-countdown-id="${escapeHtml(a.id)}">${escapeHtml(cd.text)}</div>
      </div>
      <div class="auction-row-actions">
        <button type="button" class="btn ${saved ? 'btn-soft' : 'btn-secondary'} btn-sm" data-action="toggle-watchlist" data-id="${escapeHtml(a.id)}">
          ${icon('heart', { size: 14, fill: saved ? 'currentColor' : 'none' })}
        </button>
        <button type="button" class="btn btn-primary btn-sm" data-action="view-auction" data-id="${escapeHtml(a.id)}">
          View Details
        </button>
      </div>
    </article>
  `;
}

/* ==========================================================================
   Auction Detail View
   ========================================================================== */

export function renderAuctionDetailView(ctx) {
  const { state, currentUser, auctionId, detailImageIdx = 0 } = ctx;
  const auction = state.auctions.find((a) => a.id === auctionId) || state.auctions[0];
  if (!auction) {
    return `
      <div class="card empty-state">
        <h3>Auction not found</h3>
        <button class="btn btn-primary" data-action="navigate" data-page="auctions">Back to Listings</button>
      </div>
    `;
  }

  const cat = state.categories.find((c) => c.id === auction.categoryId);
  const seller = state.users.find((u) => u.id === auction.sellerId);
  const status = getAuctionStatus(auction);
  const bids = getAuctionBids(state, auction.id);
  const highestBid = bids[0] || null;
  const minNext = getMinNextBid(auction, state);
  const saved = isInWatchlist(state, currentUser && currentUser.id, auction.id);
  const safeImgIdx = detailImageIdx < auction.images.length ? detailImageIdx : 0;
  const cdParts = formatCountdownParts(status === 'Upcoming' ? auction.startTime : auction.endTime);
  const userMap = new Map(state.users.map((u) => [u.id, u]));
  const userRule = currentUser
    ? state.autoBids.find((r) => r.auctionId === auction.id && r.userId === currentUser.id && r.active)
    : null;
  const settlement = state.settlements.find((s) => s.auctionId === auction.id);
  const canManage = isAdmin(currentUser) || (currentUser && currentUser.id === auction.sellerId);

  return `
    <div class="page-header">
      <div class="page-header-text">
        <button class="btn btn-ghost btn-sm" style="margin-left:-12px;margin-bottom:6px;" data-action="navigate" data-page="auctions">
          ${icon('arrow-left', { size: 15 })} Back to Auctions
        </button>
        <div class="meta-line">
          <span>${escapeHtml(cat ? cat.name : 'Uncategorized')}</span>
          <span class="meta-sep">·</span>
          <span class="mono">${escapeHtml(auction.id)}</span>
          <span class="meta-sep">·</span>
          ${renderStatusText(status)}
        </div>
        <h2 style="margin-top:6px;">${escapeHtml(auction.title)}</h2>
      </div>
      <div class="page-header-actions">
        <button class="btn ${saved ? 'btn-soft' : 'btn-secondary'}" data-action="toggle-watchlist" data-id="${escapeHtml(auction.id)}">
          ${icon('heart', { size: 16, fill: saved ? 'currentColor' : 'none' })} ${saved ? 'Saved in Watchlist' : 'Add to Watchlist'}
        </button>
        ${
          canManage && status === 'Closed' && highestBid
            ? `<button class="btn btn-primary" data-action="declare-winner" data-id="${escapeHtml(auction.id)}">${icon('award', { size: 16 })} Declare Winner</button>`
            : ''
        }
        ${
          canManage && (status === 'Active' || status === 'Upcoming')
            ? `<button class="btn btn-danger-soft" data-action="cancel-auction" data-id="${escapeHtml(auction.id)}">${icon('ban', { size: 15 })} Cancel Lot</button>`
            : ''
        }
      </div>
    </div>

    <div class="detail-layout">
      <div>
        <div class="detail-gallery-main">
          <img id="detail-main-img" src="${escapeHtml(auction.images[safeImgIdx])}" alt="${escapeHtml(auction.title)}" referrerPolicy="no-referrer" />
        </div>
        ${
          auction.images.length > 1
            ? `<div class="detail-thumbs">
                 ${auction.images
                   .map(
                     (img, idx) => `
                       <button type="button" class="thumb-btn ${idx === safeImgIdx ? 'active' : ''}" data-action="select-detail-img" data-idx="${idx}">
                         <img src="${escapeHtml(img)}" alt="Preview ${idx + 1}" referrerPolicy="no-referrer" />
                       </button>
                     `
                   )
                   .join('')}
               </div>`
            : ''
        }

        <div class="card card-pad mt-20">
          <h3 class="card-title">Lot Description</h3>
          <p class="detail-desc">${escapeHtml(auction.description)}</p>
          <div class="divider-line"></div>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px;">
            <div>
              <div class="price-label">Seller Information</div>
              <div style="display:flex;align-items:center;gap:10px;margin-top:8px;">
                <span class="avatar avatar-sm">${escapeHtml(getInitials(seller ? seller.name : 'AH'))}</span>
                <div>
                  <div class="font-semibold">${escapeHtml(seller ? seller.name : 'AuctionHub House')}</div>
                  <div class="text-muted" style="font-size:12px;">${escapeHtml(seller ? seller.title || 'Verified Seller' : 'Verified Seller')}</div>
                </div>
              </div>
            </div>
            <div>
              <div class="price-label">Auction Schedule</div>
              <div style="margin-top:8px;font-size:13px;" class="tabular">
                <div><strong>Start:</strong> ${formatDateTime(auction.startTime)}</div>
                <div><strong>End:</strong> ${formatDateTime(auction.endTime)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card card-pad">
        <div class="price-label">${status === 'Upcoming' ? 'Countdown Until Bidding Opens' : 'Live Countdown Timer'}</div>
        ${
          status === 'Active' || status === 'Upcoming'
            ? `<div class="countdown-blocks" data-detail-countdown="${escapeHtml(auction.id)}">
                 <div class="cd-unit"><span class="cd-num" data-cd="d">${String(cdParts.days).padStart(2, '0')}</span><span class="cd-label">Days</span></div>
                 <div class="cd-unit"><span class="cd-num" data-cd="h">${String(cdParts.hours).padStart(2, '0')}</span><span class="cd-label">Hours</span></div>
                 <div class="cd-unit"><span class="cd-num" data-cd="m">${String(cdParts.minutes).padStart(2, '0')}</span><span class="cd-label">Minutes</span></div>
                 <div class="cd-unit"><span class="cd-num" data-cd="s">${String(cdParts.seconds).padStart(2, '0')}</span><span class="cd-label">Seconds</span></div>
               </div>`
            : `<div style="margin-top:8px;font-size:16px;font-weight:700;">${renderStatusText(status)}</div>`
        }

        <div class="detail-stats-strip">
          <div>
            <div class="price-label">Starting Price</div>
            <div class="price-value">${formatCurrency(auction.startingPrice)}</div>
          </div>
          <div>
            <div class="price-label">Current Highest Bid</div>
            <div class="price-value text-purple">${highestBid ? formatCurrency(highestBid.amount) : 'No bids yet'}</div>
          </div>
          <div>
            <div class="price-label">Minimum Next Bid</div>
            <div class="mono font-semibold" style="font-size:16px;margin-top:2px;">${formatCurrency(minNext)}</div>
          </div>
          <div>
            <div class="price-label">Total Bids</div>
            <div class="mono font-semibold" style="font-size:16px;margin-top:2px;">${bids.length}</div>
          </div>
        </div>

        ${
          auction.reservePrice
            ? `<div class="meta-line mb-20" style="font-size:12.5px;">
                 <span>Reserve Price: <strong class="mono">${formatCurrency(auction.reservePrice)}</strong></span>
                 <span class="meta-sep">·</span>
                 <span class="${(highestBid?.amount || 0) >= auction.reservePrice ? 'text-success font-semibold' : 'text-warning font-semibold'}">
                   ${(highestBid?.amount || 0) >= auction.reservePrice ? 'Reserve met' : 'Reserve not yet met'}
                 </span>
               </div>`
            : ''
        }

        ${
          settlement
            ? `<div class="demo-notice mb-20">
                 ${icon('trophy', { size: 17 })}
                 <div>
                   <strong>Winner Declared:</strong> ${escapeHtml(userMap.get(settlement.winnerId)?.name || 'Bidder')} at ${formatCurrency(settlement.winningBid)}<br/>
                   <span class="text-muted">${escapeHtml(settlement.paymentStatus)} · ${escapeHtml(settlement.deliveryStatus)}</span>
                 </div>
               </div>`
            : ''
        }

        <div class="bid-box">
          <div class="bid-calc-note">
            <span style="display:inline-flex;align-items:center;gap:6px;">${icon('calculator', { size: 15 })} Bid Increment Calculator</span>
            <span class="mono font-semibold">+${formatCurrency(auction.minIncrement)} → Min ${formatCurrency(minNext)}</span>
          </div>

          ${
            status === 'Active'
              ? currentUser
                ? `
                  <form id="place-bid-form" data-auction-id="${escapeHtml(auction.id)}">
                    <label class="form-label" for="bid-amount-input" style="display:block;margin-bottom:6px;">Your Bid Amount (USD)</label>
                    <div class="bid-input-row">
                      <input id="bid-amount-input" name="amount" type="number" class="form-control mono" min="${minNext}" step="1" value="${minNext}" required />
                      <button type="submit" class="btn btn-primary">${icon('gavel', { size: 16 })} Place Bid</button>
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                      <button type="button" class="btn btn-secondary btn-sm" data-action="quick-bid-fill" data-amount="${minNext}">Min (${formatCurrency(minNext)})</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-action="quick-bid-fill" data-amount="${minNext + auction.minIncrement}">+${formatCurrency(auction.minIncrement)}</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-action="quick-bid-fill" data-amount="${minNext + auction.minIncrement * 3}">+${formatCurrency(auction.minIncrement * 3)}</button>
                    </div>
                    <div id="bid-error-msg" class="form-error" style="margin-top:8px;display:none;"></div>
                  </form>

                  <div class="divider-line"></div>

                  <form id="auto-bid-form" data-auction-id="${escapeHtml(auction.id)}">
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
                      <label class="form-label" style="display:inline-flex;align-items:center;gap:6px;">
                        ${icon('shield-check', { size: 15 })} Simulated Auto-Bid Limit
                      </label>
                      ${userRule ? `<span class="text-success font-semibold" style="font-size:12px;">Active up to ${formatCurrency(userRule.maxAmount)}</span>` : ''}
                    </div>
                    <div class="form-grid" style="gap:10px;">
                      <div class="form-group">
                        <input name="maxAmount" type="number" class="form-control mono" min="${minNext}" placeholder="Max bid $" value="${userRule ? userRule.maxAmount : minNext + auction.minIncrement * 4}" required />
                      </div>
                      <div class="form-group">
                        <input name="increment" type="number" class="form-control mono" min="${auction.minIncrement}" placeholder="Step $" value="${userRule ? userRule.increment : auction.minIncrement}" required />
                      </div>
                    </div>
                    <button type="submit" class="btn btn-soft btn-sm btn-block" style="margin-top:10px;">
                      ${userRule ? 'Update Auto-Bid Limit' : 'Enable Auto-Bid'}
                    </button>
                  </form>
                `
                : `
                  <div class="demo-notice">
                    ${icon('lock', { size: 16 })}
                    <span>Sign in with a demo account to place bids or enable automatic proxy bidding.</span>
                  </div>
                  <button class="btn btn-primary btn-block" data-action="navigate" data-page="auth">
                    ${icon('log-in', { size: 16 })} Sign In to Bid
                  </button>
                `
              : `<div class="demo-notice">
                   ${icon('info', { size: 16 })}
                   <span>Bidding is unavailable because this auction is currently <strong>${escapeHtml(status)}</strong>.</span>
                 </div>`
          }
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Bid History</h3>
          <p class="card-subtitle">${bids.length} total recorded ${bids.length === 1 ? 'bid' : 'bids'} ordered highest first.</p>
        </div>
      </div>
      ${
        bids.length === 0
          ? `<div class="empty-state" style="padding:36px 20px;">
               <span class="empty-icon">${icon('gavel', { size: 22 })}</span>
               <h3>No bids yet on this lot</h3>
               <p>Be the first to place a qualifying bid starting at ${formatCurrency(auction.startingPrice)}.</p>
             </div>`
          : `<div class="table-wrap">
               <table class="data-table">
                 <thead>
                   <tr>
                     <th>Bid ID</th>
                     <th>Bidder</th>
                     <th class="num">Amount</th>
                     <th>Method</th>
                     <th>Date & Time</th>
                     <th>Status</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${bids
                     .map((b) => {
                       const usr = userMap.get(b.userId);
                       return `
                         <tr>
                           <td class="mono">${escapeHtml(b.id)}</td>
                           <td class="font-semibold">${escapeHtml(usr ? usr.name : 'Unknown')}</td>
                           <td class="num mono font-semibold">${formatCurrency(b.amount)}</td>
                           <td class="text-muted">${b.isAutoBid ? 'Auto-Bid' : 'Manual'}</td>
                           <td class="text-muted tabular">${formatDateTime(b.timestamp)}</td>
                           <td>${renderStatusText(b.status)}</td>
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
}

/* ==========================================================================
   Create Auction — 4-Step Wizard
   ========================================================================== */

export function createDefaultAuctionDraft(categories) {
  const start = new Date(Date.now() + 10 * 60 * 1000);
  const end = new Date(Date.now() + 3 * 24 * 3600 * 1000);
  const toLocalInput = (d) => {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  return {
    title: '',
    description: '',
    categoryId: categories[0]?.id || '',
    images: [],
    startingPrice: '1000',
    minIncrement: '50',
    reservePrice: '',
    startTime: toLocalInput(start),
    endTime: toLocalInput(end),
  };
}

export function computeDurationLabel(startIso, endIso) {
  const diff = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (!Number.isFinite(diff) || diff <= 0) return 'Invalid range';
  const totalHours = Math.floor(diff / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const mins = Math.floor((diff % 3600000) / 60000);
  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0 && days === 0) parts.push(`${mins}m`);
  return parts.join(' ') || 'Less than 1m';
}

export function renderCreateAuctionView(ctx) {
  const { state, currentUser, wizardStep = 1, auctionDraft, wizardError = '' } = ctx;

  if (!currentUser) {
    return `
      <div class="page-header">
        <div class="page-header-text">
          <h2>Create Auction</h2>
          <p class="page-subtitle">Publish a new lot through our guided four-step listing wizard.</p>
        </div>
      </div>
      <div class="card empty-state">
        <span class="empty-icon">${icon('lock', { size: 22 })}</span>
        <h3>Sign in to publish an auction</h3>
        <p>Use a demo collector or administrator account to list new items for live bidding.</p>
        <button class="btn btn-primary" data-action="navigate" data-page="auth">Sign In</button>
      </div>
    `;
  }

  const steps = [
    { num: 1, title: 'Basic Information', sub: 'Title, category & photos' },
    { num: 2, title: 'Pricing', sub: 'Starting bid & increment' },
    { num: 3, title: 'Schedule', sub: 'Start, end & duration' },
    { num: 4, title: 'Review & Publish', sub: 'Confirm & launch lot' },
  ];

  const catName = state.categories.find((c) => c.id === auctionDraft.categoryId)?.name || '—';
  const durationLabel = computeDurationLabel(auctionDraft.startTime, auctionDraft.endTime);

  return `
    <div class="page-header">
      <div class="page-header-text">
        <h2>Create Auction</h2>
        <p class="page-subtitle">Complete all four steps to publish your listing immediately to AuctionHub.</p>
      </div>
    </div>

    <div class="wizard-steps">
      ${steps
        .map(
          (s) => `
            <button type="button" class="wizard-step ${wizardStep === s.num ? 'active' : wizardStep > s.num ? 'done' : ''}" data-action="wizard-jump" data-step="${s.num}">
              <span class="step-num">${wizardStep > s.num ? icon('check', { size: 15 }) : s.num}</span>
              <div>
                <div class="step-title">${s.title}</div>
                <div class="step-sub">${s.sub}</div>
              </div>
            </button>
          `
        )
        .join('')}
    </div>

    <div class="card">
      <div class="card-pad">
        ${wizardError ? `<div class="demo-notice mb-20" style="background:var(--danger-soft);color:var(--danger);">${icon('alert-triangle', { size: 16 })}<span>${escapeHtml(wizardError)}</span></div>` : ''}

        ${
          wizardStep === 1
            ? `
              <h3 class="card-title mb-20">Step 1: Basic Information</h3>
              <div class="form-grid">
                <div class="form-group full">
                  <label class="form-label" for="draft-title">Product Name <span class="req">*</span></label>
                  <input id="draft-title" data-draft-field="title" type="text" class="form-control" placeholder="e.g. Signed Mid-Century Architectural Print" value="${escapeHtml(auctionDraft.title)}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="draft-category">Category <span class="req">*</span></label>
                  <select id="draft-category" data-draft-field="categoryId" class="form-control">
                    ${state.categories
                      .map((c) => `<option value="${escapeHtml(c.id)}" ${auctionDraft.categoryId === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
                      .join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Seller Account</label>
                  <input type="text" class="form-control" value="${escapeHtml(currentUser.name)}" disabled />
                </div>
                <div class="form-group full">
                  <label class="form-label" for="draft-desc">Product Description <span class="req">*</span></label>
                  <textarea id="draft-desc" data-draft-field="description" class="form-control" placeholder="Describe provenance, condition, dimensions, and notable features...">${escapeHtml(auctionDraft.description)}</textarea>
                </div>
                <div class="form-group full">
                  <label class="form-label">Product Images (Optional — multiple previews supported)</label>
                  <label class="upload-zone" for="draft-images-input">
                    ${icon('upload', { size: 22 })}
                    <div style="font-weight:600;margin-top:8px;">Click to upload product photos</div>
                    <div class="text-muted" style="font-size:12px;margin-top:4px;">PNG, JPG, or WebP · stored locally in browser preview (max 4 images recommended)</div>
                    <input id="draft-images-input" type="file" accept="image/*" multiple class="sr-only" />
                  </label>
                  ${
                    auctionDraft.images.length
                      ? `<div class="upload-preview-grid">
                           ${auctionDraft.images
                             .map(
                               (img, idx) => `
                                 <div class="upload-preview-item">
                                   <img src="${escapeHtml(img)}" alt="Upload preview ${idx + 1}" />
                                   <button type="button" class="upload-remove-btn" data-action="remove-draft-image" data-idx="${idx}" aria-label="Remove image">
                                     ${icon('x', { size: 12 })}
                                   </button>
                                 </div>
                               `
                             )
                             .join('')}
                         </div>`
                      : ''
                  }
                </div>
              </div>
            `
            : wizardStep === 2
              ? `
                <h3 class="card-title mb-20">Step 2: Pricing & Increments</h3>
                <div class="form-grid-3">
                  <div class="form-group">
                    <label class="form-label" for="draft-start-price">Starting Price (USD) <span class="req">*</span></label>
                    <input id="draft-start-price" data-draft-field="startingPrice" type="number" min="1" step="1" class="form-control mono" value="${escapeHtml(auctionDraft.startingPrice)}" />
                    <span class="form-help">Opening bid amount.</span>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="draft-min-inc">Minimum Bid Increment (USD) <span class="req">*</span></label>
                    <input id="draft-min-inc" data-draft-field="minIncrement" type="number" min="1" step="1" class="form-control mono" value="${escapeHtml(auctionDraft.minIncrement)}" />
                    <span class="form-help">Added automatically to calculate next bid.</span>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="draft-reserve">Reserve Price (Optional)</label>
                    <input id="draft-reserve" data-draft-field="reservePrice" type="number" min="0" step="1" class="form-control mono" placeholder="Optional" value="${escapeHtml(auctionDraft.reservePrice)}" />
                    <span class="form-help">Must be greater than or equal to starting price.</span>
                  </div>
                </div>
                <div class="demo-notice mt-20">
                  ${icon('calculator', { size: 16 })}
                  <span>With your current settings, after an opening bid of <strong class="mono">${formatCurrency(auctionDraft.startingPrice || 0)}</strong>, the next minimum acceptable bid will be <strong class="mono">${formatCurrency((Number(auctionDraft.startingPrice) || 0) + (Number(auctionDraft.minIncrement) || 0))}</strong>.</span>
                </div>
              `
              : wizardStep === 3
                ? `
                  <h3 class="card-title mb-20">Step 3: Auction Schedule</h3>
                  <div class="form-grid-3">
                    <div class="form-group">
                      <label class="form-label" for="draft-start-time">Start Date & Time <span class="req">*</span></label>
                      <input id="draft-start-time" data-draft-field="startTime" type="datetime-local" class="form-control" value="${escapeHtml(auctionDraft.startTime)}" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="draft-end-time">End Date & Time <span class="req">*</span></label>
                      <input id="draft-end-time" data-draft-field="endTime" type="datetime-local" class="form-control" value="${escapeHtml(auctionDraft.endTime)}" />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Calculated Duration</label>
                      <div id="draft-duration-display" class="form-control mono" style="display:flex;align-items:center;background:var(--surface-subtle);">
                        ${escapeHtml(durationLabel)}
                      </div>
                    </div>
                  </div>
                  <div class="demo-notice mt-20">
                    ${icon('clock', { size: 16 })}
                    <span>Auction status is automatically derived from your schedule: future start times launch as <strong>Upcoming</strong>, while active windows appear immediately as <strong>Active</strong>.</span>
                  </div>
                `
                : `
                  <h3 class="card-title mb-20">Step 4: Review & Publish</h3>
                  <div class="review-grid">
                    <div class="review-block">
                      <div class="review-block-head">
                        <h4>Basic Information</h4>
                        <button type="button" class="btn btn-ghost btn-sm" data-action="wizard-jump" data-step="1">Edit</button>
                      </div>
                      <dl class="review-dl">
                        <div class="review-row"><dt>Product Name</dt><dd>${escapeHtml(auctionDraft.title)}</dd></div>
                        <div class="review-row"><dt>Category</dt><dd>${escapeHtml(catName)}</dd></div>
                        <div class="review-row"><dt>Images Attached</dt><dd>${auctionDraft.images.length || 'Default catalog artwork'}</dd></div>
                        <div class="review-row"><dt>Description</dt><dd style="max-width:260px;font-weight:400;">${escapeHtml(auctionDraft.description.slice(0, 120))}${auctionDraft.description.length > 120 ? '…' : ''}</dd></div>
                      </dl>
                    </div>
                    <div class="review-block">
                      <div class="review-block-head">
                        <h4>Pricing & Schedule</h4>
                        <button type="button" class="btn btn-ghost btn-sm" data-action="wizard-jump" data-step="2">Edit Pricing</button>
                      </div>
                      <dl class="review-dl">
                        <div class="review-row"><dt>Starting Price</dt><dd class="mono">${formatCurrency(auctionDraft.startingPrice)}</dd></div>
                        <div class="review-row"><dt>Min Bid Increment</dt><dd class="mono">${formatCurrency(auctionDraft.minIncrement)}</dd></div>
                        <div class="review-row"><dt>Reserve Price</dt><dd class="mono">${auctionDraft.reservePrice ? formatCurrency(auctionDraft.reservePrice) : 'None'}</dd></div>
                        <div class="review-row"><dt>Start</dt><dd>${formatDateTime(auctionDraft.startTime)}</dd></div>
                        <div class="review-row"><dt>End</dt><dd>${formatDateTime(auctionDraft.endTime)}</dd></div>
                        <div class="review-row"><dt>Duration</dt><dd class="mono">${escapeHtml(durationLabel)}</dd></div>
                      </dl>
                    </div>
                  </div>
                  ${
                    auctionDraft.images.length
                      ? `<div class="upload-preview-grid mt-20">
                           ${auctionDraft.images
                             .map((img, i) => `<div class="upload-preview-item"><img src="${escapeHtml(img)}" alt="Preview ${i + 1}" /></div>`)
                             .join('')}
                         </div>`
                      : ''
                  }
                `
        }
      </div>

      <div class="wizard-footer">
        <button type="button" class="btn btn-secondary" data-action="wizard-prev" ${wizardStep === 1 ? 'disabled' : ''}>
          ${icon('chevron-left', { size: 16 })} Previous Step
        </button>
        <div class="meta-line">Step ${wizardStep} of 4</div>
        ${
          wizardStep < 4
            ? `<button type="button" class="btn btn-primary" data-action="wizard-next">Continue ${icon('chevron-right', { size: 16 })}</button>`
            : `<button type="button" class="btn btn-primary" data-action="wizard-publish">${icon('check-circle-2', { size: 16 })} Publish Auction</button>`
        }
      </div>
    </div>
  `;
}
