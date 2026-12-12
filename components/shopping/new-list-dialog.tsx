"use client";

import * as React from "react";
import { ListChecks, Loader2, Plus, ShoppingBasket } from "lucide-react";
import { GROUP_COLORS, LIST_EMOJIS } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import type { ListKind } from "@/lib/types";
import { useCreateList } from "@/lib/workspace-hooks";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

export function NewListDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (listId: string) => void;
}) {
  const { groups, activeGroup, personalGroup, workspace } = useScope();
  const createList = useCreateList();
  const pendingList = React.useRef<{ ids: Set<string>; groupId: string; name: string } | null>(null);
  const [name, setName] = React.useState("");
  const [groupId, setGroupId] = React.useState("");
  const [kind, setKind] = React.useState<ListKind>("shopping");
  const [emoji, setEmoji] = React.useState("🛒");
  const [color, setColor] = React.useState("sage");

  const defaultGroupId =
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id ??
    "";

  React.useEffect(() => {
    if (!open) return;
    setName("");
    setGroupId(defaultGroupId);
    setKind("shopping");
    setEmoji("🛒");
    setColor("sage");
  }, [open, defaultGroupId]);

  function chooseKind(next: ListKind) {
    setKind(next);
    setEmoji(next === "todo" ? "🧰" : "🛒");
    setColor(next === "todo" ? "ochre" : "sage");
  }

  React.useEffect(() => {
    const pending = pendingList.current;
    if (!pending) return;
    const created = (workspace?.lists ?? []).find(
      (list) =>
        !pending.ids.has(list.id) &&
        list.groupId === pending.groupId &&
        list.name === pending.name,
    );
    if (created) {
      onCreated?.(created.id);
      pendingList.current = null;
    }
  }, [workspace?.lists, onCreated]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !groupId) return;
    const trimmedName = name.trim();
    pendingList.current = {
      ids: new Set((workspace?.lists ?? []).map((list) => list.id)),
      groupId,
      name: trimmedName,
    };
    try {
      await createList.mutateAsync({ groupId, name: trimmedName, emoji, color, kind });
      onOpenChange(false);
    } catch {
      pendingList.current = null;
      // The mutation hook shows the error and preserves the entered name.
    }
  }

  const activeColor = GROUP_COLORS.find((item) => item.value === color) ?? GROUP_COLORS[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New list</DialogTitle>
          <DialogDescription>
            Keep groceries separate from chores, packing or party prep.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => chooseKind("shopping")}
              className={cn(
                "rounded-2xl border p-3.5 text-left transition-all",
                kind === "shopping"
                  ? "border-forest-400 bg-forest-50 shadow-sm"
                  : "border-border bg-card hover:border-forest-300",
              )}
            >
              <ShoppingBasket className="h-4 w-4 text-forest-700" />
              <p className="mt-2 text-[12px] font-bold">Shopping list</p>
              <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                Groceries, supplies, festive prep.
              </p>
            </button>
            <button
              type="button"
              onClick={() => chooseKind("todo")}
              className={cn(
                "rounded-2xl border p-3.5 text-left transition-all",
                kind === "todo"
                  ? "border-forest-400 bg-forest-50 shadow-sm"
                  : "border-border bg-card hover:border-forest-300",
              )}
            >
              <ListChecks className="h-4 w-4 text-ochre-700" />
              <p className="mt-2 text-[12px] font-bold">To-do list</p>
              <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                Chores, errands and shared tasks.
              </p>
            </button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="list-name">List name</Label>
            <div className="flex items-center gap-2.5">
              <div
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl"
                style={{ backgroundColor: activeColor.soft }}
              >
                {emoji}
              </div>
              <Input
                id="list-name"
                placeholder={kind === "todo" ? "Home maintenance" : "Weekly groceries"}
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoFocus
                required
                maxLength={60}
              />
            </div>
          </div>

          {groups.length > 1 && (
            <div className="space-y-2">
              <Label>Space</Label>
              <Select value={groupId} onValueChange={setGroupId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a space" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.emoji} {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Icon</Label>
            <div className="flex flex-wrap gap-1.5">
              {LIST_EMOJIS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  className={cn(
                    "grid h-9 w-9 place-items-center rounded-xl border text-base transition-all",
                    emoji === item
                      ? "border-forest-500 bg-forest-50"
                      : "border-border bg-card hover:border-forest-300",
                  )}
                  aria-label={`Use ${item} as the list icon`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Colour</Label>
            <div className="flex gap-2">
              {GROUP_COLORS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setColor(item.value)}
                  className={cn(
                    "h-8 w-8 rounded-full transition-transform hover:scale-105",
                    color === item.value && "ring-2 ring-forest-900 ring-offset-2",
                  )}
                  style={{ backgroundColor: item.hex }}
                  aria-label={item.label}
                />
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createList.isPending || !name.trim() || !groupId}
            >
              {createList.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Create list
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
