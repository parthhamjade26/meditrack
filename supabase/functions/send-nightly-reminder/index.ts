import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const cronSecret = Deno.env.get('CRON_SECRET');
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');
const vapidSubject = Deno.env.get('VAPID_SUBJECT');

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function localClock(timezone: string, now: Date) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed.' }, 405);
  if (!cronSecret || request.headers.get('x-cron-secret') !== cronSecret) {
    return jsonResponse({ error: 'Unauthorized.' }, 401);
  }
  if (!vapidPublicKey || !vapidPrivateKey || !vapidSubject) {
    return jsonResponse({ error: 'Push notification secrets are not configured.' }, 500);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Supabase service credentials are not available.' }, 500);
  }

  try {
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: subscriptions, error: subscriptionsError } = await supabase
      .from('push_subscriptions')
      .select('id,user_id,endpoint,p256dh,auth,timezone');
    if (subscriptionsError) throw subscriptionsError;

    const userIds = [...new Set((subscriptions ?? []).map((subscription) => subscription.user_id))];
    if (userIds.length === 0) return jsonResponse({ sent: 0 });

    const { data: records, error: recordsError } = await supabase
      .from('health_records')
      .select('user_id,data')
      .in('user_id', userIds);
    if (recordsError) throw recordsError;

    const usersWithMedication = new Set(
      (records ?? [])
        .filter((record) => Array.isArray(record.data?.medications) && record.data.medications.length > 0)
        .map((record) => record.user_id),
    );

    let sent = 0;
    const now = new Date();
    for (const subscription of subscriptions ?? []) {
      if (!usersWithMedication.has(subscription.user_id)) continue;

      const clock = localClock(subscription.timezone, now);
      if (clock.hour !== 23 || clock.minute > 5) continue;

      const { error: claimError } = await supabase
        .from('push_reminder_deliveries')
        .insert({ subscription_id: subscription.id, local_date: clock.date });
      if (claimError?.code === '23505') continue;
      if (claimError) throw claimError;

      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify({
            title: 'MediTrack',
            body: 'Did you take your pills?',
            tag: 'nightly-medication-reminder',
            url: '/',
          }),
          { TTL: 3600 },
        );
        sent += 1;
      } catch (failure) {
        const statusCode = typeof failure === 'object' && failure !== null && 'statusCode' in failure
          ? Number(failure.statusCode)
          : undefined;
        if (statusCode === 404 || statusCode === 410) {
          const { error: deleteError } = await supabase
            .from('push_subscriptions')
            .delete()
            .eq('id', subscription.id);
          if (deleteError) throw deleteError;
        } else {
          const { error: releaseError } = await supabase
            .from('push_reminder_deliveries')
            .delete()
            .eq('subscription_id', subscription.id)
            .eq('local_date', clock.date);
          if (releaseError) throw releaseError;
          throw failure;
        }
      }
    }

    return jsonResponse({ sent });
  } catch (failure) {
    return jsonResponse({
      error: failure instanceof Error ? failure.message : 'Could not send push reminders.',
    }, 500);
  }
});
