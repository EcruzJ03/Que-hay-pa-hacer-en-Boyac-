import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { COMMUNITY_TICKETS, useLocalData, type Ticket } from "@/lib/ui-community";

export function PqrsdForm() {
  const { user } = useAuth();
  const [tickets, save] = useLocalData<Ticket[]>(COMMUNITY_TICKETS, []);
  const [type, setType] = useState("Petición");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");

  if (!user) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !text.trim()) return;
    const ticket: Ticket = {
      id: crypto.randomUUID(),
      userId: user.id,
      author: user.name,
      email: user.email,
      type,
      subject: subject.trim(),
      text: text.trim(),
      created: new Date().toISOString(),
      status: "Recibida",
      reply: "",
    };
    save([ticket, ...tickets]);
    setSubject("");
    setText("");
    toast.success("PQRSD radicada", {
      description: `Radicado ${ticket.id.slice(0, 8).toUpperCase()}`,
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">
          Tipo de solicitud
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="mt-2 w-full rounded-lg border bg-background p-3"
          >
            {["Petición", "Queja", "Reclamo", "Sugerencia", "Denuncia"].map((t) => (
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

        <Button>
          <Send />
          Enviar PQRSD
        </Button>
      </form>

      <div className="divide-y">
        {tickets
          .filter((t) => t.userId === user.id)
          .map((t) => (
            <article key={t.id} className="space-y-2 py-4">
              <p className="text-xs text-primary">
                {t.id.slice(0, 8).toUpperCase()} · {t.status}
              </p>
              <h3 className="break-words text-xl">{t.subject}</h3>
              <p className="whitespace-pre-wrap break-words text-sm">{t.text}</p>
              {t.reply && (
                <p className="whitespace-pre-wrap break-words border-l-2 border-primary pl-3 text-sm">
                  Respuesta: {t.reply}
                </p>
              )}
            </article>
          ))}
      </div>
    </div>
  );
}

export function PqrsdInbox() {
  const [tickets, save] = useLocalData<Ticket[]>(COMMUNITY_TICKETS, []);
  const [filter, setFilter] = useState("Todas");
  const [selected, setSelected] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  const ticket = tickets.find((t) => t.id === selected);

  const update = (status: Ticket["status"], response: string) => {
    save(tickets.map((t) => (t.id === selected ? { ...t, status, reply: response } : t)));
    toast.success("Solicitud actualizada");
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
          {["Todas", "Recibida", "En revisión", "Respondida"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span className="text-sm text-muted-foreground">{tickets.length} solicitudes</span>
      </div>

      {tickets.length === 0 && (
        <p className="py-8 text-muted-foreground">No hay solicitudes recibidas.</p>
      )}

      <div className="divide-y">
        {tickets
          .filter((t) => filter === "Todas" || t.status === filter)
          .map((t) => (
            <Button
              key={t.id}
              variant="ghost"
              onClick={() => {
                setSelected(t.id);
                setReply(t.reply);
              }}
              className="h-auto w-full justify-between whitespace-normal py-4 text-left"
            >
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">
                  {t.type} · {t.author} · {t.id.slice(0, 8).toUpperCase()}
                </span>
                <span className="block break-words font-display text-xl">{t.subject}</span>
              </span>
              <span className="shrink-0 text-xs text-primary">{t.status}</span>
            </Button>
          ))}
      </div>

      {ticket && (
        <section className="space-y-4 border-t pt-6">
          <h2 className="break-words text-2xl">{ticket.subject}</h2>
          <p className="text-sm text-muted-foreground">
            {ticket.email} · {new Date(ticket.created).toLocaleDateString("es-CO")}
          </p>
          <p className="whitespace-pre-wrap break-words">{ticket.text}</p>
          <Button variant="outline" onClick={() => update("En revisión", ticket.reply)}>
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
          <Button disabled={!reply.trim()} onClick={() => update("Respondida", reply.trim())}>
            <Send />
            Enviar respuesta
          </Button>
        </section>
      )}
    </div>
  );
}
