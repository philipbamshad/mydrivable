import { metaBrowserContext, newMetaEventId, trackMetaEvent } from "@/lib/meta-pixel";
import { completeRegistrationServer, trackRegistrationServer } from "@/lib/meta.functions";
import {
  clearPendingRegistration,
  getSignupAttribution,
  marketingConsentGrantedAt,
  readPendingRegistration,
  savePendingRegistration,
} from "@/lib/signup-attribution";
import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff } from "lucide-react";
import logo from "@/assets/drivable-logo.png";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { next?: string; mode?: "sign-up" } => {
    const next = typeof s.next === "string" && s.next.startsWith("/") && !s.next.startsWith("//") && !s.next.includes("\\") ? s.next : undefined;
    return { ...(next ? { next } : {}), ...(s.mode === "sign-up" ? { mode: "sign-up" as const } : {}) };
  },
  head: () => ({
    meta: [
      { title: "Sign In | Drivable" },
      { name: "description", content: "Sign in to Drivable for permit and driving test preparation." },
      { property: "og:title", content: "Sign in, Drivable" },
      { property: "og:description", content: "Sign in to Drivable for permit and driving test preparation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: "https://mydrivable.com/auth" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: "https://mydrivable.com/auth" }],
  }),
  component: AuthPage,
});

const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email")
    .email("That doesn't look like a valid email")
    .max(255, "Email is too long"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

function friendlyAuthError(message: string, mode: "sign-in" | "sign-up"): string {
  const m = message.toLowerCase();
  if (mode === "sign-in") {
    if (
      m.includes("invalid login") ||
      m.includes("invalid credentials") ||
      m.includes("invalid email or password")
    ) {
      return "Incorrect email or password. If you don't have an account yet, create one.";
    }
    if (m.includes("email not confirmed")) {
      return "Confirm your email first, check your inbox for the link.";
    }
    if (m.includes("too many") || m.includes("rate limit")) {
      return "Too many attempts. Wait a moment and try again.";
    }
  } else {
    if (
      m.includes("already registered") ||
      m.includes("already been registered") ||
      m.includes("user already") ||
      m.includes("duplicate")
    ) {
      return "An account with this email already exists. Try signing in instead.";
    }
    if (m.includes("password")) return message;
  }
  return message || "Something went wrong. Try again.";
}

function registrationPayload(eventId: string) {
  const meta = metaBrowserContext();
  return {
    meta,
    data: {
      eventId,
      attribution: getSignupAttribution(),
      ...(meta.fbp ? { fbp: meta.fbp } : {}),
      ...(meta.fbc ? { fbc: meta.fbc } : {}),
      sourceUrl: meta.sourceUrl,
      marketingConsent: meta.consent,
      consentGrantedAt: marketingConsentGrantedAt(),
    },
  };
}

function AuthPage() {
  const navigate = useNavigate();
  const { next, mode: initialMode } = Route.useSearch();
  const goNext = () => {
    if (next) {
      window.location.assign(next);
    } else {
      navigate({ to: "/app" });
    }
  };

  const sendRegistration = useServerFn(trackRegistrationServer);
  const completeRegistration = useServerFn(completeRegistrationServer);
  const [mode, setMode] = useState<"sign-in" | "sign-up">(initialMode ?? "sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [forgotSent, setForgotSent] = useState(false);



  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return;
      const pending = readPendingRegistration();
      if (pending && (!pending.userId || pending.userId === user.id)) {
        const { meta, data: payload } = registrationPayload(pending.eventId);
        try {
          const result = await completeRegistration({ data: payload });
          if (result.registered) {
            if (meta.consent && result.browserEvent) {
              trackMetaEvent("CompleteRegistration", { content_name: "signup", status: true }, pending.eventId);
            }
            clearPendingRegistration();
          }
        } catch {
          // Account access continues; a later auth visit can retry the same event ID.
        }
      }
      if (active) goNext();
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = credentialsSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errs: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "email" && !errs.email) errs.email = issue.message;
        if (key === "password" && !errs.password) errs.password = issue.message;
      }
      setFieldErrors(errs);
      toast.error(errs.email || errs.password || "Check the form and try again.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "sign-up") {
        const returnTo = next ?? "/app";
        const eventId = newMetaEventId();
        const attribution = getSignupAttribution();
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth?next=${encodeURIComponent(returnTo)}`,
            data: { signup_event_id: eventId, signup_attribution: attribution },
          },
        });
        if (error) throw error;
        // Supabase returns a user with an empty identities array when the
        // email is already registered (obfuscation mode). Detect and surface.
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          const msg = "An account with this email already exists. Try signing in instead.";
          setFieldErrors({ email: msg });
          toast.error(msg);
          setMode("sign-in");
          setSignupSuccess(false);
          setLoading(false);
          return;
        }
        if (!data.user) throw new Error("Account creation did not return a user. Please try again.");
        savePendingRegistration({ eventId, userId: data.user.id, createdAt: data.user.created_at });
        const { meta, data: payload } = registrationPayload(eventId);
        let browserEvent = meta.consent;
        try {
          const result = await sendRegistration({
            data: { ...payload, userId: data.user.id, createdAt: data.user.created_at },
          });
          if (result.registered) {
            browserEvent = meta.consent && result.browserEvent;
            clearPendingRegistration();
          }
        } catch {
          // The account exists; the authenticated callback can retry this event ID.
        }
        if (browserEvent) {
          trackMetaEvent("CompleteRegistration", { content_name: "signup", status: true }, eventId);
        }
        if (data.session) { goNext(); return; }
        setSignupSuccess(true);
        setLoading(false);
        return;
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) throw error;
        toast.success("Welcome back.");
      }
      goNext();
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Something went wrong";
      const friendly = friendlyAuthError(raw, mode);
      if (mode === "sign-in" && (raw.toLowerCase().includes("invalid") || raw.toLowerCase().includes("credentials"))) {
        setFieldErrors({ password: friendly });
      } else if (mode === "sign-up" && friendly.toLowerCase().includes("already exists")) {
        setFieldErrors({ email: friendly });
      }
      toast.error(friendly);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google") => {
    setLoading(true);
    try {
      const pending = readPendingRegistration();
      savePendingRegistration({ eventId: pending?.eventId ?? newMetaEventId(), userId: null, createdAt: null });
      // Preserve `next` (e.g. the OAuth consent URL) through the provider
      // redirect by pointing the callback back at /auth?next=..., which then
      // consumes `next` after the session hydrates.
      const redirectUri = next
        ? `${window.location.origin}/auth?next=${encodeURIComponent(next)}`
        : window.location.origin;
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: redirectUri,
      });
      if (result.error) {
        toast.error(result.error.message ?? "Sign-in failed. Try again.");
        return;
      }
      if (result.redirected) return;
      goNext();
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = credentialsSchema.shape.email.safeParse(email);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Enter a valid email";
      setFieldErrors({ email: msg });
      toast.error(msg);
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setForgotSent(true);
      toast.success("Check your inbox for a reset link.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Couldn't send reset email";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="relative min-h-screen grid lg:grid-cols-2 bg-background overflow-hidden">
      {/* Ambient neon glow backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 20% 15%, oklch(0.72 0.20 240 / 0.18), transparent 70%), radial-gradient(50% 40% at 85% 85%, oklch(0.72 0.20 240 / 0.14), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-primary) 1px, transparent 1px), linear-gradient(90deg, var(--color-primary) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(circle at center, black, transparent 75%)",
        }}
      />

      {/* Center seam that draws itself as the page splits */}
      <div
        aria-hidden
        className="auth-seam pointer-events-none absolute left-1/2 top-0 bottom-0 hidden w-px -translate-x-1/2 lg:block"
        style={{
          background:
            "linear-gradient(to bottom, transparent, var(--color-primary), transparent)",
        }}
      />

      <div className="auth-split-left relative flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex flex-col items-center gap-3 mb-8 group">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/30 blur-xl group-hover:bg-primary/50 transition-colors" />
            <img src={logo} alt="Drivable logo" width={56} height={56} className="relative logo-mask" />
          </div>
          <div className="text-center">
            <h1 className="font-display text-2xl font-bold tracking-tight">Drivable, {mode === "sign-up" ? "Get started" : "Sign In"}</h1>
            <p className="text-xs text-muted-foreground mt-1 uppercase tracking-normal">
              Permit &amp; Driving Test Prep
            </p>
          </div>
        </Link>

        <div className="glass glow-soft rounded-2xl border border-primary/20 p-6 ">
          <h2 className="mb-5 font-display text-lg font-semibold">{mode === "sign-up" ? "Create your account" : "Sign in"}</h2>

          {mode === "sign-up" && signupSuccess ? (
            <div className="text-center space-y-5 py-6">
              <p className="text-lg font-medium leading-relaxed">
                Check your inbox to confirm your email, then sign in to start practicing.
              </p>
              <Button
                type="button"
                className="w-full h-11"
                onClick={() => {
                  setMode("sign-in");
                  setEmail("");
                  setPassword("");
                  setSignupSuccess(false);
                  setFieldErrors({});
                  setLoading(false);
                }}
              >
                Go to Sign In
              </Button>
            </div>
          ) : (
            <>
              <form onSubmit={handleEmail} className="space-y-3" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-sm font-medium text-foreground">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={!!fieldErrors.email}
                    className={`h-11 bg-card shadow-none focus-visible:ring-primary/40 ${
                      fieldErrors.email ? "border-destructive/70" : "border-transparent"
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-destructive">{fieldErrors.email}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-sm font-medium text-foreground">
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-invalid={!!fieldErrors.password}
                      className={`h-11 bg-card shadow-none focus-visible:ring-primary/40 pr-14 ${
                        fieldErrors.password ? "border-destructive/70" : "border-transparent"
                      }`}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute right-0 top-1/2 -translate-y-1/2 h-11 w-11 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                  {fieldErrors.password ? (
                    <p className="text-xs text-destructive">{fieldErrors.password}</p>
                  ) : mode === "sign-up" ? (
                    <p className="text-xs text-muted-foreground">Use at least 8 characters.</p>
                  ) : null}
                </div>
                {mode === "sign-up" && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    By signing up, you confirm you're 13 or older and agree to our <Link to="/terms" className="text-primary underline">Terms</Link> and <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>.
                  </p>
                )}
                {mode === "sign-in" && (
                  <div className="flex justify-end">
                    {forgotSent ? (
                      <span className="text-xs text-muted-foreground">Reset link sent. Check your inbox.</span>
                    ) : (
                      <Button
                        variant="link"
                        type="button"
                        onClick={handleForgot}
                        disabled={loading}
                        className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
                      >
                        Forgot your password?
                      </Button>
                    )}
                  </div>
                )}
                <Button
                  type="submit"
                  className="w-full h-11"
                  disabled={loading}
                >
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {mode === "sign-in" ? "Sign in" : "Create account"}
                </Button>
              </form>


              <div className="my-4 flex items-center gap-3 text-xs uppercase tracking-normal text-muted-foreground">
                <div className="h-px flex-1 bg-border/70" />
                <span>OR</span>
                <div className="h-px flex-1 bg-border/70" />
              </div>

              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 border-transparent bg-card shadow-md hover:bg-accent"
                  onClick={() => handleOAuth("google")}
                  disabled={loading}
                >
                  <svg className="w-4 h-4 mr-2" viewBox="0 0 48 48" aria-hidden>
                    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2.5 24 .5 14.6.5 6.5 5.8 2.6 13.6l7.8 6.1C12.3 13.5 17.6 9.5 24 9.5z"/>
                    <path fill="#4285F4" d="M46.5 24c0-1.6-.1-2.8-.4-4.1H24v8.4h12.7c-.5 3-2.4 5.5-5 7.1l7.6 5.9c4.5-4.1 7.2-10.2 7.2-17.3z"/>
                    <path fill="#FBBC05" d="M10.4 28.3c-.5-1.4-.8-2.8-.8-4.3s.3-2.9.8-4.3l-7.8-6.1C.9 16.8 0 20.3 0 24s.9 7.2 2.6 10.4l7.8-6.1z"/>
                    <path fill="#34A853" d="M24 47.5c6.2 0 11.5-2 15.3-5.6l-7.6-5.9c-2.1 1.4-4.8 2.3-7.7 2.3-6.4 0-11.7-4-13.6-9.9l-7.8 6.1C6.5 42.2 14.6 47.5 24 47.5z"/>
                  </svg>
                  Continue with Google
                </Button>
              </div>
            </>
          )}
        </div>

        <Button variant="link" className="mt-4 w-full" onClick={() => { setMode(mode === "sign-in" ? "sign-up" : "sign-in"); setSignupSuccess(false); setFieldErrors({}); }}>
          {mode === "sign-in" ? "New to Drivable? Create account" : "Already have an account? Sign in"}
        </Button>
        <p className="text-center text-xs text-muted-foreground mt-6">
          By continuing, you confirm you are 13 or older and agree to the <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.
        </p>
      </div>
      </div>

      {/* Right side: a live look at the product */}
      <div className="auth-split-right relative hidden lg:flex items-center justify-center overflow-hidden px-10 py-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 60% at 70% 20%, oklch(0.72 0.20 240 / 0.16), transparent 70%), radial-gradient(60% 50% at 25% 85%, color-mix(in oklab, var(--accent-coral) 26%, transparent), transparent 70%)",
          }}
        />

        <div className="auth-stagger relative w-full max-w-md space-y-4">
          <div>
            <p className="text-sm font-medium text-foreground">
              Inside Drivable
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight mt-2">
              Prepare for your permit test and your driving test.
            </h2>
          </div>

          {/* AI coach preview */}
          <div className="rounded-[28px] border border-border/60 bg-card/70 p-5 backdrop-blur-md shadow-lg">
            <div className="flex items-center gap-2 mb-3">
              <span className="h-2 w-2 rounded-full bg-success" />
              <span className="text-sm font-medium text-foreground">
                AI Coach
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <p className="ml-auto w-fit max-w-[80%] rounded-2xl bg-primary/15 px-3 py-2">
                What is the speed limit in a school zone?
              </p>
              <p className="w-fit max-w-[85%] rounded-2xl bg-muted px-3 py-2 text-muted-foreground">
                In most states it is 15 to 25 mph when children are present. I will use your state's exact limit.
              </p>
            </div>
          </div>

          {/* Exam progress preview */}
          <div className="rounded-[28px] border border-border/60 bg-card/70 p-5 backdrop-blur-md shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold">Mock Permit Exam</span>
              <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-xs font-medium">
                Question 18 of 46
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Correct", value: "16" },
                { label: "Missed", value: "2" },
                { label: "Score", value: "89%" },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl bg-muted/60 px-2 py-3">
                  <p className="text-lg font-bold leading-none">{s.value}</p>
                  <p className="mt-1 text-xs uppercase tracking-normal text-muted-foreground">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] border border-border/60 bg-card/70 p-5 shadow-lg"><p className="text-sm font-semibold">Driving Test Simulation</p><p className="mt-2 text-sm text-muted-foreground">Watch real driving situations and make the right call in a split second.</p></div>
          {/* Tailored preview */}
          <div className="flex items-center gap-3 rounded-[28px] border border-border/60 bg-card/70 p-5 backdrop-blur-md shadow-lg">
            <div className="flex-1">
              <p className="text-sm font-semibold">Tailored to your state</p>
              <p className="text-xs text-muted-foreground mt-1">
                Questions follow your state. Your DMV target date stays saved in your account.
              </p>
            </div>
            <span className="rounded-full border border-border/70 bg-background/60 px-3 py-1 text-xs font-semibold uppercase tracking-normal">
              US
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
