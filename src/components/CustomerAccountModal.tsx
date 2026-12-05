import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  LogIn,
  ShieldAlert,
  User,
  UserPlus,
  X,
} from "lucide-react";
import {
  ACCOUNT_REG_PREFIX,
  authenticateCustomer,
  hashCustomerPassword,
  loadAdminStore,
  registerPendingCustomer,
  saveAdminStore,
  setSignedInCustomer,
  type CustomerRecord,
} from "@/lib/admin-store";
import { supabase } from "@/integrations/supabase/client";
import {
  authenticateCustomerAccount,
  registerCustomerAccount,
} from "@/lib/opus.functions";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/opus";

interface CustomerAccountModalProps {
  open: boolean;
  initialTab?: "register" | "login";
  onClose: () => void;
  onAuthenticated?: (customer: CustomerRecord) => void;
}

function OpusBrandHeader() {
  return (
    <div className="acct-brand">
      <svg className="acct-brand-svg" viewBox="0 0 65 50" fill="currentColor" aria-hidden="true">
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
  );
}

export function CustomerAccountModal({
  open,
  initialTab = "register",
  onClose,
  onAuthenticated,
}: CustomerAccountModalProps) {
  const [tab, setTab] = useState<"register" | "login">(initialTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setError("");
    }
  }, [open, initialTab]);
  const [error, setError] = useState("");
  const [pendingCustomer, setPendingCustomer] = useState<CustomerRecord | null>(null);
  const [activeProfile, setActiveProfile] = useState<CustomerRecord | null>(null);
  const [suspendedCustomer, setSuspendedCustomer] = useState<CustomerRecord | null>(null);

  // Registration fields (personal & contact details)
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);

  // Sign-in fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  if (!open) return null;

  function resetViews() {
    setError("");
    setPendingCustomer(null);
    setActiveProfile(null);
    setSuspendedCustomer(null);
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const res = registerPendingCustomer({
      fullName,
      email,
      phone,
      company,
      country,
      city,
      address,
      password,
    });

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setPendingCustomer(res.customer);
    setPassword("");
    setConfirmPassword("");

    // Also persist to Supabase in background so admins on any device/browser see the new user immediately
    const payload = JSON.stringify({
      customerCode: res.customer.customerCode,
      phone: res.customer.phone,
      company: res.customer.company || "",
      country: res.customer.country ?? "",
      city: res.customer.city ?? "",
      address: res.customer.address ?? "",
      passwordHash: res.customer.passwordHash ?? hashCustomerPassword(password),
      registeredAt: res.customer.registeredAt,
      status: "pending",
    });

    void (async () => {
      let synced = false;
      try {
        const serverRes = await registerCustomerAccount({
          data: {
            fullName: res.customer.fullName,
            email: res.customer.email,
            phone: res.customer.phone,
            company: res.customer.company,
            country: res.customer.country ?? "",
            city: res.customer.city ?? "",
            address: res.customer.address ?? "",
            customerCode: res.customer.customerCode,
            passwordHash: res.customer.passwordHash ?? hashCustomerPassword(password),
            registeredAt: res.customer.registeredAt,
          },
        });
        synced = Boolean(serverRes?.synced);
      } catch {
        synced = false;
      }

      if (!synced) {
        try {
          await supabase.from("inquiries").insert({
            name: res.customer.fullName,
            email: res.customer.email.toLowerCase(),
            kind: "support",
            message: `${ACCOUNT_REG_PREFIX}${payload}`.slice(0, 3000),
          });
        } catch {
          // Local store fallback already saved
        }
      }
    })();
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError("");

    // Check server-side registration/approval status first so cross-device approvals are reflected
    let resolvedCustomer: CustomerRecord | null = null;
    try {
      const remote = await authenticateCustomerAccount({
        data: {
          email: loginEmail.trim().toLowerCase(),
          passwordHash: hashCustomerPassword(loginPassword),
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
      const res = authenticateCustomer(loginEmail, loginPassword);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      resolvedCustomer = res.customer;
    }

    if (resolvedCustomer.status === "pending") {
      setPendingCustomer(resolvedCustomer);
      return;
    }

    if (resolvedCustomer.status === "suspended") {
      setSuspendedCustomer(resolvedCustomer);
      return;
    }

    setSignedInCustomer(resolvedCustomer.id);
    if (onAuthenticated) {
      onClose();
      onAuthenticated(resolvedCustomer);
      return;
    }
    setActiveProfile(resolvedCustomer);
  }

  function handleSignOut() {
    setActiveProfile(null);
    setPendingCustomer(null);
    setSuspendedCustomer(null);
    setLoginPassword("");
    setError("");
  }

  return (
    <div
      className="acct-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="acct-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="acct-modal">
        <button
          type="button"
          className="acct-close"
          aria-label="Close account modal"
          onClick={onClose}
        >
          <X size={18} />
        </button>

        <OpusBrandHeader />

        {pendingCustomer ? (
          <div className="acct-status-card" role="status">
            <Clock size={34} className="acct-status-icon pending" aria-hidden="true" />
            <h2 id="acct-modal-title">Waiting for Confirmation</h2>
            <p>
              Thank you, <strong>{pendingCustomer.fullName}</strong>. Your account request (
              <code>{pendingCustomer.customerCode}</code>) has been submitted and is{" "}
              <strong>waiting for administrator approval</strong>.
            </p>
            <p className="acct-status-sub">
              All new user accounts require administrator approval before accessing your user
              profile.
            </p>
            <div className="acct-status-actions">
              <button
                type="button"
                className="acct-btn-secondary"
                onClick={() => {
                  resetViews();
                  setTab("login");
                }}
              >
                Back to Sign In
              </button>
              <button type="button" className="acct-btn-primary" onClick={onClose}>
                Return to Homepage
              </button>
            </div>
          </div>
        ) : suspendedCustomer ? (
          <div className="acct-status-card" role="status">
            <ShieldAlert size={34} className="acct-status-icon suspended" aria-hidden="true" />
            <h2 id="acct-modal-title">Account Suspended</h2>
            <p>
              Your account (<strong>{suspendedCustomer.email}</strong>) is currently suspended.
              Please contact OPUS EXPRESS DELIVERY support at{" "}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or{" "}
              <a href={`tel:${CONTACT_PHONE.replace(/\s+/g, "")}`}>{CONTACT_PHONE}</a> for
              assistance.
            </p>
            <div className="acct-status-actions">
              <button type="button" className="acct-btn-secondary" onClick={handleSignOut}>
                Back
              </button>
            </div>
          </div>
        ) : activeProfile ? (
          <div className="acct-profile-card">
            <div className="acct-profile-head">
              <div className="acct-profile-title">
                <User size={20} />
                <div>
                  <h2 id="acct-modal-title">{activeProfile.fullName}</h2>
                  <small>{activeProfile.customerCode}</small>
                </div>
              </div>
              <span className="acct-badge-approved">
                <CheckCircle2 size={14} /> Approved
              </span>
            </div>
            <dl className="acct-profile-grid">
              <div>
                <dt>Email</dt>
                <dd>{activeProfile.email}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{activeProfile.phone}</dd>
              </div>
              {activeProfile.company && (
                <div>
                  <dt>Company</dt>
                  <dd>{activeProfile.company}</dd>
                </div>
              )}
              <div>
                <dt>Country</dt>
                <dd>{activeProfile.country || "—"}</dd>
              </div>
              <div>
                <dt>City</dt>
                <dd>{activeProfile.city || "—"}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{activeProfile.address || "—"}</dd>
              </div>
            </dl>
            <div className="acct-status-actions">
              <button type="button" className="acct-btn-secondary" onClick={handleSignOut}>
                Sign Out
              </button>
              <button type="button" className="acct-btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="acct-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "register"}
                className={tab === "register" ? "active" : ""}
                onClick={() => {
                  resetViews();
                  setTab("register");
                }}
              >
                <UserPlus size={14} /> Create an Account
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "login"}
                className={tab === "login" ? "active" : ""}
                onClick={() => {
                  resetViews();
                  setTab("login");
                }}
              >
                <LogIn size={14} /> Sign In / Profile
              </button>
            </div>

            {error && (
              <div className="acct-error" role="alert">
                {error}
              </div>
            )}

            {tab === "register" ? (
              <form className="acct-form" onSubmit={handleRegister}>
                <h2 id="acct-modal-title" className="acct-heading">
                  Personal &amp; Contact Details
                </h2>
                <p className="acct-sub">
                  Register your OPUS customer account. Administrator approval is required before
                  profile access is enabled.
                </p>

                <div className="acct-grid-2">
                  <label className="acct-field">
                    <span>Full Name *</span>
                    <input
                      name="fullName"
                      required
                      minLength={2}
                      placeholder="Jane Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </label>

                  <label className="acct-field">
                    <span>Company (Optional)</span>
                    <input
                      name="company"
                      placeholder="Acme Logistics Ltd"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                    />
                  </label>

                  <label className="acct-field">
                    <span>Email Address *</span>
                    <input
                      name="email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>

                  <label className="acct-field">
                    <span>Phone Number *</span>
                    <input
                      name="phone"
                      type="tel"
                      required
                      placeholder="+1 555 010 9988"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </label>

                  <label className="acct-field">
                    <span>Country *</span>
                    <input
                      name="country"
                      required
                      placeholder="United States"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    />
                  </label>

                  <label className="acct-field">
                    <span>City *</span>
                    <input
                      name="city"
                      required
                      placeholder="New York"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </label>
                </div>

                <label className="acct-field">
                  <span>Street Address *</span>
                  <input
                    name="address"
                    required
                    placeholder="350 Fifth Avenue, Suite 400"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </label>

                <div className="acct-grid-2">
                  <label className="acct-field">
                    <span>Password *</span>
                    <div className="pw-input-wrap">
                      <input
                        name="password"
                        type={showRegPassword ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Minimum 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="pw-eye-btn"
                        aria-label={showRegPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowRegPassword((prev) => !prev)}
                      >
                        {showRegPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </label>

                  <label className="acct-field">
                    <span>Confirm Password *</span>
                    <div className="pw-input-wrap">
                      <input
                        name="confirmPassword"
                        type={showRegConfirm ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="pw-eye-btn"
                        aria-label={
                          showRegConfirm ? "Hide confirm password" : "Show confirm password"
                        }
                        onClick={() => setShowRegConfirm((prev) => !prev)}
                      >
                        {showRegConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </label>
                </div>

                <button type="submit" className="acct-btn-primary acct-btn-full">
                  <UserPlus size={15} /> Create Account
                </button>
              </form>
            ) : (
              <form className="acct-form" onSubmit={handleLogin}>
                <h2 id="acct-modal-title" className="acct-heading">
                  Customer Profile Sign In
                </h2>
                <p className="acct-sub">
                  Sign in to view your approved OPUS EXPRESS DELIVERY customer profile.
                </p>

                <label className="acct-field">
                  <span>Email Address</span>
                  <input
                    name="loginEmail"
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="you@example.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                </label>

                <label className="acct-field">
                  <span>Password</span>
                  <div className="pw-input-wrap">
                    <input
                      name="loginPassword"
                      type={showLoginPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="pw-eye-btn"
                      aria-label={showLoginPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                    >
                      {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>

                <button type="submit" className="acct-btn-primary acct-btn-full">
                  <LogIn size={15} /> Sign In to Profile
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
