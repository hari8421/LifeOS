"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase/client";

export function NativeDeepLinks() {
  const router = useRouter();

  React.useEffect(() => {
    if (!Capacitor.isNativePlatform() || !supabase) return;
    const client = supabase;

    const listener = App.addListener("appUrlOpen", async ({ url }) => {
      try {
        const target = new URL(url);
        if (target.protocol !== "lifeos:" || target.host !== "auth") return;

        const hash = new URLSearchParams(target.hash.replace(/^#/, ""));
        const code = target.searchParams.get("code") ?? hash.get("code");
        const accessToken = hash.get("access_token");
        const refreshToken = hash.get("refresh_token");
        const callbackError = target.searchParams.get("error_description") ?? hash.get("error_description");
        if (callbackError) throw new Error(callbackError);

        const result = code
          ? await client.auth.exchangeCodeForSession(code)
          : accessToken && refreshToken
            ? await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
            : { error: new Error("This confirmation link is missing its sign-in token.") };
        if (result.error) throw result.error;

        toast.success("Email confirmed", { description: "Welcome to LifeOS." });
        router.replace("/");
      } catch (error) {
        toast.error("Could not complete email confirmation", {
          description: error instanceof Error ? error.message : "Please request a new link.",
        });
      }
    });

    return () => {
      void listener.then((handle) => handle.remove());
    };
  }, [router]);

  return null;
}
