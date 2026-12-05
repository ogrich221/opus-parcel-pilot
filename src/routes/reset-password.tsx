import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/opus-sections";
import { pageHead } from "@/lib/opus";
export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  ssr: false,
  head: () => {
    const head = pageHead(
      "Reset password",
      "Securely update your OPUS EXPRESS DELIVERY staff account password.",
    );
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: Reset,
});
function Reset() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    const confirm = String(f.get("confirm"));
    if (password !== confirm) {
      setMessage("Passwords do not match.");
      setBusy(false);
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    setMessage(
      error
        ? "Your password could not be updated. Open the latest reset link and try again."
        : "Password updated. You can return to staff administration.",
    );
    setBusy(false);
  }
  return (
    <main className="page-main">
      <PageTitle title="A fresh start." text="Choose a secure password for your staff account." />
      <div className="container">
        <div className="auth-box">
          <form className="inquiry-form" onSubmit={submit}>
            <label>
              New password
              <div className="pw-input-wrap">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  minLength={8}
                  required
                  autoComplete="new-password"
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
            <label>
              Confirm password
              <div className="pw-input-wrap">
                <input
                  name="confirm"
                  type={showConfirm ? "text" : "password"}
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="pw-eye-btn"
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  onClick={() => setShowConfirm((prev) => !prev)}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <Button variant="delivery" disabled={busy}>
              Update password
            </Button>
          </form>
          {message && (
            <p role="status" className="admin-status">
              {message}
            </p>
          )}
          <Button variant="link" asChild>
            <Link to="/admin">Back to staff administration</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
