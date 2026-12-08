"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarHeart,
  LayoutDashboard,
  ListChecks,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/shopping", label: "Lists", icon: ListChecks },
  { href: "/meals", label: "Meals", icon: UtensilsCrossed },
  { href: "/finances", label: "Money", icon: Wallet },
  { href: "/events", label: "Events", icon: CalendarHeart },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/95 backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Primary"
    >
      <div className="grid grid-cols-5 px-2 pb-1 pt-1.5">
        {ITEMS.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 transition-colors",
                active ? "text-forest-800" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid h-7 w-10 place-items-center rounded-full transition-all",
                  active && "bg-forest-100",
                )}
              >
                <item.icon className={cn("h-[18px] w-[18px]", active && "stroke-[2.3]")} />
              </span>
              <span className="text-[9px] font-bold tracking-wide">{item.label}</span>
              {active && (
                <span className="absolute -top-1.5 h-0.5 w-5 rounded-full bg-clay-500" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
