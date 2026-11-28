import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Bookmark, Bus, Car, MapPin, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { LeafletMap } from "@/components/site/LeafletMap";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth-context";
import { getPublicContent } from "@/lib/api/content.functions";
import { saveRuta } from "@/lib/api/content.functions";
import { destinoToLugar } from "@/lib/catalog";
import {
  manualPlan,
  escribirRutas,
  leerRutas,
  PENDING_KEY,
  planARuta,
  type Transporte,
} from "@/lib/planner";

export const Route = createFileRoute("/mi-ruta")({
  head: () => ({
    meta: [
      { title: "Planear mi ruta a gusto | Boyacá" },
      {
        name: "description",
        content: "Busque destinos de Boyacá y organice su ruta personalizada por días.",
      },
      { property: "og:title", content: "Planear mi ruta · Boyacá" },
      {
        property: "og:description",
        content: "Elija destinos, su orden y transporte para su próxima ruta.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  component: ManualPlanner,
});

const contentQuery = queryOptions({
  queryKey: ["public-content"],
  queryFn: () => getPublicContent(),
});

function ManualPlanner() {
  const { data } = useSuspenseQuery(contentQuery);
  const catalog = data.destinos.map(destinoToLugar);
  const [query, setQuery] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const [name, setName] = useState("Mi ruta por Boyacá");
  const [transport, setTransport] = useState<Transporte>("bus");
  const [perDay, setPerDay] = useState(2);
  const [selected, setSelected] = useState<string | null>(null);

  const { user } = useAuth();
  const { dark } = useTheme();
  const navigate = useNavigate();

  const plan = manualPlan(ids, transport, perDay, name, catalog);
  const chosen = plan.days.flat();
  const selectedPlace = selected ? catalog.find((l) => l.id === selected) : undefined;

  const pool = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const results = catalog.filter((l) =>
    `${l.nombre} ${l.tags.join(" ")}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .includes(pool),
  );

  const move = (index: number, offset: number) => {
    const next = [...ids];
    const a = next[index];
    const b = next[index + offset];
    if (!a || !b) return;
    next[index] = b;
    next[index + offset] = a;
    setIds(next);
  };

  const save = () => {
    if (!chosen.length) return;
    const ruta = planARuta(plan);
    if (!user) {
      localStorage.setItem(PENDING_KEY, JSON.stringify(ruta));
      toast("Cree su cuenta para guardar su ruta");
      void navigate({ to: "/auth", search: { mode: "signup" } });
      return;
    }
    escribirRutas(user.id, [ruta, ...leerRutas(user.id)]);
    void saveRuta({
      data: {
        id: ruta.id,
        nombre: ruta.nombre,
        transporte: ruta.transporte,
        porDia: ruta.porDia,
        dias: ruta.dias,
        progreso: ruta.progreso ?? 0,
        terminada: ruta.terminada ?? false,
      },
    }).catch(() => toast.error("La ruta quedó localmente guardada; no se pudo sincronizar con Supabase."));
    toast.success("Ruta guardada");
    void navigate({ to: "/mi-viaje" });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Reveal>
        <p className="text-xs uppercase tracking-widest text-terracota">A su gusto</p>
        <h1 className="mt-2 text-4xl md:text-5xl">Planear mi ruta</h1>
      </Reveal>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="min-w-0 space-y-6">
          <Reveal>
            <label className="flex items-center gap-3 rounded-full border bg-card px-4 py-3">
              <Search className="h-4 w-4 text-primary" />
              <input
                aria-label="Buscar destinos"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar destinos…"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>

            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
              {results.map((l) => (
                <article
                  key={l.id}
                  className="flex items-center gap-3 rounded-lg border bg-card p-3"
                >
                  <img
                    src={l.img}
                    alt={l.nombre}
                    className="h-16 w-20 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-xl">{l.nombre}</h2>
                    <p className="truncate text-xs text-muted-foreground">{l.subtitulo}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelected(l.id)}
                    aria-label={`Ver detalles de ${l.nombre}`}
                  >
                    Ver detalles
                  </Button>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    disabled={ids.includes(l.id)}
                    aria-label={`Añadir ${l.nombre}`}
                    onClick={() => {
                      setIds([...ids, l.id]);
                      setSelected(l.id);
                    }}
                  >
                    <Plus />
                  </Button>
                </article>
              ))}
              {!results.length && (
                <p className="py-6 text-sm text-muted-foreground">
                  No encontramos destinos con esa búsqueda.
                </p>
              )}
            </div>
          </Reveal>

          <Reveal>
            <label className="block text-sm">
              Nombre de la ruta
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                className="mt-2 w-full rounded-lg border bg-card p-3"
              />
            </label>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                variant={transport === "bus" ? "default" : "outline"}
                aria-pressed={transport === "bus"}
                onClick={() => setTransport("bus")}
              >
                <Bus />
                Bus
              </Button>
              <Button
                variant={transport === "carro" ? "default" : "outline"}
                aria-pressed={transport === "carro"}
                onClick={() => setTransport("carro")}
              >
                <Car />
                Carro particular
              </Button>
              {transport === "carro" ? (
                <label className="text-sm">
                  Destinos por día
                  <select
                    value={perDay}
                    onChange={(e) => setPerDay(Number(e.target.value))}
                    className="ml-2 rounded-lg border bg-card p-2"
                  >
                    {[1, 2, 3].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <span className="text-xs text-muted-foreground">1 destino por día</span>
              )}
            </div>

            <div className="mt-5 divide-y">
              {plan.days.map((day, di) => (
                <div key={di} className="py-3">
                  <p className="mb-2 text-xs text-primary">Día {di + 1}</p>
                  {day.map((l) => {
                    const index = ids.indexOf(l.id);
                    return (
                      <div key={l.id} className="flex items-center gap-2 py-1">
                        <Button
                          variant="link"
                          className="min-w-0 flex-1 justify-start truncate px-0"
                          onClick={() => setSelected(l.id)}
                        >
                          {index + 1}. {l.nombre}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === 0}
                          aria-label={`Subir ${l.nombre}`}
                          onClick={() => move(index, -1)}
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === ids.length - 1}
                          aria-label={`Bajar ${l.nombre}`}
                          onClick={() => move(index, 1)}
                        >
                          <ArrowDown />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Quitar ${l.nombre}`}
                          onClick={() => {
                            setIds(ids.filter((id) => id !== l.id));
                            setSelected(null);
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {selectedPlace && (
              <section className="mt-5 rounded-2xl border bg-secondary/50 p-4" aria-live="polite">
                <div className="flex items-start gap-3">
                  <img
                    src={selectedPlace.img}
                    alt={selectedPlace.nombre}
                    className="h-20 w-24 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-wider text-terracota">
                      Detalles del municipio
                    </p>
                    <h2 className="mt-1 text-2xl">{selectedPlace.nombre}</h2>
                    <p className="text-sm text-muted-foreground">{selectedPlace.subtitulo}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{selectedPlace.descripcion}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedPlace.tags.map((tag) => (
                    <span key={tag} className="rounded-full border bg-card px-2.5 py-1 text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
                <Button
                  className="mt-4"
                  variant="outline"
                  onClick={() => setSelected(selectedPlace.id)}
                >
                  <MapPin className="h-4 w-4" /> Ver en el mapa
                </Button>
              </section>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Button disabled={!ids.length || !name.trim()} onClick={save}>
                <Bookmark />
                Guardar ruta
              </Button>
              <Button asChild variant="link">
                <Link to="/planear">Planear con IA</Link>
              </Button>
            </div>
          </Reveal>
        </div>

        <section className="h-[420px] lg:sticky lg:top-24 lg:h-[620px]">
          <LeafletMap
            dark={dark}
            selectedId={selected}
            onSelect={setSelected}
            points={(chosen.length ? chosen : catalog).map((l, i) => ({
              id: l.id,
              title: l.nombre,
              lat: l.lat,
              lng: l.lng,
              label: chosen.length ? String(i + 1) : "•",
            }))}
          />
        </section>
      </div>
    </div>
  );
}
