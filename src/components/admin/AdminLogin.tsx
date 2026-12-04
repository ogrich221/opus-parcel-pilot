import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Eye, EyeOff, Lock, LogOut, ShieldAlert, ArrowLeft } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

interface AdminLoginProps {
  signedInEmail?: string;
  isUnauthorized?: boolean;
  busy: boolean;
  message: string;
  onLogin: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onOAuth: (provider: "google" | "lovable") => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AdminLogin({
  signedInEmail,
  isUnauthorized,
  busy,
  message,
  onLogin,
  onResetPassword,
  onOAuth,
  onSignOut,
}: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onLogin(email.trim(), password);
  }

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
            <h1>Access Restricted</h1>
            <p>
              Signed in as <strong>{signedInEmail}</strong>. This account does not have Super
              Administrator privileges in <code>user_roles</code>.
            </p>
            <div className="adm-btn-row">
              <button type="button" className="adm-btn adm-btn-primary" onClick={onSignOut}>
                <LogOut size={16} />
                Sign out
              </button>
              <Link to="/" className="adm-btn adm-btn-ghost">
                <ArrowLeft size={16} />
                Public website
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="adm-login-head">
              <h1>Administrator Sign In</h1>
              <p>Authorized personnel only. Public registration is disabled.</p>
            </div>

            {message && <div className="adm-alert">{message}</div>}

            <form onSubmit={handleSubmit} className="adm-form">
              <label className="adm-field">
                <span>Administrator Email or Username</span>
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
                    minLength={6}
                    autoComplete="current-password"
                    placeholder="Enter your password"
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

              <button type="submit" className="adm-btn adm-btn-primary adm-btn-full" disabled={busy}>
                <Lock size={15} />
                {busy ? "Signing in…" : "Sign in to Super Admin"}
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
              <span>Or continue with SSO</span>
            </div>

            <div className="adm-oauth-row">
              <button
                type="button"
                className="adm-btn adm-btn-outline"
                onClick={() => void onOAuth("google")}
              >
                Google
              </button>
              <button
                type="button"
                className="adm-btn adm-btn-outline"
                onClick={() => void onOAuth("lovable")}
              >
                <LovableMark />
                Lovable
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
