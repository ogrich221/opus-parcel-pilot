import { useState, type FormEvent } from "react";
import { Send, CheckCircle2, Plus, Trash2, Save, Lock } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import {
  makeId,
  publishSiteContent,
  type AdminStoreState,
  type NotificationRecord,
} from "@/lib/admin-store";

type Inquiry = Database["public"]["Tables"]["inquiries"]["Row"];
type Settings = Database["public"]["Tables"]["company_settings"]["Row"];

interface EngagementProps {
  inquiries: Inquiry[];
  settings: Settings;
  store: AdminStoreState;
  onUpdateStore: (updater: (prev: AdminStoreState) => AdminStoreState, toast?: string) => void;
  onReloadDb: () => Promise<void>;
  onLog: (
    category: "support" | "settings" | "content" | "auth",
    action: string,
    details: string,
  ) => void;
  onToast: (msg: string) => void;
}

/* ==================== 10. CUSTOMER SUPPORT MANAGEMENT ==================== */
export function SupportView({
  inquiries,
  store,
  onUpdateStore,
  onReloadDb,
  onLog,
  onToast,
}: EngagementProps) {
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [welcome, setWelcome] = useState(store.draftContent.supportWelcome);
  const [liveChat, setLiveChat] = useState(store.draftContent.liveChatEnabled);

  async function sendReply(inq: Inquiry) {
    const reply = (replyDrafts[inq.id] ?? inq.reply ?? "").trim();
    if (!reply) return;
    const { error } = await supabase.from("inquiries").update({ reply }).eq("id", inq.id);
    if (error) {
      onToast(error.message);
      return;
    }
    onLog("support", "Replied to customer inquiry", `${inq.name} (${inq.email})`);
    onToast(`Reply saved for ${inq.name}.`);
    await onReloadDb();
  }

  function toggleResolve(id: string) {
    const isResolved = store.resolvedInquiries.includes(id);
    onUpdateStore(
      (prev) => ({
        ...prev,
        resolvedInquiries: isResolved
          ? prev.resolvedInquiries.filter((x) => x !== id)
          : [...prev.resolvedInquiries, id],
      }),
      isResolved ? "Conversation reopened." : "Conversation marked resolved.",
    );
    onLog("support", isResolved ? "Reopened inquiry" : "Resolved inquiry", id);
  }

  function addFaq(e: FormEvent) {
    e.preventDefault();
    if (!faqQ.trim() || !faqA.trim()) return;
    const next = {
      ...store.draftContent,
      faqs: [...store.draftContent.faqs, { id: makeId("faq"), question: faqQ.trim(), answer: faqA.trim() }],
    };
    const published = publishSiteContent(next);
    onUpdateStore(
      (prev) => ({ ...prev, draftContent: published, publishedContent: published }),
      "FAQ added and published.",
    );
    setFaqQ("");
    setFaqA("");
  }

  function saveSupportConfig() {
    const published = publishSiteContent({
      ...store.draftContent,
      supportWelcome: welcome,
      liveChatEnabled: liveChat,
    });
    onUpdateStore(
      (prev) => ({ ...prev, draftContent: published, publishedContent: published }),
      "Support settings saved.",
    );
    onLog("support", "Updated support automation settings", `Live chat enabled: ${liveChat}`);
  }

  return (
    <div className="adm-grid-2">
      <div className="adm-card">
        <h2>Customer Inquiries ({inquiries.length})</h2>
        {inquiries.length === 0 ? (
          <p className="adm-empty">No customer inquiries yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
            {inquiries.map((inq) => {
              const resolved = store.resolvedInquiries.includes(inq.id);
              return (
                <div
                  key={inq.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 14,
                    background: resolved ? "#f8fafc" : "#ffffff",
                  }}
                >
                  <div className="adm-card-head" style={{ marginBottom: 6 }}>
                    <div>
                      <strong>{inq.name}</strong> · <small>{inq.email}</small>
                    </div>
                    <div className="adm-btn-row">
                      <span className={`adm-badge ${resolved ? "green" : "amber"}`}>
                        {resolved ? "Resolved" : inq.kind}
                      </span>
                      <button
                        type="button"
                        className="adm-btn adm-btn-outline adm-btn-sm"
                        onClick={() => toggleResolve(inq.id)}
                      >
                        <CheckCircle2 size={13} /> {resolved ? "Reopen" : "Mark Resolved"}
                      </button>
                    </div>
                  </div>
                  <p style={{ fontSize: 13.5, margin: "6px 0 10px" }}>{inq.message}</p>
                  <div className="adm-btn-row">
                    <input
                      style={{
                        flex: 1,
                        padding: "7px 10px",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        fontSize: 13,
                      }}
                      placeholder="Write response to customer…"
                      value={replyDrafts[inq.id] ?? inq.reply ?? ""}
                      onChange={(e) =>
                        setReplyDrafts({ ...replyDrafts, [inq.id]: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-primary adm-btn-sm"
                      onClick={() => void sendReply(inq)}
                    >
                      <Send size={13} /> Save Reply
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
        <div className="adm-card">
          <h2>Support Automation &amp; Widget</h2>
          <div className="adm-form" style={{ marginTop: 12 }}>
            <label className="adm-field">
              <span>Automated Welcome Message</span>
              <textarea
                rows={2}
                value={welcome}
                onChange={(e) => setWelcome(e.target.value)}
              />
            </label>
            <label className="adm-check">
              <input
                type="checkbox"
                checked={liveChat}
                onChange={(e) => setLiveChat(e.target.checked)}
              />
              Enable Live Chat Widget on Public Site
            </label>
            <button type="button" className="adm-btn adm-btn-dark" onClick={saveSupportConfig}>
              <Save size={14} /> Save Support Settings
            </button>
          </div>
        </div>

        <div className="adm-card">
          <h2>Frequently Asked Questions ({store.draftContent.faqs.length})</h2>
          <form onSubmit={addFaq} className="adm-form" style={{ marginTop: 12 }}>
            <input
              placeholder="FAQ question"
              value={faqQ}
              onChange={(e) => setFaqQ(e.target.value)}
              style={{ padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 6 }}
            />
            <input
              placeholder="FAQ answer"
              value={faqA}
              onChange={(e) => setFaqA(e.target.value)}
              style={{ padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 6 }}
            />
            <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm">
              <Plus size={13} /> Add FAQ
            </button>
          </form>
          <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
            {store.draftContent.faqs.map((f) => (
              <div
                key={f.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 6,
                  padding: 10,
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div>
                  <strong style={{ fontSize: 13 }}>{f.question}</strong>
                  <div style={{ fontSize: 12, color: "#64748b" }}>{f.answer}</div>
                </div>
                <button
                  type="button"
                  className="adm-btn adm-btn-danger adm-btn-sm"
                  onClick={() => {
                    const published = publishSiteContent({
                      ...store.draftContent,
                      faqs: store.draftContent.faqs.filter((x) => x.id !== f.id),
                    });
                    onUpdateStore((prev) => ({
                      ...prev,
                      draftContent: published,
                      publishedContent: published,
                    }));
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 11. NOTIFICATION MANAGEMENT ==================== */
const NOTIFICATION_TYPES = [
  "Shipment registered",
  "Shipment dispatched",
  "Shipment in transit",
  "Customs update",
  "Out for delivery",
  "Successful delivery",
  "Payment confirmation",
  "General company announcement",
] as const;

export function NotificationsView({ store, onUpdateStore, onLog }: EngagementProps) {
  const [type, setType] = useState<string>(NOTIFICATION_TYPES[0]);
  const [channel, setChannel] = useState<NotificationRecord["channel"]>("email");
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  function sendNotification(e: FormEvent) {
    e.preventDefault();
    const next: NotificationRecord = {
      id: makeId("ntf"),
      type,
      recipient: recipient.trim() || "All Customers",
      channel,
      subject: subject.trim() || type,
      message: message.trim(),
      sentAt: new Date().toISOString(),
    };
    onUpdateStore(
      (prev) => ({ ...prev, notifications: [next, ...prev.notifications] }),
      `Notification "${next.subject}" dispatched via ${channel.toUpperCase()}.`,
    );
    onLog("settings", "Sent customer notification", `${next.type} → ${next.recipient} (${channel})`);
    setRecipient("");
    setSubject("");
    setMessage("");
  }

  return (
    <div className="adm-grid-2">
      <div className="adm-card">
        <h2>Notification Dispatch History ({store.notifications.length})</h2>
        {store.notifications.length === 0 ? (
          <p className="adm-empty">No notifications sent yet.</p>
        ) : (
          <div className="adm-table-wrap" style={{ marginTop: 12 }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Type &amp; Subject</th>
                  <th>Recipient</th>
                  <th>Channel</th>
                  <th>Sent</th>
                </tr>
              </thead>
              <tbody>
                {store.notifications.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <strong>{n.subject}</strong>
                      <div style={{ fontSize: 12, color: "#64748b" }}>{n.message}</div>
                    </td>
                    <td>{n.recipient}</td>
                    <td>
                      <span className="adm-badge blue">{n.channel}</span>
                    </td>
                    <td style={{ fontSize: 12 }}>{new Date(n.sentAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="adm-card">
        <h2>Send Customer Notification</h2>
        <form onSubmit={sendNotification} className="adm-form" style={{ marginTop: 14 }}>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Notification Template</span>
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {NOTIFICATION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="adm-field">
              <span>Delivery Channel</span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as NotificationRecord["channel"])}
              >
                <option value="email">Email</option>
                <option value="dashboard">In-Dashboard</option>
                <option value="sms">SMS</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </label>
          </div>
          <label className="adm-field">
            <span>Recipient (Email / Phone / Customer Group)</span>
            <input
              required
              placeholder="customer@example.com or All Active Customers"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Subject</span>
            <input
              required
              placeholder="Update on your OPUS shipment"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Message</span>
            <textarea
              required
              rows={4}
              placeholder="Enter notification details…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          <button type="submit" className="adm-btn adm-btn-primary">
            <Send size={15} /> Send Notification
          </button>
        </form>
      </div>
    </div>
  );
}

/* ==================== 14. ACTIVITY LOGS ==================== */
export function ActivityLogsView({ store }: EngagementProps) {
  const [filter, setFilter] = useState("all");
  const filtered = store.activityLogs.filter((l) => filter === "all" || l.category === filter);

  return (
    <div className="adm-card">
      <div className="adm-card-head">
        <div>
          <h2>Administrative Activity Logs ({filtered.length})</h2>
          <p className="adm-card-sub">
            Audit trail of logins, shipments, tracking, customers, payments, content, and settings.
          </p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ height: 36, padding: "0 10px", borderRadius: 6, border: "1px solid #cbd5e1" }}
        >
          <option value="all">All categories</option>
          <option value="auth">Authentication</option>
          <option value="shipment">Shipments</option>
          <option value="tracking">Tracking</option>
          <option value="customer">Customers</option>
          <option value="payment">Payments</option>
          <option value="content">Website Content</option>
          <option value="support">Support</option>
          <option value="settings">Settings</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="adm-empty">No activity logs recorded yet.</p>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Category</th>
                <th>Action</th>
                <th>Details</th>
                <th>Administrator</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td style={{ fontSize: 12 }}>{new Date(log.timestamp).toLocaleString()}</td>
                  <td>
                    <span className="adm-badge">{log.category}</span>
                  </td>
                  <td>
                    <strong>{log.action}</strong>
                  </td>
                  <td>{log.details}</td>
                  <td style={{ fontSize: 12, color: "#64748b" }}>{log.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ==================== 13. ADMINISTRATOR SETTINGS ==================== */
export function SettingsView({
  settings,
  store,
  onUpdateStore,
  onReloadDb,
  onLog,
  onToast,
}: EngagementProps) {
  const [companyName, setCompanyName] = useState(store.publishedContent.companyName);
  const [logoUrl, setLogoUrl] = useState(store.publishedContent.logoUrl);
  const [email, setEmail] = useState(
    settings.email || "contactsupport@opusexpresssdelivery.click",
  );
  const [phone, setPhone] = useState(settings.phone || "+1 000 OEDS");
  const [address, setAddress] = useState(settings.address);
  const [websiteTitle, setWebsiteTitle] = useState(store.publishedContent.websiteTitle);
  const [websiteDescription, setWebsiteDescription] = useState(
    store.publishedContent.websiteDescription,
  );
  const [currency, setCurrency] = useState(store.publishedContent.currency);
  const [timezone, setTimezone] = useState(store.publishedContent.timezone);
  const [dateFormat, setDateFormat] = useState(store.publishedContent.dateFormat);
  const [timeoutMin, setTimeoutMin] = useState(store.publishedContent.sessionTimeoutMinutes);
  const [notifyShipment, setNotifyShipment] = useState(store.publishedContent.notifyOnNewShipment);
  const [notifyInquiry, setNotifyInquiry] = useState(store.publishedContent.notifyOnInquiry);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveBusinessSettings(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("company_settings")
      .update({
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
      })
      .eq("id", 1);

    if (error) {
      onToast(error.message);
      setBusy(false);
      return;
    }

    const published = publishSiteContent({
      ...store.publishedContent,
      companyName,
      logoUrl,
      websiteTitle,
      websiteDescription,
      currency,
      timezone,
      dateFormat,
      sessionTimeoutMinutes: Number(timeoutMin) || 30,
      notifyOnNewShipment: notifyShipment,
      notifyOnInquiry: notifyInquiry,
    });
    onUpdateStore(
      (prev) => ({ ...prev, draftContent: published, publishedContent: published }),
      "Administrator & business settings saved.",
    );
    onLog("settings", "Updated administrator settings", `${companyName} · ${currency} · ${timezone}`);
    await onReloadDb();
    setBusy(false);
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      onToast("Use a new password of at least 8 characters.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      onToast(error.message);
    } else {
      onLog("auth", "Updated administrator password", "Password changed via settings");
      onToast("Administrator password updated.");
      setNewPassword("");
    }
    setBusy(false);
  }

  return (
    <div className="adm-grid-2">
      <div className="adm-card">
        <h2>Business &amp; Platform Configuration</h2>
        <form onSubmit={saveBusinessSettings} className="adm-form" style={{ marginTop: 14 }}>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Company Name</span>
              <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            </label>
            <label className="adm-field">
              <span>Company Logo URL</span>
              <input
                placeholder="Optional custom logo URL"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
              />
            </label>
          </div>
          <div className="adm-form-grid">
            <label className="adm-field">
              <span>Company Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="adm-field">
              <span>Business Phone Number</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
          </div>
          <label className="adm-field">
            <span>Office Address</span>
            <input value={address} onChange={(e) => setAddress(e.target.value)} />
          </label>
          <label className="adm-field">
            <span>Website Title</span>
            <input value={websiteTitle} onChange={(e) => setWebsiteTitle(e.target.value)} />
          </label>
          <label className="adm-field">
            <span>Website Description</span>
            <textarea
              rows={2}
              value={websiteDescription}
              onChange={(e) => setWebsiteDescription(e.target.value)}
            />
          </label>
          <div className="adm-form-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
            <label className="adm-field">
              <span>Currency</span>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="NGN">NGN</option>
              </select>
            </label>
            <label className="adm-field">
              <span>Time Zone</span>
              <select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/London">Europe/London</option>
                <option value="Asia/Dubai">Asia/Dubai</option>
              </select>
            </label>
            <label className="adm-field">
              <span>Date Format</span>
              <select value={dateFormat} onChange={(e) => setDateFormat(e.target.value)}>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              </select>
            </label>
            <label className="adm-field">
              <span>Session Timeout (min)</span>
              <input
                type="number"
                min={5}
                max={240}
                value={timeoutMin}
                onChange={(e) => setTimeoutMin(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="adm-btn-row">
            <label className="adm-check">
              <input
                type="checkbox"
                checked={notifyShipment}
                onChange={(e) => setNotifyShipment(e.target.checked)}
              />
              Notify on new shipments
            </label>
            <label className="adm-check">
              <input
                type="checkbox"
                checked={notifyInquiry}
                onChange={(e) => setNotifyInquiry(e.target.checked)}
              />
              Notify on customer inquiries
            </label>
          </div>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={busy}>
            <Save size={15} /> Save Settings
          </button>
        </form>
      </div>

      <div className="adm-card" style={{ alignSelf: "start" }}>
        <h2>Account Security &amp; Password</h2>
        <p className="adm-card-sub">
          Update your Super Administrator password. Automatic session timeout is active after{" "}
          <strong>{timeoutMin} minutes</strong> of inactivity.
        </p>
        <form onSubmit={changePassword} className="adm-form" style={{ marginTop: 16 }}>
          <label className="adm-field">
            <span>New Password (min 8 characters)</span>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Enter strong new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <button type="submit" className="adm-btn adm-btn-dark" disabled={busy}>
            <Lock size={15} /> Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
