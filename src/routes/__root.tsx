import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import appCss from "../styles.css?url";
import { PortalShell } from "@/components/PortalShell";
import { PortalProvider, useDocumentTitle } from "@/lib/portal";

function NotFoundComponent() {
  useDocumentTitle("Página não encontrada");

  return (
    <section className="card mx-auto max-w-xl text-center">
      <p className="text-sm font-bold text-brand-700">Página não encontrada</p>
      <h1 className="text-3xl font-semibold">Este endereço não está disponível.</h1>
      <Link to="/" className="primary-button mt-6">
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
      { title: "Portal RH" },
    ],
    links: [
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
  return (
    <PortalProvider>
      <PortalShell>
        <Outlet />
      </PortalShell>
    </PortalProvider>
  );
}
