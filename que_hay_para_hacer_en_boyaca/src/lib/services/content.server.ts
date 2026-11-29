import type { Database } from "@/integrations/supabase/types";
import { createPublicClient } from "@/lib/api/supabase-public";
import type { SitioTuristico } from "@/lib/api/content.functions";
import { DESTINATION_IMAGES } from "@/lib/destination-images";
import { LOCAL_HERO_SLIDES } from "@/lib/hero-images";
import type { SupabaseClient } from "@supabase/supabase-js";

export type PublicDestino = Database["public"]["Tables"]["destinos"]["Row"];
export type PublicSlide = Database["public"]["Tables"]["slides"]["Row"];

type MediaAsset = {
  source_url?: string | null;
  storage_path?: string | null;
  is_public?: boolean | null;
};
type RawMediaLink = {
  destino_id?: string | null;
  orden?: number | null;
  is_cover?: boolean | null;
  media_assets?: MediaAsset | null;
};
type RawSlideRow = PublicSlide & { media_assets?: MediaAsset | null };
type RawDestino = PublicDestino;
type RawSitio = SitioTuristico & {
  destino_id: string;
  orden?: number | null;
  is_verified?: boolean | null;
};
type RawComida = {
  nombre: string;
  descripcion?: string | null;
  precio_cop?: number | string | null;
  precio_es_oficial?: boolean | null;
  precio_etiqueta?: string | null;
  orden?: number | null;
};
type RawEventActivity = {
  fecha?: string | null;
  hora_inicio?: string | null;
  titulo?: string | null;
  lugar?: string | null;
};
type RawEvent = {
  destino_id: string | null;
  titulo: string;
  resumen?: string | null;
  descripcion?: string | null;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  honor?: string | null;
  es_no_verificado?: boolean | null;
  evento_actividades?: RawEventActivity[] | null;
  evento_comidas?: RawComida[] | null;
};
type PublicContent = { slides: PublicSlide[]; destinos: PublicDestino[]; warning?: string };

const publicMediaUrl = (asset: MediaAsset | null | undefined): string | null => {
  if (!asset) return null;
  if (asset.source_url) return asset.source_url;
  const base = process.env["SUPABASE_URL"];
  if (!asset.storage_path || !base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/media/${asset.storage_path.replace(/^\//, "")}`;
};

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}
function unique(items: string[]) {
  return items.filter((item, index) => items.indexOf(item) === index);
}
function formatFood(food: RawComida) {
  const priceLabel =
    food.precio_cop != null ? "Precio de referencia (no verificado)" : food.precio_etiqueta;
  const price =
    food.precio_cop != null
      ? ` · ${Number(food.precio_cop).toLocaleString("es-CO")} COP${priceLabel ? ` (${priceLabel})` : ""}`
      : priceLabel
        ? ` · ${priceLabel}`
        : "";
  return `${food.nombre}${price}${food.descripcion ? ` — ${food.descripcion}` : ""}`;
}
function formatEvent(event: RawEvent) {
  const dates = event.fecha_inicio
    ? ` · ${event.fecha_inicio}${event.fecha_fin && event.fecha_fin !== event.fecha_inicio ? ` al ${event.fecha_fin}` : ""}`
    : "";
  const activity = event.evento_actividades?.[0];
  const schedule = activity?.hora_inicio ? ` · ${activity.hora_inicio.slice(0, 5)}` : "";
  const place = activity?.lugar ? ` · ${activity.lugar}` : "";
  const verification = event.es_no_verificado ? " · Programa por confirmar" : "";
  return `${event.titulo}${dates}${schedule}${place}${verification}${event.resumen ? ` — ${event.resumen}` : event.descripcion ? ` — ${event.descripcion}` : ""}`;
}

function enrichDestino(
  row: RawDestino,
  links: RawMediaLink[],
  sitiosByDestino: Map<string, RawSitio[]>,
  comidasByDestino: Map<string, RawComida[]>,
  eventosByDestino: Map<string, RawEvent[]>,
): PublicDestino {
  const ownLinks = links
    .filter((link) => link.destino_id === row.id)
    .sort((a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0));
  const urls = ownLinks
    .map((link) => publicMediaUrl(link.media_assets))
    .filter((url): url is string => Boolean(url));
  const rawContent =
    row.contenido && typeof row.contenido === "object" && !Array.isArray(row.contenido)
      ? (row.contenido as Record<string, unknown>)
      : {};
  const gallery = asStringArray(rawContent["galeria"]);
  const existingSites = asStringArray(rawContent["sitios"]);
  const existingFoods = asStringArray(rawContent["comidas"]);
  const sitios = sitiosByDestino.get(row.id) ?? [];
  const comidas = comidasByDestino.get(row.id) ?? [];
  const eventos = eventosByDestino.get(row.id) ?? [];
  const cover = ownLinks.find((link) => link.is_cover)?.media_assets ?? ownLinks[0]?.media_assets;
  return {
    ...row,
    imagen_url: DESTINATION_IMAGES[row.slug] ?? publicMediaUrl(cover) ?? row.imagen_url ?? null,
    contenido: {
      ...rawContent,
      galeria: unique([...urls, ...gallery]),
      sitios: unique([...existingSites, ...sitios.map((site) => site.nombre)]),
      comidas: unique([...existingFoods, ...comidas.map(formatFood)]),
      precios: unique([
        ...asStringArray(rawContent["precios"]),
        ...comidas
          .filter((food) => food.precio_cop != null || food.precio_etiqueta)
          .map(formatFood),
      ]),
      eventos: unique([...asStringArray(rawContent["eventos"]), ...eventos.map(formatEvent)]),
      sitios_detalle: sitios,
    },
  };
}

export async function getPublicContentData(): Promise<PublicContent> {
  const supabase = createPublicClient() as unknown as SupabaseClient;
  const [slidesResult, destinosResult, sitiosResult, eventosResult] = await Promise.all([
    supabase
      .from("slides")
      .select("*, media_assets(source_url, storage_path, is_public)")
      .eq("activo", true)
      .order("orden"),
    supabase.from("destinos").select("*").eq("is_verified", true).order("orden"),
    supabase
      .from("sitios_turisticos")
      .select(
        "id, destino_id, nombre, descripcion, latitud, longitud, imagen_url, orden, is_verified",
      )
      .eq("is_verified", true)
      .order("orden"),
    supabase
      .from("eventos")
      .select(
        "destino_id, titulo, resumen, descripcion, fecha_inicio, fecha_fin, honor, es_no_verificado, evento_actividades(fecha, hora_inicio, titulo, lugar), evento_comidas(nombre, descripcion, precio_cop, precio_es_oficial, precio_etiqueta, orden)",
      )
      .eq("publicado", true),
  ]);

  const warnings: string[] = [];
  const supabaseSlides: PublicSlide[] = slidesResult.error
    ? (warnings.push(`slides: ${slidesResult.error.message}`), [])
    : ((slidesResult.data ?? []) as unknown as RawSlideRow[]).map(({ media_assets, ...slide }) => ({
        ...slide,
        media_url: publicMediaUrl(media_assets) ?? slide.media_url,
      }));
  const slides: PublicSlide[] = [...LOCAL_HERO_SLIDES, ...supabaseSlides];
  if (destinosResult.error) warnings.push(`destinos: ${destinosResult.error.message}`);
  if (sitiosResult.error) warnings.push(`sitios_turisticos: ${sitiosResult.error.message}`);
  if (eventosResult.error) warnings.push(`eventos: ${eventosResult.error.message}`);

  const rawDestinos = destinosResult.error
    ? []
    : ((destinosResult.data ?? []) as unknown as RawDestino[]);
  const sitiosByDestino = new Map<string, RawSitio[]>();
  for (const sitio of (sitiosResult.data ?? []) as unknown as RawSitio[]) {
    const current = sitiosByDestino.get(sitio.destino_id) ?? [];
    current.push(sitio);
    sitiosByDestino.set(sitio.destino_id, current);
  }
  const comidasByDestino = new Map<string, RawComida[]>();
  const eventosByDestino = new Map<string, RawEvent[]>();
  for (const event of (eventosResult.data ?? []) as unknown as RawEvent[]) {
    if (!event.destino_id) continue;
    const events = eventosByDestino.get(event.destino_id) ?? [];
    events.push(event);
    eventosByDestino.set(event.destino_id, events);
    const foods = comidasByDestino.get(event.destino_id) ?? [];
    foods.push(...(event.evento_comidas ?? []));
    comidasByDestino.set(event.destino_id, foods);
  }

  let mediaLinks: RawMediaLink[] = [];
  if (rawDestinos.length > 0) {
    const mediaResult = await supabase
      .from("destino_media")
      .select("destino_id, orden, is_cover, media_assets(source_url, storage_path, is_public)")
      .order("orden");
    if (!mediaResult.error) mediaLinks = (mediaResult.data ?? []) as unknown as RawMediaLink[];
    else warnings.push(`destino_media: ${mediaResult.error.message}`);
  }
  const destinos = rawDestinos.map((destino) =>
    enrichDestino(destino, mediaLinks, sitiosByDestino, comidasByDestino, eventosByDestino),
  );
  if (warnings.length > 0)
    console.warn("Avisos cargando contenido público de Supabase:", warnings.join(" | "));
  return {
    slides,
    destinos,
    ...(warnings.length > 0
      ? {
          warning:
            "Hay contenido de Supabase que no pudo cargarse. Revise el aviso técnico en la consola del servidor.",
        }
      : {}),
  };
}
