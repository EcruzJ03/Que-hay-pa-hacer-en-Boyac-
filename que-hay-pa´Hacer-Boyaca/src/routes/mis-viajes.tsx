import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useState } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getPublicContent,
  myReservas,
  createReserva,
  type Destino,
  type ReservaConDestino,
} from "@/lib/content.functions";

export const Route = createFileRoute("/mis-viajes")({
  loader: async () => ({ content: await getPublicContent(), reservas: await myReservas() }),
  component: MyTripsPage,
});

function MyTripsPage() {
  const initial = Route.useLoaderData();
  const [reservas, setReservas] = useState<ReservaConDestino[]>(initial.reservas);
  const [destinationId, setDestinationId] = useState(initial.content.destinos[0]?.id ?? "");
  const [type, setType] = useState<"viaje" | "ruta" | "vuelo">("viaje");
  const [date, setDate] = useState("");
  const [people, setPeople] = useState("1");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    try {
      await createReserva({
        data: {
          destinoId: destinationId,
          tipo: type,
          fecha: date,
          personas: Number(people),
          notas: notes,
        },
      });
      setMessage("Su solicitud quedó guardada. Confirme fechas y disponibilidad con el destino.");
      setReservas(await myReservas());
    } catch {
      setMessage("No pudimos guardar la solicitud. Verifique la fecha y vuelva a intentar.");
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-xs uppercase tracking-[0.28em] text-terracota">Mi viaje</p>
        <h1 className="mt-3 text-5xl">Planes que ya tienen camino</h1>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_0.8fr]">
          <section className="space-y-4">
            {reservas.length === 0 ? (
              <div className="rounded-[18px] border bg-card p-6">
                <h2 className="text-2xl">Todavía no hay reservas</h2>
                <p className="mt-2 text-muted-foreground">
                  Agende una ruta informativa para verla aquí. No procesamos pagos ni compramos
                  tiquetes.
                </p>
                <Link
                  to="/explorar"
                  className="mt-5 inline-flex text-sm font-semibold text-primary"
                >
                  Explorar destinos →
                </Link>
              </div>
            ) : (
              reservas.map((reservation) => (
                <article
                  key={reservation.id}
                  className="rounded-[18px] border bg-card p-5 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                        {reservation.tipo}
                      </p>
                      <h2 className="mt-2 text-2xl">{reservation.destino_nombre}</h2>
                    </div>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs capitalize">
                      {reservation.estado}
                    </span>
                  </div>
                  <p className="mt-4 text-sm text-muted-foreground">
                    {reservation.fecha} · {reservation.personas} viajero
                    {reservation.personas === 1 ? "" : "s"}
                  </p>
                  {reservation.notas && (
                    <p className="mt-3 text-sm leading-6">{reservation.notas}</p>
                  )}
                </article>
              ))
            )}
          </section>
          <form onSubmit={submit} className="h-fit rounded-[18px] border bg-card p-6 shadow-soft">
            <h2 className="text-2xl">Agendar una ruta</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              El formulario se guarda en Supabase y queda sujeto a confirmación.
            </p>
            <label className="mt-5 block text-sm font-medium">
              Destino
              <select
                value={destinationId}
                onChange={(event) => setDestinationId(event.target.value)}
                className="mt-2 h-11 w-full rounded-md border bg-background px-3"
                required
              >
                {initial.content.destinos.map((destination: Destino) => (
                  <option key={destination.id} value={destination.id}>
                    {destination.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-4 block text-sm font-medium">
              Tipo
              <select
                value={type}
                onChange={(event) => setType(event.target.value as "viaje" | "ruta" | "vuelo")}
                className="mt-2 h-11 w-full rounded-md border bg-background px-3"
              >
                <option value="viaje">Viaje</option>
                <option value="ruta">Ruta</option>
                <option value="vuelo">Llegada informativa</option>
              </select>
            </label>
            <label className="mt-4 block text-sm font-medium">
              Fecha
              <Input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-2"
                required
              />
            </label>
            <label className="mt-4 block text-sm font-medium">
              Personas
              <Input
                type="number"
                min="1"
                max="20"
                value={people}
                onChange={(event) => setPeople(event.target.value)}
                className="mt-2"
                required
              />
            </label>
            <label className="mt-4 block text-sm font-medium">
              Notas
              <Input
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={500}
                placeholder="Punto de llegada, intereses…"
                className="mt-2"
              />
            </label>
            <Button type="submit" className="mt-6 w-full rounded-full">
              Guardar solicitud
            </Button>
            {message && (
              <p className="mt-4 text-sm" role="status">
                {message}
              </p>
            )}
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
