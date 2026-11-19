import type { Database } from "@/integrations/supabase/types";
import { createPublicClient } from "@/lib/api/supabase-public";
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

type RawSlideRow = PublicSlide & {
  media_assets?: MediaAsset | null;
};

type RawDestino = PublicDestino;
type PublicContent = { slides: PublicSlide[]; destinos: PublicDestino[]; warning?: string };

const publicMediaUrl = (asset: MediaAsset | null | undefined): string | null => {
  if (!asset) return null;
  if (asset.source_url) return asset.source_url;
  const base = process.env["SUPABASE_URL"];
  if (!asset.storage_path || !base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/media/${asset.storage_path.replace(/^\//, "")}`;
};

function enrichDestino(row: RawDestino, links: RawMediaLink[]): PublicDestino {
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

  const gallery = Array.isArray(rawContent["galeria"])
    ? rawContent["galeria"].filter((value): value is string => typeof value === "string")
    : [];

  const cover = ownLinks.find((link) => link.is_cover)?.media_assets ?? ownLinks[0]?.media_assets;

  return {
    ...row,
    imagen_url: publicMediaUrl(cover) ?? row.imagen_url,
    contenido: {
      ...rawContent,
      galeria: [...urls, ...gallery].filter((url, index, all) => all.indexOf(url) === index),
    },
  };
}

export async function getPublicContentData(): Promise<PublicContent> {
  const supabase = createPublicClient() as unknown as SupabaseClient;

  const [slidesResult, destinosResult] = await Promise.all([
    supabase
      .from("slides")
      .select("*, media_assets(source_url, storage_path, is_public)")
      .eq("activo", true)
      .order("orden"),
    supabase.from("destinos").select("*").eq("is_verified", true).order("orden"),
  ]);

  const warnings: string[] = [];

  const slides: PublicSlide[] = slidesResult.error
    ? (warnings.push(`slides: ${slidesResult.error.message}`), [])
    : ((slidesResult.data ?? []) as unknown as RawSlideRow[]).map(({ media_assets, ...slide }) => ({
        ...slide,
        media_url: publicMediaUrl(media_assets) ?? slide.media_url,
      }));

  if (destinosResult.error) {
    warnings.push(`destinos: ${destinosResult.error.message}`);
  }

  const rawDestinos = destinosResult.error
    ? []
    : ((destinosResult.data ?? []) as unknown as RawDestino[]);

  let mediaLinks: RawMediaLink[] = [];
  if (rawDestinos.length > 0) {
    try {
      const mediaResult = await supabase
        .from("destino_media")
        .select("destino_id, orden, is_cover, media_assets(source_url, storage_path, is_public)")
        .order("orden");

      if (!mediaResult.error) {
        mediaLinks = (mediaResult.data ?? []) as unknown as RawMediaLink[];
      } else {
        warnings.push(`destino_media: ${mediaResult.error.message}`);
      }
    } catch {
      mediaLinks = [];
    }
  }

  const destinos = rawDestinos.map((destino) => enrichDestino(destino, mediaLinks));

  if (warnings.length > 0) {
    console.warn("Avisos cargando contenido público de Supabase:", warnings.join(" | "));
  }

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
