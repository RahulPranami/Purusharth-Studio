// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { summarizeStudioStorage } from "@purusharth/shared";
import StudioAdminPage from "../../app/admin/page";
import { StudioStoreProvider } from "../../components/studio-store";

vi.mock("@clerk/nextjs", () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: true }),
  SignInButton: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("Slice 7 Studio Console & Storage Reporting", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("separates personal user uploads from studio delivery storage in calculations", () => {
    const summary = summarizeStudioStorage([
      { countsTowardUserQuota: true, moderationStatus: "pending", sizeBytes: 1_000_000 },
      { countsTowardUserQuota: true, moderationStatus: "approved", sizeBytes: 2_000_000 },
      { countsTowardUserQuota: true, moderationStatus: "rejected", sizeBytes: 5_000_000 },
      { countsTowardUserQuota: false, moderationStatus: "approved", sizeBytes: 10_000_000 },
    ]);

    expect(summary.personalUploadBytes).toBe(3_000_000);
    expect(summary.personalUploadCount).toBe(2);
    expect(summary.studioDeliveryBytes).toBe(10_000_000);
    expect(summary.studioDeliveryCount).toBe(1);
    expect(summary.quarantinedBytes).toBe(1_000_000);
  });

  it("renders live overview, filters events & near-quota users, and persists quota + audit changes across reload", async () => {
    const first = render(
      <StudioStoreProvider>
        <StudioAdminPage />
      </StudioStoreProvider>
    );

    expect(screen.getByText(/Studio Admin · Dhaval Kakadiya/i)).toBeTruthy();
    expect(screen.getByText(/Personal User Uploads \(Quota Counted\)/i)).toBeTruthy();
    expect(screen.getByText(/Studio Delivery Storage \(Excluded from Guest Quotas\)/i)).toBeTruthy();

    // Events search & filter
    fireEvent.click(screen.getByRole("button", { name: /^Events \(/i }));
    const evSearch = screen.getByLabelText("Search studio events");
    fireEvent.change(evSearch, { target: { value: "Parth" } });
    expect(screen.getByText("Parth & Prashansha")).toBeTruthy();
    expect(screen.queryByText("Vidhi & Raj")).toBeNull();

    // Users & Quotas filter + update
    fireEvent.click(screen.getByRole("button", { name: /Users & Quotas/i }));
    fireEvent.click(screen.getByRole("button", { name: /Near Quota/i }));
    expect(screen.getByText("Jisha Shah")).toBeTruthy();
    expect(screen.getByText(/≥80% Warning/i)).toBeTruthy();
    expect(screen.queryByText("Vidhi Patel")).toBeNull();

    // Upgrade Jisha Shah quota to 5 GB -> warning clears & persists across reload
    fireEvent.click(screen.getByRole("button", { name: "5 GB" }));
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain("5 GB");
    });

    first.unmount();

    render(
      <StudioStoreProvider>
        <StudioAdminPage />
      </StudioStoreProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /Users & Quotas/i }));
    await waitFor(() => {
      expect(screen.getByText(/1\.7 GB \/ 5 GB/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /Audit Log/i }));
    expect(screen.getByText(/Set quota to 5 GB/i)).toBeTruthy();
  });
});
