"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Cloud,
  Copy,
  Database,
  Globe2,
  KeyRound,
  Layers3,
  Loader2,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CreateGroupDialog } from "@/components/create-group-dialog";
import { InviteDialog } from "@/components/invite-dialog";
import { PageHeader } from "@/components/page-header";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/lib/auth-context";
import { CURRENCIES, formatCurrency } from "@/lib/currency";
import { MEMBER_ROLE_LABELS, groupColorMeta } from "@/lib/meta";
import { useScope } from "@/lib/scope-context";
import type { GroupRole } from "@/lib/types";
import {
  useChangePassword,
  useResetDemo,
  useUpdateMemberRole,
  useUpdateProfile,
} from "@/lib/workspace-hooks";
import { appBaseUrl, cn } from "@/lib/utils";
const ENV_TEMPLATE = `NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=https://your-domain.com`;

function supabaseHost(value: string) {
  try {
    return new URL(value).host;
  } catch {
    return value;
  }
}

export default function SettingsPage() {
  const { workspace, groups, personalGroup, setScope, setGroupScope } = useScope();
  const {
    mode,
    configured,
    user,
    demoPreview,
    leaveDemo,
    signOut,
  } = useAuth();
  const updateProfile = useUpdateProfile();
  const updateMemberRole = useUpdateMemberRole();
  const changePassword = useChangePassword();
  const resetDemo = useResetDemo();

  const profile = workspace?.profile;
  const [name, setName] = React.useState(profile?.name ?? "");
  const [phone, setPhone] = React.useState(profile?.phone ?? "");
  const [currency, setCurrency] = React.useState(profile?.currency ?? "INR");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteGroupId, setInviteGroupId] = React.useState<string | undefined>();
  const [inviteTab, setInviteTab] = React.useState<"email" | "manual">("email");
  const [createOpen, setCreateOpen] = React.useState(false);
  const [resetOpen, setResetOpen] = React.useState(false);
  const [copiedEnv, setCopiedEnv] = React.useState(false);

  React.useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setPhone(profile.phone ?? "");
    setCurrency(profile.currency);
  }, [profile]);

  if (!workspace || !profile) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-5 w-5 animate-spin text-forest-500" />
      </div>
    );
  }

  const activeMembers = workspace.members.filter((member) => member.status === "active");
  const pendingMembers = workspace.members.filter((member) => member.status === "invited");
  const peopleCount = new Set(
    activeMembers.map((member) => member.userId).filter(Boolean),
  ).size;
  const currentMembership = workspace.members.find(
    (member) => member.userId === profile.id && member.status === "active",
  );
  const profileDirty =
    name.trim() !== profile.name ||
    phone.trim() !== (profile.phone ?? "") ||
    currency !== profile.currency;

  async function handleProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    await updateProfile.mutateAsync({
      name: name.trim(),
      phone: phone.trim() || null,
      currency,
    });
  }

  async function handlePasswordChange(event: React.FormEvent) {
    event.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password too short", {
        description: "Use at least 8 characters.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match", {
        description: "Type the same new password in both fields.",
      });
      return;
    }
    try {
      await changePassword.mutateAsync(newPassword);
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      // The hook shows the error toast.
    }
  }

  async function copyEnv() {
    try {
      await navigator.clipboard.writeText(ENV_TEMPLATE);
      setCopiedEnv(true);
      toast.success("Environment template copied");
      window.setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      toast.error("Could not copy the template");
    }
  }

  async function copyInviteLink(token?: string) {
    if (!token) return;
    const link = `${appBaseUrl()}/join/?token=${token}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Invite link copied", {
        description: "Send it to the person you invited.",
      });
    } catch {
      toast.error("Could not copy the link");
    }
  }

  function openInvite(groupId?: string, tab: "email" | "manual" = "email") {
    setInviteGroupId(groupId);
    setInviteTab(tab);
    setInviteOpen(true);
  }

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3 w-3" />
              Settings
            </span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{mode === "supabase" ? "Synced with Supabase" : "On this device"}</span>
          </>
        }
        title={
          <>
            Your corner of <span className="text-forest-600">LifeOS</span>
          </>
        }
        description="Who you are, who you plan with, and how your data is kept. No dark patterns, no hidden switches."
        actions={
          <>
            <Button variant="outline" onClick={() => openInvite()}>
              <UserPlus className="h-4 w-4" />
              Invite someone
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New space
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Card className="p-5" id="profile">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  About you
                </p>
                <h2 className="mt-1 font-display text-2xl leading-tight tracking-[-0.02em]">
                  Your profile
                </h2>
              </div>
              <UserAvatar
                name={name || profile.name}
                src={profile.avatarUrl}
                className="h-12 w-12"
              />
            </div>

            <form onSubmit={handleProfile} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">Display name</Label>
                  <Input
                    id="profile-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your name"
                    required
                    maxLength={60}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-email">Email</Label>
                  <Input
                    id="profile-email"
                    value={profile.email}
                    readOnly
                    disabled
                    className="bg-cream-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-phone">Mobile</Label>
                  <Input
                    id="profile-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="+91 98765 43210"
                    maxLength={32}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Preferred currency</Label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((item) => (
                        <SelectItem key={item.code} value={item.code}>
                          {item.symbol} {item.code} · {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Preview</Label>
                  <div className="flex h-10 items-center rounded-xl border border-border bg-cream-50 px-3 text-[13px] font-semibold text-forest-950">
                    {formatCurrency(12500, currency)}
                    <span className="ml-2 text-[10px] font-medium text-muted-foreground">
                      for a month of groceries
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <p className="text-[10px] text-muted-foreground">
                  Your name appears on lists, splits and checklists in every space.
                </p>
                <Button
                  type="submit"
                  disabled={updateProfile.isPending || !profileDirty || !name.trim()}
                >
                  {updateProfile.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  Save changes
                </Button>
              </div>
            </form>
          </Card>

          {mode === "supabase" && (
            <Card className="p-5" id="password">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    Account security
                  </p>
                  <h2 className="mt-1 font-display text-2xl leading-tight tracking-[-0.02em]">
                    Password
                  </h2>
                </div>
                <Badge variant={profile.mustChangePassword ? "warning" : "outline"}>
                  {profile.mustChangePassword ? "Temporary password" : "Account password"}
                </Badge>
              </div>

              {profile.mustChangePassword && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-ochre-200 bg-ochre-50 px-3 py-2.5 text-[11px] leading-relaxed text-ochre-900">
                  <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    You signed in with a temporary password. Choose a new one now — it only
                    takes a moment.
                  </span>
                </div>
              )}

              <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="new-password">New password</Label>
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder="At least 8 characters"
                      minLength={8}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirm password</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Type it again"
                      minLength={8}
                      required
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    At least 8 characters. You&apos;ll use this the next time you sign in.
                  </p>
                  <Button
                    type="submit"
                    disabled={
                      changePassword.isPending ||
                      newPassword.length < 8 ||
                      confirmPassword.length < 8
                    }
                  >
                    {changePassword.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <KeyRound className="h-4 w-4" />
                    )}
                    Update password
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <Card className="p-5" id="spaces">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Who you plan with
                </p>
                <h2 className="mt-1 font-display text-2xl leading-tight tracking-[-0.02em]">
                  Spaces & members
                </h2>
              </div>
              <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Create space
              </Button>
            </div>

            <div className="mt-4 space-y-3">
              {groups.map((group) => {
                const color = groupColorMeta(group.color);
                const members = workspace.members.filter(
                  (member) => member.groupId === group.id,
                );
                const active = members.filter((member) => member.status === "active");
                const pending = members.filter((member) => member.status === "invited");
                const mine = members.find((member) => member.userId === profile.id);
                const canManageRoles =
                  mine?.status === "active" && (mine.role === "owner" || mine.role === "admin");
                return (
                  <div
                    key={group.id}
                    className="overflow-hidden rounded-2xl border border-border/70"
                  >
                    <div
                      className="flex flex-wrap items-center gap-3 p-3.5"
                      style={{ backgroundColor: `${color.soft}66` }}
                    >
                      <span
                        className="grid h-10 w-10 place-items-center rounded-xl text-xl shadow-sm"
                        style={{ backgroundColor: color.soft }}
                      >
                        {group.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-[13px] font-bold">{group.name}</p>
                          {group.isPersonal && <Badge variant="muted">Private</Badge>}
                          {mine && (
                            <Badge variant={mine.role === "owner" ? "success" : "outline"}>
                              {MEMBER_ROLE_LABELS[mine.role]}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          {active.length} member{active.length === 1 ? "" : "s"}
                          {pending.length
                            ? ` · ${pending.length} pending invite${pending.length === 1 ? "" : "s"}`
                            : ""}
                          {group.description ? ` · ${group.description}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {!group.isPersonal && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 bg-card/70"
                              onClick={() => openInvite(group.id)}
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Invite
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8"
                              onClick={() => openInvite(group.id, "manual")}
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              Add manually
                            </Button>
                          </>
                        )}
                        <Button asChild variant="ghost" size="sm" className="h-8">
                          <Link
                            href="/"
                            onClick={() => {
                              if (group.isPersonal) setScope({ type: "personal" });
                              else setGroupScope(group.id);
                            }}
                          >
                            Open
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </div>

                    <div className="divide-y divide-border/50 bg-card">
                      {members.map((member) => {
                        const isMe = member.userId === profile.id;
                        return (
                          <div
                            key={member.id}
                            className="flex items-center gap-2.5 px-3.5 py-2.5"
                          >
                            <UserAvatar
                              name={member.name}
                              src={member.avatarUrl}
                              className="h-7 w-7"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[11px] font-semibold">
                                {member.name}
                                {isMe && (
                                  <span className="ml-1.5 text-[9px] font-bold uppercase tracking-wider text-forest-600">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-[9px] text-muted-foreground">
                                {member.email || "No email yet"}
                                {member.phone ? ` · ${member.phone}` : ""}
                              </p>
                            </div>
                            {member.status === "invited" && (
                              <Badge variant="warning">Pending</Badge>
                            )}
                            {member.role === "owner" ? (
                              <span className="text-[9px] font-semibold text-forest-600">
                                {MEMBER_ROLE_LABELS.owner}
                              </span>
                            ) : canManageRoles && !isMe ? (
                              <Select
                                value={member.role}
                                onValueChange={(role) =>
                                  updateMemberRole.mutate({
                                    memberId: member.id,
                                    role: role as GroupRole,
                                  })
                                }
                                disabled={updateMemberRole.isPending}
                              >
                                <SelectTrigger
                                  className="h-7 w-[86px] rounded-full border-border/70 bg-card px-2 text-[10px] font-semibold"
                                  aria-label={`Role for ${member.name}`}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent align="end">
                                  <SelectItem value="member">
                                    {MEMBER_ROLE_LABELS.member}
                                  </SelectItem>
                                  <SelectItem value="admin">
                                    {MEMBER_ROLE_LABELS.admin}
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <span className="text-[9px] font-semibold text-muted-foreground">
                                {MEMBER_ROLE_LABELS[member.role]}
                              </span>
                            )}
                            {member.status === "invited" && member.inviteToken && (
                              <button
                                onClick={() => void copyInviteLink(member.inviteToken)}
                                className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-cream-100 hover:text-forest-700"
                                aria-label={`Copy invite link for ${member.name}`}
                                title="Copy invite link"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {pendingMembers.length > 0 && (
              <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-cream-50 px-3 py-2.5 text-[10px] leading-relaxed text-muted-foreground">
                <Mail className="mt-0.5 h-3 w-3 shrink-0 text-clay-500" />
                {pendingMembers.length} invitation{pendingMembers.length === 1 ? "" : "s"}{" "}
                waiting. They join automatically when they sign up with the invited email, or
                you can share the link.
              </p>
            )}
          </Card>

          <Card className="p-5" id="connection">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Where it lives
                </p>
                <h2 className="mt-1 font-display text-2xl leading-tight tracking-[-0.02em]">
                  Data & connection
                </h2>
              </div>
              {mode === "supabase" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-100 px-2.5 py-1 text-[9px] font-bold text-forest-700">
                  <span className="h-1.5 w-1.5 animate-soft-pulse rounded-full bg-forest-500" />
                  Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ochre-100 px-2.5 py-1 text-[9px] font-bold text-ochre-700">
                  <Wifi className="h-3 w-3" />
                  Local
                </span>
              )}
            </div>

            {configured ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border border-forest-200 bg-forest-50/60 p-3.5">
                  <div className="flex items-center gap-2 text-[12px] font-bold text-forest-900">
                    <Cloud className="h-4 w-4" />
                    Supabase is connected
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {mode === "supabase"
                      ? `Signed in as ${user?.email ?? profile.email}. Changes sync in real time and stay available offline on this device.`
                      : "You're exploring the demo. Sign in to sync real spaces across your devices."}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {mode === "supabase" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void signOut()}
                        className="bg-card"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </Button>
                    ) : demoPreview ? (
                      <Button size="sm" onClick={leaveDemo}>
                        <KeyRound className="h-3.5 w-3.5" />
                        Sign in to sync
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <InfoTile
                    icon={Database}
                    label="Project"
                    value={
                      process.env.NEXT_PUBLIC_SUPABASE_URL
                        ? supabaseHost(process.env.NEXT_PUBLIC_SUPABASE_URL)
                        : "Configured via environment"
                    }
                  />
                  <InfoTile
                    icon={ShieldCheck}
                    label="Protection"
                    value="Row-level security + per-group access"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border border-ochre-200 bg-ochre-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-[12px] font-bold text-ochre-800">
                    <Sparkles className="h-4 w-4" />
                    Demo mode is on
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    Everything works and saves on this device. Add your Supabase keys to
                    turn on real accounts, shared spaces and live sync — no other code
                    changes needed.
                  </p>
                </div>

                <ol className="space-y-2">
                  {[
                    "Create a free Supabase project.",
                    "Run every file in supabase/migrations/ in filename order in the SQL editor.",
                    "Add the two environment variables below and restart the app.",
                  ].map((step, index) => (
                    <li key={step} className="flex items-start gap-2.5">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest-100 text-[9px] font-bold text-forest-700">
                        {index + 1}
                      </span>
                      <span className="text-[11px] leading-relaxed text-muted-foreground">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>

                <div className="relative rounded-2xl bg-forest-950 p-3.5 text-cream-100">
                  <pre className="overflow-x-auto text-[10px] leading-relaxed text-cream-200/80">
                    {ENV_TEMPLATE}
                  </pre>
                  <button
                    onClick={() => void copyEnv()}
                    className="absolute right-2.5 top-2.5 rounded-full bg-white/10 p-1.5 text-cream-200 transition-colors hover:bg-white/20"
                    aria-label="Copy environment template"
                  >
                    {copiedEnv ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  </button>
                </div>
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  Put these in <code className="rounded bg-cream-100 px-1 py-0.5">.env.local</code>{" "}
                  at the project root, then rebuild. The app switches to Supabase auth
                  automatically.
                </p>
              </div>
            )}

            <Separator className="my-4" />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold">Demo data</p>
                <p className="text-[10px] text-muted-foreground">
                  {mode === "supabase"
                    ? "Demo reset is only available in local demo mode."
                    : "Restore the seeded family, crew and plans to their original state."}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setResetOpen(true)}
                disabled={mode === "supabase"}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset demo
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-4 xl:sticky xl:top-[88px]">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <UserAvatar
                name={profile.name}
                src={profile.avatarUrl}
                className="h-14 w-14"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-xl leading-tight">{profile.name}</p>
                <p className="truncate text-[10px] text-muted-foreground">{profile.email}</p>
                {profile.phone && (
                  <p className="truncate text-[10px] text-muted-foreground">
                    {profile.phone}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <Badge variant={mode === "supabase" ? "success" : "warning"}>
                    {mode === "supabase" ? "Synced" : "Demo preview"}
                  </Badge>
                  {currentMembership && (
                    <Badge variant="outline">{MEMBER_ROLE_LABELS[currentMembership.role]}</Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <SummaryStat label="Spaces" value={String(groups.length)} />
              <SummaryStat label="People" value={String(peopleCount)} />
              <SummaryStat label="Lists" value={String(workspace.lists.length)} />
              <SummaryStat label="Events" value={String(workspace.events.length)} />
            </div>
          </Card>

          <Card className="relative overflow-hidden bg-forest-950 p-5 text-cream-100">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 90% 0%, rgba(205,101,69,0.24), transparent 38%), radial-gradient(circle at 0% 100%, rgba(111,154,126,0.22), transparent 45%)",
              }}
            />
            <div className="relative">
              <Globe2 className="h-4 w-4 text-clay-300" />
              <h3 className="mt-2.5 font-display text-xl leading-tight text-cream-50">
                One codebase, every screen
              </h3>
              <p className="mt-1.5 text-[10px] leading-relaxed text-cream-300/60">
                The same build runs on the web, as an Android app and as a desktop app for
                macOS and Windows. Your data follows you.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["Web", "Android", "macOS", "Windows"].map((platform) => (
                  <span
                    key={platform}
                    className="rounded-full bg-white/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-cream-200/80"
                  >
                    {platform}
                  </span>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Quick links
            </p>
            <div className="mt-2 space-y-0.5">
              {[
                { href: "/shopping/", label: "Lists & to-dos", icon: Layers3 },
                { href: "/meals/", label: "Meal planner", icon: Sparkles },
                { href: "/finances/", label: "Finances", icon: Database },
                { href: "/events/", label: "Events", icon: Users },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2 rounded-xl px-2 py-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-cream-50 hover:text-foreground"
                >
                  <item.icon className="h-3.5 w-3.5" />
                  {item.label}
                  <ChevronRight className="ml-auto h-3 w-3 opacity-50" />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <InviteDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        defaultGroupId={inviteGroupId ?? personalGroup?.id}
        initialTab={inviteTab}
      />
      <CreateGroupDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset the demo workspace?"
        description="Every change you made in demo mode — lists, meals, expenses and events — will be replaced with the original seeded data. This can't be undone."
        confirmLabel="Reset demo"
        pending={resetDemo.isPending}
        onConfirm={() => {
          void resetDemo.mutateAsync().then(() => setResetOpen(false));
        }}
      />
    </div>
  );
}

function InfoTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-cream-50 px-3 py-2.5">
      <p className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        <Icon className="h-2.5 w-2.5" />
        {label}
      </p>
      <p className="mt-0.5 truncate text-[10px] font-semibold text-forest-950">{value}</p>
    </div>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-cream-50 px-2.5 py-2">
      <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 font-display text-xl leading-none text-forest-950">{value}</p>
    </div>
  );
}
