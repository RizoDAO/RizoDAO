"use client";
import { useCallback, useEffect, useState } from "react";
import type { RewardsData } from "@/components/tokens/types";

/** Loads the user's RIZO points balance and history from /api/user/rewards. */
export function useRewards(userEmail: string | null | undefined) {
  const [data, setData] = useState<RewardsData | null>(null);
  // Without an email there is nothing to load, so we start in the "not loading" state.
  const [cargando, setCargando] = useState(() => Boolean(userEmail));

  const refetch = useCallback(() => {
    if (!userEmail) return;
    fetch(`/api/user/rewards?email=${encodeURIComponent(userEmail)}`)
      .then((r) => r.json())
      .then((d) => { if (d.tokens !== undefined) setData(d); })
      .catch(console.error)
      .finally(() => setCargando(false));
  }, [userEmail]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, cargando, refetch };
}
