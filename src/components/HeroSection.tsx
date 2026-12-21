import { memo, useCallback, useEffect, useRef, useState, Suspense } from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  ArrowDown,
  Cpu,
  UserCheck,
  Mail,
  Volume2,
  VolumeX,
} from "lucide-react";
import { siteContent, SOCIAL_LINKS } from "../data/siteContent";
import { ContourBackground } from "./motion/ContourBackground";
import { lazyWithRetry } from "../utils/lazyWithRetry";
import { useLiveAnalyticsCounter } from "../hooks/useLiveAnalyticsCounter";
import {
  playHeroHoverCue,
  readAudioCuePreference,
  unlockHeroAudioCue,
  writeAudioCuePreference,
} from "../utils/audioCue";
import {
  ImageCurtainReveal,
  LineReveal,
  MagneticAction,
  PointerReactiveVisual,
  RollingNumber,
  TextMaskReveal,
} from "../motion/Reveal";
import {
  MOTION_DURATION,
  MOTION_EASE,
  useFinePointer,
  usePrefersReducedMotion,
} from "../motion/tokens";
import { scrollWindowToElement, useSmoothScroll } from "../motion/SmoothScrollProvider";
import {
  ensureGsapRegistered,
  gsap,
  MOTION_BREAKPOINTS,
  requestScrollTriggerRefresh,
} from "../motion/gsapRegistry";

const HeroOrbitalSculpture = lazyWithRetry(() => import("./motion/HeroOrbitalSculpture"));

interface HeroSectionProps {
  onViewWork: () => void;
  onOpenResume?: () => void;
  onNavigateContact?: () => void;
}

function HeroSectionComponent({
  onViewWork,
  onNavigateContact,
}: HeroSectionProps) {
  const reduced = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const lenis = useSmoothScroll();
  const [stageMode, setStageMode] = useState<"portrait" | "orbital">("portrait");
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [audioCueEnabled, setAudioCueEnabled] = useState(false);
  const { totalVisits, isLive: isCounterLive } = useLiveAnalyticsCounter();
  const heroSectionRef = useRef<HTMLElement>(null);
  const bgParallaxRef = useRef<HTMLDivElement>(null);
  const midParallaxRef = useRef<HTMLDivElement>(null);
  const stagePinRef = useRef<HTMLDivElement>(null);
  const fgStageParallaxRef = useRef<HTMLDivElement>(null);
  const heroProgressRef = useRef(0);

  useEffect(() => {
    setAudioCueEnabled(readAudioCuePreference());
  }, []);

  const handleToggleAudioCue = useCallback(() => {
    setAudioCueEnabled((prev) => {
      const next = !prev;
      writeAudioCuePreference(next);
      if (next && !reduced) {
        unlockHeroAudioCue();
        playHeroHoverCue({ force: true });
      }
      return next;
    });
  }, [reduced]);

  const handleBadgeHoverCue = useCallback(() => {
    if (!audioCueEnabled || reduced || !finePointer) return;
    playHeroHoverCue();
  }, [audioCueEnabled, finePointer, reduced]);

  useEffect(() => {
    const heroEl = heroSectionRef.current;
    if (!heroEl || reduced) return;

    ensureGsapRegistered();
    const mm = gsap.matchMedia();

    mm.add(MOTION_BREAKPOINTS.desktopTall, () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroEl,
          start: "top top",
          end: "bottom top",
          scrub: 0.45,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            heroProgressRef.current = self.progress;
          },
        },
      });

      if (bgParallaxRef.current) {
        tl.to(bgParallaxRef.current, { yPercent: 12, ease: "none" }, 0);
      }
      if (midParallaxRef.current) {
        tl.to(midParallaxRef.current, { y: -28, ease: "none" }, 0);
      }
      if (fgStageParallaxRef.current) {
        tl.to(fgStageParallaxRef.current, { y: -32, ease: "none" }, 0);
      }
    });

    mm.add(MOTION_BREAKPOINTS.wide, () => {
      const stageEl = stagePinRef.current;
      if (!stageEl) return;

      const availableTravel = Math.max(
        0,
        Math.min(180, heroEl.offsetHeight - stageEl.offsetHeight - 130)
      );

      if (availableTravel < 64) return;

      gsap.to(stageEl, {
        ease: "none",
        scrollTrigger: {
          trigger: heroEl,
          pin: stageEl,
          pinSpacing: false,
          start: "top top+=84",
          end: () => `+=${Math.max(64, Math.min(180, heroEl.offsetHeight - stageEl.offsetHeight - 130))}`,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
    });

    return () => mm.revert();
  }, [reduced]);

  const handleStageModeChange = (nextMode: "portrait" | "orbital") => {
    setStageMode(nextMode);
    requestScrollTriggerRefresh(100);
  };

  const scrollToOverview = () => {
    const target = document.getElementById("home-about-chapter");
    if (target) {
      scrollWindowToElement(lenis, target, reduced, { offset: -96 });
    }
  };

  return (
    <section
      id="hero"
      ref={heroSectionRef}
      aria-label="Hero Introduction"
      className="full-screen-hero relative w-full min-h-0 lg:min-h-[calc(100svh-8rem)] flex flex-col justify-between overflow-x-clip bg-[var(--bg)] py-3 sm:py-6 lg:py-8"
    >
      {/* Background Plane: Topographic Contours */}
      <div
        ref={bgParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <ContourBackground density="subtle" tone="adaptive" />
      </div>

      {/* Top Editorial Index Strip (Zero Pill Borders) */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: MOTION_DURATION.normal, ease: MOTION_EASE.out }}
        className="relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-4 border-b border-[var(--border)] mb-4 sm:mb-6"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
          <motion.span
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            onHoverStart={handleBadgeHoverCue}
            whileHover={
              reduced || !finePointer
                ? undefined
                : {
                    y: -2,
                    scale: 1.015,
                    transition: { type: "spring", stiffness: 460, damping: 22, mass: 0.4 },
                  }
            }
            transition={{
              opacity: { duration: MOTION_DURATION.normal, delay: 0.04, ease: MOTION_EASE.out },
              default: { type: "spring", stiffness: 250, damping: 20, mass: 0.72, delay: 0.04 },
            }}
            className="group relative inline-flex items-center gap-1.5 whitespace-nowrap editorial-overline text-[var(--text)] cursor-default will-change-transform"
          >
            <span>SAYAM MUKHERJEE</span>
            <span className="text-[var(--accent)] transition-transform duration-200 group-hover:scale-110">
              /
            </span>
            <span>2026</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-0 right-0 h-px origin-left scale-x-0 bg-[var(--accent)]/60 transition-transform duration-200 group-hover:scale-x-100"
            />
          </motion.span>

          <span className="hidden sm:inline text-[var(--border-strong)] select-none" aria-hidden="true">
            ·
          </span>

          {/* Real-Time Analytics Counter Title Badge */}
          <motion.span
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            onHoverStart={handleBadgeHoverCue}
            whileHover={
              reduced || !finePointer
                ? undefined
                : {
                    y: -2,
                    scale: 1.015,
                    transition: { type: "spring", stiffness: 460, damping: 22, mass: 0.4 },
                  }
            }
            transition={{
              opacity: { duration: MOTION_DURATION.normal, delay: 0.08, ease: MOTION_EASE.out },
              default: { type: "spring", stiffness: 250, damping: 20, mass: 0.72, delay: 0.08 },
            }}
            aria-live="polite"
            aria-label={
              totalVisits !== null
                ? `Live visits recorded: ${totalVisits.toLocaleString("en-US")}`
                : "Live visits telemetry connecting"
            }
            title="Real-time aggregate visits synchronized via Firestore"
            className="group relative inline-flex items-center gap-2 whitespace-nowrap editorial-overline text-[var(--text-muted)] hover:text-[var(--text)] transition-colors duration-150 cursor-default will-change-transform"
          >
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isCounterLive
                  ? "bg-[var(--accent)] animate-pulse"
                  : "bg-[var(--text-muted)]/60"
              }`}
            />
            <span>LIVE VISITS</span>
            <span className="text-[var(--accent)]" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums font-semibold text-[var(--text)]">
              {totalVisits !== null ? (
                <RollingNumber value={totalVisits} locale="en-US" immediate />
              ) : (
                "—"
              )}
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-0 right-0 h-px origin-left scale-x-0 bg-[var(--accent)]/60 transition-transform duration-200 group-hover:scale-x-100"
            />
          </motion.span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
          <motion.span
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            onHoverStart={handleBadgeHoverCue}
            whileHover={
              reduced || !finePointer
                ? undefined
                : {
                    y: -2,
                    scale: 1.015,
                    transition: { type: "spring", stiffness: 460, damping: 22, mass: 0.4 },
                  }
            }
            transition={{
              opacity: { duration: MOTION_DURATION.normal, delay: 0.1, ease: MOTION_EASE.out },
              default: { type: "spring", stiffness: 250, damping: 20, mass: 0.72, delay: 0.1 },
            }}
            className="group relative inline-flex items-center editorial-overline text-[var(--accent)] cursor-default will-change-transform"
          >
            <span>COMPUTER SCIENCE · AI &amp; ML · AVAILABLE FOR OPPORTUNITIES</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-0 right-0 h-px origin-left scale-x-0 bg-[var(--accent)]/60 transition-transform duration-200 group-hover:scale-x-100"
            />
          </motion.span>

          <span className="hidden sm:inline text-[var(--border-strong)] select-none" aria-hidden="true">
            ·
          </span>

          {/* Optional Subtle Hover Audio Cue Toggle */}
          <motion.button
            type="button"
            onClick={handleToggleAudioCue}
            aria-pressed={audioCueEnabled}
            aria-label={
              audioCueEnabled
                ? "Disable subtle hover audio cue for hero title badges"
                : "Enable subtle hover audio cue for hero title badges"
            }
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={
              reduced || !finePointer
                ? undefined
                : {
                    y: -2,
                    scale: 1.015,
                    transition: { type: "spring", stiffness: 460, damping: 22, mass: 0.4 },
                  }
            }
            transition={{
              opacity: { duration: MOTION_DURATION.normal, delay: 0.12, ease: MOTION_EASE.out },
              default: { type: "spring", stiffness: 250, damping: 20, mass: 0.72, delay: 0.12 },
            }}
            className={`group relative inline-flex items-center gap-1.5 min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] whitespace-nowrap editorial-overline transition-colors duration-150 cursor-pointer will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded px-1 ${
              audioCueEnabled
                ? "text-[var(--text)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            {audioCueEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
            )}
            <span>AUDIO CUE</span>
            <span className="text-[var(--accent)]" aria-hidden="true">
              ·
            </span>
            <span
              className={
                audioCueEnabled
                  ? "text-[var(--accent)] font-semibold"
                  : "text-[var(--text-muted)]"
              }
            >
              {audioCueEnabled ? "ON" : "OFF"}
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-0.5 left-1 right-1 h-px origin-left scale-x-0 bg-[var(--accent)]/60 transition-transform duration-200 group-hover:scale-x-100"
            />
          </motion.button>
        </div>
      </motion.div>

      <div className="hero-landscape-grid relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 lg:gap-12 items-start md:items-center my-auto py-1 sm:py-2">
        {/* Editorial Intro Column */}
        <div
          ref={midParallaxRef}
          className="md:col-span-7 flex flex-col justify-start text-left min-w-0"
        >
          <div className="mb-3 sm:mb-4">
            <motion.p
              initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              onHoverStart={handleBadgeHoverCue}
              whileHover={
                reduced || !finePointer
                  ? undefined
                  : {
                      y: -2,
                      scale: 1.015,
                      transition: { type: "spring", stiffness: 460, damping: 22, mass: 0.4 },
                    }
              }
              transition={{
                opacity: { duration: MOTION_DURATION.normal, delay: 0.14, ease: MOTION_EASE.out },
                default: { type: "spring", stiffness: 250, damping: 20, mass: 0.72, delay: 0.14 },
              }}
              className="group relative inline-flex items-center editorial-overline text-[var(--text-muted)] hover:text-[var(--text)] transition-colors duration-150 cursor-default will-change-transform"
            >
              <span>KIIT UNIVERSITY · BHUBANESWAR · HOOGHLY</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 left-0 right-0 h-px origin-left scale-x-0 bg-[var(--accent)]/60 transition-transform duration-200 group-hover:scale-x-100"
              />
            </motion.p>
          </div>

          <h1
            className="editorial-display-xl text-[var(--text)]"
            style={{ fontSize: "clamp(2.1rem, 5.5vw, 5.6rem)" }}
          >
            <TextMaskReveal immediate delay={0.04}>SAYAM</TextMaskReveal>
            <br />
            <TextMaskReveal immediate delay={0.14}>MUKHERJEE</TextMaskReveal>
          </h1>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: MOTION_DURATION.enter,
              delay: 0.22,
              ease: MOTION_EASE.out,
            }}
            className="mt-5 sm:mt-6 max-w-2xl text-xl sm:text-2xl lg:text-[1.95rem] leading-[1.22] text-[var(--text)] font-semibold tracking-tight"
          >
            <span className="font-serif-editorial italic font-normal text-[var(--accent)] text-[1.08em]">
              Engineering with intent.
            </span>{" "}
            Full-stack interfaces, machine learning workflows, and resilient software systems.
          </motion.p>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: MOTION_DURATION.enter,
              delay: 0.28,
              ease: MOTION_EASE.out,
            }}
            className="mt-3 sm:mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]"
          >
            {siteContent.hero.description}
          </motion.p>

          {/* Focused CTA Cluster */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: MOTION_DURATION.enter,
              delay: 0.34,
              ease: MOTION_EASE.out,
            }}
            className="mt-6 sm:mt-8 flex flex-wrap items-center gap-3.5"
          >
            {onNavigateContact ? (
              <>
                <MagneticAction strength={5}>
                  <button
                    type="button"
                    onClick={onNavigateContact}
                    className="btn btn-primary group"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>Let&apos;s Work Together</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </MagneticAction>
                <button
                  type="button"
                  onClick={onViewWork}
                  className="btn btn-secondary group"
                >
                  <span>View Projects</span>
                  <ArrowUpRight className="w-4 h-4 text-[var(--accent)]" />
                </button>
              </>
            ) : (
              <>
                <MagneticAction strength={5}>
                  <button
                    type="button"
                    onClick={onViewWork}
                    className="btn btn-primary group"
                  >
                    <span>View Projects</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </MagneticAction>
                <a
                  href={SOCIAL_LINKS.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary group"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </>
            )}
          </motion.div>
        </div>

        {/* Portrait / 3D Core Visual Stage */}
        <div ref={stagePinRef} className="md:col-span-5 w-full min-w-0">
          <div
            ref={fgStageParallaxRef}
            className="w-full min-w-0"
          >
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: MOTION_DURATION.enter,
                delay: 0.16,
                ease: MOTION_EASE.out,
              }}
              className="flex flex-col gap-3 w-full min-w-0 md:items-end"
            >
              <div className="w-full min-w-0 max-w-[440px] mx-auto md:mx-0 md:ml-auto space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-[var(--text-muted)] uppercase tracking-[0.12em]">
                    {stageMode === "portrait" ? "Portrait · Study" : "3D Orbital Core"}
                  </span>

                  <div className="flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-0.5">
                    <button
                      type="button"
                      onClick={() => handleStageModeChange("portrait")}
                      className={`inline-flex items-center gap-1.5 rounded-[4px] min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        stageMode === "portrait"
                          ? "bg-[var(--accent-fill)] text-[var(--accent-contrast)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                      aria-pressed={stageMode === "portrait"}
                    >
                      <UserCheck className="w-3 h-3" aria-hidden="true" />
                      <span>Portrait</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStageModeChange("orbital")}
                      className={`inline-flex items-center gap-1.5 rounded-[4px] min-h-[36px] [@media(pointer:coarse)]:min-h-[44px] px-2.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        stageMode === "orbital"
                          ? "bg-[var(--accent-fill)] text-[var(--accent-contrast)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                      aria-pressed={stageMode === "orbital"}
                    >
                      <Cpu className="w-3 h-3" aria-hidden="true" />
                      <span>3D Core</span>
                    </button>
                  </div>
                </div>

                <PointerReactiveVisual maxTiltDeg={4} className="w-full">
                  <div className="hero-stage-frame relative aspect-[4/4.4] w-full overflow-hidden rounded-[8px] border border-[var(--border-strong)] bg-[#171B14] shadow-[var(--shadow-elevated)]">
                    {stageMode === "portrait" ? (
                      portraitFailed ? (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-[#171B14] p-6 text-center text-[#F2F1E8]">
                          <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#C7F04A]">
                            SM · 2026
                          </span>
                          <span className="mt-2 font-display text-2xl font-bold tracking-tight">
                            Sayam Mukherjee
                          </span>
                          <span className="mt-1 font-mono text-[11px] text-[#A6A99A]">
                            CSE (AI &amp; ML) · KIIT University
                          </span>
                        </div>
                      ) : (
                        <ImageCurtainReveal immediate delay={0.18} className="h-full w-full">
                          <img
                            src="https://inevitable-jade-qvzysrme.edgeone.dev/IMG_2636.jpeg"
                            alt="Sayam Mukherjee portrait"
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => setPortraitFailed(true)}
                            className="h-full w-full object-cover object-[50%_18%] contrast-[1.04]"
                          />
                        </ImageCurtainReveal>
                      )
                    ) : (
                      <div className="h-full w-full bg-[#171B14]">
                        <Suspense
                          fallback={
                            <div className="flex h-full w-full items-center justify-center bg-[#171B14] font-mono text-xs uppercase tracking-wider text-[#A6A99A]">
                              Loading 3D Core...
                            </div>
                          }
                        >
                          <HeroOrbitalSculpture scrollProgressRef={heroProgressRef} />
                        </Suspense>
                      </div>
                    )}

                    {stageMode === "portrait" && (
                      <>
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#171B14]/90 via-[#171B14]/35 to-transparent" />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 py-3.5 text-[#F2F1E8]">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.1em]">
                            <span className="font-semibold">Sayam Mukherjee</span>
                            <span className="text-[#C7F04A]">Bhubaneswar · Hooghly</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </PointerReactiveVisual>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Editorial Footer Strip & Scroll Cue */}
      <div className="relative z-10 mt-6">
        <LineReveal immediate delay={0.34} className="mb-3.5" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--text-muted)]">
            <span>Computer Science · AI &amp; ML · Full-Stack Engineering</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <a
              href={SOCIAL_LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
            >
              github.com/codesbysayam ↗
            </a>
          </div>

          <button
            type="button"
            onClick={scrollToOverview}
            className="inline-flex items-center gap-2 min-h-[44px] font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded px-2 py-1"
          >
            <span>Scroll to Explore</span>
            <ArrowDown className="w-3.5 h-3.5 text-[var(--accent)] transition-transform duration-200 group-hover:translate-y-0.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

const HeroSection = memo(HeroSectionComponent);
export default HeroSection;
