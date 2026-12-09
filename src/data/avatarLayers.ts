import type {
  AvatarAccessory,
  AvatarBeardStyle,
  AvatarConfig,
  AvatarHairStyle,
  AvatarSkinTone,
  Language,
} from '../types/orbit';

export interface LocalizedLabel {
  'pt-BR': string;
  en: string;
  es: string;
}

export interface SkinToneOption {
  id: AvatarSkinTone;
  hex: string;
  shadowHex: string;
  highlightHex: string;
  blushHex: string;
  label: LocalizedLabel;
}

export interface HairStyleOption {
  id: AvatarHairStyle;
  label: LocalizedLabel;
  /** Suggested genders for sorting (all styles remain selectable, 'bald' is always first) */
  recommendedFor?: ('male' | 'female')[];
}

export interface HairColorOption {
  id: string;
  hex: string;
  highlightHex: string;
  label: LocalizedLabel;
}

export interface BeardStyleOption {
  id: AvatarBeardStyle;
  label: LocalizedLabel;
}

export interface AccessoryOption {
  id: AvatarAccessory;
  label: LocalizedLabel;
}

export const AVATAR_SKIN_TONES: SkinToneOption[] = [
  {
    id: 'light',
    hex: '#F6D0B1',
    shadowHex: '#DCA884',
    highlightHex: '#FFE7D3',
    blushHex: '#F39A8E',
    label: { 'pt-BR': 'Claro', en: 'Light', es: 'Claro' },
  },
  {
    id: 'medium',
    hex: '#DCA77D',
    shadowHex: '#BA7E53',
    highlightHex: '#F2C5A0',
    blushHex: '#E07E71',
    label: { 'pt-BR': 'Médio', en: 'Medium', es: 'Medio' },
  },
  {
    id: 'tan',
    hex: '#B87D4B',
    shadowHex: '#925B2E',
    highlightHex: '#D59C6B',
    blushHex: '#C56455',
    label: { 'pt-BR': 'Dourado', en: 'Tan', es: 'Bronceado' },
  },
  {
    id: 'brown',
    hex: '#845031',
    shadowHex: '#61361E',
    highlightHex: '#A46C4B',
    blushHex: '#9C483D',
    label: { 'pt-BR': 'Castanho', en: 'Brown', es: 'Moreno' },
  },
  {
    id: 'deep',
    hex: '#4D2C1D',
    shadowHex: '#331A10',
    highlightHex: '#6F4430',
    blushHex: '#7A332A',
    label: { 'pt-BR': 'Profundo', en: 'Deep', es: 'Oscuro' },
  },
];

// 'bald' is ALWAYS the first selectable hairstyle option
export const AVATAR_HAIR_STYLES: HairStyleOption[] = [
  {
    id: 'bald',
    label: { 'pt-BR': 'Careca', en: 'Bald', es: 'Calvo' },
    recommendedFor: ['male', 'female'],
  },
  {
    id: 'short_fade',
    label: { 'pt-BR': 'Curto Fade', en: 'Short Fade', es: 'Corto Fade' },
    recommendedFor: ['male'],
  },
  {
    id: 'curly_top',
    label: { 'pt-BR': 'Cacheado', en: 'Curly Top', es: 'Rizado' },
    recommendedFor: ['male', 'female'],
  },
  {
    id: 'wavy_medium',
    label: { 'pt-BR': 'Ondulado', en: 'Wavy', es: 'Ondulado' },
    recommendedFor: ['male', 'female'],
  },
  {
    id: 'bob_cut',
    label: { 'pt-BR': 'Chanel', en: 'Bob Cut', es: 'Bob' },
    recommendedFor: ['female'],
  },
  {
    id: 'long_straight',
    label: { 'pt-BR': 'Longo Liso', en: 'Long Straight', es: 'Largo Liso' },
    recommendedFor: ['female'],
  },
  {
    id: 'ponytail',
    label: { 'pt-BR': 'Rabo de Cavalo', en: 'Ponytail', es: 'Coleta' },
    recommendedFor: ['female'],
  },
];

export const AVATAR_HAIR_COLORS: HairColorOption[] = [
  {
    id: 'black',
    hex: '#1F1F24',
    highlightHex: '#444452',
    label: { 'pt-BR': 'Preto', en: 'Black', es: 'Negro' },
  },
  {
    id: 'brown',
    hex: '#5C3A21',
    highlightHex: '#845838',
    label: { 'pt-BR': 'Castanho', en: 'Brown', es: 'Castaño' },
  },
  {
    id: 'blonde',
    hex: '#D8A95A',
    highlightHex: '#F3CD84',
    label: { 'pt-BR': 'Loiro', en: 'Blonde', es: 'Rubio' },
  },
  {
    id: 'auburn',
    hex: '#B44C2A',
    highlightHex: '#DA6D48',
    label: { 'pt-BR': 'Ruivo', en: 'Red', es: 'Pelirrojo' },
  },
  {
    id: 'gemini_blue',
    hex: '#4285F4',
    highlightHex: '#7FB2FF',
    label: { 'pt-BR': 'Azul Gemini', en: 'Gemini Blue', es: 'Azul Gemini' },
  },
  {
    id: 'silver',
    hex: '#CBD5E1',
    highlightHex: '#F1F5F9',
    label: { 'pt-BR': 'Platinado', en: 'Silver', es: 'Plateado' },
  },
];

export const AVATAR_BEARD_STYLES: BeardStyleOption[] = [
  { id: 'none', label: { 'pt-BR': 'Sem barba', en: 'None', es: 'Sin barba' } },
  { id: 'stubble', label: { 'pt-BR': 'Por fazer', en: 'Stubble', es: 'De 3 días' } },
  { id: 'short', label: { 'pt-BR': 'Curta', en: 'Short', es: 'Corta' } },
  { id: 'full', label: { 'pt-BR': 'Cheia', en: 'Full', es: 'Completa' } },
  { id: 'goatee', label: { 'pt-BR': 'Cavanhaque', en: 'Goatee', es: 'Perilla' } },
];

export const AVATAR_ACCESSORIES: AccessoryOption[] = [
  { id: 'none', label: { 'pt-BR': 'Nenhum', en: 'None', es: 'Ninguno' } },
  { id: 'cap', label: { 'pt-BR': 'Boné', en: 'Cap', es: 'Gorra' } },
  { id: 'glasses', label: { 'pt-BR': 'Óculos', en: 'Glasses', es: 'Gafas' } },
  { id: 'sunglasses', label: { 'pt-BR': 'Escuros', en: 'Shades', es: 'De sol' } },
  { id: 'beanie', label: { 'pt-BR': 'Gorro', en: 'Beanie', es: 'Gorro' } },
  { id: 'headphones', label: { 'pt-BR': 'Fones', en: 'Headphones', es: 'Auriculares' } },
];

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  gender: 'male',
  skinTone: 'medium',
  hairStyle: 'short_fade',
  hairColor: '#1F1F24',
  beardStyle: 'none',
  accessory: 'none',
};

const LEGACY_SKIN_MAP: Record<string, AvatarSkinTone> = {
  '#f6d0b1': 'light',
  '#dca77d': 'medium',
  '#b87d4b': 'tan',
  '#845031': 'brown',
  '#4d2c1d': 'deep',
};

/**
 * Normalizes stored avatar configs (including Phase 1-3 legacy hex skinTone / `beard` keys)
 * and strictly enforces the gender rule: female avatars ALWAYS have beardStyle = 'none'.
 */
export function normalizeAvatarConfig(raw: unknown): AvatarConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AVATAR_CONFIG };
  const obj = raw as Record<string, unknown>;

  const gender: 'male' | 'female' = obj.gender === 'female' ? 'female' : 'male';

  const rawSkin = String(obj.skinTone ?? '').toLowerCase();
  const validSkins = new Set(AVATAR_SKIN_TONES.map((s) => s.id));
  const skinTone: AvatarSkinTone = validSkins.has(rawSkin as AvatarSkinTone)
    ? (rawSkin as AvatarSkinTone)
    : LEGACY_SKIN_MAP[rawSkin] ?? DEFAULT_AVATAR_CONFIG.skinTone;

  const validHair = new Set(AVATAR_HAIR_STYLES.map((h) => h.id));
  const hairStyle: AvatarHairStyle = validHair.has(obj.hairStyle as AvatarHairStyle)
    ? (obj.hairStyle as AvatarHairStyle)
    : gender === 'female'
      ? 'wavy_medium'
      : 'short_fade';

  const hairColor =
    typeof obj.hairColor === 'string' && obj.hairColor.startsWith('#')
      ? obj.hairColor
      : DEFAULT_AVATAR_CONFIG.hairColor;

  const validBeards = new Set(AVATAR_BEARD_STYLES.map((b) => b.id));
  const candidateBeard = (obj.beardStyle ?? obj.beard ?? 'none') as AvatarBeardStyle;
  const beardStyle: AvatarBeardStyle =
    gender === 'female'
      ? 'none'
      : validBeards.has(candidateBeard)
        ? candidateBeard
        : 'none';

  const validAcc = new Set(AVATAR_ACCESSORIES.map((a) => a.id));
  const accessory: AvatarAccessory = validAcc.has(obj.accessory as AvatarAccessory)
    ? (obj.accessory as AvatarAccessory)
    : 'none';

  return {
    gender,
    skinTone,
    hairStyle,
    hairColor,
    beardStyle,
    accessory,
  };
}

export function getSkinTonePalette(id: AvatarSkinTone): SkinToneOption {
  return AVATAR_SKIN_TONES.find((s) => s.id === id) ?? AVATAR_SKIN_TONES[1];
}

export function getHairColorHighlight(hex: string): string {
  return AVATAR_HAIR_COLORS.find((c) => c.hex.toLowerCase() === hex.toLowerCase())?.highlightHex ?? '#525260';
}

export function getLocalizedText(label: LocalizedLabel, lang: Language): string {
  return label[lang] ?? label['pt-BR'];
}

export type AvatarLayerFolder = 'base' | 'hair' | 'beard' | 'accessory';

/**
 * Target asset URLs under `/public/avatars/{layer}/{id}.webp` (and `.png` fallback),
 * respecting Vite's BASE_URL for GitHub Pages subpath deployments.
 */
export function getAvatarLayerPaths(
  layer: AvatarLayerFolder,
  id: string
): { webp: string; png: string } {
  const base = import.meta.env.BASE_URL || '/';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return {
    webp: `${prefix}avatars/${layer}/${id}.webp`,
    png: `${prefix}avatars/${layer}/${id}.png`,
  };
}
