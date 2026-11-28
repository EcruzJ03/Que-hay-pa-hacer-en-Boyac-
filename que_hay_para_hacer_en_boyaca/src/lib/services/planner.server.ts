import { createPublicClient } from "@/lib/api/supabase-public";
import type { DestinoContenido } from "@/lib/api/content.functions";
import type { Lugar } from "@/lib/mock/boyaca";
import type { Transporte, Plan } from "@/lib/planner";
import { generateJson } from "@/lib/services/ai-provider.server";
import municipiosPlanner from "@/data/municipios-planner.json";

const MAX_DAYS = 30;
const MAX_DESTINATIONS = 30;

type PlannerRequest = { message: string; transporte: Transporte; porDia: number };
type ModelPlan = { title?: string; days?: string[][] };
export type PlannerResult = Plan | { kind: "question"; question: string };
type PlannerPlace = Lugar & { provincia: string; tipo: string };
type PlannerCatalogItem = { id: string; nombre: string; provincia: string };

type DestinationRow = {
  id: string;
  slug: string;
  nombre: string;
  provincia: string;
  tipo: string;
  descripcion: string;
  imagen_url: string | null;
  contenido: unknown;
  latitud: number;
  longitud: number;
};

export async function planRoute(request: PlannerRequest): Promise<PlannerResult> {
  const daysRequested = parseDays(request.message);
  if (daysRequested === null) {
    return {
      kind: "question",
      question: "¿Cuántos días tiene para el viaje? Puedo organizarle entre 1 y 30 días.",
    };
  }
  const places = await loadPlaces();
  if (!places.length) throw new Error("No hay destinos publicados para planear la ruta.");

  const modelPlan = await requestModel(request, places, daysRequested);
  const perDay = request.transporte === "bus" ? 1 : Math.min(Math.max(request.porDia, 1), 3);
  const targetCount = Math.min(daysRequested * perDay, MAX_DESTINATIONS, places.length);
  const selected = completeSelection(
    normalizeIds(modelPlan.days?.flat() ?? [], places),
    places,
    targetCount,
  );
  if (!selected.length) throw new Error("Gemini no devolvió destinos válidos para esta solicitud.");
  const days = group(selected, perDay, daysRequested, places);
  const title =
    modelPlan.title?.trim().slice(0, 120) ||
    `Ruta de ${days.length} ${days.length === 1 ? "día" : "días"} en ${request.transporte}`;
  return {
    days,
    transporte: request.transporte,
    porDia: perDay,
    title,
  };
}

async function loadPlaces(): Promise<PlannerPlace[]> {
  const sb = createPublicClient();
  const { data, error } = await sb
    .from("destinos")
    .select(
      "id, slug, nombre, provincia, tipo, descripcion, imagen_url, contenido, latitud, longitud",
    )
    .eq("is_verified", true)
    .order("orden");
  if (error) throw new Error("No se pudieron cargar los destinos publicados.");
  return (data as DestinationRow[]).map(toLugar);
}

async function requestModel(
  request: PlannerRequest,
  places: PlannerPlace[],
  daysRequested: number,
): Promise<ModelPlan> {
  // El catálogo se mantiene compacto: Gemini solo debe elegir IDs, no repetir las descripciones.
  const catalog = (municipiosPlanner as PlannerCatalogItem[])
    .map((place) => `${place.id}|${place.nombre}|${place.provincia}`)
    .join("\n");
  const requested = Math.min(
    daysRequested * (request.transporte === "bus" ? 1 : request.porDia),
    MAX_DESTINATIONS,
  );
  const prompt = `Solicitud: ${request.message}\nDías exactos: ${daysRequested}\nTransporte: ${request.transporte}\nDestinos por día: ${request.transporte === "bus" ? 1 : request.porDia}\nCantidad objetivo de destinos: ${requested}\n<catalogo>\n${catalog}\n</catalogo>`;

  let parsed: ModelPlan | null = null;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      parsed = await generateJson<ModelPlan>(
        prompt,
        "Eres un planificador turístico de Boyacá. Interpreta errores de ortografía y puntuación. Usa únicamente IDs exactos del catálogo y no repitas destinos. Devuelve JSON compacto, sin Markdown, con {title:string,days:string[][]}. days debe tener exactamente los días pedidos; cada subarreglo contiene los destinos de ese día. Devuelve hasta 30 destinos, tantos como permita el catálogo y la cantidad objetivo. Si hay origen y destino final, conserva ese orden.",
      );
      if (Array.isArray(parsed.days) && parsed.days.flat().length) break;
    } catch (error) {
      lastError = error;
    }
  }
  if (!parsed) {
    throw lastError instanceof Error ? lastError : new Error("Gemini no devolvió un plan válido.");
  }
  if (!Array.isArray(parsed.days)) throw new Error("Gemini devolvió un plan inválido.");
  return parsed;
}

function normalizeIds(ids: string[], places: PlannerPlace[]): string[] {
  const valid = new Set(places.map((place) => place.id));
  return [...new Set(ids.filter((id) => valid.has(id)))].slice(0, MAX_DESTINATIONS);
}

function completeSelection(
  selected: string[],
  places: PlannerPlace[],
  targetCount: number,
): string[] {
  const result = [...selected];
  for (const place of places) {
    if (result.length >= targetCount) break;
    if (!result.includes(place.id)) result.push(place.id);
  }
  return result.slice(0, targetCount);
}

function group(
  ids: string[],
  perDay: number,
  daysRequested: number,
  places: PlannerPlace[],
): Lugar[][] {
  const byId = new Map(places.map((place) => [place.id, place]));
  return Array.from({ length: daysRequested }, (_, index) =>
    ids.slice(index * perDay, index * perDay + perDay).flatMap((id) => {
      const place = byId.get(id);
      return place ? [place] : [];
    }),
  ).filter((day) => day.length);
}

function parseDays(message: string): number | null {
  const match = message.match(/(?:\b|^)(\d{1,2})\s*(?:d[ií]as?|d|jornadas?)\b/i);
  if (!match) return null;
  return Math.min(Math.max(Number(match[1]), 1), MAX_DAYS);
}

function toLugar(row: DestinationRow): PlannerPlace {
  const content = asContent(row.contenido);
  return {
    id: row.slug,
    nombre: row.nombre,
    subtitulo: `${row.provincia} · ${row.tipo}`,
    descripcion: row.descripcion,
    img: row.imagen_url ?? "",
    lat: Number(row.latitud),
    lng: Number(row.longitud),
    rating: 0,
    tags: [row.tipo, row.provincia],
    comidas: content.comidas,
    precios: content.precios,
    salud: content.salud,
    eventos: content.eventos,
    cercanos: content.sitios,
    provincia: row.provincia,
    tipo: row.tipo,
  };
}

function asContent(value: unknown): DestinoContenido & { salud: string } {
  const content =
    value && typeof value === "object"
      ? (value as Partial<DestinoContenido> & { salud?: string })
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
    salud: content.salud ?? "Información de salud por confirmar",
  };
}
