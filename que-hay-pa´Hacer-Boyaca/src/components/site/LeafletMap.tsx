import { lazy, Suspense } from "react";
import { ClientOnly } from "@tanstack/react-router";
/*
MAPA ANIMADO CUANDO SE HABLA DE SITIOS EN UN PUEBLO SELECCIONADO
*/
export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  label?: string;
  kind?: "hotel" | "turismo" | "salud";
};

const Inner = lazy(() => import("./LeafletMapInner"));

export function LeafletMap(props: {
  points: MapPoint[];
  selectedId: string | null;
  onSelect?: (id: string) => void;
  focusIds?: string[] | undefined;
  dark?: boolean;
}) {
  const fallback = <div className="absolute inset-0 animate-pulse bg-muted" />;
  return (
    <div className="relative isolate h-full min-h-[360px] w-full overflow-hidden rounded-2xl border bg-muted">
      <ClientOnly fallback={fallback}>
        <Suspense fallback={fallback}>
          <div className="absolute inset-0">
            <Inner {...props} />
          </div>
        </Suspense>
      </ClientOnly>
    </div>
  );
}
