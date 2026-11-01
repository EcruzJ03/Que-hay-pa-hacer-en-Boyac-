import { Link } from "@tanstack/react-router";
import { LockKeyhole, LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/Leaf";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth-context";

export function SiteHeader() {
  const { session, isAdmin, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const links = (
    <>
      <Link to="/explorar" onClick={() => setOpen(false)} className="transition hover:text-primary">
        Explorar
      </Link>
      <Link
        to="/mis-viajes"
        onClick={() => setOpen(false)}
        className="transition hover:text-primary"
      >
        Mi viaje
      </Link>
      <a href="/#mapa" onClick={() => setOpen(false)} className="transition hover:text-primary">
        Mapa
      </a>
      {isAdmin && (
        <a href="/admin" onClick={() => setOpen(false)} className="transition hover:text-primary">
          Panel editorial
        </a>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b glass">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" aria-label="Inicio">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm md:flex">{links}</nav>
        <div className="hidden md:block">
          {session ? (
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>
              <LogOut className="h-4 w-4" /> Salir
            </Button>
          ) : (
            <Button asChild size="icon" variant="ghost" aria-label="Ingresar">
              <Link to="/auth">
                <LockKeyhole className="h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Abrir menú">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="flex flex-col gap-6 bg-background pt-14 text-lg">
            <SheetTitle className="sr-only">Menú</SheetTitle>
            {links}
            {session ? (
              <Button variant="outline" onClick={() => void signOut()}>
                Salir
              </Button>
            ) : (
              <Button asChild className="rounded-full">
                <Link to="/auth" onClick={() => setOpen(false)}>
                  Ingresar
                </Link>
              </Button>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

const FOOTER_COLS: { title: string; items: string[] }[] = [
  { title: "Enlaces de interés", items: ["Gobernación de Boyacá", "Canales oficiales de turismo", "Puntos de Información Turística", "Mapa del sitio"] },
  { title: "Normatividad", items: ["Ley 1712 de transparencia", "Política de privacidad", "Términos y condiciones"] },
  { title: "Contacto", items: ["Tunja, Boyacá · Colombia", "Línea de emergencias 123"] },
  { title: "Avisos legales", items: ["Tratamiento de datos personales", "Derechos de autor de imágenes"] },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-ink text-bone">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <Logo tone="bone" />
        <div className="mt-10 grid grid-cols-2 gap-8 md:grid-cols-4">
          {FOOTER_COLS.map((c, i) => (
            <div key={c.title} className="animate-rise" style={{ animationDelay: `${i * 0.08}s` }}>
              <h3 className="text-base">{c.title}</h3>
              <ul className="mt-3 space-y-2 text-sm opacity-70">
                {c.items.map((it) => <li key={it}>{it}</li>)}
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
