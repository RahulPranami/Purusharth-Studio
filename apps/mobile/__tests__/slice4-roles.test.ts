/// <reference types="jest" />
import { canManageParticipants, canShareElevatedInvites } from "@purusharth/shared";
import { normalizeToFourRole } from "../src/data/mock-data";

describe("Mobile Slice 4 role alignment", () => {
  it("normalises legacy roles to the 4-role model", () => {
    expect(normalizeToFourRole("Guest Access")).toBe("Guest");
    expect(normalizeToFourRole("Full Access")).toBe("Guest");
    expect(normalizeToFourRole("Event Admin")).toBe("Admin");
    expect(normalizeToFourRole("staff")).toBe("Studio Staff");
    expect(normalizeToFourRole("owner")).toBe("Studio Admin");
  });

  it("gates elevated invites and participant management for Guest", () => {
    expect(canShareElevatedInvites(normalizeToFourRole("client"))).toBe(false);
    expect(canManageParticipants(normalizeToFourRole("client"))).toBe(false);
    expect(canShareElevatedInvites(normalizeToFourRole("Event Admin"))).toBe(true);
    expect(canManageParticipants(normalizeToFourRole("owner"))).toBe(true);
  });
});
