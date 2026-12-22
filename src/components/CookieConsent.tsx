import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Moon, RotateCcw, Shield, SlidersHorizontal, Sun, X } from "lucide-react";
import { usePortfolio } from "../context/PortfolioContext";
import { MOTION_DURATION, MOTION_EASE, usePrefersReducedMotion } from "../motion/tokens";
import {
  getConsentPreferences,
  hasSeenSessionWelcome,
  markSessionWelcomeSeen,
  resetConsentPreferences,
  saveConsentPreferences,
} from "../services/consent";

export default function CookieConsent() {
  const { theme, setTheme, rememberTheme, setRememberTheme } = usePortfolio();
  const reduced = usePrefersReducedMotion();

  const [isVisible, setIsVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsAllowed, setAnalyticsAllowed] = useState<boolean>(() => {
    const existing = getConsentPreferences();
    return existing ? existing.anonymousAnalytics : false;
  });
  const [hasSavedConsent, setHasSavedConsent] = useState<boolean>(() =>
    Boolean(getConsentPreferences())
  );

  useEffect(() => {
    const existing = getConsentPreferences();
    setHasSavedConsent(Boolean(existing));
    if (existing) {
      setAnalyticsAllowed(existing.anonymousAnalytics);
    }

    if (!existing || !hasSeenSessionWelcome()) {
      const timer = setTimeout(() => setIsVisible(true), 600);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const handleOpenSettings = () => {
      const existing = getConsentPreferences();
      setHasSavedConsent(Boolean(existing));
      setAnalyticsAllowed(existing ? existing.anonymousAnalytics : false);
      setShowPreferences(true);
      setIsVisible(true);
    };

    const handleResetEvent = () => {
      resetConsentPreferences();
      setAnalyticsAllowed(false);
      setHasSavedConsent(false);
      setShowPreferences(false);
      setIsVisible(true);
    };

    window.addEventListener("sayam_open_privacy_settings", handleOpenSettings);
    window.addEventListener("sayam_reset_consent", handleResetEvent);
    return () => {
      window.removeEventListener("sayam_open_privacy_settings", handleOpenSettings);
      window.removeEventListener("sayam_reset_consent", handleResetEvent);
    };
  }, []);

  const dismissPanel = () => {
    markSessionWelcomeSeen();
    setIsVisible(false);
    setShowPreferences(false);
  };

  const handleAcceptAll = () => {
    saveConsentPreferences({
      mode: "all",
      functionalStorage: true,
      anonymousAnalytics: true,
    });
    setAnalyticsAllowed(true);
    setHasSavedConsent(true);
    dismissPanel();
  };

  const handleRejectOptional = () => {
    saveConsentPreferences({
      mode: "essential-only",
      functionalStorage: true,
      anonymousAnalytics: false,
    });
    setAnalyticsAllowed(false);
    setHasSavedConsent(true);
    dismissPanel();
  };

  const handleSaveCustom = () => {
    saveConsentPreferences({
      mode: "custom",
      functionalStorage: true,
      anonymousAnalytics: analyticsAllowed,
    });
    setHasSavedConsent(true);
    dismissPanel();
  };

  const handleResetConsent = () => {
    resetConsentPreferences();
    setAnalyticsAllowed(false);
    setHasSavedConsent(false);
    setShowPreferences(false);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.aside
          id="cookie-consent-banner"
          role="region"
          aria-label="Appearance and privacy preferences"
          initial={reduced ? false : { opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: reduced ? 0 : MOTION_DURATION.normal, ease: MOTION_EASE.out }}
          className="fixed bottom-[calc(116px+env(safe-area-inset-bottom,0px)+0.5rem)] md:bottom-[max(4.5rem,calc(env(safe-area-inset-bottom,0px)+4rem))] left-[max(0.75rem,env(safe-area-inset-left,0.75rem))] sm:left-6 right-[max(0.75rem,env(safe-area-inset-right,0.75rem))] sm:right-auto z-50 max-w-[440px] w-[calc(100%-1.5rem)] sm:w-full font-sans select-text max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain"
        >
          <div className="card ambient-edge p-4 sm:p-5 shadow-[var(--shadow-elevated)] bg-[var(--surface-2)] border-[var(--border-strong)] space-y-3.5">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--accent)] font-semibold">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Appearance &amp; Privacy</span>
                </div>
                <h2 className="text-sm sm:text-base font-bold tracking-tight text-[var(--text)] font-display">
                  {showPreferences ? "Privacy & storage settings" : "Theme & consent controls"}
                </h2>
              </div>

              <button
                type="button"
                onClick={dismissPanel}
                aria-label="Dismiss appearance and privacy panel"
                className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] -mt-1 -mr-1 inline-flex items-center justify-center rounded-[6px] border border-transparent hover:border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Compact Theme + Remember Selector */}
            <div className="p-3 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  Theme
                </span>
                <div className="inline-flex items-center gap-1.5" role="group" aria-label="Choose theme">
                  <button
                    type="button"
                    aria-pressed={theme === "dark"}
                    onClick={() => setTheme("dark")}
                    className={`min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1 rounded-[6px] border text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      theme === "dark"
                        ? "bg-[var(--accent-fill)] border-[var(--accent-fill)] text-[var(--accent-contrast)]"
                        : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Dark</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={theme === "light"}
                    onClick={() => setTheme("light")}
                    className={`min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1 rounded-[6px] border text-xs font-mono font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      theme === "light"
                        ? "bg-[var(--accent-fill)] border-[var(--accent-fill)] text-[var(--accent-contrast)]"
                        : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Light</span>
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border)] cursor-pointer text-xs text-[var(--text-secondary)]">
                <span>Remember my theme across visits</span>
                <input
                  type="checkbox"
                  checked={rememberTheme}
                  onChange={(e) => setRememberTheme(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
                />
              </label>
            </div>

            {!showPreferences ? (
              <div className="space-y-3">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Essential browser storage keeps your site preferences working. Optional analytics
                  stay off unless you choose to enable them.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAcceptAll}
                    className="btn btn-primary min-h-[44px] px-3.5 py-2 text-xs"
                  >
                    Accept
                  </button>

                  <button
                    type="button"
                    onClick={handleRejectOptional}
                    className="btn btn-secondary min-h-[44px] px-3.5 py-2 text-xs"
                  >
                    Reject optional
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPreferences(true)}
                    className="btn btn-ghost min-h-[44px] px-3 py-2 text-xs"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Preferences</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-3 p-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)]">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[var(--text)] flex items-center gap-1.5">
                      <span>Essential browser storage</span>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
                        (Required)
                      </span>
                    </div>
                    <p className="text-[var(--text-muted)] text-[11px] leading-relaxed">
                      Stores theme state, consent choices, and local snapshot cache in browser storage.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={true}
                    disabled
                    className="mt-1 w-4 h-4 accent-[var(--accent)] cursor-not-allowed shrink-0"
                    aria-label="Essential storage (Always active)"
                  />
                </div>

                <label className="flex items-start justify-between gap-3 p-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] cursor-pointer">
                  <div className="space-y-0.5">
                    <div className="font-semibold text-[var(--text)]">
                      Optional analytics (opt-in)
                    </div>
                    <p className="text-[var(--text-muted)] text-[11px] leading-relaxed">
                      Records session page-view metrics using a per-tab session identifier when enabled.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={analyticsAllowed}
                    onChange={(e) => setAnalyticsAllowed(e.target.checked)}
                    className="mt-1 w-5 h-5 accent-[var(--accent)] cursor-pointer shrink-0"
                    aria-label="Optional analytics"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveCustom}
                      className="btn btn-primary min-h-[44px] px-4 py-2 text-xs"
                    >
                      Save preferences
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPreferences(false)}
                      className="btn btn-ghost min-h-[44px] px-3 py-2 text-xs"
                    >
                      Back
                    </button>
                  </div>

                  {hasSavedConsent && (
                    <button
                      type="button"
                      onClick={handleResetConsent}
                      className="btn btn-ghost min-h-[44px] px-2.5 py-2 text-[11px] font-mono"
                      title="Reset saved cookie choices"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
