import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { defaultSettings, inquirySchema, trackingSchema } from "./opus";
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
    const result = await publicClient().rpc("track_shipment", { code: data });
    if (result.error) throw new Error("Tracking is temporarily unavailable. Please try again.");
    return result.data?.[0] ?? null;
  });
export const sendInquiry = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inquirySchema.parse(input))
  .handler(async ({ data }) => {
    const { error } = await publicClient().from("inquiries").insert(data);
    if (error) throw new Error("Your message could not be sent. Please try again.");
    return { success: true };
  });
