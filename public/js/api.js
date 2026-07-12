/**
 * api.js — shared fetch wrapper for every page.
 * Attaches the JWT (stored at login) to every request and centralizes
 * base-path + error handling so page scripts stay thin.
 */

const API_BASE = '/api';

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('transitops_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem('transitops_token');
    localStorage.removeItem('transitops_role');
    if (!location.pathname.endsWith('login.html')) {
      location.href = 'login.html';
    }
    throw new Error('Unauthorized');
  }

  let body = null;
  try { body = await res.json(); } catch (_) { /* no body */ }

  if (!res.ok) {
    const message = (body && body.message) || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return body;
}

function apiFetch(path, options = {}) {
  return apiRequest(path, options);
}

function requireAuth() {
  if (!localStorage.getItem('transitops_token')) {
    window.location.href = 'login.html';
  }
}

function logout() {
  localStorage.removeItem('transitops_token');
  localStorage.removeItem('transitops_role');
  window.location.href = 'login.html';
}

const api = {
  get:  (path)        => apiRequest(path, { method: 'GET' }),
  post: (path, data)  => apiRequest(path, { method: 'POST', body: JSON.stringify(data) }),
  put:  (path, data)  => apiRequest(path, { method: 'PUT',  body: JSON.stringify(data) }),
};

window.api = api;
window.apiFetch = apiFetch;
window.requireAuth = requireAuth;
window.logout = logout;

