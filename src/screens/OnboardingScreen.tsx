import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CLAY_ASSETS } from '../assets/clay';
import { useOrbit } from '../context/OrbitContext';
import type { AvatarConfig } from '../types/orbit';

type CustomizerTab = 'skin' | 'hair' | 'beard' | 'accessories';

const SKIN_SWATCHES = [
  { color: '#F6D0B1', label: 'Claro' },
  { color: '#DCA77D', label: 'Médio claro' },
  { color: '#B87D4B', label: 'Dourado' },
  { color: '#845031', label: 'Escuro' },
  { color: '#4D2C1D', label: 'Profundo' },
];

const HAIR_SWATCHES = [
  { color: '#1F1F24', label: 'Preto' },
  { color: '#5C3A21', label: 'Castanho' },
  { color: '#D8A95A', label: 'Loiro' },
  { color: '#B44C2A', label: 'Ruivo' },
  { color: '#4285F4', label: 'Azul Gemini' },
];

export const OnboardingScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get('mode') === 'edit';

  const { profile, updateProfileOnboarding, showToast } = useOrbit();

  const [avatar, setAvatar] = useState<AvatarConfig>(profile.avatar);
  const [activeTab, setActiveTab] = useState<CustomizerTab>('skin');
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [age, setAge] = useState(String(profile.age));

  const previewImg =
    avatar.gender === 'female'
      ? CLAY_ASSETS.avatarHalfbodyFemale
      : CLAY_ASSETS.avatarHalfbodyMale;

  const handleSave = () => {
    updateProfileOnboarding(displayName, Number(age), avatar);
    showToast(
      isEditMode
        ? t('onboarding.updatedToast')
        : t('onboarding.welcomeToast', { name: displayName || 'Samuel' })
    );
    navigate(isEditMode ? '/perfil' : '/');
  };

  return (
    <div className="min-h-dvh bg-surface gemini-top-glow text-on-surface flex flex-col">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col relative">
        {/* Top Progress + Title */}
        <header className="px-page-margin pt-gutter-xl pb-gutter-md flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              {isEditMode ? (
                <button
                  type="button"
                  onClick={() => navigate('/perfil')}
                  aria-label="Voltar"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md">arrow_back</span>
                </button>
              ) : (
                <span className="font-label text-label-sm text-intelecto">Orbit</span>
              )}
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                {isEditMode ? t('onboarding.editStepLabel') : t('onboarding.stepLabel')}
              </span>
            </div>
            <div
              className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden"
              role="progressbar"
              aria-valuenow={2}
              aria-valuemin={1}
              aria-valuemax={2}
            >
              <div className="h-full w-full rounded-full bg-intelecto" />
            </div>
          </div>

          <h1 className="font-display text-display-lg-mobile text-on-surface text-balance">
            {isEditMode ? t('onboarding.editTitle') : t('onboarding.title')}
          </h1>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-page-margin pb-28 flex flex-col gap-gutter-xl">
          {/* 3D Clay Companion Pedestal Stage */}
          <section aria-label="Pré-visualização do avatar" className="flex flex-col items-center justify-center py-gutter-sm">
            <div className="relative flex flex-col items-center justify-center w-full rounded-xl bg-surface-container border border-outline-variant p-gutter-lg pedestal-glow">
              <div className="relative h-44 w-44 rounded-full border-2 border-intelecto/40 bg-surface-container-high p-1.5 overflow-hidden">
                <img
                  src={previewImg}
                  alt="Avatar 3D Clay personalizável"
                  className="h-full w-full rounded-full object-cover"
                />
              </div>

              {/* Active customization pills */}
              <div className="mt-gutter-md flex flex-wrap items-center justify-center gap-gutter-xs">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-on-surface-variant"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: avatar.skinTone }}
                  />
                  {t('onboarding.tabs.skin')}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-on-surface-variant"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: avatar.hairColor }}
                  />
                  {t('onboarding.tabs.hair')}
                </span>
                {avatar.accessory !== 'none' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-intelecto-container border border-intelecto/40 px-2.5 py-0.5 font-label text-label-sm text-on-intelecto-container">
                    {avatar.accessory === 'cap' ? t('onboarding.cap') : t('onboarding.glasses')}
                  </span>
                )}
              </div>

              {/* Circular Pedestal Base */}
              <div
                className="mt-gutter-md h-2 w-32 rounded-full bg-intelecto/25 border border-intelecto/30"
                aria-hidden="true"
              />
            </div>
          </section>

          {/* Companion Gender Selector */}
          <section
            aria-label={t('onboarding.genderLabel')}
            className="flex flex-col gap-gutter-md rounded-lg bg-surface-container border border-outline-variant p-gutter-lg"
          >
            <span className="font-label text-label-sm text-on-surface-variant">
              {t('onboarding.genderLabel')}
            </span>
            <div role="radiogroup" aria-label={t('onboarding.genderLabel')} className="grid grid-cols-2 gap-gutter-sm">
              {(['male', 'female'] as const).map((gender) => {
                const selected = avatar.gender === gender;
                return (
                  <button
                    key={gender}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAvatar((prev) => ({ ...prev, gender }))}
                    className={`flex items-center justify-center gap-gutter-sm rounded-md py-3 px-gutter-md transition-colors duration-state-change ${
                      selected
                        ? 'bg-intelecto-container border border-intelecto/40 text-on-intelecto-container'
                        : 'bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-intelecto/40 hover:text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {gender}
                    </span>
                    <span className="font-label text-label-lg">
                      {gender === 'male' ? t('onboarding.male') : t('onboarding.female')}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Avatar Customizer Tabs */}
          <section
            aria-label="Personalização do avatar"
            className="flex flex-col gap-gutter-md rounded-lg bg-surface-container border border-outline-variant p-gutter-lg"
          >
            <div
              role="tablist"
              aria-label="Categorias de personalização"
              className="grid grid-cols-4 gap-gutter-xs rounded-full bg-surface-container-high p-1"
            >
              {(['skin', 'hair', 'beard', 'accessories'] as CustomizerTab[]).map((tab) => {
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-full py-1.5 px-2 font-label text-label-sm transition-colors duration-state-change ${
                      active
                        ? 'bg-intelecto-container text-on-intelecto-container'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {t(`onboarding.tabs.${tab}`)}
                  </button>
                );
              })}
            </div>

            {/* Skin Panel */}
            {activeTab === 'skin' && (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {t('onboarding.skinTone')}
                  </span>
                  <span className="font-label text-label-sm text-intelecto">
                    {t('onboarding.selected')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  {SKIN_SWATCHES.map((swatch) => {
                    const active = avatar.skinTone === swatch.color;
                    return (
                      <button
                        key={swatch.color}
                        type="button"
                        aria-label={`Tom de pele ${swatch.label}`}
                        onClick={() => setAvatar((prev) => ({ ...prev, skinTone: swatch.color }))}
                        className={`h-10 w-10 rounded-full border-2 p-0.5 transition-transform duration-state-change active:scale-95 ${
                          active ? 'border-intelecto' : 'border-outline-variant'
                        }`}
                      >
                        <span
                          className="block h-full w-full rounded-full"
                          style={{ backgroundColor: swatch.color }}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Quick Style Shortcuts */}
                <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {t('onboarding.quickStyle')}
                  </span>
                  <div className="grid grid-cols-3 gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setAvatar((prev) => ({ ...prev, accessory: 'none' }))}
                      className={`flex flex-col items-center gap-gutter-xs rounded-md bg-surface-container-high border p-gutter-sm transition-colors duration-state-change ${
                        avatar.accessory === 'none'
                          ? 'border-intelecto/60 text-on-surface'
                          : 'border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                      }`}
                    >
                      <img
                        src={CLAY_ASSETS.avatarSamuel}
                        alt={t('onboarding.defaultStyle')}
                        className="h-12 w-12 rounded-md object-cover"
                      />
                      <span className="font-label text-label-sm">{t('onboarding.defaultStyle')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAvatar((prev) => ({ ...prev, accessory: 'cap' }))}
                      className={`flex flex-col items-center gap-gutter-xs rounded-md bg-surface-container-high border p-gutter-sm transition-colors duration-state-change ${
                        avatar.accessory === 'cap'
                          ? 'border-intelecto/60 text-on-surface'
                          : 'border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                      }`}
                    >
                      <img
                        src={CLAY_ASSETS.clayCap}
                        alt={t('onboarding.cap')}
                        className="h-12 w-12 rounded-md object-cover"
                      />
                      <span className="font-label text-label-sm">{t('onboarding.cap')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAvatar((prev) => ({ ...prev, accessory: 'glasses' }))}
                      className={`flex flex-col items-center gap-gutter-xs rounded-md bg-surface-container-high border p-gutter-sm transition-colors duration-state-change ${
                        avatar.accessory === 'glasses'
                          ? 'border-intelecto/60 text-on-surface'
                          : 'border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                      }`}
                    >
                      <img
                        src={CLAY_ASSETS.clayGlasses}
                        alt={t('onboarding.glasses')}
                        className="h-12 w-12 rounded-md object-cover"
                      />
                      <span className="font-label text-label-sm">{t('onboarding.glasses')}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Hair Panel */}
            {activeTab === 'hair' && (
              <div className="flex flex-col gap-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('onboarding.hairColor')}
                </span>
                <div className="flex items-center justify-between gap-gutter-sm">
                  {HAIR_SWATCHES.map((swatch) => {
                    const active = avatar.hairColor === swatch.color;
                    return (
                      <button
                        key={swatch.color}
                        type="button"
                        aria-label={`Cabelo ${swatch.label}`}
                        onClick={() => setAvatar((prev) => ({ ...prev, hairColor: swatch.color }))}
                        className={`h-10 w-10 rounded-full border-2 p-0.5 transition-transform duration-state-change active:scale-95 ${
                          active ? 'border-intelecto' : 'border-outline-variant'
                        }`}
                      >
                        <span
                          className="block h-full w-full rounded-full"
                          style={{ backgroundColor: swatch.color }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Beard Panel */}
            {activeTab === 'beard' && (
              <div className="flex flex-col gap-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('onboarding.beardStyle')}
                </span>
                <div className="grid grid-cols-3 gap-gutter-sm">
                  {(
                    [
                      { key: 'none', label: t('onboarding.beardNone') },
                      { key: 'stubble', label: t('onboarding.beardStubble') },
                      { key: 'full', label: t('onboarding.beardFull') },
                    ] as const
                  ).map((item) => {
                    const active = avatar.beard === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, beard: item.key }))}
                        className={`rounded-md bg-surface-container-high border py-3 px-2 font-label text-label-sm transition-colors duration-state-change ${
                          active
                            ? 'border-intelecto/60 text-on-surface bg-intelecto-container/40'
                            : 'border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Accessories Panel */}
            {activeTab === 'accessories' && (
              <div className="flex flex-col gap-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('onboarding.hatsAndGlasses')}
                </span>
                <div className="grid grid-cols-3 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setAvatar((prev) => ({ ...prev, accessory: 'none' }))}
                    className={`flex flex-col items-center gap-gutter-xs rounded-md bg-surface-container-high border p-gutter-sm transition-colors ${
                      avatar.accessory === 'none'
                        ? 'border-intelecto/60 text-on-surface'
                        : 'border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                    }`}
                  >
                    <span className="h-12 w-12 rounded-md bg-surface-container flex items-center justify-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-headline-md">block</span>
                    </span>
                    <span className="font-label text-label-sm">{t('onboarding.none')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAvatar((prev) => ({ ...prev, accessory: 'cap' }))}
                    className={`flex flex-col items-center gap-gutter-xs rounded-md bg-surface-container-high border p-gutter-sm transition-colors ${
                      avatar.accessory === 'cap'
                        ? 'border-intelecto/60 text-on-surface'
                        : 'border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                    }`}
                  >
                    <img
                      src={CLAY_ASSETS.clayCap}
                      alt={t('onboarding.cap')}
                      className="h-12 w-12 rounded-md object-cover"
                    />
                    <span className="font-label text-label-sm">{t('onboarding.cap')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAvatar((prev) => ({ ...prev, accessory: 'glasses' }))}
                    className={`flex flex-col items-center gap-gutter-xs rounded-md bg-surface-container-high border p-gutter-sm transition-colors ${
                      avatar.accessory === 'glasses'
                        ? 'border-intelecto/60 text-on-surface'
                        : 'border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                    }`}
                  >
                    <img
                      src={CLAY_ASSETS.clayGlasses}
                      alt={t('onboarding.glasses')}
                      className="h-12 w-12 rounded-md object-cover"
                    />
                    <span className="font-label text-label-sm">{t('onboarding.glasses')}</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Name & Age Fields */}
          <section aria-label="Seus dados" className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="nickname-input" className="font-label text-label-sm text-on-surface-variant">
                {t('onboarding.nameQuestion')}
              </label>
              <input
                id="nickname-input"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t('onboarding.namePlaceholder')}
                className="w-full rounded-md bg-surface-container border border-outline-variant px-gutter-lg py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="age-input" className="font-label text-label-sm text-on-surface-variant">
                {t('onboarding.ageQuestion')}
              </label>
              <input
                id="age-input"
                type="number"
                min={10}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder={t('onboarding.agePlaceholder')}
                className="w-full rounded-md bg-surface-container border border-outline-variant px-gutter-lg py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 tabular-nums focus:border-intelecto focus:ring-1 focus:ring-intelecto focus:outline-none"
              />
            </div>
          </section>
        </main>

        {/* Fixed Bottom CTA */}
        <footer className="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-20 bg-surface/95 backdrop-blur-sm border-t border-outline-variant px-page-margin py-gutter-lg">
          <button
            type="button"
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center rounded-full bg-primary px-5 py-3.5 text-on-primary transition-colors duration-state-change hover:bg-intelecto active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
          >
            <span className="font-label text-label-lg">
              {isEditMode ? t('onboarding.saveAvatar') : t('onboarding.startJourney')}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
};
