import { describe, it, expect } from "vitest";
import { trackingSchema, inquirySchema } from "@/lib/opus";
describe("Tracking validation", () => {
  it("rejects empty tracking codes", () => {
    expect(trackingSchema.safeParse("").success).toBe(false);
  });
  it("accepts the exact shipment code after normalization", () => {
    expect(trackingSchema.parse(" opus-12345678 ")).toBe("OPUS-12345678");
  });
  it("rejects malformed codes before querying shipment records", () => {
    expect(trackingSchema.safeParse("OPUS/12345678").success).toBe(false);
  });
});
describe("Contact validation", () => {
  it("rejects an invalid email", () => {
    expect(
      inquirySchema.safeParse({
        name: "Alex Smith",
        email: "not-an-email",
        message: "Please arrange my collection.",
        kind: "contact",
      }).success,
    ).toBe(false);
  });
  it("requires a meaningful message", () => {
    expect(
      inquirySchema.safeParse({
        name: "Alex Smith",
        email: "alex@example.com",
        message: "Hi",
        kind: "support",
      }).success,
    ).toBe(false);
  });
  it("accepts a valid support request", () => {
    expect(
      inquirySchema.parse({
        name: "Alex Smith",
        email: "alex@example.com",
        message: "Please check my delivery status.",
        kind: "support",
      }).kind,
    ).toBe("support");
  });
});
