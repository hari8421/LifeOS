"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarHeart,
  Command,
  LayoutDashboard,
  ListChecks,
  Search,
  Settings2,
  ShoppingBasket,
  UtensilsCrossed,
  Users,
  Wallet,
} from "lucide-react";
import { formatCurrency } from "@/lib/currency";
import { formatShortDate } from "@/lib/dates";
import { mealTypeMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  kind: string;
  href: string;
  icon: React.ElementType;
}

const NAVIGATION: SearchResult[] = [
  { id: "nav-home", title: "Dashboard", subtitle: "Your day at a glance", kind: "Navigate", href: "/", icon: LayoutDashboard },
  { id: "nav-lists", title: "Lists & to-dos", subtitle: "Shopping, chores and packing", kind: "Navigate", href: "/shopping/", icon: ListChecks },
  { id: "nav-meals", title: "Meal planner", subtitle: "Plan the week and shop ingredients", kind: "Navigate", href: "/meals/", icon: UtensilsCrossed },
  { id: "nav-events", title: "Events & functions", subtitle: "Countdowns, budgets and checklists", kind: "Navigate", href: "/events/", icon: CalendarHeart },
  { id: "nav-money", title: "Finances", subtitle: "Budgets, spending and settlements", kind: "Navigate", href: "/finances/", icon: Wallet },
  { id: "nav-settings", title: "Settings", subtitle: "Profile, spaces and connections", kind: "Navigate", href: "/settings/", icon: Settings2 },
];

export function GlobalSearch() {
  const router = useRouter();
  const { workspace, groups, label, matchesGroup } = useScope();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
  }, [open]);

  const results = React.useMemo<SearchResult[]>(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return NAVIGATION;
    if (!workspace) return [];

    const groupName = (groupId: string) => groups.find((group) => group.id === groupId)?.name ?? "Space";
    const all: SearchResult[] = [];

    workspace.lists.filter((list) => matchesGroup(list.groupId)).forEach((list) => {
      all.push({
        id: `list-${list.id}`,
        title: list.name,
        subtitle: `${list.kind === "todo" ? "To-do list" : "Shopping list"} · ${groupName(list.groupId)}`,
        kind: "Lists",
        href: `/shopping/?list=${encodeURIComponent(list.id)}`,
        icon: ListChecks,
      });
    });

    workspace.items.forEach((item) => {
      const list = workspace.lists.find((entry) => entry.id === item.listId);
      if (!list || !matchesGroup(list.groupId)) return;
      all.push({
        id: `item-${item.id}`,
        title: item.name,
        subtitle: `${list.name} · ${groupName(list.groupId)} · ${item.checked ? "Done" : "Open"}`,
        kind: "Items",
        href: `/shopping/?list=${encodeURIComponent(list.id)}&item=${encodeURIComponent(item.id)}`,
        icon: ShoppingBasket,
      });
    });

    workspace.mealPlans.filter((plan) => matchesGroup(plan.groupId)).forEach((plan) => {
      all.push({
        id: `meal-${plan.id}`,
        title: plan.title,
        subtitle: `${mealTypeMeta(plan.mealType).label} · ${formatShortDate(plan.date)} · ${groupName(plan.groupId)}`,
        kind: "Meals",
        href: `/meals/?date=${plan.date}`,
        icon: UtensilsCrossed,
      });
    });

    workspace.events.filter((event) => matchesGroup(event.groupId)).forEach((event) => {
      all.push({
        id: `event-${event.id}`,
        title: event.title,
        subtitle: `${formatShortDate(event.date)} · ${groupName(event.groupId)}${event.location ? ` · ${event.location}` : ""}`,
        kind: "Events",
        href: `/events/?event=${encodeURIComponent(event.id)}`,
        icon: CalendarHeart,
      });
    });

    workspace.transactions.filter((transaction) => matchesGroup(transaction.groupId)).forEach((transaction) => {
      all.push({
        id: `transaction-${transaction.id}`,
        title: transaction.description,
        subtitle: `${formatCurrency(transaction.amount, transaction.currency)} · ${formatShortDate(transaction.date)} · ${groupName(transaction.groupId)}`,
        kind: "Money",
        href: `/finances/?month=${transaction.date.slice(0, 7)}&q=${encodeURIComponent(transaction.description)}`,
        icon: Wallet,
      });
    });

    workspace.members.filter((member) => matchesGroup(member.groupId)).forEach((member) => {
      all.push({
        id: `member-${member.id}`,
        title: member.name,
        subtitle: `${member.email} · ${groupName(member.groupId)}`,
        kind: "People",
        href: "/settings/#members",
        icon: Users,
      });
    });

    const tokens = normalized.split(/\s+/).filter(Boolean);
    return all
      .filter((result) => {
        const haystack = `${result.title} ${result.subtitle} ${result.kind}`.toLowerCase();
        return tokens.every((token) => haystack.includes(token));
      })
      .sort((a, b) => {
        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        const aScore = aTitle.startsWith(normalized) ? 0 : aTitle.includes(normalized) ? 1 : 2;
        const bScore = bTitle.startsWith(normalized) ? 0 : bTitle.includes(normalized) ? 1 : 2;
        return aScore - bScore || aTitle.localeCompare(bTitle);
      })
      .slice(0, 14);
  }, [query, workspace, groups, matchesGroup]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  React.useEffect(() => {
    document.getElementById(`global-search-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  function choose(result: SearchResult) {
    setOpen(false);
    router.push(result.href);
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index - 1 + results.length) % results.length : 0));
    } else if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      choose(results[activeIndex]);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 items-center gap-2 rounded-full border border-border/80 bg-card/70 px-2.5 text-muted-foreground shadow-sm transition-all hover:border-forest-300 hover:text-foreground hover:shadow-md sm:px-3"
        aria-label="Search LifeOS"
        title="Search (Ctrl/⌘ K)"
      >
        <Search className="h-4 w-4" />
        <span className="hidden text-[11px] font-semibold md:inline">Search</span>
        <kbd className="hidden rounded-md bg-cream-100 px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground lg:inline">⌘K</kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[10vh] max-w-2xl -translate-y-0 gap-0 overflow-hidden p-0 sm:top-[14vh]">
          <DialogHeader className="border-b border-border/70 p-4 pr-12">
            <DialogTitle className="flex items-center gap-2 text-lg">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-forest-100 text-forest-700">
                <Command className="h-4 w-4" />
              </span>
              Search LifeOS
            </DialogTitle>
            <DialogDescription className="text-[11px]">
              Find anything in {label}. Use ↑ ↓ and Enter to jump straight to it.
            </DialogDescription>
          </DialogHeader>

          <div className="relative border-b border-border/60">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder="Try “milk”, “Goa”, “birthday” or a person…"
              className="h-14 w-full bg-transparent pl-12 pr-4 text-sm outline-none placeholder:text-muted-foreground/70"
              role="combobox"
              aria-expanded="true"
              aria-controls="global-search-results"
              aria-activedescendant={results[activeIndex] ? `global-search-option-${activeIndex}` : undefined}
              aria-label="Search lists, meals, events, transactions and people"
              autoFocus
            />
          </div>

          <div id="global-search-results" role="listbox" aria-label="Search results" className="max-h-[52dvh] overflow-y-auto p-2">
            {results.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-semibold">No matches in {label}</p>
                <p className="mt-1 text-xs text-muted-foreground">Try fewer words, or switch to All spaces to search everywhere.</p>
              </div>
            ) : (
              results.map((result, index) => (
                <button
                  key={result.id}
                  id={`global-search-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={activeIndex === index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => choose(result)}
                  style={{ animationDelay: `${Math.min(index, 8) * 24}ms` }}
                  className={cn(
                    "search-result group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors",
                    activeIndex === index ? "bg-forest-50 text-forest-950" : "hover:bg-cream-50",
                  )}
                >
                  <span className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream-100 text-muted-foreground transition-colors",
                    activeIndex === index && "bg-forest-100 text-forest-700",
                  )}>
                    <result.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold">{result.title}</span>
                    <span className="block truncate text-[10px] text-muted-foreground">{result.subtitle}</span>
                  </span>
                  <span className="rounded-full bg-cream-100 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-muted-foreground">
                    {result.kind}
                  </span>
                  <ArrowRight className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform", activeIndex === index && "translate-x-0.5 text-forest-700")} />
                </button>
              ))
            )}
          </div>

          <div className="hidden items-center gap-3 border-t border-border/60 bg-cream-50/70 px-4 py-2 text-[9px] font-medium text-muted-foreground sm:flex">
            <span><kbd className="mr-1 rounded bg-card px-1 py-0.5">↑↓</kbd>Navigate</span>
            <span><kbd className="mr-1 rounded bg-card px-1 py-0.5">↵</kbd>Open</span>
            <span><kbd className="mr-1 rounded bg-card px-1 py-0.5">esc</kbd>Close</span>
            <span className="ml-auto">{query ? `${results.length} matches` : "Jump anywhere"}</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
