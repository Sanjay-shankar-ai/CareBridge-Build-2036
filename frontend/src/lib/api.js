const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export function getStoredToken() {
  return localStorage.getItem('carebridge_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('carebridge_token', token);
  } else {
    localStorage.removeItem('carebridge_token');
  }
}

export async function apiFetch(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      message = data.detail || data.message || message;
    } catch {
      // keep default message
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res;
}

export { API_BASE };
