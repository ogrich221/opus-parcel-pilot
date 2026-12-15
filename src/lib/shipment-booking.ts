import { z } from "zod";

export const contactDetailsSchema = z.object({
  name: z.string().trim().min(2, "Full name is required.").max(100),
  email: z.email("A valid email address is required.").max(254),
  phone: z.string().trim().min(3, "Contact phone number is required.").max(50),
  address: z.string().trim().min(5, "Full address is required.").max(500),
});
export type ShipmentContact = z.infer<typeof contactDetailsSchema>;
export const emptyContact: ShipmentContact = { name: "", email: "", phone: "", address: "" };
export const bookingDetailsSchema = z.object({
  sender: contactDetailsSchema,
  receiver: contactDetailsSchema,
  weight: z.number().positive("Package weight must be greater than zero.").max(1000000),
  fragile: z.boolean({ error: "Choose whether the package is fragile." }),
});
