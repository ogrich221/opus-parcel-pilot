import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { defaultSettings, inquirySchema, trackingSchema } from "./opus";
import { ACCOUNT_REG_PREFIX, parseCustomerFromInquiry } from "./admin-store";
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) throw new Error("Service temporarily unavailable.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}
export const getSettings = createServerFn({ method: "GET" }).handler(async () => {
  if (process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("company_settings")
      .select(
        "id, email, phone, address, deliveries, customers, countries, destinations, statistics_verified",
      )
      .eq("id", 1)
      .single();
    if (!error && data) {
      return {
        ...data,
        email: data.email || defaultSettings.email,
        phone: data.phone || defaultSettings.phone,
      };
    }
  }
  const { data } = await publicClient()
    .from("company_settings")
    .select(
      "id, email, phone, address, deliveries, customers, countries, destinations, statistics_verified",
    )
    .eq("id", 1)
    .single();
  if (!data) return defaultSettings;
  return {
    ...data,
    email: data.email || defaultSettings.email,
    phone: data.phone || defaultSettings.phone,
  };
});
export const trackShipment = createServerFn({ method: "POST" })
  .inputValidator((code: string) => trackingSchema.parse(code))
  .handler(async ({ data }) => {
    const client = publicClient();
    const [result, history] = await Promise.all([
      client.rpc("track_shipment_details", { code: data }),
      client.rpc("track_shipment_history", { code: data }),
    ]);
    if (result.error || history.error)
      throw new Error("Tracking is temporarily unavailable. Please try again.");
    const shipment = result.data?.[0];
    return shipment ? { ...shipment, travel_history: history.data ?? [] } : null;
  });
export const sendInquiry = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inquirySchema.parse(input))
  .handler(async ({ data }) => {
    const { error } = await publicClient().from("inquiries").insert(data);
    if (error) throw new Error("Your message could not be sent. Please try again.");
    return { success: true };
  });

const registerAccountSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  phone: z.string().trim().min(3).max(50),
  company: z.string().trim().max(100).optional(),
  country: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  address: z.string().trim().min(2).max(200),
  customerCode: z.string().trim().min(4).max(30),
  passwordHash: z.string().trim().min(4).max(100),
  registeredAt: z.string(),
});

export const registerCustomerAccount = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => registerAccountSchema.parse(input))
  .handler(async ({ data }) => {
    try {
      const payload = JSON.stringify({
        customerCode: data.customerCode,
        phone: data.phone,
        company: data.company || "",
        country: data.country,
        city: data.city,
        address: data.address,
        passwordHash: data.passwordHash,
        registeredAt: data.registeredAt,
        status: "pending",
      });
      const message = `${ACCOUNT_REG_PREFIX}${payload}`.slice(0, 3000);
      const { error } = await publicClient().from("inquiries").insert({
        name: data.fullName,
        email: data.email.toLowerCase(),
        kind: "support",
        message,
      });
      if (error) return { synced: false };
      return { synced: true };
    } catch {
      return { synced: false };
    }
  });

const authCustomerSchema = z.object({
  email: z.email().max(254),
  passwordHash: z.string().trim().min(4).max(100),
});

export const authenticateCustomerAccount = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => authCustomerSchema.parse(input))
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return null;
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: rows, error } = await supabaseAdmin
        .from("inquiries")
        .select("*")
        .eq("email", data.email.trim().toLowerCase())
        .order("created_at", { ascending: false })
        .limit(20);
      if (error || !rows) return null;
      for (const row of rows) {
        const customer = parseCustomerFromInquiry(row);
        if (customer && customer.passwordHash === data.passwordHash) {
          return customer;
        }
      }
      return null;
    } catch {
      return null;
    }
  });
