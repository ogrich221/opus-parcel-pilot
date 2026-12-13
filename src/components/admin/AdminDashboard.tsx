import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Package,
  MapPin,
  Users,
  CreditCard,
  Briefcase,
  FileEdit,
  Images,
  MessageSquare,
  Bell,
  BarChart3,
  History,
  Settings as SettingsIcon,
  LogOut,
  Search,
  Menu,
  X,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import {
  isAccountRegistrationInquiry,
  loadAdminStore,
  mergeRegisteredCustomers,
  saveAdminStore,
  makeId,
  type AdminStoreState,
  type ActivityLogEntry,
} from "@/lib/admin-store";
import { AdminOverview } from "./AdminOverview";
import {
  ShipmentsView,
  TrackingView,
  CustomersView,
  PaymentsView,
} from "./AdminOperations";
import {
  WebsiteContentView,
  HeroSliderView,
  ServicesView,
  StatisticsView,
} from "./AdminSiteControls";
import {
  SupportView,
  NotificationsView,
  ActivityLogsView,
  SettingsView,
} from "./AdminEngagement";

type Settings = Database["public"]["Tables"]["company_settings"]["Row"];
type Shipment = Database["public"]["Tables"]["shipments"]["Row"];
type Inquiry = Database["public"]["Tables"]["inquiries"]["Row"];

interface AdminDashboardProps {
  adminEmail: string;
  settings: Settings;
  shipments: Shipment[];
  inquiries: Inquiry[];
  onReloadDb: () => Promise<void>;
  onSignOut: (reason?: string) => Promise<void>;
}

const NAV_ITEMS = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "shipments", label: "Shipments", icon: Package },
  { id: "tracking", label: "Tracking Management", icon: MapPin },
  { id: "customers", label: "Customers", icon: Users },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "services", label: "Services", icon: Briefcase },
  { id: "content", label: "Website Content", icon: FileEdit },
  { id: "hero", label: "Hero Slider", icon: Images },
  { id: "support", label: "Customer Support", icon: MessageSquare },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "statistics", label: "Statistics", icon: BarChart3 },
  { id: "logs", label: "Activity Logs", icon: History },
  { id: "settings", label: "Settings", icon: SettingsIcon },
] as const;

export function AdminDashboard({
  adminEmail,
  settings,
  shipments,
  inquiries,
  onReloadDb,
  onSignOut,
}: AdminDashboardProps) {
  const [tabHistory, setTabHistory] = useState<string[]>(["overview"]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);
  const tab = tabHistory[historyIdx] ?? "overview";

  function navigateTab(nextTab: string) {
    if (nextTab === tab) return;
    const sliced = tabHistory.slice(0, historyIdx + 1);
    setTabHistory([...sliced, nextTab]);
    setHistoryIdx(sliced.length);
  }

  function goBackTab() {
    if (historyIdx > 0) setHistoryIdx(historyIdx - 1);
  }

  function goForwardTab() {
    if (historyIdx < tabHistory.length - 1) setHistoryIdx(historyIdx + 1);
  }

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [toast, setToast] = useState("");
  const [store, setStore] = useState<AdminStoreState>(() => loadAdminStore());

  function updateStore(updater: (prev: AdminStoreState) => AdminStoreState, toastMsg?: string) {
    setStore((prev) => {
      const next = updater(prev);
      saveAdminStore(next);
      return next;
    });
    if (toastMsg) setToast(toastMsg);
  }

  function logActivity(
    category: ActivityLogEntry["category"],
    action: string,
    details: string,
  ) {
    const entry: ActivityLogEntry = {
      id: makeId("log"),
      timestamp: new Date().toISOString(),
      actor: adminEmail,
      category,
      action,
      details,
    };
    updateStore((prev) => ({
      ...prev,
      activityLogs: [entry, ...prev.activityLogs].slice(0, 250),
    }));
  }

  // Record login once on mount
  useEffect(() => {
    logActivity("auth", "Administrator login", `Signed in as ${adminEmail}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminEmail]);

  // Automatic inactivity session timeout
  useEffect(() => {
    const timeoutMs = Math.max(5, store.publishedContent.sessionTimeoutMinutes || 30) * 60 * 1000;
    let timer = window.setTimeout(() => {
      logActivity("auth", "Session timeout", "Automatic logout due to inactivity");
      void onSignOut("Your session expired due to inactivity. Please sign in again.");
    }, timeoutMs);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        logActivity("auth", "Session timeout", "Automatic logout due to inactivity");
        void onSignOut("Your session expired due to inactivity. Please sign in again.");
      }, timeoutMs);
    };

    const events = ["mousedown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.publishedContent.sessionTimeoutMinutes]);

  // Merge Supabase account registrations + localStorage updates across tabs
  useEffect(() => {
    const syncCustomers = () => {
      const latestLocal = loadAdminStore();
      const merged = mergeRegisteredCustomers(latestLocal.customers, inquiries);
      setStore((prev) => {
        const next: AdminStoreState = {
          ...prev,
          customers: mergeRegisteredCustomers(merged, inquiries),
        };
        saveAdminStore(next);
        return next;
      });
    };

    syncCustomers();
    const onFocusOrStorage = () => {
      syncCustomers();
      void onReloadDb();
    };
    const interval = window.setInterval(() => {
      syncCustomers();
      void onReloadDb();
    }, 10000);

    window.addEventListener("storage", syncCustomers);
    window.addEventListener("focus", onFocusOrStorage);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("storage", syncCustomers);
      window.removeEventListener("focus", onFocusOrStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inquiries]);

  const currentTitle = NAV_ITEMS.find((n) => n.id === tab)?.label ?? "Dashboard";
  const supportInquiries = inquiries.filter((i) => !isAccountRegistrationInquiry(i));
  const unresolvedInquiries = supportInquiries.filter(
    (i) => !store.resolvedInquiries.includes(i.id),
  ).length;

  return (
    <div className="adm-shell">
      <aside className={`adm-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="adm-sidebar-head">
          <Link to="/" className="adm-sidebar-brand">
            <svg className="adm-brand-svg" viewBox="0 0 65 50" fill="currentColor" aria-hidden="true">
              <path d="M5 23 41 5 59 10 31 23 49 25 27 38 8 35 30 24Z" />
              <path d="m0 29 15 1 13 7-13 7Z" />
              <path d="m38 36 22-12 5 4-23 13Z" />
            </svg>
            <div>
              <strong>
                OPUS<span>.</span>
              </strong>
              <small>SUPER ADMIN</small>
            </div>
          </Link>
          <button
            type="button"
            className="adm-menu-btn"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="adm-nav" aria-label="Super Admin Navigation">
          {NAV_ITEMS.map((item) => {
            const pendingCustomers =
              item.id === "customers"
                ? store.customers.filter((c) => c.status === "pending").length
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                className={`adm-nav-item ${tab === item.id ? "active" : ""}`}
                onClick={() => {
                  navigateTab(item.id);
                  setSidebarOpen(false);
                }}
              >
                <item.icon size={17} />
                <span>{item.label}</span>
                {pendingCustomers > 0 && (
                  <span
                    className="adm-badge amber"
                    style={{ marginLeft: "auto", fontSize: 11, padding: "1px 7px" }}
                  >
                    {pendingCustomers}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="adm-nav-logout">
          <button
            type="button"
            className="adm-nav-item"
            onClick={() => {
              logActivity("auth", "Administrator logout", `Signed out ${adminEmail}`);
              void onSignOut();
            }}
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-btn"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            {tabHistory.length > 1 && (
              <div className="adm-btn-row" aria-label="Dashboard history navigation">
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Back"
                  title="Back"
                  disabled={historyIdx <= 0}
                  onClick={goBackTab}
                >
                  <ArrowLeft size={15} />
                </button>
                <button
                  type="button"
                  className="adm-icon-btn"
                  aria-label="Forward"
                  title="Forward"
                  disabled={historyIdx >= tabHistory.length - 1}
                  onClick={goForwardTab}
                >
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
            <h1>{currentTitle}</h1>
          </div>

          <div className="adm-topbar-right">
            <div className="adm-search-box">
              <Search size={15} />
              <input
                placeholder="Search shipments, customers, refs…"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="adm-icon-btn"
              aria-label="Notifications"
              onClick={() => navigateTab("support")}
            >
              <Bell size={17} />
              {unresolvedInquiries > 0 && (
                <span className="adm-dot-badge">{unresolvedInquiries}</span>
              )}
            </button>

            <div className="adm-profile-wrap">
              <button
                type="button"
                className="adm-profile-btn"
                onClick={() => setProfileOpen((p) => !p)}
              >
                <span className="adm-avatar">{adminEmail.slice(0, 1).toUpperCase()}</span>
                <div className="adm-profile-meta">
                  <strong>Super Admin</strong>
                  <small>{adminEmail}</small>
                </div>
              </button>

              {profileOpen && (
                <div className="adm-dropdown">
                  <button
                    type="button"
                    onClick={() => {
                      navigateTab("settings");
                      setProfileOpen(false);
                    }}
                  >
                    <SettingsIcon size={14} /> Account Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigateTab("logs");
                      setProfileOpen(false);
                    }}
                  >
                    <History size={14} /> Activity Logs
                  </button>
                  <Link to="/" onClick={() => setProfileOpen(false)}>
                    <ExternalLink size={14} /> View Public Website
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logActivity("auth", "Administrator logout", `Signed out ${adminEmail}`);
                      void onSignOut();
                    }}
                  >
                    <LogOut size={14} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="adm-content">
          {toast && (
            <div className="adm-toast" role="status">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast("")} aria-label="Dismiss">
                <X size={15} />
              </button>
            </div>
          )}

          {tab === "overview" && (
            <AdminOverview shipments={shipments} store={store} onNavigate={navigateTab} />
          )}
          {tab === "shipments" && (
            <ShipmentsView
              shipments={shipments}
              store={store}
              globalSearch={globalSearch}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "tracking" && (
            <TrackingView
              shipments={shipments}
              store={store}
              globalSearch={globalSearch}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "customers" && (
            <CustomersView
              inquiries={inquiries}
              settings={settings}
              shipments={shipments}
              store={store}
              globalSearch={globalSearch}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "payments" && (
            <PaymentsView
              shipments={shipments}
              store={store}
              globalSearch={globalSearch}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "content" && (
            <WebsiteContentView
              store={store}
              settings={settings}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "hero" && (
            <HeroSliderView
              store={store}
              settings={settings}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "services" && (
            <ServicesView
              store={store}
              settings={settings}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "statistics" && (
            <StatisticsView
              store={store}
              settings={settings}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "support" && (
            <SupportView
              inquiries={supportInquiries}
              settings={settings}
              store={store}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "notifications" && (
            <NotificationsView
              inquiries={inquiries}
              settings={settings}
              store={store}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "logs" && (
            <ActivityLogsView
              inquiries={inquiries}
              settings={settings}
              store={store}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
          {tab === "settings" && (
            <SettingsView
              inquiries={inquiries}
              settings={settings}
              store={store}
              onUpdateStore={updateStore}
              onReloadDb={onReloadDb}
              onLog={logActivity}
              onToast={setToast}
            />
          )}
        </main>
      </div>
    </div>
  );
}
