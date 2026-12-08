# Supabase setup

1. Create a Supabase project and open **Project Settings → API**.
2. Copy the project URL and the publishable key (or legacy anon key) into a new `.env.local` file in this project, using `.env.example` as a template. Never use a `service_role` or secret key in this browser app.
3. In the Supabase SQL Editor, run [`supabase/migrations/20261206000000_create_health_records.sql`](./supabase/migrations/20261206000000_create_health_records.sql).
4. Enable email authentication in **Authentication → Providers → Email**. Configure email confirmation as desired.
5. Restart the Vite server with `npm run dev`.

The app stores one JSON record per authenticated user. Row-level security policies restrict reads and writes to the signed-in user's own row. Existing `meditrack_data_v1` browser data is copied to that user's cloud record the first time they sign in, then removed from local storage.

The client uses only the public publishable/anon key; access control is enforced by Supabase authentication and row-level security. Review your privacy, security, and regulatory requirements before storing real medical information.

## Nightly push reminders

Medication schedules use a Day/Night period and frequency; they no longer store an exact clock time. The app asks “Did you take your pills?” at 11 PM local time, independent of dose logs. A foreground browser notification works while the app is open. Reliable delivery while it is closed requires the push service below.

1. Run [`supabase/migrations/20261207000000_create_push_reminders.sql`](./supabase/migrations/20261207000000_create_push_reminders.sql) in the Supabase SQL Editor.
2. Generate a VAPID key pair in the project folder with `npx --yes web-push generate-vapid-keys`. Put the **public** key in `.env.local` as `VITE_VAPID_PUBLIC_KEY=...`, then restart Vite. Never put the private key in a `VITE_` variable or commit it. The project reference is the subdomain in your Supabase URL (`https://<PROJECT_REF>.supabase.co`).
3. Install and sign in to the Supabase CLI, then deploy the Edge Function:

   ```powershell
   npx supabase login
   npx supabase functions deploy send-nightly-reminder --project-ref <PROJECT_REF> --no-verify-jwt
   ```

4. Generate a strong cron secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Set Edge Function secrets for `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (for example `mailto:you@example.com`), and `CRON_SECRET`:

   ```powershell
   npx supabase secrets set --project-ref <PROJECT_REF> VAPID_PUBLIC_KEY=<PUBLIC_KEY> VAPID_PRIVATE_KEY=<PRIVATE_KEY> VAPID_SUBJECT=mailto:you@example.com CRON_SECRET=<GENERATED_SECRET>
   ```

   In Supabase **Database → Vault**, create a secret named `medication_reminder_cron_secret` whose value is the same generated `CRON_SECRET`.
5. In [`supabase/schedule_medication_reminders.sql`](./supabase/schedule_medication_reminders.sql), replace `<PROJECT_REF>` with the project reference, then run it in the SQL Editor. It invokes the Edge Function every minute; the function only sends at 11 PM in each device's saved time zone and sends at most once per local date.
6. Sign in to MediTrack, open **Settings**, and select **Enable push reminders**. Allow browser notifications. Push needs HTTPS (localhost is supported during development) and a browser that supports Web Push.

The push message contains no medication names or health data. If the app is closed, the scheduled Supabase function is what delivers it; a saved browser subscription alone is not enough.
