import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { LogOut, Save, Plus, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/opus-sections";
import { pageHead, defaultSettings, trackingSchema } from "@/lib/opus";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import type { Database } from "@/integrations/supabase/types";
type Settings = Database["public"]["Tables"]["company_settings"]["Row"];
type Shipment = Database["public"]["Tables"]["shipments"]["Row"];
type Inquiry = Database["public"]["Tables"]["inquiries"]["Row"];
export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () =>
    pageHead(
      "Staff administration",
      "Authorized staff administration for OPUS EXPRESS DELIVERY shipments, company details and customer enquiries.",
    ),
  component: Admin,
});
function Admin() {
  const [loading, setLoading] = useState(true);
  const [signed, setSigned] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [register, setRegister] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("shipments");
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [edit, setEdit] = useState<Shipment | null>(null);
  async function load() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    setSigned(Boolean(session));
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
        supabase.from("shipments").select("*").order("updated_at", { ascending: false }).limit(100),
        supabase.from("inquiries").select("*").order("created_at", { ascending: false }).limit(100),
      ]);
      if (s.data) setSettings(s.data);
      if (p.data) setShipments(p.data);
      if (i.data) setInquiries(i.data);
      if (s.error || p.error || i.error)
        setMessage("Some records could not be loaded. Please refresh.");
    }
    setLoading(false);
  }
  useEffect(() => {
    void load();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") setTimeout(() => void load(), 0);
    });
    return () => subscription.unsubscribe();
  }, []);
  async function auth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setMessage("");
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    const result = register
      ? await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/admin" },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setMessage(result.error.message);
    else if (register && !result.data.session)
      setMessage("Check your email to confirm your account, then return here to sign in.");
    else await load();
    setBusy(false);
  }
  async function social(provider: "google" | "lovable") {
    setMessage("");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin + "/admin",
    });
    if (result.error) setMessage(result.error.message);
    else if (!result.redirected) await load();
  }
  async function reset() {
    const input = document.querySelector<HTMLInputElement>("input[name=email]");
    if (!input?.value) {
      setMessage("Enter your email address first.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(input.value, {
      redirectTo: window.location.origin + "/reset-password",
    });
    setMessage(
      error ? error.message : "If an account exists, a password reset link has been sent.",
    );
  }
  async function saveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const next = {
      email: String(f.get("email")),
      phone: String(f.get("phone")),
      address: String(f.get("address")),
      deliveries: String(f.get("deliveries")),
      customers: String(f.get("customers")),
      countries: String(f.get("countries")),
      destinations: String(f.get("destinations")),
      statistics_verified: f.get("statistics_verified") === "on",
    };
    const { error } = await supabase.from("company_settings").update(next).eq("id", 1);
    setMessage(error ? error.message : "Company details saved.");
    if (!error) await load();
    setBusy(false);
  }
  async function saveShipment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const code = trackingSchema.safeParse(String(f.get("tracking_code")));
    if (!code.success) {
      setMessage("Use a tracking code of 8–40 letters, numbers, or hyphens.");
      return;
    }
    setBusy(true);
    const record = {
      tracking_code: code.data,
      origin: String(f.get("origin")),
      destination: String(f.get("destination")),
      current_location: String(f.get("current_location")),
      status: String(f.get("status")),
      estimated_delivery: String(f.get("estimated_delivery")) || null,
      updated_at: new Date().toISOString(),
    };
    const result = edit
      ? await supabase.from("shipments").update(record).eq("id", edit.id)
      : await supabase.from("shipments").insert(record);
    setMessage(
      result.error
        ? result.error.message
        : "Shipment saved. Its tracking code is now available to the recipient.",
    );
    if (!result.error) {
      setEdit(null);
      form.reset();
      await load();
    }
    setBusy(false);
  }
  return (
    <main className="page-main">
      <PageTitle
        title="Staff administration"
        text="Shipments, company information, and customer enquiries."
      />
      <section className="section">
        <div className="container">
          {loading ? (
            <p>Loading staff access…</p>
          ) : !signed ? (
            <div className="auth-box">
              <h2>{register ? "Create staff account" : "Welcome back."}</h2>
              <form className="inquiry-form" onSubmit={auth}>
                <label>
                  Email address
                  <input name="email" type="email" required placeholder="you@example.com" />
                </label>
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete={register ? "new-password" : "current-password"}
                  />
                </label>
                <Button variant="delivery" disabled={busy}>
                  {register ? "Create account" : "Sign in"}
                  <ArrowRight />
                </Button>
              </form>
              <div className="auth-actions">
                <Button variant="link" onClick={() => setRegister(!register)}>
                  {register ? "Already have an account?" : "Create an account"}
                </Button>
                <Button variant="link" onClick={reset}>
                  Forgot password?
                </Button>
              </div>
              <p className="auth-separator">or continue with</p>
              <div className="auth-social">
                <Button variant="outline" className="auth-google" onClick={() => social("google")}>
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Continue with Google
                </Button>
                <Button variant="outline" onClick={() => social("lovable")}>
                  <LovableMark />
                  Continue with Lovable
                </Button>
              </div>
              <p className="auth-note">Only authorized staff can manage company records.</p>
            </div>
          ) : !isAdmin ? (
            <div className="auth-box">
              <h2>Access not authorized</h2>
              <p className="auth-note">
                This account does not have staff administration permission.
              </p>
              <Button variant="outline" className="mt-6" onClick={() => supabase.auth.signOut()}>
                <LogOut />
                Sign out
              </Button>
            </div>
          ) : (
            <>
              <div className="admin-tabs">
                {["shipments", "company", "inbox"].map((t) => (
                  <Button
                    key={t}
                    variant={tab === t ? "delivery" : "outline"}
                    onClick={() => {
                      setTab(t);
                      setMessage("");
                    }}
                  >
                    {t === "shipments"
                      ? "Shipments"
                      : t === "company"
                        ? "Company details"
                        : "Support inbox"}
                  </Button>
                ))}
                <Button variant="ghost" onClick={() => supabase.auth.signOut()}>
                  <LogOut />
                  Sign out
                </Button>
              </div>
              {tab === "company" ? (
                <form className="admin-form" onSubmit={saveSettings}>
                  {(
                    [
                      "email",
                      "phone",
                      "address",
                      "deliveries",
                      "customers",
                      "countries",
                      "destinations",
                    ] as const
                  ).map((key) => (
                    <label key={key}>
                      {key.charAt(0).toUpperCase() + key.slice(1)}
                      <input
                        name={key}
                        defaultValue={settings[key]}
                        type={key === "email" ? "email" : "text"}
                        maxLength={key === "address" ? 300 : 100}
                      />
                    </label>
                  ))}
                  <label className="wide check-row">
                    <input
                      name="statistics_verified"
                      type="checkbox"
                      defaultChecked={settings.statistics_verified}
                    />
                    I confirm these statistics are verified company figures.
                  </label>
                  <Button variant="delivery" type="submit" disabled={busy}>
                    <Save />
                    Save company details
                  </Button>
                </form>
              ) : tab === "shipments" ? (
                <>
                  <h2 className="mb-6">{edit ? "Update shipment" : "Add shipment"}</h2>
                  <form key={edit?.id ?? "new"} className="admin-form" onSubmit={saveShipment}>
                    {(["tracking_code", "origin", "destination", "current_location"] as const).map(
                      (k) => (
                        <label key={k}>
                          {k.replaceAll("_", " ")}
                          <input
                            name={k}
                            defaultValue={edit?.[k] ?? ""}
                            required={k !== "current_location"}
                            maxLength={k === "tracking_code" ? 40 : 200}
                          />
                        </label>
                      ),
                    )}
                    <label>
                      Shipment status
                      <select name="status" defaultValue={edit?.status ?? "Shipment booked"}>
                        {[
                          "Shipment booked",
                          "Collected",
                          "In transit",
                          "At destination facility",
                          "Out for delivery",
                          "Delivered",
                          "Delivery exception",
                        ].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Estimated delivery
                      <input
                        type="date"
                        name="estimated_delivery"
                        defaultValue={edit?.estimated_delivery ?? ""}
                      />
                    </label>
                    <Button variant="delivery" disabled={busy}>
                      <Plus />
                      {edit ? "Save shipment" : "Add shipment"}
                    </Button>
                    {edit && (
                      <Button variant="outline" type="button" onClick={() => setEdit(null)}>
                        Cancel editing
                      </Button>
                    )}
                  </form>
                  <div className="admin-list">
                    {shipments.length === 0 ? (
                      <p>No shipments yet. Add an actual shipment to enable its tracking code.</p>
                    ) : (
                      shipments.map((s) => (
                        <div className="admin-row" key={s.id}>
                          <div>
                            <strong>{s.tracking_code}</strong>
                            <p>
                              {s.origin} → {s.destination} · {s.status}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setEdit(s);
                              window.scrollTo({ top: 300, behavior: "smooth" });
                            }}
                          >
                            Update
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <div className="admin-list">
                  {inquiries.length === 0 ? (
                    <p>No customer enquiries yet.</p>
                  ) : (
                    inquiries.map((i) => (
                      <article className="admin-inquiry" key={i.id}>
                        <h3>
                          {i.name} · {i.kind === "support" ? "Support" : "Contact"}
                        </h3>
                        <a href={`mailto:${i.email}?subject=OPUS%20EXPRESS%20DELIVERY%20enquiry`}>
                          {i.email}
                        </a>
                        <p>{i.message}</p>
                        <small className="text-muted-foreground">
                          {new Date(i.created_at).toLocaleString()}
                        </small>
                        <div className="mt-4">
                          <Button asChild variant="outline">
                            <a
                              href={`mailto:${i.email}?subject=OPUS%20EXPRESS%20DELIVERY%20enquiry`}
                            >
                              Reply by email
                              <ArrowRight />
                            </a>
                          </Button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              )}
            </>
          )}
          {message && (
            <p className="admin-status" role="status">
              {message}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
