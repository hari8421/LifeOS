"use client";

import * as React from "react";
import type { Group, GroupMember, Scope, Workspace } from "./types";
import { useWorkspaceQuery } from "./workspace-hooks";

const SCOPE_KEY = "lifeos.scope.v1";

interface ScopeContextValue {
  scope: Scope;
  workspace?: Workspace;
  groups: Group[];
  scopeGroups: Group[];
  scopeMembers: GroupMember[];
  personalGroup?: Group;
  activeGroup?: Group;
  label: string;
  description: string;
  isCombined: boolean;
  matchesGroup: (groupId: string) => boolean;
  setScope: (scope: Scope) => void;
  setGroupScope: (groupId: string) => void;
  resetToAll: () => void;
}

const ScopeContext = React.createContext<ScopeContextValue | null>(null);

function scopeToKey(scope: Scope) {
  if (scope.type === "all") return "all";
  if (scope.type === "personal") return "personal";
  return `group:${scope.groupId}`;
}

function keyToScope(value: string): Scope {
  if (value === "personal") return { type: "personal" };
  if (value.startsWith("group:")) return { type: "group", groupId: value.slice(6) };
  return { type: "all" };
}

export function ScopeProvider({ children }: { children: React.ReactNode }) {
  const { data: workspace } = useWorkspaceQuery();
  const [scope, setScopeState] = React.useState<Scope>({ type: "all" });
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SCOPE_KEY);
      if (stored) setScopeState(keyToScope(stored));
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  const groups = React.useMemo(() => workspace?.groups ?? [], [workspace?.groups]);
  const personalGroup = React.useMemo(
    () => groups.find((group) => group.isPersonal) ?? groups.find((group) => group.name === "Personal"),
    [groups],
  );

  // If the selected group disappears (left/deleted), gracefully fall back.
  React.useEffect(() => {
    if (!hydrated || !groups.length) return;
    if (scope.type === "group" && !groups.some((group) => group.id === scope.groupId)) {
      setScopeState({ type: "all" });
    }
    if (scope.type === "personal" && !personalGroup) {
      setScopeState({ type: "all" });
    }
  }, [groups, hydrated, personalGroup, scope]);

  const scopeGroups = React.useMemo(() => {
    if (scope.type === "all") return groups;
    if (scope.type === "personal") return personalGroup ? [personalGroup] : [];
    return groups.filter((group) => group.id === scope.groupId);
  }, [groups, personalGroup, scope]);

  const groupIds = React.useMemo(() => new Set(scopeGroups.map((group) => group.id)), [scopeGroups]);

  const scopeMembers = React.useMemo(
    () => (workspace?.members ?? []).filter((member) => groupIds.has(member.groupId)),
    [groupIds, workspace?.members],
  );

  const activeGroup =
    scope.type === "group"
      ? groups.find((group) => group.id === scope.groupId)
      : scope.type === "personal"
        ? personalGroup
        : undefined;

  const setScope = React.useCallback((next: Scope) => {
    setScopeState(next);
    try {
      window.localStorage.setItem(SCOPE_KEY, scopeToKey(next));
    } catch {
      // ignore
    }
  }, []);

  const setGroupScope = React.useCallback(
    (groupId: string) => setScope({ type: "group", groupId }),
    [setScope],
  );

  const label =
    scope.type === "all" ? "All spaces" : scope.type === "personal" ? "Personal" : activeGroup?.name ?? "Space";

  const description =
    scope.type === "all"
      ? `${groups.length} ${groups.length === 1 ? "space" : "spaces"} · ${scopeMembers.length} people`
      : scope.type === "personal"
        ? "Your private space"
        : `${scopeMembers.length} ${scopeMembers.length === 1 ? "member" : "members"}`;

  const value: ScopeContextValue = {
    scope,
    workspace,
    groups,
    scopeGroups,
    scopeMembers,
    personalGroup,
    activeGroup,
    label,
    description,
    isCombined: scope.type === "all",
    matchesGroup: (groupId) => groupIds.has(groupId),
    setScope,
    setGroupScope,
    resetToAll: () => setScope({ type: "all" }),
  };

  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}

export function useScope() {
  const context = React.useContext(ScopeContext);
  if (!context) throw new Error("useScope must be used inside ScopeProvider");
  return context;
}
