import { useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Menu,
  X,
  Facebook,
  Instagram,
  Linkedin,
  Home,
  Search,
  Briefcase,
  Mail,
} from "lucide-react";
import { Button } from "./ui/button";
import { LanguageSelector } from "./LanguageSelector";
import { useLanguage } from "@/lib/i18n";
import { CONTACT_EMAIL, CONTACT_PHONE } from "@/lib/opus";
export function BrandLoader({
  label = "Loading…",
  light = false,
}: {
  label?: string;
  light?: boolean;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        background: light ? "#f5f6f8" : "var(--background, #1c1e22)",
        color: light ? "#17191b" : "#ffffff",
        padding: 24,
      }}
      role="status"
      aria-live="polite"
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <svg
          style={{ width: 48, height: 36, color: "#e52b32" }}
          viewBox="0 0 65 50"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5 23 41 5 59 10 31 23 49 25 27 38 8 35 30 24Z" />
          <path d="m0 29 15 1 13 7-13 7Z" />
          <path d="m38 36 22-12 5 4-23 13Z" />
        </svg>
        <div style={{ lineHeight: 1 }}>
          <strong
            style={{
              display: "block",
              fontFamily: '"Barlow Condensed", Arial, sans-serif',
              fontSize: 32,
              letterSpacing: "0.02em",
            }}
          >
            OPUS<span style={{ color: "#e52b32" }}>.</span>
          </strong>
          <small
            style={{
              display: "block",
              fontSize: 10,
              letterSpacing: "0.22em",
              opacity: 0.72,
              marginTop: 3,
            }}
          >
            EXPRESS DELIVERY
          </small>
        </div>
      </div>
      <p style={{ margin: 0, fontSize: 13, opacity: 0.75 }}>{label}</p>
    </div>
  );
}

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
  { to: "/", key: "nav.home" },
  { to: "/about", key: "nav.about" },
  { to: "/services", key: "nav.services" },
  { to: "/contact", key: "nav.contact" },
] as const;
export function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { t } = useLanguage();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="flex items-center gap-3">
          <LanguageSelector />
          <Logo />
          {pathname !== "/" && (
            <div className="flex items-center gap-1 ml-2" aria-label="History navigation">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Go back"
                title="Back"
                onClick={() => window.history.back()}
              >
                <ArrowLeft size={16} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Go forward"
                title="Forward"
                onClick={() => window.history.forward()}
              >
                <ArrowRight size={16} />
              </Button>
            </div>
          )}
        </div>
        <nav className="desktop-nav" aria-label="Main navigation">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-link ${pathname === item.to ? "active" : ""}`}
            >
              {t(item.key)}
            </Link>
          ))}
          <Button asChild variant="delivery" className="track-nav">
            <Link to="/track">
              {t("nav.trackParcel")}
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
              {t(item.key)}
            </Link>
          ))}
          <Button asChild variant="delivery">
            <Link to="/track" onClick={() => setOpen(false)}>
              {t("nav.trackParcel")}
              <ArrowRight />
            </Link>
          </Button>
        </nav>
      )}
    </header>
  );
}
export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-about">
            <Logo />
            <p>{t("footer.tagline")}</p>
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
            <h3>{t("footer.quickLinks")}</h3>
            <ul>
              {nav.map((n) => (
                <li key={n.to}>
                  <Link to={n.to}>{t(n.key)}</Link>
                </li>
              ))}
              <li>
                <Link to="/track">{t("footer.trackYourParcel")}</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>{t("footer.ourServices")}</h3>
            <ul>
              <li>
                <Link to="/services">{t("services.intl")}</Link>
              </li>
              <li>
                <Link to="/services">{t("services.domestic")}</Link>
              </li>
              <li>
                <Link to="/services">{t("services.air")}</Link>
              </li>
              <li>
                <Link to="/services">{t("services.express")}</Link>
              </li>
              <li>
                <Link to="/services">{t("services.cargo")}</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3>{t("footer.stayConnected")}</h3>
            <p>
              {t("footer.shipmentInMind")}
              <br />
              {t("footer.teamHere")}
            </p>
            <p style={{ marginTop: 10, fontSize: 13 }}>
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              <br />
              <a href={`tel:${CONTACT_PHONE.replace(/\s+/g, "")}`}>{CONTACT_PHONE}</a>
            </p>
            <Button asChild variant="link" className="p-0 mt-4">
              <Link to="/contact">
                {t("footer.getInTouch")}
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} OPUS EXPRESS DELIVERY. {t("footer.rights")}</span>
        </div>
      </div>
    </footer>
  );
}

export function MobileBottomBar() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const items = [
    { to: "/", label: t("nav.home"), icon: Home },
    { to: "/track", label: t("nav.trackShort"), icon: Search },
    { to: "/services", label: t("nav.services"), icon: Briefcase },
    { to: "/contact", label: t("nav.contact"), icon: Mail },
  ] as const;
  return (
    <nav className="mobile-bottom-bar" aria-label="Quick mobile navigation">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className={pathname === item.to ? "active" : ""}
        >
          <item.icon size={18} aria-hidden="true" />
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
