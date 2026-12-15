import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, PackageCheck, Search, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ShipmentTrackingView } from "@/components/ShipmentTrackingView";
import { trackingSchema, inquirySchema } from "@/lib/opus";
import { trackShipment, sendInquiry } from "@/lib/opus.functions";
import { useLanguage } from "@/lib/i18n";
import type { Database } from "@/integrations/supabase/types";
type Shipment = Database["public"]["Functions"]["track_shipment_details"]["Returns"][number];
export function TrackingForm({ compact = false }: { compact?: boolean }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Shipment | null>(null);
  const track = useServerFn(trackShipment);
  const { t } = useLanguage();
  useEffect(() => {
    if (!result) return;
    const trackingCode = result.tracking_code;
    let cancelled = false;
    let running = false;
    const refresh = async () => {
      if (running || document.hidden) return;
      running = true;
      try {
        const updated = await track({ data: trackingCode });
        if (!cancelled && updated) setResult(updated);
      } catch {
        /* Keep the latest successfully recorded result. */
      } finally {
        running = false;
      }
    };
    const timer = window.setInterval(() => void refresh(), 30000);
    window.addEventListener("focus", refresh);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [result?.tracking_code, track]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setResult(null);
    const valid = trackingSchema.safeParse(code);
    if (!valid.success) {
      setMessage(valid.error.issues[0]?.message ?? "Enter your tracking code.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const shipment = await track({ data: valid.data });
      setResult(shipment);
      if (!shipment)
        setMessage(
          "Tracking number not found. Please check the code on your shipment confirmation and try again.",
        );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={compact ? "tracking-wrap compact" : "tracking-wrap"}>
      <form onSubmit={submit} className="tracking-form">
        <Search size={20} aria-hidden="true" />
        <input
          aria-label="Tracking code"
          placeholder={t("tracking.placeholder")}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={40}
        />
        <Button type="submit" variant="delivery" disabled={busy}>
          {busy ? t("tracking.busy") : t("tracking.button")}
          <ArrowRight size={17} />
        </Button>
      </form>
      <div aria-live="polite">
        {message && <p className="tracking-message">{message}</p>}
        {result && <ShipmentTrackingView shipment={result} />}
      </div>
      {!compact && (
        <p className="tracking-note">
          <ShieldCheck size={14} /> {t("tracking.note")}
        </p>
      )}
    </div>
  );
}
export function InquiryForm({ support = false }: { support?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const send = useServerFn(sendInquiry);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const data = {
      name: String(f.get("name") ?? ""),
      email: String(f.get("email") ?? ""),
      message: String(f.get("message") ?? ""),
      kind: support ? "support" : "contact",
    };
    const valid = inquirySchema.safeParse(data);
    if (!valid.success) {
      setMessage("Please enter your name, a valid email, and a message of at least 10 characters.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await send({ data: valid.data });
      setSent(true);
      form.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <div className="inquiry-success" role="status">
        <PackageCheck />
        <h3>Message received</h3>
        <p>Thank you for contacting OPUS EXPRESS DELIVERY. Your request is in our support inbox.</p>
        <Button variant="outline" onClick={() => setSent(false)}>
          Send another message
        </Button>
      </div>
    );
  return (
    <form className="inquiry-form" onSubmit={submit}>
      <label>
        Your name
        <input name="name" placeholder="Full name" required minLength={2} maxLength={100} />
      </label>
      <label>
        Email address
        <input name="email" type="email" placeholder="you@example.com" required maxLength={254} />
      </label>
      <label>
        {support ? "Your message" : "How can we help?"}
        <textarea
          name="message"
          placeholder={support ? "Type your message…" : "Tell us about your shipment or enquiry…"}
          required
          minLength={10}
          maxLength={3000}
          rows={support ? 3 : 5}
        />
      </label>
      {message && <p role="alert">{message}</p>}
      <Button variant="delivery" disabled={busy} type="submit">
        {busy ? "Sending…" : "Send message"}
        <Send size={16} />
      </Button>
    </form>
  );
}
