"use client";

import * as React from "react";
import {
  BookmarkPlus,
  Loader2,
  ShoppingBasket,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { MEAL_EMOJIS, MEAL_TYPES, mealTypeMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import type { MealPlan, MealTemplate, MealType } from "@/lib/types";
import {
  useDeleteMealPlan,
  useSaveMealPlan,
  useSaveMealTemplate,
  useSendIngredients,
} from "@/lib/workspace-hooks";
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
import { Textarea } from "../ui/textarea";

export interface MealDialogTarget {
  date: string;
  mealType: MealType;
  groupId?: string;
  plan?: MealPlan;
  template?: MealTemplate;
}

export function MealDialog({
  target,
  onClose,
}: {
  target: MealDialogTarget | null;
  onClose: () => void;
}) {
  const { groups, personalGroup, activeGroup, workspace } = useScope();
  const saveMeal = useSaveMealPlan();
  const saveTemplate = useSaveMealTemplate();
  const deleteMeal = useDeleteMealPlan();
  const sendIngredients = useSendIngredients();

  const defaultGroupId =
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id ??
    "";

  const [groupId, setGroupId] = React.useState(defaultGroupId);
  const [date, setDate] = React.useState(target?.date ?? "");
  const [mealType, setMealType] = React.useState<MealType>("dinner");
  const [title, setTitle] = React.useState("");
  const [emoji, setEmoji] = React.useState("🍲");
  const [ingredients, setIngredients] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [saveAsTemplate, setSaveAsTemplate] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const plan = target?.plan;
  const template = target?.template;
  const open = Boolean(target);

  React.useEffect(() => {
    if (!target) return;
    setGroupId(
      target.plan?.groupId ?? target.template?.groupId ?? target.groupId ?? defaultGroupId,
    );
    setDate(target.plan?.date ?? target.date);
    setMealType(target.plan?.mealType ?? target.template?.defaultMealType ?? target.mealType);
    setTitle(target.plan?.title ?? target.template?.name ?? "");
    setEmoji(target.plan?.emoji ?? target.template?.emoji ?? "🍲");
    setIngredients(
      (target.plan?.ingredients ?? target.template?.ingredients ?? []).join(", "),
    );
    setNotes(target.plan?.notes ?? "");
    setSaveAsTemplate(false);
    setConfirmDelete(false);
  }, [target, defaultGroupId]);

  const parsedIngredients = React.useMemo(
    () =>
      ingredients
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean),
    [ingredients],
  );

  const group = groups.find((entry) => entry.id === groupId);
  const meta = mealTypeMeta(mealType);
  const pending = saveMeal.isPending || saveTemplate.isPending;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !groupId) return;
    const conflict = workspace?.mealPlans.find(
      (existing) =>
        existing.id !== plan?.id &&
        existing.groupId === groupId &&
        existing.date === date &&
        existing.mealType === mealType,
    );
    if (conflict) {
      toast.error("That meal slot is already planned", {
        description: `${conflict.title} is already scheduled. Choose another day or meal, or edit it instead.`,
      });
      return;
    }
    try {
      await saveMeal.mutateAsync({
        id: plan?.id,
        groupId,
        date,
        mealType,
        title: title.trim(),
        emoji,
        ingredients: parsedIngredients,
        notes: notes.trim() || undefined,
        templateId: template?.id ?? plan?.templateId ?? null,
      });
    } catch {
      // The meal was not saved, so the form can safely be retried.
      return;
    }

    if (saveAsTemplate) {
      try {
        await saveTemplate.mutateAsync({
          groupId,
          name: title.trim(),
          emoji,
          defaultMealType: mealType,
          ingredients: parsedIngredients,
        });
      } catch {
        // The meal is already saved; close rather than arming a duplicate retry.
        onClose();
        return;
      }
    }
    onClose();
  }

  async function handleSendIngredients() {
    if (!groupId || !parsedIngredients.length) return;
    await sendIngredients.mutateAsync({
      groupId,
      ingredients: parsedIngredients,
    });
  }

  async function handleDelete() {
    if (!plan) return;
    await deleteMeal.mutateAsync(plan.id);
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {plan ? "Edit this meal" : template ? `Plan “${template.name}”` : "Plan a meal"}
          </DialogTitle>
          <DialogDescription>
            {group ? `This meal belongs to ${group.name}.` : "Pick a space for this meal."}{" "}
            Everyone in the space can see it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="flex items-start gap-3">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-cream-100 text-3xl">
              {emoji}
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="meal-title">What&apos;s cooking?</Label>
              <Input
                id="meal-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Paneer bhurji with roti"
                autoFocus
                required
                maxLength={80}
              />
              <div className="flex flex-wrap gap-1">
                {MEAL_EMOJIS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setEmoji(item)}
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-lg border text-sm transition-all",
                      emoji === item
                        ? "border-forest-400 bg-forest-50"
                        : "border-transparent hover:border-border hover:bg-cream-50",
                    )}
                    aria-label={`Use ${item} as the meal icon`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Day</Label>
              <Input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Meal</Label>
              <Select value={mealType} onValueChange={(value) => setMealType(value as MealType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEAL_TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.emoji} {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Space</Label>
              <Select value={groupId} onValueChange={setGroupId} disabled={Boolean(plan)}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.emoji} {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="meal-ingredients">Ingredients</Label>
            <Textarea
              id="meal-ingredients"
              value={ingredients}
              onChange={(event) => setIngredients(event.target.value)}
              placeholder="Paneer, onion, tomato, capsicum, garam masala…"
              className="min-h-[84px]"
            />
            <p className="text-[10px] text-muted-foreground">
              Separate with commas. {parsedIngredients.length} ingredient
              {parsedIngredients.length === 1 ? "" : "s"} ready for the shopping list.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="meal-notes">Notes (optional)</Label>
            <Input
              id="meal-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Double the masala, no onion for Amma…"
            />
          </div>

          {!plan && (
            <button
              type="button"
              onClick={() => setSaveAsTemplate((value) => !value)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-2xl border p-3 text-left transition-colors",
                saveAsTemplate
                  ? "border-forest-300 bg-forest-50"
                  : "border-border bg-cream-50/60 hover:border-forest-200",
              )}
            >
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-card text-forest-700 shadow-sm">
                <BookmarkPlus className="h-4 w-4" />
              </span>
              <span className="flex-1">
                <span className="block text-[12px] font-semibold">Save to meal ideas</span>
                <span className="block text-[10px] text-muted-foreground">
                  Reuse this meal another week in one tap.
                </span>
              </span>
              <span
                className={cn(
                  "h-5 w-9 rounded-full p-0.5 transition-colors",
                  saveAsTemplate ? "bg-forest-600" : "bg-cream-200",
                )}
              >
                <span
                  className={cn(
                    "block h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                    saveAsTemplate && "translate-x-4",
                  )}
                />
              </span>
            </button>
          )}

          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-cream-50 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-forest-800">
              <Sparkles className="h-3.5 w-3.5 text-clay-500" />
              {meta.label} · {date || "Pick a day"}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto h-8"
              onClick={() => void handleSendIngredients()}
              disabled={
                sendIngredients.isPending || parsedIngredients.length === 0 || !groupId
              }
            >
              {sendIngredients.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShoppingBasket className="h-3.5 w-3.5" />
              )}
              Send ingredients
            </Button>
          </div>

          {confirmDelete && plan && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-clay-200 bg-clay-50 p-3">
              <p className="flex-1 text-[11px] font-medium text-clay-800">
                Remove {plan.title} from {plan.date}?
              </p>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => void handleDelete()}
                disabled={deleteMeal.isPending}
              >
                {deleteMeal.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Remove
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDelete(false)}
              >
                Keep
              </Button>
            </div>
          )}

          <DialogFooter className="pt-1">
            {plan && !confirmDelete && (
              <Button
                type="button"
                variant="ghost"
                className="mr-auto text-clay-700 hover:bg-clay-50 hover:text-clay-800"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !title.trim() || !groupId}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {plan ? "Save changes" : "Plan this meal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TemplateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { groups, activeGroup, personalGroup } = useScope();
  const saveTemplate = useSaveMealTemplate();
  const defaultGroupId =
    activeGroup?.id ??
    personalGroup?.id ??
    groups.find((group) => !group.isPersonal)?.id ??
    groups[0]?.id ??
    "";
  const [groupId, setGroupId] = React.useState(defaultGroupId);
  const [name, setName] = React.useState("");
  const [emoji, setEmoji] = React.useState("🍲");
  const [mealType, setMealType] = React.useState<MealType>("dinner");
  const [ingredients, setIngredients] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    setGroupId(defaultGroupId);
    setName("");
    setEmoji("🍲");
    setMealType("dinner");
    setIngredients("");
  }, [open, defaultGroupId]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !groupId) return;
    await saveTemplate.mutateAsync({
      groupId,
      name: name.trim(),
      emoji,
      defaultMealType: mealType,
      ingredients: ingredients
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean),
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New meal idea</DialogTitle>
          <DialogDescription>
            Keep the dishes you cook often ready to drop into any week.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="flex items-center gap-3">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-cream-100 text-2xl">
              {emoji}
            </div>
            <div className="flex-1 space-y-2">
              <Label htmlFor="template-name">Meal name</Label>
              <Input
                id="template-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Sunday chicken biryani"
                autoFocus
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {MEAL_EMOJIS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setEmoji(item)}
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-lg border text-sm transition-all",
                  emoji === item
                    ? "border-forest-400 bg-forest-50"
                    : "border-transparent hover:border-border hover:bg-cream-50",
                )}
                aria-label={`Use ${item}`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Usually eaten at</Label>
              <Select value={mealType} onValueChange={(value) => setMealType(value as MealType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEAL_TYPES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.emoji} {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Space</Label>
              <Select value={groupId} onValueChange={setGroupId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.emoji} {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="template-ingredients">Ingredients</Label>
            <Textarea
              id="template-ingredients"
              value={ingredients}
              onChange={(event) => setIngredients(event.target.value)}
              placeholder="Basmati rice, chicken, yoghurt, saffron, fried onions…"
              className="min-h-[80px]"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveTemplate.isPending || !name.trim() || !groupId}>
              {saveTemplate.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save idea
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
