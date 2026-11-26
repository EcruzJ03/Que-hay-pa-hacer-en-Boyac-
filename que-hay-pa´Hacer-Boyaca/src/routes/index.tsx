import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Suspense, useMemo, useState } from "react";
import { ArrowRight, Compass, Landmark, MapPin, Mountain, Route as RouteIcon } from "lucide-react";
import { getPublicContent, type Destino } from "@/lib/api/content.functions";
import { HeroCarousel, HeroSkeleton } from "@/components/site/HeroCarousel";
import { DestinosMap } from "@/components/site/DestinosMap";
import { DestinoDetails } from "@/components/site/DestinoDetails";
import { openSumerce } from "@/components/site/sumerce-bot-events";
import { Reveal } from "@/components/site/Reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

const contentQuery = queryOptions({
  queryKey: ["public-content"],
  queryFn: () => getPublicContent(),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "¿Qué hay pa' hacer en Boyacá? · 50 destinos imperdibles" },
      {
        name: "description",
        content:
          "Pueblos coloniales, páramos, lagos y termales: descubra y planee su viaje por los 50 destinos de Boyacá.",
      },
      { property: "og:title", content: "¿Qué hay pa' hacer en Boyacá?" },
      {
        property: "og:description",
        content: "Descubra los destinos mas maravillosos que no se puede perder en Boyacá.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  pendingComponent: HeroSkeleton,
  component: Home,
});

const INTERESES = [
  { tipo: "pueblo", label: "Pueblos coloniales", Icon: Landmark },
  { tipo: "parque", label: "Páramos y parques", Icon: Mountain },
  { tipo: "paisaje", label: "Paisajes y lagos", Icon: Compass },
  { tipo: "sitio_historico", label: "Historia", Icon: MapPin },
] as const;

const RUTA_DEFINITIONS = [
  {
    t: "Pueblos del altiplano",
    ids: ["villa-de-leyva", "raquira", "sutamarchan"],
    img: "/images/slide-villa.png",
  },
  {
    t: "Naturaleza y páramos",
    ids: ["iguaque", "paramo-de-oceta", "paramo-de-pisba"],
    img: "public/images/slide-paramo.png",
  },
  {
    t: "Lago y termales",
    ids: ["paipa", "lago-de-tota", "iza"],
    img: "public/images/slide-tota.png",
  },
  {
    t: "Patrimonio y artesanías",
    ids: ["nobsa", "tibasosa", "mongui"],
    img: "public/images/slide-artesania.png",
  },
];

function Home() {
  const { data } = useSuspenseQuery(contentQuery);
  const destinos: Destino[] = data.destinos;
  return (
    <>
      <div className="relative">
        <HeroCarousel slides={data.slides} />
      </div>
      {data.warning && (
        <div className="mx-auto mt-4 max-w-6xl px-4" role="status">
          <p className="rounded-2xl border border-ochre/30 bg-ochre/10 px-4 py-3 text-sm text-foreground">
            {data.warning} Puede revisar la configuración de Supabase y volver a intentar.
          </p>
        </div>
      )}
      <Metrics total={destinos.length} />
      <Suspense fallback={<CardsSkeleton />}>
        <Explorer destinos={destinos} />
      </Suspense>
      <Rutas destinos={destinos} />
      <Provincias destinos={destinos} />
      <Invite />
    </>
  );
}

function Metrics({ total }: { total: number }) {
  return (
    <section className="mx-auto max-w-5xl px-4 pt-8">
      <Reveal>
        <div className="grid grid-cols-3 divide-x text-center">
          <Metric n={total} l="destinos" />
          <Metric n={6} l="provincias" />
          <Metric n={RUTA_DEFINITIONS.length} l="rutas listas" />
        </div>
      </Reveal>
    </section>
  );
}

function Metric({ n, l }: { n: number; l: string }) {
  return (
    <div>
      <p className="font-display text-3xl md:text-4xl">{n}</p>
      <p className="text-xs uppercase tracking-widest text-muted-foreground">{l}</p>
    </div>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <Reveal className="mb-8">
      <p className="text-xs uppercase tracking-[0.3em] text-terracota">{kicker}</p>
      <h2 className="mt-2 text-4xl md:text-5xl">{title}</h2>
    </Reveal>
  );
}

function Explorer({ destinos }: { destinos: Destino[] }) {
  const [tipo, setTipo] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const list = useMemo(
    () => (tipo ? destinos.filter((d) => d.tipo === tipo) : destinos),
    [destinos, tipo],
  );
  const selectedDestino = destinos.find((destino) => destino.id === detailsId) ?? null;

  return (
    <section id="explorar" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-24">
      <SectionTitle kicker="Descubra por interés" title="Explore y descubra" />
      <Reveal className="mb-6 flex gap-2 overflow-x-auto pb-2">
        <Chip
          active={tipo === null}
          onClick={() => setTipo(null)}
          label={`Todos · ${destinos.length}`}
        />
        {INTERESES.map(({ tipo: t, label, Icon }) => (
          <Chip
            key={t}
            active={tipo === t}
            onClick={() => setTipo(t)}
            label={`${label} · ${destinos.filter((d) => d.tipo === t).length}`}
            icon={<Icon className="h-4 w-4" />}
          />
        ))}
      </Reveal>
      <div id="mapa" className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
          {list.map((d, i) => (
            <Reveal key={d.id} delay={Math.min(i, 8) * 0.04}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSel(d.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSel(d.id);
                  }
                }}
                className={`flex w-full gap-4 rounded-2xl border bg-card p-3 text-left transition hover:shadow-soft ${sel === d.id ? "ring-2 ring-primary" : ""}`}
              >
                {d.imagen_url ? (
                  <img
                    src={d.imagen_url}
                    alt={d.nombre}
                    loading="lazy"
                    className="h-20 w-24 shrink-0 rounded-xl object-cover"
                    width={96}
                    height={80}
                  />
                ) : (
                  <Skeleton className="h-20 w-24 shrink-0 rounded-xl" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">{d.provincia}</p>
                  <h3 className="truncate text-xl">{d.nombre}</h3>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{d.descripcion}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-auto shrink-0 self-end"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSel(d.id);
                    setDetailsId(d.id);
                  }}
                >
                  Detalles
                </Button>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="h-[420px] lg:sticky lg:top-24 lg:h-[560px]">
          <DestinosMap destinos={list} selectedId={sel} onSelect={setSel} />
        </div>
      </div>
      <DestinoDetails destino={selectedDestino} onClose={() => setDetailsId(null)} />
    </section>
  );
}

function Chip({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`}
    >
      {icon}
      {label}
    </button>
  );
}

function Rutas({ destinos }: { destinos: Destino[] }) {
  const rutas = RUTA_DEFINITIONS.map((route) => {
    const places = route.ids
      .map((id) => destinos.find((destino) => destino.slug === id || destino.id === id))
      .filter((destino): destino is Destino => Boolean(destino));
    return {
      ...route,
      d: places.map((place) => place.nombre).join(" · "),
      img: places.find((place) => place.imagen_url)?.imagen_url ?? route.img,
    };
  });
  return (
    <section id="rutas" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-24">
      <SectionTitle kicker="Rutas listas para usted" title="Arranque por aquí, sumercé" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rutas.map((r, i) => (
          <Reveal key={r.t} delay={i * 0.08}>
            <button
              onClick={() => openSumerce(`Arme una ruta de ${r.t}: ${r.d}`)}
              className="group relative aspect-[3/4] w-full overflow-hidden rounded-3xl text-left"
            >
              {r.img ? (
                <img
                  src={r.img}
                  alt={r.t}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
                />
              ) : (
                <div className="absolute inset-0 bg-primary/20" aria-hidden="true" />
              )}
              <div className="absolute inset-0 bg-veil" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-bone">
                <RouteIcon className="mb-2 h-4 w-4 opacity-80" />
                <h3 className="text-2xl">{r.t}</h3>
                <p className="mt-1 text-xs opacity-80">{r.d}</p>
              </div>
            </button>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Provincias({ destinos }: { destinos: Destino[] }) {
  const grupos = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of destinos) m.set(d.provincia, (m.get(d.provincia) ?? 0) + 1);
    return [...m.entries()];
  }, [destinos]);
  return (
    <section className="mx-auto max-w-6xl px-4 pt-24">
      <SectionTitle kicker="Provincias" title="Boyacá por zonas" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {grupos.map(([p, n], i) => (
          <Reveal key={p} delay={i * 0.06} className="rounded-2xl border bg-card p-5">
            <p className="font-display text-xl md:text-2xl">{p}</p>
            <p className="mt-1 text-sm text-muted-foreground">{n} destinos</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Invite() {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-24">
      <Reveal className="flex flex-col items-start gap-6 rounded-3xl bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:justify-between md:p-12">
        <div>
          <h2 className="text-3xl md:text-4xl">
            Guarde, agende y <span className="font-accent text-ochre">viaje.</span>
          </h2>
          <p className="mt-2 max-w-md text-sm opacity-80">
            Cree su cuenta para agendar viajes, rutas y vuelos a cualquiera de los destinos.
          </p>
        </div>
        <Link
          to="/auth"
          search={{ mode: "signup" }}
          className="inline-flex items-center gap-2 rounded-full bg-bone px-6 py-3 text-sm text-ink hover:bg-ochre"
        >
          Crear cuenta <ArrowRight className="h-4 w-4" />
        </Link>
      </Reveal>
    </section>
  );
}

function CardsSkeleton() {
  return (
    <div className="mx-auto grid max-w-6xl gap-3 px-4 pt-24">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}
