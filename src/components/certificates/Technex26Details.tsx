import React, { useMemo, useState } from "react";
import { ArrowRight, Calendar, ExternalLink, MapPin, Users, Award, UserCheck } from "lucide-react";
import { TECHNEX26, TECHNEX26_ROUTE, TechnexAchievement, TechnexEvent } from "../../data/technex26";
import { toSafeHref } from "../../utils/safeUrl";

type TechnexFilter = "ALL" | TechnexAchievement;

interface TechnexEventDetailsProps {
  event: TechnexEvent;
  className?: string;
}

export function TechnexEventDetails({ event, className = "" }: TechnexEventDetailsProps) {
  const isFinalist = event.achievement === "Finalist";

  return (
    <div
      className={`rounded-[8px] border p-3.5 space-y-2 ${className}`}
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
        Record Details
      </div>

      <dl className="m-0 space-y-1.5 text-xs leading-relaxed">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
          <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
            Organizer:
          </dt>
          <dd className="m-0 text-[var(--text-secondary)] font-medium break-words min-w-0">
            {TECHNEX26.organizer}
          </dd>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
          <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
            Team:
          </dt>
          <dd className="m-0 text-[var(--text-secondary)] font-medium break-words min-w-0">
            {event.team}
          </dd>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
          <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
            Team Leader:
          </dt>
          <dd className="m-0 text-[var(--text-secondary)] break-words min-w-0">
            {event.leader}
          </dd>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
          <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
            Role:
          </dt>
          <dd className="m-0 text-[var(--text-secondary)] break-words min-w-0">
            {`${event.role} (${event.memberCount} Members)`}
          </dd>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
          <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
            Recognition:
          </dt>
          <dd
            className={`m-0 font-mono text-[11px] font-semibold uppercase tracking-wider break-words min-w-0 ${
              isFinalist ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"
            }`}
          >
            {event.achievement.toUpperCase()}
          </dd>
        </div>
      </dl>
    </div>
  );
}

interface TechnexEventCardProps {
  event: TechnexEvent;
  className?: string;
}

export function TechnexEventCard({ event, className = "" }: TechnexEventCardProps) {
  const isFinalist = event.achievement === "Finalist";

  return (
    <article
      id={`modal-${event.id}`}
      className={`achievement-card flex flex-col min-w-0 h-full overflow-hidden rounded-[10px] border ${className}`}
      style={{
        backgroundColor: "var(--surface-2)",
        borderColor: "var(--border)",
      }}
    >
      <div className="achievement-card__body !p-4 sm:!p-5 !gap-4">
        <header className="achievement-card__header items-center">
          <span className="achievement-card__category font-mono font-semibold tracking-wider uppercase text-[11px] text-[var(--accent)]">
            {`${event.index} · Competition · ${TECHNEX26.year}`}
          </span>

          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border font-mono text-[11px] font-semibold uppercase tracking-wider shrink-0"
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
            <span>{event.achievement.toUpperCase()}</span>
          </span>
        </header>

        <section className="achievement-card__identity space-y-1">
          <h4 className="text-base sm:text-lg font-bold tracking-tight leading-snug text-[var(--text)] font-display break-words">
            {event.title}
          </h4>
          <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
            {TECHNEX26.organizer}
          </p>
        </section>

        <div className="achievement-card__metadata flex flex-wrap items-center gap-1.5 min-w-0">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border text-xs font-semibold max-w-full"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text)",
            }}
          >
            <Users className="w-3 h-3 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span className="break-words">{`${event.team} · ${event.memberCount} Members`}</span>
          </span>

          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border text-xs font-medium max-w-full"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text-secondary)",
            }}
          >
            <UserCheck className="w-3 h-3 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span className="break-words">{`Leader: ${event.leader}`}</span>
          </span>

          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border text-xs font-mono max-w-full"
            style={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--border)",
              color: "var(--text-secondary)",
            }}
          >
            <Calendar className="w-3 h-3 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
            <span>{TECHNEX26.datesDisplay}</span>
          </span>
        </div>

        <section className="achievement-card__overview">
          <p className="text-xs sm:text-sm leading-relaxed m-0 text-[var(--text-muted)] break-words">
            {event.description}
          </p>
        </section>

        <section className="achievement-card__details">
          <TechnexEventDetails event={event} />
        </section>

        <section className="achievement-card__topics">
          <ul className="achievement-card__tags">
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
        </section>
      </div>

      <footer
        className="mt-auto p-4 border-t flex items-center justify-between gap-3"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] truncate">
          {event.recognitionLabel}
        </span>

        {(() => {
          const safeCertUrl = toSafeHref(event.certificateUrl);
          if (!safeCertUrl) return null;
          return (
            <a
              id={`btn-view-cert-${event.id}`}
              href={safeCertUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-[6px] border text-xs font-sans font-bold transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                isFinalist
                  ? "bg-[var(--accent-fill)] border-[var(--accent-fill)] text-[var(--accent-contrast)] hover:bg-[var(--accent-strong)] hover:border-[var(--accent-strong)]"
                  : "bg-transparent border-[var(--border-strong)] text-[var(--text)] hover:bg-[var(--surface-3)]"
              }`}
              aria-label={`View Certificate for ${event.title} (opens in a new tab)`}
            >
              <span>View Certificate</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          );
        })()}
      </footer>
    </article>
  );
}

export function TechnexSummaryStrip() {
  const handleOpenHub = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    window.dispatchEvent(
      new CustomEvent("portfolio-navigate-route", {
        detail: { tab: "technex26", path: TECHNEX26_ROUTE },
      })
    );
  };

  return (
    <div
      className="rounded-[10px] border p-4 sm:p-5 space-y-4"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border-strong)",
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[var(--accent)] block">
            Consolidated Competition Archive
          </span>
          <h3 className="text-base sm:text-lg font-bold text-[var(--text)] font-display">
            {`${TECHNEX26.festivalName} — ${TECHNEX26.organizer}`}
          </h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
              <span>{TECHNEX26.datesDisplay}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
              <span>{`${TECHNEX26.eventType} · ${TECHNEX26.venue}`}</span>
            </span>
          </div>
        </div>

        <a
          href={TECHNEX26_ROUTE}
          onClick={handleOpenHub}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-[6px] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors shrink-0"
        >
          <span>Open Dedicated Hub</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
        <div
          className="rounded-[8px] border p-3.5"
          style={{
            backgroundColor: "var(--surface-2)",
            borderColor: "var(--border)",
          }}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
            Total Competitions
          </span>
          <span className="text-xl font-bold font-mono tabular-nums text-[var(--text)] mt-0.5 block">
            {`${TECHNEX26.stats.total} events`}
          </span>
        </div>

        <div
          className="rounded-[8px] border p-3.5"
          style={{
            backgroundColor: "var(--surface-2)",
            borderColor: "var(--border-strong)",
          }}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent)] block">
            Finalist Achievements
          </span>
          <span className="text-xl font-bold font-mono tabular-nums text-[var(--text)] mt-0.5 block">
            {`${TECHNEX26.stats.finalist}/${TECHNEX26.stats.total}`}
          </span>
        </div>

        <div
          className="rounded-[8px] border p-3.5"
          style={{
            backgroundColor: "var(--surface-2)",
            borderColor: "var(--border)",
          }}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
            First-Round Participation
          </span>
          <span className="text-xl font-bold font-mono tabular-nums text-[var(--text)] mt-0.5 block">
            {`${TECHNEX26.stats.firstRound}/${TECHNEX26.stats.total}`}
          </span>
        </div>
      </div>
    </div>
  );
}

export function TechnexContributionPanel() {
  return (
    <section
      aria-labelledby="technex-contribution-heading"
      className="rounded-[10px] border p-4 sm:p-5 space-y-3"
      style={{
        backgroundColor: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      <div className="space-y-1">
        <h4
          id="technex-contribution-heading"
          className="text-[11px] font-mono font-semibold uppercase tracking-[0.1em] text-[var(--accent)]"
        >
          Shared Contributions &amp; Team Role
        </h4>
        <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
          {TECHNEX26.sharedContributionSummary}
        </p>
      </div>

      <ul className="m-0 pl-0 list-none space-y-2">
        {TECHNEX26.sharedContributions.map((bullet, idx) => (
          <li
            key={idx}
            className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]"
          >
            <span
              className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
              style={{ backgroundColor: "var(--accent)" }}
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">{bullet}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Technex26ExpandedSection() {
  const [filter, setFilter] = useState<TechnexFilter>("ALL");

  const filteredEvents = useMemo(() => {
    if (filter === "ALL") return TECHNEX26.events;
    return TECHNEX26.events.filter((ev) => ev.achievement === filter);
  }, [filter]);

  const filterOptions: { id: TechnexFilter; label: string; count: number }[] = [
    { id: "ALL", label: "All Events", count: TECHNEX26.stats.total },
    { id: "Finalist", label: "Finalist", count: TECHNEX26.stats.finalist },
    { id: "First Round", label: "First Round", count: TECHNEX26.stats.firstRound },
  ];

  return (
    <section
      id="technex26-expanded-record"
      aria-label="Technex'26 consolidated six-competition record"
      className="space-y-5 min-w-0"
    >
      <TechnexSummaryStrip />
      <TechnexContributionPanel />

      <div className="space-y-3.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.1em] text-[var(--accent)] block">
              Competition Breakdown
            </span>
            <h4 className="text-sm sm:text-base font-bold text-[var(--text)] font-display">
              Six Recorded Technex&apos;26 Events
            </h4>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter Technex'26 competitions by recognition"
          >
            {filterOptions.map((opt) => {
              const isSelected = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  aria-pressed={isSelected}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-[6px] border text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
          {filteredEvents.map((event) => (
            <TechnexEventCard key={event.id} event={event} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Technex26ExpandedSection;
