import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUp } from "lucide-react";
import { usePrefersReducedMotion } from "../motion/tokens";
import { scrollWindowToTop, useSmoothScroll } from "../motion/SmoothScrollProvider";

export interface BackToTopProps {
  embedded?: boolean;
}

export const BackToTop: React.FC<BackToTopProps> = ({ embedded = false }) => {
  const [isVisible, setIsVisible] = useState(false);
  const reduced = usePrefersReducedMotion();
  const lenis = useSmoothScroll();

  useEffect(() => {
    const syncVisibility = (scrollTop: number) => {
      const next = scrollTop > 450;
      setIsVisible((prev) => (prev === next ? prev : next));
    };

    if (lenis) {
      syncVisibility(lenis.scroll || window.scrollY || 0);
      const handleLenisScroll = ({ scroll }: { scroll: number }) => {
        syncVisibility(scroll);
      };
      lenis.on("scroll", handleLenisScroll);
      return () => {
        lenis.off("scroll", handleLenisScroll);
      };
    }

    let rafId: number | null = null;

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        syncVisibility(window.scrollY);
        rafId = null;
      });
    };

    syncVisibility(window.scrollY);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [lenis]);

  const scrollToTop = () => {
    scrollWindowToTop(lenis, reduced, false);
  };

  const positionClass = embedded
    ? "floating-back-to-top pointer-events-auto relative shrink-0"
    : "floating-back-to-top fixed z-30 bottom-[calc(68px+env(safe-area-inset-bottom,0px)+0.5rem)] right-[max(0.75rem,calc(env(safe-area-inset-right,0px)+0.5rem))] sm:right-5 md:bottom-[max(1rem,env(safe-area-inset-bottom,1rem))] md:right-6";

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 6 }}
          whileTap={{ scale: 0.94 }}
          transition={{ duration: reduced ? 0.01 : 0.18 }}
          className={`${positionClass} flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-[6px] bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border-strong)] shadow-lg hover:bg-[var(--accent-fill)] hover:text-[var(--accent-contrast)] hover:border-[var(--accent-fill)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]`}
          title="Scroll back to top"
          aria-label="Back to top"
        >
          <ArrowUp className="w-4 h-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};

export default BackToTop;
