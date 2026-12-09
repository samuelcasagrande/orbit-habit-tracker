import { supabase } from '../lib/supabase';

export type HabitIconCategory = 'vitality' | 'intellect' | 'order' | 'creation' | 'general';

export interface HabitIcon {
  slug: string;
  label: string;
  image_url: string;
  category: HabitIconCategory;
  keywords: string;
  is_default: boolean;
}

export const DEFAULT_HABIT_ICON_SLUG = 'orbit_default';

const STORAGE_BASE =
  'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons';

export const FALLBACK_HABIT_ICONS: HabitIcon[] = [
  {
    slug: 'orbit_default',
    label: 'Orbit Padrão',
    image_url: `${STORAGE_BASE}/orbit_default.webp`,
    category: 'general',
    keywords: 'padrao,default,generico,habito,orbit,rotina,meta,objetivo,habit,goal,routine',
    is_default: true,
  },
  {
    slug: 'water_glass',
    label: 'Beber Água',
    image_url: `${STORAGE_BASE}/water_glass.webp`,
    category: 'vitality',
    keywords: 'agua,beber,hidratar,hidratacao,copo,copos,liquido,water,drink,hydrate,hydration,glass,tomar agua,beber agua',
    is_default: false,
  },
  {
    slug: 'toothbrush',
    label: 'Escovar Dentes',
    image_url: `${STORAGE_BASE}/toothbrush.webp`,
    category: 'vitality',
    keywords: 'dentes,escovar,higiene,bucal,fio dental,enxaguante,brush,teeth,dental,floss,cepillar,dientes',
    is_default: false,
  },
  {
    slug: 'workout',
    label: 'Treino & Academia',
    image_url: `${STORAGE_BASE}/workout.webp`,
    category: 'vitality',
    keywords: 'academia,treino,treinar,musculacao,exercicio,peso,halter,forca,alongamento,alongar,gym,workout,fitness,lift,exercise,stretch,gimnasio,entrenar',
    is_default: false,
  },
  {
    slug: 'running',
    label: 'Corrida & Caminhada',
    image_url: `${STORAGE_BASE}/running.webp`,
    category: 'vitality',
    keywords: 'correr,corrida,caminhar,caminhada,cardio,passos,maratona,trote,run,running,jog,walk,walking,steps,caminar',
    is_default: false,
  },
  {
    slug: 'sleep',
    label: 'Sono & Descanso',
    image_url: `${STORAGE_BASE}/sleep.webp`,
    category: 'vitality',
    keywords: 'dormir,sono,descanso,cama,cedo,noite,acordar,sleep,bed,rest,nap,night,sueno,descansar',
    is_default: false,
  },
  {
    slug: 'meditation',
    label: 'Meditação & Foco',
    image_url: `${STORAGE_BASE}/meditation.webp`,
    category: 'vitality',
    keywords: 'meditar,meditacao,respirar,respiracao,calma,yoga,mindfulness,paz,meditate,meditation,breathe,calm,respiracion',
    is_default: false,
  },
  {
    slug: 'reading',
    label: 'Leitura & Livros',
    image_url: `${STORAGE_BASE}/reading.webp`,
    category: 'intellect',
    keywords: 'ler,leitura,livro,livros,paginas,capitulo,artigo,kindle,read,reading,book,books,pages,leer,libro,lectura',
    is_default: false,
  },
  {
    slug: 'coding',
    label: 'Programação & Código',
    image_url: `${STORAGE_BASE}/coding.webp`,
    category: 'intellect',
    keywords: 'codigo,programar,programacao,html,css,javascript,typescript,react,python,dev,software,site,app,code,coding,programming,developer',
    is_default: false,
  },
  {
    slug: 'study',
    label: 'Estudos & Cursos',
    image_url: `${STORAGE_BASE}/study.webp`,
    category: 'intellect',
    keywords: 'estudar,estudo,curso,aula,modulo,faculdade,prova,anki,flashcard,revisao,aprender,study,course,lesson,class,learn,exam,estudiar,clase',
    is_default: false,
  },
  {
    slug: 'language',
    label: 'Idiomas',
    image_url: `${STORAGE_BASE}/language.webp`,
    category: 'intellect',
    keywords: 'ingles,espanhol,frances,idioma,idiomas,duolingo,vocabulario,falar,english,spanish,language,languages,vocabulary,espanol',
    is_default: false,
  },
  {
    slug: 'desk_clean',
    label: 'Organizar & Limpar',
    image_url: `${STORAGE_BASE}/desk_clean.webp`,
    category: 'order',
    keywords: 'organizar,limpar,limpeza,arrumar,mesa,quarto,casa,louca,roupa,cama,faxina,organize,clean,tidy,desk,room,dishes,laundry,limpiar,ordenar',
    is_default: false,
  },
  {
    slug: 'finance',
    label: 'Finanças & Economia',
    image_url: `${STORAGE_BASE}/finance.webp`,
    category: 'order',
    keywords: 'financas,dinheiro,gastos,orcamento,poupar,investir,planilha,contas,pagar,economia,finance,budget,money,save,invest,bills,finanzas,presupuesto,ahorrar',
    is_default: false,
  },
  {
    slug: 'calendar_plan',
    label: 'Planejar & Agenda',
    image_url: `${STORAGE_BASE}/calendar_plan.webp`,
    category: 'order',
    keywords: 'planejar,planejamento,agenda,calendario,rotina,checklist,revisar,email,inbox,tarefas,plan,planning,schedule,calendar,tasks,planificar,tareas',
    is_default: false,
  },
  {
    slug: 'art_3d',
    label: '3D, Arte & Design',
    image_url: `${STORAGE_BASE}/art_3d.webp`,
    category: 'creation',
    keywords: '3d,blender,design,figma,arte,desenhar,desenho,ilustrar,pintar,prototipo,modelar,criacao,art,draw,sketch,paint,illustration,model,dibujar,diseno',
    is_default: false,
  },
  {
    slug: 'music',
    label: 'Música & Instrumento',
    image_url: `${STORAGE_BASE}/music.webp`,
    category: 'creation',
    keywords: 'musica,violao,guitarra,piano,teclado,cantar,tocar,compor,instrumento,music,guitar,piano,sing,compose,play',
    is_default: false,
  },
  {
    slug: 'writing',
    label: 'Escrita & Diário',
    image_url: `${STORAGE_BASE}/writing.webp`,
    category: 'creation',
    keywords: 'escrever,escrita,diario,texto,roteiro,blog,post,notas,journaling,write,writing,journal,diary,notes,script,escribir',
    is_default: false,
  },
];

let cachedIcons: HabitIcon[] | null = null;

/**
 * Accent-insensitive normalization: `água` -> `agua`, `exercício` -> `exercicio`, `música` -> `musica`.
 */
export function normalizeAccentFree(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export async function fetchHabitIcons(): Promise<HabitIcon[]> {
  if (cachedIcons) return cachedIcons;
  if (!supabase) return FALLBACK_HABIT_ICONS;

  try {
    const { data, error } = await supabase
      .from('habit_icons')
      .select('slug, label, image_url, category, keywords, is_default')
      .order('is_default', { ascending: false })
      .order('label', { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_HABIT_ICONS;
    }

    cachedIcons = data as HabitIcon[];
    return cachedIcons;
  } catch {
    return FALLBACK_HABIT_ICONS;
  }
}

export function findDefaultHabitIcon(icons: HabitIcon[]): HabitIcon {
  return (
    icons.find((i) => i.is_default) ??
    icons.find((i) => i.slug === DEFAULT_HABIT_ICON_SLUG) ??
    FALLBACK_HABIT_ICONS[0]
  );
}

/**
 * Scores every icon against the user's habit title / search text by splitting comma-separated
 * keywords and applying accent-insensitive matching.
 */
export function scoreHabitIconMatch(query: string, icon: HabitIcon): number {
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

/**
 * Returns the top `limit` (4-5) matching habit icons for the horizontal suggestion strip
 * under the habit title input. Always ensures the default icon is present as the first/anchor
 * option when no specific keywords match yet.
 */
export function getSuggestedHabitIcons(
  habitTitle: string,
  icons: HabitIcon[],
  limit = 5
): HabitIcon[] {
  const defaultIcon = findDefaultHabitIcon(icons);
  const nonDefault = icons.filter((i) => i.slug !== defaultIcon.slug);

  const scored = nonDefault
    .map((icon) => ({ icon, score: scoreHabitIconMatch(habitTitle, icon) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.icon.label.localeCompare(b.icon.label));

  if (scored.length === 0) {
    return [defaultIcon, ...nonDefault.slice(0, Math.max(0, limit - 1))];
  }

  const topMatches = scored.slice(0, limit - 1).map((s) => s.icon);
  return [defaultIcon, ...topMatches];
}

export function filterHabitIconsCatalog(
  searchQuery: string,
  category: HabitIconCategory | 'all',
  icons: HabitIcon[]
): HabitIcon[] {
  const byCategory =
    category === 'all' ? icons : icons.filter((icon) => icon.category === category);

  const normQuery = normalizeAccentFree(searchQuery);
  if (!normQuery) {
    return [...byCategory].sort((a, b) => Number(b.is_default) - Number(a.is_default));
  }

  return byCategory
    .map((icon) => ({ icon, score: scoreHabitIconMatch(normQuery, icon) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.icon);
}
