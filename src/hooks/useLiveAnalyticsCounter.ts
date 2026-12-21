import { useEffect, useState } from "react";

export interface LiveAnalyticsCounterState {
  totalVisits: number | null;
  isLive: boolean;
}

const VISIBILITY_REFRESH_MIN_INTERVAL_MS = 30_000;

export function useLiveAnalyticsCounter(): LiveAnalyticsCounterState {
  const [totalVisits, setTotalVisits] = useState<number | null>(null);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    let lastFetchAt = 0;
    let activeController: AbortController | null = null;

    const fetchLiveSummary = async (force = false) => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        if (active) setIsLive(false);
        return;
      }
      const now = Date.now();
      if (!force && now - lastFetchAt < VISIBILITY_REFRESH_MIN_INTERVAL_MS) {
        return;
      }
      lastFetchAt = now;

      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        const res = await fetch("/api/analytics/live", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) {
          if (active) setIsLive(false);
          return;
        }
        const data = (await res.json().catch(() => null)) as {
          totalVisits?: unknown;
          source?: unknown;
        } | null;

        if (!active) return;
        if (typeof data?.totalVisits === "number" && Number.isFinite(data.totalVisits)) {
          const sanitized = Math.max(0, Math.trunc(data.totalVisits));
          setTotalVisits((prev) =>
            prev === null ? sanitized : Math.max(prev, sanitized)
          );
          setIsLive(data.source === "firestore");
        }
      } catch {
        if (active && !controller.signal.aborted) {
          setIsLive(false);
        }
      }
    };

    // 1. Hydrate immediately from Firestore-backed server projection
    void fetchLiveSummary(true);

    // 2. Listen for immediate client-side telemetry updates
    const handleVisitRecorded = (event: Event) => {
      const detail = (event as CustomEvent<{ totalVisits?: number }>).detail;
      if (
        active &&
        typeof detail?.totalVisits === "number" &&
        Number.isFinite(detail.totalVisits)
      ) {
        const sanitized = Math.max(0, Math.trunc(detail.totalVisits));
        setTotalVisits((prev) =>
          prev === null ? sanitized : Math.max(prev, sanitized)
        );
        setIsLive(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void fetchLiveSummary(false);
      }
    };

    const handleOnline = () => {
      void fetchLiveSummary(true);
    };

    const handleOffline = () => {
      if (active) setIsLive(false);
    };

    window.addEventListener("sayam_analytics_visit_recorded", handleVisitRecorded);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      active = false;
      activeController?.abort();
      window.removeEventListener(
        "sayam_analytics_visit_recorded",
        handleVisitRecorded
      );
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { totalVisits, isLive };
}
