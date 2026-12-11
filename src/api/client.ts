const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

let cachedDeviceModel: string | null = null;
(async () => {
  try {
    const ua = (navigator as any).userAgentData;
    if (ua?.getHighEntropyValues) {
      const h = await ua.getHighEntropyValues(['model']);
      if (h.model) cachedDeviceModel = h.model;
    }
  } catch {}
})();

function getToken(): string | null {
  return localStorage.getItem('darzibook-token');
}

let onSubscriptionExpired: (() => void) | null = null;
export function setSubscriptionExpiredHandler(handler: () => void) {
  onSubscriptionExpired = handler;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('darzibook-refresh-token');
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      localStorage.removeItem('darzibook-token');
      localStorage.removeItem('darzibook-refresh-token');
      localStorage.removeItem('darzibook-user');
      return null;
    }

    const data = await res.json();
    localStorage.setItem('darzibook-token', data.accessToken);
    localStorage.setItem('darzibook-refresh-token', data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

function getNewAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

export async function apiFetch(path: string, opts: RequestInit = {}): Promise<any> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (opts.body && typeof opts.body === 'string') headers['Content-Type'] = 'application/json';
  if (cachedDeviceModel) headers['X-Device-Model'] = cachedDeviceModel;

  const res = await fetch(`${API_URL}${path}`, { ...opts, headers });

  if (res.status === 401) {
    const newToken = await getNewAccessToken();
    if (newToken) {
      const retryHeaders: Record<string, string> = { ...headers, Authorization: `Bearer ${newToken}` };
      const retryRes = await fetch(`${API_URL}${path}`, { ...opts, headers: retryHeaders });
      if (!retryRes.ok) {
        const retryText = await retryRes.text().catch(() => '');
        if (retryRes.status === 403 && retryText.includes('SUBSCRIPTION_REQUIRED') && !retryText.includes('OWNER_SUBSCRIPTION_REQUIRED')) {
          onSubscriptionExpired?.();
          throw new Error('SUBSCRIPTION_REQUIRED');
        }
        throw new Error(retryText || `API ${retryRes.status}`);
      }
      return retryRes.json();
    }
    window.location.href = '/';
    throw new Error('Session expired');
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (res.status === 403 && text.includes('SUBSCRIPTION_REQUIRED') && !text.includes('OWNER_SUBSCRIPTION_REQUIRED')) {
      onSubscriptionExpired?.();
      throw new Error('SUBSCRIPTION_REQUIRED');
    }
    throw new Error(text || `API ${res.status}`);
  }
  return res.json();
}

export const api = {
  get: (path: string) => apiFetch(path),
  post: (path: string, body: unknown) => apiFetch(path, { method: 'POST', body: JSON.stringify(body) }),
  put: (path: string, body: unknown) => apiFetch(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (path: string, body: unknown) => apiFetch(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path: string) => apiFetch(path, { method: 'DELETE' }),
  upload: (path: string, formData: FormData) => apiFetch(path, { method: 'POST', body: formData }),
};

export function imageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  const token = localStorage.getItem('darzibook-token');
  const sep = path.includes('?') ? '&' : '?';
  return `${API_URL}${path}${token ? `${sep}token=${encodeURIComponent(token)}` : ''}`;
}
