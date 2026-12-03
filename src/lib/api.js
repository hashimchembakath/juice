const TOKEN_KEY = 'juiceee_token_v1';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(path, {
    ...options,
    headers,
    body: isFormData
      ? options.body
      : options.body && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function subscribeOrderEvents({ orderCode, onEvent } = {}) {
  const token = getStoredToken();
  const params = new URLSearchParams();
  if (token) params.set('token', token);
  if (orderCode) params.set('orderCode', orderCode);

  const es = new EventSource(`/api/events?${params.toString()}`);

  const handle = (type) => (e) => {
    try {
      const payload = JSON.parse(e.data);
      onEvent?.(type, payload);
    } catch {
      // ignore malformed event
    }
  };

  es.addEventListener('order:created', handle('order:created'));
  es.addEventListener('order:updated', handle('order:updated'));

  return () => es.close();
}

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}
