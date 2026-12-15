import {
  Package,
  Clock,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Users,
  DollarSign,
  CreditCard,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import type { Database } from "@/integrations/supabase/types";
import type { AdminStoreState } from "@/lib/admin-store";
import { CopyTrackingCode } from "./CopyTrackingCode";

type Shipment = Database["public"]["Tables"]["shipments"]["Row"];

interface AdminOverviewProps {
  shipments: Shipment[];
  store: AdminStoreState;
  onNavigate: (tab: string) => void;
}

export function statusBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("delivered")) return "adm-badge green";
  if (
    s.includes("failed") ||
    s.includes("attempted") ||
    s.includes("returned") ||
    s.includes("hold")
  )
    return "adm-badge red";
  if (
    s.includes("transit") ||
    s.includes("out for") ||
    s.includes("customs") ||
    s.includes("picked")
  )
    return "adm-badge blue";
  return "adm-badge amber";
}

export function AdminOverview({ shipments, store, onNavigate }: AdminOverviewProps) {
  const totalShipments = shipments.length;
  const pendingShipments = shipments.filter((s) =>
    ["Shipment Registered", "Processing", "On Hold"].includes(s.status),
  ).length;
  const inTransit = shipments.filter((s) =>
    [
      "Picked Up",
      "In Transit",
      "Arrived at Sorting Facility",
      "Customs Clearance",
      "Out for Delivery",
    ].includes(s.status),
  ).length;
  const delivered = shipments.filter((s) => s.status === "Delivered").length;
  const failedDeliveries = shipments.filter((s) =>
    ["Delivery Attempted", "Returned to Sender"].includes(s.status),
  ).length;

  const registeredCustomers = store.customers.length;
  const pendingApprovals = store.customers.filter((c) => c.status === "pending");
  const currency = store.publishedContent.currency || "USD";
  const totalRevenue = store.payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingPayments = store.payments
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + p.amount, 0);

  const chartData = [
    { name: "Pending", count: pendingShipments },
    { name: "In Transit", count: inTransit },
    { name: "Delivered", count: delivered },
    { name: "Failed/Hold", count: failedDeliveries },
  ];

  const kpis = [
    { label: "Total Shipments", value: totalShipments, icon: Package },
    { label: "Pending Shipments", value: pendingShipments, icon: Clock },
    { label: "In Transit", value: inTransit, icon: Truck },
    { label: "Delivered Shipments", value: delivered, icon: CheckCircle2 },
    { label: "Failed Deliveries", value: failedDeliveries, icon: AlertTriangle },
    { label: "Registered Customers", value: registeredCustomers, icon: Users },
    {
      label: "Total Revenue",
      value: `${currency} ${totalRevenue.toLocaleString()}`,
      icon: DollarSign,
    },
    {
      label: "Pending Payments",
      value: `${currency} ${pendingPayments.toLocaleString()}`,
      icon: CreditCard,
    },
  ];

  return (
    <>
      {pendingApprovals.length > 0 && (
        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 10,
            padding: "14px 18px",
            marginBottom: 16,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <strong style={{ color: "#92400e", fontSize: 14 }}>
              {pendingApprovals.length} New User{pendingApprovals.length === 1 ? "" : "s"} Awaiting
              Administrator Approval
            </strong>
            <div style={{ fontSize: 12, color: "#78350f", marginTop: 2 }}>
              {pendingApprovals.map((c) => `${c.fullName} (${c.email})`).join(", ")}
            </div>
          </div>
          <button
            type="button"
            className="adm-btn adm-btn-primary adm-btn-sm"
            onClick={() => onNavigate("customers")}
          >
            Review &amp; Approve
          </button>
        </div>
      )}
      <div className="adm-kpi-grid">
        {kpis.map((k) => (
          <div className="adm-kpi-card" key={k.label}>
            <div>
              <small>{k.label}</small>
              <strong>{k.value}</strong>
            </div>
            <div className="adm-kpi-icon">
              <k.icon size={18} />
            </div>
          </div>
        ))}
      </div>

      <div className="adm-grid-2">
        <div className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2>Shipment Activity</h2>
              <p className="adm-card-sub">Live breakdown from database shipment records</p>
            </div>
            <button
              type="button"
              className="adm-btn adm-btn-outline adm-btn-sm"
              onClick={() => onNavigate("shipments")}
            >
              Manage Shipments
            </button>
          </div>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#e52b32" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="adm-card">
          <div className="adm-card-head">
            <h2>Important Notifications</h2>
            <button
              type="button"
              className="adm-btn adm-btn-outline adm-btn-sm"
              onClick={() => onNavigate("notifications")}
            >
              View All
            </button>
          </div>
          {store.notifications.length === 0 ? (
            <p className="adm-empty">No notifications dispatched yet.</p>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <tbody>
                  {store.notifications.slice(0, 5).map((n) => (
                    <tr key={n.id}>
                      <td>
                        <strong>{n.subject}</strong>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                          {n.type} · {n.recipient}
                        </div>
                      </td>
                      <td style={{ textAlign: "right", fontSize: 11.5, color: "#64748b" }}>
                        {new Date(n.sentAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="adm-grid-equal">
        <div className="adm-card">
          <div className="adm-card-head">
            <h2>Recent Shipments</h2>
            <button
              type="button"
              className="adm-btn adm-btn-outline adm-btn-sm"
              onClick={() => onNavigate("shipments")}
            >
              All Shipments
            </button>
          </div>
          {shipments.length === 0 ? (
            <p className="adm-empty">No shipments recorded yet.</p>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Tracking #</th>
                    <th>Route</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shipments.slice(0, 5).map((s) => (
                    <tr key={s.id}>
                      <td>
                        <CopyTrackingCode trackingCode={s.tracking_code} />
                      </td>
                      <td>
                        {s.origin} → {s.destination}
                      </td>
                      <td>
                        <span className={statusBadgeClass(s.status)}>{s.status}</span>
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
            <h2>Latest Administrative Activities</h2>
            <button
              type="button"
              className="adm-btn adm-btn-outline adm-btn-sm"
              onClick={() => onNavigate("logs")}
            >
              Full Log
            </button>
          </div>
          {store.activityLogs.length === 0 ? (
            <p className="adm-empty">No administrative activities logged yet.</p>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <tbody>
                  {store.activityLogs.slice(0, 5).map((log) => (
                    <tr key={log.id}>
                      <td>
                        <strong>{log.action}</strong>
                        <div style={{ fontSize: 12, color: "#64748b" }}>{log.details}</div>
                      </td>
                      <td style={{ textAlign: "right", fontSize: 11.5, color: "#64748b" }}>
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-card-head">
          <h2>Recent Customer Registrations</h2>
          <button
            type="button"
            className="adm-btn adm-btn-outline adm-btn-sm"
            onClick={() => onNavigate("customers")}
          >
            Manage Customers
          </button>
        </div>
        {store.customers.length === 0 ? (
          <p className="adm-empty">No registered customers yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Customer ID</th>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {store.customers.slice(0, 5).map((c) => (
                  <tr key={c.id}>
                    <td>{c.customerCode}</td>
                    <td>{c.fullName}</td>
                    <td>{c.email}</td>
                    <td>
                      <span className={`adm-badge ${c.status === "active" ? "green" : "red"}`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
