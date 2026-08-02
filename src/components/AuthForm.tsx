import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useI18n } from "@/lib/i18n";

export function AuthForm({ redirectTo = "/conta" }: { redirectTo?: string }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const schema = z.object({
    email: z.string().trim().email({ message: t("auth.invalidEmail") }).max(255),
    password: z.string().min(6, { message: t("auth.shortPassword") }).max(72),
  });
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);


  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t("auth.genericError"));
      return;
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          setInfo(t("auth.confirmEmail"));
          return;
        }
        navigate({ to: redirectTo });
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) throw error;
        navigate({ to: redirectTo });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("auth.genericError");
      setError(
        msg.includes("Invalid login credentials")
          ? t("auth.badCredentials")
          : msg.includes("already registered")
            ? t("auth.alreadyRegistered")
            : msg,
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setError(t("auth.googleError"));
      setLoading(false);
      return;
    }
    if (result.redirected) return;
    navigate({ to: redirectTo });
  }

  return (
    <div className="bg-card border border-border rounded-xl p-8">
      <h3 className="font-display text-2xl font-semibold text-center mb-2">
        {mode === "signin" ? t("auth.signin.title") : t("auth.signup.title")}
      </h3>
      <p className="text-sm text-muted-foreground text-center mb-6">{t("auth.subtitle")}</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("auth.email")}
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full px-4 py-3 bg-background border border-border rounded-md focus:outline-none focus:border-primary/60 transition"
            placeholder="voce@exemplo.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("auth.password")}
          </label>
          <input
            id="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full px-4 py-3 bg-background border border-border rounded-md focus:outline-none focus:border-primary/60 transition"
            placeholder="••••••••"
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        {info && <p className="text-sm text-primary">{info}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === "signin" ? t("auth.signin") : t("auth.signup")}
        </button>
      </form>

      <div className="flex items-center gap-3 my-5">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground uppercase">{t("auth.or")}</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={loading}
        className="w-full py-3 rounded-md border border-border hover:bg-primary/10 transition font-medium disabled:opacity-60"
      >
        {t("auth.google")}
      </button>

      <p className="text-sm text-muted-foreground text-center mt-6">
        {mode === "signin" ? t("auth.noaccount") : t("auth.hasaccount")}{" "}
        <button
          type="button"
          className="text-primary hover:underline"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
            setInfo(null);
          }}
        >
          {mode === "signin" ? t("auth.signup") : t("auth.signin")}
        </button>
      </p>
    </div>
  );
}
