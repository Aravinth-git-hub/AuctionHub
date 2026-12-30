/**
 * AuctionHub - Reports & Analytics Module
 * Real Chart.js interactive charts, date range filtering, 6 report tabs,
 * CSV file download, and PDF export using jsPDF + jspdf-autotable.
 */

import Chart from 'chart.js/auto';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { escapeHtml } from './auth.js';
import { icon } from './icons.js';
import {
  formatCurrency,
  formatDateTime,
  getAuctionBids,
  getAuctionStatus,
  renderStatusText,
} from './bidding.js';

const activeCharts = new Map();

export function destroyReportCharts() {
  activeCharts.forEach((chart) => {
    try {
      chart.destroy();
    } catch (_) {
      // ignore
    }
  });
  activeCharts.clear();
}

function getThemeColors() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    text: dark ? '#A8A2C2' : '#6B7280',
    grid: dark ? 'rgba(168, 162, 194, 0.14)' : 'rgba(107, 114, 128, 0.14)',
    purple: dark ? '#8B5CF6' : '#7C3AED',
    purpleFill: dark ? 'rgba(139, 92, 246, 0.2)' : 'rgba(124, 58, 237, 0.14)',
    green: dark ? '#22C55E' : '#16A34A',
    amber: '#F59E0B',
    red: dark ? '#F87171' : '#DC2626',
    indigo: dark ? '#818CF8' : '#4F46E5',
    slate: dark ? '#64748B' : '#94A3B8',
  };
}

function inDateRange(iso, dateFrom, dateTo) {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return true;
  if (dateFrom) {
    const start = new Date(`${dateFrom}T00:00:00`).getTime();
    if (ts < start) return false;
  }
  if (dateTo) {
    const end = new Date(`${dateTo}T23:59:59`).getTime();
    if (ts > end) return false;
  }
  return true;
}

export function buildReportData(state, reportType, dateFrom = '', dateTo = '') {
  const userMap = new Map(state.users.map((u) => [u.id, u]));
  const catMap = new Map(state.categories.map((c) => [c.id, c]));
  const auctionMap = new Map(state.auctions.map((a) => [a.id, a]));

  const filteredAuctions = state.auctions.filter((a) => inDateRange(a.createdAt || a.startTime, dateFrom, dateTo));
  const filteredBids = state.bids.filter((b) => inDateRange(b.timestamp, dateFrom, dateTo));
  const filteredSettlements = state.settlements.filter((s) => inDateRange(s.declaredAt, dateFrom, dateTo));

  if (reportType === 'bid-activity') {
    return {
      title: 'Bid Activity Report',
      columns: ['Bid ID', 'Auction', 'Bidder', 'Amount', 'Method', 'Date', 'Status'],
      numericCols: [3],
      rows: filteredBids
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .map((b) => [
          b.id,
          auctionMap.get(b.auctionId)?.title || b.auctionId,
          userMap.get(b.userId)?.name || 'Unknown',
          formatCurrency(b.amount),
          b.isAutoBid ? 'Auto-Bid' : 'Manual',
          formatDateTime(b.timestamp),
          b.status,
        ]),
    };
  }

  if (reportType === 'revenue') {
    return {
      title: 'Revenue Report',
      columns: ['Settlement ID', 'Auction', 'Category', 'Winner', 'Settled Amount', 'Payment Status', 'Declared Date'],
      numericCols: [4],
      rows: filteredSettlements.map((s) => {
        const auc = auctionMap.get(s.auctionId);
        return [
          s.id,
          auc ? auc.title : s.auctionId,
          auc ? catMap.get(auc.categoryId)?.name || '—' : '—',
          userMap.get(s.winnerId)?.name || 'Unknown',
          formatCurrency(s.winningBid),
          s.paymentStatus,
          formatDateTime(s.declaredAt),
        ];
      }),
    };
  }

  if (reportType === 'category') {
    return {
      title: 'Category-wise Report',
      columns: ['Category', 'Total Lots', 'Active Lots', 'Sold Lots', 'Total Bids', 'Gross Value'],
      numericCols: [1, 2, 3, 4, 5],
      rows: state.categories.map((c) => {
        const catAucs = filteredAuctions.filter((a) => a.categoryId === c.id);
        const ids = new Set(catAucs.map((a) => a.id));
        const bidCount = state.bids.filter((b) => ids.has(b.auctionId)).length;
        const gross = catAucs.reduce(
          (sum, a) => sum + (Number(a.currentHighestBid) > 0 ? Number(a.currentHighestBid) : Number(a.startingPrice)),
          0
        );
        return [
          c.name,
          String(catAucs.length),
          String(catAucs.filter((a) => getAuctionStatus(a) === 'Active').length),
          String(catAucs.filter((a) => getAuctionStatus(a) === 'Sold').length),
          String(bidCount),
          formatCurrency(gross),
        ];
      }),
    };
  }

  if (reportType === 'monthly') {
    const months = new Map();
    filteredAuctions.forEach((a) => {
      const d = new Date(a.createdAt || a.startTime);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      if (!months.has(key)) {
        months.set(key, { key, label, lots: 0, bids: 0, volume: 0, sold: 0 });
      }
      const entry = months.get(key);
      entry.lots += 1;
      entry.bids += getAuctionBids(state, a.id).length;
      if (getAuctionStatus(a) === 'Sold') entry.sold += 1;
      entry.volume += Number(a.currentHighestBid) > 0 ? Number(a.currentHighestBid) : Number(a.startingPrice);
    });
    const sorted = Array.from(months.values()).sort((a, b) => a.key.localeCompare(b.key));
    return {
      title: 'Monthly Auction Report',
      columns: ['Month', 'Auctions Created', 'Sold Lots', 'Total Bids', 'Portfolio Value'],
      numericCols: [1, 2, 3, 4],
      rows: sorted.map((m) => [m.label, String(m.lots), String(m.sold), String(m.bids), formatCurrency(m.volume)]),
    };
  }

  if (reportType === 'winning') {
    return {
      title: 'Winning Auction Report',
      columns: ['Auction ID', 'Title', 'Winner', 'Winning Bid', 'Payment Status', 'Delivery Status'],
      numericCols: [3],
      rows: filteredSettlements.map((s) => {
        const auc = auctionMap.get(s.auctionId);
        return [
          s.auctionId,
          auc ? auc.title : s.auctionId,
          userMap.get(s.winnerId)?.name || 'Unknown',
          formatCurrency(s.winningBid),
          s.paymentStatus,
          s.deliveryStatus,
        ];
      }),
    };
  }

  // Default: Auction Performance Report
  return {
    title: 'Auction Performance Report',
    columns: ['Auction ID', 'Product Name', 'Category', 'Starting Price', 'Highest Bid', 'Bids', 'Status'],
    numericCols: [3, 4, 5],
    rows: filteredAuctions.map((a) => {
      const bidsCount = getAuctionBids(state, a.id).length;
      return [
        a.id,
        a.title,
        catMap.get(a.categoryId)?.name || '—',
        formatCurrency(a.startingPrice),
        a.currentHighestBid > 0 ? formatCurrency(a.currentHighestBid) : '—',
        String(bidsCount),
        getAuctionStatus(a),
      ];
    }),
  };
}

export function exportReportCSV(reportData) {
  const esc = (val) => {
    const str = String(val ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [
    reportData.columns.map(esc).join(','),
    ...reportData.rows.map((row) => row.map(esc).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `AuctionHub_${reportData.title.replace(/\s+/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportReportPDF(reportData, dateFrom, dateTo) {
  const doc = new jsPDF({ orientation: reportData.columns.length > 6 ? 'landscape' : 'portrait' });
  doc.setFontSize(18);
  doc.setTextColor(124, 58, 237);
  doc.text('AuctionHub', 14, 18);

  doc.setFontSize(13);
  doc.setTextColor(31, 41, 55);
  doc.text(reportData.title, 14, 26);

  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  const rangeText = dateFrom || dateTo ? `Date Range: ${dateFrom || 'Start'} to ${dateTo || 'Present'}` : 'All Available Demo Records';
  doc.text(`Generated ${new Date().toLocaleString()} · ${rangeText}`, 14, 32);

  autoTable(doc, {
    startY: 38,
    head: [reportData.columns],
    body: reportData.rows.length ? reportData.rows : [['No records found for the selected period']],
    theme: 'grid',
    headStyles: { fillColor: [124, 58, 237], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [31, 41, 55] },
    alternateRowStyles: { fillColor: [248, 247, 252] },
  });

  doc.save(`AuctionHub_${reportData.title.replace(/\s+/g, '_')}.pdf`);
}

export function renderReportsView(ctx) {
  const { state, reportTab = 'performance', reportFrom = '', reportTo = '' } = ctx;
  const reportData = buildReportData(state, reportTab, reportFrom, reportTo);

  const tabs = [
    { id: 'performance', label: 'Auction Performance' },
    { id: 'bid-activity', label: 'Bid Activity' },
    { id: 'revenue', label: 'Revenue' },
    { id: 'category', label: 'Category-wise' },
    { id: 'monthly', label: 'Monthly Auction' },
    { id: 'winning', label: 'Winning Auction' },
  ];

  const totalSettled = state.settlements.reduce((s, r) => s + Number(r.winningBid || 0), 0);
  const activeVolume = state.auctions
    .filter((a) => getAuctionStatus(a) === 'Active')
    .reduce((s, a) => s + (Number(a.currentHighestBid) || Number(a.startingPrice) || 0), 0);
  const avgBid = state.bids.length ? state.bids.reduce((s, b) => s + Number(b.amount || 0), 0) / state.bids.length : 0;

  return `
    <div class="page-header">
      <div class="page-header-text">
        <h2>Reports & Analytics</h2>
        <p class="page-subtitle">Live reports computed directly from AuctionHub records with CSV and PDF export.</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary" data-action="export-csv">
          ${icon('file-spreadsheet', { size: 16 })} Export CSV
        </button>
        <button class="btn btn-primary" data-action="export-pdf">
          ${icon('file-text', { size: 16 })} Export PDF
        </button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Settled Revenue</span><span class="kpi-icon success">${icon('dollar-sign', { size: 17 })}</span></div>
        <div class="kpi-value">${formatCurrency(totalSettled)}</div>
        <div class="kpi-meta">${state.settlements.length} declared winner records</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Active Pipeline</span><span class="kpi-icon">${icon('trending-up', { size: 17 })}</span></div>
        <div class="kpi-value">${formatCurrency(activeVolume)}</div>
        <div class="kpi-meta">Leading bids on open lots</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Average Bid Size</span><span class="kpi-icon warning">${icon('bar-chart-3', { size: 17 })}</span></div>
        <div class="kpi-value">${formatCurrency(avgBid)}</div>
        <div class="kpi-meta">Across ${state.bids.length} total bids</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Current Report Rows</span><span class="kpi-icon">${icon('file-text', { size: 17 })}</span></div>
        <div class="kpi-value">${reportData.rows.length}</div>
        <div class="kpi-meta">${escapeHtml(reportData.title)}</div>
      </div>
    </div>

    <div class="card report-toolbar">
      <div class="report-date-group">
        <label class="text-muted" style="font-size:12.5px;font-weight:600;" for="report-from">Date Range:</label>
        <input id="report-from" type="date" class="form-control" value="${escapeHtml(reportFrom)}" />
        <span class="text-muted">to</span>
        <input id="report-to" type="date" class="form-control" value="${escapeHtml(reportTo)}" />
        ${reportFrom || reportTo ? `<button class="btn btn-ghost btn-sm" data-action="clear-report-dates">Clear</button>` : ''}
      </div>
      <div class="inline-note">${icon('info', { size: 14 })} Exports reflect active tab and date filter.</div>
    </div>

    <div class="dashboard-grid-equal">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Category Value Breakdown</h3>
            <p class="card-subtitle">Total current bid or starting value per category</p>
          </div>
        </div>
        <div class="chart-box chart-box-sm"><canvas id="report-chart-category"></canvas></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Auction Status Distribution</h3>
            <p class="card-subtitle">Share of Active, Upcoming, Closed, Sold, and Cancelled lots</p>
          </div>
        </div>
        <div class="chart-box chart-box-sm"><canvas id="report-chart-status"></canvas></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header" style="padding-bottom:0;border-bottom:0;">
        <div class="underline-tabs" style="margin-bottom:0;width:100%;">
          ${tabs
            .map(
              (t) => `<button class="tab-btn ${reportTab === t.id ? 'active' : ''}" data-action="set-report-tab" data-tab="${t.id}">${t.label}</button>`
            )
            .join('')}
        </div>
      </div>
      ${
        reportData.rows.length === 0
          ? `<div class="empty-state">
               <span class="empty-icon">${icon('bar-chart-3', { size: 22 })}</span>
               <h3>No records in selected date range</h3>
               <p>Clear or widen the date filter to populate this report table.</p>
               <button class="btn btn-secondary" data-action="clear-report-dates">Clear Date Filter</button>
             </div>`
          : `<div class="table-wrap">
               <table class="data-table">
                 <thead>
                   <tr>
                     ${reportData.columns
                       .map((col, i) => `<th class="${reportData.numericCols.includes(i) ? 'num' : ''}">${escapeHtml(col)}</th>`)
                       .join('')}
                   </tr>
                 </thead>
                 <tbody>
                   ${reportData.rows
                     .map(
                       (row) => `
                         <tr>
                           ${row
                             .map((cell, i) => {
                               const colName = reportData.columns[i];
                               if (colName.includes('Status')) return `<td>${renderStatusText(cell)}</td>`;
                               return `<td class="${reportData.numericCols.includes(i) ? 'num mono' : ''}">${escapeHtml(cell)}</td>`;
                             })
                             .join('')}
                         </tr>
                       `
                     )
                     .join('')}
                 </tbody>
               </table>
             </div>`
      }
    </div>
  `;
}

export function mountDashboardCharts(state) {
  destroyReportCharts();
  const c = getThemeColors();

  // 1. Revenue & Bid Volume Trend (Line)
  const revCanvas = document.getElementById('dash-chart-revenue');
  if (revCanvas) {
    const months = buildMonthlyBuckets(state);
    activeCharts.set(
      'dash-rev',
      new Chart(revCanvas, {
        type: 'line',
        data: {
          labels: months.map((m) => m.label),
          datasets: [
            {
              label: 'Auction Volume ($)',
              data: months.map((m) => m.volume),
              borderColor: c.purple,
              backgroundColor: c.purpleFill,
              fill: true,
              tension: 0.35,
              pointRadius: 4,
              pointBackgroundColor: c.purple,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => formatCurrency(ctx.parsed.y),
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: c.text } },
            y: {
              grid: { color: c.grid },
              ticks: {
                color: c.text,
                callback: (v) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`),
              },
            },
          },
        },
      })
    );
  }

  // 2. Auction Status Overview (Doughnut)
  const statusCanvas = document.getElementById('dash-chart-status');
  if (statusCanvas) {
    const statusLabels = ['Active', 'Upcoming', 'Closed', 'Sold', 'Cancelled'];
    const counts = statusLabels.map((s) => state.auctions.filter((a) => getAuctionStatus(a) === s).length);
    activeCharts.set(
      'dash-status',
      new Chart(statusCanvas, {
        type: 'doughnut',
        data: {
          labels: statusLabels,
          datasets: [
            {
              data: counts,
              backgroundColor: [c.green, c.amber, c.purple, c.indigo, c.red],
              borderWidth: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: c.text, boxWidth: 12, padding: 14 },
            },
          },
        },
      })
    );
  }

  // 3. Monthly Auction Statistics (Bar)
  const monthlyCanvas = document.getElementById('dash-chart-monthly');
  if (monthlyCanvas) {
    const months = buildMonthlyBuckets(state);
    activeCharts.set(
      'dash-monthly',
      new Chart(monthlyCanvas, {
        type: 'bar',
        data: {
          labels: months.map((m) => m.label),
          datasets: [
            {
              label: 'Auctions',
              data: months.map((m) => m.auctions),
              backgroundColor: c.purple,
              borderRadius: 6,
            },
            {
              label: 'Bids',
              data: months.map((m) => m.bids),
              backgroundColor: c.green,
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
              align: 'end',
              labels: { color: c.text, boxWidth: 12 },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: c.text } },
            y: { beginAtZero: true, grid: { color: c.grid }, ticks: { color: c.text, precision: 0 } },
          },
        },
      })
    );
  }

  // 4. Category-wise Auction Statistics (Horizontal Bar)
  const catCanvas = document.getElementById('dash-chart-category');
  if (catCanvas) {
    const labels = state.categories.map((cat) => cat.name);
    const counts = state.categories.map((cat) => state.auctions.filter((a) => a.categoryId === cat.id).length);
    activeCharts.set(
      'dash-cat',
      new Chart(catCanvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Auctions',
              data: counts,
              backgroundColor: [c.purple, c.indigo, c.amber, c.green, '#EC4899', c.slate],
              borderRadius: 6,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { beginAtZero: true, grid: { color: c.grid }, ticks: { color: c.text, precision: 0 } },
            y: { grid: { display: false }, ticks: { color: c.text } },
          },
        },
      })
    );
  }
}

export function mountReportCharts(state) {
  destroyReportCharts();
  const c = getThemeColors();

  const catCanvas = document.getElementById('report-chart-category');
  if (catCanvas) {
    const labels = state.categories.map((cat) => cat.name);
    const values = state.categories.map((cat) =>
      state.auctions
        .filter((a) => a.categoryId === cat.id)
        .reduce((sum, a) => sum + (Number(a.currentHighestBid) > 0 ? Number(a.currentHighestBid) : Number(a.startingPrice)), 0)
    );
    activeCharts.set(
      'rep-cat',
      new Chart(catCanvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Gross Value ($)',
              data: values,
              backgroundColor: c.purple,
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (ctx) => formatCurrency(ctx.parsed.y) } },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: c.text, maxRotation: 25 } },
            y: {
              grid: { color: c.grid },
              ticks: {
                color: c.text,
                callback: (v) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`),
              },
            },
          },
        },
      })
    );
  }

  const statusCanvas = document.getElementById('report-chart-status');
  if (statusCanvas) {
    const labels = ['Active', 'Upcoming', 'Closed', 'Sold', 'Cancelled'];
    const counts = labels.map((s) => state.auctions.filter((a) => getAuctionStatus(a) === s).length);
    activeCharts.set(
      'rep-status',
      new Chart(statusCanvas, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [
            {
              data: counts,
              backgroundColor: [c.green, c.amber, c.purple, c.indigo, c.red],
              borderWidth: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: { position: 'bottom', labels: { color: c.text, boxWidth: 12, padding: 12 } },
          },
        },
      })
    );
  }
}

function buildMonthlyBuckets(state) {
  const map = new Map();
  state.auctions.forEach((a) => {
    const d = new Date(a.createdAt || a.startTime);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    if (!map.has(key)) map.set(key, { key, label, auctions: 0, bids: 0, volume: 0 });
    const item = map.get(key);
    item.auctions += 1;
    item.volume += Number(a.currentHighestBid) > 0 ? Number(a.currentHighestBid) : Number(a.startingPrice);
  });
  state.bids.forEach((b) => {
    const d = new Date(b.timestamp);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
    if (!map.has(key)) map.set(key, { key, label, auctions: 0, bids: 0, volume: 0 });
    map.get(key).bids += 1;
  });
  return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
}
