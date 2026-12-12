"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { KeyRound } from "lucide-react";
import { useScope } from "@/lib/scope-context";
import { cn } from "@/lib/utils";
import { MobileNav } from "./mobile-nav";
import { QuickAddProvider } from "./quick-add";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { workspace } = useScope();
  const [collapsed, setCollapsed] = React.useState(false);

  React.useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("lifeos.sidebar.collapsed") === "1");
    } catch {
      // ignore
    }
  }, []);

  if (pathname.startsWith("/join")) {
    return <>{children}</>;
  }

  function toggleSidebar() {
    setCollapsed((value) => {
      const next = !value;
      try {
        window.localStorage.setItem("lifeos.sidebar.collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  return (
    <QuickAddProvider>
      <div className="min-h-[100dvh] bg-background">
        <Sidebar collapsed={collapsed} onToggle={toggleSidebar} />
        <div
          className={cn(
            "min-h-[100dvh] transition-[padding] duration-300 ease-out",
            collapsed ? "md:pl-[88px]" : "md:pl-[272px]",
          )}
        >
          <Topbar />
          {workspace?.profile.mustChangePassword && (
            <div className="border-b border-ochre-200 bg-ochre-50">
              <div className="mx-auto flex w-full max-w-[1500px] flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2 text-[11px] sm:px-6 md:px-8">
                <KeyRound className="h-3.5 w-3.5 text-ochre-700" />
                <span className="font-semibold text-ochre-900">
                  You&apos;re using a temporary password.
                </span>
                <Link
                  href="/settings/#password"
                  className="font-bold text-ochre-800 underline decoration-ochre-400 underline-offset-2 hover:text-ochre-950"
                >
                  Change it now
                </Link>
              </div>
            </div>
          )}
          <main className="mx-auto w-full max-w-[1500px] px-4 pb-32 pt-5 sm:px-6 md:px-8 md:pb-28 md:pt-7">
            <div key={pathname} className="page-enter">
              {children}
            </div>
          </main>
        </div>
        <MobileNav />
      </div>
    </QuickAddProvider>
  );
}
