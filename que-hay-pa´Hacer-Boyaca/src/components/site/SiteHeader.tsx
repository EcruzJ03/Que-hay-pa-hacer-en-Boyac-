import { Link } from "@tanstack/react-router";
import { Lock, LogOut, Menu, Moon, Sun, UserRound } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import { Logo } from "@/components/brand/Leaf";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const linkCls =
  "relative after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-primary after:transition-all hover:after:w-full";

export function SiteHeader() {
  const { user, isAdmin, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const { dark, toggle } = useTheme();
  const themeBtn = (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={dark ? "Modo claro" : "Modo oscuro"}
      title={dark ? "Modo claro" : "Modo oscuro"}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );

  const links = (
    <>
      <Link to="/" hash="explorar" onClick={close} className={linkCls}>
        Explorar
      </Link>
      <Link to="/mi-ruta" onClick={close} className={linkCls}>
        Planear mi ruta
      </Link>
      <Link to="/planear" onClick={close} className={linkCls}>
        Planear con IA
      </Link>
      <Link to="/" hash="rutas" onClick={close} className={linkCls}>
        Rutas
      </Link>
      <Link to="/eventos" onClick={close} className={linkCls}>
        Eventos próximos
      </Link>
      {user && (
        <Link to="/mi-viaje" onClick={close} className={linkCls}>
          Mi viaje
        </Link>
      )}
      {isAdmin && (
        <Link to="/admin" onClick={close} className={linkCls}>
          Panel
        </Link>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 glass border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" aria-label="Inicio">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-4 text-sm md:flex">{links}</nav>
        <div className="hidden items-center gap-1 md:flex">
          {themeBtn}
          {user ? (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/perfil">
                  <UserRound />
                  Mi perfil
                </Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                <LogOut className="h-4 w-4" /> Salir
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="icon" aria-label="Ingresar">
                <Link to="/auth">
                  <Lock className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="sm" className="rounded-full">
                <Link to="/auth" search={{ mode: "signup" }}>
                  Crear cuenta
                </Link>
              </Button>
            </>
          )}
        </div>
        <div className="flex items-center md:hidden">
          {themeBtn}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir menú">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex flex-col gap-6 bg-background pt-14 text-lg">
              <SheetTitle className="sr-only">Menú</SheetTitle>
              {links}
              {user && (
                <Link to="/perfil" onClick={close} className={linkCls}>
                  Mi perfil
                </Link>
              )}
              {user ? (
                <Button variant="outline" onClick={() => void signOut()}>
                  Salir
                </Button>
              ) : (
                <Button asChild className="rounded-full">
                  <Link to="/auth" onClick={close}>
                    Ingresar
                  </Link>
                </Button>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

const FOOTER_COLS: { title: string; items: string[] }[] = [
  {
    title: "Enlaces de interés",
    items: [
      "Gobernación de Boyacá",
      "Canales oficiales de turismo",
      "Puntos de Información Turística",
      "Mapa del sitio",
    ],
  },
  {
    title: "Normatividad",
    items: ["Ley 1712 de transparencia", "Política de privacidad", "Términos y condiciones"],
  },
  { title: "Contacto", items: ["Tunja, Boyacá · Colombia", "Línea de emergencias 123"] },
  {
    title: "Avisos legales",
    items: ["Tratamiento de datos personales", "Derechos de autor de imágenes"],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ink text-bone">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <Logo tone="bone" />
        <div className="mt-10 grid grid-cols-2 gap-8 md:grid-cols-4">
          {FOOTER_COLS.map((c) => (
            <div key={c.title}>
              <h3 className="text-base">{c.title}</h3>
              <ul className="mt-3 space-y-2 text-sm opacity-70">
                {c.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-12 border-t border-bone/15 pt-6 text-xs opacity-60">
          © {new Date().getFullYear()} ¿Qué hay pa' hacer en Boyacá? Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
