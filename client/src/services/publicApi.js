import { apiBlobRequest, apiRequest } from './api.js';

export function fetchHealth() {
  return apiRequest('/health');
}

export async function fetchItemTypes() {
  const res = await apiRequest('/item-types');
  return res.data;
}

export async function fetchHubs() {
  const res = await apiRequest('/hubs');
  return res.data;
}

export async function submitEWasteRequest(payload) {
  const res = await apiRequest('/requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function lookupTracking(token) {
  const res = await apiRequest('/track/lookup', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
  return res.data;
}

export function fetchTrackingQrBlob(token, size = 320) {
  return apiBlobRequest('/track/qr', {
    method: 'POST',
    body: JSON.stringify({ token, size }),
  });
}
