import { useEffect, useState } from "react";
import {
  MapPin,
  PackageCheck,
  Navigation,
  Globe,
  Compass,
  Clock,
  CheckCircle2,
  Circle,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { loadAdminStore, type PaymentRecord, type TrackingEvent } from "@/lib/admin-store";

type Shipment = Database["public"]["Functions"]["track_shipment"]["Returns"][number];

const STANDARD_JOURNEY = [
  "Shipment Registered",
  "Processing",
  "Picked Up",
  "In Transit",
  "Arrived at Sorting Facility",
  "Customs Clearance",
  "Out for Delivery",
  "Delivered",
] as const;

type MapMode = "map" | "satellite" | "street360";
type FocusPoint = "current" | "origin" | "destination";

function getStageIndex(status: string): number {
  const normalized = status.trim().toLowerCase();
  const idx = STANDARD_JOURNEY.findIndex((s) => s.toLowerCase() === normalized);
  if (idx >= 0) return idx;
  if (normalized.includes("transit")) return 3;
  if (normalized.includes("customs")) return 5;
  if (normalized.includes("out for")) return 6;
  if (normalized.includes("delivered")) return 7;
  return 1;
}

function buildMapEmbedUrl(locationQuery: string, mode: MapMode): string {
  const q = encodeURIComponent(locationQuery);
  if (mode === "satellite") {
    return `https://maps.google.com/maps?q=${q}&t=k&z=15&output=embed`;
  }
  if (mode === "street360") {
    return `https://maps.google.com/maps?q=${q}&layer=c&cbll=&cbp=12,0,,0,0&output=embed`;
  }
  return `https://maps.google.com/maps?q=${q}&t=m&z=13&output=embed`;
}

export function ShipmentTrackingView({ shipment }: { shipment: Shipment }) {
  const [mapMode, setMapMode] = useState<MapMode>("map");
  const [focusPoint, setFocusPoint] = useState<FocusPoint>("current");
  const [timeline, setTimeline] = useState<TrackingEvent[]>([]);
  const [customArrivalPct, setCustomArrivalPct] = useState<number | undefined>(undefined);
  const [linkedPayment, setLinkedPayment] = useState<PaymentRecord | undefined>(undefined);
  const [paymentMethods, setPaymentMethods] = useState<string[]>([]);
  const [paymentNote, setPaymentNote] = useState<string>("");

  useEffect(() => {
    const store = loadAdminStore();
    setTimeline(
      store.trackingEvents.filter((ev) => ev.trackingCode === shipment.tracking_code),
    );
    const meta = store.shipmentMeta[shipment.tracking_code];
    setCustomArrivalPct(meta?.arrivalPercentage);
    setPaymentMethods(meta?.paymentMethods ?? []);
    setPaymentNote(meta?.paymentNote ?? "");
    setLinkedPayment(store.payments.find((p) => p.trackingCode === shipment.tracking_code));
  }, [shipment.tracking_code]);

  const currentLoc = shipment.current_location?.trim() || shipment.origin;
  const activeLocation =
    focusPoint === "origin"
      ? shipment.origin
      : focusPoint === "destination"
        ? shipment.destination
        : currentLoc;

  const isAlertStatus = ["Delivery Attempted", "On Hold", "Returned to Sender"].includes(
    shipment.status,
  );
  const stageIndex = getStageIndex(shipment.status);
  const computedPct = isAlertStatus
    ? 65
    : Math.round(((stageIndex + 1) / STANDARD_JOURNEY.length) * 100);
  const arrivalPct =
    typeof customArrivalPct === "number"
      ? Math.max(0, Math.min(100, customArrivalPct))
      : computedPct;

  return (
    <div className="trk-panel">
      {/* Header & Status */}
      <div className="trk-head">
        <div className="trk-status-row">
          {isAlertStatus ? <AlertTriangle size={20} /> : <PackageCheck size={20} />}
          <div>
            <span className="trk-code">{shipment.tracking_code}</span>
            <strong className="trk-status">{shipment.status}</strong>
          </div>
        </div>
        <div className="trk-eta">
          <small>Shipment arrival</small>
          <strong style={{ color: "var(--support)", marginRight: 12 }}>{arrivalPct}%</strong>
          <small style={{ marginTop: 4 }}>Estimated delivery</small>
          <strong>{shipment.estimated_delivery || "To be confirmed"}</strong>
        </div>
      </div>

      {/* Clear Route & Progress Bar */}
      <div className="trk-route-box">
        <div className="trk-route-points">
          <div>
            <small>Origin</small>
            <strong>{shipment.origin}</strong>
          </div>
          <div className="trk-route-current">
            <small>Live Recorded Location</small>
            <strong>
              <MapPin size={14} aria-hidden="true" />
              {currentLoc}
            </strong>
          </div>
          <div style={{ textAlign: "right" }}>
            <small>Destination</small>
            <strong>{shipment.destination}</strong>
          </div>
        </div>

        <div className="trk-progress-bar" aria-label={`Shipment arrival ${arrivalPct}%`}>
          <div
            className={`trk-progress-fill ${isAlertStatus ? "alert" : ""}`}
            style={{ width: `${arrivalPct}%` }}
          />
        </div>
        <div className="trk-progress-meta">
          <span>Shipment arrival: {arrivalPct}%</span>
          <span>
            <Clock size={12} aria-hidden="true" /> Updated{" "}
            {new Date(shipment.updated_at).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Live Location Display: Map View, 360 View & Satellite View */}
      <div className="trk-map-section">
        <div className="trk-map-controls">
          <div className="trk-btn-group" role="tablist" aria-label="Map display mode">
            <button
              type="button"
              role="tab"
              aria-selected={mapMode === "map"}
              className={mapMode === "map" ? "active" : ""}
              onClick={() => setMapMode("map")}
            >
              <Navigation size={13} /> Map View
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mapMode === "satellite"}
              className={mapMode === "satellite" ? "active" : ""}
              onClick={() => setMapMode("satellite")}
            >
              <Globe size={13} /> Satellite View
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mapMode === "street360"}
              className={mapMode === "street360" ? "active" : ""}
              onClick={() => setMapMode("street360")}
            >
              <Compass size={13} /> 360° View
            </button>
          </div>

          <div className="trk-btn-group" aria-label="Inspect route location">
            <button
              type="button"
              className={focusPoint === "current" ? "active" : ""}
              onClick={() => setFocusPoint("current")}
            >
              Current
            </button>
            <button
              type="button"
              className={focusPoint === "origin" ? "active" : ""}
              onClick={() => setFocusPoint("origin")}
            >
              Origin
            </button>
            <button
              type="button"
              className={focusPoint === "destination" ? "active" : ""}
              onClick={() => setFocusPoint("destination")}
            >
              Destination
            </button>
          </div>
        </div>

        <div className="trk-map-frame-wrap">
          <iframe
            key={`${activeLocation}-${mapMode}`}
            title={`${mapMode} of ${activeLocation}`}
            src={buildMapEmbedUrl(activeLocation, mapMode)}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>

        <div className="trk-map-footer">
          <span>
            Showing <strong>{mapMode === "street360" ? "360° Street View" : mapMode === "satellite" ? "Satellite Imagery" : "Standard Map"}</strong> for{" "}
            <strong>{activeLocation}</strong>
          </span>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeLocation)}`}
            target="_blank"
            rel="noreferrer"
          >
            Open full 360° / Maps <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {/* Easy-to-Understand Parcel Movement Stages */}
      <div className="trk-stages">
        <h4>Parcel Movement &amp; Milestones</h4>
        <div className="trk-stage-grid">
          {STANDARD_JOURNEY.map((stage, idx) => {
            const completed = !isAlertStatus && idx < stageIndex;
            const current = !isAlertStatus && idx === stageIndex;
            return (
              <div
                key={stage}
                className={`trk-stage-item ${completed ? "done" : ""} ${current ? "current" : ""}`}
              >
                {completed || current ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                <span>{stage}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Status & Options (when configured by Admin) */}
      {(linkedPayment || paymentMethods.length > 0 || paymentNote) && (
        <div className="trk-route-box">
          <div className="trk-progress-meta" style={{ marginTop: 0, marginBottom: 6 }}>
            <strong style={{ color: "var(--foreground)", fontSize: 13 }}>
              Payment Status:{" "}
              {linkedPayment ? linkedPayment.status.toUpperCase() : "OPTIONS AVAILABLE"}
            </strong>
            {linkedPayment && (
              <strong style={{ color: "var(--support)", fontSize: 13 }}>
                {linkedPayment.currency} {linkedPayment.amount.toLocaleString()} ({linkedPayment.method})
              </strong>
            )}
          </div>
          {paymentMethods.length > 0 && (
            <div style={{ fontSize: 12.5, color: "var(--muted-foreground)" }}>
              Accepted payment options: <strong>{paymentMethods.join(" · ")}</strong>
            </div>
          )}
          {paymentNote && (
            <div style={{ fontSize: 12.5, color: "var(--muted-foreground)", marginTop: 4 }}>
              {paymentNote}
            </div>
          )}
        </div>
      )}

      {/* Detailed Timestamped Movement Log (when recorded by Admin) */}
      {timeline.length > 0 && (
        <div className="trk-history">
          <h4>Detailed Movement Log</h4>
          <ul>
            {timeline.map((ev) => (
              <li key={ev.id}>
                <div className="trk-history-top">
                  <strong>{ev.status}</strong>
                  <span>
                    {ev.date} · {ev.time}
                  </span>
                </div>
                <div className="trk-history-loc">{ev.location}</div>
                {ev.note && <p>{ev.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
