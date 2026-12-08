"use client";

import * as React from "react";
import type { Session } from "@supabase/supabase-js";
import { DEMO_PROFILE } from "./demo-data";
import { isSupabaseConfigured, supabase } from "./supabase/client";
import type { AuthUser } from "./types";
import { appBaseUrl } from "./utils";

export type AuthMode = "demo" | "supabase" | "signed-out";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  mode: AuthMode;
  user: AuthUser | null;
  session: Session | null;
  demoPreview: boolean;
  enterDemo: () => void;
  leaveDemo: () => void;
  signInWithMagicLink: (email: string) => Promise<{ error?: string }>;
  signInWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithPassword: (
    email: string,
    password: string,
    name: string,
  ) => Promise<{ error?: string; message?: string }>;
  changePassword: (password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const DEMO_AUTH_USER: AuthUser = {
  id: DEMO_PROFILE.id,
  email: DEMO_PROFILE.email,
  name: DEMO_PROFILE.name,
  avatarUrl: null,
};

function mapSessionUser(session: Session | null): AuthUser | null {
  if (!session?.user) return null;
  const metadata = session.user.user_metadata ?? {};
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    name:
      metadata.full_name ||
      metadata.name ||
      session.user.email?.split("@")[0] ||
      "Friend",
    avatarUrl: metadata.avatar_url ?? null,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [demoPreview, setDemoPreviewState] = React.useState(false);
  const [loading, setLoading] = React.useState(isSupabaseConfigured);

  React.useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let storedPreview = false;
    try {
      storedPreview = window.sessionStorage.getItem("lifeos.demo-preview") === "1";
    } catch {
      storedPreview = false;
    }
    setDemoPreviewState(storedPreview);

    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
      })
      .finally(() => setLoading(false));

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        setDemoPreviewState(false);
        try {
          window.sessionStorage.removeItem("lifeos.demo-preview");
        } catch {
          // ignore
        }
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const setDemoPreview = React.useCallback((value: boolean) => {
    setDemoPreviewState(value);
    try {
      if (value) window.sessionStorage.setItem("lifeos.demo-preview", "1");
      else window.sessionStorage.removeItem("lifeos.demo-preview");
    } catch {
      // ignore
    }
  }, []);

  const mode: AuthMode = !isSupabaseConfigured
    ? "demo"
    : demoPreview
      ? "demo"
      : session
        ? "supabase"
        : "signed-out";

  const user =
    mode === "supabase" ? mapSessionUser(session) : mode === "demo" ? DEMO_AUTH_USER : null;

  const enterDemo = React.useCallback(() => setDemoPreview(true), [setDemoPreview]);
  const leaveDemo = React.useCallback(() => setDemoPreview(false), [setDemoPreview]);

  const signInWithMagicLink = React.useCallback(async (email: string) => {
    if (!supabase) return { error: "Supabase is not configured." };
    setDemoPreview(false);
    const base = appBaseUrl();
    const redirectTo = base
      ? `${base}/`
      : typeof window !== "undefined"
        ? window.location.href.split("#")[0]
        : undefined;
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: redirectTo,
      },
    });
    return { error: error?.message };
  }, [setDemoPreview]);

  const signInWithPassword = React.useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: "Supabase is not configured." };
    setDemoPreview(false);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return { error: error?.message };
  }, [setDemoPreview]);

  const signUpWithPassword = React.useCallback(
    async (email: string, password: string, name: string) => {
      if (!supabase) return { error: "Supabase is not configured." };
      setDemoPreview(false);
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: name.trim() },
          emailRedirectTo: appBaseUrl() || undefined,
        },
      });
      if (error) return { error: error.message };
      if (!data.session) {
        return {
          message: "Check your inbox to confirm your email, then sign in.",
        };
      }
      return {};
    },
    [setDemoPreview],
  );

  const changePassword = React.useCallback(
    async (password: string) => {
      if (!supabase) return { error: "Supabase is not configured." };
      if (!session?.user) return { error: "Please sign in again." };
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { error: error.message };
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ must_change_password: false })
        .eq("id", session.user.id);
      if (profileError) {
        return {
          error: `Your password was changed, but the temporary-password status could not be cleared. Refresh the workspace or try again. ${profileError.message}`,
        };
      }
      return {};
    },
    [session?.user],
  );

  const signOut = React.useCallback(async () => {
    setDemoPreview(false);
    if (supabase) await supabase.auth.signOut();
    setSession(null);
  }, [setDemoPreview]);

  const value: AuthContextValue = {
    configured: isSupabaseConfigured,
    loading,
    mode,
    user,
    session,
    demoPreview,
    enterDemo,
    leaveDemo,
    signInWithMagicLink,
    signInWithPassword,
    signUpWithPassword,
    changePassword,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
