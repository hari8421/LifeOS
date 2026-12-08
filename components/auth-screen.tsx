"use client";

import * as React from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Loader2,
  Mail,
  ShoppingBasket,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { Brand } from "./brand";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

const FEATURES = [
  { icon: ShoppingBasket, label: "Shared lists that update live" },
  { icon: CalendarDays, label: "Meals, events and countdowns in one place" },
  { icon: Wallet, label: "Budgets and splits without the spreadsheet" },
  { icon: Users, label: "Separate spaces for family, friends and you" },
];

export function AuthScreen() {
  const { signInWithMagicLink, signInWithPassword, signUpWithPassword, enterDemo } = useAuth();
  const [tab, setTab] = React.useState("magic");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [mode, setMode] = React.useState<"signin" | "signup">("signin");
  const [pending, setPending] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [inviteFlow, setInviteFlow] = React.useState(false);

  React.useEffect(() => {
    setInviteFlow(window.location.pathname.startsWith("/join"));
  }, []);

  async function handleMagicLink(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    const result = await signInWithMagicLink(email);
    setPending(false);
    if (result.error) {
      toast.error("Could not send the link", { description: result.error });
      return;
    }
    setSent(true);
    toast.success("Magic link sent", {
      description: `Open the email sent to ${email} to sign in.`,
    });
  }

  async function handlePassword(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    if (mode === "signup") {
      const result = await signUpWithPassword(email, password, name || email.split("@")[0]);
      setPending(false);
      if (result.error) {
        toast.error("Could not create your account", { description: result.error });
        return;
      }
      if (result.message) {
        toast.success("One more step", { description: result.message });
        setMode("signin");
        return;
      }
      return;
    }
    const result = await signInWithPassword(email, password);
    setPending(false);
    if (result.error) {
      toast.error("Could not sign in", { description: result.error });
    }
  }

  return (
    <div className="grid min-h-[100dvh] bg-cream-100 lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-forest-950 p-10 text-cream-100 lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.55]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 18% 12%, rgba(205,101,69,0.34), transparent 34%), radial-gradient(circle at 82% 72%, rgba(111,154,126,0.35), transparent 38%)",
          }}
        />
        <div className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full border border-cream-100/10" />
        <div className="pointer-events-none absolute -right-12 top-36 h-56 w-56 rounded-full border border-cream-100/10" />
        <div className="relative">
          <Brand inverted showTagline />
        </div>

        <div className="relative max-w-lg">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cream-100/15 bg-cream-100/5 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-cream-200">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            One home for the life you share
          </div>
          <h1 className="font-display text-5xl leading-[1.05] tracking-[-0.03em] text-cream-50">
            Less app-hopping.
            <br />
            More <span className="italic text-clay-300">living</span>.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-cream-200/70">
            Meals, lists, money and the people you plan it with — gathered into one
            calm, shared space.
          </p>

          <div className="mt-9 grid gap-3 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div
                key={feature.label}
                className="flex items-start gap-2.5 rounded-2xl border border-cream-100/10 bg-cream-100/[0.04] p-3.5"
              >
                <feature.icon className="mt-0.5 h-4 w-4 shrink-0 text-clay-300" />
                <span className="text-[12px] font-medium leading-snug text-cream-100/85">
                  {feature.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-3 text-[11px] font-medium text-cream-300/50">
          <span className="h-1.5 w-1.5 rounded-full bg-forest-300" />
          Private spaces, shared moments. Your data stays yours.
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Brand />
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Welcome
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-[420px] animate-fade-up">
            {inviteFlow && (
              <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-forest-200 bg-forest-50 p-3.5">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest-100 text-forest-700">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[12px] font-bold text-forest-900">
                    You&apos;ve been invited to a shared space
                  </p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                    Sign in with the email address that received the invitation. We&apos;ll
                    add the space to your workspace automatically.
                  </p>
                </div>
              </div>
            )}
            <div className="mb-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-clay-600">
                Welcome in
              </p>
              <h2 className="mt-3 font-display text-4xl leading-tight tracking-[-0.02em] text-forest-950">
                Your people, plans and pennies.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Sign in with a magic link or a password. New here? Create an account in
                a few seconds.
              </p>
            </div>

            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="w-full">
                <TabsTrigger value="magic" className="flex-1">
                  Magic link
                </TabsTrigger>
                <TabsTrigger value="password" className="flex-1">
                  Password
                </TabsTrigger>
              </TabsList>

              <TabsContent value="magic">
                {sent ? (
                  <div className="rounded-3xl border border-forest-200 bg-forest-50 p-6 text-center">
                    <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-forest-100 text-forest-700">
                      <Mail className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-2xl">Check your inbox</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      We sent a sign-in link to <span className="font-semibold text-foreground">{email}</span>.
                      The link is valid for one hour.
                    </p>
                    <Button variant="ghost" className="mt-4" onClick={() => setSent(false)}>
                      Use a different email
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleMagicLink} className="mt-5 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="magic-email">Email address</Label>
                      <Input
                        id="magic-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" size="lg" className="w-full" disabled={pending}>
                      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                      Email me a sign-in link
                      {!pending && <ArrowRight className="ml-auto h-4 w-4 opacity-70" />}
                    </Button>
                  </form>
                )}
              </TabsContent>

              <TabsContent value="password">
                <form onSubmit={handlePassword} className="mt-5 space-y-4">
                  {mode === "signup" && (
                    <div className="space-y-2">
                      <Label htmlFor="name">Your name</Label>
                      <Input
                        id="name"
                        autoComplete="name"
                        placeholder="Aanya Sharma"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="password-email">Email address</Label>
                    <Input
                      id="password-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      placeholder="At least 8 characters"
                      minLength={8}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={pending}>
                    {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {mode === "signup" ? "Create my account" : "Sign in"}
                    {!pending && <ArrowRight className="ml-auto h-4 w-4 opacity-70" />}
                  </Button>
                  <button
                    type="button"
                    className="w-full text-center text-xs font-semibold text-muted-foreground hover:text-foreground"
                    onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
                  >
                    {mode === "signup"
                      ? "Already have an account? Sign in"
                      : "New to LifeOS? Create an account"}
                  </button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="my-7 flex items-center gap-3">
              <span className="h-px flex-1 bg-border" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground/70">
                or look around
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full justify-start gap-3"
              onClick={enterDemo}
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-forest-100 text-forest-700">
                <Check className="h-4 w-4" />
              </span>
              <span className="text-left">
                <span className="block text-sm font-semibold">Explore the demo</span>
                <span className="block text-[11px] font-medium text-muted-foreground">
                  Seeded with a family, a crew and a week of plans
                </span>
              </span>
              <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" />
            </Button>

            <p className="mt-6 text-center text-[11px] leading-relaxed text-muted-foreground">
              By continuing you agree to keep the good snacks shared.
              <br />
              Your data is protected with Supabase row-level security.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
