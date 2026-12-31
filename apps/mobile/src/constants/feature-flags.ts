/**
 * Feature flags for staged mobile rollouts.
 *
 * `ENABLE_FAMILY_FACES`:
 * Temporarily hidden from Profile & Find My Photos until the face-first UX
 * (photo/selfie picker, event face-cluster tagging, relation chips, and
 * matched-photo gallery) is ready.
 * See `docs/FAMILY-FACES-SPEC.md` for the full research & implementation plan.
 */
export const FEATURE_FLAGS = {
  ENABLE_FAMILY_FACES: false,
  ENABLE_FONT_PICKER: false,
} as const;
