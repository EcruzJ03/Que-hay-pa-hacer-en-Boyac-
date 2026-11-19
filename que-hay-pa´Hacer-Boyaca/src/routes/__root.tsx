import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/lib/auth-context";
import { SiteHeader, SiteFooter } from "@/components/site/SiteHeader";
import { SumerceBot } from "@/components/site/SumerceBot";
import { Toaster } from "@/components/ui/sonner";
import { THEME_SCRIPT, useTheme } from "@/lib/theme";
import { CookieNotice } from "@/components/site/CookieNotice";
import { AnimatedLeaf } from "@/components/brand/Leaf";

function NotFoundComponent() {
  return (
    <div className="relative flex min-h-[70svh] items-center justify-center overflow-hidden bg-background px-4 py-20">
      <AnimatedLeaf className="pointer-events-none absolute -right-20 top-0 h-[28rem] w-[20rem] rotate-12 text-primary/10" />
      <div className="relative max-w-xl text-center">
        <p className="font-accent text-2xl text-ochre">Boyacá le dejó una pista</p>
        <h1 className="mt-3 font-display text-8xl leading-none text-primary md:text-9xl">404</h1>
        <h2 className="mt-6 font-display text-3xl text-foreground">
          Este camino todavía no existe
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          La página que busca pudo cambiar de ruta o aún no está publicada. Regresemos a los
          destinos para seguir explorando.
        </p>
        <div className="mt-7">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Volver a explorar
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    console.error("Root route error", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-3xl text-foreground">La ruta tuvo un tropiezo</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ocurrió un problema temporal al cargar este módulo. Puede intentar de nuevo o regresar al
          inicio.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Intentar de nuevo
          </button>
          <Link
            className="inline-flex items-center justify-center rounded-full border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            to="/"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "¿Qué hay pa' hacer en Boyacá?" },
      {
        name: "description",
        content: "Descubra los 50 destinos que no se puede perder en Boyacá, Colombia.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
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
  const { queryClient } = Route.useRouteContext();
  const { dark } = useTheme();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AuthProvider>
        <SiteHeader />
        <main>
          <Outlet />
        </main>
        <SiteFooter />
        <SumerceBot />
        <CookieNotice />
        <Toaster position="top-center" theme={dark ? "dark" : "light"} />
      </AuthProvider>
    </QueryClientProvider>
  );
}
