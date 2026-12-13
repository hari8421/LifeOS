"use client";

import * as React from "react";
import {
  Bell,
  Check,
  ChevronDown,
  CirclePlus,
  Layers3,
  ListChecks,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Share2,
  ShoppingBasket,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { InviteDialog } from "@/components/invite-dialog";
import { PageHeader } from "@/components/page-header";
import { ReminderDialog } from "@/components/reminder-dialog";
import { NewListDialog } from "@/components/shopping/new-list-dialog";
import { MemberStack, UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import {
  groupColorMeta,
  SHOPPING_CATEGORIES,
  shoppingCategoryMeta,
} from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import { openWhatsApp, shareOrCopyText } from "@/lib/share";
import {
  memberFor,
  scopeItems,
  scopeLists,
  scopeMembers,
  shoppingSummary,
} from "@/lib/selectors";
import type { ShoppingCategory, ShoppingItem, ShoppingList } from "@/lib/types";
import {
  useAddItem,
  useClearCompleted,
  useDeleteItem,
  useDeleteList,
  useToggleItem,
  useWorkspaceQuery,
} from "@/lib/workspace-hooks";
import { cn } from "@/lib/utils";

export default function ShoppingPage() {
  const { workspace, groups, scopeGroups, scope, scopeMembers: scopedMembers, label } = useScope();
  const { mode } = useAuth();
  const { isLoading, isError, error, refetch } = useWorkspaceQuery();
  const addItem = useAddItem();
  const toggleItem = useToggleItem();
  const deleteItem = useDeleteItem();
  const deleteList = useDeleteList();
  const clearCompleted = useClearCompleted();

  const [selectedListId, setSelectedListId] = React.useState("all");
  const [showCompleted, setShowCompleted] = React.useState(false);
  const [newListOpen, setNewListOpen] = React.useState(false);
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [deleteListId, setDeleteListId] = React.useState<string | null>(null);
  const [clearOpen, setClearOpen] = React.useState(false);
  const [clearing, setClearing] = React.useState(false);
  const [reminderOpen, setReminderOpen] = React.useState(false);

  const [itemName, setItemName] = React.useState("");
  const [quantity, setQuantity] = React.useState("");
  const [category, setCategory] = React.useState<ShoppingCategory>("produce");
  const [assignedTo, setAssignedTo] = React.useState("unassigned");
  const [composerListId, setComposerListId] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const composerRef = React.useRef<HTMLDivElement>(null);
  const searchTargetHandled = React.useRef(false);

  const groupIds = React.useMemo(
    () => new Set(scopeGroups.map((group) => group.id)),
    [scopeGroups],
  );
  const lists = React.useMemo(() => scopeLists(workspace, groupIds), [workspace, groupIds]);
  const allItems = React.useMemo(() => scopeItems(workspace, lists), [workspace, lists]);
  const selectedList = lists.find((list) => list.id === selectedListId);
  const reminderGroupId =
    selectedList?.groupId ??
    (scope.type === "group" ? scope.groupId : undefined) ??
    scopeGroups.find((group) => !group.isPersonal)?.id ??
    scopeGroups[0]?.id ??
    workspace?.groups[0]?.id;
  const reminderGroup = groups.find((group) => group.id === reminderGroupId);
  const displayItems = React.useMemo(
    () => (selectedList ? allItems.filter((item) => item.listId === selectedList.id) : allItems),
    [allItems, selectedList],
  );
  const summary = React.useMemo(() => shoppingSummary(displayItems), [displayItems]);
  const reminderItems = React.useMemo(() => {
    if (selectedList) return displayItems;
    const groupListIds = new Set(
      lists.filter((list) => list.groupId === reminderGroupId).map((list) => list.id),
    );
    return allItems.filter((item) => groupListIds.has(item.listId));
  }, [selectedList, displayItems, lists, allItems, reminderGroupId]);
  const pendingItems = React.useMemo(
    () =>
      displayItems
        .filter((item) => !item.checked)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [displayItems],
  );
  const completedItems = React.useMemo(
    () => displayItems.filter((item) => item.checked),
    [displayItems],
  );

  const categoryGroups = React.useMemo(
    () =>
      SHOPPING_CATEGORIES.map((meta) => ({
        meta,
        items: pendingItems.filter((item) => item.category === meta.value),
      })).filter((group) => group.items.length > 0),
    [pendingItems],
  );

  React.useEffect(() => {
    if (selectedListId !== "all" && !lists.some((list) => list.id === selectedListId)) {
      setSelectedListId("all");
    }
  }, [lists, selectedListId]);

  React.useEffect(() => {
    if (searchTargetHandled.current || !lists.length) return;
    const params = new URLSearchParams(window.location.search);
    const target = params.get("list");
    const targetItem = params.get("item");
    if (target && lists.some((list) => list.id === target)) setSelectedListId(target);
    const item = allItems.find((entry) => entry.id === targetItem);
    if (item) {
      if (item.checked) setShowCompleted(true);
      window.setTimeout(() => {
        document.querySelector(`[data-item-id="${CSS.escape(item.id)}"]`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 300);
    }
    searchTargetHandled.current = true;
  }, [lists, allItems]);

  React.useEffect(() => {
    if (selectedList) {
      if (composerListId !== selectedList.id) setComposerListId(selectedList.id);
      return;
    }
    if (!lists.some((list) => list.id === composerListId)) {
      setComposerListId(lists[0]?.id ?? "");
    }
  }, [selectedList, lists, composerListId]);

  const composerList = lists.find((list) => list.id === composerListId);
  const composerGroup = groups.find(
    (group) => group.id === (composerList?.groupId ?? selectedList?.groupId),
  );
  const composerMembers = React.useMemo(
    () =>
      (workspace?.members ?? []).filter(
        (member) =>
          member.groupId === composerGroup?.id &&
          member.status === "active" &&
          Boolean(member.userId),
      ),
    [workspace?.members, composerGroup?.id],
  );

  React.useEffect(() => {
    if (
      assignedTo !== "unassigned" &&
      !composerMembers.some((member) => member.userId === assignedTo)
    ) {
      setAssignedTo("unassigned");
    }
  }, [assignedTo, composerMembers]);

  const deleteTarget = lists.find((list) => list.id === deleteListId);
  const selectedGroup = groups.find((group) => group.id === selectedList?.groupId);
  const toolbarMembers = selectedGroup
    ? (workspace?.members ?? []).filter(
        (member) => member.groupId === selectedGroup.id && member.status === "active",
      )
    : scopedMembers;

  function focusComposer() {
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => inputRef.current?.focus(), 280);
  }

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    if (!itemName.trim() || !composerListId) return;
    await addItem.mutateAsync({
      listId: composerListId,
      name: itemName.trim(),
      category,
      quantity: quantity.trim() || undefined,
      assignedTo: assignedTo === "unassigned" ? null : assignedTo,
    });
    setItemName("");
    setQuantity("");
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function toggle(item: ShoppingItem, checked: boolean) {
    toggleItem.mutate({
      itemId: item.id,
      checked,
      userId: workspace?.profile.id ?? "",
    });
  }

  async function handleClearCompleted() {
    setClearing(true);
    try {
      if (selectedList) {
        await clearCompleted.mutateAsync(selectedList.id);
      } else {
        for (const list of lists) {
          await clearCompleted.mutateAsync(list.id);
        }
      }
      setClearOpen(false);
    } finally {
      setClearing(false);
    }
  }

  async function handleDeleteList() {
    if (!deleteListId) return;
    await deleteList.mutateAsync(deleteListId);
    setDeleteListId(null);
    setSelectedListId("all");
  }

  function shareContent() {
    const sharedLists = selectedList ? [selectedList] : lists;
    const sections = sharedLists.map((list) => {
      const group = groups.find((entry) => entry.id === list.groupId);
      const rows = allItems
        .filter((item) => item.listId === list.id)
        .sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name))
        .map((item) => {
          const quantity = [item.quantity, item.unit].filter(Boolean).join(" ");
          return `${item.checked ? "✓" : "○"} ${item.name}${quantity ? ` — ${quantity}` : ""}`;
        });
      return `${list.name}${group ? ` · ${group.name}` : ""}\n${rows.length ? rows.join("\n") : "No items yet"}`;
    });
    return { title: selectedList?.name ?? "LifeOS lists", text: sections.join("\n\n") };
  }

  function reminderText() {
    const openItems = reminderItems.filter((item) => !item.checked);
    const rows = openItems.slice(0, 6).map((item) => {
      const quantity = [item.quantity, item.unit].filter(Boolean).join(" ");
      return `• ${item.name}${quantity ? ` — ${quantity}` : ""}`;
    });
    if (openItems.length > rows.length) rows.push(`…and ${openItems.length - rows.length} more`);
    return `${openItems.length} open ${openItems.length === 1 ? "item" : "items"}\n${rows.join("\n") || "Everything is done."}`;
  }

  async function shareLists() {
    const content = shareContent();
    try {
      const result = await shareOrCopyText(content.title, content.text);
      if (result === "shared") toast.success("List shared");
      if (result === "copied") {
        toast.success("List copied", { description: "Ready to paste into a message or note." });
      }
    } catch {
      toast.error("Could not share the list", { description: "Please try again." });
    }
  }

  async function shareOnWhatsApp() {
    try {
      await openWhatsApp(shareContent().text);
    } catch (error) {
      toast.error("Could not open WhatsApp", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  }

  function pendingCount(listId: string) {
    return allItems.filter((item) => item.listId === listId && !item.checked).length;
  }

  if (isError && !workspace) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="max-w-md text-center">
          <p className="font-display text-2xl">Your lists didn&apos;t load.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {(error as Error)?.message ?? "Check your connection and try again."}
          </p>
          <Button className="mt-4" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading || !workspace) {
    return <ShoppingSkeleton />;
  }

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <span className="inline-flex items-center gap-1.5">
              <ListChecks className="h-3 w-3" />
              Lists & to-dos
            </span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{label}</span>
          </>
        }
        title={
          <>
            Everything worth <span className="text-forest-600">remembering</span>
          </>
        }
        description={
          scope.type === "all"
            ? "Groceries, chores and packing lists from every space — one calm, live checklist."
            : `Groceries, chores and packing lists for ${label}. Check things off and everyone sees it.`
        }
        actions={
          <>
            <Button variant="outline" onClick={() => setNewListOpen(true)}>
              <CirclePlus className="h-4 w-4" />
              New list
            </Button>
            <Button onClick={focusComposer} disabled={!lists.length}>
              <Plus className="h-4 w-4" />
              Add item
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card className="min-w-0 p-3 lg:sticky lg:top-[88px]">
          <div className="mb-2 flex items-center justify-between px-2 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Your lists
            </p>
            <span className="text-[10px] font-semibold text-muted-foreground">
              {lists.length}
            </span>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar lg:flex-col lg:overflow-visible lg:pb-0">
            <button
              onClick={() => setSelectedListId("all")}
              className={cn(
                "flex min-w-[160px] items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors lg:min-w-0 lg:w-full",
                selectedListId === "all"
                  ? "bg-forest-950 text-cream-100"
                  : "text-foreground hover:bg-cream-100",
              )}
            >
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                  selectedListId === "all" ? "bg-white/10" : "bg-forest-100 text-forest-700",
                )}
              >
                <Layers3 className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-semibold">All lists</span>
                <span
                  className={cn(
                    "block text-[9px] font-medium",
                    selectedListId === "all" ? "text-cream-300/55" : "text-muted-foreground",
                  )}
                >
                  {allItems.filter((item) => !item.checked).length} open items
                </span>
              </span>
            </button>

            {lists.map((list) => {
              const group = groups.find((entry) => entry.id === list.groupId);
              const color = groupColorMeta(list.color);
              const active = selectedListId === list.id;
              return (
                <button
                  key={list.id}
                  onClick={() => setSelectedListId(list.id)}
                  className={cn(
                    "flex min-w-[160px] items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors lg:min-w-0 lg:w-full",
                    active
                      ? "bg-forest-950 text-cream-100"
                      : "text-foreground hover:bg-cream-100",
                  )}
                >
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-base"
                    style={{ backgroundColor: active ? "rgba(255,255,255,0.1)" : color.soft }}
                  >
                    {list.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold">{list.name}</span>
                    <span
                      className={cn(
                        "block truncate text-[9px] font-medium",
                        active ? "text-cream-300/55" : "text-muted-foreground",
                      )}
                    >
                      {group?.name} · {list.kind === "todo" ? "To-do" : "Shopping"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "grid h-5 min-w-5 place-items-center rounded-full px-1 text-[9px] font-bold",
                      active
                        ? "bg-white/10 text-cream-100"
                        : "bg-cream-100 text-muted-foreground",
                    )}
                  >
                    {pendingCount(list.id)}
                  </span>
                </button>
              );
            })}

            <button
              onClick={() => setNewListOpen(true)}
              className="flex min-w-[160px] items-center justify-center gap-1.5 rounded-xl border border-dashed border-border px-3 py-2.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-forest-300 hover:text-forest-700 lg:min-w-0 lg:w-full"
            >
              <Plus className="h-3.5 w-3.5" />
              New list
            </button>
          </div>

          <div className="mt-3 hidden rounded-2xl bg-cream-50 p-3 lg:block">
            <div className="flex items-center gap-2 text-[10px] font-semibold text-forest-700">
              <Sparkles className="h-3 w-3 text-clay-500" />
              {mode === "supabase" ? "Live across devices" : "Ready offline"}
            </div>
            <p className="mt-1 text-[9px] leading-relaxed text-muted-foreground">
              {mode === "supabase"
                ? "Check-offs appear for everyone in this space in real time."
                : "Every change is saved on this device and syncs once Supabase is connected."}
            </p>
          </div>
        </Card>

        <div className="min-w-0 space-y-5">
          <Card className="p-4 sm:p-5" ref={composerRef}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                {selectedList ? (
                  <div
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl"
                    style={{
                      backgroundColor: groupColorMeta(selectedList.color).soft,
                    }}
                  >
                    {selectedList.emoji}
                  </div>
                ) : (
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-forest-100 text-forest-700">
                    <Layers3 className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-[1.55rem] leading-tight tracking-[-0.02em]">
                      {selectedList?.name ?? "All lists"}
                    </h2>
                    <Badge variant={selectedList?.kind === "todo" ? "warning" : "success"}>
                      {selectedList?.kind === "todo" ? "To-do" : selectedList ? "Shopping" : "Combined"}
                    </Badge>
                    {selectedList && scope.type === "all" && (
                      <span className="text-[10px] font-semibold text-muted-foreground">
                        {selectedGroup?.emoji} {selectedGroup?.name}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {summary.pending} open · {summary.completed} done
                    {selectedList ? "" : ` across ${lists.length} lists`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <MemberStack members={toolbarMembers} max={4} />
                <span
                  className={cn(
                    "hidden items-center gap-1.5 rounded-full px-2 py-1 text-[9px] font-bold sm:inline-flex",
                    mode === "supabase"
                      ? "bg-forest-50 text-forest-700"
                      : "bg-cream-100 text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      mode === "supabase" ? "bg-forest-500 animate-soft-pulse" : "bg-ochre-500",
                    )}
                  />
                  {mode === "supabase" ? "Live sync" : "Local"}
                </span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="List actions">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={focusComposer}>
                      <Plus className="h-4 w-4" />
                      Add an item
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setInviteOpen(true)}>
                      <UserPlus className="h-4 w-4" />
                      Invite members
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setNewListOpen(true)}>
                      <CirclePlus className="h-4 w-4" />
                      New list
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => setReminderOpen(true)}
                      disabled={!allItems.length}
                    >
                      <Bell className="h-4 w-4" />
                      Schedule reminder
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => void shareLists()}
                      disabled={!allItems.length}
                    >
                      <Share2 className="h-4 w-4" />
                      Share {selectedList ? "this list" : "all lists"}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => void shareOnWhatsApp()}
                      disabled={!allItems.length}
                    >
                      <MessageCircle className="h-4 w-4" />
                      Share on WhatsApp
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => setClearOpen(true)}
                      disabled={!completedItems.length}
                    >
                      <Check className="h-4 w-4" />
                      Clear completed
                    </DropdownMenuItem>
                    {selectedList && (
                      <DropdownMenuItem
                        onSelect={() => setDeleteListId(selectedList.id)}
                        className="text-clay-700 focus:text-clay-700"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete this list
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Progress
                value={summary.progress}
                className="h-1.5 flex-1 bg-cream-200"
                aria-label={selectedList ? `${selectedList.name} completion` : "List completion"}
              />
              <span className="w-9 text-right text-[10px] font-bold text-muted-foreground">
                {summary.progress}%
              </span>
            </div>

            {lists.length > 0 ? (
              <form
                onSubmit={handleAdd}
                className="mt-4 rounded-2xl border border-border bg-cream-50/60 p-2"
              >
                <div className="flex items-center gap-1.5">
                  <Input
                    ref={inputRef}
                    value={itemName}
                    onChange={(event) => setItemName(event.target.value)}
                    placeholder={
                      selectedList?.kind === "todo"
                        ? "Add a to-do, e.g. call the plumber…"
                        : "Add an item, e.g. paneer, milk, coriander…"
                    }
                    className="h-10 flex-1 border-0 bg-transparent px-2.5 text-[13px] shadow-none focus-visible:ring-0"
                    aria-label="New item name"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    className="shrink-0"
                    disabled={addItem.isPending || !itemName.trim() || !composerListId}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-1.5 border-t border-border/60 px-1 pt-2">
                  {selectedListId === "all" && lists.length > 1 && (
                    <Select
                      value={composerListId}
                      onValueChange={(value) => {
                        setComposerListId(value);
                        const list = lists.find((item) => item.id === value);
                        if (list?.kind === "todo") setCategory("other");
                      }}
                    >
                      <SelectTrigger className="h-8 w-auto min-w-[140px] gap-1 rounded-full border-0 bg-card px-2.5 text-[10px] font-semibold shadow-none">
                        <SelectValue placeholder="Choose list" />
                      </SelectTrigger>
                      <SelectContent>
                        {lists.map((list) => (
                          <SelectItem key={list.id} value={list.id}>
                            {list.emoji} {list.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  <Select
                    value={category}
                    onValueChange={(value) => setCategory(value as ShoppingCategory)}
                  >
                    <SelectTrigger className="h-8 w-auto gap-1 rounded-full border-0 bg-card px-2.5 text-[10px] font-semibold shadow-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SHOPPING_CATEGORIES.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.emoji} {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Input
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    placeholder="Qty"
                    className="h-8 w-20 rounded-full border-0 bg-card px-3 text-[10px] shadow-none"
                    aria-label="Quantity"
                  />

                  <Select value={assignedTo} onValueChange={setAssignedTo}>
                    <SelectTrigger className="h-8 w-auto min-w-[118px] gap-1 rounded-full border-0 bg-card px-2.5 text-[10px] font-semibold shadow-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Anyone</SelectItem>
                      {composerMembers.map((member) => (
                        <SelectItem key={member.id} value={member.userId!}>
                          {member.userId === workspace.profile.id ? "Me" : member.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </form>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-border bg-cream-50 p-4 text-center text-[11px] text-muted-foreground">
                Create a list to start adding items.
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            {categoryGroups.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={summary.completed ? Check : ShoppingBasket}
                  title={
                    !lists.length
                      ? "No lists in this space yet"
                      : summary.completed
                        ? "Everything is checked off"
                        : "This list is waiting for its first item"
                  }
                  description={
                    !lists.length
                      ? "Start with a grocery list or a shared to-do list."
                      : summary.completed
                        ? "Lovely. Add something new when you need to."
                        : "Use the box above to add milk, chores or anything else."
                  }
                  action={
                    !lists.length ? (
                      <Button onClick={() => setNewListOpen(true)}>
                        <CirclePlus className="h-4 w-4" /> Create a list
                      </Button>
                    ) : (
                      <Button variant="outline" onClick={focusComposer}>
                        <Plus className="h-4 w-4" /> Add an item
                      </Button>
                    )
                  }
                  className="border-0 bg-transparent"
                />
              </div>
            ) : (
              <div>
                {categoryGroups.map(({ meta, items }, groupIndex) => (
                  <section
                    key={meta.value}
                    className={cn(groupIndex > 0 && "border-t border-border/70")}
                  >
                    <div className="flex items-center gap-2.5 px-4 pb-1 pt-3.5 sm:px-5">
                      <span
                        className={cn(
                          "grid h-7 w-7 place-items-center rounded-lg text-[13px]",
                          meta.tint,
                        )}
                      >
                        {meta.emoji}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        {meta.label}
                      </span>
                      <span className="text-[9px] font-semibold text-muted-foreground/60">
                        {items.length}
                      </span>
                    </div>
                    <div className="px-2 pb-2 sm:px-3">
                      {items.map((item) => (
                        <ItemRow
                          key={item.id}
                          item={item}
                          list={lists.find((list) => list.id === item.listId)}
                          groupName={
                            scope.type === "all"
                              ? groups.find(
                                  (group) =>
                                    group.id ===
                                    lists.find((list) => list.id === item.listId)?.groupId,
                                )?.name
                              : undefined
                          }
                          assignee={memberFor(workspace, item.assignedTo)}
                          onToggle={(checked) => toggle(item, checked)}
                          onDelete={() => deleteItem.mutate(item.id)}
                          pending={toggleItem.isPending}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {completedItems.length > 0 && (
              <div className="border-t border-border/70">
                <button
                  onClick={() => setShowCompleted((value) => !value)}
                  className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-cream-50 sm:px-5"
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-forest-100 text-forest-700">
                    <Check className="h-3 w-3" />
                  </span>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    Completed ({completedItems.length})
                  </span>
                  <ChevronDown
                    className={cn(
                      "ml-auto h-4 w-4 text-muted-foreground transition-transform",
                      showCompleted && "rotate-180",
                    )}
                  />
                </button>
                {showCompleted && (
                  <div className="px-2 pb-3 sm:px-3">
                    {completedItems.map((item) => (
                      <ItemRow
                        key={item.id}
                        item={item}
                        list={lists.find((list) => list.id === item.listId)}
                        groupName={
                          scope.type === "all"
                            ? groups.find(
                                (group) =>
                                  group.id ===
                                  lists.find((list) => list.id === item.listId)?.groupId,
                              )?.name
                            : undefined
                        }
                        assignee={memberFor(workspace, item.assignedTo)}
                        onToggle={(checked) => toggle(item, checked)}
                        onDelete={() => deleteItem.mutate(item.id)}
                        pending={toggleItem.isPending}
                      />
                    ))}
                    <button
                      onClick={() => setClearOpen(true)}
                      className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-[10px] font-semibold text-muted-foreground transition-colors hover:bg-cream-100 hover:text-clay-700"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear completed
                    </button>
                  </div>
                )}
              </div>
            )}
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3 w-3 text-forest-600" />
              {summary.total - summary.pending} of {summary.total} done
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-clay-500" />
              Assigned items are visible to everyone in the space
            </span>
          </div>
        </div>
      </div>

      <ReminderDialog
        open={reminderOpen}
        onOpenChange={setReminderOpen}
        title={`Shopping reminder · ${selectedList?.name ?? reminderGroup?.name ?? "LifeOS lists"}`}
        body={reminderText()}
        groupId={reminderGroupId}
      />
      <NewListDialog
        open={newListOpen}
        onOpenChange={setNewListOpen}
        onCreated={(listId) => setSelectedListId(listId)}
      />
      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />
      <ConfirmDialog
        open={Boolean(deleteListId)}
        onOpenChange={(open) => {
          if (!open) setDeleteListId(null);
        }}
        title={`Delete “${deleteTarget?.name ?? "this list"}”?`}
        description="The list and every item in it will be removed for everyone in the space. This can't be undone."
        confirmLabel="Delete list"
        pending={deleteList.isPending}
        onConfirm={handleDeleteList}
      />
      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title="Clear completed items?"
        description={
          selectedList
            ? `This removes ${completedItems.length} checked-off item${completedItems.length === 1 ? "" : "s"} from ${selectedList.name}.`
            : `This removes ${completedItems.length} checked-off item${completedItems.length === 1 ? "" : "s"} across your visible lists.`
        }
        confirmLabel="Clear completed"
        pending={clearing || clearCompleted.isPending}
        onConfirm={handleClearCompleted}
      />
    </div>
  );
}

function ItemRow({
  item,
  list,
  groupName,
  assignee,
  onToggle,
  onDelete,
  pending,
}: {
  item: ShoppingItem;
  list?: ShoppingList;
  groupName?: string;
  assignee?: { id: string; name: string; avatarUrl?: string | null };
  onToggle: (checked: boolean) => void;
  onDelete: () => void;
  pending: boolean;
}) {
  return (
    <div
      data-item-id={item.id}
      className={cn(
        "group/item flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-cream-50",
        item.checked && "opacity-60",
      )}
    >
      <Checkbox
        checked={item.checked}
        onCheckedChange={(checked) => onToggle(Boolean(checked))}
        disabled={pending}
        className="mt-0.5"
        aria-label={`Mark ${item.name} ${item.checked ? "as not done" : "as done"}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span
            className={cn(
              "text-[13px] font-semibold leading-snug",
              item.checked && "line-through decoration-forest-400/60",
            )}
          >
            {item.name}
          </span>
          {item.quantity && (
            <span className="rounded-md bg-cream-100 px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">
              {item.quantity} {item.unit}
            </span>
          )}
          {groupName && (
            <span className="text-[9px] font-medium text-muted-foreground/70">{groupName}</span>
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[9px] font-medium text-muted-foreground">
          <span>{list?.emoji} {list?.name}</span>
          {item.notes && <span className="truncate">· {item.notes}</span>}
          {assignee && <span>· Assigned to {assignee.name.split(" ")[0]}</span>}
        </div>
      </div>
      {assignee && (
        <UserAvatar
          name={assignee.name}
          src={assignee.avatarUrl}
          className="mt-0.5 h-6 w-6"
        />
      )}
      <button
        onClick={onDelete}
        className="mt-0.5 rounded-full p-1.5 text-muted-foreground/60 opacity-60 transition-all hover:bg-clay-50 hover:text-clay-700 focus-visible:opacity-100 group-focus-within/item:opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100"
        aria-label={`Delete ${item.name}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function ShoppingSkeleton() {
  return (
    <div>
      <div className="space-y-3 pb-6">
        <Skeleton className="h-3 w-44" />
        <Skeleton className="h-10 w-96 max-w-full" />
        <Skeleton className="h-4 w-full max-w-lg" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Skeleton className="h-[430px] rounded-3xl" />
        <div className="space-y-5">
          <Skeleton className="h-[240px] rounded-3xl" />
          <Skeleton className="h-[380px] rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
