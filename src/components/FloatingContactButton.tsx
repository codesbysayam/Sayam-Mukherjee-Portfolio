import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mail, ArrowUpRight } from "lucide-react";
import { usePrefersReducedMotion } from "../motion/tokens";
import { scrollWindowToElement, useSmoothScroll } from "../motion/SmoothScrollProvider";

interface FloatingContactButtonProps {
  onNavigateContact?: () => void;
}

export const FloatingContactButton: React.FC<FloatingContactButtonProps> = ({
  onNavigateContact,
}) => {
  const reduced = usePrefersReducedMotion();
  const lenis = useSmoothScroll();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      setVisible(window.scrollY > 360);
    };
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  const handleClick = () => {
    if (onNavigateContact) {
      onNavigateContact();
    } else {
      const contactEl = document.getElementById("contact");
      if (contactEl) {
        scrollWindowToElement(lenis, contactEl, reduced, { offset: -96 });
      } else {
        window.location.href = "/contact";
      }
    }
  };

  return (
    <div className="floating-dock-left hidden md:block fixed z-40 transition-all duration-200 bottom-[max(1rem,env(safe-area-inset-bottom,1rem))] left-[max(1rem,env(safe-area-inset-left,1rem))] lg:left-[max(1.25rem,env(safe-area-inset-left,1.25rem))]">
      <AnimatePresence>
        {visible && (
          <motion.button
            type="button"
            onClick={handleClick}
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: reduced ? 0.01 : 0.2 }}
            className="group relative flex items-center gap-2 min-h-[44px] h-11 px-3 lg:px-3.5 rounded-[6px] bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border-strong)] shadow-lg hover:bg-[var(--accent-fill)] hover:text-[var(--accent-contrast)] hover:border-[var(--accent-fill)] active:bg-[var(--accent-strong)] active:text-[var(--accent-contrast)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] whitespace-nowrap"
            aria-label="Direct contact and dispatch"
          >
            <Mail className="w-3.5 h-3.5 shrink-0 text-[var(--accent)] group-hover:text-[var(--accent-contrast)]" />
            <span className="text-xs font-mono font-semibold tracking-tight">
              <span className="lg:hidden">Contact</span>
              <span className="hidden lg:inline">Let&apos;s Work Together</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FloatingContactButton;
