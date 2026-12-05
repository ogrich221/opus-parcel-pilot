import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { inquirySchema, trackingSchema } from "./opus";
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
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("company_settings")
    .select(
      "id, email, phone, address, deliveries, customers, countries, destinations, statistics_verified",
    )
    .eq("id", 1)
    .single();
  if (error) throw new Error("Company information is temporarily unavailable.");
  return data;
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
