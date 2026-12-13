import React, { useEffect, useState } from 'react';
import { CLAY_ASSETS } from '../../assets/clay';
import {
  DEFAULT_HABIT_ICON_SLUG,
  FALLBACK_HABIT_ICONS,
  type HabitIcon,
} from '../../services/habitIcons';

interface HabitIconBadgeProps {
  slug?: string;
  icons?: HabitIcon[];
  size?: number;
  shape?: 'rounded' | 'circle';
  className?: string;
}

const SLUG_VISUAL_META: Record<
  string,
  { materialIcon: string; bg: string; accent: string }
> = {
  orbit_default: { materialIcon: 'public', bg: 'bg-intelecto-container/70', accent: 'text-intelecto' },
  water_glass: { materialIcon: 'water_drop', bg: 'bg-ordem-container/80', accent: 'text-ordem' },
  water_bottle: { materialIcon: 'water_bottle', bg: 'bg-ordem-container/80', accent: 'text-ordem' },
  toothbrush: { materialIcon: 'dentistry', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  tooth: { materialIcon: 'dentistry', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  workout: { materialIcon: 'fitness_center', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  dumbbell: { materialIcon: 'fitness_center', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  running: { materialIcon: 'directions_run', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  running_shoe: { materialIcon: 'directions_run', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  sleep: { materialIcon: 'bedtime', bg: 'bg-criacao-container/70', accent: 'text-criacao' },
  crescent_moon: { materialIcon: 'bedtime', bg: 'bg-criacao-container/70', accent: 'text-criacao' },
  meditation: { materialIcon: 'self_improvement', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  lotus_flower: { materialIcon: 'self_improvement', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  reading: { materialIcon: 'menu_book', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  book: { materialIcon: 'menu_book', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  coding: { materialIcon: 'code', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  laptop: { materialIcon: 'laptop_mac', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  study: { materialIcon: 'school', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  language: { materialIcon: 'translate', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  desk_clean: { materialIcon: 'cleaning_services', bg: 'bg-ordem-container/80', accent: 'text-ordem' },
  cleaning_spray: { materialIcon: 'cleaning_services', bg: 'bg-ordem-container/80', accent: 'text-ordem' },
  finance: { materialIcon: 'savings', bg: 'bg-moeda-container/80', accent: 'text-moeda' },
  wallet: { materialIcon: 'account_balance_wallet', bg: 'bg-moeda-container/80', accent: 'text-moeda' },
  piggy_bank: { materialIcon: 'savings', bg: 'bg-moeda-container/80', accent: 'text-moeda' },
  calendar_plan: { materialIcon: 'event_available', bg: 'bg-ordem-container/80', accent: 'text-ordem' },
  calendar: { materialIcon: 'event_available', bg: 'bg-ordem-container/80', accent: 'text-ordem' },
  art_3d: { materialIcon: 'view_in_ar', bg: 'bg-criacao-container/80', accent: 'text-criacao' },
  music: { materialIcon: 'music_note', bg: 'bg-criacao-container/80', accent: 'text-criacao' },
  music_note: { materialIcon: 'music_note', bg: 'bg-criacao-container/80', accent: 'text-criacao' },
  writing: { materialIcon: 'edit_note', bg: 'bg-criacao-container/80', accent: 'text-criacao' },
  journal_notebook: { materialIcon: 'edit_note', bg: 'bg-criacao-container/80', accent: 'text-criacao' },
};

const HABIT_STORAGE_BASE =
  'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons';

// Track failed remote image URLs in memory so missing storage files never render empty grey circles
const failedUrls = new Set<string>();

export const HabitIconBadge: React.FC<HabitIconBadgeProps> = ({
  slug = DEFAULT_HABIT_ICON_SLUG,
  icons = FALLBACK_HABIT_ICONS,
  size = 40,
  shape = 'rounded',
  className = '',
}) => {
  const resolvedSlug = slug || DEFAULT_HABIT_ICON_SLUG;
  const iconObj =
    icons.find((i) => i.slug === resolvedSlug) ??
    FALLBACK_HABIT_ICONS.find((i) => i.slug === resolvedSlug);

  const targetUrl = iconObj?.image_url || `${HABIT_STORAGE_BASE}/${resolvedSlug}.webp`;
  const altLabel = iconObj?.label || resolvedSlug.replace(/_/g, ' ');
  const [imgFailed, setImgFailed] = useState<boolean>(() => !targetUrl || failedUrls.has(targetUrl));
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);

  useEffect(() => {
    setImgFailed(!targetUrl || failedUrls.has(targetUrl));
    setImgLoaded(false);
  }, [targetUrl]);

  const meta = SLUG_VISUAL_META[resolvedSlug] ?? SLUG_VISUAL_META.orbit_default;
  const canTryRemote = Boolean(targetUrl) && !imgFailed && !failedUrls.has(targetUrl);
  const outerRadius = shape === 'circle' ? 'rounded-full' : 'rounded-md';
  const innerRadius = shape === 'circle' ? 'rounded-full' : 'rounded-[6px]';

  // Always render crisp fallback underneath (Orbit 3D emblem or tinted Material icon)
  // and overlay remote image only once loaded, guaranteeing zero blank grey circles.
  const isDefaultSlug = resolvedSlug === DEFAULT_HABIT_ICON_SLUG;

  return (
    <div
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`relative shrink-0 ${outerRadius} overflow-hidden flex items-center justify-center border ${
        isDefaultSlug
          ? 'bg-surface-container-high border-intelecto/30 p-0.5'
          : imgLoaded
            ? 'bg-surface-container-high border-outline-variant'
            : `${meta.bg} border-outline-variant`
      } ${className}`}
    >
      {/* Guaranteed non-empty fallback art */}
      {isDefaultSlug ? (
        <img
          src={CLAY_ASSETS.orbitEmblem}
          alt={altLabel}
          className={`h-full w-full ${innerRadius} object-cover`}
        />
      ) : (
        <span
          style={{ fontSize: `${Math.round(size * 0.54)}px` }}
          className={`material-symbols-outlined material-symbols-filled ${meta.accent}`}
          aria-hidden="true"
        >
          {meta.materialIcon}
        </span>
      )}

      {/* Remote Supabase Storage WebP/PNG overlays smoothly only after verified load */}
      {canTryRemote && (
        <img
          src={targetUrl}
          alt={altLabel}
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            failedUrls.add(targetUrl);
            setImgFailed(true);
            setImgLoaded(false);
          }}
          className={`absolute inset-0 h-full w-full ${innerRadius} object-contain p-0.5 transition-opacity duration-150 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
