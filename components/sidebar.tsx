"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarHeart,
  ChevronLeft,
  LayoutDashboard,
  ListChecks,
  Plus,
  Settings2,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useScope } from "@/lib/scope-context";
import { useQuickAdd } from "./quick-add";
import { Brand } from "./brand";
import { UserAvatar } from "./user-avatar";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Plan together",
    items: [
      { href: "/shopping", label: "Lists & to-dos", icon: ListChecks },
      { href: "/meals", label: "Meal planner", icon: UtensilsCrossed },
      { href: "/events", label: "Events & functions", icon: CalendarHeart },
    ],
  },
  {
    label: "Money",
    items: [{ href: "/finances", label: "Finances", icon: Wallet }],
  },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const pathname = usePathname();
  const { user, mode } = useAuth();
  const { groups, personalGroup, setGroupScope, scope } = useScope();
  const { workspace } = useScope();
  const { openQuickAdd } = useQuickAdd();
  const profile = workspace?.profile;

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden bg-forest-950 text-cream-100 transition-[width] duration-300 ease-out md:flex",
        collapsed ? "w-[88px]" : "w-[272px]",
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "radial-gradient(circle at 15% 0%, rgba(205,101,69,0.16), transparent 36%), radial-gradient(circle at 100% 80%, rgba(111,154,126,0.14), transparent 45%)",
        }}
      />
      <div className="relative flex h-20 items-center justify-between px-5">
        {collapsed ? (
          <Link href="/" aria-label="LifeOS home" className="mx-auto">
            <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-cream-100 font-display text-xl font-semibold text-forest-950">
              L
            </div>
          </Link>
        ) : (
          <Link href="/">
            <Brand inverted showTagline />
          </Link>
        )}
        {!collapsed && (
          <button
            onClick={onToggle}
            className="rounded-full p-2 text-cream-300/50 transition-colors hover:bg-white/5 hover:text-cream-100"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          onClick={onToggle}
          className="relative mx-auto mb-2 rounded-full p-2 text-cream-300/50 transition-colors hover:bg-white/5 hover:text-cream-100"
          aria-label="Expand sidebar"
        >
          <ChevronLeft className="h-4 w-4 rotate-180" />
        </button>
      )}

      <div className="relative px-3">
        <button
          onClick={() => openQuickAdd("expense")}
          className={cn(
            "flex w-full items-center gap-2 rounded-2xl bg-cream-100 py-2.5 text-[12px] font-bold text-forest-950 shadow-sm transition-all hover:bg-white hover:shadow-md",
            collapsed ? "justify-center px-0" : "px-3.5",
          )}
          title="Quick add"
        >
          <Plus className="h-4 w-4" />
          {!collapsed && (
            <>
              <span>Quick add</span>
              <span className="ml-auto rounded-md bg-forest-950/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-forest-800/60">
                Q
              </span>
            </>
          )}
        </button>
      </div>

      <nav className="relative mt-5 flex-1 space-y-5 overflow-y-auto px-3 pb-4 no-scrollbar">
        {NAV_GROUPS.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-cream-300/35">
                {section.label}
              </p>
            )}
            <div className="space-y-1">
              {section.items.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-2xl py-2.5 text-[13px] font-semibold transition-all",
                      collapsed ? "justify-center px-0" : "px-3",
                      active
                        ? "bg-cream-100 text-forest-950 shadow-sm"
                        : "text-cream-200/60 hover:bg-white/[0.06] hover:text-cream-50",
                    )}
                  >
                    <item.icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        active ? "text-forest-800" : "text-cream-300/55 group-hover:text-cream-100",
                      )}
                    />
                    {!collapsed && <span>{item.label}</span>}
                    {!collapsed && active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-clay-500" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {!collapsed && groups.length > 0 && (
          <div>
            <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-cream-300/35">
              Your spaces
            </p>
            <div className="space-y-0.5">
              {groups.slice(0, 4).map((group) => {
                const isActive = scope.type === "group" && scope.groupId === group.id;
                return (
                  <button
                    key={group.id}
                    onClick={() => setGroupScope(group.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12px] font-medium transition-colors",
                      isActive
                        ? "bg-white/[0.07] text-cream-50"
                        : "text-cream-300/50 hover:bg-white/[0.04] hover:text-cream-100",
                    )}
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-lg bg-white/[0.06] text-[12px]">
                      {group.emoji}
                    </span>
                    <span className="truncate">{group.name}</span>
                    {group.isPersonal && (
                      <span className="ml-auto text-[8px] font-bold uppercase tracking-wider text-cream-400/40">
                        You
                      </span>
                    )}
                  </button>
                );
              })}
              {personalGroup && groups.length > 4 && (
                <p className="px-3 pt-1 text-[10px] text-cream-300/30">
                  +{groups.length - 4} more in the switcher
                </p>
              )}
            </div>
          </div>
        )}
      </nav>

      <div className="relative border-t border-white/[0.07] p-3">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-2.5 rounded-2xl py-2 text-[12px] font-semibold text-cream-200/55 transition-colors hover:bg-white/[0.05] hover:text-cream-100",
            collapsed ? "justify-center px-0" : "px-3",
          )}
          title="Settings"
        >
          <Settings2 className="h-[17px] w-[17px]" />
          {!collapsed && <span>Settings</span>}
        </Link>

        <div
          className={cn(
            "mt-1 flex items-center gap-2.5 rounded-2xl bg-white/[0.04] p-2.5",
            collapsed && "justify-center bg-transparent p-0 py-2",
          )}
        >
          <UserAvatar
            name={profile?.name ?? user?.name ?? "You"}
            src={profile?.avatarUrl ?? user?.avatarUrl}
            className="h-8 w-8 shrink-0"
            fallbackClassName="ring-1 ring-white/10"
          />
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-bold text-cream-100">
                {profile?.name ?? user?.name}
              </p>
              <p className="truncate text-[9px] font-medium text-cream-300/40">
                {mode === "supabase" ? profile?.email ?? user?.email : "Demo preview"}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
