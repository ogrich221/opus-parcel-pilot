import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Globe2,
  Truck,
  Plane,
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
export function AboutSection() {
  return (
    <section className="section">
      <div className="container about-layout">
        <img
          className="about-photo"
          src={warehouse.url}
          alt="Modern logistics warehouse with a white delivery van"
          loading="lazy"
        />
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
                value: settings.email || "Email details coming soon",
                href: settings.email ? `mailto:${settings.email}` : "",
              },
              {
                icon: Phone,
                label: "Call us",
                value: settings.phone || "Phone details coming soon",
                href: settings.phone ? `tel:${settings.phone}` : "",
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
