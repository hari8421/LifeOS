"use client";

import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { AuthScreen } from "./auth-screen";
import { Brand } from "./brand";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { loading, mode } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-cream-100">
        <div className="flex flex-col items-center gap-5 animate-fade-up">
          <Brand showTagline />
          <Loader2 className="h-5 w-5 animate-spin text-forest-500" />
        </div>
      </div>
    );
  }

  if (mode === "signed-out") {
    return <AuthScreen />;
  }

  return <>{children}</>;
}
