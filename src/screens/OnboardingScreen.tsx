import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AvatarRenderer } from '../components/avatar/AvatarRenderer';
import {
  AVATAR_ACCESSORIES,
  AVATAR_BEARD_STYLES,
  AVATAR_HAIR_COLORS,
  AVATAR_HAIR_STYLES,
  AVATAR_SKIN_TONES,
  getLocalizedText,
  normalizeAvatarConfig,
} from '../data/avatarLayers';
import { useOrbit } from '../context/OrbitContext';
import type { AvatarConfig, Language } from '../types/orbit';

type CustomizerTab = 'skin' | 'hair' | 'beard' | 'accessories';

export const OnboardingScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get('mode') === 'edit';

  const { profile, updateProfileOnboarding, showToast } = useOrbit();
  const lang: Language = profile.language;

  const [avatar, setAvatar] = useState<AvatarConfig>(() => normalizeAvatarConfig(profile.avatar));
  const [activeTab, setActiveTab] = useState<CustomizerTab>('skin');
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [age, setAge] = useState(String(profile.age));

  // Enforce gender rule: if female is selected, never stay on beard tab and always clear beardStyle
  const visibleTabs: CustomizerTab[] =
    avatar.gender === 'male'
      ? ['skin', 'hair', 'beard', 'accessories']
      : ['skin', 'hair', 'accessories'];

  useEffect(() => {
    if (avatar.gender === 'female' && activeTab === 'beard') {
      setActiveTab('hair');
    }
  }, [avatar.gender, activeTab]);

  const handleGenderChange = (gender: 'male' | 'female') => {
    setAvatar((prev) => ({
      ...prev,
      gender,
      // Conditional Gender Rule: automatically reset beardStyle to 'none' when switching to female
      beardStyle: gender === 'female' ? 'none' : prev.beardStyle,
    }));
  };

  const hairColorDisabled =
    avatar.hairStyle === 'bald' && (avatar.gender === 'female' || avatar.beardStyle === 'none');

  const selectedSkin = AVATAR_SKIN_TONES.find((s) => s.id === avatar.skinTone) ?? AVATAR_SKIN_TONES[1];
  const selectedHairStyle =
    AVATAR_HAIR_STYLES.find((h) => h.id === avatar.hairStyle) ?? AVATAR_HAIR_STYLES[0];
  const selectedAccessory =
    AVATAR_ACCESSORIES.find((a) => a.id === avatar.accessory) ?? AVATAR_ACCESSORIES[0];

  const handleSave = () => {
    const cleanAvatar = normalizeAvatarConfig(avatar);
    updateProfileOnboarding(displayName, Number(age), cleanAvatar);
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
                  aria-label={t('common.back')}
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
          {/* Live Layered Avatar Pedestal Stage */}
          <section aria-label="Pré-visualização do avatar" className="flex flex-col items-center justify-center py-gutter-sm">
            <div className="relative flex flex-col items-center justify-center w-full rounded-xl bg-surface-container border border-outline-variant p-gutter-lg pedestal-glow">
              <div className="relative h-44 w-44 rounded-full border-2 border-intelecto/40 bg-surface-container-high p-1.5 overflow-hidden">
                <AvatarRenderer config={avatar} size="full" alt={displayName || 'Avatar Orbit'} />
              </div>

              {/* Active customization summary pills */}
              <div className="mt-gutter-md flex flex-wrap items-center justify-center gap-gutter-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-on-surface-variant">
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: selectedSkin.hex }}
                  />
                  {getLocalizedText(selectedSkin.label, lang)}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high border border-outline-variant px-2.5 py-0.5 font-label text-label-sm text-on-surface-variant">
                  {avatar.hairStyle !== 'bald' && (
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/20"
                      style={{ backgroundColor: avatar.hairColor }}
                    />
                  )}
                  {getLocalizedText(selectedHairStyle.label, lang)}
                </span>
                {avatar.accessory !== 'none' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-intelecto-container border border-intelecto/40 px-2.5 py-0.5 font-label text-label-sm text-on-intelecto-container">
                    {getLocalizedText(selectedAccessory.label, lang)}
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
                    onClick={() => handleGenderChange(gender)}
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

          {/* Layered Avatar Customizer Tabs (3 tabs for female, 4 tabs for male) */}
          <section
            aria-label="Personalização do avatar"
            className="flex flex-col gap-gutter-md rounded-lg bg-surface-container border border-outline-variant p-gutter-lg"
          >
            <div
              role="tablist"
              aria-label="Categorias de personalização"
              className={`grid gap-gutter-xs rounded-full bg-surface-container-high p-1 ${
                visibleTabs.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
              }`}
            >
              {visibleTabs.map((tab) => {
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

            {/* Skin Tone Panel */}
            {activeTab === 'skin' && (
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {t('onboarding.skinTone')}
                  </span>
                  <span className="font-label text-label-sm text-intelecto">
                    {getLocalizedText(selectedSkin.label, lang)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  {AVATAR_SKIN_TONES.map((swatch) => {
                    const active = avatar.skinTone === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        aria-label={getLocalizedText(swatch.label, lang)}
                        onClick={() => setAvatar((prev) => ({ ...prev, skinTone: swatch.id }))}
                        className={`h-11 w-11 rounded-full border-2 p-0.5 transition-transform duration-state-change active:scale-95 ${
                          active ? 'border-intelecto scale-105' : 'border-outline-variant'
                        }`}
                      >
                        <span
                          className="block h-full w-full rounded-full"
                          style={{ backgroundColor: swatch.hex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Hair Style + Hair Color Panel ('bald' is always first!) */}
            {activeTab === 'hair' && (
              <div className="flex flex-col gap-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('onboarding.hairStyleLabel')}
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-gutter-sm">
                  {AVATAR_HAIR_STYLES.map((style) => {
                    const active = avatar.hairStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, hairStyle: style.id }))}
                        className={`flex flex-col items-center gap-gutter-xs rounded-md border p-2 transition-colors duration-state-change ${
                          active
                            ? 'bg-intelecto-container/50 border-intelecto text-on-surface'
                            : 'bg-surface-container-high border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                        }`}
                      >
                        <AvatarRenderer
                          config={{ ...avatar, hairStyle: style.id, accessory: 'none' }}
                          size={48}
                          rounded
                        />
                        <span className="font-label text-label-sm text-center leading-tight">
                          {getLocalizedText(style.label, lang)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Hair Color Swatches (disabled when bald + no beard) */}
                {!hairColorDisabled && (
                  <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      {t('onboarding.hairColor')}
                    </span>
                    <div className="flex items-center justify-between gap-gutter-sm">
                      {AVATAR_HAIR_COLORS.map((swatch) => {
                        const active = avatar.hairColor.toLowerCase() === swatch.hex.toLowerCase();
                        return (
                          <button
                            key={swatch.id}
                            type="button"
                            aria-label={getLocalizedText(swatch.label, lang)}
                            onClick={() => setAvatar((prev) => ({ ...prev, hairColor: swatch.hex }))}
                            className={`h-9 w-9 rounded-full border-2 p-0.5 transition-transform duration-state-change active:scale-95 ${
                              active ? 'border-intelecto scale-105' : 'border-outline-variant'
                            }`}
                          >
                            <span
                              className="block h-full w-full rounded-full"
                              style={{ backgroundColor: swatch.hex }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Beard Panel (rendered strictly for male avatars only) */}
            {activeTab === 'beard' && avatar.gender === 'male' && (
              <div className="flex flex-col gap-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('onboarding.beardStyle')}
                </span>
                <div className="grid grid-cols-3 gap-gutter-sm">
                  {AVATAR_BEARD_STYLES.map((item) => {
                    const active = avatar.beardStyle === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, beardStyle: item.id }))}
                        className={`flex flex-col items-center gap-gutter-xs rounded-md border p-2 transition-colors duration-state-change ${
                          active
                            ? 'bg-intelecto-container/50 border-intelecto text-on-surface'
                            : 'bg-surface-container-high border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                        }`}
                      >
                        <AvatarRenderer
                          config={{ ...avatar, beardStyle: item.id, accessory: 'none' }}
                          size={48}
                          rounded
                        />
                        <span className="font-label text-label-sm text-center">
                          {getLocalizedText(item.label, lang)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Allow hair/beard color selection when beard is active (even if bald!) */}
                {avatar.beardStyle !== 'none' && (
                  <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                    <span className="font-label text-label-sm text-on-surface-variant">
                      {t('onboarding.hairColor')}
                    </span>
                    <div className="flex items-center justify-between gap-gutter-sm">
                      {AVATAR_HAIR_COLORS.map((swatch) => {
                        const active = avatar.hairColor.toLowerCase() === swatch.hex.toLowerCase();
                        return (
                          <button
                            key={swatch.id}
                            type="button"
                            aria-label={getLocalizedText(swatch.label, lang)}
                            onClick={() => setAvatar((prev) => ({ ...prev, hairColor: swatch.hex }))}
                            className={`h-9 w-9 rounded-full border-2 p-0.5 transition-transform duration-state-change active:scale-95 ${
                              active ? 'border-intelecto scale-105' : 'border-outline-variant'
                            }`}
                          >
                            <span
                              className="block h-full w-full rounded-full"
                              style={{ backgroundColor: swatch.hex }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Accessories Panel */}
            {activeTab === 'accessories' && (
              <div className="flex flex-col gap-gutter-md">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t('onboarding.hatsAndGlasses')}
                </span>
                <div className="grid grid-cols-3 gap-gutter-sm">
                  {AVATAR_ACCESSORIES.map((item) => {
                    const active = avatar.accessory === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAvatar((prev) => ({ ...prev, accessory: item.id }))}
                        className={`flex flex-col items-center gap-gutter-xs rounded-md border p-2 transition-colors duration-state-change ${
                          active
                            ? 'bg-intelecto-container/50 border-intelecto text-on-surface'
                            : 'bg-surface-container-high border-outline-variant text-on-surface-variant hover:border-intelecto/40'
                        }`}
                      >
                        <AvatarRenderer config={{ ...avatar, accessory: item.id }} size={48} rounded />
                        <span className="font-label text-label-sm text-center">
                          {getLocalizedText(item.label, lang)}
                        </span>
                      </button>
                    );
                  })}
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
