import React, { useEffect, useState } from 'react';
import { CLAY_ASSETS, getRewardIconSrc } from '../../assets/clay';
import {
  DEFAULT_REWARD_ICON_SLUG,
  FALLBACK_REWARD_ICONS,
  getRewardIconStorageUrl,
  resolveRewardIconSlug,
  type RewardIcon,
} from '../../services/rewardIcons';

interface RewardIconBadgeProps {
  iconKey?: string;
  icons?: RewardIcon[];
  alt?: string;
  size?: number;
  shape?: 'rounded' | 'circle';
  className?: string;
  fillContainer?: boolean;
}

const SLUG_TO_LEGACY_ASSET: Record<string, string> = {
  ice_cream: 'icecream',
  icecream: 'icecream',
  milkshake: 'milkshake',
  pizza_slice: 'pizza',
  pizza: 'pizza',
  gamepad: 'gamepad',
  ticket: 'ticket',
  popcorn: 'ticket',
  coffee_cup: 'coffee',
  coffee: 'coffee',
  book: 'book',
  travel_suitcase: 'suitcase',
  suitcase: 'suitcase',
};

const failedRewardUrls = new Set<string>();

export const RewardIconBadge: React.FC<RewardIconBadgeProps> = ({
  iconKey = DEFAULT_REWARD_ICON_SLUG,
  icons = FALLBACK_REWARD_ICONS,
  alt = '',
  size = 48,
  shape = 'rounded',
  className = '',
  fillContainer = false,
}) => {
  const resolvedSlug = resolveRewardIconSlug(iconKey);
  const isSystemShield = resolvedSlug === 'streak_shield';
  const targetUrl = isSystemShield ? '' : getRewardIconStorageUrl(resolvedSlug, icons);
  const legacyKey = SLUG_TO_LEGACY_ASSET[resolvedSlug];

  const [imgFailed, setImgFailed] = useState<boolean>(
    () => !targetUrl || failedRewardUrls.has(targetUrl)
  );
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);

  useEffect(() => {
    setImgFailed(!targetUrl || failedRewardUrls.has(targetUrl));
    setImgLoaded(false);
  }, [targetUrl]);

  const canTryRemote = Boolean(targetUrl) && !imgFailed && !failedRewardUrls.has(targetUrl);
  const radiusClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

  if (isSystemShield) {
    return (
      <div
        style={fillContainer ? undefined : { width: `${size}px`, height: `${size}px` }}
        className={`relative shrink-0 ${
          fillContainer ? 'h-full w-full' : ''
        } ${radiusClass} overflow-hidden flex items-center justify-center bg-ordem-container/40 border border-ordem/40 ${className}`}
      >
        <img
          src={CLAY_ASSETS.clayShield}
          alt={alt}
          draggable={false}
          className="h-full w-full object-cover rounded-lg"
        />
      </div>
    );
  }

  return (
    <div
      style={fillContainer ? undefined : { width: `${size}px`, height: `${size}px` }}
      className={`relative shrink-0 ${
        fillContainer ? 'h-full w-full' : ''
      } ${radiusClass} overflow-hidden flex items-center justify-center bg-surface-container-high border border-outline-variant ${className}`}
    >
      {/* Guaranteed non-empty fallback underneath (never leaves an empty grey circle) */}
      {!imgLoaded &&
        (legacyKey ? (
          <img
            src={getRewardIconSrc(legacyKey)}
            alt={alt}
            draggable={false}
            className="h-full w-full object-cover opacity-80"
          />
        ) : (
          <span
            style={{ fontSize: fillContainer ? '42px' : `${Math.round(size * 0.52)}px` }}
            className="material-symbols-outlined material-symbols-filled text-lendario"
            aria-hidden="true"
          >
            redeem
          </span>
        ))}

      {/* Live Supabase Storage 3D Clay transparent WebP */}
      {canTryRemote && (
        <img
          src={targetUrl}
          alt={alt}
          draggable={false}
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            failedRewardUrls.add(targetUrl);
            setImgFailed(true);
            setImgLoaded(false);
          }}
          className={`absolute inset-0 h-full w-full object-contain p-1 transition-opacity duration-150 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
