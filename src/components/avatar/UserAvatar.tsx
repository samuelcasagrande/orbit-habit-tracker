import React, { useEffect, useState } from 'react';
import type { AvatarConfig, UserGender } from '../../types/orbit';

export interface UserAvatarProps {
  config: AvatarConfig;
  size?: number | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  className?: string;
  alt?: string;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
  sm: 40,
  md: 48,
  lg: 96,
  xl: 144,
};

export function normalizeAvatarConfig(raw: unknown): AvatarConfig {
  if (!raw || typeof raw !== 'object') {
    return { gender: 'male', photoUrl: null };
  }
  const obj = raw as Record<string, unknown>;
  const gender: UserGender =
    obj.gender === 'female' ? 'female' : obj.gender === 'other' ? 'other' : 'male';
  const photoUrl =
    typeof obj.photoUrl === 'string' && obj.photoUrl.trim().length > 0
      ? obj.photoUrl.trim()
      : null;

  return { gender, photoUrl };
}

/**
 * Clean, industry-standard male silhouette icon (neutral Gemini dark slate palette).
 */
const MaleSilhouetteSvg: React.FC = () => (
  <svg viewBox="0 0 128 128" className="h-full w-full" aria-hidden="true">
    <defs>
      <radialGradient id="orbit-male-bg" cx="50%" cy="28%" r="75%">
        <stop offset="0%" stopColor="#323846" />
        <stop offset="100%" stopColor="#1E1F22" />
      </radialGradient>
      <linearGradient id="orbit-male-sil" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#B8C2D4" />
        <stop offset="100%" stopColor="#8592A8" />
      </linearGradient>
    </defs>
    <rect width="128" height="128" fill="url(#orbit-male-bg)" />
    <circle cx="64" cy="46" r="21" fill="url(#orbit-male-sil)" />
    <path
      d="M 22 128 C 22 97 39 81 64 81 C 89 81 106 97 106 128 Z"
      fill="url(#orbit-male-sil)"
    />
  </svg>
);

/**
 * Clean, industry-standard female silhouette icon (neutral Gemini dark slate palette).
 */
const FemaleSilhouetteSvg: React.FC = () => (
  <svg viewBox="0 0 128 128" className="h-full w-full" aria-hidden="true">
    <defs>
      <radialGradient id="orbit-female-bg" cx="50%" cy="28%" r="75%">
        <stop offset="0%" stopColor="#363448" />
        <stop offset="100%" stopColor="#1E1F22" />
      </radialGradient>
      <linearGradient id="orbit-female-sil" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#C2C7D8" />
        <stop offset="100%" stopColor="#8F96AE" />
      </linearGradient>
    </defs>
    <rect width="128" height="128" fill="url(#orbit-female-bg)" />
    <path
      d="M 41 52 C 41 33 50 22 64 22 C 78 22 87 33 87 52 C 88 64 91 72 93 77 C 87 80 82 78 80 73 L 48 73 C 46 78 41 80 35 77 C 37 72 40 64 41 52 Z"
      fill="url(#orbit-female-sil)"
    />
    <path
      d="M 27 128 C 28 99 43 84 64 84 C 85 84 100 99 101 128 Z"
      fill="url(#orbit-female-sil)"
    />
  </svg>
);

/**
 * Clean, gender-neutral silhouette icon for "Other / Prefer not to say".
 */
const NeutralSilhouetteSvg: React.FC = () => (
  <svg viewBox="0 0 128 128" className="h-full w-full" aria-hidden="true">
    <defs>
      <radialGradient id="orbit-neutral-bg" cx="50%" cy="28%" r="75%">
        <stop offset="0%" stopColor="#2E363E" />
        <stop offset="100%" stopColor="#1E1F22" />
      </radialGradient>
      <linearGradient id="orbit-neutral-sil" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#BCC6D4" />
        <stop offset="100%" stopColor="#8895A6" />
      </linearGradient>
    </defs>
    <rect width="128" height="128" fill="url(#orbit-neutral-bg)" />
    <circle cx="64" cy="48" r="20" fill="url(#orbit-neutral-sil)" />
    <path
      d="M 26 128 C 28 98 44 83 64 83 C 84 83 100 98 102 128 Z"
      fill="url(#orbit-neutral-sil)"
    />
  </svg>
);

export const UserAvatar: React.FC<UserAvatarProps> = ({
  config,
  size = 'md',
  className = '',
  alt = 'Avatar do usuário',
}) => {
  const normalized = normalizeAvatarConfig(config);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [normalized.photoUrl]);

  const dimensionStyle =
    size === 'full'
      ? undefined
      : {
          width: typeof size === 'number' ? `${size}px` : `${SIZE_MAP[size]}px`,
          height: typeof size === 'number' ? `${size}px` : `${SIZE_MAP[size]}px`,
        };

  const hasPhoto = Boolean(normalized.photoUrl) && !imgError;

  return (
    <div
      role="img"
      aria-label={alt}
      style={dimensionStyle}
      className={`relative aspect-square rounded-full overflow-hidden bg-surface-container-high shrink-0 ${
        size === 'full' ? 'h-full w-full' : ''
      } ${className}`}
    >
      {hasPhoto ? (
        <img
          src={normalized.photoUrl!}
          alt={alt}
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : normalized.gender === 'female' ? (
        <FemaleSilhouetteSvg />
      ) : normalized.gender === 'other' ? (
        <NeutralSilhouetteSvg />
      ) : (
        <MaleSilhouetteSvg />
      )}
    </div>
  );
};
