import type { AttributeKey, Rarity } from '../types/orbit';

const KEYWORD_MAP: Record<AttributeKey, string[]> = {
  vitality: [
    // PT-BR
    'água', 'agua', 'beber', 'hidrata', 'academia', 'treino', 'treinar', 'correr', 'corrida',
    'caminhar', 'caminhada', 'dormir', 'sono', 'escovar', 'dentes', 'alongamento', 'alongar',
    'saúde', 'saude', 'fruta', 'vitamina', 'exercício', 'exercicio', 'meditar', 'meditação',
    'respiração', 'pedalar', 'natação', 'dieta', 'proteína', 'remédio', 'suplemento',
    // EN
    'water', 'drink', 'hydrat', 'gym', 'workout', 'run', 'jog', 'walk', 'sleep', 'brush',
    'teeth', 'stretch', 'yoga', 'health', 'fruit', 'vitamin', 'exercise', 'meditate', 'cardio',
    // ES
    'beber', 'gimnasio', 'entrenar', 'correr', 'caminar', 'dormir', 'cepillar', 'estirar',
    'salud', 'ejercicio', 'meditar',
  ],
  intellect: [
    // PT-BR
    'ler', 'leitura', 'livro', 'estudar', 'estudo', 'curso', 'código', 'codigo', 'programar',
    'inglês', 'ingles', 'espanhol', 'francês', 'idioma', 'matemática', 'aula', 'artigo',
    'podcast', 'aprender', 'revisão', 'anki', 'flashcard', 'faculdade', 'prova', 'html', 'css',
    'javascript', 'typescript', 'react', 'python', 'documentação',
    // EN
    'read', 'book', 'study', 'course', 'code', 'coding', 'english', 'language', 'math',
    'class', 'lesson', 'article', 'learn', 'flashcard', 'exam', 'research', 'duolingo',
    // ES
    'leer', 'libro', 'estudiar', 'curso', 'código', 'inglés', 'aprender', 'clase', 'idioma',
  ],
  order: [
    // PT-BR
    'organizar', 'limpar', 'limpeza', 'arrumar', 'mesa', 'quarto', 'cama', 'louça', 'roupa',
    'finanças', 'financas', 'orçamento', 'planejar', 'planejamento', 'agenda', 'inbox',
    'e-mail', 'email', 'rotina', 'revisar', 'pagar', 'contas', 'checklist', 'planilha',
    'gastos', 'economia', 'investir', 'poupar',
    // EN
    'organize', 'clean', 'tidy', 'desk', 'room', 'bed', 'dishes', 'laundry', 'finance',
    'budget', 'plan', 'schedule', 'calendar', 'routine', 'review', 'bills', 'budgeting',
    // ES
    'organizar', 'limpiar', 'ordenar', 'cama', 'finanzas', 'presupuesto', 'planificar',
    'rutina', 'cuentas',
  ],
  creation: [
    // PT-BR
    '3d', 'desenhar', 'desenho', 'escrever', 'escrita', 'diário', 'diario', 'música', 'musica',
    'design', 'figma', 'arte', 'vídeo', 'video', 'foto', 'fotografia', 'pintar', 'criar',
    'protótipo', 'blender', 'violão', 'guitarra', 'piano', 'ilustrar', 'ilustração', 'projeto',
    'roteiro', 'editar', 'edição', 'modelar', 'compor', 'blog', 'post',
    // EN
    'draw', 'sketch', 'write', 'writing', 'journal', 'music', 'art', 'photo', 'paint',
    'create', 'prototype', 'guitar', 'illustrate', 'project', 'script', 'edit', 'compose',
    // ES
    'dibujar', 'escribir', 'diario', 'música', 'arte', 'pintar', 'crear', 'ilustrar', 'proyecto',
  ],
};

export function classifyHabitAttribute(title: string): AttributeKey | null {
  const normalized = title.toLowerCase().trim();
  if (!normalized) return null;

  for (const [attr, keywords] of Object.entries(KEYWORD_MAP) as [AttributeKey, string[]][]) {
    if (keywords.some((kw) => normalized.includes(kw))) {
      return attr;
    }
  }
  return null;
}

export function getAutoRarity(costCoins: number): Rarity {
  if (costCoins < 150) return 'common';
  if (costCoins < 400) return 'rare';
  if (costCoins < 1000) return 'epic';
  return 'legendary';
}

export const ATTRIBUTE_STYLES: Record<
  AttributeKey,
  {
    badgeBg: string;
    badgeText: string;
    activePill: string;
    inactivePill: string;
    text: string;
    barBg: string;
  }
> = {
  vitality: {
    badgeBg: 'bg-vitalidade-container',
    badgeText: 'text-on-vitalidade-container',
    activePill: 'border-vitalidade bg-vitalidade-container text-on-vitalidade-container opacity-100',
    inactivePill: 'border-vitalidade/40 bg-vitalidade-container/50 text-on-vitalidade-container opacity-40 hover:opacity-75',
    text: 'text-vitalidade',
    barBg: 'bg-vitalidade',
  },
  intellect: {
    badgeBg: 'bg-intelecto-container',
    badgeText: 'text-on-intelecto-container',
    activePill: 'border-intelecto bg-intelecto-container text-on-intelecto-container opacity-100',
    inactivePill: 'border-intelecto/40 bg-intelecto-container/50 text-on-intelecto-container opacity-40 hover:opacity-75',
    text: 'text-intelecto',
    barBg: 'bg-intelecto',
  },
  order: {
    badgeBg: 'bg-ordem-container',
    badgeText: 'text-on-ordem-container',
    activePill: 'border-ordem bg-ordem-container text-on-ordem-container opacity-100',
    inactivePill: 'border-ordem/40 bg-ordem-container/50 text-on-ordem-container opacity-40 hover:opacity-75',
    text: 'text-ordem',
    barBg: 'bg-ordem',
  },
  creation: {
    badgeBg: 'bg-criacao-container',
    badgeText: 'text-on-criacao-container',
    activePill: 'border-criacao bg-criacao-container text-on-criacao-container opacity-100',
    inactivePill: 'border-criacao/40 bg-criacao-container/50 text-on-criacao-container opacity-40 hover:opacity-75',
    text: 'text-criacao',
    barBg: 'bg-criacao',
  },
};

export const RARITY_STYLES: Record<
  Rarity,
  { badge: string; border: string; bar: string }
> = {
  common: {
    badge: 'bg-surface-container-high text-on-surface-variant',
    border: 'border-outline-variant',
    bar: 'bg-on-surface-variant',
  },
  rare: {
    badge: 'bg-intelecto-container text-on-intelecto-container',
    border: 'border-intelecto/40',
    bar: 'bg-intelecto',
  },
  epic: {
    badge: 'bg-criacao-container text-on-criacao-container',
    border: 'border-criacao/40',
    bar: 'bg-criacao',
  },
  legendary: {
    badge: 'bg-lendario-container text-on-lendario-container',
    border: 'border-lendario/40',
    bar: 'bg-lendario',
  },
};
