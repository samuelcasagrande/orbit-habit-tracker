# Orbit — Supabase Cloud, OAuth & Web Push Setup Guide

Orbit works out of the box in **Local Demo Mode** (persisted to `localStorage`) when `.env` has empty Supabase keys, and automatically switches to **Live Supabase Cloud Mode** as soon as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set.

## 1. Create Your Supabase Project & Run the SQL Migrations
1. Create a free project at https://supabase.com.
2. Open **SQL Editor → New Query**.
3. Run [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql) (core tables + strict RLS + profile auto-create trigger).
4. Run [`supabase/migrations/002_push_subscriptions.sql`](./supabase/migrations/002_push_subscriptions.sql) (adds `profiles.timezone` and `push_subscriptions` with strict RLS).

## 2. Configure Auth Redirect URLs (PKCE Flow)
In **Authentication → URL Configuration**:
- **Site URL:** `https://<your-github-username>.github.io/<your-repo-name>/`
- **Additional Redirect URLs:**
  - `http://localhost:5173/`
  - `https://<your-github-username>.github.io/<your-repo-name>/`

## 3. Enable Providers (Authentication → Providers)
- **Email:** Enabled by default (supports Sign Up, Sign In, Password Reset, and Change Password).
- **Google OAuth:** Add your Google Cloud OAuth Client ID & Secret, with Supabase's callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`).
- **Facebook OAuth (optional):** Add your Meta App ID & Secret with the same callback URL.

## 4. Connect Local Dev & GitHub Pages
### Local Development
Copy `.env.example` to `.env` (never commit `.env`) and fill in your values from **Project Settings → API**:
```env
VITE_BASE_PATH=/
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
VITE_VAPID_PUBLIC_KEY=
```
Restart `npm run dev` to activate live Supabase mode.

### GitHub Pages Deployment
In your GitHub repository → **Settings → Secrets and variables → Actions**:
- Add **Repository Secrets**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_VAPID_PUBLIC_KEY` *(optional — only needed for background server Web Push)*
- Push to `main` — [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) builds and publishes automatically.

## 5. Background Web Push Reminders (Phase 4 — Optional)
Even without VAPID keys, Orbit already supports **local device test notifications** via its custom Service Worker (`Settings → Notifications → Send test notification`). To enable true background reminders while the app is closed:
1. Generate a free VAPID key pair once locally:
   ```bash
   npx web-push generate-vapid-keys
   ```
2. Add the **Public Key** to `.env` and GitHub Secrets as `VITE_VAPID_PUBLIC_KEY`.
3. Set secrets and deploy the Edge Function in Supabase CLI:
   ```bash
   supabase secrets set VAPID_PUBLIC_KEY="..." VAPID_PRIVATE_KEY="..." VAPID_SUBJECT="mailto:you@example.com" ORBIT_APP_URL="https://samuelcasagrande.github.io/orbit-habit-tracker/"
   supabase functions deploy send-habit-reminders
   ```
4. In Supabase Dashboard → **Integrations → Cron** (or `pg_cron` + `pg_net`), schedule `send-habit-reminders` every 15 minutes (`*/15 * * * *`).
