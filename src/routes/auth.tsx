import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { AuthForm } from "@/components/AuthForm";
import { useAuth } from "@/hooks/use-auth";
import logoAsset from "../assets/corelevel-logo.webp.asset.json";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar | Corelevel Cheats" },
      { name: "description", content: "Acesse sua conta Corelevel para gerenciar suas licenças de cheats para CS2 com bypass FaceIT." },
      { property: "og:title", content: "Entrar | Corelevel Cheats" },
      { property: "og:description", content: "Acesse sua conta Corelevel para gerenciar suas licenças." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) navigate({ to: "/conta", replace: true });
  }, [loading, user, navigate]);

  return (
    <div className="min-h-screen text-foreground">
      <header className="border-b border-border/60 backdrop-blur-md bg-background/70">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <img src={logoAsset.url} alt="Corelevel Cheats" className="h-10 w-auto" />
          </Link>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Voltar
          </Link>
        </div>
      </header>

      <main className="max-w-md mx-auto px-6 py-20">
        <h1 className="sr-only">Entrar na Corelevel</h1>
        <AuthForm />
      </main>
    </div>
  );
}
