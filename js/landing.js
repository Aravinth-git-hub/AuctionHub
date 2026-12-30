/**
 * AuctionHub - Premium Landing Page (Welcome Page)
 * Pure HTML5 + Vanilla JS entry screen.
 * Reuses existing read-only auction/category records without modifying any app module or data.
 */

import { escapeHtml } from './auth.js';
import { icon } from './icons.js';
import {
  formatCurrency,
  getAuctionCountdownText,
  getAuctionStatus,
  getHighestBid,
  renderStatusText,
} from './bidding.js';

const HERO_IMAGES = {
  watch: '/src/assets/images/auction_jewelry_chronograph_1798615488828.jpg',
  smartphone: '/src/assets/images/hero_modern_smartphone_1798625385238.jpg',
  artwork: '/src/assets/images/auction_art_painting_1798615487422.jpg',
  antique: '/src/assets/images/auction_antique_clock_1798615487904.jpg',
};

const CATEGORY_SHOWCASE = [
  {
    id: 'cat-art',
    name: 'Art & Collectibles',
    image: '/src/assets/images/auction_art_painting_1798615487422.jpg',
    description: 'Museum-grade paintings, limited sculptures, and signed contemporary editions.',
  },
  {
    id: 'cat-electronics',
    name: 'Electronics',
    image: '/src/assets/images/auction_electronics_camera_1798615488759.jpg',
    description: 'Precision rangefinder cameras, flagship devices, and studio audio hardware.',
  },
  {
    id: 'cat-antiques',
    name: 'Antiques',
    image: '/src/assets/images/auction_antique_clock_1798615487904.jpg',
    description: 'Authenticated clocks, celestial globes, and rare heritage collectibles.',
  },
  {
    id: 'cat-vehicles',
    name: 'Vehicles',
    image: '/src/assets/images/auction_vehicle_coupe_1798615487989.jpg',
    description: 'Restored grand touring classics and curated specialty electric mobility.',
  },
  {
    id: 'cat-jewelry',
    name: 'Jewelry',
    image: '/src/assets/images/auction_jewelry_chronograph_1798615488828.jpg',
    description: 'Mechanical chronographs, certified gemstones, and heirloom fine jewelry.',
  },
  {
    id: 'cat-realestate',
    name: 'Real Estate',
    image: '/src/assets/images/auction_realestate_villa_1798615488811.jpg',
    description: 'Architectural coastal villas, urban lofts, and signature properties.',
  },
];

let landingListenersBound = false;

function ensureLandingListeners() {
  if (landingListenersBound) return;
  landingListenersBound = true;

  document.addEventListener('click', (e) => {
    // Mobile menu toggle
    const toggleBtn = e.target.closest('[data-lp-action="toggle-menu"]');
    if (toggleBtn) {
      const nav = document.getElementById('lp-mobile-nav');
      if (nav) {
        const isOpen = nav.classList.toggle('open');
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
      }
      return;
    }

    // Close mobile menu and smooth-scroll for internal anchor links
    const anchor = e.target.closest('a[data-lp-scroll]');
    if (anchor) {
      const targetId = anchor.getAttribute('data-lp-scroll');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      const mobileNav = document.getElementById('lp-mobile-nav');
      if (mobileNav) mobileNav.classList.remove('open');
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    // Smooth scroll button ("HOW IT WORKS")
    const scrollBtn = e.target.closest('button[data-lp-scroll]');
    if (scrollBtn) {
      const targetId = scrollBtn.getAttribute('data-lp-scroll');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  });
}

export function renderLandingPage(state, currentUser) {
  ensureLandingListeners();

  const catMap = new Map(state.categories.map((c) => [c.id, c]));
  const activeAuctions = state.auctions.filter((a) => getAuctionStatus(a) === 'Active');
  const featuredAuctions = (activeAuctions.length >= 4 ? activeAuctions : state.auctions).slice(0, 4);

  // Precompute read-only lot counts per category for subtle marketplace metadata
  const catCountMap = new Map();
  state.auctions.forEach((a) => {
    catCountMap.set(a.categoryId, (catCountMap.get(a.categoryId) || 0) + 1);
  });

  // Match category IDs cleanly with existing state.categories (preserving any renamed/reordered categories)
  const categoryCards = CATEGORY_SHOWCASE.map((item) => {
    const existing = state.categories.find((c) => c.id === item.id || c.name.toLowerCase() === item.name.toLowerCase());
    const resolvedId = existing ? existing.id : item.id;
    return {
      id: resolvedId,
      name: existing ? existing.name : item.name,
      image: item.image,
      description: item.description,
      lotCount: catCountMap.get(resolvedId) || 0,
    };
  });

  // Live figure for the subtle hero Current Bid readout card (uses first active watch/featured auction read-only)
  const heroWatch = state.auctions.find((a) => a.id === 'AUC-1005') || featuredAuctions[0];
  const heroWatchBid = heroWatch ? Number(heroWatch.currentHighestBid || heroWatch.startingPrice) : 13500;

  return `
    <div class="lp-root" id="lp-home">
      <!-- Top Navigation Bar -->
      <header class="lp-header">
        <div class="lp-container lp-header-inner">
          <a href="#lp-home" class="lp-brand" data-lp-scroll="lp-home" aria-label="AuctionHub Home">
            <span class="lp-brand-logo">${icon('gavel', { size: 18 })}</span>
            <span class="lp-brand-name">AuctionHub</span>
          </a>

          <nav class="lp-nav" aria-label="Primary landing navigation">
            <a href="#lp-home" class="lp-nav-link" data-lp-scroll="lp-home">Home</a>
            <a href="#auctions" class="lp-nav-link" data-action="navigate" data-page="auctions">Explore Auctions</a>
            <a href="#lp-categories" class="lp-nav-link" data-lp-scroll="lp-categories">Categories</a>
            <a href="#lp-how" class="lp-nav-link" data-lp-scroll="lp-how">How It Works</a>
            <a href="#lp-about" class="lp-nav-link" data-lp-scroll="lp-about">About</a>
            <button type="button" class="lp-signin-btn" data-action="navigate" data-page="auth">
              ${currentUser ? 'Account' : 'Sign In'}
            </button>
          </nav>

          <button type="button" class="lp-menu-toggle" data-lp-action="toggle-menu" aria-label="Toggle menu" aria-expanded="false">
            ${icon('menu', { size: 20 })}
          </button>
        </div>

        <!-- Mobile Dropdown Navigation -->
        <div class="lp-mobile-nav" id="lp-mobile-nav">
          <a href="#lp-home" class="lp-mobile-link" data-lp-scroll="lp-home">Home</a>
          <a href="#auctions" class="lp-mobile-link" data-action="navigate" data-page="auctions">Explore Auctions</a>
          <a href="#lp-categories" class="lp-mobile-link" data-lp-scroll="lp-categories">Categories</a>
          <a href="#lp-how" class="lp-mobile-link" data-lp-scroll="lp-how">How It Works</a>
          <a href="#lp-about" class="lp-mobile-link" data-lp-scroll="lp-about">About</a>
          <button type="button" class="btn btn-primary btn-block" style="margin-top:8px;" data-action="navigate" data-page="auth">
            ${currentUser ? 'Open Account' : 'Sign In'}
          </button>
        </div>
      </header>

      <main>
        <!-- Hero Section -->
        <section class="lp-hero">
          <div class="lp-hero-grid-bg" aria-hidden="true"></div>
          <div class="lp-hero-glow lp-hero-glow-1" aria-hidden="true"></div>
          <div class="lp-hero-glow lp-hero-glow-2" aria-hidden="true"></div>

          <div class="lp-container lp-hero-grid">
            <div class="lp-hero-copy lp-anim-in">
              <div class="lp-kicker-badge">
                <span class="lp-kicker-dot" aria-hidden="true"></span>
                ${icon('sparkles', { size: 13 })}
                <span>WELCOME TO AUCTIONHUB</span>
              </div>

              <h1 class="lp-hero-title">ONLINE AUCTION PLATFORM</h1>
              <p class="lp-hero-tagline">Discover. Bid. Win.</p>

              <p class="lp-hero-desc">
                Discover exclusive items, explore exciting auctions and experience the thrill of competitive bidding. Find something special and make it yours with AuctionHub.
              </p>

              <div class="lp-hero-actions">
                <button type="button" class="btn btn-primary btn-lg lp-btn-cta" data-action="navigate" data-page="auctions">
                  <span>EXPLORE AUCTIONS</span>
                  <span class="lp-arrow-shift">${icon('arrow-up-right', { size: 17 })}</span>
                </button>
                <button type="button" class="btn btn-secondary btn-lg lp-btn-secondary" data-lp-scroll="lp-how">
                  HOW IT WORKS
                </button>
              </div>

              <div class="lp-hero-trust">
                <span class="lp-trust-item">${icon('shield-check', { size: 15 })} Verified Listings</span>
                <span class="lp-trust-sep" aria-hidden="true"></span>
                <span class="lp-trust-item">${icon('clock', { size: 15 })} Live Countdowns</span>
                <span class="lp-trust-sep" aria-hidden="true"></span>
                <span class="lp-trust-item">${icon('award', { size: 15 })} Transparent Bidding</span>
              </div>
            </div>

            <!-- Layered Floating Product Showcase -->
            <div class="lp-showcase lp-anim-in lp-anim-delay" aria-label="Featured luxury auction items">
              <div class="lp-showcase-ring" aria-hidden="true"></div>
              <div class="lp-showcase-accent" aria-hidden="true"></div>

              <div class="lp-float-card lp-float-watch" ${heroWatch ? `data-action="view-auction" data-id="${escapeHtml(heroWatch.id)}"` : ''}>
                <div class="lp-float-media">
                  <img src="${HERO_IMAGES.watch}" alt="Luxury rose-gold mechanical wristwatch" referrerPolicy="no-referrer" />
                  <span class="lp-float-tag">Featured Lot</span>
                </div>
                <div class="lp-float-meta">
                  <span class="lp-float-name">Luxury Chronograph</span>
                  <span class="lp-float-bid mono">${formatCurrency(heroWatchBid)}</span>
                </div>
              </div>

              <div class="lp-float-card lp-float-art" data-action="view-auction" data-id="AUC-1001">
                <div class="lp-float-media">
                  <img src="${HERO_IMAGES.artwork}" alt="Contemporary abstract oil painting" referrerPolicy="no-referrer" />
                </div>
                <div class="lp-float-meta">
                  <span class="lp-float-name">Abstract Canvas</span>
                  <span class="lp-float-cat">Art</span>
                </div>
              </div>

              <div class="lp-float-card lp-float-phone" data-action="filter-by-category" data-id="cat-electronics">
                <div class="lp-float-media">
                  <img src="${HERO_IMAGES.smartphone}" alt="Modern flagship titanium smartphone" referrerPolicy="no-referrer" />
                </div>
                <div class="lp-float-meta">
                  <span class="lp-float-name">Flagship Phone</span>
                  <span class="lp-float-cat">Electronics</span>
                </div>
              </div>

              <div class="lp-float-card lp-float-antique" data-action="view-auction" data-id="AUC-1003">
                <div class="lp-float-media">
                  <img src="${HERO_IMAGES.antique}" alt="Victorian antique walnut mantel clock" referrerPolicy="no-referrer" />
                </div>
                <div class="lp-float-meta">
                  <span class="lp-float-name">Victorian Clock</span>
                  <span class="lp-float-cat">Antiques</span>
                </div>
              </div>

              <div class="lp-floating-pill lp-pill-live">
                <span class="lp-live-dot" aria-hidden="true"></span>
                <span>${activeAuctions.length} Live Auctions</span>
              </div>

              <div class="lp-floating-pill lp-pill-bid">
                <span class="lp-pill-bid-label">Current Bid</span>
                <span class="lp-pill-bid-val mono">${formatCurrency(heroWatchBid)}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Statistics Section (Illustrative Marketing Figures) -->
        <section class="lp-stats-section" aria-label="Marketplace highlights">
          <div class="lp-container">
            <div class="lp-stats-grid">
              <div class="lp-stat-card">
                <div class="lp-stat-head">
                  <span class="lp-stat-icon">${icon('gavel', { size: 20 })}</span>
                  <span class="lp-stat-label">Auctions</span>
                </div>
                <span class="lp-stat-value">1,200+</span>
              </div>
              <div class="lp-stat-card">
                <div class="lp-stat-head">
                  <span class="lp-stat-icon">${icon('users', { size: 20 })}</span>
                  <span class="lp-stat-label">Collectors</span>
                </div>
                <span class="lp-stat-value">850+</span>
              </div>
              <div class="lp-stat-card">
                <div class="lp-stat-head">
                  <span class="lp-stat-icon">${icon('trending-up', { size: 20 })}</span>
                  <span class="lp-stat-label">Bids Placed</span>
                </div>
                <span class="lp-stat-value">5,000+</span>
              </div>
              <div class="lp-stat-card">
                <div class="lp-stat-head">
                  <span class="lp-stat-icon">${icon('trophy', { size: 20 })}</span>
                  <span class="lp-stat-label">Successful Auctions</span>
                </div>
                <span class="lp-stat-value">98%</span>
              </div>
            </div>
            <p class="lp-stats-note">Illustrative marketplace highlights shown for presentation. Live application data is tracked inside the Dashboard.</p>
          </div>
        </section>

        <!-- Popular Categories Section -->
        <section id="lp-categories" class="lp-section">
          <div class="lp-container">
            <div class="lp-section-head">
              <div>
                <span class="lp-section-eyebrow">CURATED DEPARTMENTS</span>
                <h2 class="lp-section-title">Explore Popular Categories</h2>
                <p class="lp-section-sub">Discover unique items across different auction categories.</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm lp-section-btn" data-action="navigate" data-page="auctions">
                <span>All Listings</span>
                <span class="lp-arrow-shift">${icon('chevron-right', { size: 15 })}</span>
              </button>
            </div>

            <div class="lp-cat-grid">
              ${categoryCards
                .map(
                  (c) => `
                    <article class="lp-cat-card" data-action="filter-by-category" data-id="${escapeHtml(c.id)}">
                      <div class="lp-cat-media">
                        <img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.name)}" referrerPolicy="no-referrer" />
                        <div class="lp-cat-scrim" aria-hidden="true"></div>
                        <span class="lp-cat-count">${c.lotCount} ${c.lotCount === 1 ? 'Listing' : 'Listings'}</span>
                      </div>
                      <div class="lp-cat-body">
                        <h3 class="lp-cat-title">${escapeHtml(c.name)}</h3>
                        <p class="lp-cat-desc">${escapeHtml(c.description)}</p>
                        <button type="button" class="lp-cat-link" data-action="filter-by-category" data-id="${escapeHtml(c.id)}">
                          <span>Explore category</span>
                          <span class="lp-arrow-shift">${icon('arrow-up-right', { size: 14 })}</span>
                        </button>
                      </div>
                    </article>
                  `
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- Featured Auctions Section (Existing Live Auction Data, Read-Only) -->
        <section id="lp-featured" class="lp-section lp-section-soft">
          <div class="lp-container">
            <div class="lp-section-head">
              <div>
                <span class="lp-section-eyebrow">LIVE &amp; TRENDING</span>
                <h2 class="lp-section-title">Featured Auctions</h2>
                <p class="lp-section-sub">Discover some of the exciting items available on AuctionHub.</p>
              </div>
              <button type="button" class="btn btn-primary btn-sm lp-section-btn" data-action="navigate" data-page="auctions">
                <span>Explore All</span>
                <span class="lp-arrow-shift">${icon('chevron-right', { size: 15 })}</span>
              </button>
            </div>

            <div class="lp-featured-grid">
              ${featuredAuctions
                .map((a) => {
                  const status = getAuctionStatus(a);
                  const topBid = getHighestBid(state, a.id);
                  const currentVal = topBid ? topBid.amount : Number(a.currentHighestBid) || Number(a.startingPrice);
                  const cd = getAuctionCountdownText(a);
                  const catName = catMap.get(a.categoryId)?.name || 'Collectibles';
                  return `
                    <article class="lp-auction-card">
                      <div class="lp-auction-media" data-action="view-auction" data-id="${escapeHtml(a.id)}">
                        <img src="${escapeHtml(a.images[0])}" alt="${escapeHtml(a.title)}" referrerPolicy="no-referrer" />
                        <span class="lp-auction-cat-chip">${escapeHtml(catName)}</span>
                      </div>
                      <div class="lp-auction-body">
                        <div class="lp-auction-status-row">
                          ${renderStatusText(status)}
                          <span class="lp-auction-id mono">${escapeHtml(a.id)}</span>
                        </div>
                        <h3 class="lp-auction-title" data-action="view-auction" data-id="${escapeHtml(a.id)}">${escapeHtml(a.title)}</h3>
                        <div class="lp-auction-metrics">
                          <div>
                            <span class="price-label">${topBid || a.currentHighestBid > 0 ? 'Current Bid' : 'Starting Price'}</span>
                            <div class="price-value lp-price-val mono">${formatCurrency(currentVal)}</div>
                          </div>
                          <div style="text-align:right;">
                            <span class="price-label">Time Left</span>
                            <div class="countdown-val ${cd.urgent ? 'countdown-urgent' : ''}" data-countdown-id="${escapeHtml(a.id)}">${escapeHtml(cd.text)}</div>
                          </div>
                        </div>
                        <button type="button" class="btn btn-soft btn-sm btn-block lp-view-btn" data-action="view-auction" data-id="${escapeHtml(a.id)}">
                          <span>View Auction</span>
                          <span class="lp-arrow-shift">${icon('arrow-up-right', { size: 14 })}</span>
                        </button>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          </div>
        </section>

        <!-- How It Works Section -->
        <section id="lp-how" class="lp-section">
          <div class="lp-container">
            <div class="lp-section-head lp-section-head-center">
              <div>
                <span class="lp-section-eyebrow">SIMPLE PROCESS</span>
                <h2 class="lp-section-title">How AuctionHub Works</h2>
                <p class="lp-section-sub">Start discovering and winning curated auctions in four simple steps.</p>
              </div>
            </div>

            <div class="lp-steps-wrap">
              <div class="lp-steps-line" aria-hidden="true"></div>
              <div class="lp-steps-grid">
                <div class="lp-step-card">
                  <div class="lp-step-top">
                    <span class="lp-step-icon">${icon('user-circle', { size: 22 })}</span>
                    <span class="lp-step-num">01</span>
                  </div>
                  <h3 class="lp-step-title">Join</h3>
                  <p class="lp-step-desc">Create your account and become part of AuctionHub.</p>
                </div>

                <div class="lp-step-card">
                  <div class="lp-step-top">
                    <span class="lp-step-icon">${icon('search', { size: 22 })}</span>
                    <span class="lp-step-num">02</span>
                  </div>
                  <h3 class="lp-step-title">Discover</h3>
                  <p class="lp-step-desc">Explore interesting products and available auctions.</p>
                </div>

                <div class="lp-step-card">
                  <div class="lp-step-top">
                    <span class="lp-step-icon">${icon('gavel', { size: 22 })}</span>
                    <span class="lp-step-num">03</span>
                  </div>
                  <h3 class="lp-step-title">Place Bids</h3>
                  <p class="lp-step-desc">Place competitive bids on your favourite items.</p>
                </div>

                <div class="lp-step-card">
                  <div class="lp-step-top">
                    <span class="lp-step-icon">${icon('trophy', { size: 22 })}</span>
                    <span class="lp-step-num">04</span>
                  </div>
                  <h3 class="lp-step-title">Win</h3>
                  <p class="lp-step-desc">Win auctions and proceed with the settlement process.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- About / Call to Action Section -->
        <section id="lp-about" class="lp-cta-section">
          <div class="lp-container">
            <div class="lp-cta-banner">
              <div class="lp-cta-orb lp-cta-orb-1" aria-hidden="true"></div>
              <div class="lp-cta-orb lp-cta-orb-2" aria-hidden="true"></div>
              <div class="lp-cta-copy">
                <p class="lp-cta-eyebrow">ABOUT AUCTIONHUB</p>
                <h2 class="lp-cta-title">Ready to Discover Your Next Great Find?</h2>
                <p class="lp-cta-desc">
                  Explore exciting auctions and experience the thrill of bidding with AuctionHub. Built to bring transparent listings, smart bidding, and smooth settlement tracking into one refined marketplace.
                </p>
              </div>
              <div class="lp-cta-actions">
                <button type="button" class="lp-cta-btn" data-action="navigate" data-page="auctions">
                  <span>EXPLORE AUCTIONS</span>
                  <span class="lp-arrow-shift">${icon('arrow-up-right', { size: 17 })}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <!-- Footer -->
      <footer class="lp-footer">
        <div class="lp-container lp-footer-grid">
          <div class="lp-footer-brand">
            <a href="#lp-home" class="lp-brand" data-lp-scroll="lp-home">
              <span class="lp-brand-logo">${icon('gavel', { size: 16 })}</span>
              <span class="lp-brand-name">AuctionHub</span>
            </a>
            <p class="lp-footer-desc">
              Discover. Bid. Win. A modern online auction marketplace uniting collectors and administrators in one trusted experience.
            </p>
          </div>

          <div class="lp-footer-nav">
            <a href="#lp-home" data-lp-scroll="lp-home">Home</a>
            <a href="#auctions" data-action="navigate" data-page="auctions">Explore Auctions</a>
            <a href="#lp-categories" data-lp-scroll="lp-categories">Categories</a>
            <a href="#lp-how" data-lp-scroll="lp-how">How It Works</a>
            <a href="#lp-about" data-lp-scroll="lp-about">About</a>
          </div>
        </div>
        <div class="lp-container lp-footer-bottom">
          <span>© 2026 AuctionHub. All rights reserved.</span>
          <span>Bid Smart. Win Big.</span>
        </div>
      </footer>
    </div>
  `;
}
