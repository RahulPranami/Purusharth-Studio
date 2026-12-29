// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EventDetailPage from "../../app/events/[id]/page";
import { StudioStoreProvider } from "../../components/studio-store";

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

describe("Slice 6 Face Match & Optional Face Naming UI integration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    URL.createObjectURL = vi.fn(() => "blob:selfie-preview");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("enforces consent, supports selfie onboarding, match confirmation, face labelling, and persists Not Me across reload", async () => {
    const first = render(
      <StudioStoreProvider>
        <EventDetailPage />
      </StudioStoreProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /AI Face Match/i }));
    expect(screen.getByText(/Prototype Consent & Privacy/i)).toBeTruthy();

    // Must require consent checkbox
    fireEvent.click(screen.getByRole("button", { name: /Scan My Photos/i }));
    expect(screen.getByRole("alert").textContent).toContain("consent");

    // Select selfie + accept consent
    const selfieInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(selfieInput, {
      target: { files: [new File([new Uint8Array([1, 2])], "selfie.jpg", { type: "image/jpeg" })] },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Scan My Photos/i }));

    await waitFor(
      () => {
        expect(screen.getByAltText("Candlelit Pavilion")).toBeTruthy();
      },
      { timeout: 2000 }
    );

    // Label face on matched photo
    fireEvent.click(screen.getByRole("button", { name: /^Label$/i }));
    const labelInput = screen.getByLabelText(/Face label for Candlelit Pavilion/i);
    fireEvent.change(labelInput, { target: { value: "Parth (Groom)" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));
    expect(screen.getByText("Parth (Groom)")).toBeTruthy();

    // Confirm suggested match
    fireEvent.click(screen.getByRole("button", { name: /^Confirm$/i }));
    expect(screen.getByText(/1 confirmed · 0 suggested/i)).toBeTruthy();

    // Report incorrect match -> removes photo and persists across reload
    fireEvent.click(screen.getByRole("button", { name: /Not Me/i }));
    expect(screen.queryByAltText("Candlelit Pavilion")).toBeNull();

    first.unmount();

    render(
      <StudioStoreProvider>
        <EventDetailPage />
      </StudioStoreProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /My Photos/i }));
    await waitFor(() => {
      expect(screen.getByText(/No photos in this view/i)).toBeTruthy();
    });
  });
});
