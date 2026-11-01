import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteHeader";
import { Input } from "@/components/ui/input";
import { getPublicContent } from "@/lib/content.functions";

export const Route = createFileRoute("/explorar")({
  loader: () => getPublicContent(),
  component: ExplorePage,
});

function ExplorePage() {
  const { destinos } = Route.useLoaderData();
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("Todas");
  const provinces = [...new Set(destinos.map((destination) => destination.provincia))];
  const filtered = useMemo(
    () =>
      destinos.filter((destination) => {
        const term = query.trim().toLocaleLowerCase("es-CO");
        return (
          (!term ||
            `${destination.nombre} ${destination.provincia} ${destination.tipo}`
              .toLocaleLowerCase("es-CO")
              .includes(term)) &&
          (province === "Todas" || destination.provincia === province)
        );
      }),
    [destinos, province, query],
  );
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-terracota">Explorar Boyacá</p>
            <h1 className="mt-3 text-5xl">Encuentre su próximo destino</h1>
            <p className="mt-4 text-muted-foreground">
              Mostrando {filtered.length} de {destinos.length} destinos verificados.
            </p>
          </div>
          <div className="relative w-full md:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="rounded-full pl-10"
              placeholder="Buscar pueblo, páramo…"
              aria-label="Buscar destinos"
            />
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setProvince("Todas")}
            className={`rounded-full border px-4 py-2 text-sm ${province === "Todas" ? "bg-primary text-primary-foreground" : "bg-card"}`}
          >
            Todas
          </button>
          {provinces.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setProvince(item)}
              className={`rounded-full border px-4 py-2 text-sm ${province === item ? "bg-primary text-primary-foreground" : "bg-card"}`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((destination, index) => (
            <Link
              key={destination.id}
              to="/destinos/$slug"
              params={{ slug: destination.slug }}
              className="group overflow-hidden rounded-[18px] border bg-card shadow-soft transition hover:-translate-y-1 hover:shadow-float"
            >
              <img
                src={destination.imagen_url ?? "/images/slide-villa.jpg"}
                alt={destination.nombre}
                className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    #{index + 1} · {destination.provincia}
                  </p>
                  <MapPin className="h-4 w-4 text-primary" />
                </div>
                <h2 className="mt-2 text-2xl">{destination.nombre}</h2>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                  {destination.descripcion}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
