import { describe, expect, it } from "vitest";
import { canManageParticipants, canShareElevatedInvites } from "@purusharth/shared";
import { normalizeToFourRole } from "../../components/studio-store";

describe("Slice 4 4-role normalisation & sharing/participant guards", () => {
  it("normalises legacy role names into the 4 approved roles", () => {
    expect(normalizeToFourRole("client")).toBe("Guest");
    expect(normalizeToFourRole("Guest Access")).toBe("Guest");
    expect(normalizeToFourRole("Full Access")).toBe("Guest");
    expect(normalizeToFourRole("Event Admin")).toBe("Admin");
    expect(normalizeToFourRole("Admin")).toBe("Admin");
    expect(normalizeToFourRole("staff")).toBe("Studio Staff");
    expect(normalizeToFourRole("owner")).toBe("Studio Admin");
  });

  it("enforces participant management and elevated invite guards", () => {
    expect(canManageParticipants("Guest")).toBe(false);
    expect(canShareElevatedInvites("Guest")).toBe(false);

    expect(canManageParticipants("Admin")).toBe(true);
    expect(canShareElevatedInvites("Admin")).toBe(true);

    expect(canManageParticipants("Studio Staff")).toBe(true);
    expect(canManageParticipants("Studio Admin")).toBe(true);
  });
});
