import { useState, type FormEvent } from "react";
import { Save, Globe, Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import {
  makeId,
  publishSiteContent,
  type AdminStoreState,
  type SiteContentConfig,
} from "@/lib/admin-store";

type Settings = Database["public"]["Tables"]["company_settings"]["Row"];

interface SiteControlProps {
  store: AdminStoreState;
  settings: Settings;
  onUpdateStore: (updater: (prev: AdminStoreState) => AdminStoreState, toast?: string) => void;
  onReloadDb: () => Promise<void>;
  onLog: (category: "content" | "settings", action: string, details: string) => void;
  onToast: (msg: string) => void;
}

/* ==================== 5. WEBSITE CONTENT MANAGEMENT ==================== */
export function WebsiteContentView({ store, onUpdateStore, onLog }: SiteControlProps) {
  const [draft, setDraft] = useState<SiteContentConfig>(store.draftContent);

  function saveDraft() {
    onUpdateStore(
      (prev) => ({ ...prev, draftContent: draft }),
      "Website content draft saved.",
    );
    onLog("content", "Saved website content draft", "Updated homepage & brand copy");
  }

  function publishChanges() {
    const published = publishSiteContent(draft);
    onUpdateStore(
      (prev) => ({ ...prev, draftContent: published, publishedContent: published }),
      "Website content published to live site.",
    );
    onLog("content", "Published website content", "Live website updated");
  }

  return (
    <div className="adm-card">
      <div className="adm-card-head">
        <div>
          <h2>Website Content Editor</h2>
          <p className="adm-card-sub">
            {store.publishedContent.publishedAt
              ? `Last published: ${new Date(store.publishedContent.publishedAt).toLocaleString()}`
              : "Edit public-facing headlines, About Us, footer, and branding"}
          </p>
        </div>
        <div className="adm-btn-row">
          <button type="button" className="adm-btn adm-btn-outline" onClick={saveDraft}>
            <Save size={15} /> Save Changes
          </button>
          <button type="button" className="adm-btn adm-btn-primary" onClick={publishChanges}>
            <Globe size={15} /> Publish
          </button>
        </div>
      </div>

      <div className="adm-form">
        <div className="adm-form-grid">
          <label className="adm-field">
            <span>Company Logo Image URL (optional override)</span>
            <input
              placeholder="/images/logo.png (leave blank for OPUS vector mark)"
              value={draft.logoUrl}
              onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>Promotional Announcement Banner</span>
            <input
              placeholder="e.g. Same-day motorcycle courier now active across metro zones"
              value={draft.announcement}
              onChange={(e) => setDraft({ ...draft, announcement: e.target.value })}
            />
          </label>
        </div>

        <div className="adm-form-grid">
          <label className="adm-field">
            <span>About Us Eyebrow</span>
            <input
              value={draft.aboutEyebrow}
              onChange={(e) => setDraft({ ...draft, aboutEyebrow: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>About Us Headline</span>
            <input
              value={draft.aboutHeadline}
              onChange={(e) => setDraft({ ...draft, aboutHeadline: e.target.value })}
            />
          </label>
        </div>

        <div className="adm-form-grid">
          <label className="adm-field">
            <span>About Us Paragraph 1</span>
            <textarea
              rows={3}
              value={draft.aboutParagraph1}
              onChange={(e) => setDraft({ ...draft, aboutParagraph1: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>About Us Paragraph 2</span>
            <textarea
              rows={3}
              value={draft.aboutParagraph2}
              onChange={(e) => setDraft({ ...draft, aboutParagraph2: e.target.value })}
            />
          </label>
        </div>

        <div className="adm-form-grid">
          <label className="adm-field">
            <span>Why Choose Us Eyebrow</span>
            <input
              value={draft.whyEyebrow}
              onChange={(e) => setDraft({ ...draft, whyEyebrow: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>Why Choose Us Headline</span>
            <input
              value={draft.whyHeadline}
              onChange={(e) => setDraft({ ...draft, whyHeadline: e.target.value })}
            />
          </label>
        </div>

        <label className="adm-field">
          <span>Footer Tagline</span>
          <input
            value={draft.footerTagline}
            onChange={(e) => setDraft({ ...draft, footerTagline: e.target.value })}
          />
        </label>

        <div className="adm-form-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          <label className="adm-field">
            <span>Facebook URL</span>
            <input
              placeholder="https://facebook.com/..."
              value={draft.socialLinks.facebook}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  socialLinks: { ...draft.socialLinks, facebook: e.target.value },
                })
              }
            />
          </label>
          <label className="adm-field">
            <span>Instagram URL</span>
            <input
              placeholder="https://instagram.com/..."
              value={draft.socialLinks.instagram}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  socialLinks: { ...draft.socialLinks, instagram: e.target.value },
                })
              }
            />
          </label>
          <label className="adm-field">
            <span>LinkedIn URL</span>
            <input
              placeholder="https://linkedin.com/..."
              value={draft.socialLinks.linkedin}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  socialLinks: { ...draft.socialLinks, linkedin: e.target.value },
                })
              }
            />
          </label>
        </div>
      </div>
    </div>
  );
}

/* ==================== 6. HERO SECTION & SLIDER MANAGEMENT ==================== */
export function HeroSliderView({ store, onUpdateStore, onLog }: SiteControlProps) {
  const [draft, setDraft] = useState<SiteContentConfig>(store.draftContent);

  function addSlide() {
    setDraft({
      ...draft,
      slides: [
        ...draft.slides,
        {
          id: makeId("slide"),
          intro: "Global Express Network",
          headline: "NEW FREIGHT ROUTE",
          image: "/images/air-freight.jpg",
          alt: "OPUS EXPRESS DELIVERY freight slide",
          text: "Seamless international parcel and commercial cargo logistics.",
        },
      ],
    });
  }

  function removeSlide(id: string) {
    if (draft.slides.length <= 1) return;
    setDraft({
      ...draft,
      heroActiveSlide: 0,
      slides: draft.slides.filter((s) => s.id !== id),
    });
  }

  function publishHero() {
    const published = publishSiteContent(draft);
    onUpdateStore(
      (prev) => ({ ...prev, draftContent: published, publishedContent: published }),
      "Hero & slider configuration published to homepage.",
    );
    onLog("content", "Published hero slider", `${draft.slides.length} slides`);
  }

  return (
    <div className="adm-card">
      <div className="adm-card-head">
        <div>
          <h2>Hero Section &amp; Slider Management</h2>
          <p className="adm-card-sub">
            Control hero visibility, automatic rotation, tracking button label, and carousel slides.
          </p>
        </div>
        <div className="adm-btn-row">
          <button type="button" className="adm-btn adm-btn-outline" onClick={addSlide}>
            <Plus size={15} /> Add Slide
          </button>
          <button type="button" className="adm-btn adm-btn-primary" onClick={publishHero}>
            <Globe size={15} /> Save &amp; Publish
          </button>
        </div>
      </div>

      <div className="adm-form" style={{ marginBottom: 22 }}>
        <div className="adm-form-grid">
          <label className="adm-field">
            <span>Tracking Button Text</span>
            <input
              value={draft.trackingButtonText}
              onChange={(e) => setDraft({ ...draft, trackingButtonText: e.target.value })}
            />
          </label>
          <label className="adm-field">
            <span>Default Active Slide</span>
            <select
              value={draft.heroActiveSlide}
              onChange={(e) => setDraft({ ...draft, heroActiveSlide: Number(e.target.value) })}
            >
              {draft.slides.map((s, idx) => (
                <option key={s.id} value={idx}>
                  Slide {idx + 1}: {s.headline}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="adm-btn-row">
          <label className="adm-check">
            <input
              type="checkbox"
              checked={draft.heroVisible}
              onChange={(e) => setDraft({ ...draft, heroVisible: e.target.checked })}
            />
            Show Hero Section on Homepage
          </label>
          <label className="adm-check">
            <input
              type="checkbox"
              checked={draft.heroAutoRotate}
              onChange={(e) => setDraft({ ...draft, heroAutoRotate: e.target.checked })}
            />
            Enable Automatic Slider Rotation
          </label>
        </div>
      </div>

      <div style={{ display: "grid", gap: 16 }}>
        {draft.slides.map((slide, idx) => (
          <div
            key={slide.id}
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: 16,
              background: "#f8fafc",
            }}
          >
            <div className="adm-card-head">
              <strong>Slide #{idx + 1}</strong>
              {draft.slides.length > 1 && (
                <button
                  type="button"
                  className="adm-btn adm-btn-danger adm-btn-sm"
                  onClick={() => removeSlide(slide.id)}
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>
            <div className="adm-form-grid">
              <label className="adm-field">
                <span>Introductory Text</span>
                <input
                  value={slide.intro}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      slides: draft.slides.map((s) =>
                        s.id === slide.id ? { ...s, intro: e.target.value } : s,
                      ),
                    })
                  }
                />
              </label>
              <label className="adm-field">
                <span>Main Headline</span>
                <input
                  value={slide.headline}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      slides: draft.slides.map((s) =>
                        s.id === slide.id ? { ...s, headline: e.target.value } : s,
                      ),
                    })
                  }
                />
              </label>
            </div>
            <div className="adm-form-grid" style={{ marginTop: 10 }}>
              <label className="adm-field">
                <span>Background Image URL</span>
                <input
                  value={slide.image}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      slides: draft.slides.map((s) =>
                        s.id === slide.id ? { ...s, image: e.target.value } : s,
                      ),
                    })
                  }
                />
              </label>
              <label className="adm-field">
                <span>Description</span>
                <input
                  value={slide.text}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      slides: draft.slides.map((s) =>
                        s.id === slide.id ? { ...s, text: e.target.value } : s,
                      ),
                    })
                  }
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== 7. SERVICES MANAGEMENT ==================== */
export function ServicesView({ store, onUpdateStore, onLog }: SiteControlProps) {
  const [draft, setDraft] = useState<SiteContentConfig>(store.draftContent);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newImage, setNewImage] = useState("");

  function addService(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setDraft({
      ...draft,
      services: [
        ...draft.services,
        {
          id: makeId("svc"),
          name: newName.trim(),
          icon: "package",
          image: newImage.trim(),
          text: newDesc.trim(),
          enabled: true,
        },
      ],
    });
    setNewName("");
    setNewDesc("");
    setNewImage("");
  }

  function moveService(idx: number, dir: -1 | 1) {
    const next = [...draft.services];
    const target = idx + dir;
    const current = next[idx];
    const swap = next[target];
    if (!current || !swap) return;
    next[idx] = swap;
    next[target] = current;
    setDraft({ ...draft, services: next });
  }

  function publishServices() {
    const published = publishSiteContent(draft);
    onUpdateStore(
      (prev) => ({ ...prev, draftContent: published, publishedContent: published }),
      "Services catalog published to live website.",
    );
    onLog("content", "Published services catalog", `${draft.services.length} services`);
  }

  return (
    <div className="adm-grid-2">
      <div className="adm-card">
        <div className="adm-card-head">
          <h2>Services ({draft.services.length})</h2>
          <button type="button" className="adm-btn adm-btn-primary" onClick={publishServices}>
            <Globe size={15} /> Save &amp; Publish
          </button>
        </div>
        <div style={{ display: "grid", gap: 12 }}>
          {draft.services.map((svc, idx) => (
            <div
              key={svc.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 14,
                background: svc.enabled ? "#ffffff" : "#f8fafc",
              }}
            >
              <div className="adm-card-head" style={{ marginBottom: 8 }}>
                <strong>{svc.name}</strong>
                <div className="adm-btn-row">
                  <button
                    type="button"
                    className="adm-btn adm-btn-ghost adm-btn-sm"
                    onClick={() => moveService(idx, -1)}
                    disabled={idx === 0}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn-ghost adm-btn-sm"
                    onClick={() => moveService(idx, 1)}
                    disabled={idx === draft.services.length - 1}
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn-outline adm-btn-sm"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        services: draft.services.map((s) =>
                          s.id === svc.id ? { ...s, enabled: !s.enabled } : s,
                        ),
                      })
                    }
                  >
                    {svc.enabled ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        services: draft.services.filter((s) => s.id !== svc.id),
                      })
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <div className="adm-form-grid">
                <label className="adm-field">
                  <span>Description</span>
                  <input
                    value={svc.text}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        services: draft.services.map((s) =>
                          s.id === svc.id ? { ...s, text: e.target.value } : s,
                        ),
                      })
                    }
                  />
                </label>
                <label className="adm-field">
                  <span>Service Image URL</span>
                  <input
                    placeholder="/images/air-freight.jpg"
                    value={svc.image}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        services: draft.services.map((s) =>
                          s.id === svc.id ? { ...s, image: e.target.value } : s,
                        ),
                      })
                    }
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="adm-card">
        <h2>Add New Service</h2>
        <form onSubmit={addService} className="adm-form" style={{ marginTop: 14 }}>
          <label className="adm-field">
            <span>Service Name</span>
            <input
              required
              placeholder="Same-Day Cold Chain"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Description</span>
            <textarea
              required
              rows={3}
              placeholder="Temperature-controlled express logistics for sensitive cargo."
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
          </label>
          <label className="adm-field">
            <span>Service Image URL (optional)</span>
            <input
              placeholder="/images/air-freight.jpg"
              value={newImage}
              onChange={(e) => setNewImage(e.target.value)}
            />
          </label>
          <button type="submit" className="adm-btn adm-btn-primary">
            <Plus size={15} /> Add Service to Draft
          </button>
        </form>
      </div>
    </div>
  );
}

/* ==================== 12. BUSINESS STATISTICS MANAGEMENT ==================== */
export function StatisticsView({
  store,
  settings,
  onUpdateStore,
  onReloadDb,
  onLog,
  onToast,
}: SiteControlProps) {
  const [deliveries, setDeliveries] = useState(settings.deliveries);
  const [customers, setCustomers] = useState(settings.customers);
  const [countries, setCountries] = useState(settings.countries);
  const [destinations, setDestinations] = useState(settings.destinations);
  const [verified, setVerified] = useState(settings.statistics_verified);
  const [useAuto, setUseAuto] = useState(store.publishedContent.useAutoStats);
  const [busy, setBusy] = useState(false);

  async function saveStats(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("company_settings")
      .update({
        deliveries: deliveries.trim(),
        customers: customers.trim(),
        countries: countries.trim(),
        destinations: destinations.trim(),
        statistics_verified: verified,
      })
      .eq("id", 1);

    if (error) {
      onToast(error.message);
    } else {
      const published = publishSiteContent({ ...store.publishedContent, useAutoStats: useAuto });
      onUpdateStore((prev) => ({
        ...prev,
        draftContent: published,
        publishedContent: published,
      }));
      onLog("settings", "Updated homepage statistics", `Deliveries: ${deliveries}, Verified: ${verified}`);
      onToast("Homepage statistics saved to database.");
      await onReloadDb();
    }
    setBusy(false);
  }

  return (
    <div className="adm-card" style={{ maxWidth: 680 }}>
      <h2>Business Statistics Management</h2>
      <p className="adm-card-sub">
        Control the 4 headline figures displayed on the homepage hero.
      </p>
      <form onSubmit={saveStats} className="adm-form" style={{ marginTop: 18 }}>
        <div className="adm-form-grid">
          <label className="adm-field">
            <span>Total Deliveries</span>
            <input required value={deliveries} onChange={(e) => setDeliveries(e.target.value)} />
          </label>
          <label className="adm-field">
            <span>Total Customers</span>
            <input required value={customers} onChange={(e) => setCustomers(e.target.value)} />
          </label>
          <label className="adm-field">
            <span>Countries Served</span>
            <input required value={countries} onChange={(e) => setCountries(e.target.value)} />
          </label>
          <label className="adm-field">
            <span>Delivery Destinations</span>
            <input required value={destinations} onChange={(e) => setDestinations(e.target.value)} />
          </label>
        </div>
        <label className="adm-check">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => setVerified(e.target.checked)}
          />
          Display figures as company-verified (hides illustrative disclaimer)
        </label>
        <label className="adm-check">
          <input type="checkbox" checked={useAuto} onChange={(e) => setUseAuto(e.target.checked)} />
          Prefer automatic database-driven counts when available
        </label>
        <button type="submit" className="adm-btn adm-btn-primary" disabled={busy}>
          <Save size={15} /> Save Statistics
        </button>
      </form>
    </div>
  );
}
