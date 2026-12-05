import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Globe2,
  Truck,
  Plane,
  Ship,
  Bike,
  Home as HomeIcon,
  Clock3,
  Boxes,
  Package,
  ShieldCheck,
  Check,
  MapPin,
  Mail,
  Phone,
  Headphones,
  Route,
  PackageCheck,
} from "lucide-react";
import { Button } from "./ui/button";
import { InquiryForm, TrackingForm } from "./opus-forms";
import { services, defaultSettings } from "@/lib/opus";
import warehouse from "@/assets/opus-warehouse.asset.json";
import type { Database } from "@/integrations/supabase/types";
export type Settings = Database["public"]["Tables"]["company_settings"]["Row"];
export function AssuranceBand() {
  return (
    <div className="assurance-band">
      <div className="container assurance-inner">
        {[
          {
            icon: Globe2,
            title: "Worldwide connections",
            text: "Across borders. Beyond expectations.",
          },
          {
            icon: ShieldCheck,
            title: "Handled with care",
            text: "Your parcel, our responsibility.",
          },
          {
            icon: Headphones,
            title: "People you can count on",
            text: "Support for every step of your journey.",
          },
        ].map((item) => (
          <div className="assurance-item" key={item.title}>
            <item.icon />
            <div>
              <strong>{item.title}</strong>
              <span>{item.text}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export function BrandStamp() {
  return (
    <span className="brand-stamp" aria-hidden="true">
      <svg className="brand-stamp-mark" viewBox="0 0 65 50" fill="currentColor">
        <path d="M5 23 41 5 59 10 31 23 49 25 27 38 8 35 30 24Z" />
        <path d="m0 29 15 1 13 7-13 7Z" />
        <path d="m38 36 22-12 5 4-23 13Z" />
      </svg>
      <span className="brand-stamp-text">
        OPUS<span>.</span>
        <small>EXPRESS DELIVERY</small>
      </span>
    </span>
  );
}
export function AboutSection() {
  return (
    <section className="section">
      <div className="container about-layout">
        <div className="about-media">
          <img
            className="about-photo"
            src={warehouse.url}
            alt="Modern OPUS logistics warehouse with a white delivery van"
            loading="lazy"
          />
          <BrandStamp />
        </div>
        <div className="about-content">
          <p className="eyebrow">A world of possibilities</p>
          <h2>
            More than a parcel.
            <br />A promise delivered.
          </h2>
          <p className="section-text">
            Behind every package is something that matters. A business opportunity. A thoughtful
            gift. A connection across continents. At OPUS EXPRESS DELIVERY, we treat every shipment
            with the care it deserves.
          </p>
          <p className="section-text">
            We bring together professional logistics management, secure transportation, and personal
            service to move your world forward.
          </p>
          <div className="about-points">
            <span>
              <Check />
              Secure transportation
            </span>
            <span>
              <Check />
              Global connections
            </span>
            <span>
              <Check />
              Dependable delivery
            </span>
            <span>
              <Check />
              Personal support
            </span>
          </div>
          <Button asChild variant="delivery">
            <Link to="/about">
              Discover OPUS
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
const icons = {
  globe: Globe2,
  truck: Truck,
  plane: Plane,
  clock: Clock3,
  box: Boxes,
  package: Package,
};
const freightModes = [
  {
    icon: Plane,
    tag: "24–72h Global Air",
    title: "Air Freight",
    image: "/images/air-freight.jpg",
    alt: "OPUS EXPRESS DELIVERY cargo aircraft being loaded on an airport tarmac at dusk",
    showLogoOverlay: false,
    description:
      "Time-critical international air cargo connecting major aviation hubs with priority tarmac handling, customs coordination, and temperature-sensitive care.",
    highlights: [
      "Priority airport-to-airport & charter capacity",
      "Expedited customs clearance & airway bill handling",
      "Real-time flight milestone updates",
    ],
  },
  {
    icon: Ship,
    tag: "FCL & LCL Maritime",
    title: "Ocean Freight",
    image: "/images/ocean-freight.jpg",
    alt: "OPUS EXPRESS DELIVERY shipping containers being loaded onto a cargo vessel at port",
    showLogoOverlay: false,
    description:
      "Cost-effective maritime shipping for commercial cargo and bulk consignments, offering full-container (FCL) and consolidated (LCL) routes worldwide.",
    highlights: [
      "20ft & 40ft container and palletized LCL options",
      "Deep-water port consolidation & inland drayage",
      "Dedicated documentation & port release support",
    ],
  },
  {
    icon: Bike,
    tag: "Same-Day Metro",
    title: "Motorcycle Express Courier",
    image: "/images/motorcycle-courier.jpg",
    alt: "OPUS EXPRESS DELIVERY motorcycle courier riding through the city at dusk",
    showLogoOverlay: false,
    description:
      "Agile citywide dispatch engineered to beat urban congestion—ideal for urgent documents, high-value parcels, and same-day local deliveries.",
    highlights: [
      "Rapid point-to-point urban pickup & drop-off",
      "Weatherproof, lockable insulated cargo box",
      "Direct sender-to-recipient handoff",
    ],
  },
  {
    icon: HomeIcon,
    tag: "First to Last Mile",
    title: "Door-to-Door Delivery Freight",
    image: warehouse.url,
    alt: "OPUS EXPRESS DELIVERY fleet van and logistics hub for door-to-door freight",
    showLogoOverlay: true,
    description:
      "Complete end-to-end collection from your doorstep or loading bay straight to your recipient’s address—combining fleet vans, hub sorting, and signature proof.",
    highlights: [
      "Scheduled doorstep & warehouse collection",
      "Unified road, air, and last-mile van network",
      "Verified proof of delivery at the recipient’s door",
    ],
  },
] as const;

export function FreightShowcaseSection() {
  return (
    <section className="section alt" aria-label="Freight and delivery modes">
      <div className="container">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Multi-modal fleet</p>
            <h2>
              Air, Ocean, Motorcycle &amp;
              <br />
              Door-to-Door Freight.
            </h2>
          </div>
          <p className="section-text">
            Every route, every vehicle class, and every mile coordinated under one OPUS EXPRESS
            DELIVERY standard.
          </p>
        </div>
        <div className="freight-grid">
          {freightModes.map((mode) => (
            <article className="freight-card" key={mode.title}>
              <div className="freight-media">
                <img src={mode.image} alt={mode.alt} loading="lazy" />
                <span className="freight-badge">
                  <mode.icon size={14} aria-hidden="true" />
                  {mode.tag}
                </span>
                {mode.showLogoOverlay && <BrandStamp />}
              </div>
              <div className="freight-body">
                <h3>{mode.title}</h3>
                <p>{mode.description}</p>
                <ul className="freight-list">
                  {mode.highlights.map((item) => (
                    <li key={item}>
                      <Check size={15} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Link className="freight-link" to="/contact">
                  Request {mode.title.toLowerCase()} quote
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
export function ServicesSection() {
  return (
    <section className="section alt">
      <div className="container">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Our services</p>
            <h2>
              The right delivery.
              <br />
              For every destination.
            </h2>
          </div>
          <p className="section-text">
            From a single parcel to your next big shipment, we keep you connected.
          </p>
        </div>
        <div className="service-grid">
          {services.map((service) => {
            const Icon = icons[service.icon as keyof typeof icons];
            return (
              <article className="service-card" key={service.name}>
                <Icon className="service-icon" />
                <h3>{service.name}</h3>
                <p>{service.text}</p>
                <Link to="/contact">
                  Enquire about this service
                  <ArrowRight />
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
export function WhySection() {
  const reasons = [
    {
      icon: Clock3,
      name: "Fast & reliable delivery",
      text: "Considered routes and attentive coordination.",
    },
    {
      icon: ShieldCheck,
      name: "Secure package handling",
      text: "Professional care from collection to delivery.",
    },
    {
      icon: Globe2,
      name: "Global shipping network",
      text: "Connecting people and businesses worldwide.",
    },
    {
      icon: Headphones,
      name: "Professional support",
      text: "Real people who care about your shipment.",
    },
    {
      icon: PackageCheck,
      name: "Shipment tracking",
      text: "See the latest recorded progress of your parcel.",
    },
    {
      icon: Route,
      name: "Expert logistics management",
      text: "The details handled, so you can focus ahead.",
    },
  ];
  return (
    <section className="section">
      <div className="container">
        <p className="eyebrow">The OPUS difference</p>
        <h2>Confidence in every delivery.</h2>
        <div className="why-grid">
          {reasons.map((r) => (
            <div className="why-item" key={r.name}>
              <r.icon />
              <div>
                <h3>{r.name}</h3>
                <p>{r.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function StepsSection() {
  return (
    <section className="section alt">
      <div className="container">
        <p className="eyebrow">How it works</p>
        <h2>From your door. To their world.</h2>
        <div className="steps">
          {[
            {
              name: "Book your shipment",
              text: "Tell us where it needs to go. We’ll help you find the right service.",
            },
            {
              name: "Package collection",
              text: "Your parcel is collected and prepared for a safe journey.",
            },
            {
              name: "Shipment transportation",
              text: "Our team coordinates your shipment through its delivery route.",
            },
            {
              name: "Successful delivery",
              text: "Your package arrives at its destination, handled with care.",
            },
          ].map((s, i) => (
            <div className="step" key={s.name}>
              <div className="step-number">
                0{i + 1}
                <span className="text-muted-foreground">.</span>
              </div>
              <h3>{s.name}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
export function TrackSection() {
  return (
    <section className="section tracking-section">
      <div className="container">
        <p className="eyebrow">Always connected</p>
        <h2>Where is your shipment?</h2>
        <p className="section-text">Your next update is just a tracking code away.</p>
        <TrackingForm />
      </div>
    </section>
  );
}
export function ContactSection({ settings = defaultSettings }: { settings?: Settings }) {
  return (
    <section className="section alt">
      <div className="container contact-layout">
        <div>
          <p className="eyebrow">Let's talk</p>
          <h2>
            Every great delivery
            <br />
            starts with a conversation.
          </h2>
          <p className="section-text">
            Need help with a shipment, a delivery question, or a logistics solution? Get in touch
            with our team.
          </p>
          <div className="contact-details">
            {[
              {
                icon: Mail,
                label: "Email us",
                value: settings.email || "contactsupport@opusexpresssdelivery.click",
                href: `mailto:${settings.email || "contactsupport@opusexpresssdelivery.click"}`,
              },
              {
                icon: Phone,
                label: "Call us",
                value: settings.phone || "+1 000 OEDS",
                href: `tel:${(settings.phone || "+1 000 OEDS").replace(/\s+/g, "")}`,
              },
              {
                icon: MapPin,
                label: "Visit us",
                value: settings.address || "Office address coming soon",
                href: "",
              },
            ].map((d) => (
              <div className="contact-detail" key={d.label}>
                <d.icon />
                <div>
                  <small>{d.label}</small>
                  {d.href ? <a href={d.href}>{d.value}</a> : <p>{d.value}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
        <InquiryForm />
      </div>
    </section>
  );
}
export function PageTitle({ title, text }: { title: string; text: string }) {
  return (
    <section className="page-title">
      <div className="container">
        <p className="eyebrow">OPUS EXPRESS DELIVERY</p>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
    </section>
  );
}
