# AuctionHub — Online Auction Management Platform

**Tagline:** *Bid Smart. Win Big.*

AuctionHub is a complete, responsive, frontend-only online auction management platform built for web development internship evaluation using **HTML5**, **CSS3**, **Vanilla JavaScript**, **LocalStorage**, **Chart.js**, **Lucide Icons**, and **jsPDF**.

---

## Objectives

- Deliver a complete multi-module SaaS auction management application without relying on frontend frameworks (no React, Vue, or Angular) or backend servers.
- Demonstrate clean modular JavaScript architecture with persistent client-side data management via LocalStorage.
- Implement real interactive bidding logic, proxy auto-bidding with strict maximum limits, winner declaration, settlement tracking, category CRUD with safe deletion, and live analytics exports.

---

## Technologies Used

- **HTML5** — Semantic structure and accessible landmarks.
- **CSS3** — Custom design tokens, responsive CSS Grid/Flexbox layouts, light and dark themes, tabular numeric typography.
- **Vanilla JavaScript (ES Modules)** — State management, routing, countdown timers, form validation, bidding engine, and DOM rendering.
- **LocalStorage** — Persistent client-side storage for users, sessions, auctions, bids, auto-bid rules, watchlists, settlements, notifications, and theme preference.
- **Chart.js** — Interactive revenue, status, monthly, and category analytics charts.
- **Lucide** — Consistent crisp vector iconography bundled locally.
- **jsPDF + jspdf-autotable** — Client-side PDF report generation alongside valid CSV export.

---

## Implemented Modules (10/10)

1. **Dashboard** — Dynamic KPIs (Total, Active, Upcoming, Closed Auctions, Total Bids, Settled Revenue, Users), Revenue Trend Chart, Status Overview Doughnut, Monthly Statistics Bar Chart, Category Breakdown, Top Performing Auctions table, Recent Auction Activities, and Recent Bidding Activities.
2. **Create Auction (4-Step Wizard)** — Basic Information with multi-image FileReader previews, Pricing (starting price, minimum increment, optional reserve), Schedule (date range validation & auto-calculated duration), and Review & Publish with jump-to-edit controls.
3. **Auction Listing** — Responsive Grid & List view toggle, live search, category filter, status filter, min/max price filters, sorting (Ending Soon, Highest Bid, Newest), live countdown timers, and Watchlist actions.
4. **Auction Detail** — Large image gallery with thumbnails, description, seller info, schedule, live 4-block countdown timer, bid increment calculator, manual Place Bid form, Auto-Bid limit form, Watchlist toggle, complete bid history table, and seller/admin controls.
5. **Bid Management** — All Bids, My Bids, Winning Bids, Outbid Bids, and Auto-Bid Rules tabs, search filtering, cumulative bid volume KPIs, and full bid validation.
6. **Winning & Settlement** — Lists closed eligible auctions for Winner Declaration (`Sold`), marks winning/losing bids automatically, and lets the demo administrator update Payment Status (`Awaiting Payment`, `Payment Pending`, `Payment Completed`) and Delivery Status (`Processing`, `Shipped`, `Delivered`).
7. **Category Management** — Initial 6 categories (`Art & Collectibles`, `Electronics`, `Antiques`, `Vehicles`, `Jewelry`, `Real Estate`) with live auction counts, search, Add/Edit modals with icon picker, and safe Delete with reassignment guard when auctions exist.
8. **User Dashboard** — Personal Overview, My Active Bids, My Winning Bids, My Lost/Outbid Bids, My Won Items, My Watchlist, My Selling History, and My Auction Listings.
9. **Reports & Analytics** — Six tabbed reports (Auction Performance, Bid Activity, Revenue, Category-wise, Monthly Auction, Winning Auction), date range filtering, interactive Chart.js visualizations, CSV download, and PDF export.
10. **Login / Register** — Demo authentication with validation, password confirmation, persistent LocalStorage session, logout, and one-click Demo Admin & Demo Collector sign-in options.

### Bonus Features

- **Simulated Real-Time Updates:** Toggle *"Demo Live"* in the top bar (or click *"Simulate Bid Event"*) to generate controlled local rival bid events.
- **Proxy Auto-Bid Engine:** Automatically places counter-bids up to each user's configured maximum limit without ever exceeding it.
- **Watchlist:** Persistent saved auctions synced across listings, detail views, and the User Dashboard.
- **Bid Increment Calculator:** Automatically computes and displays the minimum next acceptable bid.
- **Live Countdown Timers:** Accurate per-second countdowns that survive page refreshes and automatically close auctions when time expires.
- **Dark Mode:** Persistent light/dark theme toggle in the top bar covering all pages, tables, forms, modals, and charts.
- **Reset Demo Data:** One-click reset with confirmation modal to restore the seeded sample dataset.

---

## Project Structure

```text
AuctionHub/
├── index.html          # Semantic HTML5 shell
├── css/
│   └── style.css       # Complete CSS3 design system (light/dark + responsive)
├── js/
│   ├── app.js          # App orchestrator, router, dashboard, user hub, events
│   ├── auctions.js     # Listing, detail view, watchlist, 4-step wizard
│   ├── auth.js         # Demo login, registration, session management
│   ├── artworks.js     # Catalog artwork URIs & generated flagship photo paths
│   ├── bidding.js      # Bidding engine, auto-bid proxy, settlement workflows
│   ├── categories.js   # Category CRUD with safe delete reassignment
│   ├── data.js         # Seeded initial data (14 auctions, 6 categories, 5 users)
│   ├── icons.js        # Bundled Lucide icon helper
│   ├── reports.js      # Chart.js analytics, CSV & PDF exports
│   └── storage.js      # LocalStorage persistence wrapper
├── src/assets/images/  # Flagship studio product photographs (one per category)
└── README.md
```

---

## Demo Login Accounts

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Demo Administrator** | Elena Rostova | `admin@auctionhub.demo` | `admin123` |
| **Demo Collector** | Maya Patel | `maya@auctionhub.demo` | `demo123` |
| **Estate Buyer** | Arjun Menon | `arjun@auctionhub.demo` | `demo123` |
| **Gallery Curator** | Clara Lindqvist | `clara@auctionhub.demo` | `demo123` |
| **Horology Enthusiast** | David Okafor | `david@auctionhub.demo` | `demo123` |


## Internship Task Reference

This project was developed as part of the Data Alcott Web Development Internship.

Original Internship Task: https://www.freeinternships.in/web-development-internship/web-development-internship-free-bidding-auction-management-wd-auc-001.php

Live Application: https://auctionhub-alpha.vercel.app/

GitHub Repository : https://github.com/Aravinth-git-hub/AuctionHub/

Youtube link : https://youtu.be/kcOuTvmMEcE?si=bzcPMQniR2mSYgaP

---

## Important Limitations (Frontend-Only Simulation)

- **No Backend or Database:** All data lives inside the user's browser `localStorage` and does not synchronize across different browsers, devices, or users.
- **Demonstration Authentication:** Login credentials are stored client-side in plain demo records solely for interactive evaluation. Do **not** enter real passwords or sensitive personal information.
- **Simulated Payments & Delivery:** Settlement statuses are local workflow markers; no real payment gateway or shipping service is connected.
- **Simulated Real-Time Activity:** The optional *"Demo Live"* toggle produces local randomized demo bids to demonstrate live UI and auto-bid reactions.
- **Storage Quota:** Very large uploaded image files can approach browser LocalStorage limits (~5 MB); the upload form warns users above 2.5 MB per file.
