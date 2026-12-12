"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  CalendarHeart,
  ChevronDown,
  CloudOff,
  LogOut,
  Radio,
  Settings2,
  ShoppingBasket,
  UserPlus,
  Wifi,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { eventCountdownLabel, isEventWithinNextDays } from "@/lib/dates";
import { useScope } from "@/lib/scope-context";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand";
import { GlobalSearch } from "./global-search";
import { GroupSwitcher } from "./group-switcher";
import { InviteDialog } from "./invite-dialog";
import { UserAvatar } from "./user-avatar";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

function useOnline() {
  const [online, setOnline] = React.useState(true);
  React.useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

function SyncBadge() {
  const { mode } = useAuth();
  const online = useOnline();

  if (!online) {
    return (
      <span
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-ochre-200 bg-ochre-50 px-2.5 text-[10px] font-bold text-ochre-700"
        title="Offline — changes are saved on this device"
      >
        <CloudOff className="h-3 w-3" />
        <span className="hidden sm:inline">Offline</span>
      </span>
    );
  }

  if (mode === "supabase") {
    return (
      <span
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-forest-200 bg-forest-50 px-2.5 text-[10px] font-bold text-forest-700"
        title="Realtime sync is active"
      >
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-forest-400 opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-forest-500" />
        </span>
        <span className="hidden sm:inline">Live sync</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-cream-100 px-2.5 text-[10px] font-bold text-muted-foreground"
      title="Demo workspace saved on this device"
    >
      <Wifi className="h-3 w-3" />
      <span className="hidden sm:inline">Demo</span>
    </span>
  );
}

function Notifications() {
  const { workspace, scopeGroups, matchesGroup } = useScope();
  const events = (workspace?.events ?? [])
    .filter(
      (event) =>
        matchesGroup(event.groupId) &&
        isEventWithinNextDays(event.date, event.endDate, 7),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const lists = (workspace?.lists ?? []).filter((list) => matchesGroup(list.groupId));
  const listIds = new Set(lists.map((list) => list.id));
  const pending = (workspace?.items ?? []).filter(
    (item) => listIds.has(item.listId) && !item.checked,
  );
  const hasAlerts = events.length > 0 || pending.length > 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
          aria-label="Notifications"
        >
          <Bell className="h-[18px] w-[18px]" />
          {hasAlerts && (
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-clay-500 ring-2 ring-cream-50" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[330px]">
        <DropdownMenuLabel>Coming up</DropdownMenuLabel>
        {events.length === 0 && (
          <div className="px-3 py-4 text-center text-xs text-muted-foreground">
            Nothing on the calendar in the next 7 days.
          </div>
        )}
        {events.map((event) => (
          <DropdownMenuItem key={event.id} asChild>
            <Link href="/events/" className="items-start gap-2.5 py-2">
              <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-lg bg-cream-100 text-base">
                {event.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-semibold">{event.title}</span>
                <span className="block text-[10px] text-muted-foreground">
                  {eventCountdownLabel(event.date, event.endDate)} · {event.location || "No location"}
                </span>
              </span>
              <CalendarHeart className="mt-1 h-3.5 w-3.5 text-muted-foreground" />
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>On the lists</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link href="/shopping/" className="items-start gap-2.5 py-2">
            <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-lg bg-cream-100">
              <ShoppingBasket className="h-4 w-4 text-forest-700" />
            </span>
            <span className="flex-1">
              <span className="block text-[12px] font-semibold">
                {pending.length} pending {pending.length === 1 ? "item" : "items"}
              </span>
              <span className="block text-[10px] text-muted-foreground">
                Across {scopeGroups.length} {scopeGroups.length === 1 ? "space" : "spaces"}
              </span>
            </span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings/" className="justify-center text-[11px] font-semibold text-muted-foreground">
            Open settings
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountMenu({ onInvite }: { onInvite: () => void }) {
  const { user, mode, configured, demoPreview, leaveDemo, signOut } = useAuth();
  const { workspace } = useScope();
  const profile = workspace?.profile;
  const displayName = profile?.name ?? user?.name ?? "You";
  const email = profile?.email ?? user?.email ?? "";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-1.5 rounded-full p-0.5 pr-1 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="sr-only">Account menu</span>
          <UserAvatar
            name={displayName}
            src={profile?.avatarUrl ?? user?.avatarUrl}
            className="h-8 w-8"
          />
          <ChevronDown className="hidden h-3 w-3 text-muted-foreground sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[260px]">
        <div className="flex items-center gap-3 px-2.5 py-2.5">
          <UserAvatar name={displayName} src={profile?.avatarUrl ?? user?.avatarUrl} className="h-10 w-10" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold">{displayName}</p>
            <p className="truncate text-[10px] text-muted-foreground">{email}</p>
          </div>
        </div>
        <div className="mx-2.5 mb-2 flex items-center gap-1.5 rounded-lg bg-cream-100 px-2 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {mode === "supabase" ? (
            <>
              <Radio className="h-3 w-3 text-forest-600" /> Supabase connected
            </>
          ) : (
            <>
              <Wifi className="h-3 w-3 text-clay-500" /> Demo workspace
            </>
          )}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onInvite}>
          <UserPlus className="h-4 w-4" />
          Invite someone
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings/">
            <Settings2 className="h-4 w-4" />
            Profile & settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {mode === "supabase" ? (
          <DropdownMenuItem onSelect={() => void signOut()} className="text-clay-700 focus:text-clay-700">
            <LogOut className="h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        ) : configured ? (
          <DropdownMenuItem onSelect={leaveDemo}>
            <LogOut className="h-4 w-4" />
            {demoPreview ? "Sign in to sync" : "Sign in"}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link href="/settings/#connection">
              <Settings2 className="h-4 w-4" />
              Connect Supabase
            </Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Topbar() {
  const [inviteOpen, setInviteOpen] = React.useState(false);

  return (
    <>
      <header
        className="sticky top-0 z-30 border-b border-border/70 bg-cream-50/80 backdrop-blur-xl"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="flex h-16 items-center gap-2.5 px-4 sm:px-6 md:px-8">
          <Link href="/" className="md:hidden" aria-label="LifeOS home">
            <BrandMark className="h-8 w-8 rounded-xl" />
          </Link>
          <GroupSwitcher compact />
          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            <GlobalSearch />
            <SyncBadge />
            <Button
              variant="ghost"
              size="icon"
              className="hidden h-9 w-9 rounded-full text-muted-foreground hover:text-foreground sm:inline-flex"
              onClick={() => setInviteOpen(true)}
              aria-label="Invite someone"
            >
              <UserPlus className="h-[18px] w-[18px]" />
            </Button>
            <Notifications />
            <AccountMenu onInvite={() => setInviteOpen(true)} />
          </div>
        </div>
      </header>
      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />
    </>
  );
}
