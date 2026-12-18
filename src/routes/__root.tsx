import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "../styles.css?url";
import { PortalShell } from "@/components/PortalShell";
import { PortalProvider, useDocumentTitle } from "@/lib/portal";

function NotFoundComponent() {
  useDocumentTitle("Página não encontrada");

  return (
    <section className="panel not-found">
      <p className="page-kicker">Erro 404</p>
      <h1>Página não encontrada</h1>
      <p>
        O endereço acessado não está disponível neste portal. Volte à área do candidato para
        continuar o acompanhamento.
      </p>
      <Link to="/" className="button button-primary">
        Voltar ao início
      </Link>
    </section>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { name: "referrer", content: "no-referrer" },
      { name: "theme-color", content: "#0e4f58" },
      { title: "Portal RH" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Serif:wght@500;600&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return <Outlet />;
  }

  return (
    <PortalProvider>
      <PortalShell>
        <Outlet />
      </PortalShell>
    </PortalProvider>
  );
}
