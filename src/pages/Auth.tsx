import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Scissors, ChevronLeft, ChevronDown, Eye, EyeOff, Store, Building2, MapPin, ArrowRight } from 'lucide-react';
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

    if (mode === 'signup' && pin && confirmPin !== pin) {
      errors.confirmPin = t.auth.pinMismatch;
    }

    if (mode === 'signup') {
      if (isTailor && !shopName.trim()) {
        errors.shopName = t.auth.shopNameRequired || 'Shop name is required';
      } else if (isTailor && /[<>{}]/.test(shopName)) {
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

  function handleBusinessTypeSelect(type: BusinessType) {
    setBusinessType(type);
    setShowBusinessPicker(false);
  }

  return (
    <div className="min-h-dvh bg-white flex flex-col">
      {/* Business Type Picker */}
      {(needsBusinessPicker || showBusinessPicker) ? (
        <div className="relative min-h-dvh flex flex-col">
          <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-b from-emerald-50/80 via-emerald-50/40 to-transparent pointer-events-none" />
          <MeasuringTape />

          <div className="px-5 pt-4 pb-2 relative z-10 flex items-center justify-between max-w-lg mx-auto w-full">
            <button
              onClick={() => {
                if (showBusinessPicker) { setShowBusinessPicker(false); return; }
                setMode('login');
              }}
              className="text-primary-600 active:text-primary-800"
            >
              <ChevronLeft size={26} strokeWidth={2.5} />
            </button>
            <div className="w-6 h-1 rounded-full bg-primary-500" />
          </div>

          <div className="flex-1 px-5 pb-8 relative z-10 flex flex-col justify-center">
            <div className="max-w-lg mx-auto">
              <div className="mb-6 text-center">
                <h1 className="text-2xl font-bold text-slate-900 leading-tight">{t.businessType.title}</h1>
                <p className="text-[13px] text-slate-400 mt-2 leading-relaxed">{t.businessType.subtitle}</p>
              </div>

              <h2 className="text-base font-bold text-primary-600 text-center mb-5">{t.businessType.selectType || 'Select Your Store Type'}</h2>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleBusinessTypeSelect('small_shop')}
                  className="flex flex-col items-start rounded-xl border border-primary-200 bg-white p-4 transition-all active:scale-[0.97] active:border-primary-400 text-left"
                >
                  <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center mb-2.5">
                    <Store size={20} className="text-primary-600" />
                  </div>
                  <h3 className="text-[13px] font-bold text-slate-900 leading-tight">{t.businessType.smallShop}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-snug">{t.businessType.smallShopDesc}</p>
                  <div className="mt-auto pt-3">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary-100 text-primary-700 text-[13px] font-semibold">
                      {t.businessType.continue} <ArrowRight size={14} />
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleBusinessTypeSelect('studio')}
                  className="flex flex-col items-start rounded-xl border border-primary-200 bg-white p-4 transition-all active:scale-[0.97] active:border-primary-400 text-left"
                >
                  <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center mb-2.5">
                    <Building2 size={20} className="text-primary-600" />
                  </div>
                  <h3 className="text-[13px] font-bold text-slate-900 leading-tight">{t.businessType.studio}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-snug">{t.businessType.studioDesc}</p>
                  <div className="mt-auto pt-3">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary-100 text-primary-700 text-[13px] font-semibold">
                      {t.businessType.continue} <ArrowRight size={14} />
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative min-h-dvh flex flex-col">
          {/* Green gradient wash behind measuring tape */}
          <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-b from-emerald-50/80 via-emerald-50/40 to-transparent pointer-events-none" />
          <MeasuringTape />

          {/* Back button + header for signup/forgot */}
          {(isSignup || mode === 'forgot') && (
            <div className="px-5 relative z-10 max-w-lg mx-auto w-full">
              <div className="pt-4 pb-2 flex items-center justify-between">
                <button
                  onClick={() => {
                    if (mode === 'forgot') { goBackToLogin(); return; }
                    if (isSignup) { setMode('login'); setError(''); setFieldErrors({}); setBusinessType(null); return; }
                    navigate('/');
                  }}
                  className="text-primary-600 active:text-primary-800"
                >
                  <ChevronLeft size={26} strokeWidth={2.5} />
                </button>
                <div className="w-6 h-1 rounded-full bg-primary-500" />
              </div>
              {isSignup && (
                <div className="mt-2">
                  <h1 className="text-2xl font-bold text-slate-900">{t.auth.createAccount}</h1>
                  <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">{t.auth.createAccountDesc}</p>
                </div>
              )}
            </div>
          )}

          <div className={`flex-1 px-5 pb-8 relative z-10 max-w-lg mx-auto w-full ${!isSignup && mode !== 'forgot' ? 'flex flex-col justify-center' : ''}`}>
            {/* Login header — logo + tagline */}
            {mode === 'login' && (
              <div className="pb-8 flex-shrink-0 text-center">
                <div className="w-24 h-24 mx-auto mb-5">
                  <Scissors size={80} className="text-primary-800 mx-auto" strokeWidth={1.2} />
                </div>
                <p className="text-sm text-slate-500 leading-relaxed px-6">
                  {t.auth.loginTagline}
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

            {/* Selected type — inline label + dropdown */}
            {isSignup && businessType && isTailor && (
              <div className="flex items-center gap-3 mb-5 mt-4">
                <span className="text-base font-bold text-primary-600 whitespace-nowrap">{t.businessType.selectedType || 'Selected Type'}</span>
                <button
                  type="button"
                  onClick={() => setShowBusinessPicker(true)}
                  className="flex-1 flex items-center justify-between px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900"
                >
                  <span>{businessType === 'studio' ? t.businessType.studio : t.businessType.smallShop}</span>
                  <ChevronDown size={18} className="text-slate-400" />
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
                        placeholder="10 - digit mobile number"
                        className={`w-full px-4 py-3.5 rounded-xl border ${fieldBorder('forgotPhone')} focus:outline-none text-sm transition-colors`}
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
                          placeholder="4 - digit PIN"
                          className={`w-full px-4 py-3.5 rounded-xl border ${fieldBorder('newPin')} focus:outline-none text-sm tracking-[0.3em] transition-colors`}
                        />
                        <button type="button" onClick={() => setShowPin(!showPin)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 active:text-slate-600" title={showPin ? t.common.hidePin : t.common.showPin}>
                          {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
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
                        placeholder="4 - digit PIN"
                        className={`w-full px-4 py-3.5 rounded-xl border ${fieldBorder('confirmNewPin')} focus:outline-none text-sm tracking-[0.3em] transition-colors`}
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
            <form onSubmit={handleSubmit} className="space-y-5 max-w-sm mx-auto w-full">
              {/* Enter Your Name — signup only */}
              {isSignup && (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">{t.auth.enterName}</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => { setName(e.target.value); clearFieldError('name'); }}
                    placeholder={t.auth.fullNamePlaceholder}
                    className={`w-full px-4 py-3 rounded-xl border ${fieldBorder('name')} focus:outline-none text-sm transition-colors`}
                  />
                  {fieldErrors.name && <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>}
                </div>
              )}

              {/* Shop Name — tailor signup only */}
              {isSignup && isTailor && (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">{t.auth.shopNameLabel}</label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={e => { setShopName(e.target.value); clearFieldError('shopName'); }}
                    placeholder={t.auth.shopNamePlaceholder}
                    className={`w-full px-4 py-3 rounded-xl border ${fieldBorder('shopName')} focus:outline-none text-sm transition-colors`}
                  />
                  {fieldErrors.shopName && <p className="text-xs text-red-500 mt-1">{fieldErrors.shopName}</p>}
                </div>
              )}

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">{t.auth.phoneLabel}</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={e => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); clearFieldError('phone'); }}
                  placeholder="10 - digit mobile number"
                  className={`w-full px-4 py-3 rounded-xl border ${fieldBorder('phone')} focus:outline-none text-sm transition-colors placeholder:text-slate-400`}
                />
                {fieldErrors.phone && <p className="text-xs text-red-500 mt-1">{fieldErrors.phone}</p>}
              </div>

              {/* Enter Pin */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">{t.auth.enterPin}</label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={4}
                    value={pin}
                    onChange={e => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); clearFieldError('pin'); }}
                    placeholder="4 - digit PIN"
                    className={`w-full px-4 py-3 rounded-xl border ${fieldBorder('pin')} focus:outline-none text-sm tracking-[0.3em] transition-colors placeholder:tracking-normal placeholder:text-slate-400`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 active:text-slate-600"
                    title={showPin ? t.common.hidePin : t.common.showPin}
                  >
                    {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {fieldErrors.pin && <p className="text-xs text-red-500 mt-1">{fieldErrors.pin}</p>}
                {mode === 'login' && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(''); setFieldErrors({}); }}
                      className="text-sm font-semibold text-primary-600"
                    >
                      {t.auth.forgotPin}
                    </button>
                  </div>
                )}
              </div>

              {/* Confirm Pin — signup only */}
              {isSignup && (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">{t.auth.confirmPinLabel}</label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={4}
                      value={confirmPin}
                      onChange={e => { setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4)); clearFieldError('confirmPin'); }}
                      placeholder="4 - digit PIN"
                      className={`w-full px-4 py-3 rounded-xl border ${fieldBorder('confirmPin')} focus:outline-none text-sm tracking-[0.3em] transition-colors placeholder:tracking-normal placeholder:text-slate-400`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 active:text-slate-600"
                    >
                      {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {fieldErrors.confirmPin && <p className="text-xs text-red-500 mt-1">{fieldErrors.confirmPin}</p>}
                </div>
              )}

              {/* Shop Address — signup only */}
              {isSignup && (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">{t.auth.shopAddressLabel}</label>
                  <div className="relative">
                    <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={address}
                      onChange={e => { setAddress(e.target.value); clearFieldError('address'); }}
                      placeholder={t.auth.shopAddressPlaceholder}
                      className={`w-full pl-10 pr-4 py-3 rounded-xl border ${fieldBorder('address')} focus:outline-none text-sm transition-colors`}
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
                      I accept the{' '}
                      <a
                        href="/terms"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="font-semibold underline text-primary-600"
                      >
                        Terms & Conditions.
                      </a>
                    </span>
                  </div>
                  {fieldErrors.terms && <p className="text-xs text-red-500 mt-1">{fieldErrors.terms}</p>}
                </div>
              )}

              {/* Sign In / Sign Up button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl font-bold text-base text-white bg-primary-600 active:bg-primary-700 disabled:bg-primary-300 transition-colors"
              >
                {loading
                  ? (mode === 'login' ? t.auth.loggingIn : t.otp.sendingOtp)
                  : (mode === 'login' ? (t.auth.signIn || 'Sign In') : t.auth.signup)
                }
              </button>

              {/* Toggle mode */}
              <div className="pt-5">
                <p className="text-center text-sm text-slate-500">
                  {mode === 'login' ? t.auth.noAccount : t.auth.haveAccount}{' '}
                  <button
                    type="button"
                    onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setFieldErrors({}); if (mode === 'signup') setBusinessType(null); }}
                    className="font-bold text-primary-600"
                  >
                    {mode === 'login' ? t.auth.signUpLink : t.auth.loginLink}
                  </button>
                </p>
              </div>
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
