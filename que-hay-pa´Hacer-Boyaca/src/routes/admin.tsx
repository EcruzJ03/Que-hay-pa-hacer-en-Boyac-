import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { adminData, adminSetReserva, adminUpdateDestino } from "@/lib/content.functions";

export const Route = createFileRoute("/admin")({ loader: () => adminData(), component: AdminPage });

function AdminPage() {
  const initial = Route.useLoaderData();
  const [destinos, setDestinos] = useState(initial.destinos);
  const [message, setMessage] = useState("");
  async function saveDestino(destination: (typeof destinos)[number]) {
    await adminUpdateDestino({
      data: {
        id: destination.id,
        nombre: destination.nombre,
        descripcion: destination.descripcion,
        imagen_url: destination.imagen_url,
        is_verified: destination.is_verified,
      },
    });
    setMessage(`Se guardó ${destination.nombre}.`);
  }
  async function updateReservation(id: string, estado: "pendiente" | "confirmada" | "cancelada") {
    await adminSetReserva({ data: { id, estado } });
    setMessage("Estado de reserva actualizado.");
  }
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-12">
        <p className="text-xs uppercase tracking-[0.28em] text-terracota">Gestión editorial</p>
        <h1 className="mt-3 text-5xl">Contenido de Ruta Viva</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Este panel solo se abre con el rol administrativo validado en Supabase. Los cambios quedan
          sujetos a revisión institucional.
        </p>
        {message && (
          <p className="mt-5 rounded-xl bg-secondary p-3 text-sm" role="status">
            {message}
          </p>
        )}
        <section className="mt-10 rounded-[18px] border bg-card p-5 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl">Destinos verificados</h2>
            <span className="text-sm text-muted-foreground">{destinos.length} registros</span>
          </div>
          <div className="mt-5 divide-y">
            {destinos.map((destination, index) => (
              <div
                key={destination.id}
                className="grid gap-3 py-4 md:grid-cols-[2fr_3fr_auto] md:items-center"
              >
                <input
                  value={destination.nombre}
                  onChange={(event) =>
                    setDestinos((items) =>
                      items.map((item, current) =>
                        current === index ? { ...item, nombre: event.target.value } : item,
                      ),
                    )
                  }
                  className="h-10 rounded-md border bg-background px-3 font-medium"
                  aria-label={`Nombre de ${destination.nombre}`}
                />
                <input
                  value={destination.descripcion}
                  onChange={(event) =>
                    setDestinos((items) =>
                      items.map((item, current) =>
                        current === index ? { ...item, descripcion: event.target.value } : item,
                      ),
                    )
                  }
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                  aria-label={`Descripción de ${destination.nombre}`}
                />
                <Button type="button" size="sm" onClick={() => void saveDestino(destinos[index])}>
                  Guardar
                </Button>
              </div>
            ))}
          </div>
        </section>
        <section className="mt-8 rounded-[18px] border bg-card p-5 shadow-soft">
          <h2 className="text-2xl">Reservas informativas</h2>
          <div className="mt-5 divide-y">
            {initial.reservas.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No hay solicitudes todavía.</p>
            ) : (
              initial.reservas.map((reservation) => (
                <div
                  key={reservation.id}
                  className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="font-medium">{reservation.destino_nombre}</p>
                    <p className="text-sm text-muted-foreground">
                      {reservation.fecha} · {reservation.personas} personas · {reservation.estado}
                    </p>
                  </div>
                  <select
                    defaultValue={reservation.estado}
                    onChange={(event) =>
                      void updateReservation(
                        reservation.id,
                        event.target.value as "pendiente" | "confirmada" | "cancelada",
                      )
                    }
                    className="h-10 rounded-md border bg-background px-3"
                    aria-label="Estado de reserva"
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="confirmada">Confirmada</option>
                    <option value="cancelada">Cancelada</option>
                  </select>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
