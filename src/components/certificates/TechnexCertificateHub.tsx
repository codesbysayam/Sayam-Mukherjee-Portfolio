import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Hash,
  MapPin,
  UserCheck,
  Users,
  Award,
} from "lucide-react";
import { TECHNEX26, TechnexAchievement } from "../../data/technex26";
import { ContourBackground } from "../motion/ContourBackground";
import { EditorialReveal, StaggerGroup, StaggerItem } from "../../motion/Reveal";
import { MOTION_DURATION, MOTION_EASE, usePrefersReducedMotion } from "../../motion/tokens";
import { toSafeHref } from "../../utils/safeUrl";

type HubFilter = "ALL" | TechnexAchievement;

export interface TechnexCertificateHubProps {
  onBack?: () => void;
}

export function TechnexCertificateHub({ onBack }: TechnexCertificateHubProps) {
  const prefersReduced = usePrefersReducedMotion();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<HubFilter>("ALL");

  const filteredEvents = useMemo(() => {
    if (filter === "ALL") return TECHNEX26.events;
    return TECHNEX26.events.filter((ev) => ev.achievement === filter);
  }, [filter]);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    window.dispatchEvent(
      new CustomEvent("portfolio-navigate-route", {
        detail: { tab: "certificates", path: "/certificates" },
      })
    );
  };

  const filterOptions: { id: HubFilter; label: string; count: number }[] = [
    { id: "ALL", label: "All Events", count: TECHNEX26.stats.total },
    { id: "Finalist", label: "Finalist", count: TECHNEX26.stats.finalist },
    { id: "First Round", label: "First Round", count: TECHNEX26.stats.firstRound },
  ];

  return (
    <div id="technex-certificate-hub" className="w-full space-y-10 pb-16 sm:pb-20 font-sans">
      {/* Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Back to Certificates</span>
        </button>

        <span
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border text-xs font-mono text-[var(--text-secondary)]"
          style={{
            backgroundColor: "var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          <Hash className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
          <span>{TECHNEX26.credentialId}</span>
        </span>
      </div>

      {/* Editorial Header */}
      <header className="relative py-5 sm:py-7 border-b border-[var(--border)] overflow-hidden">
        <ContourBackground density="subtle" />

        <div className="relative z-10 space-y-6">
          <div className="space-y-3 max-w-3xl">
            <span className="inline-block font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              TECHNEX&apos;26 / {TECHNEX26.organizer.toUpperCase()}
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight leading-[1.06] text-[var(--text)]">
              Event &amp;{" "}
              <span className="font-serif-editorial italic font-normal text-[var(--accent)]">
                Certificate Hub
              </span>
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
              A consolidated record of six competitions, team contributions, and verified
              participation at Technex&apos;26—the annual techno-management fest of IIT (BHU)
              Varanasi.
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-mono text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                <span>{TECHNEX26.datesDisplay}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
                <span>{TECHNEX26.venue}</span>
              </span>
            </div>
          </div>

          {/* Achievement Overview Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-3xl">
            <div
              className="rounded-[10px] border p-4 sm:p-5 flex flex-col gap-1.5"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--border)",
              }}
            >
              <strong className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--accent)]">
                {String(TECHNEX26.stats.total).padStart(2, "0")}
              </strong>
              <span className="text-xs sm:text-sm text-[var(--text-secondary)] font-medium">
                Competitions
              </span>
            </div>

            <div
              className="rounded-[10px] border p-4 sm:p-5 flex flex-col gap-1.5"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--border-strong)",
              }}
            >
              <strong className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--accent)]">
                {String(TECHNEX26.stats.finalist).padStart(2, "0")}
              </strong>
              <span className="text-xs sm:text-sm text-[var(--text-secondary)] font-medium">
                Finalist achievements
              </span>
            </div>

            <div
              className="rounded-[10px] border p-4 sm:p-5 flex flex-col gap-1.5"
              style={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--border)",
              }}
            >
              <strong className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--text)]">
                {String(TECHNEX26.stats.firstRound).padStart(2, "0")}
              </strong>
              <span className="text-xs sm:text-sm text-[var(--text-secondary)] font-medium">
                First-round participation
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Filter Bar & Role Note */}
      <EditorialReveal>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold font-display text-[var(--text)]">
              Six Recorded Competitions
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Role: Team Member across all six events. Hack-It-Out is recorded as First-Round
              participation, not a Finalist achievement.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter Technex'26 events by recognition"
          >
            {filterOptions.map((opt) => {
              const isSelected = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  aria-pressed={isSelected}
                  className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] px-3.5 py-1.5 rounded-[6px] border text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                  style={{
                    backgroundColor: isSelected ? "var(--accent-fill)" : "var(--surface)",
                    borderColor: isSelected ? "var(--accent-fill)" : "var(--border)",
                    color: isSelected ? "var(--accent-contrast)" : "var(--text-secondary)",
                  }}
                >
                  <span>{opt.label}</span>
                  <span
                    className="font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-[4px]"
                    style={{
                      backgroundColor: isSelected ? "rgba(23,27,18,0.14)" : "var(--surface-2)",
                      color: isSelected ? "var(--accent-contrast)" : "var(--text-muted)",
                    }}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </EditorialReveal>

      {/* Responsive Event Grid */}
      <StaggerGroup
        key={filter}
        stagger={0.05}
        className="grid grid-cols-1 md:grid-cols-2 gap-5 min-w-0"
      >
        {filteredEvents.map((event) => {
          const isFinalist = event.achievement === "Finalist";
          const isExpanded = expandedId === event.id;
          const detailsPanelId = `technex-details-${event.id}`;

          return (
            <StaggerItem key={event.id} className="h-full min-w-0">
              <article
                id={event.id}
                className="achievement-card h-full flex flex-col min-w-0 rounded-[10px] border overflow-hidden transition-colors"
                style={{
                  backgroundColor: "var(--surface-2)",
                  borderColor: isExpanded ? "var(--border-strong)" : "var(--border)",
                }}
              >
                <div className="achievement-card__body !p-5 sm:!p-6 !gap-4 flex-1 flex flex-col min-w-0">
                  {/* Top Bar */}
                  <header className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                      EVENT {event.index}
                    </span>

                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border font-mono text-[11px] font-semibold uppercase tracking-wider shrink-0"
                      style={
                        isFinalist
                          ? {
                              backgroundColor: "var(--accent-fill)",
                              borderColor: "var(--accent-fill)",
                              color: "var(--accent-contrast)",
                            }
                          : {
                              backgroundColor: "var(--surface)",
                              borderColor: "var(--border-strong)",
                              color: "var(--text-secondary)",
                            }
                      }
                    >
                      <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{event.achievement}</span>
                    </span>
                  </header>

                  {/* Event Identity */}
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-xl sm:text-2xl font-bold font-display tracking-tight leading-snug text-[var(--text)] break-words">
                      {event.title}
                    </h3>
                    <p className="text-sm font-medium text-[var(--text-secondary)]">
                      {event.team}
                    </p>
                  </div>

                  {/* Metadata Row */}
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border text-xs font-medium max-w-full"
                      style={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <UserCheck className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                      <span className="break-words">Team Leader: {event.leader}</span>
                    </span>

                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border text-xs font-medium max-w-full"
                      style={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <Users className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                      <span>{`${event.memberCount} Members`}</span>
                    </span>

                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border text-xs font-mono max-w-full"
                      style={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border-strong)",
                        color: "var(--text)",
                      }}
                    >
                      <span>{`Role: ${event.role}`}</span>
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] m-0 break-words">
                    {event.description}
                  </p>

                  {/* Contribution Summary Line */}
                  <div
                    className="rounded-[8px] border p-3.5 space-y-1.5"
                    style={{
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                      Contribution Summary
                    </span>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)] m-0">
                      {event.contribution.join(" · ")}
                    </p>
                  </div>

                  {/* Expandable Event Details */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        id={detailsPanelId}
                        key="details"
                        initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
                        transition={{
                          duration: prefersReduced ? 0 : MOTION_DURATION.fast,
                          ease: MOTION_EASE.out,
                        }}
                        className="overflow-hidden"
                      >
                        <div
                          className="rounded-[8px] border p-4 space-y-3"
                          style={{
                            backgroundColor: "var(--surface)",
                            borderColor: "var(--border-strong)",
                          }}
                        >
                          <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]">
                            Your Contributions
                          </h4>
                          <ul className="m-0 pl-0 list-none space-y-1.5">
                            {event.contribution.map((item) => (
                              <li
                                key={item}
                                className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed"
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                                  style={{ backgroundColor: "var(--accent)" }}
                                  aria-hidden="true"
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="text-xs text-[var(--text-muted)] leading-relaxed m-0 pt-2 border-t border-[var(--border)]">
                            Organizer: {TECHNEX26.organizer} · {TECHNEX26.datesDisplay} · Team
                            participation recorded as {event.role.toLowerCase()} ({event.achievement}).
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Focus Tags */}
                  <ul className="achievement-card__tags mt-auto pt-1">
                    {event.focusTags.map((tag) => (
                      <li
                        key={tag}
                        className="text-[11px] font-mono px-2.5 py-1 rounded-[4px] border text-[var(--text-secondary)]"
                        style={{
                          backgroundColor: "var(--surface)",
                          borderColor: "var(--border)",
                        }}
                      >
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Footer — Zero raw URLs displayed */}
                <footer
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 sm:p-5 border-t"
                  style={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                  }}
                >
                  {(() => {
                    const safeCertUrl = toSafeHref(event.certificateUrl);
                    if (!safeCertUrl) return null;
                    return (
                      <a
                        id={`btn-hub-cert-${event.id}`}
                        href={safeCertUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`achievement-card__button !min-h-[48px] ${
                          isFinalist
                            ? "achievement-card__button--primary"
                            : "achievement-card__button--secondary border-[var(--border-strong)]"
                        }`}
                        aria-label={`View Certificate for ${event.title} (opens in a new tab)`}
                      >
                        <span>View Certificate</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    );
                  })()}

                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : event.id)}
                    aria-expanded={isExpanded}
                    aria-controls={detailsPanelId}
                    className="achievement-card__button achievement-card__button--secondary !min-h-[48px]"
                  >
                    <span>{isExpanded ? "Hide Details" : "Event Details"}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                </footer>
              </article>
            </StaggerItem>
          );
        })}
      </StaggerGroup>

      {/* Consolidated Record Note */}
      <section
        aria-label="Archive verification note"
        className="rounded-[10px] border p-4 sm:p-5 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)] mb-1.5">
          Consolidated Portfolio Record
        </span>
        <p className="m-0">{TECHNEX26.recordNote}</p>
      </section>
    </div>
  );
}

export default TechnexCertificateHub;
