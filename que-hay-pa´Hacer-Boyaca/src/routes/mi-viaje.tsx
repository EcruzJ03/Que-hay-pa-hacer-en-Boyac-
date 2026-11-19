import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Bus, Car, CalendarDays, MapPin, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { escribirRutas, leerRutas, PENDING_KEY, type RutaGuardada } from "@/lib/planner";
import { Reveal } from "@/components/site/Reveal";
import { getPublicContent } from "@/lib/api/content.functions";
import { destinoToLugar } from "@/lib/catalog";
import { ReviewForm } from "@/components/site/ReviewForm";
import { Button } from "@/components/ui/button";
import { UserNavigation } from "@/components/site/UserNavigation";

export const Route = createFileRoute("/mi-viaje")({
  head: () => ({
    meta: [
      { title: "Mi viaje · Rutas guardadas | ¿Qué hay pa' hacer en Boyacá?" },
      { name: "description", content: "Sus rutas guardadas por los destinos de Boyacá." },
      { property: "og:title", content: "Mi viaje · Rutas guardadas" },
      { property: "og:description", content: "Revise y organice sus rutas por Boyacá." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  component: MiViaje,
});

const contentQuery = queryOptions({
  queryKey: ["public-content"],
  queryFn: () => getPublicContent(),
});

function MiViaje() {
  const { data } = useSuspenseQuery(contentQuery);
  const catalog = data.destinos.map(destinoToLugar);
  const { user, ready } = useAuth();
  const [rutas, setRutas] = useState<RutaGuardada[]>([]);
  const uid = user?.id;
  useEffect(() => {
    if (!uid) return;
    let list = leerRutas(uid);
    const pend = localStorage.getItem(PENDING_KEY);
    if (pend) {
      try {
        list = [JSON.parse(pend) as RutaGuardada, ...list];
        escribirRutas(uid, list);
      } catch {
        /* ignorar */
      }
      localStorage.removeItem(PENDING_KEY);
    }
    setRutas(list);
  }, [uid]);
  const borrar = (id: string) => {
    if (!uid) return;
    const next = rutas.filter((r) => r.id !== id);
    escribirRutas(uid, next);
    setRutas(next);
  };
  const byId = (id: string) => catalog.find((l) => l.id === id);

  if (!ready)
    return <div className="mx-auto my-12 h-64 max-w-6xl animate-pulse rounded-lg bg-muted" />;
  if (!user)
    return (
      <Reveal className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-4xl">Guarde sus rutas</h1>
        <p className="mt-3 text-muted-foreground">
          Cree una cuenta para ver aquí los itinerarios que arme con Sumercé Bot.
        </p>
        <Link
          to="/auth"
          search={{ mode: "signup" }}
          className="mt-6 inline-flex rounded-full bg-primary px-5 py-2.5 text-sm text-primary-foreground"
        >
          Crear cuenta
        </Link>
      </Reveal>
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-terracota">Mi viaje</p>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <p className="mb-2 break-words text-sm text-muted-foreground">
              Bienvenido, {user.name}
            </p>
            <h1 className="text-4xl md:text-5xl">Sus rutas guardadas</h1>
          </div>
          <Button asChild>
            <Link to="/mi-ruta">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Nueva ruta</span>
            </Link>
          </Button>
        </div>
      </Reveal>
      <Reveal>
        <UserNavigation active="routes" />
      </Reveal>

      {rutas.length === 0 ? (
        <Reveal className="mt-10 border-t py-12 text-center text-muted-foreground">
          <p>Aún no tiene rutas guardadas.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link to="/mi-ruta">Planear mi ruta</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/planear">Planear con IA</Link>
            </Button>
          </div>
        </Reveal>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {rutas.map((r, i) => {
            const first = byId(r.dias[0]?.[0] ?? "");
            const total = r.dias.flat().length;
            const T = r.transporte === "bus" ? Bus : Car;
            return (
              <Reveal key={r.id} delay={i * 0.08}>
                <article className="group overflow-hidden rounded-3xl border bg-card transition hover:shadow-soft">
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={first?.img}
                      alt={r.nombre}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-veil" />
                    <h2 className="absolute bottom-3 left-4 right-4 text-2xl text-bone">
                      {r.nombre}
                    </h2>
                  </div>
                  <div className="p-4">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <CalendarDays className="h-4 w-4" />
                        {r.dias.length} {r.dias.length === 1 ? "día" : "días"} · {total} destinos
                      </span>
                      <span className="flex items-center gap-1.5 capitalize">
                        <T className="h-4 w-4" />
                        {r.transporte}
                      </span>
                    </p>
                    <ol className="mt-3 space-y-2 text-sm">
                      {r.dias.map((d, di) => (
                        <li key={di}>
                          <p className="text-xs font-medium text-primary">Día {di + 1}</p>
                          {d.map((id) => (
                            <p key={id} className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 text-primary" />
                              {byId(id)?.nombre ?? id}
                            </p>
                          ))}
                        </li>
                      ))}
                    </ol>
                    <p className="mt-3 text-xs text-muted-foreground">
                      Guardada el {new Date(r.creada).toLocaleDateString("es-CO")}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => borrar(r.id)}
                      className="mt-3 text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Eliminar
                    </Button>
                    <h3 className="mb-3 mt-4 text-xl">Califique su ruta</h3>
                    <ReviewForm target={`ruta:${r.id}`} />
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
