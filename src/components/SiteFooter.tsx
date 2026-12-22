import React from "react";
import { Sun, Moon, ArrowUpRight, ArrowUp, SlidersHorizontal } from "lucide-react";
import { SAYAM_DATA } from "../data";
import { SOCIAL_LINKS } from "../data/siteContent";
import ClosingFluidCanvas from "./motion/ClosingFluidCanvas";
import { EditorialReveal, LineReveal } from "../motion/Reveal";
import { usePrefersReducedMotion } from "../motion/tokens";
import { scrollWindowToTop, useSmoothScroll } from "../motion/SmoothScrollProvider";

type FooterTab =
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
  | "terms";

type FooterLink =
  | {
      label: string;
      href: string;
      tab: FooterTab;
      external?: false;
    }
  | {
      label: string;
      href: string;
      external: true;
      ariaLabel: string;
    };

type FooterGroup = {
  title: string;
  links: FooterLink[];
};

const FOOTER_GROUPS: readonly FooterGroup[] = [
  {
    title: "EXPLORE",
    links: [
      { label: "Home", tab: "home", href: "/" },
      { label: "About", tab: "about", href: "/about" },
      { label: "Skills", tab: "skills", href: "/skills" },
      { label: "Ecosystem", tab: "ecosystem", href: "/ecosystem" },
    ],
  },
  {
    title: "WORK",
    links: [
      { label: "Projects", tab: "projects", href: "/projects" },
      { label: "Certificates", tab: "certificates", href: "/certificates" },
      { label: "Journal", tab: "journal", href: "/journal" },
      { label: "GitHub Telemetry", tab: "github", href: "/github" },
    ],
  },
  {
    title: "PROFILES",
    links: [
      {
        label: "GitHub",
        href: SOCIAL_LINKS.github,
        external: true,
        ariaLabel: "GitHub profile (opens in a new tab)",
      },
      {
        label: "LinkedIn",
        href: SOCIAL_LINKS.linkedin,
        external: true,
        ariaLabel: "LinkedIn profile (opens in a new tab)",
      },
      {
        label: "LeetCode",
        href: SOCIAL_LINKS.leetcode,
        external: true,
        ariaLabel: "LeetCode profile (opens in a new tab)",
      },
      {
        label: "Codolio",
        href: SOCIAL_LINKS.codolio,
        external: true,
        ariaLabel: "Codolio profile (opens in a new tab)",
      },
      {
        label: "YouTube",
        href: SOCIAL_LINKS.youtube,
        external: true,
        ariaLabel: "YouTube channel (opens in a new tab)",
      },
      {
        label: "Instagram",
        href: SOCIAL_LINKS.instagram,
        external: true,
        ariaLabel: "Instagram profile (opens in a new tab)",
      },
    ],
  },
  {
    title: "INFORMATION",
    links: [
      { label: "Contact", tab: "contact", href: "/contact" },
      { label: "Privacy", tab: "privacy", href: "/privacy" },
      { label: "Terms", tab: "terms", href: "/terms" },
    ],
  },
];

export interface SiteFooterProps {
  onNavigateTab: (tab: FooterTab) => void;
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
      className="relative overflow-hidden w-full bg-[#171B14] text-[#F2F1E8] border-t border-[#3A4031] font-sans pb-[calc(128px+env(safe-area-inset-bottom,0px))] md:pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))]"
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
                <div className="text-xs font-mono uppercase tracking-[0.1em] text-[#A6A99A]">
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
                  className="min-h-[44px] px-3.5 rounded-[6px] border border-[#3A4031] bg-transparent text-[#C3C5B8] hover:border-[#C7F04A] hover:text-[#C7F04A] transition-colors cursor-pointer inline-flex items-center gap-2 text-xs font-mono"
                  aria-label="Open appearance and privacy preferences"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#C7F04A]" aria-hidden="true" />
                  <span>Appearance &amp; Privacy</span>
                </button>

                <button
                  type="button"
                  onClick={scrollToTop}
                  className="min-h-[44px] px-3.5 rounded-[6px] border border-[#3A4031] bg-transparent text-[#A6A99A] hover:text-[#F2F1E8] hover:border-[#F2F1E8] transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs font-mono group"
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

        {/* CATEGORY-WISE DIRECTORY TABLE */}
        <EditorialReveal delay={0.06} distance={12}>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(210px,0.75fr)_minmax(0,2fr)] xl:grid-cols-[minmax(240px,0.85fr)_minmax(0,2fr)] gap-10 lg:gap-10 xl:gap-16 pb-10 border-b border-[#3A4031] items-start">
            {/* LEFT — BRAND IDENTITY */}
            <div className="max-w-[360px] space-y-3 min-w-0">
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, "home")}
                className="font-display font-extrabold text-[1.05rem] sm:text-lg tracking-[-0.02em] text-[#F2F1E8] hover:text-[#C7F04A] transition-colors inline-block rounded-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C7F04A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#171B14]"
              >
                SAYAM MUKHERJEE
              </a>
              <div className="space-y-1.5 text-[0.875rem] leading-[1.68] text-[#A6A99A]">
                <p className="text-[#C3C5B8] font-medium">
                  B.Tech CSE (AI &amp; ML) undergraduate at KIIT University.
                </p>
                <p>
                  Exploring full-stack engineering, machine learning, and algorithms.
                </p>
              </div>
            </div>

            {/* RIGHT — FOUR-CATEGORY NAVIGATION DIRECTORY */}
            <nav
              aria-label="Footer navigation"
              className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-7 min-[360px]:gap-x-6 sm:gap-x-8 sm:gap-y-8 lg:gap-x-6 xl:gap-x-9 items-start min-w-0"
            >
              {FOOTER_GROUPS.map((group) => (
                <div key={group.title} className="min-w-0">
                  <h3 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A6A99A]">
                    {group.title}
                  </h3>
                  <div
                    className="w-full h-px bg-[#3A4031] my-3.5"
                    aria-hidden="true"
                  />
                  <ul className="m-0 p-0 list-none grid gap-0.5">
                    {group.links.map((link) => {
                      if (link.external === true) {
                        return (
                          <li key={`${group.title}-${link.label}`} className="min-w-0">
                            <a
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={link.ariaLabel}
                              className="group min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] py-1.5 flex items-center justify-between gap-2 text-[0.875rem] leading-[1.45] text-[#C3C5B8] hover:text-[#C7F04A] active:text-[#C7F04A] transition-colors duration-200 rounded-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C7F04A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171B14]"
                            >
                              <span className="min-w-0 break-words">{link.label}</span>
                              <ArrowUpRight
                                className="w-3.5 h-3.5 shrink-0 text-[#858A7A] group-hover:text-[#C7F04A] group-hover:translate-x-[2px] group-hover:-translate-y-[2px] transition-all duration-200"
                                aria-hidden="true"
                              />
                            </a>
                          </li>
                        );
                      }

                      const isActive = activeTab === link.tab;
                      return (
                        <li key={`${group.title}-${link.label}`} className="min-w-0">
                          <a
                            href={link.href}
                            onClick={(e) => handleLinkClick(e, link.tab)}
                            aria-current={isActive ? "page" : undefined}
                            className={`min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] py-1.5 flex items-center text-[0.875rem] leading-[1.45] transition-colors duration-200 rounded-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C7F04A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171B14] break-words ${
                              isActive
                                ? "text-[#C7F04A] font-semibold"
                                : "text-[#C3C5B8] hover:text-[#C7F04A] active:text-[#C7F04A]"
                            }`}
                          >
                            {link.label}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
        </EditorialReveal>

        {/* BOTTOM FOOTER BAR */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-4 text-xs font-mono text-[#A6A99A] tabular-nums">
          <span>© {currentYear} Sayam Mukherjee</span>
          <span className="text-[#858A7A]">Designed with intent · Built with precision</span>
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
