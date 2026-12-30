/**
 * AuctionHub - Bidding Engine, Auto-Bid Proxy & Winner Settlement Module
 */

import { generateId } from './storage.js';
import { escapeHtml, isAdmin } from './auth.js';
import { icon } from './icons.js';

export const PAYMENT_STATUSES = [
  'Awaiting Payment',
  'Payment Pending',
  'Payment Completed',
];

export const DELIVERY_STATUSES = [
  'Processing',
  'Shipped',
  'Delivered',
];

/**
 * Format currency consistently with USD grouping.
 */
export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Format short relative or exact date-time.
 */
export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(iso) {
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return '—';
  const diff = Date.now() - d;
  if (diff < 60 * 1000) return 'Just now';
  if (diff < 3600 * 1000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400 * 1000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

/**
 * Derive authoritative auction status from schedule & manual override.
 * Preserves manually Cancelled or Sold statuses.
 */
export function getAuctionStatus(auction, nowMs = Date.now()) {
  if (!auction) return 'Closed';
  if (auction.manualStatus === 'Cancelled') return 'Cancelled';
  if (auction.manualStatus === 'Sold') return 'Sold';
  const start = new Date(auction.startTime).getTime();
  const end = new Date(auction.endTime).getTime();
  if (nowMs < start) return 'Upcoming';
  if (nowMs >= end) return 'Closed';
  return 'Active';
}

export function getStatusClass(status) {
  const key = String(status || '').toLowerCase();
  if (key.includes('active')) return 'status-active';
  if (key.includes('winning')) return 'status-winning';
  if (key.includes('won') || key.includes('sold')) return 'status-won';
  if (key.includes('completed')) return 'status-completed';
  if (key.includes('delivered')) return 'status-delivered';
  if (key.includes('upcoming')) return 'status-upcoming';
  if (key.includes('awaiting')) return 'status-awaiting';
  if (key.includes('pending')) return 'status-pending';
  if (key.includes('processing')) return 'status-processing';
  if (key.includes('placed')) return 'status-placed';
  if (key.includes('shipped')) return 'status-shipped';
  if (key.includes('closed')) return 'status-closed';
  if (key.includes('outbid')) return 'status-outbid';
  if (key.includes('lost')) return 'status-lost';
  if (key.includes('cancelled')) return 'status-cancelled';
  return 'status-info';
}

export function renderStatusText(status) {
  const s = String(status || 'Unknown');
  const cls = getStatusClass(s);
  let ico = 'info';
  if (['Active', 'Winning', 'Won', 'Sold', 'Payment Completed', 'Delivered'].includes(s)) ico = 'check-circle-2';
  else if (['Upcoming', 'Awaiting Payment', 'Payment Pending', 'Processing', 'Placed'].includes(s)) ico = 'clock';
  else if (s === 'Closed') ico = 'gavel';
  else if (s === 'Shipped') ico = 'truck';
  else if (['Outbid', 'Lost', 'Cancelled'].includes(s)) ico = 'x-circle';
  return `<span class="status-text ${cls}">${icon(ico, { size: 13 })} ${escapeHtml(s)}</span>`;
}

export function getAuctionBids(state, auctionId) {
  return state.bids
    .filter((b) => b.auctionId === auctionId)
    .sort((a, b) => b.amount - a.amount || new Date(b.timestamp) - new Date(a.timestamp));
}

export function getHighestBid(state, auctionId) {
  const list = getAuctionBids(state, auctionId);
  return list.length ? list[0] : null;
}

/**
 * Bid Increment Calculator: returns minimum next acceptable bid.
 */
export function getMinNextBid(auction, state) {
  const highest = state ? getHighestBid(state, auction.id) : null;
  const current = highest ? highest.amount : Number(auction.currentHighestBid) || 0;
  if (current <= 0) {
    return Number(auction.startingPrice) || 0;
  }
  return current + (Number(auction.minIncrement) || 1);
}

export function formatCountdownParts(targetIso, nowMs = Date.now()) {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    diff,
    days,
    hours,
    minutes,
    seconds,
    isUrgent: diff > 0 && diff < 2 * 3600 * 1000,
    compact:
      diff <= 0
        ? 'Ended'
        : days > 0
          ? `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`
          : `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`,
  };
}

export function getAuctionCountdownText(auction, nowMs = Date.now()) {
  const status = getAuctionStatus(auction, nowMs);
  if (status === 'Cancelled') return { text: 'Cancelled', urgent: false };
  if (status === 'Sold') return { text: 'Sold', urgent: false };
  if (status === 'Closed') return { text: 'Ended', urgent: false };
  if (status === 'Upcoming') {
    const parts = formatCountdownParts(auction.startTime, nowMs);
    return { text: `Starts in ${parts.compact}`, urgent: false };
  }
  const parts = formatCountdownParts(auction.endTime, nowMs);
  return { text: parts.compact, urgent: parts.isUrgent };
}

/**
 * Commit a single bid to state without yet calling saveState (so auto-bid engine can cascade cleanly).
 */
function commitBid(state, auction, user, amount, isAutoBid = false) {
  const nowIso = new Date().toISOString();

  // Previous winning bids on this auction become Outbid
  state.bids.forEach((b) => {
    if (b.auctionId === auction.id && b.status === 'Winning') {
      b.status = 'Outbid';
    }
  });

  const newBid = {
    id: generateId('BID'),
    auctionId: auction.id,
    userId: user.id,
    amount: Math.round(Number(amount)),
    timestamp: nowIso,
    status: 'Winning',
    isAutoBid: Boolean(isAutoBid),
  };

  state.bids.push(newBid);
  auction.currentHighestBid = newBid.amount;

  state.activities.unshift({
    id: generateId('ACT'),
    type: 'bid',
    text: `${user.name} placed ${isAutoBid ? 'an auto-bid of' : 'a bid of'} ${formatCurrency(newBid.amount)} on ${auction.title}`,
    timestamp: nowIso,
  });

  state.notifications.unshift({
    id: generateId('NTF'),
    title: isAutoBid ? 'Auto-bid placed' : 'New highest bid',
    message: `${user.name} bid ${formatCurrency(newBid.amount)} on ${auction.title}.`,
    timestamp: nowIso,
    read: false,
    targetPage: 'auction-detail',
    targetId: auction.id,
  });

  if (state.activities.length > 40) state.activities.length = 40;
  if (state.notifications.length > 30) state.notifications.length = 30;

  return newBid;
}

/**
 * Resolve active proxy auto-bids up to their maximum limit after a bid occurs.
 * Guarantees an automatic bid NEVER exceeds the configured maxAmount.
 */
function runAutoBidCascade(state, auction, lastBidderId) {
  const autoEvents = [];
  let safetyCounter = 0;

  while (safetyCounter < 12) {
    safetyCounter += 1;
    const minNext = getMinNextBid(auction, state);
    const eligible = state.autoBids
      .filter(
        (rule) =>
          rule.active &&
          rule.auctionId === auction.id &&
          rule.userId !== lastBidderId &&
          Number(rule.maxAmount) >= minNext
      )
      .sort((a, b) => Number(b.maxAmount) - Number(a.maxAmount));

    if (!eligible.length) break;

    const rule = eligible[0];
    const desiredIncrement = Math.max(Number(auction.minIncrement) || 1, Number(rule.increment) || 1);
    const currentHigh = Number(auction.currentHighestBid) || Number(auction.startingPrice) || 0;
    let nextBidAmount = Math.max(minNext, currentHigh + desiredIncrement);
    if (nextBidAmount > Number(rule.maxAmount)) {
      nextBidAmount = minNext; // Never exceed maxAmount
    }
    if (nextBidAmount > Number(rule.maxAmount)) {
      break;
    }

    const proxyUser = state.users.find((u) => u.id === rule.userId);
    if (!proxyUser) break;

    const created = commitBid(state, auction, proxyUser, nextBidAmount, true);
    autoEvents.push({ user: proxyUser, bid: created });
    lastBidderId = proxyUser.id;
  }

  return autoEvents;
}

export function placeBid(state, saveStateFn, { auctionId, user, amount }) {
  if (!user) {
    return { ok: false, error: 'Please sign in to place a bid on this auction.' };
  }

  const auction = state.auctions.find((a) => a.id === auctionId);
  if (!auction) {
    return { ok: false, error: 'Auction not found.' };
  }

  const status = getAuctionStatus(auction);
  if (status === 'Upcoming') {
    return { ok: false, error: 'Bidding has not started yet for this upcoming auction.' };
  }
  if (status !== 'Active') {
    return { ok: false, error: `Bids cannot be placed on ${status.toLowerCase()} auctions.` };
  }

  const numericAmount = Number(amount);
  const minNext = getMinNextBid(auction, state);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return { ok: false, error: 'Please enter a valid positive bid amount.' };
  }
  if (numericAmount < minNext) {
    return { ok: false, error: `Your bid must be at least ${formatCurrency(minNext)} (minimum next acceptable bid).` };
  }

  const created = commitBid(state, auction, user, numericAmount, false);
  const autoEvents = runAutoBidCascade(state, auction, user.id);

  saveStateFn(state, true, 'bid');

  const outbidByProxy = autoEvents.some((ev) => ev.user.id !== user.id);
  return {
    ok: true,
    bid: created,
    autoEvents,
    outbidByProxy,
  };
}

export function setAutoBidRule(state, saveStateFn, { auctionId, user, maxAmount, increment }) {
  if (!user) {
    return { ok: false, error: 'Please sign in to configure auto-bidding.' };
  }
  const auction = state.auctions.find((a) => a.id === auctionId);
  if (!auction) return { ok: false, error: 'Auction not found.' };
  const status = getAuctionStatus(auction);
  if (status !== 'Active') {
    return { ok: false, error: 'Auto-bid can only be configured for active auctions.' };
  }

  const maxVal = Number(maxAmount);
  const incVal = Number(increment) || Number(auction.minIncrement) || 1;
  const minNext = getMinNextBid(auction, state);

  if (!Number.isFinite(maxVal) || maxVal < minNext) {
    return {
      ok: false,
      error: `Maximum auto-bid limit must be at least ${formatCurrency(minNext)}.`,
    };
  }
  if (incVal < Number(auction.minIncrement)) {
    return {
      ok: false,
      error: `Increment must be at least the auction minimum increment (${formatCurrency(auction.minIncrement)}).`,
    };
  }

  const existing = state.autoBids.find((r) => r.auctionId === auctionId && r.userId === user.id);
  if (existing) {
    existing.maxAmount = Math.round(maxVal);
    existing.increment = Math.round(incVal);
    existing.active = true;
    existing.updatedAt = new Date().toISOString();
  } else {
    state.autoBids.push({
      id: generateId('AUTO'),
      auctionId,
      userId: user.id,
      maxAmount: Math.round(maxVal),
      increment: Math.round(incVal),
      active: true,
      createdAt: new Date().toISOString(),
    });
  }

  // Trigger immediately if user is not currently winning
  const highest = getHighestBid(state, auctionId);
  if (!highest || highest.userId !== user.id) {
    const startBid = Math.min(Math.round(maxVal), minNext);
    if (startBid <= Math.round(maxVal)) {
      commitBid(state, auction, user, startBid, true);
      runAutoBidCascade(state, auction, user.id);
    }
  }

  saveStateFn(state, true, 'autobid');
  return { ok: true };
}

export function toggleAutoBidRule(state, saveStateFn, ruleId, user) {
  const rule = state.autoBids.find((r) => r.id === ruleId);
  if (!rule) return { ok: false, error: 'Auto-bid rule not found.' };
  if (user && rule.userId !== user.id && !isAdmin(user)) {
    return { ok: false, error: 'You cannot modify another user’s auto-bid rule.' };
  }
  rule.active = !rule.active;
  saveStateFn(state, true, 'autobid');
  return { ok: true, active: rule.active };
}

export function deleteAutoBidRule(state, saveStateFn, ruleId, user) {
  const idx = state.autoBids.findIndex((r) => r.id === ruleId);
  if (idx === -1) return { ok: false, error: 'Auto-bid rule not found.' };
  if (user && state.autoBids[idx].userId !== user.id && !isAdmin(user)) {
    return { ok: false, error: 'You cannot remove another user’s auto-bid rule.' };
  }
  state.autoBids.splice(idx, 1);
  saveStateFn(state, true, 'autobid');
  return { ok: true };
}

/**
 * Controlled demo event generator (Simulated Real-Time Updates).
 * Clearly labelled in the UI as simulated local activity.
 */
export function triggerSimulatedBidEvent(state, saveStateFn) {
  const activeAuctions = state.auctions.filter((a) => getAuctionStatus(a) === 'Active');
  if (!activeAuctions.length) return null;

  const auction = activeAuctions[Math.floor(Math.random() * activeAuctions.length)];
  const highest = getHighestBid(state, auction.id);
  const candidates = state.users.filter((u) => u.id !== (highest && highest.userId) && u.id !== auction.sellerId);
  if (!candidates.length) return null;

  const bidder = candidates[Math.floor(Math.random() * candidates.length)];
  const minNext = getMinNextBid(auction, state);
  const bid = commitBid(state, auction, bidder, minNext, false);
  const autoEvents = runAutoBidCascade(state, auction, bidder.id);

  saveStateFn(state, true, 'sim-bid');
  return { auction, bidder, bid, autoEvents };
}

/**
 * Declare Winner for a closed eligible auction.
 */
export function declareWinner(state, saveStateFn, auctionId, actor) {
  if (!actor) return { ok: false, error: 'Please sign in first.' };
  const auction = state.auctions.find((a) => a.id === auctionId);
  if (!auction) return { ok: false, error: 'Auction not found.' };
  if (!isAdmin(actor) && auction.sellerId !== actor.id) {
    return { ok: false, error: 'Only the demo administrator or seller can declare a winner.' };
  }

  const status = getAuctionStatus(auction);
  if (status === 'Sold') return { ok: false, error: 'This auction already has a declared winner.' };
  if (status !== 'Closed') return { ok: false, error: 'Winners can only be declared for closed auctions.' };

  const highest = getHighestBid(state, auctionId);
  if (!highest) return { ok: false, error: 'This auction closed with no valid bids.' };

  const nowIso = new Date().toISOString();
  state.bids.forEach((b) => {
    if (b.auctionId === auctionId) {
      b.status = b.id === highest.id ? 'Won' : 'Lost';
    }
  });

  auction.manualStatus = 'Sold';
  auction.currentHighestBid = highest.amount;

  const settlement = {
    id: generateId('SET'),
    auctionId,
    winnerId: highest.userId,
    winningBid: highest.amount,
    declaredAt: nowIso,
    paymentStatus: 'Awaiting Payment',
    deliveryStatus: 'Processing',
    updatedAt: nowIso,
  };
  state.settlements.unshift(settlement);

  const winner = state.users.find((u) => u.id === highest.userId);
  state.activities.unshift({
    id: generateId('ACT'),
    type: 'settlement',
    text: `${winner ? winner.name : 'Winner'} declared winner of ${auction.title} at ${formatCurrency(highest.amount)}`,
    timestamp: nowIso,
  });
  state.notifications.unshift({
    id: generateId('NTF'),
    title: 'Auction winner declared',
    message: `${winner ? winner.name : 'Bidder'} won ${auction.title} for ${formatCurrency(highest.amount)}.`,
    timestamp: nowIso,
    read: false,
    targetPage: 'settlement',
  });

  saveStateFn(state, true, 'settlement');
  return { ok: true, settlement, winner };
}

export function updateSettlementStatus(state, saveStateFn, settlementId, field, value, actor) {
  if (!isAdmin(actor)) {
    return { ok: false, error: 'Demo administrator access is required to update settlement statuses.' };
  }
  const settlement = state.settlements.find((s) => s.id === settlementId);
  if (!settlement) return { ok: false, error: 'Settlement record not found.' };

  if (field === 'paymentStatus' && PAYMENT_STATUSES.includes(value)) {
    settlement.paymentStatus = value;
  } else if (field === 'deliveryStatus' && DELIVERY_STATUSES.includes(value)) {
    settlement.deliveryStatus = value;
  } else {
    return { ok: false, error: 'Invalid status selection.' };
  }

  settlement.updatedAt = new Date().toISOString();
  const auction = state.auctions.find((a) => a.id === settlement.auctionId);
  state.activities.unshift({
    id: generateId('ACT'),
    type: 'settlement',
    text: `${auction ? auction.title : settlement.auctionId} updated to ${value}`,
    timestamp: settlement.updatedAt,
  });
  saveStateFn(state, true, 'settlement');
  return { ok: true, settlement };
}

/* ==========================================================================
   Views: Bid Management & Winning/Settlement
   ========================================================================== */

export function renderBidManagementView(ctx) {
  const { state, currentUser, bidTab = 'all', bidSearch = '' } = ctx;
  const userMap = new Map(state.users.map((u) => [u.id, u]));
  const auctionMap = new Map(state.auctions.map((a) => [a.id, a]));

  let filteredBids = [...state.bids].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (bidTab === 'my-bids') {
    filteredBids = currentUser ? filteredBids.filter((b) => b.userId === currentUser.id) : [];
  } else if (bidTab === 'winning') {
    filteredBids = filteredBids.filter((b) => b.status === 'Winning' || b.status === 'Won');
  } else if (bidTab === 'outbid') {
    filteredBids = filteredBids.filter((b) => b.status === 'Outbid' || b.status === 'Lost');
  }

  const q = bidSearch.trim().toLowerCase();
  if (q && bidTab !== 'autobids') {
    filteredBids = filteredBids.filter((b) => {
      const a = auctionMap.get(b.auctionId);
      const u = userMap.get(b.userId);
      return (
        b.id.toLowerCase().includes(q) ||
        b.auctionId.toLowerCase().includes(q) ||
        (a && a.title.toLowerCase().includes(q)) ||
        (u && u.name.toLowerCase().includes(q))
      );
    });
  }

  const totalBidVolume = state.bids.reduce((sum, b) => sum + Number(b.amount || 0), 0);
  const winningCount = state.bids.filter((b) => b.status === 'Winning' || b.status === 'Won').length;
  const outbidCount = state.bids.filter((b) => b.status === 'Outbid' || b.status === 'Lost').length;
  const activeAutoRules = state.autoBids.filter((r) => r.active).length;

  const myAutoRules = currentUser
    ? isAdmin(currentUser)
      ? state.autoBids
      : state.autoBids.filter((r) => r.userId === currentUser.id)
    : [];

  return `
    <div class="page-header">
      <div class="page-header-text">
        <h2>Bid Management</h2>
        <p class="page-subtitle">Monitor live bid activity, track winning and outbid positions, and manage proxy auto-bid limits.</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" data-action="simulate-bid-once">
          ${icon('zap', { size: 15 })} Trigger Demo Bid
        </button>
        <button class="btn btn-primary" data-action="navigate" data-page="auctions">
          ${icon('gavel', { size: 15 })} Browse Active Lots
        </button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Bids Logged</span><span class="kpi-icon">${icon('trending-up', { size: 17 })}</span></div>
        <div class="kpi-value">${state.bids.length}</div>
        <div class="kpi-meta">${formatCurrency(totalBidVolume)} cumulative bid volume</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Winning & Won</span><span class="kpi-icon success">${icon('check-circle-2', { size: 17 })}</span></div>
        <div class="kpi-value">${winningCount}</div>
        <div class="kpi-meta">Leading active or settled lots</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Outbid & Lost</span><span class="kpi-icon danger">${icon('x-circle', { size: 17 })}</span></div>
        <div class="kpi-value">${outbidCount}</div>
        <div class="kpi-meta">Superseded by higher bids</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Active Auto-Bid Rules</span><span class="kpi-icon warning">${icon('shield-check', { size: 17 })}</span></div>
        <div class="kpi-value">${activeAutoRules}</div>
        <div class="kpi-meta">Strictly capped at max limits</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header" style="flex-wrap:wrap;gap:14px;">
        <div class="segmented-tabs" role="tablist">
          <button class="seg-btn ${bidTab === 'all' ? 'active' : ''}" data-action="set-bid-tab" data-tab="all">All Bids</button>
          <button class="seg-btn ${bidTab === 'my-bids' ? 'active' : ''}" data-action="set-bid-tab" data-tab="my-bids">My Bids</button>
          <button class="seg-btn ${bidTab === 'winning' ? 'active' : ''}" data-action="set-bid-tab" data-tab="winning">Winning Bids</button>
          <button class="seg-btn ${bidTab === 'outbid' ? 'active' : ''}" data-action="set-bid-tab" data-tab="outbid">Outbid Bids</button>
          <button class="seg-btn ${bidTab === 'autobids' ? 'active' : ''}" data-action="set-bid-tab" data-tab="autobids">Auto-Bid Rules</button>
        </div>

        ${
          bidTab !== 'autobids'
            ? `<div style="position:relative;min-width:240px;">
                 <input type="text" id="bid-search-input" class="form-control" style="height:36px;" placeholder="Filter by lot, bidder, or ID..." value="${escapeHtml(bidSearch)}" />
               </div>`
            : ''
        }
      </div>

      ${
        bidTab === 'autobids'
          ? renderAutoBidsTable(myAutoRules, currentUser, auctionMap, userMap)
          : !currentUser && bidTab === 'my-bids'
            ? `<div class="empty-state">
                 <span class="empty-icon">${icon('lock', { size: 22 })}</span>
                 <h3>Sign in to view your bids</h3>
                 <p>Log in with a demo collector account to track your active, winning, and outbid history.</p>
                 <button class="btn btn-primary" data-action="navigate" data-page="auth">Sign In</button>
               </div>`
            : filteredBids.length === 0
              ? `<div class="empty-state">
                   <span class="empty-icon">${icon('gavel', { size: 22 })}</span>
                   <h3>No matching bids found</h3>
                   <p>Try switching tabs or clearing your search filter, or place a bid on an active auction.</p>
                   <button class="btn btn-secondary" data-action="navigate" data-page="auctions">Explore Auctions</button>
                 </div>`
              : `<div class="table-wrap">
                   <table class="data-table">
                     <thead>
                       <tr>
                         <th>Bid ID</th>
                         <th>Auction Reference</th>
                         <th>Bidder</th>
                         <th class="num">Bid Amount</th>
                         <th>Type</th>
                         <th>Date & Time</th>
                         <th>Status</th>
                       </tr>
                     </thead>
                     <tbody>
                       ${filteredBids
                         .map((b) => {
                           const auc = auctionMap.get(b.auctionId);
                           const usr = userMap.get(b.userId);
                           return `
                             <tr>
                               <td class="mono">${escapeHtml(b.id)}</td>
                               <td>
                                 <button class="table-link" data-action="view-auction" data-id="${escapeHtml(b.auctionId)}">
                                   ${escapeHtml(auc ? auc.title : b.auctionId)}
                                 </button>
                                 <div class="meta-line" style="font-size:11.5px;">
                                   <span class="mono">${escapeHtml(b.auctionId)}</span>
                                 </div>
                               </td>
                               <td>${escapeHtml(usr ? usr.name : 'Unknown Bidder')}</td>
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

function renderAutoBidsTable(rules, currentUser, auctionMap, userMap) {
  if (!currentUser) {
    return `
      <div class="empty-state">
        <span class="empty-icon">${icon('shield-check', { size: 22 })}</span>
        <h3>Sign in to manage Auto-Bid rules</h3>
        <p>Set maximum bid limits on active auctions so AuctionHub automatically counter-bids without exceeding your cap.</p>
        <button class="btn btn-primary" data-action="navigate" data-page="auth">Sign In</button>
      </div>
    `;
  }
  if (!rules.length) {
    return `
      <div class="empty-state">
        <span class="empty-icon">${icon('calculator', { size: 22 })}</span>
        <h3>No auto-bid rules configured</h3>
        <p>Open any active auction detail page to configure a proxy maximum bid limit and increment.</p>
        <button class="btn btn-primary" data-action="navigate" data-page="auctions">Open Active Auctions</button>
      </div>
    `;
  }
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Auction</th>
            <th>Bidder</th>
            <th class="num">Current High</th>
            <th class="num">Max Limit</th>
            <th class="num">Increment</th>
            <th>Rule Status</th>
            <th class="num">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${rules
            .map((r) => {
              const auc = auctionMap.get(r.auctionId);
              const usr = userMap.get(r.userId);
              return `
                <tr>
                  <td>
                    <button class="table-link" data-action="view-auction" data-id="${escapeHtml(r.auctionId)}">
                      ${escapeHtml(auc ? auc.title : r.auctionId)}
                    </button>
                  </td>
                  <td>${escapeHtml(usr ? usr.name : 'Unknown')}</td>
                  <td class="num mono">${auc ? formatCurrency(auc.currentHighestBid || auc.startingPrice) : '—'}</td>
                  <td class="num mono font-semibold">${formatCurrency(r.maxAmount)}</td>
                  <td class="num mono">${formatCurrency(r.increment)}</td>
                  <td>${renderStatusText(r.active ? 'Active' : 'Cancelled')}</td>
                  <td class="num">
                    <div style="display:inline-flex;gap:6px;">
                      <button class="btn btn-secondary btn-sm" data-action="toggle-autobid" data-id="${escapeHtml(r.id)}">
                        ${r.active ? 'Pause' : 'Resume'}
                      </button>
                      <button class="btn btn-danger-soft btn-sm" data-action="delete-autobid" data-id="${escapeHtml(r.id)}">
                        ${icon('trash-2', { size: 14 })}
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

export function renderSettlementView(ctx) {
  const { state, currentUser } = ctx;
  const admin = isAdmin(currentUser);
  const userMap = new Map(state.users.map((u) => [u.id, u]));
  const auctionMap = new Map(state.auctions.map((a) => [a.id, a]));

  const eligibleClosed = state.auctions.filter(
    (a) => getAuctionStatus(a) === 'Closed' && getHighestBid(state, a.id)
  );
  const settledRevenue = state.settlements.reduce((sum, s) => sum + Number(s.winningBid || 0), 0);
  const completedPayments = state.settlements.filter((s) => s.paymentStatus === 'Payment Completed').length;
  const deliveredCount = state.settlements.filter((s) => s.deliveryStatus === 'Delivered').length;

  return `
    <div class="page-header">
      <div class="page-header-text">
        <h2>Winning & Settlement</h2>
        <p class="page-subtitle">Declare winners for closed auctions and coordinate simulated payment and fulfillment statuses.</p>
      </div>
      ${
        !admin
          ? `<div class="inline-note">${icon('info', { size: 15 })} Sign in as Demo Admin (admin@auctionhub.demo) to update settlement statuses.</div>`
          : `<div class="inline-note text-purple font-semibold">${icon('shield-check', { size: 15 })} Demo Admin controls enabled</div>`
      }
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Awaiting Winner</span><span class="kpi-icon warning">${icon('clock', { size: 17 })}</span></div>
        <div class="kpi-value">${eligibleClosed.length}</div>
        <div class="kpi-meta">Closed lots with valid bids</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Settled Lots</span><span class="kpi-icon">${icon('trophy', { size: 17 })}</span></div>
        <div class="kpi-value">${state.settlements.length}</div>
        <div class="kpi-meta">${formatCurrency(settledRevenue)} total award value</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Payments Completed</span><span class="kpi-icon success">${icon('credit-card', { size: 17 })}</span></div>
        <div class="kpi-value">${completedPayments}</div>
        <div class="kpi-meta">Simulated ledger only</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Delivered Orders</span><span class="kpi-icon success">${icon('truck', { size: 17 })}</span></div>
        <div class="kpi-value">${deliveredCount}</div>
        <div class="kpi-meta">Completed handoffs</div>
      </div>
    </div>

    <div class="card mb-24">
      <div class="card-header">
        <div>
          <h3 class="card-title">Eligible Closed Auctions</h3>
          <p class="card-subtitle">Auctions whose end time has passed with at least one valid bid ready for winner declaration.</p>
        </div>
      </div>
      ${
        eligibleClosed.length === 0
          ? `<div class="empty-state" style="padding:36px 20px;">
               <span class="empty-icon">${icon('check-circle-2', { size: 22 })}</span>
               <h3>All closed auctions settled</h3>
               <p>No ended auctions are waiting for winner declaration right now.</p>
             </div>`
          : `<div class="table-wrap">
               <table class="data-table">
                 <thead>
                   <tr>
                     <th>Auction</th>
                     <th>Highest Bidder</th>
                     <th class="num">Winning Bid</th>
                     <th class="num">Bids</th>
                     <th>Ended</th>
                     <th class="num">Action</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${eligibleClosed
                     .map((a) => {
                       const top = getHighestBid(state, a.id);
                       const bidder = top ? userMap.get(top.userId) : null;
                       const bidCount = getAuctionBids(state, a.id).length;
                       const canDeclare = admin || (currentUser && currentUser.id === a.sellerId);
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
                           <td>${escapeHtml(bidder ? bidder.name : '—')}</td>
                           <td class="num mono font-semibold">${top ? formatCurrency(top.amount) : '—'}</td>
                           <td class="num mono">${bidCount}</td>
                           <td class="text-muted tabular">${formatDateTime(a.endTime)}</td>
                           <td class="num">
                             <button class="btn btn-primary btn-sm" data-action="declare-winner" data-id="${escapeHtml(a.id)}" ${canDeclare ? '' : 'disabled title="Sign in as Demo Admin or Seller"'}>
                               ${icon('award', { size: 14 })} Declare Winner
                             </button>
                           </td>
                         </tr>
                       `;
                     })
                     .join('')}
                 </tbody>
               </table>
             </div>`
      }
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Settlement Records</h3>
          <p class="card-subtitle">No real financial transactions or payment gateways are processed.</p>
        </div>
      </div>
      ${
        state.settlements.length === 0
          ? `<div class="empty-state"><p>No winners have been declared yet.</p></div>`
          : `<div class="table-wrap">
               <table class="data-table">
                 <thead>
                   <tr>
                     <th>Settlement ID</th>
                     <th>Auction</th>
                     <th>Winner</th>
                     <th class="num">Winning Bid</th>
                     <th>Payment Status</th>
                     <th>Delivery Status</th>
                   </tr>
                 </thead>
                 <tbody>
                   ${state.settlements
                     .map((s) => {
                       const auc = auctionMap.get(s.auctionId);
                       const winner = userMap.get(s.winnerId);
                       return `
                         <tr>
                           <td class="mono">${escapeHtml(s.id)}</td>
                           <td>
                             <button class="table-link" data-action="view-auction" data-id="${escapeHtml(s.auctionId)}">
                               ${escapeHtml(auc ? auc.title : s.auctionId)}
                             </button>
                             <div class="text-muted" style="font-size:11.5px;">Declared ${formatDateTime(s.declaredAt)}</div>
                           </td>
                           <td>
                             <div class="font-semibold">${escapeHtml(winner ? winner.name : 'Unknown')}</div>
                             <div class="text-muted" style="font-size:11.5px;">${escapeHtml(winner ? winner.email : '')}</div>
                           </td>
                           <td class="num mono font-semibold">${formatCurrency(s.winningBid)}</td>
                           <td>
                             ${
                               admin
                                 ? `<select class="status-select" data-action="update-settlement" data-id="${escapeHtml(s.id)}" data-field="paymentStatus">
                                      ${PAYMENT_STATUSES.map(
                                        (ps) => `<option value="${escapeHtml(ps)}" ${s.paymentStatus === ps ? 'selected' : ''}>${escapeHtml(ps)}</option>`
                                      ).join('')}
                                    </select>`
                                 : renderStatusText(s.paymentStatus)
                             }
                           </td>
                           <td>
                             ${
                               admin
                                 ? `<select class="status-select" data-action="update-settlement" data-id="${escapeHtml(s.id)}" data-field="deliveryStatus">
                                      ${DELIVERY_STATUSES.map(
                                        (ds) => `<option value="${escapeHtml(ds)}" ${s.deliveryStatus === ds ? 'selected' : ''}>${escapeHtml(ds)}</option>`
                                      ).join('')}
                                    </select>`
                                 : renderStatusText(s.deliveryStatus)
                             }
                           </td>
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
