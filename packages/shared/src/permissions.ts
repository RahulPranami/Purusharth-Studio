import type { Role, StudioPhoto } from "./types";

const STUDIO_ROLES: ReadonlySet<Role> = new Set(["Studio Staff", "Studio Admin"]);

/** Returns true when the role can open Studio Console. */
export function canViewStudioConsole(role: Role): boolean {
  return STUDIO_ROLES.has(role);
}

/** Only Studio Admin can edit global policies, storage quotas, or delete events. */
export function canManagePoliciesAndQuotas(role: Role): boolean {
  return role === "Studio Admin";
}

export function canDeleteEvent(role: Role): boolean {
  return role === "Studio Admin";
}

/** Studio Staff & Studio Admin can approve or reject quarantined uploads. */
export function canApproveUploads(role: Role): boolean {
  return STUDIO_ROLES.has(role);
}

/** Event-scoped Admin, Studio Staff, and Studio Admin can manage event participants. */
export function canManageParticipants(role: Role): boolean {
  return role === "Admin" || STUDIO_ROLES.has(role);
}

/** Event-scoped Admin, Studio Staff, and Studio Admin can issue non-Guest invites. */
export function canShareElevatedInvites(role: Role): boolean {
  return role === "Admin" || STUDIO_ROLES.has(role);
}

/**
 * Studio Admin can delete any photo.
 * Event-level Admin can delete Guest-uploaded photos (never studio-delivered originals).
 */
export function canDeletePhoto(
  role: Role,
  photo: Pick<StudioPhoto, "uploadedByRole" | "countsTowardUserQuota">
): boolean {
  if (role === "Studio Admin") return true;
  if (role === "Admin") {
    return photo.uploadedByRole === "Guest" && photo.countsTowardUserQuota;
  }
  return false;
}

/**
 * Determines whether a new upload publishes immediately or enters moderation quarantine.
 * Guest & Admin uploads always quarantine as `pending`.
 */
export function shouldAutoApproveUpload(role: Role, autoApproveStaff: boolean): boolean {
  if (role === "Studio Admin") return true;
  if (role === "Studio Staff") return autoApproveStaff;
  return false;
}

/** Validates that a new family face selfie is distinct from existing enrolled faces. */
export function isDistinctSelfie(
  newSignature: string | undefined,
  existingSignatures: readonly (string | undefined)[]
): boolean {
  if (!newSignature) return true;
  return !existingSignatures.some((sig) => sig !== undefined && sig === newSignature);
}
