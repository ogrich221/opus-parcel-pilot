import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Search,
  User,
} from "lucide-react";
import {
  loadAdminStore,
  setSignedInCustomer,
  updateCustomerProfile,
  type CustomerRecord,
} from "@/lib/admin-store";

type ProfileTab = "overview" | "shipments" | "payments" | "details";

interface UserProfileDashboardProps {
  customer: CustomerRecord;
  onCustomerUpdate: (updated: CustomerRecord) => void;
  onSignOut: () => void;
}

export function UserProfileDashboard({
  customer,
  onCustomerUpdate,
  onSignOut,
}: UserProfileDashboardProps) {
  const [tab, setTab] = useState<ProfileTab>("overview");
  const [saveMessage, setSaveMessage] = useState("");

  // Editable personal & contact details
  const [fullName, setFullName] = useState(customer.fullName);
  const [phone, setPhone] = useState(customer.phone);
  const [company, setCompany] = useState(customer.company ?? "");
  const [country, setCountry] = useState(customer.country ?? "");
  const [city, setCity] = useState(customer.city ?? "");
  const [address, setAddress] = useState(customer.address ?? "");

  const store = loadAdminStore();

  const userShipments = Object.entries(store.shipmentMeta)
    .filter(
      ([, meta]) =>
        meta.customerId === customer.id ||
        meta.customerName?.toLowerCase() === customer.fullName.toLowerCase(),
    )
    .map(([trackingCode, meta]) => {
      const events = store.trackingEvents.filter((ev) => ev.trackingCode === trackingCode);
      const latestEvent = events[0];
      return {
        trackingCode,
        meta,
        latestStatus: latestEvent?.status ?? "Shipment Registered",
        latestLocation: latestEvent?.location ?? "Processing Center",
        latestDate: latestEvent ? `${latestEvent.date} ${latestEvent.time}` : "Pending update",
      };
    });

  const userPayments = store.payments.filter((p) => p.customerId === customer.id);
  const deliveredCount = userShipments.filter(
    (s) => s.latestStatus.toLowerCase() === "delivered",
  ).length;
  const activeCount = userShipments.length - deliveredCount;

  function handleSaveDetails(e: FormEvent) {
    e.preventDefault();
    const updated = updateCustomerProfile(customer.id, {
      fullName,
      phone,
      company,
      country,
      city,
      address,
    });
    if (updated) {
      onCustomerUpdate(updated);
      setSaveMessage("Your personal and contact details have been updated.");
      setTimeout(() => setSaveMessage(""), 4000);
    }
  }

  function handleLogout() {
    setSignedInCustomer(null);
    onSignOut();
  }

  return (
    <section className="prof-shell" aria-label="User Profile Dashboard">
      <div className="container">
        <div className="prof-header-card">
          <div className="prof-user-summary">
            <div className="prof-avatar" aria-hidden="true">
              {customer.fullName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="prof-name-row">
                <h1>Welcome, {customer.fullName}</h1>
                <span className="acct-badge-approved">
                  <CheckCircle2 size={13} /> Approved Account
                </span>
              </div>
              <p className="prof-meta-line">
                Customer ID: <code>{customer.customerCode}</code> · {customer.email}
                {customer.country ? ` · ${customer.city ? `${customer.city}, ` : ""}${customer.country}` : ""}
              </p>
            </div>
          </div>

          <div className="prof-header-actions">
            <Link to="/track" className="prof-btn-outline">
              <Search size={15} /> Track a Parcel
            </Link>
            <button type="button" className="prof-btn-danger" onClick={handleLogout}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>

        <nav className="prof-tabs" aria-label="Profile dashboard sections">
          <button
            type="button"
            className={tab === "overview" ? "active" : ""}
            onClick={() => setTab("overview")}
          >
            <LayoutDashboard size={16} /> Overview
          </button>
          <button
            type="button"
            className={tab === "shipments" ? "active" : ""}
            onClick={() => setTab("shipments")}
          >
            <Package size={16} /> My Shipments ({userShipments.length})
          </button>
          <button
            type="button"
            className={tab === "payments" ? "active" : ""}
            onClick={() => setTab("payments")}
          >
            <CreditCard size={16} /> Payments ({userPayments.length})
          </button>
          <button
            type="button"
            className={tab === "details" ? "active" : ""}
            onClick={() => setTab("details")}
          >
            <User size={16} /> Personal &amp; Contact Details
          </button>
        </nav>

        {tab === "overview" && (
          <div className="prof-content">
            <div className="prof-kpi-grid">
              <div className="prof-kpi-card">
                <span>Total Shipments</span>
                <strong>{userShipments.length}</strong>
                <small>Linked to your account</small>
              </div>
              <div className="prof-kpi-card">
                <span>In Transit / Active</span>
                <strong>{activeCount}</strong>
                <small>Currently moving</small>
              </div>
              <div className="prof-kpi-card">
                <span>Delivered</span>
                <strong>{deliveredCount}</strong>
                <small>Completed deliveries</small>
              </div>
              <div className="prof-kpi-card">
                <span>Payment Records</span>
                <strong>{userPayments.length}</strong>
                <small>Invoices &amp; receipts</small>
              </div>
            </div>

            <div className="prof-overview-grid">
              <div className="prof-card">
                <div className="prof-card-head">
                  <h2>Recent Shipments</h2>
                  <button
                    type="button"
                    className="prof-link-btn"
                    onClick={() => setTab("shipments")}
                  >
                    View all
                  </button>
                </div>
                {userShipments.length === 0 ? (
                  <p className="prof-empty">
                    No shipments are linked to your profile yet. Use{" "}
                    <Link to="/track">Track Parcel</Link> to look up any tracking code.
                  </p>
                ) : (
                  <ul className="prof-list">
                    {userShipments.slice(0, 4).map((s) => (
                      <li key={s.trackingCode}>
                        <div>
                          <strong>{s.trackingCode}</strong>
                          <small>
                            {s.latestStatus} · {s.latestLocation}
                          </small>
                        </div>
                        <Link to="/track" className="prof-mini-link">
                          Track
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="prof-card">
                <div className="prof-card-head">
                  <h2>Account &amp; Delivery Address</h2>
                  <button
                    type="button"
                    className="prof-link-btn"
                    onClick={() => setTab("details")}
                  >
                    Edit details
                  </button>
                </div>
                <dl className="acct-profile-grid">
                  <div>
                    <dt>Full Name</dt>
                    <dd>{customer.fullName}</dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>{customer.phone}</dd>
                  </div>
                  <div>
                    <dt>Country &amp; City</dt>
                    <dd>
                      {[customer.city, customer.country].filter(Boolean).join(", ") || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Street Address</dt>
                    <dd>{customer.address || "—"}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {tab === "shipments" && (
          <div className="prof-card">
            <div className="prof-card-head">
              <h2>My Shipments ({userShipments.length})</h2>
              <Link to="/track" className="prof-btn-outline">
                <Search size={14} /> Track Any Code
              </Link>
            </div>
            {userShipments.length === 0 ? (
              <p className="prof-empty">
                No shipments are currently assigned to your account. When our team links a parcel to{" "}
                <strong>{customer.customerCode}</strong>, it will appear here automatically.
              </p>
            ) : (
              <div className="prof-table-wrap">
                <table className="prof-table">
                  <thead>
                    <tr>
                      <th>Tracking Code</th>
                      <th>Status</th>
                      <th>Location</th>
                      <th>Updated</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userShipments.map((s) => (
                      <tr key={s.trackingCode}>
                        <td>
                          <strong>{s.trackingCode}</strong>
                        </td>
                        <td>{s.latestStatus}</td>
                        <td>
                          <span className="prof-loc">
                            <MapPin size={13} /> {s.latestLocation}
                          </span>
                        </td>
                        <td>{s.latestDate}</td>
                        <td>
                          <Link to="/track" className="prof-mini-link">
                            View Tracking
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === "payments" && (
          <div className="prof-card">
            <div className="prof-card-head">
              <h2>Payments &amp; Receipts ({userPayments.length})</h2>
            </div>
            {userPayments.length === 0 ? (
              <p className="prof-empty">No payment records found for your account yet.</p>
            ) : (
              <div className="prof-table-wrap">
                <table className="prof-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Tracking Code</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userPayments.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <strong>{p.reference}</strong>
                        </td>
                        <td>{p.trackingCode || "—"}</td>
                        <td>
                          {p.currency} {p.amount.toFixed(2)}
                        </td>
                        <td>{p.method}</td>
                        <td>
                          <span className={`prof-pay-badge ${p.status}`}>{p.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === "details" && (
          <div className="prof-card">
            <div className="prof-card-head">
              <h2>Personal &amp; Contact Details</h2>
            </div>
            {saveMessage && (
              <div className="prof-success" role="status">
                {saveMessage}
              </div>
            )}
            <form className="acct-form" onSubmit={handleSaveDetails}>
              <div className="acct-grid-2">
                <label className="acct-field">
                  <span>Full Name</span>
                  <input
                    name="fullName"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </label>
                <label className="acct-field">
                  <span>Email Address (Read-only)</span>
                  <input value={customer.email} disabled />
                </label>
                <label className="acct-field">
                  <span>Phone Number</span>
                  <input
                    name="phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </label>
                <label className="acct-field">
                  <span>Company (Optional)</span>
                  <input
                    name="company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                  />
                </label>
                <label className="acct-field">
                  <span>Country</span>
                  <input
                    name="country"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </label>
                <label className="acct-field">
                  <span>City</span>
                  <input
                    name="city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </label>
              </div>
              <label className="acct-field">
                <span>Street Address</span>
                <input
                  name="address"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </label>
              <div>
                <button type="submit" className="acct-btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
