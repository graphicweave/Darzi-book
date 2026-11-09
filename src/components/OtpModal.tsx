import { useState, useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useI18n } from '../i18n/context';

interface Props {
  phone: string;
  isTailor: boolean;
  onVerify: (code: string) => void;
  onResend: () => Promise<void>;
  onBack: () => void;
}

export default function OtpModal({ phone, isTailor, onVerify, onResend, onBack }: Props) {
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [resending, setResending] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  function handleChange(index: number, val: string) {
    if (!/^\d?$/.test(val)) return;
    const chars = code.split('');
    while (chars.length < 6) chars.push('');
    chars[index] = val;
    const newCode = chars.join('');
    setCode(newCode);
    setError('');
    if (val && index < 5) inputs.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      setCode(pasted);
      setError('');
      inputs.current[Math.min(pasted.length, 5)]?.focus();
    }
  }

  function handleVerify() {
    const trimmed = code.replace(/\s/g, '');
    if (trimmed.length !== 6) {
      setError(t.otp.invalidCode);
      return;
    }
    setLoading(true);
    setError('');
    onVerify(trimmed);
  }

  async function handleResend() {
    setResending(true);
    try {
      await onResend();
      setCode('');
      setCountdown(30);
      inputs.current[0]?.focus();
    } catch {
      setError(t.otp.resendFailed);
    }
    setResending(false);
  }

  const masked = phone.slice(0, 2) + '****' + phone.slice(6);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50">
      <div className="bg-white w-full sm:max-w-sm sm:rounded-2xl rounded-t-3xl p-6 space-y-5 animate-slide-up">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-slate-400 active:text-slate-600">
            <ArrowLeft size={20} />
          </button>
          <h2 className="text-lg font-bold text-slate-900">{t.otp.title}</h2>
        </div>

        <p className="text-sm text-slate-500 text-center">
          {t.otp.sentTo}{' '}
          <span className="font-semibold text-slate-700">+91 {masked}</span>
        </p>

        <div className="flex gap-2 justify-center" onPaste={handlePaste}>
          {Array.from({ length: 6 }).map((_, i) => (
            <input
              key={i}
              ref={el => { inputs.current[i] = el; }}
              type="tel"
              inputMode="numeric"
              maxLength={1}
              value={code[i] || ''}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
              className={`w-11 h-13 text-center text-xl font-bold rounded-xl border-2 focus:outline-none transition-colors ${
                error
                  ? 'border-red-400 focus:border-red-500'
                  : isTailor ? 'border-slate-200 focus:border-primary-500' : 'border-slate-200 focus:border-blue-500'
              }`}
            />
          ))}
        </div>

        {error && <p className="text-xs text-red-500 text-center">{error}</p>}

        <button
          onClick={handleVerify}
          disabled={loading || code.replace(/\s/g, '').length !== 6}
          className={`w-full py-3.5 rounded-xl font-bold text-base text-white transition-colors ${
            isTailor
              ? 'bg-primary-600 active:bg-primary-700 disabled:bg-primary-300'
              : 'bg-blue-600 active:bg-blue-700 disabled:bg-blue-300'
          }`}
        >
          {loading ? t.otp.verifying : t.otp.verify}
        </button>

        <p className="text-center text-sm text-slate-500">
          {countdown > 0 ? (
            <>{t.otp.resendIn} {countdown}s</>
          ) : (
            <button
              onClick={handleResend}
              disabled={resending}
              className={`font-semibold ${isTailor ? 'text-primary-600' : 'text-blue-600'}`}
            >
              {resending ? t.otp.resending : t.otp.resend}
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
