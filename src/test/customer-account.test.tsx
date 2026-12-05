import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CustomerAccountModal } from "@/components/CustomerAccountModal";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { CustomersView } from "@/components/admin/AdminOperations";
import { defaultSettings } from "@/lib/opus";
import {
  ACCOUNT_REG_PREFIX,
  loadAdminStore,
  mergeRegisteredCustomers,
  registerPendingCustomer,
  saveAdminStore,
  serializeCustomerApprovalReply,
} from "@/lib/admin-store";

describe("CustomerAccountModal (Create Account & Admin Approval)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders company-logoed personal/contact form with eye toggles on all passwords and shows Waiting for Confirmation", () => {
    render(<CustomerAccountModal open onClose={() => {}} />);

    // Company logoed header
    expect(screen.getByText(/EXPRESS DELIVERY · CUSTOMER PORTAL/i)).toBeInTheDocument();

    // Eye toggle on Password & Confirm Password
    const passwordInput = screen.getByPlaceholderText("Minimum 8 characters") as HTMLInputElement;
    const confirmInput = screen.getByPlaceholderText("Re-enter password") as HTMLInputElement;
    expect(passwordInput.type).toBe("password");
    expect(confirmInput.type).toBe("password");

    fireEvent.click(screen.getByRole("button", { name: /^Show password$/i }));
    expect(passwordInput.type).toBe("text");
    fireEvent.click(screen.getByRole("button", { name: /^Show confirm password$/i }));
    expect(confirmInput.type).toBe("text");

    // Fill personal & contact details
    fireEvent.change(screen.getByPlaceholderText("Jane Doe"), { target: { value: "Alice Smith" } });
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("+1 555 010 9988"), {
      target: { value: "+1 555 222 3344" },
    });
    fireEvent.change(screen.getByPlaceholderText("United States"), {
      target: { value: "Canada" },
    });
    fireEvent.change(screen.getByPlaceholderText("New York"), { target: { value: "Toronto" } });
    fireEvent.change(screen.getByPlaceholderText("350 Fifth Avenue, Suite 400"), {
      target: { value: "100 King St W" },
    });
    fireEvent.change(passwordInput, { target: { value: "SecretPass123" } });
    fireEvent.change(confirmInput, { target: { value: "SecretPass123" } });

    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    // Displays waiting for confirmation message
    expect(screen.getByText("Waiting for Confirmation")).toBeInTheDocument();
    expect(screen.getByText(/waiting for administrator approval/i)).toBeInTheDocument();

    // Stored as pending
    const store = loadAdminStore();
    expect(store.customers).toHaveLength(1);
    expect(store.customers[0]?.status).toBe("pending");
  });

  it("blocks profile access until admin approves, then unlocks profile on sign-in", async () => {
    render(<CustomerAccountModal open onClose={() => {}} />);

    // Register user
    fireEvent.change(screen.getByPlaceholderText("Jane Doe"), { target: { value: "Bob Jones" } });
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "bob@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("+1 555 010 9988"), {
      target: { value: "+44 20 7946 0100" },
    });
    fireEvent.change(screen.getByPlaceholderText("United States"), {
      target: { value: "United Kingdom" },
    });
    fireEvent.change(screen.getByPlaceholderText("New York"), { target: { value: "London" } });
    fireEvent.change(screen.getByPlaceholderText("350 Fifth Avenue, Suite 400"), {
      target: { value: "10 Downing St" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "SecretPass123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "SecretPass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    // Go to Sign In tab while still pending
    fireEvent.click(screen.getByRole("button", { name: /Back to Sign In/i }));
    const loginPw = screen.getByPlaceholderText("Enter your password") as HTMLInputElement;
    expect(loginPw.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: /^Show password$/i }));
    expect(loginPw.type).toBe("text");

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "bob@example.com" },
    });
    fireEvent.change(loginPw, { target: { value: "SecretPass123" } });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Profile/i }));

    // Still blocked with Waiting for Confirmation
    expect(await screen.findByText("Waiting for Confirmation")).toBeInTheDocument();

    // Admin approves the user
    const store = loadAdminStore();
    saveAdminStore({
      ...store,
      customers: store.customers.map((c) =>
        c.email === "bob@example.com" ? { ...c, status: "active" } : c,
      ),
    });

    // Sign in again after admin approval
    fireEvent.click(screen.getByRole("button", { name: /Back to Sign In/i }));
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "bob@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "SecretPass123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Profile/i }));

    // Profile is now accessible
    expect(await screen.findByText("Bob Jones")).toBeInTheDocument();
    expect(screen.getByText("Approved")).toBeInTheDocument();
    expect(screen.getByText("10 Downing St")).toBeInTheDocument();
  });
});

describe("Login redirect to user profile", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("calls onAuthenticated and stores session when an approved user signs in", async () => {
    const res = registerPendingCustomer({
      fullName: "Clara Oswald",
      email: "clara@example.com",
      phone: "+1 555 999 0000",
      country: "USA",
      city: "Seattle",
      address: "400 Pine St",
      password: "Password123",
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const store = loadAdminStore();
    saveAdminStore({
      ...store,
      customers: store.customers.map((c) =>
        c.id === res.customer.id ? { ...c, status: "active" } : c,
      ),
    });

    const onAuthenticated = vi.fn();
    render(
      <CustomerAccountModal
        open
        initialTab="login"
        onClose={() => {}}
        onAuthenticated={onAuthenticated}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "clara@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "Password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Profile/i }));

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledTimes(1);
    });
    expect(onAuthenticated.mock.calls[0]?.[0]?.email).toBe("clara@example.com");
  });
});

describe("Cross-device Supabase account registration sync", () => {
  it("merges [OPUS_ACCOUNT_REG] inquiry rows into admin customers as pending and reflects admin approval", () => {
    const row = {
      id: "uuid-123",
      name: "Dana Scully",
      email: "dana@example.com",
      kind: "support",
      message: `${ACCOUNT_REG_PREFIX}${JSON.stringify({
        customerCode: "CUST-901234",
        phone: "+1 555 019 9999",
        company: "FBI",
        country: "USA",
        city: "Washington",
        address: "935 Pennsylvania Ave",
        passwordHash: "opus_v1_abc",
        registeredAt: "2026-12-05T10:00:00.000Z",
        status: "pending",
      })}`,
      reply: "",
      created_at: "2026-12-05T10:00:00.000Z",
    };

    const mergedPending = mergeRegisteredCustomers([], [row]);
    expect(mergedPending).toHaveLength(1);
    expect(mergedPending[0]?.status).toBe("pending");
    expect(mergedPending[0]?.fullName).toBe("Dana Scully");
    expect(mergedPending[0]?.id).toBe("inq-uuid-123");

    const approvedRow = {
      ...row,
      reply: serializeCustomerApprovalReply({
        ...mergedPending[0]!,
        status: "active",
      }),
    };
    const mergedApproved = mergeRegisteredCustomers(mergedPending, [approvedRow]);
    expect(mergedApproved).toHaveLength(1);
    expect(mergedApproved[0]?.status).toBe("active");
  });
});

describe("End-to-end user registration -> admin dashboard approval -> login", () => {
  beforeEach(() => {
    window.localStorage.clear();
    if (!globalThis.ResizeObserver) {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  it("reflects newly created user in AdminOverview & CustomersView, approves them, and allows login", async () => {
    // 1. User creates account via homepage modal
    const { unmount } = render(<CustomerAccountModal open onClose={() => {}} />);

    fireEvent.change(screen.getByPlaceholderText("Jane Doe"), {
      target: { value: "Eve Polastri" },
    });
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "eve@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("+1 555 010 9988"), {
      target: { value: "+44 20 7946 0999" },
    });
    fireEvent.change(screen.getByPlaceholderText("United States"), {
      target: { value: "United Kingdom" },
    });
    fireEvent.change(screen.getByPlaceholderText("New York"), {
      target: { value: "London" },
    });
    fireEvent.change(screen.getByPlaceholderText("350 Fifth Avenue, Suite 400"), {
      target: { value: "221B Baker St" },
    });
    fireEvent.change(screen.getByPlaceholderText("Minimum 8 characters"), {
      target: { value: "OpusPass2026!" },
    });
    fireEvent.change(screen.getByPlaceholderText("Re-enter password"), {
      target: { value: "OpusPass2026!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    expect(screen.getByText("Waiting for Confirmation")).toBeInTheDocument();
    unmount();

    // 2. Admin opens Admin Dashboard (Overview + Customers)
    let store = loadAdminStore();
    expect(store.customers.some((c) => c.email === "eve@example.com" && c.status === "pending")).toBe(
      true,
    );

    const onNavigate = vi.fn();
    const overviewRender = render(
      <AdminOverview shipments={[]} store={store} onNavigate={onNavigate} />,
    );
    expect(screen.getByText(/1 New User Awaiting Administrator Approval/i)).toBeInTheDocument();
    expect(screen.getByText(/Eve Polastri \(eve@example\.com\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Review & Approve/i }));
    expect(onNavigate).toHaveBeenCalledWith("customers");
    overviewRender.unmount();

    const customersRender = render(
      <CustomersView
        shipments={[]}
        inquiries={[]}
        settings={defaultSettings}
        globalSearch=""
        store={store}
        onUpdateStore={(updater) => {
          store = updater(store);
          saveAdminStore(store);
        }}
        onReloadDb={async () => {}}
        onLog={() => {}}
        onToast={() => {}}
      />,
    );

    expect(screen.getByText(/Pending User Approvals \(1\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: /^Approve$/i })[0]!);
    expect(loadAdminStore().customers.find((c) => c.email === "eve@example.com")?.status).toBe(
      "active",
    );
    customersRender.unmount();

    // 3. Approved user signs in and is directed to profile
    const onAuthenticated = vi.fn();
    render(
      <CustomerAccountModal
        open
        initialTab="login"
        onClose={() => {}}
        onAuthenticated={onAuthenticated}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "eve@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "OpusPass2026!" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Profile/i }));

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledTimes(1);
    });
    expect(onAuthenticated.mock.calls[0]?.[0]?.email).toBe("eve@example.com");
  });
});

describe("Admin user deletion", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("deletes a customer from store and triggers DB reload", async () => {
    const reg = registerPendingCustomer({
      fullName: "Frank Castle",
      email: "frank@example.com",
      phone: "+1 555 000 1111",
      country: "USA",
      city: "New York",
      address: "100 Main St",
      password: "Password123",
    });
    expect(reg.ok).toBe(true);
    let store = loadAdminStore();
    expect(store.customers).toHaveLength(1);

    const onReloadDb = vi.fn(async () => {});
    render(
      <CustomersView
        shipments={[]}
        inquiries={[]}
        settings={defaultSettings}
        globalSearch=""
        store={store}
        onUpdateStore={(updater) => {
          store = updater(store);
          saveAdminStore(store);
        }}
        onReloadDb={onReloadDb}
        onLog={() => {}}
        onToast={() => {}}
      />,
    );

    fireEvent.click(screen.getByTitle("Delete"));
    expect(screen.getByText("Delete Customer Account")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Delete User/i }));

    await waitFor(() => {
      expect(onReloadDb).toHaveBeenCalledTimes(1);
    });
    expect(loadAdminStore().customers).toHaveLength(0);
  });
});
