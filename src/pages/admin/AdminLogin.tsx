import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Scissors, Eye, EyeOff, Shield, Mail, KeyRound } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

type Phase = 'gate' | 'code' | 'login';

export default function AdminLogin() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('darzibook-admin-token');
    if (token) navigate('/admin', { replace: true });
  }, [navigate]);
  const [phase, setPhase] = useState<Phase>('gate');
  const [gateToken, setGateToken] = useState('');
  const [, setMaskedEmail] = useState('');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSendCode() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/admin/send-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send code');
        setLoading(false);
        return;
      }
      setMaskedEmail(data.email);
      setPhase('code');
    } catch {
      setError('Network error');
    }
    setLoading(false);
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/admin/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid code');
        setLoading(false);
        return;
      }
      setGateToken(data.gateToken);
      setPhase('login');
      setCode('');
    } catch {
      setError('Network error');
    }
    setLoading(false);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, gateToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 403) {
          setPhase('gate');
          setGateToken('');
        }
        setError(data.error || 'Login failed');
        setLoading(false);
        return;
      }
      localStorage.setItem('darzibook-admin-token', data.accessToken);
      localStorage.setItem('darzibook-admin-refresh-token', data.refreshToken);
      localStorage.setItem('darzibook-admin', JSON.stringify(data.admin));
      if (data.passwordWeak) {
        sessionStorage.setItem('darzibook-admin-password-weak', '1');
        navigate('/admin/settings', { replace: true });
      } else {
        navigate('/admin', { replace: true });
      }
    } catch {
      setError('Network error');
    }
    setLoading(false);
  }

  const [forgotSent, setForgotSent] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);

  async function handleForgotPassword() {
    setForgotLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/admin/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send reset email');
        setForgotLoading(false);
        return;
      }
      setForgotSent(true);
    } catch {
      setError('Network error');
    }
    setForgotLoading(false);
  }

  return (
    <div className="min-h-dvh bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm relative">
        {/* Blurred login form in background for gate/code phases */}
        {phase !== 'login' && (
          <div className="absolute inset-0 pointer-events-none select-none" aria-hidden>
            <div className="blur-md opacity-40 space-y-4 pt-28">
              <div className="h-11 bg-slate-200 rounded-xl" />
              <div className="h-11 bg-slate-200 rounded-xl" />
              <div className="h-12 bg-primary-200 rounded-xl" />
            </div>
          </div>
        )}

        {/* Header */}
        <div className="text-center mb-8 relative">
          <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
            {phase === 'login'
              ? <Scissors size={28} className="text-primary-600" />
              : <Shield size={28} className="text-primary-600" />
            }
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {phase === 'login' ? 'DarziBook Admin' : 'Security Verification'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {phase === 'gate' && 'Verify your identity to access admin panel'}
            {phase === 'code' && 'Enter the code sent to admin email'}
            {phase === 'login' && 'Sign in to manage the platform'}
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium mb-4 relative">
            {error}
          </div>
        )}

        {/* Phase: Gate — Send Code */}
        {phase === 'gate' && (
          <div className="space-y-4 relative">
            <div className="bg-white border-2 border-slate-100 rounded-2xl p-6 text-center space-y-4">
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mx-auto">
                <Mail size={24} className="text-blue-600" />
              </div>
              <p className="text-sm text-slate-600">
                A 6-digit security code will be sent to the admin email address.
              </p>
              <button
                onClick={handleSendCode}
                disabled={loading}
                className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
              >
                {loading ? 'Sending...' : 'Send Security Code'}
              </button>
              <button
                type="button"
                onClick={() => setPhase('login')}
                className="w-full text-sm text-slate-400 font-medium py-1"
              >
                Login with email &amp; password
              </button>
            </div>
          </div>
        )}

        {/* Phase: Code — Enter verification code */}
        {phase === 'code' && (
          <form onSubmit={handleVerifyCode} className="space-y-4 relative">
            <div className="bg-white border-2 border-slate-100 rounded-2xl p-6 space-y-4">
              <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center mx-auto">
                <KeyRound size={24} className="text-amber-600" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5 text-center">
                  Enter Security Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-primary-500 focus:outline-none text-center text-2xl tracking-[0.5em] font-mono transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
              >
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>
              <button
                type="button"
                onClick={() => { setPhase('gate'); setError(''); setCode(''); }}
                className="w-full text-sm text-slate-500 font-medium py-2"
              >
                Resend Code
              </button>
            </div>
          </form>
        )}

        {/* Phase: Login — actual login form */}
        {phase === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4 relative">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@darzibook.com"
                autoFocus
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-primary-500 focus:outline-none text-base transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-primary-500 focus:outline-none text-base transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 active:text-slate-600"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            {forgotSent ? (
              <p className="text-center text-sm text-emerald-600 font-medium pt-2">
                Password reset link sent to admin email. Check your inbox.
              </p>
            ) : (
              <p className="text-center pt-2">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={forgotLoading}
                  className="text-sm text-primary-600 font-semibold"
                >
                  {forgotLoading ? 'Sending...' : 'Forgot Password?'}
                </button>
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
