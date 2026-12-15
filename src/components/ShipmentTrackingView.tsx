import { lazy, Suspense, useEffect, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { travelMetrics } from "@/lib/travel";
import { MapPin, PackageCheck, Clock, CheckCircle2, Circle, AlertTriangle } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { loadAdminStore, type PaymentRecord, type TrackingEvent } from "@/lib/admin-store";

type Shipment = Database["public"]["Functions"]["track_shipment"]["Returns"][number] & {
  arrival_percentage?: number | null;
  total_distance_km?: number | null;
  route_cities?: string[];
  travel_history?: Database["public"]["Functions"]["track_shipment_history"]["Returns"];
};
const ShipmentCityMap = lazy(() => import("@/components/ShipmentCityMap"));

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

export function ShipmentTrackingView({ shipment }: { shipment: Shipment }) {
  const [timeline, setTimeline] = useState<TrackingEvent[]>([]);
  const [customArrivalPct, setCustomArrivalPct] = useState<number | undefined>(undefined);
  const [linkedPayment, setLinkedPayment] = useState<PaymentRecord | undefined>(undefined);
  const [paymentMethods, setPaymentMethods] = useState<string[]>([]);
  const [paymentNote, setPaymentNote] = useState<string>("");

  useEffect(() => {
    const store = loadAdminStore();
    setTimeline(
      shipment.travel_history
        ? shipment.travel_history.map((row) => ({
            id: row.id,
            trackingCode: shipment.tracking_code,
            status: row.status,
            location: row.location,
            date: new Date(row.recorded_at).toLocaleDateString(),
            time: new Date(row.recorded_at).toLocaleTimeString(),
            note: `${row.note}${row.arrival_percentage == null ? "" : ` · Travel progress: ${row.arrival_percentage}%`}`,
          }))
        : store.trackingEvents.filter((ev) => ev.trackingCode === shipment.tracking_code),
    );
    const meta = store.shipmentMeta[shipment.tracking_code];
    setCustomArrivalPct(meta?.arrivalPercentage);
    setPaymentMethods(meta?.paymentMethods ?? []);
    setPaymentNote(meta?.paymentNote ?? "");
    setLinkedPayment(store.payments.find((p) => p.trackingCode === shipment.tracking_code));
  }, [shipment.tracking_code, shipment.travel_history]);

  const currentLoc = shipment.current_location?.trim() || shipment.origin;
  const isAlertStatus = ["Delivery Attempted", "On Hold", "Returned to Sender"].includes(
    shipment.status,
  );
  const stageIndex = getStageIndex(shipment.status);
  const computedPct = isAlertStatus
    ? 65
    : Math.round(((stageIndex + 1) / STANDARD_JOURNEY.length) * 100);
  const arrivalPct =
    typeof shipment.arrival_percentage === "number"
      ? shipment.arrival_percentage
      : typeof customArrivalPct === "number"
        ? Math.max(0, Math.min(100, customArrivalPct))
        : computedPct;

  const distance = travelMetrics(shipment.total_distance_km, arrivalPct);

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
            <small>Latest recorded location</small>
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

      <div className="trk-distance-summary">
        <div>
          <small>Total distance</small>
          <strong>
            {shipment.total_distance_km == null
              ? "To be confirmed"
              : `${shipment.total_distance_km.toLocaleString()} km`}
          </strong>
        </div>
        <div>
          <small>Travelled</small>
          <strong>
            {distance.travelled == null ? "—" : `${distance.travelled.toLocaleString()} km`}
          </strong>
        </div>
        <div>
          <small>Remaining</small>
          <strong>
            {distance.remaining == null ? "—" : `${distance.remaining.toLocaleString()} km`}
          </strong>
        </div>
      </div>
      <ClientOnly fallback={<div className="trk-city-map trk-map-loading">Loading city map…</div>}>
        <Suspense fallback={<div className="trk-city-map trk-map-loading">Loading city map…</div>}>
          <ShipmentCityMap
            current={currentLoc}
            destination={shipment.destination}
            cities={shipment.route_cities ?? []}
            delivered={shipment.status === "Delivered"}
          />
        </Suspense>
      </ClientOnly>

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
                {linkedPayment.currency} {linkedPayment.amount.toLocaleString()} (
                {linkedPayment.method})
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
