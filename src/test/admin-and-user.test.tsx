import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { ReactNode } from "react";
import { getRouter } from "@/router";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    Link: ({
      to,
      children,
      className,
    }: {
      to: string;
      children: ReactNode;
      className?: string;
    }) => (
      <a href={to} className={className}>
        {children}
      </a>
    ),
  };
});
import { trackingSchema } from "@/lib/opus";
import {
  generateTrackingCode,
  generateCustomerCode,
  generatePaymentReference,
  publishSiteContent,
  loadPublishedSiteContent,
  defaultSiteContent,
  saveAdminStore,
  defaultAdminStore,
  SHIPMENT_STATUSES,
} from "@/lib/admin-store";
import { ShipmentTrackingView } from "@/components/ShipmentTrackingView";
import { AdminLogin } from "@/components/admin/AdminLogin";

describe("Public routes and navigation", () => {
  it("resolves all public and admin routes without 404", () => {
    const router = getRouter();
    for (const path of ["/", "/about", "/services", "/track", "/contact", "/admin", "/reset-password"]) {
      const matches = router.matchRoutes(path, {});
      expect(matches.length).toBeGreaterThan(0);
    }
  });
});

describe("Live ShipmentTrackingView (Map, Satellite, 360, Arrival %, Payments)", () => {
  it("renders arrival percentage, payment options, and switches map/satellite/360 views", () => {
    saveAdminStore({
      ...defaultAdminStore,
      shipmentMeta: {
        "OPUS-LIVE1234": {
          arrivalPercentage: 78,
          paymentMethods: ["Bank Transfer", "Card Payment"],
          paymentNote: "Payable upon customs release",
        },
      },
      trackingEvents: [
        {
          id: "ev-1",
          trackingCode: "OPUS-LIVE1234",
          status: "In Transit",
          location: "Frankfurt Air Hub",
          date: "2026-12-04",
          time: "10:30",
          note: "Cleared export scan",
        },
      ],
    });

    render(
      <ShipmentTrackingView
        shipment={{
          tracking_code: "OPUS-LIVE1234",
          origin: "London, UK",
          destination: "New York, USA",
          current_location: "Frankfurt Air Hub",
          status: "In Transit",
          estimated_delivery: "2026-12-06",
          updated_at: "2026-12-04T10:30:00Z",
        }}
      />,
    );

    expect(screen.getByText("78%")).toBeInTheDocument();
    expect(screen.getByText("Shipment arrival: 78%")).toBeInTheDocument();
    expect(screen.getByText(/Bank Transfer · Card Payment/)).toBeInTheDocument();

    const satBtn = screen.getByRole("tab", { name: /Satellite View/i });
    fireEvent.click(satBtn);
    expect(satBtn).toHaveAttribute("aria-selected", "true");

    const view360Btn = screen.getByRole("tab", { name: /360° View/i });
    fireEvent.click(view360Btn);
    expect(view360Btn).toHaveAttribute("aria-selected", "true");
  });
});

describe("Admin store generators and CMS publishing", () => {
  it("generates valid tracking codes, customer codes, and payment references", () => {
    const code = generateTrackingCode();
    expect(trackingSchema.safeParse(code).success).toBe(true);
    expect(generateCustomerCode()).toMatch(/^CUST-\d{6}$/);
    expect(generatePaymentReference()).toMatch(/^PAY-\d{8}$/);
    expect(SHIPMENT_STATUSES.length).toBe(11);
  });

  it("publishes website content changes to live config storage", () => {
    const updated = publishSiteContent({
      ...defaultSiteContent,
      announcement: "Express Air & Motorcycle Fleet Active",
    });
    expect(updated.publishedAt).toBeTruthy();
    const loaded = loadPublishedSiteContent();
    expect(loaded.announcement).toBe("Express Air & Motorcycle Fleet Active");
  });
});

describe("AdminLogin & Solo Admin Registration (no Lovable watermark)", () => {
  it("renders login and solo admin registration without Lovable branding", () => {
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);
    const onMagicLink = vi.fn().mockResolvedValue(undefined);
    const onRetryCheck = vi.fn().mockResolvedValue(undefined);
    const onResetPassword = vi.fn().mockResolvedValue(undefined);
    const onOAuth = vi.fn().mockResolvedValue(undefined);
    const onSignOut = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminLogin
        busy={false}
        message=""
        onLogin={onLogin}
        onRegister={onRegister}
        onMagicLink={onMagicLink}
        onRetryCheck={onRetryCheck}
        onResetPassword={onResetPassword}
        onOAuth={onOAuth}
        onSignOut={onSignOut}
      />,
    );

    expect(screen.queryByText(/^Lovable$/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Email Magic Link/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Google$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^GitHub$/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Solo Admin Registration/i }));
    expect(screen.getByText("Register Solo Admin Account")).toBeInTheDocument();
  });
});
