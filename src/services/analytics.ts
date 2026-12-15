/**
 * Privacy-Preserving Analytics Service
 * Wraps @vercel/analytics tracking behind strict explicit opt-in consent.
 */

import { track } from "@vercel/analytics";
import { isAnalyticsAllowed } from "./consent";

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  if (typeof window === "undefined") return;
  if (!isAnalyticsAllowed()) return;

  try {
    track(eventName, properties);
  } catch {
    // Fail silently without impacting UI
  }
}

export const AnalyticsEvents = {
  NAVIGATE_TAB: "navigate_tab",
  CLICK_CTA: "click_primary_cta",
  VIEW_PROJECT: "view_project",
  GITHUB_SNAPSHOT_RETRY: "github_snapshot_retry",
  OPEN_RESUME: "open_resume",
  SUBMIT_CONTACT: "submit_contact_inquiry",
} as const;
