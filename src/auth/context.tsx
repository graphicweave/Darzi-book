import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

export interface AuthUser {
  id: number;
  phone: string;
  name: string;
  role: 'TAILOR' | 'CUSTOMER';
  shopName?: string;
  lang?: string;
  businessType?: 'SMALL_SHOP' | 'STUDIO';
  studioRole?: 'OWNER' | 'KARIGAR' | null;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (phone: string, pin: string, role?: string) => Promise<{ error?: string }>;
  register: (data: RegisterData) => Promise<{ error?: string }>;
  logout: () => void;
}

interface RegisterData {
  phone: string;
  pin: string;
  name: string;
  role: 'TAILOR' | 'CUSTOMER';
  shopName?: string;
  address?: string;
  securityAnswer?: string;
  termsAccepted: boolean;
  otpSessionId?: string;
  otpCode?: string;
  businessType?: 'SMALL_SHOP' | 'STUDIO';
}

const AuthContext = createContext<AuthContextType | null>(null);

let logoutHandler: (() => void) | null = null;
export function setLogoutHandler(handler: (() => void) | null) { logoutHandler = handler; }
export function triggerLogout() { logoutHandler?.(); }

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const logoutInternal = useCallback(async () => {
    try {
      const refreshToken = localStorage.getItem('darzibook-refresh-token');
      const accessToken = localStorage.getItem('darzibook-token');
      if (refreshToken) {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({ refreshToken }),
        }).catch(() => {});
      }
    } catch { /* ignore */ }
    setToken(null);
    setUser(null);
    localStorage.removeItem('darzibook-token');
    localStorage.removeItem('darzibook-refresh-token');
    localStorage.removeItem('darzibook-user');
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('darzibook-token');
    const savedUser = localStorage.getItem('darzibook-user');
    if (saved && savedUser) {
      try {
        setToken(saved);
        setUser(JSON.parse(savedUser));
      } catch { /* ignore */ }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    setLogoutHandler(() => { logoutInternal(); });
    return () => setLogoutHandler(null);
  }, [logoutInternal]);

  async function login(phone: string, pin: string, role?: string) {
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, pin, role }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || 'Login failed' };

      setToken(data.accessToken);
      setUser(data.user);
      localStorage.setItem('darzibook-token', data.accessToken);
      localStorage.setItem('darzibook-refresh-token', data.refreshToken);
      localStorage.setItem('darzibook-user', JSON.stringify(data.user));
      const localLang = localStorage.getItem('darzibook-lang');
      if (localLang && localLang !== data.user.lang) {
        fetch(`${API_URL}/api/auth/lang`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.accessToken}` },
          body: JSON.stringify({ lang: localLang }),
        }).catch(() => {});
      } else if (data.user.lang && !localLang) {
        window.dispatchEvent(new CustomEvent('darzibook-user-lang', { detail: data.user.lang }));
      }
      return {};
    } catch {
      return { error: 'Network error' };
    }
  }

  async function register(input: RegisterData) {
    try {
      let lang: string | null = null;
      try { lang = localStorage.getItem('darzibook-lang'); } catch {}
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, ...(lang && { lang }) }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || 'Registration failed' };

      setToken(data.accessToken);
      setUser(data.user);
      localStorage.setItem('darzibook-token', data.accessToken);
      localStorage.setItem('darzibook-refresh-token', data.refreshToken);
      localStorage.setItem('darzibook-user', JSON.stringify(data.user));
      localStorage.setItem('darzibook-just-registered', '1');
      if (data.user.lang && !localStorage.getItem('darzibook-lang')) {
        window.dispatchEvent(new CustomEvent('darzibook-user-lang', { detail: data.user.lang }));
      }
      return {};
    } catch {
      return { error: 'Network error' };
    }
  }

  function logout() {
    logoutInternal();
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function useApi() {
  const { token } = useAuth();
  return async (path: string) => {
    const res = await fetch(`${API_URL}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  };
}
