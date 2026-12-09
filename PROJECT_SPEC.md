# Orbit — Habit Gamification PWA (`PROJECT_SPEC.md`)

## 1. Product Vision
**Orbit** is a mobile-first Progressive Web App (PWA) — adaptable to desktop web — that gamifies daily habits, long-term projects, and personal rewards. Built initially for personal use on Android (installable directly from the browser without the Play Store) and architected to scale cleanly to friends or future monetization.

* **Tone of Voice:** Warm, playful, encouraging partner (e.g., *"Bora fechar o dia!"* / *"Only 160 coins left for your Milkshake!"*).
* **Supported Languages (Live Switcher):** Brazilian Portuguese (`pt-BR`, default), English (`en`), and Spanish (`es`). Currency label adapts automatically: **Moedas** / **Coins** / **Monedas**.
* **Scope Guardrails (Explicitly Deferred to v2):**
  * No Morning/Afternoon/Night habit grouping.
  * No surprise prize wheel/loot box.
  * No cosmetic avatar unlocks tied to XP levels.
  * No live AI image generation API for reward icons (use a curated pre-made 3D Clay icon library in v1 to keep hosting/API costs at $0; reserve AI icon generation for a future paid tier).

---

## 2. Tech Stack & Hosting Architecture
* **Frontend:** React 18+ (TypeScript), Vite, Tailwind CSS, Framer Motion (for BK-style carousel & slide-to-confirm gestures).
* **PWA:** `vite-plugin-pwa` (Web App Manifest, Workbox service worker for installability & asset caching).
* **Internationalization:** `i18next` + `react-i18next` with persisted language preference.
* **Backend & Auth:** Supabase (`@supabase/supabase-js` with **PKCE auth flow**).
  * Auth providers: Google OAuth, Facebook OAuth, Email/Password (Apple optional).
  * Database: Supabase Postgres with strict Row Level Security (RLS) on every table.
  * Background Push Notifications (Phase 4): Web Push API + Supabase Edge Function + cron trigger.
* **Hosting & CI/CD:** **GitHub Pages** deployed automatically via GitHub Actions on push to `main`.
  * `vite.config.ts` MUST support a configurable `base` path (e.g. `base: '/orbit/'` or via `VITE_BASE_PATH`) matching the GitHub repository name.
  * `vite-plugin-pwa` `start_url` and `scope` MUST align with the Vite `base` path.
  * Use `HashRouter` (or include a Vite-built `404.html` SPA redirect) so deep links never 404 on GitHub Pages while preserving Supabase PKCE `?code=` callbacks cleanly.
  * Inject `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` via GitHub Repository Secrets during the GitHub Actions build step (never commit `.env` secrets).

---

## 3. Visual Design System (Sync with Google Stitch Designs)
Follow the imported Google Stitch screens and `DESIGN.md` faithfully:
* **Theme:** Gemini-inspired Dark Mode.
  * Canvas background: `#131314` (with subtle top blue radial glow)
  * Elevated card surface: `#1E1F20`
  * Secondary/recessed surface: `#282A2C`
  * Subtle borders/dividers: `#333537`
* **Typography:** `Google Sans` / `Google Sans Flex` (via Google Fonts) with tabular numerals (`tabular-nums`) for all coin balances, counters, and XP values.
* **Visual Style:** Stylized **3D Clay** assets for the user avatar, golden perspective coin icon, streak shield, and curated reward icons.
* **Semantic RPG Color Tokens:**
  * Primary / Gemini Blue & **Intelecto** attribute: `#60A5FA` / `#4285F4`
  * Completed state & **Vitalidade** attribute: Emerald `#34D399`
  * Streak Shield & **Ordem** attribute: Cyan `#38BDF8`
  * Epic Quests & **Criação** attribute: Purple `#A78BFA`
  * Coins & Perfect Day Bonus: Gold/Amber `#FBBF24`
  * Legendary Rarity & Pinned Goal Highlight: Legendary Orange `#FB923C`
  * Penalty / Destructive actions: Soft Coral Red `#F87171`

---

## 4. Core Gamification Engine & Rules

### A. Currency & Penalties
* Completing a habit grants user-configured **Coins** (`reward_coins`) and permanent **XP**.
* Difficulty presets (`Easy`, `Medium`, `Hard`, `Epic`) auto-suggest default coin/XP values, adjustable with `-` / `+` steppers.
* **Custom Penalty:** Each recurring habit has its own `penalty_coins` value (e.g., `+2` for drinking water, `-1` if missed; can also be `0`).
* **Daily Rollover & Streak Shield Rule:**
  * Evaluated once per calendar day (in the user's local timezone) on first app load or rollover check for the previous day.
  * If all scheduled recurring habits for the previous day were completed: increment `current_streak`, award **Perfect Day Bonus** (`+20%` base of the day's earned habit coins, scaled by user level).
  * If one or more scheduled recurring habits were missed:
    * **If `streak_shields > 0`:** Consume **1 Streak Shield**, preserve `current_streak`, and waive all coin penalties for that day. Log a `"shield_used"` event.
    * **If `streak_shields == 0`:** Reset `current_streak` to `0`, deduct the sum of `penalty_coins` for missed habits (floor balance at `0` — never negative), and log `"penalty"` entries in the coin ledger.

### B. Permanent XP, Levels & Utility Perks
* XP never decreases. Level curve: `xp_required(level) = 250 * level` (configurable).
* **Level-Up Rewards (Utility Only in v1):**
  * **Every 5 levels (Lv. 5, 10, 15, ...):** Automatically grant **+1 Free Streak Shield**.
  * **Perfect Day Bonus Scaling:** Starts at `+20%` at Level 1 and increases by `+1%` every 2 levels (e.g., `+22%` at Level 5–6, `+25%` at Level 11+, capped at `+35%`).

### C. RPG Attributes & Auto-Categorization
* 4 Attributes: `vitality` (Vitalidade), `intellect` (Intelecto), `order` (Ordem), `creation` (Criação).
* When creating a habit, a lightweight keyword classifier automatically pre-selects the most likely attribute pill at **100% opacity**, while the other 3 pills display at **40% opacity** for one-tap override.
* Completing habits increments that attribute's XP bar on the Profile screen.

### D. Habit Completion Modes & Epic Quests
* **Recurring Habits** (selected via 3 side-by-side Segmented Cards — **never a dropdown**):
  1. `check`: Single tap done/undone.
  2. `counter`: Target count + unit (e.g., `8 copos`), quick `+1` button and progress bar.
  3. `timer`: Target duration in minutes, built-in start/pause/complete timer.
* **Epic Quests** (one-off long-term goals with purple accent):
  * 3 creation templates:
    1. `modules`: User enters count (e.g., `12`) -> auto-generates 12 numbered checklist milestones.
    2. `milestones`: Free-form custom checklist steps.
    3. `hours`: Target accumulated hours; logging sessions pays proportional coins.
  * Completing each step awards partial coins; reaching 100% triggers a large `completion_bonus_coins` payout.

### E. Rewards Store, Vouchers & Cooldowns
* Store starts empty (or with optional dismissible starter examples) so users craft their own reward economy.
* **Rarity Auto-Badge:** Assigned by coin price thresholds (Common, Rare, Epic, Legendary in `#FB923C`) with manual override.
* **Pinned Goal:** User can pin 1 reward to display a progress banner at the top of the Store (and motivational teaser on Home) showing both **% completed** and **exact coins remaining**.
* **Progressive Disclosure Form:** Keep `"Rules & limits (optional)"` collapsed by default (contains Recurring vs. One-time, weekly cooldown count e.g. `max 2x/week`, and voucher expiration defaulting to `15 days`).
* **Voucher Lifecycle:**
  * Buying a reward deducts coins, validates cooldown rules, and creates a Voucher in **Meus Vales > Disponíveis** with an `expires_at` date (`now + 15 days`).
  * Redeeming requires a **horizontal slide-to-confirm gesture** (Google Pay style).
  * Once confirmed, moves to **Meus Vales > Histórico** showing last redeemed date and cumulative redemption counter (`Resgatado Nx`).

---

## 5. Screens to Implement (8 Core Views)
1. **Login / Auth:** Quick language pill (`PT / EN / ES`), Google / Facebook / Email login, Sign Up & Password Reset.
2. **Onboarding & Avatar Setup:** Name, age, and interactive 3D Clay avatar customizer (skin tone, hair style/color, beard, hat/glasses accessories).
3. **Home Dashboard:** Avatar + Level badge, Streak Shield & 3D Coin balance chips, Daily Progress & Perfect Day bonus card (with Pinned Goal teaser), unified "Today's Habits" list, "Epic Quests" section, `+` FAB, 4-tab bottom nav (`Hoje`, `Loja`, `Vales`, `Perfil`).
4. **New Habit / Epic Quest:** Segmented toggle (`Hábito Recorrente` / `Missão Épica`), auto-highlighted 4-attribute pills (100% vs 40% opacity), 3 segmented completion cards with conditional controls, weekday pills + reminder time, difficulty presets + reward/penalty `- / +` steppers.
5. **Rewards Store + New Reward Sheet:** Top Pinned Goal banner (Legendary Orange), **horizontal swipeable BK-Club-style card carousel** (center card scaled in focus, neighbors peeking), details/cooldown/progress under icon, `+ Criar Recompensa` sheet with pre-made 3D Clay icon picker & collapsed rules accordion.
6. **My Vouchers & History:** Segmented switcher (`Disponíveis` / `Histórico`), 15-day expiry badges, Google Pay–style slide-to-confirm control, chronological history with `Resgatado Nx` pills.
7. **Profile & Stats:** Avatar + edit trigger, Level & permanent XP bar, next utility perks card, 2x2 RPG Attributes grid, GitHub-style Consistency Heatmap, Coin Ledger feed, Settings gear icon.
8. **Settings:** Live Language Switcher (`Português (Brasil)`, `English`, `Español`), linked Auth providers, push notification toggles, JSON data export, sign out.

---

## 6. Supabase Database Schema (Postgres + RLS)
Enable `auth.uid() = user_id` RLS policies on all user tables:

* **`profiles`**: `id (uuid PK -> auth.users)`, `display_name`, `age`, `avatar_config (jsonb)`, `language ('pt-BR'|'en'|'es')`, `coins (int default 0)`, `xp (int default 0)`, `level (int default 1)`, `streak_shields (int default 1)`, `current_streak (int default 0)`, `best_streak (int default 0)`, `perfect_days_count (int default 0)`, `last_rollover_date (date)`, `notification_prefs (jsonb)`, `created_at`.
* **`habits`**: `id`, `user_id`, `title`, `type ('recurring'|'epic')`, `attribute ('vitality'|'intellect'|'order'|'creation')`, `completion_mode ('check'|'counter'|'timer'|'modules'|'milestones'|'hours')`, `target_value (numeric)`, `unit (text)`, `recurrence_days (int[])`, `reminder_time (time)`, `difficulty`, `reward_coins (int)`, `penalty_coins (int default 0)`, `completion_bonus_coins (int default 0)`, `is_archived (bool)`, `created_at`.
* **`habit_steps`** *(for Epic Quests)*: `id`, `habit_id`, `user_id`, `title`, `step_order (int)`, `is_completed (bool)`, `completed_at`.
* **`habit_logs`**: `id`, `habit_id`, `user_id`, `log_date (date)`, `progress_value (numeric)`, `is_completed (bool)`, `completed_at`.
* **`rewards`**: `id`, `user_id`, `title`, `icon_key (text)`, `cost_coins (int)`, `rarity ('common'|'rare'|'epic'|'legendary')`, `is_pinned (bool default false)`, `is_recurring (bool default true)`, `weekly_limit (int nullable)`, `voucher_expiry_days (int default 15)`, `is_active (bool default true)`, `created_at`.
* **`vouchers`**: `id`, `reward_id`, `user_id`, `status ('available'|'used'|'expired')`, `purchased_at`, `expires_at`, `used_at`.
* **`coin_ledger`**: `id`, `user_id`, `amount (int)`, `event_type ('habit'|'epic_step'|'epic_bonus'|'perfect_day'|'penalty'|'shield_used'|'reward_purchase')`, `reference_id (uuid nullable)`, `label (text)`, `created_at`.

---

## 7. GitHub Pages CI/CD Workflow
Create `.github/workflows/deploy.yml`:
* Triggers on push to `main` (and `workflow_dispatch`).
* Runs `npm ci` and `npm run build` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_BASE_PATH` injected from repo secrets/vars.
* Uses `actions/configure-pages`, `actions/upload-pages-artifact` (pointing to `./dist`), and `actions/deploy-pages` with proper `pages: write` and `id-token: write` permissions.

---

## 8. Phased Implementation Plan
* **Phase 1 — App Shell, Design Sync & GitHub Pages Setup:** Scaffold React + Vite + Tailwind + `vite-plugin-pwa`, configure GitHub Pages `base` path + `.github/workflows/deploy.yml`, import Stitch visual tokens/layouts, and wire navigation across all 8 screens with realistic mock state and curated 3D Clay icons.
* **Phase 2 — Gamification Engine & Gestures:** Build the Habit Check/Counter/Timer engine, Epic Quest module/milestone/hours logic, auto-attribute keyword pre-selector (100%/40% opacity), Daily Rollover + Streak Shield + Penalty math, XP Level perks, BK-style horizontal swipe Store carousel, and Google Pay–style slide-to-confirm Vouchers + History.
* **Phase 3 — Supabase Backend, OAuth & Live i18n:** Generate SQL migration with RLS policies, connect Google/Facebook/Email Auth (PKCE), replace mock state with live Supabase persistence, and connect the instant PT-BR / EN / ES switcher.
* **Phase 4 — PWA Install Polish & Push Notifications:** Finalize Android PWA manifest/icons, responsive desktop web adaptation (bottom nav -> collapsible sidebar on `lg:` screens), and optional Supabase Edge Function for web push reminders.

---

### Conditional Form States for "Novo Hábito" Screen
Note on the Stitch reference image: It displays the "Contador" state and previews the "Missão Épica" card at the bottom for visual styling only. Implement dynamic conditional rendering as follows:
- **When top toggle = "Hábito Recorrente":**
  - Hide the purple "Estrutura: Missão Épica" card.
  - Show "Como você vai concluir?" (3 cards) + "Recorrência" (weekdays & time).
  - If `Check simples` is selected: hide the sub-input box completely.
  - If `Contador` is selected: show the stepper (`- 8 +`) + unit text input (`copos`) matching the Stitch design.
  - If `Tempo` is selected: reuse the same sub-input container styling with a minutes stepper (`- 30 +`) and `"minutos"` label (plus optional quick chips: `15m`, `30m`, `60m`).
- **When top toggle = "Missão Épica":**
  - Hide the 3 recurring completion cards and the weekday "Recorrência" block.
  - Show the purple "Estrutura: Missão Épica" card in their place:
    - `Por Módulos`: number stepper for total modules (auto-generates numbered checkboxes).
    - `Etapas livres`: dynamic list input where the user can add/remove custom milestone titles.
    - `Horas acumuladas`: target hours stepper.
  - In "Dificuldade e Economia", replace the penalty stepper with **"Bônus de conclusão"** (large bonus paid when reaching 100%).
- **RPG Attribute pills:** Only the active attribute should sit at 100% opacity; ensure the other 3 stay dimmed at 40% opacity.