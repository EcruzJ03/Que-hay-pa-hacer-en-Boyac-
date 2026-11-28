import { useEffect, useState } from "react";
import { Cookie, X } from "lucide-react";
import { Button } from "@/components/ui/button";
/*SECCION DE COOKIES PERSONALIZADA PARA LA PAGINA, SOLO SE MUESTRA AL INICIO

*/
const CONSENT_KEY = "boyaca-cookie-consent";

type Consent = "accepted" | "essential" | null;

export function CookieNotice() {
  const [consent, setConsent] = useState<Consent>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(CONSENT_KEY);
    if (stored === "accepted" || stored === "essential") setConsent(stored);
    setReady(true);
  }, []);

  const save = (value: Exclude<Consent, null>) => {
    window.localStorage.setItem(CONSENT_KEY, value);
    setConsent(value);
  };
  //ANIMACION Y SALIDA DE LA VENTANA EMERGENTE
  if (!ready || consent) return null;

  return (
    <aside
      aria-label="Aviso de políticas de cookies"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl rounded-3xl border border-primary/15 bg-card/95 p-5 shadow-float backdrop-blur-xl md:inset-x-auto md:bottom-6 md:p-6"
    >
      <div className="flex gap-4">
        <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary sm:flex">
          <Cookie className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-xl text-foreground">Cuidamos su visita</h2>
            <button
              type="button"
              onClick={() => save("essential")}
              className="rounded-full p-1 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              aria-label="Cerrar aviso y usar solo cookies esenciales"
              title="Cerrar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Usamos almacenamiento esencial para recordar sus preferencias de sesión y apariencia. No
            usamos cookies publicitarias ni vendemos sus datos. Puede aceptar todas las preferencias
            o continuar solo con las esenciales.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => save("accepted")}
              className="rounded-full"
            >
              Aceptar preferencias
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => save("essential")}
              className="rounded-full"
            >
              Solo esenciales
            </Button>
            <span className="text-xs text-muted-foreground">
              Puede cambiar esta decisión borrando los datos del sitio.
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
