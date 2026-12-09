# Orbit — Supabase Cloud & OAuth Setup Guide

Orbit works out of the box in **Local Demo Mode** (persisted to `localStorage`) when `.env` has empty Supabase keys, and automatically switches to **Live Supabase Cloud Mode** as soon as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set.

## 1. Create Your Supabase Project & Run the SQL Migration
1. Create a free project at https://supabase.com.
2. Open **SQL Editor → New Query**.
3. Copy and run the entire contents of [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
   - Creates `profiles`, `habits`, `habit_steps`, `habit_logs`, `rewards`, `vouchers`, and `coin_ledger`.
   - Enables strict Row Level Security (`auth.uid() = user_id` / `auth.uid() = id`) on every table.
   - Installs the `on_auth_user_created` trigger so every new OAuth or Email user automatically gets a `profiles` row.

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
```
Restart `npm run dev` to activate live Supabase mode.

### GitHub Pages Deployment
In your GitHub repository → **Settings → Secrets and variables → Actions**:
- Add **Repository Secrets**:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
- Push to `main` — [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) builds and publishes automatically.
