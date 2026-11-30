import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowUpRight, CalendarDays, MapPin, Search } from "lucide-react";
import { colombiaToday, dateLabel, upcomingEvents, type TownEvent } from "@/lib/events";
import { getEvents } from "@/lib/api/events.functions";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { ModuleSkeleton } from "@/components/site/ModuleSkeleton";
import { EventDetails } from "@/components/site/EventDetails";

export const Route = createFileRoute("/eventos")({
  head: () => ({
    meta: [
      { title: "Eventos próximos en Boyacá | ¿Qué hay pa' hacer en Boyacá?" },
      {
        name: "description",
        content:
          "Explore próximas fiestas, encuentros y celebraciones en Boyacá, con programación y gastronomía.",
      },
      { property: "og:title", content: "Eventos próximos · Boyacá" },
      {
        property: "og:description",
        content: "Un calendario de celebraciones, música y sabores por los municipios de Boyacá.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(eventsQuery),
  pendingComponent: ModuleSkeleton,
  component: EventsPage,
});

const eventsQuery = queryOptions({
  queryKey: ["public-events"],
  queryFn: () => getEvents(),
  // Admin y visitantes vuelven a leer la misma relación evento_media.
  // Esto refleja portadas nuevas sin obligar al visitante a recargar.
  refetchInterval: 10_000,
  refetchIntervalInBackground: true,
  refetchOnWindowFocus: true,
});

function EventsPage() {
  const { data: storedEvents } = useSuspenseQuery(eventsQuery);
  const [today, setToday] = useState<string | null>(null);
  const [month, setMonth] = useState("all");
  const [town, setTown] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<TownEvent | null>(null);
  useEffect(() => {
    const update = () => setToday(colombiaToday());
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, []);
  if (!today) return <ModuleSkeleton />;
  const upcoming = upcomingEvents(storedEvents, today);
  const months = [
    ...new Set(upcoming.flatMap((e) => [e.start.slice(0, 7), e.end.slice(0, 7)])),
  ].sort();
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const events = upcomingEvents(storedEvents, today, month, town).filter((e) =>
    normalize(`${e.title} ${e.town}`).includes(normalize(search)),
  );
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <Reveal>
        <p className="text-xs uppercase tracking-widest text-terracota">La agenda de Boyacá</p>
        <h1 className="mt-3 text-4xl md:text-6xl">Eventos próximos</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Fiestas, luces y sabores para su próxima escapada.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Programación y multimedia administradas desde Supabase. Los precios y artistas se muestran
          como oficiales únicamente cuando así se publican.
        </p>
      </Reveal>
      <Reveal className="my-8 flex flex-wrap gap-3">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-card px-3">
          <Search className="h-4 w-4 shrink-0 text-primary" />
          <input
            aria-label="Buscar eventos"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar fiesta o municipio…"
            className="h-11 min-w-0 w-full bg-transparent text-sm outline-none"
          />
        </label>
        <select
          aria-label="Mes de los eventos"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="h-11 max-w-full rounded-lg border bg-card px-3 text-sm"
        >
          <option value="all">Próximos meses</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {new Intl.DateTimeFormat("es-CO", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              }).format(new Date(`${m}-01T12:00:00Z`))}
            </option>
          ))}
        </select>
        <select
          aria-label="Municipio de los eventos"
          value={town}
          onChange={(e) => setTown(e.target.value)}
          className="h-11 max-w-full rounded-lg border bg-card px-3 text-sm"
        >
          <option value="all">Todos los municipios</option>
          {[...new Set(upcoming.map((e) => e.town))].sort().map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Reveal>
      <p aria-live="polite" className="mb-5 text-sm text-muted-foreground">
        {events.length} eventos próximos
      </p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event, i) => (
          <Reveal key={event.id} delay={i * 0.05}>
            <article className="h-full overflow-hidden rounded-lg border bg-card">
              <Button
                variant="ghost"
                onClick={() => setSelected(event)}
                aria-label={`Ver ${event.title}`}
                className="group block h-auto w-full whitespace-normal p-0 text-left hover:bg-secondary"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    src={event.image}
                    alt={`Celebración ilustrativa en Boyacá`}
                    loading="lazy"
                    width={1536}
                    height={1024}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 left-3 rounded bg-background px-3 py-1 text-xs text-foreground">
                    {dateLabel(event.start)}
                  </span>
                </div>
                <div className="p-5">
                  <p className="flex items-center gap-1 text-xs text-terracota">
                    <MapPin className="h-3 w-3" />
                    {event.town} · Boyacá
                  </p>
                  <h2 className="mt-2 text-2xl">{event.title}</h2>
                  <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                    <CalendarDays className="h-4 w-4 shrink-0" />
                    Hasta el {dateLabel(event.end)}
                  </p>
                  <span className="mt-5 flex items-center justify-between text-sm text-primary">
                    Ver programación
                    <ArrowUpRight />
                  </span>
                </div>
              </Button>
            </article>
          </Reveal>
        ))}
      </div>
      {!events.length && (
        <div className="border-y py-16 text-center">
          <CalendarDays className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-4 text-2xl">Sin eventos próximos para esta selección</h2>
          <Button
            variant="link"
            onClick={() => {
              setMonth("all");
              setTown("all");
              setSearch("");
            }}
          >
            Ver todos los próximos
          </Button>
        </div>
      )}
      <EventDetails
        key={selected?.id ?? "closed"}
        event={selected}
        onClose={() => setSelected(null)}
      />
    </section>
  );
}
