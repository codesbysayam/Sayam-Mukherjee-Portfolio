import { useState, useMemo, memo, type KeyboardEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BriefcaseBusiness,
  Clapperboard,
  HandHeart,
  GitBranch,
  ArrowUpRight,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { EXTENDED_DATA } from "../data/extendedData";
import { SOCIAL_LINKS } from "../data/siteContent";
import { EditorialSectionHeader } from "./common/EditorialSectionHeader";
import { LineReveal } from "../motion/Reveal";
import { MOTION_EASE, usePrefersReducedMotion } from "../motion/tokens";

type TrackId = "Freelancing" | "Content Creation" | "Volunteer" | "Open Source";

interface TrackMeta {
  id: TrackId;
  label: string;
  summary: string;
  icon: LucideIcon;
  contributionsOverride?: string[];
  focusOverride?: string[];
  action?:
    | {
        kind: "external";
        context: string;
        label: string;
        href: string;
      }
    | {
        kind: "showcase";
        context: string;
        label: string;
      };
}

interface ExperienceRecord {
  type: TrackId;
  role: string;
  company: string;
  platform?: string;
  period?: string;
  description?: string[];
  skills?: string[];
}

const TRACK_META: readonly TrackMeta[] = [
  {
    id: "Freelancing",
    label: "Freelancing",
    summary: "Independent projects and client delivery",
    icon: BriefcaseBusiness,
    action: {
      kind: "external",
      context: "Fiverr Profile · Client Design Delivery",
      label: "View Fiverr Profile",
      href: SOCIAL_LINKS.fiverr,
    },
  },
  {
    id: "Content Creation",
    label: "Content Creation",
    summary: "Technical tutorials and visual storytelling",
    icon: Clapperboard,
    contributionsOverride: [
      "Produced technical tutorials, algorithmic breakdowns, and visual explainer series across educational YouTube channels (Technical AZ, Daily Decipher, and Obsidian Optics).",
      "Practiced visual storytelling, clear pacing, and audience-centered framing—lessons that carry directly into software interface design.",
    ],
    focusOverride: [
      "Video Editing",
      "Technical Storytelling",
      "Visual Hierarchy",
      "Audience Clarity",
    ],
    action: {
      kind: "showcase",
      context: "Channels & video archive live on Video Showcase",
      label: "View Video Showcase",
    },
  },
  {
    id: "Volunteer",
    label: "Volunteer Work",
    summary: "Campus laboratory support and teamwork",
    icon: HandHeart,
  },
  {
    id: "Open Source",
    label: "Open Source",
    summary: "Public repositories and collaborative code",
    icon: GitBranch,
    action: {
      kind: "external",
      context: "GitHub Profile · Public Repositories",
      label: "View GitHub Profile",
      href: SOCIAL_LINKS.github,
    },
  },
] as const;

interface ExperienceSectionProps {
  onNavigateToShowcase?: () => void;
}

function ExperienceSectionComponent({ onNavigateToShowcase }: ExperienceSectionProps) {
  const [activeTab, setActiveTab] = useState<TrackId>("Freelancing");
  const reduced = usePrefersReducedMotion();

  const tracks = useMemo(() => {
    const records = EXTENDED_DATA.experience as ExperienceRecord[];
    return TRACK_META.map((meta, index) => {
      const record = records.find((exp) => exp.type === meta.id);
      return {
        ...meta,
        indexLabel: String(index + 1).padStart(2, "0"),
        role: record?.role || meta.label,
        organization: record?.company || "",
        platform: record?.platform || "",
        period: record?.period || "",
        contributions: meta.contributionsOverride ?? record?.description ?? [],
        focusAreas: meta.focusOverride ?? record?.skills ?? [],
      };
    });
  }, []);

  const selectedTrack = tracks.find((t) => t.id === activeTab) ?? tracks[0];

  const handleShowcaseClick = () => {
    if (onNavigateToShowcase) {
      onNavigateToShowcase();
    } else {
      window.dispatchEvent(
        new CustomEvent("portfolio-navigate-tab", { detail: "showcase" })
      );
    }
  };

  const handleTrackKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (idx + 1) % tracks.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (idx - 1 + tracks.length) % tracks.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = tracks.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const target = tracks[nextIdx];
      setActiveTab(target.id);
      const btn = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
        "button[data-track-btn]"
      )[nextIdx];
      btn?.focus();
    }
  };

  return (
    <section
      id="about-experience"
      className="w-full min-w-0 space-y-8 font-sans"
      aria-label="Experience and Contributions"
    >
      <div id="professional-experience" className="space-y-6 sm:space-y-7">
        {/* Section Introduction */}
        <EditorialSectionHeader
          eyebrow="Experience / Contributions"
          title="Where I Build,"
          italicHighlight="Create & Contribute."
          description="Practical experience across freelance design delivery, technical communication, community initiatives, and open-source collaboration."
        >
          <p className="font-mono text-[11px] sm:text-xs tracking-[0.08em] text-[var(--text-muted)] tabular-nums sm:whitespace-nowrap">
            04 Tracks
            <span className="mx-2 text-[var(--text-faint)]" aria-hidden="true">
              ·
            </span>
            2023 – Present
          </p>
        </EditorialSectionHeader>

        <LineReveal />

        {/* Interactive Four-Track Selector */}
        <div
          className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 lg:gap-4"
          role="group"
          aria-label="Select an experience track"
        >
          {tracks.map((track, idx) => {
            const Icon = track.icon;
            const isActive = activeTab === track.id;

            return (
              <button
                key={track.id}
                type="button"
                data-track-btn
                aria-pressed={isActive}
                onClick={() => setActiveTab(track.id)}
                onKeyDown={(e) => handleTrackKeyDown(e, idx)}
                className={`relative group flex flex-col justify-between h-full min-w-0 min-h-[124px] sm:min-h-[144px] p-3.5 sm:p-5 rounded-[10px] border text-left overflow-hidden cursor-pointer transition-[background-color,border-color,transform] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2 ${
                  isActive
                    ? "bg-[var(--surface-2)] border-[var(--accent)]/60 text-[var(--text)]"
                    : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:-translate-y-[1px]"
                }`}
              >
                {/* Top Index & Directional Indicator */}
                <div className="flex items-center justify-between gap-2 w-full">
                  <span
                    className={`font-mono text-[11px] font-medium tabular-nums tracking-[0.06em] transition-colors duration-200 ${
                      isActive ? "text-[var(--accent)]" : "text-[var(--text-faint)]"
                    }`}
                  >
                    {track.indexLabel}
                  </span>
                  <ArrowUpRight
                    className={`w-3.5 h-3.5 shrink-0 transition-[transform,opacity,color] duration-200 ${
                      isActive
                        ? "text-[var(--accent)] opacity-100 translate-x-[1px] -translate-y-[1px]"
                        : "text-[var(--text-faint)] opacity-60 group-hover:opacity-100 group-hover:text-[var(--text)]"
                    }`}
                    aria-hidden="true"
                  />
                </div>

                {/* Icon & Copy */}
                <div className="mt-4 sm:mt-5 space-y-2.5 min-w-0">
                  <div
                    className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-[6px] border transition-colors duration-200 ${
                      isActive
                        ? "bg-[var(--accent)]/12 border-[var(--accent)]/35 text-[var(--accent)]"
                        : "bg-[var(--surface-3)]/70 border-[var(--border)] text-[var(--text-muted)] group-hover:text-[var(--text)]"
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <h3
                      className={`font-display text-[13.5px] sm:text-[15px] font-bold leading-snug tracking-[-0.015em] transition-colors duration-200 ${
                        isActive ? "text-[var(--text)]" : "text-[var(--text)]/90 group-hover:text-[var(--text)]"
                      }`}
                    >
                      {track.label}
                    </h3>
                    <p className="text-[11.5px] sm:text-[12.5px] leading-[1.45] text-[var(--text-muted)] line-clamp-2">
                      {track.summary}
                    </p>
                  </div>
                </div>

                {/* Restrained Active Bottom Rule */}
                {isActive && (
                  <motion.span
                    layoutId="experience-track-indicator"
                    transition={{
                      duration: reduced ? 0 : 0.22,
                      ease: MOTION_EASE.out,
                    }}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Full-Width Dynamic Editorial Detail Panel */}
        <div className="w-full min-w-0">
          <AnimatePresence mode="wait">
            <motion.article
              key={selectedTrack.id}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: reduced ? 0 : 0.2, ease: MOTION_EASE.out }}
              aria-live="polite"
              className="w-full min-w-0 rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)] p-5 sm:p-7 md:p-9 lg:p-10 space-y-6 sm:space-y-7"
            >
              {/* Panel Topline Marker */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-faint)] tabular-nums">
                <span>
                  Selected Experience
                  <span className="mx-2 opacity-60" aria-hidden="true">
                    ·
                  </span>
                  {selectedTrack.indexLabel} / 0{tracks.length}
                </span>
                <span className="text-[var(--text-muted)]">{selectedTrack.label}</span>
              </div>

              {/* Role, Organization & Duration */}
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 md:gap-6 pb-6 border-b border-[var(--border)]">
                <div className="space-y-1.5 min-w-0">
                  {(selectedTrack.organization || selectedTrack.platform) && (
                    <p className="font-mono text-xs sm:text-[13px] font-medium text-[var(--accent)]">
                      <span>{selectedTrack.organization}</span>
                      {selectedTrack.platform && (
                        <>
                          <span className="mx-1.5 text-[var(--text-faint)]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[var(--text-muted)] font-normal">
                            {selectedTrack.platform}
                          </span>
                        </>
                      )}
                    </p>
                  )}
                  <h3 className="font-display text-[1.45rem] sm:text-[1.85rem] lg:text-[2.1rem] font-extrabold tracking-[-0.025em] leading-[1.1] text-[var(--text)]">
                    {selectedTrack.role}
                  </h3>
                </div>

                {selectedTrack.period && (
                  <p className="font-mono text-xs sm:text-[13px] font-medium text-[var(--text-secondary)] tabular-nums md:text-right sm:whitespace-nowrap shrink-0">
                    {selectedTrack.period}
                  </p>
                )}
              </div>

              {/* Contributions */}
              {selectedTrack.contributions.length > 0 && (
                <div className="space-y-3.5">
                  <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    Contributions
                  </span>
                  <ul className="space-y-3 list-none p-0 m-0 max-w-[72ch]">
                    {selectedTrack.contributions.map((item, idx) => (
                      <li
                        key={`${selectedTrack.id}-${idx}`}
                        className="flex items-start gap-3.5 text-sm sm:text-[15px] leading-[1.68] text-[var(--text-secondary)]"
                      >
                        <span
                          className="w-3 h-[1.5px] shrink-0 mt-[0.75em] bg-[var(--accent)]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Focus Areas (unboxed editorial metadata) */}
              {selectedTrack.focusAreas.length > 0 && (
                <div className="space-y-2 pt-5 border-t border-[var(--border)]">
                  <span className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                    Focus Areas
                  </span>
                  <p className="font-mono text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {selectedTrack.focusAreas.map((area, i) => (
                      <span key={area}>
                        {i > 0 && (
                          <span className="mx-2 text-[var(--text-faint)]" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span className="text-[var(--text)]/90">{area}</span>
                      </span>
                    ))}
                  </p>
                </div>
              )}

              {/* Footer Action */}
              {selectedTrack.action && (
                <div className="pt-5 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {selectedTrack.action.context}
                  </span>

                  {selectedTrack.action.kind === "external" ? (
                    <a
                      href={selectedTrack.action.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center sm:justify-start gap-2 min-h-[44px] max-w-full px-4 py-2 rounded-[6px] border border-[var(--border-strong)] bg-transparent text-xs sm:text-[13px] font-semibold font-sans text-[var(--text)] sm:whitespace-nowrap shrink-0 text-center transition-[background-color,border-color,color,transform] duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:-translate-y-[1px] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                    >
                      <span>{selectedTrack.action.label}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={handleShowcaseClick}
                      className="inline-flex items-center justify-center sm:justify-start gap-2 min-h-[44px] max-w-full px-4 py-2 rounded-[6px] border border-[var(--border-strong)] bg-transparent text-xs sm:text-[13px] font-semibold font-sans text-[var(--text)] sm:whitespace-nowrap shrink-0 text-center cursor-pointer transition-[background-color,border-color,color,transform] duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)] hover:-translate-y-[1px] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                      aria-label="View YouTube video showcase"
                    >
                      <span>{selectedTrack.action.label}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

const ExperienceSection = memo(ExperienceSectionComponent);
export default ExperienceSection;
