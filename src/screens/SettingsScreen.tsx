import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../context/AuthContext';
import { useOrbit } from '../context/OrbitContext';
import { usePwaInstall } from '../hooks/usePwaInstall';
import {
  getActivePushSubscription,
  getNotificationPermission,
  sendLocalTestNotification,
  subscribeToWebPush,
  unsubscribeFromWebPush,
  type PushPermissionState,
} from '../services/pushNotifications';
import type { Language, NotificationPrefs } from '../types/orbit';

const LANGUAGE_CARDS: { code: Language; label: string }[] = [
  { code: 'pt-BR', label: 'Português (Brasil)' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
];

export const SettingsScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    isCloudMode,
    user,
    linkedProviders,
    linkOAuthProvider,
    updatePassword,
    signOut,
  } = useAuth();
  const {
    profile,
    setLanguage,
    toggleNotificationPref,
    toggleProviderConnection,
    resetDemoData,
    exportMockDataJson,
    showToast,
  } = useOrbit();
  const { isInstalled, canPromptInstall, isIosSafari, promptInstall } = usePwaInstall();

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Web Push device state
  const [permission, setPermission] = useState<PushPermissionState>(getNotificationPermission);
  const [hasPushSub, setHasPushSub] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    void getActivePushSubscription().then((sub) => {
      setHasPushSub(Boolean(sub));
      setPermission(getNotificationPermission());
    });
  }, []);

  const googleConnected = isCloudMode ? linkedProviders.google : profile.connectedProviders.google;
  const facebookConnected = isCloudMode
    ? linkedProviders.facebook
    : profile.connectedProviders.facebook;
  const displayEmail = isCloudMode && user?.email ? user.email : profile.email;

  const notificationRows: { key: keyof NotificationPrefs; label: string }[] = [
    { key: 'habitReminders', label: t('settings.habitReminders') },
    { key: 'streakRiskAlert', label: t('settings.streakRisk') },
    { key: 'perfectDaySummary', label: t('settings.perfectDaySummary') },
  ];

  const handleEnableOrDisablePush = async () => {
    setPushBusy(true);
    try {
      if (hasPushSub) {
        await unsubscribeFromWebPush(user?.id ?? null);
        setHasPushSub(false);
        showToast(t('push.unsubscribedToast'));
      } else {
        const res = await subscribeToWebPush(user?.id ?? null);
        setPermission(getNotificationPermission());
        if (res.status === 'subscribed') {
          setHasPushSub(true);
          showToast(t('push.subscribedToast'));
        } else if (res.status === 'local_granted') {
          showToast(t('push.localGrantedToast'));
        } else if (res.status === 'denied') {
          showToast(t('push.deniedToast'));
        } else if (res.message) {
          showToast(res.message);
        }
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestNotification = async () => {
    const ok = await sendLocalTestNotification(t('push.testSentTitle'), t('push.testSentBody'));
    setPermission(getNotificationPermission());
    showToast(ok ? t('push.testSentToast') : t('push.deniedToast'));
  };

  const handleInstallClick = async () => {
    if (canPromptInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        showToast(t('pwa.installAcceptedToast'));
      }
    } else if (isIosSafari) {
      showToast(t('pwa.iosTip'));
    } else {
      showToast(t('pwa.installManualToast'));
    }
  };

  const handleProviderClick = async (provider: 'google' | 'facebook') => {
    if (!isCloudMode) {
      toggleProviderConnection(provider);
      return;
    }
    const alreadyLinked = provider === 'google' ? googleConnected : facebookConnected;
    if (alreadyLinked) return;
    const { error } = await linkOAuthProvider(provider);
    if (error) showToast(error);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 6) {
      setPasswordError(t('login.passwordMinLength'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('settings.passwordsMismatch'));
      return;
    }
    setSavingPassword(true);
    const { error } = await updatePassword(newPassword);
    setSavingPassword(false);
    if (error) {
      setPasswordError(error);
    } else {
      setPasswordModalOpen(false);
      setNewPassword('');
      setConfirmPassword('');
      showToast(t('settings.passwordUpdatedToast'));
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const notificationsEnabled = permission === 'granted';

  const pushBadgeLabel =
    permission === 'unsupported'
      ? t('push.statusUnsupported')
      : permission === 'denied'
        ? t('push.statusBlocked')
        : notificationsEnabled
          ? t('push.statusEnabled')
          : t('push.statusOff');

  const pushBadgeColor = notificationsEnabled
    ? 'text-vitalidade'
    : permission === 'denied'
      ? 'text-error'
      : 'text-on-surface-variant';

  return (
    <AppShell showBottomNav={false}>
      {/* Top Navigation Bar */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => navigate('/perfil')}
          aria-label={t('common.back')}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container border border-outline-variant text-on-surface transition-colors duration-state-change hover:bg-surface-container-high"
        >
          <span className="material-symbols-outlined text-headline-md">arrow_back</span>
        </button>
        <h1 className="font-headline text-headline-md text-on-surface">{t('settings.title')}</h1>
        <div className="w-10" aria-hidden="true" />
      </header>

      {/* Main Content */}
      <main className="flex-1 px-page-margin pb-gutter-xl flex flex-col gap-gutter-xl">
        {/* Section 1: Live Language Switcher */}
        <section aria-labelledby="idioma-heading" className="flex flex-col gap-gutter-sm">
          <h2 id="idioma-heading" className="font-label text-label-sm text-on-surface-variant px-1">
            {t('settings.appLanguage')}
          </h2>

          <div
            role="radiogroup"
            aria-label={t('settings.appLanguage')}
            className="rounded-lg bg-surface-container border border-outline-variant p-gutter-md grid grid-cols-1 lg:grid-cols-3 gap-gutter-sm"
          >
            {LANGUAGE_CARDS.map((lang) => {
              const active = profile.language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setLanguage(lang.code)}
                  className={`w-full flex items-center justify-between gap-gutter-md rounded-md border px-gutter-lg py-3 text-left transition-colors duration-state-change ${
                    active
                      ? 'bg-intelecto-container/50 border-intelecto'
                      : 'bg-surface-container-high border-outline-variant hover:border-intelecto/40'
                  }`}
                >
                  <div className="flex items-center gap-gutter-md">
                    <span
                      className={`material-symbols-outlined text-title-md ${
                        active
                          ? 'material-symbols-filled text-intelecto'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {active ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    <span
                      className={`font-title text-title-md ${
                        active ? 'text-on-surface' : 'text-on-surface-variant'
                      }`}
                    >
                      {lang.label}
                    </span>
                  </div>
                  {active && (
                    <span className="rounded-full bg-primary px-2.5 py-0.5 font-label text-label-sm text-on-primary">
                      {t('settings.activeBadge')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="font-body text-body-sm text-on-surface-variant px-1 text-pretty">
            {t('settings.languageHelper')}
          </p>
        </section>

        {/* Section 2: Account & Login */}
        <section aria-labelledby="conta-heading" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between px-1">
            <h2 id="conta-heading" className="font-label text-label-sm text-on-surface-variant">
              {t('settings.accountSection')}
            </h2>
            <span
              className={`font-label text-label-sm ${
                isCloudMode ? 'text-vitalidade' : 'text-on-surface-variant'
              }`}
            >
              {isCloudMode ? t('common.cloudConnected') : t('common.demoMode')}
            </span>
          </div>

          <div className="rounded-lg bg-surface-container border border-outline-variant divide-y divide-outline-variant">
            <div className="p-gutter-lg flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                {t('settings.connectedEmail')}
              </span>
              <span className="font-title text-title-md text-on-surface">{displayEmail}</span>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant">
                {t('settings.linkedProviders')}
              </span>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => void handleProviderClick('google')}
                  className={`inline-flex items-center gap-gutter-xs rounded-full px-3 py-1 font-label text-label-sm transition-colors ${
                    googleConnected
                      ? 'bg-vitalidade-container text-on-vitalidade-container'
                      : 'bg-surface-container-high border border-outline-variant text-intelecto hover:border-intelecto/40'
                  }`}
                >
                  Google • {googleConnected ? t('settings.connected') : t('settings.connect')}
                </button>
                <button
                  type="button"
                  onClick={() => void handleProviderClick('facebook')}
                  className={`inline-flex items-center gap-gutter-xs rounded-full px-3 py-1 font-label text-label-sm transition-colors ${
                    facebookConnected
                      ? 'bg-vitalidade-container text-on-vitalidade-container'
                      : 'bg-surface-container-high border border-outline-variant text-intelecto hover:border-intelecto/40'
                  }`}
                >
                  Facebook • {facebookConnected ? t('settings.connected') : t('settings.connect')}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!isCloudMode) {
                  showToast(t('settings.passwordDemoToast'));
                  return;
                }
                setPasswordError(null);
                setNewPassword('');
                setConfirmPassword('');
                setPasswordModalOpen(true);
              }}
              className="w-full p-gutter-lg flex items-center justify-between gap-gutter-md text-left hover:bg-surface-container-high transition-colors duration-state-change"
            >
              <span className="font-title text-title-md text-on-surface">
                {t('settings.changePassword')}
              </span>
              <span className="material-symbols-outlined text-headline-md text-on-surface-variant">
                chevron_right
              </span>
            </button>
          </div>
        </section>

        {/* Section 3: Notifications & Reminders (Live Web Push + Test Notification) */}
        <section aria-labelledby="notif-heading" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between px-1">
            <h2 id="notif-heading" className="font-label text-label-sm text-on-surface-variant">
              {t('settings.notificationsSection')}
            </h2>
            <span className={`font-label text-label-sm ${pushBadgeColor}`}>{pushBadgeLabel}</span>
          </div>

          <div className="rounded-lg bg-surface-container border border-outline-variant divide-y divide-outline-variant">
            {/* Master Activation Banner when Browser Notifications are NOT granted */}
            {!notificationsEnabled && (
              <div className="p-gutter-lg flex flex-col gap-gutter-sm bg-surface-container-high/40">
                <div className="flex items-start justify-between gap-gutter-md">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-title-md text-on-surface">
                      {permission === 'denied'
                        ? t('push.statusBlocked')
                        : permission === 'unsupported'
                          ? t('push.statusUnsupported')
                          : t('push.disabledBannerTitle')}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {permission === 'denied'
                        ? t('push.deniedHint')
                        : t('push.disabledBannerDesc')}
                    </span>
                  </div>
                </div>
                {permission !== 'unsupported' && permission !== 'denied' && (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleEnableOrDisablePush()}
                    className="w-full inline-flex items-center justify-center gap-gutter-xs rounded-full bg-primary px-4 py-2.5 font-label text-label-lg text-on-primary hover:bg-intelecto disabled:opacity-50 transition-colors"
                  >
                    <span className="material-symbols-outlined text-title-md">
                      notifications_active
                    </span>
                    <span>{t('push.activateMasterBtn')}</span>
                  </button>
                )}
              </div>
            )}

            {notificationRows.map((row) => {
              const prefOn = profile.notificationPrefs[row.key];
              const visuallyOn = notificationsEnabled && prefOn;
              return (
                <div
                  key={row.key}
                  className={`p-gutter-lg flex items-center justify-between gap-gutter-md transition-opacity ${
                    notificationsEnabled ? 'opacity-100' : 'opacity-45'
                  }`}
                >
                  <span className="font-body text-body-md text-on-surface">{row.label}</span>
                  <button
                    type="button"
                    role="switch"
                    disabled={!notificationsEnabled}
                    aria-checked={visuallyOn}
                    aria-label={row.label}
                    onClick={() => toggleNotificationPref(row.key)}
                    className={`relative inline-flex h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors duration-state-change ${
                      notificationsEnabled ? 'cursor-pointer' : 'cursor-not-allowed'
                    } ${
                      visuallyOn
                        ? 'bg-primary'
                        : 'bg-surface-container-high border border-outline-variant'
                    }`}
                  >
                    <span
                      className={`inline-block rounded-full transition-transform duration-state-change ${
                        visuallyOn
                          ? 'h-6 w-6 translate-x-5 bg-on-primary'
                          : 'h-5 w-5 translate-x-0 bg-on-surface-variant'
                      }`}
                    />
                  </button>
                </div>
              );
            })}

            {/* Device Web Push Controls (only shown when notifications are enabled) */}
            {notificationsEnabled && (
              <div className="p-gutter-lg flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() => void handleEnableOrDisablePush()}
                  className={`flex-1 inline-flex items-center justify-center gap-gutter-xs rounded-full px-4 py-2.5 font-label text-label-sm transition-colors disabled:opacity-50 ${
                    hasPushSub
                      ? 'bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-error'
                      : 'bg-intelecto-container border border-intelecto/40 text-on-intelecto-container hover:bg-primary hover:text-on-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md">
                    {hasPushSub ? 'notifications_off' : 'notifications_active'}
                  </span>
                  <span>{hasPushSub ? t('push.disableBtn') : t('push.enableBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleTestNotification()}
                  className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-surface-container-high border border-outline-variant px-4 py-2.5 font-label text-label-sm text-on-surface hover:border-intelecto/40 transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md text-moeda">
                    send
                  </span>
                  <span>{t('push.testBtn')}</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Section 4: Data & App (+ PWA Install Row) */}
        <section aria-labelledby="dados-heading" className="flex flex-col gap-gutter-sm">
          <h2 id="dados-heading" className="font-label text-label-sm text-on-surface-variant px-1">
            {t('settings.dataSection')}
          </h2>

          <div className="rounded-lg bg-surface-container border border-outline-variant divide-y divide-outline-variant">
            {/* PWA Install Row */}
            <button
              type="button"
              disabled={isInstalled}
              onClick={() => void handleInstallClick()}
              className="w-full p-gutter-lg flex items-center justify-between gap-gutter-md text-left hover:bg-surface-container-high disabled:hover:bg-transparent transition-colors duration-state-change"
            >
              <div className="flex flex-col">
                <span className="font-body text-body-md text-on-surface font-semibold">
                  {t('pwa.installRowTitle')}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  {t('pwa.installRowSubtitle')}
                </span>
              </div>
              {isInstalled ? (
                <span className="shrink-0 rounded-full bg-vitalidade-container px-2.5 py-0.5 font-label text-label-sm text-on-vitalidade-container">
                  {t('pwa.installedBadge')}
                </span>
              ) : (
                <span className="material-symbols-outlined text-headline-md text-intelecto">
                  install_mobile
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                exportMockDataJson();
                showToast(t('settings.exportedToast'));
              }}
              className="w-full p-gutter-lg flex items-center justify-between gap-gutter-md text-left hover:bg-surface-container-high transition-colors duration-state-change"
            >
              <span className="font-body text-body-md text-on-surface">
                {t('settings.exportData')}
              </span>
              <span className="material-symbols-outlined text-headline-md text-on-surface-variant">
                chevron_right
              </span>
            </button>

            {!isCloudMode && (
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  showToast(t('settings.resetDemoToast'));
                }}
                className="w-full p-gutter-lg flex items-center justify-between gap-gutter-md text-left hover:bg-surface-container-high transition-colors duration-state-change"
              >
                <span className="font-body text-body-md text-on-surface-variant">
                  {t('settings.resetDemo')}
                </span>
                <span className="material-symbols-outlined text-headline-md text-on-surface-variant">
                  restart_alt
                </span>
              </button>
            )}

            <div className="p-gutter-lg flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-md text-on-surface">
                {t('settings.aboutOrbit')}
              </span>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                v1.0
              </span>
            </div>
          </div>

          {/* Sign Out Button */}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-gutter-md w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-surface-container border border-error/30 px-5 py-3.5 text-error transition-colors duration-state-change hover:bg-error-container/30 active:scale-[0.99]"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
            <span className="font-label text-label-lg">{t('settings.signOut')}</span>
          </button>
        </section>
      </main>

      {/* Change Password Modal (Cloud Mode) */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-page-margin">
          <div
            onClick={() => setPasswordModalOpen(false)}
            className="absolute inset-0 bg-black/70 backdrop-blur-xs"
          />
          <form
            onSubmit={handlePasswordSubmit}
            className="relative z-10 w-full max-w-sm rounded-xl bg-surface-container border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md text-on-surface">
              {t('settings.changePassword')}
            </h2>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="new-pwd-input" className="font-label text-label-sm text-on-surface-variant">
                {t('settings.newPasswordLabel')}
              </label>
              <input
                id="new-pwd-input"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('settings.newPasswordPlaceholder')}
                className="w-full rounded-md bg-surface-container-high border border-outline-variant px-gutter-lg py-3 font-body text-body-md text-on-surface focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="confirm-pwd-input" className="font-label text-label-sm text-on-surface-variant">
                {t('settings.confirmPasswordLabel')}
              </label>
              <input
                id="confirm-pwd-input"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('settings.confirmPasswordPlaceholder')}
                className="w-full rounded-md bg-surface-container-high border border-outline-variant px-gutter-lg py-3 font-body text-body-md text-on-surface focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
              />
            </div>

            {passwordError && (
              <p className="font-body text-body-sm text-error">{passwordError}</p>
            )}

            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="rounded-full bg-surface-container-high px-4 py-2 font-label text-label-lg text-on-surface-variant hover:text-on-surface"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={savingPassword}
                className="rounded-full bg-primary px-5 py-2 font-label text-label-lg text-on-primary hover:bg-intelecto disabled:opacity-60"
              >
                {savingPassword ? t('common.loading') : t('common.save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
};
