import { useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  RefreshCw,
  CheckCircle2,
  FileText,
  UserCheck,
  UserX,
  Eye,
  Receipt,
  Send,
} from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { trackingSchema } from "@/lib/opus";
import {
  SHIPMENT_STATUSES,
  generateTrackingCode,
  generateCustomerCode,
  generatePaymentReference,
  isAccountRegistrationInquiry,
  makeId,
  serializeCustomerApprovalReply,
  type AdminStoreState,
  type CustomerRecord,
  type PaymentRecord,
  type PaymentStatus,
} from "@/lib/admin-store";
import { statusBadgeClass } from "./AdminOverview";
import { TravelControls } from "./TravelControls";
import { connectingCities } from "@/lib/travel";
import {
  bookingDetailsSchema,
  contactDetailsSchema,
  emptyContact,
  type ShipmentContact,
} from "@/lib/shipment-booking";
import { ShipmentDetailsFields } from "./ShipmentDetailsFields";
import { CopyTrackingCode } from "./CopyTrackingCode";

type Shipment = Database["public"]["Tables"]["shipments"]["Row"];

interface CommonProps {
  shipments: Shipment[];
  store: AdminStoreState;
  globalSearch: string;
  onUpdateStore: (updater: (prev: AdminStoreState) => AdminStoreState, toast?: string) => void;
  onReloadDb: () => Promise<void>;
  onLog: (
    category: "shipment" | "tracking" | "customer" | "payment",
    action: string,
    details: string,
  ) => void;
  onToast: (msg: string) => void;
}

/* ==================== 3. SHIPMENT MANAGEMENT ==================== */
export function ShipmentsView({
  shipments,
  store,
  globalSearch,
  onUpdateStore,
  onReloadDb,
  onLog,
  onToast,
}: CommonProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editing, setEditing] = useState<Shipment | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Shipment | null>(null);
  const [viewing, setViewing] = useState<Shipment | null>(null);
  const [busy, setBusy] = useState(false);

  const [codeInput, setCodeInput] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<string>(SHIPMENT_STATUSES[0]);
  const [eta, setEta] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [docName, setDocName] = useState("");
  const [arrivalPct, setArrivalPct] = useState<number>(25);
  const [distanceKm, setDistanceKm] = useState("");
  const [routeCities, setRouteCities] = useState("");
  const [sender, setSender] = useState<ShipmentContact>(emptyContact);
  const [receiver, setReceiver] = useState<ShipmentContact>(emptyContact);
  const [weight, setWeight] = useState("");
  const [fragile, setFragile] = useState("");

  function startEdit(s: Shipment) {
    const meta = store.shipmentMeta[s.tracking_code] ?? {};
    setEditing(s);
    setCodeInput(s.tracking_code);
    setOrigin(s.origin);
    setDestination(s.destination);
    setLocation(s.current_location);
    setStatus(s.status);
    setEta(s.estimated_delivery ?? "");
    setCustomerId(meta.customerId ?? "");
    setDescription(meta.description ?? "");
    setNotes(meta.notes ?? "");
    setDocName(meta.documentName ?? "");
    setArrivalPct(s.arrival_percentage ?? meta.arrivalPercentage ?? 25);
    setDistanceKm(s.total_distance_km == null ? "" : String(s.total_distance_km));
    setRouteCities(s.route_cities.join("\n"));
    setSender(contactDetailsSchema.safeParse(s.sender_contact).data ?? emptyContact);
    setReceiver(contactDetailsSchema.safeParse(s.receiver_contact).data ?? emptyContact);
    setWeight(s.weight_kg == null ? "" : String(s.weight_kg));
    setFragile(s.is_fragile == null ? "" : s.is_fragile ? "yes" : "no");
  }

  function clearForm() {
    setEditing(null);
    setCodeInput("");
    setOrigin("");
    setDestination("");
    setLocation("");
    setStatus(SHIPMENT_STATUSES[0]);
    setEta("");
    setCustomerId("");
    setDescription("");
    setNotes("");
    setDocName("");
    setArrivalPct(25);
    setDistanceKm("");
    setRouteCities("");
    setSender(emptyContact);
    setReceiver(emptyContact);
    setWeight("");
    setFragile("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = trackingSchema.safeParse(codeInput);
    if (!parsed.success) {
      onToast("Use a tracking number of 8–40 letters, numbers, or hyphens.");
      return;
    }
    const booking = bookingDetailsSchema.safeParse({
      sender,
      receiver,
      weight: Number(weight),
      fragile: fragile === "yes" ? true : fragile === "no" ? false : undefined,
    });
    if (!booking.success) {
      onToast(booking.error.issues[0]?.message ?? "Complete shipment details.");
      return;
    }
    setBusy(true);
    const record = {
      sender_contact: booking.data.sender,
      receiver_contact: booking.data.receiver,
      weight_kg: booking.data.weight,
      is_fragile: booking.data.fragile,
      tracking_code: parsed.data,
      arrival_percentage: arrivalPct,
      total_distance_km: distanceKm.trim() ? Number(distanceKm) : null,
      route_cities: connectingCities(routeCities),
      origin: origin.trim(),
      destination: destination.trim(),
      current_location: location.trim(),
      status,
      estimated_delivery: eta.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const res = editing
      ? await supabase.from("shipments").update(record).eq("id", editing.id)
      : await supabase.from("shipments").insert(record);

    if (res.error) {
      onToast(res.error.message);
      setBusy(false);
      return;
    }

    const customer = store.customers.find((c) => c.id === customerId);
    const now = new Date();
    onUpdateStore((prev) => ({
      ...prev,
      shipmentMeta: {
        ...prev.shipmentMeta,
        [parsed.data]: {
          ...prev.shipmentMeta[parsed.data],
          customerId: customer?.id ?? "",
          customerName: customer?.fullName ?? "",
          description: description.trim(),
          notes: notes.trim(),
          documentName: docName.trim(),
          arrivalPercentage: arrivalPct,
        },
      },
      trackingEvents: [
        {
          id: makeId("trk"),
          trackingCode: parsed.data,
          status,
          location: location.trim() || origin.trim(),
          date: now.toISOString().slice(0, 10),
          time: now.toTimeString().slice(0, 5),
          note: editing ? `Status updated to ${status}` : "Shipment registered in system",
        },
        ...prev.trackingEvents,
      ],
    }));

    onLog(
      "shipment",
      editing ? "Updated shipment" : "Created shipment",
      `${parsed.data} (${record.origin} → ${record.destination}) · ${status}`,
    );
    onToast(editing ? "Shipment updated and synced with public tracking." : "Shipment created.");
    clearForm();
    await onReloadDb();
    setBusy(false);
  }

  async function handleDelete(s: Shipment) {
    setBusy(true);
    const { error } = await supabase.from("shipments").delete().eq("id", s.id);
    if (error) {
      onToast(error.message);
    } else {
      onLog("shipment", "Deleted shipment", `${s.tracking_code} (${s.origin} → ${s.destination})`);
      onToast(`Deleted shipment ${s.tracking_code}.`);
      setConfirmDelete(null);
      await onReloadDb();
    }
    setBusy(false);
  }

  const query = (search || globalSearch).trim().toLowerCase();
  const filtered = shipments.filter((s) => {
    if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
    if (!query) return true;
    const meta = store.shipmentMeta[s.tracking_code];
    return (
      s.tracking_code.toLowerCase().includes(query) ||
      s.origin.toLowerCase().includes(query) ||
      s.destination.toLowerCase().includes(query) ||
      (meta?.customerName ?? "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="adm-grid-2">
      <div className="adm-card">
        <div className="adm-card-head">
          <h2>All Shipments ({filtered.length})</h2>
          <div className="adm-toolbar">
            <input
              placeholder="Search tracking # or customer…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All statuses</option>
              {SHIPMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="adm-empty">No shipments match your filter.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Tracking #</th>
                  <th>Customer</th>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const meta = store.shipmentMeta[s.tracking_code];
                  return (
                    <tr key={s.id}>
                      <td>
                        <CopyTrackingCode trackingCode={s.tracking_code} />
                        <div style={{ fontSize: 11.5, color: "#64748b" }}>
                          {s.current_location || "No location"}
                        </div>
                      </td>
                      <td>{meta?.customerName || "Unassigned"}</td>
                      <td>
                        {s.origin} → {s.destination}
                      </td>
                      <td>
                        <span className={statusBadgeClass(s.status)}>{s.status}</span>
                      </td>
                      <td>
                        <div className="adm-btn-row">
                          <button
                            type="button"
                            className="adm-btn adm-btn-ghost adm-btn-sm"
                            onClick={() => setViewing(s)}
                            title="View details"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-outline adm-btn-sm"
                            onClick={() => startEdit(s)}
                            title="Edit shipment"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger adm-btn-sm"
                            onClick={() => setConfirmDelete(s)}
                            title="Delete shipment"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="adm-card">
        <div className="adm-card-head">
          <h2>{editing ? `Edit ${editing.tracking_code}` : "Create Shipment"}</h2>
          {editing && (
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={clearForm}>
              New
            </button>
          )}
        </div>
        <form onSubmit={handleSubmit} className="adm-form">
          <label className="adm-field">
            <span>Tracking Number</span>
            <div className="adm-btn-row">
              <input
                required
                placeholder="OPUS-XXXXXXXX"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                style={{ flex: 1 }}
              />
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-sm"
                onClick={() => setCodeInput(generateTrackingCode())}
              >
                <RefreshCw size={13} /> Generate
              </button>
              <CopyTrackingCode trackingCode={codeInput.trim()} showCode={false} />
            </div>
          </label>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Origin</span>
              <input
                required
                placeholder="London, UK"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
              />
            </label>
            <label className="adm-field">
              <span>Destination</span>
              <input
                required
                placeholder="New York, USA"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
              />
            </label>
          </div>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Current Location</span>
              <input
                placeholder="Frankfurt Air Hub"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </label>
            <label className="adm-field">
              <span>Estimated Delivery</span>
              <input type="date" value={eta} onChange={(e) => setEta(e.target.value)} />
            </label>
          </div>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Shipment Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {SHIPMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
            <label className="adm-field">
              <span>Assign Customer</span>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">— Unassigned —</option>
                {store.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.customerCode})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <ShipmentDetailsFields
            sender={sender}
            receiver={receiver}
            weight={weight}
            fragile={fragile}
            onSender={setSender}
            onReceiver={setReceiver}
            onWeight={setWeight}
            onFragile={setFragile}
          />
          <TravelControls
            percentage={arrivalPct}
            distance={distanceKm}
            cities={routeCities}
            onPercentage={setArrivalPct}
            onDistance={setDistanceKm}
            onCities={setRouteCities}
          />
          <label className="adm-field">
            <span>Description</span>
            <input
              placeholder="Electronics · 4.2 kg"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Notes</span>
            <textarea
              rows={2}
              placeholder="Internal handling or customs notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Attached Document</span>
            <input type="file" onChange={(e) => setDocName(e.target.files?.[0]?.name ?? "")} />
            {docName && <small style={{ color: "#64748b" }}>Attached: {docName}</small>}
          </label>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={busy}>
            <Plus size={15} />
            {editing ? "Save Shipment Changes" : "Create Shipment"}
          </button>
        </form>
      </div>

      {confirmDelete && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal">
            <h2>Confirm Shipment Deletion</h2>
            <p>
              Are you sure you want to permanently delete shipment{" "}
              <strong>{confirmDelete.tracking_code}</strong>? This action cannot be undone.
            </p>
            <div className="adm-btn-row" style={{ marginTop: 18, justifyContent: "flex-end" }}>
              <button
                type="button"
                className="adm-btn adm-btn-outline"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => void handleDelete(confirmDelete)}
                disabled={busy}
              >
                Delete Shipment
              </button>
            </div>
          </div>
        </div>
      )}

      {viewing && (
        <div className="adm-modal-backdrop" onClick={() => setViewing(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-card-head">
              <h2>Shipment {viewing.tracking_code}</h2>
              <span className={statusBadgeClass(viewing.status)}>{viewing.status}</span>
            </div>
            <p>
              <strong>Route:</strong> {viewing.origin} → {viewing.destination}
            </p>
            <p>
              <strong>Current Location:</strong> {viewing.current_location || "Awaiting update"}
            </p>
            <p>
              <strong>Estimated Delivery:</strong> {viewing.estimated_delivery || "To be confirmed"}
            </p>
            <p>
              <strong>Customer:</strong>{" "}
              {store.shipmentMeta[viewing.tracking_code]?.customerName || "Unassigned"}
            </p>
            <p>
              <strong>Description:</strong>{" "}
              {store.shipmentMeta[viewing.tracking_code]?.description || "—"}
            </p>
            <p>
              <strong>Notes:</strong> {store.shipmentMeta[viewing.tracking_code]?.notes || "—"}
            </p>
            <p>
              <strong>Document:</strong>{" "}
              {store.shipmentMeta[viewing.tracking_code]?.documentName || "None"}
            </p>
            <div className="adm-btn-row" style={{ marginTop: 18, justifyContent: "flex-end" }}>
              <button
                type="button"
                className="adm-btn adm-btn-dark"
                onClick={() => setViewing(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== 8. TRACKING SYSTEM MANAGEMENT ==================== */
const PAYMENT_OPTION_CHOICES = [
  "Bank Transfer",
  "Card Payment",
  "Cash on Collection",
  "Corporate Invoice",
] as const;

export function TrackingView({
  shipments,
  store,
  onUpdateStore,
  onReloadDb,
  onLog,
  onToast,
}: CommonProps) {
  const [selectedCode, setSelectedCode] = useState(shipments[0]?.tracking_code ?? "");
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventStatus, setEventStatus] = useState<string>(SHIPMENT_STATUSES[3]);
  const [eventLocation, setEventLocation] = useState("");
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [eventTime, setEventTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [eventNote, setEventNote] = useState("");
  const [arrivalPct, setArrivalPct] = useState<number>(shipments[0]?.arrival_percentage ?? 50);
  const [distanceKm, setDistanceKm] = useState(
    shipments[0]?.total_distance_km == null ? "" : String(shipments[0]?.total_distance_km),
  );
  const [routeCities, setRouteCities] = useState(shipments[0]?.route_cities.join("\n") ?? "");
  const [paymentMethods, setPaymentMethods] = useState<string[]>(["Bank Transfer", "Card Payment"]);
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("pending");
  const [eta, setEta] = useState("");
  const [podName, setPodName] = useState("");
  const [busy, setBusy] = useState(false);

  const activeShipment = shipments.find((s) => s.tracking_code === selectedCode) ?? shipments[0];
  const [historyRows, setHistoryRows] = useState<
    Database["public"]["Tables"]["shipment_history"]["Row"][]
  >([]);
  const timeline = historyRows.map((row) => ({
    id: row.id,
    status: row.status,
    location: row.location,
    date: new Date(row.recorded_at).toLocaleDateString(),
    time: new Date(row.recorded_at).toLocaleTimeString(),
    note: `${row.note}${row.arrival_percentage == null ? "" : ` · ${row.arrival_percentage}% travelled`}`,
    proofOfDelivery: undefined,
  }));
  useEffect(() => {
    let cancelled = false;
    setHistoryRows([]);
    if (activeShipment)
      void supabase
        .from("shipment_history")
        .select("*")
        .eq("shipment_id", activeShipment.id)
        .order("recorded_at", { ascending: false })
        .limit(200)
        .then(({ data, error }) => {
          if (cancelled) return;
          if (error) onToast("Travel history could not be loaded. Please refresh.");
          else setHistoryRows(data ?? []);
        });
    return () => {
      cancelled = true;
    };
  }, [activeShipment?.id, activeShipment?.updated_at]);

  function selectShipment(code: string) {
    setSelectedCode(code);
    setEditingEventId(null);
    const meta = store.shipmentMeta[code];
    const selected = shipments.find((shipment) => shipment.tracking_code === code);
    setArrivalPct(selected?.arrival_percentage ?? meta?.arrivalPercentage ?? 50);
    setDistanceKm(selected?.total_distance_km == null ? "" : String(selected.total_distance_km));
    setRouteCities(selected?.route_cities.join("\n") ?? "");
    setEventStatus(selected?.status ?? SHIPMENT_STATUSES[3]);
    setEventLocation(selected?.current_location ?? "");
    setEta(selected?.estimated_delivery ?? "");
    setPaymentMethods(meta?.paymentMethods ?? ["Bank Transfer", "Card Payment"]);
    setPaymentNote(meta?.paymentNote ?? "");
  }

  useEffect(() => {
    if (activeShipment) selectShipment(activeShipment.tracking_code);
  }, [activeShipment?.id]);

  function startEditStep(ev: {
    id: string;
    status: string;
    location: string;
    date: string;
    time: string;
    note: string;
  }) {
    setEditingEventId(null);
    setEventStatus(ev.status);
    setEventLocation(ev.location);
    setEventDate(ev.date);
    setEventTime(ev.time);
    setEventNote(ev.note);
  }

  function togglePaymentOption(opt: string) {
    setPaymentMethods((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt],
    );
  }

  async function addTimelineEvent(e: FormEvent, markDelivered = false) {
    e.preventDefault();
    if (!activeShipment) {
      onToast("Select or create a shipment first.");
      return;
    }
    const nextStatus = markDelivered ? "Delivered" : eventStatus;
    const nextPct = markDelivered ? 100 : Math.max(0, Math.min(100, arrivalPct));
    setBusy(true);
    const { error } = await supabase
      .from("shipments")
      .update({
        status: nextStatus,
        tracking_note: eventNote.trim(),
        arrival_percentage: nextPct,
        total_distance_km: distanceKm.trim() ? Number(distanceKm) : null,
        route_cities: connectingCities(routeCities),
        current_location: eventLocation.trim() || activeShipment.current_location,
        estimated_delivery: eta.trim() || activeShipment.estimated_delivery,
        updated_at: new Date().toISOString(),
      })
      .eq("id", activeShipment.id);

    if (error) {
      onToast(error.message);
      setBusy(false);
      return;
    }

    const currency = store.publishedContent.currency || "USD";
    const parsedAmt = Number(paymentAmount);

    onUpdateStore((prev) => {
      const nextEvents = editingEventId
        ? prev.trackingEvents.map((ev) =>
            ev.id === editingEventId
              ? {
                  ...ev,
                  status: nextStatus,
                  location:
                    eventLocation.trim() ||
                    activeShipment.current_location ||
                    activeShipment.origin,
                  date: eventDate,
                  time: eventTime,
                  note: eventNote.trim() || `Updated to ${nextStatus}`,
                  proofOfDelivery: podName || ev.proofOfDelivery,
                }
              : ev,
          )
        : [
            {
              id: makeId("trk"),
              trackingCode: activeShipment.tracking_code,
              status: nextStatus,
              location:
                eventLocation.trim() || activeShipment.current_location || activeShipment.origin,
              date: eventDate,
              time: eventTime,
              note: eventNote.trim() || `Updated to ${nextStatus}`,
              proofOfDelivery: podName || undefined,
            },
            ...prev.trackingEvents,
          ];

      let nextPayments = prev.payments;
      if (Number.isFinite(parsedAmt) && parsedAmt > 0) {
        const existingPay = prev.payments.find(
          (p) => p.trackingCode === activeShipment.tracking_code,
        );
        if (existingPay) {
          nextPayments = prev.payments.map((p) =>
            p.id === existingPay.id
              ? {
                  ...p,
                  amount: parsedAmt,
                  status: paymentStatus,
                  method: paymentMethods[0] || p.method,
                  verifiedAt: paymentStatus === "paid" ? new Date().toISOString() : p.verifiedAt,
                }
              : p,
          );
        } else {
          const meta = prev.shipmentMeta[activeShipment.tracking_code];
          nextPayments = [
            {
              id: makeId("pay"),
              reference: generatePaymentReference(),
              customerId: meta?.customerId ?? "",
              customerName: meta?.customerName || "Shipment Recipient",
              trackingCode: activeShipment.tracking_code,
              amount: parsedAmt,
              currency,
              status: paymentStatus,
              method: paymentMethods[0] || "Bank Transfer",
              createdAt: new Date().toISOString(),
              verifiedAt: paymentStatus === "paid" ? new Date().toISOString() : undefined,
              note: paymentNote.trim(),
            },
            ...prev.payments,
          ];
        }
      }

      return {
        ...prev,
        payments: nextPayments,
        shipmentMeta: {
          ...prev.shipmentMeta,
          [activeShipment.tracking_code]: {
            ...prev.shipmentMeta[activeShipment.tracking_code],
            arrivalPercentage: nextPct,
            paymentMethods,
            paymentNote: paymentNote.trim(),
            proofOfDelivery:
              podName || prev.shipmentMeta[activeShipment.tracking_code]?.proofOfDelivery,
          },
        },
        trackingEvents: nextEvents,
      };
    });
    onLog(
      "tracking",
      markDelivered
        ? "Marked shipment delivered"
        : editingEventId
          ? "Updated parcel movement step"
          : "Added parcel movement step",
      `${activeShipment.tracking_code} · ${nextStatus} (${nextPct}%) at ${eventLocation || activeShipment.current_location}`,
    );
    onToast(`Tracking (${nextPct}% arrival) synchronized for ${activeShipment.tracking_code}.`);
    setEditingEventId(null);
    setEventNote("");
    await onReloadDb();
    setBusy(false);
  }

  return (
    <div className="adm-grid-2">
      <div className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2>Tracking Control Center</h2>
            <p className="adm-card-sub">
              Update parcel movement steps, arrival percentage, and payment options.
            </p>
          </div>
          <div className="adm-tracking-selector">
            <select
              aria-label="Shipment tracking code"
              value={activeShipment?.tracking_code ?? ""}
              onChange={(e) => selectShipment(e.target.value)}
              style={{
                height: 36,
                padding: "0 10px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
              }}
            >
              {shipments.length === 0 && <option value="">No shipments</option>}
              {shipments.map((s) => (
                <option key={s.id} value={s.tracking_code}>
                  {s.tracking_code} — {s.status}
                </option>
              ))}
            </select>
            <CopyTrackingCode trackingCode={activeShipment?.tracking_code ?? ""} showCode={false} />
          </div>
        </div>

        {!activeShipment ? (
          <p className="adm-empty">Create a shipment first to manage its tracking timeline.</p>
        ) : (
          <form onSubmit={(e) => void addTimelineEvent(e, false)} className="adm-form">
            <div className="adm-form-grid">
              <label className="adm-field">
                <span>{editingEventId ? "Edit Step Status" : "New Movement Status"}</span>
                <select value={eventStatus} onChange={(e) => setEventStatus(e.target.value)}>
                  {SHIPMENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>
              <label className="adm-field">
                <span>Current Location</span>
                <input
                  required
                  placeholder="Dubai Customs Facility"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                />
              </label>
            </div>
            <div className="adm-form-grid">
              <label className="adm-field">
                <span>Date</span>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </label>
              <label className="adm-field">
                <span>Time</span>
                <input
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                />
              </label>
            </div>
            <TravelControls
              percentage={arrivalPct}
              distance={distanceKm}
              cities={routeCities}
              onPercentage={setArrivalPct}
              onDistance={setDistanceKm}
              onCities={setRouteCities}
            />
            <div className="adm-form-grid">
              <label className="adm-field">
                <span>Update Estimated Delivery</span>
                <input type="date" value={eta} onChange={(e) => setEta(e.target.value)} />
              </label>
              <label className="adm-field">
                <span>Proof of Delivery (optional)</span>
                <input type="file" onChange={(e) => setPodName(e.target.files?.[0]?.name ?? "")} />
              </label>
            </div>
            <label className="adm-field">
              <span>Timeline Note</span>
              <input
                placeholder="Cleared customs inspection and loaded onto delivery van"
                value={eventNote}
                onChange={(e) => setEventNote(e.target.value)}
              />
            </label>

            <div
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 12,
                background: "#f8fafc",
                display: "grid",
                gap: 10,
              }}
            >
              <strong style={{ fontSize: 13 }}>Payment Options &amp; Shipment Billing</strong>
              <div className="adm-btn-row">
                {PAYMENT_OPTION_CHOICES.map((opt) => (
                  <label className="adm-check" key={opt} style={{ fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={paymentMethods.includes(opt)}
                      onChange={() => togglePaymentOption(opt)}
                    />
                    {opt}
                  </label>
                ))}
              </div>
              <div className="adm-form-grid">
                <label className="adm-field">
                  <span>Amount ({store.publishedContent.currency || "USD"}, optional)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="180.00"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                  />
                </label>
                <label className="adm-field">
                  <span>Payment Status</span>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </label>
              </div>
              <label className="adm-field">
                <span>Payment Instructions / Note</span>
                <input
                  placeholder="Pay on delivery or via OPUS corporate invoice"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                />
              </label>
            </div>

            <div className="adm-btn-row">
              <button type="submit" className="adm-btn adm-btn-primary" disabled={busy}>
                {editingEventId ? "Save Step Changes" : "Push Tracking Update"}
              </button>
              {editingEventId && (
                <button
                  type="button"
                  className="adm-btn adm-btn-outline"
                  onClick={() => {
                    setEditingEventId(null);
                    setEventNote("");
                  }}
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="button"
                className="adm-btn adm-btn-dark"
                disabled={busy}
                onClick={(e) => void addTimelineEvent(e, true)}
              >
                <CheckCircle2 size={15} /> Mark as Delivered (100%)
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="adm-card">
        <h2>Tracking History {activeShipment ? `· ${activeShipment.tracking_code}` : ""}</h2>
        {timeline.length === 0 ? (
          <p className="adm-empty">No timeline events recorded for this shipment yet.</p>
        ) : (
          <div className="adm-table-wrap" style={{ marginTop: 12 }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Status</th>
                  <th>Location &amp; Note</th>
                  <th>Step</th>
                </tr>
              </thead>
              <tbody>
                {timeline.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      {ev.date} {ev.time}
                    </td>
                    <td>
                      <span className={statusBadgeClass(ev.status)}>{ev.status}</span>
                    </td>
                    <td>
                      <strong>{ev.location}</strong>
                      <div style={{ fontSize: 12, color: "#64748b" }}>{ev.note}</div>
                      {ev.proofOfDelivery && (
                        <div style={{ fontSize: 11.5, color: "#166534" }}>
                          <FileText size={11} /> POD: {ev.proofOfDelivery}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="adm-btn-row">
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline adm-btn-sm"
                          onClick={() => startEditStep(ev)}
                          title="Use this location in a new update"
                        >
                          <Edit3 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== 4. CUSTOMER MANAGEMENT ==================== */
export function CustomersView({
  shipments,
  inquiries,
  store,
  globalSearch,
  onUpdateStore,
  onReloadDb,
  onLog,
  onToast,
}: CommonProps & {
  inquiries: Database["public"]["Tables"]["inquiries"]["Row"][];
  settings?: Database["public"]["Tables"]["company_settings"]["Row"];
}) {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<CustomerRecord | null>(null);
  const [viewing, setViewing] = useState<CustomerRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<CustomerRecord | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState<CustomerRecord["status"]>("active");
  const [notes, setNotes] = useState("");

  function startEdit(c: CustomerRecord) {
    setEditing(c);
    setFullName(c.fullName);
    setEmail(c.email);
    setPhone(c.phone);
    setCompany(c.company ?? "");
    setCountry(c.country ?? "");
    setCity(c.city ?? "");
    setAddress(c.address ?? "");
    setStatus(c.status);
    setNotes(c.notes);
  }

  function clearForm() {
    setEditing(null);
    setFullName("");
    setEmail("");
    setPhone("");
    setCompany("");
    setCountry("");
    setCity("");
    setAddress("");
    setStatus("active");
    setNotes("");
  }

  async function syncCustomerToSupabase(customer: CustomerRecord) {
    if (!customer.id.startsWith("inq-")) return;
    const inquiryId = customer.id.slice(4);
    await supabase
      .from("inquiries")
      .update({ reply: serializeCustomerApprovalReply(customer) })
      .eq("id", inquiryId);
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (editing) {
      const updatedCustomer: CustomerRecord = {
        ...editing,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company: company.trim() || undefined,
        country: country.trim() || undefined,
        city: city.trim() || undefined,
        address: address.trim() || undefined,
        status,
        notes: notes.trim(),
      };
      onUpdateStore(
        (prev) => ({
          ...prev,
          customers: prev.customers.map((c) => (c.id === editing.id ? updatedCustomer : c)),
        }),
        "Customer profile updated.",
      );
      void syncCustomerToSupabase(updatedCustomer);
      onLog("customer", "Updated customer", `${fullName} (${editing.customerCode})`);
    } else {
      const next: CustomerRecord = {
        id: makeId("cust"),
        customerCode: generateCustomerCode(),
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company: company.trim() || undefined,
        country: country.trim() || undefined,
        city: city.trim() || undefined,
        address: address.trim() || undefined,
        registeredAt: new Date().toISOString(),
        status,
        notes: notes.trim(),
      };
      onUpdateStore(
        (prev) => ({ ...prev, customers: [next, ...prev.customers] }),
        `Customer ${next.fullName} created.`,
      );
      onLog("customer", "Created customer", `${next.fullName} (${next.customerCode})`);
    }
    clearForm();
  }

  function toggleStatus(c: CustomerRecord) {
    const nextStatus = c.status === "active" ? "suspended" : "active";
    const actionLabel = c.status === "pending" ? "approved" : nextStatus;
    const updatedCustomer: CustomerRecord = { ...c, status: nextStatus };
    onUpdateStore(
      (prev) => ({
        ...prev,
        customers: prev.customers.map((item) => (item.id === c.id ? updatedCustomer : item)),
      }),
      `Customer ${c.fullName} is now ${actionLabel}.`,
    );
    void syncCustomerToSupabase(updatedCustomer);
    onLog("customer", `Customer ${actionLabel}`, `${c.fullName} (${c.customerCode})`);
  }

  async function resetCustomerPassword(c: CustomerRecord) {
    const { error } = await supabase.auth.resetPasswordForEmail(c.email, {
      redirectTo: window.location.origin + "/reset-password",
    });
    onToast(error ? error.message : `Password reset link sent to ${c.email}.`);
    onLog("customer", "Sent password reset", c.email);
  }

  const q = (search || globalSearch).trim().toLowerCase();
  const filtered = store.customers.filter(
    (c) =>
      !q ||
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.customerCode.toLowerCase().includes(q),
  );

  const pendingApprovals = store.customers.filter((c) => c.status === "pending");

  return (
    <div className="adm-grid-2">
      <div className="adm-card">
        {pendingApprovals.length > 0 && (
          <div
            style={{
              background: "#fffbeb",
              border: "1px solid #fde68a",
              borderRadius: 8,
              padding: 14,
              marginBottom: 16,
            }}
          >
            <div className="adm-card-head" style={{ marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 14, color: "#92400e" }}>
                Pending User Approvals ({pendingApprovals.length})
              </h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {pendingApprovals.map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    background: "#ffffff",
                    border: "1px solid #fef3c7",
                    borderRadius: 6,
                    padding: "8px 12px",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13 }}>{c.fullName}</strong>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      {c.email} · {c.phone}
                      {c.country ? ` · ${c.city ? `${c.city}, ` : ""}${c.country}` : ""}
                    </div>
                  </div>
                  <div className="adm-btn-row">
                    <button
                      type="button"
                      className="adm-btn adm-btn-primary adm-btn-sm"
                      onClick={() => toggleStatus(c)}
                    >
                      <UserCheck size={13} /> Approve
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-danger adm-btn-sm"
                      onClick={() => setConfirmDelete(c)}
                      title="Reject & delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="adm-card-head">
          <h2>Registered Customers ({filtered.length})</h2>
          <div className="adm-toolbar">
            <input
              placeholder="Search name, email, or ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        {filtered.length === 0 ? (
          <p className="adm-empty">No customer accounts found.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>{c.customerCode}</td>
                    <td>
                      <strong>{c.fullName}</strong>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        {c.email} · {c.phone}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`adm-badge ${
                          c.status === "active" ? "green" : c.status === "pending" ? "amber" : "red"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td>
                      <div className="adm-btn-row">
                        <button
                          type="button"
                          className="adm-btn adm-btn-ghost adm-btn-sm"
                          onClick={() => setViewing(c)}
                          title="View profile"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline adm-btn-sm"
                          onClick={() => startEdit(c)}
                          title="Edit"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline adm-btn-sm"
                          onClick={() => toggleStatus(c)}
                          title={
                            c.status === "active"
                              ? "Suspend"
                              : c.status === "pending"
                                ? "Approve"
                                : "Reactivate"
                          }
                        >
                          {c.status === "active" ? <UserX size={13} /> : <UserCheck size={13} />}
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn-danger adm-btn-sm"
                          onClick={() => setConfirmDelete(c)}
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="adm-card">
        <div className="adm-card-head">
          <h2>{editing ? `Edit ${editing.fullName}` : "Create Customer Account"}</h2>
          {editing && (
            <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={clearForm}>
              New
            </button>
          )}
        </div>
        <form onSubmit={handleSave} className="adm-form">
          <label className="adm-field">
            <span>Full Name</span>
            <input
              required
              placeholder="Jane Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Email Address</span>
            <input
              required
              type="email"
              placeholder="jane@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Phone Number</span>
            <input
              required
              placeholder="+1 555 234 5678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Company</span>
              <input
                placeholder="Acme Logistics"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </label>
            <label className="adm-field">
              <span>Account Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CustomerRecord["status"])}
              >
                <option value="pending">Pending Approval</option>
                <option value="active">Active (Approved)</option>
                <option value="suspended">Suspended</option>
              </select>
            </label>
          </div>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Country</span>
              <input
                placeholder="United States"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </label>
            <label className="adm-field">
              <span>City</span>
              <input
                placeholder="New York"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </label>
          </div>
          <label className="adm-field">
            <span>Street Address</span>
            <input
              placeholder="350 Fifth Avenue, Suite 400"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Account Notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred delivery instructions or billing notes"
            />
          </label>
          <button type="submit" className="adm-btn adm-btn-primary">
            <Plus size={15} />
            {editing ? "Save Customer" : "Create Customer"}
          </button>
        </form>
      </div>

      {viewing && (
        <div className="adm-modal-backdrop" onClick={() => setViewing(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-card-head">
              <h2>
                {viewing.fullName} ({viewing.customerCode})
              </h2>
              <span className={`adm-badge ${viewing.status === "active" ? "green" : "red"}`}>
                {viewing.status}
              </span>
            </div>
            <p>
              <strong>Email:</strong> {viewing.email} · <strong>Phone:</strong> {viewing.phone}
            </p>
            {(viewing.company || viewing.country || viewing.city || viewing.address) && (
              <p>
                {viewing.company && (
                  <>
                    <strong>Company:</strong> {viewing.company} ·{" "}
                  </>
                )}
                <strong>Address:</strong>{" "}
                {[viewing.address, viewing.city, viewing.country].filter(Boolean).join(", ")}
              </p>
            )}
            <p>
              <strong>Registered:</strong> {new Date(viewing.registeredAt).toLocaleString()}
            </p>
            <p>
              <strong>Shipments:</strong>{" "}
              {
                shipments.filter(
                  (s) => store.shipmentMeta[s.tracking_code]?.customerId === viewing.id,
                ).length
              }
            </p>
            <p>
              <strong>Payments:</strong>{" "}
              {store.payments.filter((p) => p.customerId === viewing.id).length}
            </p>
            <div className="adm-btn-row" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-sm"
                onClick={() => void resetCustomerPassword(viewing)}
              >
                Send Password Reset
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-sm"
                onClick={() => {
                  onUpdateStore(
                    (prev) => ({
                      ...prev,
                      notifications: [
                        {
                          id: makeId("ntf"),
                          type: "Customer Message",
                          recipient: viewing.email,
                          channel: "email",
                          subject: "OPUS EXPRESS DELIVERY Account Update",
                          message: `Hello ${viewing.fullName}, your account profile is active.`,
                          sentAt: new Date().toISOString(),
                        },
                        ...prev.notifications,
                      ],
                    }),
                    `Notification queued for ${viewing.email}.`,
                  );
                }}
              >
                <Send size={13} /> Send Notification
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-dark adm-btn-sm"
                onClick={() => setViewing(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="adm-modal-backdrop">
          <div className="adm-modal">
            <h2>Delete Customer Account</h2>
            <p>
              Delete <strong>{confirmDelete.fullName}</strong> ({confirmDelete.customerCode})?
            </p>
            <div className="adm-btn-row" style={{ marginTop: 18, justifyContent: "flex-end" }}>
              <button
                type="button"
                className="adm-btn adm-btn-outline"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-danger"
                onClick={async () => {
                  const target = confirmDelete;
                  setConfirmDelete(null);
                  if (editing?.id === target.id) clearForm();
                  if (viewing?.id === target.id) setViewing(null);

                  onUpdateStore(
                    (prev) => ({
                      ...prev,
                      customers: prev.customers.filter(
                        (c) =>
                          c.id !== target.id &&
                          c.email.trim().toLowerCase() !== target.email.trim().toLowerCase(),
                      ),
                    }),
                    `Deleted customer ${target.fullName}.`,
                  );
                  onLog("customer", "Deleted customer", `${target.fullName} (${target.email})`);

                  try {
                    const matchingIds = new Set<string>();
                    if (target.id.startsWith("inq-")) {
                      matchingIds.add(target.id.slice(4));
                    }
                    for (const row of inquiries) {
                      if (
                        isAccountRegistrationInquiry(row) &&
                        row.email.trim().toLowerCase() === target.email.trim().toLowerCase()
                      ) {
                        matchingIds.add(row.id);
                      }
                    }
                    for (const inquiryId of matchingIds) {
                      await supabase.from("inquiries").delete().eq("id", inquiryId);
                    }
                    await onReloadDb();
                  } catch {
                    // Local deletion already applied
                  }
                }}
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== 9. PAYMENT MANAGEMENT ==================== */
export function PaymentsView({
  shipments,
  store,
  globalSearch,
  onUpdateStore,
  onLog,
}: CommonProps) {
  const [search, setSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Bank Transfer");
  const [status, setStatus] = useState<PaymentStatus>("pending");
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);

  const currency = store.publishedContent.currency || "USD";
  const totalRevenue = store.payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);
  const outstanding = store.payments
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + p.amount, 0);

  function recordPayment(e: FormEvent) {
    e.preventDefault();
    const customer = store.customers.find((c) => c.id === customerId);
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;

    const next: PaymentRecord = {
      id: makeId("pay"),
      reference: generatePaymentReference(),
      customerId: customer?.id ?? "",
      customerName: customer?.fullName ?? "Walk-in / Direct",
      trackingCode: trackingCode || "Unlinked",
      amount: num,
      currency,
      status,
      method,
      createdAt: new Date().toISOString(),
      verifiedAt: status === "paid" ? new Date().toISOString() : undefined,
      note: note.trim(),
    };

    onUpdateStore(
      (prev) => ({ ...prev, payments: [next, ...prev.payments] }),
      `Payment ${next.reference} recorded (${next.status}).`,
    );
    onLog("payment", "Recorded payment", `${next.reference} · ${currency} ${num} · ${status}`);
    setAmount("");
    setNote("");
  }

  function updateStatus(p: PaymentRecord, nextStatus: PaymentStatus) {
    onUpdateStore(
      (prev) => ({
        ...prev,
        payments: prev.payments.map((item) =>
          item.id === p.id
            ? {
                ...item,
                status: nextStatus,
                verifiedAt: nextStatus === "paid" ? new Date().toISOString() : item.verifiedAt,
              }
            : item,
        ),
      }),
      `Payment ${p.reference} marked ${nextStatus}.`,
    );
    onLog("payment", "Verified payment status", `${p.reference} → ${nextStatus}`);
  }

  const q = (search || globalSearch).trim().toLowerCase();
  const filtered = store.payments.filter(
    (p) =>
      !q ||
      p.reference.toLowerCase().includes(q) ||
      p.customerName.toLowerCase().includes(q) ||
      p.trackingCode.toLowerCase().includes(q),
  );

  return (
    <>
      <div className="adm-kpi-grid" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
        <div className="adm-kpi-card">
          <div>
            <small>Total Verified Revenue</small>
            <strong>
              {currency} {totalRevenue.toLocaleString()}
            </strong>
          </div>
        </div>
        <div className="adm-kpi-card">
          <div>
            <small>Outstanding / Pending Balances</small>
            <strong>
              {currency} {outstanding.toLocaleString()}
            </strong>
          </div>
        </div>
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <h2>Payment Records ({filtered.length})</h2>
            <div className="adm-toolbar">
              <input
                placeholder="Search reference, customer, tracking…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          {filtered.length === 0 ? (
            <p className="adm-empty">No payment records yet.</p>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Customer / Tracking</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.reference}</strong>
                        <div style={{ fontSize: 11.5, color: "#64748b" }}>{p.method}</div>
                      </td>
                      <td>
                        {p.customerName}
                        <div style={{ fontSize: 11.5, color: "#64748b" }}>{p.trackingCode}</div>
                      </td>
                      <td>
                        <strong>
                          {p.currency} {p.amount.toLocaleString()}
                        </strong>
                      </td>
                      <td>
                        <select
                          value={p.status}
                          onChange={(e) => updateStatus(p, e.target.value as PaymentStatus)}
                          style={{
                            padding: "4px 8px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            fontSize: 12,
                          }}
                        >
                          <option value="pending">pending</option>
                          <option value="paid">paid</option>
                          <option value="failed">failed</option>
                          <option value="refunded">refunded</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline adm-btn-sm"
                          onClick={() => setReceipt(p)}
                        >
                          <Receipt size={13} /> Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="adm-card">
          <h2>Record &amp; Verify Payment</h2>
          <form onSubmit={recordPayment} className="adm-form" style={{ marginTop: 14 }}>
            <label className="adm-field">
              <span>Customer Account</span>
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">— Walk-in / Unlinked —</option>
                {store.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.customerCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="adm-field">
              <span>Shipment Tracking #</span>
              <select value={trackingCode} onChange={(e) => setTrackingCode(e.target.value)}>
                <option value="">— Unlinked —</option>
                {shipments.map((s) => (
                  <option key={s.id} value={s.tracking_code}>
                    {s.tracking_code}
                  </option>
                ))}
              </select>
            </label>
            <div className="adm-form-grid">
              <label className="adm-field">
                <span>Amount ({currency})</span>
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="250.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              <label className="adm-field">
                <span>Payment Method</span>
                <select value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option>Bank Transfer</option>
                  <option>Card Payment</option>
                  <option>Cash on Collection</option>
                  <option>Corporate Invoice</option>
                </select>
              </label>
            </div>
            <label className="adm-field">
              <span>Initial Verification Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value as PaymentStatus)}>
                <option value="pending">Pending Verification</option>
                <option value="paid">Verified Paid</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </label>
            <label className="adm-field">
              <span>Verification Note</span>
              <input
                placeholder="Transaction confirmation ID or note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button type="submit" className="adm-btn adm-btn-primary">
              <Plus size={15} /> Record Payment
            </button>
          </form>
        </div>
      </div>

      {receipt && (
        <div className="adm-modal-backdrop" onClick={() => setReceipt(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <h2>OPUS EXPRESS DELIVERY · Payment Receipt</h2>
            <p>
              <strong>Reference:</strong> {receipt.reference}
            </p>
            <p>
              <strong>Customer:</strong> {receipt.customerName}
            </p>
            <p>
              <strong>Shipment:</strong> {receipt.trackingCode}
            </p>
            <p>
              <strong>Amount:</strong> {receipt.currency} {receipt.amount.toLocaleString()}
            </p>
            <p>
              <strong>Method:</strong> {receipt.method}
            </p>
            <p>
              <strong>Status:</strong> {receipt.status.toUpperCase()}
            </p>
            <p>
              <strong>Issued:</strong> {new Date(receipt.createdAt).toLocaleString()}
            </p>
            <div className="adm-btn-row" style={{ marginTop: 18, justifyContent: "flex-end" }}>
              <button
                type="button"
                className="adm-btn adm-btn-outline"
                onClick={() => window.print()}
              >
                Print Receipt
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-dark"
                onClick={() => setReceipt(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
