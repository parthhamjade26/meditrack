import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

function decodeVapidPublicKey(value: string): Uint8Array {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(window.atob(base64), (character) => character.charCodeAt(0));
}

export function usePushReminders(userId: string) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadSubscription = async () => {
      if (!supabase || !('serviceWorker' in navigator) || !('PushManager' in window)) return;

      try {
        const registration = await navigator.serviceWorker.getRegistration('/');
        const subscription = await registration?.pushManager.getSubscription();
        if (!subscription) return;

        const { data, error: lookupError } = await supabase
          .from('push_subscriptions')
          .select('id')
          .eq('user_id', userId)
          .eq('endpoint', subscription.endpoint)
          .maybeSingle();
        if (lookupError) throw lookupError;
        if (active) setEnabled(Boolean(data));
      } catch (failure) {
        if (active) setError(failure instanceof Error ? failure.message : 'Could not check push reminder status.');
      }
    };

    void loadSubscription();
    return () => {
      active = false;
    };
  }, [userId]);

  const enable = useCallback(async () => {
    setBusy(true);
    setError('');

    try {
      if (!supabase) throw new Error('Supabase is not configured.');
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        throw new Error('Push notifications are not supported by this browser.');
      }

      const permission = Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission;
      if (permission !== 'granted') throw new Error('Allow notifications in your browser to enable reminders.');
      if (!vapidPublicKey) {
        throw new Error('Browser notifications are allowed. Add VITE_VAPID_PUBLIC_KEY to .env.local to enable reminders while the app is closed.');
      }

      const registration = await navigator.serviceWorker.register('/sw.js');
      const subscription = await registration.pushManager.getSubscription()
        ?? await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidPublicKey(vapidPublicKey),
        });
      const keys = subscription.toJSON().keys;
      if (!keys?.p256dh || !keys.auth) throw new Error('The browser did not provide the push subscription keys.');

      const { error: saveError } = await supabase.from('push_subscriptions').upsert({
        user_id: userId,
        endpoint: subscription.endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      }, { onConflict: 'user_id,endpoint' });
      if (saveError) throw saveError;

      setEnabled(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not enable push reminders.');
    } finally {
      setBusy(false);
    }
  }, [userId]);

  return { enabled, busy, error, enable };
}
