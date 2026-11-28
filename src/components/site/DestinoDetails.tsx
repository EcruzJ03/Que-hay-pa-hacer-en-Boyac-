import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  MapPin,
  ExternalLink,
  Play,
  Utensils,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CatalogCover } from "./CatalogCover";
import { Reveal } from "./Reveal";
import type { Destino, DestinoContenido } from "@/lib/api/content.functions";
// TARGETA QUE MUESTRA LOS DETALLES DE LOS PUEBLOS, SE OBSERVAN DETALLES COMO SITIOS TURISTICOS COMIDAS TIPICAS ENTRE OTROS

export function DestinoDetails({
  destino,
  onClose,
}: {
  destino: Destino | null;
  onClose: () => void;
}) {
  const [mediaIndex, setMediaIndex] = useState(0);
  const content = useMemo(() => normalizeContent(destino?.contenido), [destino]);
  if (!destino) return null;

  const media = [destino.imagen_url, ...content.galeria].filter(
    (src, index, all): src is string => Boolean(src) && all.indexOf(src) === index,
  );
  const linkedSiteNames = new Set(content.sitios_detalle?.map((sitio) => sitio.nombre));
  const currentMedia = media[mediaIndex] ?? "";

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="block max-h-[92svh] w-[calc(100%-1rem)] max-w-5xl overflow-y-auto rounded-lg p-0"
        aria-describedby="destino-description"
      >
        <DialogTitle className="sr-only">{destino.nombre}</DialogTitle>
        <div className="relative">
          <CatalogCover
            src={currentMedia}
            title={destino.nombre}
            subtitle={`${destino.provincia} · Boyacá`}
          />
          {media.length > 1 && (
            <div className="absolute inset-x-0 bottom-4 flex justify-end gap-2 px-6 sm:px-10">
              <Button
                variant="secondary"
                size="icon"
                aria-label="Imagen anterior"
                onClick={() => setMediaIndex((i) => (i - 1 + media.length) % media.length)}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Imagen siguiente"
                onClick={() => setMediaIndex((i) => (i + 1) % media.length)}
              >
                <ChevronRight />
              </Button>
            </div>
          )}
        </div>
        <div className="space-y-8 p-6 sm:p-10">
          <Reveal>
            <DialogDescription
              id="destino-description"
              className="max-w-3xl text-base leading-relaxed"
            >
              {content.descripcion || destino.descripcion}
            </DialogDescription>
            <p className="mt-3 text-xs text-muted-foreground">
              {hasEditorialContent(destino.contenido)
                ? "Contenido editorial administrado desde Supabase."
                : "Este destino aún no tiene contenido editorial publicado."}
            </p>
          </Reveal>
          {content.video_url && (
            <Reveal>
              <a
                href={content.video_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-2xl border bg-secondary/40 p-4 text-sm hover:bg-secondary"
              >
                <Play className="h-5 w-5 text-primary" />
                Ver video del destino
              </a>
            </Reveal>
          )}
          <div className="grid gap-8 md:grid-cols-2">
            <Reveal>
              <InfoSection
                icon={<MapPin />}
                title="Sitios para conocer"
                items={content.sitios.filter((sitio) => !linkedSiteNames.has(sitio))}
                empty="Sitios por publicar"
              />
              {content.sitios_detalle && content.sitios_detalle.length > 0 && (
                <div className="mt-4 space-y-2">
                  {content.sitios_detalle.map((sitio) => (
                    <a
                      key={sitio.id}
                      href={`https://www.google.com/maps/search/?api=1&query=${sitio.latitud},${sitio.longitud}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-start justify-between gap-3 rounded-xl border bg-secondary/40 p-3 text-sm transition hover:bg-secondary"
                    >
                      <span>
                        <strong className="font-medium text-foreground">{sitio.nombre}</strong>
                        {sitio.descripcion && (
                          <span className="mt-1 block text-muted-foreground">
                            {sitio.descripcion}
                          </span>
                        )}
                      </span>
                      <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    </a>
                  ))}
                </div>
              )}
            </Reveal>
            <Reveal>
              <InfoSection
                icon={<CalendarDays />}
                title="Eventos conocidos"
                items={content.eventos}
                empty="Calendario por publicar"
              />
            </Reveal>
            <Reveal>
              <InfoSection
                icon={<Utensils />}
                title="Comidas típicas"
                items={content.comidas}
                empty="Sabores por publicar"
              />
            </Reveal>
            <Reveal>
              <InfoSection
                icon={<CircleDollarSign />}
                title="Precios en COP"
                items={content.precios}
                empty="Tarifas oficiales por publicar"
              />
            </Reveal>
          </div>
          {content.cercanos.length > 0 && (
            <Reveal>
              <h3 className="text-2xl">También cerca</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {content.cercanos.map((item) => (
                  <span key={item} className="rounded-full bg-secondary px-3 py-1 text-sm">
                    {item}
                  </span>
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function hasEditorialContent(raw: unknown) {
  return Boolean(
    raw && typeof raw === "object" && !Array.isArray(raw) && Object.keys(raw).length > 0,
  );
}
function normalizeContent(raw: unknown): DestinoContenido {
  const value = raw && typeof raw === "object" ? (raw as Partial<DestinoContenido>) : {};
  return {
    descripcion: value.descripcion ?? "",
    galeria: value.galeria ?? [],
    video_url: value.video_url ?? null,
    sitios: value.sitios ?? [],
    eventos: value.eventos ?? [],
    comidas: value.comidas ?? [],
    precios: value.precios ?? [],
    cercanos: value.cercanos ?? [],
    sitios_detalle: value.sitios_detalle ?? [],
  };
}
function InfoSection({
  icon,
  title,
  items,
  empty,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  empty: string;
}) {
  return (
    <section>
      <h3 className="flex items-center gap-2 text-2xl">
        {icon}
        <span>{title}</span>
      </h3>
      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
        {(items.length ? items : [empty]).map((item) => (
          <li key={item} className={items.length ? "" : "italic"}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
