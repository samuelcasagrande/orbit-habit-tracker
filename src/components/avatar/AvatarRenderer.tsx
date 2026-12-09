import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  getAvatarLayerPaths,
  getHairColorHighlight,
  getSkinTonePalette,
  normalizeAvatarConfig,
  type AvatarLayerFolder,
} from '../../data/avatarLayers';
import type {
  AvatarAccessory,
  AvatarBeardStyle,
  AvatarConfig,
  AvatarHairStyle,
} from '../../types/orbit';

// Cache asset probes in memory so missing optional PNG/WebP renders never re-fetch on re-render
type ProbeResult = { type: 'image'; src: string } | { type: 'svg' };
const assetProbeCache = new Map<string, ProbeResult>();
const inFlightProbes = new Map<string, Promise<ProbeResult>>();

function probeImageUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

function resolveLayerAsset(layer: AvatarLayerFolder, id: string): Promise<ProbeResult> {
  const cacheKey = `${layer}/${id}`;
  const cached = assetProbeCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightProbes.get(cacheKey);
  if (pending) return pending;

  const paths = getAvatarLayerPaths(layer, id);
  const promise = (async (): Promise<ProbeResult> => {
    if (await probeImageUrl(paths.webp)) {
      const res: ProbeResult = { type: 'image', src: paths.webp };
      assetProbeCache.set(cacheKey, res);
      return res;
    }
    if (await probeImageUrl(paths.png)) {
      const res: ProbeResult = { type: 'image', src: paths.png };
      assetProbeCache.set(cacheKey, res);
      return res;
    }
    const res: ProbeResult = { type: 'svg' };
    assetProbeCache.set(cacheKey, res);
    return res;
  })().finally(() => {
    inFlightProbes.delete(cacheKey);
  });

  inFlightProbes.set(cacheKey, promise);
  return promise;
}

const LayerImageOrSvg: React.FC<{
  layer: AvatarLayerFolder;
  id: string;
  zClass: string;
  alt: string;
  fallbackSvg: React.ReactNode;
}> = ({ layer, id, zClass, alt, fallbackSvg }) => {
  const cacheKey = `${layer}/${id}`;
  const [resolved, setResolved] = useState<ProbeResult>(() => {
    return assetProbeCache.get(cacheKey) ?? { type: 'svg' };
  });

  useEffect(() => {
    let active = true;
    void resolveLayerAsset(layer, id).then((res) => {
      if (active) setResolved(res);
    });
    return () => {
      active = false;
    };
  }, [layer, id]);

  if (resolved.type === 'image') {
    return (
      <img
        src={resolved.src}
        alt={alt}
        draggable={false}
        className={`absolute inset-0 h-full w-full object-contain pointer-events-none select-none ${zClass}`}
      />
    );
  }

  return (
    <div className={`absolute inset-0 h-full w-full pointer-events-none select-none ${zClass}`}>
      {fallbackSvg}
    </div>
  );
};

/* ============================================================================
 * ALIGNED 200x200 SVG FALLBACK LAYERS (Clay-inspired Gemini Dark Aesthetics)
 * Every layer shares the exact 200x200 coordinate space:
 * - Head center: (100, 96), rx=44, ry=50
 * - Ears: x=54 & x=146, y=98
 * - Eyes: x=83 & x=117, y=96
 * - Mouth: y=120
 * - Shoulders/Bust: y=148..200
 * ========================================================================== */

const BaseLayerSvg: React.FC<{
  uid: string;
  gender: 'male' | 'female';
  skinHex: string;
  shadowHex: string;
  highlightHex: string;
  blushHex: string;
}> = ({ uid, gender, skinHex, shadowHex, highlightHex, blushHex }) => {
  const shirtTop = gender === 'female' ? '#6366F1' : '#4285F4';
  const shirtBottom = gender === 'female' ? '#312E81' : '#1E3A8A';

  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#2A3244" />
          <stop offset="100%" stopColor="#181A1E" />
        </radialGradient>
        <radialGradient id={`skin-${uid}`} cx="38%" cy="30%" r="68%">
          <stop offset="0%" stopColor={highlightHex} />
          <stop offset="58%" stopColor={skinHex} />
          <stop offset="100%" stopColor={shadowHex} />
        </radialGradient>
        <linearGradient id={`shirt-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={shirtTop} />
          <stop offset="100%" stopColor={shirtBottom} />
        </linearGradient>
      </defs>

      {/* Soft studio backdrop */}
      <rect width="200" height="200" fill={`url(#bg-${uid})`} />

      {/* Bust / Hoodie shoulders */}
      <path
        d={
          gender === 'female'
            ? 'M 34 205 C 38 164 64 150 100 150 C 136 150 162 164 166 205 Z'
            : 'M 26 205 C 30 160 60 148 100 148 C 140 148 170 160 174 205 Z'
        }
        fill={`url(#shirt-${uid})`}
      />
      {/* Collar / Hoodie neckline highlight */}
      <path
        d="M 76 152 Q 100 172 124 152"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Neck */}
      <rect x="85" y="132" width="30" height="28" rx="13" fill={shadowHex} />
      <rect x="87" y="130" width="26" height="24" rx="11" fill={skinHex} />

      {/* Ears */}
      <circle cx="55" cy="99" r="10.5" fill={skinHex} />
      <circle cx="55" cy="99" r="5.5" fill={shadowHex} opacity="0.35" />
      <circle cx="145" cy="99" r="10.5" fill={skinHex} />
      <circle cx="145" cy="99" r="5.5" fill={shadowHex} opacity="0.35" />

      {/* Head (clay rounded oval) */}
      <ellipse
        cx="100"
        cy="96"
        rx={gender === 'female' ? 42 : 44}
        ry={gender === 'female' ? 49 : 50}
        fill={`url(#skin-${uid})`}
      />

      {/* Soft cheek blush */}
      <ellipse cx="72" cy="108" rx="8.5" ry="5" fill={blushHex} opacity="0.32" />
      <ellipse cx="128" cy="108" rx="8.5" ry="5" fill={blushHex} opacity="0.32" />

      {/* Eyebrows */}
      <path
        d={gender === 'female' ? 'M 73 83 Q 83 78 92 82' : 'M 72 82 Q 83 78 93 82'}
        fill="none"
        stroke="#2B2320"
        strokeWidth={gender === 'female' ? '3' : '4'}
        strokeLinecap="round"
      />
      <path
        d={gender === 'female' ? 'M 108 82 Q 117 78 127 83' : 'M 107 82 Q 117 78 128 82'}
        fill="none"
        stroke="#2B2320"
        strokeWidth={gender === 'female' ? '3' : '4'}
        strokeLinecap="round"
      />

      {/* Eyes */}
      <circle cx="83" cy="96" r="5.8" fill="#1C1B1F" />
      <circle cx="81" cy="94" r="2" fill="#FFFFFF" />
      <circle cx="117" cy="96" r="5.8" fill="#1C1B1F" />
      <circle cx="115" cy="94" r="2" fill="#FFFFFF" />

      {/* Subtle eyelashes for female base */}
      {gender === 'female' && (
        <>
          <path d="M 76 92 L 72 89" stroke="#1C1B1F" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 124 92 L 128 89" stroke="#1C1B1F" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {/* Soft rounded nose */}
      <path
        d="M 98 103 Q 100 109 104 106"
        fill="none"
        stroke={shadowHex}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Warm smile */}
      <path
        d="M 88 119 Q 100 129 112 119"
        fill="none"
        stroke="#5E2D26"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
};

const HairLayerSvg: React.FC<{
  style: Exclude<AvatarHairStyle, 'bald'>;
  color: string;
  highlight: string;
}> = ({ style, color, highlight }) => {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
      {style === 'short_fade' && (
        <g>
          <path
            d="M 55 92 C 52 56 72 38 100 38 C 128 38 148 56 145 92 C 141 72 130 62 118 62 C 102 62 94 56 78 62 C 66 66 59 75 55 92 Z"
            fill={color}
          />
          <path
            d="M 74 49 Q 98 41 122 50"
            fill="none"
            stroke={highlight}
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.45"
          />
        </g>
      )}

      {style === 'curly_top' && (
        <g>
          <circle cx="67" cy="60" r="17" fill={color} />
          <circle cx="86" cy="48" r="19" fill={color} />
          <circle cx="110" cy="47" r="20" fill={color} />
          <circle cx="131" cy="59" r="17" fill={color} />
          <circle cx="58" cy="76" r="13" fill={color} />
          <circle cx="142" cy="76" r="13" fill={color} />
          <circle cx="96" cy="58" r="16" fill={color} />
          <circle cx="117" cy="60" r="15" fill={color} />
          <circle cx="88" cy="43" r="6" fill={highlight} opacity="0.35" />
          <circle cx="114" cy="43" r="6" fill={highlight} opacity="0.35" />
        </g>
      )}

      {style === 'wavy_medium' && (
        <g>
          {/* Side waves */}
          <path
            d="M 52 114 C 42 84 52 40 100 38 C 148 40 158 84 148 114 C 144 92 142 74 134 66 C 122 68 110 58 92 64 C 72 70 60 72 56 114 Z"
            fill={color}
          />
          <path
            d="M 74 51 Q 100 42 126 52"
            fill="none"
            stroke={highlight}
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.4"
          />
        </g>
      )}

      {style === 'bob_cut' && (
        <g>
          <path
            d="M 48 134 C 44 102 48 40 100 38 C 152 40 156 102 152 134 C 143 134 138 126 140 106 C 140 82 136 68 124 64 C 106 66 86 64 72 68 C 60 72 60 88 60 106 C 62 126 57 134 48 134 Z"
            fill={color}
          />
          <path
            d="M 72 52 Q 100 43 128 52"
            fill="none"
            stroke={highlight}
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.42"
          />
        </g>
      )}

      {style === 'long_straight' && (
        <g>
          {/* Long side panels framing face */}
          <path
            d="M 44 176 C 42 130 46 40 100 36 C 154 40 158 130 156 176 L 138 174 C 141 134 143 84 134 66 C 118 68 106 58 92 64 C 74 68 62 72 62 96 C 62 128 60 154 62 174 Z"
            fill={color}
          />
          <path
            d="M 72 49 Q 100 40 128 49"
            fill="none"
            stroke={highlight}
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.4"
          />
        </g>
      )}

      {style === 'ponytail' && (
        <g>
          {/* High ponytail puff */}
          <path
            d="M 122 46 C 148 34 174 58 164 100 C 156 116 142 114 144 96 C 146 78 138 64 124 60 Z"
            fill={color}
          />
          {/* Scrunchie band */}
          <ellipse cx="131" cy="52" rx="7" ry="10" transform="rotate(-25 131 52)" fill="#60A5FA" />
          {/* Sleek top hair */}
          <path
            d="M 55 96 C 51 58 72 38 100 38 C 128 38 148 56 145 96 C 141 72 128 60 100 60 C 72 60 59 72 55 96 Z"
            fill={color}
          />
          <path
            d="M 74 49 Q 100 42 124 49"
            fill="none"
            stroke={highlight}
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.42"
          />
        </g>
      )}
    </svg>
  );
};

const BeardLayerSvg: React.FC<{
  style: Exclude<AvatarBeardStyle, 'none'>;
  color: string;
}> = ({ style, color }) => {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
      {style === 'stubble' && (
        <path
          d="M 60 105 C 62 134 78 146 100 146 C 122 146 138 134 140 105 C 134 118 124 126 113 126 C 108 117 92 117 87 126 C 76 126 66 118 60 105 Z"
          fill={color}
          opacity="0.34"
        />
      )}

      {style === 'short' && (
        <g>
          <path
            d="M 58 104 C 58 136 76 149 100 149 C 124 149 142 136 142 104 C 135 117 125 123 114 123 L 111 116 C 104 114 96 114 89 116 L 86 123 C 75 123 65 117 58 104 Z"
            fill={color}
          />
          {/* Keep mouth smiling over beard */}
          <path
            d="M 89 121 Q 100 129 111 121"
            fill="none"
            stroke="#F5D6C6"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.88"
          />
        </g>
      )}

      {style === 'full' && (
        <g>
          <path
            d="M 56 101 C 54 142 74 162 100 162 C 126 162 146 142 144 101 C 136 115 125 122 114 122 L 111 115 C 104 112 96 112 89 115 L 86 122 C 75 122 64 115 56 101 Z"
            fill={color}
          />
          <path
            d="M 88 121 Q 100 130 112 121"
            fill="none"
            stroke="#F5D6C6"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.9"
          />
        </g>
      )}

      {style === 'goatee' && (
        <g>
          <path
            d="M 85 115 C 93 111 107 111 115 115 C 118 132 112 149 100 149 C 88 149 82 132 85 115 Z"
            fill={color}
          />
          <path
            d="M 90 121 Q 100 128 110 121"
            fill="none"
            stroke="#F5D6C6"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.9"
          />
        </g>
      )}
    </svg>
  );
};

const AccessoryLayerSvg: React.FC<{ style: Exclude<AvatarAccessory, 'none'> }> = ({ style }) => {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
      {style === 'glasses' && (
        <g>
          <rect
            x="64"
            y="84"
            width="31"
            height="23"
            rx="8"
            fill="rgba(96, 165, 250, 0.14)"
            stroke="#E5E2E3"
            strokeWidth="3.5"
          />
          <rect
            x="105"
            y="84"
            width="31"
            height="23"
            rx="8"
            fill="rgba(96, 165, 250, 0.14)"
            stroke="#E5E2E3"
            strokeWidth="3.5"
          />
          <line x1="95" y1="94" x2="105" y2="94" stroke="#E5E2E3" strokeWidth="3.5" />
          <line x1="56" y1="94" x2="64" y2="94" stroke="#E5E2E3" strokeWidth="3" />
          <line x1="136" y1="94" x2="144" y2="94" stroke="#E5E2E3" strokeWidth="3" />
        </g>
      )}

      {style === 'sunglasses' && (
        <g>
          <rect
            x="63"
            y="84"
            width="33"
            height="23"
            rx="7"
            fill="#131314"
            stroke="#60A5FA"
            strokeWidth="2.8"
          />
          <rect
            x="104"
            y="84"
            width="33"
            height="23"
            rx="7"
            fill="#131314"
            stroke="#60A5FA"
            strokeWidth="2.8"
          />
          <line x1="96" y1="93" x2="104" y2="93" stroke="#60A5FA" strokeWidth="3" />
          {/* Specular lens glint */}
          <line x1="70" y1="90" x2="78" y2="99" stroke="rgba(255,255,255,0.35)" strokeWidth="3" strokeLinecap="round" />
          <line x1="111" y1="90" x2="119" y2="99" stroke="rgba(255,255,255,0.35)" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {style === 'cap' && (
        <g>
          {/* Cap dome */}
          <path d="M 54 68 C 56 36 78 28 100 28 C 124 28 144 38 146 68 Z" fill="#4285F4" />
          {/* Cap crown shine */}
          <path
            d="M 74 40 Q 98 33 120 41"
            fill="none"
            stroke="#93C5FD"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Cap brim */}
          <path d="M 52 67 C 82 58 136 58 164 70 C 166 75 154 78 134 75 C 102 70 72 72 52 72 Z" fill="#1D4ED8" />
          {/* Orbit emblem dot on cap */}
          <circle cx="100" cy="52" r="5" fill="#FBBF24" />
        </g>
      )}

      {style === 'beanie' && (
        <g>
          <circle cx="100" cy="24" r="9" fill="#A78BFA" />
          <path d="M 54 68 C 56 34 76 26 100 26 C 124 26 144 34 146 68 Z" fill="#7C3AED" />
          <rect x="50" y="58" width="100" height="16" rx="8" fill="#A78BFA" />
          <line x1="68" y1="60" x2="68" y2="72" stroke="#6D28D9" strokeWidth="2.5" opacity="0.45" />
          <line x1="88" y1="60" x2="88" y2="72" stroke="#6D28D9" strokeWidth="2.5" opacity="0.45" />
          <line x1="112" y1="60" x2="112" y2="72" stroke="#6D28D9" strokeWidth="2.5" opacity="0.45" />
          <line x1="132" y1="60" x2="132" y2="72" stroke="#6D28D9" strokeWidth="2.5" opacity="0.45" />
        </g>
      )}

      {style === 'headphones' && (
        <g>
          {/* Headband arch */}
          <path
            d="M 48 94 C 46 38 72 28 100 28 C 128 28 154 38 152 94"
            fill="none"
            stroke="#333537"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M 58 52 C 72 34 128 34 142 52"
            fill="none"
            stroke="#60A5FA"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Ear cups */}
          <rect x="38" y="82" width="17" height="34" rx="8" fill="#282A2C" stroke="#60A5FA" strokeWidth="2.5" />
          <rect x="145" y="82" width="17" height="34" rx="8" fill="#282A2C" stroke="#60A5FA" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
};

export interface AvatarRendererProps {
  config: AvatarConfig;
  size?: number | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  className?: string;
  rounded?: boolean;
  alt?: string;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
  sm: 40,
  md: 48,
  lg: 96,
  xl: 176,
};

export const AvatarRenderer: React.FC<AvatarRendererProps> = ({
  config,
  size = 'md',
  className = '',
  rounded = true,
  alt = 'Avatar Orbit',
}) => {
  const uid = useId().replace(/:/g, '');
  const normalized = useMemo(() => normalizeAvatarConfig(config), [config]);
  const skin = useMemo(() => getSkinTonePalette(normalized.skinTone), [normalized.skinTone]);
  const hairHighlight = useMemo(
    () => getHairColorHighlight(normalized.hairColor),
    [normalized.hairColor]
  );

  const dimensionStyle =
    size === 'full'
      ? undefined
      : {
          width: typeof size === 'number' ? `${size}px` : `${SIZE_MAP[size]}px`,
          height: typeof size === 'number' ? `${size}px` : `${SIZE_MAP[size]}px`,
        };

  const showHair = normalized.hairStyle !== 'bald';
  const showBeard = normalized.gender === 'male' && normalized.beardStyle !== 'none';
  const showAccessory = normalized.accessory !== 'none';

  return (
    <div
      role="img"
      aria-label={alt}
      style={dimensionStyle}
      className={`relative aspect-square overflow-hidden bg-surface-container-high shrink-0 ${
        rounded ? 'rounded-full' : 'rounded-xl'
      } ${size === 'full' ? 'h-full w-full' : ''} ${className}`}
    >
      {/* z-10: Base head/bust (gender + skinTone) */}
      <LayerImageOrSvg
        layer="base"
        id={`${normalized.gender}_${normalized.skinTone}`}
        zClass="z-10"
        alt=""
        fallbackSvg={
          <BaseLayerSvg
            uid={uid}
            gender={normalized.gender}
            skinHex={skin.hex}
            shadowHex={skin.shadowHex}
            highlightHex={skin.highlightHex}
            blushHex={skin.blushHex}
          />
        }
      />

      {/* z-20: Hair (hairStyle + hairColor — skipped completely when 'bald') */}
      {showHair && (
        <LayerImageOrSvg
          layer="hair"
          id={normalized.hairStyle}
          zClass="z-20"
          alt=""
          fallbackSvg={
            <HairLayerSvg
              style={normalized.hairStyle as Exclude<AvatarHairStyle, 'bald'>}
              color={normalized.hairColor}
              highlight={hairHighlight}
            />
          }
        />
      )}

      {/* z-30: Beard (beardStyle + hairColor — skipped when 'none' or gender === 'female') */}
      {showBeard && (
        <LayerImageOrSvg
          layer="beard"
          id={normalized.beardStyle}
          zClass="z-30"
          alt=""
          fallbackSvg={
            <BeardLayerSvg
              style={normalized.beardStyle as Exclude<AvatarBeardStyle, 'none'>}
              color={normalized.hairColor}
            />
          }
        />
      )}

      {/* z-40: Accessory (skipped when 'none') */}
      {showAccessory && (
        <LayerImageOrSvg
          layer="accessory"
          id={normalized.accessory}
          zClass="z-40"
          alt=""
          fallbackSvg={
            <AccessoryLayerSvg
              style={normalized.accessory as Exclude<AvatarAccessory, 'none'>}
            />
          }
        />
      )}
    </div>
  );
};
