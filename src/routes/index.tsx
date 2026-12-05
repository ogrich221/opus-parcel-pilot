import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrackingForm } from "@/components/opus-forms";
import { CustomerAccountModal } from "@/components/CustomerAccountModal";
import {
  AboutSection,
  AssuranceBand,
  FreightShowcaseSection,
  ServicesSection,
  WhySection,
  StepsSection,
  TrackSection,
  ContactSection,
} from "@/components/opus-sections";
import { getSettings } from "@/lib/opus.functions";
import { pageHead } from "@/lib/opus";
import { useLanguage } from "@/lib/i18n";
import {
  defaultSiteContent,
  loadPublishedSiteContent,
  type SiteContentConfig,
} from "@/lib/admin-store";
import warehouse from "@/assets/opus-warehouse.asset.json";
import global from "@/assets/opus-global.asset.json";
const settingsOptions = queryOptions({
  queryKey: ["company-settings"],
  queryFn: () => getSettings(),
  staleTime: 60000,
});
export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsOptions),
  head: () =>
    pageHead(
      "International courier & logistics",
      "Reliable international parcel delivery, express shipping and logistics. Track your shipment with OPUS EXPRESS DELIVERY.",
    ),
  component: Home,
});
const slides = [
  {
    intro: "Door-to-Door & Fleet Logistics",
    headline: "QUICKLY AND EASILY",
    image: warehouse.url,
    alt: "OPUS logistics warehouse and white delivery van for door-to-door freight",
    text: "Reliable parcel delivery. Seamless international shipping. We connect people and businesses across the world with secure transportation and dependable service. Your package matters to us — from the first mile to the last.",
  },
  {
    intro: "Priority Global Air Cargo",
    headline: "FAST AIR FREIGHT",
    image: "/images/air-freight.jpg",
    alt: "OPUS EXPRESS DELIVERY cargo aircraft on tarmac at dusk",
    text: "Important shipments deserve exceptional speed and care. Our air freight network coordinates every flight with priority tarmac handling, customs support, and end-to-end visibility.",
  },
  {
    intro: "International Maritime Shipping",
    headline: "OCEAN FREIGHT AT SCALE",
    image: "/images/ocean-freight.jpg",
    alt: "OPUS EXPRESS DELIVERY container ship and cargo containers at port",
    text: "Bring your business closer to the world. From consolidated LCL pallets to full 40ft containers, our ocean freight solutions keep global supply chains moving with confidence.",
  },
  {
    intro: "Agile Urban Dispatch",
    headline: "EXPRESS MOTORCYCLE COURIER",
    image: "/images/motorcycle-courier.jpg",
    alt: "OPUS EXPRESS DELIVERY motorcycle courier riding through the city",
    text: "Beat city traffic with dedicated same-day motorcycle couriers—engineered for urgent parcels, legal documents, and rapid door-to-door handoffs.",
  },
];
function Home() {
  const [cms, setCms] = useState<SiteContentConfig>(defaultSiteContent);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<"register" | "login">("register");
  const { data: settings } = useSuspenseQuery(settingsOptions);
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  useEffect(() => {
    const published = loadPublishedSiteContent();
    setCms(published);
    if (published.heroActiveSlide >= 0 && published.heroActiveSlide < published.slides.length) {
      setActive(published.heroActiveSlide);
    }
  }, []);
  const activeSlides = cms.slides.length > 0 ? cms.slides : slides;
  useEffect(() => {
    if (!cms.heroAutoRotate || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = setInterval(() => setActive((a) => (a + 1) % activeSlides.length), 9000);
    return () => clearInterval(timer);
  }, [paused, cms.heroAutoRotate, activeSlides.length]);
  const slide = activeSlides[active] ?? activeSlides[0];
  if (!slide) return null;
  return (
    <main>
      {cms.announcement && (
        <div
          style={{
            background: "var(--primary)",
            color: "#ffffff",
            textAlign: "center",
            padding: "8px 16px",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {cms.announcement}
        </div>
      )}
      {cms.heroVisible && (
        <section
          className="hero"
          aria-label="International delivery"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
          }}
        >
        <img
          key={slide.image}
          className="hero-bg"
          src={slide.image}
          alt={slide.alt}
          fetchPriority="high"
        />
        <div className="container hero-layout">
          <div className="hero-copy">
            <p className="hero-intro">
              {active === 0 && language !== "en" ? t("hero.intro") : slide.intro}
            </p>
            <h1>{active === 0 && language !== "en" ? t("hero.headline") : slide.headline}</h1>
            <p className="hero-description">
              {active === 0 && language !== "en" ? t("hero.text") : slide.text}
            </p>
            <TrackingForm />
            <div className="hero-account-cta">
              <Button
                type="button"
                variant="outline"
                className="create-account-btn"
                onClick={() => {
                  setAccountTab("register");
                  setAccountOpen(true);
                }}
              >
                <UserPlus size={16} />
                Create an Account
              </Button>
              <button
                type="button"
                className="hero-signin-link"
                onClick={() => {
                  setAccountTab("login");
                  setAccountOpen(true);
                }}
              >
                Already registered? Sign In
              </button>
            </div>
            <div className="hero-stats">
              {[
                { value: settings.deliveries, label: t("stats.deliveries") },
                { value: settings.customers, label: t("stats.customers") },
                { value: settings.countries, label: t("stats.countries") },
                { value: settings.destinations, label: t("stats.destinations") },
              ].map((s) => (
                <div className="stat" key={s.label}>
                  <strong>{s.value}</strong>
                  <span className="stat-dot" />
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            {!settings.statistics_verified && (
              <p className="stats-disclaimer">{t("stats.disclaimer")}</p>
            )}
          </div>
          <div className="hero-graphic">
            <img
              src={global.url}
              alt="White passenger airplane above a blue and green globe surrounded by shipping parcels"
            />
          </div>
        </div>
        <div className="hero-bottom">
          <div className="container">
            <span className="hero-bottom-label">{t("hero.bottomLabel")}</span>
            <div className="slide-dots" aria-label="Choose slide">
              {activeSlides.map((s, i) => (
                <Button
                  key={s.headline + i}
                  variant="ghost"
                  size="icon"
                  aria-label={`Show slide ${i + 1}`}
                  aria-pressed={active === i}
                  className={active === i ? "selected" : ""}
                  onClick={() => setActive(i)}
                />
              ))}
            </div>
            <a className="scroll-down" href="#delivery-services">
              {t("hero.discoverMore")}
              <ArrowDown size={15} />
            </a>
          </div>
        </div>
      </section>
      )}
      <div id="delivery-services">
        <AssuranceBand />
      </div>
      <AboutSection />
      <FreightShowcaseSection />
      <ServicesSection />
      <WhySection />
      <StepsSection />
      <TrackSection />
      <ContactSection settings={settings} />
      <CustomerAccountModal
        open={accountOpen}
        initialTab={accountTab}
        onClose={() => setAccountOpen(false)}
        onAuthenticated={() => void navigate({ to: "/profile" })}
      />
    </main>
  );
}
