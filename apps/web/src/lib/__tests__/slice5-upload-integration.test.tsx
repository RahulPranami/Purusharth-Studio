// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EventDetailPage from "../../app/events/[id]/page";
import { StudioStoreProvider } from "../../components/studio-store";

const blobStore = new Map<string, Blob>();
let shouldFailStorage = false;
let blobCounter = 0;
const revokedUrls = new Set<string>();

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
    if (shouldFailStorage) {
      throw new Error("Quota exceeded");
    }
    blobStore.set(id, blob);
  }),
  loadPhotoBlobUrl: vi.fn(async (id: string) => {
    const blob = blobStore.get(id);
    if (!blob) return null;
    blobCounter += 1;
    return `blob:rehydrated-${blobCounter}`;
  }),
  deletePhotoBlob: vi.fn(async (id: string) => {
    blobStore.delete(id);
  }),
}));

describe("Slice 5 upload form -> IndexedDB -> reload integration", () => {
  beforeEach(() => {
    blobStore.clear();
    revokedUrls.clear();
    shouldFailStorage = false;
    blobCounter = 0;
    window.localStorage.clear();

    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));

    URL.createObjectURL = vi.fn(() => {
      blobCounter += 1;
      return `blob:session-${blobCounter}`;
    });
    URL.revokeObjectURL = vi.fn((url: string) => {
      revokedUrls.add(url);
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("uploads a selected image through the form, persists blob, and renders after reload", async () => {
    const firstRender = render(
      <StudioStoreProvider>
        <EventDetailPage />
      </StudioStoreProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /Upload Photo/i }));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const file = new File([new Uint8Array([137, 80, 78, 71])], "mandap-upload.png", {
      type: "image/png",
    });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(screen.getByText(/1 photo ·/i)).toBeTruthy();

    const submitBtn = screen.getByRole("button", { name: /Publish 1 Photo/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain("Published 1 photo(s)");
    });

    const persistedRaw = window.localStorage.getItem("ps_photos_v1");
    expect(persistedRaw).toBeTruthy();
    const persisted = JSON.parse(persistedRaw as string) as Array<{
      caption: string;
      url: string;
      blobStorageKey?: string;
    }>;
    const savedRecord = persisted.find((p) => p.caption === "mandap-upload.png");
    expect(savedRecord).toBeTruthy();
    expect(savedRecord?.url).toBe("");
    expect(savedRecord?.blobStorageKey).toBeTruthy();
    expect(blobStore.size).toBe(1);

    // Simulate page reload: unmount (revoking old blob URLs) and mount fresh provider
    firstRender.unmount();
    expect(revokedUrls.size).toBeGreaterThan(0);

    render(
      <StudioStoreProvider>
        <EventDetailPage />
      </StudioStoreProvider>
    );

    await waitFor(() => {
      const img = screen.getByAltText("mandap-upload.png") as HTMLImageElement;
      expect(img.getAttribute("src")).toMatch(/^blob:rehydrated-/);
    });
  });

  it("handles IndexedDB storage failure without reporting upload success", async () => {
    shouldFailStorage = true;

    render(
      <StudioStoreProvider>
        <EventDetailPage />
      </StudioStoreProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /Upload Photo/i }));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([1, 2, 3])], "broken.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    fireEvent.click(screen.getByRole("button", { name: /Publish 1 Photo/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Retry Failed \(1\)/i })).toBeTruthy();
    });

    expect(screen.queryByRole("status")).toBeNull();
    expect(blobStore.size).toBe(0);
    expect(window.localStorage.getItem("ps_photos_v1")).toBeNull();
  });
});
