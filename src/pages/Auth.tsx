import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Scissors, ArrowLeft, Eye, EyeOff, Store, Building2, ChevronDown, MapPin, ArrowRight } from 'lucide-react';
import { useAuth } from '../auth/context';
import { useI18n } from '../i18n/context';
import { useToast } from '../components/Toast';
import { apiFetch } from '../api/client';
import OtpModal from '../components/OtpModal';
import MeasuringTape from '../components/MeasuringTape';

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
      body: JSON.stringify({ phone, purpose: 'register', role }),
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
      : 'border-slate-200 focus:border-primary-500';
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
      {/* Business Type Picker */}
      {(needsBusinessPicker || showBusinessPicker) ? (
        <div className="relative min-h-dvh flex flex-col">
          <MeasuringTape />

          <div className="px-5 pt-4 pb-2 relative z-10">
            <button
              onClick={() => {
                if (showBusinessPicker) { setShowBusinessPicker(false); return; }
                setMode('login');
              }}
              className="flex items-center gap-1.5 text-slate-500 text-sm font-medium active:text-slate-700"
            >
              <ArrowLeft size={18} />
              {t.common.back}
            </button>
          </div>

          <div className="flex-1 px-5 pb-8 relative z-10">
            <div className="max-w-lg mx-auto">
              <div className="mb-8 mt-4">
                <h1 className="text-[26px] font-extrabold text-slate-900 leading-tight">{t.businessType.title}</h1>
                <p className="text-sm text-slate-500 mt-1.5">{t.businessType.subtitle}</p>
              </div>

              <h2 className="text-base font-bold text-primary-700 text-center mb-5">{t.businessType.selectType || 'Select Your Store Type'}</h2>

              <div className="grid grid-cols-2 gap-4">
                {/* Small Shop */}
                <button
                  type="button"
                  onClick={() => handleBusinessTypeSelect('small_shop')}
                  className="flex flex-col rounded-2xl border-2 border-primary-100 bg-white p-4 transition-all active:scale-[0.97] active:border-primary-300 text-left"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-3">
                    <Store size={24} className="text-primary-600" />
                  </div>
                  <h3 className="text-sm font-bold text-primary-700 leading-tight">{t.businessType.smallShop}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-snug">{t.businessType.smallShopDesc}</p>
                  <div className="mt-auto pt-4">
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-50 text-primary-700 text-xs font-semibold">
                      {t.businessType.continue} <ArrowRight size={12} />
                    </span>
                  </div>
                </button>

                {/* Studio / Boutique */}
                <button
                  type="button"
                  onClick={() => handleBusinessTypeSelect('studio')}
                  className="flex flex-col rounded-2xl border-2 border-slate-100 bg-white p-4 transition-all active:scale-[0.97] active:border-primary-300 text-left"
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center mb-3">
                    <Building2 size={24} className="text-slate-600" />
                  </div>
                  <h3 className="text-sm font-bold text-primary-700 leading-tight">{t.businessType.studio}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-snug">{t.businessType.studioDesc}</p>
                  <div className="mt-auto pt-4">
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-600 text-xs font-semibold">
                      {t.businessType.continue} <ArrowRight size={12} />
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative min-h-dvh flex flex-col">
          <MeasuringTape />

          {/* Back button for signup/forgot */}
          {(isSignup || mode === 'forgot') && (
            <div className="px-5 pt-4 pb-2 relative z-10">
              <button
                onClick={() => {
                  if (mode === 'forgot') { goBackToLogin(); return; }
                  if (isSignup) { setMode('login'); setError(''); setFieldErrors({}); setBusinessType(null); return; }
                  navigate('/');
                }}
                className="flex items-center gap-1.5 text-slate-500 text-sm font-medium active:text-slate-700"
              >
                <ArrowLeft size={18} />
                {isSignup ? t.auth.signup : t.common.back}
              </button>
              {isSignup && (
                <>
                  <div className="flex items-center justify-end gap-1 mt-1">
                    <span className="w-2 h-2 rounded-full bg-slate-300" />
                    <span className="w-6 h-2 rounded-full bg-primary-600" />
                  </div>
                  <h1 className="text-[22px] font-extrabold text-slate-900 mt-3">{t.auth.createAccount || 'Create your account'}</h1>
                  <p className="text-sm text-slate-400 mt-1">{t.auth.createAccountDesc || 'Takes under a minute. Your data stays on your shop account.'}</p>
                </>
              )}
            </div>
          )}

          <div className={`flex-1 px-5 pb-8 relative z-10 ${!isSignup && mode !== 'forgot' ? 'flex flex-col' : ''}`}>
            {/* Login header with logo */}
            {mode === 'login' && (
              <div className="pt-8 mb-8 flex-shrink-0">
                <div className="w-11 h-11 mb-5 bg-primary-600 rounded-xl flex items-center justify-center">
                  <Scissors size={22} className="text-white" />
                </div>
                <h1 className="text-[26px] font-extrabold text-slate-900 leading-tight">{t.auth.welcomeBack || 'Welcome back'}</h1>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed max-w-xs">
                  {t.home.tailorDesc || 'Your entire tailoring business in your pocket — customers, measurements, orders and payments.'}
                </p>
              </div>
            )}

            {/* Forgot PIN header */}
            {mode === 'forgot' && (
              <div className="text-center mb-6 mt-4">
                <h1 className="text-2xl font-bold text-slate-900">{t.auth.resetPin}</h1>
                <p className="text-sm text-slate-400 mt-1">{t.auth.verifyIdentity}</p>
              </div>
            )}

            {/* Selected type badge for signup */}
            {isSignup && businessType && isTailor && (
              <div className="flex items-center gap-3 mb-5 mt-3 p-3 bg-primary-50 rounded-xl">
                <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center shrink-0">
                  {businessType === 'studio' ? <Building2 size={18} className="text-slate-600" /> : <Store size={18} className="text-primary-600" />}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-bold text-slate-900">{businessType === 'studio' ? t.businessType.studio : t.businessType.smallShop}</span>
                  <p className="text-xs text-slate-400">Selected store type</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBusinessPicker(true)}
                  className="text-xs font-bold text-primary-600"
                >
                  Change
                </button>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-xl font-medium mb-4">
                {error}
              </div>
            )}

            {/* Forgot PIN Flow */}
            {mode === 'forgot' ? (
              <div className="space-y-4 max-w-sm mx-auto">
                {resetSuccess ? (
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                      <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <p className="text-sm text-emerald-700 font-medium">{t.auth.pinResetSuccess}</p>
                    <button
                      type="button"
                      onClick={goBackToLogin}
                      className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700"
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
                      className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
                    >
                      {loading ? t.common.loading : t.auth.sendOtp}
                    </button>
                    <p className="text-center text-sm text-slate-500 pt-2">
                      <button type="button" onClick={goBackToLogin} className="font-bold text-primary-600">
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
                      className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
                    >
                      {loading ? t.auth.resettingPin : t.auth.resetPin}
                    </button>
                    <p className="text-center text-sm text-slate-500 pt-2">
                      <button type="button" onClick={goBackToLogin} className="font-bold text-primary-600">
                        {t.auth.backToLogin}
                      </button>
                    </p>
                  </form>
                )}
              </div>
            ) : (

            /* Login / Signup Form */
            <form onSubmit={handleSubmit} className="space-y-4 max-w-sm mx-auto w-full">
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
                <div className={`flex items-center rounded-xl border-2 ${fieldBorder('phone')} overflow-hidden transition-colors`}>
                  <span className="px-3.5 py-3 text-base text-slate-500 font-medium border-r border-slate-200 bg-white">+91</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={e => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); clearFieldError('phone'); }}
                    placeholder={t.auth.phonePlaceholder}
                    className="flex-1 px-3 py-3 focus:outline-none text-base tracking-widest bg-white"
                  />
                </div>
                {fieldErrors.phone && <p className="text-xs text-red-500 mt-1">{fieldErrors.phone}</p>}
                {isSignup && (
                  <p className="text-xs text-slate-400 mt-1">{t.auth.otpHint || "We'll send a one-time code to verify this number."}</p>
                )}
              </div>

              {/* PIN — individual boxes */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {mode === 'login' ? (t.auth.enterPin || 'Enter your PIN') : (isSignup ? (t.auth.createPin || 'Create a 4-digit PIN') : t.auth.pin)}<RequiredMark />
                </label>
                <PinBoxes value={pin} onChange={v => { setPin(v); clearFieldError('pin'); }} show={showPin} hasError={!!fieldErrors.pin} />
                {fieldErrors.pin && <p className="text-xs text-red-500 mt-1">{fieldErrors.pin}</p>}
                {mode === 'login' && (
                  <div className="flex justify-end mt-1.5">
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(''); setFieldErrors({}); }}
                      className="text-xs font-semibold text-primary-600"
                    >
                      {t.auth.forgotPin || 'Forgot PIN?'}
                    </button>
                  </div>
                )}
              </div>

              {/* Confirm PIN — not shown in Figma but kept for internal validation; auto-sync */}
              {isSignup && <input type="hidden" value={pin} onChange={() => {}} />}

              {/* Address — signup only */}
              {isSignup && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {isTailor ? t.auth.address : t.auth.customerAddress}
                    {isTailor && <RequiredMark />}
                  </label>
                  <div className="relative">
                    <MapPin size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={address}
                      onChange={e => { setAddress(e.target.value); clearFieldError('address'); }}
                      placeholder={isTailor ? t.auth.addressPlaceholder : t.auth.customerAddressPlaceholder}
                      className={`w-full pl-10 pr-4 py-3 rounded-xl border-2 ${fieldBorder('address')} focus:outline-none text-base transition-colors`}
                    />
                  </div>
                  {fieldErrors.address && <p className="text-xs text-red-500 mt-1">{fieldErrors.address}</p>}
                </div>
              )}

              {/* Terms */}
              {isSignup && (
                <div>
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => { setTermsAccepted(prev => !prev); clearFieldError('terms'); }}
                      className={`mt-0.5 w-5 h-5 shrink-0 rounded border-2 flex items-center justify-center transition-colors ${
                        termsAccepted ? 'bg-primary-600 border-primary-600' : 'border-slate-300 bg-white'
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
                        className="font-semibold underline text-primary-600"
                      >
                        {t.auth.termsAndConditions}
                      </a>
                    </span>
                  </div>
                  {fieldErrors.terms && <p className="text-xs text-red-500 mt-1">{fieldErrors.terms}</p>}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
              >
                {loading
                  ? (mode === 'login' ? t.auth.loggingIn : t.otp.sendingOtp)
                  : (mode === 'login' ? t.auth.login : t.auth.signup)
                }
              </button>

              {/* Toggle mode */}
              <p className="text-center text-sm text-slate-500 pt-4">
                {mode === 'login' ? t.auth.noAccount : t.auth.haveAccount}{' '}
                <button
                  type="button"
                  onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setFieldErrors({}); if (mode === 'signup') setBusinessType(null); }}
                  className="font-bold text-primary-600"
                >
                  {mode === 'login' ? t.auth.signup : t.auth.login}
                </button>
              </p>
            </form>
            )}
          </div>
        </div>
      )}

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

function PinBoxes({ value, onChange, show, hasError }: { value: string; onChange: (v: string) => void; show: boolean; hasError?: boolean }) {
  const refs = [
    useState<HTMLInputElement | null>(null),
    useState<HTMLInputElement | null>(null),
    useState<HTMLInputElement | null>(null),
    useState<HTMLInputElement | null>(null),
  ];

  function handleChange(i: number, v: string) {
    const digit = v.replace(/\D/g, '').slice(-1);
    const arr = value.padEnd(4, ' ').split('');
    arr[i] = digit;
    const newVal = arr.join('').replace(/ /g, '');
    onChange(newVal.slice(0, 4));
    if (digit && i < 3) refs[i + 1][0]?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      refs[i - 1][0]?.focus();
    }
  }

  return (
    <div className="flex gap-3">
      {[0, 1, 2, 3].map(i => (
        <input
          key={i}
          ref={el => { refs[i][1](el); }}
          type={show ? 'text' : 'password'}
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          className={`w-14 h-14 text-center text-xl font-bold rounded-xl border-2 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors ${
            hasError ? 'border-red-400' : value[i] ? 'border-primary-400 bg-primary-50' : 'border-slate-200'
          }`}
        />
      ))}
    </div>
  );
}
