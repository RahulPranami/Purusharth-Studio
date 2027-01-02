/// <reference types="jest" />

import {
  canApproveUploads,
  canDeleteEvent,
  canDeletePhoto,
  canManageParticipants,
  canManagePoliciesAndQuotas,
  canShareElevatedInvites,
  canViewStudioConsole,
  isDistinctSelfie,
  mapDbRoleToDomainRole,
  mapDomainRoleToDbRole,
  shouldAutoApproveUpload,
} from "@purusharth/shared";

describe("4-role permission invariants", () => {
  it("maps cleanly between DB enum slugs and domain Role labels", () => {
    expect(mapDbRoleToDomainRole("studio_admin")).toBe("Studio Admin");
    expect(mapDbRoleToDomainRole("studio_staff")).toBe("Studio Staff");
    expect(mapDbRoleToDomainRole("event_admin")).toBe("Admin");
    expect(mapDbRoleToDomainRole("event_guest")).toBe("Guest");

    expect(mapDomainRoleToDbRole("Studio Admin")).toBe("studio_admin");
    expect(mapDomainRoleToDbRole("Studio Staff")).toBe("studio_staff");
    expect(mapDomainRoleToDbRole("Admin")).toBe("event_admin");
    expect(mapDomainRoleToDbRole("Guest")).toBe("event_guest");
  });

  it("gates Studio Console, approvals, quotas, and event deletion", () => {
    expect(canViewStudioConsole("Studio Admin")).toBe(true);
    expect(canViewStudioConsole("Studio Staff")).toBe(true);
    expect(canViewStudioConsole("Admin")).toBe(false);
    expect(canViewStudioConsole("Guest")).toBe(false);

    expect(canApproveUploads("Studio Admin")).toBe(true);
    expect(canApproveUploads("Studio Staff")).toBe(true);
    expect(canApproveUploads("Admin")).toBe(false);
    expect(canApproveUploads("Guest")).toBe(false);

    expect(canManagePoliciesAndQuotas("Studio Admin")).toBe(true);
    expect(canManagePoliciesAndQuotas("Studio Staff")).toBe(false);

    expect(canDeleteEvent("Studio Admin")).toBe(true);
    expect(canDeleteEvent("Studio Staff")).toBe(false);

    expect(canManageParticipants("Admin")).toBe(true);
    expect(canManageParticipants("Guest")).toBe(false);

    expect(canShareElevatedInvites("Admin")).toBe(true);
    expect(canShareElevatedInvites("Guest")).toBe(false);
  });

  it("enforces photo deletion scoping", () => {
    const studioPhoto = { uploadedByRole: "Studio Staff" as const, countsTowardUserQuota: false };
    const guestPhoto = { uploadedByRole: "Guest" as const, countsTowardUserQuota: true };

    expect(canDeletePhoto("Studio Admin", studioPhoto)).toBe(true);
    expect(canDeletePhoto("Studio Admin", guestPhoto)).toBe(true);

    expect(canDeletePhoto("Admin", guestPhoto)).toBe(true);
    expect(canDeletePhoto("Admin", studioPhoto)).toBe(false);

    expect(canDeletePhoto("Studio Staff", guestPhoto)).toBe(false);
    expect(canDeletePhoto("Guest", guestPhoto)).toBe(false);
  });

  it("quarantines non-staff uploads and respects staff auto-approve policy", () => {
    expect(shouldAutoApproveUpload("Studio Admin", false)).toBe(true);
    expect(shouldAutoApproveUpload("Studio Staff", true)).toBe(true);
    expect(shouldAutoApproveUpload("Studio Staff", false)).toBe(false);
    expect(shouldAutoApproveUpload("Admin", true)).toBe(false);
    expect(shouldAutoApproveUpload("Guest", true)).toBe(false);
  });

  it("rejects duplicate family face selfie signatures", () => {
    expect(isDistinctSelfie("sig-new", ["sig-1", "sig-2"])).toBe(true);
    expect(isDistinctSelfie("sig-1", ["sig-1", "sig-2"])).toBe(false);
    expect(isDistinctSelfie(undefined, ["sig-1", undefined])).toBe(true);
  });
});
