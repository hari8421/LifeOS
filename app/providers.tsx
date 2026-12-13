"use client";

import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth-context";
import { QueryProvider } from "@/lib/query-provider";
import { ScopeProvider } from "@/lib/scope-context";
import { AppShell } from "@/components/app-shell";
import { AuthGate } from "@/components/auth-gate";
import { NativeDeepLinks } from "@/components/native-deep-links";
import { RealtimeSync } from "@/components/realtime-sync";
import { SharedReminderSync } from "@/components/shared-reminder-sync";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <QueryProvider>
        <AuthGate>
          <ScopeProvider>
            <RealtimeSync />
            <SharedReminderSync />
            <NativeDeepLinks />
            <AppShell>{children}</AppShell>
          </ScopeProvider>
        </AuthGate>
        <Toaster
          position="top-center"
          richColors
          closeButton
          toastOptions={{
            className:
              "font-sans !rounded-2xl !border-border !shadow-lift !bg-card !text-foreground",
            duration: 3500,
          }}
        />
      </QueryProvider>
    </AuthProvider>
  );
}
