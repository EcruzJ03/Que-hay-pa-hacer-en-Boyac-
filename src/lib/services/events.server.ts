import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "@/lib/api/supabase-public";
import type { EventActivity, EventMedia, FoodItem, TownEvent } from "@/lib/events";

const db = () => createPublicClient() as unknown as SupabaseClient;
type Row = Record<string, unknown>;
type MediaAsset = { source_url?: string | null; storage_path?: string | null };
const get = (row: Row, key: string): unknown => row[key];

const mediaUrl = (asset: MediaAsset | null | undefined): string | null => {
  if (!asset) return null;
  if (typeof asset.source_url === "string" && asset.source_url) return asset.source_url;
  const base = process.env["SUPABASE_URL"];
  if (typeof asset.storage_path !== "string" || !base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/media/${asset.storage_path.replace(/^\//, "")}`;
};

const activityKind = (value: unknown): EventActivity["kind"] => {
  switch (value) {
    case "misa":
      return "Misa";
    case "ruta_navidad":
      return "Ruta navideña";
    case "musica":
      return "Música";
    case "pirotecnia":
    case "juegos":
      return "Pirotecnia";
    case "celebracion":
      return "Celebración";
    default:
      return "Celebración";
  }
};

const asStringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

function mapEvent(row: Row): TownEvent {
  const activities = Array.isArray(get(row, "evento_actividades"))
    ? (get(row, "evento_actividades") as Row[])
    : [];
  const foods = Array.isArray(get(row, "evento_comidas"))
    ? (get(row, "evento_comidas") as Row[])
    : [];
  const mediaRows = Array.isArray(get(row, "evento_media"))
    ? (get(row, "evento_media") as Row[])
    : [];
  const media = mediaRows
    .sort((a, b) => Number(get(a, "orden") ?? 0) - Number(get(b, "orden") ?? 0))
    .map((entry) => mediaUrl(get(entry, "media_assets") as MediaAsset | null))
    .filter((src): src is string => Boolean(src));
  const mappedMedia: EventMedia[] = media.map((src, index) => ({
    type: /\.(mp4|webm|mov)(\?|$)/i.test(src) ? "video" : "image",
    src,
    alt: `${String(get(row, "titulo") ?? "Evento")} · multimedia ${index + 1}`,
  }));
  const cover = mappedMedia.find((item) => item.type === "image") ?? mappedMedia[0];
  return {
    id: String(get(row, "id")),
    town: String(get(row, "municipio") ?? "Boyacá"),
    title: String(get(row, "titulo") ?? "Evento"),
    start: String(get(row, "fecha_inicio")),
    end: String(get(row, "fecha_fin")),
    image: cover?.src ?? "",
    media: mappedMedia,
    description: String(get(row, "descripcion") ?? get(row, "resumen") ?? ""),
    honor: String(get(row, "honor") ?? "Por confirmar"),
    artists: asStringList(get(row, "artistas_posibles")),
    suppliedDates: false,
    activities: activities.map((activity) => ({
      day: String(get(activity, "fecha")),
      time: String(get(activity, "hora_inicio")).slice(0, 5),
      title: String(get(activity, "titulo")),
      kind: activityKind(get(activity, "tipo")),
      place: String(get(activity, "lugar") ?? "Por confirmar"),
    })),
    food: foods.map(
      (food) =>
        ({
          name: String(get(food, "nombre")),
          price: Number(get(food, "precio_cop") ?? 0),
        }) satisfies FoodItem,
    ),
  };
}

export async function getPublicEvents(): Promise<TownEvent[]> {
  const { data, error } = await db()
    .from("eventos")
    .select(
      "*, evento_actividades(*), evento_comidas(*), evento_media(orden, is_cover, media_assets(*))",
    )
    .eq("publicado", true)
    .order("fecha_inicio", { ascending: true });
  if (error) throw new Error("No se pudieron cargar los eventos publicados desde Supabase.");
  return ((data ?? []) as unknown as Row[]).map(mapEvent);
}
