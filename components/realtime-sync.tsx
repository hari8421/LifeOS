"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase/client";
import { useWorkspaceQuery, workspaceQueryKey } from "@/lib/workspace-hooks";

/**
 * Subscribes to the rows this user can see and invalidates the workspace
 * query. Supabase RLS still protects the underlying data; filters keep the
 * subscriptions scoped to the user's groups, lists and events.
 */
export function RealtimeSync() {
  const { mode, user } = useAuth();
  const queryClient = useQueryClient();
  const { data: workspace } = useWorkspaceQuery();

  const groupIds = workspace?.groups.map((group) => group.id).join(",") ?? "";
  const listIds = workspace?.lists.map((list) => list.id).join(",") ?? "";
  const eventIds = workspace?.events.map((event) => event.id).join(",") ?? "";
  const transactionIds = workspace?.transactions.map((transaction) => transaction.id).join(",") ?? "";
  const profileIds = workspace
    ? Array.from(
        new Set(
          [workspace.profile.id, ...workspace.members.map((member) => member.userId)].filter(
            (id): id is string => Boolean(id),
          ),
        ),
      ).join(",")
    : "";

  React.useEffect(() => {
    if (mode !== "supabase" || !supabase || !user) return;

    let timeout: ReturnType<typeof setTimeout> | undefined;
    const invalidate = () => {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => {
        queryClient.invalidateQueries({
          queryKey: workspaceQueryKey(mode, user.id),
        });
      }, 250);
    };

    const channel = supabase.channel(`lifeos-sync-${user.id}`);

    // Membership grants can arrive before the new group is in our workspace.
    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "group_members",
        filter: `user_id=eq.${user.id}`,
      },
      invalidate,
    );

    if (profileIds) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "profiles",
          filter: `id=in.(${profileIds})`,
        },
        invalidate,
      );
    }

    const scopedTables: Array<[string, string, string | undefined]> = [
      ["groups", "id", groupIds],
      ["group_members", "group_id", groupIds],
      ["shopping_lists", "group_id", groupIds],
      ["meal_plans", "group_id", groupIds],
      ["meal_templates", "group_id", groupIds],
      ["budgets", "group_id", groupIds],
      ["transactions", "group_id", groupIds],
      ["events", "group_id", groupIds],
      ["reminders", "group_id", groupIds],
    ];

    scopedTables.forEach(([table, column, ids]) => {
      if (!ids) return;
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          filter: `${column}=in.(${ids})`,
        },
        invalidate,
      );
    });

    if (listIds) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "shopping_items",
          filter: `list_id=in.(${listIds})`,
        },
        invalidate,
      );
    }

    if (eventIds) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "event_checklist_items",
          filter: `event_id=in.(${eventIds})`,
        },
        invalidate,
      );
    }

    if (transactionIds) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "transaction_splits",
          filter: `transaction_id=in.(${transactionIds})`,
        },
        invalidate,
      );
    }

    channel.subscribe();

    return () => {
      if (timeout) clearTimeout(timeout);
      if (supabase) supabase.removeChannel(channel);
    };
  }, [groupIds, listIds, eventIds, transactionIds, profileIds, mode, queryClient, user]);

  return null;
}
