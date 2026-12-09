import React, { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { UserAvatar, normalizeAvatarConfig } from '../components/avatar/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useOrbit } from '../context/OrbitContext';
import {
  deleteUserAvatarPhoto,
  MAX_AVATAR_SIZE_MB,
  uploadUserAvatarPhoto,
} from '../services/avatarUpload';
import type { AvatarConfig } from '../types/orbit';

export const OnboardingScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get('mode') === 'edit';

  const { user, isCloudMode } = useAuth();
  const { profile, updateProfileOnboarding, showToast } = useOrbit();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatar, setAvatar] = useState<AvatarConfig>(() => normalizeAvatarConfig(profile.avatar));
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [age, setAge] = useState(String(profile.age));
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploading(true);
    const result = await uploadUserAvatarPhoto(file, isCloudMode && user ? user.id : null);
    setUploading(false);

    if (!result.ok || !result.url) {
      if (result.errorCode === 'file_too_large') {
        setUploadError(t('onboarding.photoTooLarge', { maxMb: MAX_AVATAR_SIZE_MB }));
      } else if (result.errorCode === 'invalid_type') {
        setUploadError(t('onboarding.photoInvalidType'));
      } else {
        setUploadError(result.errorMessage || t('onboarding.photoUploadError'));
      }
      return;
    }

    setAvatar((prev) => ({ ...prev, photoUrl: result.url }));
    showToast(t('onboarding.photoUpdatedToast'));
  };

  const handleRemovePhoto = async () => {
    setUploadError(null);
    if (isCloudMode && user) {
      await deleteUserAvatarPhoto(user.id);
    }
    setAvatar((prev) => ({ ...prev, photoUrl: null }));
    showToast(t('onboarding.photoRemovedToast'));
  };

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
          {/* Profile Photo & Generic Gender Silhouette Stage */}
          <section aria-label={t('onboarding.photoSectionLabel')} className="flex flex-col items-center">
            <div className="relative flex flex-col items-center justify-center w-full rounded-xl bg-surface-container border border-outline-variant p-gutter-xl pedestal-glow gap-gutter-md">
              <div className="relative h-36 w-36 rounded-full border-2 border-intelecto/40 bg-surface-container-high p-1">
                <UserAvatar config={avatar} size="full" alt={displayName || 'Avatar Orbit'} />

                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={avatar.photoUrl ? t('onboarding.changePhoto') : t('onboarding.uploadPhoto')}
                  className="absolute bottom-0 right-0 h-10 w-10 rounded-full bg-primary text-on-primary border-2 border-surface flex items-center justify-center hover:bg-intelecto transition-colors active:scale-95 disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-title-md">
                    {uploading ? 'progress_activity' : 'photo_camera'}
                  </span>
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />

              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-gutter-xs rounded-full bg-intelecto-container border border-intelecto/40 px-4 py-2 font-label text-label-sm text-on-intelecto-container hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    upload
                  </span>
                  <span>
                    {uploading
                      ? t('common.loading')
                      : avatar.photoUrl
                        ? t('onboarding.changePhoto')
                        : t('onboarding.uploadPhoto')}
                  </span>
                </button>

                {avatar.photoUrl && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => void handleRemovePhoto()}
                    className="inline-flex items-center gap-gutter-xs rounded-full bg-surface-container-high border border-outline-variant px-3.5 py-2 font-label text-label-sm text-on-surface-variant hover:text-error hover:border-error/40 transition-colors"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      delete
                    </span>
                    <span>{t('onboarding.removePhoto')}</span>
                  </button>
                )}
              </div>

              <p className="font-body text-body-sm text-on-surface-variant text-center">
                {t('onboarding.photoHint', { maxMb: MAX_AVATAR_SIZE_MB })}
              </p>

              {uploadError && (
                <p className="font-body text-body-sm text-error text-center">{uploadError}</p>
              )}
            </div>
          </section>

          {/* Gender Selector (Masculine, Feminine, Other — no explanatory text) */}
          <section
            aria-label={t('onboarding.genderLabel')}
            className="flex flex-col gap-gutter-md rounded-lg bg-surface-container border border-outline-variant p-gutter-lg"
          >
            <span className="font-label text-label-sm text-on-surface-variant">
              {t('onboarding.genderLabel')}
            </span>

            <div role="radiogroup" aria-label={t('onboarding.genderLabel')} className="grid grid-cols-3 gap-gutter-sm">
              {(
                [
                  { id: 'male', icon: 'male', label: t('onboarding.male') },
                  { id: 'female', icon: 'female', label: t('onboarding.female') },
                  { id: 'other', icon: 'person', label: t('onboarding.other') },
                ] as const
              ).map((option) => {
                const selected = avatar.gender === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAvatar((prev) => ({ ...prev, gender: option.id }))}
                    className={`flex items-center justify-center gap-gutter-xs rounded-md py-3 px-2 transition-colors duration-state-change ${
                      selected
                        ? 'bg-intelecto-container border border-intelecto/40 text-on-intelecto-container'
                        : 'bg-surface-container-high border border-outline-variant text-on-surface-variant hover:border-intelecto/40 hover:text-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {option.icon}
                    </span>
                    <span className="font-label text-label-sm sm:text-label-lg truncate">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>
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
            disabled={uploading}
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center rounded-full bg-primary px-5 py-3.5 text-on-primary transition-colors duration-state-change hover:bg-intelecto active:scale-[0.99] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-intelecto"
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
