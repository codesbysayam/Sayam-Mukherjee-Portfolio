import React from "react";
import { Sun, Moon, ArrowUpRight, ArrowUp, SlidersHorizontal } from "lucide-react";
import { SAYAM_DATA } from "../data";
import { SOCIAL_LINKS } from "../data/siteContent";
import ClosingFluidCanvas from "./motion/ClosingFluidCanvas";
import { EditorialReveal, LineReveal } from "../motion/Reveal";
import { usePrefersReducedMotion } from "../motion/tokens";
import { scrollWindowToTop, useSmoothScroll } from "../motion/SmoothScrollProvider";

export interface SiteFooterProps {
  onNavigateTab: (
    tab:
      | "home"
      | "about"
      | "projects"
      | "skills"
      | "ecosystem"
      | "certificates"
      | "journal"
      | "github"
      | "contact"
      | "privacy"
      | "terms"
  ) => void;
  activeTab?: string;
  theme?: "dark" | "light";
  toggleTheme?: () => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  onNavigateTab,
  activeTab,
  theme,
  toggleTheme,
}) => {
  const reduced = usePrefersReducedMotion();
  const lenis = useSmoothScroll();
  const currentYear = new Date().getFullYear();

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    tab:
      | "home"
      | "about"
      | "projects"
      | "skills"
      | "ecosystem"
      | "certificates"
      | "journal"
      | "github"
      | "contact"
      | "privacy"
      | "terms"
  ) => {
    e.preventDefault();
    onNavigateTab(tab);
  };

  const scrollToTop = () => {
    scrollWindowToTop(lenis, reduced, false);
  };

  return (
    <footer
      id="site-footer"
      className="relative overflow-hidden w-full bg-[#171B14] text-[#F2F1E8] border-t border-[#3A4031] font-sans pb-[calc(76px+env(safe-area-inset-bottom,0px))] md:pb-[max(2.5rem,env(safe-area-inset-bottom,2.5rem))]"
      style={{
        paddingTop: "clamp(2.75rem, 5vw, 4.5rem)",
      }}
    >
      <ClosingFluidCanvas tone="dark" />
      <div
        className="relative z-10 w-full mx-auto space-y-10"
        style={{
          width: "min(100%, var(--container-standard, 1440px))",
          paddingInline: "var(--page-gutter, clamp(1rem, 4vw, 3rem))",
        }}
      >
        {/* SINGLE CONCISE EDITORIAL HEADER ROW */}
        <EditorialReveal distance={12}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 items-end">
            <div className="lg:col-span-7 space-y-2.5">
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#C7F04A] font-semibold block">
                Sayam Mukherjee · Bhubaneswar &amp; Hooghly
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-[1.14] text-[#F2F1E8]">
                Thoughtful software systems,{" "}
                <span className="font-serif-editorial italic font-normal text-[#C7F04A]">
                  built from fundamentals.
                </span>
              </h2>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col lg:items-end justify-between gap-4">
              <div className="lg:text-right space-y-1">
                <div className="text-xs font-mono uppercase tracking-[0.1em] text-[#B5B8AA]">
                  Email
                </div>
                <a
                  href={`mailto:${SAYAM_DATA.socials.email}`}
                  className="text-sm sm:text-base font-bold text-[#F2F1E8] hover:text-[#C7F04A] transition-colors inline-flex items-center gap-1.5 group break-all sm:break-normal max-w-full"
                >
                  <span>{SAYAM_DATA.socials.email}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-[#C7F04A] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {toggleTheme && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={theme === "dark"}
                    onClick={toggleTheme}
                    className="min-h-[44px] px-3.5 rounded-[6px] border border-[#3A4031] bg-[#1D201A] text-[#F2F1E8] hover:border-[#C7F04A] hover:text-[#C7F04A] transition-colors cursor-pointer inline-flex items-center gap-2 text-xs font-mono"
                    title={theme === "dark" ? "Switch to Light theme" : "Switch to Dark theme"}
                    aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                  >
                    {theme === "dark" ? (
                      <>
                        <Sun className="w-3.5 h-3.5 text-[#C7F04A]" />
                        <span>Paper Mode</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-3.5 h-3.5 text-[#C7F04A]" />
                        <span>Ink Mode</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("sayam_open_privacy_settings"));
                    }
                  }}
                  className="min-h-[44px] px-3.5 rounded-[6px] border border-[#3A4031] bg-transparent text-[#D4D6CA] hover:border-[#C7F04A] hover:text-[#C7F04A] transition-colors cursor-pointer inline-flex items-center gap-2 text-xs font-mono"
                  aria-label="Open appearance and privacy preferences"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#C7F04A]" aria-hidden="true" />
                  <span>Appearance &amp; Privacy</span>
                </button>

                <button
                  type="button"
                  onClick={scrollToTop}
                  className="min-h-[44px] px-3.5 rounded-[6px] border border-[#3A4031] bg-transparent text-[#B5B8AA] hover:text-[#F2F1E8] hover:border-[#F2F1E8] transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs font-mono group"
                  aria-label="Back to top"
                >
                  <ArrowUp className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-y-0.5" />
                  <span>Top</span>
                </button>
              </div>
            </div>
          </div>
          <LineReveal className="!bg-[#3A4031]" />
        </EditorialReveal>

        {/* NAVIGATION & SOCIAL LINKS */}
        <EditorialReveal delay={0.06} distance={12}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#3A4031] text-sm">
            <div className="md:col-span-4 space-y-2">
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, "home")}
                className="font-display font-extrabold text-base tracking-tight text-[#F2F1E8] hover:text-[#C7F04A] transition-colors inline-block"
              >
                SAYAM MUKHERJEE
              </a>
              <p className="text-xs text-[#B5B8AA] leading-relaxed max-w-xs">
                B.Tech CSE (AI &amp; ML) undergraduate at KIIT University exploring full-stack engineering, machine learning, and algorithms.
              </p>
            </div>

            <div className="md:col-span-5">
              <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#B5B8AA] mb-3">
                Sections
              </div>
              <nav
                aria-label="Footer Navigation"
                className="grid grid-cols-2 sm:grid-cols-3 gap-y-2 gap-x-4 text-xs font-medium"
              >
                {(
                  [
                    ["home", "Home"],
                    ["about", "About"],
                    ["projects", "Projects"],
                    ["skills", "Skills"],
                    ["ecosystem", "Ecosystem"],
                    ["certificates", "Certificates"],
                    ["journal", "Journal"],
                    ["github", "GitHub Telemetry"],
                    ["contact", "Contact"],
                    ["privacy", "Privacy"],
                    ["terms", "Terms"],
                  ] as const
                ).map(([tab, label]) => (
                  <a
                    key={tab}
                    href={tab === "home" ? "/" : `/${tab}`}
                    onClick={(e) => handleLinkClick(e, tab)}
                    className={`py-1 transition-colors ${
                      activeTab === tab
                        ? "text-[#C7F04A] font-bold"
                        : "text-[#D4D6CA] hover:text-[#C7F04A]"
                    }`}
                  >
                    {label}
                  </a>
                ))}
              </nav>
            </div>

            <div className="md:col-span-3">
              <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#B5B8AA] mb-3">
                Profiles
              </div>
              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs font-mono">
                <a
                  href={SOCIAL_LINKS.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D4D6CA] hover:text-[#C7F04A] py-1 transition-colors"
                >
                  GitHub ↗
                </a>
                <a
                  href={SOCIAL_LINKS.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D4D6CA] hover:text-[#C7F04A] py-1 transition-colors"
                >
                  LinkedIn ↗
                </a>
                <a
                  href={SOCIAL_LINKS.leetcode}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D4D6CA] hover:text-[#C7F04A] py-1 transition-colors"
                >
                  LeetCode ↗
                </a>
                <a
                  href={SOCIAL_LINKS.codolio}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D4D6CA] hover:text-[#C7F04A] py-1 transition-colors"
                >
                  Codolio ↗
                </a>
                <a
                  href={SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D4D6CA] hover:text-[#C7F04A] py-1 transition-colors"
                >
                  YouTube ↗
                </a>
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D4D6CA] hover:text-[#C7F04A] py-1 transition-colors"
                >
                  Instagram ↗
                </a>
              </div>
            </div>
          </div>
        </EditorialReveal>

        {/* BOTTOM LINE */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono text-[#B5B8AA] tabular-nums">
          <span>© {currentYear} Sayam Mukherjee · Built with clarity.</span>
          <span className="tracking-wider">sayammukherjee.in</span>
        </div>
      </div>

      {/* Print-only summary */}
      <div className="hidden print:block max-w-7xl mx-auto px-6 pt-6 mt-6 border-t border-zinc-300 text-black">
        <h2 className="text-lg font-bold font-display">Sayam Mukherjee</h2>
        <p className="text-xs font-mono mt-0.5 text-zinc-600">
          AI &amp; ML CSE Undergraduate · Portfolio
        </p>
        <div className="mt-3 flex flex-col gap-1 text-xs text-zinc-800">
          <p>
            <strong>Email:</strong> {SAYAM_DATA.socials.email}
          </p>
          <p>
            <strong>LinkedIn:</strong> {SAYAM_DATA.socials.linkedin}
          </p>
          <p>
            <strong>GitHub:</strong> {SAYAM_DATA.socials.github}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
