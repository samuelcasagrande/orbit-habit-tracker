-- Orbit Habit Gamification PWA — Habit Icons Library & Public Storage Bucket
-- Run via Supabase MCP (apply_migration) or Supabase SQL Editor

-- ============================================================================
-- 1. HABIT ICONS TABLE
-- ============================================================================
create table if not exists public.habit_icons (
  slug text primary key,
  label text not null,
  image_url text not null,
  category text not null check (category in ('vitality', 'intellect', 'order', 'creation', 'general')),
  keywords text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_habit_icons_category on public.habit_icons(category);

alter table public.habit_icons enable row level security;

grant select on public.habit_icons to anon, authenticated;

drop policy if exists "Public read access to habit icons" on public.habit_icons;
create policy "Public read access to habit icons"
  on public.habit_icons for select
  to anon, authenticated
  using (true);

-- ============================================================================
-- 2. PUBLIC SUPABASE STORAGE BUCKET FOR 3D HABIT ICONS
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('habit-icons', 'habit-icons', true)
on conflict (id) do nothing;

drop policy if exists "Public read habit-icons bucket" on storage.objects;
create policy "Public read habit-icons bucket"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'habit-icons');

-- ============================================================================
-- 3. ADD icon_slug TO public.habits
-- ============================================================================
alter table public.habits
  add column if not exists icon_slug text not null default 'orbit_default';

-- ============================================================================
-- 4. SEED DEFAULT + STARTER HABIT ICONS (CSV-friendly comma-separated keywords)
-- ============================================================================
insert into public.habit_icons (slug, label, image_url, category, keywords, is_default)
values
  (
    'orbit_default',
    'Orbit Padrão',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/orbit_default.webp',
    'general',
    'padrao,default,generico,habito,orbit,rotina,meta,objetivo,habit,goal,routine',
    true
  ),
  (
    'water_glass',
    'Beber Água',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/water_glass.webp',
    'vitality',
    'agua,beber,hidratar,hidratacao,copo,copos,liquido,water,drink,hydrate,hydration,glass,tomar agua,beber agua',
    false
  ),
  (
    'toothbrush',
    'Escovar Dentes',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/toothbrush.webp',
    'vitality',
    'dentes,escovar,higiene,bucal,fio dental,enxaguante,brush,teeth,dental,floss,cepillar,dientes',
    false
  ),
  (
    'workout',
    'Treino & Academia',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/workout.webp',
    'vitality',
    'academia,treino,treinar,musculacao,exercicio,peso,halter,forca,alongamento,alongar,gym,workout,fitness,lift,exercise,stretch,gimnasio,entrenar',
    false
  ),
  (
    'running',
    'Corrida & Caminhada',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/running.webp',
    'vitality',
    'correr,corrida,caminhar,caminhada,cardio,passos,maratona,trote,run,running,jog,walk,walking,steps,correr,caminar',
    false
  ),
  (
    'sleep',
    'Sono & Descanso',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/sleep.webp',
    'vitality',
    'dormir,sono,descanso,cama,cedo,noite,acordar,sleep,bed,rest,nap,night,dormir,sueno,descansar',
    false
  ),
  (
    'meditation',
    'Meditação & Foco',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/meditation.webp',
    'vitality',
    'meditar,meditacao,respirar,respiracao,calma,yoga,mindfulness,paz,meditate,meditation,breathe,calm,respiracion',
    false
  ),
  (
    'reading',
    'Leitura & Livros',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/reading.webp',
    'intellect',
    'ler,leitura,livro,livros,paginas,capitulo,artigo,kindle,read,reading,book,books,pages,leer,libro,lectura',
    false
  ),
  (
    'coding',
    'Programação & Código',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/coding.webp',
    'intellect',
    'codigo,programar,programacao,html,css,javascript,typescript,react,python,dev,software,site,app,code,coding,programming,developer,codigo,programar',
    false
  ),
  (
    'study',
    'Estudos & Cursos',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/study.webp',
    'intellect',
    'estudar,estudo,curso,aula,modulo,faculdade,prova,anki,flashcard,revisao,aprender,study,course,lesson,class,learn,exam,estudiar,curso,clase',
    false
  ),
  (
    'language',
    'Idiomas',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/language.webp',
    'intellect',
    'ingles,espanhol,frances,idioma,idiomas,duolingo,vocabulario,falar,english,spanish,language,languages,vocabulary,ingles,espanol',
    false
  ),
  (
    'desk_clean',
    'Organizar & Limpar',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/desk_clean.webp',
    'order',
    'organizar,limpar,limpeza,arrumar,mesa,quarto,casa,louca,roupa,cama,faxina,organize,clean,tidy,desk,room,dishes,laundry,limpiar,ordenar',
    false
  ),
  (
    'finance',
    'Finanças & Economia',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/finance.webp',
    'order',
    'financas,dinheiro,gastos,orcamento,poupar,investir,planilha,contas,pagar,economia,finance,budget,money,save,invest,bills,finanzas,presupuesto,ahorrar',
    false
  ),
  (
    'calendar_plan',
    'Planejar & Agenda',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/calendar_plan.webp',
    'order',
    'planejar,planejamento,agenda,calendario,rotina,checklist,revisar,email,inbox,tarefas,plan,planning,schedule,calendar,tasks,planificar,tareas',
    false
  ),
  (
    'art_3d',
    '3D, Arte & Design',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/art_3d.webp',
    'creation',
    '3d,blender,design,figma,arte,desenhar,desenho,ilustrar,pintar,prototipo,modelar,criacao,art,draw,sketch,paint,illustration,model,dibujar,diseno',
    false
  ),
  (
    'music',
    'Música & Instrumento',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/music.webp',
    'creation',
    'musica,violao,guitarra,piano,teclado,cantar,tocar,compor,instrumento,music,guitar,piano,sing,compose,play,musica,tocar',
    false
  ),
  (
    'writing',
    'Escrita & Diário',
    'https://hjnavoyfimeppnulkgzr.supabase.co/storage/v1/object/public/habit-icons/writing.webp',
    'creation',
    'escrever,escrita,diario,texto,roteiro,blog,post,notas,journaling,write,writing,journal,diary,notes,script,escribir,diario',
    false
  )
on conflict (slug) do update set
  label = excluded.label,
  image_url = excluded.image_url,
  category = excluded.category,
  keywords = excluded.keywords,
  is_default = excluded.is_default;
