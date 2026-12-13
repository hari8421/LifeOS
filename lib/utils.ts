import { Capacitor } from "@capacitor/core";
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "id") {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const AVATAR_TONES = [
  "bg-[#e7efe6] text-[#315b43]",
  "bg-[#f7e8df] text-[#a24e2f]",
  "bg-[#f5eed4] text-[#8a6420]",
  "bg-[#e4eef3] text-[#2f6478]",
  "bg-[#f0e7f1] text-[#7b4a7e]",
  "bg-[#f7e4e4] text-[#a04646]",
];

export function avatarTone(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9973;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "Friend";
  return local
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Public URL used for shareable links (invites, auth redirects).
 *
 * On the web this is the current origin. Inside Capacitor/Tauri the webview
 * origin is a local hostname, so set NEXT_PUBLIC_APP_URL at build time to your
 * deployed web URL and shared links will open the real site.
 */
export function appBaseUrl() {
  const configured = (process.env.NEXT_PUBLIC_APP_URL ?? "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  if (typeof window !== "undefined") return window.location.origin.replace(/\/+$/, "");
  return "";
}

export const NATIVE_AUTH_CALLBACK = "lifeos://auth/callback";

export function authRedirectUrl(path = "/") {
  if (Capacitor.isNativePlatform()) return NATIVE_AUTH_CALLBACK;
  const base = appBaseUrl();
  return base ? `${base}${path}` : undefined;
}

export function pluralize(count: number, singular: string, plural?: string) {
  return `${count} ${count === 1 ? singular : plural ?? `${singular}s`}`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function percent(value: number, total: number) {
  if (!total) return 0;
  return clamp(Math.round((value / total) * 100), 0, 100);
}

export function isWorkspace(value: unknown): value is import("./types").Workspace {
  return (
    typeof value === "object" &&
    value !== null &&
    "profile" in value &&
    "groups" in value &&
    "items" in value
  );
}
