import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface Place { key: string; at: [number, number]; label: string }

const pin = (active: boolean) => L.divIcon({ className: `pin${active ? ' is-active' : ''}`, iconSize: active ? [30, 30] : [20, 20] });

export default function LeafletMap({ places, active, onPick }: { places: Place[]; active?: string; onPick?: (key: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const markers = useRef(new Map<string, L.Marker>());
  const pick = useRef(onPick);
  useEffect(() => { pick.current = onPick; }, [onPick]);

  useEffect(() => {
    const m = L.map(box.current!, { scrollWheelZoom: false });
    map.current = m;
    const imagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, attribution: 'Tiles © Esri' });
    const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' });
    imagery.addTo(m);
    L.control.layers({ Satellite: imagery, Streets: streets }).addTo(m);
    m.setView(places[0].at, 14);
    markers.current = new Map(places.map((place) => {
      const marker = L.marker(place.at, { icon: pin(false), title: place.label, alt: place.label })
        .addTo(m).bindTooltip(place.label).on('click', () => pick.current?.(place.key));
      return [place.key, marker];
    }));
    return () => { m.remove(); };
  }, [places]);

  useEffect(() => {
    markers.current.forEach((marker, key) => { marker.setIcon(pin(key === active)); marker.setZIndexOffset(key === active ? 1000 : 0); });
    const place = places.find((p) => p.key === active);
    if (place) map.current?.setView(place.at, 14);
  }, [active, places]);

  return <div className="map" ref={box} />;
}
