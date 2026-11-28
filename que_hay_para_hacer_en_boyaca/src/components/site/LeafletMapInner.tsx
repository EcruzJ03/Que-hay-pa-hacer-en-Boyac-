import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { MapPoint } from "./LeafletMap";

type ControllerProps = {
  points: MapPoint[];
  focusIds?: string[] | undefined;
  selectedId: string | null;
};

type LeafletMapInnerProps = {
  points: MapPoint[];
  selectedId: string | null;
  onSelect?: (id: string) => void;
  focusIds?: string[] | undefined;
  dark?: boolean;
};

function pinIcon(label: string, active: boolean, kind?: string) {
  return L.divIcon({
    className: "",
    html: `<span class="map-pin${active ? " is-active" : ""}${kind ? ` kind-${kind}` : ""}"><span>${label}</span></span>`,
    iconSize: kind ? [26, 32] : [34, 42],
    iconAnchor: kind ? [13, 30] : [17, 40],
  });
}

function Controller({ points, focusIds, selectedId }: ControllerProps) {
  const map = useMap();

  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    map.invalidateSize();
    return () => observer.disconnect();
  }, [map]);

  useEffect(() => {
    const sel = selectedId ? points.find((p) => p.id === selectedId) : undefined;
    if (sel) {
      map.flyTo([sel.lat, sel.lng], 12, { duration: 1.2 });
      return;
    }

    const pts = points.filter((p) => !p.kind);
    const target = focusIds?.length ? pts.filter((p) => focusIds.includes(p.id)) : pts;
    const first = target[0];

    if (target.length === 1 && first) {
      map.flyTo([first.lat, first.lng], 11, { duration: 1.2 });
    } else if (target.length > 1) {
      map.flyToBounds(L.latLngBounds(target.map((p) => [p.lat, p.lng] as [number, number])), {
        padding: [50, 50],
        duration: 1.2,
      });
    }
  }, [map, points, focusIds, selectedId]);

  return null;
}

export default function LeafletMapInner({
  points,
  selectedId,
  onSelect,
  focusIds,
  dark,
}: LeafletMapInnerProps) {
  return (
    <MapContainer
      center={[5.5353, -73.3678]}
      zoom={8}
      scrollWheelZoom={false}
      zoomControl
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        className={dark ? "map-dark" : undefined}
      />
      {points.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={pinIcon(p.label ?? "", p.id === selectedId, p.kind)}
          eventHandlers={{ click: () => onSelect?.(p.id) }}
        >
          <Tooltip direction="top" offset={[0, -38]}>
            {p.title}
          </Tooltip>
        </Marker>
      ))}
      <Controller points={points} focusIds={focusIds} selectedId={selectedId} />
    </MapContainer>
  );
}
