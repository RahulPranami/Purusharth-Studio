import { describe, expect, it, vi } from "vitest";
import {
  createErrorMonitor,
  isValidSentryDsn,
  scrubMonitoringEvent,
  scrubPiiString,
  type MonitoringEvent,
} from "@purusharth/shared";

describe("error monitoring abstraction", () => {
  it("disables cleanly when DSN is unset or invalid", () => {
    const transport = { send: vi.fn() };
    const unset = createErrorMonitor({ dsn: undefined, platform: "web", transport });
    expect(unset.enabled).toBe(false);
    unset.captureException(new Error("boom"));
    unset.captureMessage("hi");
    expect(transport.send).not.toHaveBeenCalled();

    expect(isValidSentryDsn("")).toBe(false);
    expect(isValidSentryDsn("not-a-dsn")).toBe(false);
    expect(isValidSentryDsn("https://abc123@ingest.glitchtip.local/42")).toBe(true);
  });

  it("scrubs emails, phones, selfie URLs, signed URLs, and bearer tokens", () => {
    const raw =
      "Failed for aanya@example.com (+91 98248 71741) selfie https://cdn.example.com/selfies/u1/1.jpg token=Bearer eyJhbGciOiJIUzI1NiJ9.abc.def https://r2.example.com/a.jpg?X-Amz-Signature=deadbeef&Expires=123";
    const scrubbed = scrubPiiString(raw);
    expect(scrubbed).not.toContain("aanya@example.com");
    expect(scrubbed).not.toContain("98248");
    expect(scrubbed).not.toContain("selfies/u1");
    expect(scrubbed).not.toContain("eyJhbGciOiJIUzI1NiJ9");
    expect(scrubbed).not.toContain("deadbeef");
  });

  it("forwards scrubbed events when DSN is configured", () => {
    const captured: MonitoringEvent[] = [];
    const monitor = createErrorMonitor({
      dsn: "https://key@errors.example.com/1",
      platform: "web",
      environment: "test",
      transport: {
        send(event) {
          captured.push(event);
        },
      },
    });

    expect(monitor.enabled).toBe(true);
    monitor.captureException(new Error("Upload failed for user@example.com"), {
      tags: { email: "user@example.com", flow: "upload" },
      extra: { Authorization: "Bearer secret", selfie_url: "https://x.com/selfies/1.jpg", ok: true },
    });

    expect(captured).toHaveLength(1);
    expect(captured[0].message).not.toContain("user@example.com");
    expect(captured[0].tags?.email).toBe("[REDACTED]");
    expect(captured[0].tags?.flow).toBe("upload");
    expect(captured[0].extra?.Authorization).toBe("[REDACTED]");
    expect(captured[0].extra?.selfie_url).toBe("[REDACTED]");
    expect(captured[0].extra?.ok).toBe(true);

    const direct = scrubMonitoringEvent(captured[0]);
    expect(direct.platform).toBe("web");
  });
});
