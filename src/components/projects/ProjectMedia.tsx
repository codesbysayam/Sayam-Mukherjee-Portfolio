import { useState, useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import type { ProjectItem } from "../../data/projects";
import type { ProjectMediaEntry } from "../../data/projectMedia";
import type { GitHubRepo } from "../../services/github";

interface ProjectMediaProps {
  project: ProjectItem;
  media: ProjectMediaEntry;
  repo?: GitHubRepo | null;
  isFeaturedCandidate?: boolean;
  onPreview?: () => void;
  className?: string;
  imgClassName?: string;
  objectPosition?: "center" | "top";
  priority?: boolean;
}

export function ProjectMedia({
  project,
  media,
  onPreview,
  className = "",
  imgClassName = "",
  objectPosition = "top",
  priority = false,
}: ProjectMediaProps) {
  const [resolvedSrc, setResolvedSrc] = useState(media.src);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setResolvedSrc(media.src);
    setImgError(false);
  }, [media.src, project.id]);

  const handleImageError = () => {
    if (media.fallbackSrc && resolvedSrc !== media.fallbackSrc) {
      setResolvedSrc(media.fallbackSrc);
      return;
    }
    setImgError(true);
  };

  const hasValidMedia = !imgError && !media.isMissing && Boolean(resolvedSrc);
  const fitClass = media.objectFit === "contain" ? "!object-contain bg-[#171B14]" : "object-cover";
  const posClass =
    media.objectPosition ||
    (objectPosition === "top" ? "object-top" : "object-center");

  const mediaVisual = hasValidMedia ? (
    <img
      src={resolvedSrc}
      alt={media.alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={handleImageError}
      className={`will-change-transform backface-hidden transition-transform duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${fitClass} ${posClass} ${imgClassName}`}
    />
  ) : (
    <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-4 bg-[#171B14] text-center">
      <span className="font-mono text-xs font-semibold text-[#F2F1E8]">{project.title}</span>
      <span className="font-mono text-[11px] text-[#858A7A] uppercase tracking-wider">Preview Unavailable</span>
    </div>
  );

  return (
    <div className={`project-media aspect-[16/10] border-b border-[var(--border)] bg-[#171B14] ${className}`}>
      {onPreview ? (
        <button
          type="button"
          onClick={onPreview}
          aria-label={`Open ${project.title} case study`}
          className="relative block h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
        >
          {mediaVisual}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171B14]/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 w-9 h-9 rounded-[6px] bg-[#C7F04A] text-[#171B14] flex items-center justify-center opacity-0 translate-y-2 scale-90 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] shadow-lg will-change-transform"
          >
            <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </button>
      ) : (
        mediaVisual
      )}
    </div>
  );
}

export default ProjectMedia;
