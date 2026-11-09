import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Scissors, ArrowLeft, Eye, EyeOff, Users, Store, Building2, Check } from 'lucide-react';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { apiFetch } from '../api/client';
import OtpModal from '../components/OtpModal';

type FieldErrors = Record<string, string>;
type BusinessType = 'small_shop' | 'studio' | null;

export default function Auth() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();

  const role = (params.get('role') as 'TAILOR' | 'CUSTOMER') || 'TAILOR';
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(params.get('mode') === 'signup' ? 'signup' : 'login');
  const bizParam = params.get('biz');
  const [businessType, setBusinessType] = useState<BusinessType>(bizParam === 'studio' ? 'studio' : bizParam === 'solo' ? 'small_shop' : null);
  const [showBusinessPicker, setShowBusinessPicker] = useState(false);
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotOtpSessionId, setForgotOtpSessionId] = useState('');
  const [forgotOtpCode, setForgotOtpCode] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpSessionId, setOtpSessionId] = useState('');

  const isTailor = role === 'TAILOR';
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

  function validate(): boolean {
    const errors: FieldErrors = {};

    if (mode === 'signup') {
      if (!name.trim()) {
        errors.name = t.auth.nameRequired;
      } else if (!/^[\p{L}\s.'-]+$/u.test(name.trim())) {
        errors.name = t.auth.nameInvalid;
      }
    }

    if (!phone) {
      errors.phone = t.auth.phoneRequired;
    } else if (!/^\d{10}$/.test(phone)) {
      errors.phone = t.auth.phoneLength;
    }

    if (!pin) {
      errors.pin = t.auth.pinRequired;
    } else if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      errors.pin = t.auth.pinLength;
    }

    if (mode === 'signup') {
      if (pin !== confirmPin) {
        errors.confirmPin = t.auth.pinMismatch;
      }
      if (isTailor && shopName.trim() && /[<>{}]/.test(shopName)) {
        errors.shopName = t.auth.invalidChars;
      }
      if (isTailor && !address.trim()) {
        errors.address = t.auth.addressRequired;
      } else if (address.trim() && /[<>{}]/.test(address)) {
        errors.address = t.auth.invalidChars;
      }
      if (!termsAccepted) {
        errors.terms = t.auth.termsRequired;
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length > 0;
  }

  async function sendOtp() {
    const res = await fetch(`${API_URL}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setOtpSessionId(data.sessionId);
    setOtpStep(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const hasErrors = validate();
    if (hasErrors) return;

    setLoading(true);
    setError('');

    if (mode === 'login') {
      const result = await login(phone, pin, role);
      setLoading(false);
      if (result.error) setError(result.error);
      else { toast(t.toast.loginSuccess); navigate('/'); }
      return;
    }

    try {
      await sendOtp();
    } catch (err: any) {
      if (err.message === 'OTP service not configured') {
        const result = await register({
          phone, pin, name: name.trim(), role,
          shopName: shopName.trim() || undefined,
          address: address.trim() || undefined,
          termsAccepted,
          businessType: isTailor && businessType === 'studio' ? 'STUDIO' : 'SMALL_SHOP',
        });
        setLoading(false);
        if (result.error) setError(result.error);
        else { toast(t.toast.registerSuccess); navigate('/'); }
        return;
      }
      setError(err.message || 'Failed to send verification code.');
    }
    setLoading(false);
  }

  async function handleOtpVerified(code: string) {
    setOtpStep(false);
    setLoading(true);
    setError('');
    const result = await register({
      phone, pin, name: name.trim(), role,
      shopName: shopName.trim() || undefined,
      address: address.trim() || undefined,
      termsAccepted,
      otpSessionId,
      otpCode: code,
      businessType: isTailor && businessType === 'studio' ? 'STUDIO' : 'SMALL_SHOP',
    });
    setLoading(false);
    if (result.error) setError(result.error);
    else { toast(t.toast.registerSuccess); navigate('/'); }
  }

  async function handleOtpResend() {
    await sendOtp();
  }

  async function handleForgotSendOtp() {
    const errors: FieldErrors = {};
    if (!forgotPhone) errors.forgotPhone = t.auth.phoneRequired;
    else if (forgotPhone.length !== 10) errors.forgotPhone = t.auth.phoneLength;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/auth/forgot-pin/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: forgotPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 503) {
          setForgotStep(3);
          setFieldErrors({});
        } else {
          setError(data.error || t.auth.identityFailed);
        }
      } else {
        setForgotOtpSessionId(data.sessionId);
        setForgotStep(2);
        setFieldErrors({});
      }
    } catch {
      setError(t.auth.identityFailed);
    }
    setLoading(false);
  }

  function handleForgotOtpVerified(code: string) {
    setForgotOtpCode(code);
    setForgotStep(3);
    setError('');
    setFieldErrors({});
  }

  async function handleForgotOtpResend() {
    const res = await fetch(`${API_URL}/api/auth/forgot-pin/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: forgotPhone }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setForgotOtpSessionId(data.sessionId);
  }

  async function handleResetPin(e: React.FormEvent) {
    e.preventDefault();
    const errors: FieldErrors = {};
    if (!newPin) errors.newPin = t.auth.pinRequired;
    else if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) errors.newPin = t.auth.pinLength;
    if (newPin !== confirmNewPin) errors.confirmNewPin = t.auth.pinMismatch;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    setError('');
    try {
      await apiFetch('/api/auth/reset-pin', {
        method: 'POST',
        body: JSON.stringify({ phone: forgotPhone, otpSessionId: forgotOtpSessionId, otpCode: forgotOtpCode, newPin }),
      });
      setResetSuccess(true);
    } catch {
      setError(t.auth.identityFailed);
    }
    setLoading(false);
  }

  function goBackToLogin() {
    setMode('login');
    setForgotStep(1);
    setForgotPhone('');
    setForgotOtpSessionId('');
    setForgotOtpCode('');
    setNewPin('');
    setConfirmNewPin('');
    setResetSuccess(false);
    setError('');
    setFieldErrors({});
  }

  function clearFieldError(field: string) {
    if (fieldErrors[field]) {
      setFieldErrors(prev => { const n = { ...prev }; delete n[field]; return n; });
    }
  }

  function fieldBorder(field: string) {
    return fieldErrors[field]
      ? 'border-red-400 focus:border-red-500'
      : isTailor ? 'border-slate-200 focus:border-primary-500' : 'border-slate-200 focus:border-blue-500';
  }

  const isSignup = mode === 'signup';
  const needsBusinessPicker = isTailor && isSignup && !businessType;

  function RequiredMark() {
    return isSignup ? <span className="text-red-400 ml-0.5">*</span> : null;
  }

  function handleBusinessTypeSelect(type: BusinessType) {
    setBusinessType(type);
    setShowBusinessPicker(false);
  }

  return (
    <div className="min-h-dvh bg-white flex flex-col">
      {/* Header */}
      <div className="px-5 pt-4 pb-2">
        <button
          onClick={() => {
            if (needsBusinessPicker || showBusinessPicker) {
              if (showBusinessPicker) { setShowBusinessPicker(false); return; }
              setMode('login');
              return;
            }
            navigate('/');
          }}
          className="flex items-center gap-1.5 text-slate-500 text-sm font-medium active:text-slate-700"
        >
          <ArrowLeft size={18} />
          {t.common.back}
        </button>
      </div>

      <div className="flex-1 px-5 pb-8">
        {/* Business Type Picker */}
        {(needsBusinessPicker || showBusinessPicker) ? (
          <div className="max-w-lg mx-auto">
            <div className="text-center mb-8 mt-2">
              <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center mx-auto mb-4">
                <Scissors size={28} className="text-primary-600" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">{t.businessType.title}</h1>
              <p className="text-sm text-slate-400 mt-1.5 max-w-xs mx-auto">{t.businessType.subtitle}</p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {/* Small Shop Card */}
              <button
                type="button"
                onClick={() => handleBusinessTypeSelect('small_shop')}
                className="flex flex-col items-center text-center rounded-2xl border-2 border-primary-200 bg-gradient-to-b from-primary-50 to-white p-4 pb-5 transition-all active:scale-[0.97] active:border-primary-400 group"
              >
                <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center mb-3">
                  <Store size={30} className="text-primary-600" />
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-tight">{t.businessType.smallShop}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-snug">{t.businessType.smallShopDesc}</p>

                <div className="w-full mt-3.5 pt-3.5 border-t border-primary-100 space-y-2 text-left">
                  {[t.businessType.smallShopFeat1, t.businessType.smallShopFeat2, t.businessType.smallShopFeat3].map((feat, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Check size={14} className="text-primary-500 shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-600 leading-snug">{feat}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-auto pt-4 w-full">
                  <span className="block w-full py-2 rounded-xl bg-primary-600 text-white text-sm font-bold group-active:bg-primary-700 transition-colors">
                    {t.businessType.continue}
                  </span>
                </div>
              </button>

              {/* Studio / Boutique Card */}
              <button
                type="button"
                onClick={() => handleBusinessTypeSelect('studio')}
                className="flex flex-col items-center text-center rounded-2xl border-2 border-violet-200 bg-gradient-to-b from-violet-50 to-white p-4 pb-5 transition-all active:scale-[0.97] active:border-violet-400 group"
              >
                <div className="w-16 h-16 rounded-2xl bg-violet-100 flex items-center justify-center mb-3">
                  <Building2 size={30} className="text-violet-600" />
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-tight">{t.businessType.studio}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-snug">{t.businessType.studioDesc}</p>

                <div className="w-full mt-3.5 pt-3.5 border-t border-violet-100 space-y-2 text-left">
                  {[t.businessType.studioFeat1, t.businessType.studioFeat2, t.businessType.studioFeat3].map((feat, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Check size={14} className="text-violet-500 shrink-0 mt-0.5" />
                      <span className="text-xs text-slate-600 leading-snug">{feat}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-auto pt-4 w-full">
                  <span className="block w-full py-2 rounded-xl bg-violet-600 text-white text-sm font-bold group-active:bg-violet-700 transition-colors">
                    {t.businessType.continue}
                  </span>
                </div>
              </button>
            </div>
          </div>
        ) : (
        <>
        {/* Identity */}
        <div className="text-center mb-8 mt-4">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${isTailor ? 'bg-primary-100' : 'bg-blue-100'}`}>
            {isTailor
              ? <Scissors size={28} className="text-primary-600" />
              : <Users size={28} className="text-blue-600" />
            }
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === 'forgot' ? t.auth.resetPin : mode === 'login' ? t.auth.login : t.auth.signup}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {mode === 'forgot' ? t.auth.verifyIdentity : isTailor ? t.home.tailorDesc : t.home.customerDesc}
          </p>
          {isSignup && businessType && isTailor && (
            <button
              type="button"
              onClick={() => setShowBusinessPicker(true)}
              className={`inline-flex items-center gap-1.5 mt-2.5 px-3 py-1 rounded-full text-xs font-semibold ${
                businessType === 'studio' ? 'bg-violet-50 text-violet-600' : 'bg-primary-50 text-primary-600'
              }`}
            >
              {businessType === 'studio' ? <Building2 size={13} /> : <Store size={13} />}
              {businessType === 'studio' ? t.businessType.studio : t.businessType.smallShop}
              <span className={businessType === 'studio' ? 'text-violet-400' : 'text-primary-400'}>·</span>
              <span className={`underline ${businessType === 'studio' ? 'text-violet-500' : 'text-primary-500'}`}>{t.businessType.changeSelection}</span>
            </button>
          )}
        </div>

        {/* Forgot PIN Flow */}
        {mode === 'forgot' ? (
          <div className="space-y-4 max-w-sm mx-auto">
            {error && (
              <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium">
                {error}
              </div>
            )}

            {resetSuccess ? (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                </div>
                <p className="text-sm text-emerald-700 font-medium">{t.auth.pinResetSuccess}</p>
                <button
                  type="button"
                  onClick={goBackToLogin}
                  className={`w-full py-3.5 rounded-xl font-bold text-base text-white ${isTailor ? 'bg-primary-600 active:bg-primary-700' : 'bg-blue-600 active:bg-blue-700'}`}
                >
                  {t.auth.backToLogin}
                </button>
              </div>
            ) : forgotStep === 1 ? (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t.auth.phone}<span className="text-red-400 ml-0.5">*</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={forgotPhone}
                    onChange={e => { setForgotPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); clearFieldError('forgotPhone'); }}
                    placeholder={t.auth.phonePlaceholder}
                    className={`w-full px-4 py-3 rounded-xl border-2 ${fieldBorder('forgotPhone')} focus:outline-none text-base tracking-widest transition-colors`}
                  />
                  {fieldErrors.forgotPhone && <p className="text-xs text-red-500 mt-1">{fieldErrors.forgotPhone}</p>}
                </div>
                <button
                  type="button"
                  onClick={handleForgotSendOtp}
                  disabled={loading}
                  className={`w-full py-3.5 rounded-xl font-bold text-base text-white transition-colors ${
                    isTailor
                      ? 'bg-primary-600 active:bg-primary-700 disabled:bg-primary-300'
                      : 'bg-blue-600 active:bg-blue-700 disabled:bg-blue-300'
                  }`}
                >
                  {loading ? t.common.loading : t.auth.sendOtp}
                </button>
                <p className="text-center text-sm text-slate-500 pt-2">
                  <button type="button" onClick={goBackToLogin} className={`font-bold ${isTailor ? 'text-primary-600' : 'text-blue-600'}`}>
                    {t.auth.backToLogin}
                  </button>
                </p>
              </>
            ) : forgotStep === 2 ? (
              <OtpModal
                phone={forgotPhone}
                isTailor={isTailor}
                onVerify={handleForgotOtpVerified}
                onResend={handleForgotOtpResend}
                onBack={() => { setForgotStep(1); setError(''); }}
              />
            ) : (
              <form onSubmit={handleResetPin} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t.auth.newPin}<span className="text-red-400 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      value={newPin}
                      onChange={e => { setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4)); clearFieldError('newPin'); }}
                      placeholder={t.auth.pinPlaceholder}
                      className={`w-full px-4 py-3 rounded-xl border-2 ${fieldBorder('newPin')} focus:outline-none text-base tracking-[0.5em] transition-colors`}
                    />
                    <button type="button" onClick={() => setShowPin(!showPin)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 active:text-slate-600" title={showPin ? t.common.hidePin : t.common.showPin}>
                      {showPin ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                  {fieldErrors.newPin && <p className="text-xs text-red-500 mt-1">{fieldErrors.newPin}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t.auth.confirmNewPin}<span className="text-red-400 ml-0.5">*</span>
                  </label>
                  <input
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    value={confirmNewPin}
                    onChange={e => { setConfirmNewPin(e.target.value.replace(/\D/g, '').slice(0, 4)); clearFieldError('confirmNewPin'); }}
                    placeholder={t.auth.pinPlaceholder}
                    className={`w-full px-4 py-3 rounded-xl border-2 ${fieldBorder('confirmNewPin')} focus:outline-none text-base tracking-[0.5em] transition-colors`}
                  />
                  {fieldErrors.confirmNewPin && <p className="text-xs text-red-500 mt-1">{fieldErrors.confirmNewPin}</p>}
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3.5 rounded-xl font-bold text-base text-white transition-colors ${
                    isTailor
                      ? 'bg-primary-600 active:bg-primary-700 disabled:bg-primary-300'
                      : 'bg-blue-600 active:bg-blue-700 disabled:bg-blue-300'
                  }`}
                >
                  {loading ? t.auth.resettingPin : t.auth.resetPin}
                </button>
                <p className="text-center text-sm text-slate-500 pt-2">
                  <button type="button" onClick={goBackToLogin} className={`font-bold ${isTailor ? 'text-primary-600' : 'text-blue-600'}`}>
                    {t.auth.backToLogin}
                  </button>
                </p>
              </form>
            )}
          </div>
        ) : (

        /* Login / Signup Form */
        <form onSubmit={handleSubmit} className="space-y-4 max-w-sm mx-auto">
          {/* Name — signup only */}
          {isSignup && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                {t.auth.name}<RequiredMark />
              </label>
              <input
                type="text"
                value={name}
                onChange={e => { setName(e.target.value); clearFieldError('name'); }}
                placeholder={t.auth.namePlaceholder}
                className={`w-full px-4 py-3 rounded-xl border-2 ${fieldBorder('name')} focus:outline-none text-base transition-colors`}
              />
              {fieldErrors.name && <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>}
            </div>
          )}

          {/* Shop name — tailor signup only */}
          {isSignup && isTailor && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">{t.auth.shopName}</label>
              <input
                type="text"
                value={shopName}
                onChange={e => { setShopName(e.target.value); clearFieldError('shopName'); }}
                placeholder={t.auth.shopPlaceholder}
                className={`w-full px-4 py-3 rounded-xl border-2 ${fieldBorder('shopName')} focus:outline-none text-base transition-colors`}
              />
              {fieldErrors.shopName && <p className="text-xs text-red-500 mt-1">{fieldErrors.shopName}</p>}
            </div>
          )}

          {/* Phone */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {t.auth.phone}<RequiredMark />
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={e => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); clearFieldError('phone'); }}
              placeholder={t.auth.phonePlaceholder}
              className={`w-full px-4 py-3 rounded-xl border-2 ${fieldBorder('phone')} focus:outline-none text-base tracking-widest transition-colors`}
            />
            {fieldErrors.phone && <p className="text-xs text-red-500 mt-1">{fieldErrors.phone}</p>}
          </div>

          {/* PIN */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {t.auth.pin}<RequiredMark />
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                value={pin}
                onChange={e => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); clearFieldError('pin'); }}
                placeholder={t.auth.pinPlaceholder}
                className={`w-full px-4 py-3 rounded-xl border-2 ${fieldBorder('pin')} focus:outline-none text-base tracking-[0.5em] transition-colors`}
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 active:text-slate-600"
                title={showPin ? t.common.hidePin : t.common.showPin}
              >
                {showPin ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {fieldErrors.pin && <p className="text-xs text-red-500 mt-1">{fieldErrors.pin}</p>}
            {mode === 'login' && (
              <button
                type="button"
                onClick={() => { setMode('forgot'); setError(''); setFieldErrors({}); }}
                className={`text-xs font-semibold mt-1.5 ${isTailor ? 'text-primary-600' : 'text-blue-600'}`}
              >
                {t.auth.forgotPin}
              </button>
            )}
          </div>

          {/* Confirm PIN — signup only */}
          {isSignup && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                {t.auth.confirmPin}<RequiredMark />
              </label>
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                value={confirmPin}
                onChange={e => { setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4)); clearFieldError('confirmPin'); }}
                placeholder={t.auth.pinPlaceholder}
                className={`w-full px-4 py-3 rounded-xl border-2 ${fieldBorder('confirmPin')} focus:outline-none text-base tracking-[0.5em] transition-colors`}
              />
              {fieldErrors.confirmPin && <p className="text-xs text-red-500 mt-1">{fieldErrors.confirmPin}</p>}
            </div>
          )}

          {/* Address — signup only */}
          {isSignup && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                {isTailor ? t.auth.address : t.auth.customerAddress}
                {isTailor && <RequiredMark />}
              </label>
              <input
                type="text"
                value={address}
                onChange={e => { setAddress(e.target.value); clearFieldError('address'); }}
                placeholder={isTailor ? t.auth.addressPlaceholder : t.auth.customerAddressPlaceholder}
                className={`w-full px-4 py-3 rounded-xl border-2 ${isTailor ? fieldBorder('address') : 'border-slate-200 focus:border-blue-500'} focus:outline-none text-base transition-colors`}
              />
              {fieldErrors.address && <p className="text-xs text-red-500 mt-1">{fieldErrors.address}</p>}
            </div>
          )}

          {/* Terms & Conditions — signup only */}
          {isSignup && (
            <div>
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => { setTermsAccepted(prev => !prev); clearFieldError('terms'); }}
                  className={`mt-0.5 w-5 h-5 shrink-0 rounded border-2 flex items-center justify-center transition-colors ${
                    termsAccepted
                      ? isTailor ? 'bg-primary-600 border-primary-600' : 'bg-blue-600 border-blue-600'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {termsAccepted && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  )}
                </button>
                <span
                  onClick={() => { setTermsAccepted(prev => !prev); clearFieldError('terms'); }}
                  className="text-sm text-slate-600 cursor-pointer select-none"
                >
                  {t.auth.termsAccept}{' '}
                  <a
                    href="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={e => e.stopPropagation()}
                    className={`font-semibold underline ${isTailor ? 'text-primary-600' : 'text-blue-600'}`}
                  >
                    {t.auth.termsAndConditions}
                  </a>
                </span>
              </div>
              {fieldErrors.terms && <p className="text-xs text-red-500 mt-1">{fieldErrors.terms}</p>}
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 rounded-xl font-bold text-base text-white transition-colors ${
              isTailor
                ? 'bg-primary-600 active:bg-primary-700 disabled:bg-primary-300'
                : 'bg-blue-600 active:bg-blue-700 disabled:bg-blue-300'
            }`}
          >
            {loading
              ? (mode === 'login' ? t.auth.loggingIn : t.otp.sendingOtp)
              : (mode === 'login' ? t.auth.login : t.auth.signup)
            }
          </button>

          {/* Toggle mode */}
          <p className="text-center text-sm text-slate-500 pt-2">
            {mode === 'login' ? t.auth.noAccount : t.auth.haveAccount}{' '}
            <button
              type="button"
              onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setFieldErrors({}); if (mode === 'signup') setBusinessType(null); }}
              className={`font-bold ${isTailor ? 'text-primary-600' : 'text-blue-600'}`}
            >
              {mode === 'login' ? t.auth.signup : t.auth.login}
            </button>
          </p>
        </form>
        )}
        </>
        )}
      </div>

      {otpStep && (
        <OtpModal
          phone={phone}
          isTailor={isTailor}
          onVerify={handleOtpVerified}
          onResend={handleOtpResend}
          onBack={() => setOtpStep(false)}
        />
      )}
    </div>
  );
}
