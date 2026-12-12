"use client";

import * as React from "react";
import { Check, ChevronDown, Layers3, Plus, Settings2, UserPlus } from "lucide-react";
import { groupColorMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { CreateGroupDialog } from "./create-group-dialog";
import { InviteDialog } from "./invite-dialog";

export function GroupSwitcher({ compact = false }: { compact?: boolean }) {
  const {
    scope,
    groups,
    personalGroup,
    scopeMembers,
    activeGroup,
    setScope,
    setGroupScope,
    isCombined,
    label,
    workspace,
  } = useScope();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [inviteOpen, setInviteOpen] = React.useState(false);

  const activeEmoji = isCombined
    ? null
    : scope.type === "personal"
      ? personalGroup?.emoji ?? "🌿"
      : activeGroup?.emoji ?? "🏡";

  const inviteTarget = activeGroup && !activeGroup.isPersonal
    ? activeGroup.id
    : groups.find((group) => !group.isPersonal)?.id;

  const memberCounts = React.useMemo(() => {
    const counts = new Map<string, number>();
    (workspace?.members ?? []).forEach((member) => {
      if (member.status !== "active") return;
      counts.set(member.groupId, (counts.get(member.groupId) ?? 0) + 1);
    });
    return counts;
  }, [workspace?.members]);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              "group flex h-10 items-center gap-2.5 rounded-full border border-border bg-card/90 px-3 text-left shadow-sm backdrop-blur transition-all hover:border-forest-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              compact && "max-w-[190px]",
            )}
          >
            <span className="sr-only">Switch space. Current: </span>
            {isCombined ? (
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-forest-100 text-forest-700">
                <Layers3 className="h-3.5 w-3.5" />
              </span>
            ) : (
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[13px]"
                style={{
                  backgroundColor: groupColorMeta(activeGroup?.color ?? personalGroup?.color ?? "sage").soft,
                }}
              >
                {activeEmoji}
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-bold leading-tight text-foreground">
                {label}
              </span>
              <span className="hidden truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:block">
                {isCombined
                  ? `${groups.length} spaces · ${scopeMembers.length} people`
                  : scope.type === "personal"
                    ? "Private space"
                    : `${scopeMembers.length} members`}
              </span>
            </span>
            <ChevronDown className="ml-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="start" className="w-[300px]">
          <DropdownMenuLabel>Viewing</DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={() => setScope({ type: "all" })}
            className="items-start gap-3 py-2.5"
          >
            <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-xl bg-forest-100 text-forest-700">
              <Layers3 className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-[13px] font-semibold">
                All spaces
                {scope.type === "all" && <Check className="h-3.5 w-3.5 text-forest-600" />}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Everything, in one combined view
              </span>
            </span>
          </DropdownMenuItem>

          {personalGroup && (
            <DropdownMenuItem
              onSelect={() => setScope({ type: "personal" })}
              className="items-start gap-3 py-2.5"
            >
              <span
                className="mt-0.5 grid h-8 w-8 place-items-center rounded-xl text-base"
                style={{ backgroundColor: groupColorMeta(personalGroup.color).soft }}
              >
                {personalGroup.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[13px] font-semibold">
                  Personal only
                  {scope.type === "personal" && (
                    <Check className="h-3.5 w-3.5 text-forest-600" />
                  )}
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  Just your own plans and money
                </span>
              </span>
            </DropdownMenuItem>
          )}

          {groups.filter((group) => !group.isPersonal).length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Your shared spaces</DropdownMenuLabel>
              {groups
                .filter((group) => !group.isPersonal)
                .map((group) => {
                  const color = groupColorMeta(group.color);
                  const memberCount = memberCounts.get(group.id) ?? 0;
                  return (
                    <DropdownMenuItem
                      key={group.id}
                      onSelect={() => setGroupScope(group.id)}
                      className="items-start gap-3 py-2.5"
                    >
                      <span
                        className="mt-0.5 grid h-8 w-8 place-items-center rounded-xl text-base"
                        style={{ backgroundColor: color.soft }}
                      >
                        {group.emoji}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-[13px] font-semibold">
                          <span className="truncate">{group.name}</span>
                          {scope.type === "group" && scope.groupId === group.id && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-forest-600" />
                          )}
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          {memberCount} {memberCount === 1 ? "member" : "members"}
                        </span>
                      </span>
                    </DropdownMenuItem>
                  );
                })}
            </>
          )}

          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create a new space
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Invite someone
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <a href="/settings/" className="flex items-center gap-2">
              <Settings2 className="h-4 w-4" />
              Manage spaces & members
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CreateGroupDialog open={createOpen} onOpenChange={setCreateOpen} />
      <InviteDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        defaultGroupId={inviteTarget}
      />
    </>
  );
}
