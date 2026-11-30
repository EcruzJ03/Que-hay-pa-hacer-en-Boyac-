
import type { SupabaseClient } from "@supabase/supabase-js";
import { createPublicClient } from "@/lib/api/supabase-public";
import type {
  EventActivity,
  EventMedia,
  FoodItem,
  TownEvent,
} from "@/lib/events";

const db = () => createPublicClient() as unknown as SupabaseClient;

type Row = Record<string, unknown>;

type MediaAsset = {
  id?: string;
  source_url?: string | null;
  storage_path?: string | null;
  media_type?: "image" | "video" | null;
  alt_text?: string | null;
};

type EventMediaRow = {
  orden?: number | null;
  is_cover?: boolean | null;
  media_assets?: MediaAsset | MediaAsset[] | null;
};

const get = (row: Row, key: string): unknown => row[key];

const asRows = (value: unknown): Row[] =>
  Array.isArray(value)
    ? value.filter(
        (item): item is Row =>
          typeof item === "object" && item !== null,
      )
    : [];

const asRelation = (
  value: unknown,
): MediaAsset | null => {
  if (Array.isArray(value)) {
    const first = value[0];

    return typeof first === "object" && first !== null
      ? (first as MediaAsset)
      : null;
  }

  return typeof value === "object" && value !== null
    ? (value as MediaAsset)
    : null;
};

const mediaUrl = (
  asset: MediaAsset | null | undefined,
): string | null => {
  if (!asset) return null;

  if (
    typeof asset.source_url === "string" &&
    asset.source_url.trim().length > 0
  ) {
    return asset.source_url.trim();
  }

  const base = process.env["SUPABASE_URL"];
  const path = asset.storage_path;

  if (
    typeof path !== "string" ||
    path.trim().length === 0 ||
    !base
  ) {
    return null;
  }

  const normalizedPath = path
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");

  return `${base.replace(/\/+$/, "")}/storage/v1/object/public/media/${normalizedPath}`;
};

const mediaType = (
  asset: MediaAsset,
  src: string,
): EventMedia["type"] => {
  if (asset.media_type === "image" || asset.media_type === "video") {
    return asset.media_type;
  }

  return /\.(mp4|webm|mov)(\?.*)?$/i.test(src)
    ? "video"
    : "image";
};

const activityKind = (
  value: unknown,
): EventActivity["kind"] => {
  switch (value) {
    case "misa":
      return "Misa";

    case "ruta_navidad":
      return "Ruta navideña";

    case "musica":
      return "Música";

    case "pirotecnia":
      return "Pirotecnia";

    case "celebracion":
    case "juegos":
    case "otro":
    default:
      return "Celebración";
  }
};

const asStringList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter(
        (item): item is string => typeof item === "string",
      )
    : [];

const numberValue = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
};

function mapEvent(row: Row): TownEvent {
  const activities = asRows(get(row, "evento_actividades"));
  const foods = asRows(get(row, "evento_comidas"));

  const mediaRows = asRows(
    get(row, "evento_media"),
  ) as EventMediaRow[];

  const orderedMedia = [...mediaRows].sort(
    (a, b) => numberValue(a.orden) - numberValue(b.orden),
  );

  const mappedMedia: EventMedia[] = orderedMedia.flatMap(
    (entry, index) => {
      const asset = asRelation(entry.media_assets);
      const src = mediaUrl(asset);

      if (!asset || !src) return [];

      return [
        {
          type: mediaType(asset, src),
          src,
          alt:
            asset.alt_text?.trim() ||
            `${String(get(row, "titulo") ?? "Evento")} · multimedia ${index + 1}`,
        },
      ];
    },
  );

  // La portada marcada por el administrador tiene prioridad.
  // TownEvent.image representa una imagen, por eso no usamos un video como portada.
  const coverRelation = orderedMedia.find(
    (entry) => entry.is_cover === true,
  );

  const coverAsset = asRelation(coverRelation?.media_assets);
  const coverUrl = mediaUrl(coverAsset);

  const markedCover =
    coverAsset &&
    coverUrl &&
    mediaType(coverAsset, coverUrl) === "image"
      ? coverUrl
      : null;

  const firstImage = mappedMedia.find(
    (item) => item.type === "image",
  );

  const image = markedCover ?? firstImage?.src ?? "";

  const orderedActivities = [...activities].sort((a, b) => {
    const dateComparison = String(get(a, "fecha") ?? "").localeCompare(
      String(get(b, "fecha") ?? ""),
    );

    if (dateComparison !== 0) return dateComparison;

    const timeComparison = String(
      get(a, "hora_inicio") ?? "",
    ).localeCompare(String(get(b, "hora_inicio") ?? ""));

    if (timeComparison !== 0) return timeComparison;

    return numberValue(get(a, "orden")) - numberValue(get(b, "orden"));
  });

  const orderedFoods = [...foods].sort(
    (a, b) =>
      numberValue(get(a, "orden")) - numberValue(get(b, "orden")),
  );

  return {
    id: String(get(row, "id")),
    town: String(get(row, "municipio") ?? "Boyacá"),
    title: String(get(row, "titulo") ?? "Evento"),
    start: String(get(row, "fecha_inicio") ?? ""),
    end: String(get(row, "fecha_fin") ?? ""),
    image,
    media: mappedMedia,
    description: String(
      get(row, "descripcion") ?? get(row, "resumen") ?? "",
    ),
    honor: String(get(row, "honor") ?? "Por confirmar"),
    artists: asStringList(get(row, "artistas_posibles")),
    suppliedDates: false,

    activities: orderedActivities.map((activity) => ({
      day: String(get(activity, "fecha") ?? ""),
      time: String(get(activity, "hora_inicio") ?? "").slice(0, 5),
      title: String(get(activity, "titulo") ?? ""),
      kind: activityKind(get(activity, "tipo")),
      place: String(get(activity, "lugar") ?? "Por confirmar"),
    })),

    food: orderedFoods.map(
      (food) =>
        ({
          name: String(get(food, "nombre") ?? ""),
          price: numberValue(get(food, "precio_cop")),
        }) satisfies FoodItem,
    ),
  };
}

export async function getPublicEvents(): Promise<TownEvent[]> {
  const { data, error } = await db()
    .from("eventos")
    .select(
      `
        *,
        evento_actividades(*),
        evento_comidas(*),
        evento_media(
          orden,
          is_cover,
          media_assets(
            id,
            source_url,
            storage_path,
            media_type,
            alt_text
          )
        )
      `,
    )
    .eq("publicado", true)
    .order("fecha_inicio", { ascending: true });

  if (error) {
    console.error("[EVENTS] Error cargando eventos públicos:", error);
    throw new Error(
      "No se pudieron cargar los eventos publicados desde Supabase.",
    );
  }

  return asRows(data).map(mapEvent);
}
