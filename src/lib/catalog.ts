import type { Destino, DestinoContenido } from "@/lib/api/content.functions";
import type { Lugar } from "@/lib/mock/boyaca";

function contentOf(value: unknown): DestinoContenido {
  const content =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Partial<DestinoContenido>)
      : {};
  return {
    descripcion: content.descripcion ?? "",
    galeria: content.galeria ?? [],
    video_url: content.video_url ?? null,
    sitios: content.sitios ?? [],
    eventos: content.eventos ?? [],
    comidas: content.comidas ?? [],
    precios: content.precios ?? [],
    cercanos: content.cercanos ?? [],
  };
}

export function destinoToLugar(destino: Destino): Lugar {
  const content = contentOf(destino.contenido);
  return {
    id: destino.slug,
    nombre: destino.nombre,
    subtitulo: `${destino.provincia} · ${destino.tipo}`,
    descripcion: content.descripcion || destino.descripcion,
    img: destino.imagen_url ?? content.galeria[0] ?? "",
    lat: Number(destino.latitud),
    lng: Number(destino.longitud),
    rating: 0,
    tags: [destino.tipo, destino.provincia],
    comidas: content.comidas,
    precios: content.precios,
    salud: "Información de salud por confirmar",
    eventos: content.eventos,
    cercanos: content.cercanos.length ? content.cercanos : content.sitios,
  };
}
