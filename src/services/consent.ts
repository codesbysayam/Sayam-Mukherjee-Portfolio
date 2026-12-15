/**
 * Privacy, Storage & Consent Service
 * Enforces strict opt-in consent before any optional analytics events are recorded,
 * while tracking single-session compact appearance/privacy welcome dismissal safely.
 */

export type ConsentMode = "all" | "essential-only" | "custom";

export interface ConsentPreferences {
  mode: ConsentMode;
  functionalStorage: boolean; // Theme & navigation preferences stored locally
  anonymousAnalytics: boolean; // Strict opt-in analytics flag
  timestamp: number;
}

const CONSENT_STORAGE_KEY = "sayam_cookie_consent";
const SESSION_WELCOME_KEY = "sayam_session_welcome_seen";

function safeGetLocal(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetLocal(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable in restricted contexts
  }
}

function safeRemoveLocal(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Storage may be unavailable in restricted contexts
  }
}

function safeGetSession(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetSession(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Storage may be unavailable in restricted contexts
  }
}

export function getConsentPreferences(): ConsentPreferences | null {
  const item = safeGetLocal(CONSENT_STORAGE_KEY);
  if (!item) return null;
  try {
    const parsed = JSON.parse(item) as Partial<ConsentPreferences>;
    if (typeof parsed.anonymousAnalytics !== "boolean") return null;
    return {
      mode: parsed.mode || (parsed.anonymousAnalytics ? "all" : "essential-only"),
      functionalStorage: parsed.functionalStorage !== false,
      anonymousAnalytics: parsed.anonymousAnalytics,
      timestamp: typeof parsed.timestamp === "number" ? parsed.timestamp : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveConsentPreferences(
  prefs: Omit<ConsentPreferences, "timestamp">
): ConsentPreferences {
  const completePrefs: ConsentPreferences = {
    mode: prefs.mode,
    functionalStorage: true,
    anonymousAnalytics: Boolean(prefs.anonymousAnalytics),
    timestamp: Date.now(),
  };

  safeSetLocal(CONSENT_STORAGE_KEY, JSON.stringify(completePrefs));

  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(
        new CustomEvent("sayam_consent_updated", { detail: completePrefs })
      );
    } catch {
      // Ignore dispatch error
    }
  }

  return completePrefs;
}

export function resetConsentPreferences(): void {
  safeRemoveLocal(CONSENT_STORAGE_KEY);
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new CustomEvent("sayam_consent_reset"));
    } catch {
      // Ignore dispatch error
    }
  }
}

export function isAnalyticsAllowed(): boolean {
  if (typeof window === "undefined") return false;
  const consent = getConsentPreferences();
  if (!consent) return false;
  return consent.anonymousAnalytics === true;
}

export function hasSeenSessionWelcome(): boolean {
  return safeGetSession(SESSION_WELCOME_KEY) === "1";
}

export function markSessionWelcomeSeen(): void {
  safeSetSession(SESSION_WELCOME_KEY, "1");
}
