import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CLAY_ASSETS } from '../../assets/clay';
import { useOrbit } from '../../context/OrbitContext';
import { ToastBanner } from '../ui/ToastBanner';
import { GamificationModals } from '../modals/GamificationModals';
import { OfflineBanner } from '../pwa/PwaStatusWidgets';
import { usePwaInstall } from '../../hooks/usePwaInstall';

interface AppShellProps {
  children: React.ReactNode;
  showBottomNav?: boolean;
  showFab?: boolean;
  fullWidthContent?: boolean;
}

const PRIMARY_TABS = [
  { to: '/', key: 'today', icon: 'today' },
  { to: '/loja', key: 'store', icon: 'storefront' },
  { to: '/vales', key: 'vouchers', icon: 'confirmation_number' },
  { to: '/perfil', key: 'profile', icon: 'person' },
] as const;

export const AppShell: React.FC<AppShellProps> = ({
  children,
  showBottomNav = true,
  showFab = false,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, formatNumber } = useOrbit();
  const { canPromptInstall, promptInstall } = usePwaInstall();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const avatarSrc =
    profile.avatar.gender === 'female'
      ? CLAY_ASSETS.avatarHalfbodyFemale
      : CLAY_ASSETS.avatarSamuel;

  return (
    <div className="min-h-dvh bg-surface text-on-surface flex">
      {/* Desktop Sidebar (lg: and wider) */}
      <aside
        aria-label="Navegação lateral"
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-dvh bg-surface-container border-r border-outline-variant transition-[width] duration-surface-enter ease-surface-enter ${
          sidebarCollapsed ? 'w-[84px]' : 'w-[264px]'
        }`}
      >
        {/* Brand Header */}
        <div className="p-gutter-lg flex items-center justify-between gap-gutter-sm border-b border-outline-variant">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-gutter-md min-w-0 text-left"
          >
            <div className="h-10 w-10 shrink-0 rounded-md bg-surface-container-high border border-intelecto/30 p-0.5 overflow-hidden">
              <img
                src={CLAY_ASSETS.orbitEmblem}
                alt="Orbit"
                className="h-full w-full rounded-sm object-cover"
              />
            </div>
            {!sidebarCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-headline text-title-md text-on-surface truncate">Orbit</span>
                <span className="font-label text-label-sm text-intelecto">PWA v1.0</span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
            className="h-8 w-8 shrink-0 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md">
              {sidebarCollapsed ? 'chevron_right' : 'chevron_left'}
            </span>
          </button>
        </div>

        {/* Primary CTA */}
        <div className="p-gutter-lg pb-gutter-sm">
          <button
            type="button"
            onClick={() => navigate('/novo-habito')}
            className={`w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-primary text-on-primary font-label text-label-lg py-2.5 transition-colors duration-state-change hover:bg-intelecto active:scale-[0.98] ${
              sidebarCollapsed ? 'px-0' : 'px-4'
            }`}
          >
            <span className="material-symbols-outlined text-headline-md">add</span>
            {!sidebarCollapsed && <span>{t('nav.newHabit')}</span>}
          </button>
        </div>

        {/* Primary Navigation Links */}
        <nav className="flex-1 px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs overflow-y-auto">
          {PRIMARY_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-gutter-md rounded-full px-3.5 py-2.5 font-label text-label-lg transition-colors duration-state-change ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-intelecto-container text-on-intelecto-container'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`material-symbols-outlined text-headline-md ${
                      isActive ? 'material-symbols-filled text-intelecto' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {tab.icon}
                  </span>
                  {!sidebarCollapsed && <span>{t(`nav.${tab.key}`)}</span>}
                </>
              )}
            </NavLink>
          ))}

          {/* Quick Review Links for Secondary Views */}
          <div className="mt-gutter-lg pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-xs">
            <NavLink
              to="/configuracoes"
              className={({ isActive }) =>
                `flex items-center gap-gutter-md rounded-full px-3.5 py-2 font-label text-body-md transition-colors duration-state-change ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-surface-container-high text-intelecto'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`
              }
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                settings
              </span>
              {!sidebarCollapsed && <span>{t('nav.settings')}</span>}
            </NavLink>

            <NavLink
              to="/onboarding"
              className={({ isActive }) =>
                `flex items-center gap-gutter-md rounded-full px-3.5 py-2 font-label text-body-md transition-colors duration-state-change ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-surface-container-high text-intelecto'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`
              }
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                face
              </span>
              {!sidebarCollapsed && <span>{t('nav.avatarSetup')}</span>}
            </NavLink>

            <NavLink
              to="/login"
              className={({ isActive }) =>
                `flex items-center gap-gutter-md rounded-full px-3.5 py-2 font-label text-body-md transition-colors duration-state-change ${
                  sidebarCollapsed ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-surface-container-high text-intelecto'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`
              }
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                login
              </span>
              {!sidebarCollapsed && <span>{t('nav.loginPreview')}</span>}
            </NavLink>
          </div>
        </nav>

        {/* Bottom Player Status Card + Optional Desktop PWA Install */}
        <div className="p-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm">
          {canPromptInstall && (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className={`w-full inline-flex items-center justify-center gap-gutter-sm rounded-full bg-intelecto-container border border-intelecto/35 py-2 font-label text-label-sm text-on-intelecto-container hover:bg-primary hover:text-on-primary transition-colors ${
                sidebarCollapsed ? 'px-0' : 'px-3'
              }`}
              title={t('pwa.installTitle')}
            >
              <span className="material-symbols-outlined text-title-md">download</span>
              {!sidebarCollapsed && <span>{t('pwa.installCta')} PWA</span>}
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/perfil')}
            className={`w-full flex items-center gap-gutter-md rounded-lg bg-surface-container-high border border-outline-variant p-2.5 hover:border-intelecto/40 transition-colors duration-state-change ${
              sidebarCollapsed ? 'justify-center p-2' : ''
            }`}
          >
            <div className="relative h-10 w-10 shrink-0 rounded-full border border-intelecto/40 p-0.5">
              <img
                src={avatarSrc}
                alt={profile.displayName}
                className="h-full w-full rounded-full object-cover"
              />
              <span className="absolute -bottom-1 -right-1 rounded-full bg-primary px-1 text-[10px] font-label font-semibold text-on-primary tabular-nums border border-surface">
                {profile.level}
              </span>
            </div>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0 text-left">
                <p className="font-title text-body-md text-on-surface truncate">
                  {profile.displayName}
                </p>
                <div className="flex items-center gap-gutter-sm text-label-sm tabular-nums">
                  <span className="inline-flex items-center gap-1 text-moeda">
                    <img src={CLAY_ASSETS.clayCoin} alt="" className="h-4 w-4" />
                    {formatNumber(profile.coins)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-ordem">
                    <img src={CLAY_ASSETS.clayShield} alt="" className="h-4 w-4 rounded-full object-cover" />
                    {profile.streakShields}
                  </span>
                </div>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area (Mobile-first max-w-md centered, expands cleanly on lg+) */}
      <div className="flex-1 min-w-0 bg-surface gemini-top-glow relative flex flex-col">
        <div className="w-full max-w-md lg:max-w-4xl mx-auto flex-1 flex flex-col relative">
          <OfflineBanner />
          {children}
        </div>

        {/* Mobile Floating Action Button (Hoje screen) */}
        {showFab && (
          <div className="lg:hidden fixed bottom-24 right-4 sm:right-[max(1rem,calc(50%-208px))] z-30">
            <button
              type="button"
              onClick={() => navigate('/novo-habito')}
              aria-label={t('nav.newHabit')}
              className="inline-flex h-14 w-14 items-center justify-center rounded-lg bg-primary text-on-primary shadow-lg transition-transform duration-state-change hover:bg-intelecto active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
            >
              <span className="material-symbols-outlined text-headline-lg">add</span>
            </button>
          </div>
        )}

        {/* Mobile Fixed Bottom Navigation Bar */}
        {showBottomNav && (
          <nav
            aria-label="Navegação principal"
            className="lg:hidden fixed bottom-0 left-0 right-0 max-w-md mx-auto z-20 bg-surface-container border-t border-outline-variant px-gutter-sm py-gutter-sm"
          >
            <ul className="grid grid-cols-4 items-center">
              {PRIMARY_TABS.map((tab) => (
                <li key={tab.to}>
                  <NavLink
                    to={tab.to}
                    end={tab.to === '/'}
                    className={({ isActive }) =>
                      `flex flex-col items-center justify-center gap-gutter-xs py-1 transition-colors duration-state-change ${
                        isActive
                          ? 'text-intelecto'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`material-symbols-outlined text-headline-md ${
                            isActive ? 'material-symbols-filled' : ''
                          }`}
                          aria-hidden="true"
                        >
                          {tab.icon}
                        </span>
                        <span className="font-label text-label-sm">{t(`nav.${tab.key}`)}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      <ToastBanner />
      <GamificationModals />
    </div>
  );
};
