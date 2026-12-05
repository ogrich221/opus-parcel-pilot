import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Eye,
  EyeOff,
  Lock,
  LogOut,
  ShieldAlert,
  ArrowLeft,
  UserPlus,
  RefreshCw,
  Copy,
  Check,
  Mail,
} from "lucide-react";

interface AdminLoginProps {
  signedInEmail?: string;
  signedInUserId?: string;
  isUnauthorized?: boolean;
  busy: boolean;
  message: string;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (fullName: string, email: string, password: string) => Promise<void>;
  onMagicLink: (email: string) => Promise<void>;
  onRetryCheck: () => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onOAuth: (provider: "google" | "github") => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AdminLogin({
  signedInEmail,
  signedInUserId,
  isUnauthorized,
  busy,
  message,
  onLogin,
  onRegister,
  onMagicLink,
  onRetryCheck,
  onResetPassword,
  onOAuth,
  onSignOut,
}: AdminLoginProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError("");
    if (mode === "register") {
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match.");
        return;
      }
      await onRegister(fullName.trim(), email.trim(), password);
    } else {
      await onLogin(email.trim(), password);
    }
  }

  async function copyUserId() {
    if (!signedInUserId) return;
    try {
      await navigator.clipboard.writeText(signedInUserId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  }

  const displayMessage = localError || message;

  return (
    <div className="adm-login-shell">
      <div className="adm-login-card">
        <div className="adm-login-brand">
          <svg className="adm-brand-svg" viewBox="0 0 65 50" fill="currentColor" aria-hidden="true">
            <path d="M5 23 41 5 59 10 31 23 49 25 27 38 8 35 30 24Z" />
            <path d="m0 29 15 1 13 7-13 7Z" />
            <path d="m38 36 22-12 5 4-23 13Z" />
          </svg>
          <div>
            <strong>
              OPUS<span>.</span>
            </strong>
            <small>EXPRESS DELIVERY · SUPER ADMIN</small>
          </div>
        </div>

        {isUnauthorized ? (
          <div className="adm-unauth-box">
            <ShieldAlert size={28} className="adm-accent-icon" />
            <h1>Solo Admin Approval Pending</h1>
            <p>
              Signed in as <strong>{signedInEmail}</strong>. To unlock the Super Admin Dashboard,
              assign the <code>admin</code> role in <code>user_roles</code> for your account ID:
            </p>
            {signedInUserId && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 6,
                  padding: "10px 12px",
                  marginBottom: 16,
                  textAlign: "left",
                  fontSize: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <strong>User ID:</strong>
                  <button
                    type="button"
                    className="adm-btn adm-btn-outline adm-btn-sm"
                    onClick={() => void copyUserId()}
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    {copied ? "Copied" : "Copy ID"}
                  </button>
                </div>
                <code style={{ wordBreak: "break-all", color: "#334155" }}>{signedInUserId}</code>
              </div>
            )}
            <div className="adm-btn-row" style={{ justifyContent: "center" }}>
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => void onRetryCheck()}
              >
                <RefreshCw size={15} />
                Re-check Access
              </button>
              <button type="button" className="adm-btn adm-btn-outline" onClick={onSignOut}>
                <LogOut size={15} />
                Sign out
              </button>
              <Link to="/" className="adm-btn adm-btn-ghost">
                <ArrowLeft size={15} />
                Public site
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="adm-btn-row" style={{ marginBottom: 18 }}>
              <button
                type="button"
                className={`adm-btn ${mode === "login" ? "adm-btn-dark" : "adm-btn-outline"}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setMode("login");
                  setLocalError("");
                }}
              >
                <Lock size={14} /> Sign In
              </button>
              <button
                type="button"
                className={`adm-btn ${mode === "register" ? "adm-btn-dark" : "adm-btn-outline"}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setMode("register");
                  setLocalError("");
                }}
              >
                <UserPlus size={14} /> Solo Admin Registration
              </button>
            </div>

            <div className="adm-login-head">
              <h1>
                {mode === "register" ? "Register Solo Admin Account" : "Administrator Sign In"}
              </h1>
              <p>
                {mode === "register"
                  ? "Create your solo administrator login, then confirm your email and activate your admin role."
                  : "Sign in to access the centralized OPUS EXPRESS DELIVERY Super Admin Dashboard."}
              </p>
            </div>

            {displayMessage && <div className="adm-alert">{displayMessage}</div>}

            <form onSubmit={handleSubmit} className="adm-form">
              {mode === "register" && (
                <label className="adm-field">
                  <span>Administrator Full Name</span>
                  <input
                    name="fullName"
                    required
                    placeholder="OPUS Owner"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </label>
              )}

              <label className="adm-field">
                <span>Administrator Email</span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="admin@opusexpress.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <label className="adm-field">
                <span>Password</span>
                <div className="adm-pw-wrap">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="adm-pw-toggle"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {mode === "register" && (
                <label className="adm-field">
                  <span>Confirm Password</span>
                  <div className="adm-pw-wrap">
                    <input
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="adm-pw-toggle"
                      aria-label={
                        showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                      }
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>
              )}

              <button type="submit" className="adm-btn adm-btn-primary adm-btn-full" disabled={busy}>
                {mode === "register" ? <UserPlus size={15} /> : <Lock size={15} />}
                {busy
                  ? "Please wait…"
                  : mode === "register"
                    ? "Request Solo Admin Registration"
                    : "Sign in to Super Admin"}
              </button>
            </form>

            <div className="adm-login-links">
              <button
                type="button"
                className="adm-text-btn"
                onClick={() => void onResetPassword(email.trim())}
                disabled={busy}
              >
                Forgot password?
              </button>
              <Link to="/" className="adm-text-btn">
                Return to public site
              </Link>
            </div>

            <div className="adm-divider">
              <span>Other Sign-In Options</span>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-full"
                onClick={() => void onMagicLink(email.trim())}
                disabled={busy}
              >
                <Mail size={14} /> Email Magic Link (Passwordless)
              </button>
              <div className="adm-oauth-row">
                <button
                  type="button"
                  className="adm-btn adm-btn-outline"
                  onClick={() => void onOAuth("google")}
                  disabled={busy}
                >
                  Google
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-outline"
                  onClick={() => void onOAuth("github")}
                  disabled={busy}
                >
                  GitHub
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
