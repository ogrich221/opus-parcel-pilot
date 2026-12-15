import { describe, expect, it } from "vitest";
import { bookingDetailsSchema, emptyContact } from "@/lib/shipment-booking";
const contact = {
  name: "Alex Sender",
  email: "alex@example.com",
  phone: "+44 123456789",
  address: "12 Test Street, London",
};
const valid = { sender: contact, receiver: contact, weight: 2.5, fragile: false };
describe("shipment booking requirements", () => {
  it("requires sender contact details", () =>
    expect(bookingDetailsSchema.safeParse({ ...valid, sender: emptyContact }).success).toBe(false));
  it("requires receiver contact details", () =>
    expect(bookingDetailsSchema.safeParse({ ...valid, receiver: emptyContact }).success).toBe(
      false,
    ));
  it("requires positive package weight", () => {
    expect(bookingDetailsSchema.safeParse({ ...valid, weight: 0 }).success).toBe(false);
    expect(bookingDetailsSchema.safeParse({ ...valid, weight: -1 }).success).toBe(false);
    expect(bookingDetailsSchema.parse(valid).weight).toBe(2.5);
  });
  it("requires an explicit fragile or non-fragile choice", () => {
    expect(bookingDetailsSchema.safeParse({ ...valid, fragile: undefined }).success).toBe(false);
    expect(bookingDetailsSchema.parse(valid).fragile).toBe(false);
    expect(bookingDetailsSchema.parse({ ...valid, fragile: true }).fragile).toBe(true);
  });
});
