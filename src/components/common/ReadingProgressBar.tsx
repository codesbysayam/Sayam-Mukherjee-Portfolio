import React, { useEffect, useRef } from "react";
import { useSmoothScroll } from "../../motion/SmoothScrollProvider";

export interface ReadingProgressBarProps {
  containerRef?: React.RefObject<HTMLElement | null>;
  targetRef?: React.RefObject<HTMLElement | null>;
  height?: number;
  className?: string;
  showPercentage?: boolean;
}

export const ReadingProgressBar: React.FC<ReadingProgressBarProps> = ({
  containerRef,
  targetRef,
  height = 3,
  className = "",
  showPercentage = false,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const lenis = useSmoothScroll();

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    let rafId = 0;

    const applyProgress = (pct: number) => {
      const clamped = Math.min(100, Math.max(0, pct));
      const scale = clamped / 100;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${scale})`;
      }
      if (rootRef.current) {
        rootRef.current.setAttribute("aria-valuenow", String(Math.round(clamped)));
      }
      if (percentRef.current) {
        if (clamped > 2) {
          percentRef.current.textContent = `${Math.round(clamped)}%`;
          percentRef.current.style.display = "inline-block";
        } else {
          percentRef.current.style.display = "none";
        }
      }
    };

    if (containerRef) {
      const attachToContainer = () => {
        const container = containerRef.current;
        if (!container) {
          if (!cancelled) {
            rafId = requestAnimationFrame(attachToContainer);
          }
          return;
        }

        let cachedContainerMax = Math.max(
          0,
          container.scrollHeight - container.clientHeight
        );

        const measureContainer = () => {
          cachedContainerMax = Math.max(
            0,
            container.scrollHeight - container.clientHeight
          );
          applyProgress(
            cachedContainerMax <= 0
              ? 100
              : (container.scrollTop / cachedContainerMax) * 100
          );
        };

        const updateContainer = () => {
          rafId = 0;
          applyProgress(
            cachedContainerMax <= 0
              ? 100
              : (container.scrollTop / cachedContainerMax) * 100
          );
        };

        const handleContainerScroll = () => {
          if (rafId) return;
          rafId = requestAnimationFrame(updateContainer);
        };

        const ro =
          typeof ResizeObserver !== "undefined"
            ? new ResizeObserver(measureContainer)
            : null;
        ro?.observe(container);

        container.addEventListener("scroll", handleContainerScroll, { passive: true });
        measureContainer();
        cleanup = () => {
          ro?.disconnect();
          container.removeEventListener("scroll", handleContainerScroll);
          if (rafId) cancelAnimationFrame(rafId);
        };
      };

      attachToContainer();

      return () => {
        cancelled = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (cleanup) cleanup();
      };
    }

    if (lenis && !targetRef) {
      applyProgress((lenis.progress || 0) * 100);
      const handleLenisScroll = ({ progress }: { progress: number }) => {
        applyProgress(progress * 100);
      };
      lenis.on("scroll", handleLenisScroll);
      return () => {
        lenis.off("scroll", handleLenisScroll);
      };
    }

    let cachedWindowMax = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );

    const measureWindow = () => {
      cachedWindowMax = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      updateWindow();
    };

    const updateWindow = () => {
      rafId = 0;
      if (targetRef && targetRef.current) {
        const rect = targetRef.current.getBoundingClientRect();
        const elementHeight = rect.height;
        const windowHeight = window.innerHeight;
        const totalDistance = elementHeight - windowHeight + 100;
        if (totalDistance <= 0) {
          applyProgress(100);
          return;
        }
        const scrolled = -rect.top + 60;
        applyProgress((scrolled / totalDistance) * 100);
      } else {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        applyProgress(cachedWindowMax <= 0 ? 0 : (scrollTop / cachedWindowMax) * 100);
      }
    };

    if (lenis && targetRef) {
      updateWindow();
      const handleLenisTargetScroll = () => {
        updateWindow();
      };
      lenis.on("scroll", handleLenisTargetScroll);
      window.addEventListener("resize", measureWindow, { passive: true });
      return () => {
        lenis.off("scroll", handleLenisTargetScroll);
        window.removeEventListener("resize", measureWindow);
      };
    }

    const handleWindowScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(updateWindow);
    };

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measureWindow)
        : null;
    ro?.observe(document.documentElement);

    window.addEventListener("scroll", handleWindowScroll, { passive: true });
    window.addEventListener("resize", measureWindow, { passive: true });
    measureWindow();

    return () => {
      ro?.disconnect();
      window.removeEventListener("scroll", handleWindowScroll);
      window.removeEventListener("resize", measureWindow);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [containerRef, targetRef, lenis]);

  return (
    <div
      ref={rootRef}
      className={`w-full bg-[var(--surface)] relative z-30 overflow-hidden ${className}`}
      style={{ height: `${height}px` }}
      role="progressbar"
      aria-valuenow={0}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Reading progress"
    >
      <div
        ref={progressBarRef}
        className="h-full w-full bg-[var(--accent-fill)] origin-left"
        style={{ transform: "scaleX(0)", willChange: "transform" }}
      />
      {showPercentage && (
        <span
          ref={percentRef}
          style={{ display: "none" }}
          className="absolute right-2 top-1 text-[9px] font-mono text-[var(--text-muted)] bg-[var(--surface-2)] px-1 rounded-[4px] border border-[var(--border)] pointer-events-none tabular-nums"
        >
          0%
        </span>
      )}
    </div>
  );
};

export default ReadingProgressBar;
