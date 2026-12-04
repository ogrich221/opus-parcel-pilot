import { useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, Menu, X, MessageCircle, Facebook, Instagram, Linkedin } from "lucide-react";
import { Button } from "./ui/button";
import { InquiryForm } from "./opus-forms";
export function Logo() {
  return (
    <Link to="/" className="brand" aria-label="OPUS EXPRESS DELIVERY home">
      <svg className="brand-mark" viewBox="0 0 65 50" fill="currentColor" aria-hidden="true">
        <path d="M5 23 41 5 59 10 31 23 49 25 27 38 8 35 30 24Z" />
        <path d="m0 29 15 1 13 7-13 7Z" />
        <path d="m38 36 22-12 5 4-23 13Z" />
      </svg>
      <span className="brand-copy">
        <span className="brand-name">
          OPUS<span className="text-primary">.</span>
        </span>
        <span className="brand-tag">EXPRESS DELIVERY</span>
      </span>
    </Link>
  );
}
const nav = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About Us" },
  { to: "/services", label: "Services" },
  { to: "/contact", label: "Contact Us" },
] as const;
export function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />
        <nav className="desktop-nav" aria-label="Main navigation">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-link ${pathname === item.to ? "active" : ""}`}
            >
              {item.label}
            </Link>
          ))}
          <Button asChild variant="delivery" className="track-nav">
            <Link to="/track">
              Track Parcel
              <ArrowRight />
            </Link>
          </Button>
        </nav>
        <Button
          className="menu-toggle"
          variant="ghost"
          size="icon"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>
      {open && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={pathname === item.to ? "text-primary" : ""}
            >
              {item.label}
            </Link>
          ))}
          <Button asChild variant="delivery">
            <Link to="/track" onClick={() => setOpen(false)}>
              Track Parcel
              <ArrowRight />
            </Link>
          </Button>
        </nav>
      )}
    </header>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-about">
            <Logo />
            <p>
              Bringing people and businesses closer. Reliable parcel delivery and logistics, across
              the world.
            </p>
            <div className="social-links">
              <Link to="/contact" aria-label="Enquire about Facebook">
                <Facebook />
              </Link>
              <Link to="/contact" aria-label="Enquire about Instagram">
                <Instagram />
              </Link>
              <Link to="/contact" aria-label="Enquire about LinkedIn">
                <Linkedin />
              </Link>
            </div>
          </div>
          <div>
            <h3>Quick links</h3>
            <ul>
              {nav.map((n) => (
                <li key={n.to}>
                  <Link to={n.to}>{n.label}</Link>
                </li>
              ))}
              <li>
                <Link to="/track">Track your parcel</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>Our services</h3>
            <ul>
              <li>
                <Link to="/services">International delivery</Link>
              </li>
              <li>
                <Link to="/services">Domestic courier</Link>
              </li>
              <li>
                <Link to="/services">Air freight</Link>
              </li>
              <li>
                <Link to="/services">Express shipping</Link>
              </li>
              <li>
                <Link to="/services">Cargo transportation</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>Let's stay connected</h3>
            <p>
              Have a shipment in mind?
              <br />
              Our team is here to help.
            </p>
            <Button asChild variant="link" className="p-0 mt-4">
              <Link to="/contact">
                Get in touch
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} OPUS EXPRESS DELIVERY. All rights reserved.</span>
          <Link to="/admin">Staff access</Link>
        </div>
      </div>
    </footer>
  );
}
export function SupportChat() {
  const [open, setOpen] = useState(false);
  const [greeting, setGreeting] = useState(true);
  const [topic, setTopic] = useState("");
  return (
    <div className="chat-widget">
      {open ? (
        <section className="chat-panel" aria-label="Customer support">
          <div className="chat-header">
            <div>
              <strong>OPUS Customer Support</strong>
              <small>Let’s get your shipment moving</small>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close support chat"
              onClick={() => setOpen(false)}
            >
              <X />
            </Button>
          </div>
          <div className="chat-body">
            <p className="chat-welcome">
              {topic === "more"
                ? "We can help with international parcels, express shipping, air freight, and collection. Tell us what you need."
                : "Hi! Welcome to OPUS EXPRESS DELIVERY. Leave your question and email so our team can follow up."}
            </p>
            <InquiryForm support />
          </div>
        </section>
      ) : (
        greeting && (
          <div className="chat-greeting">
            <Button
              className="close-greeting"
              variant="ghost"
              size="icon"
              aria-label="Dismiss greeting"
              onClick={() => setGreeting(false)}
            >
              <X size={12} />
            </Button>
            <p>👋 Hi! How can we help?</p>
            <div className="chat-quick">
              <Button
                variant="outline"
                onClick={() => {
                  setTopic("question");
                  setOpen(true);
                }}
              >
                I have a question
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setTopic("more");
                  setOpen(true);
                }}
              >
                Tell me more
              </Button>
            </div>
          </div>
        )
      )}
      <Button
        variant="support"
        className="chat-launcher"
        aria-label={open ? "Close customer support" : "Open customer support"}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <MessageCircle />}
      </Button>
    </div>
  );
}
