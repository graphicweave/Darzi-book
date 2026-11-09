import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KeyRound, Eye, EyeOff, Check, X, CheckCircle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

export default function AdminResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const checks = [
    { label: 'At least 8 characters', pass: password.length >= 8 },
    { label: 'Uppercase letter', pass: /[A-Z]/.test(password) },
    { label: 'Lowercase letter', pass: /[a-z]/.test(password) },
    { label: 'Number', pass: /\d/.test(password) },
    { label: 'Special character', pass: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) },
  ];

  const allPass = checks.every(c => c.pass);
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allPass || !passwordsMatch) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/admin/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Reset failed');
        setLoading(false);
        return;
      }
      setSuccess(true);
    } catch {
      setError('Network error');
    }
    setLoading(false);
  }

  if (!token) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-slate-600 text-lg font-medium">Invalid reset link</p>
          <p className="text-slate-400 text-sm mt-2">This link is missing or malformed.</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center px-4">
        <div className="w-full max-w-sm text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle size={32} className="text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Password Updated</h1>
          <p className="text-sm text-slate-500">Your admin password has been changed successfully. You can close this tab and log in with your new password.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
            <KeyRound size={28} className="text-primary-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Reset Password</h1>
          <p className="text-sm text-slate-400 mt-1">Enter your new admin password</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">New Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter new password"
                autoFocus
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

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Confirm Password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className={`w-full px-4 py-3 rounded-xl border-2 ${
                confirmPassword && !passwordsMatch ? 'border-red-400' : 'border-slate-200 focus:border-primary-500'
              } focus:outline-none text-base transition-colors`}
            />
            {confirmPassword && !passwordsMatch && (
              <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
            )}
          </div>

          {password && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
              {checks.map(c => (
                <div key={c.label} className="flex items-center gap-2 text-sm">
                  {c.pass
                    ? <Check size={14} className="text-emerald-500" />
                    : <X size={14} className="text-slate-300" />
                  }
                  <span className={c.pass ? 'text-emerald-700' : 'text-slate-400'}>{c.label}</span>
                </div>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !allPass || !passwordsMatch}
            className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
