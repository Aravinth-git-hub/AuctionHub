/**
 * AuctionHub - LocalStorage Persistence Layer
 * Handles versioned storage, safe JSON serialization, subscriptions, and reset.
 */

export const STORAGE_KEYS = {
  STATE: 'auctionhub_state_v1',
  SESSION: 'auctionhub_session_v1',
  THEME: 'auctionhub_theme_v1',
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify(reason = 'update') {
  listeners.forEach((fn) => {
    try {
      fn(reason);
    } catch (err) {
      console.error('State listener error:', err);
    }
  });
}

export function loadState(seedFactory) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STATE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.auctions) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read AuctionHub state from LocalStorage:', err);
  }
  const initial = seedFactory();
  saveState(initial, false);
  return initial;
}

export function saveState(state, shouldNotify = true, reason = 'update') {
  try {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
  } catch (err) {
    console.error('LocalStorage quota or write error:', err);
    throw err;
  }
  if (shouldNotify) {
    notify(reason);
  }
}

export function resetState(seedFactory) {
  const fresh = seedFactory();
  saveState(fresh, false);
  try {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  } catch (_) {
    // ignore storage errors
  }
  notify('reset');
  return fresh;
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (session) {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  } catch (_) {
    // ignore storage errors
  }
}

export function loadTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (_) {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  } catch (_) {
    // ignore
  }
}

export function generateId(prefix = 'id') {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}
