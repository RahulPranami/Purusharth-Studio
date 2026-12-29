import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Returns `false` during SSR and the initial client hydration pass,
 * then `true` immediately after hydration completes.
 * Prevents client-only storage (localStorage / IndexedDB) from mutating
 * streamed <Suspense> boundaries mid-hydration.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
