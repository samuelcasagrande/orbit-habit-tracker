import { supabase } from '../lib/supabase';
import { normalizeAccentFree } from './habitIcons';

export type RewardIconCategory = 'food' | 'leisure' | 'shopping' | 'experience' | 'general';

export interface RewardIcon {
  slug: string;
  label: string;
  image_url: string;
  category: RewardIconCategory | string;
  keywords: string;
  is_default: boolean;
}

export const DEFAULT_REWARD_ICON_SLUG = 'gift_box';

export const REWARD_STORAGE_BASE =
  'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/reward-icons';

/**
 * Maps legacy 8-icon keys from earlier seed data to live Supabase `reward-icons` WebP slugs.
 */
export const LEGACY_REWARD_ICON_ALIASES: Record<string, string> = {
  icecream: 'ice_cream',
  pizza: 'pizza_slice',
  coffee: 'coffee_cup',
  suitcase: 'travel_suitcase',
};

export function resolveRewardIconSlug(rawKey?: string | null): string {
  const clean = (rawKey ?? '').trim();
  if (!clean) return DEFAULT_REWARD_ICON_SLUG;
  return LEGACY_REWARD_ICON_ALIASES[clean] ?? clean;
}

export function getRewardIconStorageUrl(rawKey?: string | null, icons?: RewardIcon[]): string {
  const slug = resolveRewardIconSlug(rawKey);
  const match = icons?.find((i) => i.slug === slug);
  if (match?.image_url) return match.image_url;
  return `${REWARD_STORAGE_BASE}/${slug}.webp`;
}

export const FALLBACK_REWARD_ICONS: RewardIcon[] = [
  {
    slug: 'gift_box',
    label: 'Caixa de Presente',
    image_url: `${REWARD_STORAGE_BASE}/gift_box.webp`,
    category: 'general',
    keywords: 'presente, gift, regalo, recompensa, reward, premio, surpresa, surprise, bonus, mimo, padrao, default',
    is_default: true,
  },
  {
    slug: 'ice_cream',
    label: 'Sorvete / Açaí',
    image_url: `${REWARD_STORAGE_BASE}/ice_cream.webp`,
    category: 'food',
    keywords: 'sorvete, gelato, ice cream, helado, doce, sobremesa, dessert, postre, acai, casquinha',
    is_default: false,
  },
  {
    slug: 'milkshake',
    label: 'Milkshake Especial',
    image_url: `${REWARD_STORAGE_BASE}/milkshake.webp`,
    category: 'food',
    keywords: 'milkshake, batido, bebida, doce, sobremesa, dessert, shake, sorvete, chocolate',
    is_default: false,
  },
  {
    slug: 'pizza_slice',
    label: 'Pizza Artesanal',
    image_url: `${REWARD_STORAGE_BASE}/pizza_slice.webp`,
    category: 'food',
    keywords: 'pizza, fatia, slice, jantar, dinner, cena, fast food, delivery, ifood, pizzaria, comida',
    is_default: false,
  },
  {
    slug: 'hamburger',
    label: 'Hambúrguer Artesanal',
    image_url: `${REWARD_STORAGE_BASE}/hamburger.webp`,
    category: 'food',
    keywords: 'hamburguer, burger, lanche, fast food, x-burguer, mcdonalds, ifood, delivery, jantar, comida',
    is_default: false,
  },
  {
    slug: 'coffee_cup',
    label: 'Café Especial',
    image_url: `${REWARD_STORAGE_BASE}/coffee_cup.webp`,
    category: 'food',
    keywords: 'cafe, coffee, cafeina, espresso, cappuccino, starbucks, cafeteria, pausa, break, lanche',
    is_default: false,
  },
  {
    slug: 'sushi',
    label: 'Noite de Sushi',
    image_url: `${REWARD_STORAGE_BASE}/sushi.webp`,
    category: 'food',
    keywords: 'sushi, japones, rodizio, sashimi, temaki, jantar, restaurante, delivery, ifood, comida',
    is_default: false,
  },
  {
    slug: 'gamepad',
    label: 'Noite de Videogame',
    image_url: `${REWARD_STORAGE_BASE}/gamepad.webp`,
    category: 'leisure',
    keywords: 'jogo, jogos, videogame, game, gaming, jogar, steam, playstation, ps5, xbox, controle, joystick, noite de jogos, lazer',
    is_default: false,
  },
  {
    slug: 'popcorn',
    label: 'Ir ao Cinema',
    image_url: `${REWARD_STORAGE_BASE}/popcorn.webp`,
    category: 'experience',
    keywords: 'cinema, pipoca, ingresso cinema, filme no cinema, theater, popcorn, movie, sair, date',
    is_default: false,
  },
  {
    slug: 'ticket',
    label: 'Ingresso / Show',
    image_url: `${REWARD_STORAGE_BASE}/ticket.webp`,
    category: 'experience',
    keywords: 'ingresso, ticket, show, concerto, teatro, cinema, evento, passeio, parque, experiencia',
    is_default: false,
  },
  {
    slug: 'travel_suitcase',
    label: 'Viagem / Fim de Semana',
    image_url: `${REWARD_STORAGE_BASE}/travel_suitcase.webp`,
    category: 'experience',
    keywords: 'viagem, viajar, travel, trip, vacaciones, ferias, mala, suitcase, passeio, hotel, aviao, fim de semana',
    is_default: false,
  },
  {
    slug: 'book',
    label: 'Livro Novo',
    image_url: `${REWARD_STORAGE_BASE}/book.webp`,
    category: 'shopping',
    keywords: 'livro, book, libro, livraria, kindle, manga, hq, leitura, comprar livro, presente',
    is_default: false,
  },
  {
    slug: 'tshirt_shopping',
    label: 'Roupas Novas / Compras',
    image_url: `${REWARD_STORAGE_BASE}/tshirt_shopping.webp`,
    category: 'shopping',
    keywords: 'roupa, roupas, roupas novas, camiseta, jaqueta, compras, shopping, clothes, outfit, loja',
    is_default: false,
  },
  {
    slug: 'headphones',
    label: 'Fones de Ouvido',
    image_url: `${REWARD_STORAGE_BASE}/headphones.webp`,
    category: 'shopping',
    keywords: 'fone, fones, headphones, auriculares, airpods, musica, audio, tech, compras',
    is_default: false,
  },
  {
    slug: 'trophy',
    label: 'Troféu / Marco Especial',
    image_url: `${REWARD_STORAGE_BASE}/trophy.webp`,
    category: 'experience',
    keywords: 'trofeu, conquista, vitoria, premio, marco, comemorar, trophy, milestone, achievement',
    is_default: false,
  },
];

let cachedRewardIcons: RewardIcon[] | null = null;

export async function fetchRewardIcons(): Promise<RewardIcon[]> {
  if (cachedRewardIcons) return cachedRewardIcons;
  if (!supabase) return FALLBACK_REWARD_ICONS;

  try {
    const { data, error } = await supabase
      .from('reward_icons')
      .select('slug, label, image_url, category, keywords, is_default')
      .order('is_default', { ascending: false })
      .order('label', { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_REWARD_ICONS;
    }

    cachedRewardIcons = data as RewardIcon[];
    return cachedRewardIcons;
  } catch {
    return FALLBACK_REWARD_ICONS;
  }
}

export function findDefaultRewardIcon(icons: RewardIcon[]): RewardIcon {
  return (
    icons.find((i) => i.is_default) ??
    icons.find((i) => i.slug === DEFAULT_REWARD_ICON_SLUG) ??
    FALLBACK_REWARD_ICONS[0]
  );
}

export function scoreRewardIconMatch(query: string, icon: RewardIcon): number {
  const normQuery = normalizeAccentFree(query);
  if (!normQuery) return 0;

  const queryTokens = normQuery.split(/[\s,.;:/\-_]+/).filter((t) => t.length >= 2);
  const keywords = icon.keywords
    .split(',')
    .map((k) => normalizeAccentFree(k))
    .filter(Boolean);
  const normLabel = normalizeAccentFree(icon.label);

  let score = 0;

  for (const kw of keywords) {
    if (normQuery === kw) {
      score += 20;
    } else if (normQuery.includes(kw) && kw.length >= 2) {
      score += 12;
    } else if (kw.includes(normQuery) && normQuery.length >= 3) {
      score += 8;
    }

    for (const token of queryTokens) {
      if (token === kw) {
        score += 14;
      } else if (kw.startsWith(token) || token.startsWith(kw)) {
        score += 7;
      } else if (kw.includes(token) && token.length >= 3) {
        score += 4;
      }
    }
  }

  if (normLabel.includes(normQuery)) {
    score += 10;
  } else {
    for (const token of queryTokens) {
      if (normLabel.includes(token)) score += 5;
    }
  }

  return score;
}

export function getSuggestedRewardIcons(
  rewardTitle: string,
  icons: RewardIcon[],
  limit = 5
): RewardIcon[] {
  const defaultIcon = findDefaultRewardIcon(icons);
  const nonDefault = icons.filter((i) => i.slug !== defaultIcon.slug);

  const scored = nonDefault
    .map((icon) => ({ icon, score: scoreRewardIconMatch(rewardTitle, icon) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.icon.label.localeCompare(b.icon.label));

  if (scored.length === 0) {
    const starterOrder = ['ice_cream', 'pizza_slice', 'gamepad', 'popcorn', 'coffee_cup', 'travel_suitcase'];
    const preferred = starterOrder
      .map((s) => nonDefault.find((i) => i.slug === s))
      .filter((i): i is RewardIcon => Boolean(i));
    const remaining = nonDefault.filter((i) => !preferred.some((p) => p.slug === i.slug));
    return [defaultIcon, ...preferred, ...remaining].slice(0, limit);
  }

  const topMatches = scored.slice(0, limit - 1).map((s) => s.icon);
  return [defaultIcon, ...topMatches];
}

export function filterRewardIconsCatalog(
  searchQuery: string,
  category: RewardIconCategory | 'all',
  icons: RewardIcon[]
): RewardIcon[] {
  const byCategory =
    category === 'all' ? icons : icons.filter((icon) => icon.category === category);

  const normQuery = normalizeAccentFree(searchQuery);
  if (!normQuery) {
    return [...byCategory].sort((a, b) => Number(b.is_default) - Number(a.is_default));
  }

  return byCategory
    .map((icon) => ({ icon, score: scoreRewardIconMatch(normQuery, icon) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.icon);
}
