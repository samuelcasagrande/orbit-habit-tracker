import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CLAY_ASSETS } from '../assets/clay';
import { useAuth, type OAuthProvider } from '../context/AuthContext';
import { useOrbit } from '../context/OrbitContext';
import type { Language } from '../types/orbit';

type AuthMode = 'signin' | 'signup' | 'reset';

const LANG_OPTIONS: { code: Language; short: string; label: string }[] = [
  { code: 'pt-BR', short: 'PT', label: 'PT — Português' },
  { code: 'en', short: 'EN', label: 'EN — English' },
  { code: 'es', short: 'ES', label: 'ES — Español' },
];

export const LoginScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    session,
    isCloudMode,
    signInWithOAuth,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
  } = useAuth();
  const { profile, setLanguage, showToast } = useOrbit();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // If already authenticated in cloud mode, move straight into the app
  useEffect(() => {
    if (isCloudMode && session) {
      navigate('/', { replace: true });
    }
  }, [isCloudMode, session, navigate]);

  const activeLang = LANG_OPTIONS.find((l) => l.code === profile.language) ?? LANG_OPTIONS[0];

  const handleSocialAuth = async (provider: OAuthProvider) => {
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isCloudMode) {
      navigate(mode === 'signup' ? '/onboarding' : '/');
      return;
    }

    setSubmitting(true);
    const { error } = await signInWithOAuth(provider);
    setSubmitting(false);
    if (error) {
      setErrorMsg(error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (mode === 'reset') {
      if (!email.trim()) {
        setErrorMsg(t('login.emailRequired'));
        return;
      }
      if (!isCloudMode) {
        setInfoMsg(t('login.resetSent'));
        showToast(t('login.resetSent'));
        return;
      }
      setSubmitting(true);
      const { error } = await sendPasswordReset(email);
      setSubmitting(false);
      if (error) {
        setErrorMsg(error);
      } else {
        setInfoMsg(t('login.resetSent'));
      }
      return;
    }

    if (!isCloudMode) {
      navigate(mode === 'signup' ? '/onboarding' : '/');
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg(t('login.emailRequired'));
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setErrorMsg(t('login.passwordMinLength'));
      return;
    }

    setSubmitting(true);
    if (mode === 'signup') {
      const { error, requiresEmailConfirmation } = await signUpWithEmail(email, password);
      setSubmitting(false);
      if (error) {
        setErrorMsg(error);
      } else if (requiresEmailConfirmation) {
        setInfoMsg(t('login.checkEmailConfirm'));
      } else {
        navigate('/onboarding');
      }
    } else {
      const { error } = await signInWithEmail(email, password);
      setSubmitting(false);
      if (error) {
        setErrorMsg(error);
      } else {
        navigate('/');
      }
    }
  };

  return (
    <div className="min-h-dvh bg-surface gemini-top-glow text-on-surface flex flex-col justify-between">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-between px-page-margin py-gutter-xl">
        {/* Top Bar: Cloud/Demo pill + Language Switcher Pill */}
        <header className="flex items-center justify-between gap-gutter-sm">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-label text-label-sm border ${
              isCloudMode
                ? 'bg-vitalidade-container/50 border-vitalidade/40 text-on-vitalidade-container'
                : 'bg-surface-container border-outline-variant text-on-surface-variant'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${isCloudMode ? 'bg-vitalidade' : 'bg-moeda'}`}
            />
            {isCloudMode ? t('common.cloudConnected') : t('common.demoMode')}
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((open) => !open)}
              aria-haspopup="listbox"
              aria-expanded={langMenuOpen}
              aria-label="Selecionar idioma"
              className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container border border-outline-variant px-3 py-1.5 text-on-surface transition-colors duration-state-change hover:bg-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
            >
              <span className="font-label text-label-sm">{activeLang.short}</span>
              <span className="material-symbols-outlined text-body-md text-on-surface-variant" aria-hidden="true">
                expand_more
              </span>
            </button>

            {langMenuOpen && (
              <ul
                role="listbox"
                aria-label="Idiomas disponíveis"
                className="absolute right-0 mt-2 w-40 rounded-md bg-surface-container-high border border-outline-variant py-1 z-30 shadow-lg"
              >
                {LANG_OPTIONS.map((opt) => (
                  <li key={opt.code}>
                    <button
                      type="button"
                      onClick={() => {
                        setLanguage(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left font-label text-label-sm hover:bg-surface-container transition-colors ${
                        opt.code === profile.language ? 'text-intelecto' : 'text-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex flex-col justify-center gap-gutter-xl py-gutter-lg">
          {/* Hero Area */}
          <section className="flex flex-col items-center text-center gap-gutter-md">
            <div className="h-24 w-24 rounded-xl bg-surface-container border border-intelecto/30 p-1 overflow-hidden">
              <img
                src={CLAY_ASSETS.orbitEmblem}
                alt="Emblema 3D Clay do Orbit"
                className="h-full w-full rounded-lg object-cover"
              />
            </div>

            <div className="flex flex-col items-center gap-gutter-xs">
              <h1 className="font-display text-display-lg-mobile text-on-surface">
                {mode === 'reset' ? t('login.resetTitle') : 'Orbit'}
              </h1>
              <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-xs">
                {mode === 'reset'
                  ? t('login.resetDescription')
                  : mode === 'signup'
                    ? t('login.signUpTitle')
                    : t('login.tagline')}
              </p>
            </div>
          </section>

          {mode !== 'reset' && (
            <>
              {/* Social Authentication Stack (PKCE OAuth) */}
              <section aria-label="Entrar com conta social" className="flex flex-col gap-gutter-md">
                {/* 1. Google (High-contrast light pill) */}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSocialAuth('google')}
                  className="w-full inline-flex items-center justify-center gap-gutter-md rounded-full bg-on-surface px-5 py-3 text-surface transition-transform duration-state-change hover:opacity-95 active:scale-[0.99] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  <span className="font-label text-label-lg">{t('login.continueGoogle')}</span>
                </button>

                {/* 2. Facebook */}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSocialAuth('facebook')}
                  className="w-full inline-flex items-center justify-center gap-gutter-md rounded-full bg-surface-container border border-outline-variant px-5 py-3 text-on-surface transition-colors duration-state-change hover:bg-surface-container-high active:scale-[0.99] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
                  </svg>
                  <span className="font-label text-label-lg">{t('login.continueFacebook')}</span>
                </button>

                {/* 3. Apple */}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSocialAuth('apple')}
                  className="w-full inline-flex items-center justify-center gap-gutter-md rounded-full bg-surface-container border border-outline-variant px-5 py-3 text-on-surface transition-colors duration-state-change hover:bg-surface-container-high active:scale-[0.99] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
                >
                  <svg className="h-5 w-5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
                  </svg>
                  <span className="font-label text-label-lg">{t('login.continueApple')}</span>
                </button>
              </section>

              {/* Subtle Divider */}
              <div className="flex items-center gap-gutter-md" role="separator">
                <div className="h-px flex-1 bg-outline-variant" />
                <span className="font-body text-body-sm text-on-surface-variant">
                  {t('login.orEmail')}
                </span>
                <div className="h-px flex-1 bg-outline-variant" />
              </div>
            </>
          )}

          {/* Email & Password Form */}
          <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="email-input" className="font-label text-label-sm text-on-surface-variant">
                {t('login.emailLabel')}
              </label>
              <input
                id="email-input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('login.emailPlaceholder')}
                className="w-full rounded-md bg-surface-container border border-outline-variant px-gutter-lg py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
              />
            </div>

            {mode !== 'reset' && (
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="password-input" className="font-label text-label-sm text-on-surface-variant">
                  {t('login.passwordLabel')}
                </label>
                <div className="relative flex items-center">
                  <input
                    id="password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('login.passwordPlaceholder')}
                    className="w-full rounded-md bg-surface-container border border-outline-variant pl-gutter-lg pr-12 py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                    className="absolute right-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-headline-md">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {mode === 'signin' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    setMode('reset');
                  }}
                  className="font-label text-label-sm text-intelecto hover:underline"
                >
                  {t('login.forgotPassword')}
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-md bg-error-container/50 border border-error/40 px-gutter-md py-gutter-sm text-body-sm text-on-error-container">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-md bg-vitalidade-container/50 border border-vitalidade/40 px-gutter-md py-gutter-sm text-body-sm text-on-vitalidade-container">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full inline-flex items-center justify-center rounded-full bg-primary px-5 py-3.5 text-on-primary transition-colors duration-state-change hover:bg-intelecto active:scale-[0.99] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
            >
              <span className="font-label text-label-lg">
                {submitting
                  ? t('common.loading')
                  : mode === 'reset'
                    ? t('login.sendResetLink')
                    : mode === 'signup'
                      ? t('login.createAccountCta')
                      : t('login.signIn')}
              </span>
            </button>
          </form>

          {!isCloudMode && (
            <p className="text-center font-body text-body-sm text-on-surface-variant/80 text-pretty">
              {t('login.demoNotice')}
            </p>
          )}
        </main>

        {/* Footer Mode Switcher */}
        <footer className="pt-gutter-md text-center">
          {mode === 'reset' ? (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setInfoMsg(null);
                setMode('signin');
              }}
              className="font-label text-label-lg text-intelecto hover:underline"
            >
              {t('login.backToLogin')}
            </button>
          ) : (
            <p className="font-body text-body-md text-on-surface-variant">
              {mode === 'signin' ? t('login.noAccount') : t('login.hasAccount')}
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                }}
                className="font-label text-label-lg text-intelecto hover:underline ml-1.5"
              >
                {mode === 'signin' ? t('login.createAccountCta') : t('login.signIn')}
              </button>
            </p>
          )}
        </footer>
      </div>
    </div>
  );
};
