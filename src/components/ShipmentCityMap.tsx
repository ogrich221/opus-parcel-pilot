import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { MapPin, Route, Play, Pause, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadCityDirectory, resolveCity } from "@/lib/city-directory";
import { routePosition, type CityPoint } from "@/lib/travel";

export default function ShipmentCityMap({
  current,
  destination,
  cities,
  delivered,
}: {
  current: string;
  destination: string;
  cities: string[];
  delivered: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const animationProgress = useRef(0);
  const [view, setView] = useState<"current" | "route" | "destination">("current");
  const [moving, setMoving] = useState(true);
  const [tileError, setTileError] = useState(false);
  const [ready, setReady] = useState(false);
  const names = [current, ...cities, destination].filter(
    (name, i, all) => i === 0 || name !== all[i - 1],
  );
  const points = names.map((name) => (ready ? resolveCity(name) : null));
  const unresolved = names.filter((_, i) => !points[i]);
  const known = points.filter((point): point is CityPoint => point !== null);
  const routeKey = JSON.stringify(names);

  useEffect(() => {
    let cancelled = false;
    animationProgress.current = 0;
    setReady(false);
    loadCityDirectory(names)
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [routeKey]);

  useEffect(() => {
    if (!container.current) return;
    const instance = L.map(container.current, { scrollWheelZoom: false }).setView([20, 0], 2);
    map.current = instance;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    })
      .on("tileerror", () => setTileError(true))
      .addTo(instance);
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      instance.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const layer = L.layerGroup().addTo(instance);
    known.forEach((point, index) => {
      const marker = L.marker([point.lat, point.lng], {
        icon: L.divIcon({
          className: `trk-city-pin ${index === 0 ? "current" : index === known.length - 1 ? "destination" : "connection"}`,
          html: '<span aria-hidden="true"></span>',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        }),
      }).addTo(layer);
      const text = document.createElement("span");
      text.textContent = point.name;
      marker.bindTooltip(text, { direction: "top", permanent: true });
    });
    let animation = 0;
    if (unresolved.length === 0 && known.length > 1 && !delivered) {
      L.polyline(
        known.map((point) => [point.lat, point.lng] as [number, number]),
        { className: "trk-city-route", weight: 4, dashArray: "8 7" },
      ).addTo(layer);
      const first = routePosition(known, animationProgress.current);
      if (first) {
        const arrow = L.marker([first.lat, first.lng], {
          icon: L.divIcon({
            className: "trk-route-arrow",
            html: '<span aria-hidden="true">➤</span>',
            iconSize: [32, 32],
            iconAnchor: [16, 16],
          }),
          zIndexOffset: 1000,
        }).addTo(layer);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const started = performance.now() - animationProgress.current * 12000;
        const tick = (now: number) => {
          const fraction = ((now - started) % 12000) / 12000;
          animationProgress.current = fraction;
          const point = routePosition(known, fraction);
          const next = routePosition(known, Math.min(1, fraction + 0.002));
          if (point && next) {
            arrow.setLatLng([point.lat, point.lng]);
            const span = arrow.getElement()?.querySelector("span");
            if (span)
              span.style.transform = `rotate(${(Math.atan2(-(next.lat - point.lat), (next.lng - point.lng) * Math.cos((point.lat * Math.PI) / 180)) * 180) / Math.PI}deg)`;
          }
          animation = requestAnimationFrame(tick);
        };
        if (moving && !reduced) animation = requestAnimationFrame(tick);
      }
    }
    return () => {
      cancelAnimationFrame(animation);
      layer.remove();
    };
  }, [routeKey, moving, delivered, ready]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const point = view === "destination" ? points[points.length - 1] : points[0];
    if (view === "route" && known.length)
      instance.fitBounds(L.latLngBounds(known.map((p) => [p.lat, p.lng] as [number, number])), {
        padding: [35, 35],
        maxZoom: 11,
      });
    else if (point) instance.setView([point.lat, point.lng], 12);
    else if (known.length)
      instance.fitBounds(L.latLngBounds(known.map((p) => [p.lat, p.lng] as [number, number])), {
        padding: [35, 35],
        maxZoom: 11,
      });
  }, [view, routeKey, ready]);

  return (
    <section className="trk-map-section">
      <div className="trk-map-controls">
        <div className="trk-map-tabs" role="tablist" aria-label="Map view">
          <Button
            size="sm"
            variant={view === "current" ? "default" : "outline"}
            role="tab"
            aria-selected={view === "current"}
            onClick={() => setView("current")}
          >
            <MapPin />
            Current city
          </Button>
          <Button
            size="sm"
            variant={view === "route" ? "default" : "outline"}
            role="tab"
            aria-selected={view === "route"}
            onClick={() => setView("route")}
          >
            <Route />
            Full route
          </Button>
          <Button
            size="sm"
            variant={view === "destination" ? "default" : "outline"}
            role="tab"
            aria-selected={view === "destination"}
            onClick={() => setView("destination")}
          >
            <Flag />
            Destination
          </Button>
        </div>
        <Button
          size="icon"
          variant="outline"
          disabled={delivered || unresolved.length > 0 || known.length < 2}
          aria-label={moving ? "Pause route animation" : "Play route animation"}
          title={moving ? "Pause route animation" : "Play route animation"}
          onClick={() => setMoving(!moving)}
        >
          {moving ? <Pause /> : <Play />}
        </Button>
      </div>
      <div
        ref={container}
        className="trk-city-map"
        aria-label={`City map from ${current} to ${destination}`}
      />
      {ready && unresolved.length > 0 && (
        <p className="trk-map-notice" role="status">
          City position unavailable: {unresolved.join(" · ")}. A city and country or coordinates are
          needed.
        </p>
      )}
      {tileError && (
        <p className="trk-map-notice" role="status">
          Map imagery is temporarily unavailable. Recorded locations remain listed below.
        </p>
      )}
      <p className="trk-map-footer">
        {delivered ? "Delivered" : "Planned city connections · animated illustration, not live GPS"}
      </p>
      <ol className="trk-city-list">
        {names.map((name, i) => (
          <li key={`${i}-${name}`}>
            <span>
              {i === 0 ? "Current" : i === names.length - 1 ? "Destination" : `Connection ${i}`}
            </span>
            <strong>{name}</strong>
          </li>
        ))}
      </ol>
      <a
        className="trk-map-source"
        href="https://www.geonames.org/"
        target="_blank"
        rel="noreferrer"
      >
        City coordinates: GeoNames · CC BY 4.0
      </a>
    </section>
  );
}
