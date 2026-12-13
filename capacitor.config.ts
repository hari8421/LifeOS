import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor wraps the static Next.js export in ./out into native shells.
 *
 * Android:  npm run cap:android  (or npm run cap:apk)
 * iOS:      npm i @capacitor/ios && npx cap add ios && npx cap sync ios && npx cap open ios
 *
 * The app runs fully offline in demo mode. When Supabase is configured, add
 * the native origins to Supabase → Authentication → URL Configuration:
 *   https://localhost        (Android, androidScheme)
 *   capacitor://localhost    (iOS)
 *   lifeos://auth/callback   (email confirmation into the installed app)
 */
const config: CapacitorConfig = {
  appId: "app.lifeos.mobile",
  appName: "LifeOS",
  webDir: "out",
  backgroundColor: "#fbf7ef",
  server: {
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#fbf7ef",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#fbf7ef",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#fbf7ef",
      overlaysWebView: false,
    },
  },
};

export default config;
