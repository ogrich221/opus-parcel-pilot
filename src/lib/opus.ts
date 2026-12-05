import { z } from "zod";
export const trackingSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{8,40}$/, "Enter a valid tracking code (8–40 letters, numbers, or hyphens).");
export const inquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  message: z.string().trim().min(10).max(3000),
  kind: z.enum(["contact", "support"]),
});
export const CONTACT_EMAIL = "contactsupport@opusexpresssdelivery.click";
export const CONTACT_PHONE = "+1 000 OEDS";

export const defaultSettings = {
  id: 1,
  email: CONTACT_EMAIL,
  phone: CONTACT_PHONE,
  address: "",
  deliveries: "983K+",
  customers: "87K+",
  countries: "97",
  destinations: "678K+",
  statistics_verified: false,
};
export const services = [
  {
    name: "International Parcel Delivery",
    text: "Across borders. Closer to you. Dependable parcel delivery for your worldwide connections.",
    icon: "globe",
  },
  {
    name: "Domestic Courier Services",
    text: "Local expertise, personal care. Door-to-door delivery for your everyday essentials.",
    icon: "truck",
  },
  {
    name: "Air Freight",
    text: "When time matters. Efficient air transportation for your international cargo.",
    icon: "plane",
  },
  {
    name: "Express Shipping",
    text: "Your priorities, delivered. Time-sensitive shipping with attentive coordination.",
    icon: "clock",
  },
  {
    name: "Cargo Transportation",
    text: "Moving your business forward. Carefully managed freight and cargo solutions.",
    icon: "box",
  },
  {
    name: "Package Collection & Delivery",
    text: "From your doorstep to theirs. Convenient collection and reliable final-mile delivery.",
    icon: "package",
  },
];
export function pageHead(title: string, description: string, image?: string) {
  return {
    meta: [
      { title: `${title} | OPUS EXPRESS DELIVERY` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | OPUS EXPRESS DELIVERY` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(image
        ? [
            { property: "og:image", content: image },
            { name: "twitter:image", content: image },
          ]
        : []),
    ],
  };
}
