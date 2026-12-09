// Orbit PWA — Background Web Push Reminders Edge Function (Deno / Supabase)
// Deploy with: supabase functions deploy send-habit-reminders
// Required Supabase Function Secrets:
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (e.g. mailto:you@example.com)
//   (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically by Supabase)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import webpush from 'npm:web-push@3.6.7';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:orbit-pwa@example.com';
const APP_URL = Deno.env.get('ORBIT_APP_URL') ?? 'https://samuelcasagrande.github.io/orbit-habit-tracker/';

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
}

type Lang = 'pt-BR' | 'en' | 'es';

function getLocalTimeParts(date: Date, timeZone: string) {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      weekday: 'short',
    });
    const parts = Object.fromEntries(formatter.formatToParts(date).map((p) => [p.type, p.value]));
    const weekdayMap: Record<string, number> = {
      Mon: 0,
      Tue: 1,
      Wed: 2,
      Thu: 3,
      Fri: 4,
      Sat: 5,
      Sun: 6,
    };
    const hour = Number(parts.hour ?? 0) % 24;
    const minute = Number(parts.minute ?? 0);
    return {
      dateKey: `${parts.year}-${parts.month}-${parts.day}`,
      weekdayIdx: weekdayMap[parts.weekday ?? 'Mon'] ?? 0,
      minutesSinceMidnight: hour * 60 + minute,
    };
  } catch {
    return {
      dateKey: date.toISOString().slice(0, 10),
      weekdayIdx: (date.getUTCDay() + 6) % 7,
      minutesSinceMidnight: date.getUTCHours() * 60 + date.getUTCMinutes(),
    };
  }
}

function buildCopy(lang: Lang, type: 'habit' | 'streak_risk' | 'test', detail: string) {
  if (type === 'test') {
    if (lang === 'en') return { title: 'Orbit', body: 'Push notifications are active on your device!' };
    if (lang === 'es') return { title: 'Orbit', body: '¡Las notificaciones push están activas en tu dispositivo!' };
    return { title: 'Orbit', body: 'As notificações push estão ativas no seu aparelho!' };
  }
  if (type === 'streak_risk') {
    if (lang === 'en') return { title: 'Orbit • Protect your streak!', body: `You still have ${detail} habit(s) left today. Let's finish strong!` };
    if (lang === 'es') return { title: 'Orbit • ¡Protege tu racha!', body: `Aún te faltan ${detail} hábito(s) hoy. ¡A cerrar el día!` };
    return { title: 'Orbit • Proteja sua ofensiva!', body: `Ainda faltam ${detail} hábito(s) hoje. Bora fechar o dia!` };
  }
  if (lang === 'en') return { title: `Orbit • ${detail}`, body: 'Time to earn your coins and keep your orbit spinning!' };
  if (lang === 'es') return { title: `Orbit • ${detail}`, body: '¡Hora de ganar tus monedas y mantener tu órbita!' };
  return { title: `Orbit • ${detail}`, body: 'Hora de garantir suas moedas e manter sua órbita girando!' };
}

Deno.serve(async (req) => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return new Response(
      JSON.stringify({ error: 'Missing Supabase or VAPID secrets in Edge Function environment.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const now = new Date();
  let sentCount = 0;
  let cleanedCount = 0;

  let body: { userId?: string; type?: 'test' | 'cron' } = {};
  if (req.method === 'POST') {
    try {
      body = await req.json();
    } catch {
      body = {};
    }
  }

  const subQuery = supabase.from('push_subscriptions').select('*');
  const { data: subscriptions, error: subErr } = body.userId
    ? await subQuery.eq('user_id', body.userId)
    : await subQuery;

  if (subErr || !subscriptions?.length) {
    return new Response(JSON.stringify({ sent: 0, cleaned: 0 }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const userIds = Array.from(new Set(subscriptions.map((s) => s.user_id)));
  const [{ data: profiles }, { data: habits }] = await Promise.all([
    supabase.from('profiles').select('id, language, timezone, notification_prefs').in('id', userIds),
    supabase
      .from('habits')
      .select('id, user_id, title, recurrence_days, reminder_time')
      .eq('type', 'recurring')
      .eq('is_archived', false)
      .in('user_id', userIds),
  ]);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const habitsByUser = new Map<string, typeof habits>();
  for (const h of habits ?? []) {
    const list = habitsByUser.get(h.user_id) ?? [];
    list.push(h);
    habitsByUser.set(h.user_id, list);
  }

  async function dispatchPush(
    sub: { id: string; endpoint: string; p256dh: string; auth: string },
    payload: { title: string; body: string; url: string; tag: string }
  ) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        JSON.stringify(payload)
      );
      sentCount += 1;
    } catch (err: unknown) {
      const statusCode = (err as { statusCode?: number })?.statusCode;
      if (statusCode === 404 || statusCode === 410) {
        await supabase.from('push_subscriptions').delete().eq('id', sub.id);
        cleanedCount += 1;
      }
    }
  }

  for (const sub of subscriptions) {
    const prof = profileMap.get(sub.user_id);
    const lang: Lang =
      prof?.language === 'en' || prof?.language === 'es' ? prof.language : 'pt-BR';
    const prefs = (prof?.notification_prefs ?? {}) as {
      habitReminders?: boolean;
      streakRiskAlert?: boolean;
    };

    if (body.type === 'test') {
      const msg = buildCopy(lang, 'test', '');
      await dispatchPush(sub, { ...msg, url: APP_URL, tag: 'orbit-test' });
      continue;
    }

    const tz = prof?.timezone || sub.timezone || 'America/Sao_Paulo';
    const local = getLocalTimeParts(now, tz);
    const userHabits = (habitsByUser.get(sub.user_id) ?? []).filter(
      (h) => !h.recurrence_days?.length || h.recurrence_days.includes(local.weekdayIdx)
    );

    if (!userHabits.length) continue;

    const { data: todayLogs } = await supabase
      .from('habit_logs')
      .select('habit_id, is_completed')
      .eq('user_id', sub.user_id)
      .eq('log_date', local.dateKey);

    const completedSet = new Set(
      (todayLogs ?? []).filter((l) => l.is_completed).map((l) => l.habit_id)
    );
    const pendingHabits = userHabits.filter((h) => !completedSet.has(h.id));
    if (!pendingHabits.length) continue;

    // 1. Specific Habit Reminders (within current 15-minute cron window)
    if (prefs.habitReminders !== false) {
      for (const habit of pendingHabits) {
        if (!habit.reminder_time) continue;
        const [hh, mm] = String(habit.reminder_time).split(':').map(Number);
        const reminderMinutes = hh * 60 + mm;
        const diff = local.minutesSinceMidnight - reminderMinutes;
        if (diff >= 0 && diff < 15) {
          const msg = buildCopy(lang, 'habit', habit.title);
          await dispatchPush(sub, {
            ...msg,
            url: APP_URL,
            tag: `orbit-habit-${habit.id}`,
          });
        }
      }
    }

    // 2. Streak Risk Alert (20:00 - 20:14 local time)
    if (
      prefs.streakRiskAlert !== false &&
      local.minutesSinceMidnight >= 20 * 60 &&
      local.minutesSinceMidnight < 20 * 60 + 15
    ) {
      const msg = buildCopy(lang, 'streak_risk', String(pendingHabits.length));
      await dispatchPush(sub, {
        ...msg,
        url: APP_URL,
        tag: `orbit-streak-risk-${local.dateKey}`,
      });
    }
  }

  return new Response(JSON.stringify({ sent: sentCount, cleaned: cleanedCount }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
