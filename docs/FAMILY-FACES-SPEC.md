# Family & Friends Face Matching — Future Spec

**Status:** Deferred behind `FEATURE_FLAGS.ENABLE_FAMILY_FACES = false` in [`apps/mobile/src/constants/feature-flags.ts`](../apps/mobile/src/constants/feature-flags.ts).

## Existing Code (Kept Intact)
- Screen: [`apps/mobile/src/app/(app)/family-faces.tsx`](../apps/mobile/src/app/(app)/family-faces.tsx)
- State & persistence: `familyFaces`, `addFamilyFace`, `toggleFamilyAutoMatch` in [`apps/mobile/src/context/studio-context.tsx`](../apps/mobile/src/context/studio-context.tsx)
- Hidden entry points:
  1. `Add Family Member Face` row in [`apps/mobile/src/app/(app)/(tabs)/profile.tsx`](../apps/mobile/src/app/(app)/(tabs)/profile.tsx)
  2. `Family & Friends` preference row in [`apps/mobile/src/app/(app)/(tabs)/profile.tsx`](../apps/mobile/src/app/(app)/(tabs)/profile.tsx)
  3. `Add Family Face` button in [`apps/mobile/src/app/(app)/event/[id]/face-match.tsx`](../apps/mobile/src/app/(app)/event/[id]/face-match.tsx)

## Why It Was Paused
- Current `+ Add` form only accepts a text name (`e.g. Rajesh Patel`) with no selfie/photo upload or face-cluster selection.
- Cards only show a static subtitle and an auto-match switch — no matched photo count and no tap-to-view filtered gallery.

## Recommended UX (Google Photos / Kwikpic Pattern)
1. **Two ways to add a person:**
   - **Tag from Event (zero-friction):** Show unlabeled face clusters already detected in the user's events; tap a face and enter a name.
   - **Take / Pick a Photo:** Use `expo-image-picker` / `expo-camera` to pick a clear portrait, crop/preview it in a circle, and save the face reference.
2. **Relation chips:** Quick-select pills (`Spouse`, `Parent`, `Child`, `Sibling`, `Friend`) instead of a generic `FAMILY` badge.
3. **Payoff on every card:**
   - Circular face avatar + relation chip + `"N photos found"` badge.
   - Tapping a card opens a filtered gallery of all matched photos for that person across events.
   - Keep `Auto-match new events` toggle and add a `Remove` action.
4. **Backend readiness:** Only re-enable `ENABLE_FAMILY_FACES = true` once the AI face-clustering / embedding endpoint supports querying by secondary face IDs.
