/**
 * AuctionHub - Category Management Module
 * Full CRUD with live auction counts, search, and safe delete guard.
 */

import { generateId } from './storage.js';
import { escapeHtml } from './auth.js';
import { icon, CATEGORY_ICON_CHOICES } from './icons.js';
import { getAuctionStatus } from './bidding.js';

export function addCategory(state, saveStateFn, { name, description, iconName }) {
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Category name must be at least 2 characters.' };
  }
  if (state.categories.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
    return { ok: false, error: 'A category with that name already exists.' };
  }
  const cat = {
    id: generateId('cat'),
    name: cleanName,
    description: String(description || '').trim() || 'Curated auction category.',
    icon: iconName || 'tag',
    createdAt: new Date().toISOString(),
  };
  state.categories.push(cat);
  state.activities.unshift({
    id: generateId('ACT'),
    type: 'category',
    text: `New category "${cat.name}" added`,
    timestamp: cat.createdAt,
  });
  saveStateFn(state, true, 'category');
  return { ok: true, category: cat };
}

export function updateCategory(state, saveStateFn, categoryId, { name, description, iconName }) {
  const cat = state.categories.find((c) => c.id === categoryId);
  if (!cat) return { ok: false, error: 'Category not found.' };
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Category name must be at least 2 characters.' };
  }
  if (state.categories.some((c) => c.id !== categoryId && c.name.toLowerCase() === cleanName.toLowerCase())) {
    return { ok: false, error: 'Another category already uses that name.' };
  }
  cat.name = cleanName;
  cat.description = String(description || '').trim() || cat.description;
  cat.icon = iconName || cat.icon;
  saveStateFn(state, true, 'category');
  return { ok: true, category: cat };
}

export function deleteCategory(state, saveStateFn, categoryId, reassignToId = null) {
  const idx = state.categories.findIndex((c) => c.id === categoryId);
  if (idx === -1) return { ok: false, error: 'Category not found.' };

  const attached = state.auctions.filter((a) => a.categoryId === categoryId);
  if (attached.length > 0) {
    if (!reassignToId || reassignToId === categoryId) {
      return {
        ok: false,
        error: `Cannot delete this category while ${attached.length} auction(s) are assigned to it.`,
      };
    }
    const target = state.categories.find((c) => c.id === reassignToId);
    if (!target) {
      return { ok: false, error: 'Selected reassignment category was not found.' };
    }
    attached.forEach((a) => {
      a.categoryId = reassignToId;
    });
  }

  const [removed] = state.categories.splice(idx, 1);
  state.activities.unshift({
    id: generateId('ACT'),
    type: 'category',
    text: `Category "${removed.name}" removed${attached.length ? ` (${attached.length} lots reassigned)` : ''}`,
    timestamp: new Date().toISOString(),
  });
  saveStateFn(state, true, 'category');
  return { ok: true, removed, reassignedCount: attached.length };
}

export function renderCategoriesView(ctx) {
  const { state, categorySearch = '' } = ctx;
  const q = categorySearch.trim().toLowerCase();

  const filtered = state.categories.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q)
  );

  return `
    <div class="page-header">
      <div class="page-header-text">
        <h2>Category Management</h2>
        <p class="page-subtitle">Organize auctions across ${state.categories.length} curated categories with safe reassignment on removal.</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" data-action="open-category-modal">
          ${icon('plus', { size: 16 })} Add Category
        </button>
      </div>
    </div>

    <div class="card card-pad mb-20" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
      <div style="position:relative;flex:1;min-width:220px;max-width:380px;">
        <input id="category-search-input" type="text" class="form-control" style="height:38px;" placeholder="Search categories..." value="${escapeHtml(categorySearch)}" />
      </div>
      <div class="meta-line">
        <span>${filtered.length} shown</span>
        <span class="meta-sep">·</span>
        <span class="tabular">${state.auctions.length} total auctions assigned</span>
      </div>
    </div>

    ${
      filtered.length === 0
        ? `<div class="card empty-state">
             <span class="empty-icon">${icon('folder-kanban', { size: 22 })}</span>
             <h3>No categories match your search</h3>
             <p>Try a different keyword or add a new category for upcoming lots.</p>
             <button class="btn btn-primary" data-action="open-category-modal">Add Category</button>
           </div>`
        : `<div class="category-grid">
             ${filtered
               .map((c) => {
                 const aucs = state.auctions.filter((a) => a.categoryId === c.id);
                 const activeCount = aucs.filter((a) => getAuctionStatus(a) === 'Active').length;
                 return `
                   <div class="card category-card">
                     <div class="category-head">
                       <span class="category-icon-box">${icon(c.icon || 'tag', { size: 22 })}</span>
                       <div style="display:flex;gap:6px;">
                         <button class="icon-btn" style="width:32px;height:32px;" title="Edit category" data-action="edit-category" data-id="${escapeHtml(c.id)}">
                           ${icon('pencil', { size: 14 })}
                         </button>
                         <button class="icon-btn" style="width:32px;height:32px;" title="Delete category" data-action="delete-category" data-id="${escapeHtml(c.id)}">
                           ${icon('trash-2', { size: 14 })}
                         </button>
                       </div>
                     </div>
                     <div>
                       <h3 style="font-size:16.5px;font-weight:700;">${escapeHtml(c.name)}</h3>
                       <p class="text-muted" style="font-size:13px;margin-top:5px;">${escapeHtml(c.description || '')}</p>
                     </div>
                     <div class="category-foot">
                       <div class="meta-line tabular">
                         <span><strong>${aucs.length}</strong> ${aucs.length === 1 ? 'auction' : 'auctions'}</span>
                         <span class="meta-sep">·</span>
                         <span class="text-success">${activeCount} active</span>
                       </div>
                       <button class="btn btn-soft btn-sm" data-action="filter-by-category" data-id="${escapeHtml(c.id)}">
                         View Lots
                       </button>
                     </div>
                   </div>
                 `;
               })
               .join('')}
           </div>`
    }
  `;
}

export function renderCategoryFormModal(existing = null) {
  const selectedIcon = existing ? existing.icon : 'tag';
  return `
    <div class="modal-backdrop" data-action="close-modal"></div>
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="cat-modal-title">
      <div class="modal-header">
        <h3 id="cat-modal-title">${existing ? 'Edit Category' : 'Add New Category'}</h3>
        <button class="icon-btn" style="width:32px;height:32px;" data-action="close-modal" aria-label="Close">${icon('x', { size: 16 })}</button>
      </div>
      <form id="category-form" data-id="${existing ? escapeHtml(existing.id) : ''}">
        <div class="modal-body">
          <div class="form-group mb-20">
            <label class="form-label" for="cat-name">Category Name <span class="req">*</span></label>
            <input id="cat-name" name="name" type="text" class="form-control" required value="${existing ? escapeHtml(existing.name) : ''}" placeholder="e.g. Fine Wines & Spirits" />
          </div>
          <div class="form-group mb-20">
            <label class="form-label" for="cat-desc">Description</label>
            <textarea id="cat-desc" name="description" class="form-control" style="min-height:84px;" placeholder="Briefly describe items included in this category...">${existing ? escapeHtml(existing.description || '') : ''}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Category Icon</label>
            <input type="hidden" id="cat-icon-input" name="icon" value="${escapeHtml(selectedIcon)}" />
            <div class="icon-picker-grid">
              ${CATEGORY_ICON_CHOICES.map(
                (choice) => `
                  <button type="button" class="icon-pick-btn ${selectedIcon === choice.id ? 'active' : ''}" data-action="pick-cat-icon" data-icon="${choice.id}" title="${escapeHtml(choice.label)}">
                    ${icon(choice.id, { size: 18 })}
                  </button>
                `
              ).join('')}
            </div>
          </div>
          <div id="cat-form-error" class="form-error mt-16" style="display:none;"></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Create Category'}</button>
        </div>
      </form>
    </div>
  `;
}

export function renderDeleteCategoryModal(category, auctionCount, otherCategories) {
  return `
    <div class="modal-backdrop" data-action="close-modal"></div>
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="del-cat-title">
      <div class="modal-header">
        <h3 id="del-cat-title">Delete "${escapeHtml(category.name)}"</h3>
        <button class="icon-btn" style="width:32px;height:32px;" data-action="close-modal" aria-label="Close">${icon('x', { size: 16 })}</button>
      </div>
      <form id="delete-category-form" data-id="${escapeHtml(category.id)}">
        <div class="modal-body">
          ${
            auctionCount > 0
              ? `
                <p style="margin-bottom:14px;">This category currently contains <strong>${auctionCount}</strong> ${auctionCount === 1 ? 'auction' : 'auctions'}. Choose a category to safely reassign them before deletion:</p>
                ${
                  otherCategories.length > 0
                    ? `<div class="form-group">
                         <label class="form-label" for="reassign-cat-select">Reassign Auctions To <span class="req">*</span></label>
                         <select id="reassign-cat-select" name="reassignTo" class="form-control" required>
                           ${otherCategories
                             .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
                             .join('')}
                         </select>
                       </div>`
                    : `<p class="form-error">At least one other category is required to reassign these auctions.</p>`
                }
              `
              : `<p>Are you sure you want to permanently remove <strong>${escapeHtml(category.name)}</strong>? No auctions are currently assigned to it.</p>`
          }
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn btn-danger" ${auctionCount > 0 && otherCategories.length === 0 ? 'disabled' : ''}>
            ${auctionCount > 0 ? 'Reassign & Delete' : 'Delete Category'}
          </button>
        </div>
      </form>
    </div>
  `;
}
