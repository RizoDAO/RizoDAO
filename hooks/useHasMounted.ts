"use client";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during SSR and hydration, true afterwards. Use it to defer rendering of
 * client-only state (e.g. the localStorage-persisted cart) and avoid hydration mismatches.
 */
export function useHasMounted() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
