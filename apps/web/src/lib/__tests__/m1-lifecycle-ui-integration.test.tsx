// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getLifecycleBadgeLabels,
  summarizePhotosStorageWithFallback,
} from "@purusharth/shared";
import StudioAdminPage from "../../app/admin/page";
import EventDetailPage from "../../app/events/[id]/page";
import { StudioStoreProvider, useStudioStore } from "../../components/studio-store";

const blobStore = new Map<string, Blob>();
let failNextBlobSave = false;

vi.mock("@clerk/nextjs", () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: true }),
  SignInButton: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "parth-prashansha" }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/luxury-qr", () => ({
  LuxuryQR: () => <div data-testid="luxury-qr" />,
}));

vi.mock("@/lib/photo-blob-store", () => ({
  savePhotoBlob: vi.fn(async (id: string, blob: Blob) => {
    if (failNextBlobSave) {
      failNextBlobSave = false;
      throw new Error("Simulated transient storage error");
    }
    blobStore.set(id, blob);
  }),
  loadPhotoBlobUrl: vi.fn(async (id: string) => (blobStore.has(id) ? `blob:loaded-${id}` : null)),
  deletePhotoBlob: vi.fn(async (id: string) => {
    blobStore.delete(id);
  }),
}));

describe("Media Lifecycle UI Integration", () => {
  beforeEach(() => {
    blobStore.clear();
    failNextBlobSave = false;
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    URL.createObjectURL = vi.fn(() => "blob:preview-1");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("supports upload retry after failure, preserves exact File.size, and persists after reload", async () => {
    failNextBlobSave = true;

    const first = render(
      <StudioStoreProvider>
        <EventDetailPage />
      </StudioStoreProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /Upload Photo/i }));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const payload = new Uint8Array(12_345);
    const file = new File([payload], "retry-shot.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    // First attempt fails -> Retry button appears
    fireEvent.click(screen.getByRole("button", { name: /Publish 1 Photo/i }));
    const retryBtn = await screen.findByRole("button", { name: /Retry Failed \(1\)/i });
    expect(retryBtn).toBeTruthy();

    // Retry succeeds and persists exact sizeBytes + lifecycle metadata
    fireEvent.click(retryBtn);
    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem("ps_photos_v1") || "[]") as Array<{
        caption: string;
        sizeBytes?: number;
        originalLocation?: string;
        simulatedJobsCount?: number;
      }>;
      const uploaded = stored.find((p) => p.caption === "retry-shot.jpg");
      expect(uploaded?.sizeBytes).toBe(12_345);
      expect(uploaded?.originalLocation).toBe("r2_pending");
      expect(uploaded?.simulatedJobsCount).toBe(3);
    });

    first.unmount();
    function GuestRoleSwitch() {
      const { setDemoRole, setEnforceUploadLimits } = useStudioStore();
      return (
        <button
          type="button"
          onClick={() => {
            setDemoRole("client");
            setEnforceUploadLimits(true);
          }}
        >
          Switch Guest
        </button>
      );
    }

    render(
      <StudioStoreProvider>
        <GuestRoleSwitch />
        <EventDetailPage />
      </StudioStoreProvider>
    );
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Switch Guest" })).toBeTruthy();
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.click(screen.getByRole("button", { name: "Switch Guest" }));
    expect(await screen.findByAltText("retry-shot.jpg")).toBeTruthy();
  });

  it("handles approval, rejection, purged-photo exclusion, and missing lifecycle metadata cleanly", async () => {
    // Missing lifecycle metadata produces zero badges; purged photo excluded from storage summary
    expect(getLifecycleBadgeLabels(undefined)).toEqual([]);
    expect(getLifecycleBadgeLabels({})).toEqual([]);
    expect(
      summarizePhotosStorageWithFallback([
        {
          countsTowardUserQuota: true,
          moderationStatus: "pending",
          sizeBytes: 2_000_000,
          originalLocation: "purged",
        },
        {
          countsTowardUserQuota: true,
          moderationStatus: "pending",
          sizeMb: 1.5,
        },
      ])
    ).toEqual({
      personalUploadBytes: 1_500_000,
      personalUploadCount: 1,
      studioDeliveryBytes: 0,
      studioDeliveryCount: 0,
      quarantinedBytes: 1_500_000,
    });

    // Seed photos without lifecycle metadata -> ensure no fabricated lifecycle badges appear
    const first = render(
      <StudioStoreProvider>
        <StudioAdminPage />
      </StudioStoreProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /Approvals/i }));
    expect(screen.queryByText("Pending R2")).toBeNull();
    expect(screen.queryByText("Simulated jobs:")).toBeNull();

    // Reject first pending photo with valid reason -> persists across reload
    const rejectButtons = screen.getAllByRole("button", { name: /^Reject$/i });
    fireEvent.click(rejectButtons[0]);
    fireEvent.click(screen.getByRole("button", { name: /Blurry \/ out of focus/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Confirm Reject$/i }));

    await waitFor(() => {
      expect(screen.getByText(/Rejected 1 submission\(s\)\./i)).toBeTruthy();
    });

    // Verify rejection persisted purgeAfter, reviewedBy, reviewedAt
    const afterReject = JSON.parse(window.localStorage.getItem("ps_photos_v1") || "[]") as Array<{
      id: string;
      moderationStatus: string;
      purgeAfter?: string | null;
      reviewedBy?: string | null;
      reviewedAt?: string | null;
    }>;
    const rejectedEntry = afterReject.find((p) => p.moderationStatus === "rejected");
    expect(rejectedEntry).toBeTruthy();
    expect(rejectedEntry?.purgeAfter).toBeTruthy();
    expect(rejectedEntry?.reviewedBy).toBe("owner");
    expect(rejectedEntry?.reviewedAt).toBeTruthy();

    // Approve remaining pending photo -> shows simulated jobs indicator
    const approveButtons = screen.getAllByRole("button", { name: /^Approve$/i });
    fireEvent.click(approveButtons[0]);
    fireEvent.click(screen.getByRole("button", { name: /^Approved \(/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Simulated jobs: 3/i).length).toBeGreaterThanOrEqual(1);
    });
    fireEvent.click(screen.getByRole("button", { name: /^Rejected \(/i }));
    expect(screen.getByText(/Reason: Blurry \/ out of focus/i)).toBeTruthy();

    first.unmount();

    // Reload preserves rejection reason, purgeAfter, reviewedBy, reviewedAt
    const second = render(
      <StudioStoreProvider>
        <StudioAdminPage />
      </StudioStoreProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: /Approvals/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Rejected \(/i }));
    await waitFor(() => {
      expect(screen.getByText(/Reason: Blurry \/ out of focus/i)).toBeTruthy();
    });

    // Restore & Approve clears purgeAfter and persists across reload
    fireEvent.click(screen.getByRole("button", { name: /Restore & Approve/i }));
    await waitFor(() => {
      const afterRestore = JSON.parse(window.localStorage.getItem("ps_photos_v1") || "[]") as Array<{
        id: string;
        moderationStatus: string;
        purgeAfter?: string | null;
        reviewedBy?: string | null;
        reviewedAt?: string | null;
      }>;
      const restored = afterRestore.find((p) => p.id === rejectedEntry?.id);
      expect(restored?.moderationStatus).toBe("approved");
      expect(restored?.purgeAfter).toBeUndefined();
      expect(restored?.reviewedBy).toBe("owner");
      expect(restored?.reviewedAt).toBeTruthy();
    });

    second.unmount();
    render(
      <StudioStoreProvider>
        <StudioAdminPage />
      </StudioStoreProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: /Approvals/i }));
    expect(screen.getByRole("button", { name: /^Rejected \(0\)/i })).toBeTruthy();
  });

  it("blocks over-quota guest uploads when Enforce Limits is enabled", async () => {
    window.localStorage.setItem("ps_demo_role", "client");
    window.localStorage.setItem(
      "ps_policies_v1",
      JSON.stringify({ autoApproveStaff: true, enforceUploadLimits: true })
    );
    window.localStorage.setItem(
      "ps_participants_v1",
      JSON.stringify([
        {
          id: "u-guest-test",
          eventId: "parth-prashansha",
          name: "Guest Upload",
          email: "guest@example.com",
          role: "Guest",
          inviteStatus: "Active",
          usedMb: 0,
          quotaMb: 1,
        },
      ])
    );

    function GuestRoleSwitch() {
      const { setDemoRole, setEnforceUploadLimits } = useStudioStore();
      return (
        <button
          type="button"
          onClick={() => {
            setDemoRole("client");
            setEnforceUploadLimits(true);
          }}
        >
          Switch Guest
        </button>
      );
    }

    render(
      <StudioStoreProvider>
        <GuestRoleSwitch />
        <EventDetailPage />
      </StudioStoreProvider>
    );
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Switch Guest" })).toBeTruthy();
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.click(screen.getByRole("button", { name: "Switch Guest" }));

    fireEvent.click(screen.getByRole("button", { name: /Upload Photo/i }));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const oversizedForGuest = new File([new Uint8Array(2_000_000)], "too-large.jpg", {
      type: "image/jpeg",
    });
    fireEvent.change(fileInput, { target: { files: [oversizedForGuest] } });
    fireEvent.click(screen.getByRole("button", { name: /Submit 1 for Approval/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("Personal upload quota exceeded");
    });
    expect(blobStore.size).toBe(0);
  });

  it("runs simulated expiry purge for expired rejected items and leaves non-expired items untouched", async () => {
    window.localStorage.setItem(
      "ps_photos_v1",
      JSON.stringify([
        {
          id: "exp-1",
          eventId: "vidhi-raj",
          url: "https://cdn.example.com/exp-1.jpg",
          caption: "Expired Rejected",
          category: "Wedding",
          dateGroup: "10 Dec 2025",
          moderationStatus: "rejected",
          rejectionReason: "Blurry",
          uploadedBy: "Guest",
          countsTowardUserQuota: true,
          sizeBytes: 3_000_000,
          sizeMb: 3.0,
          originalLocation: "r2_pending",
          purgeAfter: "2020-01-01T00:00:00.000Z",
        },
        {
          id: "keep-1",
          eventId: "vidhi-raj",
          url: "https://cdn.example.com/keep-1.jpg",
          caption: "Future Rejected",
          category: "Wedding",
          dateGroup: "10 Dec 2025",
          moderationStatus: "rejected",
          rejectionReason: "Duplicate",
          uploadedBy: "Guest",
          countsTowardUserQuota: true,
          sizeBytes: 2_000_000,
          sizeMb: 2.0,
          originalLocation: "r2_pending",
          purgeAfter: "2099-01-01T00:00:00.000Z",
        },
      ])
    );

    const first = render(
      <StudioStoreProvider>
        <StudioAdminPage />
      </StudioStoreProvider>
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    fireEvent.click(screen.getByRole("button", { name: /Approvals/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Rejected \(/i }));
    expect(screen.getByText(/Purge scheduled: 01 Jan 2020/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Run Simulated Expiry Purge/i }));
    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain("1 item(s) marked Purged");
    });

    first.unmount();

    render(
      <StudioStoreProvider>
        <StudioAdminPage />
      </StudioStoreProvider>
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    fireEvent.click(screen.getByRole("button", { name: /Approvals/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Rejected \(/i }));

    expect(screen.getByText("Purged")).toBeTruthy();
    expect(screen.getByText(/Purge scheduled: 01 Jan 2099/i)).toBeTruthy();
  });
});
