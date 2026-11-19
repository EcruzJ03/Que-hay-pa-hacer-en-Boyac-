/**
 * Compatibilidad de tipos para módulos heredados del planificador.
 * La aplicación de producción obtiene destinos, coordenadas y contenido desde Supabase.
 */
export type Lugar = {
  id: string;
  nombre: string;
  subtitulo: string;
  descripcion: string;
  img: string;
  lat: number;
  lng: number;
  rating: number;
  tags: string[];
  comidas: string[];
  precios: string[];
  salud: string;
  eventos: string[];
  cercanos: string[];
};

const fixture = (id: string, nombre: string, lat: number, lng: number): Lugar => ({
  id,
  nombre,
  subtitulo: "Destino publicado en Supabase",
  descripcion: "Información editorial administrada desde Supabase.",
  img: "",
  lat,
  lng,
  rating: 0,
  tags: ["Destino"],
  comidas: [],
  precios: [],
  salud: "Información por confirmar",
  eventos: [],
  cercanos: [],
});

/** Solo compatibilidad de pruebas unitarias y funciones heredadas; no alimenta el índice. */
export const LUGARES: Lugar[] = [
  fixture("cienega", "Ciénega", 5.4086, -73.2958),
  fixture("paipa", "Paipa", 5.78, -73.1172),
  fixture("raquira", "Ráquira", 5.5383, -73.6322),
  fixture("tota", "Lago de Tota", 5.55, -72.9167),
  fixture("iza", "Iza", 5.6119, -72.98),
  fixture("mongui", "Monguí", 5.7231, -72.8492),
  fixture("tunja", "Tunja", 5.5353, -73.3678),
  fixture("puente-boyaca", "Puente de Boyacá", 5.45, -73.4167),
];

export type PoiKind = "hotel" | "turismo" | "salud";
export type Poi = { id: string; kind: PoiKind; nombre: string; lat: number; lng: number };
export const POI_LABEL: Record<PoiKind, string> = {
  hotel: "Hotel",
  turismo: "Sitio turístico",
  salud: "Salud",
};

export function poisDe(lugar: Lugar): Poi[] {
  return [
    {
      id: `${lugar.id}-hotel`,
      kind: "hotel",
      nombre: `Hospedaje en ${lugar.nombre}`,
      lat: lugar.lat + 0.006,
      lng: lugar.lng + 0.008,
    },
    {
      id: `${lugar.id}-turismo`,
      kind: "turismo",
      nombre: lugar.cercanos[0] ?? lugar.nombre,
      lat: lugar.lat - 0.008,
      lng: lugar.lng + 0.004,
    },
    {
      id: `${lugar.id}-salud`,
      kind: "salud",
      nombre: lugar.salud.split("·")[0]?.trim() ?? lugar.salud,
      lat: lugar.lat + 0.003,
      lng: lugar.lng - 0.008,
    },
  ];
}
