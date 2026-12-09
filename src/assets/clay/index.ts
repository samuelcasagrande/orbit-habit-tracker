import avatarSamuel from './avatar_samuel.jpg';
import avatarHalfbodyMale from './avatar_halfbody.jpg';
import avatarHalfbodyFemale from './avatar_halfbody_female.jpg';
import clayShield from './clay_shield.jpg';
import clayCoin from './clay_coin.svg';
import orbitEmblem from './orbit_emblem.jpg';
import clayCap from './clay_cap.jpg';
import clayGlasses from './clay_glasses.jpg';
import clayIcecream from './clay_icecream.svg';
import clayMilkshake from './clay_milkshake.jpg';
import clayPizza from './clay_pizza.jpg';
import clayGamepad from './clay_gamepad.jpg';
import clayTicket from './clay_ticket.svg';
import clayCoffee from './clay_coffee.jpg';
import clayBook from './clay_book.jpg';
import claySuitcase from './clay_suitcase.jpg';
import type { RewardIconKey } from '../../types/orbit';

export const CLAY_ASSETS = {
  avatarSamuel,
  avatarHalfbodyMale,
  avatarHalfbodyFemale,
  clayShield,
  clayCoin,
  orbitEmblem,
  clayCap,
  clayGlasses,
} as const;

export interface RewardClayIconItem {
  key: RewardIconKey;
  labelPt: string;
  labelEn: string;
  labelEs: string;
  src: string;
}

export const REWARD_CLAY_ICONS: RewardClayIconItem[] = [
  { key: 'icecream', labelPt: 'Sorvete', labelEn: 'Ice Cream', labelEs: 'Helado', src: clayIcecream },
  { key: 'milkshake', labelPt: 'Milkshake', labelEn: 'Milkshake', labelEs: 'Batido', src: clayMilkshake },
  { key: 'pizza', labelPt: 'Pizza', labelEn: 'Pizza', labelEs: 'Pizza', src: clayPizza },
  { key: 'gamepad', labelPt: 'Videogame', labelEn: 'Gaming', labelEs: 'Videojuegos', src: clayGamepad },
  { key: 'ticket', labelPt: 'Cinema', labelEn: 'Movies', labelEs: 'Cine', src: clayTicket },
  { key: 'coffee', labelPt: 'Café', labelEn: 'Coffee', labelEs: 'Café', src: clayCoffee },
  { key: 'book', labelPt: 'Livro', labelEn: 'Book', labelEs: 'Libro', src: clayBook },
  { key: 'suitcase', labelPt: 'Viagem', labelEn: 'Trip', labelEs: 'Viaje', src: claySuitcase },
];

const REWARD_ICON_MAP: Record<RewardIconKey, string> = {
  icecream: clayIcecream,
  milkshake: clayMilkshake,
  pizza: clayPizza,
  gamepad: clayGamepad,
  ticket: clayTicket,
  coffee: clayCoffee,
  book: clayBook,
  suitcase: claySuitcase,
};

export function getRewardIconSrc(key: RewardIconKey): string {
  return REWARD_ICON_MAP[key] ?? clayMilkshake;
}
