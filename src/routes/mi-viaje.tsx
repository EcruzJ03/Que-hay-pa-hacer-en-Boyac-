import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Bus, Car, CalendarDays, CheckCircle2, MapPin, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { escribirRutas, leerRutas, PENDING_KEY, type RutaGuardada } from "@/lib/planner";
import {
  deleteRuta,
  myRutas,
  saveRuta,
  type RutaConCalificacion,
} from "@/lib/api/content.functions";
import { Reveal } from "@/components/site/Reveal";
import { getPublicContent } from "@/lib/api/content.functions";
import { destinoToLugar } from "@/lib/catalog";
import { RutaReviewForm } from "@/components/site/ReviewForm";
import { PqrsdForm } from "@/components/site/Pqrsd";
import { LeafletMap } from "@/components/site/LeafletMap";
import { Button } from "@/components/ui/button";
import { UserNavigation } from "@/components/site/UserNavigation";
import { useTheme } from "@/lib/theme";
import { toast } from "sonner";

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
  const { dark } = useTheme();
  const [rutas, setRutas] = useState<RutaGuardada[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const uid = user?.id;

  useEffect(() => {
    if (!uid) return;
    let list = leerRutas(uid);
    let pendingRoute: RutaGuardada | null = null;
    const pend = localStorage.getItem(PENDING_KEY);
    if (pend) {
      try {
        pendingRoute = JSON.parse(pend) as RutaGuardada;
        list = [pendingRoute, ...list];
        escribirRutas(uid, list);
      } catch {
        /* Ignorar una ruta pendiente corrupta. */
      }
      localStorage.removeItem(PENDING_KEY);
    }
    const remotePromise = pendingRoute
      ? saveRuta({
          data: {
            id: pendingRoute.id,
            nombre: pendingRoute.nombre,
            transporte: pendingRoute.transporte,
            porDia: pendingRoute.porDia,
            dias: pendingRoute.dias,
            progreso: pendingRoute.progreso ?? 0,
            terminada: pendingRoute.terminada ?? false,
          },
        }).then(() => myRutas())
      : myRutas();
    void remotePromise
      .then((remote) => {
        const mapped = remote.map((route: RutaConCalificacion) => ({
          id: route.id,
          nombre: route.nombre,
          creada: route.created_at,
          transporte: route.transporte as RutaGuardada["transporte"],
          porDia: route.por_dia,
          dias: Array.isArray(route.dias) ? (route.dias as string[][]) : [],
          progreso: route.progreso,
          terminada: route.terminada,
        }));
        setRutas(mapped);
        escribirRutas(uid, mapped);
      })
      .catch(() => setRutas(list));
  }, [uid]);

  const byId = (id: string) => catalog.find((l) => l.id === id);
  const selectedRoute = rutas.find((r) => r.id === selectedId) ?? null;
  const routePlaces = useMemo(
    () =>
      selectedRoute
        ? selectedRoute.dias.flatMap((day) =>
            day.map((id) => byId(id)).filter((p): p is NonNullable<typeof p> => Boolean(p)),
          )
        : [],
    [selectedRoute, catalog],
  );
  const progress = selectedRoute
    ? Math.min(Math.max(selectedRoute.progreso ?? 0, 0), routePlaces.length)
    : 0;
  const current = routePlaces[Math.min(progress, Math.max(routePlaces.length - 1, 0))];

  const persist = (next: RutaGuardada[]) => {
    if (!uid) return;
    escribirRutas(uid, next);
    setRutas(next);
  };
  const advance = () => {
    if (!selectedRoute || !uid || !routePlaces.length || selectedRoute.terminada) return;
    const nextProgress = Math.min(progress + 1, routePlaces.length);
    const nextRoutes = rutas.map((route) =>
      route.id === selectedRoute.id
        ? { ...route, progreso: nextProgress, terminada: nextProgress >= routePlaces.length }
        : route,
    );
    persist(nextRoutes);
    const updated = nextRoutes.find((route) => route.id === selectedRoute.id);
    if (updated)
      void saveRuta({
        data: {
          id: updated.id,
          nombre: updated.nombre,
          transporte: updated.transporte,
          porDia: updated.porDia,
          dias: updated.dias,
          progreso: updated.progreso ?? 0,
          terminada: updated.terminada ?? false,
        },
      }).catch(() => toast.error("No se pudo sincronizar el avance"));
  };
  const borrar = (id: string) => {
    if (!uid) return;
    persist(rutas.filter((r) => r.id !== id));
    void deleteRuta({ data: { id } }).catch(() => undefined);
    if (selectedId === id) setSelectedId(null);
  };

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

      {selectedRoute && current && (
        <section
          className="mt-8 rounded-3xl border bg-card p-4 shadow-soft md:p-6"
          aria-label="Recorrido de la ruta"
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-terracota">Recorrido activo</p>
              <h2 className="mt-1 text-3xl">{selectedRoute.nombre}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {progress} de {routePlaces.length} destinos alcanzados
              </p>
            </div>
            {selectedRoute.terminada ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-2 text-sm text-primary">
                <CheckCircle2 className="h-4 w-4" /> Ruta terminada
              </span>
            ) : (
              <Button onClick={advance}>
                <MapPin className="h-4 w-4" /> Avanzar al siguiente destino
              </Button>
            )}
          </div>
          <div className="grid gap-5 lg:grid-cols-[1fr_1.25fr]">
            <div className="rounded-2xl border bg-secondary/50 p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                {selectedRoute.terminada ? "Último destino" : "Destino actual"}
              </p>
              <h3 className="mt-1 text-2xl">{current.nombre}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{current.subtitulo}</p>
              <div className="mt-4 space-y-2 text-sm">
                {routePlaces.map((place, index) => (
                  <div
                    key={place.id}
                    className={`flex items-center gap-2 ${index < progress ? "text-muted-foreground line-through" : index === progress ? "font-medium text-primary" : ""}`}
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border text-xs">
                      {index + 1}
                    </span>
                    {place.nombre}
                  </div>
                ))}
              </div>
            </div>
            <div className="min-h-[360px]">
              <LeafletMap
                dark={dark}
                selectedId={current.id}
                onSelect={() => undefined}
                focusIds={routePlaces.map((place) => place.id)}
                points={routePlaces.map((place, index) => ({
                  id: place.id,
                  title: place.nombre,
                  lat: place.lat,
                  lng: place.lng,
                  label: String(index + 1),
                }))}
              />
            </div>
          </div>
          {selectedRoute.terminada && (
            <div className="mt-6 border-t pt-5">
              <h3 className="mb-3 text-xl">Califique su ruta</h3>
              <RutaReviewForm routeId={selectedRoute.id} />
            </div>
          )}
        </section>
      )}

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
            const reached = Math.min(r.progreso ?? 0, total);
            const T = r.transporte === "bus" ? Bus : Car;
            return (
              <Reveal key={r.id} delay={i * 0.08}>
                <article
                  className={`group overflow-hidden rounded-3xl border bg-card transition hover:shadow-soft ${selectedId === r.id ? "ring-2 ring-primary" : ""}`}
                >
                  <button
                    type="button"
                    className="block w-full text-left"
                    onClick={() => setSelectedId(r.id)}
                    aria-label={`Abrir recorrido ${r.nombre}`}
                  >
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
                  </button>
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
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${total ? (reached / total) * 100 : 0}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {r.terminada
                        ? "Ruta terminada"
                        : `${reached} de ${total} destinos alcanzados`}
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
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      )}

      <Reveal className="mt-12 grid gap-8 border-t pt-10 md:grid-cols-2">
        <div>
          <h2 className="mb-2 text-3xl">Atención al viajero</h2>
          <p className="mb-5 text-sm text-muted-foreground">
            Radique una petición, queja, reclamo, sugerencia o felicitación.
          </p>
          <PqrsdForm />
        </div>
        <div className="rounded-2xl border bg-secondary/40 p-5">
          <h2 className="text-2xl">Sus reseñas</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            La calificación se habilita dentro del recorrido únicamente cuando marque una ruta como
            terminada.
          </p>
        </div>
      </Reveal>
    </div>
  );
}
