import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  CircleAlert,
  Eye,
  EyeOff,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { adminDeleteEvent,
  adminGetEvents,
} from "@/lib/api/events.functions";
import type { EventoAdmin } from "@/components/site/EventoEditor";

/* =========================================================
   TIPOS
   ========================================================= */

type SessionTokens = {
  accessToken: string;
  refreshToken: string;
};

type EventFilter =
  | "todos"
  | "publicados"
  | "borradores"
  | "no_verificados"
  | "proximos"
  | "finalizados";

/* =========================================================
   UTILIDADES
   ========================================================= */

function getTokens(session: SessionTokens | null) {
  if (!session) {
    throw new Error("La sesión administrativa expiró");
  }

  return {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  };
}

function formatDate(date: string) {
  if (!date) return "Fecha sin definir";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return "Fecha inválida";
  }

  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getEventStatus(evento: EventoAdmin) {
  if (!evento.publicado) return "Borrador";
  if (evento.es_no_verificado) return "No verificado";

  return "Publicado";
}

/* =========================================================
   COMPONENTE
   ========================================================= */

export function EventoList({
  session,
  onCreate,
  onEdit,
}: {
  session: SessionTokens | null;
  onCreate: () => void;
  onEdit: (evento: EventoAdmin) => void;
}) {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<EventFilter>("todos");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  /* =======================================================
     CONSULTA ADMINISTRATIVA
     ======================================================= */

  const eventsQuery = useQuery({
    queryKey: ["admin-events"],
    queryFn: () =>
      adminGetEvents({
        data: getTokens(session),
      }),
    enabled: Boolean(session),
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });

  const events = (eventsQuery.data ?? []) as EventoAdmin[];

  /* =======================================================
     BÚSQUEDA Y FILTROS
     ======================================================= */

  const filteredEvents = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("es-CO");
    const today = getToday();

    return events
      .filter((evento) => {
        const matchesSearch =
          !normalizedSearch ||
          [
            evento.titulo,
            evento.municipio,
            evento.slug,
            evento.resumen,
          ].some((value) =>
            value.toLocaleLowerCase("es-CO").includes(normalizedSearch),
          );

        if (!matchesSearch) return false;

        switch (filter) {
          case "publicados":
            return evento.publicado && !evento.es_no_verificado;

          case "borradores":
            return !evento.publicado;

          case "no_verificados":
            return evento.es_no_verificado;

          case "proximos":
            return evento.fecha_fin >= today;

          case "finalizados":
            return evento.fecha_fin < today;

          default:
            return true;
        }
      })
      .sort((a, b) =>
        a.fecha_inicio.localeCompare(b.fecha_inicio),
      );
  }, [events, search, filter]);

  /* =======================================================
     ELIMINAR EVENTO
     ======================================================= */

  const handleDelete = async (evento: EventoAdmin) => {
    const confirmed = window.confirm(
      `¿Eliminar definitivamente "${evento.titulo}"?\n\n` +
        "También se eliminarán sus actividades, gastronomía y asociaciones multimedia. " +
        "Los archivos físicos del almacenamiento no se borrarán automáticamente.",
    );

    if (!confirmed) return;

    setDeletingId(evento.id);

    try {
      await adminDeleteEvent({
        data: {
          ...getTokens(session),
          id: evento.id,
        },
      });

      await queryClient.invalidateQueries({
        queryKey: ["admin-events"],
      });

      toast.success("Evento eliminado correctamente");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el evento",
      );
    } finally {
      setDeletingId(null);
    }
  };

  /* =======================================================
     ESTADÍSTICAS
     ======================================================= */

  const today = getToday();

  const publishedCount = events.filter(
    (evento) => evento.publicado && !evento.es_no_verificado,
  ).length;

  const draftCount = events.filter(
    (evento) => !evento.publicado,
  ).length;

  const unverifiedCount = events.filter(
    (evento) => evento.es_no_verificado,
  ).length;

  const upcomingCount = events.filter(
    (evento) => evento.fecha_fin >= today,
  ).length;

  /* =======================================================
     INTERFAZ
     ======================================================= */

  return (
    <section className="space-y-6">
      {/* ENCABEZADO */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-muted-foreground">
            Administración de eventos
          </p>
          <h2 className="mt-1 font-display text-2xl">
            Eventos registrados
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void eventsQuery.refetch()}
            disabled={eventsQuery.isFetching}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                eventsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            Actualizar
          </Button>

          <Button type="button" size="sm" onClick={onCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Crear evento
          </Button>
        </div>
      </div>

      {/* ESTADÍSTICAS */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total de eventos</p>
          <p className="mt-2 font-display text-3xl">{events.length}</p>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Publicados y verificados</p>
          <p className="mt-2 font-display text-3xl">{publishedCount}</p>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Borradores</p>
          <p className="mt-2 font-display text-3xl">{draftCount}</p>
        </div>

        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">No verificados</p>
          <p className="mt-2 font-display text-3xl">{unverifiedCount}</p>
        </div>
      </div>

      {/* BÚSQUEDA Y FILTROS */}
      <div className="space-y-3 rounded-2xl border bg-card p-4">
        <div className="flex items-center gap-3 rounded-xl border px-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por evento, municipio o slug…"
            className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["todos", "Todos"],
              ["publicados", "Publicados"],
              ["borradores", "Borradores"],
              ["no_verificados", "No verificados"],
              ["proximos", "Próximos"],
              ["finalizados", "Finalizados"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
              className={`rounded-full px-3 py-2 text-xs transition ${
                filter === value
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          Mostrando {filteredEvents.length} de {events.length} eventos.
        </p>
      </div>

      {/* ESTADOS DE CARGA Y ERROR */}
      {eventsQuery.isPending && (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-2xl border bg-muted/40"
            />
          ))}
        </div>
      )}

      {eventsQuery.isError && (
        <div className="rounded-2xl border border-destructive/30 p-6 text-center">
          <CircleAlert className="mx-auto h-8 w-8 text-destructive" />

          <p className="mt-3 font-medium">
            No se pudieron cargar los eventos
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            Comprueba tu sesión administrativa y la conexión con Supabase.
          </p>

          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => void eventsQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* LISTADO */}
      {eventsQuery.isSuccess && (
        <div className="space-y-3">
          {filteredEvents.map((evento) => {
            const status = getEventStatus(evento);
            const isDeleting = deletingId === evento.id;

            const cover = evento.evento_media
              ?.find((media) => media.is_cover)
              ?.media_assets;

            const coverUrl = cover?.source_url ?? null;

            return (
              <article
                key={evento.id}
                className="overflow-hidden rounded-2xl border bg-card transition hover:border-primary/40"
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row">
                  {/* IMAGEN DE PORTADA */}
                  <div className="aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-secondary sm:w-36">
                    {coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={`Portada de ${evento.titulo}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                        <CalendarDays className="h-7 w-7" />
                        <span className="text-xs">Sin portada</span>
                      </div>
                    )}
                  </div>

                  {/* INFORMACIÓN */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs ${
                          evento.publicado
                            ? "bg-primary/10 text-primary"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {evento.publicado ? "Publicado" : "Borrador"}
                      </span>

                      {evento.es_no_verificado && (
                        <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-700 dark:text-amber-300">
                          <CircleAlert className="h-3 w-3" />
                          No verificado
                        </span>
                      )}

                      {!evento.es_no_verificado && evento.publicado && (
                        <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-700 dark:text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          Verificado
                        </span>
                      )}
                    </div>

                    <h3 className="truncate font-display text-xl">
                      {evento.titulo}
                    </h3>

                    <p className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4 shrink-0" />
                      {evento.municipio}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      {formatDate(evento.fecha_inicio)}
                      {" · "}
                      {formatDate(evento.fecha_fin)}
                    </p>

                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span>
                        {evento.evento_actividades?.length ?? 0} actividades
                      </span>

                      <span>
                        {evento.evento_comidas?.length ?? 0} productos
                        gastronómicos
                      </span>

                      <span>
                        {evento.evento_media?.length ?? 0} archivos
                      </span>
                    </div>
                  </div>

                  {/* ACCIONES */}
                  <div className="flex shrink-0 flex-row gap-2 sm:flex-col sm:justify-center">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit(evento)}
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      Editar
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isDeleting || deletingId !== null}
                      onClick={() => void handleDelete(evento)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      {isDeleting ? "Eliminando…" : "Eliminar"}
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}

          {filteredEvents.length === 0 && (
            <div className="rounded-2xl border border-dashed p-10 text-center">
              <EyeOff className="mx-auto h-8 w-8 text-muted-foreground" />

              <p className="mt-3 font-medium">
                No se encontraron eventos
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Prueba con otro término o cambia el filtro seleccionado.
              </p>
            </div>
          )}
        </div>
      )}

      {/* RESUMEN INFERIOR */}
      {eventsQuery.isSuccess && events.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {upcomingCount} eventos con fecha de finalización de hoy en adelante.
        </p>
      )}
    </section>
  );
}
