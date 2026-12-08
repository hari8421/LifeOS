"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Sparkles,
  TriangleAlert,
  Users,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase/client";

type Status = "idle" | "accepting" | "success" | "error";

function JoinInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { mode, configured, user } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = React.useState<Status>("idle");
  const [message, setMessage] = React.useState("");
  const started = React.useRef(false);

  React.useEffect(() => {
    if (started.current) return;
    if (mode !== "supabase" || !supabase || !token) return;
    started.current = true;
    setStatus("accepting");

    async function accept() {
      try {
        const { error } = await supabase!.rpc("accept_invite", { p_token: token });
        if (error) {
          setStatus("error");
          const raw = error.message ?? "";
          setMessage(
            /another email/i.test(raw)
              ? `This invite was sent to a different email address. You're signed in as ${
                  user?.email ?? "another account"
                }.`
              : /invalid|already used/i.test(raw)
                ? "This invite has already been used, or the link is no longer valid."
                : raw || "We couldn't accept this invitation.",
          );
          return;
        }
        await queryClient.invalidateQueries({ queryKey: ["workspace"] });
        setStatus("success");
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "We couldn't accept this invitation.",
        );
      }
    }

    void accept();
  }, [mode, queryClient, token, user?.email]);

  return (
    <div className="grid min-h-[100dvh] place-items-center bg-cream-100 px-4 py-10">
      <div
        className="pointer-events-none fixed inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 15% 10%, rgba(111,154,126,0.18), transparent 35%), radial-gradient(circle at 85% 85%, rgba(205,101,69,0.14), transparent 40%)",
        }}
      />
      <div className="relative w-full max-w-lg">
        <div className="mb-8 flex justify-center">
          <Link href="/">
            <Brand showTagline />
          </Link>
        </div>

        <Card className="overflow-hidden p-0 shadow-lift">
          <div className="border-b border-border/60 bg-cream-50/70 px-6 py-5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-clay-600">
              <Users className="h-3 w-3" />
              A shared space
            </div>
            <h1 className="mt-2 font-display text-3xl leading-tight tracking-[-0.02em] text-forest-950">
              {status === "success" ? "You're in." : "An invitation to plan together"}
            </h1>
          </div>

          <div className="p-6">
            {!token && (
              <StateBlock
                icon={TriangleAlert}
                tint="bg-ochre-100 text-ochre-700"
                title="This link is missing its invite token"
                description="Ask the person who invited you to send the link again. It should look like /join/?token=…"
                action={
                  <Button asChild>
                    <Link href="/">
                      Go to LifeOS
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                }
              />
            )}

            {token && !configured && (
              <StateBlock
                icon={Sparkles}
                tint="bg-forest-100 text-forest-700"
                title="You're in demo mode"
                description="Real invitations need a Supabase project. This build is currently running on the seeded demo workspace, stored only on this device."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild>
                      <Link href="/">
                        Explore the demo
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/settings/#connection">Connect Supabase</Link>
                    </Button>
                  </div>
                }
              />
            )}

            {token && configured && status === "accepting" && (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-forest-100 text-forest-700">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
                <h2 className="mt-4 font-display text-2xl">Joining the space…</h2>
                <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
                  We&apos;re linking this invite to {user?.email ?? "your account"}. One
                  moment.
                </p>
              </div>
            )}

            {token && configured && status === "idle" && (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-forest-100 text-forest-700">
                  <KeyRound className="h-6 w-6" />
                </div>
                <h2 className="mt-4 font-display text-2xl">Ready when you are</h2>
                <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
                  Sign in with the email address that was invited, then open this link
                  again to join the shared space.
                </p>
                <Button asChild className="mt-4">
                  <Link href="/">
                    Go to sign in
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            )}

            {token && configured && status === "success" && (
              <StateBlock
                icon={CheckCircle2}
                tint="bg-forest-100 text-forest-700"
                title="Invitation accepted"
                description="The space is now part of your LifeOS. Its lists, meals, money and events are waiting for you."
                action={
                  <Button asChild>
                    <Link href="/">
                      Open my workspace
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                }
              />
            )}

            {token && configured && status === "error" && (
              <StateBlock
                icon={TriangleAlert}
                tint="bg-clay-100 text-clay-700"
                title="We couldn't accept this invite"
                description={message || "The link may have expired, or it belongs to another email."}
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button asChild variant="outline">
                      <Link href="/">
                        Go to my workspace
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button asChild variant="ghost">
                      <Link href="/settings/#spaces">Manage spaces</Link>
                    </Button>
                  </div>
                }
              />
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-border/60 bg-cream-50/60 px-6 py-3 text-[10px] font-medium text-muted-foreground">
            <Mail className="h-3 w-3" />
            {user?.email ? `Signed in as ${user.email}` : "Sign in with the invited email"}
          </div>
        </Card>

        <p className="mt-5 text-center text-[10px] leading-relaxed text-muted-foreground">
          Invitations are tied to the email address they were sent to.
          <br />
          If this isn&apos;t yours, ask the space owner for a new link.
        </p>
      </div>
    </div>
  );
}

function StateBlock({
  icon: Icon,
  tint,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  tint: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center py-4 text-center">
      <div className={`grid h-14 w-14 place-items-center rounded-full ${tint}`}>
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 font-display text-2xl leading-tight">{title}</h2>
      <p className="mt-1.5 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default function JoinPage() {
  return (
    <React.Suspense
      fallback={
        <div className="grid min-h-[100dvh] place-items-center bg-cream-100">
          <div className="flex flex-col items-center gap-4">
            <Brand />
            <Loader2 className="h-5 w-5 animate-spin text-forest-500" />
          </div>
        </div>
      }
    >
      <JoinInner />
    </React.Suspense>
  );
}
