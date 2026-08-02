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
      setError(parsed.error.issues[0]?.message ?? "Dados inválidos");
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
          setInfo("Conta criada! Confirme seu e-mail para entrar.");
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
      const msg = err instanceof Error ? err.message : "Algo deu errado";
      setError(
        msg.includes("Invalid login credentials")
          ? "E-mail ou senha incorretos"
          : msg.includes("already registered")
            ? "Este e-mail já está cadastrado"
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
      setError("Não foi possível entrar com o Google");
      setLoading(false);
      return;
    }
    if (result.redirected) return;
    navigate({ to: redirectTo });
  }

  return (
    <div className="bg-card border border-border rounded-xl p-8">
      <h3 className="font-display text-2xl font-semibold text-center mb-2">
        {mode === "signin" ? "Entrar na sua conta" : "Criar sua conta"}
      </h3>
      <p className="text-sm text-muted-foreground text-center mb-6">
        Use seu e-mail e senha para acessar a Corelevel.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="text-xs uppercase tracking-wider text-muted-foreground">
            E-mail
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
            Senha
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
          {mode === "signin" ? "Entrar" : "Criar conta"}
        </button>
      </form>

      <div className="flex items-center gap-3 my-5">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground uppercase">ou</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={loading}
        className="w-full py-3 rounded-md border border-border hover:bg-primary/10 transition font-medium disabled:opacity-60"
      >
        Continuar com Google
      </button>

      <p className="text-sm text-muted-foreground text-center mt-6">
        {mode === "signin" ? "Ainda não tem conta?" : "Já tem conta?"}{" "}
        <button
          type="button"
          className="text-primary hover:underline"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
            setInfo(null);
          }}
        >
          {mode === "signin" ? "Criar conta" : "Entrar"}
        </button>
      </p>
    </div>
  );
}
