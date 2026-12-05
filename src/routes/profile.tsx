import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Eye, EyeOff, LogIn, ShieldAlert } from "lucide-react";
import { PageTitle } from "@/components/opus-sections";
import { UserProfileDashboard } from "@/components/UserProfileDashboard";
import {
  authenticateCustomer,
  getSignedInCustomer,
  hashCustomerPassword,
  loadAdminStore,
  saveAdminStore,
  setSignedInCustomer,
  type CustomerRecord,
} from "@/lib/admin-store";
import { authenticateCustomerAccount } from "@/lib/opus.functions";
import { pageHead } from "@/lib/opus";

export const Route = createFileRoute("/profile")({
  staticData: { sitemap: false },
  head: () => {
    const head = pageHead(
      "My Profile",
      "Access your OPUS EXPRESS DELIVERY customer profile, shipments, and receipts.",
    );
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: ProfilePage,
});

function ProfilePage() {
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setCustomer(getSignedInCustomer());
    setHydrated(true);
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    let resolvedCustomer: CustomerRecord | null = null;
    try {
      const remote = await authenticateCustomerAccount({
        data: {
          email: email.trim().toLowerCase(),
          passwordHash: hashCustomerPassword(password),
        },
      });
      if (remote) {
        resolvedCustomer = remote;
        const store = loadAdminStore();
        const exists = store.customers.some(
          (c) => c.email.trim().toLowerCase() === remote.email.trim().toLowerCase(),
        );
        saveAdminStore({
          ...store,
          customers: exists
            ? store.customers.map((c) =>
                c.email.trim().toLowerCase() === remote.email.trim().toLowerCase() ? remote : c,
              )
            : [remote, ...store.customers],
        });
      }
    } catch {
      // Fall back to local store
    }

    if (!resolvedCustomer) {
      const res = authenticateCustomer(email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      resolvedCustomer = res.customer;
    }

    setSignedInCustomer(resolvedCustomer.id);
    setCustomer(resolvedCustomer);
    setPassword("");
  }

  function handleSignOut() {
    setSignedInCustomer(null);
    setCustomer(null);
    setError("");
  }

  if (!hydrated) {
    return (
      <main className="page-main">
        <PageTitle title="Customer Profile" text="Loading your account…" />
      </main>
    );
  }

  if (customer && customer.status === "active") {
    return (
      <main className="page-main">
        <PageTitle
          title="My Profile"
          text="Manage your shipments, payment receipts, and delivery contact details."
        />
        <UserProfileDashboard
          customer={customer}
          onCustomerUpdate={setCustomer}
          onSignOut={handleSignOut}
        />
      </main>
    );
  }

  if (customer && customer.status === "pending") {
    return (
      <main className="page-main">
        <PageTitle
          title="Waiting for Confirmation"
          text="Your account is pending administrator approval."
        />
        <div className="container">
          <div className="prof-gate-card">
            <Clock size={36} className="acct-status-icon pending" aria-hidden="true" />
            <h2>Waiting for Confirmation</h2>
            <p>
              Thank you, <strong>{customer.fullName}</strong> (<code>{customer.customerCode}</code>
              ). Your account is currently <strong>waiting for administrator approval</strong>.
            </p>
            <p className="acct-status-sub">
              All new user accounts require administrator approval before accessing your user
              profile.
            </p>
            <div className="acct-status-actions">
              <button type="button" className="acct-btn-secondary" onClick={handleSignOut}>
                Sign Out
              </button>
              <Link to="/" className="acct-btn-primary">
                Return to Homepage
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (customer && customer.status === "suspended") {
    return (
      <main className="page-main">
        <PageTitle title="Account Suspended" text="Please contact OPUS support." />
        <div className="container">
          <div className="prof-gate-card">
            <ShieldAlert size={36} className="acct-status-icon suspended" aria-hidden="true" />
            <h2>Account Suspended</h2>
            <p>
              Your account (<strong>{customer.email}</strong>) is currently suspended.
            </p>
            <div className="acct-status-actions">
              <button type="button" className="acct-btn-secondary" onClick={handleSignOut}>
                Sign Out
              </button>
              <Link to="/contact" className="acct-btn-primary">
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page-main">
      <PageTitle
        title="Customer Sign In"
        text="Sign in to access your approved OPUS EXPRESS DELIVERY profile."
      />
      <div className="container">
        <div className="prof-gate-card prof-login-card">
          <div className="acct-brand">
            <svg
              className="acct-brand-svg"
              viewBox="0 0 65 50"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M5 23 41 5 59 10 31 23 49 25 27 38 8 35 30 24Z" />
              <path d="m0 29 15 1 13 7-13 7Z" />
              <path d="m38 36 22-12 5 4-23 13Z" />
            </svg>
            <div>
              <strong>
                OPUS<span>.</span>
              </strong>
              <small>EXPRESS DELIVERY · CUSTOMER PORTAL</small>
            </div>
          </div>

          {error && (
            <div className="acct-error" role="alert">
              {error}
            </div>
          )}

          <form className="acct-form" onSubmit={handleLogin}>
            <label className="acct-field">
              <span>Email Address</span>
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="acct-field">
              <span>Password</span>
              <div className="pw-input-wrap">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="pw-eye-btn"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <button type="submit" className="acct-btn-primary acct-btn-full">
              <LogIn size={15} /> Sign In to Profile
            </button>
          </form>

          <p className="prof-login-foot">
            New to OPUS? <Link to="/">Create an account on the homepage</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
