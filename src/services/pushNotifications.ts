import { supabase } from '../lib/supabase';

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() ?? '';

export type PushPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator
  );
}

export function isWebPushServerConfigured(): boolean {
  return Boolean(VAPID_PUBLIC_KEY);
}

export function getNotificationPermission(): PushPermissionState {
  if (!isPushSupported()) return 'unsupported';
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported() || !('PushManager' in window)) return null;
  try {
    const registration = await navigator.serviceWorker.ready;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export interface SubscribePushResult {
  status: 'subscribed' | 'local_granted' | 'denied' | 'unsupported' | 'error';
  message?: string;
}

export async function subscribeToWebPush(userId: string | null): Promise<SubscribePushResult> {
  if (!isPushSupported()) {
    return { status: 'unsupported' };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return { status: 'denied' };
    }

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';

    // Always store user's browser timezone on profile when signed in
    if (supabase && userId) {
      await supabase.from('profiles').update({ timezone }).eq('id', userId);
    }

    // If no VAPID key configured yet, permission is still granted for local SW notifications
    if (!VAPID_PUBLIC_KEY || !('PushManager' in window)) {
      return { status: 'local_granted' };
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    }

    if (supabase && userId) {
      const p256dh = arrayBufferToBase64(subscription.getKey('p256dh'));
      const auth = arrayBufferToBase64(subscription.getKey('auth'));
      const { error } = await supabase.from('push_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: subscription.endpoint,
          p256dh,
          auth,
          timezone,
          user_agent: navigator.userAgent.slice(0, 240),
        },
        { onConflict: 'endpoint' }
      );
      if (error) {
        return { status: 'error', message: error.message };
      }
    }

    return { status: 'subscribed' };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Push subscription failed',
    };
  }
}

export async function unsubscribeFromWebPush(userId: string | null): Promise<void> {
  const existing = await getActivePushSubscription();
  if (!existing) return;

  const endpoint = existing.endpoint;
  await existing.unsubscribe();

  if (supabase && userId) {
    await supabase
      .from('push_subscriptions')
      .delete()
      .eq('user_id', userId)
      .eq('endpoint', endpoint);
  }
}

export async function sendLocalTestNotification(title: string, body: string): Promise<boolean> {
  if (!isPushSupported()) return false;
  if (Notification.permission !== 'granted') {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return false;
  }

  const iconUrl = new URL(
    `${import.meta.env.BASE_URL || '/'}pwa-192x192.png`,
    window.location.origin
  ).href;

  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(title, {
      body,
      icon: iconUrl,
      badge: iconUrl,
      tag: 'orbit-test',
      data: { url: window.location.href },
    });
    return true;
  } catch {
    // Fallback if SW isn't active yet
    new Notification(title, { body, icon: iconUrl });
    return true;
  }
}
