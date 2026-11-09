const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

let adminRefreshPromise: Promise<string | null> | null = null;

async function refreshAdminToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('darzibook-admin-refresh-token');
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_URL}/api/admin/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      localStorage.removeItem('darzibook-admin-token');
      localStorage.removeItem('darzibook-admin-refresh-token');
      return null;
    }

    const data = await res.json();
    localStorage.setItem('darzibook-admin-token', data.accessToken);
    localStorage.setItem('darzibook-admin-refresh-token', data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

function getNewAdminToken(): Promise<string | null> {
  if (!adminRefreshPromise) {
    adminRefreshPromise = refreshAdminToken().finally(() => { adminRefreshPromise = null; });
  }
  return adminRefreshPromise;
}

export async function adminApi(path: string, options?: RequestInit) {
  const token = localStorage.getItem('darzibook-admin-token');
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });

  if (res.status === 401) {
    const newToken = await getNewAdminToken();
    if (newToken) {
      const retryRes = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${newToken}`,
          ...options?.headers,
        },
      });
      if (retryRes.status === 401) {
        localStorage.removeItem('darzibook-admin-token');
        localStorage.removeItem('darzibook-admin-refresh-token');
        window.location.href = '/admin/login';
        throw new Error('Unauthorized');
      }
      if (!retryRes.ok) throw new Error(`API error ${retryRes.status}`);
      return retryRes.json();
    }
    localStorage.removeItem('darzibook-admin-token');
    localStorage.removeItem('darzibook-admin-refresh-token');
    window.location.href = '/admin/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}
