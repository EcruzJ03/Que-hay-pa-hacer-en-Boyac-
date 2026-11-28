import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Reveal } from "./Reveal";
import { cop, dateLabel, type TownEvent } from "@/lib/events";

// DETALLES DE LOS EVENTOS REALIZADOS EN LOS PUEBLOS, EXTRAE LA INFO DESDE BASE DE DATOS.
export function EventDetails({ event, onClose }: { event: TownEvent | null; onClose: () => void }) {
  const [kind, setKind] = useState("Todas");
  const [mediaIndex, setMediaIndex] = useState(0);
  if (!event) return null;
  const kinds = ["Todas", "Misa", "Ruta navideña", "Música", "Celebración", "Pirotecnia"];
  const media = event.media.length
    ? event.media
    : [{ type: "image" as const, src: event.image, alt: event.title }];
  const current = media[mediaIndex] ??
    media[0] ?? { type: "image" as const, src: event.image, alt: event.title };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="block max-h-[92svh] w-[calc(100%-1rem)] max-w-4xl overflow-y-auto rounded-lg p-0"
        aria-describedby="event-description"
      >
        <DialogTitle className="sr-only">{event.title}</DialogTitle>
        <div className="relative overflow-hidden bg-black">
          {current.type === "video" ? (
            <video
              src={current.src}
              controls
              playsInline
              className="h-[min(28rem,55svh)] w-full object-cover"
              aria-label={current.alt ?? event.title}
            />
          ) : (
            <img
              src={current.src}
              alt={current.alt ?? event.title}
              className="h-[min(28rem,55svh)] w-full object-cover"
            />
          )}
          {media.length > 1 && (
            <div className="absolute inset-x-0 bottom-4 flex justify-end gap-2 px-6 sm:px-10">
              <Button
                variant="secondary"
                size="icon"
                aria-label="Multimedia anterior"
                onClick={() => setMediaIndex((i) => (i - 1 + media.length) % media.length)}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Multimedia siguiente"
                onClick={() => setMediaIndex((i) => (i + 1) % media.length)}
              >
                <ChevronRight />
              </Button>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-6 pb-5 pt-14 text-white sm:px-10">
            <p className="text-sm">{event.town} · Boyacá</p>
            <h2 className="mt-1 text-3xl">{event.title}</h2>
          </div>
        </div>
        <div className="space-y-8 p-6 sm:p-10">
          <Reveal>
            <p className="flex items-start gap-2 text-sm text-primary">
              <CalendarDays className="h-4 w-4 shrink-0" />
              {dateLabel(event.start)} — {dateLabel(event.end)}
            </p>
            <DialogDescription id="event-description" className="mt-4">
              {event.description}
            </DialogDescription>
            <p className="mt-3 text-xs text-muted-foreground">
              Programación, artistas, multimedia y precios administrados desde Supabase. Los valores
              sin confirmación oficial se muestran como pendientes.
            </p>
          </Reveal>
          <Reveal>
            <h3 className="text-2xl">En honor de</h3>
            <p className="mt-2 text-sm text-muted-foreground">{event.honor}</p>
          </Reveal>
          <Reveal>
            <h3 className="text-3xl">Programación</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {kinds.map((k) => (
                <Button
                  key={k}
                  variant={kind === k ? "default" : "outline"}
                  size="sm"
                  aria-pressed={kind === k}
                  onClick={() => setKind(k)}
                >
                  {k}
                </Button>
              ))}
            </div>
            <div className="mt-5 divide-y">
              {event.activities
                .filter((a) => kind === "Todas" || a.kind === kind)
                .map((a, i) => (
                  <article
                    key={`${a.day}-${i}`}
                    className="grid gap-2 py-4 sm:grid-cols-[140px_1fr]"
                  >
                    <div className="text-sm">
                      <p>{dateLabel(a.day)}</p>
                      <p className="mt-1 flex items-center gap-1 text-primary">
                        <Clock className="h-3 w-3" />
                        {a.time}
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-terracota">{a.kind}</span>
                      <h4 className="mt-1 text-xl">{a.title}</h4>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        {a.place}
                      </p>
                    </div>
                  </article>
                ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Horario de Colombia. Pirotecnia sujeta a autorización y confirmación.
            </p>
          </Reveal>
          <Reveal>
            <h3 className="text-3xl">Posibles artistas invitados</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {event.artists.length ? (
                event.artists.map((a) => <li key={a}>{a}</li>)
              ) : (
                <li>Artistas por confirmar.</li>
              )}
            </ul>
          </Reveal>
          <Reveal>
            <h3 className="text-3xl">Sabores de la fiesta</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Valores oficiales publicados por el administrador del evento.
            </p>
            <dl className="mt-4 divide-y">
              {event.food.length ? (
                event.food.map((f) => (
                  <div key={f.name} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    <dt>{f.name}</dt>
                    <dd className="font-medium text-primary">{cop(f.price)}</dd>
                  </div>
                ))
              ) : (
                <p className="py-3 text-sm italic text-muted-foreground">
                  Comidas y precios por confirmar.
                </p>
              )}
            </dl>
          </Reveal>
        </div>
      </DialogContent>
    </Dialog>
  );
}
