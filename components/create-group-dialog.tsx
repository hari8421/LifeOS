"use client";

import * as React from "react";
import { Loader2, Plus, Sparkles } from "lucide-react";
import { GROUP_COLORS, GROUP_EMOJIS } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import { useCreateGroup } from "@/lib/workspace-hooks";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export function CreateGroupDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { groups, setGroupScope } = useScope();
  const createGroup = useCreateGroup();
  const pendingGroup = React.useRef<{ ids: Set<string>; name: string } | null>(null);
  const [name, setName] = React.useState("");
  const [emoji, setEmoji] = React.useState("🏡");
  const [color, setColor] = React.useState("sage");

  React.useEffect(() => {
    if (open) {
      setName("");
      setEmoji("🏡");
      setColor("sage");
    }
  }, [open]);

  React.useEffect(() => {
    const pending = pendingGroup.current;
    if (!pending) return;
    const created = groups.find(
      (group) => !pending.ids.has(group.id) && group.name === pending.name && !group.isPersonal,
    );
    if (created) {
      setGroupScope(created.id);
      pendingGroup.current = null;
    }
  }, [groups, setGroupScope]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    const trimmedName = name.trim();
    pendingGroup.current = {
      ids: new Set(groups.map((group) => group.id)),
      name: trimmedName,
    };
    try {
      await createGroup.mutateAsync({ name: trimmedName, emoji, color });
      onOpenChange(false);
    } catch {
      pendingGroup.current = null;
      // The mutation hook shows the error and preserves the entered name.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a new space</DialogTitle>
          <DialogDescription>
            A space keeps its own lists, meals, budget and people. We&apos;ll add a
            grocery list and a to-do list to get you started.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          <div className="flex items-center gap-3">
            <div
              className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl"
              style={{
                backgroundColor: GROUP_COLORS.find((item) => item.value === color)?.soft,
              }}
            >
              {emoji}
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="group-name">Space name</Label>
              <Input
                id="group-name"
                placeholder="e.g. Sunday supper club"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoFocus
                required
                maxLength={60}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Pick an icon</Label>
            <div className="flex flex-wrap gap-2">
              {GROUP_EMOJIS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEmoji(item)}
                  className={cn(
                    "grid h-10 w-10 place-items-center rounded-xl border text-lg transition-all",
                    emoji === item
                      ? "border-forest-500 bg-forest-50 shadow-sm"
                      : "border-border bg-card hover:border-forest-300",
                  )}
                  aria-label={`Use ${item} as the space icon`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Choose a colour</Label>
            <div className="flex flex-wrap gap-2.5">
              {GROUP_COLORS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setColor(item.value)}
                  className={cn(
                    "relative h-9 w-9 rounded-full transition-transform hover:scale-105",
                    color === item.value && "ring-2 ring-forest-900 ring-offset-2",
                  )}
                  style={{ backgroundColor: item.hex }}
                  aria-label={item.label}
                >
                  {color === item.value && (
                    <span className="absolute inset-0 grid place-items-center text-white">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createGroup.isPending || !name.trim()}>
              {createGroup.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Create space
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
