
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import {
  adminPqrsd,
  adminUpdatePqrsd,
  createPqrsd,
  myPqrsd,
  type PqrsdTicket,
} from "@/lib/api/content.functions";

/* MÓDULO DE PETICIONES, QUEJAS, RECLAMOS Y SUGERENCIAS.
   Las solicitudes se registran en Supabase y son gestionadas
   por el administrador.
*/

type AdminTicket = PqrsdTicket & {
  author?: string | null;
  email?: string | null;
};

const statuses = ["Recibida", "En revisión", "Respondida"] as const;

const requestTypes = [
  "Petición",
  "Queja",
  "Reclamo",
  "Sugerencia",
  "Denuncia",
] as const;

export function PqrsdForm() {
  const { user, session, ready } = useAuth();

  const [tickets, setTickets] = useState<PqrsdTicket[]>([]);
  const [type, setType] =
    useState<(typeof requestTypes)[number]>("Petición");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const accessToken = session?.accessToken;

  // Consultar las solicitudes del usuario autenticado.
  useEffect(() => {
    if (!ready) return;

    if (!user) {
      setLoading(false);
      return;
    }

    if (!accessToken) {
      setLoading(false);
      toast.error("No se encontró una sesión válida. Inicie sesión nuevamente.");
      return;
    }

    let active = true;

    setLoading(true);

    void myPqrsd({
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })
      .then((data) => {
        if (active) {
          setTickets(data);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("[PQRSD] Error cargando solicitudes:", error);

          toast.error(
            error instanceof Error
              ? error.message
              : "No se pudieron cargar sus PQRSD",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [ready, user, accessToken]);

  if (!user) return null;

  // Radicar una nueva solicitud.
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!subject.trim() || !text.trim()) return;

    if (!accessToken) {
      toast.error("Su sesión ha expirado. Inicie sesión nuevamente.");
      return;
    }

    setSaving(true);

    try {
      const ticket = await createPqrsd({
        data: {
          type,
          subject: subject.trim(),
          message: text.trim(),
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      setTickets((current) => [ticket, ...current]);
      setSubject("");
      setText("");

      toast.success("PQRSD radicada", {
        description: `Radicado ${ticket.id.slice(0, 8).toUpperCase()}`,
      });
    } catch (error) {
      console.error("[PQRSD] Error radicando solicitud:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo radicar la PQRSD",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">
          Tipo de solicitud
          <select
            value={type}
            onChange={(e) =>
              setType(e.target.value as (typeof requestTypes)[number])
            }
            className="mt-2 w-full rounded-lg border bg-background p-3"
          >
            {requestTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          Asunto
          <input
            required
            maxLength={100}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="mt-2 w-full rounded-lg border bg-background p-3"
          />
        </label>

        <label className="block text-sm">
          Mensaje
          <textarea
            required
            maxLength={2000}
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-2 w-full rounded-lg border bg-background p-3"
          />
        </label>

        <Button disabled={saving}>
          <Send />
          {saving ? "Enviando…" : "Enviar PQRSD"}
        </Button>
      </form>

      {loading ? (
        <p className="text-sm text-muted-foreground">
          Cargando solicitudes…
        </p>
      ) : (
        <div className="divide-y">
          {tickets.map((ticket) => (
            <article key={ticket.id} className="space-y-2 py-4">
              <p className="text-xs text-primary">
                {ticket.id.slice(0, 8).toUpperCase()} · {ticket.estado}
              </p>

              <h3 className="break-words text-xl">
                {ticket.asunto}
              </h3>

              <p className="whitespace-pre-wrap break-words text-sm">
                {ticket.mensaje}
              </p>

              {ticket.respuesta && (
                <p className="whitespace-pre-wrap break-words border-l-2 border-primary pl-3 text-sm">
                  Respuesta: {ticket.respuesta}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function PqrsdInbox() {
  const { session, user, ready } = useAuth();

  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [filter, setFilter] = useState("Todas");
  const [selected, setSelected] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  const accessToken = session?.accessToken;

  const ticket = tickets.find((item) => item.id === selected);

  // Recargar la bandeja administrativa.
  const reload = useCallback(async (): Promise<boolean> => {
    if (!accessToken) {
      toast.error("No se encontró una sesión administrativa válida.");
      return false;
    }

    try {
      const data = await adminPqrsd({
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      setTickets(data);
      return true;
    } catch (error) {
      console.error("[PQRSD ADMIN] Error cargando solicitudes:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar las PQRSD",
      );

      return false;
    }
  }, [accessToken]);

  // Esperar a que AuthProvider restaure la sesión.
  useEffect(() => {
    if (!ready || !user) return;

    void reload();
  }, [ready, user, reload]);

  // Actualizar el estado o responder una solicitud.
  const update = async (
    estado: (typeof statuses)[number],
    respuesta: string,
  ) => {
    if (!ticket) return;

    if (!accessToken) {
      toast.error("Su sesión ha expirado. Inicie sesión nuevamente.");
      return;
    }

    try {
      await adminUpdatePqrsd({
        data: {
          id: ticket.id,
          estado,
          respuesta,
        },
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const refreshed = await reload();

      if (refreshed) {
        toast.success("Solicitud actualizada");
      } else {
        toast.error(
          "La solicitud se actualizó, pero no se pudo recargar la bandeja.",
        );
      }
    } catch (error) {
      console.error("[PQRSD ADMIN] Error actualizando solicitud:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <select
          aria-label="Estado de PQRSD"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border bg-card p-2 text-sm"
        >
          {["Todas", ...statuses].map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>

        <span className="text-sm text-muted-foreground">
          {tickets.length} solicitudes
        </span>
      </div>

      {tickets.length === 0 ? (
        <p className="py-8 text-muted-foreground">
          No hay solicitudes recibidas.
        </p>
      ) : (
        <div className="divide-y">
          {tickets
            .filter(
              (item) =>
                filter === "Todas" || item.estado === filter,
            )
            .map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                onClick={() => {
                  setSelected(item.id);
                  setReply(item.respuesta ?? "");
                }}
                className="h-auto w-full justify-between whitespace-normal py-4 text-left"
              >
                <span className="min-w-0">
                  <span className="block text-xs text-muted-foreground">
                    {item.tipo} · {item.author ?? "Usuario"} ·{" "}
                    {item.id.slice(0, 8).toUpperCase()}
                  </span>

                  <span className="block break-words font-display text-xl">
                    {item.asunto}
                  </span>
                </span>

                <span className="shrink-0 text-xs text-primary">
                  {item.estado}
                </span>
              </Button>
            ))}
        </div>
      )}

      {ticket && (
        <section className="space-y-4 border-t pt-6">
          <h2 className="break-words text-2xl">
            {ticket.asunto}
          </h2>

          <p className="text-sm text-muted-foreground">
            {ticket.email} ·{" "}
            {new Date(ticket.created_at).toLocaleDateString("es-CO")}
          </p>

          <p className="whitespace-pre-wrap break-words">
            {ticket.mensaje}
          </p>

          <Button
            variant="outline"
            onClick={() =>
              void update("En revisión", ticket.respuesta ?? "")
            }
          >
            Marcar en revisión
          </Button>

          <label className="block text-sm">
            Respuesta
            <textarea
              rows={4}
              maxLength={2000}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              className="mt-2 w-full rounded-lg border bg-card p-3"
            />
          </label>

          <Button
            disabled={!reply.trim()}
            onClick={() =>
              void update("Respondida", reply.trim())
            }
          >
            <Send />
            Enviar respuesta
          </Button>
        </section>
      )}
    </div>
  );
}
