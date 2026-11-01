import { useEffect, useRef, useState } from "react";
import type { Destino } from "@/lib/api/content.functions";

type GMap = google.maps.Map;

declare global {
  interface Window {
    __initBoyacaMap?: () => void;
  }
}

let loader: Promise<void> | null = null;

function loadMaps(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("ssr"));
  if (window.google?.maps) return Promise.resolve();
  if (loader) return loader;

  loader = new Promise<void>((resolve, reject) => {
    // Variable estándar pública de Vite para el cliente
    const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

    if (!key) {
      console.error("[Google Maps]error interno");
      return reject(new Error("no key"));
    }

    window.__initBoyacaMap = () => resolve();

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      key,
    )}&loading=async&callback=__initBoyacaMap&language=es&region=CO`;
    script.async = true;
    script.onerror = () => reject(new Error("load"));

    document.head.appendChild(script);
  });

  return loader;
}

const TUNJA = { lat: 5.5353, lng: -73.3678 };

export function DestinosMap({
  destinos,
  selectedId,
  onSelect,
}: {
  destinos: Destino[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<GMap | null>(null);
  const markers = useRef(new Map<string, google.maps.Marker>());
  const info = useRef<google.maps.InfoWindow | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let alive = true;
    loadMaps()
      .then(() => {
        if (!alive || !el.current) return;
        map.current = new google.maps.Map(el.current, {
          center: TUNJA,
          zoom: 8,
          clickableIcons: false,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "cooperative",
          styles: [{ featureType: "poi", stylers: [{ visibility: "off" }] }],
        });
        info.current = new google.maps.InfoWindow();
        setState("ready");
      })
      .catch(() => alive && setState("error"));

    return () => {
      alive = false;
    };
  }, []);

  // Reconciliar marcadores con los datos (tiempo real)
  useEffect(() => {
    const m = map.current;
    if (state !== "ready" || !m) return;
    const seen = new Set<string>();

    for (const d of destinos) {
      seen.add(d.id);
      const pos = { lat: Number(d.latitud), lng: Number(d.longitud) };
      const existing = markers.current.get(d.id);

      if (existing) {
        existing.setPosition(pos);
        existing.setTitle(d.nombre);
        continue;
      }

      const mk = new google.maps.Marker({ position: pos, map: m, title: d.nombre });
      mk.addListener("click", () => onSelectRef.current(d.id));
      markers.current.set(d.id, mk);
    }

    for (const [id, mk] of markers.current) {
      if (!seen.has(id)) {
        mk.setMap(null);
        markers.current.delete(id);
      }
    }
  }, [destinos, state]);

  // Moverse según la selección del usuario
  useEffect(() => {
    const m = map.current;
    if (state !== "ready" || !m || !selectedId) return;
    const d = destinos.find((x) => x.id === selectedId);
    const mk = markers.current.get(selectedId);
    if (!d || !mk) return;

    m.panTo({ lat: Number(d.latitud), lng: Number(d.longitud) });
    m.setZoom(11);
    mk.setAnimation(google.maps.Animation.BOUNCE);
    window.setTimeout(() => mk.setAnimation(null), 1400);

    const box = document.createElement("div");
    const t = document.createElement("strong");
    t.textContent = d.nombre;
    const p = document.createElement("div");
    p.textContent = d.provincia;
    box.append(t, p);

    info.current?.setContent(box);
    info.current?.open({ map: m, anchor: mk });
  }, [selectedId, state, destinos]);

  return (
    <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-2xl border bg-muted">
      <div ref={el} className="absolute inset-0" />
      {state === "loading" && <div className="absolute inset-0 animate-pulse bg-muted" />}
      {state === "error" && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted-foreground">
          El mapa no está disponible en este momento.
        </div>
      )}
    </div>
  );
}
