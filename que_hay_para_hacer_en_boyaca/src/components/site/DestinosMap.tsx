import { useMemo } from "react";
import type { Destino } from "@/lib/api/content.functions";
import { LeafletMap } from "./LeafletMap";
import { useTheme } from "@/lib/theme";

/* MAPA EN OPEN STREE MAP, SE USA PARA PLANEO CON IA Y PLANEO MANUAL Y MAPEA LOS SITIOS INCLUIDOS EN BASE DE DATOS
INTERACTUA SEGUN EL PUEBLO SELECCIONADO.
*/
export function DestinosMap({
  destinos,
  selectedId,
  onSelect,
}: {
  destinos: Destino[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const { dark } = useTheme();
  const points = useMemo(
    () =>
      destinos.flatMap((d) => {
        const lat = Number(d.latitud);
        const lng = Number(d.longitud);
        return Number.isFinite(lat) && Number.isFinite(lng)
          ? [{ id: d.id, lat, lng, title: d.nombre }]
          : [];
      }),
    [destinos],
  );
  return <LeafletMap points={points} selectedId={selectedId} onSelect={onSelect} dark={dark} />;
}
