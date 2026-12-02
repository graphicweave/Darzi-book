import { useState, useEffect } from 'react';
import { Eye, EyeOff, Check, X, AlertTriangle, Loader2 } from 'lucide-react';
import { adminApi } from '../../api/adminClient';

const STRENGTH_RULES = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Number', test: (p: string) => /\d/.test(p) },
  { label: 'Special character', test: (p: string) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(p) },
];

export default function AdminSettings() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [weakWarning, setWeakWarning] = useState(false);

  const [trialDays, setTrialDays] = useState('');
  const [trialLoading, setTrialLoading] = useState(true);
  const [trialSaving, setTrialSaving] = useState(false);
  const [trialSaved, setTrialSaved] = useState(false);

  useEffect(() => {
    const weak = sessionStorage.getItem('darzibook-admin-password-weak');
    if (weak) setWeakWarning(true);
    adminApi('/api/admin/settings/app')
      .then((data: Record<string, string>) => {
        setTrialDays(data.TRIAL_DAYS || '90');
      })
      .catch(() => setTrialDays('90'))
      .finally(() => setTrialLoading(false));
  }, []);

  const allRulesPass = STRENGTH_RULES.every(r => r.test(newPassword));
  const passwordsMatch = newPassword === confirmPassword;
  const canSubmit = currentPassword && allRulesPass && passwordsMatch && confirmPassword;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await adminApi('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setSuccess('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      sessionStorage.removeItem('darzibook-admin-password-weak');
      setWeakWarning(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to change password';
      setError(msg.includes('API error') ? 'Failed to change password. Check your current password.' : msg);
    }
    setLoading(false);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Settings</h1>

      {weakWarning && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-xl font-medium mb-6 flex items-start gap-2.5">
          <AlertTriangle size={18} className="text-amber-500 mt-0.5 shrink-0" />
          <span>Your password doesn't meet security requirements. Please update it.</span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Change Password</h2>

        {error && (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium mb-4">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-emerald-50 text-emerald-600 text-sm px-4 py-3 rounded-xl font-medium mb-4">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Current Password</label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-primary-500 focus:outline-none text-base transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 active:text-slate-600"
                title={showCurrent ? 'Hide password' : 'Show password'}
              >
                {showCurrent ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">New Password</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-primary-500 focus:outline-none text-base transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 active:text-slate-600"
                title={showNew ? 'Hide password' : 'Show password'}
              >
                {showNew ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {newPassword && (
            <div className="bg-slate-50 rounded-xl p-3 space-y-1.5">
              {STRENGTH_RULES.map(rule => {
                const passes = rule.test(newPassword);
                return (
                  <div key={rule.label} className="flex items-center gap-2 text-sm">
                    {passes
                      ? <Check size={14} className="text-emerald-500" />
                      : <X size={14} className="text-slate-300" />
                    }
                    <span className={passes ? 'text-emerald-600' : 'text-slate-400'}>{rule.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Confirm New Password</label>
            <input
              type={showNew ? 'text' : 'password'}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className={`w-full px-4 py-3 rounded-xl border-2 focus:outline-none text-base transition-colors ${
                confirmPassword && !passwordsMatch
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-slate-200 focus:border-primary-500'
              }`}
            />
            {confirmPassword && !passwordsMatch && (
              <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !canSubmit}
            className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
      {/* Trial Days Setting */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg mt-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-1">Free Trial Period</h2>
        <p className="text-sm text-slate-400 mb-4">Number of days new tailors get free access</p>

        {trialLoading ? (
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <Loader2 size={16} className="animate-spin" /> Loading...
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <input
              type="number"
              min="1"
              max="365"
              value={trialDays}
              onChange={e => { setTrialDays(e.target.value); setTrialSaved(false); }}
              className="w-24 px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-primary-500 focus:outline-none text-base text-center font-semibold transition-colors"
            />
            <span className="text-sm text-slate-500">days</span>
            <button
              disabled={trialSaving || !trialDays || parseInt(trialDays) < 1}
              onClick={async () => {
                setTrialSaving(true);
                setTrialSaved(false);
                try {
                  await adminApi('/api/admin/settings/app', {
                    method: 'PUT',
                    body: JSON.stringify({ key: 'TRIAL_DAYS', value: trialDays }),
                  });
                  setTrialSaved(true);
                } catch {}
                setTrialSaving(false);
              }}
              className="px-5 py-3 rounded-xl font-bold text-sm text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
            >
              {trialSaving ? '...' : 'Save'}
            </button>
            {trialSaved && <span className="text-sm text-emerald-600 font-medium">Saved!</span>}
          </div>
        )}
      </div>
    </div>
  );
}
