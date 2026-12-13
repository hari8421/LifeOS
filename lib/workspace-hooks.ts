"use client";

import * as React from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "./auth-context";
import { isLocalWorkspacePersistent, localRepo } from "./local-repo";
import { supabaseRepo } from "./supabase-repo";
import type {
  AddMemberManualInput,
  AddMemberManualResult,
  InviteInput,
  InviteResult,
  NewEventInput,
  NewItemInput,
  NewListInput,
  NewMealPlanInput,
  NewMealTemplateInput,
  NewReminderInput,
  NewTransactionInput,
  ProfilePatch,
  UpdateMemberRoleInput,
  WorkspaceRepo,
} from "./repository";
import type { GroupRole, ID, Workspace } from "./types";
import { isWorkspace } from "./utils";

export function workspaceQueryKey(mode: string, userId: string) {
  return ["workspace", mode, userId] as const;
}

export function useWorkspaceQuery() {
  const { mode, user } = useAuth();
  return useQuery<Workspace>({
    queryKey: workspaceQueryKey(mode, user?.id ?? "anonymous"),
    queryFn: () =>
      mode === "supabase"
        ? supabaseRepo.loadWorkspace(user!.id, {
            email: user!.email,
            name: user!.name,
          })
        : localRepo.loadWorkspace(user!.id, {
            email: user!.email,
            name: user!.name,
          }),
    enabled: Boolean(user) && mode !== "signed-out",
    staleTime: 30_000,
  });
}

export function useRepo(): WorkspaceRepo {
  const { mode } = useAuth();
  return mode === "supabase" ? supabaseRepo : localRepo;
}

interface MutationOptions<TArgs> {
  optimistic?: (workspace: Workspace, args: TArgs) => Workspace;
  successMessage?: string | ((args: TArgs) => string);
}

function useWorkspaceMutation<TArgs>(
  mutationFn: (repo: WorkspaceRepo, args: TArgs) => Promise<Workspace | void>,
  options: MutationOptions<TArgs> = {},
) {
  const repo = useRepo();
  const { mode, user } = useAuth();
  const queryClient = useQueryClient();
  const key = workspaceQueryKey(mode, user?.id ?? "anonymous");

  return useMutation<Workspace | void, Error, TArgs, { previous?: Workspace }>({
    mutationFn: (args) => mutationFn(repo, args),
    onMutate: options.optimistic
      ? async (args) => {
          await queryClient.cancelQueries({ queryKey: key });
          const previous = queryClient.getQueryData<Workspace>(key);
          if (previous) {
            queryClient.setQueryData(key, options.optimistic!(previous, args));
          }
          return { previous };
        }
      : undefined,
    onError: (error, _args, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error("Something didn't save", {
        description: error.message || "Please try again.",
      });
    },
    onSuccess: (result, args) => {
      if (isWorkspace(result)) queryClient.setQueryData(key, result);
      else queryClient.invalidateQueries({ queryKey: key });
      const sessionOnly = repo === localRepo && !isLocalWorkspacePersistent();
      if (sessionOnly) {
        toast.warning("Saved for this session only", {
          description: "Browser storage is unavailable. Enable site storage or connect Supabase to keep changes after closing.",
        });
        return;
      }
      if (options.successMessage) {
        const message =
          typeof options.successMessage === "function"
            ? options.successMessage(args)
            : options.successMessage;
        if (message) toast.success(message);
      }
    },
  });
}

export function useUpdateProfile() {
  return useWorkspaceMutation<ProfilePatch>(
    (repo, patch) => repo.updateProfile(patch),
    { successMessage: "Profile updated" },
  );
}

export function useChangePassword() {
  const { mode, user, changePassword } = useAuth();
  const queryClient = useQueryClient();
  const key = workspaceQueryKey(mode, user?.id ?? "anonymous");

  return useMutation<void, Error, string>({
    mutationFn: async (password) => {
      const result = await changePassword(password);
      if (result.error) throw new Error(result.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: key });
      toast.success("Password updated", {
        description: "Use the new password the next time you sign in.",
      });
    },
    onError: (error) => {
      const partialSuccess = error.message.startsWith("Your password was changed");
      toast.error(partialSuccess ? "Password changed with a warning" : "Could not update your password", {
        description: error.message || "Please try again.",
      });
    },
  });
}

export function useCreateGroup() {
  return useWorkspaceMutation<{ name: string; emoji: string; color: string }>(
    (repo, input) => repo.createGroup(input),
    { successMessage: "New space created" },
  );
}

export function useInviteMember() {
  const repo = useRepo();
  const { mode, user } = useAuth();
  const queryClient = useQueryClient();
  const key = workspaceQueryKey(mode, user?.id ?? "anonymous");

  return useMutation<InviteResult, Error, InviteInput>({
    mutationFn: (input) => repo.inviteMember(input),
    onSuccess: (result) => {
      if (result.workspace) queryClient.setQueryData(key, result.workspace);
      else queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (error) => {
      toast.error("Could not send the invite", {
        description: error.message,
      });
    },
  });
}

export function useAddMemberManual() {
  const repo = useRepo();
  const { mode, user } = useAuth();
  const queryClient = useQueryClient();
  const key = workspaceQueryKey(mode, user?.id ?? "anonymous");

  return useMutation<AddMemberManualResult, Error, AddMemberManualInput>({
    mutationFn: (input) => repo.addMemberManual(input),
    onSuccess: (result) => {
      if (result.workspace) queryClient.setQueryData(key, result.workspace);
      else queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (error) => {
      toast.error("Could not add that person", {
        description: error.message,
      });
    },
  });
}

export function useUpdateMemberRole() {
  return useWorkspaceMutation<UpdateMemberRoleInput>(
    (repo, input) => repo.updateMemberRole(input),
    { successMessage: "Member role updated" },
  );
}

export function useCreateList() {
  return useWorkspaceMutation<NewListInput>(
    (repo, input) => repo.createList(input),
    { successMessage: "List created" },
  );
}

export function useDeleteList() {
  return useWorkspaceMutation<ID>(
    (repo, listId) => repo.deleteList(listId),
    { successMessage: "List deleted" },
  );
}

export function useAddItem() {
  return useWorkspaceMutation<NewItemInput>(
    (repo, input) => repo.addItem(input),
    {
      optimistic: (workspace, input) => ({
        ...workspace,
        items: [
          ...workspace.items,
          {
            id: `optimistic-${Date.now()}`,
            listId: input.listId,
            name: input.name,
            category: input.category,
            quantity: input.quantity ?? null,
            unit: input.unit ?? null,
            notes: input.notes ?? null,
            checked: false,
            checkedBy: null,
            checkedAt: null,
            assignedTo: input.assignedTo ?? null,
            createdBy: workspace.profile.id,
            sortOrder: workspace.items.length,
            createdAt: new Date().toISOString(),
          },
        ],
      }),
      successMessage: (input) => `${input.name} added`,
    },
  );
}

export function useToggleItem() {
  return useWorkspaceMutation<{ itemId: ID; checked: boolean; userId: ID }>(
    (repo, input) => repo.toggleItem(input),
    {
      optimistic: (workspace, input) => ({
        ...workspace,
        items: workspace.items.map((item) =>
          item.id === input.itemId
            ? {
                ...item,
                checked: input.checked,
                checkedBy: input.checked ? input.userId : null,
                checkedAt: input.checked ? new Date().toISOString() : null,
              }
            : item,
        ),
      }),
    },
  );
}

export function useDeleteItem() {
  return useWorkspaceMutation<ID>((repo, itemId) => repo.deleteItem(itemId), {
    optimistic: (workspace, itemId) => ({
      ...workspace,
      items: workspace.items.filter((item) => item.id !== itemId),
    }),
    successMessage: "Item removed",
  });
}

export function useClearCompleted() {
  return useWorkspaceMutation<ID>((repo, listId) => repo.clearCompleted(listId), {
    optimistic: (workspace, listId) => ({
      ...workspace,
      items: workspace.items.filter((item) => !(item.listId === listId && item.checked)),
    }),
    successMessage: "Completed items cleared",
  });
}

export function useSaveMealPlan() {
  return useWorkspaceMutation<NewMealPlanInput>(
    (repo, input) => repo.saveMealPlan(input),
    { successMessage: "Meal saved" },
  );
}

export function useDeleteMealPlan() {
  return useWorkspaceMutation<ID>((repo, planId) => repo.deleteMealPlan(planId), {
    successMessage: "Meal removed",
  });
}

export function useSaveMealTemplate() {
  return useWorkspaceMutation<NewMealTemplateInput>(
    (repo, input) => repo.saveMealTemplate(input),
    { successMessage: "Template saved" },
  );
}

export function useDeleteMealTemplate() {
  return useWorkspaceMutation<ID>(
    (repo, templateId) => repo.deleteMealTemplate(templateId),
    { successMessage: "Template removed" },
  );
}

export function useSendIngredients() {
  const repo = useRepo();
  const { mode, user } = useAuth();
  const queryClient = useQueryClient();
  const key = workspaceQueryKey(mode, user?.id ?? "anonymous");

  return useMutation<
    { workspace?: Workspace; added: number; listId?: string },
    Error,
    { groupId: ID; ingredients: string[]; listId?: ID }
  >({
    mutationFn: (input) => repo.sendIngredientsToShoppingList(input),
    onSuccess: (result) => {
      if (result.workspace) queryClient.setQueryData(key, result.workspace);
      else queryClient.invalidateQueries({ queryKey: key });
      if (result.added > 0) {
        toast.success(`${result.added} ingredient${result.added === 1 ? "" : "s"} sent to the shopping list`);
      } else {
        toast.info("Everything was already on the list");
      }
    },
    onError: (error) => {
      toast.error("Could not send ingredients", { description: error.message });
    },
  });
}

export function useSaveTransaction() {
  return useWorkspaceMutation<NewTransactionInput>(
    (repo, input) => repo.saveTransaction(input),
    { successMessage: "Transaction saved" },
  );
}

export function useDeleteTransaction() {
  return useWorkspaceMutation<ID>(
    (repo, transactionId) => repo.deleteTransaction(transactionId),
    { successMessage: "Transaction deleted" },
  );
}

export function useSetBudget() {
  return useWorkspaceMutation<{ groupId: ID; month: string; amount: number }>(
    (repo, input) => repo.setBudget(input),
    { successMessage: "Budget updated" },
  );
}

export function useSaveEvent() {
  return useWorkspaceMutation<NewEventInput>(
    (repo, input) => repo.saveEvent(input),
    { successMessage: "Event added" },
  );
}

export function useDeleteEvent() {
  return useWorkspaceMutation<ID>((repo, eventId) => repo.deleteEvent(eventId), {
    successMessage: "Event removed",
  });
}

export function useAddChecklistItem() {
  return useWorkspaceMutation<{ eventId: ID; title: string }>(
    (repo, input) => repo.addChecklistItem(input),
  );
}

export function useToggleChecklistItem() {
  return useWorkspaceMutation<{ itemId: ID; done: boolean }>(
    (repo, input) => repo.toggleChecklistItem(input),
    {
      optimistic: (workspace, input) => ({
        ...workspace,
        checklist: workspace.checklist.map((item) =>
          item.id === input.itemId ? { ...item, done: input.done } : item,
        ),
      }),
    },
  );
}

export function useDeleteChecklistItem() {
  return useWorkspaceMutation<ID>(
    (repo, itemId) => repo.deleteChecklistItem(itemId),
    { successMessage: "Checklist item removed" },
  );
}

export function useCreateReminder() {
  return useWorkspaceMutation<NewReminderInput>(
    (repo, input) => repo.createReminder(input),
    { successMessage: "Reminder shared with the space" },
  );
}

export function useDeleteReminder() {
  return useWorkspaceMutation<ID>(
    (repo, reminderId) => repo.deleteReminder(reminderId),
    { successMessage: "Reminder deleted" },
  );
}

export function useResetDemo() {
  const { mode, user } = useAuth();
  const queryClient = useQueryClient();
  const key = workspaceQueryKey(mode, user?.id ?? "anonymous");

  return useMutation<Workspace, Error>({
    mutationFn: async () => localRepo.resetDemo!(),
    onSuccess: (workspace) => {
      queryClient.setQueryData(key, workspace);
      toast.success("Demo data restored");
    },
  });
}

export function useWorkspaceMutationResult<TArgs, TResult>(
  mutation: UseMutationResult<TResult, Error, TArgs>,
) {
  return mutation;
}

export function useInviteRoleOptions(): { value: GroupRole; label: string }[] {
  return [
    { value: "member", label: "Member" },
    { value: "admin", label: "Admin" },
  ];
}

export function useMemberName(userId?: string | null) {
  const { data } = useWorkspaceQuery();
  return React.useMemo(() => {
    if (!userId) return "Unassigned";
    return data?.members.find((member) => member.userId === userId)?.name ?? "Unknown";
  }, [data?.members, userId]);
}
