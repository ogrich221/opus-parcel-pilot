import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { pageHead, defaultSettings } from "@/lib/opus";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import type { Database } from "@/integrations/supabase/types";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import "@/styles/admin.css";

type Settings = Database["public"]["Tables"]["company_settings"]["Row"];
type Shipment = Database["public"]["Tables"]["shipments"]["Row"];
type Inquiry = Database["public"]["Tables"]["inquiries"]["Row"];

export const Route = createFileRoute("/admin")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  head: () => {
    const head = pageHead(
      "Super Admin Dashboard",
      "Centralized Super Administrator control panel for OPUS EXPRESS DELIVERY.",
    );
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: AdminRoute,
});

function AdminRoute() {
  const [loading, setLoading] = useState(true);
  const [signed, setSigned] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminUserId, setAdminUserId] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);

  async function load() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    setSigned(Boolean(session));
    setAdminEmail(session?.user.email ?? "");
    setAdminUserId(session?.user.id ?? "");
    if (!session) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    const role = await supabase.rpc("has_role", { _user_id: session.user.id, _role: "admin" });
    setIsAdmin(role.data === true);
    if (role.data === true) {
      const [s, p, i] = await Promise.all([
        supabase.from("company_settings").select("*").eq("id", 1).single(),
        supabase.from("shipments").select("*").order("updated_at", { ascending: false }).limit(200),
        supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(200),
      ]);
      if (s.data) setSettings(s.data);
      if (p.data) setShipments(p.data);
      if (i.data) setInquiries(i.data);
      if (s.error || p.error || i.error) {
        setMessage("Some database records could not be loaded. Please refresh.");
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        setTimeout(() => void load(), 0);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleLogin(email: string, password: string) {
    setBusy(true);
    setMessage("");
    const result = await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setMessage(result.error.message);
    else await load();
    setBusy(false);
  }

  async function handleRegister(fullName: string, email: string, password: string) {
    setBusy(true);
    setMessage("");
    const result = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: window.location.origin + "/admin",
      },
    });
    if (result.error) {
      setMessage(result.error.message);
    } else if (!result.data.session) {
      setMessage(
        "Solo admin account registered. Check your email to confirm your address, then sign in to activate admin access.",
      );
    } else {
      await load();
    }
    setBusy(false);
  }

  async function handleResetPassword(email: string) {
    if (!email) {
      setMessage("Enter your administrator email address first.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/reset-password",
    });
    setMessage(
      error ? error.message : "If an account exists, a password reset link has been sent.",
    );
    setBusy(false);
  }

  async function handleOAuth(provider: "google" | "github") {
    setMessage("");
    if (provider === "google") {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin + "/admin",
      });
      if (result.error) setMessage(result.error.message);
      else if (!result.redirected) await load();
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: window.location.origin + "/admin" },
    });
    if (error) setMessage(error.message);
  }

  async function handleMagicLink(email: string) {
    if (!email) {
      setMessage("Enter your administrator email address first.");
      return;
    }
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin + "/admin" },
    });
    setMessage(
      error
        ? error.message
        : `Sign-in magic link sent to ${email}. Open the link in your inbox to continue.`,
    );
    setBusy(false);
  }

  async function handleSignOut(reason?: string) {
    await supabase.auth.signOut();
    if (reason) setMessage(reason);
    await load();
  }

  if (loading) {
    return (
      <div className="adm-login-shell">
        <div className="adm-login-card" style={{ textAlign: "center" }}>
          <p style={{ margin: 0, color: "#64748b" }}>Verifying administrator session…</p>
        </div>
      </div>
    );
  }

  if (!signed || !isAdmin) {
    return (
      <AdminLogin
        signedInEmail={adminEmail}
        signedInUserId={adminUserId}
        isUnauthorized={signed && !isAdmin}
        busy={busy}
        message={message}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onMagicLink={handleMagicLink}
        onRetryCheck={load}
        onResetPassword={handleResetPassword}
        onOAuth={handleOAuth}
        onSignOut={() => handleSignOut()}
      />
    );
  }

  return (
    <AdminDashboard
      adminEmail={adminEmail}
      settings={settings}
      shipments={shipments}
      inquiries={inquiries}
      onReloadDb={load}
      onSignOut={handleSignOut}
    />
  );
}
