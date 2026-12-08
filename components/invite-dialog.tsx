"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Send,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { MEMBER_ROLE_LABELS } from "@/lib/meta";
import { useAuth } from "@/lib/auth-context";
import { useScope } from "@/lib/scope-context";
import type { AddMemberManualResult } from "@/lib/repository";
import type { GroupRole } from "@/lib/types";
import { useAddMemberManual, useInviteMember } from "@/lib/workspace-hooks";
import { appBaseUrl } from "@/lib/utils";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

type InviteTab = "email" | "manual";
const PASSWORD_ALPHABET =
  "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateTempPassword() {
  const bytes = new Uint8Array(10);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  let code = "";
  for (const byte of bytes) {
    code += PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length];
  }
  return `Life-${code.slice(0, 5)}-${code.slice(5)}`;
}

export function InviteDialog({
  open,
  onOpenChange,
  defaultGroupId,
  initialTab = "email",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultGroupId?: string;
  initialTab?: InviteTab;
}) {
  const { groups, activeGroup } = useScope();
  const { mode } = useAuth();
  const invite = useInviteMember();
  const addManual = useAddMemberManual();
  const shareableGroups = React.useMemo(
    () => groups.filter((group) => !group.isPersonal),
    [groups],
  );
  const [tab, setTab] = React.useState<InviteTab>(initialTab);
  const [groupId, setGroupId] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<GroupRole>("member");
  const [inviteLink, setInviteLink] = React.useState("");
  const [copied, setCopied] = React.useState(false);

  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [tempPassword, setTempPassword] = React.useState(generateTempPassword);
  const [manualResult, setManualResult] =
    React.useState<AddMemberManualResult | null>(null);
  const [copiedCredentials, setCopiedCredentials] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const preferred =
      defaultGroupId && shareableGroups.some((group) => group.id === defaultGroupId)
        ? defaultGroupId
        : activeGroup && !activeGroup.isPersonal
          ? activeGroup.id
          : shareableGroups[0]?.id ?? "";
    setTab(initialTab);
    setGroupId(preferred);
    setEmail("");
    setRole("member");
    setInviteLink("");
    setCopied(false);
    setFullName("");
    setPhone("");
    setTempPassword(generateTempPassword());
    setManualResult(null);
    setCopiedCredentials(false);
  }, [open, defaultGroupId, activeGroup?.id, shareableGroups, initialTab]);

  async function handleInvite(event: React.FormEvent) {
    event.preventDefault();
    if (!groupId || !email.trim()) return;
    try {
      const result = await invite.mutateAsync({ groupId, email: email.trim(), role });
      const origin = appBaseUrl();
      if (result.token) {
        setInviteLink(`${origin}/join/?token=${result.token}`);
      }
      toast.success("Invitation ready", {
        description:
          mode === "supabase"
            ? `${email.trim()} can join after signing in with this email.`
            : "Demo mode: the invite is stored locally.",
      });
    } catch {
      // The mutation hook shows the error and keeps the form available.
    }
  }

  async function handleManualAdd(event: React.FormEvent) {
    event.preventDefault();
    if (!groupId || !fullName.trim() || !email.trim()) return;
    try {
      const result = await addManual.mutateAsync({
        groupId,
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        tempPassword,
        role,
      });
      setManualResult(result);
      toast.success(result.created ? "Account created" : "Existing account added", {
        description: result.created
          ? `Share the temporary password with ${result.name}.`
          : `${result.name} can sign in with their existing password.`,
      });
    } catch {
      // The mutation hook shows the error and keeps the form available.
    }
  }

  async function copyLink() {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      toast.success("Invite link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the link");
    }
  }

  async function copyCredentials() {
    if (!manualResult) return;
    const lines = [
      `${manualResult.name} — LifeOS`,
      `Email: ${manualResult.email}`,
      manualResult.phone ? `Mobile: ${manualResult.phone}` : "",
      manualResult.tempPassword
        ? `Temporary password: ${manualResult.tempPassword}`
        : "Use your existing LifeOS password.",
      "",
      "Sign in, then change the password under Settings → Password.",
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedCredentials(true);
      toast.success("Login details copied");
      window.setTimeout(() => setCopiedCredentials(false), 2000);
    } catch {
      toast.error("Could not copy the details");
    }
  }

  function resetManualForm() {
    setFullName("");
    setEmail("");
    setPhone("");
    setTempPassword(generateTempPassword());
    setManualResult(null);
  }

  function clearResults() {
    setInviteLink("");
    setManualResult(null);
    setCopied(false);
    setCopiedCredentials(false);
  }

  const selectedGroup = groups.find((group) => group.id === groupId);
  const resultGroup = groups.find((group) => group.id === manualResult?.groupId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite someone in</DialogTitle>
          <DialogDescription>
            Send an email invite, or create an account with a temporary password
            they can change after signing in.
          </DialogDescription>
        </DialogHeader>

        {shareableGroups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-cream-50 p-6 text-center">
            <p className="text-sm font-semibold">Your Personal space stays private.</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Create a shared space first, then invite people into it.
            </p>
          </div>
        ) : (
          <div className="space-y-4 pt-1">
            <div className="grid gap-3 sm:grid-cols-[1fr_150px]">
              <div className="space-y-2">
                <Label>Space</Label>
                <Select
                  value={groupId}
                  onValueChange={(value) => {
                    setGroupId(value);
                    clearResults();
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a space" />
                  </SelectTrigger>
                  <SelectContent>
                    {shareableGroups.map((group) => (
                      <SelectItem key={group.id} value={group.id}>
                        {group.emoji} {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={role}
                  onValueChange={(value) => {
                    setRole(value as GroupRole);
                    clearResults();
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">{MEMBER_ROLE_LABELS.member}</SelectItem>
                    <SelectItem value="admin">{MEMBER_ROLE_LABELS.admin}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Tabs
              value={tab}
              onValueChange={(value) => {
                setTab(value as InviteTab);
                setManualResult(null);
              }}
            >
              <TabsList className="w-full">
                <TabsTrigger value="email" className="flex-1">
                  <Mail className="mr-1.5 h-3.5 w-3.5" />
                  Email invite
                </TabsTrigger>
                <TabsTrigger value="manual" className="flex-1">
                  <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                  Manual add
                </TabsTrigger>
              </TabsList>

              <TabsContent value="email">
                <form onSubmit={handleInvite} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invite-email">Email address</Label>
                    <Input
                      id="invite-email"
                      type="email"
                      placeholder="friend@example.com"
                      value={email}
                      onChange={(event) => {
                          setEmail(event.target.value);
                          clearResults();
                        }}
                      required
                    />
                  </div>

                  <div className="rounded-2xl bg-cream-50 p-3.5 text-[12px] leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">How it works:</span>{" "}
                    {selectedGroup?.name ?? "The space"} gets a pending member. When they sign
                    in with this email, the space appears automatically. You can also share the
                    invite link.
                  </div>

                  {inviteLink && (
                    <div className="space-y-2 rounded-2xl border border-forest-200 bg-forest-50/70 p-3.5">
                      <div className="flex items-center gap-2 text-[12px] font-semibold text-forest-800">
                        <Link2 className="h-3.5 w-3.5" />
                        Invite link ready
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          value={inviteLink}
                          readOnly
                          className="h-9 bg-white text-[11px]"
                        />
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="outline"
                          onClick={copyLink}
                          aria-label={copied ? "Invite link copied" : "Copy invite link"}
                        >
                          {copied ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>
                      {mode === "demo" && (
                        <p className="text-[10px] leading-relaxed text-muted-foreground">
                          Link acceptance goes live when Supabase is connected. Demo invites
                          are local to this browser.
                        </p>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setTab("manual")}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border px-3 py-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-forest-300 hover:bg-cream-50 hover:text-forest-800"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Email not arriving? Add them manually with a password
                  </button>

                  <DialogFooter>
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                      Done
                    </Button>
                    <Button
                      type="submit"
                      disabled={invite.isPending || !groupId || !email.trim()}
                    >
                      {invite.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      Send invite
                    </Button>
                  </DialogFooter>
                </form>
              </TabsContent>

              <TabsContent value="manual">
                {manualResult ? (
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-forest-200 bg-forest-50/70 p-4">
                      <div className="flex items-center gap-2 text-[13px] font-bold text-forest-900">
                        <CheckCircle2 className="h-4 w-4" />
                        {manualResult.created ? "Account created" : "Existing account added"}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                        {manualResult.name} now has access to{" "}
                        <span className="font-semibold text-foreground">
                          {resultGroup?.name ?? "this space"}
                        </span>
                        {manualResult.created
                          ? ". Share these login details with them."
                          : ". They can sign in with their existing password."}
                      </p>

                      <div className="mt-3 space-y-1.5 rounded-xl border border-forest-200/70 bg-white p-3 text-[12px]">
                        <p>
                          <span className="font-semibold text-muted-foreground">Email</span>
                          <span className="ml-2 font-medium">{manualResult.email}</span>
                        </p>
                        {manualResult.phone && (
                          <p>
                            <span className="font-semibold text-muted-foreground">Mobile</span>
                            <span className="ml-2 font-medium">{manualResult.phone}</span>
                          </p>
                        )}
                        {manualResult.tempPassword && (
                          <p>
                            <span className="font-semibold text-muted-foreground">
                              Temporary password
                            </span>
                            <span className="ml-2 font-mono font-semibold text-forest-900">
                              {manualResult.tempPassword}
                            </span>
                          </p>
                        )}
                      </div>

                      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                        {manualResult.created
                          ? "They can change this password after signing in under Settings → Password."
                          : "No new password was created for an existing account."}
                        {mode === "demo" &&
                          " Demo mode only: this member is stored locally and cannot sign in."}
                      </p>
                    </div>

                    <DialogFooter className="sm:justify-between">
                      <Button type="button" variant="ghost" onClick={resetManualForm}>
                        <UserPlus className="h-4 w-4" />
                        Add another
                      </Button>
                      <div className="flex flex-col-reverse gap-2 sm:flex-row">
                        <Button type="button" variant="outline" onClick={copyCredentials}>
                          {copiedCredentials ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          Copy details
                        </Button>
                        <Button type="button" onClick={() => onOpenChange(false)}>
                          Done
                        </Button>
                      </div>
                    </DialogFooter>
                  </div>
                ) : (
                  <form onSubmit={handleManualAdd} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="manual-name">Full name</Label>
                        <Input
                          id="manual-name"
                          placeholder="Aanya Sharma"
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          required
                          maxLength={80}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="manual-email">Email address</Label>
                        <Input
                          id="manual-email"
                          type="email"
                          placeholder="friend@example.com"
                          value={email}
                          onChange={(event) => {
                          setEmail(event.target.value);
                          clearResults();
                        }}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="manual-phone">Mobile number</Label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            id="manual-phone"
                            type="tel"
                            autoComplete="tel"
                            placeholder="+91 98765 43210"
                            value={phone}
                            onChange={(event) => setPhone(event.target.value)}
                            maxLength={32}
                            className="pl-9"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="manual-password">Temporary password</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            id="manual-password"
                            value={tempPassword}
                            onChange={(event) => setTempPassword(event.target.value)}
                            minLength={8}
                            maxLength={72}
                            required
                            className="font-mono text-[12px]"
                          />
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            onClick={() => setTempPassword(generateTempPassword())}
                            aria-label="Generate a new temporary password"
                            title="Generate a new password"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-cream-50 p-3.5 text-[12px] leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground">No email needed:</span>{" "}
                      this creates a confirmed account immediately. Share the email and
                      temporary password yourself; they can change it in Settings → Password.
                      {mode === "demo" &&
                        " In demo mode this only adds a local member."}
                    </div>

                    <DialogFooter>
                      <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                        Done
                      </Button>
                      <Button
                        type="submit"
                        disabled={
                          addManual.isPending ||
                          !groupId ||
                          !fullName.trim() ||
                          !email.trim() ||
                          tempPassword.length < 8
                        }
                      >
                        {addManual.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <UserPlus className="h-4 w-4" />
                        )}
                        Create account
                      </Button>
                    </DialogFooter>
                  </form>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
