import { apiRequest } from './api.js';

export function loginAdmin(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export function logoutAdmin() {
  return apiRequest('/auth/logout', { method: 'POST' });
}

export function fetchCurrentAdmin() {
  return apiRequest('/auth/me');
}
