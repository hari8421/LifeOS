import { AppLauncher } from "@capacitor/app-launcher";
import { Capacitor } from "@capacitor/core";

export async function openWhatsApp(text: string) {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  if (Capacitor.isNativePlatform()) {
    await AppLauncher.openUrl({ url });
    return;
  }
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  if (!opened) throw new Error("Allow pop-ups to open WhatsApp.");
}

export async function shareOrCopyText(title: string, text: string) {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text });
      return "shared" as const;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled" as const;
      }
      // Fall back to the clipboard when native sharing is unavailable or blocked.
    }
  }

  await navigator.clipboard.writeText(text);
  return "copied" as const;
}
