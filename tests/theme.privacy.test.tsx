import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { renderToString } from "react-dom/server";
import { MotionProvider } from "../src/motion/MotionProvider.tsx";
import { SmoothScrollProvider } from "../src/motion/SmoothScrollProvider.tsx";
import { PortfolioProvider } from "../src/context/PortfolioContext.tsx";
import SiteFooter from "../src/components/SiteFooter.tsx";
import { FullScreenMenu } from "../src/components/layout/FullScreenMenu.tsx";
import Privacy from "../src/pages/Privacy.tsx";
import CookieConsent from "../src/components/CookieConsent.tsx";
import {
  getConsentPreferences,
  isAnalyticsAllowed,
  resetConsentPreferences,
  saveConsentPreferences,
} from "../src/services/consent.ts";

const trackMock = vi.fn();

vi.mock("@vercel/analytics", () => ({
  track: (...args: any[]) => trackMock(...args),
}));

import { trackEvent, AnalyticsEvents } from "../src/services/analytics.ts";

function renderWithProviders(element: React.ReactElement): string {
  return renderToString(
    <MotionProvider>
      <SmoothScrollProvider>
        <PortfolioProvider>{element}</PortfolioProvider>
      </SmoothScrollProvider>
    </MotionProvider>
  );
}

describe("Theme Architecture, Color Integrity, Privacy Consent & Accessible Controls", () => {
  const rootDir = path.resolve(import.meta.dirname, "..");

  beforeEach(() => {
    trackMock.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defines authoritative Dark Olive + Neon Lime and Light Ivory + Deep Olive CSS variables without navy/cyan regressions", () => {
    const indexCss = fs.readFileSync(path.join(rootDir, "src", "index.css"), "utf8");
    const indexHtml = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");

    // Authoritative Dark tokens
    expect(indexCss).toContain("--bg: #1D201A;");
    expect(indexCss).toContain("--surface: #242820;");
    expect(indexCss).toContain("--accent: #C7F04A;");
    expect(indexCss).toContain("--accent-fill: #C7F04A;");
    expect(indexCss).toContain("--accent-contrast: #1D201A;");
    expect(indexCss).toContain("--text: #F2F1E8;");
    expect(indexCss).toContain("--theme-transition: 280ms;");

    // Authoritative Light tokens
    expect(indexCss).toContain("--bg: #F2F1E8;");
    expect(indexCss).toContain("--surface: #F8F8F0;");
    expect(indexCss).toContain("--accent: #53651F;");
    expect(indexCss).toContain("--accent-fill: #B6D83F;");
    expect(indexCss).toContain("--accent-contrast: #1D201A;");
    expect(indexCss).toContain("--text: #1D201A;");

    // Synced pre-hydration theme script externalized to public/theme-init.js for strict CSP compatibility
    const themeInitScript = fs.readFileSync(path.join(rootDir, "public", "theme-init.js"), "utf8");
    expect(indexHtml).toContain('<script src="/theme-init.js"></script>');
    expect(indexHtml).toContain("#1D201A");
    expect(themeInitScript).toContain("#1D201A");
    expect(themeInitScript).toContain("#F2F1E8");
    expect(themeInitScript).toContain("sayam_theme");
    expect(themeInitScript).toContain("sayam_remember_theme");

    // Zero navy/cyan regressions in primary files
    const forbiddenHexPattern = /#(0B1118|0D1723|111D2A|172638|122334|294154|36566B|38BDF8|0EA5E9|0284C7|0369A1|7DD3FC|075985|F3F8FC|EAF4FC|B7CAD9|06131E)/i;
    expect(indexCss).not.toMatch(forbiddenHexPattern);
    expect(indexHtml).not.toMatch(forbiddenHexPattern);
    expect(themeInitScript).not.toMatch(forbiddenHexPattern);
  });

  it("enforces strict opt-in consent and gates analytics tracking cleanly", () => {
    const store: Record<string, string> = {};
    const mockStorage = {
      getItem: (key: string) => (key in store ? store[key] : null),
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
    };

    vi.stubGlobal("window", {
      localStorage: mockStorage,
      sessionStorage: mockStorage,
      dispatchEvent: () => true,
    });
    vi.stubGlobal("CustomEvent", class CustomEvent {
      detail: any;
      type: string;
      constructor(type: string, init?: { detail?: any }) {
        this.type = type;
        this.detail = init?.detail;
      }
    });

    // Initially disallowed before explicit choice
    expect(getConsentPreferences()).toBeNull();
    expect(isAnalyticsAllowed()).toBe(false);
    trackEvent(AnalyticsEvents.NAVIGATE_TAB, { tab: "projects" });
    expect(trackMock).not.toHaveBeenCalled();

    // Rejecting optional keeps analytics off
    saveConsentPreferences({
      mode: "essential-only",
      functionalStorage: true,
      anonymousAnalytics: false,
    });
    expect(isAnalyticsAllowed()).toBe(false);
    trackEvent(AnalyticsEvents.NAVIGATE_TAB, { tab: "projects" });
    expect(trackMock).not.toHaveBeenCalled();

    // Explicit opt-in enables analytics
    saveConsentPreferences({
      mode: "all",
      functionalStorage: true,
      anonymousAnalytics: true,
    });
    expect(isAnalyticsAllowed()).toBe(true);
    trackEvent(AnalyticsEvents.NAVIGATE_TAB, { tab: "projects" });
    expect(trackMock).toHaveBeenCalledTimes(1);
    expect(trackMock).toHaveBeenCalledWith("navigate_tab", { tab: "projects" });

    // Resetting clears consent and disables analytics again
    resetConsentPreferences();
    expect(getConsentPreferences()).toBeNull();
    expect(isAnalyticsAllowed()).toBe(false);
    trackEvent(AnalyticsEvents.CLICK_CTA, { label: "contact" });
    expect(trackMock).toHaveBeenCalledTimes(1);
  });

  it("renders accessible switch controls and Appearance & Privacy settings triggers across navigation and privacy views", () => {
    const footerHtml = renderWithProviders(
      <SiteFooter onNavigateTab={() => {}} theme="dark" toggleTheme={() => {}} />
    );
    expect(footerHtml).toContain('role="switch"');
    expect(footerHtml).toContain('aria-checked="true"');
    expect(footerHtml).toContain("Appearance &amp; Privacy");

    const menuHtml = renderWithProviders(
      <FullScreenMenu
        isOpen={true}
        onClose={() => {}}
        activeTab="home"
        onNavigate={() => {}}
        onOpenResume={() => {}}
        onOpenSearch={() => {}}
        theme="light"
        toggleTheme={() => {}}
      />
    );
    expect(menuHtml).toContain('role="switch"');
    expect(menuHtml).toContain('aria-checked="false"');
    expect(menuHtml).toContain("Appearance &amp; Privacy");

    const privacyHtml = renderWithProviders(<Privacy onNavigateHome={() => {}} />);
    expect(privacyHtml).toContain("Manage Appearance &amp; Privacy");
    expect(privacyHtml).toContain("Reset Consent Choices");
    expect(privacyHtml).toContain("strictly opt-in");

    const cookieConsentSource = fs.readFileSync(
      path.join(rootDir, "src", "components", "CookieConsent.tsx"),
      "utf8"
    );
    expect(cookieConsentSource).toContain("Remember my theme across visits");
    expect(cookieConsentSource).toContain("Optional analytics (opt-in)");
    expect(cookieConsentSource).toContain("Reject optional");
    expect(cookieConsentSource).toContain("Save preferences");
    expect(cookieConsentSource).toContain("sayam_reset_consent");

    // SSR smoke render for CookieConsent (no window errors)
    const consentHtml = renderWithProviders(<CookieConsent />);
    expect(typeof consentHtml).toBe("string");
  });
});
