import { services as defaultServices } from "./opus";

export const SHIPMENT_STATUSES = [
  "Shipment Registered",
  "Processing",
  "Picked Up",
  "In Transit",
  "Arrived at Sorting Facility",
  "Customs Clearance",
  "Out for Delivery",
  "Delivered",
  "Delivery Attempted",
  "On Hold",
  "Returned to Sender",
] as const;

export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export interface TrackingEvent {
  id: string;
  trackingCode: string;
  status: string;
  location: string;
  date: string;
  time: string;
  note: string;
  proofOfDelivery?: string | undefined;
}

export interface ShipmentMeta {
  customerId?: string | undefined;
  customerName?: string | undefined;
  description?: string | undefined;
  notes?: string | undefined;
  documentName?: string | undefined;
  proofOfDelivery?: string | undefined;
  arrivalPercentage?: number | undefined;
  paymentMethods?: string[] | undefined;
  paymentNote?: string | undefined;
}

export interface CustomerRecord {
  id: string;
  customerCode: string;
  fullName: string;
  email: string;
  phone: string;
  company?: string | undefined;
  country?: string | undefined;
  city?: string | undefined;
  address?: string | undefined;
  passwordHash?: string | undefined;
  registeredAt: string;
  status: "pending" | "active" | "suspended";
  notes: string;
}

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface PaymentRecord {
  id: string;
  reference: string;
  customerId: string;
  customerName: string;
  trackingCode: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string;
  createdAt: string;
  verifiedAt?: string | undefined;
  note: string;
}

export interface NotificationRecord {
  id: string;
  type: string;
  recipient: string;
  channel: "email" | "dashboard" | "sms" | "whatsapp";
  subject: string;
  message: string;
  sentAt: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  category:
    | "auth"
    | "shipment"
    | "tracking"
    | "customer"
    | "payment"
    | "content"
    | "support"
    | "settings";
  action: string;
  details: string;
}

export interface HeroSlideConfig {
  id: string;
  intro: string;
  headline: string;
  image: string;
  alt: string;
  text: string;
}

export interface ServiceConfig {
  id: string;
  name: string;
  icon: string;
  image: string;
  text: string;
  enabled: boolean;
}

export interface SiteContentConfig {
  companyName: string;
  websiteTitle: string;
  websiteDescription: string;
  logoUrl: string;
  announcement: string;
  heroVisible: boolean;
  heroAutoRotate: boolean;
  heroActiveSlide: number;
  trackingButtonText: string;
  slides: HeroSlideConfig[];
  aboutEyebrow: string;
  aboutHeadline: string;
  aboutParagraph1: string;
  aboutParagraph2: string;
  whyEyebrow: string;
  whyHeadline: string;
  footerTagline: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    linkedin: string;
  };
  services: ServiceConfig[];
  faqs: { id: string; question: string; answer: string }[];
  supportWelcome: string;
  supportQuickReplies: string[];
  liveChatEnabled: boolean;
  currency: string;
  timezone: string;
  dateFormat: string;
  useAutoStats: boolean;
  sessionTimeoutMinutes: number;
  notifyOnNewShipment: boolean;
  notifyOnInquiry: boolean;
  publishedAt?: string;
}

export interface AdminStoreState {
  customers: CustomerRecord[];
  payments: PaymentRecord[];
  trackingEvents: TrackingEvent[];
  shipmentMeta: Record<string, ShipmentMeta>;
  resolvedInquiries: string[];
  notifications: NotificationRecord[];
  activityLogs: ActivityLogEntry[];
  draftContent: SiteContentConfig;
  publishedContent: SiteContentConfig;
}

export const defaultSiteContent: SiteContentConfig = {
  companyName: "OPUS EXPRESS DELIVERY",
  websiteTitle: "OPUS EXPRESS DELIVERY — International courier & logistics",
  websiteDescription:
    "Reliable international parcel delivery, express shipping and logistics. Track your shipment with OPUS EXPRESS DELIVERY.",
  logoUrl: "",
  announcement: "",
  heroVisible: true,
  heroAutoRotate: true,
  heroActiveSlide: 0,
  trackingButtonText: "Track",
  slides: [
    {
      id: "slide-1",
      intro: "Door-to-Door & Fleet Logistics",
      headline: "QUICKLY AND EASILY",
      image: "/images/air-freight.jpg",
      alt: "OPUS EXPRESS DELIVERY cargo aircraft on tarmac at dusk",
      text: "Reliable parcel delivery. Seamless international shipping. We connect people and businesses across the world with secure transportation and dependable service. Your package matters to us — from the first mile to the last.",
    },
    {
      id: "slide-2",
      intro: "International Maritime Shipping",
      headline: "OCEAN FREIGHT AT SCALE",
      image: "/images/ocean-freight.jpg",
      alt: "OPUS EXPRESS DELIVERY container ship and cargo containers at port",
      text: "Bring your business closer to the world. From consolidated LCL pallets to full 40ft containers, our ocean freight solutions keep global supply chains moving with confidence.",
    },
    {
      id: "slide-3",
      intro: "Agile Urban Dispatch",
      headline: "EXPRESS MOTORCYCLE COURIER",
      image: "/images/motorcycle-courier.jpg",
      alt: "OPUS EXPRESS DELIVERY motorcycle courier riding through the city",
      text: "Beat city traffic with dedicated same-day motorcycle couriers—engineered for urgent parcels, legal documents, and rapid door-to-door handoffs.",
    },
  ],
  aboutEyebrow: "A world of possibilities",
  aboutHeadline: "More than a parcel. A promise delivered.",
  aboutParagraph1:
    "Behind every package is something that matters. A business opportunity. A thoughtful gift. A connection across continents. At OPUS EXPRESS DELIVERY, we treat every shipment with the care it deserves.",
  aboutParagraph2:
    "We bring together professional logistics management, secure transportation, and personal service to move your world forward.",
  whyEyebrow: "The OPUS difference",
  whyHeadline: "Confidence in every delivery.",
  footerTagline:
    "Bringing people and businesses closer. Reliable parcel delivery and logistics, across borders and around the world.",
  socialLinks: {
    facebook: "",
    instagram: "",
    linkedin: "",
  },
  services: defaultServices.map((s, idx) => ({
    id: `svc-${idx + 1}`,
    name: s.name,
    icon: s.icon,
    image: "",
    text: s.text,
    enabled: true,
  })),
  faqs: [
    {
      id: "faq-1",
      question: "How do I track my shipment?",
      answer: "Enter your OPUS tracking number on the Track page to view the latest recorded status.",
    },
    {
      id: "faq-2",
      question: "Do you handle international customs?",
      answer: "Yes, our logistics team coordinates customs clearance documentation for air and ocean freight.",
    },
  ],
  supportWelcome:
    "Hi! Welcome to OPUS EXPRESS DELIVERY. Leave your question and email so our team can follow up.",
  supportQuickReplies: [
    "Thank you for contacting OPUS EXPRESS DELIVERY. Our team is reviewing your shipment enquiry.",
    "Your parcel is currently progressing through our network. Please check your tracking code for live updates.",
  ],
  liveChatEnabled: false,
  currency: "USD",
  timezone: "UTC",
  dateFormat: "YYYY-MM-DD",
  useAutoStats: false,
  sessionTimeoutMinutes: 30,
  notifyOnNewShipment: true,
  notifyOnInquiry: true,
};

const STORE_KEY = "opus_admin_store_v1";
const PUBLISHED_KEY = "opus_published_site_v1";
const CUSTOMER_SESSION_KEY = "opus_customer_session_v1";

export const defaultAdminStore: AdminStoreState = {
  customers: [],
  payments: [],
  trackingEvents: [],
  shipmentMeta: {},
  resolvedInquiries: [],
  notifications: [],
  activityLogs: [],
  draftContent: defaultSiteContent,
  publishedContent: defaultSiteContent,
};

export function loadAdminStore(): AdminStoreState {
  if (typeof window === "undefined") return defaultAdminStore;
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return defaultAdminStore;
    const parsed = JSON.parse(raw) as Partial<AdminStoreState>;
    return {
      ...defaultAdminStore,
      ...parsed,
      draftContent: { ...defaultSiteContent, ...parsed.draftContent },
      publishedContent: { ...defaultSiteContent, ...parsed.publishedContent },
    };
  } catch {
    return defaultAdminStore;
  }
}

export function saveAdminStore(state: AdminStoreState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function publishSiteContent(content: SiteContentConfig): SiteContentConfig {
  const published: SiteContentConfig = {
    ...content,
    publishedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PUBLISHED_KEY, JSON.stringify(published));
    } catch {
      // Ignore storage quota errors
    }
  }
  return published;
}

export function loadPublishedSiteContent(): SiteContentConfig {
  if (typeof window === "undefined") return defaultSiteContent;
  try {
    const raw = window.localStorage.getItem(PUBLISHED_KEY);
    if (!raw) return defaultSiteContent;
    return { ...defaultSiteContent, ...(JSON.parse(raw) as Partial<SiteContentConfig>) };
  } catch {
    return defaultSiteContent;
  }
}

export function generateTrackingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "OPUS-";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generateCustomerCode(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `CUST-${num}`;
}

export function generatePaymentReference(): string {
  const num = Math.floor(10000000 + Math.random() * 90000000);
  return `PAY-${num}`;
}

export function makeId(prefix = "id"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function hashCustomerPassword(password: string): string {
  // Deterministic non-plaintext digest for local customer account verification
  let hash = 5381;
  for (let i = 0; i < password.length; i++) {
    hash = ((hash << 5) + hash + password.charCodeAt(i)) >>> 0;
  }
  return `opus_v1_${hash.toString(16)}`;
}

export interface RegisterCustomerInput {
  fullName: string;
  email: string;
  phone: string;
  company?: string;
  country: string;
  city: string;
  address: string;
  password: string;
}

export function registerPendingCustomer(
  input: RegisterCustomerInput,
): { ok: true; customer: CustomerRecord } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  const store = loadAdminStore();
  if (store.customers.some((c) => c.email.trim().toLowerCase() === email)) {
    return { ok: false, error: "An account with this email already exists." };
  }

  const customer: CustomerRecord = {
    id: makeId("cust"),
    customerCode: generateCustomerCode(),
    fullName: input.fullName.trim(),
    email,
    phone: input.phone.trim(),
    company: input.company?.trim() || undefined,
    country: input.country.trim(),
    city: input.city.trim(),
    address: input.address.trim(),
    passwordHash: hashCustomerPassword(input.password),
    registeredAt: new Date().toISOString(),
    status: "pending",
    notes: "Self-registered via homepage; awaiting administrator approval.",
  };

  saveAdminStore({
    ...store,
    customers: [customer, ...store.customers],
    activityLogs: [
      {
        id: makeId("log"),
        timestamp: new Date().toISOString(),
        actor: email,
        category: "customer" as const,
        action: "New account pending approval",
        details: `${customer.fullName} (${customer.customerCode})`,
      },
      ...store.activityLogs,
    ].slice(0, 500),
  });

  return { ok: true, customer };
}

export function authenticateCustomer(
  email: string,
  password: string,
): { ok: true; customer: CustomerRecord } | { ok: false; error: string } {
  const normalized = email.trim().toLowerCase();
  const store = loadAdminStore();
  const customer = store.customers.find(
    (c) => c.email.trim().toLowerCase() === normalized,
  );
  if (!customer) {
    return { ok: false, error: "No account found for this email address." };
  }
  if (!customer.passwordHash || customer.passwordHash !== hashCustomerPassword(password)) {
    return { ok: false, error: "Invalid email or password." };
  }
  return { ok: true, customer };
}

export function setSignedInCustomer(customerId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (customerId) {
      window.localStorage.setItem(CUSTOMER_SESSION_KEY, customerId);
    } else {
      window.localStorage.removeItem(CUSTOMER_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getSignedInCustomer(): CustomerRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const id = window.localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (!id) return null;
    const store = loadAdminStore();
    return store.customers.find((c) => c.id === id) ?? null;
  } catch {
    return null;
  }
}

export interface UpdateCustomerProfileInput {
  fullName: string;
  phone: string;
  company?: string | undefined;
  country: string;
  city: string;
  address: string;
}

export function updateCustomerProfile(
  customerId: string,
  updates: UpdateCustomerProfileInput,
): CustomerRecord | null {
  const store = loadAdminStore();
  let updated: CustomerRecord | null = null;
  const customers = store.customers.map((c) => {
    if (c.id !== customerId) return c;
    updated = {
      ...c,
      fullName: updates.fullName.trim(),
      phone: updates.phone.trim(),
      company: updates.company?.trim() || undefined,
      country: updates.country.trim(),
      city: updates.city.trim(),
      address: updates.address.trim(),
    };
    return updated;
  });
  if (!updated) return null;
  saveAdminStore({ ...store, customers });
  return updated;
}

export interface RegistrationInquiryRow {
  id: string;
  name: string;
  email: string;
  kind: string;
  message: string;
  reply: string;
  created_at: string;
}

export function serializeCustomerApprovalReply(c: CustomerRecord): string {
  return JSON.stringify({
    status: c.status,
    fullName: c.fullName,
    phone: c.phone,
    company: c.company ?? "",
    country: c.country ?? "",
    city: c.city ?? "",
    address: c.address ?? "",
    notes: c.notes,
  });
}

export const ACCOUNT_REG_PREFIX = "[OPUS_ACCOUNT_REG]";

export function isAccountRegistrationInquiry(row: { message: string }): boolean {
  return row.message.startsWith(ACCOUNT_REG_PREFIX);
}

export function parseCustomerFromInquiry(row: RegistrationInquiryRow): CustomerRecord | null {
  if (!isAccountRegistrationInquiry(row)) return null;
  try {
    const rawJson = row.message.slice(ACCOUNT_REG_PREFIX.length);
    const payload = JSON.parse(rawJson) as Partial<{
      customerCode: string;
      phone: string;
      company: string;
      country: string;
      city: string;
      address: string;
      passwordHash: string;
      registeredAt: string;
      status: CustomerRecord["status"];
    }>;

    let override: Partial<{
      status: CustomerRecord["status"];
      fullName: string;
      phone: string;
      company: string;
      country: string;
      city: string;
      address: string;
      notes: string;
    }> = {};

    if (row.reply && row.reply.trim().startsWith("{")) {
      try {
        override = JSON.parse(row.reply) as typeof override;
      } catch {
        // Ignore malformed reply JSON
      }
    }

    return {
      id: `inq-${row.id}`,
      customerCode: payload.customerCode || generateCustomerCode(),
      fullName: override.fullName || row.name,
      email: row.email.trim().toLowerCase(),
      phone: override.phone || payload.phone || "",
      company: (override.company ?? payload.company) || undefined,
      country: (override.country ?? payload.country) || undefined,
      city: (override.city ?? payload.city) || undefined,
      address: (override.address ?? payload.address) || undefined,
      passwordHash: payload.passwordHash,
      registeredAt: payload.registeredAt || row.created_at,
      status: override.status || payload.status || "pending",
      notes:
        override.notes ??
        "Self-registered via homepage; awaiting administrator approval.",
    };
  } catch {
    return null;
  }
}

export function mergeRegisteredCustomers(
  localCustomers: CustomerRecord[],
  inquiries: RegistrationInquiryRow[],
): CustomerRecord[] {
  const byEmail = new Map<string, CustomerRecord>();
  for (const c of localCustomers) {
    byEmail.set(c.email.trim().toLowerCase(), c);
  }
  for (const row of inquiries) {
    const parsed = parseCustomerFromInquiry(row);
    if (!parsed) continue;
    const key = parsed.email.trim().toLowerCase();
    const existing = byEmail.get(key);
    if (!existing) {
      byEmail.set(key, parsed);
    } else {
      // Keep Supabase inquiry id linkage and any admin approval/override from reply
      byEmail.set(key, {
        ...existing,
        id: existing.id.startsWith("inq-") ? existing.id : parsed.id,
        status: row.reply?.trim().startsWith("{") ? parsed.status : existing.status,
        fullName: row.reply?.trim().startsWith("{") ? parsed.fullName : existing.fullName,
        phone: row.reply?.trim().startsWith("{") ? parsed.phone : existing.phone,
        company: row.reply?.trim().startsWith("{") ? parsed.company : existing.company,
        country: row.reply?.trim().startsWith("{") ? parsed.country : existing.country,
        city: row.reply?.trim().startsWith("{") ? parsed.city : existing.city,
        address: row.reply?.trim().startsWith("{") ? parsed.address : existing.address,
        notes: row.reply?.trim().startsWith("{") ? parsed.notes : existing.notes,
      });
    }
  }
  return Array.from(byEmail.values()).sort(
    (a, b) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime(),
  );
}
