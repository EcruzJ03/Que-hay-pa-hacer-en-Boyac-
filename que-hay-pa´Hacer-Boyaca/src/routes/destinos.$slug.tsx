import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowUpRight, MapPin } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { getPublicContent } from "@/lib/content.functions";

export const Route = createFileRoute("/destinos/$slug")({
  loader: async ({ params }) => {
    const content = await getPublicContent();
    const destination = content.destinos.find((item) => item.slug === params.slug);
    if (!destination) throw notFound();
    return { destination };
  },
  component: DestinationPage,
});

function DestinationPage() {
  const { destination } = Route.useLoaderData();
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <div className="mx-auto max-w-6xl px-4 pt-8 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-primary">
            Boyacá
          </Link>{" "}
          <span aria-hidden="true">›</span>{" "}
          <Link to="/explorar" className="hover:text-primary">
            Explorar
          </Link>{" "}
          <span aria-hidden="true">›</span> {destination.nombre}
        </div>
        <section className="mx-auto max-w-6xl px-4 py-10">
          <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
            <div>
              <img
                src={destination.imagen_url ?? "/images/slide-villa.jpg"}
                alt={destination.nombre}
                className="aspect-[16/8] w-full rounded-[22px] object-cover shadow-soft"
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-terracota">
                {destination.provincia} · {destination.tipo.replace("_", " ")}
              </p>
              <h1 className="mt-3 text-5xl leading-none md:text-7xl">{destination.nombre}</h1>
              <p className="mt-5 text-base leading-7 text-muted-foreground">
                {destination.descripcion}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild className="rounded-full">
                  <Link to="/mis-viajes">Agregar a mi ruta</Link>
                </Button>
                <Button asChild variant="outline" className="rounded-full">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${destination.latitud},${destination.longitud}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver mapa <ArrowUpRight className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <Info label="Provincia" value={destination.provincia} />
            <Info
              label="Coordenadas"
              value={`${destination.latitud.toFixed(4)}, ${destination.longitud.toFixed(4)}`}
            />
            <Info label="Estado" value="Destino verificado" />
          </div>
          <article className="mt-14 max-w-3xl">
            <p className="text-xs uppercase tracking-[0.28em] text-terracota">Antes de ir</p>
            <h2 className="mt-3 text-4xl">Una parada para vivir con calma</h2>
            <p className="mt-5 text-base leading-8 text-muted-foreground">
              Planee con tiempo, confirme horarios con el PIT o la alcaldía y tenga en cuenta el
              clima de montaña. Para destinos de páramo, lleve una capa impermeable y respete los
              senderos autorizados.
            </p>
            <div className="mt-8 flex items-center gap-3 rounded-[18px] border bg-card p-5">
              <MapPin className="h-5 w-5 text-primary" />
              <p className="text-sm">
                Ubicación fija: {destination.latitud}, {destination.longitud}
              </p>
            </div>
          </article>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[18px] border bg-card p-5">
      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-lg">{value}</p>
    </div>
  );
}
