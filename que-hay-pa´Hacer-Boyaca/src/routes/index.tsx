import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, CalendarDays, MapPin, Search, ShieldCheck } from "lucide-react";
import { HeroCarousel } from "@/components/site/HeroCarousel";
import { SiteFooter, SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { getPublicContent, type Destino, type Slide } from "@/lib/content.functions";
import { Reveal } from "@/components/shared/Reveal";

export const Route = createFileRoute("/")({
  loader: () => getPublicContent(),
  component: Index,
});

function Index() {
  const initial = Route.useLoaderData();
  const [content, setContent] = useState<{ slides: Slide[]; destinos: Destino[] }>(initial);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Destino | null>(initial.destinos[0] ?? null);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void getPublicContent().then((next) => active && setContent(next));
    };
    const channel = supabase
      .channel("ruta-viva-public-content")
      .on("postgres_changes", { event: "*", schema: "public", table: "destinos" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "slides" }, refresh)
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const filteredDestinations = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("es-CO");
    if (!term) return content.destinos;
    return content.destinos.filter((destination) =>
      [destination.nombre, destination.provincia, destination.tipo].some((value) =>
        value.toLocaleLowerCase("es-CO").includes(term),
      ),
    );
  }, [content.destinos, search]);

  useEffect(() => {
    if (selected && filteredDestinations.some((destination) => destination.id === selected.id))
      return;
    setSelected(filteredDestinations[0] ?? null);
  }, [filteredDestinations, selected]);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <HeroCarousel slides={content.slides} />
        <Reveal>
          <section className="mx-auto max-w-6xl px-4 py-16 md:py-24" id="destinos">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-terracota">
                  La ruta empieza aquí
                </p>
                <h2 className="mt-3 text-4xl leading-none md:text-6xl">
                  Cincuenta formas de vivir Boyacá
                </h2>
                <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">
                  Pueblos de adobe, páramos de niebla y agua fría. Explore destinos verificados y
                  arme su próxima escapada, sumercé.
                </p>
              </div>
              <div className="relative w-full md:max-w-xs">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar destino o provincia"
                  className="h-11 rounded-full pl-10"
                  aria-label="Buscar destinos"
                />
              </div>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDestinations.slice(0, 9).map((destination) => (
                <button
                  key={destination.id}
                  type="button"
                  onClick={() => setSelected(destination)}
                  className={`group overflow-hidden rounded-[18px] border bg-card text-left shadow-soft transition hover:-translate-y-1 hover:shadow-float ${selected?.id === destination.id ? "ring-2 ring-primary" : ""}`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                    <img
                      src={destination.imagen_url ?? "/images/slide-villa.jpg"}
                      alt={destination.nombre}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-bone/90 px-3 py-1 text-xs font-medium capitalize text-ink">
                      {destination.tipo.replace("_", " ")}
                    </span>
                  </div>
                  <div className="p-5">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      {destination.provincia}
                    </p>
                    <h3 className="mt-2 text-2xl">{destination.nombre}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                      {destination.descripcion}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      Ver ubicación <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </Reveal>
        <Reveal delay={80}>
          <section className="bg-ink py-16 text-bone md:py-24" id="mapa">
            <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-ochre">
                  Mapa vivo
                </p>
                <h2 className="mt-3 text-4xl leading-tight md:text-6xl">
                  Mire hacia dónde apunta la próxima aventura.
                </h2>
                <p className="mt-5 max-w-md leading-7 text-bone/70">
                  Seleccione un destino para abrir su ubicación en Google Maps.
                </p>
                {selected && (
                  <div className="mt-8 rounded-[18px] border border-bone/15 bg-bone/5 p-5">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-1 h-5 w-5 text-ochre" />
                      <div>
                        <p className="text-xl font-medium">{selected.nombre}</p>
                        <p className="mt-1 text-sm text-bone/60">
                          {selected.latitud.toFixed(4)}, {selected.longitud.toFixed(4)}
                        </p>
                      </div>
                    </div>
                    <Button asChild className="mt-5 rounded-full bg-bone text-ink hover:bg-ochre">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${selected.latitud},${selected.longitud}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Abrir en Google Maps <ArrowUpRight className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                )}
              </div>
              <div className="relative min-h-[360px] overflow-hidden rounded-[24px] border border-bone/10 bg-[radial-gradient(circle_at_30%_20%,rgba(200,100,50,.25),transparent_32%),linear-gradient(145deg,#25382d,#111811)] p-5 shadow-float">
                <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:48px_48px]" />
                {filteredDestinations.slice(0, 18).map((destination, index) => (
                  <button
                    key={destination.id}
                    type="button"
                    aria-label={`Seleccionar ${destination.nombre}`}
                    onClick={() => setSelected(destination)}
                    className={`absolute z-10 h-4 w-4 rounded-full border-2 border-bone transition ${selected?.id === destination.id ? "scale-150 bg-ochre shadow-[0_0_0_8px_rgba(200,100,50,.2)]" : "bg-moss hover:scale-125"}`}
                    style={{
                      left: `${12 + ((index * 37) % 76)}%`,
                      top: `${16 + ((index * 29) % 68)}%`,
                    }}
                  />
                ))}
                <div className="absolute bottom-5 left-5 rounded-full bg-ink/70 px-4 py-2 text-xs uppercase tracking-[0.2em] text-bone/70">
                  Boyacá · Colombia
                </div>
              </div>
            </div>
          </section>
        </Reveal>
        <Reveal delay={140}>
          <section
            className="mx-auto grid max-w-6xl gap-4 px-4 py-16 md:grid-cols-3 md:py-24"
            id="acceso"
          >
            <Feature
              icon={<CalendarDays />}
              title="Agenda local"
              text="Ferias, fiestas y planes para elegir fechas con intención."
            />
            <Feature
              icon={<ShieldCheck />}
              title="Datos verificados"
              text="Contenido público filtrado por políticas RLS en Supabase."
            />
            <Feature
              icon={<MapPin />}
              title="Rutas a su medida"
              text="Guarde destinos y convierta la inspiración en un plan."
            />
          </section>
        </Reveal>
      </main>
      <SiteFooter />
    </div>
  );
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <article className="rounded-[18px] border bg-card p-6 shadow-soft">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
        {icon}
      </div>
      <h3 className="mt-5 text-2xl">{title}</h3>
      <p className="mt-2 leading-6 text-muted-foreground">{text}</p>
    </article>
  );
}
