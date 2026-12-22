import React from "react";
import { FileText, ArrowUpRight } from "lucide-react";
import { RESUME_CONFIG } from "../config/resume";
import { toSafeHref } from "../utils/safeUrl";
import "../styles/resume-spotlight.css";

interface ResumeSpotlightProps {
  className?: string;
  onOpenViewer?: () => void;
  label?: string;
}

/**
 * Editorial Secondary Resume CTA Button
 * Follows DESIGN.md: clean 6px rectangular geometry, hairline border, crisp invert hover.
 */
export function ResumeSpotlight({
  className = "",
  onOpenViewer,
  label = "View Résumé",
}: ResumeSpotlightProps) {
  const openResumeUrl = () => {
    const safeUrl = toSafeHref(RESUME_CONFIG.url);
    if (safeUrl) {
      window.open(safeUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (onOpenViewer) {
      e.preventDefault();
      onOpenViewer();
    } else {
      openResumeUrl();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (onOpenViewer) {
        onOpenViewer();
      } else {
        openResumeUrl();
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`resume-btn group ${className}`}
      aria-label="View official verified resume"
      title="Open official verified resume viewer"
    >
      <span className="resume-btn__icon" aria-hidden="true">
        <FileText className="w-4 h-4" />
      </span>

      <span className="resume-btn__label">{label}</span>

      <span className="resume-btn__arrow" aria-hidden="true">
        <ArrowUpRight className="w-3.5 h-3.5" />
      </span>
    </button>
  );
}

export default ResumeSpotlight;
