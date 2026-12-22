import { memo, useRef, useState, useEffect, useMemo } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ProjectItem } from "../../data/projects";
import { getProjectMedia } from "../../data/projectMedia";
import { GitHubRepo, formatRelativeTime } from "../../services/github";
import { calculateReadingTime } from "../../utils/readingTime";
import { computeProjectLifecycle } from "../../utils/projectLifecycle";
import { ProjectMedia } from "./ProjectMedia";
import { EntranceMotion } from "../../motion/SeamlessMotion";
import {
  Star, GitFork, ExternalLink, Github, ArrowRight,
  Clock, Share2, Check, GitBranch
} from "lucide-react";

interface ProjectCardProps {
  project: ProjectItem;
  repo: GitHubRepo | null;
  index?: number;
  onSelectCaseStudy: (project: ProjectItem) => void;
  isFeaturedCandidate?: boolean;
  onSelectTech?: (tech: string) => void;
  selectedTech?: string;
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#ca8a04",
  Python: "#3572A5",
  "C++": "#be123c",
  HTML: "#e34c26",
  CSS: "#563d7c",
};

function ProjectCardComponent({
  project,
  repo,
  index,
  onSelectCaseStudy,
  isFeaturedCandidate = false,
  onSelectTech,
  selectedTech = "ALL"
}: ProjectCardProps) {
  const language = repo?.language || project.techStack[0];
  const langColor = LANGUAGE_COLORS[language] || "#53651F";
  const starsCount = repo ? repo.stargazers_count : 0;
  const forksCount = repo ? repo.forks_count : 0;
  const branchName = repo?.default_branch || project.defaultBranch || "main";
  const lastUpdated = repo
    ? formatRelativeTime(repo.pushed_at || repo.updated_at)
    : "recently";

  const readingStats = useMemo(() => calculateReadingTime(project), [project]);
  const media = useMemo(() => getProjectMedia(project.id), [project.id]);
  const lifecycle = useMemo(() => computeProjectLifecycle(project, repo), [project, repo]);

  const cardRef = useRef<HTMLDivElement>(null);
  const [canHover, setCanHover] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [shared, setShared] = useState(false);

  const handleShare = async () => {
    const shareUrl = project.liveUrl || project.githubUrl;
    const shareData = {
      title: project.title,
      text: `${project.title} - ${project.shortDescription}`,
      url: shareUrl,
    };

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          try {
            await navigator.clipboard.writeText(shareUrl);
            setShared(true);
            setTimeout(() => setShared(false), 2000);
          } catch {}
        }
      }
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      } catch {}
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQueryHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const mediaQueryMotion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    setCanHover(mediaQueryHover.matches && mediaQueryMotion.matches);
  }, []);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springConfig = { damping: 24, stiffness: 280, mass: 0.45 };
  const mouseXSpring = useSpring(x, springConfig);
  const mouseYSpring = useSpring(y, springConfig);

  // Smooth GPU-composited 3D tilt-shift driven by pointer position
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], [5.5, -5.5]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], [-5.5, 5.5]);

  // Subtle counter-parallax for the media frame to create layered depth
  const mediaX = useTransform(mouseXSpring, [-0.5, 0.5], [7, -7]);
  const mediaY = useTransform(mouseYSpring, [-0.5, 0.5], [5, -5]);

  // Specular highlight tracks pointer purely via transform (no repaint/layout)
  const sheenX = useTransform(mouseXSpring, [-0.5, 0.5], ["-28%", "28%"]);
  const sheenY = useTransform(mouseYSpring, [-0.5, 0.5], ["-28%", "28%"]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canHover || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseEnter = () => {
    if (!canHover) return;
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    x.set(0);
    y.set(0);
  };

  return (
    <EntranceMotion
      delay={typeof index === "number" ? Math.min(index * 0.05, 0.25) : 0}
      y={16}
      className="h-full"
    >
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="h-full"
      >
        <motion.article
          animate={
            canHover
              ? {
                  y: isHovered ? -7 : 0,
                  scale: isHovered ? 1.012 : 1,
                }
              : undefined
          }
          whileTap={canHover ? { scale: 0.988, y: -2 } : undefined}
          transition={{
            y: { type: "spring", stiffness: 320, damping: 26, mass: 0.5 },
            scale: { type: "spring", stiffness: 340, damping: 26, mass: 0.5 },
          }}
          style={
            canHover
              ? {
                  transformPerspective: 1100,
                  rotateX,
                  rotateY,
                }
              : undefined
          }
          className="card project-card project-card-surface h-full relative cursor-pointer focus-within:border-[var(--accent)] group"
        >
          {/* GPU-composited pointer-reactive specular sheen */}
          {canHover && (
            <motion.div
              aria-hidden="true"
              style={{ x: sheenX, y: sheenY }}
              animate={{ opacity: isHovered ? 1 : 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="project-card-sheen pointer-events-none absolute -inset-[30%] z-20 rounded-full"
            />
          )}

          {/* Media container with overflow clip + subtle counter-parallax + smooth zoom */}
          <div className="media-zoom-wrap relative overflow-hidden bg-[#171B14]">
            <motion.div
              style={canHover ? { x: mediaX, y: mediaY } : undefined}
              animate={canHover ? { scale: isHovered ? 1.04 : 1 } : undefined}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="will-change-transform"
            >
              <ProjectMedia
                project={project}
                media={media}
                repo={repo}
                isFeaturedCandidate={isFeaturedCandidate}
                onPreview={() => onSelectCaseStudy(project)}
                imgClassName="group-hover:scale-[1.065]"
              />
            </motion.div>
          </div>

        <div className="project-content relative z-10 p-5 sm:p-6 flex-1 space-y-4">
          {/* Unboxed Metadata Line */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--text-muted)] flex-wrap">
              <span className="font-semibold text-[var(--accent)] uppercase tracking-wider tabular-nums">
                {typeof index === "number" ? `${String(index + 1).padStart(2, "0")} · ` : ""}
                {project.categoryLabel || project.category}
                {isFeaturedCandidate ? " · LEAD" : ""}
                {(repo?.fork ?? project.isFork) ? ` · FORK (${branchName})` : ""}
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <span title={lifecycle.title} className="uppercase text-[11px] font-semibold">
                  {lifecycle.label}
                </span>
                <span aria-hidden="true">·</span>
                <span>{project.status}</span>
                {project.difficulty && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{project.difficulty}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span
                  className="inline-flex items-center gap-1"
                  title={`Estimated reading time (${readingStats.words} words)`}
                >
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>{readingStats.formatted}</span>
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-xl sm:text-2xl font-bold text-[var(--text)] font-display group-hover:text-[var(--accent)] transition-colors">
                {project.title}
              </h3>
              {project.subtitle && (
                <p className="text-xs font-mono text-[var(--text-muted)] font-medium">
                  {project.subtitle}
                </p>
              )}
            </div>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed font-sans">
              {project.shortDescription}
            </p>

            {project.whyItExists && (
              <div className="border-t border-[var(--border)] pt-2.5 space-y-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold block">
                  {project.team || project.event ? `${project.team ?? ""} ${project.event ? `· ${project.event}` : ""}`.trim() : "Why it exists"}
                </span>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-sans">
                  {project.whyItExists}
                </p>
              </div>
            )}
          </div>

          {/* Lower Telemetry & Actions */}
          <div className="pt-4 border-t border-[var(--border)] space-y-3.5">
            <div className="flex flex-wrap gap-1.5">
              {project.techStack.slice(0, 5).map((tech, idx) => {
                const isActive = selectedTech !== "ALL" && selectedTech?.toLowerCase() === tech.toLowerCase();
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onSelectTech) onSelectTech(isActive ? "ALL" : tech);
                    }}
                    title={onSelectTech ? `Filter projects by ${tech}` : tech}
                    className={`min-h-[34px] [@media(pointer:coarse)]:min-h-[44px] sm:min-h-[30px] text-xs font-mono px-2.5 py-0.5 rounded-[4px] transition-all cursor-pointer border active:scale-[0.96] ${
                      isActive
                        ? "bg-[var(--accent-fill)] text-[var(--accent-contrast)] border-[var(--accent-fill)] font-semibold"
                        : "bg-[var(--surface)] hover:border-[var(--border-strong)] active:bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]"
                    }`}
                  >
                    {tech}
                  </button>
                );
              })}
              {project.techStack.length > 5 && (
                <span className="text-xs font-mono px-1.5 py-0.5 text-[var(--text-muted)] tabular-nums">
                  +{project.techStack.length - 5}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] tabular-nums">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: langColor }}
                />
                <span className="text-[var(--text)] font-medium">{language}</span>
                {branchName !== "main" && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] text-[var(--text-muted)]">
                    <GitBranch className="w-3 h-3" aria-hidden="true" />
                    {branchName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Star className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                  <span className="text-[var(--text)] font-semibold">{starsCount}</span>
                </span>
                <span className="flex items-center gap-1">
                  <GitFork className="w-3 h-3" aria-hidden="true" />
                  <span className="text-[var(--text)] font-semibold">{forksCount}</span>
                </span>
                <span className="hidden sm:inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  <span>{lastUpdated}</span>
                </span>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary !min-h-[44px] sm:!min-h-[38px] !py-1.5 !px-3 !text-xs active:scale-[0.98]"
                  title="Open GitHub Repository"
                >
                  <Github className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>GitHub ↗</span>
                </a>

                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary !min-h-[44px] sm:!min-h-[38px] !py-1.5 !px-3 !text-xs active:scale-[0.98]"
                    title="Launch Live Deployment"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Demo ↗</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleShare}
                  className="btn btn-ghost !min-h-[44px] sm:!min-h-[38px] !py-1.5 !px-2.5 !text-xs active:scale-[0.98]"
                  title="Share Project"
                  aria-label={`Share ${project.title}`}
                >
                  {shared ? (
                    <Check className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{shared ? "Copied!" : "Share"}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSelectCaseStudy(project)}
                className="btn btn-primary hover-icon-r press-scale !min-h-[44px] sm:!min-h-[38px] !py-1.5 !px-3.5 !text-xs group/cs"
              >
                <span>Case Study</span>
                <ArrowRight className="w-3.5 h-3.5 anim-icon" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
        </motion.article>
      </div>
    </EntranceMotion>
  );
}

export const ProjectCard = memo(ProjectCardComponent);
