import React, { useState } from 'react';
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
  toothbrush: { materialIcon: 'dentistry', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  workout: { materialIcon: 'fitness_center', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  running: { materialIcon: 'directions_run', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  sleep: { materialIcon: 'bedtime', bg: 'bg-criacao-container/70', accent: 'text-criacao' },
  meditation: { materialIcon: 'self_improvement', bg: 'bg-vitalidade-container/80', accent: 'text-vitalidade' },
  reading: { materialIcon: 'menu_book', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  coding: { materialIcon: 'code', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  study: { materialIcon: 'school', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  language: { materialIcon: 'translate', bg: 'bg-intelecto-container/80', accent: 'text-intelecto' },
  desk_clean: { materialIcon: 'cleaning_services', bg: 'bg-ordem-container/80', accent: 'text-ordem' },
  finance: { materialIcon: 'savings', bg: 'bg-moeda-container/80', accent: 'text-moeda' },
  calendar_plan: { materialIcon: 'event_available', bg: 'bg-ordem-container/80', accent: 'text-ordem' },
  art_3d: { materialIcon: 'view_in_ar', bg: 'bg-criacao-container/80', accent: 'text-criacao' },
  music: { materialIcon: 'music_note', bg: 'bg-criacao-container/80', accent: 'text-criacao' },
  writing: { materialIcon: 'edit_note', bg: 'bg-criacao-container/80', accent: 'text-criacao' },
};

// Track failed remote image URLs in memory so missing storage files instantly show fallback art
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
    FALLBACK_HABIT_ICONS.find((i) => i.slug === resolvedSlug) ??
    FALLBACK_HABIT_ICONS[0];

  const [imgFailed, setImgFailed] = useState<boolean>(() => failedUrls.has(iconObj.image_url));

  const meta = SLUG_VISUAL_META[resolvedSlug] ?? SLUG_VISUAL_META.orbit_default;
  const showRealImage = Boolean(iconObj.image_url) && !imgFailed && !failedUrls.has(iconObj.image_url);
  const outerRadius = shape === 'circle' ? 'rounded-full' : 'rounded-md';
  const innerRadius = shape === 'circle' ? 'rounded-full' : 'rounded-[6px]';

  // For orbit_default fallback, use our real 3D Clay Orbit emblem!
  if (!showRealImage && resolvedSlug === DEFAULT_HABIT_ICON_SLUG) {
    return (
      <div
        style={{ width: `${size}px`, height: `${size}px` }}
        className={`relative shrink-0 ${outerRadius} overflow-hidden bg-surface-container-high border border-intelecto/30 p-0.5 ${className}`}
      >
        <img
          src={CLAY_ASSETS.orbitEmblem}
          alt={iconObj.label}
          className={`h-full w-full ${innerRadius} object-cover`}
        />
      </div>
    );
  }

  return (
    <div
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`relative shrink-0 ${outerRadius} overflow-hidden flex items-center justify-center border border-outline-variant ${
        showRealImage ? 'bg-surface-container-high' : meta.bg
      } ${className}`}
    >
      {showRealImage ? (
        <img
          src={iconObj.image_url}
          alt={iconObj.label}
          onError={() => {
            failedUrls.add(iconObj.image_url);
            setImgFailed(true);
          }}
          className="h-full w-full object-cover"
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
    </div>
  );
};
