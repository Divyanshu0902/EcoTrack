const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const listeners = new Set();

/**
 * Subscribe to slow-request (cold-start) state changes.
 * Fires `true` when any API call takes > 3000 ms (e.g. Render Free wake-up).
 *
 * @param {(isSlow: boolean) => void} fn
 * @returns {() => void}
 */
export function subscribeColdStart(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notifyColdStart(isSlow) {
  for (const fn of listeners) fn(isSlow);
}

async function performFetch(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    'X-Requested-With': 'EcoTrack',
    ...options.headers,
  };
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let slowTimer = setTimeout(() => notifyColdStart(true), 3000);
  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
  } finally {
    clearTimeout(slowTimer);
    notifyColdStart(false);
  }
}

/**
 * Shared JSON API request helper.
 *
 * @param {string} path
 * @param {RequestInit} [options]
 * @returns {Promise<any>}
 */
export async function apiRequest(path, options = {}) {
  const response = await performFetch(path, options);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const error = new Error(data?.error?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = data?.error?.code || 'REQUEST_FAILED';
    error.details = data?.error?.details;
    throw error;
  }

  return data;
}

/**
 * Binary/Blob API request helper (used for `POST /api/track/qr` PNG generation).
 *
 * @param {string} path
 * @param {RequestInit} [options]
 * @returns {Promise<Blob>}
 */
export async function apiBlobRequest(path, options = {}) {
  const response = await performFetch(path, options);
  if (!response.ok) {
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : null;
    const error = new Error(data?.error?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = data?.error?.code || 'REQUEST_FAILED';
    throw error;
  }
  return response.blob();
}
