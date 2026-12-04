import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrackingForm } from "@/components/opus-forms";
import {
  AboutSection,
  AssuranceBand,
  ServicesSection,
  WhySection,
  StepsSection,
  TrackSection,
  ContactSection,
} from "@/components/opus-sections";
import { getSettings } from "@/lib/opus.functions";
import { pageHead } from "@/lib/opus";
import warehouse from "@/assets/opus-warehouse.asset.json";
import air from "@/assets/opus-air.asset.json";
import port from "@/assets/opus-port.asset.json";
import global from "@/assets/opus-global.asset.json";
const settingsOptions = queryOptions({
  queryKey: ["company-settings"],
  queryFn: () => getSettings(),
  staleTime: 60000,
});
export const Route = createFileRoute("/")({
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
    intro: "Delivering and Sending Parcels",
    headline: "QUICKLY AND EASILY",
    image: warehouse.url,
    text: "Reliable parcel delivery. Seamless international shipping. We connect people and businesses across the world with secure transportation and dependable service. Your package matters to us — from the first mile to the last.",
  },
  {
    intro: "Your Trusted Global Logistics Partner",
    headline: "SAFE AND SECURE DELIVERY",
    image: air.url,
    text: "Important shipments deserve exceptional care. Our professional logistics team coordinates every journey with secure handling, considered routes, and attention to the details that matter.",
  },
  {
    intro: "Connecting Businesses Worldwide",
    headline: "FAST AND RELIABLE SHIPPING",
    image: port.url,
    text: "Bring your business closer to the world. From international parcels to commercial cargo, our transportation solutions keep your connections moving with confidence.",
  },
];
function Home() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const { data: settings } = useSuspenseQuery(settingsOptions);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActive((a) => (a + 1) % slides.length), 9000);
    return () => clearInterval(timer);
  }, [paused]);
  const slide = slides[active] ?? slides[0];
  if (!slide) return null;
  return (
    <main>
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
          alt={
            active === 0
              ? "International logistics warehouse and white delivery van"
              : active === 1
                ? "Air freight terminal at dusk"
                : "International shipping container port"
          }
          fetchPriority="high"
        />
        <div className="container hero-layout">
          <div className="hero-copy">
            <p className="hero-intro">{slide.intro}</p>
            <h1>{slide.headline}</h1>
            <p className="hero-description">{slide.text}</p>
            <TrackingForm />
            <div className="hero-stats">
              {[
                { value: settings.deliveries, label: "Deliveries" },
                { value: settings.customers, label: "Customers" },
                { value: settings.countries, label: "Countries" },
                { value: settings.destinations, label: "Destinations" },
              ].map((s) => (
                <div className="stat" key={s.label}>
                  <strong>{s.value}</strong>
                  <span className="stat-dot" />
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            {!settings.statistics_verified && (
              <p className="stats-disclaimer">
                Illustrative figures · pending company verification
              </p>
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
            <span className="hero-bottom-label">YOUR WORLD. DELIVERED.</span>
            <div className="slide-dots" aria-label="Choose slide">
              {slides.map((s, i) => (
                <Button
                  key={s.headline}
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
              DISCOVER MORE
              <ArrowDown size={15} />
            </a>
          </div>
        </div>
      </section>
      <div id="delivery-services">
        <AssuranceBand />
      </div>
      <AboutSection />
      <ServicesSection />
      <WhySection />
      <StepsSection />
      <TrackSection />
      <ContactSection settings={settings} />
    </main>
  );
}
