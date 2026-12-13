# LifeOS

A calm, all-in-one life and group planning app. One Next.js codebase ships to
the **web**, **Android**, **macOS** and **Windows**, with shared lists, meals,
money and events across personal and group spaces.

![LifeOS](public/icon.svg)

## What’s inside

- **One workspace, many circles.** Switch between *All spaces*, *Personal* or a
  specific group from the top bar. Every module filters to the active scope.
- **Dashboard.** Today’s meals, shopping progress, upcoming events, monthly
  budget and quick actions, all in one glance.
- **Lists & to-dos.** Shopping and task lists with categories, quantities,
  assignees, live check-off, completed history, “clear completed” and sharing
  through the native share sheet or clipboard.
- **Meal planner.** A seven-day breakfast/lunch/dinner/snacks grid, saved meal
  ideas, week navigation and one-tap “send ingredients to shopping”.
- **Finances.** Monthly budgets by space, income/expense tracking, category
  breakdown, split expenses and a who-owes-whom settlement view.
- **Events & functions.** Upcoming/past lists plus a month calendar, countdowns,
  per-event budgets, spending, checklists and `.ics` calendar export.
- **WhatsApp & reminders.** Share pre-filled shopping lists and event details
  through WhatsApp, or save a reminder for a whole space. Each member's Android
  app schedules the same device notification after it syncs, so it still fires
  when LifeOS is closed. No messaging backend or API credentials are required.
- **Spaces & invites.** Create groups, invite by email or link, roles for
  owner/admin/member, and a join flow that accepts invite tokens. Owners and
  admins can change roles; every active member can edit shared lists, meals,
  budgets, expenses and events.
- **No email? Add manually.** Space admins can create a confirmed account with
  a name, email, mobile number and temporary password, then share the login
  details. Members can change the password in **Settings → Password**.
- **Find anything fast.** Press **Ctrl/⌘ K** to search lists, items, meals,
  events, transactions and people, with keyboard navigation and direct links.
- **Offline first.** Demo mode works with no backend. With Supabase configured,
  TanStack Query persists a local snapshot and Supabase Realtime keeps devices
  in sync. Cached pages stay usable when a refresh fails.
- **Native-ready.** Capacitor 9 for Android, Tauri 2 for macOS/Windows, safe-area
  aware layout, bundled fonts and a web app manifest.

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. With no environment variables the app runs in
**demo mode** with seeded data stored on the device — no setup required.

```bash
npm run typecheck   # TypeScript
npm run build       # static export in ./out
npm start           # preview ./out
```

## Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run every SQL file in `supabase/migrations/` in filename order in the SQL
   Editor. On an existing project, only run migrations you have not applied yet.
3. Copy `.env.example` to `.env.local` and fill in your project URL and anon key.
   Set `NEXT_PUBLIC_APP_URL` to your deployed web URL when building native apps,
   so invite links point at the real site.
4. In **Authentication → URL Configuration**, set the site URL and redirect
   URLs. For production, configure **Custom SMTP** so confirmation and magic
   link emails are delivered reliably.
5. For Android email confirmation, add `lifeos://auth/callback` to the redirect
   URLs. Confirmation opens the installed app without a deployed website.
6. Restart the dev server. Sign-in, shared spaces, RLS and realtime sync switch
   on automatically.

If email delivery is not set up, email invites and magic links will not arrive.
Space admins can still use **Invite → Manual add** to create an account with a
temporary password; no email is sent. The member changes it after signing in
under **Settings → Password**.

The schema includes profiles, groups and members, events and checklists,
shopping lists and items, meal templates and plans, budgets, transactions and
splits, shared space reminders, triggers, row-level security, `create_group` /
`invite_member` / `accept_invite` RPCs and the realtime publication.

## Native builds

| Target | Command | Output |
| --- | --- | --- |
| Android APK | `npm run cap:apk` | `android/app/build/outputs/apk/debug/app-debug.apk` |
| macOS DMG | `npm run tauri:build` | `src-tauri/target/release/bundle/dmg/` |
| Windows EXE | `npm run tauri:build` (on Windows) | `src-tauri/target/release/bundle/nsis/` |

See **[BUILD.md](BUILD.md)** for prerequisites, signing, release builds and
platform-specific notes.

## Project map

```
app/                  Routes (dashboard, shopping, meals, finances, events, settings, join)
components/           Shell, feature UI and shadcn-style primitives
lib/                  Types, selectors, dates, currency, demo data, repos, hooks, auth
supabase/migrations/  Database schema, RLS, triggers and RPCs
android/              Capacitor Android project
src-tauri/            Tauri desktop project
capacitor.config.ts   Capacitor app id, web dir and plugin config
```

## Design

Warm cream, forest and clay; Fraunces display type with Manrope for body copy.
Fonts are bundled locally in `public/fonts/`, so the app renders the same
offline and inside native webviews. Subtle page and search-result motion is
disabled automatically when the device requests reduced motion.

---

Built with Next.js 15, React 19, Tailwind CSS, Radix primitives, TanStack Query,
Supabase, Capacitor and Tauri.
