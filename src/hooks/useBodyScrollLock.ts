import { useEffect } from "react";
import { acquireLenisPause, releaseLenisPause } from "../motion/SmoothScrollProvider";

let bodyLockCount = 0;
let savedOverflow = "";
let savedPaddingRight = "";

/**
 * Custom hook to lock body scrolling when a modal/overlay is open.
 * - Reference-counted across simultaneous modals/drawers.
 * - Saves previous overflow and paddingRight values before the first lock.
 * - Prevents layout jump by compensating for the scrollbar width.
 * - Pauses/resumes the global Lenis smooth-scroll engine cleanly.
 */
export function useBodyScrollLock(isLocked: boolean): void {
  useEffect(() => {
    if (!isLocked || typeof document === "undefined") return;

    if (bodyLockCount === 0) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      savedOverflow = document.body.style.overflow;
      savedPaddingRight = document.body.style.paddingRight;

      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }

    bodyLockCount += 1;
    acquireLenisPause();

    return () => {
      bodyLockCount = Math.max(0, bodyLockCount - 1);
      if (bodyLockCount === 0) {
        document.body.style.overflow = savedOverflow;
        document.body.style.paddingRight = savedPaddingRight;
      }
      releaseLenisPause();
    };
  }, [isLocked]);
}
