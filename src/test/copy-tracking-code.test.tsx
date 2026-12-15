import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CopyTrackingCode } from "@/components/admin/CopyTrackingCode";

describe("Admin tracking-code copying", () => {
  it("copies the exact displayed tracking code and confirms success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(<CopyTrackingCode trackingCode="OPUS-COPY1234" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy tracking code OPUS-COPY1234" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith("OPUS-COPY1234"));
    expect(
      screen.getByRole("button", { name: "Copied tracking code OPUS-COPY1234" }),
    ).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Tracking code OPUS-COPY1234 copied to clipboard.",
    );
  });
});
