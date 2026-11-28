import { LUGARES, type Lugar } from "@/lib/mock/boyaca";

export type Transporte = "bus" | "carro";
export type Plan = { days: Lugar[][]; title: string; transporte: Transporte; porDia: number };

/** En bus: siempre 1 destino por día. En carro: lo que elija el usuario (1 a 3). */
export function destinosPorDia(transporte: Transporte, elegido: number): number {
  if (transporte === "bus") return 1;
  return Math.min(Math.max(Math.round(elegido) || 1, 1), 3);
}

export function buildPlan(text: string, transporte: Transporte, elegido = 2): Plan {
  const n = Math.min(Math.max(Number(text.match(/(\d+)\s*d[ií]a/i)?.[1] ?? 3), 1), 5);
  const t = text.toLowerCase();
  let pool = LUGARES;
  if (
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .includes("cienega")
  )
    pool = ["cienega", "tunja", "puente-boyaca"].flatMap((id) => {
      const lugar = LUGARES.find((l) => l.id === id);
      return lugar ? [lugar] : [];
    });
  else if (t.includes("tota") || t.includes("lago"))
    pool = LUGARES.filter((l) => ["tota", "iza", "mongui", "nobsa", "paipa"].includes(l.id));
  else if (t.includes("termal"))
    pool = LUGARES.filter((l) => ["paipa", "iza", "tota", "nobsa"].includes(l.id));
  else if (t.includes("colonial") || t.includes("pueblo"))
    pool = LUGARES.filter((l) => l.tags.includes("Pueblo colonial") || l.id === "tunja");
  const per = destinosPorDia(transporte, elegido);
  const days = Array.from({ length: n }, (_, i) => pool.slice(i * per, i * per + per)).filter(
    (d) => d.length,
  );
  return {
    days,
    transporte,
    porDia: per,
    title: `Ruta de ${days.length} ${days.length === 1 ? "día" : "días"} en ${transporte}`,
  };
}

export type RutaGuardada = {
  id: string;
  nombre: string;
  creada: string;
  transporte: Transporte;
  porDia: number;
  dias: string[][];
  /** Índice del último destino alcanzado. Las rutas antiguas comienzan en cero. */
  progreso?: number;
  terminada?: boolean;
};

export function manualPlan(
  ids: string[],
  transporte: Transporte,
  elegido: number,
  title: string,
  catalog: Lugar[] = LUGARES,
): Plan {
  const per = destinosPorDia(transporte, elegido);
  const places = ids.flatMap((id) => {
    const place = catalog.find((l) => l.id === id);
    return place ? [place] : [];
  });
  const days = Array.from({ length: Math.ceil(places.length / per) }, (_, i) =>
    places.slice(i * per, (i + 1) * per),
  );
  return { days, transporte, porDia: per, title };
}

const key = (uid: string) => `boyaca:rutas:${uid}`;
export const PENDING_KEY = "boyaca:ruta-pendiente";

export function leerRutas(uid: string): RutaGuardada[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key(uid)) ?? "[]");
    return Array.isArray(v) ? (v as RutaGuardada[]) : [];
  } catch {
    return [];
  }
}
export function escribirRutas(uid: string, rutas: RutaGuardada[]) {
  localStorage.setItem(key(uid), JSON.stringify(rutas));
}
export function planARuta(p: Plan): RutaGuardada {
  return {
    id: crypto.randomUUID(),
    nombre: p.title,
    creada: new Date().toISOString(),
    transporte: p.transporte,
    porDia: p.porDia,
    dias: p.days.map((d) => d.map((l) => l.id)),
    progreso: 0,
    terminada: false,
  };
}
