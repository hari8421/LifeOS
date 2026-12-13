# Building LifeOS

One codebase, four targets:

| Target | Shell | Output |
| --- | --- | --- |
| Web | Next.js static export | `out/` (any static host) |
| Android | Capacitor 9 | `android/app/build/outputs/apk/...` |
| macOS | Tauri 2 | `src-tauri/target/release/bundle/dmg/LifeOS_*.dmg` |
| Windows | Tauri 2 | `src-tauri/target/release/bundle/nsis/LifeOS_*_setup.exe` |

The app runs immediately in **demo mode** with seeded data stored on the
device. Supabase is optional until you want real accounts, shared spaces and
realtime sync.

---

## 0. One-time setup

```bash
npm install
```

### Supabase (optional, recommended for real use)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run every file in `supabase/migrations/` in filename
   order. On an existing project, only run migrations you have not applied yet.
3. Copy `.env.example` to `.env.local` and fill in:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   NEXT_PUBLIC_APP_URL=https://your-domain.com
   ```

   `NEXT_PUBLIC_APP_URL` is optional on the web, where the current origin is
   used. Set it for Android/Tauri builds so shared invite links point at your
   deployed site instead of the webview's local `https://localhost` origin.

4. In **Authentication → URL Configuration**, set the site URL to your web
   domain and add redirect URLs for every target you use:
   - `http://localhost:3000/**` (web dev)
   - `https://your-domain.com/**` (web production)
   - `https://localhost/**` (Android, from `androidScheme: "https"`)
   - `lifeos://auth/callback` (Android email confirmation into the installed app)
   - `capacitor://localhost/**` (iOS, if you add it)
   - `http://tauri.localhost/**` and `https://tauri.localhost/**` (desktop)

5. Auth emails (confirmation, magic links) use Supabase's built-in sender by
   default, which is heavily rate-limited. For real use, configure **Custom
   SMTP** under **Authentication → Emails** and keep **Confirm email** on. For
   local testing you can temporarily turn confirmation off.

6. If email is not configured, invites can still be created with **Invite →
   Manual add**. This creates a confirmed account with a temporary password and
   attaches the member to the space without sending mail. The member changes the
   password under **Settings → Password** after signing in.

For Android, `lifeos://auth/callback` lets confirmation emails open the installed
app directly, so a deployed website is not required for email authentication.
Public web registration on another device still needs a public web URL.

Restart the dev server after changing env values.

### Native toolchains

- **Android:** Android Studio (with Android SDK 35) + JDK 21. `npx cap doctor`
  should report a healthy setup.
- **macOS:** Xcode Command Line Tools (`xcode-select --install`) and Rust
  (`rustup`). Apple Silicon builds arm64; Intel builds x64 automatically.
- **Windows:** Rust (`rustup`, MSVC toolchain) + Visual Studio Build Tools with
  “Desktop development with C++”. WebView2 is bundled/downloaded by the
  installer.

---

## 1. Web (static export)

```bash
npm run dev        # http://localhost:3000
npm run typecheck  # TypeScript only
npm run build      # static site in ./out
npm start          # preview ./out with `serve`
```

`next.config.ts` uses `output: "export"` and `trailingSlash: true`. There are no
server actions or SSR-only features, so `out/` can be dropped on Netlify,
Vercel, Cloudflare Pages, S3, Nginx, or opened by a native webview.

Deploy the contents of `out/` (not the folder itself) to your static host.

---

## 2. Android APK

The native project is already generated in `android/`.

```bash
# Rebuild the web bundle and copy it into the Android project
npm run cap:sync

# Open in Android Studio (run on a device/emulator)
npm run cap:android

# Or build a debug APK from the terminal
npm run cap:apk
```

Debug APK:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

On Android 13+, allow notifications when prompted. Shopping/event reminders are
scheduled on the device and survive app closure/reboot; no messaging backend is
used. WhatsApp buttons only open a pre-filled message for the user to send.

Install it on a connected device:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Release APK / AAB

1. Create a keystore (once):

   ```bash
   keytool -genkey -v -keystore lifeos-release.keystore \
     -alias lifeos -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Add the signing config to `android/app/build.gradle` (or use Android
   Studio → **Build → Generate Signed Bundle / APK**).
3. Build:

   ```bash
   cd android
   ./gradlew assembleRelease      # APK
   ./gradlew bundleRelease        # AAB for Play Store
   ```

Outputs:

```
android/app/build/outputs/apk/release/app-release.apk
android/app/build/outputs/bundle/release/app-release.aab
```

If Gradle cannot find the SDK, create `android/local.properties`:

```properties
sdk.dir=/Users/you/Library/Android/sdk
```

### Android notes

- `capacitor.config.ts` uses `appId: "app.lifeos.mobile"`, `webDir: "out"` and
  `androidScheme: "https"`, so the webview origin is `https://localhost`.
- The status bar and splash screen use the cream app background; icons can be
  regenerated with `npx tauri icon public/icon.svg` (Tauri output) or replaced
  in `android/app/src/main/res/mipmap-*`.
- To add iOS later: `npm i @capacitor/ios && npx cap add ios && npx cap sync ios && npx cap open ios`.

---

## 3. macOS DMG

```bash
npm run tauri:build
```

The first run compiles Rust dependencies (several minutes). The DMG is written
to:

```
src-tauri/target/release/bundle/dmg/LifeOS_0.1.0_<arch>.dmg
```

For a quick unsigned test build without installers:

```bash
npx tauri build --debug --no-bundle
```

Run the binary directly:

```
src-tauri/target/debug/lifeos
```

### Signing & notarization (for distribution)

Set these before `npm run tauri:build`:

```bash
export APPLE_SIGNING_IDENTITY="Developer ID Application: Your Name (TEAMID)"
export APPLE_ID="you@example.com"
export APPLE_PASSWORD="app-specific-password"
export APPLE_TEAM_ID="TEAMID"
```

Tauri signs and notarizes the `.app` and `.dmg` automatically when the identity
is available. Unsigned builds open with right-click → **Open** on the build
machine, but Gatekeeper will block them on other Macs.

---

## 4. Windows EXE

Build on Windows (cross-compiling Tauri from macOS is not supported for
installers):

```powershell
npm install
npm run tauri:build
```

Outputs:

```
src-tauri\target\release\bundle\nsis\LifeOS_0.1.0_x64-setup.exe
src-tauri\target\release\bundle\msi\LifeOS_0.1.0_x64_en-US.msi
```

The NSIS installer is the single `.exe` to share. It installs per-user by
default and downloads the WebView2 bootstrapper if the runtime is missing
(configured in `src-tauri/tauri.conf.json`).

For code signing, set `TAURI_SIGNING_PRIVATE_KEY` (updater) and a Windows
code-signing certificate via the standard Tauri environment variables.

---

## 5. Tauri development

```bash
npm run tauri:dev
```

This starts `npm run dev` on port 3000 and opens the desktop window pointed at
it. If port 3000 is busy, stop the other dev server first or change both
`devUrl` and the dev script.

Tauri config lives in:

- `src-tauri/tauri.conf.json` — window, bundle, app identifier
- `src-tauri/Cargo.toml` — Rust dependencies
- `src-tauri/capabilities/default.json` — permissions
- `src-tauri/icons/` — generated app icons (from `public/icon.svg`)

Regenerate icons after changing the logo:

```bash
npx tauri icon public/icon.svg
```

---

## 6. Data, demo mode and sync

- **No env vars:** the app seeds a demo workspace into `localStorage`
  (`lifeos.workspace.v1`) and works fully offline. Every mutation is local.
- **With env vars:** the app uses Supabase auth. Data is cached by TanStack
  Query with local persistence, then refreshed and kept live with Supabase
  Realtime. RLS restricts every row to the signed-in member’s groups; active
  members can edit shared content, while owners/admins manage roles and the
  space itself.
- **Reminders:** a reminder saved from a list or event belongs to the space and
  is visible to every active member. Each member's Android app mirrors upcoming
  reminders into OS-level local notifications after it syncs, so they fire even
  when LifeOS is closed or the device restarts. This is not a push service: a
  device that has never opened the app since the reminder was created will not
  have it scheduled until its next sync. Deleting a shared reminder cancels it
  on every device that syncs afterwards.
- **Reset demo:** Settings → Data & connection → Reset demo.
- **Invites:** Settings → Spaces & members → Invite, or share
  `/join/?token=...`. Signed-out invitees see a sign-in screen with an invite
  banner, then the token is accepted after login.
- **Currency:** default INR, switchable per profile in Settings. Amounts are
  stored as numbers; the display currency is a formatting preference.

---

## 7. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `npx cap doctor` says Android SDK missing | Install Android Studio, open **SDK Manager**, install API 35 + build tools, set `ANDROID_HOME`. |
| Gradle fails on Java version | Use JDK 21 (`java -version`); set `JAVA_HOME` to Android Studio’s JBR. |
| Tauri build can’t find `out/` | Run `npm run build` first, or let `beforeBuildCommand` do it. |
| `tauri dev` shows a blank window | Ensure `npm run dev` is serving `http://localhost:3000`; check `devUrl` in `src-tauri/tauri.conf.json`. |
| Supabase login redirects to the wrong place | Add every origin above to **Authentication → URL Configuration**. |
| Native app shows stale UI | `npm run cap:sync` (Android) or rebuild the Tauri app after `npm run build`. |
| Fonts look different offline | Fonts are bundled in `public/fonts/`; no Google Fonts request is made. |

---

## 8. Repository map

```
app/                    Next.js routes (all static)
  page.tsx              Dashboard
  shopping/             Lists & to-dos
  meals/                Meal planner
  finances/             Budgets, transactions, settlements
  events/               Events, calendar, checklists
  settings/             Profile, spaces, connection
  join/                 Invite acceptance
components/             App shell, feature UI, shadcn-style primitives
lib/                    Types, selectors, repos, hooks, demo data, auth
supabase/migrations/    Full schema, RLS, triggers and RPCs
android/                Capacitor Android project
src-tauri/              Tauri desktop project
capacitor.config.ts     Capacitor app id / web dir / plugin config
```
