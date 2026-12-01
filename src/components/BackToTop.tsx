import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUp } from "lucide-react";
import { usePrefersReducedMotion } from "../motion/tokens";
import { scrollWindowToTop, useSmoothScroll } from "../motion/SmoothScrollProvider";

export const BackToTop: React.FC = () => {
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

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          whileTap={{ scale: 0.94 }}
          transition={{ duration: 0.2 }}
          className="floating-back-to-top fixed z-30 bottom-[calc(68px+env(safe-area-inset-bottom,0px)+3.5rem)] right-[max(0.75rem,calc(env(safe-area-inset-right,0px)+0.5rem))] sm:right-5 md:bottom-[5.25rem] md:right-6 flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-[6px] bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border-strong)] shadow-lg hover:bg-[var(--accent-fill)] hover:text-[var(--accent-contrast)] hover:border-[var(--accent-fill)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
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
