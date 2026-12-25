import { apiRequest } from './api.js';

export async function fetchAdminSummary() {
  const res = await apiRequest('/admin/summary');
  return res.data;
}

export async function fetchAdminRequests(params = {}) {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      search.set(k, String(v));
    }
  }
  const qs = search.toString();
  return apiRequest(`/admin/requests${qs ? `?${qs}` : ''}`);
}

export async function fetchAdminRequestDetail(id) {
  const res = await apiRequest(`/admin/requests/${id}`);
  return res.data;
}

export async function updateAdminRequestStatus(id, payload) {
  const res = await apiRequest(`/admin/requests/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}
